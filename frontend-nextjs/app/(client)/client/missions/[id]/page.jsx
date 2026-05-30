'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { missionAPI } from '@/services/api';

export default function MissionWorkspace() {
  const { id } = useParams();
  const { user } = useSelector(s => s.auth);
  const [mission,      setMission]      = useState(null);
  const [deliverables, setDeliverables] = useState([]);
  const [proposals,    setProposals]    = useState([]);
  const [loading,      setLoading]      = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      missionAPI.getMission(id),
      missionAPI.getDeliverables(id).catch(() => ({ data: [] })),
      missionAPI.getProposals({ mission_id: id }).catch(() => ({ data: [] })),
    ]).then(([mRes, dRes, pRes]) => {
      setMission(mRes.data);
      setDeliverables(dRes.data || []);
      setProposals(pRes.data || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const toggleDeliverable = async (dId) => {
    await missionAPI.toggleDeliverable(id, dId);
    setDeliverables(prev => prev.map(d => d.id === dId ? { ...d, completed: !d.completed } : d));
  };

  if (loading) return (
    <div className="flex min-h-screen bg-background">
      <Sidebar variant="light" />
      <main className="ml-64 flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
      </main>
    </div>
  );

  if (!mission) return (
    <div className="flex min-h-screen bg-background">
      <Sidebar variant="light" />
      <main className="ml-64 flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-on-surface-variant mb-4">Mission introuvable</p>
          <Link href="/client/missions" className="btn-primary">Retour aux missions</Link>
        </div>
      </main>
    </div>
  );

  const progress = deliverables.length > 0
    ? Math.round(deliverables.filter(d => d.completed).length / deliverables.length * 100)
    : 0;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar variant="light" />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="mb-6">
          <Link href="/client/missions" className="flex items-center gap-1.5 text-sm text-secondary hover:text-secondary-light mb-4 font-medium">
            <span className="material-symbols-outlined text-base">arrow_back</span> Retour aux missions
          </Link>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-black text-on-surface">{mission.title}</h1>
              {mission.description && <p className="text-on-surface-variant text-sm mt-1">{mission.description}</p>}
            </div>
            <Link href="/messages" className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-light transition-colors">
              <span className="material-symbols-outlined text-base">chat</span>Messagerie
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-5">
            {/* Progress */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-on-surface">Avancement</h2>
                <span className="text-2xl font-black text-secondary">{progress}%</span>
              </div>
              <div className="h-3 bg-surface-secondary rounded-full overflow-hidden mb-4">
                <div className="h-full bg-secondary rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
              {deliverables.length > 0 ? (
                <div className="space-y-2">
                  {deliverables.map(d => (
                    <button key={d.id} onClick={() => toggleDeliverable(d.id)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl border border-outline hover:bg-surface-secondary transition-colors text-left">
                      <span className={`material-symbols-outlined text-base ${d.completed ? 'text-secondary fill-icon' : 'text-on-surface-variant'}`}>
                        {d.completed ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      <span className={`text-sm ${d.completed ? 'text-secondary line-through' : 'text-on-surface'}`}>{d.title}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-on-surface-variant text-center py-4">Aucun livrable défini</p>
              )}
            </div>

            {/* Proposals */}
            {proposals.length > 0 && (
              <div className="card p-5">
                <h2 className="font-bold text-on-surface mb-4">Propositions reçues ({proposals.length})</h2>
                <div className="space-y-3">
                  {proposals.map(p => (
                    <div key={p.id} className="flex items-start justify-between gap-3 p-4 border border-outline rounded-xl">
                      <div>
                        <p className="text-sm font-semibold text-on-surface">{p.provider_name || 'Prestataire'}</p>
                        {p.message && <p className="text-xs text-on-surface-variant mt-1 line-clamp-2">{p.message}</p>}
                      </div>
                      {p.price && <span className="text-sm font-bold text-secondary shrink-0">{p.price} FCFA</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Info sidebar */}
          <div className="space-y-4">
            <div className="card p-5">
              <h3 className="font-bold text-on-surface mb-4">Informations</h3>
              <dl className="space-y-3">
                {[
                  { label: 'Statut',  value: mission.status },
                  { label: 'Budget',  value: mission.budget ? `${mission.budget} FCFA` : '—' },
                  { label: 'Échéance',value: mission.deadline || '—' },
                  { label: 'Créé le', value: mission.created_at ? new Date(mission.created_at).toLocaleDateString('fr-FR') : '—' },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-xs text-on-surface-variant uppercase tracking-wide font-semibold">{label}</dt>
                    <dd className="text-sm text-on-surface font-medium mt-0.5">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
