import React, { useState, useMemo, useEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import { authAPI, userAPI, verificationAPI, categoryAPI, reviewAPI } from '../services/api';

const mapUser = (u) => ({
  id:       String(u.id),
  name:     u.full_name || u.email || '?',
  email:    u.email     || '',
  role:     u.role      || 'client',
  status:   u.is_active ? 'active' : 'suspended',
  joined:   u.created_at ? new Date(u.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—',
  verified: false,
  missions: 0,
  revenue:  0,
});

const ROLE_STYLES = {
  provider: { label: 'Prestataire', cls: 'bg-blue-50 text-blue-700 border-blue-200'       },
  client:   { label: 'Client',      cls: 'bg-slate-100 text-slate-600 border-slate-200'   },
  admin:    { label: 'Admin',       cls: 'bg-violet-50 text-violet-700 border-violet-200' },
};
const STATUS_STYLES = {
  active:    { label: 'Actif',      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pending:   { label: 'En attente', cls: 'bg-amber-50 text-amber-700 border-amber-200'       },
  suspended: { label: 'Suspendu',   cls: 'bg-red-50 text-red-600 border-red-200'             },
};

const DOC_TYPES = [
  { value: 'cv',            label: 'CV / Résumé',   icon: 'description',       bar: 'bg-blue-500'   },
  { value: 'diplome',       label: 'Diplôme',       icon: 'school',            bar: 'bg-purple-500' },
  { value: 'certification', label: 'Certification', icon: 'workspace_premium', bar: 'bg-amber-500'  },
  { value: 'attestation',   label: 'Attestation',   icon: 'verified',          bar: 'bg-green-500'  },
  { value: 'portfolio_pdf', label: 'Portfolio PDF', icon: 'folder_open',       bar: 'bg-red-500'    },
  { value: 'autre',         label: 'Autre',         icon: 'attach_file',       bar: 'bg-slate-400'  },
];

const COUNTRIES = [
  "Côte d'Ivoire", 'Sénégal', 'Cameroun', 'Ghana', 'Mali',
  'Burkina Faso', 'Togo', 'Bénin', 'Niger', 'Guinée', 'Autre',
];

const EMPTY_FORM = {
  full_name: '', email: '', password: '', phone: '', city: '',
  country: "Côte d'Ivoire", role: 'client',
  title: '', bio: '', hourly_rate: '', experience_years: '',
  category_id: '', subcategory_id: '',
  documents: [],
};

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!';
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

/* ── Admin: User Full Detail Modal ─────────────────────────────────────── */
const DOC_ICON_MAP = {
  cv:            { icon: 'description',       color: 'text-blue-500',   bg: 'bg-blue-50',   border: 'border-blue-100',   label: 'CV'             },
  diplome:       { icon: 'school',            color: 'text-purple-500', bg: 'bg-purple-50', border: 'border-purple-100', label: 'Diplôme'        },
  certification: { icon: 'workspace_premium', color: 'text-amber-500',  bg: 'bg-amber-50',  border: 'border-amber-100',  label: 'Certification'  },
  attestation:   { icon: 'verified',          color: 'text-green-600',  bg: 'bg-green-50',  border: 'border-green-100',  label: 'Attestation'    },
  portfolio_pdf: { icon: 'picture_as_pdf',    color: 'text-red-500',    bg: 'bg-red-50',    border: 'border-red-100',    label: 'Portfolio PDF'  },
  autre:         { icon: 'attach_file',       color: 'text-slate-400',  bg: 'bg-slate-50',  border: 'border-slate-200',  label: 'Document'       },
};

function getEmbedUrl(url) {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

function UserFullDetailModal({ user, onClose, onStatusChange }) {
  const [activeTab, setActiveTab] = React.useState('profil');
  const [profile,   setProfile]   = React.useState(null);
  const [reviews,   setReviews]   = React.useState([]);
  const [rating,    setRating]    = React.useState(null);
  const [loading,   setLoading]   = React.useState(true);
  const [error,     setError]     = React.useState(null);
  const [lightbox,  setLightbox]  = React.useState(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true); setError(null);
      try {
        if (user.role === 'provider') {
          // Step 1 — get provider profile ID via user account ID
          const byUserRes = await userAPI.getProviderByUser(user.id);
          if (cancelled) return;
          const pid = byUserRes.data?.id;

          // Step 2 — fetch full enriched profile + docs + rating/reviews in parallel
          const [fullProvRes, userDocsRes, verifiedDocsRes, ratingRes, reviewsRes] = await Promise.all([
            pid
              ? userAPI.getProvider(pid).catch(() => ({ data: byUserRes.data }))
              : Promise.resolve({ data: byUserRes.data }),
            userAPI.getDocuments(user.id).catch(() => ({ data: [] })),
            verificationAPI.getDocuments(user.id, 'verified').catch(() => ({ data: [] })),
            pid
              ? reviewAPI.getProviderRating(pid).catch(() => ({ data: null }))
              : Promise.resolve({ data: null }),
            pid
              ? reviewAPI.getProviderReviews(pid, { limit: 50 }).catch(() => ({ data: { results: [] } }))
              : Promise.resolve({ data: { results: [] } }),
          ]);

          if (!cancelled) {
            // Merge extra documents that aren't already in the full profile
            const full = { ...fullProvRes.data };
            const profileDocIds = new Set((full.documents || []).map(d => String(d.id)));
            const extraDocs = [
              ...(Array.isArray(userDocsRes.data) ? userDocsRes.data : userDocsRes.data?.documents || []),
              ...(Array.isArray(verifiedDocsRes.data) ? verifiedDocsRes.data : verifiedDocsRes.data?.documents || []),
            ].filter(d => !profileDocIds.has(String(d.id)));
            if (extraDocs.length > 0) {
              full.documents = [...(full.documents || []), ...extraDocs];
            }
            setProfile(full);
            setRating(ratingRes.data);
            setReviews(reviewsRes.data?.results || []);
          }
        } else {
          const res = await userAPI.getClient(user.id);
          if (!cancelled) setProfile(res.data);
        }
      } catch { if (!cancelled) setError('Impossible de charger le profil complet.'); }
      finally  { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [user.id, user.role]);

  const p          = profile;
  const isProvider = user.role === 'provider';
  const portfolioImages = isProvider ? (p?.portfolio || []).filter(i => i.type === 'image') : [];
  const portfolioVideos = isProvider ? (p?.portfolio || []).filter(i => i.type === 'video') : [];

  const allDocuments = (() => {
    if (!isProvider || !p) return [];
    const seen = new Set();
    const docs = [];
    const push = (d) => { const k = String(d.id ?? d.url ?? d.name); if (!seen.has(k)) { seen.add(k); docs.push(d); } };
    (p.documents || []).forEach(d => push({ ...d, type: d.document_type || d.type || 'autre', name: d.document_name || d.name || 'Document', url: d.file_url || d.url }));
    (p.diplomas  || []).forEach(d => push({ id: d.id, name: d.degree || d.name || 'Diplôme',       type: 'diplome',       url: d.pdf_url,  meta: [d.school, d.year].filter(Boolean).join(' · ') }));
    (p.certs || p.certifications_docs || []).forEach(c => push({ id: c.id, name: c.name,            type: 'certification', url: c.pdf_url,  meta: [c.issuer, c.year].filter(Boolean).join(' · ') }));
    return docs;
  })();

  const tabs = [
    { id: 'profil',    label: 'Profil',    icon: 'person'         },
    ...(isProvider
      ? [{ id: 'portfolio', label: `Portfolio & Médias${portfolioImages.length + portfolioVideos.length > 0 ? ` (${portfolioImages.length + portfolioVideos.length})` : ''}`, icon: 'grid_view' }]
      : []),
    ...(isProvider
      ? [{ id: 'documents', label: `Documents${allDocuments.length > 0 ? ` (${allDocuments.length})` : ''}`, icon: 'folder_special' }]
      : []),
    ...(isProvider
      ? [{ id: 'avis', label: `Avis (${rating?.total_reviews || 0})`, icon: 'star_rate' }]
      : []),
  ];

  return (
    <div className="fixed inset-0 z-[80] bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      {/* Inner lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-[90] bg-black/90 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          <button className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
            onClick={() => setLightbox(null)}>
            <span className="material-symbols-outlined">close</span>
          </button>
          <img src={lightbox} alt="" className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl"
            onClick={e => e.stopPropagation()} />
        </div>
      )}

      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col overflow-hidden"
        style={{ height: '90vh' }} onClick={e => e.stopPropagation()}>

        {/* ── Header ── */}
        <div className="flex items-center gap-4 px-6 py-4 border-b border-slate-100 shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-slate-200 flex items-center justify-center text-slate-600 font-black text-xl shrink-0">
            {user.name?.[0] || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-black text-slate-900 text-lg leading-tight">{user.name}</h2>
              {p?.verification_status === 'verified' && (
                <span className="material-symbols-outlined text-emerald-500 text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
              )}
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${(ROLE_STYLES[user.role] || ROLE_STYLES.client).cls}`}>
                {(ROLE_STYLES[user.role] || ROLE_STYLES.client).label}
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${(STATUS_STYLES[user.status] || STATUS_STYLES.active).cls}`}>
                {(STATUS_STYLES[user.status] || STATUS_STYLES.active).label}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">{user.email} · Membre depuis {user.joined}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user.status !== 'active' && (
              <button onClick={() => onStatusChange(user.id, 'active')}
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors">
                Activer
              </button>
            )}
            {user.status !== 'suspended' && (
              <button onClick={() => onStatusChange(user.id, 'suspended')}
                className="px-3 py-1.5 border-2 border-red-200 text-red-600 rounded-xl text-xs font-bold hover:bg-red-50 transition-colors">
                Suspendre
              </button>
            )}
            <button onClick={onClose}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        {/* ── Tabs ── */}
        <div className="flex border-b border-slate-100 overflow-x-auto scrollbar-none shrink-0">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 shrink-0 py-3.5 px-5 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'text-primary border-primary bg-primary/5'
                  : 'text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-50'
              }`}>
              <span className={`material-symbols-outlined text-[15px] ${activeTab === tab.id ? 'text-primary' : 'text-slate-400'}`}
                style={activeTab === tab.id ? { fontVariationSettings: "'FILL' 1" } : {}}>
                {tab.icon}
              </span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Content ── */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <span className="material-symbols-outlined text-3xl text-slate-300 animate-spin">progress_activity</span>
              <p className="text-sm text-slate-400">Chargement du profil complet…</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-full gap-3">
              <span className="material-symbols-outlined text-3xl text-red-300"
                style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
              <p className="text-sm text-slate-500">{error}</p>
            </div>
          ) : (
            <div className="p-6">

              {/* ════ Tab: Profil ════ */}
              {activeTab === 'profil' && (
                <div className="space-y-6">
                  {/* Infos de base */}
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Informations du compte</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {[
                        { icon: 'mail',          label: 'Email',          value: user.email                                                                 },
                        { icon: 'phone',         label: 'Téléphone',      value: p?.phone       || '—'                                                      },
                        { icon: 'location_on',   label: 'Localisation',   value: [p?.city, p?.country].filter(Boolean).join(', ') || '—'                   },
                        { icon: 'calendar_today',label: 'Inscrit le',     value: user.joined                                                                },
                        { icon: 'tag',           label: 'Réf. utilisateur',value: `#${user.id}`                                                            },
                        ...(isProvider ? [
                          { icon: 'category',    label: 'Domaine',        value: p?.category              || '—'                                            },
                          { icon: 'work_history',label: 'Expérience',     value: p?.experience_years > 0  ? `${p.experience_years} ans` : '—'              },
                          { icon: 'payments',    label: 'Taux horaire',   value: p?.hourly_rate > 0       ? `${(p.hourly_rate).toLocaleString('fr-FR')} FCFA` : '—' },
                          { icon: p?.is_available ? 'check_circle' : 'cancel', label: 'Disponibilité', value: p?.is_available ? 'Disponible' : 'Indisponible' },
                        ] : []),
                      ].map(item => (
                        <div key={item.label} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="material-symbols-outlined text-[13px] text-slate-400">{item.icon}</span>
                            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">{item.label}</p>
                          </div>
                          <p className="text-sm font-semibold text-slate-800 break-words">{item.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bio / À propos */}
                  {(p?.bio || p?.presentation) && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">À propos</p>
                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{p.bio || p.presentation}</p>
                      </div>
                    </div>
                  )}

                  {/* Compétences */}
                  {isProvider && (p?.skills || []).length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Compétences</p>
                      <div className="flex flex-wrap gap-2">
                        {p.skills.map(s => (
                          <span key={s} className="px-3 py-1 bg-slate-100 text-slate-700 text-sm rounded-full border border-slate-200 font-medium">{s}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Langues */}
                  {isProvider && (p?.languages || []).length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Langues</p>
                      <div className="flex flex-wrap gap-2">
                        {p.languages.map(l => (
                          <span key={l} className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 text-sm rounded-full border border-blue-100">
                            <span className="material-symbols-outlined text-[12px]">translate</span>{l}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Certifications (texte) */}
                  {isProvider && (p?.certifications || []).length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Certifications</p>
                      <div className="grid grid-cols-2 gap-2">
                        {p.certifications.map((c, i) => (
                          <div key={i} className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-100 rounded-lg">
                            <span className="material-symbols-outlined text-amber-500 text-[15px]"
                              style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
                            <span className="text-sm text-slate-700 font-medium">{c}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Liens professionnels */}
                  {isProvider && (p?.website || p?.linkedin || p?.github || p?.behance) && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Liens professionnels</p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { href: p?.website,  icon: 'public',  label: 'Site web'  },
                          { href: p?.linkedin, icon: 'link',    label: 'LinkedIn'  },
                          { href: p?.github,   icon: 'code',    label: 'GitHub'    },
                          { href: p?.behance,  icon: 'palette', label: 'Behance'   },
                        ].filter(l => l.href).map(l => (
                          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors">
                            <span className="material-symbols-outlined text-[14px] text-slate-400">{l.icon}</span>
                            {l.label}
                            <span className="material-symbols-outlined text-[12px] text-slate-300">open_in_new</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Note rapide (provider) */}
                  {isProvider && rating && (
                    <div className="flex items-center gap-6 p-4 bg-amber-50 border border-amber-100 rounded-xl">
                      <div className="text-center">
                        <p className="text-3xl font-black text-slate-900">{(Number(rating.average_rating) || 0).toFixed(1)}</p>
                        <div className="flex items-center gap-0.5 mt-1">
                          {[1,2,3,4,5].map(s => (
                            <span key={s} className={`material-symbols-outlined text-sm ${s <= Math.round(rating.average_rating) ? 'text-amber-400' : 'text-slate-200'}`}
                              style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                          ))}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{rating.total_reviews} avis</p>
                      </div>
                      <div className="text-sm text-slate-600">
                        <p>Note globale des clients</p>
                        {rating.total_reviews > 0
                          ? <p className="font-semibold text-slate-800 mt-0.5">Voir l'onglet <span className="text-amber-600">Avis</span> pour le détail</p>
                          : <p className="text-slate-400 mt-0.5">Aucun avis encore</p>}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ════ Tab: Portfolio & Médias ════ */}
              {activeTab === 'portfolio' && (
                <div className="space-y-8">
                  {portfolioImages.length === 0 && portfolioVideos.length === 0 && (
                    <div className="text-center py-16">
                      <span className="material-symbols-outlined text-4xl text-slate-300 block mb-3">grid_view</span>
                      <p className="text-sm font-semibold text-slate-500 mb-1">Aucun projet ou réalisation</p>
                      <p className="text-xs text-slate-400">Ce prestataire n'a pas encore ajouté de portfolio.</p>
                    </div>
                  )}
                  {portfolioImages.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
                        Photos & Réalisations ({portfolioImages.length})
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {portfolioImages.map((item, idx) => (
                          <div key={idx}
                            className="group relative rounded-xl overflow-hidden border border-slate-200 cursor-zoom-in aspect-video bg-slate-100"
                            onClick={() => setLightbox(item.url)}>
                            <img src={item.url} alt={item.title || `Image ${idx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                              <p className="text-white text-xs font-medium truncate">{item.title || 'Voir en grand'}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {portfolioVideos.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
                        Vidéos ({portfolioVideos.length})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        {portfolioVideos.map((item, idx) => {
                          const embed = item.embed || getEmbedUrl(item.url);
                          return (
                            <div key={idx} className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                              <div className="aspect-video bg-slate-900">
                                {item.source === 'local' ? (
                                  <video src={item.url} controls className="w-full h-full" />
                                ) : embed ? (
                                  <iframe src={embed} title={item.title || `Vidéo ${idx + 1}`}
                                    className="w-full h-full"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <a href={item.url} target="_blank" rel="noopener noreferrer"
                                      className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-sm font-medium rounded-xl transition-colors">
                                      <span className="material-symbols-outlined">open_in_new</span>
                                      Ouvrir la vidéo
                                    </a>
                                  </div>
                                )}
                              </div>
                              {(item.title || item.description) && (
                                <div className="px-4 py-3 border-t border-slate-100">
                                  {item.title && <p className="font-semibold text-slate-700 text-sm">{item.title}</p>}
                                  {item.description && <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{item.description}</p>}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ════ Tab: Documents ════ */}
              {activeTab === 'documents' && (
                <div className="space-y-3">
                  {allDocuments.length === 0 ? (
                    <div className="text-center py-16">
                      <span className="material-symbols-outlined text-4xl text-slate-300 block mb-3">folder_open</span>
                      <p className="text-sm text-slate-400">Aucun document partagé</p>
                    </div>
                  ) : allDocuments.map((doc, idx) => {
                    const cfg = DOC_ICON_MAP[doc.type] || DOC_ICON_MAP.autre;
                    return (
                      <div key={doc.id || idx}
                        className="flex items-center gap-4 p-4 bg-white border border-slate-200 rounded-xl hover:border-slate-300 transition-colors">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg} border ${cfg.border}`}>
                          <span className={`material-symbols-outlined text-[20px] ${cfg.color}`}
                            style={{ fontVariationSettings: "'FILL' 1" }}>{cfg.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 text-sm truncate">{doc.name}</p>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${cfg.bg} ${cfg.color} ${cfg.border}`}>{cfg.label}</span>
                            {doc.meta && <span className="text-xs text-slate-400">{doc.meta}</span>}
                          </div>
                        </div>
                        {doc.url ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <a href={doc.url} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors">
                              <span className="material-symbols-outlined text-[13px]">visibility</span>
                              Consulter
                            </a>
                            <a href={doc.url} download={doc.file_name || doc.name}
                              className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors">
                              <span className="material-symbols-outlined text-[15px]">download</span>
                            </a>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-300 italic shrink-0">Aucun fichier</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ════ Tab: Avis ════ */}
              {activeTab === 'avis' && (
                <div className="space-y-6">
                  {rating && rating.total_reviews > 0 && (
                    <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl">
                      <div className="flex items-center gap-8">
                        <div className="text-center shrink-0">
                          <p className="text-5xl font-black text-slate-900 leading-none">{(Number(rating.average_rating) || 0).toFixed(1)}</p>
                          <div className="flex items-center gap-0.5 mt-2 justify-center">
                            {[1,2,3,4,5].map(s => (
                              <span key={s} className={`material-symbols-outlined text-base ${s <= Math.floor(rating.average_rating) ? 'text-amber-400' : 'text-slate-200'}`}
                                style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                            ))}
                          </div>
                          <p className="text-xs text-slate-400 mt-1.5">{rating.total_reviews} avis</p>
                        </div>
                        <div className="flex-1 space-y-2">
                          {[5,4,3,2,1].map(star => {
                            const count = rating.rating_breakdown?.[String(star)] || 0;
                            const pct = rating.total_reviews > 0 ? Math.round((count / rating.total_reviews) * 100) : 0;
                            return (
                              <div key={star} className="flex items-center gap-2">
                                <span className="text-xs text-slate-400 w-3 text-right">{star}</span>
                                <span className="material-symbols-outlined text-amber-400 text-sm"
                                  style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                <div className="flex-1 bg-slate-200 rounded-full h-1.5">
                                  <div className="bg-amber-400 h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-xs text-slate-400 w-5 text-right">{count}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                  {reviews.length === 0 ? (
                    <div className="text-center py-12">
                      <span className="material-symbols-outlined text-4xl text-slate-300 block mb-3">rate_review</span>
                      <p className="text-sm text-slate-400">Aucun avis pour ce prestataire</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {reviews.map(r => (
                        <div key={r.id} className="py-4 first:pt-0 last:pb-0">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center font-bold text-sm text-emerald-800 shrink-0">
                                {(r.client_name?.[0] || 'C').toUpperCase()}
                              </div>
                              <div>
                                <p className="font-semibold text-sm text-slate-800">{r.client_name || `Client #${String(r.client_id ?? '').slice(0,6)}`}</p>
                                <p className="text-xs text-slate-400">{new Date(r.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5">
                              {[1,2,3,4,5].map(s => (
                                <span key={s} className={`material-symbols-outlined text-sm ${s <= r.rating ? 'text-amber-400' : 'text-slate-200'}`}
                                  style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                              ))}
                            </div>
                          </div>
                          <p className="text-sm text-slate-600 leading-relaxed pl-12">{r.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminUsers() {
  const [search,        setSearch]        = useState('');
  const [roleFilter,    setRoleFilter]    = useState('all');
  const [statusFilter,  setStatusFilter]  = useState('all');
  const [selected,      setSelected]      = useState(null);
  const [users,         setUsers]         = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [loadError,     setLoadError]     = useState('');

  const [detailUser,    setDetailUser]    = useState(null);
  const [showCreate,    setShowCreate]    = useState(false);
  const [step,          setStep]          = useState(1);
  const [form,          setForm]          = useState(EMPTY_FORM);
  const [showPwd,       setShowPwd]       = useState(false);
  const [categories,    setCategories]    = useState([]);
  const [subcats,       setSubcats]       = useState([]);
  const [creating,      setCreating]      = useState(false);
  const [createError,   setCreateError]   = useState('');
  const [createSuccess, setCreateSuccess] = useState(null);
  const fileInputRef = useRef(null);

  const maxStep = form.role === 'provider' ? 3 : 1;

  const loadUsers = () => {
    setLoading(true);
    setLoadError('');
    authAPI.getUsers()
      .then(r => setUsers((r.data || []).map(mapUser)))
      .catch(() => setLoadError('Impossible de charger les utilisateurs.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadUsers(); }, []);

  useEffect(() => {
    if (showCreate) {
      categoryAPI.getCategories().then(r => setCategories(r.data || [])).catch(() => {});
      categoryAPI.getSubcategories().then(r => setSubcats(r.data || [])).catch(() => {});
    }
  }, [showCreate]);

  const filteredSubcats = subcats.filter(s => s.category_id === Number(form.category_id));

  const filtered = useMemo(() =>
    users.filter(u =>
      (roleFilter === 'all'   || u.role   === roleFilter)   &&
      (statusFilter === 'all' || u.status === statusFilter) &&
      (u.name.toLowerCase().includes(search.toLowerCase()) ||
       u.email.toLowerCase().includes(search.toLowerCase()))
    ),
  [users, search, roleFilter, statusFilter]);

  const stats = useMemo(() => ({
    total:     users.length,
    providers: users.filter(u => u.role   === 'provider').length,
    clients:   users.filter(u => u.role   === 'client').length,
    active:    users.filter(u => u.status === 'active').length,
  }), [users]);

  const handleStatus = async (id, newStatus) => {
    const user = users.find(u => u.id === id);
    if (!user) return;
    const currentActive = user.status === 'active';
    const targetActive  = newStatus  === 'active';
    if (currentActive !== targetActive) {
      try { await authAPI.activateUser(id); }
      catch { return; }
    }
    setUsers(prev => prev.map(u => u.id === id ? { ...u, status: newStatus } : u));
    if (selected?.id === id) setSelected(s => ({ ...s, status: newStatus }));
  };

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setStep(1);
    setCreateError('');
    setCreateSuccess(null);
    setShowPwd(false);
    setShowCreate(true);
  };

  const setField = (key, val) => {
    setForm(f => ({ ...f, [key]: val }));
    if (key === 'role') setStep(1);
  };

  const handleAddFiles = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      setForm(f => ({
        ...f,
        documents: [
          ...f.documents,
          { id: `${Date.now()}_${Math.random()}`, file, type: 'cv', name: file.name },
        ],
      }));
    });
    e.target.value = '';
  };

  const removeDoc = (docId) =>
    setForm(f => ({ ...f, documents: f.documents.filter(d => d.id !== docId) }));

  const updateDocType = (docId, type) =>
    setForm(f => ({ ...f, documents: f.documents.map(d => d.id === docId ? { ...d, type } : d) }));

  const canGoNext = () => {
    if (step === 1) return form.full_name.trim() && form.email.trim() && form.password.trim();
    if (step === 2) return form.title.trim();
    return true;
  };

  const handleCreate = async () => {
    setCreating(true);
    setCreateError('');
    try {
      const regRes = await authAPI.register({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        phone: form.phone || undefined,
        city: form.city || undefined,
        country: form.country || undefined,
        role: form.role,
        is_admin_created: true,
      });
      const newUser = regRes.data;
      const userId = newUser?.user_id || newUser?.id;

      if (form.role === 'provider' && userId) {
        try {
          await userAPI.createProviderProfile({
            user_id: userId,
            title: form.title,
            bio: form.bio || '',
            hourly_rate: parseFloat(form.hourly_rate) || 0,
            experience_years: parseInt(form.experience_years) || 0,
            ...(form.category_id    && { category_id:    Number(form.category_id)    }),
            ...(form.subcategory_id && { subcategory_id: Number(form.subcategory_id) }),
          });
        } catch {}

        for (const doc of form.documents) {
          try {
            const fd = new FormData();
            fd.append('user_id', userId);
            fd.append('document_type', doc.type);
            fd.append('document_name', doc.name || doc.file.name);
            fd.append('file', doc.file);
            const docRes = await verificationAPI.uploadDocument(fd);
            const docId = docRes.data?.id;
            if (docId) await verificationAPI.verifyDocument(docId);
          } catch {}
        }
      }

      setUsers(prev => [{
        id: String(userId || `u${Date.now()}`),
        name: form.full_name,
        email: form.email,
        role: form.role,
        status: 'active',
        joined: new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }),
        verified: form.role === 'provider',
        missions: 0,
        revenue: 0,
      }, ...prev]);

      setCreateSuccess({ name: form.full_name, email: form.email, password: form.password, role: form.role });
      loadUsers();
    } catch (err) {
      setCreateError(err?.response?.data?.detail || "Erreur lors de la création. Vérifiez les informations saisies.");
    } finally {
      setCreating(false);
    }
  };

  const STEPS = [
    { id: 1, label: 'Compte' },
    ...(form.role === 'provider' ? [
      { id: 2, label: 'Profil'     },
      { id: 3, label: 'Documents'  },
    ] : []),
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="ml-60 flex-1 p-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-900 leading-none">Utilisateurs</h1>
            <p className="text-slate-500 mt-1.5 text-sm">Gérez les comptes clients et prestataires de la plateforme.</p>
          </div>
          <button onClick={openCreate}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-700 text-white rounded-xl font-bold text-sm hover:bg-emerald-800 transition-colors shadow-sm">
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            Créer un utilisateur
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total',        value: stats.total,     icon: 'group',        color: 'bg-slate-700'   },
            { label: 'Prestataires', value: stats.providers, icon: 'engineering',  color: 'bg-blue-500'    },
            { label: 'Clients',      value: stats.clients,   icon: 'person',       color: 'bg-slate-500'   },
            { label: 'Actifs',       value: stats.active,    icon: 'check_circle', color: 'bg-emerald-600' },
          ].map(s => (
            <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${s.color}`}>
                <span className="material-symbols-outlined text-white text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
              </div>
              <div>
                <p className="text-2xl font-black text-slate-900 leading-none">{s.value}</p>
                <p className="text-xs text-slate-500 font-medium mt-0.5">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

          {/* List */}
          <div className="xl:col-span-3 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3 flex-wrap">
              <div className="flex-1 min-w-[180px] flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span className="material-symbols-outlined text-slate-400 text-[16px]">search</span>
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Rechercher…"
                  className="flex-1 bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none" />
              </div>
              {[{ key: 'all', label: 'Tous' }, { key: 'provider', label: 'Prestataires' }, { key: 'client', label: 'Clients' }].map(f => (
                <button key={f.key} onClick={() => setRoleFilter(f.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    roleFilter === f.key ? 'bg-primary text-white border-primary' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                  }`}>{f.label}</button>
              ))}
              {[{ key: 'all', label: 'Tout statut' }, { key: 'active', label: 'Actifs' }, { key: 'pending', label: 'En attente' }, { key: 'suspended', label: 'Suspendus' }].map(f => (
                <button key={f.key} onClick={() => setStatusFilter(f.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    statusFilter === f.key ? 'bg-primary text-white border-primary' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                  }`}>{f.label}</button>
              ))}
            </div>
            <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {filtered.length} utilisateur{filtered.length > 1 ? 's' : ''}
            </div>
            {loadError && (
              <div className="px-5 py-3 flex items-center gap-2 bg-red-50 border-b border-red-100">
                <span className="material-symbols-outlined text-red-500 text-[15px]">error</span>
                <span className="text-xs text-red-700">{loadError}</span>
                <button onClick={loadUsers} className="ml-auto text-xs text-red-600 font-semibold underline">Réessayer</button>
              </div>
            )}
            <ul className="divide-y divide-slate-50">
              {loading ? (
                <li className="px-5 py-10 text-center text-slate-400 text-sm">
                  <span className="material-symbols-outlined text-3xl block mb-2 text-slate-300 animate-spin">progress_activity</span>
                  Chargement…
                </li>
              ) : filtered.map(u => {
                const role   = ROLE_STYLES[u.role]     || ROLE_STYLES.client;
                const status = STATUS_STYLES[u.status] || STATUS_STYLES.active;
                return (
                  <li key={u.id} onClick={() => setSelected(u)}
                    className={`px-5 py-3.5 cursor-pointer hover:bg-slate-50 transition-colors ${
                      selected?.id === u.id ? 'bg-emerald-50/40 border-r-2 border-r-emerald-500' : ''
                    }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-sm shrink-0">
                          {u.name[0]}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-slate-900 text-sm truncate">{u.name}</p>
                            {u.verified && (
                              <span className="material-symbols-outlined text-emerald-500 text-[14px] shrink-0"
                                style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 truncate">{u.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${role.cls}`}>{role.label}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${status.cls}`}>{status.label}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
              {!loading && filtered.length === 0 && (
                <li className="px-5 py-10 text-center text-slate-400 text-sm">
                  <span className="material-symbols-outlined text-3xl block mb-2 text-slate-300">search_off</span>
                  Aucun résultat
                </li>
              )}
            </ul>
          </div>

          {/* Detail */}
          <div className="xl:col-span-2">
            {selected ? (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden sticky top-8">
                <div className="p-6 border-b border-slate-100">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-14 h-14 rounded-2xl bg-slate-200 flex items-center justify-center text-slate-600 font-black text-xl">
                      {selected.name[0]}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="font-bold text-slate-900 text-lg leading-tight">{selected.name}</h2>
                        {selected.verified && (
                          <span className="material-symbols-outlined text-emerald-500 text-[18px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                        )}
                      </div>
                      <p className="text-sm text-slate-500 mt-0.5">{selected.email}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${(ROLE_STYLES[selected.role] || ROLE_STYLES.client).cls}`}>
                      {(ROLE_STYLES[selected.role] || ROLE_STYLES.client).label}
                    </span>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${(STATUS_STYLES[selected.status] || STATUS_STYLES.active).cls}`}>
                      {(STATUS_STYLES[selected.status] || STATUS_STYLES.active).label}
                    </span>
                    {selected.verified && (
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Vérifié
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 divide-x divide-y divide-slate-100">
                  {[
                    { label: 'Inscrit le', value: selected.joined },
                    { label: 'Réf.',       value: `#${selected.id}` },
                    { label: 'Missions',   value: selected.missions },
                    { label: 'Revenus',    value: selected.role === 'provider' ? `${selected.revenue.toLocaleString('fr-FR')} F` : '—' },
                  ].map(item => (
                    <div key={item.label} className="p-4">
                      <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">{item.label}</p>
                      <p className="text-sm font-semibold text-slate-800">{item.value}</p>
                    </div>
                  ))}
                </div>
                <div className="p-4 border-t border-slate-100 space-y-2">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Actions</p>
                  <button onClick={() => setDetailUser(selected)}
                    className="w-full py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-light transition-colors flex items-center justify-center gap-2 shadow-sm">
                    <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>person_search</span>
                    Voir le profil complet
                  </button>
                  {selected.status !== 'active' && (
                    <button onClick={() => handleStatus(selected.id, 'active')}
                      className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      Activer le compte
                    </button>
                  )}
                  {selected.status !== 'suspended' && (
                    <button onClick={() => handleStatus(selected.id, 'suspended')}
                      className="w-full py-2.5 border-2 border-red-200 text-red-600 rounded-xl text-sm font-bold hover:bg-red-50 transition-colors flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-sm">block</span>
                      Suspendre
                    </button>
                  )}
                  <button className="w-full py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-sm">mail</span>
                    Envoyer un message
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-16 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-200"
                  style={{ fontVariationSettings: "'FILL' 1" }}>person_search</span>
                <p className="text-slate-400 text-sm mt-3">Sélectionnez un utilisateur</p>
              </div>
            )}
          </div>
        </div>

        {/* ─── Modal profil complet ─── */}
        {detailUser && (
          <UserFullDetailModal
            user={detailUser}
            onClose={() => setDetailUser(null)}
            onStatusChange={(id, status) => {
              handleStatus(id, status);
              setDetailUser(u => u?.id === id ? { ...u, status } : u);
            }}
          />
        )}

        {/* ─── Modal de création ─── */}
        {showCreate && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
            onClick={() => !creating && setShowCreate(false)}>
            <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
              onClick={e => e.stopPropagation()}>

              {/* En-tête modal */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-emerald-700 text-[18px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}>person_add</span>
                  </div>
                  <div>
                    <h2 className="font-black text-slate-900 text-base">Créer un utilisateur</h2>
                    <p className="text-xs text-slate-400">Compte actif immédiatement · Vérifié par l'admin</p>
                  </div>
                </div>
                {!creating && (
                  <button onClick={() => setShowCreate(false)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                )}
              </div>

              {/* Écran de succès */}
              {createSuccess ? (
                <div className="flex-1 overflow-y-auto p-8 flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center mb-4">
                    <span className="material-symbols-outlined text-3xl text-emerald-600"
                      style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 mb-1">Compte créé !</h3>
                  <p className="text-slate-500 text-sm mb-6">Le compte est actif et vérifié instantanément.</p>
                  <div className="w-full bg-slate-50 border border-slate-200 rounded-xl p-5 text-left space-y-3 mb-4">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Identifiants à communiquer</p>
                    {[
                      { label: 'Nom',  value: createSuccess.name  },
                      { label: 'Email',value: createSuccess.email },
                      { label: 'Rôle', value: ROLE_STYLES[createSuccess.role]?.label || createSuccess.role },
                    ].map(item => (
                      <div key={item.label} className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">{item.label}</span>
                        <span className="text-sm font-bold text-slate-900">{item.value}</span>
                      </div>
                    ))}
                    <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                      <span className="text-xs text-slate-500">Mot de passe</span>
                      <div className="flex items-center gap-2">
                        <code className="text-sm font-mono font-bold text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded-lg">
                          {createSuccess.password}
                        </code>
                        <button onClick={() => navigator.clipboard.writeText(createSuccess.password)}
                          className="p-1 text-slate-400 hover:text-emerald-600 transition-colors" title="Copier">
                          <span className="material-symbols-outlined text-sm">content_copy</span>
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="w-full flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-left mb-6">
                    <span className="material-symbols-outlined text-amber-500 text-[15px] mt-0.5 shrink-0"
                      style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
                    <p className="text-xs text-amber-800">
                      Communiquez ces identifiants à l'utilisateur. Il pourra modifier son mot de passe depuis ses paramètres.
                    </p>
                  </div>
                  <button onClick={() => setShowCreate(false)}
                    className="w-full py-3 bg-emerald-700 text-white rounded-xl font-bold text-sm hover:bg-emerald-800 transition-colors">
                    Terminé
                  </button>
                </div>
              ) : (
                <>
                  {/* Indicateur d'étapes */}
                  <div className="px-6 pt-5 pb-2 shrink-0">
                    <div className="flex items-center">
                      {STEPS.map((s, i) => (
                        <React.Fragment key={s.id}>
                          <div className="flex flex-col items-center">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                              step > s.id   ? 'bg-emerald-600 text-white' :
                              step === s.id ? 'bg-primary text-white'   : 'bg-slate-100 text-slate-400'
                            }`}>
                              {step > s.id
                                ? <span className="material-symbols-outlined text-sm">check</span>
                                : s.id}
                            </div>
                            <p className={`text-[10px] mt-1 font-semibold ${step >= s.id ? 'text-slate-700' : 'text-slate-400'}`}>
                              {s.label}
                            </p>
                          </div>
                          {i < STEPS.length - 1 && (
                            <div className={`flex-1 h-0.5 mx-2 mb-4 ${step > s.id ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>

                  {/* Contenu de l'étape */}
                  <div className="flex-1 overflow-y-auto px-6 py-4">

                    {/* Étape 1 — Compte */}
                    {step === 1 && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="col-span-2">
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nom complet *</label>
                            <input value={form.full_name} onChange={e => setField('full_name', e.target.value)}
                              placeholder="Ex : Aminata Koné"
                              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Adresse email *</label>
                            <input type="email" value={form.email} onChange={e => setField('email', e.target.value)}
                              placeholder="utilisateur@email.com"
                              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Mot de passe *</label>
                            <div className="flex gap-2">
                              <div className="relative flex-1">
                                <input type={showPwd ? 'text' : 'password'}
                                  value={form.password} onChange={e => setField('password', e.target.value)}
                                  placeholder="Minimum 8 caractères"
                                  className="w-full px-4 py-2.5 pr-10 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                                <button type="button" onClick={() => setShowPwd(v => !v)}
                                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                                  <span className="material-symbols-outlined text-[18px]">{showPwd ? 'visibility_off' : 'visibility'}</span>
                                </button>
                              </div>
                              <button type="button"
                                onClick={() => { setField('password', generatePassword()); setShowPwd(true); }}
                                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors shrink-0">
                                Générer
                              </button>
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Téléphone</label>
                            <input value={form.phone} onChange={e => setField('phone', e.target.value)}
                              placeholder="+225 07 00 00 00 00"
                              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Ville</label>
                            <input value={form.city} onChange={e => setField('city', e.target.value)}
                              placeholder="Abidjan, Dakar…"
                              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                          </div>
                          <div className="col-span-2">
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Pays</label>
                            <select value={form.country} onChange={e => setField('country', e.target.value)}
                              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all">
                              {COUNTRIES.map(c => <option key={c}>{c}</option>)}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-2">Rôle *</label>
                          <div className="grid grid-cols-3 gap-3">
                            {[
                              { value: 'client',   label: 'Client',      icon: 'person',              desc: 'Poste des missions'   },
                              { value: 'provider', label: 'Prestataire', icon: 'engineering',         desc: 'Propose des services' },
                              { value: 'admin',    label: 'Admin',       icon: 'admin_panel_settings', desc: 'Accès complet'        },
                            ].map(r => (
                              <button key={r.value} type="button" onClick={() => setField('role', r.value)}
                                className={`flex flex-col items-center gap-1.5 p-3.5 rounded-xl border-2 text-center transition-all ${
                                  form.role === r.value
                                    ? 'border-emerald-500 bg-emerald-50'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}>
                                <span className={`material-symbols-outlined text-[22px] ${form.role === r.value ? 'text-emerald-600' : 'text-slate-400'}`}
                                  style={form.role === r.value ? { fontVariationSettings: "'FILL' 1" } : {}}>
                                  {r.icon}
                                </span>
                                <p className={`text-xs font-bold ${form.role === r.value ? 'text-emerald-700' : 'text-slate-600'}`}>{r.label}</p>
                                <p className="text-[10px] text-slate-400 leading-tight">{r.desc}</p>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Étape 2 — Profil prestataire */}
                    {step === 2 && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                          <span className="material-symbols-outlined text-blue-600 text-[15px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                          <p className="text-xs text-blue-800">Informations professionnelles du prestataire.</p>
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Titre / Spécialité *</label>
                          <input value={form.title} onChange={e => setField('title', e.target.value)}
                            placeholder="Ex : Développeur Web Full Stack"
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                        </div>
                        <div>
                          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Biographie</label>
                          <textarea value={form.bio} onChange={e => setField('bio', e.target.value)}
                            rows={3} placeholder="Décrivez le profil du prestataire…"
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none resize-none text-sm bg-slate-50 focus:bg-white transition-all" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Taux horaire (FCFA)</label>
                            <input type="number" value={form.hourly_rate} onChange={e => setField('hourly_rate', e.target.value)}
                              placeholder="5000"
                              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Années d'expérience</label>
                            <input type="number" value={form.experience_years} onChange={e => setField('experience_years', e.target.value)}
                              placeholder="5"
                              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Catégorie</label>
                            <select value={form.category_id}
                              onChange={e => { setField('category_id', e.target.value); setField('subcategory_id', ''); }}
                              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all">
                              <option value="">Sélectionner…</option>
                              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Sous-catégorie</label>
                            <select value={form.subcategory_id} onChange={e => setField('subcategory_id', e.target.value)}
                              disabled={!form.category_id}
                              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all disabled:opacity-50">
                              <option value="">Sélectionner…</option>
                              {filteredSubcats.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Étape 3 — Documents */}
                    {step === 3 && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                          <span className="material-symbols-outlined text-emerald-600 text-[15px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                          <p className="text-xs text-emerald-800">
                            Tous les documents déposés ici sont <strong>automatiquement vérifiés</strong> — aucune validation IA requise.
                          </p>
                        </div>
                        <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png"
                          multiple className="hidden" onChange={handleAddFiles} />
                        <button type="button" onClick={() => fileInputRef.current?.click()}
                          className="w-full border-2 border-dashed border-slate-200 rounded-xl py-8 flex flex-col items-center gap-3 hover:border-emerald-300 hover:bg-emerald-50/30 transition-all group">
                          <span className="material-symbols-outlined text-3xl text-slate-300 group-hover:text-emerald-500 transition-colors"
                            style={{ fontVariationSettings: "'FILL' 1" }}>upload_file</span>
                          <div className="text-center">
                            <p className="text-sm font-semibold text-slate-600 group-hover:text-emerald-700">Cliquez pour ajouter des fichiers</p>
                            <p className="text-xs text-slate-400 mt-0.5">PDF, JPG, PNG · Documents illimités</p>
                          </div>
                        </button>

                        {form.documents.length > 0 ? (
                          <div className="space-y-2">
                            {form.documents.map(doc => {
                              const cfg = DOC_TYPES.find(t => t.value === doc.type) || DOC_TYPES[0];
                              return (
                                <div key={doc.id}
                                  className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl relative overflow-hidden">
                                  <div className={`absolute left-0 top-0 bottom-0 w-1 ${cfg.bar} rounded-l-xl`} />
                                  <span className="material-symbols-outlined text-slate-400 text-[18px] ml-2 shrink-0"
                                    style={{ fontVariationSettings: "'FILL' 1" }}>{cfg.icon}</span>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs font-semibold text-slate-800 truncate">{doc.name}</p>
                                    <p className="text-[10px] text-slate-400">{(doc.file.size / 1024).toFixed(0)} Ko</p>
                                  </div>
                                  <select value={doc.type} onChange={e => updateDocType(doc.id, e.target.value)}
                                    className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-700 outline-none focus:ring-1 focus:ring-emerald-300 shrink-0">
                                    {DOC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                  </select>
                                  <button onClick={() => removeDoc(doc.id)}
                                    className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors shrink-0">
                                    <span className="material-symbols-outlined text-sm">close</span>
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 text-center py-1">
                            Aucun document ajouté · Vous pourrez en ajouter plus tard.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Erreur */}
                  {createError && (
                    <div className="mx-6 mb-2 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                      <span className="material-symbols-outlined text-red-500 text-[15px] shrink-0"
                        style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
                      <p className="text-xs text-red-700">{createError}</p>
                    </div>
                  )}

                  {/* Navigation */}
                  <div className="px-6 py-4 border-t border-slate-100 flex gap-3 shrink-0">
                    {step > 1 && (
                      <button type="button" onClick={() => setStep(s => s - 1)} disabled={creating}
                        className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                        <span className="material-symbols-outlined text-sm">arrow_back</span>
                        Précédent
                      </button>
                    )}
                    <div className="flex-1" />
                    {step < maxStep ? (
                      <button type="button" onClick={() => setStep(s => s + 1)} disabled={!canGoNext()}
                        className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-light transition-colors disabled:opacity-40">
                        Suivant
                        <span className="material-symbols-outlined text-sm">arrow_forward</span>
                      </button>
                    ) : (
                      <button type="button" onClick={handleCreate} disabled={!canGoNext() || creating}
                        className="flex items-center gap-2 px-5 py-2.5 bg-emerald-700 text-white rounded-xl text-sm font-bold hover:bg-emerald-800 transition-colors disabled:opacity-40">
                        {creating ? (
                          <>
                            <span className="material-symbols-outlined text-sm animate-spin">progress_activity</span>
                            Création…
                          </>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-sm"
                              style={{ fontVariationSettings: "'FILL' 1" }}>person_add</span>
                            Créer le compte
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
