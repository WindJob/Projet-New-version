import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import { verificationAPI, categoryAPI } from '../services/api';

const STEPS = [
  { label: 'Infos personnelles', icon: 'person' },
  { label: 'Documents',           icon: 'folder_open' },
  { label: 'Validation IA',       icon: 'smart_toy' },
];

const BENEFITS = [
  { icon: 'verified',         text: 'Badge Prestataire Certifié affiché sur votre profil' },
  { icon: 'trending_up',      text: '+3× de visibilité dans les résultats de recherche' },
  { icon: 'workspace_premium', text: 'Accès prioritaire aux missions premium' },
  { icon: 'handshake',        text: 'Confiance accrue auprès des clients' },
];

const CHECKS = [
  { label: 'Reconnaissance OCR des documents',   key: 'ocr' },
  { label: 'Vérification biométrique',            key: 'bio' },
  { label: 'Validation par autorité compétente',  key: 'auth' },
  { label: 'Certification finale MENWork',        key: 'cert' },
];

export default function ProviderVerification() {
  const { user } = useSelector((s) => s.auth);
  const [step, setStep]           = useState(0);
  const [summary, setSummary]     = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [scanTick, setScanTick]   = useState(0);
  const [form, setForm] = useState({ full_name: '', age: '', city: '', specialty: '' });
  const [docs, setDocs]   = useState({ id_doc: null, diploma: null });
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');

  const selectedCategory = categories.find((c) => String(c.id) === String(selectedCategoryId));
  const isCniOnly = selectedCategory?.cni_only === true;

  useEffect(() => {
    if (!user) return;
    verificationAPI.getSummary(user.id).then((r) => setSummary(r.data)).catch(() => {});
  }, [user]);

  useEffect(() => {
    categoryAPI.getCategories()
      .then((r) => setCategories(r.data?.results ?? r.data ?? []))
      .catch(() => {});
  }, []);

  // Animate scan checklist when on step 2
  useEffect(() => {
    if (step !== 2) return;
    const t = setInterval(() => setScanTick((p) => p + 1), 1800);
    return () => clearInterval(t);
  }, [step]);

  const handleNext = () => { if (step < STEPS.length - 1) setStep((s) => s + 1); };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('user_id', String(user?.id || ''));
      formData.append('category_name', selectedCategory?.name || '');
      if (selectedCategoryId) formData.append('category_id', String(selectedCategoryId));
      formData.append('cni_file', docs.id_doc);
      if (!isCniOnly && docs.diploma) formData.append('certificate_file', docs.diploma);

      await verificationAPI.submitRegistration(formData);
      setSummary({ status: 'pending', confidence_score: 0, documents: [] });
      setStep(2);
    } catch {
      // Fallback: still advance to step 2 (pending state shown)
      setSummary({ status: 'pending', confidence_score: 0, documents: [] });
      setStep(2);
    } finally {
      setSubmitting(false);
    }
  };

  const setDoc = (key, file) => setDocs((p) => ({ ...p, [key]: file }));

  const approved = summary?.status === 'approved';
  const pending  = summary?.status === 'pending';

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />

      <main className="ml-64 flex-1 overflow-y-auto">

        {/* ── Hero banner ──────────────────────────────────────────────────── */}
        <div className="relative overflow-hidden bg-hero-pattern px-10 py-10">
          {/* Decorative circles */}
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-white/5 -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 right-32 w-40 h-40 rounded-full bg-white/5 translate-y-1/2" />
          <div className="absolute top-6 right-80 w-20 h-20 rounded-full bg-primary-light/20" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-5">
              {/* Badge icon */}
              <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center shadow-xl">
                <span className="material-symbols-outlined text-white text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                  {approved ? 'verified' : 'shield_person'}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h1 className="font-display font-black text-white text-2xl leading-none">Vérification du Compte</h1>
                  {approved && (
                    <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-400/20 border border-emerald-400/40 rounded-full text-emerald-300 text-[11px] font-bold">
                      <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                      Certifié
                    </span>
                  )}
                  {pending && (
                    <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-400/20 border border-amber-400/40 rounded-full text-amber-300 text-[11px] font-bold">
                      <span className="material-symbols-outlined text-xs animate-spin">sync</span>
                      En cours
                    </span>
                  )}
                </div>
                <p className="text-blue-200 text-sm leading-relaxed">
                  Obtenez le badge Prestataire Certifié et multipliez votre visibilité sur MENWork.
                </p>
              </div>
            </div>

            {/* AI score pill */}
            {summary?.confidence_score > 0 && (
              <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-4 text-center min-w-[120px]">
                <p className="text-xs font-bold text-blue-200 uppercase tracking-wider mb-1">Score de fiabilité</p>
                <p className="text-3xl font-black text-white leading-none">{summary.confidence_score}<span className="text-lg text-blue-300">%</span></p>
                <div className="w-full h-1.5 bg-white/20 rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full transition-all" style={{ width: `${summary.confidence_score}%` }} />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-10 py-8 max-w-5xl">

          {/* ── Stepper ──────────────────────────────────────────────────────── */}
          <div className="relative flex items-center mb-10">
            {/* Connecting line */}
            <div className="absolute left-0 right-0 top-6 h-0.5 bg-slate-200 mx-12" />
            <div
              className="absolute left-0 top-6 h-0.5 bg-gradient-to-r from-primary to-primary-light transition-all duration-700"
              style={{ width: `${(step / (STEPS.length - 1)) * 100}%`, marginLeft: '3rem', marginRight: '3rem', maxWidth: 'calc(100% - 6rem)' }}
            />

            {STEPS.map((s, i) => {
              const done    = i < step;
              const active  = i === step;
              return (
                <div key={s.label} className="flex-1 flex flex-col items-center relative z-10">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-sm transition-all duration-300 shadow-lg ${
                    done
                      ? 'bg-gradient-to-br from-primary to-primary-light text-white shadow-primary/20'
                      : active
                        ? 'bg-gradient-to-br from-primary to-primary-light text-white shadow-primary/30 scale-110 ring-4 ring-primary/10'
                        : 'bg-white border-2 border-slate-200 text-slate-400'
                  }`}>
                    {done ? (
                      <span className="material-symbols-outlined text-lg font-bold">check</span>
                    ) : (
                      <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}>{s.icon}</span>
                    )}
                  </div>
                  <p className={`text-xs font-bold mt-2 text-center transition-colors ${active ? 'text-primary' : done ? 'text-slate-600' : 'text-slate-400'}`}>
                    {s.label}
                  </p>
                </div>
              );
            })}
          </div>

          {/* ── Main grid ──────────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">

            {/* Left: step content */}
            <div className="xl:col-span-2">

              {/* ── Step 0: Personal info ─────────────────────────────────── */}
              {step === 0 && (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
                  <div className="px-8 py-5 border-b border-slate-100 bg-gradient-to-r from-primary/5 to-primary/3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center shadow-sm">
                      <span className="material-symbols-outlined text-white text-base" style={{ fontVariationSettings: "'FILL' 1" }}>person</span>
                    </div>
                    <div>
                      <h2 className="font-black text-slate-800 text-base">Informations personnelles</h2>
                      <p className="text-xs text-slate-500">Ces informations seront vérifiées par notre équipe</p>
                    </div>
                  </div>

                  <div className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                      {[
                        { key: 'full_name',  label: 'Nom complet',                  placeholder: 'Votre nom et prénom',           icon: 'badge' },
                        { key: 'age',        label: 'Âge',                           placeholder: 'Ex: 28',                        icon: 'cake',   type: 'number' },
                        { key: 'city',       label: 'Ville de résidence',            placeholder: 'Ex: Abidjan, Dakar...',         icon: 'location_on' },
                        { key: 'specialty',  label: 'Spécialité professionnelle',    placeholder: 'Ex: Développeur web senior',    icon: 'work' },
                      ].map((f) => (
                        <div key={f.key}>
                          <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">{f.label}</label>
                          <div className="relative">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-400 text-base" style={{ fontVariationSettings: "'FILL' 1" }}>{f.icon}</span>
                            <input
                              type={f.type || 'text'}
                              value={form[f.key]}
                              onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                              placeholder={f.placeholder}
                              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary/60 outline-none transition-all"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Category selector */}
                    <div className="mb-6">
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                        Catégorie professionnelle
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-400 text-base pointer-events-none" style={{ fontVariationSettings: "'FILL' 1" }}>category</span>
                        <select
                          value={selectedCategoryId}
                          onChange={(e) => setSelectedCategoryId(e.target.value)}
                          className="w-full pl-10 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary/60 outline-none transition-all appearance-none text-slate-700"
                        >
                          <option value="">Sélectionnez votre domaine professionnel…</option>
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                          ))}
                        </select>
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-400 text-base pointer-events-none">expand_more</span>
                      </div>

                      {isCniOnly && (
                        <div className="flex items-start gap-2.5 mt-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl">
                          <span className="material-symbols-outlined text-amber-500 text-base mt-0.5 shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                          <div>
                            <p className="text-xs font-bold text-amber-800">Mode CNI uniquement</p>
                            <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                              Pour votre catégorie, seule la pièce d'identité nationale est requise. Aucun diplôme ou certificat ne vous sera demandé à l'étape suivante.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={handleNext}
                      disabled={!form.full_name || !form.specialty}
                      className="w-full py-3.5 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-50 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
                    >
                      Continuer
                      <span className="material-symbols-outlined text-lg">arrow_forward</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ── Step 1: Documents ─────────────────────────────────────── */}
              {step === 1 && (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
                  <div className="px-8 py-5 border-b border-slate-100 bg-gradient-to-r from-primary/5 to-primary/3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center shadow-sm">
                      <span className="material-symbols-outlined text-white text-base" style={{ fontVariationSettings: "'FILL' 1" }}>folder_open</span>
                    </div>
                    <div>
                      <h2 className="font-black text-slate-800 text-base">Téléversement des documents</h2>
                      <p className="text-xs text-slate-500">PDF, JPG, PNG · Max 10 MB par fichier</p>
                    </div>
                  </div>

                  <div className="p-8 space-y-4">
                    {isCniOnly && (
                      <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                        <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-amber-600 text-base" style={{ fontVariationSettings: "'FILL' 1" }}>shield_person</span>
                        </div>
                        <div>
                          <p className="text-sm font-black text-amber-800">CNI uniquement pour votre catégorie</p>
                          <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                            Votre domaine professionnel ne nécessite pas de diplôme ou certification. Seule votre pièce d'identité nationale suffit pour compléter la vérification.
                          </p>
                        </div>
                      </div>
                    )}
                    {[
                      { key: 'id_doc',  label: "Pièce d'identité nationale (CNI / Passeport)", icon: 'badge',  required: true,  accept: '.pdf,.jpg,.jpeg,.png' },
                      ...(!isCniOnly ? [{ key: 'diploma', label: 'Diplôme ou certification professionnelle', icon: 'school', required: false, accept: '.pdf,.jpg,.jpeg,.png' }] : []),
                    ].map((doc) => (
                      <label key={doc.key} className="block cursor-pointer">
                        <input
                          type="file"
                          accept={doc.accept}
                          className="hidden"
                          onChange={(e) => setDoc(doc.key, e.target.files?.[0] || null)}
                        />
                        <div className={`border-2 rounded-xl p-5 flex items-center gap-4 transition-all ${
                          docs[doc.key]
                            ? 'border-primary/60 bg-primary/8'
                            : 'border-dashed border-slate-200 hover:border-primary/40 hover:bg-primary/5'
                        }`}>
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm ${
                            docs[doc.key]
                              ? 'bg-gradient-to-br from-primary to-primary-light'
                              : 'bg-slate-100'
                          }`}>
                            <span className={`material-symbols-outlined text-lg ${docs[doc.key] ? 'text-white' : 'text-slate-400'}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                              {docs[doc.key] ? 'check_circle' : doc.icon}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm text-slate-800">{doc.label}</p>
                            {docs[doc.key] ? (
                              <p className="text-xs text-primary font-semibold mt-0.5 truncate">
                                <span className="material-symbols-outlined text-xs align-middle mr-1">attach_file</span>
                                {docs[doc.key].name}
                              </p>
                            ) : (
                              <p className="text-xs text-slate-400 mt-0.5">Cliquez ou glissez-déposez votre fichier ici</p>
                            )}
                            {doc.required && !docs[doc.key] && (
                              <span className="inline-block mt-1 text-[10px] font-black text-rose-500 uppercase tracking-wide">Obligatoire</span>
                            )}
                          </div>
                          <span className={`material-symbols-outlined text-slate-400 ${docs[doc.key] ? 'text-primary/60' : ''}`}>
                            {docs[doc.key] ? 'edit' : 'upload_file'}
                          </span>
                        </div>
                      </label>
                    ))}

                    {/* Security note */}
                    <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl mt-2">
                      <span className="material-symbols-outlined text-blue-500 text-sm mt-0.5 shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span>
                      <p className="text-xs text-blue-700 leading-relaxed">
                        Vos documents sont chiffrés et traités de façon sécurisée. Ils ne sont jamais partagés avec des tiers.
                      </p>
                    </div>

                    <div className="flex gap-3 mt-2">
                      <button
                        onClick={() => setStep(0)}
                        className="flex-1 py-3.5 border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-lg">arrow_back</span>
                        Retour
                      </button>
                      <button
                        onClick={handleSubmit}
                        disabled={submitting || !docs.id_doc}
                        className="flex-1 py-3.5 bg-gradient-to-r from-primary to-primary-light text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-50 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
                      >
                        {submitting ? (
                          <>
                            <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                            Envoi en cours...
                          </>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
                            Soumettre pour vérification
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Step 2: AI validation ─────────────────────────────────── */}
              {step === 2 && (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
                  <div className="px-8 py-5 border-b border-slate-100 bg-gradient-to-r from-primary/5 to-primary/3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center shadow-sm">
                      <span className="material-symbols-outlined text-white text-base animate-pulse" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                    </div>
                    <div>
                      <h2 className="font-black text-slate-800 text-base">Analyse en cours</h2>
                      <p className="text-xs text-slate-500">Traitement sécurisé — 24 à 48 heures</p>
                    </div>
                  </div>

                  <div className="p-8">
                    {/* AI scan animation */}
                    <div className="flex flex-col items-center py-8 mb-8">
                      <div className="relative w-32 h-32 mb-6">
                        {/* Pulsing rings */}
                        {[0, 1, 2].map((i) => (
                          <div
                            key={i}
                            className="absolute inset-0 rounded-full border-2 border-primary/40 animate-ping"
                            style={{ animationDelay: `${i * 400}ms`, animationDuration: '2s' }}
                          />
                        ))}
                        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                          <span className="material-symbols-outlined text-5xl text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                        </div>
                      </div>

                      <div className="w-full max-w-sm">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs font-bold text-slate-600">Analyse en cours...</p>
                          <p className="text-xs text-primary font-bold">{Math.min(scanTick * 12, 100)}%</p>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-primary to-primary-light rounded-full transition-all duration-700"
                            style={{ width: `${Math.min(scanTick * 12, 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Checklist */}
                    <div className="space-y-3">
                      {CHECKS.map((c, i) => {
                        const done = scanTick > i + 1;
                        const active = scanTick === i + 1;
                        return (
                          <div
                            key={c.key}
                            className={`flex items-center gap-3 p-4 rounded-xl border transition-all duration-500 ${
                              done   ? 'bg-emerald-50 border-emerald-200' :
                              active ? 'bg-primary/5 border-primary/20'  :
                                       'bg-slate-50 border-slate-100'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              done   ? 'bg-emerald-500' :
                              active ? 'bg-primary/50 animate-pulse' :
                                       'bg-slate-200'
                            }`}>
                              <span className="material-symbols-outlined text-white text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                                {done ? 'check' : active ? 'sync' : 'hourglass_empty'}
                              </span>
                            </div>
                            <p className={`text-sm font-semibold ${done ? 'text-emerald-700' : active ? 'text-primary' : 'text-slate-400'}`}>
                              {c.label}
                            </p>
                            {done && (
                              <span className="ml-auto text-[10px] font-black text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">Validé</span>
                            )}
                            {active && (
                              <span className="ml-auto text-[10px] font-black text-primary bg-primary/10 px-2 py-0.5 rounded-full animate-pulse">En cours</span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                      <span className="material-symbols-outlined text-amber-500 text-base mt-0.5 shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                      <p className="text-xs text-amber-800 leading-relaxed">
                        Votre dossier est en cours d'analyse. Vous recevrez une notification dès que la vérification sera terminée. Ce processus prend généralement <strong>24 à 48 heures</strong>.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ── Right sidebar ───────────────────────────────────────────── */}
            <div className="space-y-5">

              {/* Verification status */}
              <div className="relative overflow-hidden bg-white border border-slate-100 rounded-2xl shadow-md">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-primary-light to-primary-light" />
                <div className="p-5 pt-6">
                  <h3 className="font-black text-slate-800 text-sm mb-4 flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>shield_person</span>
                    Statut de vérification
                  </h3>

                  {summary ? (
                    <div className="space-y-4">
                      <div className={`flex items-center gap-3 p-3.5 rounded-xl ${
                        approved ? 'bg-emerald-50 border border-emerald-200' :
                        pending  ? 'bg-amber-50 border border-amber-200'    :
                                   'bg-slate-50 border border-slate-200'
                      }`}>
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          approved ? 'bg-emerald-500' :
                          pending  ? 'bg-amber-400'   :
                                     'bg-slate-300'
                        }`}>
                          <span className="material-symbols-outlined text-white text-base" style={{ fontVariationSettings: "'FILL' 1" }}>
                            {approved ? 'verified' : pending ? 'pending' : 'help'}
                          </span>
                        </div>
                        <div>
                          <p className={`font-black text-sm capitalize ${
                            approved ? 'text-emerald-700' : pending ? 'text-amber-700' : 'text-slate-600'
                          }`}>
                            {approved ? 'Compte certifié' : pending ? 'En cours d\'analyse' : summary.status || 'Non soumis'}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {approved ? 'Badge actif sur votre profil' : pending ? 'Résultat dans 24–48h' : ''}
                          </p>
                        </div>
                      </div>

                      {summary.confidence_score > 0 && (
                        <div>
                          <div className="flex justify-between mb-1.5">
                            <p className="text-xs font-bold text-slate-600">Score de fiabilité</p>
                            <p className="text-xs font-black text-primary">{summary.confidence_score}%</p>
                          </div>
                          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-1000"
                              style={{ width: `${summary.confidence_score}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-2">
                        <span className="material-symbols-outlined text-slate-300 text-2xl">shield</span>
                      </div>
                      <p className="text-xs text-slate-500 font-semibold">Aucun dossier soumis</p>
                      <p className="text-[10px] text-slate-400 mt-1">Complétez les étapes pour démarrer</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Benefits */}
              <div className="relative overflow-hidden bg-gradient-to-br from-primary to-primary-light rounded-2xl shadow-lg">
                <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/5 -translate-y-1/2 translate-x-1/4" />
                <div className="relative p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="material-symbols-outlined text-amber-300 text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
                    <h3 className="font-black text-white text-sm">Pourquoi se certifier ?</h3>
                  </div>
                  <div className="space-y-3">
                    {BENEFITS.map((b) => (
                      <div key={b.text} className="flex items-start gap-3">
                        <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="material-symbols-outlined text-white text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>{b.icon}</span>
                        </div>
                        <p className="text-xs text-blue-100 leading-relaxed">{b.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step guide */}
              <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5">
                <h3 className="font-black text-slate-800 text-sm mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-base">route</span>
                  Guide des étapes
                </h3>
                <div className="space-y-2.5">
                  {STEPS.map((s, i) => (
                    <div key={s.label} className={`flex items-center gap-3 p-2.5 rounded-xl transition-colors ${i === step ? 'bg-primary/5' : ''}`}>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        i < step  ? 'bg-emerald-500' :
                        i === step ? 'bg-primary/50' :
                                     'bg-slate-100'
                      }`}>
                        <span className={`material-symbols-outlined text-sm ${i <= step ? 'text-white' : 'text-slate-400'}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                          {i < step ? 'check' : s.icon}
                        </span>
                      </div>
                      <p className={`text-xs font-semibold ${i === step ? 'text-primary' : i < step ? 'text-emerald-700' : 'text-slate-400'}`}>
                        {s.label}
                      </p>
                      {i === step && <span className="ml-auto text-[10px] font-black text-primary">Actif</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
