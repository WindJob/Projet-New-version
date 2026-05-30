import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { missionAPI, messageAPI } from '../services/api';

// ── helpers ────────────────────────────────────────────────────────────────────

const SCHEDULE_LABELS = {
  full_time: 'Temps plein',
  part_time: 'Temps partiel',
  flexible: 'Flexible',
};

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const diff = new Date(dateStr) - new Date();
  return Math.ceil(diff / 86400000);
}

function urgencyBadge(days) {
  if (days === null) return null;
  if (days <= 0) return { label: 'Expiré', color: 'bg-red-100 text-red-600', dot: 'bg-red-500' };
  if (days <= 5) return { label: `${days}j restants`, color: 'bg-red-50 text-red-600', dot: 'bg-red-500' };
  if (days <= 14) return { label: `${days}j restants`, color: 'bg-amber-50 text-amber-600', dot: 'bg-amber-400' };
  return { label: `${days}j restants`, color: 'bg-emerald-50 text-emerald-600', dot: 'bg-emerald-400' };
}

function competitionLabel(count) {
  if (count === 0) return { label: 'Soyez le premier', color: 'text-emerald-600', bar: 'bg-emerald-400', pct: 5 };
  if (count <= 3) return { label: 'Faible concurrence', color: 'text-emerald-600', bar: 'bg-emerald-400', pct: 25 };
  if (count <= 8) return { label: 'Concurrence modérée', color: 'text-amber-600', bar: 'bg-amber-400', pct: 55 };
  return { label: 'Forte concurrence', color: 'text-red-500', bar: 'bg-red-400', pct: 90 };
}

function clientInitials(mission) {
  const name = mission.client || mission.client_name || '';
  return name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : 'CL';
}

// ── component ──────────────────────────────────────────────────────────────────

export default function ProviderMarketplace() {
  const { user } = useSelector((s) => s.auth);
  const navigate = useNavigate();

  const [missions, setMissions] = useState([]);
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  // resizable panel
  const [leftWidth, setLeftWidth] = useState(420);
  const [isDragging, setIsDragging] = useState(false);
  const bodyRef = useRef(null);

  useEffect(() => {
    const onMove = (e) => {
      if (!isDragging || !bodyRef.current) return;
      const rect = bodyRef.current.getBoundingClientRect();
      const next = e.clientX - rect.left;
      setLeftWidth(Math.min(Math.max(next, 280), 700));
    };
    const onUp = () => setIsDragging(false);
    if (isDragging) {
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging]);

  // filters
  const [activeCategory, setActiveCategory] = useState('Tous');
  const [searchQ, setSearchQ] = useState('');
  const [sortBy, setSortBy] = useState('recent');

  // proposal modal
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [proposal, setProposal] = useState({ amount: '', delivery_days: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [successId, setSuccessId] = useState(null);

  // message modal
  const [showMsgModal, setShowMsgModal] = useState(false);
  const [msgText, setMsgText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgSuccess, setMsgSuccess] = useState(false);
  const [newConvId, setNewConvId] = useState(null);

  // load data
  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      missionAPI.getMissions({ status: 'open', limit: 100 }),
      missionAPI.getProposals({ provider_id: user.id }),
    ])
      .then(([mRes, pRes]) => {
        const mList = mRes.data || [];
        setMissions(mList);
        setSelected((prev) => prev ?? (mList.length > 0 ? mList[0] : null));
        const ids = new Set((pRes.data || []).map((p) => String(p.mission_id)));
        setAppliedIds(ids);
      })
      .catch(() => { /* afficher état vide */ })
      .finally(() => setLoading(false));
  }, [user?.id]);

  // filtering + sorting
  const categories = ['Tous', ...new Set(missions.map((m) => m.category).filter(Boolean))];

  const filtered = missions
    .filter((m) => {
      const matchCat = activeCategory === 'Tous' || m.category === activeCategory;
      const q = searchQ.toLowerCase();
      const matchQ = !q ||
        m.title.toLowerCase().includes(q) ||
        m.description?.toLowerCase().includes(q) ||
        (m.skills_required || []).some((s) => s.toLowerCase().includes(q));
      return matchCat && matchQ;
    })
    .sort((a, b) => {
      if (sortBy === 'budget_desc') return (b.budget || 0) - (a.budget || 0);
      if (sortBy === 'deadline_asc') return new Date(a.deadline || '9999') - new Date(b.deadline || '9999');
      return new Date(b.created_at) - new Date(a.created_at);
    });

  // actions
  const openApply = useCallback((mission) => {
    setProposal({ amount: Math.round((mission.budget || 0) * 0.9), delivery_days: '', message: '' });
    setShowApplyModal(true);
  }, []);

  const handleApply = async () => {
    if (!proposal.amount || !proposal.message || !selected) return;
    setSubmitting(true);
    try {
      await missionAPI.createProposal({
        mission_id: selected.id,
        provider_id: user.id,
        amount: parseFloat(proposal.amount),
        delivery_days: parseInt(proposal.delivery_days, 10) || 7,
        message: proposal.message,
      });
      setAppliedIds((prev) => new Set([...prev, String(selected.id)]));
      setSuccessId(selected.id);
      setShowApplyModal(false);
      setProposal({ amount: '', delivery_days: '', message: '' });
      setTimeout(() => setSuccessId(null), 4000);
    } catch {
      alert('Erreur lors de l\'envoi de la proposition. Veuillez réessayer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendMessage = async () => {
    if (!msgText.trim() || !selected?.client_id) return;
    setSendingMsg(true);
    try {
      const convRes = await messageAPI.createConversation({
        participant_ids: [String(user.id), String(selected.client_id)],
        title: `Re: ${selected.title}`,
      });
      const convId = convRes.data?.id;
      if (convId) {
        await messageAPI.sendMessage({
          conversation_id: String(convId),
          sender_id: user.id,
          content: msgText.trim(),
          message_type: 'text',
        });
        setNewConvId(convId);
        setMsgSuccess(true);
        setMsgText('');
      }
    } catch {
      alert('Erreur lors de l\'envoi du message. Veuillez réessayer.');
    } finally {
      setSendingMsg(false);
    }
  };

  const closeMsgModal = () => {
    setShowMsgModal(false);
    setMsgText('');
    setMsgSuccess(false);
    setNewConvId(null);
  };

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />

      <main className="ml-64 flex-1 flex flex-col h-full overflow-hidden">

        {/* ── Page header ──────────────────────────────────────────────────── */}
        <div className="px-6 pt-7 pb-5 border-b border-slate-200 bg-white">
          <nav className="flex items-center gap-2 text-xs text-slate-400 mb-2 uppercase tracking-widest font-bold">
            <span>Prestataire</span>
            <span className="material-symbols-outlined text-[13px]">chevron_right</span>
            <span className="text-primary-container">Marché des missions</span>
          </nav>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-black text-on-surface leading-none">
                Marché des Missions
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                {missions.length} missions ouvertes · postulez et contactez les clients directement
              </p>
            </div>
            {/* Stats chips */}
            <div className="flex gap-3 shrink-0">
              <div className="flex items-center gap-2 bg-primary-container/8 border border-primary-container/20 rounded-xl px-4 py-2">
                <span className="material-symbols-outlined text-primary-container text-base" style={{ fontVariationSettings: "'FILL' 1" }}>work</span>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-bold leading-none">Disponibles</p>
                  <p className="font-black text-on-surface text-lg leading-none mt-0.5">{missions.length}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-secondary/8 border border-secondary/20 rounded-xl px-4 py-2">
                <span className="material-symbols-outlined text-secondary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-bold leading-none">Postulées</p>
                  <p className="font-black text-on-surface text-lg leading-none mt-0.5">{appliedIds.size}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Body: split panel ─────────────────────────────────────────────── */}
        <div ref={bodyRef} className="flex flex-1 min-h-0 overflow-hidden">

          {/* ── LEFT: mission list (scrollable) ───────────────────────────── */}
          <aside
            style={{ width: leftWidth, minWidth: 280, maxWidth: 700 }}
            className="shrink-0 flex flex-col border-r border-slate-200 bg-white overflow-hidden"
          >

            {/* Search + sort */}
            <div className="p-4 border-b border-slate-100 space-y-3">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">search</span>
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Titre, compétence, description..."
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl bg-slate-50 text-sm focus:bg-white focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container outline-none transition-all"
                />
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-600 outline-none focus:ring-2 focus:ring-primary-container/20"
                >
                  <option value="recent">Plus récentes</option>
                  <option value="budget_desc">Budget décroissant</option>
                  <option value="deadline_asc">Deadline proche</option>
                </select>
                <span className="text-xs text-slate-400 font-medium whitespace-nowrap">{filtered.length} résultat{filtered.length > 1 ? 's' : ''}</span>
              </div>
            </div>

            {/* Category tabs */}
            <div className="flex gap-1.5 px-4 py-3 border-b border-slate-100 overflow-x-auto scrollbar-hide">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-full whitespace-nowrap text-xs font-bold transition-all ${
                    activeCategory === cat
                      ? 'bg-primary-container text-white shadow-sm'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Mission cards list */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-300">
                  <span className="material-symbols-outlined text-5xl animate-spin">sync</span>
                  <p className="text-sm">Chargement...</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-400 p-8 text-center">
                  <span className="material-symbols-outlined text-5xl text-slate-200">work_off</span>
                  <p className="font-semibold text-sm">Aucune mission trouvée</p>
                  <p className="text-xs text-slate-400">Essayez une autre catégorie ou effacez les filtres.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filtered.map((m) => {
                    const isActive = selected?.id === m.id;
                    const isApplied = appliedIds.has(String(m.id));
                    const days = daysUntil(m.deadline);
                    const urgency = urgencyBadge(days);
                    return (
                      <button
                        key={m.id}
                        onClick={() => setSelected(m)}
                        className={`w-full text-left p-4 transition-all border-l-4 ${
                          isActive
                            ? 'bg-primary-container/5 border-l-primary-container'
                            : 'border-l-transparent hover:bg-slate-50'
                        } ${successId === m.id ? 'bg-secondary/5' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex flex-wrap gap-1 flex-1 min-w-0">
                            <span className="text-[10px] font-bold bg-primary-container/10 text-primary-container px-2 py-0.5 rounded-full truncate max-w-[140px]">
                              {m.category}
                            </span>
                            {isApplied && (
                              <span className="text-[10px] font-bold bg-secondary/10 text-secondary px-2 py-0.5 rounded-full flex items-center gap-0.5">
                                <span className="material-symbols-outlined text-[11px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                                Postulé
                              </span>
                            )}
                            {successId === m.id && (
                              <span className="text-[10px] font-bold bg-secondary/10 text-secondary px-2 py-0.5 rounded-full">
                                Proposition envoyée !
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {new Date(m.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                        <h3 className={`font-bold text-sm leading-snug mb-2 line-clamp-2 ${isActive ? 'text-primary-container' : 'text-on-surface'}`}>
                          {m.title}
                        </h3>
                        <div className="flex items-center justify-between">
                          <span className="font-black text-base text-secondary">
                            {(m.budget || 0).toLocaleString('fr-FR')}
                            <span className="text-xs font-semibold text-slate-400 ml-1">FCFA</span>
                          </span>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400">
                            {urgency && (
                              <span className={`flex items-center gap-1 font-semibold ${urgency.color} px-2 py-0.5 rounded-full`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${urgency.dot}`} />
                                {urgency.label}
                              </span>
                            )}
                            <span className="flex items-center gap-0.5">
                              <span className="material-symbols-outlined text-[12px]">group</span>
                              {m.proposals_count || 0}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          {/* ── Divider (resizable) ────────────────────────────────────────── */}
          <div
            onMouseDown={(e) => { e.preventDefault(); setIsDragging(true); }}
            className={`relative w-2 shrink-0 flex items-center justify-center cursor-col-resize group transition-colors ${
              isDragging ? 'bg-primary-container/20' : 'bg-slate-100 hover:bg-primary-container/10'
            }`}
          >
            <div className={`flex flex-col gap-[3px] transition-opacity ${isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="block w-[3px] h-[3px] rounded-full bg-primary-container/50" />
              ))}
            </div>
          </div>

          {/* ── RIGHT: mission detail (statique) ──────────────────────────── */}
          <div className="flex-1 min-w-0 overflow-y-auto bg-background">
            {!selected ? (
              <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-300 p-12">
                <span className="material-symbols-outlined text-7xl">work_outline</span>
                <p className="text-lg font-semibold text-slate-400">Sélectionnez une mission</p>
              </div>
            ) : (() => {
              const isApplied = appliedIds.has(String(selected.id));
              const days = daysUntil(selected.deadline);
              const urgency = urgencyBadge(days);
              const comp = competitionLabel(selected.proposals_count || 0);
              return (
                <div className="p-6 max-w-3xl">

                  {/* ── Hero ───────────────────────────────────────────────── */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-5">
                    <div className="bg-gradient-to-r from-slate-800 via-slate-700 to-primary-container/80 px-7 py-7">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap gap-2 mb-3">
                            <span className="text-xs font-bold bg-white/20 text-white px-3 py-1 rounded-full backdrop-blur-sm">
                              {selected.category}
                            </span>
                            {selected.work_schedule && (
                              <span className="text-xs font-medium bg-white/10 text-white/80 px-3 py-1 rounded-full">
                                {SCHEDULE_LABELS[selected.work_schedule] || selected.work_schedule}
                              </span>
                            )}
                            {urgency && (
                              <span className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 ${urgency.color}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${urgency.dot}`} />
                                {urgency.label}
                              </span>
                            )}
                          </div>
                          <h1 className="font-display font-black text-white text-2xl leading-snug">{selected.title}</h1>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-3xl font-black text-white">{(selected.budget || 0).toLocaleString('fr-FR')}</p>
                          <p className="text-white/60 text-xs font-semibold">FCFA</p>
                        </div>
                      </div>

                      {/* Client info */}
                      {(selected.client || selected.client_id) && (
                        <div className="flex items-center gap-3 mt-5 pt-4 border-t border-white/10">
                          <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-bold text-sm font-display">
                            {clientInitials(selected)}
                          </div>
                          <div>
                            <p className="text-white font-bold text-sm">{selected.client || `Client #${selected.client_id}`}</p>
                            <p className="text-white/50 text-xs">Client vérifié · MENWork</p>
                          </div>
                          <div className="ml-auto">
                            <span className="flex items-center gap-1 bg-white/10 text-white/80 text-xs px-2.5 py-1 rounded-full font-medium">
                              <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
                              Paiement sécurisé
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Quick stats bar */}
                    <div className="grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100">
                      <div className="px-5 py-3 flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-primary-container text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>event</span>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">Deadline</p>
                          <p className="text-sm font-bold text-on-surface">
                            {selected.deadline ? new Date(selected.deadline).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                          </p>
                        </div>
                      </div>
                      <div className="px-5 py-3 flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-primary-container text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">Lieu</p>
                          <p className="text-sm font-bold text-on-surface">{selected.location || 'Non précisé'}</p>
                        </div>
                      </div>
                      <div className="px-5 py-3 flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-primary-container text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>calendar_today</span>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">Publié le</p>
                          <p className="text-sm font-bold text-on-surface">
                            {new Date(selected.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ── Description ─────────────────────────────────────────── */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-5">
                    <h2 className="font-bold text-on-surface text-base mb-3 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary-container text-lg">description</span>
                      Description de la mission
                    </h2>
                    <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">{selected.description}</p>
                  </div>

                  {/* ── Compétences requises ─────────────────────────────────── */}
                  {(selected.skills_required || []).length > 0 && (
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-5">
                      <h2 className="font-bold text-on-surface text-base mb-3 flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary-container text-lg">psychology</span>
                        Compétences requises
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {selected.skills_required.map((skill) => (
                          <span
                            key={skill}
                            className="px-3.5 py-1.5 bg-primary-container/8 border border-primary-container/20 text-primary-container text-xs font-bold rounded-xl"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ── Concurrence ──────────────────────────────────────────── */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-5">
                    <h2 className="font-bold text-on-surface text-base mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary-container text-lg">group</span>
                      Concurrence
                    </h2>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-sm font-bold ${comp.color}`}>{comp.label}</span>
                      <span className="text-sm font-semibold text-slate-500">
                        {selected.proposals_count || 0} candidature{(selected.proposals_count || 0) > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${comp.bar}`}
                        style={{ width: `${comp.pct}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-2">
                      {comp.pct < 30
                        ? 'Excellent moment pour postuler — peu de compétition.'
                        : comp.pct < 60
                        ? 'Démarquez-vous avec une proposition personnalisée.'
                        : 'Rédigez une lettre de motivation convaincante et détaillée.'}
                    </p>
                  </div>

                  {/* ── Actions ──────────────────────────────────────────────── */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                    <h2 className="font-bold text-on-surface text-base mb-4 flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary-container text-lg">rocket_launch</span>
                      Vos actions
                    </h2>

                    {isApplied ? (
                      <div className="flex items-center gap-3 p-4 bg-secondary/8 border border-secondary/20 rounded-xl mb-4">
                        <span className="material-symbols-outlined text-secondary text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                        <div>
                          <p className="font-bold text-secondary text-sm">Proposition déjà soumise</p>
                          <p className="text-xs text-slate-500 mt-0.5">Votre candidature est en cours d'examen par le client.</p>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => openApply(selected)}
                        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-primary-container text-white rounded-xl font-bold hover:opacity-90 active:scale-98 transition-all shadow-md shadow-primary-container/20 mb-3"
                      >
                        <span className="material-symbols-outlined text-lg">send</span>
                        Soumettre une proposition
                      </button>
                    )}

                    <button
                      onClick={() => { setShowMsgModal(true); setMsgSuccess(false); setNewConvId(null); }}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3 border-2 border-primary-container/30 text-primary-container rounded-xl font-bold hover:bg-primary-container/5 transition-all"
                    >
                      <span className="material-symbols-outlined text-lg">chat</span>
                      Contacter le client
                    </button>

                    <p className="text-xs text-slate-400 text-center mt-4 flex items-center justify-center gap-1">
                      <span className="material-symbols-outlined text-sm text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span>
                      Paiement en séquestre · Libéré après validation
                    </p>
                  </div>

                </div>
              );
            })()}
          </div>
        </div>
      </main>

      {/* ══ Proposal modal ════════════════════════════════════════════════════ */}
      {showApplyModal && selected && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowApplyModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="bg-gradient-to-r from-slate-800 to-primary-container px-6 py-5">
              <p className="text-white/60 text-xs font-semibold uppercase tracking-wider mb-1">Proposition pour</p>
              <h2 className="font-display text-white font-black text-lg leading-snug line-clamp-2">{selected.title}</h2>
              <p className="text-white/60 text-xs mt-1.5">Budget client : {(selected.budget || 0).toLocaleString('fr-FR')} FCFA</p>
            </div>

            <div className="p-6 space-y-5">
              {/* Amount */}
              <div>
                <label className="block text-sm font-bold text-on-surface mb-1.5">
                  Votre offre (FCFA) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">payments</span>
                  <input
                    type="number"
                    value={proposal.amount}
                    onChange={(e) => setProposal((p) => ({ ...p, amount: e.target.value }))}
                    placeholder="0"
                    min="0"
                    className="w-full pl-10 pr-16 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container outline-none text-sm"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">FCFA</span>
                </div>
              </div>

              {/* Delivery days */}
              <div>
                <label className="block text-sm font-bold text-on-surface mb-1.5">Délai de livraison (jours)</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">schedule</span>
                  <input
                    type="number"
                    value={proposal.delivery_days}
                    onChange={(e) => setProposal((p) => ({ ...p, delivery_days: e.target.value }))}
                    placeholder="Ex : 14"
                    min="1"
                    className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container outline-none text-sm"
                  />
                </div>
              </div>

              {/* Cover letter */}
              <div>
                <label className="block text-sm font-bold text-on-surface mb-1.5">
                  Lettre de motivation <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={proposal.message}
                  onChange={(e) => setProposal((p) => ({ ...p, message: e.target.value.slice(0, 800) }))}
                  rows={5}
                  placeholder="Présentez votre approche, vos expériences similaires et pourquoi vous êtes le meilleur choix pour ce projet..."
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container outline-none resize-none text-sm leading-relaxed"
                />
                <div className="flex justify-between mt-1">
                  <p className="text-xs text-slate-400">Soyez précis et concis.</p>
                  <p className={`text-xs font-medium ${proposal.message.length > 700 ? 'text-amber-500' : 'text-slate-400'}`}>
                    {proposal.message.length}/800
                  </p>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => setShowApplyModal(false)}
                  className="flex-1 py-3 border border-slate-200 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 text-sm"
                >
                  Annuler
                </button>
                <button
                  onClick={handleApply}
                  disabled={!proposal.amount || !proposal.message.trim() || submitting}
                  className="flex-1 py-3 bg-primary-container text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-50 text-sm flex items-center justify-center gap-2 shadow-md shadow-primary-container/20"
                >
                  {submitting ? (
                    <><span className="material-symbols-outlined text-sm animate-spin">sync</span> Envoi...</>
                  ) : (
                    <><span className="material-symbols-outlined text-sm">send</span> Envoyer la proposition</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ Message modal ═════════════════════════════════════════════════════ */}
      {showMsgModal && selected && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={closeMsgModal}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-slate-800 to-slate-600 px-6 py-5">
              <p className="text-white/60 text-xs font-semibold uppercase tracking-wider mb-1">Message à</p>
              <h2 className="font-display text-white font-black text-lg">
                {selected.client || `Client #${selected.client_id}`}
              </h2>
              <p className="text-white/50 text-xs mt-1 line-clamp-1">Re: {selected.title}</p>
            </div>

            <div className="p-6">
              {msgSuccess ? (
                <div className="text-center py-6">
                  <div className="w-16 h-16 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-4">
                    <span className="material-symbols-outlined text-secondary text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                  </div>
                  <h3 className="font-bold text-on-surface text-lg mb-1">Message envoyé !</h3>
                  <p className="text-sm text-slate-500 mb-5">Le client recevra votre message dans sa messagerie.</p>
                  <div className="flex gap-3">
                    <button onClick={closeMsgModal} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">
                      Fermer
                    </button>
                    <button
                      onClick={() => navigate('/messages', { state: newConvId ? { convId: newConvId } : undefined })}
                      className="flex-1 py-2.5 bg-primary-container text-white rounded-xl text-sm font-bold hover:opacity-90 flex items-center justify-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-sm">chat</span>
                      Voir la conversation
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-on-surface mb-2">Votre message</label>
                    <textarea
                      value={msgText}
                      onChange={(e) => setMsgText(e.target.value)}
                      rows={5}
                      autoFocus
                      placeholder={`Bonjour, j'ai vu votre mission "${selected.title}" et je souhaite en discuter avec vous...`}
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-container/30 focus:border-primary-container outline-none resize-none text-sm leading-relaxed"
                    />
                    <p className="text-xs text-slate-400 mt-1">Le client pourra vous répondre dans sa messagerie.</p>
                  </div>
                  <div className="flex gap-3">
                    <button onClick={closeMsgModal} className="flex-1 py-3 border border-slate-200 rounded-xl font-semibold text-slate-600 hover:bg-slate-50 text-sm">
                      Annuler
                    </button>
                    <button
                      onClick={handleSendMessage}
                      disabled={!msgText.trim() || sendingMsg}
                      className="flex-1 py-3 bg-primary-container text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-50 text-sm flex items-center justify-center gap-2"
                    >
                      {sendingMsg ? (
                        <><span className="material-symbols-outlined text-sm animate-spin">sync</span> Envoi...</>
                      ) : (
                        <><span className="material-symbols-outlined text-sm">send</span> Envoyer</>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
