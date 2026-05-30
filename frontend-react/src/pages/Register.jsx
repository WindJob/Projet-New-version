import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser, loginWithGoogle } from '../store/slices/authSlice';
import { categoryAPI, verificationAPI } from '../services/api';
import MENWorkLogo from '../components/MENWorkLogo';
import Navbar from '../components/Navbar';

/* ── Constants ──────────────────────────────────────────────────────────── */

const VERIFY_STEPS = [
  { label: 'Réception et contrôle des fichiers…',       icon: 'upload_file'      },
  { label: "Vérification de la pièce d'identité…",      icon: 'badge'            },
  { label: 'Analyse du certificat professionnel…',       icon: 'workspace_premium'},
  { label: 'Correspondance catégorie & documents…',      icon: 'category'         },
  { label: 'Validation des informations du profil…',     icon: 'manage_accounts'  },
  { label: 'Délivrance de la certification MENWork…',    icon: 'verified_user'    },
];

const CLIENT_SECTORS = [
  'Informatique & Technologies', 'Finance & Banque', 'Commerce & Distribution',
  'Industrie & Manufacture', 'Santé & Médical', 'Éducation & Formation',
  'Immobilier & Construction', 'Conseil & Services B2B', 'Transport & Logistique',
  'Énergie & Environnement', 'Médias & Communication', 'Agriculture & Agroalimentaire',
  'Administration publique', 'Autre',
];

const COMPANY_SIZES = [
  { value: '1-10',     label: 'Indépendant / TPE  (1 – 10 personnes)'  },
  { value: '11-50',    label: 'PME  (11 – 50 personnes)'               },
  { value: '51-200',   label: 'Entreprise  (51 – 200 personnes)'       },
  { value: '201-1000', label: 'ETI  (201 – 1 000 personnes)'           },
  { value: '1000+',    label: 'Grand groupe  (1 000+ personnes)'       },
];

/* ── Sub-components ─────────────────────────────────────────────────────── */

function UploadZone({ label, hint, accept, file, onChange, icon, required = true }) {
  const ref = useRef();
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-semibold text-on-surface">{label}</p>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
          required ? 'text-error bg-error/10' : 'text-on-surface-variant bg-surface-secondary'
        }`}>{required ? 'Obligatoire' : 'Optionnel'}</span>
      </div>
      <div
        onClick={() => ref.current.click()}
        className={`border-2 border-dashed rounded-xl p-5 cursor-pointer transition-all text-center group ${
          file
            ? 'border-secondary bg-secondary/5'
            : 'border-secondary/40 hover:border-secondary bg-white hover:bg-secondary/5'
        }`}
      >
        <input ref={ref} type="file" accept={accept} onChange={onChange} className="hidden" />
        {file ? (
          <div className="flex items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-secondary text-xl fill-icon">check_circle</span>
            </div>
            <div className="text-left">
              <p className="text-sm text-secondary font-semibold truncate max-w-[200px]">{file.name}</p>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {(file.size / 1024).toFixed(0)} Ko · {file.type?.split('/')[1]?.toUpperCase() || 'FICHIER'}
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center mx-auto mb-2.5 group-hover:bg-primary/10 transition-colors">
              <span className="material-symbols-outlined text-on-surface-variant text-xl group-hover:text-primary transition-colors">{icon}</span>
            </div>
            <p className="text-sm text-on-surface-variant group-hover:text-on-surface transition-colors font-medium">{hint}</p>
            <p className="text-xs text-on-surface-variant/60 mt-1">PDF · JPG · PNG — max 10 Mo</p>
          </>
        )}
      </div>
    </div>
  );
}

function PasswordStrength({ password }) {
  if (!password) return null;
  const score = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const levels = [
    { label: 'Faible', color: 'bg-error',    w: '25%'  },
    { label: 'Moyen',  color: 'bg-amber-500',w: '50%'  },
    { label: 'Bien',   color: 'bg-primary',  w: '75%'  },
    { label: 'Fort',   color: 'bg-secondary',w: '100%' },
  ];
  const lv = levels[score - 1] || levels[0];
  return (
    <div className="flex items-center gap-2 mt-1.5">
      <div className="flex-1 h-1 bg-outline rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${lv.color}`} style={{ width: lv.w }} />
      </div>
      <span className="text-xs text-on-surface-variant w-10 shrink-0">{lv.label}</span>
    </div>
  );
}

function ReqRow({ done, label }) {
  return (
    <div className={`flex items-center gap-2 text-xs transition-colors ${done ? 'text-secondary' : 'text-on-surface-variant'}`}>
      <span className={`material-symbols-outlined text-[14px] ${done ? 'fill-icon' : ''}`}>
        {done ? 'check_circle' : 'radio_button_unchecked'}
      </span>
      {label}
    </div>
  );
}

/* ── Main component ─────────────────────────────────────────────────────── */

export default function Register() {
  const navigate       = useNavigate();
  const dispatch       = useDispatch();
  const [searchParams] = useSearchParams();
  const { loading, error } = useSelector((s) => s.auth);

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    role:             searchParams.get('role') || '',
    full_name:        '',
    email:            '',
    password:         '',
    confirm_password: '',
    phone:            '',
    company:          '',
    position:         '',
    sector:           '',
    city:             '',
    country:          '',
    company_size:     '',
    title:            '',
    category:         '',
    bio:              '',
    hourly_rate:      '',
    website:          '',
  });
  const [showPwd,            setShowPwd]            = useState(false);
  const [cniFile,            setCniFile]            = useState(null);
  const [certFile,           setCertFile]           = useState(null);
  const [categories,         setCategories]         = useState([]);
  const [stepError,          setStepError]          = useState('');
  const [verifyStep,         setVerifyStep]         = useState(0);
  const [verificationResult, setVerificationResult] = useState(null);
  const [verifying,          setVerifying]          = useState(false);
  const [googleLoading,      setGoogleLoading]      = useState(false);
  const [googleError,        setGoogleError]        = useState('');

  useEffect(() => {
    categoryAPI.getCategories().then((r) => setCategories(r.data || [])).catch(() => {});
  }, []);

  const set = (e) => { setStepError(''); setForm({ ...form, [e.target.name]: e.target.value }); };

  const handleGoogleRegister = () => {
    if (!process.env.REACT_APP_GOOGLE_CLIENT_ID) {
      setGoogleError('Google Client ID non configuré (REACT_APP_GOOGLE_CLIENT_ID dans .env).');
      return;
    }
    if (!window.google?.accounts?.id) {
      setGoogleError('Service Google non disponible. Actualisez la page et réessayez.');
      return;
    }
    setGoogleError('');
    setGoogleLoading(true);
    window.google.accounts.id.initialize({
      client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID,
      callback: async (response) => {
        try {
          const result = await dispatch(loginWithGoogle(response.credential));
          if (loginWithGoogle.fulfilled.match(result)) {
            navigate('/client/dashboard');
          } else {
            setGoogleLoading(false);
            setGoogleError(result.payload || 'Inscription Google échouée. Réessayez.');
          }
        } catch {
          setGoogleLoading(false);
          setGoogleError('Une erreur est survenue lors de la connexion Google.');
        }
      },
      cancel_on_tap_outside: true,
    });
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        setGoogleLoading(false);
        if (notification.isNotDisplayed()) {
          setGoogleError("La fenêtre Google ne s'affiche pas. Désactivez les bloqueurs de pop-ups.");
        }
      }
    });
  };

  const handleRoleSelect = (role) => { setForm({ ...form, role }); setStep(2); };

  const handleStep2 = (e) => {
    e.preventDefault();
    if (form.password.length < 8)                { setStepError('Le mot de passe doit contenir au moins 8 caractères'); return; }
    if (form.password !== form.confirm_password) { setStepError('Les mots de passe ne correspondent pas'); return; }
    setStepError('');
    setStep(3);
  };

  const handleClientStep3 = async (e) => {
    e.preventDefault();
    if (!form.phone.trim())    { setStepError('Le numéro de téléphone est obligatoire'); return; }
    if (!form.company.trim())  { setStepError("Le nom de l'entreprise est obligatoire"); return; }
    if (!form.position.trim()) { setStepError('Votre fonction est obligatoire'); return; }
    if (!form.sector)          { setStepError("Le secteur d'activité est obligatoire"); return; }
    if (!form.city.trim())     { setStepError("La ville est obligatoire"); return; }
    setStepError('');
    const r = await dispatch(registerUser({
      email: form.email, password: form.password, full_name: form.full_name, role: 'client',
      phone: form.phone, company: form.company, position: form.position,
      sector: form.sector, city: form.city, country: form.country, company_size: form.company_size,
    }));
    if (registerUser.fulfilled.match(r)) navigate('/client/dashboard');
  };

  const handleProviderStep3 = (e) => {
    e.preventDefault();
    if (!form.phone.trim())          { setStepError('Le numéro de téléphone est obligatoire'); return; }
    if (!form.title.trim())          { setStepError('Le titre professionnel est obligatoire'); return; }
    if (!form.category)              { setStepError('Veuillez sélectionner votre catégorie professionnelle'); return; }
    if (!form.city.trim())           { setStepError("La ville d'exercice est obligatoire"); return; }
    if (form.bio.trim().length < 30) { setStepError('La description doit contenir au moins 30 caractères'); return; }
    setStepError('');
    setStep(4);
  };

  const handleProviderStep4 = (e) => {
    e.preventDefault();
    if (!cniFile)  { setStepError("La pièce d'identité (CNI) est obligatoire"); return; }
    if (!certFile) { setStepError('Le certificat professionnel est obligatoire'); return; }
    setStepError('');
    setStep(5);
    runVerificationFlow();
  };

  const runVerificationFlow = async () => {
    setVerifying(true);
    setVerifyStep(0);
    setVerificationResult(null);
    const delay = (ms) => new Promise((res) => setTimeout(res, ms));
    try {
      await delay(600);  setVerifyStep(1);
      await delay(900);  setVerifyStep(2);

      const regResult = await dispatch(registerUser({
        email: form.email, password: form.password, full_name: form.full_name, role: 'provider',
      }));

      await delay(800); setVerifyStep(3);

      if (!registerUser.fulfilled.match(regResult)) {
        await delay(400); setVerifyStep(4);
        await delay(400); setVerifyStep(5);
        await delay(300); setVerifyStep(6);
        setVerificationResult({
          approved: false,
          errors: [typeof regResult.payload === 'string' ? regResult.payload : 'Erreur lors de la création du compte'],
          results: {},
        });
        return;
      }

      const userId = String(regResult.payload.user_id);
      const fd = new FormData();
      fd.append('user_id',          userId);
      fd.append('category_name',    form.category);
      fd.append('phone',            form.phone);
      fd.append('title',            form.title);
      fd.append('city',             form.city);
      fd.append('bio',              form.bio);
      if (form.hourly_rate) fd.append('hourly_rate', form.hourly_rate);
      if (form.website)     fd.append('website',     form.website);
      fd.append('cni_file',         cniFile);
      fd.append('certificate_file', certFile);

      const verRes = await verificationAPI.verifyProviderRegistration(fd);
      await delay(700);  setVerifyStep(4);
      await delay(800);  setVerifyStep(5);
      await delay(700);  setVerifyStep(6);
      await delay(500);

      setVerificationResult(verRes.data);
    } catch {
      setVerifyStep(6);
      setVerificationResult({
        approved: false,
        errors: ['Une erreur est survenue lors de la vérification. Vérifiez votre connexion et réessayez.'],
        results: {},
      });
    } finally {
      setVerifying(false);
    }
  };

  const stepLabels = form.role === 'provider'
    ? ['Compte', 'Profil', 'Documents', 'Certification']
    : ['Compte', 'Votre profil'];

  const cReqs = {
    phone:    !!form.phone.trim(),
    company:  !!form.company.trim(),
    position: !!form.position.trim(),
    sector:   !!form.sector,
    city:     !!form.city.trim(),
  };
  const cPct = Math.round(Object.values(cReqs).filter(Boolean).length / 5 * 100);

  const pReqs = {
    phone:    !!form.phone.trim(),
    title:    !!form.title.trim(),
    category: !!form.category,
    city:     !!form.city.trim(),
    bio:      form.bio.trim().length >= 30,
  };
  const pPct = Math.round(Object.values(pReqs).filter(Boolean).length / 5 * 100);

  return (
    <div className="min-h-screen">
      {/* STEP 1: photo background layout */}
      {step === 1 && (
        <div
          className="min-h-screen relative flex flex-col"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1600&q=80)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative z-10">
            <Navbar />
            <div className="flex items-center justify-center min-h-screen pt-16 px-4 pb-8">
              <div className="w-full max-w-3xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Provider card */}
                  <button onClick={() => handleRoleSelect('provider')}
                    className="text-left bg-white border-l-4 border-secondary rounded-2xl p-8 hover:shadow-xl transition-shadow group">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5">
                      <span className="material-symbols-outlined text-primary text-2xl fill-icon">business_center</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-on-surface mb-3">Je propose mes services</h3>
                    <p className="text-on-surface-variant text-sm mb-5 leading-relaxed">
                      Développez votre activité en rejoignant notre réseau de professionnels de confiance et accédez à de nouveaux clients.
                    </p>
                    <ul className="space-y-2 mb-6">
                      {['Inscription gratuite', 'Gestion de calendrier', 'Portfolio en ligne', 'Paiements rapides'].map(f => (
                        <li key={f} className="flex items-center gap-2 text-sm text-on-surface-variant">
                          <span className="material-symbols-outlined text-sm text-secondary fill-icon">check_circle</span>
                          {f}
                        </li>
                      ))}
                    </ul>
                    <div className="w-full py-3 bg-secondary text-white rounded-xl text-sm font-bold text-center group-hover:bg-secondary-light transition-colors">
                      Créer mon profil
                    </div>
                  </button>

                  {/* Client card */}
                  <button onClick={() => handleRoleSelect('client')}
                    className="text-left bg-primary rounded-2xl p-8 hover:shadow-xl transition-shadow group">
                    <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center mb-5">
                      <span className="material-symbols-outlined text-white text-2xl fill-icon">person_search</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-white mb-3">Je cherche un service</h3>
                    <p className="text-blue-200 text-sm mb-5 leading-relaxed">
                      Trouvez rapidement des experts qualifiés pour vos projets : plomberie, électricité, ménage, jardinage et plus encore.
                    </p>
                    <ul className="space-y-2 mb-6">
                      {['Recherche par quartier', 'Profils vérifiés', 'Avis clients authentiques', 'Paiement sécurisé'].map(f => (
                        <li key={f} className="flex items-center gap-2 text-sm text-blue-200">
                          <span className="material-symbols-outlined text-sm text-secondary fill-icon">check_circle</span>
                          {f}
                        </li>
                      ))}
                    </ul>
                    <div className="w-full py-3 bg-white text-primary rounded-xl text-sm font-bold text-center group-hover:bg-blue-50 transition-colors">
                      Commencer maintenant
                    </div>
                  </button>
                </div>
                <p className="text-center text-sm text-white/70 mt-6">
                  Déjà un compte ?{' '}
                  <Link to="/login" className="text-teal font-semibold hover:underline">Se connecter</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEPS 2+: form layout with navbar */}
      {step > 1 && (
        <div className="min-h-screen bg-white">
          <Navbar />
          <div className="pt-24 pb-16 px-4 flex flex-col items-center">
            {/* Logo */}
            <Link to="/" className="inline-block mb-6">
              <MENWorkLogo size="lg" />
            </Link>

            {/* Step indicator */}
            <div className="flex items-center gap-2 mb-8">
              {stepLabels.map((label, idx) => {
                const s      = idx + 2;
                const active = step === s;
                const done   = step > s;
                return (
                  <React.Fragment key={label}>
                    <div className="flex items-center gap-1.5">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                        done   ? 'bg-secondary text-white' :
                        active ? 'bg-primary text-white shadow-md shadow-primary/30' :
                                 'bg-surface-secondary text-on-surface-variant border border-outline'
                      }`}>
                        {done ? <span className="material-symbols-outlined text-sm">check</span> : idx + 1}
                      </div>
                      <span className={`text-sm font-medium hidden sm:block transition-colors ${
                        active ? 'text-on-surface' : done ? 'text-secondary' : 'text-on-surface-variant'
                      }`}>{label}</span>
                    </div>
                    {idx < stepLabels.length - 1 && (
                      <div className={`w-10 h-px transition-all ${step > s ? 'bg-secondary' : 'bg-outline'}`} />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            <div className="w-full max-w-2xl">

          {/* ══ STEP 2 — Credentials ══ */}
          {step === 2 && (
            <div className="bg-blue-50 border-t-4 border-primary rounded-2xl p-8 shadow-card-md">
              <button onClick={() => setStep(1)}
                className="flex items-center gap-1.5 text-sm text-secondary hover:text-secondary-light mb-6 transition-colors font-medium">
                <span className="material-symbols-outlined text-base">arrow_back</span> Changer de rôle
              </button>

              <h2 className="font-display text-2xl font-black text-on-surface mb-1">
                {form.role === 'provider' ? 'Créer votre compte prestataire' : 'Créer votre compte client'}
              </h2>
              <p className="text-on-surface-variant text-sm mb-6">Vos identifiants de connexion</p>

              {(error || stepError) && (
                <div className="mb-5 flex items-center gap-3 p-3.5 bg-error-container text-error rounded-xl border border-error/20">
                  <span className="material-symbols-outlined text-base fill-icon shrink-0">error</span>
                  <p className="text-sm">{stepError || error}</p>
                </div>
              )}

              <form onSubmit={handleStep2} className="space-y-4">
                <div>
                  <label className="label">Nom complet <span className="text-error">*</span></label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">person</span>
                    <input type="text" name="full_name" value={form.full_name} onChange={set} required
                      placeholder="Jean Dupont" className="input-field pl-11" />
                  </div>
                </div>

                <div>
                  <label className="label">Email <span className="text-error">*</span></label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">email</span>
                    <input type="email" name="email" value={form.email} onChange={set} required
                      placeholder="votre@email.com" className="input-field pl-11" />
                  </div>
                </div>

                <div>
                  <label className="label">Mot de passe <span className="text-error">*</span></label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">lock</span>
                    <input type={showPwd ? 'text' : 'password'} name="password" value={form.password} onChange={set} required
                      placeholder="Minimum 8 caractères" className="input-field pl-11 pr-12" />
                    <button type="button" onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors">
                      <span className="material-symbols-outlined text-lg">{showPwd ? 'visibility_off' : 'visibility'}</span>
                    </button>
                  </div>
                  <PasswordStrength password={form.password} />
                </div>

                <div>
                  <label className="label">Confirmer le mot de passe <span className="text-error">*</span></label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">lock</span>
                    <input type="password" name="confirm_password" value={form.confirm_password} onChange={set} required
                      placeholder="Répéter le mot de passe"
                      className={`input-field pl-11 ${
                        form.confirm_password && form.password !== form.confirm_password ? 'input-error' : ''
                      }`} />
                  </div>
                  {form.confirm_password && form.password !== form.confirm_password && (
                    <p className="mt-1 text-xs text-error">Les mots de passe ne correspondent pas</p>
                  )}
                </div>

                <button type="submit" disabled={loading || !!(form.confirm_password && form.password !== form.confirm_password)}
                  className="w-full py-3.5 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors flex items-center justify-center gap-2 mt-1 disabled:opacity-60">
                  {loading
                    ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Chargement…</>
                    : <>Suivant <span className="material-symbols-outlined text-base">arrow_forward</span></>
                  }
                </button>
              </form>

              {form.role === 'client' && (
                <div className="mt-4">
                  <div className="flex items-center gap-3 my-3">
                    <div className="flex-1 h-px bg-outline" />
                    <span className="text-xs text-on-surface-variant">ou inscription rapide</span>
                    <div className="flex-1 h-px bg-outline" />
                  </div>
                  {googleError && (
                    <div className="mb-3 flex items-start gap-2.5 p-3 bg-error-container text-error rounded-xl border border-error/20">
                      <span className="material-symbols-outlined text-base shrink-0 mt-0.5 fill-icon">error</span>
                      <p className="text-xs leading-relaxed">{googleError}</p>
                    </div>
                  )}
                  <button type="button" onClick={handleGoogleRegister} disabled={googleLoading}
                    className="w-full flex items-center justify-center gap-3 border border-outline bg-white hover:bg-surface-secondary rounded-xl py-3 transition-colors disabled:opacity-50">
                    {googleLoading ? (
                      <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                    )}
                    <span className="text-sm text-on-surface font-medium">
                      {googleLoading ? 'Connexion en cours…' : "S'inscrire avec Google"}
                    </span>
                  </button>
                  <p className="text-center text-[10px] text-on-surface-variant mt-1.5">Inscription instantanée · Réservé aux clients</p>
                </div>
              )}

              <p className="text-center text-xs text-on-surface-variant mt-4">
                En vous inscrivant, vous acceptez nos{' '}
                <Link to="/" className="text-primary hover:underline">Conditions d'utilisation</Link>{' '}
                et notre <Link to="/" className="text-primary hover:underline">Politique de confidentialité</Link>
              </p>
              <div className="mt-5 pt-5 border-t border-outline text-center">
                <p className="text-sm text-on-surface-variant">
                  Déjà un compte ?{' '}
                  <Link to="/login" className="text-primary font-semibold hover:underline">Se connecter</Link>
                </p>
              </div>
            </div>
          )}

          {/* ══ STEP 3 — Client profile ══ */}
          {step === 3 && form.role === 'client' && (
            <div className="bg-blue-50 border-t-4 border-primary rounded-2xl p-8 shadow-card-md">
              <button onClick={() => setStep(2)}
                className="flex items-center gap-1.5 text-sm text-secondary hover:text-secondary-light mb-6 transition-colors font-medium">
                <span className="material-symbols-outlined text-base">arrow_back</span> Retour
              </button>

              <div className="flex items-start justify-between mb-1">
                <div>
                  <h2 className="font-display text-2xl font-black text-on-surface">Profil entreprise</h2>
                  <p className="text-on-surface-variant text-sm mt-0.5">
                    Ces informations nous permettent de vous recommander les meilleurs experts.
                  </p>
                </div>
                <div className="shrink-0 ml-4 text-right">
                  <span className={`text-2xl font-black ${cPct === 100 ? 'text-secondary' : cPct >= 60 ? 'text-amber-500' : 'text-on-surface-variant'}`}>
                    {cPct}%
                  </span>
                  <p className="text-[10px] text-on-surface-variant">complété</p>
                </div>
              </div>

              <div className="mb-6 mt-3">
                <div className="h-1.5 bg-surface-secondary rounded-full overflow-hidden mb-3">
                  <div className={`h-full rounded-full transition-all duration-500 ${
                    cPct === 100 ? 'bg-secondary' : cPct >= 60 ? 'bg-amber-500' : 'bg-primary'
                  }`} style={{ width: `${cPct}%` }} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1">
                  <ReqRow done={cReqs.phone}    label="Téléphone"          />
                  <ReqRow done={cReqs.company}  label="Entreprise"         />
                  <ReqRow done={cReqs.position} label="Fonction"           />
                  <ReqRow done={cReqs.sector}   label="Secteur d'activité" />
                  <ReqRow done={cReqs.city}     label="Ville"              />
                </div>
              </div>

              {(error || stepError) && (
                <div className="mb-5 flex items-center gap-3 p-3.5 bg-error-container text-error rounded-xl border border-error/20">
                  <span className="material-symbols-outlined text-base fill-icon shrink-0">error</span>
                  <p className="text-sm">{stepError || error}</p>
                </div>
              )}

              <form onSubmit={handleClientStep3} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Téléphone <span className="text-error">*</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">phone</span>
                      <input type="tel" name="phone" value={form.phone} onChange={set}
                        placeholder="+237 6 00 00 00 00" className="input-field pl-11" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Entreprise / Organisation <span className="text-error">*</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">domain</span>
                      <input type="text" name="company" value={form.company} onChange={set}
                        placeholder="Nom de votre entreprise" className="input-field pl-11" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Votre fonction <span className="text-error">*</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">badge</span>
                      <input type="text" name="position" value={form.position} onChange={set}
                        placeholder="Ex : Directeur général, DSI…" className="input-field pl-11" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Secteur d'activité <span className="text-error">*</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">category</span>
                      <select name="sector" value={form.sector} onChange={set}
                        className="input-field pl-11 appearance-none cursor-pointer">
                        <option value="">Sélectionner votre secteur</option>
                        {CLIENT_SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Ville <span className="text-error">*</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">location_on</span>
                      <input type="text" name="city" value={form.city} onChange={set}
                        placeholder="Douala, Yaoundé…" className="input-field pl-11" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Taille de l'entreprise <span className="text-xs font-normal text-on-surface-variant">(optionnel)</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">groups</span>
                      <select name="company_size" value={form.company_size} onChange={set}
                        className="input-field pl-11 appearance-none cursor-pointer">
                        <option value="">Sélectionner</option>
                        {COMPANY_SIZES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="label">Pays <span className="text-xs font-normal text-on-surface-variant">(optionnel)</span></label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">public</span>
                    <input type="text" name="country" value={form.country} onChange={set}
                      placeholder="Cameroun, Sénégal…" className="input-field pl-11" />
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-primary/5 border border-primary/15 rounded-xl">
                  <span className="material-symbols-outlined text-primary text-lg mt-0.5 shrink-0">info</span>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    Ces informations permettent de personnaliser vos recommandations. Elles restent confidentielles et ne sont jamais partagées sans votre consentement.
                  </p>
                </div>

                <button type="submit" disabled={loading} className="w-full py-3.5 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
                  {loading
                    ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Création du compte…</>
                    : <><span className="material-symbols-outlined text-base">person_add</span> Créer mon compte</>
                  }
                </button>
              </form>
            </div>
          )}

          {/* ══ STEP 3 — Provider professional profile ══ */}
          {step === 3 && form.role === 'provider' && (
            <div className="bg-blue-50 border-t-4 border-primary rounded-2xl p-8 shadow-card-md">
              <button onClick={() => setStep(2)}
                className="flex items-center gap-1.5 text-sm text-secondary hover:text-secondary-light mb-6 transition-colors font-medium">
                <span className="material-symbols-outlined text-base">arrow_back</span> Retour
              </button>

              <div className="flex items-start justify-between mb-1">
                <div>
                  <h2 className="font-display text-2xl font-black text-on-surface">Profil professionnel</h2>
                  <p className="text-on-surface-variant text-sm mt-0.5">
                    Ces informations seront visibles sur votre profil public et analysées pour la certification.
                  </p>
                </div>
                <div className="shrink-0 ml-4 text-right">
                  <span className={`text-2xl font-black ${pPct === 100 ? 'text-secondary' : pPct >= 60 ? 'text-amber-500' : 'text-on-surface-variant'}`}>
                    {pPct}%
                  </span>
                  <p className="text-[10px] text-on-surface-variant">complété</p>
                </div>
              </div>

              <div className="mb-6 mt-3">
                <div className="h-1.5 bg-surface-secondary rounded-full overflow-hidden mb-3">
                  <div className={`h-full rounded-full transition-all duration-500 ${
                    pPct === 100 ? 'bg-secondary' : pPct >= 60 ? 'bg-amber-500' : 'bg-primary'
                  }`} style={{ width: `${pPct}%` }} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1">
                  <ReqRow done={pReqs.phone}    label="Téléphone"              />
                  <ReqRow done={pReqs.title}    label="Titre professionnel"    />
                  <ReqRow done={pReqs.category} label="Catégorie"              />
                  <ReqRow done={pReqs.city}     label="Ville d'exercice"       />
                  <ReqRow done={pReqs.bio}      label="Description (30+ car.)" />
                </div>
              </div>

              {stepError && (
                <div className="mb-5 flex items-center gap-3 p-3.5 bg-error-container text-error rounded-xl border border-error/20">
                  <span className="material-symbols-outlined text-base fill-icon shrink-0">error</span>
                  <p className="text-sm">{stepError}</p>
                </div>
              )}

              <form onSubmit={handleProviderStep3} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Téléphone <span className="text-error">*</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">phone</span>
                      <input type="tel" name="phone" value={form.phone} onChange={set}
                        placeholder="+237 6 00 00 00 00" className="input-field pl-11" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Ville d'exercice <span className="text-error">*</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">location_on</span>
                      <input type="text" name="city" value={form.city} onChange={set}
                        placeholder="Douala, Yaoundé…" className="input-field pl-11" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="label">Titre professionnel <span className="text-error">*</span></label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">work</span>
                    <input type="text" name="title" value={form.title} onChange={set}
                      placeholder="Ex : Développeur Full-Stack, Électricien certifié…"
                      className="input-field pl-11" />
                  </div>
                  <p className="text-xs text-on-surface-variant mt-1">Tel que vous souhaitez apparaître auprès des clients</p>
                </div>

                <div>
                  <label className="label">Catégorie professionnelle <span className="text-error">*</span></label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">category</span>
                    <select name="category" value={form.category} onChange={set}
                      className="input-field pl-11 appearance-none cursor-pointer">
                      <option value="">Sélectionner votre domaine d'activité</option>
                      {(categories.length > 0 ? categories : [
                        { name: 'Informatique & Tech' }, { name: 'Design & Créativité' },
                        { name: 'Marketing & Digital' }, { name: 'Juridique & Fiscal' },
                        { name: 'Bâtiment & Architecture' }, { name: 'Santé & Bien-être' },
                        { name: 'Finance & Comptabilité' }, { name: 'Transport & Logistique' },
                      ]).map((c) => (
                        <option key={c.name} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Tarif horaire (FCFA) <span className="text-xs font-normal text-on-surface-variant">(optionnel)</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">payments</span>
                      <input type="number" name="hourly_rate" value={form.hourly_rate} onChange={set}
                        placeholder="Ex : 15 000" className="input-field pl-11" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Site web / LinkedIn <span className="text-xs font-normal text-on-surface-variant">(optionnel)</span></label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">link</span>
                      <input type="url" name="website" value={form.website} onChange={set}
                        placeholder="https://…" className="input-field pl-11" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="label flex items-center justify-between">
                    <span>Description professionnelle <span className="text-error">*</span></span>
                    <span className={`text-xs font-normal ${form.bio.length >= 30 ? 'text-secondary' : 'text-on-surface-variant'}`}>
                      {form.bio.length} / 30 min
                    </span>
                  </label>
                  <textarea name="bio" value={form.bio} onChange={set} rows={4}
                    placeholder="Décrivez votre expertise, votre expérience et vos spécialités professionnelles…"
                    className="input-field resize-none" />
                  <p className="text-xs text-on-surface-variant mt-1">Visible sur votre profil public · analysée lors de la vérification</p>
                </div>

                <button type="submit" className="w-full py-3.5 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors flex items-center justify-center gap-2">
                  Suivant — Documents d'identité
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </button>
              </form>
            </div>
          )}

          {/* ══ STEP 4 — Provider documents ══ */}
          {step === 4 && form.role === 'provider' && (
            <div className="bg-blue-50 border-t-4 border-primary rounded-2xl p-8 shadow-card-md">
              <button onClick={() => setStep(3)}
                className="flex items-center gap-1.5 text-sm text-secondary hover:text-secondary-light mb-6 transition-colors font-medium">
                <span className="material-symbols-outlined text-base">arrow_back</span> Retour
              </button>

              <h2 className="font-display text-2xl font-black text-on-surface mb-1">Documents requis</h2>
              <p className="text-on-surface-variant text-sm mb-5">
                La certification ne sera accordée qu'après validation complète de ces documents.
              </p>

              <div className="flex items-start gap-3 p-4 bg-primary/5 border border-primary/15 rounded-xl mb-5">
                <span className="material-symbols-outlined text-primary text-lg mt-0.5 shrink-0">shield_lock</span>
                <div>
                  <p className="text-sm font-semibold text-on-surface mb-0.5">Sécurité & confidentialité</p>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    Vos documents sont chiffrés en transit (TLS 1.3) et au repos (AES-256). Ils ne sont utilisés qu'à des fins de vérification et ne sont jamais partagés avec des tiers.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-surface-secondary border border-outline rounded-xl mb-5">
                <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Documents requis pour la certification</p>
                <div className="space-y-2">
                  <ReqRow done={!!cniFile}  label="Carte Nationale d'Identité (CNI) recto-verso" />
                  <ReqRow done={!!certFile} label="Certificat / Diplôme professionnel correspondant à votre catégorie" />
                </div>
              </div>

              {stepError && (
                <div className="mb-5 flex items-center gap-3 p-3.5 bg-error-container text-error rounded-xl border border-error/20">
                  <span className="material-symbols-outlined text-base fill-icon shrink-0">error</span>
                  <p className="text-sm">{stepError}</p>
                </div>
              )}

              <form onSubmit={handleProviderStep4} className="space-y-5">
                <UploadZone
                  label="Carte Nationale d'Identité (CNI)"
                  hint="Recto et verso lisibles — pièce en cours de validité"
                  accept="image/*,.pdf"
                  file={cniFile}
                  onChange={(e) => setCniFile(e.target.files[0] || null)}
                  icon="badge"
                />
                <UploadZone
                  label={`Certificat / Diplôme professionnel${form.category ? ` — ${form.category}` : ''}`}
                  hint="Diplôme, attestation ou preuve de votre qualification professionnelle"
                  accept="image/*,.pdf"
                  file={certFile}
                  onChange={(e) => setCertFile(e.target.files[0] || null)}
                  icon="workspace_premium"
                />

                {cniFile && certFile && (
                  <div className="p-4 bg-secondary/5 border border-secondary/20 rounded-xl">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="material-symbols-outlined text-secondary text-base fill-icon">task_alt</span>
                      <p className="text-sm font-semibold text-secondary">Dossier complet — prêt pour la vérification</p>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-xs text-on-surface-variant">
                      <span>✓ {cniFile.name.slice(0, 26)}{cniFile.name.length > 26 ? '…' : ''}</span>
                      <span>✓ {certFile.name.slice(0, 26)}{certFile.name.length > 26 ? '…' : ''}</span>
                    </div>
                  </div>
                )}

                <button type="submit" disabled={!cniFile || !certFile} className="w-full py-3.5 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
                  <span className="material-symbols-outlined text-base">verified_user</span>
                  Soumettre pour certification
                </button>
                <p className="text-center text-xs text-on-surface-variant">
                  En soumettant, vous certifiez que les documents fournis sont authentiques et vous appartiennent.
                </p>
              </form>
            </div>
          )}

          {/* ══ STEP 5 — Certification ══ */}
          {step === 5 && form.role === 'provider' && (
            <div className="bg-white border border-outline rounded-2xl p-8 text-center shadow-card-md">

              {/* LOADING */}
              {(verifying || !verificationResult) && (
                <>
                  <div className="relative w-28 h-28 mx-auto mb-6">
                    <div className="absolute inset-0 rounded-full border-2 border-primary/15 animate-ping" style={{ animationDuration: '2.5s' }} />
                    <div className="absolute inset-3 rounded-full border-2 border-primary/25 animate-pulse" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-[88px] h-[88px] rounded-full bg-primary flex items-center justify-center shadow-brand">
                        <span className="material-symbols-outlined text-white text-3xl fill-icon" style={{ animation: 'spin 2.5s linear infinite' }}>verified_user</span>
                      </div>
                    </div>
                  </div>
                  <h2 className="font-display text-2xl font-black text-on-surface mb-2">Vérification en cours…</h2>
                  <p className="text-on-surface-variant text-sm mb-8">Analyse de votre dossier complet. Merci de patienter.</p>

                  <div className="space-y-2 text-left max-w-xs mx-auto">
                    {VERIFY_STEPS.map((s, idx) => {
                      const done   = verifyStep > idx + 1;
                      const active = verifyStep === idx + 1;
                      return (
                        <div key={s.label}
                          className={`flex items-center gap-3 p-3 rounded-xl transition-all duration-300 ${
                            active ? 'bg-primary/8 border border-primary/20' :
                            done   ? 'opacity-60' : 'opacity-20'
                          }`}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            done   ? 'bg-secondary' :
                            active ? 'bg-primary'   : 'bg-surface-secondary'
                          }`}>
                            {done   ? <span className="material-symbols-outlined text-white text-sm">check</span> :
                             active ? <span className="material-symbols-outlined text-white text-sm" style={{ animation: 'spin 1s linear infinite' }}>refresh</span> :
                                      <span className="material-symbols-outlined text-on-surface-variant text-sm">{s.icon}</span>}
                          </div>
                          <span className={`text-sm ${
                            active ? 'text-primary font-semibold' :
                            done   ? 'text-on-surface-variant'   : 'text-on-surface-variant/40'
                          }`}>{s.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* SUCCESS */}
              {!verifying && verificationResult?.approved && (
                <div style={{ animation: 'fadeInUp 0.5s ease-out both' }}>
                  <div className="relative mx-auto mb-6" style={{ width: 152, height: 152, animation: 'scaleIn 0.6s ease-out 0.1s both' }}>
                    <div className="absolute inset-0 rounded-full bg-secondary/20 blur-xl animate-pulse" />
                    <div className="absolute inset-0 rounded-full p-[3px]"
                      style={{ background: 'linear-gradient(135deg, #1E3A8A 0%, #059669 60%, #1E3A8A 100%)' }}>
                      <div className="w-full h-full rounded-full bg-white flex flex-col items-center justify-center gap-0.5">
                        <span className="material-symbols-outlined text-secondary fill-icon" style={{ fontSize: 52 }}>verified</span>
                        <span className="text-on-surface text-[9px] font-black tracking-[0.25em] leading-none">CERTIFIÉ</span>
                        <span className="text-on-surface-variant text-[8px] tracking-widest font-medium">MENWORK</span>
                      </div>
                    </div>
                  </div>

                  <h2 className="font-display text-2xl font-black text-on-surface mb-1">Félicitations !</h2>
                  <p className="text-on-surface-variant text-sm mb-1">Votre dossier a été validé avec succès.</p>
                  <p className="text-on-surface-variant text-xs mb-6">
                    Votre profil est désormais{' '}
                    <span className="text-secondary font-semibold">certifié MENWORK</span>{' '}
                    et visible par les clients.
                  </p>

                  <div className="grid grid-cols-2 gap-3 mb-5 max-w-xs mx-auto">
                    {[{ label: 'Identité', icon: 'badge', key: 'cni' }, { label: 'Certification', icon: 'workspace_premium', key: 'certificate' }].map(({ label, icon, key }) => {
                      const d = verificationResult.results?.[key];
                      return (
                        <div key={label} className="bg-secondary/5 border border-secondary/20 rounded-xl p-4">
                          <span className="material-symbols-outlined text-secondary text-2xl fill-icon block mb-1.5">{icon}</span>
                          <p className="text-sm font-bold text-on-surface mb-0.5">{label}</p>
                          <p className="text-xs text-secondary font-semibold">Validé</p>
                          {d?.confidence !== undefined && (
                            <p className="text-[10px] text-on-surface-variant mt-0.5">{d.confidence}% fiabilité</p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-center gap-2 px-4 py-2.5 bg-primary/5 border border-primary/15 rounded-xl max-w-xs mx-auto mb-6">
                    <span className="material-symbols-outlined text-primary text-base fill-icon">category</span>
                    <span className="text-sm text-on-surface">
                      Catégorie validée : <span className="text-primary font-bold">{form.category}</span>
                    </span>
                  </div>

                  <button onClick={() => navigate('/provider/dashboard')} className="w-full max-w-xs mx-auto py-3.5 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined">rocket_launch</span>
                    Accéder à mon espace prestataire
                  </button>
                </div>
              )}

              {/* FAILURE */}
              {!verifying && verificationResult && !verificationResult.approved && (
                <div style={{ animation: 'fadeInUp 0.4s ease-out both' }}>
                  <div className="w-24 h-24 rounded-full bg-error/10 border-2 border-error/20 flex items-center justify-center mx-auto mb-5">
                    <span className="material-symbols-outlined text-error fill-icon" style={{ fontSize: 48 }}>gpp_bad</span>
                  </div>
                  <h2 className="font-display text-2xl font-black text-on-surface mb-1">Certification refusée</h2>
                  <p className="text-on-surface-variant text-sm mb-5">
                    Des problèmes ont été détectés dans votre dossier. Corrigez-les puis réessayez.
                  </p>

                  <div className="space-y-2 mb-6 text-left max-w-sm mx-auto">
                    {verificationResult.errors?.map((err, i) => (
                      <div key={i} className="flex items-start gap-2.5 p-3.5 bg-error-container text-error rounded-xl border border-error/20">
                        <span className="material-symbols-outlined text-base mt-0.5 shrink-0 fill-icon">error</span>
                        <p className="text-sm">{err}</p>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl max-w-sm mx-auto mb-5 text-left">
                    <div className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-amber-600 text-base mt-0.5 shrink-0">tips_and_updates</span>
                      <p className="text-xs text-amber-800 leading-relaxed">
                        Assurez-vous que vos documents sont lisibles, non expirés et correspondent bien à la catégorie sélectionnée.
                      </p>
                    </div>
                  </div>

                  <button onClick={() => { setStep(4); setVerificationResult(null); setVerifyStep(0); }}
                    className="w-full max-w-xs mx-auto py-3.5 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-base">refresh</span>
                    Soumettre de nouveaux documents
                  </button>
                </div>
              )}
            </div>
          )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin     { from { transform: rotate(0deg);          } to { transform: rotate(360deg);       } }
        @keyframes fadeInUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        @keyframes scaleIn  { from { opacity:0; transform:scale(0.6); } to { opacity:1; transform:scale(1);  } }
      `}</style>
    </div>
  );
}
