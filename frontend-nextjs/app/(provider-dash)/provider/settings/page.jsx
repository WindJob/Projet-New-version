'use client';
import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { userAPI, authAPI } from '@/services/api';
import { setUser } from '@/store/slices/authSlice';

export default function ProviderSettings() {
  const { user }    = useSelector(s => s.auth);
  const dispatch    = useDispatch();
  const [profile,   setProfile]   = useState(null);
  const [form,      setForm]      = useState({ title: '', bio: '', phone: '', city: '', website: '', hourly_rate: '' });
  const [saving,    setSaving]    = useState(false);
  const [msg,       setMsg]       = useState('');
  const [error,     setError]     = useState('');

  useEffect(() => {
    if (!user?.id) return;
    userAPI.getProviderByUser(user.id)
      .then(r => {
        const p = r.data;
        setProfile(p);
        if (p) setForm({ title: p.title || '', bio: p.bio || '', phone: p.phone || '', city: p.city || '', website: p.website || '', hourly_rate: p.hourly_rate || '' });
      })
      .catch(() => {});
  }, [user?.id]);

  const set = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg(''); setError('');
    try {
      if (profile?.id) {
        await userAPI.updateProviderProfile(profile.id, form);
      } else {
        const r = await userAPI.createProviderProfile({ ...form, user_id: user.id });
        setProfile(r.data);
      }
      setMsg('Profil mis à jour avec succès');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-black text-on-surface mb-6">Paramètres du profil</h1>

          {msg   && <div className="flex items-center gap-3 p-3.5 bg-secondary/10 text-secondary rounded-xl text-sm mb-5 border border-secondary/20"><span className="material-symbols-outlined text-base fill-icon">check_circle</span>{msg}</div>}
          {error && <div className="flex items-center gap-3 p-3.5 bg-error-container text-error rounded-xl text-sm mb-5 border border-error/20"><span className="material-symbols-outlined text-base fill-icon">error</span>{error}</div>}

          <form onSubmit={saveProfile} className="card p-6 space-y-4">
            <h2 className="font-bold text-on-surface mb-2">Informations professionnelles</h2>

            <div>
              <label className="label">Nom affiché</label>
              <input disabled value={user?.full_name || ''} className="input-field opacity-60 cursor-not-allowed" />
            </div>
            <div>
              <label className="label">Titre professionnel</label>
              <input name="title" value={form.title} onChange={set} placeholder="Ex : Développeur Full-Stack, Électricien certifié…" className="input-field" />
            </div>
            <div>
              <label className="label">Description / Bio</label>
              <textarea name="bio" value={form.bio} onChange={set} rows={4} placeholder="Décrivez votre expertise et vos spécialités…" className="input-field resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Téléphone</label>
                <input name="phone" value={form.phone} onChange={set} placeholder="+237 6 00 00 00 00" className="input-field" />
              </div>
              <div>
                <label className="label">Ville</label>
                <input name="city" value={form.city} onChange={set} placeholder="Douala, Yaoundé…" className="input-field" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Tarif horaire (FCFA)</label>
                <input name="hourly_rate" type="number" value={form.hourly_rate} onChange={set} placeholder="Ex : 15 000" className="input-field" />
              </div>
              <div>
                <label className="label">Site web / LinkedIn</label>
                <input name="website" type="url" value={form.website} onChange={set} placeholder="https://…" className="input-field" />
              </div>
            </div>
            <button type="submit" disabled={saving} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-light transition-colors disabled:opacity-60">
              {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">save</span>}
              Sauvegarder les modifications
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
