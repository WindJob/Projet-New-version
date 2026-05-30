'use client';
import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { userAPI } from '@/services/api';

export default function ProviderVisibility() {
  const { user }   = useSelector(s => s.auth);
  const [profile,  setProfile]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [msg,      setMsg]      = useState('');
  const [settings, setSettings] = useState({ available: true, show_phone: true, show_email: false, searchable: true });

  useEffect(() => {
    if (!user?.id) return;
    userAPI.getProviderByUser(user.id)
      .then(r => {
        setProfile(r.data);
        if (r.data) setSettings(s => ({ ...s, available: r.data.available ?? true }));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  const save = async () => {
    if (!profile?.id) return;
    setSaving(true);
    try {
      await userAPI.updateProviderProfile(profile.id, settings);
      setMsg('Paramètres de visibilité mis à jour');
      setTimeout(() => setMsg(''), 3000);
    } catch {}
    finally { setSaving(false); }
  };

  const Toggle = ({ label, desc, key }) => (
    <div className="flex items-center justify-between py-4 border-b border-outline last:border-0">
      <div>
        <p className="text-sm font-semibold text-on-surface">{label}</p>
        {desc && <p className="text-xs text-on-surface-variant mt-0.5">{desc}</p>}
      </div>
      <button onClick={() => setSettings(p => ({ ...p, [key]: !p[key] }))}
        className={`relative w-12 h-6 rounded-full transition-colors ${settings[key] ? 'bg-secondary' : 'bg-outline-variant'}`}>
        <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${settings[key] ? 'translate-x-7' : 'translate-x-1'}`} />
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-black text-on-surface mb-6">Visibilité & disponibilité</h1>

          {msg && <div className="flex items-center gap-3 p-3.5 bg-secondary/10 text-secondary rounded-xl text-sm mb-5 border border-secondary/20"><span className="material-symbols-outlined text-base fill-icon">check_circle</span>{msg}</div>}

          {loading ? (
            <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
          ) : (
            <div className="card p-6">
              <Toggle label="Disponible pour des missions" desc="Les clients peuvent vous contacter et vous voir dans les résultats" key="available" />
              <Toggle label="Afficher mon téléphone" desc="Votre numéro sera visible sur votre profil public" key="show_phone" />
              <Toggle label="Profil indexé dans la recherche" desc="Votre profil apparaît dans les résultats de recherche" key="searchable" />
              <div className="mt-5">
                <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-light transition-colors disabled:opacity-60">
                  {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">save</span>}
                  Sauvegarder
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
