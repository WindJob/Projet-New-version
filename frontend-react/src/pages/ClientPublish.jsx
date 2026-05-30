import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import { missionAPI, categoryAPI } from '../services/api';

const MAX_SIZE_MB = 5;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const DESC_MAX = 1500;

const STEPS = [
  { id: 1, icon: 'info',           label: 'Informations' },
  { id: 2, icon: 'calendar_month', label: 'Logistique'   },
  { id: 3, icon: 'article',        label: 'Description'  },
  { id: 4, icon: 'image',          label: 'Visuel'       },
];

const SCHEDULE_OPTS = [
  { value: 'full_time',  label: 'Temps plein',       icon: 'schedule'     },
  { value: 'part_time',  label: 'Temps partiel',     icon: 'timelapse'    },
  { value: 'flexible',   label: 'Flexible',          icon: 'tune'         },
];

const TIPS = [
  { icon: 'title',         text: 'Un titre précis reçoit 2× plus de réponses.' },
  { icon: 'payments',      text: 'Indiquer un budget augmente votre visibilité.' },
  { icon: 'add_photo_alternate', text: 'Une image illustrative renforce la crédibilité.' },
  { icon: 'description',   text: 'Détaillez les livrables pour éviter les malentendus.' },
];

function FieldIcon({ name }) {
  return (
    <span
      className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-slate-400 pointer-events-none"
      style={{ fontVariationSettings: "'FILL' 1" }}
    >
      {name}
    </span>
  );
}

export default function ClientPublish() {
  const { user }    = useSelector((s) => s.auth);
  const navigate    = useNavigate();
  const fileInputRef = useRef(null);

  const [categories,   setCategories]   = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [imageFile,    setImageFile]    = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageError,   setImageError]   = useState('');
  const [dragActive,   setDragActive]   = useState(false);

  const [form, setForm] = useState({
    title: '', category: '', budget: '', deadline: '',
    location: '', work_schedule: 'flexible', description: '',
  });

  useEffect(() => {
    categoryAPI.getCategories().then((r) => setCategories(r.data || [])).catch(() => {});
  }, []);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  /* step completion logic */
  const stepDone = useMemo(() => ({
    1: form.title.trim().length > 0 && form.category !== '',
    2: form.deadline !== '' || form.location !== '',
    3: form.description.trim().length > 20,
    4: imagePreview !== null,
  }), [form, imagePreview]);

  /* image processing */
  const processImageFile = useCallback((file) => {
    setImageError('');
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) { setImageError('Format non supporté. Utilisez JPG, PNG, WebP ou GIF.'); return; }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) { setImageError(`Fichier trop volumineux. Maximum ${MAX_SIZE_MB} Mo.`); return; }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target.result);
    reader.readAsDataURL(file);
  }, []);

  const handleFileInput = (e) => { processImageFile(e.target.files?.[0]); e.target.value = ''; };
  const handleDrag = (e) => { e.preventDefault(); e.stopPropagation(); setDragActive(e.type === 'dragenter' || e.type === 'dragover'); };
  const handleDrop = (e) => { e.preventDefault(); e.stopPropagation(); setDragActive(false); processImageFile(e.dataTransfer.files?.[0]); };
  const removeImage = () => { setImageFile(null); setImagePreview(null); setImageError(''); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setLoading(true);
    try {
      await missionAPI.createMission({
        ...form,
        budget: parseFloat(form.budget) || 0,
        client_id: user?.id,
        ...(imagePreview ? { image_base64: imagePreview } : {}),
      });
      navigate('/client/dashboard');
    } catch {
      alert('Erreur lors de la publication. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container outline-none transition-all text-sm placeholder:text-slate-400';
  const inputIconCls = 'w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container outline-none transition-all text-sm placeholder:text-slate-400';

  return (
    <div className="flex min-h-screen bg-[#f0f2f5]">
      <Sidebar />
      <main className="ml-64 flex-1">

        {/* ── HERO ─────────────────────────────────────────────── */}
        <div className="relative overflow-hidden px-8 pt-10 pb-8 min-h-[160px]"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1920&q=80)', backgroundSize: 'cover', backgroundPosition: 'center 25%' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-[#1E3A8A]/55 via-[#1a2744]/50 to-[#0d1829]/58" />
          <div className="max-w-5xl mx-auto relative" style={{ textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
            {/* breadcrumb */}
            <nav className="flex items-center gap-2 text-white/50 text-xs font-medium mb-6">
              <button onClick={() => navigate('/client/dashboard')} className="hover:text-white/80 transition-colors">Tableau de bord</button>
              <span className="material-symbols-outlined text-sm">chevron_right</span>
              <span className="text-white/80">Publier une mission</span>
            </nav>

            <div className="flex items-start justify-between gap-6">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>add_task</span>
                  </div>
                  <div>
                    <h1 className="text-2xl font-black text-white font-display leading-tight">Publier une nouvelle mission</h1>
                    <p className="text-white/50 text-xs mt-0.5">Remplissez les étapes pour diffuser votre mission aux meilleurs experts</p>
                  </div>
                </div>
              </div>

              {/* escrow pill */}
              <div className="hidden lg:flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 shrink-0">
                <span className="material-symbols-outlined text-emerald-400 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
                <div>
                  <p className="text-white text-xs font-bold leading-none">Paiement Sécurisé</p>
                  <p className="text-white/50 text-[10px] mt-0.5">Fonds libérés après validation</p>
                </div>
              </div>
            </div>

            {/* step tracker */}
            <div className="mt-8 flex items-center gap-0">
              {STEPS.map((step, i) => (
                <React.Fragment key={step.id}>
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      stepDone[step.id]
                        ? 'bg-emerald-500 text-white'
                        : 'bg-white/10 border border-white/20 text-white/60'
                    }`}>
                      {stepDone[step.id]
                        ? <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check</span>
                        : step.id
                      }
                    </div>
                    <span className={`text-xs font-semibold hidden sm:block ${stepDone[step.id] ? 'text-white' : 'text-white/40'}`}>
                      {step.label}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className={`flex-1 mx-3 h-px transition-colors ${stepDone[step.id] ? 'bg-emerald-500/60' : 'bg-white/15'}`} />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* ── BODY ─────────────────────────────────────────────── */}
        <div className="max-w-5xl mx-auto px-8 py-8">
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* LEFT — form sections */}
              <div className="lg:col-span-2 space-y-6">

                {/* Section 1 — Informations générales */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                    <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary-container text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Informations Générales</h2>
                      <p className="text-xs text-slate-400">Définissez le titre, la catégorie et le budget</p>
                    </div>
                    <div className="ml-auto">
                      {stepDone[1]
                        ? <span className="flex items-center gap-1 text-emerald-600 text-xs font-semibold"><span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>Complété</span>
                        : <span className="text-xs text-slate-400">Requis</span>
                      }
                    </div>
                  </div>
                  <div className="p-6 space-y-5">
                    {/* Title */}
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                        Titre de la mission <span className="text-red-400">*</span>
                      </label>
                      <div className="relative">
                        <FieldIcon name="title" />
                        <input
                          name="title"
                          value={form.title}
                          onChange={handleChange}
                          required
                          maxLength={120}
                          className={inputIconCls}
                          placeholder="Ex : Développement d'une application mobile e-commerce"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-300">{form.title.length}/120</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[13px] text-amber-400" style={{ fontVariationSettings: "'FILL' 1" }}>tips_and_updates</span>
                        Un titre précis augmente vos chances de réponse de 40%
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {/* Category */}
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Catégorie</label>
                        <div className="relative">
                          <FieldIcon name="category" />
                          <select
                            name="category"
                            value={form.category}
                            onChange={handleChange}
                            className={`${inputIconCls} appearance-none pr-8`}
                          >
                            <option value="">Choisir…</option>
                            {categories.length > 0
                              ? categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)
                              : <>
                                  <option value="Informatique & Tech">Informatique &amp; Tech</option>
                                  <option value="Design & Créativité">Design &amp; Créativité</option>
                                  <option value="Marketing & Digital">Marketing &amp; Digital</option>
                                  <option value="Juridique & Fiscal">Juridique &amp; Fiscal</option>
                                  <option value="Bâtiment & Architecture">Bâtiment &amp; Architecture</option>
                                  <option value="Santé & Bien-être">Santé &amp; Bien-être</option>
                                </>
                            }
                          </select>
                          <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px] pointer-events-none">expand_more</span>
                        </div>
                      </div>

                      {/* Budget */}
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Budget</label>
                        <div className="relative">
                          <FieldIcon name="payments" />
                          <input
                            name="budget"
                            type="number"
                            value={form.budget}
                            onChange={handleChange}
                            min="0"
                            className={`${inputIconCls} pr-16`}
                            placeholder="0"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-300">FCFA</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2 — Logistique */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                    <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary-container text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>calendar_month</span>
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Logistique &amp; Planning</h2>
                      <p className="text-xs text-slate-400">Date limite, lieu et horaires de travail</p>
                    </div>
                    <div className="ml-auto">
                      {stepDone[2]
                        ? <span className="flex items-center gap-1 text-emerald-600 text-xs font-semibold"><span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>Complété</span>
                        : <span className="text-xs text-slate-400">Optionnel</span>
                      }
                    </div>
                  </div>
                  <div className="p-6 space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                      {/* Deadline */}
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Date limite</label>
                        <div className="relative">
                          <FieldIcon name="event" />
                          <input
                            type="date"
                            name="deadline"
                            value={form.deadline}
                            onChange={handleChange}
                            min={new Date().toISOString().split('T')[0]}
                            className={inputIconCls}
                          />
                        </div>
                      </div>
                      {/* Location */}
                      <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Lieu de travail</label>
                        <div className="relative">
                          <FieldIcon name="location_on" />
                          <input
                            name="location"
                            value={form.location}
                            onChange={handleChange}
                            className={inputIconCls}
                            placeholder="Abidjan, Cocody ou Télétravail"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Schedule */}
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Horaires de travail</label>
                      <div className="grid grid-cols-3 gap-3">
                        {SCHEDULE_OPTS.map((opt) => (
                          <label
                            key={opt.value}
                            className={`flex items-center gap-2.5 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                              form.work_schedule === opt.value
                                ? 'border-primary-container bg-primary-container/5 shadow-sm'
                                : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <input type="radio" name="work_schedule" value={opt.value} checked={form.work_schedule === opt.value} onChange={handleChange} className="hidden" />
                            <span
                              className={`material-symbols-outlined text-[18px] ${form.work_schedule === opt.value ? 'text-primary-container' : 'text-slate-400'}`}
                              style={{ fontVariationSettings: "'FILL' 1" }}
                            >
                              {opt.icon}
                            </span>
                            <span className={`text-xs font-semibold ${form.work_schedule === opt.value ? 'text-primary-container' : 'text-slate-600'}`}>
                              {opt.label}
                            </span>
                            {form.work_schedule === opt.value && (
                              <span className="ml-auto material-symbols-outlined text-primary-container text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                            )}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3 — Description */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                    <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary-container text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>article</span>
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Contexte du travail</h2>
                      <p className="text-xs text-slate-400">Objectifs, livrables et compétences attendues</p>
                    </div>
                    <div className="ml-auto">
                      {stepDone[3]
                        ? <span className="flex items-center gap-1 text-emerald-600 text-xs font-semibold"><span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>Complété</span>
                        : <span className="text-xs text-slate-400">Requis</span>
                      }
                    </div>
                  </div>
                  <div className="p-6">
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                      Description détaillée <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      rows={8}
                      maxLength={DESC_MAX}
                      className={`${inputCls} resize-none`}
                      placeholder="Décrivez les objectifs de la mission, les livrables attendus, les compétences requises, le contexte métier et toute contrainte technique importante…"
                    />
                    <div className="flex items-center justify-between mt-1.5">
                      <p className="text-xs text-slate-400 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[13px] text-amber-400" style={{ fontVariationSettings: "'FILL' 1" }}>tips_and_updates</span>
                        Détailler les livrables réduit les malentendus de 60%
                      </p>
                      <span className={`text-[11px] font-medium ${form.description.length > DESC_MAX * 0.9 ? 'text-amber-500' : 'text-slate-300'}`}>
                        {form.description.length}/{DESC_MAX}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section 4 — Image */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                    <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary-container text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>image</span>
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Image de la mission</h2>
                      <p className="text-xs text-slate-400">JPG, PNG, WebP ou GIF — max {MAX_SIZE_MB} Mo</p>
                    </div>
                    <span className="ml-auto text-xs font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-full">Optionnel</span>
                  </div>
                  <div className="p-6">
                    <input ref={fileInputRef} type="file" accept={ACCEPTED.join(',')} onChange={handleFileInput} className="hidden" />

                    {imagePreview ? (
                      <div className="relative rounded-xl overflow-hidden border border-slate-200 group">
                        <img src={imagePreview} alt="Aperçu" className="w-full max-h-64 object-cover" />
                        {/* hover overlay */}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-1.5 px-4 py-2 bg-white text-slate-900 rounded-lg font-semibold text-sm shadow-lg hover:bg-slate-50 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">edit</span>Modifier
                          </button>
                          <button
                            type="button"
                            onClick={removeImage}
                            className="flex items-center gap-1.5 px-4 py-2 bg-red-600 text-white rounded-lg font-semibold text-sm shadow-lg hover:bg-red-700 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>Supprimer
                          </button>
                        </div>
                        {/* bottom bar */}
                        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent px-4 py-3 flex items-center gap-2">
                          <span className="material-symbols-outlined text-white text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>image</span>
                          <span className="text-white text-xs truncate">{imageFile?.name}</span>
                          <span className="ml-auto text-white/60 text-xs shrink-0">{(imageFile?.size / 1024 / 1024).toFixed(2)} Mo</span>
                        </div>
                      </div>
                    ) : (
                      <div
                        onDragEnter={handleDrag} onDragOver={handleDrag} onDragLeave={handleDrag} onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`flex flex-col items-center justify-center gap-4 p-10 rounded-xl border-2 border-dashed cursor-pointer transition-all duration-200 ${
                          dragActive
                            ? 'border-primary-container bg-primary-container/5 scale-[1.01]'
                            : 'border-slate-200 hover:border-primary-container/50 hover:bg-slate-50'
                        }`}
                      >
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${dragActive ? 'bg-primary-container' : 'bg-slate-100'}`}>
                          <span
                            className={`material-symbols-outlined text-3xl ${dragActive ? 'text-white' : 'text-slate-400'}`}
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            add_photo_alternate
                          </span>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-slate-700 text-sm">
                            {dragActive ? 'Relâchez pour téléverser' : 'Glissez votre image ici'}
                          </p>
                          <p className="text-xs text-slate-400 mt-1">ou <span className="text-primary-container font-semibold">parcourez vos fichiers</span></p>
                        </div>
                        <div className="flex gap-2">
                          {['JPG', 'PNG', 'WebP', 'GIF'].map((fmt) => (
                            <span key={fmt} className="px-2 py-0.5 bg-slate-100 text-slate-400 text-[10px] font-bold rounded tracking-wide">{fmt}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {imageError && (
                      <div className="mt-3 flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg text-red-600 text-sm">
                        <span className="material-symbols-outlined text-[16px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
                        {imageError}
                      </div>
                    )}
                    {imagePreview && !imageError && (
                      <div className="mt-3 flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-700 text-sm">
                        <span className="material-symbols-outlined text-[16px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                        Image prête — elle sera jointe à la mission.
                      </div>
                    )}
                  </div>
                </div>

                {/* Action bar */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <button
                    type="button"
                    className="flex items-center gap-2 text-slate-500 text-sm font-semibold hover:text-slate-700 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">save</span>
                    Enregistrer comme brouillon
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('/client/dashboard')}
                      className="px-5 py-2.5 border border-slate-200 rounded-xl font-semibold text-sm text-slate-600 hover:bg-slate-50 transition-all"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={loading || !form.title.trim()}
                      className="flex items-center gap-2 px-7 py-2.5 bg-primary-container text-white rounded-xl font-bold text-sm shadow-lg shadow-primary-container/20 hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading
                        ? <><span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>Publication…</>
                        : <><span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>rocket_launch</span>Publier la mission</>
                      }
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT — sticky summary */}
              <div className="space-y-4">
                <div className="sticky top-6 space-y-4">

                  {/* Mission preview card */}
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    <div className="bg-gradient-to-br from-primary-container to-[#1a2744] px-5 py-4">
                      <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mb-1">Aperçu mission</p>
                      <h3 className="text-white font-bold text-sm leading-snug line-clamp-2">
                        {form.title || 'Titre de la mission…'}
                      </h3>
                    </div>
                    <div className="p-4 space-y-3">
                      {[
                        { icon: 'category',  label: 'Catégorie', value: form.category || '—' },
                        { icon: 'payments',  label: 'Budget',    value: form.budget ? `${Number(form.budget).toLocaleString('fr-FR')} FCFA` : '—' },
                        { icon: 'event',     label: 'Échéance',  value: form.deadline ? new Date(form.deadline).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—' },
                        { icon: 'location_on', label: 'Lieu',    value: form.location || '—' },
                      ].map((row) => (
                        <div key={row.label} className="flex items-center gap-2.5">
                          <span className="material-symbols-outlined text-[15px] text-slate-400 shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>{row.icon}</span>
                          <div className="min-w-0">
                            <p className="text-[10px] text-slate-400 leading-none">{row.label}</p>
                            <p className="text-xs font-semibold text-slate-700 truncate mt-0.5">{row.value}</p>
                          </div>
                        </div>
                      ))}
                      {imagePreview && (
                        <div className="pt-2 border-t border-slate-100">
                          <img src={imagePreview} alt="aperçu" className="w-full h-20 object-cover rounded-lg" />
                        </div>
                      )}
                    </div>

                    {/* completion bar */}
                    <div className="px-4 pb-4">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] text-slate-400 font-medium">Complétion</span>
                        <span className="text-[11px] font-bold text-primary-container">
                          {Math.round(Object.values(stepDone).filter(Boolean).length / 4 * 100)}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-primary-container to-secondary rounded-full transition-all duration-500"
                          style={{ width: `${Object.values(stepDone).filter(Boolean).length / 4 * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tips card */}
                  <div className="bg-gradient-to-br from-[#131b2e] to-[#0d1829] rounded-2xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <span className="material-symbols-outlined text-amber-400 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>tips_and_updates</span>
                      <h4 className="text-white font-bold text-sm">Conseils MENWork</h4>
                    </div>
                    <ul className="space-y-3">
                      {TIPS.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="material-symbols-outlined text-primary-container/80 text-[15px] mt-0.5 shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>{tip.icon}</span>
                          <p className="text-white/60 text-xs leading-relaxed">{tip.text}</p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Support pill */}
                  <div className="flex items-center gap-3 bg-white rounded-xl border border-slate-100 shadow-sm p-4">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-emerald-600 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>support_agent</span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">Besoin d'aide ?</p>
                      <p className="text-[11px] text-slate-400">Notre équipe est disponible 7j/7</p>
                    </div>
                    <span className="ml-auto material-symbols-outlined text-slate-300 text-[18px]">arrow_forward_ios</span>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
