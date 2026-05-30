import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import { missionAPI, messageAPI } from '../services/api';

export default function MissionWorkspace() {
  const { id } = useParams();
  const { user } = useSelector((s) => s.auth);
  const navigate = useNavigate();
  const [mission, setMission] = useState(null);
  const [deliverables, setDeliverables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newDeliverable, setNewDeliverable] = useState('');
  const [chatInput, setChatInput] = useState('');

  useEffect(() => {
    if (!id) return;
    Promise.all([
      missionAPI.getMission(id),
      missionAPI.getDeliverables(id),
    ])
      .then(([mRes, dRes]) => {
        setMission(mRes.data);
        setDeliverables(dRes.data || []);
      })
      .catch(() => navigate('/client/missions'))
      .finally(() => setLoading(false));
  }, [id]);

  const toggleDeliverable = async (delivId) => {
    try {
      const res = await missionAPI.toggleDeliverable(id, delivId);
      setDeliverables((prev) => prev.map((d) => d.id === delivId ? { ...d, is_done: res.data.is_done } : d));
      const done = deliverables.filter((d) => d.id === delivId ? res.data.is_done : d.is_done).length;
      const total = deliverables.length;
      const progress = total > 0 ? Math.round((done / total) * 100) : 0;
      await missionAPI.updateMission(id, { progress });
      setMission((m) => m ? { ...m, progress } : m);
    } catch {}
  };

  const addDeliverable = async () => {
    if (!newDeliverable.trim()) return;
    try {
      const res = await missionAPI.addDeliverable(id, { mission_id: id, title: newDeliverable });
      setDeliverables((prev) => [...prev, res.data]);
      setNewDeliverable('');
    } catch {}
  };

  const completeMission = async () => {
    if (!window.confirm('Marquer cette mission comme terminée ?')) return;
    try {
      await missionAPI.updateMission(id, { status: 'completed', progress: 100 });
      setMission((m) => m ? { ...m, status: 'completed', progress: 100 } : m);
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <main className="ml-64 flex-1 flex items-center justify-center">
          <span className="material-symbols-outlined text-5xl text-slate-300 animate-spin">sync</span>
        </main>
      </div>
    );
  }

  if (!mission) return null;

  const doneCount = deliverables.filter((d) => d.is_done).length;
  const progress = deliverables.length > 0 ? Math.round((doneCount / deliverables.length) * 100) : (mission.progress || 0);

  const statusColors = {
    open: 'bg-amber-100 text-amber-700',
    in_progress: 'bg-blue-100 text-blue-700',
    completed: 'bg-emerald-100 text-emerald-700',
    cancelled: 'bg-red-100 text-red-600',
  };

  const statusLabels = {
    open: 'En attente', in_progress: 'En cours', completed: 'Terminé', cancelled: 'Annulé',
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1">
        {/* Sticky header */}
        <div className="sticky top-0 z-40 bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/client/missions')} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
              <span className="material-symbols-outlined text-slate-500">arrow_back</span>
            </button>
            <div>
              <h1 className="font-display text-xl font-black text-on-surface leading-none">{mission.title}</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                {mission.category} {mission.deadline ? `• Deadline: ${new Date(mission.deadline).toLocaleDateString('fr-FR')}` : ''}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColors[mission.status] || 'bg-slate-100 text-slate-600'}`}>
              {statusLabels[mission.status] || mission.status}
            </span>
          </div>
          {mission.status === 'in_progress' && (
            <button
              onClick={completeMission}
              className="flex items-center gap-2 px-5 py-2 bg-secondary text-white rounded-lg font-semibold text-sm hover:opacity-90"
            >
              <span className="material-symbols-outlined text-sm">check_circle</span>
              Valider la mission
            </button>
          )}
        </div>

        <div className="p-8 grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Left: Deliverables */}
          <div className="xl:col-span-2 space-y-6">
            {/* Progress */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-on-surface">Progression globale</h2>
                <span className="text-2xl font-black text-primary-container">{progress}%</span>
              </div>
              <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-container rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-slate-400 mt-2">
                {doneCount} / {deliverables.length} livrables complétés
              </p>
            </div>

            {/* Deliverables checklist */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-bold text-on-surface mb-4">Livrables</h2>
              {deliverables.length === 0 && (
                <p className="text-sm text-slate-400 mb-4">Aucun livrable défini. Ajoutez-en ci-dessous.</p>
              )}
              <div className="space-y-3 mb-4">
                {deliverables.map((d) => (
                  <div
                    key={d.id}
                    onClick={() => toggleDeliverable(d.id)}
                    className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 cursor-pointer hover:bg-slate-50 transition-colors"
                  >
                    <span
                      className={`material-symbols-outlined text-xl transition-colors ${
                        d.is_done ? 'text-secondary' : 'text-slate-300'
                      }`}
                      style={{ fontVariationSettings: d.is_done ? "'FILL' 1" : "'FILL' 0" }}
                    >
                      {d.is_done ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    <span className={`text-sm ${d.is_done ? 'line-through text-slate-400' : 'text-on-surface font-medium'}`}>
                      {d.title}
                    </span>
                  </div>
                ))}
              </div>
              {/* Add deliverable */}
              <div className="flex gap-2">
                <input
                  value={newDeliverable}
                  onChange={(e) => setNewDeliverable(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addDeliverable()}
                  placeholder="Ajouter un livrable..."
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-primary-container outline-none"
                />
                <button
                  onClick={addDeliverable}
                  className="px-4 py-2.5 bg-primary-container text-white rounded-lg text-sm font-semibold hover:opacity-90"
                >
                  Ajouter
                </button>
              </div>
            </div>

            {/* Mission details */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-bold text-on-surface mb-4">Détails de la mission</h2>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Budget', value: mission.budget > 0 ? `${mission.budget.toLocaleString('fr-FR')} FCFA` : '—', icon: 'payments' },
                  { label: 'Deadline', value: mission.deadline ? new Date(mission.deadline).toLocaleDateString('fr-FR') : '—', icon: 'event' },
                  { label: 'Lieu', value: mission.location || '—', icon: 'location_on' },
                  { label: 'Horaires', value: mission.work_schedule?.replace('_', ' ') || '—', icon: 'schedule' },
                ].map((item) => (
                  <div key={item.label} className="p-4 bg-surface rounded-lg border border-slate-50">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="material-symbols-outlined text-slate-400 text-sm">{item.icon}</span>
                      <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{item.label}</span>
                    </div>
                    <span className="text-base font-bold text-on-surface">{item.value}</span>
                  </div>
                ))}
              </div>
              {mission.description && (
                <div className="mt-4 p-4 bg-surface rounded-lg border border-slate-50">
                  <p className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-2">Description</p>
                  <p className="text-sm text-on-surface">{mission.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right: Actions & Info */}
          <div className="space-y-5">
            {/* Quick actions */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h3 className="font-bold text-on-surface mb-3">Actions rapides</h3>
              <div className="space-y-2">
                <button
                  onClick={() => navigate('/messages')}
                  className="w-full flex items-center gap-3 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-100 transition-colors"
                >
                  <span className="material-symbols-outlined text-primary-container text-sm">chat</span>
                  Contacter le prestataire
                </button>
                {mission.status === 'open' && (
                  <button
                    onClick={() => navigate(`/client/publish`)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-100 transition-colors"
                  >
                    <span className="material-symbols-outlined text-slate-500 text-sm">edit</span>
                    Modifier la mission
                  </button>
                )}
              </div>
            </div>

            {/* Provider info */}
            {mission.provider_id ? (
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                <h3 className="font-bold text-on-surface mb-3">Prestataire assigné</h3>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-white font-bold">P</div>
                  <div>
                    <p className="font-semibold text-on-surface text-sm">Prestataire #{mission.provider_id.slice(-6)}</p>
                    <p className="text-xs text-slate-400">Assigné à cette mission</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="material-symbols-outlined text-amber-600 text-sm">pending_actions</span>
                  <h3 className="font-bold text-amber-800 text-sm">En attente de prestataire</h3>
                </div>
                <p className="text-xs text-amber-700">Les prestataires peuvent postuler à cette mission.</p>
              </div>
            )}

            {/* Security */}
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <span className="material-symbols-outlined text-blue-600 text-sm">verified_user</span>
                <h3 className="font-bold text-blue-900 text-sm">Fonds sécurisés</h3>
              </div>
              <p className="text-xs text-blue-700">
                Le budget est conservé en séquestre jusqu'à la validation finale.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
