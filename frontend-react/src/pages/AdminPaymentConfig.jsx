import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { paymentAPI } from '../services/api';

const CONFIG_GROUPS = [
  {
    title: 'MTN Mobile Money',
    icon: 'phone_android',
    iconColor: 'text-yellow-600',
    keys: ['mtn_account', 'mtn_account_name'],
  },
  {
    title: 'Orange Money',
    icon: 'phone_android',
    iconColor: 'text-orange-500',
    keys: ['orange_account', 'orange_account_name'],
  },
  {
    title: 'Virement bancaire',
    icon: 'account_balance',
    iconColor: 'text-slate-600',
    keys: ['bank_name', 'bank_account', 'bank_holder', 'bank_rib', 'bank_swift', 'bank_branch'],
  },
  {
    title: 'API Campay',
    icon: 'api',
    iconColor: 'text-primary-container',
    keys: ['campay_username', 'campay_password', 'campay_env', 'campay_webhook_secret'],
  },
];

function fmt(n) { return Number(n).toLocaleString('fr-FR'); }

export default function AdminPaymentConfig() {
  const [tab, setTab] = useState('config');
  const [values, setValues]   = useState({});
  const [labels, setLabels]   = useState({});
  const [secrets, setSecrets] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  const [transfers, setTransfers]     = useState([]);
  const [loadingTx, setLoadingTx]     = useState(true);
  const [confirming, setConfirming]   = useState(null);

  // Load config — backend returns { key: {value, label, is_secret} }
  useEffect(() => {
    paymentAPI.getConfig()
      .then(r => {
        const data = r.data || {};
        const v = {}, l = {}, s = {};
        Object.entries(data).forEach(([key, item]) => {
          v[key] = item.value     ?? '';
          l[key] = item.label     ?? key;
          s[key] = item.is_secret ?? false;
        });
        setValues(v);
        setLabels(l);
        setSecrets(s);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Load pending transfers
  useEffect(() => {
    paymentAPI.getPayments({ status: 'awaiting_transfer' })
      .then(r => {
        const all = Array.isArray(r.data) ? r.data : (r.data?.payments ?? []);
        setTransfers(all);
      })
      .catch(() => {})
      .finally(() => setLoadingTx(false));
  }, []);

  const handleChange = (key, val) => {
    setValues(prev => ({ ...prev, [key]: val }));
    setSavedOk(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedOk(false);
    const payload = Object.entries(values).map(([key, value]) => ({ key, value }));
    try {
      await paymentAPI.updateConfig(payload);
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 3000);
    } catch {
      alert('Erreur lors de la sauvegarde. Veuillez réessayer.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async (paymentId) => {
    setConfirming(paymentId);
    try {
      await paymentAPI.confirmTransfer(paymentId);
      setTransfers(prev => prev.filter(p => p.id !== paymentId));
    } catch {
      alert('Erreur lors de la confirmation du virement.');
    } finally {
      setConfirming(null);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />

      <main className="ml-64 flex-1 p-8">
        <div className="max-w-4xl mx-auto">

          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-slate-400 mb-6 uppercase tracking-widest font-bold">
            <span>Admin</span>
            <span className="material-symbols-outlined text-[13px]">chevron_right</span>
            <span className="text-primary-container">Configuration Paiements</span>
          </nav>

          {/* Page header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="font-display text-3xl font-black text-on-surface leading-none">
                Configuration Paiements
              </h1>
              <p className="text-slate-500 mt-2 text-sm">
                Gérez les comptes de réception Mobile Money, les coordonnées bancaires et l'API Campay.
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-8 w-fit">
            {[
              { key: 'config',    icon: 'settings',         label: 'Configuration' },
              { key: 'transfers', icon: 'account_balance',  label: `Virements en attente (${transfers.length})` },
            ].map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${
                  tab === t.key ? 'bg-white text-primary-container shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <span className="material-symbols-outlined text-sm">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>

          {/* ── Tab: Configuration ── */}
          {tab === 'config' && (
            <>
              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-36 bg-white rounded-2xl border border-slate-100 animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="space-y-6">
                  {CONFIG_GROUPS.map(group => (
                    <div key={group.title} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                        <span className={`material-symbols-outlined ${group.iconColor}`}>{group.icon}</span>
                        <h3 className="font-bold text-on-surface">{group.title}</h3>
                      </div>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {group.keys.map(key => (
                          <div key={key}>
                            <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide">
                              {labels[key] || key}
                              {secrets[key] && (
                                <span className="ml-1.5 text-amber-500 normal-case font-semibold">(confidentiel)</span>
                              )}
                            </label>
                            <input
                              type={secrets[key] ? 'password' : 'text'}
                              value={values[key] || ''}
                              onChange={e => handleChange(key, e.target.value)}
                              placeholder={secrets[key] ? '••••••••' : `Valeur de ${labels[key] || key}`}
                              className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:border-primary-container focus:ring-1 focus:ring-primary-container/20 focus:outline-none transition-colors"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Save bar */}
              <div className="flex items-center justify-end gap-4 mt-8 pt-6 border-t border-slate-100">
                {savedOk && (
                  <div className="flex items-center gap-2 text-sm text-secondary font-bold">
                    <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                    Modifications sauvegardées
                  </div>
                )}
                <button
                  onClick={handleSave}
                  disabled={saving || loading}
                  className="px-8 py-3 bg-primary-container text-white rounded-xl font-black hover:opacity-90 disabled:opacity-60 transition-all shadow-md shadow-primary-container/20"
                >
                  {saving ? 'Sauvegarde…' : 'Sauvegarder les modifications'}
                </button>
              </div>
            </>
          )}

          {/* ── Tab: Pending transfers ── */}
          {tab === 'transfers' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              {loadingTx ? (
                <div className="divide-y divide-slate-100">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="px-6 py-5 flex items-center gap-4 animate-pulse">
                      <div className="h-10 w-10 rounded-xl bg-slate-100" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-32 bg-slate-100 rounded" />
                        <div className="h-3 w-48 bg-slate-100 rounded" />
                      </div>
                      <div className="h-8 w-28 bg-slate-100 rounded-xl" />
                    </div>
                  ))}
                </div>
              ) : transfers.length === 0 ? (
                <div className="py-16 text-center">
                  <span className="material-symbols-outlined text-5xl text-slate-200 mb-3 block">account_balance_wallet</span>
                  <p className="text-slate-400 font-semibold text-sm">Aucun virement en attente</p>
                  <p className="text-slate-300 text-xs mt-1">Tous les virements ont été traités.</p>
                </div>
              ) : (
                <div>
                  <div className="px-6 py-4 border-b border-slate-100 bg-amber-50 flex items-center gap-2">
                    <span className="material-symbols-outlined text-amber-500 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
                    <p className="text-xs font-bold text-amber-700">
                      {transfers.length} virement{transfers.length > 1 ? 's' : ''} en attente de confirmation
                    </p>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {transfers.map(payment => (
                      <div key={payment.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-slate-500 text-lg">receipt_long</span>
                          </div>
                          <div>
                            <p className="font-bold text-on-surface text-sm">
                              Paiement #{payment.id}
                              <span className="ml-2 text-slate-400 font-normal">· {fmt(payment.amount)} FCFA</span>
                            </p>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Utilisateur {payment.user_id}
                            </p>
                            <p className="text-xs text-slate-400">
                              {payment.created_at ? new Date(payment.created_at).toLocaleString('fr-FR') : '—'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 ml-13">
                          <span className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full whitespace-nowrap">
                            En attente
                          </span>
                          <button
                            onClick={() => handleConfirm(payment.id)}
                            disabled={confirming === payment.id}
                            className="px-4 py-2 bg-secondary text-white rounded-xl text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-all whitespace-nowrap"
                          >
                            {confirming === payment.id ? 'Confirmation…' : 'Confirmer le virement'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
