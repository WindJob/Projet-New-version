import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setUserAvatar } from '../store/slices/authSlice';
import Sidebar from '../components/Sidebar';
import { userAPI, authAPI } from '../services/api';

const TABS = [
  { id: 'profile',       label: 'Mon Profil',        icon: 'person'        },
  { id: 'portfolio',     label: 'Portfolio & Médias', icon: 'photo_library' },
  { id: 'security',      label: 'Sécurité',           icon: 'lock'          },
  { id: 'notifications', label: 'Notifications',      icon: 'notifications' },
];

const SERVICE_CATEGORIES = [
  'Informatique & Tech','Design & Créativité','Marketing & Communication',
  'Rédaction & Traduction','Gestion & Conseil','Finance & Comptabilité',
  'Juridique','Formation & Coaching','Audiovisuel & Photo',
  'Architecture & BTP','Santé & Bien-être','Événementiel',
];

const DOC_TYPES = {
  cv:            'CV / Résumé',
  diplome:       'Diplôme',
  certification: 'Certification',
  attestation:   'Attestation',
  portfolio_pdf: 'Portfolio PDF',
  autre:         'Autre document',
};

const DOC_TYPE_COLORS = {
  cv:            'bg-primary-container/10 text-primary border-primary-container/20',
  diplome:       'bg-secondary/10 text-secondary border-secondary/20',
  certification: 'bg-amber-50 text-amber-700 border-amber-200',
  attestation:   'bg-purple-50 text-purple-700 border-purple-200',
  portfolio_pdf: 'bg-blue-50 text-blue-700 border-blue-200',
  autre:         'bg-surface-secondary text-on-surface-variant border-outline',
};

function getVideoEmbed(url) {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

function getVideoPlatform(url) {
  if (!url) return null;
  if (url.includes('youtube') || url.includes('youtu.be')) return 'YouTube';
  if (url.includes('vimeo')) return 'Vimeo';
  return 'Vidéo';
}

function fileToBase64(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function CompletionRing({ pct }) {
  const r = 26;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
      <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="6" />
      <circle cx="32" cy="32" r={r} fill="none" stroke="#6ee7b7" strokeWidth="6"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 0.8s ease' }}
      />
    </svg>
  );
}

export default function ProviderSettings() {
  const { user } = useSelector((s) => s.auth);
  const dispatch  = useDispatch();
  const [activeTab, setActiveTab] = useState('profile');
  const [profileId, setProfileId] = useState(null);
  const [loading,   setLoading]   = useState(true);

  const [form, setForm] = useState({
    full_name: user?.full_name || '', title: '', bio: '',
    hourly_rate: '', daily_rate: '', experience_years: 0,
    category: '', city: '', country: '', skills: '', languages: '',
    phone: '', website: '', linkedin: '', github: '', behance: '',
    response_time: '< 24 heures', is_available: true,
  });
  const [saving,   setSaving]   = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  // Portfolio
  const [avatarUrl,       setAvatarUrl]       = useState('');
  const [presentation,    setPresentation]    = useState('');
  const [portfolio,       setPortfolio]       = useState([]);
  const [documents,       setDocuments]       = useState([]);
  const [showPreview,     setShowPreview]     = useState(false);
  const [showTips,        setShowTips]        = useState(false);
  const [portfolioSaving, setPortfolioSaving] = useState(false);
  const [portfolioMsg,    setPortfolioMsg]    = useState('');
  const [videoUrl,        setVideoUrl]        = useState('');
  const [videoTitle,      setVideoTitle]      = useState('');
  const [lightbox,        setLightbox]        = useState(null);
  const [newDoc,          setNewDoc]          = useState({ name: '', type: 'diplome' });

  const avatarRef     = useRef();
  const heroAvatarRef = useRef();
  const imageRef      = useRef();
  const docRef        = useRef();
  const localVideoRef = useRef();
  const [videoMode, setVideoMode] = useState('url');

  // Security
  const [secForm,    setSecForm]    = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [secError,   setSecError]   = useState('');
  const [secSaving,  setSecSaving]  = useState(false);
  const [showCurrent,  setShowCurrent]  = useState(false);
  const [showNew,      setShowNew]      = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);

  // Notifications
  const [notifs,        setNotifs]        = useState({ messages: true, mission_updates: true, payment_reminders: true, new_opportunities: true });
  const [notifSaved,    setNotifSaved]    = useState(false);
  const [notifChannels, setNotifChannels] = useState({ email: true, push: true, sms: false });
  const [dndEnabled,    setDndEnabled]    = useState(false);
  const [dndFrom,       setDndFrom]       = useState('22:00');
  const [dndTo,         setDndTo]         = useState('08:00');

  useEffect(() => {
    if (!user?.id) return;
    userAPI.getProviderByUser(user.id)
      .then((res) => {
        const p = res.data;
        setProfileId(p.id);
        setForm({
          full_name: p.full_name || user?.full_name || '',
          title: p.title || '', bio: p.bio || '',
          hourly_rate: p.hourly_rate || '', daily_rate: p.daily_rate || '',
          experience_years: p.experience_years || 0, category: p.category || '',
          city: p.city || '', country: p.country || '',
          skills: (p.skills || []).join(', '), languages: (p.languages || []).join(', '),
          phone: p.phone || '', website: p.website || '',
          linkedin: p.linkedin || '', github: p.github || '', behance: p.behance || '',
          response_time: p.response_time || '< 24 heures',
          is_available: p.is_available !== false,
        });
        setAvatarUrl(p.avatar_url || '');
        if (p.avatar_url) dispatch(setUserAvatar(p.avatar_url));
        setPresentation(p.presentation || '');
        setPortfolio(p.portfolio || []);
        setDocuments(p.documents || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id, user?.full_name]);

  const splitList  = (str) => str.split(',').map((s) => s.trim()).filter(Boolean);
  const skillsList = useMemo(() => splitList(form.skills),    [form.skills]);   // eslint-disable-line
  const langsList  = useMemo(() => splitList(form.languages), [form.languages]); // eslint-disable-line

  const profileCompletion = useMemo(() => {
    const checks = [
      form.full_name.trim().length > 0, form.title.trim().length > 0,
      form.bio.trim().length >= 30, Number(form.hourly_rate) > 0,
      form.city.trim().length > 0 && form.country.trim().length > 0,
      skillsList.length > 0, langsList.length > 0, !!avatarUrl, form.phone.trim().length > 0,
    ];
    return Math.round(checks.filter(Boolean).length / checks.length * 100);
  }, [form, avatarUrl, skillsList, langsList]);

  const completionItems = useMemo(() => [
    { label: 'Nom complet',            done: form.full_name.trim().length > 0 },
    { label: 'Titre professionnel',     done: form.title.trim().length > 0     },
    { label: 'Biographie (≥ 30 car.)',  done: form.bio.trim().length >= 30     },
    { label: 'Tarif horaire',           done: Number(form.hourly_rate) > 0     },
    { label: 'Ville & Pays',            done: form.city.trim().length > 0 && form.country.trim().length > 0 },
    { label: 'Compétences',             done: skillsList.length > 0            },
    { label: 'Langues',                 done: langsList.length > 0             },
    { label: 'Photo de profil',         done: !!avatarUrl                      },
    { label: 'Téléphone',               done: form.phone.trim().length > 0     },
  ], [form, avatarUrl, skillsList, langsList]);

  const passwordStrength = useMemo(() => {
    const p = secForm.new_password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8)  s++;
    if (p.length >= 12) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  }, [secForm.new_password]);

  const buildFullPayload = (overrides = {}) => ({
    user_id: user?.id,
    full_name: form.full_name, title: form.title, bio: form.bio,
    hourly_rate: Number(form.hourly_rate) || 0, daily_rate: Number(form.daily_rate) || 0,
    experience_years: Number(form.experience_years) || 0, category: form.category,
    city: form.city, country: form.country,
    skills: splitList(form.skills), languages: splitList(form.languages),
    phone: form.phone, website: form.website,
    linkedin: form.linkedin, github: form.github, behance: form.behance,
    response_time: form.response_time, is_available: form.is_available,
    avatar_url: avatarUrl, portfolio, presentation, documents,
    ...overrides,
  });

  const handleProfileSave = async (e) => {
    e.preventDefault(); setSaving(true); setSavedMsg('');
    try {
      if (profileId) await userAPI.updateProviderProfile(profileId, buildFullPayload());
      else { const r = await userAPI.createProviderProfile(buildFullPayload()); setProfileId(r.data.id); }
      dispatch(setUserAvatar(avatarUrl || null));
      setSavedMsg('Profil mis à jour avec succès !');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch { setSavedMsg('Erreur lors de la sauvegarde.'); }
    finally { setSaving(false); }
  };

  const handlePortfolioSave = async () => {
    if (!profileId) { setPortfolioMsg("Enregistrez d'abord votre profil."); return; }
    setPortfolioSaving(true); setPortfolioMsg('');
    try {
      await userAPI.updateProviderProfile(profileId, buildFullPayload());
      dispatch(setUserAvatar(avatarUrl || null));
      setPortfolioMsg('Portfolio sauvegardé avec succès !');
      setTimeout(() => setPortfolioMsg(''), 3000);
    } catch { setPortfolioMsg('Erreur lors de la sauvegarde.'); }
    finally { setPortfolioSaving(false); }
  };

  const handleAvatarFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { alert('La photo doit faire moins de 2 Mo.'); return; }
    setAvatarUrl(await fileToBase64(file));
  };

  const handleImageUpload = async (e) => {
    for (const file of Array.from(e.target.files)) {
      if (file.size > 5 * 1024 * 1024) { alert(`${file.name} dépasse 5 Mo.`); continue; }
      const b64 = await fileToBase64(file);
      setPortfolio((prev) => [...prev, { type: 'image', url: b64, title: '', description: '' }]);
    }
    e.target.value = '';
  };

  const handleAddVideo = () => {
    if (!videoUrl.trim()) return;
    const embed = getVideoEmbed(videoUrl.trim());
    if (!embed) { alert('URL non reconnue. Utilisez YouTube ou Vimeo.'); return; }
    setPortfolio((prev) => [...prev, { type: 'video', url: videoUrl.trim(), embed, title: videoTitle || 'Vidéo', description: '' }]);
    setVideoUrl(''); setVideoTitle('');
  };

  const removePortfolioItem = (idx) => setPortfolio((prev) => prev.filter((_, i) => i !== idx));
  const updateItemMeta      = (idx, key, val) => setPortfolio((prev) => prev.map((item, i) => i === idx ? { ...item, [key]: val } : item));

  const handleDocumentUpload = async (e) => {
    for (const file of Array.from(e.target.files)) {
      if (file.size > 10 * 1024 * 1024) { alert(`${file.name} dépasse 10 Mo.`); continue; }
      const b64 = await fileToBase64(file);
      setDocuments((prev) => [...prev, {
        id: Date.now() + Math.random(),
        name: newDoc.name || file.name.replace(/\.[^/.]+$/, ''),
        type: newDoc.type,
        url: b64, file_name: file.name, size: file.size,
      }]);
    }
    e.target.value = '';
    setNewDoc({ name: '', type: 'diplome' });
  };

  const removeDocument     = (idx) => setDocuments((prev) => prev.filter((_, i) => i !== idx));
  const updateDocMeta      = (idx, key, val) => setDocuments((prev) => prev.map((d, i) => i === idx ? { ...d, [key]: val } : d));

  const handleLocalVideoUpload = async (e) => {
    for (const file of Array.from(e.target.files)) {
      if (file.size > 100 * 1024 * 1024) { alert(`${file.name} dépasse 100 Mo.`); continue; }
      const b64 = await fileToBase64(file);
      setPortfolio((prev) => [...prev, {
        type: 'video', source: 'local',
        url: b64, file_name: file.name, size: file.size,
        title: file.name.replace(/\.[^/.]+$/, ''), description: '',
      }]);
    }
    e.target.value = '';
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault(); setSecError('');
    if (secForm.new_password !== secForm.confirm_password) { setSecError('Les mots de passe ne correspondent pas.'); return; }
    if (secForm.new_password.length < 8) { setSecError('Minimum 8 caractères.'); return; }
    setSecSaving(true);
    try {
      await authAPI.changePassword(user.id, { current_password: secForm.current_password, new_password: secForm.new_password });
      setSecForm({ current_password: '', new_password: '', confirm_password: '' });
      setSavedMsg('Mot de passe modifié avec succès !');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      setSecError(err?.response?.data?.detail === 'Current password is incorrect' ? 'Mot de passe actuel incorrect.' : 'Erreur. Réessayez.');
    } finally { setSecSaving(false); }
  };

  const isVerified  = user?.email_verified !== false;
  const displayName = form.full_name || user?.full_name || 'Prestataire';
  const inp = 'w-full border border-outline-variant/40 rounded-xl px-4 py-2.5 text-sm text-on-surface focus:ring-2 focus:ring-primary-container/20 focus:border-primary-container/60 outline-none bg-white transition-all placeholder-on-surface-variant/40';
  const cardCls = 'bg-white rounded-2xl border border-outline/70 shadow-sm overflow-hidden';

  const portfolioImages = portfolio.filter((i) => i.type === 'image');
  const portfolioVideos = portfolio.filter((i) => i.type === 'video');

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />

      {/* Lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          <button className="absolute top-4 right-4 text-white/60 hover:text-white"><span className="material-symbols-outlined text-3xl">close</span></button>
          <img src={lightbox} alt="Portfolio" className="max-w-full max-h-[90vh] object-contain rounded-xl" onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      <main className="ml-64 flex-1 min-w-0">

        {/* ── Hero ─────────────────────────────────────────── */}
        <div className="relative overflow-hidden px-8 py-10 min-h-[160px]"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1920&q=80)', backgroundSize: 'cover', backgroundPosition: 'center 30%' }}>
          <div className="absolute inset-0 bg-[#1E3A8A]/70" />
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute -bottom-8 left-1/3 w-36 h-36 rounded-full bg-white/5 pointer-events-none" />
          <div className="relative flex items-center gap-6" style={{ textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
            <div className="relative shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="w-20 h-20 rounded-2xl object-cover ring-2 ring-white/30 shadow-card-lg" />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-white font-black text-2xl font-display">
                  {displayName[0].toUpperCase()}
                </div>
              )}
              <button onClick={() => heroAvatarRef.current.click()}
                className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-secondary/15 border-2 border-primary-container flex items-center justify-center shadow-md hover:opacity-90">
                <span className="material-symbols-outlined text-primary text-xs">photo_camera</span>
              </button>
              <input ref={heroAvatarRef} type="file" accept="image/*" onChange={handleAvatarFile} className="hidden" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 mb-1">
                <h1 className="text-white font-black text-xl font-display leading-none truncate">{displayName}</h1>
                {isVerified && <span className="material-symbols-outlined text-secondary-light text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>}
              </div>
              <p className="text-white/55 text-sm truncate">{form.title || <span className="italic opacity-60">Titre non défini</span>}</p>
              <div className="flex items-center gap-3 mt-3 flex-wrap">
                {form.city && <span className="flex items-center gap-1 text-white/50 text-xs"><span className="material-symbols-outlined text-xs">location_on</span>{form.city}{form.country ? `, ${form.country}` : ''}</span>}
                <span className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-semibold ${form.is_available ? 'bg-secondary/20 text-secondary-light' : 'bg-white/10 text-white/40'}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${form.is_available ? 'bg-secondary/15 animate-pulse' : 'bg-white/30'}`} />
                  {form.is_available ? 'Disponible' : 'Non disponible'}
                </span>
              </div>
            </div>
            <div className="shrink-0 flex flex-col items-center gap-1.5">
              <div className="relative">
                <CompletionRing pct={profileCompletion} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-white font-black text-sm">{profileCompletion}<span className="text-[10px] font-bold text-white/50">%</span></span>
                </div>
              </div>
              <span className="text-white/40 text-[10px] font-bold uppercase tracking-wider">Profil</span>
            </div>
          </div>
        </div>

        <div className="px-8 py-6">
          {/* Verification banner */}
          <div className={`flex items-center gap-4 p-4 rounded-2xl border mb-6 ${isVerified ? 'bg-secondary/5 border-secondary/20' : 'bg-amber-50 border-amber-200'}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isVerified ? 'bg-secondary/10' : 'bg-amber-100'}`}>
              <span className={`material-symbols-outlined text-xl ${isVerified ? 'text-secondary' : 'text-amber-500'}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                {isVerified ? 'verified_user' : 'pending'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className={`font-bold text-sm ${isVerified ? 'text-secondary' : 'text-amber-700'}`}>
                {isVerified ? 'Compte vérifié et certifié MENWork' : 'Vérification en attente'}
              </p>
              <p className={`text-xs mt-0.5 truncate ${isVerified ? 'text-on-surface-variant' : 'text-amber-600'}`}>
                {isVerified ? `${user?.full_name} · ${user?.email}` : "Votre dossier est en cours d'examen."}
              </p>
            </div>
            {isVerified && <span className="px-3 py-1.5 bg-secondary/10 text-secondary text-xs font-bold rounded-full border border-secondary/20 shrink-0">Certifié ✓</span>}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 bg-white border border-outline/70 rounded-xl p-1.5 mb-8 w-fit flex-wrap shadow-sm">
            {TABS.map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === tab.id ? 'bg-primary-container text-white shadow-sm' : 'text-on-surface-variant hover:bg-background'}`}>
                <span className="material-symbols-outlined text-base">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── TAB: Mon Profil ──────────────────────────────── */}
          {activeTab === 'profile' && (
            loading ? (
              <div className="flex items-center justify-center py-20">
                <span className="material-symbols-outlined text-4xl text-primary/30 animate-spin">sync</span>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-8 pb-8">
                <form onSubmit={handleProfileSave} className="col-span-2 space-y-5">
                  {/* Identité & Contact */}
                  <div className={cardCls}>
                    <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                        <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>badge</span>
                      </div>
                      <div><h2 className="font-display font-bold text-on-surface text-sm">Identité & Contact</h2><p className="text-xs text-on-surface-variant">Informations de base visibles par les clients</p></div>
                    </div>
                    <div className="p-6 space-y-5">
                      <div className="flex items-center gap-5 p-4 bg-background rounded-xl border border-outline/70">
                        <div className="relative shrink-0">
                          {avatarUrl ? <img src={avatarUrl} alt="Avatar" className="w-16 h-16 rounded-xl object-cover shadow-sm border border-outline/70" /> : <div className="w-16 h-16 rounded-xl bg-primary-container flex items-center justify-center text-white text-xl font-bold font-display shadow-sm">{displayName[0].toUpperCase()}</div>}
                          <button type="button" onClick={() => avatarRef.current.click()} className="absolute -bottom-2 -right-2 w-6 h-6 rounded-full bg-primary-container flex items-center justify-center shadow-md hover:opacity-90"><span className="material-symbols-outlined text-white text-xs">edit</span></button>
                          <input ref={avatarRef} type="file" accept="image/*" onChange={handleAvatarFile} className="hidden" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-on-surface">Photo de profil</p>
                          <p className="text-xs text-on-surface-variant mt-0.5">JPG, PNG – max 2 Mo. Recommandé : 400 × 400 px</p>
                          <div className="flex gap-2 mt-2.5">
                            <button type="button" onClick={() => avatarRef.current.click()} className="px-3 py-1.5 bg-white border border-outline-variant/40 text-on-surface text-xs font-semibold rounded-lg hover:bg-background transition-colors">Changer</button>
                            {avatarUrl && <button type="button" onClick={() => setAvatarUrl('')} className="px-3 py-1.5 border border-error/30 text-error text-xs font-semibold rounded-lg hover:bg-error/5 transition-colors">Supprimer</button>}
                          </div>
                        </div>
                      </div>
                      <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Nom complet <span className="text-error">*</span></label><input type="text" value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} placeholder="Koné Mamadou" className={inp} /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Email</label><div className="relative"><span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">mail</span><input type="email" value={user?.email || ''} readOnly className={`${inp} pl-10 bg-background cursor-not-allowed opacity-70`} /></div></div>
                        <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Téléphone</label><div className="relative"><span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">phone</span><input type="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+225 07 00 00 00" className={`${inp} pl-10`} /></div></div>
                      </div>
                    </div>
                  </div>
                  {/* Présentation */}
                  <div className={cardCls}>
                    <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center"><span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>article</span></div>
                      <div><h2 className="font-display font-bold text-on-surface text-sm">Présentation professionnelle</h2><p className="text-xs text-on-surface-variant">Votre vitrine auprès des clients</p></div>
                    </div>
                    <div className="p-6 space-y-5">
                      <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Titre professionnel <span className="text-error">*</span></label><input type="text" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Développeur Full-Stack Senior · Expert React & Node.js" className={inp} /></div>
                      <div>
                        <div className="flex items-center justify-between mb-1.5"><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Biographie <span className="text-error">*</span></label><span className={`text-xs font-medium ${form.bio.length >= 30 ? 'text-secondary' : 'text-on-surface-variant/50'}`}>{form.bio.length} car.</span></div>
                        <textarea value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} rows={5} placeholder="Décrivez votre parcours, vos expertises et ce qui vous distingue..." className={`${inp} resize-none`} />
                      </div>
                    </div>
                  </div>
                  {/* Activité */}
                  <div className={cardCls}>
                    <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center"><span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>work</span></div>
                      <div><h2 className="font-display font-bold text-on-surface text-sm">Activité professionnelle</h2><p className="text-xs text-on-surface-variant">Catégorie, expérience et tarification</p></div>
                    </div>
                    <div className="p-6 space-y-5">
                      <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Catégorie de service</label><div className="relative"><span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">category</span><select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className={`${inp} pl-10 appearance-none`}><option value="">— Sélectionner —</option>{SERVICE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select><span className="material-symbols-outlined absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base pointer-events-none">expand_more</span></div></div>
                      <div className="grid grid-cols-3 gap-4">
                        <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Expérience</label><div className="relative"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">history_edu</span><input type="number" min="0" max="50" value={form.experience_years} onChange={(e) => setForm((f) => ({ ...f, experience_years: e.target.value }))} placeholder="5" className={`${inp} pl-10`} /></div><p className="text-xs text-on-surface-variant/40 mt-1">années</p></div>
                        <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Tarif horaire</label><div className="relative"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">payments</span><input type="number" value={form.hourly_rate} onChange={(e) => setForm((f) => ({ ...f, hourly_rate: e.target.value }))} placeholder="5 000" className={`${inp} pl-10`} /></div><p className="text-xs text-on-surface-variant/40 mt-1">FCFA / heure</p></div>
                        <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Tarif journalier</label><div className="relative"><span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">calendar_today</span><input type="number" value={form.daily_rate} onChange={(e) => setForm((f) => ({ ...f, daily_rate: e.target.value }))} placeholder="35 000" className={`${inp} pl-10`} /></div><p className="text-xs text-on-surface-variant/40 mt-1">FCFA / jour</p></div>
                      </div>
                    </div>
                  </div>
                  {/* Localisation */}
                  <div className={cardCls}>
                    <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center"><span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span></div>
                      <div><h2 className="font-display font-bold text-on-surface text-sm">Localisation</h2><p className="text-xs text-on-surface-variant">Ville et pays où vous exercez</p></div>
                    </div>
                    <div className="p-6"><div className="grid grid-cols-2 gap-4">
                      <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Ville</label><div className="relative"><span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">apartment</span><input type="text" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} placeholder="Abidjan" className={`${inp} pl-10`} /></div></div>
                      <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Pays</label><div className="relative"><span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">flag</span><input type="text" value={form.country} onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))} placeholder="Côte d'Ivoire" className={`${inp} pl-10`} /></div></div>
                    </div></div>
                  </div>
                  {/* Compétences & Langues */}
                  <div className={cardCls}>
                    <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center"><span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span></div>
                      <div><h2 className="font-display font-bold text-on-surface text-sm">Compétences & Langues</h2></div>
                    </div>
                    <div className="p-6 space-y-5">
                      <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Compétences <span className="text-xs font-normal normal-case text-on-surface-variant/50">(séparées par des virgules)</span></label><input type="text" value={form.skills} onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))} placeholder="React, Python, Figma..." className={inp} />{skillsList.length > 0 && <div className="flex flex-wrap gap-1.5 mt-3">{skillsList.map((s) => <span key={s} className="inline-flex items-center px-2.5 py-1 bg-primary-container/8 border border-primary-container/20 text-primary text-xs font-semibold rounded-full">{s}</span>)}</div>}</div>
                      <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Langues parlées <span className="text-xs font-normal normal-case text-on-surface-variant/50">(séparées par des virgules)</span></label><input type="text" value={form.languages} onChange={(e) => setForm((f) => ({ ...f, languages: e.target.value }))} placeholder="Français, Anglais..." className={inp} />{langsList.length > 0 && <div className="flex flex-wrap gap-1.5 mt-3">{langsList.map((l) => <span key={l} className="inline-flex items-center gap-1 px-2.5 py-1 bg-secondary/8 border border-secondary/20 text-secondary text-xs font-semibold rounded-full"><span className="material-symbols-outlined text-[10px]">translate</span>{l}</span>)}</div>}</div>
                    </div>
                  </div>
                  {/* Liens */}
                  <div className={cardCls}>
                    <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center"><span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>link</span></div>
                      <div><h2 className="font-display font-bold text-on-surface text-sm">Liens professionnels</h2></div>
                    </div>
                    <div className="p-6 space-y-4">
                      {[
                        { key: 'website', icon: 'language', label: 'Site web / Portfolio', placeholder: 'https://monsite.com' },
                        { key: 'linkedin', icon: 'business_center', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/username' },
                        { key: 'github', icon: 'code', label: 'GitHub / GitLab', placeholder: 'https://github.com/username' },
                        { key: 'behance', icon: 'brush', label: 'Behance / Dribbble', placeholder: 'https://behance.net/username' },
                      ].map(({ key, icon, label, placeholder }) => (
                        <div key={key}><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">{label}</label><div className="relative"><span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">{icon}</span><input type="url" value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} placeholder={placeholder} className={`${inp} pl-10`} /></div></div>
                      ))}
                    </div>
                  </div>
                  {/* Disponibilité */}
                  <div className={cardCls}>
                    <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center"><span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>schedule</span></div>
                      <div><h2 className="font-display font-bold text-on-surface text-sm">Disponibilité</h2></div>
                    </div>
                    <div className="p-6 space-y-5">
                      <div className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all ${form.is_available ? 'bg-secondary/5 border-secondary/20' : 'bg-background border-outline/70'}`} onClick={() => setForm((f) => ({ ...f, is_available: !f.is_available }))}>
                        <div className="flex items-center gap-3">
                          <span className={`material-symbols-outlined text-xl ${form.is_available ? 'text-secondary' : 'text-on-surface-variant/40'}`} style={{ fontVariationSettings: "'FILL' 1" }}>{form.is_available ? 'check_circle' : 'cancel'}</span>
                          <div><p className={`text-sm font-bold ${form.is_available ? 'text-secondary' : 'text-on-surface-variant'}`}>{form.is_available ? 'Disponible' : 'Non disponible'}</p><p className="text-xs text-on-surface-variant/50 mt-0.5">{form.is_available ? 'Les clients peuvent vous contacter.' : 'Votre profil reste visible.'}</p></div>
                        </div>
                        <div className={`relative w-11 h-6 rounded-full transition-colors ${form.is_available ? 'bg-secondary' : 'bg-outline-variant/50'}`}><div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${form.is_available ? 'translate-x-6' : 'translate-x-1'}`} /></div>
                      </div>
                      <div><label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Temps de réponse</label><div className="relative"><span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">timer</span><select value={form.response_time} onChange={(e) => setForm((f) => ({ ...f, response_time: e.target.value }))} className={`${inp} pl-10 appearance-none`}>{['< 1 heure', '< 4 heures', '< 24 heures', '< 48 heures'].map((t) => <option key={t}>{t}</option>)}</select><span className="material-symbols-outlined absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 pointer-events-none">expand_more</span></div></div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 pt-2">
                    <button type="submit" disabled={saving} className="flex items-center gap-2 px-8 py-3 bg-primary-container text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-60 transition-opacity shadow-sm">
                      {saving ? <><span className="material-symbols-outlined text-base animate-spin">sync</span>Sauvegarde...</> : <><span className="material-symbols-outlined text-base">save</span>Enregistrer</>}
                    </button>
                    {savedMsg && <span className={`flex items-center gap-1.5 text-sm font-semibold ${savedMsg.includes('succès') ? 'text-secondary' : 'text-error'}`}><span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>{savedMsg.includes('succès') ? 'check_circle' : 'error'}</span>{savedMsg}</span>}
                  </div>
                </form>

                {/* Right sidebar */}
                <div className="col-span-1 space-y-5">
                  <div className={cardCls}>
                    <div className="px-4 py-3 border-b border-outline/50 flex items-center gap-2"><span className="material-symbols-outlined text-primary text-base">preview</span><h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Aperçu du profil</h3></div>
                    <div className="p-5">
                      <div className="rounded-xl border border-outline/70 overflow-hidden">
                        <div className="h-10 bg-gradient-to-br from-primary-container to-primary-container/70 relative"><div className="absolute -bottom-5 left-4">{avatarUrl ? <img src={avatarUrl} alt="" className="w-10 h-10 rounded-xl object-cover ring-2 ring-white shadow-sm" /> : <div className="w-10 h-10 rounded-xl bg-primary-container border-2 border-white flex items-center justify-center text-white font-bold text-sm shadow-sm">{displayName[0].toUpperCase()}</div>}</div>{isVerified && <div className="absolute top-1.5 right-2 flex items-center gap-1 bg-secondary/20 backdrop-blur-sm px-2 py-0.5 rounded-full"><span className="material-symbols-outlined text-secondary-light text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span><span className="text-secondary-light text-[9px] font-bold">Certifié</span></div>}</div>
                        <div className="pt-7 pb-4 px-4"><p className="font-bold text-on-surface text-sm truncate">{form.full_name || <span className="italic opacity-40">Nom complet</span>}</p><p className="text-xs text-on-surface-variant mt-0.5 truncate">{form.title || <span className="italic opacity-50">Titre</span>}</p>{form.city && <p className="text-[11px] text-on-surface-variant/60 mt-1 flex items-center gap-0.5"><span className="material-symbols-outlined text-[11px]">location_on</span>{[form.city, form.country].filter(Boolean).join(', ')}</p>}{skillsList.length > 0 && <div className="flex flex-wrap gap-1 mt-3">{skillsList.slice(0, 4).map((s) => <span key={s} className="text-[10px] px-2 py-0.5 bg-primary-container/8 text-primary rounded-full font-medium">{s}</span>)}{skillsList.length > 4 && <span className="text-[10px] px-2 py-0.5 bg-surface-secondary text-on-surface-variant rounded-full">+{skillsList.length - 4}</span>}</div>}
                        <div className="flex items-center justify-between mt-4 pt-3 border-t border-outline/50">{form.hourly_rate ? <p className="text-sm font-black text-secondary">{Number(form.hourly_rate).toLocaleString('fr-FR')} <span className="text-xs font-semibold text-on-surface-variant">FCFA/h</span></p> : <p className="text-xs text-on-surface-variant/40 italic">Tarif non défini</p>}<span className={`flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-semibold ${form.is_available ? 'bg-secondary/10 text-secondary' : 'bg-surface-secondary text-on-surface-variant/50'}`}><span className={`w-1 h-1 rounded-full ${form.is_available ? 'bg-secondary animate-pulse' : 'bg-on-surface-variant/30'}`} />{form.is_available ? 'Disponible' : 'Non dispo.'}</span></div></div>
                      </div>
                      <p className="text-[10px] text-on-surface-variant/40 text-center mt-3">Aperçu en temps réel</p>
                    </div>
                  </div>
                  <div className={cardCls}>
                    <div className="px-4 py-3 border-b border-outline/50 flex items-center justify-between"><div className="flex items-center gap-2"><span className="material-symbols-outlined text-primary text-base">task_alt</span><h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Complétude</h3></div><span className={`text-xs font-black px-2 py-0.5 rounded-full ${profileCompletion===100?'bg-secondary/10 text-secondary':profileCompletion>=70?'bg-amber-50 text-amber-600':'bg-error/10 text-error'}`}>{profileCompletion}%</span></div>
                    <div className="px-4 pt-3"><div className="h-1.5 bg-outline-variant/20 rounded-full overflow-hidden"><div className={`h-full rounded-full transition-all duration-700 ${profileCompletion===100?'bg-secondary':profileCompletion>=70?'bg-amber-400':'bg-error/70'}`} style={{ width: `${profileCompletion}%` }} /></div></div>
                    <div className="p-4 space-y-2.5">{completionItems.map(({ label, done }) => <div key={label} className="flex items-center gap-2.5"><div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${done?'bg-secondary/10':'bg-outline-variant/15'}`}><span className={`material-symbols-outlined text-xs ${done?'text-secondary':'text-on-surface-variant/30'}`} style={{ fontVariationSettings: "'FILL' 1" }}>{done?'check_circle':'radio_button_unchecked'}</span></div><span className={`text-xs ${done?'text-on-surface font-medium':'text-on-surface-variant/50 line-through'}`}>{label}</span></div>)}</div>
                  </div>
                  <div className="bg-primary-container rounded-2xl p-5 relative overflow-hidden"><div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/5" /><div className="relative"><div className="flex items-center gap-2 mb-3"><span className="material-symbols-outlined text-secondary-light text-base" style={{ fontVariationSettings: "'FILL' 1" }}>lightbulb</span><p className="text-white font-bold text-xs uppercase tracking-wider">Conseils MENWork</p></div><ul className="space-y-2">{['Un profil complet reçoit 3× plus de propositions.','Ajoutez votre photo pour +40% de clics.','Répondez en moins de 4h pour être mis en avant.','Obtenez le badge Certifié pour booster votre visibilité.'].map((tip, i) => <li key={i} className="flex items-start gap-2 text-white/60 text-xs leading-relaxed"><span className="w-1 h-1 rounded-full bg-secondary/15 mt-1.5 shrink-0" />{tip}</li>)}</ul></div></div>
                </div>
              </div>
            )
          )}

          {/* ── TAB: Portfolio & Médias ───────────────────────── */}
          {activeTab === 'portfolio' && (
            <div className="max-w-4xl pb-8 space-y-6">

              {/* Info banner */}
              <div className="flex items-start gap-4 p-5 bg-primary-container/8 border border-primary-container/20 rounded-2xl">
                <div className="w-10 h-10 rounded-xl bg-primary-container/15 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="material-symbols-outlined text-primary text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>visibility</span>
                </div>
                <div className="flex-1">
                  <p className="font-bold text-on-surface text-sm mb-1">Ce contenu est visible sur votre profil public</p>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    Photo de profil, présentation, réalisations, vidéos et documents apparaissent dans l'onglet <strong>"Portfolio"</strong> de votre profil consulté par les clients.
                    Un portfolio complet augmente vos chances d'être sélectionné de <strong>60%</strong>.
                  </p>
                </div>
                <span className="text-xs text-primary font-bold shrink-0 px-3 py-1.5 bg-primary-container/15 rounded-full border border-primary-container/20">Profil public</span>
              </div>

              {/* ── Section: Photo de profil ── */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>account_circle</span>
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-on-surface text-sm">Photo de profil</h2>
                    <p className="text-xs text-on-surface-variant">Première impression auprès des clients</p>
                  </div>
                </div>
                <div className="p-6 flex items-center gap-8">
                  <div className="relative shrink-0">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar" className="w-28 h-28 rounded-2xl object-cover border-2 border-outline/70 shadow-md" />
                    ) : (
                      <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-primary-container to-primary-container/70 flex items-center justify-center text-white text-4xl font-bold font-display shadow-md">
                        {displayName[0].toUpperCase()}
                      </div>
                    )}
                    <button onClick={() => avatarRef.current.click()}
                      className="absolute -bottom-2.5 -right-2.5 w-9 h-9 rounded-full bg-primary-container text-white flex items-center justify-center shadow-lg hover:opacity-90 transition-opacity border-2 border-white">
                      <span className="material-symbols-outlined text-sm">photo_camera</span>
                    </button>
                    <input ref={avatarRef} type="file" accept="image/*" onChange={handleAvatarFile} className="hidden" />
                  </div>
                  <div>
                    <p className="font-semibold text-on-surface text-sm mb-1">Choisir une photo professionnelle</p>
                    <p className="text-xs text-on-surface-variant mb-1 leading-relaxed">
                      Formats acceptés : JPG, PNG, WebP — max 2 Mo<br />
                      Recommandé : photo carrée, 400 × 400 px minimum, fond neutre
                    </p>
                    <div className="flex gap-2 mt-3">
                      <button type="button" onClick={() => avatarRef.current.click()}
                        className="flex items-center gap-1.5 px-4 py-2 bg-primary-container text-white text-xs font-bold rounded-lg hover:opacity-90 transition-opacity">
                        <span className="material-symbols-outlined text-sm">upload</span>
                        Téléverser une photo
                      </button>
                      {avatarUrl && (
                        <button type="button" onClick={() => setAvatarUrl('')}
                          className="px-4 py-2 border border-error/30 text-error text-xs font-semibold rounded-lg hover:bg-error/5 transition-colors">
                          Supprimer
                        </button>
                      )}
                    </div>
                    {!avatarUrl && (
                      <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs">warning</span>
                        Aucune photo – les profils avec photo reçoivent 3× plus de contacts
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Section: Présentation ── */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>article</span>
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-on-surface text-sm">Texte de présentation</h2>
                      <p className="text-xs text-on-surface-variant">Votre présentation détaillée dans l'onglet "Présentation" du profil</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setShowTips(!showTips)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${showTips ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'text-on-surface-variant hover:bg-background border border-transparent'}`}>
                      <span className="material-symbols-outlined text-sm">lightbulb</span>
                      Conseils
                    </button>
                    <button type="button" onClick={() => setShowPreview(!showPreview)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-container/8 rounded-lg transition-colors">
                      <span className="material-symbols-outlined text-sm">{showPreview ? 'edit' : 'preview'}</span>
                      {showPreview ? 'Modifier' : 'Aperçu'}
                    </button>
                  </div>
                </div>

                {showTips && (
                  <div className="mx-6 mt-5 p-4 bg-amber-50 border border-amber-100 rounded-xl">
                    <p className="text-xs font-bold text-amber-800 mb-2 flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>lightbulb</span>
                      Que mettre dans votre présentation ?
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {['Votre parcours professionnel et formations', 'Vos projets phares réalisés', 'Technologies et outils maîtrisés', 'Votre approche et méthodes de travail', 'Valeurs et engagement qualité', 'Ce qui vous distingue des autres'].map((tip) => (
                        <p key={tip} className="text-[11px] text-amber-700 flex items-start gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-amber-500 mt-1.5 shrink-0" />{tip}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-6">
                  {showPreview ? (
                    <div className="min-h-[240px] p-5 bg-background rounded-xl border border-outline/50 text-sm text-on-surface whitespace-pre-wrap leading-relaxed">
                      {presentation || <span className="text-on-surface-variant/40 italic">Aucun contenu saisi.</span>}
                    </div>
                  ) : (
                    <>
                      <textarea value={presentation} onChange={(e) => setPresentation(e.target.value)} rows={12}
                        placeholder={'Bonjour, je suis [Votre nom], expert en [domaine] avec [N] ans d\'expérience...\n\nJ\'ai réalisé des projets pour des entreprises telles que [exemples]...\n\nMa valeur ajoutée :\n• [Point fort 1]\n• [Point fort 2]\n• [Point fort 3]\n\nN\'hésitez pas à me contacter pour discuter de votre projet !'}
                        className="w-full border border-outline-variant/40 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary-container/20 focus:border-primary-container/60 outline-none resize-none bg-white leading-relaxed" />
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-xs text-on-surface-variant/50">{presentation.length} caractères</p>
                        {presentation.length < 100 && presentation.length > 0 && (
                          <p className="text-xs text-amber-600 flex items-center gap-1"><span className="material-symbols-outlined text-xs">info</span>Rédigez au moins 100 caractères pour un profil convaincant</p>
                        )}
                        {presentation.length >= 100 && <p className="text-xs text-secondary flex items-center gap-1"><span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>Bonne longueur</p>}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* ── Section: Réalisations (images) ── */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>photo_library</span>
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-on-surface text-sm">
                        Réalisations & Photos
                        {portfolioImages.length > 0 && <span className="ml-2 text-xs font-bold px-2 py-0.5 bg-primary-container/10 text-primary rounded-full">{portfolioImages.length}</span>}
                      </h2>
                      <p className="text-xs text-on-surface-variant">Captures d'écran, mockups, photos de projets…</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => imageRef.current.click()}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-container text-white text-xs font-bold rounded-xl hover:opacity-90 transition-opacity shadow-sm">
                    <span className="material-symbols-outlined text-sm">add_photo_alternate</span>
                    Ajouter des images
                  </button>
                  <input ref={imageRef} type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                </div>

                <div className="p-6">
                  {portfolioImages.length === 0 ? (
                    <div onClick={() => imageRef.current.click()}
                      className="border-2 border-dashed border-outline-variant/40 rounded-2xl p-12 text-center cursor-pointer hover:border-primary-container/40 hover:bg-background transition-all group">
                      <div className="w-14 h-14 rounded-2xl bg-background group-hover:bg-primary-container/10 flex items-center justify-center mx-auto mb-4 transition-colors">
                        <span className="material-symbols-outlined text-3xl text-on-surface-variant/30 group-hover:text-primary/50 transition-colors">add_photo_alternate</span>
                      </div>
                      <p className="font-semibold text-on-surface-variant/60 text-sm mb-1">Glissez-déposez vos images ici</p>
                      <p className="text-xs text-on-surface-variant/40">ou cliquez pour parcourir vos fichiers</p>
                      <p className="text-xs text-on-surface-variant/30 mt-2">JPG, PNG, WebP — max 5 Mo par image</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-4">
                        {portfolio.map((item, idx) => item.type !== 'image' ? null : (
                          <div key={idx} className="group relative rounded-xl overflow-hidden border border-outline/70 shadow-sm">
                            <div className="aspect-video">
                              <img src={item.url} alt={item.title || `Réalisation ${idx + 1}`}
                                className="w-full h-full object-cover" />
                            </div>
                            {/* Hover overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                              <div className="absolute top-2 right-2 flex gap-1">
                                <button onClick={() => setLightbox(item.url)}
                                  className="w-7 h-7 rounded-lg bg-white/20 backdrop-blur-sm text-white flex items-center justify-center hover:bg-white/30 transition-colors">
                                  <span className="material-symbols-outlined text-sm">zoom_in</span>
                                </button>
                                <button onClick={() => removePortfolioItem(idx)}
                                  className="w-7 h-7 rounded-lg bg-error/80 text-white flex items-center justify-center hover:bg-error transition-colors">
                                  <span className="material-symbols-outlined text-sm">delete</span>
                                </button>
                              </div>
                              <div className="absolute bottom-2 left-2 right-2">
                                <input value={item.title} onChange={(e) => updateItemMeta(idx, 'title', e.target.value)}
                                  placeholder="Titre de la réalisation..." onClick={(e) => e.stopPropagation()}
                                  className="w-full bg-white/20 backdrop-blur-sm border border-white/30 text-white placeholder-white/60 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-white/60" />
                              </div>
                            </div>
                            {/* Title badge (visible when has title) */}
                            {item.title && (
                              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2 opacity-100 group-hover:opacity-0 transition-opacity">
                                <p className="text-white text-xs font-medium truncate">{item.title}</p>
                              </div>
                            )}
                          </div>
                        ))}
                        {/* Add more button */}
                        <div onClick={() => imageRef.current.click()}
                          className="aspect-video border-2 border-dashed border-outline rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-primary-container/40 hover:bg-background transition-all group">
                          <span className="material-symbols-outlined text-2xl text-on-surface-variant/30 group-hover:text-primary/50 transition-colors">add_photo_alternate</span>
                          <span className="text-xs text-on-surface-variant/40 mt-1">Ajouter</span>
                        </div>
                      </div>
                      <p className="text-xs text-on-surface-variant/50 flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs">info</span>
                        Survolez une image pour la renommer ou la supprimer
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Section: Vidéos ── */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>play_circle</span>
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-on-surface text-sm">
                      Vidéos de présentation
                      {portfolioVideos.length > 0 && <span className="ml-2 text-xs font-bold px-2 py-0.5 bg-primary-container/10 text-primary rounded-full">{portfolioVideos.length}</span>}
                    </h2>
                    <p className="text-xs text-on-surface-variant">Démos de projets, témoignages, tutoriels — depuis le web ou votre appareil</p>
                  </div>
                </div>
                <div className="p-6 space-y-5">

                  {/* Source toggle */}
                  <div className="flex gap-1 p-1 bg-background rounded-xl border border-outline/50 w-fit">
                    {[
                      { id: 'url',   icon: 'link',        label: 'YouTube / Vimeo'   },
                      { id: 'local', icon: 'video_file',  label: 'Depuis mon appareil' },
                    ].map((m) => (
                      <button key={m.id} type="button" onClick={() => setVideoMode(m.id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                          videoMode === m.id
                            ? 'bg-white text-primary shadow-sm border border-outline/50'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}>
                        <span className="material-symbols-outlined text-base">{m.icon}</span>
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Mode URL */}
                  {videoMode === 'url' && (
                    <div className="bg-background rounded-xl p-5 border border-outline/50">
                      <p className="text-xs font-bold text-on-surface uppercase tracking-wider mb-4">Coller un lien YouTube ou Vimeo</p>
                      <div className="space-y-3">
                        <input value={videoTitle} onChange={(e) => setVideoTitle(e.target.value)}
                          placeholder="Titre — ex : Présentation de mon agence de design"
                          className="w-full border border-outline-variant/40 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary-container/20 focus:border-primary-container/60 outline-none bg-white" />
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">link</span>
                            <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)}
                              placeholder="https://www.youtube.com/watch?v=..."
                              className="w-full border border-outline-variant/40 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-primary-container/20 focus:border-primary-container/60 outline-none bg-white" />
                          </div>
                          <button type="button" onClick={handleAddVideo}
                            className="px-5 py-2.5 bg-primary-container text-white text-sm font-bold rounded-xl hover:opacity-90 transition-opacity whitespace-nowrap shadow-sm">
                            Ajouter
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Mode local */}
                  {videoMode === 'local' && (
                    <div>
                      <div onClick={() => localVideoRef.current.click()}
                        className="border-2 border-dashed border-outline-variant/40 rounded-2xl p-10 text-center cursor-pointer hover:border-primary-container/40 hover:bg-background transition-all group">
                        <div className="w-14 h-14 rounded-2xl bg-background group-hover:bg-primary-container/10 flex items-center justify-center mx-auto mb-4 transition-colors">
                          <span className="material-symbols-outlined text-3xl text-on-surface-variant/30 group-hover:text-primary/50 transition-colors">video_file</span>
                        </div>
                        <p className="font-semibold text-on-surface-variant/60 text-sm mb-1">Cliquez pour choisir une vidéo</p>
                        <p className="text-xs text-on-surface-variant/40 mb-3">depuis votre ordinateur, tablette ou smartphone</p>
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                          {['MP4', 'MOV', 'WebM', 'AVI', 'MKV'].map((fmt) => (
                            <span key={fmt} className="text-[10px] px-2.5 py-0.5 bg-primary-container/8 text-primary rounded-full font-bold border border-primary-container/15">{fmt}</span>
                          ))}
                        </div>
                        <p className="text-xs text-on-surface-variant/30 mt-3">Taille max : 100 Mo par vidéo</p>
                      </div>
                      <input ref={localVideoRef} type="file" accept="video/*" multiple onChange={handleLocalVideoUpload} className="hidden" />
                    </div>
                  )}

                  {/* Video list */}
                  {portfolioVideos.length === 0 ? (
                    <div className="text-center py-6 border border-dashed border-outline/70 rounded-xl text-on-surface-variant/40">
                      <span className="material-symbols-outlined text-3xl mb-2 block">videocam_off</span>
                      <p className="text-sm">Aucune vidéo ajoutée</p>
                      <p className="text-xs mt-1 opacity-70">Ajoutez via URL ou depuis votre appareil</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {portfolio.map((item, idx) => item.type !== 'video' ? null : (
                        <div key={idx} className="border border-outline/70 rounded-2xl overflow-hidden shadow-sm">
                          <div className="aspect-video bg-black">
                            {item.source === 'local' ? (
                              <video src={item.url} controls className="w-full h-full" />
                            ) : (
                              <iframe src={item.embed || getVideoEmbed(item.url) || item.url}
                                title={item.title} className="w-full h-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                            )}
                          </div>
                          <div className="px-4 py-3 bg-background flex items-center gap-3">
                            {item.source === 'local' ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 bg-secondary/10 text-secondary border-secondary/20">Fichier local</span>
                            ) : (
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                                getVideoPlatform(item.url) === 'YouTube' ? 'bg-red-50 text-red-600 border-red-200' :
                                getVideoPlatform(item.url) === 'Vimeo'   ? 'bg-blue-50 text-blue-600 border-blue-200' :
                                'bg-surface-secondary text-on-surface-variant border-outline'
                              }`}>{getVideoPlatform(item.url)}</span>
                            )}
                            <input value={item.title} onChange={(e) => updateItemMeta(idx, 'title', e.target.value)}
                              placeholder="Titre de la vidéo…"
                              className="flex-1 border border-outline rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-primary-container/20 focus:border-primary-container/60 outline-none bg-white" />
                            {item.size > 0 && <span className="text-xs text-on-surface-variant/40 shrink-0">{formatBytes(item.size)}</span>}
                            <button onClick={() => removePortfolioItem(idx)}
                              className="p-1.5 text-error/50 hover:text-error hover:bg-error/5 rounded-lg transition-colors shrink-0">
                              <span className="material-symbols-outlined text-base">delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ── Section: Documents & Certifications ── */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>folder_open</span>
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-on-surface text-sm">
                      Documents & Certifications
                      {documents.length > 0 && <span className="ml-2 text-xs font-bold px-2 py-0.5 bg-primary-container/10 text-primary rounded-full">{documents.length}</span>}
                    </h2>
                    <p className="text-xs text-on-surface-variant">CV, diplômes, certifications professionnelles, attestations…</p>
                  </div>
                </div>
                <div className="p-6 space-y-5">
                  {/* Upload form */}
                  <div className="bg-background rounded-xl p-5 border border-outline/50">
                    <p className="text-xs font-bold text-on-surface uppercase tracking-wider mb-4">Ajouter un document</p>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Nom du document</label>
                        <input value={newDoc.name} onChange={(e) => setNewDoc((d) => ({ ...d, name: e.target.value }))}
                          placeholder="Ex : Diplôme d'Ingénieur Informatique"
                          className="w-full border border-outline-variant/40 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-container/20 focus:border-primary-container/60 outline-none bg-white" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">Type de document</label>
                        <div className="relative">
                          <select value={newDoc.type} onChange={(e) => setNewDoc((d) => ({ ...d, type: e.target.value }))}
                            className="w-full border border-outline-variant/40 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-container/20 focus:border-primary-container/60 outline-none bg-white appearance-none">
                            {Object.entries(DOC_TYPES).map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
                          </select>
                          <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base pointer-events-none">expand_more</span>
                        </div>
                      </div>
                    </div>
                    <button type="button" onClick={() => docRef.current.click()}
                      className="flex items-center gap-2 px-5 py-2.5 bg-primary-container text-white text-sm font-bold rounded-xl hover:opacity-90 transition-opacity shadow-sm">
                      <span className="material-symbols-outlined text-base">upload_file</span>
                      Choisir un fichier (PDF, DOC — max 10 Mo)
                    </button>
                    <input ref={docRef} type="file" accept=".pdf,.doc,.docx,.png,.jpg" multiple onChange={handleDocumentUpload} className="hidden" />
                  </div>

                  {/* Documents list */}
                  {documents.length === 0 ? (
                    <div className="text-center py-8">
                      <span className="material-symbols-outlined text-3xl text-on-surface-variant/20 mb-2 block">description</span>
                      <p className="text-sm text-on-surface-variant/50">Aucun document ajouté</p>
                      <p className="text-xs text-on-surface-variant/30 mt-1">Les documents certifiés renforcent votre crédibilité</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {documents.map((doc, idx) => (
                        <div key={doc.id || idx} className="flex items-center gap-4 p-4 bg-white border border-outline/70 rounded-xl hover:shadow-sm transition-shadow">
                          {/* Icon */}
                          <div className="w-10 h-10 rounded-xl bg-background border border-outline/70 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-primary text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                              {doc.file_name?.endsWith('.pdf') ? 'picture_as_pdf' : doc.type === 'cv' ? 'contact_page' : 'description'}
                            </span>
                          </div>
                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <input value={doc.name} onChange={(e) => updateDocMeta(idx, 'name', e.target.value)}
                                className="font-semibold text-sm text-on-surface bg-transparent border-none outline-none w-full focus:bg-background rounded px-1 py-0.5"
                                placeholder="Nom du document" />
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <select value={doc.type} onChange={(e) => updateDocMeta(idx, 'type', e.target.value)}
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border appearance-none cursor-pointer ${DOC_TYPE_COLORS[doc.type] || DOC_TYPE_COLORS.autre}`}>
                                {Object.entries(DOC_TYPES).map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
                              </select>
                              {doc.file_name && <span className="text-[10px] text-on-surface-variant/50 truncate">{doc.file_name}</span>}
                              {doc.size > 0 && <span className="text-[10px] text-on-surface-variant/40">{formatBytes(doc.size)}</span>}
                            </div>
                          </div>
                          {/* Actions */}
                          <div className="flex items-center gap-2 shrink-0">
                            {doc.url && (
                              <a href={doc.url} target="_blank" rel="noopener noreferrer"
                                className="w-8 h-8 rounded-lg bg-background hover:bg-primary-container/10 flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors">
                                <span className="material-symbols-outlined text-base">open_in_new</span>
                              </a>
                            )}
                            <button onClick={() => removeDocument(idx)}
                              className="w-8 h-8 rounded-lg hover:bg-error/10 flex items-center justify-center text-error/50 hover:text-error transition-colors">
                              <span className="material-symbols-outlined text-base">delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Save button */}
              <div className="flex items-center gap-4 pt-2">
                <button type="button" onClick={handlePortfolioSave} disabled={portfolioSaving}
                  className="flex items-center gap-2 px-8 py-3 bg-primary-container text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-60 transition-opacity shadow-sm">
                  {portfolioSaving
                    ? <><span className="material-symbols-outlined text-base animate-spin">sync</span>Sauvegarde...</>
                    : <><span className="material-symbols-outlined text-base">save</span>Enregistrer le portfolio</>
                  }
                </button>
                {portfolioMsg && (
                  <span className={`flex items-center gap-1.5 text-sm font-semibold ${portfolioMsg.includes('succès') ? 'text-secondary' : 'text-error'}`}>
                    <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>{portfolioMsg.includes('succès') ? 'check_circle' : 'error'}</span>
                    {portfolioMsg}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* ── TAB: Sécurité ────────────────────────────────────── */}
          {activeTab === 'security' && (
            <div className="max-w-2xl pb-8 space-y-5">

              {/* Hero */}
              <div className="bg-primary-container rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/5 pointer-events-none" />
                <div className="absolute -bottom-6 left-1/3 w-28 h-28 rounded-full bg-white/5 pointer-events-none" />
                <div className="relative flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-white text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>security</span>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-white font-black text-lg font-display leading-none">Sécurité du compte</h2>
                    <p className="text-white/50 text-sm mt-1">Protégez votre compte MENWork Enterprise</p>
                    <div className="flex items-center gap-2 mt-2.5">
                      <span className="flex items-center gap-1.5 px-2.5 py-1 bg-secondary/20 rounded-full text-xs text-secondary-light font-semibold">
                        <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
                        Compte protégé
                      </span>
                      {isVerified && (
                        <span className="flex items-center gap-1.5 px-2.5 py-1 bg-white/10 rounded-full text-xs text-white/60 font-semibold">
                          <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                          Email vérifié
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Password form */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>key</span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-on-surface text-sm">Modifier le mot de passe</h3>
                    <p className="text-xs text-on-surface-variant">Choisissez un mot de passe fort et unique</p>
                  </div>
                </div>
                <form onSubmit={handlePasswordChange} className="p-6 space-y-5">
                  {secError && (
                    <div className="flex items-center gap-2.5 p-3.5 bg-error/5 text-error rounded-xl text-sm border border-error/20">
                      <span className="material-symbols-outlined text-base shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
                      {secError}
                    </div>
                  )}
                  {/* Current password */}
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Mot de passe actuel <span className="text-error">*</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">lock</span>
                      <input type={showCurrent ? 'text' : 'password'} value={secForm.current_password}
                        onChange={(e) => setSecForm((p) => ({ ...p, current_password: e.target.value }))}
                        required placeholder="Votre mot de passe actuel" className={`${inp} pl-10 pr-12`} />
                      <button type="button" onClick={() => setShowCurrent(!showCurrent)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 hover:text-on-surface-variant transition-colors">
                        <span className="material-symbols-outlined text-lg">{showCurrent ? 'visibility_off' : 'visibility'}</span>
                      </button>
                    </div>
                  </div>
                  {/* New password + strength */}
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Nouveau mot de passe <span className="text-error">*</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">lock_open</span>
                      <input type={showNew ? 'text' : 'password'} value={secForm.new_password}
                        onChange={(e) => setSecForm((p) => ({ ...p, new_password: e.target.value }))}
                        required placeholder="Minimum 8 caractères" className={`${inp} pl-10 pr-12`} />
                      <button type="button" onClick={() => setShowNew(!showNew)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 hover:text-on-surface-variant transition-colors">
                        <span className="material-symbols-outlined text-lg">{showNew ? 'visibility_off' : 'visibility'}</span>
                      </button>
                    </div>
                    {secForm.new_password.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        <div className="flex gap-1">
                          {[1,2,3,4,5].map((i) => (
                            <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                              i <= passwordStrength
                                ? passwordStrength <= 2 ? 'bg-error' : passwordStrength <= 3 ? 'bg-amber-400' : 'bg-secondary'
                                : 'bg-outline-variant/20'
                            }`} />
                          ))}
                        </div>
                        <p className={`text-xs font-semibold ${passwordStrength <= 2 ? 'text-error' : passwordStrength <= 3 ? 'text-amber-600' : 'text-secondary'}`}>
                          {passwordStrength <= 1 ? 'Très faible' : passwordStrength === 2 ? 'Faible' : passwordStrength === 3 ? 'Moyen' : passwordStrength === 4 ? 'Fort' : 'Très fort'}
                          {' — '}
                          {[
                            secForm.new_password.length < 8 ? 'min. 8 caractères' : null,
                            !/[A-Z]/.test(secForm.new_password) ? 'une majuscule' : null,
                            !/[0-9]/.test(secForm.new_password) ? 'un chiffre' : null,
                            !/[^A-Za-z0-9]/.test(secForm.new_password) ? 'un symbole' : null,
                          ].filter(Boolean).slice(0, 1).join('') || 'Mot de passe solide !'}
                        </p>
                      </div>
                    )}
                  </div>
                  {/* Confirm password */}
                  <div>
                    <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">Confirmer le mot de passe <span className="text-error">*</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">lock_open</span>
                      <input type={showConfirm ? 'text' : 'password'} value={secForm.confirm_password}
                        onChange={(e) => setSecForm((p) => ({ ...p, confirm_password: e.target.value }))}
                        required placeholder="Répéter le nouveau mot de passe"
                        className={`${inp} pl-10 pr-12 ${
                          secForm.confirm_password && secForm.confirm_password !== secForm.new_password
                            ? 'border-error/50 focus:ring-error/20 focus:border-error/60'
                            : secForm.confirm_password && secForm.confirm_password === secForm.new_password
                            ? 'border-secondary/40 focus:ring-secondary/20 focus:border-secondary/60'
                            : ''
                        }`} />
                      <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 hover:text-on-surface-variant transition-colors">
                        <span className="material-symbols-outlined text-lg">{showConfirm ? 'visibility_off' : 'visibility'}</span>
                      </button>
                      {secForm.confirm_password && secForm.confirm_password === secForm.new_password && (
                        <span className="absolute right-11 top-1/2 -translate-y-1/2">
                          <span className="material-symbols-outlined text-secondary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <button type="submit"
                    disabled={secSaving || !secForm.current_password || !secForm.new_password || !secForm.confirm_password}
                    className="w-full py-3 bg-primary-container text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2 shadow-sm">
                    {secSaving
                      ? <><span className="material-symbols-outlined text-base animate-spin">sync</span>Modification en cours...</>
                      : <><span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>lock_reset</span>Mettre à jour le mot de passe</>
                    }
                  </button>
                  {savedMsg?.includes('Mot de passe') && (
                    <div className="flex items-center gap-2.5 p-3.5 bg-secondary/5 text-secondary rounded-xl text-sm font-semibold border border-secondary/20">
                      <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      {savedMsg}
                    </div>
                  )}
                </form>
              </div>

              {/* Active session */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>devices</span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-on-surface text-sm">Session active</h3>
                    <p className="text-xs text-on-surface-variant">Appareils actuellement connectés à votre compte</p>
                  </div>
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-4 p-4 bg-secondary/5 border border-secondary/15 rounded-xl">
                    <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-secondary text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>computer</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-semibold text-on-surface">Cet appareil</p>
                        <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 bg-secondary/10 text-secondary rounded-full border border-secondary/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
                          Actif maintenant
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant/70 truncate">
                        {navigator.userAgent.includes('Chrome') ? 'Google Chrome' : navigator.userAgent.includes('Firefox') ? 'Mozilla Firefox' : navigator.userAgent.includes('Safari') ? 'Safari' : 'Navigateur web'} · Connexion sécurisée
                      </p>
                      <p className="text-[11px] text-on-surface-variant/40 mt-0.5">Aujourd'hui · IP masquée</p>
                    </div>
                    <span className="material-symbols-outlined text-secondary/60 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                  </div>
                </div>
              </div>

              {/* 2FA promo */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center">
                      <span className="material-symbols-outlined text-amber-600 text-base" style={{ fontVariationSettings: "'FILL' 1" }}>shield_lock</span>
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-on-surface text-sm">Double authentification (2FA)</h3>
                      <p className="text-xs text-on-surface-variant">Couche de sécurité supplémentaire pour votre compte</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 bg-amber-50 text-amber-600 text-[10px] font-bold rounded-full border border-amber-200">Bientôt</span>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    {[
                      { icon: 'smartphone', label: 'Application', desc: 'Google Authenticator' },
                      { icon: 'sms', label: 'SMS', desc: 'Code par message' },
                      { icon: 'mail', label: 'Email', desc: 'Code par email' },
                    ].map(({ icon, label, desc }) => (
                      <div key={label} className="p-3.5 bg-background rounded-xl border border-outline/50 text-center opacity-50">
                        <span className="material-symbols-outlined text-primary text-2xl block mb-2" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                        <p className="text-xs font-bold text-on-surface">{label}</p>
                        <p className="text-[10px] text-on-surface-variant mt-0.5">{desc}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-on-surface-variant/60 text-center flex items-center justify-center gap-1.5">
                    <span className="material-symbols-outlined text-xs text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                    La 2FA sera disponible dans une prochaine mise à jour de MENWork
                  </p>
                </div>
              </div>

              {/* Security tips */}
              <div className="bg-primary-container rounded-2xl p-5 relative overflow-hidden">
                <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/5 pointer-events-none" />
                <div className="relative flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-secondary-light text-base" style={{ fontVariationSettings: "'FILL' 1" }}>tips_and_updates</span>
                  <p className="text-white font-bold text-xs uppercase tracking-wider">Bonnes pratiques de sécurité</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { icon: 'password', text: 'Utilisez un mot de passe unique de 12+ caractères' },
                    { icon: 'block', text: 'Ne partagez jamais vos identifiants MENWork' },
                    { icon: 'wifi_lock', text: 'Évitez les connexions depuis des Wi-Fi publics' },
                    { icon: 'update', text: 'Changez votre mot de passe tous les 90 jours' },
                  ].map(({ icon, text }) => (
                    <div key={text} className="flex items-start gap-2.5 p-3 bg-white/5 rounded-xl">
                      <span className="material-symbols-outlined text-secondary-light text-base shrink-0 mt-0.5">{icon}</span>
                      <p className="text-white/70 text-xs leading-relaxed">{text}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* ── TAB: Notifications ───────────────────────────────── */}
          {activeTab === 'notifications' && (
            <div className="max-w-2xl pb-8 space-y-5">

              {/* Hero */}
              <div className="bg-primary-container rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/5 pointer-events-none" />
                <div className="relative flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-white text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>notifications_active</span>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-white font-black text-lg font-display leading-none">Centre de notifications</h2>
                    <p className="text-white/50 text-sm mt-1">Configurez vos alertes pour ne rien manquer</p>
                    <div className="flex items-center gap-2 mt-2.5">
                      <span className="flex items-center gap-1.5 px-2.5 py-1 bg-white/10 rounded-full text-xs text-white/70 font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-secondary/15 animate-pulse" />
                        {Object.values(notifs).filter(Boolean).length} alerte{Object.values(notifs).filter(Boolean).length > 1 ? 's' : ''} active{Object.values(notifs).filter(Boolean).length > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Channels */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>hub</span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-on-surface text-sm">Canaux de diffusion</h3>
                    <p className="text-xs text-on-surface-variant">Choisissez comment vous souhaitez être alerté</p>
                  </div>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { key: 'email', icon: 'mail', label: 'Email', desc: user?.email ? user.email.split('@')[0] + '@…' : 'Adresse email', activeBg: 'bg-blue-50 border-blue-200', checkBg: 'bg-blue-600', iconActive: 'text-blue-600', iconBg: 'bg-blue-50' },
                      { key: 'push',  icon: 'notifications', label: 'Push web', desc: 'Alertes navigateur', activeBg: 'bg-primary-container/8 border-primary-container/20', checkBg: 'bg-primary-container', iconActive: 'text-primary', iconBg: 'bg-primary-container/10' },
                      { key: 'sms',   icon: 'sms', label: 'SMS', desc: 'Bientôt disponible', activeBg: '', checkBg: 'bg-secondary', iconActive: 'text-secondary', iconBg: 'bg-secondary/10', disabled: true },
                    ].map(({ key, icon, label, desc, activeBg, checkBg, iconActive, iconBg, disabled }) => (
                      <button key={key} type="button" disabled={!!disabled}
                        onClick={() => !disabled && setNotifChannels((c) => ({ ...c, [key]: !c[key] }))}
                        className={`relative p-4 rounded-xl border-2 transition-all text-left ${
                          disabled ? 'opacity-40 cursor-not-allowed border-outline/50 bg-background'
                          : notifChannels[key] ? `${activeBg} shadow-sm` : 'border-outline/70 bg-white hover:bg-background'
                        }`}>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${notifChannels[key] && !disabled ? iconBg : 'bg-surface-secondary'}`}>
                          <span className={`material-symbols-outlined text-xl ${notifChannels[key] && !disabled ? iconActive : 'text-on-surface-variant/40'}`} style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                        </div>
                        <p className="text-xs font-bold text-on-surface">{label}</p>
                        <p className="text-[10px] text-on-surface-variant/60 mt-0.5 truncate">{desc}</p>
                        <div className={`absolute top-3 right-3 w-5 h-5 rounded-full flex items-center justify-center transition-all ${notifChannels[key] && !disabled ? `${checkBg} shadow-sm` : 'bg-outline-variant/20'}`}>
                          {notifChannels[key] && !disabled && <span className="material-symbols-outlined text-white text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>check</span>}
                        </div>
                        {disabled && <span className="absolute bottom-2.5 right-2.5 text-[9px] font-bold text-on-surface-variant/40">Bientôt</span>}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Notification types */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>tune</span>
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-on-surface text-sm">Types de notifications</h3>
                    <p className="text-xs text-on-surface-variant">Personnalisez chaque catégorie d'alerte</p>
                  </div>
                </div>
                <div className="divide-y divide-outline">

                  {/* Missions */}
                  <div className="px-6 py-2.5 bg-background/60">
                    <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">Missions & Opportunités</p>
                  </div>
                  {[
                    { key: 'mission_updates', icon: 'work', label: 'Mises à jour de missions', desc: 'Nouvelles missions, changements de statut, acceptations.', color: 'text-primary', bg: 'bg-primary-container/10' },
                    { key: 'new_opportunities', icon: 'stars', label: 'Nouvelles opportunités', desc: "Missions correspondant à votre domaine d'expertise.", color: 'text-amber-600', bg: 'bg-amber-50' },
                  ].map((n) => (
                    <div key={n.key} className="flex items-center gap-4 px-6 py-4">
                      <div className={`w-10 h-10 rounded-xl ${n.bg} flex items-center justify-center shrink-0`}>
                        <span className={`material-symbols-outlined ${n.color} text-base`} style={{ fontVariationSettings: "'FILL' 1" }}>{n.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-on-surface">{n.label}</p>
                        <p className="text-xs text-on-surface-variant/60 mt-0.5">{n.desc}</p>
                      </div>
                      <button type="button" onClick={() => setNotifs((p) => ({ ...p, [n.key]: !p[n.key] }))}
                        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${notifs[n.key] ? 'bg-secondary' : 'bg-outline-variant/50'}`}>
                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${notifs[n.key] ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                    </div>
                  ))}

                  {/* Messagerie */}
                  <div className="px-6 py-2.5 bg-background/60">
                    <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">Messagerie</p>
                  </div>
                  <div className="flex items-center gap-4 px-6 py-4">
                    <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-secondary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>chat_bubble</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-on-surface">Messages reçus</p>
                      <p className="text-xs text-on-surface-variant/60 mt-0.5">Soyez notifié quand un client vous envoie un message.</p>
                    </div>
                    <button type="button" onClick={() => setNotifs((p) => ({ ...p, messages: !p.messages }))}
                      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${notifs.messages ? 'bg-secondary' : 'bg-outline-variant/50'}`}>
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${notifs.messages ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  {/* Paiements */}
                  <div className="px-6 py-2.5 bg-background/60">
                    <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">Paiements & Forfaits</p>
                  </div>
                  <div className="flex items-center gap-4 px-6 py-4">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-purple-600 text-base" style={{ fontVariationSettings: "'FILL' 1" }}>payments</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-on-surface">Rappels de paiement</p>
                      <p className="text-xs text-on-surface-variant/60 mt-0.5">Rappels avant l'expiration de votre forfait MENWork.</p>
                    </div>
                    <button type="button" onClick={() => setNotifs((p) => ({ ...p, payment_reminders: !p.payment_reminders }))}
                      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${notifs.payment_reminders ? 'bg-secondary' : 'bg-outline-variant/50'}`}>
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${notifs.payment_reminders ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>

                </div>
              </div>

              {/* Do Not Disturb */}
              <div className={cardCls}>
                <div className="px-6 py-4 border-b border-outline/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>do_not_disturb_on</span>
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-on-surface text-sm">Mode Ne pas déranger</h3>
                      <p className="text-xs text-on-surface-variant">Suspendre toutes les notifications sur une plage horaire</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setDndEnabled(!dndEnabled)}
                    className={`relative w-11 h-6 rounded-full transition-colors ${dndEnabled ? 'bg-primary-container' : 'bg-outline-variant/50'}`}>
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${dndEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
                {dndEnabled && (
                  <div className="p-6">
                    <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-4">Plages horaires silencieuses</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">De</label>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">bedtime</span>
                          <input type="time" value={dndFrom} onChange={(e) => setDndFrom(e.target.value)} className={`${inp} pl-10`} />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">À</label>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-base">wb_sunny</span>
                          <input type="time" value={dndTo} onChange={(e) => setDndTo(e.target.value)} className={`${inp} pl-10`} />
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-on-surface-variant/50 mt-3 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-xs text-primary/60" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                      Aucune notification entre {dndFrom} et {dndTo}
                    </p>
                  </div>
                )}
              </div>

              {/* Save */}
              <div className="flex items-center gap-4 pt-2">
                <button type="button"
                  onClick={() => { setNotifSaved(true); setTimeout(() => setNotifSaved(false), 3000); }}
                  className="flex items-center gap-2 px-8 py-3 bg-primary-container text-white rounded-xl font-bold hover:opacity-90 transition-opacity shadow-sm">
                  <span className="material-symbols-outlined text-base">save</span>
                  Enregistrer les préférences
                </button>
                {notifSaved && (
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-secondary">
                    <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                    Préférences sauvegardées !
                  </span>
                )}
              </div>

            </div>
          )}

        </div>
      </main>
    </div>
  );
}
