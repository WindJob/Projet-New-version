import React, { useState, useRef, useCallback, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setUserAvatar } from '../store/slices/authSlice';
import clsx from 'clsx';
import Sidebar from '../components/Sidebar';
import { authAPI } from '../services/api';

/* ── constants ─────────────────────────────────────────────────────── */
const SECTORS = [
  '', 'Technologie & Numérique', 'Santé & Médecine', 'Finance & Banque',
  'Commerce & Distribution', 'Industrie & BTP', 'Éducation & Formation',
  'Transport & Logistique', 'Agriculture & Environnement',
  'Médias & Communication', 'Juridique & Conseil', 'Immobilier', 'Autre',
];
const COUNTRIES = [
  '', "Côte d'Ivoire", 'Sénégal', 'Mali', 'Burkina Faso', 'Cameroun',
  'Togo', 'Bénin', 'Niger', 'Guinée', 'Ghana', 'Nigeria', 'France', 'Autre',
];
const TIMEZONES = [
  { v: 'Africa/Abidjan',     l: 'Abidjan (GMT+0)'    },
  { v: 'Africa/Dakar',       l: 'Dakar (GMT+0)'      },
  { v: 'Africa/Douala',      l: 'Douala (GMT+1)'     },
  { v: 'Africa/Lagos',       l: 'Lagos (GMT+1)'      },
  { v: 'Africa/Nairobi',     l: 'Nairobi (GMT+3)'    },
  { v: 'Europe/Paris',       l: 'Paris (GMT+1/+2)'   },
  { v: 'America/New_York',   l: 'New York (GMT-5/-4)'},
];

/* ── password strength ─────────────────────────────────────────────── */
function pwScore(pw) {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8)             s++;
  if (pw.length >= 12)            s++;
  if (/[A-Z]/.test(pw))          s++;
  if (/[0-9]/.test(pw))          s++;
  if (/[^A-Za-z0-9]/.test(pw))   s++;
  return s;
}
const SCORE_LABEL = ['', 'Très faible', 'Faible', 'Moyen', 'Fort', 'Très fort'];
const SCORE_BAR   = ['', 'bg-red-500', 'bg-orange-400', 'bg-amber-400', 'bg-emerald-400', 'bg-emerald-500'];
const SCORE_TXT   = ['', 'text-red-500', 'text-orange-400', 'text-amber-400', 'text-emerald-500', 'text-emerald-500'];

/* ── Field wrapper ─────────────────────────────────────────────────── */
function Field({ label, hint, children, required }) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

const inputCls = 'w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 transition-all';
const selectCls = inputCls + ' cursor-pointer';

/* ── mock sessions ─────────────────────────────────────────────────── */
const MOCK_SESSIONS = [
  { id: 's1', device: 'Chrome sur Windows', location: 'Abidjan, CI', last: 'Maintenant', current: true,  icon: 'computer'     },
  { id: 's2', device: 'Safari sur iPhone',  location: 'Abidjan, CI', last: 'Il y a 2h',  current: false, icon: 'smartphone'   },
  { id: 's3', device: 'Firefox sur macOS',  location: 'Dakar, SN',   last: 'Hier 14:32', current: false, icon: 'laptop_mac'   },
];

/* ══════════════════════════════════════════════════════════════════════
   Main component
══════════════════════════════════════════════════════════════════════ */
export default function ClientSettings() {
  const { user } = useSelector((s) => s.auth);
  const dispatch  = useDispatch();
  const [tab, setTab] = useState('profile');

  /* ── avatar ── */
  const [avatarPreview, setAvatarPreview] = useState(
    () => user?.avatar_url || null
  );
  const fileRef = useRef(null);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) { alert('Image trop lourde (max 3 Mo).'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setAvatarPreview(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const removeAvatar = () => {
    setAvatarPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  /* ── profile form ── */
  const [profile, setProfile] = useState({
    full_name:   user?.full_name   || '',
    email:       user?.email       || '',
    phone:       user?.phone       || '',
    company:     user?.company     || '',
    position:    user?.position    || '',
    sector:      user?.sector      || '',
    website:     user?.website     || '',
    city:        user?.city        || '',
    country:     user?.country     || '',
    bio:         user?.bio         || '',
    timezone:    user?.timezone    || 'Africa/Abidjan',
  });
  const [profileSaving,  setProfileSaving]  = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError,   setProfileError]   = useState('');

  const setP = (k, v) => setProfile((f) => ({ ...f, [k]: v }));

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profile.full_name.trim()) { setProfileError('Le nom complet est obligatoire.'); return; }
    setProfileSaving(true);
    setProfileError('');
    try {
      await authAPI.updateProfile(user?.id, {
        full_name: profile.full_name.trim(),
        phone:     profile.phone,
        company:   profile.company,
        position:  profile.position,
        sector:    profile.sector,
        website:   profile.website,
        city:      profile.city,
        country:   profile.country,
        bio:       profile.bio,
        timezone:  profile.timezone,
        avatar_url: avatarPreview || undefined,
      });
      dispatch(setUserAvatar(avatarPreview || null));
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 4000);
    } catch {
      setProfileError('Erreur lors de la sauvegarde. Veuillez réessayer.');
    } finally {
      setProfileSaving(false);
    }
  };

  /* ── password form ── */
  const [pwd, setPwd]   = useState({ current: '', next: '', confirm: '' });
  const [showPwd, setShowPwd] = useState({ current: false, next: false, confirm: false });
  const [pwdSaving,  setPwdSaving]  = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [pwdError,   setPwdError]   = useState('');

  const score = useMemo(() => pwScore(pwd.next), [pwd.next]);

  const handlePwdSave = async (e) => {
    e.preventDefault();
    setPwdError('');
    if (!pwd.current) { setPwdError('Entrez votre mot de passe actuel.'); return; }
    if (pwd.next.length < 8) { setPwdError('Le nouveau mot de passe doit faire au moins 8 caractères.'); return; }
    if (pwd.next !== pwd.confirm) { setPwdError('Les mots de passe ne correspondent pas.'); return; }
    if (score < 2) { setPwdError('Mot de passe trop faible. Ajoutez des chiffres, majuscules ou symboles.'); return; }
    setPwdSaving(true);
    try {
      await authAPI.changePassword(user?.id, {
        current_password: pwd.current,
        new_password:     pwd.next,
      });
      setPwdSuccess(true);
      setPwd({ current: '', next: '', confirm: '' });
      setTimeout(() => setPwdSuccess(false), 5000);
    } catch (err) {
      const msg = err?.response?.data?.detail || err?.response?.data?.message;
      setPwdError(msg || 'Mot de passe actuel incorrect ou erreur serveur.');
    } finally {
      setPwdSaving(false);
    }
  };

  /* ── 2FA toggle (UI only — backend integration point) ── */
  const [twoFA, setTwoFA] = useState(false);

  /* ── sessions ── */
  const [sessions, setSessions] = useState(MOCK_SESSIONS);
  const revokeSession = (id) => setSessions((s) => s.filter((x) => x.id !== id));

  /* ── notifications ── */
  const [notifs, setNotifs] = useState({
    proposals:  true,
    messages:   true,
    missions:   true,
    payments:   true,
    marketing:  false,
    newsletter: false,
  });

  const initials = profile.full_name
    ? profile.full_name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : (user?.email?.[0] || 'U').toUpperCase();

  const TABS = [
    { key: 'profile',       label: 'Profil',        icon: 'manage_accounts' },
    { key: 'security',      label: 'Sécurité',      icon: 'security'        },
    { key: 'notifications', label: 'Notifications', icon: 'notifications'   },
  ];

  return (
    <div className="flex min-h-screen bg-[#f0f2f5]">
      <Sidebar />

      <main className="ml-64 flex-1 flex flex-col min-h-screen">

        {/* ── HERO ── */}
        <div className="relative overflow-hidden px-8 pt-8 pb-6 shrink-0 min-h-[160px]"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1920&q=80)', backgroundSize: 'cover', backgroundPosition: 'center 25%' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-[#1E3A8A]/55 via-[#1a2744]/50 to-[#0d1829]/58" />
          <div className="max-w-4xl mx-auto relative" style={{ textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-white/40 text-[14px]">dashboard</span>
              <span className="text-white/40 text-xs">Tableau de bord</span>
              <span className="material-symbols-outlined text-white/30 text-[14px]">chevron_right</span>
              <span className="text-white/70 text-xs font-semibold">Paramètres</span>
            </div>
            <div className="flex items-end justify-between gap-6">
              <div>
                <h1 className="text-2xl font-black text-white font-display">Paramètres du compte</h1>
                <p className="text-white/50 text-sm mt-1">Gérez votre profil, sécurité et préférences.</p>
              </div>
              {/* tab bar inline with hero */}
              <div className="flex gap-1 bg-white/10 border border-white/15 rounded-xl p-1 shrink-0">
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setTab(t.key)}
                    className={clsx(
                      'flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap',
                      tab === t.key
                        ? 'bg-white text-primary-container shadow-sm'
                        : 'text-white/60 hover:text-white hover:bg-white/10'
                    )}
                  >
                    <span className="material-symbols-outlined text-[14px]">{t.icon}</span>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── CONTENT ── */}
        <div className="flex-1 px-8 py-8">
          <div className="max-w-4xl mx-auto space-y-6">

            {/* ════════════════════════════════════════════
                PROFIL
            ════════════════════════════════════════════ */}
            {tab === 'profile' && (
              <form onSubmit={handleProfileSave} className="space-y-6">

                {/* ── Photo & identité ── */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-primary-container to-secondary" />
                  <div className="p-7">
                    <h2 className="font-bold text-slate-800 text-base mb-5 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary-container text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>account_circle</span>
                      Photo de profil
                    </h2>

                    <div className="flex items-center gap-6">
                      {/* avatar preview */}
                      <div className="relative shrink-0">
                        {avatarPreview ? (
                          <img
                            src={avatarPreview}
                            alt="Avatar"
                            className="w-24 h-24 rounded-2xl object-cover border-4 border-white shadow-md"
                          />
                        ) : (
                          <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary-container to-secondary flex items-center justify-center text-white text-3xl font-black font-display border-4 border-white shadow-md">
                            {initials}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-primary-container border-2 border-white shadow-sm flex items-center justify-center hover:opacity-90 transition-opacity"
                        >
                          <span className="material-symbols-outlined text-white text-[14px]">photo_camera</span>
                        </button>
                      </div>

                      <div>
                        <p className="font-bold text-slate-800 text-sm">{profile.full_name || 'Votre nom'}</p>
                        <p className="text-xs text-slate-400 mt-0.5 mb-3">{profile.email}</p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileRef.current?.click()}
                            className="flex items-center gap-1.5 px-4 py-2 bg-primary-container text-white rounded-lg text-xs font-bold hover:opacity-90 transition-opacity"
                          >
                            <span className="material-symbols-outlined text-[14px]">upload</span>
                            Changer la photo
                          </button>
                          {avatarPreview && (
                            <button
                              type="button"
                              onClick={removeAvatar}
                              className="flex items-center gap-1.5 px-4 py-2 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[14px]">delete</span>
                              Supprimer
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-2">JPG, PNG ou WebP · Max 3 Mo · Visible par les prestataires</p>
                      </div>

                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={handleAvatarChange}
                      />
                    </div>
                  </div>
                </div>

                {/* ── Informations personnelles ── */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-primary-container to-secondary" />
                  <div className="p-7">
                    <h2 className="font-bold text-slate-800 text-base mb-5 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary-container text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>person</span>
                      Informations personnelles
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <Field label="Nom complet" required>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">badge</span>
                          <input
                            value={profile.full_name}
                            onChange={(e) => setP('full_name', e.target.value)}
                            placeholder="Jean Dupont"
                            className={inputCls + ' pl-9'}
                          />
                        </div>
                      </Field>

                      <Field label="Adresse email" hint="Non modifiable — contact support pour changer">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">email</span>
                          <input
                            value={profile.email}
                            readOnly
                            className={inputCls + ' pl-9 bg-slate-100 cursor-not-allowed text-slate-500'}
                          />
                        </div>
                      </Field>

                      <Field label="Numéro de téléphone">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">phone</span>
                          <input
                            value={profile.phone}
                            onChange={(e) => setP('phone', e.target.value)}
                            placeholder="+225 07 XX XX XX XX"
                            className={inputCls + ' pl-9'}
                          />
                        </div>
                      </Field>

                      <Field label="Ville">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                          <input
                            value={profile.city}
                            onChange={(e) => setP('city', e.target.value)}
                            placeholder="Abidjan"
                            className={inputCls + ' pl-9'}
                          />
                        </div>
                      </Field>

                      <Field label="Pays">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>public</span>
                          <select
                            value={profile.country}
                            onChange={(e) => setP('country', e.target.value)}
                            className={selectCls + ' pl-9'}
                          >
                            {COUNTRIES.map((c) => <option key={c} value={c}>{c || 'Sélectionner un pays'}</option>)}
                          </select>
                        </div>
                      </Field>

                      <Field label="Fuseau horaire">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">schedule</span>
                          <select
                            value={profile.timezone}
                            onChange={(e) => setP('timezone', e.target.value)}
                            className={selectCls + ' pl-9'}
                          >
                            {TIMEZONES.map((tz) => <option key={tz.v} value={tz.v}>{tz.l}</option>)}
                          </select>
                        </div>
                      </Field>
                    </div>
                  </div>
                </div>

                {/* ── Informations professionnelles ── */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-secondary to-primary-container" />
                  <div className="p-7">
                    <h2 className="font-bold text-slate-800 text-base mb-1 flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>business_center</span>
                      Informations professionnelles
                    </h2>
                    <p className="text-xs text-slate-400 mb-5">Ces informations sont visibles par les prestataires lorsqu'ils consultent vos missions.</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <Field label="Entreprise / Organisation">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>domain</span>
                          <input
                            value={profile.company}
                            onChange={(e) => setP('company', e.target.value)}
                            placeholder="MENWork SARL"
                            className={inputCls + ' pl-9'}
                          />
                        </div>
                      </Field>

                      <Field label="Poste / Fonction">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">work</span>
                          <input
                            value={profile.position}
                            onChange={(e) => setP('position', e.target.value)}
                            placeholder="Directeur Général"
                            className={inputCls + ' pl-9'}
                          />
                        </div>
                      </Field>

                      <Field label="Secteur d'activité">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>category</span>
                          <select
                            value={profile.sector}
                            onChange={(e) => setP('sector', e.target.value)}
                            className={selectCls + ' pl-9'}
                          >
                            {SECTORS.map((s) => <option key={s} value={s}>{s || "Sélectionner un secteur"}</option>)}
                          </select>
                        </div>
                      </Field>

                      <Field label="Site web">
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">language</span>
                          <input
                            value={profile.website}
                            onChange={(e) => setP('website', e.target.value)}
                            placeholder="https://monsite.com"
                            type="url"
                            className={inputCls + ' pl-9'}
                          />
                        </div>
                      </Field>

                      <div className="col-span-full">
                        <Field label="À propos / Description" hint="Présentez-vous brièvement aux prestataires (max 400 caractères)">
                          <textarea
                            value={profile.bio}
                            onChange={(e) => setP('bio', e.target.value.slice(0, 400))}
                            rows={4}
                            placeholder="Décrivez votre activité, vos projets habituels, ce que vous recherchez chez un prestataire…"
                            className={inputCls + ' resize-none'}
                          />
                          <div className="flex justify-end mt-1">
                            <span className={clsx('text-[11px]', profile.bio.length > 380 ? 'text-amber-500' : 'text-slate-300')}>
                              {profile.bio.length}/400
                            </span>
                          </div>
                        </Field>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Save bar ── */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      {profileSuccess && (
                        <div className="flex items-center gap-2 text-emerald-600 text-sm font-semibold">
                          <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                          Profil mis à jour avec succès !
                        </div>
                      )}
                      {profileError && (
                        <div className="flex items-center gap-2 text-red-600 text-sm">
                          <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
                          {profileError}
                        </div>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="flex items-center gap-2 px-7 py-2.5 bg-primary-container text-white rounded-xl font-bold text-sm hover:opacity-90 active:scale-95 transition-all disabled:opacity-60 shadow-sm"
                    >
                      {profileSaving
                        ? <><span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>Sauvegarde…</>
                        : <><span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>save</span>Enregistrer les modifications</>
                      }
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* ════════════════════════════════════════════
                SÉCURITÉ
            ════════════════════════════════════════════ */}
            {tab === 'security' && (
              <div className="space-y-6">

                {/* ── Score sécurité ── */}
                <div className="bg-gradient-to-br from-primary-container to-[#1a2744] rounded-2xl p-6 text-white overflow-hidden relative">
                  <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/5" />
                  <div className="absolute -right-4 -bottom-12 w-56 h-56 rounded-full bg-white/5" />
                  <div className="relative flex items-center gap-5">
                    <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-white text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>shield</span>
                    </div>
                    <div>
                      <p className="text-white/60 text-xs font-semibold uppercase tracking-wider mb-1">Score de sécurité du compte</p>
                      <div className="flex items-center gap-3 mb-2">
                        <p className="text-3xl font-black text-white">72%</p>
                        <span className="text-xs font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-full">Bon</span>
                      </div>
                      <div className="w-64 h-2 bg-white/20 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full" style={{ width: '72%' }} />
                      </div>
                    </div>
                    <div className="ml-auto hidden md:block">
                      <p className="text-white/50 text-xs text-right mb-2">Activez le 2FA pour atteindre 100%</p>
                      <div className="flex flex-col gap-1.5 text-right">
                        {[
                          { label: 'Mot de passe fort', ok: true  },
                          { label: 'Email vérifié',     ok: true  },
                          { label: '2FA activé',        ok: false },
                        ].map(({ label, ok }) => (
                          <div key={label} className="flex items-center justify-end gap-1.5 text-[11px]">
                            <span className={ok ? 'text-emerald-400' : 'text-white/40'}>{label}</span>
                            <span className={clsx('material-symbols-outlined text-[14px]', ok ? 'text-emerald-400' : 'text-white/30')} style={{ fontVariationSettings: "'FILL' 1" }}>
                              {ok ? 'check_circle' : 'radio_button_unchecked'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Changer le mot de passe ── */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-primary-container to-secondary" />
                  <div className="p-7">
                    <h2 className="font-bold text-slate-800 text-base mb-1 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary-container text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>key</span>
                      Changer le mot de passe
                    </h2>
                    <p className="text-xs text-slate-400 mb-6">Utilisez un mot de passe fort et unique que vous n'utilisez pas ailleurs.</p>

                    {pwdSuccess && (
                      <div className="flex items-center gap-2 p-4 bg-emerald-50 border border-emerald-200 rounded-xl mb-5 text-emerald-700 text-sm font-semibold">
                        <span className="material-symbols-outlined text-[18px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                        Mot de passe modifié avec succès. Reconnectez-vous sur vos autres appareils.
                      </div>
                    )}

                    {pwdError && (
                      <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl mb-5 text-red-600 text-sm">
                        <span className="material-symbols-outlined text-[16px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
                        {pwdError}
                      </div>
                    )}

                    <form onSubmit={handlePwdSave} className="space-y-4 max-w-lg">
                      {/* Current password */}
                      <Field label="Mot de passe actuel" required>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">lock</span>
                          <input
                            type={showPwd.current ? 'text' : 'password'}
                            value={pwd.current}
                            onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))}
                            placeholder="••••••••"
                            autoComplete="current-password"
                            className={inputCls + ' pl-9 pr-10'}
                          />
                          <button type="button" onClick={() => setShowPwd((s) => ({ ...s, current: !s.current }))}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                            <span className="material-symbols-outlined text-[18px]">{showPwd.current ? 'visibility_off' : 'visibility'}</span>
                          </button>
                        </div>
                      </Field>

                      {/* New password */}
                      <Field label="Nouveau mot de passe" required>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">lock_open</span>
                          <input
                            type={showPwd.next ? 'text' : 'password'}
                            value={pwd.next}
                            onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))}
                            placeholder="••••••••"
                            autoComplete="new-password"
                            className={inputCls + ' pl-9 pr-10'}
                          />
                          <button type="button" onClick={() => setShowPwd((s) => ({ ...s, next: !s.next }))}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                            <span className="material-symbols-outlined text-[18px]">{showPwd.next ? 'visibility_off' : 'visibility'}</span>
                          </button>
                        </div>

                        {/* Strength meter */}
                        {pwd.next && (
                          <div className="mt-2.5 space-y-1.5">
                            <div className="flex gap-1">
                              {[1,2,3,4,5].map((i) => (
                                <div key={i} className={clsx('flex-1 h-1.5 rounded-full transition-all', i <= score ? SCORE_BAR[score] : 'bg-slate-200')} />
                              ))}
                            </div>
                            <div className="flex items-center justify-between">
                              <p className={clsx('text-[11px] font-semibold', SCORE_TXT[score])}>{SCORE_LABEL[score]}</p>
                              <div className="flex gap-3 text-[10px] text-slate-400">
                                {[
                                  { ok: pwd.next.length >= 8,            label: '8+ chars'  },
                                  { ok: /[A-Z]/.test(pwd.next),          label: 'Majuscule' },
                                  { ok: /[0-9]/.test(pwd.next),          label: 'Chiffre'   },
                                  { ok: /[^A-Za-z0-9]/.test(pwd.next),   label: 'Symbole'   },
                                ].map(({ ok, label }) => (
                                  <span key={label} className={ok ? 'text-emerald-500 font-semibold' : ''}>
                                    {ok ? '✓' : '○'} {label}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </Field>

                      {/* Confirm password */}
                      <Field label="Confirmer le nouveau mot de passe" required>
                        <div className="relative">
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]">lock_open</span>
                          <input
                            type={showPwd.confirm ? 'text' : 'password'}
                            value={pwd.confirm}
                            onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))}
                            placeholder="••••••••"
                            autoComplete="new-password"
                            className={clsx(
                              inputCls, 'pl-9 pr-10',
                              pwd.confirm && pwd.next !== pwd.confirm && 'border-red-300 ring-1 ring-red-200',
                              pwd.confirm && pwd.next === pwd.confirm && pwd.confirm.length > 0 && 'border-emerald-300 ring-1 ring-emerald-200',
                            )}
                          />
                          <button type="button" onClick={() => setShowPwd((s) => ({ ...s, confirm: !s.confirm }))}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                            <span className="material-symbols-outlined text-[18px]">{showPwd.confirm ? 'visibility_off' : 'visibility'}</span>
                          </button>
                          {pwd.confirm && pwd.next === pwd.confirm && (
                            <span className="absolute right-10 top-1/2 -translate-y-1/2 material-symbols-outlined text-emerald-500 text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                          )}
                        </div>
                        {pwd.confirm && pwd.next !== pwd.confirm && (
                          <p className="mt-1 text-[11px] text-red-500 font-semibold">Les mots de passe ne correspondent pas.</p>
                        )}
                      </Field>

                      <button
                        type="submit"
                        disabled={pwdSaving}
                        className="flex items-center gap-2 px-6 py-2.5 bg-primary-container text-white rounded-xl text-sm font-bold hover:opacity-90 active:scale-95 transition-all disabled:opacity-60 shadow-sm mt-2"
                      >
                        {pwdSaving
                          ? <><span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>Modification…</>
                          : <><span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>key</span>Modifier le mot de passe</>
                        }
                      </button>
                    </form>
                  </div>
                </div>

                {/* ── Authentification à deux facteurs ── */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-secondary to-primary-container" />
                  <div className="p-7">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className={clsx(
                          'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors',
                          twoFA ? 'bg-emerald-50 border border-emerald-200' : 'bg-slate-100 border border-slate-200'
                        )}>
                          <span className={clsx('material-symbols-outlined text-[22px]', twoFA ? 'text-emerald-600' : 'text-slate-500')} style={{ fontVariationSettings: "'FILL' 1" }}>security</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h2 className="font-bold text-slate-800 text-base">Authentification à deux facteurs</h2>
                            {twoFA
                              ? <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">Activé</span>
                              : <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full">Désactivé</span>
                            }
                          </div>
                          <p className="text-sm text-slate-500 max-w-md leading-relaxed">
                            {twoFA
                              ? "Votre compte est protégé par une vérification en deux étapes. Un code sera demandé à chaque connexion."
                              : "Ajoutez une couche de sécurité supplémentaire. Un code à usage unique vous sera envoyé par SMS ou application lors de chaque connexion."}
                          </p>
                          {twoFA && (
                            <div className="mt-3 flex items-center gap-2 text-xs text-emerald-600 font-semibold">
                              <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>phone_android</span>
                              Via SMS au {profile.phone || '+225 XX XX XX XX'}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* toggle */}
                      <button
                        type="button"
                        onClick={() => setTwoFA((v) => !v)}
                        className={clsx(
                          'relative inline-flex h-7 w-13 shrink-0 rounded-full border-2 transition-colors duration-200 focus:outline-none',
                          twoFA ? 'bg-emerald-500 border-emerald-500' : 'bg-slate-200 border-slate-200'
                        )}
                        style={{ width: 52 }}
                      >
                        <span
                          className={clsx(
                            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-200 mt-0.5',
                            twoFA ? 'translate-x-6' : 'translate-x-0.5'
                          )}
                        />
                      </button>
                    </div>

                    {!twoFA && (
                      <div className="mt-5 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                        <span className="material-symbols-outlined text-amber-600 text-[18px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
                        <div>
                          <p className="text-sm font-bold text-amber-800">Recommandé : activez le 2FA</p>
                          <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                            Sans 2FA, votre compte peut être compromis si votre mot de passe est volé. 99% des piratages de comptes sans 2FA peuvent être évités.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Sessions actives ── */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-primary-container to-secondary" />
                  <div className="p-7">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h2 className="font-bold text-slate-800 text-base flex items-center gap-2">
                          <span className="material-symbols-outlined text-primary-container text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>devices</span>
                          Sessions actives
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">Appareils actuellement connectés à votre compte.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSessions([MOCK_SESSIONS[0]])}
                        className="flex items-center gap-1.5 px-4 py-2 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-bold hover:bg-red-100 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[14px]">logout</span>
                        Déconnecter tous
                      </button>
                    </div>

                    <div className="space-y-3">
                      {sessions.map((s) => (
                        <div key={s.id} className={clsx(
                          'flex items-center justify-between p-4 rounded-xl border transition-all',
                          s.current
                            ? 'bg-primary-container/5 border-primary-container/20'
                            : 'bg-slate-50 border-slate-100 hover:border-slate-200'
                        )}>
                          <div className="flex items-center gap-4">
                            <div className={clsx(
                              'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                              s.current ? 'bg-primary-container/10' : 'bg-slate-200'
                            )}>
                              <span className={clsx(
                                'material-symbols-outlined text-[18px]',
                                s.current ? 'text-primary-container' : 'text-slate-500'
                              )} style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-slate-800 text-sm">{s.device}</p>
                                {s.current && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                                    Session actuelle
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 mt-0.5 text-[11px] text-slate-400">
                                <span className="flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[11px]" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                                  {s.location}
                                </span>
                                <span>·</span>
                                <span>{s.last}</span>
                              </div>
                            </div>
                          </div>
                          {!s.current && (
                            <button
                              type="button"
                              onClick={() => revokeSession(s.id)}
                              className="flex items-center gap-1 px-3.5 py-1.5 border border-red-200 text-red-500 bg-red-50 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[13px]">logout</span>
                              Révoquer
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── Journal d'activité ── */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-secondary to-primary-container" />
                  <div className="p-7">
                    <h2 className="font-bold text-slate-800 text-base mb-1 flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>history</span>
                      Journal de sécurité
                    </h2>
                    <p className="text-xs text-slate-400 mb-5">Activité récente liée à la sécurité de votre compte.</p>
                    <div className="space-y-3">
                      {[
                        { icon: 'login',       color: 'text-emerald-600 bg-emerald-50',  label: 'Connexion réussie',              sub: 'Chrome · Abidjan',     time: "Aujourd'hui, 09:41" },
                        { icon: 'password',    color: 'text-blue-600 bg-blue-50',        label: 'Mot de passe modifié',           sub: 'Chrome · Abidjan',     time: 'Hier, 16:23'        },
                        { icon: 'person',      color: 'text-purple-600 bg-purple-50',    label: 'Profil mis à jour',              sub: 'Chrome · Abidjan',     time: 'Hier, 11:04'        },
                        { icon: 'login',       color: 'text-emerald-600 bg-emerald-50',  label: 'Connexion réussie',              sub: 'Safari · iPhone',      time: 'Il y a 3 jours'     },
                        { icon: 'gpp_bad',     color: 'text-red-600 bg-red-50',          label: 'Tentative de connexion échouée', sub: 'Inconnu · Dakar',      time: 'Il y a 4 jours'     },
                      ].map((ev, i) => (
                        <div key={i} className="flex items-center gap-4 py-2.5 border-b border-slate-50 last:border-0">
                          <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', ev.color.split(' ')[1])}>
                            <span className={clsx('material-symbols-outlined text-[16px]', ev.color.split(' ')[0])} style={{ fontVariationSettings: "'FILL' 1" }}>{ev.icon}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-slate-800 text-sm">{ev.label}</p>
                            <p className="text-xs text-slate-400">{ev.sub}</p>
                          </div>
                          <p className="text-xs text-slate-400 whitespace-nowrap">{ev.time}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── Zone dangereuse ── */}
                <div className="bg-white rounded-2xl border border-red-200 shadow-sm overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-red-500 to-red-400" />
                  <div className="p-7">
                    <h2 className="font-bold text-red-700 text-base mb-1 flex items-center gap-2">
                      <span className="material-symbols-outlined text-red-500 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
                      Zone dangereuse
                    </h2>
                    <p className="text-xs text-slate-500 mb-5">Ces actions sont irréversibles. Soyez certain de votre décision avant de continuer.</p>
                    <div className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-xl">
                      <div>
                        <p className="font-bold text-red-700 text-sm">Supprimer mon compte</p>
                        <p className="text-xs text-red-500 mt-0.5">Toutes vos données, missions et conversations seront définitivement effacées.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.confirm('Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible.') && alert('Contacter le support pour confirmer la suppression.')}
                        className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 transition-colors shadow-sm"
                      >
                        <span className="material-symbols-outlined text-[14px]">delete_forever</span>
                        Supprimer
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ════════════════════════════════════════════
                NOTIFICATIONS
            ════════════════════════════════════════════ */}
            {tab === 'notifications' && (
              <div className="space-y-6">

                {/* info banner */}
                <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-2xl">
                  <span className="material-symbols-outlined text-blue-600 text-[20px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                  <div>
                    <p className="text-sm font-bold text-blue-900">Notifications client</p>
                    <p className="text-xs text-blue-700 mt-0.5 leading-relaxed">
                      En tant que client, vous recevez uniquement les notifications liées à vos messages et à l'activité de vos missions publiées.
                    </p>
                  </div>
                </div>

                {/* Notifications client uniquement */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-primary-container to-secondary" />
                  <div className="p-7">
                    <h2 className="font-bold text-slate-800 text-base mb-1 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary-container text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>notifications_active</span>
                      Mes notifications
                    </h2>
                    <p className="text-xs text-slate-400 mb-6">Choisissez comment vous souhaitez être notifié.</p>

                    {[
                      {
                        key:   'messages',
                        icon:  'chat_bubble',
                        color: 'text-blue-600 bg-blue-50',
                        label: 'Messages reçus',
                        desc:  'Vous êtes notifié dès qu\'un prestataire vous envoie un message.',
                      },
                      {
                        key:   'missions',
                        icon:  'task_alt',
                        color: 'text-emerald-600 bg-emerald-50',
                        label: 'Missions acceptées',
                        desc:  'Un prestataire a accepté ou postulé à l\'une de vos missions publiées.',
                      },
                    ].map(({ key, icon, color, label, desc }) => (
                      <div key={key} className="flex items-center justify-between py-4 border-b border-slate-50 last:border-0">
                        <div className="flex items-center gap-4">
                          <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', color.split(' ')[1])}>
                            <span className={clsx('material-symbols-outlined text-[18px]', color.split(' ')[0])} style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 text-sm">{label}</p>
                            <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNotifs((n) => ({ ...n, [key]: !n[key] }))}
                          className={clsx(
                            'relative inline-flex h-6 rounded-full border-2 transition-colors duration-200 shrink-0',
                            notifs[key] ? 'bg-primary-container border-primary-container' : 'bg-slate-200 border-slate-200'
                          )}
                          style={{ width: 44 }}
                        >
                          <span className={clsx(
                            'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-200 mt-0.5',
                            notifs[key] ? 'translate-x-5' : 'translate-x-0.5'
                          )} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <button
                    type="button"
                    onClick={() => alert('Préférences de notifications sauvegardées.')}
                    className="flex items-center gap-2 px-7 py-2.5 bg-primary-container text-white rounded-xl font-bold text-sm hover:opacity-90 active:scale-95 transition-all shadow-sm"
                  >
                    <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>save</span>
                    Enregistrer les préférences
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      </main>
    </div>
  );
}
