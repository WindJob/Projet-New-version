import React, { useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import { verificationAPI } from '../services/api';

const SERPAPI_KEY = process.env.REACT_APP_SERPAPI_KEY;

function mapDocument(doc) {
  const uid = String(doc.user_id || doc.id || '').substring(0, 8);
  return {
    id:        String(doc.id),
    user_id:   doc.user_id || doc.id,
    name:      doc.provider_name || doc.full_name || doc.name || `Utilisateur ${uid}…`,
    specialty: doc.specialty || doc.profession || doc.document_type || 'N/A',
    city:      doc.city || doc.location || 'N/A',
    score:     doc.confidence_score ?? doc.score ?? doc.reliability_score ?? 75,
    doc_type:  doc.document_type || doc.doc_type || 'Document',
    submitted: doc.created_at
      ? new Date(doc.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
      : '—',
    status:    doc.status || 'pending',
  };
}

/* ── SerpAPI — Google AI Mode verification search ────────────────── */
async function searchProviderOnline(doc) {
  const query = `"${doc.name}" ${doc.specialty} professionnel ${doc.city}`;
  const params = new URLSearchParams({
    engine:  'google_ai_mode',
    q:       query,
    api_key: SERPAPI_KEY,
    hl:      'fr',
  });
  const target = `https://serpapi.com/search.json?${params}`;
  // Route via CORS proxy — SerpAPI ne supporte pas les appels directs depuis le navigateur
  const res = await fetch(`https://corsproxy.io/?${encodeURIComponent(target)}`);
  if (!res.ok) throw new Error(`SerpAPI ${res.status}`);
  return res.json();
}

function parseVerificationResult(data, doc) {
  const result = { found: false, overview: null, knowledge: null, organic: [], confidence: 0 };

  if (data.ai_overview?.text_blocks?.length > 0) {
    const texts = data.ai_overview.text_blocks
      .filter((b) => b.type === 'paragraph' || !b.type)
      .map((b) => b.snippet || b.text || '')
      .filter(Boolean);
    if (texts.length > 0) {
      result.overview = texts.slice(0, 3).join('\n\n');
      result.found = true;
      result.confidence += 35;
    }
  }

  if (data.knowledge_graph?.title) {
    result.knowledge = {
      title:       data.knowledge_graph.title,
      type:        data.knowledge_graph.type,
      description: data.knowledge_graph.description,
    };
    result.found = true;
    result.confidence += 40;
  }

  if (data.organic_results?.length > 0) {
    result.organic = data.organic_results.slice(0, 4).map((r) => ({
      title:          r.title,
      link:           r.link,
      snippet:        r.snippet,
      displayed_link: r.displayed_link,
    }));
    const nameParts = doc.name.toLowerCase().split(' ');
    const relevant  = result.organic.filter((r) =>
      nameParts.some((p) => r.title?.toLowerCase().includes(p)) ||
      r.snippet?.toLowerCase().includes(doc.specialty.toLowerCase().split(' ')[0])
    );
    if (relevant.length > 0) { result.found = true; result.confidence += Math.min(20 * relevant.length, 40); }
    else if (result.organic.length > 0) result.confidence += 5;
  }

  result.confidence = Math.min(result.confidence, 100);
  return result;
}

/* ── Helpers ─────────────────────────────────────────────────────── */
const scoreColor = (s) => s >= 80 ? 'text-emerald-600' : s >= 60 ? 'text-amber-600' : 'text-red-600';
const scoreBg    = (s) => s >= 80 ? 'bg-emerald-500'   : s >= 60 ? 'bg-amber-500'   : 'bg-red-500';
const confLabel  = (c) =>
  c >= 60 ? { label: 'Présence confirmée', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' } :
  c >= 20 ? { label: 'Présence partielle',  cls: 'bg-amber-50 text-amber-700 border-amber-200'     } :
            { label: 'Non trouvé en ligne', cls: 'bg-slate-100 text-slate-600 border-slate-200'    };

/* ══════════════════════════════════════════════════════════════════
   Component
══════════════════════════════════════════════════════════════════ */
export default function AdminValidation() {
  const [queue,      setQueue]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [selected,   setSelected]   = useState(null);
  const [processing, setProcessing] = useState(null);

  useEffect(() => {
    verificationAPI.getDocuments()
      .then((r) => {
        const raw = Array.isArray(r.data) ? r.data : (r.data?.items || r.data?.documents || []);
        setQueue(raw.map(mapDocument));
      })
      .catch(() => setQueue([]))
      .finally(() => setLoading(false));
  }, []);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult,  setAiResult]  = useState(null);
  const cacheRef = useRef({});

  /* ── Auto-run AI analysis on selection ── */
  const runAnalysis = useCallback(async (doc) => {
    if (!doc) return;
    if (!SERPAPI_KEY) {
      setAiResult({ error: true, type: 'no_key' });
      return;
    }
    if (cacheRef.current[doc.id]) { setAiResult(cacheRef.current[doc.id]); return; }
    setAiLoading(true);
    setAiResult(null);
    try {
      const data   = await searchProviderOnline(doc);
      const result = parseVerificationResult(data, doc);
      cacheRef.current[doc.id] = result;
      setAiResult(result);
    } catch {
      const err = { error: true, type: 'network' };
      cacheRef.current[doc.id] = err;
      setAiResult(err);
    } finally {
      setAiLoading(false);
    }
  }, []);

  useEffect(() => { runAnalysis(selected); }, [selected?.id, runAnalysis]);

  /* ── Actions ── */
  const handleAction = async (docId, action) => {
    setProcessing(docId);
    try {
      if (action === 'approve') await verificationAPI.verifyDocument(docId).catch(() => {});
      setQueue((prev) => prev.map((d) =>
        d.id === docId
          ? { ...d, status: action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'review' }
          : d
      ));
      if (selected?.id === docId) {
        setSelected((d) => ({ ...d, status: action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'review' }));
      }
    } finally {
      setProcessing(null);
    }
  };

  const pending   = queue.filter((d) => d.status === 'pending' || d.status === 'review');
  const processed = queue.filter((d) => d.status === 'approved' || d.status === 'rejected');

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="ml-60 flex-1 p-8">

        <div className="mb-8">
          <h1 className="font-display text-3xl font-black text-slate-900 leading-none">Validation des Comptes</h1>
          <p className="text-slate-500 mt-2 text-sm">Examinez les documents soumis. L'IA vérifie automatiquement la présence professionnelle en ligne.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[
            { label: 'En attente',  value: pending.length,                                                    color: 'border-l-4 border-l-amber-500'   },
            { label: 'Approuvés',   value: queue.filter((d) => d.status === 'approved').length,               color: 'border-l-4 border-l-emerald-500' },
            { label: 'Refusés',     value: queue.filter((d) => d.status === 'rejected').length,               color: 'border-l-4 border-l-red-500'     },
            { label: 'Score moyen', value: queue.length > 0 ? `${Math.round(queue.reduce((a, b) => a + b.score, 0) / queue.length)}%` : '—', color: '' },
          ].map((s) => (
            <div key={s.label} className={`bg-white border border-slate-200 rounded-xl p-5 shadow-sm ${s.color}`}>
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">{s.label}</p>
              <p className="text-3xl font-black text-slate-900">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

          {/* ── Queue list ── */}
          <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 text-sm">
                {loading ? 'Chargement…' : `File d'attente (${pending.length})`}
              </h2>
              {!loading && processed.length > 0 && (
                <span className="text-[10px] text-slate-400">{processed.length} traité{processed.length > 1 ? 's' : ''}</span>
              )}
            </div>
            {loading ? (
              <ul className="divide-y divide-slate-50">
                {[...Array(4)].map((_, i) => (
                  <li key={i} className="px-5 py-4 animate-pulse flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-200 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 bg-slate-200 rounded w-1/2" />
                      <div className="h-3 bg-slate-100 rounded w-3/4" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <ul className="divide-y divide-slate-50">
                  {pending.map((doc) => (
                    <li key={doc.id} onClick={() => setSelected(doc)}
                      className={`px-5 py-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                        selected?.id === doc.id ? 'bg-emerald-50/50 border-r-2 border-r-emerald-500' : ''
                      }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm shrink-0">
                            {doc.name[0]}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 text-sm truncate">{doc.name}</p>
                            <p className="text-xs text-slate-400 truncate">{doc.specialty} · {doc.city}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <p className={`text-sm font-black ${scoreColor(doc.score)}`}>{doc.score}%</p>
                          <p className="text-[9px] text-slate-400">fiabilité</p>
                        </div>
                      </div>
                      {doc.status === 'review' && (
                        <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                          <span className="material-symbols-outlined text-[11px]">pending</span>
                          En révision
                        </span>
                      )}
                    </li>
                  ))}
                  {pending.length === 0 && (
                    <li className="px-5 py-10 text-center">
                      <span className="material-symbols-outlined text-4xl block mb-2 text-emerald-300"
                        style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      <p className="text-slate-400 text-sm">Aucun document en attente</p>
                    </li>
                  )}
                </ul>

                {processed.length > 0 && (
                  <>
                    <div className="px-5 py-2 bg-slate-50 border-t border-slate-100">
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Traités</p>
                    </div>
                    <ul className="divide-y divide-slate-50">
                      {processed.map((doc) => (
                        <li key={doc.id} onClick={() => setSelected(doc)}
                          className="px-5 py-3 cursor-pointer hover:bg-slate-50 opacity-60 transition-all">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-sm">
                                {doc.name[0]}
                              </div>
                              <div>
                                <p className="font-medium text-slate-700 text-sm">{doc.name}</p>
                                <p className="text-xs text-slate-400">{doc.specialty}</p>
                              </div>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              doc.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                            }`}>
                              {doc.status === 'approved' ? 'Approuvé' : 'Refusé'}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
          </div>

          {/* ── Document inspector ── */}
          <div className="xl:col-span-3">
            {selected ? (
              <div className="space-y-4">

                {/* Profile header */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
                  <div className="flex items-start justify-between mb-5">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-black text-xl">
                        {selected.name[0]}
                      </div>
                      <div>
                        <h2 className="font-bold text-slate-900 text-lg leading-tight">{selected.name}</h2>
                        <p className="text-sm text-slate-500">{selected.specialty} · {selected.city}</p>
                        <p className="text-xs text-slate-400 mt-0.5">Réf. #{selected.user_id} · Soumis le {selected.submitted}</p>
                      </div>
                    </div>
                    <span className={`text-xs font-bold px-3 py-1.5 rounded-full border ${
                      selected.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      selected.status === 'rejected' ? 'bg-red-50 text-red-600 border-red-200'           :
                      selected.status === 'review'   ? 'bg-amber-50 text-amber-600 border-amber-200'     :
                      'bg-slate-50 text-slate-600 border-slate-200'
                    }`}>
                      {selected.status === 'approved' ? '✓ Approuvé' :
                       selected.status === 'rejected' ? '✗ Refusé'   :
                       selected.status === 'review'   ? '⏳ En révision' : '⏳ En attente'}
                    </span>
                  </div>

                  {/* Score bar */}
                  <div className="bg-slate-50 rounded-xl p-4 mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Score de fiabilité des documents</p>
                      <p className={`text-2xl font-black ${scoreColor(selected.score)}`}>{selected.score}%</p>
                    </div>
                    <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${scoreBg(selected.score)}`} style={{ width: `${selected.score}%` }} />
                    </div>
                    <p className="text-xs text-slate-400 mt-2">
                      {selected.score >= 80 ? '✓ Score élevé — Validation recommandée' :
                       selected.score >= 60 ? '⚠ Score moyen — Vérification supplémentaire conseillée' :
                       '✗ Score faible — Documents insuffisants'}
                    </p>
                  </div>

                  {/* Info grid */}
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Documents soumis',  value: selected.doc_type  },
                      { label: 'Date soumission',    value: selected.submitted },
                      { label: 'Ville',              value: selected.city      },
                      { label: 'Réf. utilisateur',   value: `#${selected.user_id}` },
                    ].map((item) => (
                      <div key={item.label} className="bg-slate-50 p-3 rounded-lg">
                        <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">{item.label}</p>
                        <p className="text-sm font-semibold text-slate-800">{item.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Document placeholders */}
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    {["Pièce d'identité", 'Diplôme / Certif.'].map((doc) => (
                      <div key={doc} className="border-2 border-dashed border-slate-200 rounded-xl p-5 flex flex-col items-center justify-center gap-2">
                        <span className="material-symbols-outlined text-slate-300 text-3xl">description</span>
                        <p className="text-xs text-slate-400 text-center font-medium">{doc}</p>
                        <button className="text-xs text-emerald-600 font-bold hover:underline">Voir le document</button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ── AI Verification Panel ── */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-violet-100 flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-violet-600 text-[15px]"
                          style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 leading-none">Analyse IA — Vérification en ligne</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Google AI Mode · Présence professionnelle</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {!aiLoading && aiResult && !aiResult.error && (() => {
                        const conf = confLabel(aiResult.confidence);
                        return <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${conf.cls}`}>{conf.label}</span>;
                      })()}
                      {aiLoading && (
                        <span className="text-[10px] text-slate-400 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[13px] text-violet-500 animate-spin">progress_activity</span>
                          Analyse en cours…
                        </span>
                      )}
                      {!aiLoading && aiResult && (
                        <button
                          onClick={() => { delete cacheRef.current[selected.id]; runAnalysis(selected); }}
                          className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Relancer l'analyse"
                        >
                          <span className="material-symbols-outlined text-[14px]">refresh</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-5">
                    {aiLoading ? (
                      <div className="space-y-3">
                        {[100, 75, 55].map((w, i) => (
                          <div key={i} className="h-3 bg-slate-100 rounded-full animate-pulse" style={{ width: `${w}%` }} />
                        ))}
                        <p className="text-xs text-slate-400 mt-3">
                          Recherche <span className="font-semibold text-slate-600">"{selected.name}"</span> — {selected.specialty} — {selected.city}…
                        </p>
                      </div>
                    ) : aiResult?.error ? (
                      <div>
                        {aiResult.type === 'no_key' ? (
                          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                            <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[14px]">key</span>
                              Configuration requise
                            </p>
                            <p className="text-xs text-amber-700 leading-relaxed">
                              Clé SerpAPI non configurée. Ajoutez{' '}
                              <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px]">REACT_APP_SERPAPI_KEY</code>
                              {' '}dans votre fichier{' '}
                              <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px]">.env</code>
                              {' '}puis redémarrez le serveur de développement.
                            </p>
                          </div>
                        ) : (
                          <div className="flex items-start gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                            <span className="material-symbols-outlined text-slate-400 text-[18px] mt-0.5 shrink-0">wifi_off</span>
                            <div>
                              <p className="text-xs font-semibold text-slate-700 mb-1">Service temporairement indisponible</p>
                              <p className="text-xs text-slate-500 leading-relaxed">Impossible de joindre SerpAPI. Vérifiez votre connexion ou la validité de la clé API.</p>
                              <button onClick={() => { delete cacheRef.current[selected.id]; runAnalysis(selected); }}
                                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:underline">
                                <span className="material-symbols-outlined text-[12px]">refresh</span>Réessayer
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : aiResult ? (
                      <div className="space-y-4">

                        {/* Confidence bar */}
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <p className="text-xs font-semibold text-slate-600">Indice de présence en ligne</p>
                            <p className={`text-sm font-black ${
                              aiResult.confidence >= 60 ? 'text-emerald-600' :
                              aiResult.confidence >= 20 ? 'text-amber-600'   : 'text-slate-400'
                            }`}>{aiResult.confidence}%</p>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all duration-700 ${
                              aiResult.confidence >= 60 ? 'bg-emerald-500' :
                              aiResult.confidence >= 20 ? 'bg-amber-500'   : 'bg-slate-300'
                            }`} style={{ width: `${aiResult.confidence}%` }} />
                          </div>
                        </div>

                        {/* AI overview */}
                        {aiResult.overview && (
                          <div className="bg-violet-50 border border-violet-100 rounded-xl p-4">
                            <p className="text-[10px] font-bold text-violet-600 uppercase tracking-wider mb-2 flex items-center gap-1">
                              <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                              Vue d'ensemble Google AI
                            </p>
                            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">{aiResult.overview}</p>
                          </div>
                        )}

                        {/* Knowledge graph */}
                        {aiResult.knowledge && (
                          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-2">Fiche de connaissance</p>
                            <p className="text-sm font-bold text-slate-900">{aiResult.knowledge.title}</p>
                            {aiResult.knowledge.type && <p className="text-xs text-slate-500 mt-0.5">{aiResult.knowledge.type}</p>}
                            {aiResult.knowledge.description && <p className="text-xs text-slate-600 mt-2 leading-relaxed">{aiResult.knowledge.description}</p>}
                          </div>
                        )}

                        {/* Organic results */}
                        {aiResult.organic.length > 0 && (
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                              Résultats web ({aiResult.organic.length})
                            </p>
                            <div className="space-y-2">
                              {aiResult.organic.map((r, i) => (
                                <a key={i} href={r.link} target="_blank" rel="noopener noreferrer"
                                  className="block bg-slate-50 border border-slate-200 rounded-xl p-3 hover:border-emerald-300 hover:bg-emerald-50/40 transition-colors group">
                                  <p className="text-xs font-semibold text-slate-800 group-hover:text-emerald-700 truncate">{r.title}</p>
                                  <p className="text-[10px] text-emerald-600 truncate mt-0.5">{r.displayed_link || r.link}</p>
                                  {r.snippet && <p className="text-[10px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">{r.snippet}</p>}
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Not found warning */}
                        {!aiResult.found && (
                          <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-100 rounded-xl">
                            <span className="material-symbols-outlined text-amber-500 text-[20px] mt-0.5 shrink-0">warning</span>
                            <div>
                              <p className="text-xs font-semibold text-amber-800 mb-1">Aucune présence en ligne détectée</p>
                              <p className="text-xs text-amber-700 leading-relaxed">
                                Aucune trace professionnelle trouvée pour <strong>{selected.name}</strong> ({selected.specialty}, {selected.city}).
                                Ce peut être un profil légitime peu présent sur internet. Vérification manuelle des documents recommandée.
                              </p>
                            </div>
                          </div>
                        )}

                        {/* AI Recommendation */}
                        <div className={`p-4 rounded-xl border ${
                          selected.score >= 80 && aiResult.confidence >= 40 ? 'bg-emerald-50 border-emerald-200' :
                          selected.score >= 60 || aiResult.confidence >= 20  ? 'bg-amber-50 border-amber-200'   :
                          'bg-red-50 border-red-200'
                        }`}>
                          <p className="text-[10px] font-bold uppercase tracking-wider mb-1 text-slate-500">Recommandation IA</p>
                          <p className={`text-xs font-semibold leading-relaxed ${
                            selected.score >= 80 && aiResult.confidence >= 40 ? 'text-emerald-700' :
                            selected.score >= 60 || aiResult.confidence >= 20  ? 'text-amber-700'  : 'text-red-700'
                          }`}>
                            {selected.score >= 80 && aiResult.confidence >= 40
                              ? '✓ Profil cohérent — Score élevé et présence en ligne confirmée. Validation recommandée.'
                              : selected.score >= 80 && aiResult.confidence < 20
                                ? '⚠ Score élevé mais aucune présence en ligne détectée. Vérification manuelle des documents conseillée.'
                                : selected.score >= 60 && aiResult.confidence >= 20
                                  ? '⚠ Score correct mais présence en ligne limitée. Examinez les documents avec attention avant de valider.'
                                  : '✗ Score faible et/ou absence de présence en ligne. Demandez des documents complémentaires.'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-3 py-5 text-center">
                        <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center">
                          <span className="material-symbols-outlined text-violet-600 text-[20px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-700 mb-0.5">Vérification en ligne</p>
                          <p className="text-xs text-slate-400">Analyse de présence professionnelle via Google AI</p>
                        </div>
                        <button onClick={() => runAnalysis(selected)}
                          className="px-5 py-2 bg-violet-600 text-white text-sm font-bold rounded-xl hover:bg-violet-700 transition-colors">
                          Lancer l'analyse
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── Action buttons ── */}
                {(selected.status === 'pending' || selected.status === 'review') && (
                  <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Décision</p>
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleAction(selected.id, 'reject')}
                        disabled={!!processing}
                        className="flex-1 py-3 border-2 border-red-200 text-red-600 rounded-xl font-bold hover:bg-red-50 transition-colors disabled:opacity-60 text-sm"
                      >
                        <span className="material-symbols-outlined text-sm align-text-bottom mr-1">cancel</span>
                        Refuser
                      </button>
                      <button
                        onClick={() => handleAction(selected.id, 'clarify')}
                        disabled={!!processing}
                        className="flex-1 py-3 border-2 border-amber-200 text-amber-600 rounded-xl font-bold hover:bg-amber-50 transition-colors disabled:opacity-60 text-sm"
                      >
                        <span className="material-symbols-outlined text-sm align-text-bottom mr-1">help</span>
                        Demander précisions
                      </button>
                      <button
                        onClick={() => handleAction(selected.id, 'approve')}
                        disabled={!!processing}
                        className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 disabled:opacity-60 transition-colors text-sm"
                      >
                        {processing === selected.id
                          ? <span className="material-symbols-outlined text-sm align-text-bottom animate-spin mr-1">progress_activity</span>
                          : <span className="material-symbols-outlined text-sm align-text-bottom mr-1">verified</span>
                        }
                        {processing === selected.id ? 'Validation…' : 'Valider'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white border border-dashed border-slate-200 rounded-xl p-20 text-center">
                <span className="material-symbols-outlined text-5xl text-slate-200"
                  style={{ fontVariationSettings: "'FILL' 1" }}>manage_search</span>
                <p className="text-slate-500 text-sm mt-3 font-medium">Sélectionnez un compte pour l'analyser</p>
                <p className="text-slate-400 text-xs mt-1">L'IA vérifiera automatiquement la présence professionnelle en ligne</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
