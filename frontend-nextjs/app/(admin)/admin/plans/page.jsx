'use client';
import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { paymentAPI } from '@/services/api';

export default function AdminPlans() {
  const [plans,   setPlans]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm,setShowForm]= useState(false);
  const [form,    setForm]    = useState({ name: '', price: '', duration_days: 30, description: '' });
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    paymentAPI.getPlans().then(r => setPlans(r.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await paymentAPI.createPlan(form);
      setPlans(p => [...p, r.data]);
      setForm({ name: '', price: '', duration_days: 30, description: '' });
      setShowForm(false);
    } catch {}
    finally { setSaving(false); }
  };

  const deletePlan = async (id) => {
    if (!confirm('Supprimer ce forfait ?')) return;
    await paymentAPI.deletePlan(id).catch(() => {});
    setPlans(p => p.filter(pl => pl.id !== id));
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-2xl font-black text-on-surface">Forfaits</h1>
            <p className="text-on-surface-variant text-sm mt-1">{plans.length} forfait{plans.length > 1 ? 's' : ''} disponible{plans.length > 1 ? 's' : ''}</p>
          </div>
          <button onClick={() => setShowForm(v => !v)} className="flex items-center gap-2 px-4 py-2.5 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors">
            <span className="material-symbols-outlined text-base">{showForm ? 'close' : 'add'}</span>
            {showForm ? 'Annuler' : 'Nouveau forfait'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={submit} className="card p-6 mb-6">
            <h2 className="font-bold text-on-surface mb-4">Créer un forfait</h2>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">Nom</label><input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required placeholder="Ex : Pro" className="input-field" /></div>
              <div><label className="label">Prix (FCFA)</label><input type="number" value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} required placeholder="5000" className="input-field" /></div>
              <div><label className="label">Durée (jours)</label><input type="number" value={form.duration_days} onChange={e => setForm(p => ({ ...p, duration_days: e.target.value }))} className="input-field" /></div>
              <div><label className="label">Description</label><input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Description courte" className="input-field" /></div>
            </div>
            <button type="submit" disabled={saving} className="mt-4 flex items-center gap-2 px-5 py-2.5 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors disabled:opacity-60">
              {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">save</span>}
              Créer le forfait
            </button>
          </form>
        )}

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-3 gap-5">
            {plans.map(p => (
              <div key={p.id} className="card p-5">
                <div className="flex items-start justify-between mb-3">
                  <span className="material-symbols-outlined text-primary fill-icon text-2xl">workspace_premium</span>
                  <button onClick={() => deletePlan(p.id)} className="text-error hover:bg-error/10 p-1.5 rounded-lg transition-colors">
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
                <h3 className="font-display font-black text-on-surface text-lg">{p.name}</h3>
                {p.description && <p className="text-sm text-on-surface-variant mt-1 mb-3">{p.description}</p>}
                <p className="text-2xl font-black text-primary">{Number(p.price || 0).toLocaleString('fr-FR')} FCFA</p>
                <p className="text-xs text-on-surface-variant mt-1">/ {p.duration_days || 30} jours</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
