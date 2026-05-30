import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import { categoryAPI } from '../services/api';

export default function AdminCategories() {
  const [categories,    setCategories]    = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [selectedCat,   setSelectedCat]   = useState(null);
  const [showForm,      setShowForm]      = useState(null);
  const [form,          setForm]          = useState({ name: '', description: '', icon: '', cni_only: false });
  const [iconPreview,   setIconPreview]   = useState('');
  const [saving,        setSaving]        = useState(false);
  const [loading,       setLoading]       = useState(true);
  const iconInputRef = useRef(null);

  useEffect(() => {
    Promise.all([categoryAPI.getCategories(), categoryAPI.getSubcategories()])
      .then(([cRes, sRes]) => {
        setCategories(cRes.data || []);
        setSubcategories(sRes.data || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const resetModal = () => {
    setShowForm(null);
    setForm({ name: '', description: '', icon: '', cni_only: false });
    setIconPreview('');
  };

  const handleIconFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setIconPreview(ev.target.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleCniOnly = (catId) => {
    const cat = categories.find((c) => c.id === catId);
    if (!cat) return;
    const next = !cat.cni_only;
    setCategories((prev) => prev.map((c) => c.id === catId ? { ...c, cni_only: next } : c));
    categoryAPI.updateCniPolicy(catId, next)
      .catch(() => {
        setCategories((prev) => prev.map((c) => c.id === catId ? { ...c, cni_only: !next } : c));
      });
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (showForm === 'category') {
        const payload = {
          ...form,
          ...(iconPreview && { icon_url: iconPreview }),
        };
        const res = await categoryAPI.createCategory(payload);
        const newCat = { ...res.data, icon_url: iconPreview || undefined };
        setCategories((prev) => [...prev, newCat]);
      } else {
        const res = await categoryAPI.createSubcategory({ ...form, category_id: selectedCat?.id });
        setSubcategories((prev) => [...prev, res.data]);
      }
      resetModal();
    } catch {
      alert('Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Supprimer cette catégorie ?')) return;
    try {
      await categoryAPI.deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      if (selectedCat?.id === id) setSelectedCat(null);
    } catch {}
  };

  const handleDeleteSub = (subId) => {
    categoryAPI.deleteSubcategory(subId)
      .then(() => setSubcategories((prev) => prev.filter((s) => s.id !== subId)))
      .catch(() => {});
  };

  const catSubcategories = selectedCat
    ? subcategories.filter((s) => s.category_id === selectedCat.id)
    : [];

  const isCatCniOnly = categories.find((c) => c.id === selectedCat?.id)?.cni_only || false;

  const CategoryIcon = ({ cat, size = 'text-[15px]' }) => {
    if (cat.icon_url) {
      return <img src={cat.icon_url} alt="" className="w-4 h-4 object-contain" />;
    }
    return (
      <span className={`material-symbols-outlined text-emerald-600 ${size}`}
        style={{ fontVariationSettings: "'FILL' 1" }}>
        {cat.icon || 'label'}
      </span>
    );
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="ml-60 flex-1 p-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-900 leading-none">Catégories</h1>
            <p className="text-slate-500 mt-1.5 text-sm">Gérez les catégories, sous-catégories et leurs politiques de vérification.</p>
          </div>
          <button
            onClick={() => { setShowForm('category'); setForm({ name: '', description: '', icon: '', cni_only: false }); setIconPreview(''); }}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-700 text-white rounded-xl font-bold text-sm hover:bg-emerald-800 transition-colors shadow-sm">
            <span className="material-symbols-outlined text-[18px]">add</span>
            Nouvelle catégorie
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Catégories',           value: categories.length,         icon: 'category',    color: 'bg-emerald-600' },
            { label: 'Sous-catégories',      value: subcategories.length,      icon: 'list',        color: 'bg-blue-500'    },
            { label: 'Mode CNI uniquement',  value: categories.filter((c) => c.cni_only).length, icon: 'badge', color: 'bg-amber-500' },
            { label: 'Prestataires affiliés', value: '—',                       icon: 'engineering', color: 'bg-violet-500'  },
          ].map((s) => (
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

          {/* Liste des catégories */}
          <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 text-sm">Catégories ({categories.length})</h2>
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                <span className="material-symbols-outlined text-[11px]" style={{ fontVariationSettings: "'FILL' 1" }}>badge</span>
                Cliquez sur l'icône badge pour activer CNI
              </div>
            </div>
            {loading ? (
              <div className="py-10 text-center">
                <span className="material-symbols-outlined text-2xl text-slate-300 animate-spin">progress_activity</span>
              </div>
            ) : categories.length === 0 ? (
              <div className="py-12 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-300"
                  style={{ fontVariationSettings: "'FILL' 1" }}>category</span>
                <p className="text-sm text-slate-400 mt-2">Aucune catégorie</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-50">
                {categories.map((cat) => {
                  const subCount = subcategories.filter((s) => s.category_id === cat.id).length;
                  const isCni    = cat.cni_only || false;
                  return (
                    <li key={cat.id} onClick={() => setSelectedCat(cat)}
                      className={`flex items-center justify-between px-5 py-3.5 cursor-pointer hover:bg-slate-50 transition-colors ${
                        selectedCat?.id === cat.id ? 'bg-emerald-50/60 border-r-2 border-r-emerald-500' : ''
                      }`}>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                          isCni ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-100'
                        }`}>
                          <CategoryIcon cat={cat} size="text-[15px]" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-slate-900 truncate">{cat.name}</p>
                            {isCni && (
                              <span className="shrink-0 text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                                CNI
                              </span>
                            )}
                          </div>
                          {cat.description && <p className="text-xs text-slate-400 truncate">{cat.description}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{subCount}</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleCniOnly(cat.id); }}
                          title={isCni ? 'Désactiver CNI uniquement' : 'Activer CNI uniquement'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isCni
                              ? 'text-amber-500 bg-amber-50 hover:bg-amber-100'
                              : 'text-slate-300 hover:text-amber-400 hover:bg-amber-50'
                          }`}>
                          <span className="material-symbols-outlined text-[14px]"
                            style={{ fontVariationSettings: isCni ? "'FILL' 1" : "'FILL' 0" }}>badge</span>
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteCategory(cat.id); }}
                          className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                          <span className="material-symbols-outlined text-[14px]">delete</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Panneau détail / sous-catégories */}
          <div className="xl:col-span-3 space-y-5">
            {selectedCat ? (
              <>
                {/* Sous-catégories */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                        isCatCniOnly ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-100'
                      }`}>
                        <CategoryIcon cat={selectedCat} size="text-[16px]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-bold text-slate-900">{selectedCat.name}</h2>
                          {isCatCniOnly && (
                            <span className="text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full uppercase tracking-wide">
                              CNI uniquement
                            </span>
                          )}
                        </div>
                        {selectedCat.description && <p className="text-xs text-slate-400 mt-0.5">{selectedCat.description}</p>}
                      </div>
                    </div>
                    <button
                      onClick={() => { setShowForm('subcategory'); setForm({ name: '', description: '', icon: '', cni_only: false }); setIconPreview(''); }}
                      className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-light transition-colors">
                      <span className="material-symbols-outlined text-[14px]">add</span>
                      Ajouter une sous-catégorie
                    </button>
                  </div>

                  <div className="p-6">
                    {catSubcategories.length === 0 ? (
                      <div className="py-8 text-center border-2 border-dashed border-slate-200 rounded-xl">
                        <span className="material-symbols-outlined text-3xl text-slate-300">list</span>
                        <p className="text-sm text-slate-400 mt-2">Aucune sous-catégorie pour l'instant</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {catSubcategories.map((sub) => (
                          <div key={sub.id}
                            className="group flex items-center justify-between p-3.5 bg-slate-50 border border-slate-100 rounded-xl hover:border-slate-200 transition-colors">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="material-symbols-outlined text-slate-400 text-[15px]">subdirectory_arrow_right</span>
                              <span className="text-sm font-medium text-slate-800 truncate">{sub.name}</span>
                            </div>
                            <button onClick={() => handleDeleteSub(sub.id)}
                              className="p-1 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100 shrink-0 ml-2">
                              <span className="material-symbols-outlined text-[14px]">close</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Politique de vérification des documents */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-amber-500"
                      style={{ fontVariationSettings: "'FILL' 1" }}>policy</span>
                    <h3 className="font-bold text-slate-900 text-sm">Politique de vérification des documents</h3>
                  </div>

                  <div className="p-6">
                    {/* Toggle CNI only */}
                    <div className="flex items-start justify-between gap-6">
                      <div className="flex-1">
                        <p className="font-semibold text-slate-800 text-sm">Mode CNI uniquement</p>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          {isCatCniOnly
                            ? "Activé — Les prestataires de cette catégorie n'ont besoin que de leur pièce d'identité nationale lors de l'inscription. Aucun diplôme ni certificat n'est requis."
                            : 'Désactivé — Les prestataires doivent fournir leur CNI et au moins un diplôme ou certificat professionnel pour valider leur compte.'}
                        </p>
                      </div>
                      <button
                        onClick={() => toggleCniOnly(selectedCat.id)}
                        className={`relative w-12 h-6 rounded-full transition-colors shrink-0 mt-0.5 focus:outline-none ${
                          isCatCniOnly ? 'bg-amber-500' : 'bg-slate-200'
                        }`}
                        aria-label="Toggle CNI uniquement"
                      >
                        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${
                          isCatCniOnly ? 'translate-x-6' : 'translate-x-0.5'
                        }`} />
                      </button>
                    </div>

                    {/* Résumé visuel des documents requis */}
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className={`p-4 rounded-xl border-2 transition-all ${
                        isCatCniOnly
                          ? 'bg-emerald-50 border-emerald-300'
                          : 'bg-emerald-50 border-emerald-200'
                      }`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="material-symbols-outlined text-emerald-600 text-[18px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}>badge</span>
                          <p className="text-xs font-bold text-emerald-800 uppercase tracking-wide">CNI / Passeport</p>
                        </div>
                        <p className="text-xs text-emerald-700">Toujours obligatoire</p>
                        <span className="inline-block mt-2 text-[9px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full uppercase">Requis</span>
                      </div>

                      <div className={`p-4 rounded-xl border-2 transition-all ${
                        isCatCniOnly
                          ? 'bg-slate-50 border-slate-200 opacity-50'
                          : 'bg-blue-50 border-blue-200'
                      }`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`material-symbols-outlined text-[18px] ${isCatCniOnly ? 'text-slate-400' : 'text-blue-600'}`}
                            style={{ fontVariationSettings: "'FILL' 1" }}>school</span>
                          <p className={`text-xs font-bold uppercase tracking-wide ${isCatCniOnly ? 'text-slate-500' : 'text-blue-800'}`}>Diplôme / Certification</p>
                        </div>
                        <p className={`text-xs ${isCatCniOnly ? 'text-slate-400' : 'text-blue-700'}`}>
                          {isCatCniOnly ? 'Non requis pour cette catégorie' : 'Requis pour valider le compte'}
                        </p>
                        <span className={`inline-block mt-2 text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                          isCatCniOnly
                            ? 'text-slate-500 bg-slate-200'
                            : 'text-blue-700 bg-blue-100'
                        }`}>{isCatCniOnly ? 'Désactivé' : 'Requis'}</span>
                      </div>
                    </div>

                    {isCatCniOnly && (
                      <div className="mt-4 flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                        <span className="material-symbols-outlined text-amber-500 text-[18px] mt-0.5 shrink-0"
                          style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                        <p className="text-xs text-amber-800 leading-relaxed">
                          Les prestataires qui s'inscrivent dans la catégorie <strong>{selectedCat.name}</strong> verront uniquement le formulaire de téléversement de CNI lors de la vérification de leur compte. Ce paramètre s'applique à l'inscription et à la validation admin.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-16 text-center">
                <span className="material-symbols-outlined text-5xl text-slate-200"
                  style={{ fontVariationSettings: "'FILL' 1" }}>touch_app</span>
                <p className="text-slate-400 text-sm mt-3 font-medium">Sélectionnez une catégorie</p>
                <p className="text-slate-300 text-xs mt-1">pour voir ses sous-catégories et sa politique de vérification</p>
              </div>
            )}
          </div>
        </div>

        {/* ─── Modal de création ─── */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={resetModal}>
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                <h2 className="font-black text-slate-900 text-lg">
                  {showForm === 'category' ? 'Nouvelle catégorie' : `Sous-catégorie — ${selectedCat?.name}`}
                </h2>
                <button onClick={resetModal}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <form onSubmit={handleSaveCategory} className="p-6 space-y-4">

                {/* Upload d'icône — uniquement pour les catégories */}
                {showForm === 'category' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Icône de la catégorie</label>
                    <input ref={iconInputRef} type="file" accept="image/*"
                      className="hidden" onChange={handleIconFile} />

                    {iconPreview ? (
                      <div className="flex items-center gap-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                        <div className="w-14 h-14 rounded-xl bg-white border border-emerald-100 flex items-center justify-center shadow-sm shrink-0">
                          <img src={iconPreview} alt="aperçu" className="w-10 h-10 object-contain" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-emerald-800">Icône importée</p>
                          <p className="text-xs text-emerald-600 mt-0.5">Cliquez sur Changer pour en choisir une autre.</p>
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0">
                          <button type="button" onClick={() => iconInputRef.current?.click()}
                            className="px-3 py-1.5 bg-white border border-emerald-300 text-emerald-700 rounded-lg text-xs font-semibold hover:bg-emerald-50 transition-colors">
                            Changer
                          </button>
                          <button type="button" onClick={() => setIconPreview('')}
                            className="px-3 py-1.5 border border-slate-200 text-slate-500 rounded-lg text-xs font-semibold hover:bg-slate-50 transition-colors">
                            Retirer
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <button type="button" onClick={() => iconInputRef.current?.click()}
                          className="w-full border-2 border-dashed border-slate-200 rounded-xl py-6 flex flex-col items-center gap-2.5 hover:border-emerald-300 hover:bg-emerald-50/30 transition-all group">
                          <div className="w-12 h-12 rounded-xl bg-slate-100 group-hover:bg-emerald-100 flex items-center justify-center transition-colors">
                            <span className="material-symbols-outlined text-slate-400 group-hover:text-emerald-600 text-[22px] transition-colors"
                              style={{ fontVariationSettings: "'FILL' 1" }}>image</span>
                          </div>
                          <div className="text-center">
                            <p className="text-sm font-semibold text-slate-600 group-hover:text-emerald-700 transition-colors">Importer une icône</p>
                            <p className="text-xs text-slate-400 mt-0.5">PNG, JPG, SVG, WebP</p>
                          </div>
                        </button>
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-px bg-slate-200" />
                          <span className="text-xs text-slate-400 font-medium">ou icône Material</span>
                          <div className="flex-1 h-px bg-slate-200" />
                        </div>
                        <div className="relative">
                          <input value={form.icon}
                            onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                            placeholder="Ex : code, construction, design_services…"
                            className="w-full px-4 py-2.5 pl-10 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]"
                            style={form.icon ? { fontVariationSettings: "'FILL' 1" } : {}}>{form.icon || 'label'}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nom *</label>
                  <input value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    required
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all"
                    placeholder="Ex : Développement web" />
                </div>

                {showForm === 'category' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Description</label>
                    <textarea value={form.description}
                      onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                      rows={3} placeholder="Description courte de la catégorie…"
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none resize-none text-sm bg-slate-50 focus:bg-white transition-all" />
                  </div>
                )}

                {/* Toggle CNI uniquement — catégories seulement */}
                {showForm === 'category' && (
                  <div className={`flex items-start gap-4 p-4 rounded-xl border-2 transition-all ${
                    form.cni_only
                      ? 'bg-amber-50 border-amber-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      form.cni_only ? 'bg-amber-100' : 'bg-slate-100'
                    }`}>
                      <span className={`material-symbols-outlined text-[20px] ${form.cni_only ? 'text-amber-600' : 'text-slate-400'}`}
                        style={{ fontVariationSettings: "'FILL' 1" }}>badge</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-bold text-slate-800">CNI uniquement</p>
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, cni_only: !f.cni_only }))}
                          className={`relative w-11 h-6 rounded-full transition-colors shrink-0 focus:outline-none ${
                            form.cni_only ? 'bg-amber-500' : 'bg-slate-300'
                          }`}
                        >
                          <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${
                            form.cni_only ? 'translate-x-5' : 'translate-x-0.5'
                          }`} />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Les prestataires de cette catégorie n'auront besoin que de leur CNI pour s'inscrire — aucun diplôme requis.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={resetModal}
                    className="flex-1 py-2.5 border border-slate-200 rounded-xl font-semibold text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                    Annuler
                  </button>
                  <button type="submit" disabled={saving}
                    className="flex-1 py-2.5 bg-emerald-700 text-white rounded-xl font-bold text-sm hover:bg-emerald-800 transition-colors disabled:opacity-60">
                    {saving ? 'Sauvegarde…' : 'Créer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
