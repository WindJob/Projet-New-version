'use client';
import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { categoryAPI } from '@/services/api';

export default function AdminCategories() {
  const [cats,    setCats]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [form,    setForm]    = useState({ name: '', description: '' });
  const [showForm,setShowForm]= useState(false);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    categoryAPI.getCategories()
      .then(r => setCats(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await categoryAPI.createCategory(form);
      setCats(p => [...p, r.data]);
      setForm({ name: '', description: '' });
      setShowForm(false);
    } catch {}
    finally { setSaving(false); }
  };

  const deleteCat = async (id) => {
    if (!confirm('Supprimer cette catégorie ?')) return;
    await categoryAPI.deleteCategory(id).catch(() => {});
    setCats(p => p.filter(c => c.id !== id));
  };

  const toggleCni = async (id, current) => {
    await categoryAPI.updateCniPolicy(id, !current).catch(() => {});
    setCats(p => p.map(c => c.id === id ? { ...c, cni_only: !current } : c));
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-2xl font-black text-on-surface">Catégories</h1>
            <p className="text-on-surface-variant text-sm mt-1">{cats.length} catégorie{cats.length > 1 ? 's' : ''}</p>
          </div>
          <button onClick={() => setShowForm(v => !v)}
            className="flex items-center gap-2 px-4 py-2.5 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors">
            <span className="material-symbols-outlined text-base">{showForm ? 'close' : 'add'}</span>
            {showForm ? 'Annuler' : 'Nouvelle catégorie'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={submit} className="card p-6 mb-6">
            <h2 className="font-bold text-on-surface mb-4">Nouvelle catégorie</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Nom</label>
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required placeholder="Ex : Informatique" className="input-field" />
              </div>
              <div>
                <label className="label">Description</label>
                <input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Description courte" className="input-field" />
              </div>
            </div>
            <button type="submit" disabled={saving} className="mt-4 flex items-center gap-2 px-5 py-2.5 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors disabled:opacity-60">
              {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">save</span>}
              Créer
            </button>
          </form>
        )}

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <div className="table-wrapper">
            <table className="w-full">
              <thead><tr>{['Nom', 'Description', 'CNI seulement', 'Actions'].map(h => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody>
                {cats.map(c => (
                  <tr key={c.id} className="tr-hover">
                    <td className="td font-semibold">{c.name}</td>
                    <td className="td text-on-surface-variant">{c.description || '—'}</td>
                    <td className="td">
                      <button onClick={() => toggleCni(c.id, c.cni_only)}
                        className={`relative w-10 h-5 rounded-full transition-colors ${c.cni_only ? 'bg-secondary' : 'bg-outline-variant'}`}>
                        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${c.cni_only ? 'translate-x-5' : 'translate-x-0.5'}`} />
                      </button>
                    </td>
                    <td className="td">
                      <button onClick={() => deleteCat(c.id)} className="p-1.5 text-error hover:bg-error/10 rounded-lg transition-colors">
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
