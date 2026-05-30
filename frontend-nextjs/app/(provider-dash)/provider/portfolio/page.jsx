'use client';
import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { contentAPI } from '@/services/api';

export default function ProviderPortfolio() {
  const { user }  = useSelector(s => s.auth);
  const [posts,   setPosts]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm,setShowForm]= useState(false);
  const [form,    setForm]    = useState({ title: '', content: '' });
  const [saving,  setSaving]  = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    contentAPI.getPosts({ user_id: user.id })
      .then(r => setPosts(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await contentAPI.createPost({ ...form, author_id: user.id });
      setPosts(p => [r.data, ...p]);
      setForm({ title: '', content: '' });
      setShowForm(false);
    } catch {}
    finally { setSaving(false); }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-2xl font-black text-on-surface">Portfolio</h1>
            <p className="text-on-surface-variant text-sm mt-1">Présentez vos réalisations aux clients potentiels</p>
          </div>
          <button onClick={() => setShowForm(v => !v)}
            className="flex items-center gap-2 px-4 py-2.5 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors">
            <span className="material-symbols-outlined text-base">{showForm ? 'close' : 'add'}</span>
            {showForm ? 'Annuler' : 'Ajouter'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={submit} className="card p-6 mb-6">
            <h2 className="font-bold text-on-surface mb-4">Nouvelle réalisation</h2>
            <div className="space-y-4">
              <div>
                <label className="label">Titre</label>
                <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required placeholder="Ex : Développement d'un site e-commerce" className="input-field" />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} rows={4} placeholder="Décrivez le projet, vos missions, les résultats obtenus…" className="input-field resize-none" />
              </div>
            </div>
            <button type="submit" disabled={saving} className="mt-4 flex items-center gap-2 px-5 py-2.5 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors disabled:opacity-60">
              {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">save</span>}
              Publier
            </button>
          </form>
        )}

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : posts.length === 0 ? (
          <div className="card p-16 text-center">
            <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">work</span>
            <p className="text-on-surface-variant mb-2">Votre portfolio est vide</p>
            <p className="text-sm text-on-surface-variant/60">Ajoutez vos réalisations pour attirer de nouveaux clients</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5">
            {posts.map(p => (
              <div key={p.id} className="card p-5 hover:shadow-card-md transition-shadow">
                <h3 className="font-bold text-on-surface mb-2">{p.title}</h3>
                {p.content && <p className="text-sm text-on-surface-variant line-clamp-3">{p.content}</p>}
                <p className="text-xs text-on-surface-variant mt-3">{p.created_at ? new Date(p.created_at).toLocaleDateString('fr-FR') : ''}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
