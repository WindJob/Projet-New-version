import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import clsx from 'clsx';
import { userAPI, reviewAPI, messageAPI, adminAPI } from '../services/api';

/* ══════════════════════════════════════════════════════════════════════════
   Helpers
══════════════════════════════════════════════════════════════════════════ */

function StarRating({ rating, size = 'base' }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s}
          className={clsx('material-symbols-outlined',
            s <= Math.floor(rating) ? 'text-amber-400'
            : s - 0.5 <= rating   ? 'text-amber-300'
            : 'text-slate-200',
            size === 'sm' ? 'text-sm' : 'text-base'
          )}
          style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
      ))}
    </div>
  );
}

function InteractiveStars({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const labels = ['', 'Mauvais', 'Passable', 'Bien', 'Très bien', 'Excellent'];
  const active = hover || value;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((s) => (
          <button key={s} type="button"
            onClick={() => onChange(s)}
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(0)}
            className="transition-transform hover:scale-125 focus:outline-none"
          >
            <span className={clsx('material-symbols-outlined text-[36px]', active >= s ? 'text-amber-400' : 'text-slate-200')}
              style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
          </button>
        ))}
      </div>
      {active > 0 && <span className="text-sm font-semibold text-amber-500">{labels[active]}</span>}
    </div>
  );
}

function getVideoEmbed(url) {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

function formatBytes(b) {
  if (!b) return '';
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} Ko`;
  return `${(b / 1024 / 1024).toFixed(1)} Mo`;
}

/* ── Document type config ─────────────────────────────────────────────── */
const DOC_CFG = {
  cv:            { label: 'CV / Résumé',    icon: 'description',       bg: 'bg-blue-50',   border: 'border-blue-100',   icon_color: 'text-blue-500',   badge: 'bg-blue-50 text-blue-600 border-blue-100',      bar: 'bg-blue-500'   },
  diplome:       { label: 'Diplôme',         icon: 'school',            bg: 'bg-purple-50', border: 'border-purple-100', icon_color: 'text-purple-500', badge: 'bg-purple-50 text-purple-600 border-purple-100', bar: 'bg-purple-500' },
  certification: { label: 'Certification',   icon: 'workspace_premium', bg: 'bg-amber-50',  border: 'border-amber-100',  icon_color: 'text-amber-500',  badge: 'bg-amber-50 text-amber-600 border-amber-100',   bar: 'bg-amber-500'  },
  attestation:   { label: 'Attestation',     icon: 'verified',          bg: 'bg-green-50',  border: 'border-green-100',  icon_color: 'text-green-600',  badge: 'bg-green-50 text-green-700 border-green-100',   bar: 'bg-green-500'  },
  portfolio_pdf: { label: 'Portfolio PDF',   icon: 'picture_as_pdf',    bg: 'bg-red-50',    border: 'border-red-100',    icon_color: 'text-red-500',    badge: 'bg-red-50 text-red-600 border-red-100',         bar: 'bg-red-500'    },
  autre:         { label: 'Document',        icon: 'attach_file',       bg: 'bg-slate-50',  border: 'border-slate-200',  icon_color: 'text-slate-400',  badge: 'bg-slate-50 text-slate-500 border-slate-200',   bar: 'bg-slate-400'  },
};

/* ── PDF Viewer modal ─────────────────────────────────────────────────── */
function PdfModal({ doc, onClose }) {
  if (!doc) return null;
  const cfg = DOC_CFG[doc.type] || DOC_CFG.autre;
  return (
    <div className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-4xl flex flex-col shadow-2xl overflow-hidden"
        style={{ height: '90vh' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-5 py-3 border-b border-slate-100 shrink-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg} ${cfg.border} border`}>
            <span className={`material-symbols-outlined text-[18px] ${cfg.icon_color}`}
              style={{ fontVariationSettings: "'FILL' 1" }}>{cfg.icon}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-slate-800 text-sm truncate">{doc.name}</p>
            <p className="text-[11px] text-slate-400">{cfg.label}{doc.file_name ? ` · ${doc.file_name}` : ''}</p>
          </div>
          <a href={doc.url} download={doc.file_name || `${doc.name}.pdf`}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-medium hover:bg-slate-700 transition-colors shrink-0">
            <span className="material-symbols-outlined text-[14px]">download</span>Télécharger
          </a>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
        <iframe src={doc.url} title={doc.name} className="flex-1 w-full border-0 bg-slate-50" />
      </div>
    </div>
  );
}

/* ── Image lightbox ───────────────────────────────────────────────────── */
function Lightbox({ src, onClose }) {
  if (!src) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={onClose}>
      <button className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors" onClick={onClose}>
        <span className="material-symbols-outlined">close</span>
      </button>
      <img src={src} alt="" className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl" onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

/* ── Report modal ─────────────────────────────────────────────────────── */
const REPORT_REASONS = [
  'Fausses informations',
  'Comportement inapproprié',
  'Profil frauduleux',
  'Escroquerie / Arnaque',
  'Qualité de service insuffisante',
  'Autre',
];

function ReportModal({ providerId, providerName, onClose }) {
  const [reasons,     setReasons]     = useState([]);
  const [description, setDescription] = useState('');
  const [submitting,  setSubmitting]  = useState(false);
  const [submitted,   setSubmitted]   = useState(false);
  const [error,       setError]       = useState('');

  const toggleReason = (r) =>
    setReasons((prev) => prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (reasons.length === 0) { setError('Veuillez sélectionner au moins un motif.'); return; }
    setSubmitting(true); setError('');
    try {
      await adminAPI.createReport({
        provider_id: providerId,
        reason: reasons.join(', '),
        reasons,
        description: description.trim(),
      });
      setSubmitted(true);
    } catch {
      setError("Erreur lors de l'envoi du signalement.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-red-500 text-[18px]"
              style={{ fontVariationSettings: "'FILL' 1" }}>flag</span>
          </div>
          <div className="flex-1">
            <p className="font-bold text-slate-900 text-sm">Signaler ce prestataire</p>
            <p className="text-xs text-slate-400">{providerName}</p>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-emerald-600 text-3xl"
                style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
            </div>
            <p className="font-bold text-slate-900 mb-1">Signalement envoyé</p>
            <p className="text-sm text-slate-500 mb-5">Notre équipe examinera ce signalement dans les plus brefs délais.</p>
            <button onClick={onClose}
              className="px-5 py-2.5 bg-slate-800 text-white rounded-xl text-sm font-semibold hover:bg-slate-700 transition-colors">
              Fermer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Motif(s) du signalement</p>
              <div className="space-y-2">
                {REPORT_REASONS.map((r) => (
                  <label key={r}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-red-200 hover:bg-red-50/30 cursor-pointer transition-colors group">
                    <input type="checkbox" checked={reasons.includes(r)} onChange={() => toggleReason(r)}
                      className="w-4 h-4 rounded border-slate-300 text-red-500 focus:ring-red-400 cursor-pointer" />
                    <span className="text-sm text-slate-700 group-hover:text-slate-900">{r}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Détails supplémentaires <span className="font-normal normal-case text-slate-400">(optionnel)</span>
              </label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                rows={3} maxLength={500}
                placeholder="Décrivez le problème en détail…"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none resize-none text-sm placeholder:text-slate-400 transition-all" />
            </div>
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-red-600 text-sm">
                <span className="material-symbols-outlined text-[15px] shrink-0">error</span>{error}
              </div>
            )}
            <div className="flex items-center gap-3 pt-1">
              <button type="button" onClick={onClose}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                Annuler
              </button>
              <button type="submit" disabled={submitting || reasons.length === 0}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                {submitting
                  ? <><span className="material-symbols-outlined text-[14px] animate-spin">progress_activity</span>Envoi…</>
                  : <><span className="material-symbols-outlined text-[14px]">send</span>Envoyer</>}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   Main component
══════════════════════════════════════════════════════════════════════════ */

export default function ProviderProfile() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const { user: currentUser, isAuthenticated } = useSelector((s) => s.auth);

  const [activeTab,  setActiveTab]  = useState('profil');
  const [provider,   setProvider]   = useState(null);
  const [reviews,    setReviews]    = useState([]);
  const [rating,     setRating]     = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [contacting, setContacting] = useState(false);
  const [lightbox,    setLightbox]    = useState(null);
  const [pdfModal,    setPdfModal]    = useState(null);
  const [reportModal, setReportModal] = useState(false);

  /* review form */
  const [reviewRating,     setReviewRating]     = useState(0);
  const [reviewComment,    setReviewComment]    = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess,    setReviewSuccess]    = useState(false);
  const [reviewError,      setReviewError]      = useState('');

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true); setError(null);
      try {
        const [provRes, ratingRes, reviewsRes] = await Promise.all([
          userAPI.getProvider(id),
          reviewAPI.getProviderRating(id),
          reviewAPI.getProviderReviews(id, { limit: 20 }),
        ]);
        setProvider(provRes.data);
        setRating(ratingRes.data);
        setReviews(reviewsRes.data?.results || []);
      } catch { setError('Prestataire introuvable.'); }
      finally   { setLoading(false); }
    })();
  }, [id]);

  const hasReviewed = useMemo(() => reviews.some((r) => r.client_id === currentUser?.id), [reviews, currentUser]);
  const isClient    = isAuthenticated && currentUser?.role === 'client';

  const handleContact = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
    setContacting(true);
    try {
      const res = await messageAPI.createConversation({
        participant1_id: currentUser.id,
        participant2_id: provider.user_id,
        subject: `Contact avec ${provider.full_name || 'Prestataire'}`,
      });
      navigate('/messages', { state: { convId: res.data.id } });
    } catch { setContacting(false); }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (reviewRating === 0) { setReviewError('Veuillez sélectionner une note.'); return; }
    if (!reviewComment.trim()) { setReviewError('Veuillez écrire un commentaire.'); return; }
    setSubmittingReview(true); setReviewError('');
    try {
      const res = await reviewAPI.createReview({
        provider_id: parseInt(id), client_id: currentUser.id,
        rating: reviewRating, comment: reviewComment.trim(),
      });
      setReviews((prev) => [res.data, ...prev]);
      setRating((prev) => prev ? {
        ...prev,
        total_reviews:  (prev.total_reviews || 0) + 1,
        average_rating: ((prev.average_rating * (prev.total_reviews || 0)) + reviewRating) / ((prev.total_reviews || 0) + 1),
      } : prev);
      setReviewSuccess(true); setReviewRating(0); setReviewComment('');
    } catch { setReviewError("Erreur lors de l'envoi."); }
    finally   { setSubmittingReview(false); }
  };

  /* ── Loading / Error ── */
  if (loading) return (
    <div className="pt-16 min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
          <span className="material-symbols-outlined text-emerald-600 text-2xl animate-spin">progress_activity</span>
        </div>
        <p className="text-sm text-slate-400">Chargement du profil…</p>
      </div>
    </div>
  );
  if (error || !provider) return (
    <div className="pt-16 min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center">
        <span className="material-symbols-outlined text-4xl text-slate-300">person_off</span>
      </div>
      <p className="text-slate-500 font-medium">{error || 'Prestataire introuvable'}</p>
      <Link to="/search" className="px-5 py-2.5 bg-emerald-700 text-white rounded-xl text-sm font-semibold hover:bg-emerald-800 transition-colors">
        Retour à la recherche
      </Link>
    </div>
  );

  const p = provider;
  const initials = p.full_name
    ? p.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '??';

  /* ── Data derived from provider ── */
  const portfolioImages = (p.portfolio || []).filter((i) => i.type === 'image');
  const portfolioVideos = (p.portfolio || []).filter((i) => i.type === 'video');

  const allDocuments = (() => {
    const docs = [];
    if (Array.isArray(p.documents) && p.documents.length > 0) docs.push(...p.documents);
    (p.diplomas || []).forEach((d) => docs.push({
      id: d.id, name: d.degree, type: 'diplome',
      url: d.pdf_url, file_name: d.pdf_name,
      meta: `${d.school || ''}${d.year ? ' · ' + d.year : ''}`,
    }));
    (p.certs || p.certifications_docs || []).forEach((c) => docs.push({
      id: c.id, name: c.name, type: 'certification',
      url: c.pdf_url, file_name: c.pdf_name,
      meta: `${c.issuer || ''}${c.year ? ' · ' + c.year : ''}`,
    }));
    return docs;
  })();

  const docGroups = allDocuments.reduce((acc, doc) => {
    const t = doc.type || 'autre';
    if (!acc[t]) acc[t] = [];
    acc[t].push(doc);
    return acc;
  }, {});
  const docTypeOrder = ['cv', 'diplome', 'certification', 'attestation', 'portfolio_pdf', 'autre'];

  const hasPresentation = !!(p.presentation?.trim());
  const hasPortfolio    = portfolioImages.length > 0 || portfolioVideos.length > 0;
  const hasDocs         = allDocuments.length > 0;
  const hasMedia        = hasPresentation || portfolioImages.length > 0 || portfolioVideos.length > 0;

  const tabs = [
    { id: 'profil',       label: 'Profil & Documents',                                      icon: 'person_search' },
    { id: 'realisations', label: `Projets & Réalisations${(p.portfolio || []).length > 0 ? ` (${(p.portfolio || []).length})` : ''}`, icon: 'grid_view' },
    ...(hasMedia     ? [{ id: 'medias',       label: 'Galerie & Médias',          icon: 'perm_media'   }] : []),
    { id: 'avis',         label: `Avis (${rating?.total_reviews || 0})`,                     icon: 'star_rate'    },
  ];

  return (
    <div className="pt-16 min-h-screen bg-slate-50">

      <Lightbox src={lightbox} onClose={() => setLightbox(null)} />
      <PdfModal doc={pdfModal} onClose={() => setPdfModal(null)} />
      {reportModal && (
        <ReportModal
          providerId={parseInt(id)}
          providerName={p.full_name || 'Prestataire'}
          onClose={() => setReportModal(false)}
        />
      )}

      {/* ── Cover banner ─────────────────────────────────────────────── */}
      <div className="h-48 bg-gradient-to-br from-emerald-900 via-emerald-800 to-slate-900 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-72 h-72 bg-slate-600/20 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[2px] bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto px-6 h-full flex flex-col justify-between py-6">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm">
            <Link to="/search" className="text-white/50 hover:text-white/80 transition-colors">Experts</Link>
            <span className="material-symbols-outlined text-white/30 text-sm">chevron_right</span>
            <span className="text-white/80 font-medium truncate max-w-xs">{p.full_name || 'Prestataire'}</span>
          </div>
          {/* Category tag */}
          {p.category && (
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 border border-white/15 rounded-full text-white/70 text-xs font-medium backdrop-blur-sm">
                <span className="material-symbols-outlined text-[12px]">category</span>
                {p.category}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 pb-14">

        {/* ── Hero card ─────────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg -mt-12 relative z-10 mb-8">
          <div className="p-7 pb-0">
            <div className="flex items-start gap-5">

              {/* Avatar */}
              <div className="shrink-0 -mt-16">
                {p.avatar_url ? (
                  <img src={p.avatar_url} alt={p.full_name}
                    className="w-24 h-24 rounded-2xl object-cover border-4 border-white shadow-lg" />
                ) : (
                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 flex items-center justify-center text-white text-3xl font-bold border-4 border-white shadow-lg">
                    {initials}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0 pt-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h1 className="text-2xl font-black text-slate-900 leading-tight">{p.full_name || 'Prestataire'}</h1>
                      {p.verification_status === 'verified' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-semibold shrink-0">
                          <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                          Vérifié
                        </span>
                      )}
                      {p.is_available && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-green-50 text-green-700 border border-green-200 rounded-full text-xs font-semibold shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse inline-block" />
                          Disponible
                        </span>
                      )}
                    </div>
                    {p.title && <p className="text-slate-500 font-medium mb-2">{p.title}</p>}
                    <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
                      {(p.city || p.location) && (
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                          {[p.city, p.country].filter(Boolean).join(', ') || p.location}
                        </span>
                      )}
                      {p.experience_years > 0 && (
                        <span className="flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">work_history</span>
                          {p.experience_years} an{p.experience_years > 1 ? 's' : ''} d'expérience
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-3xl font-black text-slate-900 leading-none">{(p.hourly_rate || 0).toLocaleString('fr-FR')}</p>
                    <p className="text-xs text-slate-400 mt-0.5">FCFA / heure</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 mt-3">
                  <StarRating rating={rating?.average_rating || 0} />
                  <span className="font-bold text-slate-700">{(rating?.average_rating || 0).toFixed(1)}</span>
                  <span className="text-sm text-slate-400">({rating?.total_reviews || 0} avis)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats mini-bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-100 border-t border-slate-100 mt-6 overflow-hidden rounded-b-2xl">
            {[
              { icon: 'star',          label: 'Note',        value: `${(rating?.average_rating || 0).toFixed(1)} / 5`, color: 'text-amber-500'   },
              { icon: 'task_alt',      label: 'Missions',    value: p.completed_missions > 0 ? String(p.completed_missions) : 'N/A', color: 'text-emerald-600' },
              { icon: 'schedule',      label: 'Réponse',     value: p.response_time || '< 24h', color: 'text-blue-500'    },
              { icon: 'folder_open',   label: 'Documents',   value: String(allDocuments.length), color: 'text-purple-500'  },
            ].map(({ icon, label, value, color }) => (
              <div key={label} className="flex flex-col items-center py-4 px-3">
                <span className={`material-symbols-outlined text-[20px] mb-1 ${color}`}
                  style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                <p className="font-bold text-slate-900 text-sm leading-none mb-0.5">{value}</p>
                <p className="text-[11px] text-slate-400">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Main grid ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ════════════════════════════════════════════════════════════
              Left — Tabs
          ════════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">

              {/* Tab bar */}
              <div className="flex border-b border-slate-100 overflow-x-auto scrollbar-none">
                {tabs.map((tab) => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className={clsx(
                      'flex items-center gap-2 shrink-0 py-4 px-5 text-sm font-semibold transition-all whitespace-nowrap border-b-2',
                      activeTab === tab.id
                        ? 'text-emerald-700 border-emerald-600 bg-emerald-50/50'
                        : 'text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-50'
                    )}>
                    <span className={clsx('material-symbols-outlined text-[15px]',
                      activeTab === tab.id ? 'text-emerald-600' : 'text-slate-400')}
                      style={activeTab === tab.id ? { fontVariationSettings: "'FILL' 1" } : {}}>
                      {tab.icon}
                    </span>
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-7">

                {/* ══════════════════════════════════════════════════════
                    Tab — Profil & Documents
                ══════════════════════════════════════════════════════ */}
                {activeTab === 'profil' && (
                  <div className="space-y-8">

                    {/* Bio */}
                    {(p.bio || p.presentation) && (
                      <section>
                        <SectionTitle icon="person" label="À propos" />
                        <p className="text-slate-600 leading-relaxed text-sm whitespace-pre-wrap">
                          {p.bio || p.presentation?.slice(0, 400) + (p.presentation?.length > 400 ? '…' : '')}
                        </p>
                      </section>
                    )}

                    {/* Compétences */}
                    {(p.skills || []).length > 0 && (
                      <section>
                        <SectionTitle icon="build" label="Compétences" />
                        <div className="flex flex-wrap gap-2">
                          {p.skills.map((s) => (
                            <span key={s} className="px-3 py-1 bg-slate-100 text-slate-700 text-sm rounded-full font-medium border border-slate-200 hover:bg-slate-200 transition-colors">{s}</span>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* Langues */}
                    {(p.languages || []).length > 0 && (
                      <section>
                        <SectionTitle icon="language" label="Langues" />
                        <div className="flex flex-wrap gap-2">
                          {p.languages.map((l) => (
                            <span key={l} className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 text-sm rounded-full border border-blue-100">
                              <span className="material-symbols-outlined text-[12px]">translate</span>{l}
                            </span>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* Téléphone — toujours affiché */}
                    <section>
                      <SectionTitle icon="phone" label="Contact direct" />
                      {p.phone ? (
                        <a href={`tel:${p.phone}`}
                          className="inline-flex items-center gap-3 px-5 py-3.5 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-colors group">
                          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-white text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>phone</span>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider mb-0.5">Téléphone</p>
                            <p className="text-base font-bold text-emerald-900 group-hover:text-emerald-700 tracking-wide">{p.phone}</p>
                          </div>
                          <span className="material-symbols-outlined text-emerald-400 text-[16px] ml-2 group-hover:text-emerald-600 transition-colors">call</span>
                        </a>
                      ) : (
                        <div className="flex items-center gap-2.5 px-4 py-3 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-sm text-slate-400">
                          <span className="material-symbols-outlined text-[16px] text-slate-300">phone_disabled</span>
                          Numéro de téléphone non renseigné
                        </div>
                      )}
                    </section>

                    {/* Informations professionnelles */}
                    <section>
                      <SectionTitle icon="work" label="Informations professionnelles" />
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {p.category && <InfoCard icon="category"    label="Domaine"          value={p.category} />}
                        {p.experience_years > 0 && <InfoCard icon="work_history" label="Expérience" value={`${p.experience_years} an${p.experience_years > 1 ? 's' : ''}`} />}
                        {p.response_time   && <InfoCard icon="schedule"    label="Temps de réponse" value={p.response_time} />}
                        {p.daily_rate > 0  && <InfoCard icon="payments"    label="Tarif journalier" value={`${p.daily_rate.toLocaleString('fr-FR')} FCFA`} />}
                        {(p.city || p.country) && <InfoCard icon="location_on"  label="Localisation" value={[p.city, p.country].filter(Boolean).join(', ')} />}
                        <InfoCard icon={p.is_available ? 'check_circle' : 'cancel'} label="Disponibilité"
                          value={p.is_available ? 'Disponible' : 'Indisponible'}
                          valueClass={p.is_available ? 'text-emerald-600 font-semibold' : 'text-slate-400'} />
                      </div>
                    </section>

                    {/* Contact & Liens (site web, réseaux) */}
                    {(p.website || p.linkedin || p.github || p.behance) && (
                      <section>
                        <SectionTitle icon="link" label="Liens professionnels" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {p.website  && <InfoRow icon="public"  label="Site web"  value={p.website.replace(/^https?:\/\//, '')} href={p.website} external />}
                          {p.linkedin && <InfoRow icon="link"    label="LinkedIn"  value="Profil LinkedIn" href={p.linkedin} external />}
                          {p.github   && <InfoRow icon="code"    label="GitHub"    value="Profil GitHub"   href={p.github}   external />}
                          {p.behance  && <InfoRow icon="palette" label="Behance"   value="Profil Behance"  href={p.behance}  external />}
                        </div>
                      </section>
                    )}

                    {/* Certifications (texte) */}
                    {(p.certifications || []).length > 0 && (
                      <section>
                        <SectionTitle icon="workspace_premium" label="Certifications" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {p.certifications.map((c, i) => (
                            <div key={i} className="flex items-center gap-2.5 px-3 py-2.5 bg-amber-50 border border-amber-100 rounded-lg">
                              <span className="material-symbols-outlined text-amber-500 text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
                              <span className="text-sm text-slate-700 font-medium">{c}</span>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* ── Documents officiels (inline dans ce tab) ────── */}
                    {hasDocs ? (
                      <section>
                        <div className="flex items-center justify-between mb-5">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[18px] text-emerald-600" style={{ fontVariationSettings: "'FILL' 1" }}>folder_special</span>
                            <h3 className="font-bold text-slate-800">Documents officiels</h3>
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-full">{allDocuments.length}</span>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl mb-5">
                          <span className="material-symbols-outlined text-blue-500 text-[18px] mt-0.5 shrink-0"
                            style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
                          <p className="text-xs text-blue-700 leading-relaxed">
                            Ces documents ont été déposés par le prestataire dans son dossier professionnel. Cliquez sur <strong>Consulter</strong> pour ouvrir ou télécharger chaque document.
                          </p>
                        </div>

                        <div className="space-y-6">
                          {docTypeOrder.map((type) => {
                            const docs = docGroups[type];
                            if (!docs || docs.length === 0) return null;
                            const cfg = DOC_CFG[type] || DOC_CFG.autre;
                            return (
                              <div key={type}>
                                <div className="flex items-center gap-2 mb-3">
                                  <span className={`material-symbols-outlined text-[16px] ${cfg.icon_color}`}
                                    style={{ fontVariationSettings: "'FILL' 1" }}>{cfg.icon}</span>
                                  <span className="text-sm font-bold text-slate-700">{cfg.label}s</span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.badge}`}>{docs.length}</span>
                                </div>
                                <div className="space-y-2.5">
                                  {docs.map((doc, idx) => (
                                    <div key={doc.id || idx}
                                      className="group flex items-center gap-4 p-4 bg-white border border-slate-200 rounded-xl relative overflow-hidden hover:border-slate-300 hover:shadow-sm transition-all cursor-default">
                                      {/* Colored left border */}
                                      <div className={`absolute left-0 top-0 bottom-0 w-1 ${cfg.bar} rounded-l-xl`} />
                                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg} border ${cfg.border} ml-2`}>
                                        <span className={`material-symbols-outlined text-[20px] ${cfg.icon_color}`}
                                          style={{ fontVariationSettings: "'FILL' 1" }}>{cfg.icon}</span>
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="font-semibold text-slate-800 text-sm truncate">{doc.name}</p>
                                        <div className="flex items-center flex-wrap gap-2 mt-0.5">
                                          {doc.meta && <span className="text-xs text-slate-400">{doc.meta}</span>}
                                          {doc.file_name && !doc.meta && <span className="text-xs text-slate-400">{doc.file_name}</span>}
                                          {doc.size > 0 && <span className="text-[11px] text-slate-300">· {formatBytes(doc.size)}</span>}
                                          <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${cfg.badge}`}>{cfg.label}</span>
                                        </div>
                                      </div>
                                      {doc.url ? (
                                        <div className="flex items-center gap-2 shrink-0">
                                          <button
                                            onClick={() => setPdfModal(doc)}
                                            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${cfg.bg} ${cfg.border} ${cfg.icon_color} hover:shadow-sm hover:opacity-90`}>
                                            <span className="material-symbols-outlined text-[13px]">visibility</span>
                                            Consulter
                                          </button>
                                          <a href={doc.url} download={doc.file_name || `${doc.name}.pdf`}
                                            className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors opacity-0 group-hover:opacity-100">
                                            <span className="material-symbols-outlined text-[15px]">download</span>
                                          </a>
                                        </div>
                                      ) : (
                                        <span className="text-xs text-slate-300 italic shrink-0">Aucun fichier</span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    ) : (
                      !p.bio && !p.presentation && !(p.skills?.length) && !(p.languages?.length)
                        ? <EmptyState icon="person" text="Aucune information complémentaire renseignée." />
                        : (
                          <div className="mt-2 p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center">
                            <span className="material-symbols-outlined text-2xl text-slate-300 block mb-1">folder_open</span>
                            <p className="text-sm text-slate-400">Aucun document partagé par ce prestataire.</p>
                          </div>
                        )
                    )}
                  </div>
                )}

                {/* ══════════════════════════════════════════════════════
                    Tab — Projets & Réalisations
                ══════════════════════════════════════════════════════ */}
                {activeTab === 'realisations' && (
                  <div className="space-y-10">

                    {portfolioImages.length > 0 && (
                      <section>
                        <SectionTitle icon="grid_view" label={`Projets & Réalisations — Photos (${portfolioImages.length})`} />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          {portfolioImages.map((item, idx) => (
                            <div key={idx} className="group rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300">
                              {/* Cover image */}
                              <div className="aspect-video overflow-hidden cursor-zoom-in relative bg-slate-100"
                                onClick={() => setLightbox(item.url)}>
                                <img src={item.url} alt={item.title || `Réalisation ${idx + 1}`}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                {/* Overlay on hover */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                                  <div className="flex items-center gap-2 text-white">
                                    <span className="material-symbols-outlined text-xl">zoom_in</span>
                                    <span className="text-sm font-semibold">Voir en grand</span>
                                  </div>
                                </div>
                              </div>
                              {(item.title || item.description || (item.tags?.length > 0) || item.client || item.date) && (
                                <div className="p-4">
                                  {item.title && <p className="font-bold text-slate-900 mb-1">{item.title}</p>}
                                  {item.description && <p className="text-sm text-slate-500 leading-relaxed mb-3 line-clamp-2">{item.description}</p>}
                                  {/* Tags */}
                                  {(item.tags || []).length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 mb-3">
                                      {item.tags.map((tag) => (
                                        <span key={tag} className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[11px] rounded-full border border-emerald-100 font-medium">{tag}</span>
                                      ))}
                                    </div>
                                  )}
                                  {/* Meta */}
                                  {(item.client || item.date) && (
                                    <div className="flex items-center gap-4 text-[11px] text-slate-400 border-t border-slate-100 pt-3 mt-2">
                                      {item.client && (
                                        <span className="flex items-center gap-1">
                                          <span className="material-symbols-outlined text-[12px]">business</span>
                                          {item.client}
                                        </span>
                                      )}
                                      {item.date && (
                                        <span className="flex items-center gap-1">
                                          <span className="material-symbols-outlined text-[12px]">calendar_today</span>
                                          {item.date}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {portfolioVideos.length > 0 && (
                      <section>
                        <SectionTitle icon="play_circle" label={`Vidéos de présentation (${portfolioVideos.length})`} />
                        <div className="space-y-5">
                          {portfolioVideos.map((item, idx) => {
                            const embed = item.embed || getVideoEmbed(item.url);
                            return (
                              <div key={idx} className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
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
                                  <div className="px-5 py-4 border-t border-slate-100">
                                    {item.title && <p className="font-bold text-slate-800 mb-1">{item.title}</p>}
                                    {item.description && <p className="text-sm text-slate-500 leading-relaxed">{item.description}</p>}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    )}

                    {!hasPortfolio && (
                      <div className="text-center py-16">
                        <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-5">
                          <span className="material-symbols-outlined text-4xl text-slate-300">grid_view</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-500 mb-1">Aucun projet ou réalisation publiés</p>
                        <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                          Ce prestataire n'a pas encore partagé de projets ou réalisations. Contactez-le directement pour voir des exemples de travaux.
                        </p>
                        <button
                          onClick={handleContact}
                          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 text-white rounded-xl text-sm font-semibold hover:bg-emerald-800 transition-colors shadow-md shadow-emerald-700/20"
                        >
                          <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
                          Contacter le prestataire
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* ══════════════════════════════════════════════════════
                    Tab — Galerie & Médias
                ══════════════════════════════════════════════════════ */}
                {activeTab === 'medias' && (
                  <div className="space-y-10">

                    {/* Présentation détaillée */}
                    {hasPresentation && (
                      <section>
                        <SectionTitle icon="article" label="Présentation détaillée" />
                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5">
                          <p className="text-slate-600 leading-relaxed text-sm whitespace-pre-wrap">{p.presentation}</p>
                        </div>
                      </section>
                    )}

                    {/* Galerie photos — masonry */}
                    {portfolioImages.length > 0 && (
                      <section>
                        <SectionTitle icon="photo_library" label={`Galerie photos (${portfolioImages.length})`} />
                        <div className="columns-2 sm:columns-3 gap-3">
                          {portfolioImages.map((item, idx) => (
                            <div key={idx}
                              className="break-inside-avoid mb-3 group relative rounded-xl overflow-hidden cursor-zoom-in border border-slate-200 shadow-sm hover:shadow-md transition-all"
                              onClick={() => setLightbox(item.url)}>
                              <img src={item.url} alt={item.title || `Image ${idx + 1}`}
                                className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-300" />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                                <p className="text-white text-xs font-medium line-clamp-2">{item.title || 'Voir en grand'}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {/* Vidéos */}
                    {portfolioVideos.length > 0 && (
                      <section>
                        <SectionTitle icon="smart_display" label={`Vidéos (${portfolioVideos.length})`} />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                          {portfolioVideos.map((item, idx) => {
                            const embed = item.embed || getVideoEmbed(item.url);
                            return (
                              <div key={idx} className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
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
                                        Ouvrir
                                      </a>
                                    </div>
                                  )}
                                </div>
                                {item.title && (
                                  <div className="px-4 py-3 border-t border-slate-100">
                                    <p className="font-semibold text-slate-700 text-sm">{item.title}</p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    )}

                    {!hasMedia && <EmptyState icon="perm_media" text="Aucun média partagé par ce prestataire." />}
                  </div>
                )}

                {/* ══════════════════════════════════════════════════════
                    Tab — Avis
                ══════════════════════════════════════════════════════ */}
                {activeTab === 'avis' && (
                  <div className="space-y-6">

                    {!isAuthenticated && (
                      <div className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-600">
                        <span className="material-symbols-outlined text-slate-400 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span>
                        <p><Link to="/login" className="font-semibold text-emerald-700 hover:underline">Connectez-vous</Link> pour laisser un avis.</p>
                      </div>
                    )}

                    {isClient && !hasReviewed && !reviewSuccess && (
                      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                          <span className="material-symbols-outlined text-amber-400 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>rate_review</span>
                          <h3 className="font-semibold text-slate-800 text-sm">Laisser un avis</h3>
                        </div>
                        <form onSubmit={handleSubmitReview} className="p-6 space-y-5">
                          <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Votre note</label>
                            <InteractiveStars value={reviewRating} onChange={setReviewRating} />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Commentaire</label>
                            <textarea value={reviewComment} onChange={(e) => setReviewComment(e.target.value)}
                              rows={4} maxLength={800}
                              placeholder="Qualité du travail, communication, respect des délais…"
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none resize-none text-sm placeholder:text-slate-400 transition-all" />
                            <p className="text-right text-[11px] text-slate-300 mt-1">{reviewComment.length}/800</p>
                          </div>
                          {reviewError && (
                            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-red-600 text-sm">
                              <span className="material-symbols-outlined text-[15px] shrink-0">error</span>{reviewError}
                            </div>
                          )}
                          <button type="submit" disabled={submittingReview || reviewRating === 0}
                            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                            {submittingReview
                              ? <><span className="material-symbols-outlined text-[15px] animate-spin">progress_activity</span>Envoi…</>
                              : <><span className="material-symbols-outlined text-[15px]">send</span>Publier</>}
                          </button>
                        </form>
                      </div>
                    )}

                    {reviewSuccess && (
                      <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm font-semibold text-emerald-800">
                        <span className="material-symbols-outlined text-emerald-600 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                        Votre avis a été publié. Merci !
                      </div>
                    )}

                    {isClient && hasReviewed && !reviewSuccess && (
                      <div className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl text-sm text-blue-800">
                        <span className="material-symbols-outlined text-blue-500 text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                        Vous avez déjà évalué ce prestataire.
                      </div>
                    )}

                    {/* Rating summary */}
                    {rating && rating.total_reviews > 0 && (
                      <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl">
                        <div className="flex items-center gap-8">
                          <div className="text-center shrink-0">
                            <p className="text-5xl font-black text-slate-900 leading-none">{(Number(rating.average_rating) || 0).toFixed(1)}</p>
                            <div className="mt-2"><StarRating rating={Number(rating.average_rating) || 0} /></div>
                            <p className="text-xs text-slate-400 mt-1.5">{rating.total_reviews} avis</p>
                          </div>
                          <div className="flex-1 space-y-2">
                            {[5, 4, 3, 2, 1].map((star) => {
                              const count = rating.rating_breakdown?.[String(star)] || 0;
                              const pct   = rating.total_reviews > 0 ? Math.round((count / rating.total_reviews) * 100) : 0;
                              return (
                                <div key={star} className="flex items-center gap-2">
                                  <span className="text-xs text-slate-400 w-3 text-right">{star}</span>
                                  <span className="material-symbols-outlined text-amber-400 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                                  <div className="flex-1 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                    <div className="bg-amber-400 h-1.5 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                                  </div>
                                  <span className="text-xs text-slate-400 w-5 text-right">{count}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Reviews list */}
                    {reviews.length === 0 ? (
                      <EmptyState icon="rate_review" text="Aucun avis pour l'instant. Soyez le premier à évaluer ce prestataire." />
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {reviews.map((r) => (
                          <div key={r.id} className="py-5 first:pt-0 last:pb-0">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center font-bold text-sm text-emerald-800 shrink-0">
                                  {(r.client_name?.[0] || 'C').toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-semibold text-sm text-slate-800">{r.client_name || `Client #${String(r.client_id ?? '').slice(0, 6)}`}</p>
                                  <p className="text-xs text-slate-400">
                                    {new Date(r.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                                  </p>
                                </div>
                              </div>
                              <StarRating rating={r.rating} size="sm" />
                            </div>
                            <p className="text-sm text-slate-600 leading-relaxed pl-12">{r.comment}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          </div>

          {/* ════════════════════════════════════════════════════════════
              Right — Sticky sidebar
          ════════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-4">

              {/* Contact card */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                <div className="text-center mb-5 pb-5 border-b border-slate-100">
                  <p className="text-4xl font-black text-slate-900 leading-none">
                    {(p.hourly_rate || 0).toLocaleString('fr-FR')}
                  </p>
                  <p className="text-sm text-slate-400 mt-1">FCFA / heure</p>
                </div>
                <button onClick={handleContact} disabled={contacting}
                  className="w-full flex items-center justify-center gap-2 py-3.5 bg-emerald-700 text-white rounded-xl font-bold text-sm hover:bg-emerald-800 active:scale-[0.98] transition-all disabled:opacity-60 mb-3 shadow-md shadow-emerald-700/20">
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>{contacting ? 'hourglass_empty' : 'send'}</span>
                  {contacting ? 'Ouverture…' : 'Contacter le prestataire'}
                </button>
                {isClient && !hasReviewed && !reviewSuccess && (
                  <button onClick={() => setActiveTab('avis')}
                    className="w-full flex items-center justify-center gap-2 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors mb-3">
                    <span className="material-symbols-outlined text-amber-400 text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    Laisser un avis
                  </button>
                )}
                {hasDocs && (
                  <button onClick={() => setActiveTab('profil')}
                    className="w-full flex items-center justify-center gap-2 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                    <span className="material-symbols-outlined text-emerald-600 text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>folder_special</span>
                    Voir les documents ({allDocuments.length})
                  </button>
                )}
                {isClient && (
                  <button onClick={() => setReportModal(true)}
                    className="w-full flex items-center justify-center gap-2 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-400 hover:bg-red-50 hover:border-red-200 hover:text-red-500 transition-colors mt-1">
                    <span className="material-symbols-outlined text-[14px]">flag</span>
                    Signaler ce prestataire
                  </button>
                )}
                <div className="mt-5 pt-5 border-t border-slate-100 space-y-2.5">
                  {[
                    { icon: 'schedule',    text: `Répond en ${p.response_time || '< 24h'}` },
                    { icon: 'task_alt',    text: `${p.completion_rate || '100%'} de complétion` },
                    { icon: 'lock',        text: 'Paiement sécurisé par séquestre' },
                    { icon: 'undo',        text: 'Garantie satisfaction 7 jours' },
                  ].map(({ icon, text }) => (
                    <div key={text} className="flex items-center gap-2.5 text-sm text-slate-500">
                      <span className="material-symbols-outlined text-emerald-600 text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                      {text}
                    </div>
                  ))}
                </div>
              </div>

              {/* Verified badge */}
              {p.verification_status === 'verified' && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-emerald-600 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
                    <p className="font-bold text-emerald-900 text-sm">Profil vérifié MENWork</p>
                  </div>
                  <p className="text-xs text-emerald-700 leading-relaxed">
                    Identité et documents validés par notre équipe de vérification.
                  </p>
                </div>
              )}

              {/* Quick stats */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100">Statistiques</h4>
                {[
                  { icon: 'star',          label: 'Note',          value: `${(rating?.average_rating || 0).toFixed(1)} / 5`, color: 'text-amber-500'  },
                  { icon: 'rate_review',   label: 'Avis clients',  value: `${rating?.total_reviews || 0}`,                  color: 'text-blue-500'   },
                  { icon: 'work_history',  label: 'Expérience',    value: p.experience_years > 0 ? `${p.experience_years} ans` : 'N/A', color: 'text-slate-400' },
                  { icon: 'folder_open',   label: 'Documents',     value: `${allDocuments.length}`,                          color: 'text-purple-500' },
                  { icon: 'photo_library', label: 'Réalisations',  value: `${(p.portfolio || []).length}`,                   color: 'text-emerald-600'},
                ].map(({ icon, label, value, color }) => (
                  <div key={label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span className={`material-symbols-outlined text-[15px] ${color}`}>{icon}</span>
                      {label}
                    </div>
                    <span className="text-sm font-bold text-slate-800">{value}</span>
                  </div>
                ))}
              </div>

              {/* Skills preview */}
              {(p.skills || []).length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 pb-2 border-b border-slate-100">Compétences clés</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {p.skills.slice(0, 8).map((s) => (
                      <span key={s} className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-full font-medium hover:bg-slate-200 transition-colors">{s}</span>
                    ))}
                    {p.skills.length > 8 && (
                      <span className="px-2 py-1 bg-slate-100 text-slate-400 text-xs rounded-full">+{p.skills.length - 8}</span>
                    )}
                  </div>
                </div>
              )}

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

/* ── Micro-components ─────────────────────────────────────────────────── */

function SectionTitle({ icon, label }) {
  return (
    <h3 className="flex items-center gap-2 font-bold text-slate-800 text-sm mb-4">
      <span className="material-symbols-outlined text-[16px] text-emerald-600" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
      {label}
    </h3>
  );
}

function InfoRow({ icon, label, value, href, external }) {
  const content = (
    <div className="flex items-center gap-2.5 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors group">
      <span className="material-symbols-outlined text-[15px] text-slate-400">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide leading-none mb-0.5">{label}</p>
        <p className="text-sm text-slate-700 font-medium truncate group-hover:text-emerald-700 transition-colors">{value}</p>
      </div>
      {href && <span className="material-symbols-outlined text-[14px] text-slate-300 group-hover:text-emerald-500 transition-colors shrink-0">open_in_new</span>}
    </div>
  );
  if (!href) return content;
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer">{content}</a>
    : <a href={href}>{content}</a>;
}

function InfoCard({ icon, label, value, valueClass }) {
  return (
    <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl hover:border-slate-200 transition-colors">
      <div className="flex items-center gap-1.5 mb-1.5">
        <span className="material-symbols-outlined text-[13px] text-slate-400">{icon}</span>
        <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">{label}</p>
      </div>
      <p className={clsx('text-sm font-bold text-slate-700', valueClass)}>{value}</p>
    </div>
  );
}

function EmptyState({ icon, text }) {
  return (
    <div className="text-center py-14">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
        <span className="material-symbols-outlined text-3xl text-slate-300">{icon}</span>
      </div>
      <p className="text-sm text-slate-400 max-w-xs mx-auto leading-relaxed">{text}</p>
    </div>
  );
}
