'use client';
import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { paymentAPI } from '@/services/api';

export default function AdminPaymentConfig() {
  const [config,  setConfig]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [msg,     setMsg]     = useState('');

  useEffect(() => {
    paymentAPI.getConfig().then(r => setConfig(r.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true); setMsg('');
    try {
      await paymentAPI.updateConfig(config);
      setMsg('Configuration mise à jour avec succès');
    } catch {
      setMsg('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
      setTimeout(() => setMsg(''), 3000);
    }
  };

  const update = (i, field, value) => {
    setConfig(p => p.map((c, idx) => idx === i ? { ...c, [field]: value } : c));
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-black text-on-surface mb-2">Configuration des paiements</h1>
          <p className="text-on-surface-variant text-sm mb-6">Paramétrez les comptes pour les virements bancaires et Mobile Money</p>

          {msg && <div className={`flex items-center gap-3 p-3.5 rounded-xl text-sm mb-5 border ${msg.includes('succès') ? 'bg-secondary/10 text-secondary border-secondary/20' : 'bg-error-container text-error border-error/20'}`}><span className="material-symbols-outlined text-base fill-icon">{msg.includes('succès') ? 'check_circle' : 'error'}</span>{msg}</div>}

          {loading ? (
            <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
          ) : config.length === 0 ? (
            <div className="card p-10 text-center">
              <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">tune</span>
              <p className="text-on-surface-variant">Aucune configuration disponible</p>
            </div>
          ) : (
            <div className="space-y-4">
              {config.map((c, i) => (
                <div key={i} className="card p-6">
                  <h3 className="font-bold text-on-surface mb-4">{c.name || `Configuration ${i + 1}`}</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {Object.entries(c).filter(([k]) => !['id', 'name'].includes(k)).map(([key, val]) => (
                      <div key={key}>
                        <label className="label">{key.replace(/_/g, ' ')}</label>
                        <input value={val || ''} onChange={e => update(i, key, e.target.value)} className="input-field" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-light transition-colors disabled:opacity-60">
                {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">save</span>}
                Sauvegarder la configuration
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
