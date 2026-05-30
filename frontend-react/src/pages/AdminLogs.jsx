import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import clsx from 'clsx';
import { adminAPI } from '../services/api';

const STATUS_CFG = {
  success: { label: 'Succès',        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: 'check_circle', row: '',              leftBorder: 'border-l-emerald-400' },
  warning: { label: 'Avertissement', cls: 'bg-amber-50 text-amber-600 border-amber-200',       icon: 'warning',      row: 'bg-amber-50/30',leftBorder: 'border-l-amber-400'   },
  error:   { label: 'Erreur',        cls: 'bg-red-50 text-red-600 border-red-200',             icon: 'error',        row: 'bg-red-50/30',  leftBorder: 'border-l-red-400'     },
};

const SECTOR_CFG = {
  'Modération':   { cls: 'bg-red-50 text-red-600',        icon: 'gavel'         },
  'Paiements':    { cls: 'bg-emerald-50 text-emerald-700', icon: 'payments'      },
  'Auth':         { cls: 'bg-amber-50 text-amber-700',     icon: 'lock'          },
  'Catalogue':    { cls: 'bg-blue-50 text-blue-700',       icon: 'category'      },
  'Sécurité':     { cls: 'bg-violet-50 text-violet-700',   icon: 'security'      },
  'Vérification': { cls: 'bg-teal-50 text-teal-700',       icon: 'verified_user' },
};

export default function AdminLogs() {
  const [logs,      setLogs]     = useState([]);
  const [total,     setTotal]    = useState(0);
  const [loading,   setLoading]  = useState(true);
  const [loadError, setLoadError]= useState(null);
  const [filter,    setFilter]   = useState('all');
  const [search,    setSearch]   = useState('');
  const [expanded,  setExpanded] = useState(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = { limit: 200 };
      if (filter !== 'all') params.status = filter;
      if (search) params.search = search;
      const res = await adminAPI.getLogs(params);
      const data = res.data;
      const list = (data.logs || data || []).map((l) => ({
        ...l,
        user: l.user_email || l.user || 'system',
        ip:   l.ip_address  || l.ip  || '',
      }));
      setLogs(list);
      setTotal(data.total || list.length);
    } catch (e) {
      setLoadError('Impossible de charger les logs. Vérifiez la connexion.');
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const t = setTimeout(fetchLogs, 300);
    return () => clearTimeout(t);
  }, [fetchLogs]);

  const filtered = logs; // already filtered server-side

  const stats = {
    total:    total,
    errors:   logs.filter((l) => l.status === 'error').length,
    warnings: logs.filter((l) => l.status === 'warning').length,
    success:  logs.filter((l) => l.status === 'success').length,
  };

  const exportCSV = () => {
    const headers = ['ID', 'Horodatage', 'Admin', 'Action', 'Cible', 'IP', 'Secteur', 'Statut'];
    const rows = filtered.map((l) =>
      [l.id, l.timestamp, l.user, l.action, l.target, l.ip, l.sector, l.status].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `logs-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const filterCounts = {
    all:     total,
    error:   stats.errors,
    warning: stats.warnings,
    success: stats.success,
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="ml-60 flex-1 p-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-900 leading-none">Logs de Sécurité & Audit</h1>
            <p className="text-slate-500 mt-1.5 text-sm">Historique des actions administratives et événements de sécurité.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3.5 py-2 bg-emerald-50 border border-emerald-200 rounded-full">
              <span className={`w-2 h-2 rounded-full ${loading ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500 animate-pulse'}`} />
              <span className="text-xs font-semibold text-emerald-700">{loading ? 'Chargement…' : 'Surveillance active'}</span>
            </div>
            <button onClick={fetchLogs}
              className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
              <span className={`material-symbols-outlined text-[16px] ${loading ? 'animate-spin' : ''}`}>refresh</span>
            </button>
            <button onClick={exportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
              <span className="material-symbols-outlined text-[16px]">download</span>
              Exporter
            </button>
          </div>
        </div>

        {/* Error banner */}
        {loadError && (
          <div className="mb-6 flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm">
            <span className="material-symbols-outlined text-[18px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
            {loadError}
            <button onClick={fetchLogs} className="ml-auto text-red-600 font-semibold hover:underline text-xs">Réessayer</button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total événements', sub: 'Tous statuts confondus', value: stats.total,    icon: 'receipt_long', color: 'bg-slate-700'   },
            { label: 'Erreurs',          sub: 'Requièrent attention',   value: stats.errors,   icon: 'error',        color: 'bg-red-500'     },
            { label: 'Avertissements',   sub: 'À surveiller',           value: stats.warnings, icon: 'warning',      color: 'bg-amber-500'   },
            { label: 'Succès',           sub: 'Actions normales',       value: stats.success,  icon: 'check_circle', color: 'bg-emerald-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${s.color}`}>
                <span className="material-symbols-outlined text-white text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
              </div>
              <p className="text-2xl font-black text-slate-900 leading-none mb-1">{s.value}</p>
              <p className="text-sm font-semibold text-slate-700 mb-0.5">{s.label}</p>
              <p className="text-xs text-slate-400">{s.sub}</p>
            </div>
          ))}
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="flex-1 flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2.5 shadow-sm">
            <span className="material-symbols-outlined text-slate-400 text-[16px]">search</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par action, utilisateur, IP…"
              className="flex-1 bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none" />
            {search && (
              <button onClick={() => setSearch('')}
                className="text-slate-400 hover:text-slate-600 transition-colors">
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            )}
          </div>
          <div className="flex gap-2">
            {[
              { key: 'all',     label: 'Tous'          },
              { key: 'error',   label: 'Erreurs'       },
              { key: 'warning', label: 'Avertissements'},
              { key: 'success', label: 'Succès'        },
            ].map((f) => (
              <button key={f.key} onClick={() => setFilter(f.key)}
                className={clsx(
                  'flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border transition-colors',
                  filter === f.key ? 'bg-primary text-white border-primary' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                )}>
                {f.label}
                <span className={clsx(
                  'text-[10px] font-bold px-1.5 py-0.5 rounded-full',
                  filter === f.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                )}>{filterCounts[f.key]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Log table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
            <p className="text-xs font-bold text-slate-500">
              {filtered.length} événement{filtered.length !== 1 ? 's' : ''}
            </p>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="w-10 px-3 py-3.5" />
                {['Horodatage', 'Admin', 'Action', 'Cible', 'Adresse IP', 'Secteur', 'Statut'].map((h) => (
                  <th key={h} className="text-left px-4 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((log) => {
                const st = STATUS_CFG[log.status] || STATUS_CFG.success;
                const sc = SECTOR_CFG[log.sector] || { cls: 'bg-slate-100 text-slate-600', icon: 'circle' };
                const isExpanded = expanded === log.id;
                return (
                  <React.Fragment key={log.id}>
                    <tr
                      onClick={() => setExpanded(isExpanded ? null : log.id)}
                      className={clsx(
                        'cursor-pointer hover:bg-slate-50/80 transition-colors border-l-[3px]',
                        st.leftBorder,
                        st.row
                      )}>
                      <td className="px-3 py-3.5 text-center">
                        <span className={clsx(
                          'material-symbols-outlined text-[16px] text-slate-400 transition-transform duration-200',
                          isExpanded ? 'rotate-90' : ''
                        )}>chevron_right</span>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-mono text-slate-500 whitespace-nowrap">{log.timestamp}</td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-slate-700">{log.user}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <code className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg font-mono font-bold">{log.action}</code>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 max-w-[160px] truncate">{log.target}</td>
                      <td className="px-4 py-3.5 text-xs font-mono text-slate-400">{log.ip}</td>
                      <td className="px-4 py-3.5">
                        <span className={clsx('inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full', sc.cls)}>
                          <span className="material-symbols-outlined text-[11px]">{sc.icon}</span>
                          {log.sector}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${st.cls}`}>
                          <span className="material-symbols-outlined text-[11px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}>{st.icon}</span>
                          {st.label}
                        </span>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className={clsx('border-l-[3px]', st.leftBorder)}>
                        <td colSpan={8} className="px-5 py-4 bg-slate-50/60">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {[
                              { label: 'Horodatage complet', value: log.timestamp },
                              { label: 'Utilisateur',         value: log.user      },
                              { label: 'Adresse IP',          value: log.ip        },
                              { label: 'Cible complète',      value: log.target    },
                            ].map((item) => (
                              <div key={item.label} className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm">
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">{item.label}</p>
                                <p className="text-xs font-mono font-semibold text-slate-800 break-all">{item.value}</p>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">
                    <span className="material-symbols-outlined text-3xl block mb-2 text-slate-300">search_off</span>
                    Aucun log trouvé
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
