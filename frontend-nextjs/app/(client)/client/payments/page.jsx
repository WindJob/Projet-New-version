'use client';
import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { paymentAPI } from '@/services/api';

const STATUS_CLS = { completed: 'badge-green', pending: 'badge-amber', failed: 'badge-red', refunded: 'badge-gray' };

export default function ClientPayments() {
  const { user }    = useSelector(s => s.auth);
  const [payments,  setPayments]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [total,     setTotal]     = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    paymentAPI.getPayments({ user_id: user.id })
      .then(r => {
        const list = r.data || [];
        setPayments(list);
        setTotal(list.filter(p => p.status === 'completed').reduce((s, p) => s + (Number(p.amount) || 0), 0));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar variant="light" />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-black text-on-surface">Historique des paiements</h1>
          <p className="text-on-surface-variant text-sm mt-1">Suivez toutes vos transactions sur la plateforme</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Total dépensé',   value: `${total.toLocaleString('fr-FR')} FCFA`, icon: 'payments',      color: 'text-primary'    },
            { label: 'Transactions',    value: String(payments.length),                 icon: 'receipt_long',  color: 'text-secondary'  },
            { label: 'En attente',      value: String(payments.filter(p => p.status === 'pending').length), icon: 'pending', color: 'text-amber-600' },
          ].map(stat => (
            <div key={stat.label} className="card p-5">
              <span className={`material-symbols-outlined text-2xl ${stat.color} fill-icon block mb-2`}>{stat.icon}</span>
              <p className="text-2xl font-black text-on-surface">{stat.value}</p>
              <p className="text-xs text-on-surface-variant mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : payments.length === 0 ? (
          <div className="card p-16 text-center">
            <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">receipt_long</span>
            <p className="text-on-surface-variant">Aucun paiement enregistré</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="w-full">
              <thead>
                <tr>
                  {['Date', 'Description', 'Montant', 'Méthode', 'Statut'].map(h => (
                    <th key={h} className="th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.id} className="tr-hover">
                    <td className="td text-xs">{p.created_at ? new Date(p.created_at).toLocaleDateString('fr-FR') : '—'}</td>
                    <td className="td">{p.description || p.reference || '—'}</td>
                    <td className="td font-bold">{Number(p.amount || 0).toLocaleString('fr-FR')} FCFA</td>
                    <td className="td capitalize">{p.method || '—'}</td>
                    <td className="td">
                      <span className={STATUS_CLS[p.status] || 'badge-gray'}>{p.status || '—'}</span>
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
