'use client';
import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { paymentAPI } from '@/services/api';

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [stats,    setStats]    = useState({ total: 0, count: 0 });
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([
      paymentAPI.getPayments({ limit: 100 }),
      paymentAPI.getRevenueStats(),
    ]).then(([pRes, sRes]) => {
      setPayments(pRes.data || []);
      setStats({ total: sRes.data?.total_revenue || 0, count: sRes.data?.total_transactions || 0 });
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const confirm = async (id) => {
    await paymentAPI.confirmTransfer(id).catch(() => {});
    setPayments(p => p.map(pay => pay.id === id ? { ...pay, status: 'completed' } : pay));
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-black text-on-surface">Paiements</h1>
          <p className="text-on-surface-variant text-sm mt-1">Suivi de toutes les transactions de la plateforme</p>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="card p-5"><p className="text-3xl font-black text-on-surface">{Number(stats.total).toLocaleString('fr-FR')} <span className="text-lg">FCFA</span></p><p className="text-xs text-on-surface-variant mt-1">Revenu total</p></div>
          <div className="card p-5"><p className="text-3xl font-black text-on-surface">{payments.length}</p><p className="text-xs text-on-surface-variant mt-1">Transactions</p></div>
          <div className="card p-5"><p className="text-3xl font-black text-amber-600">{payments.filter(p => p.status === 'pending').length}</p><p className="text-xs text-on-surface-variant mt-1">En attente</p></div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <div className="table-wrapper">
            <table className="w-full">
              <thead><tr>{['Date', 'Utilisateur', 'Montant', 'Méthode', 'Statut', 'Actions'].map(h => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.id} className="tr-hover">
                    <td className="td text-xs">{p.created_at ? new Date(p.created_at).toLocaleDateString('fr-FR') : '—'}</td>
                    <td className="td">{p.user_id || '—'}</td>
                    <td className="td font-bold">{Number(p.amount || 0).toLocaleString('fr-FR')} FCFA</td>
                    <td className="td capitalize">{p.method || '—'}</td>
                    <td className="td"><span className={`badge ${p.status === 'completed' ? 'badge-green' : p.status === 'pending' ? 'badge-amber' : 'badge-red'}`}>{p.status}</span></td>
                    <td className="td">
                      {p.status === 'pending' && p.method === 'bank_transfer' && (
                        <button onClick={() => confirm(p.id)} className="text-xs px-3 py-1.5 bg-secondary text-white rounded-lg font-bold hover:bg-secondary-light transition-colors">
                          Confirmer virement
                        </button>
                      )}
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
