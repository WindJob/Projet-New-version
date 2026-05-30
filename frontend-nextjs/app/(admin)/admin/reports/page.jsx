'use client';
import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { adminAPI } from '@/services/api';

const STATUS_CLS = { pending: 'badge-amber', resolved: 'badge-green', dismissed: 'badge-gray' };

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getReports({ limit: 100 }).then(r => setReports(r.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id, status) => {
    await adminAPI.updateReportStatus(id, status).catch(() => {});
    setReports(p => p.map(r => r.id === id ? { ...r, status } : r));
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-black text-on-surface">Signalements</h1>
          <p className="text-on-surface-variant text-sm mt-1">Examinez les signalements effectués par les utilisateurs</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : reports.length === 0 ? (
          <div className="card p-16 text-center">
            <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">flag</span>
            <p className="text-on-surface-variant">Aucun signalement</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map(r => (
              <div key={r.id} className="card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="badge-red">{r.type || 'Signalement'}</span>
                      <span className={STATUS_CLS[r.status] || 'badge-gray'}>{r.status || '—'}</span>
                    </div>
                    <p className="text-sm text-on-surface-variant">{r.description || r.message || '—'}</p>
                    <p className="text-xs text-on-surface-variant mt-2">{r.created_at ? new Date(r.created_at).toLocaleDateString('fr-FR') : ''}</p>
                  </div>
                  {r.status === 'pending' && (
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => updateStatus(r.id, 'resolved')} className="text-xs px-3 py-1.5 bg-secondary text-white rounded-lg font-bold hover:bg-secondary-light transition-colors">Résoudre</button>
                      <button onClick={() => updateStatus(r.id, 'dismissed')} className="text-xs px-3 py-1.5 border border-outline rounded-lg font-bold hover:bg-surface-secondary transition-colors">Ignorer</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
