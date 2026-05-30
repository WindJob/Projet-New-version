'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { missionAPI, categoryAPI } from '@/services/api';

export default function ClientPublish() {
  const { user } = useSelector(s => s.auth);
  const router   = useRouter();
  const [form, setForm] = useState({ title: '', description: '', budget: '', deadline: '', category: '', city: '' });
  const [categories, setCategories] = useState([]);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');

  useEffect(() => {
    categoryAPI.getCategories().then(r => setCategories(r.data || [])).catch(() => {});
  }, []);

  const set = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Le titre est obligatoire'); return; }
    setLoading(true); setError('');
    try {
      await missionAPI.createMission({ ...form, client_id: user?.id, status: 'open' });
      router.push('/client/missions');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la publication');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar variant="light" />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="max-w-2xl">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-black text-on-surface">Publier une mission</h1>
            <p className="text-on-surface-variant text-sm mt-1">Décrivez votre besoin et recevez des propositions de prestataires qualifiés</p>
          </div>

          {error && (
            <div className="flex items-center gap-3 p-3.5 bg-error-container text-error rounded-xl text-sm mb-6 border border-error/20">
              <span className="material-symbols-outlined text-base fill-icon">error</span>{error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="card p-8 space-y-5">
            <div>
              <label className="label">Titre de la mission <span className="text-error">*</span></label>
              <input name="title" value={form.title} onChange={set} required placeholder="Ex : Développement d'une application mobile…" className="input-field" />
            </div>

            <div>
              <label className="label">Description détaillée</label>
              <textarea name="description" value={form.description} onChange={set} rows={5}
                placeholder="Décrivez précisément vos besoins, les livrables attendus, le contexte du projet…"
                className="input-field resize-none" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Budget (FCFA)</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">payments</span>
                  <input name="budget" type="number" value={form.budget} onChange={set} placeholder="Ex : 150 000" className="input-field pl-11" />
                </div>
              </div>
              <div>
                <label className="label">Date limite</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">calendar_today</span>
                  <input name="deadline" type="date" value={form.deadline} onChange={set} className="input-field pl-11" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Catégorie</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">category</span>
                  <select name="category" value={form.category} onChange={set} className="input-field pl-11 appearance-none cursor-pointer">
                    <option value="">Toutes catégories</option>
                    {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Ville</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">location_on</span>
                  <input name="city" value={form.city} onChange={set} placeholder="Douala, Yaoundé…" className="input-field pl-11" />
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 bg-primary/5 border border-primary/15 rounded-xl">
              <span className="material-symbols-outlined text-primary text-lg mt-0.5 shrink-0">info</span>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Votre mission sera visible par tous les prestataires certifiés correspondant à votre catégorie. Soyez précis pour recevoir des offres pertinentes.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button type="submit" disabled={loading}
                className="flex items-center gap-2 px-6 py-3 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors disabled:opacity-60">
                {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Publication…</> : <><span className="material-symbols-outlined text-base">send</span> Publier la mission</>}
              </button>
              <button type="button" onClick={() => router.back()} className="px-6 py-3 border border-outline text-on-surface rounded-xl font-semibold text-sm hover:bg-surface-secondary transition-colors">
                Annuler
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
