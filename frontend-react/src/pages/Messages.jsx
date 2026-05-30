import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { messageAPI } from '../services/api';

// ── helpers ──────────────────────────────────────────────────────────────────

const GRADIENT_PAIRS = [
  'from-primary to-primary-light',
  'from-blue-500 to-blue-700',
  'from-emerald-500 to-teal-700',
  'from-amber-400 to-orange-600',
  'from-rose-500 to-pink-700',
  'from-cyan-500 to-blue-700',
  'from-orange-400 to-red-600',
  'from-primary-light to-primary',
];

function avatarGradient(id) {
  let h = 0;
  const s = String(id);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0xffff;
  return GRADIENT_PAIRS[h % GRADIENT_PAIRS.length];
}

function initials(str) {
  if (!str) return '?';
  return String(str).split(/[\s_-]+/).map((w) => w[0]).join('').toUpperCase().slice(0, 2);
}

function otherId(conv, myId) {
  return String(conv.participant1_id) === String(myId)
    ? String(conv.participant2_id)
    : String(conv.participant1_id);
}

function timeLabel(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  const diff = Date.now() - d;
  if (diff < 60000)     return "À l'instant";
  if (diff < 3600000)   return `${Math.floor(diff / 60000)} min`;
  if (diff < 86400000)  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (diff < 604800000) return d.toLocaleDateString('fr-FR', { weekday: 'short' });
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function dayLabel(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString())     return "Aujourd'hui";
  if (d.toDateString() === yesterday.toDateString()) return 'Hier';
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function groupByDay(messages) {
  const groups = [];
  let lastDay = null;
  for (const msg of messages) {
    const day = msg.created_at ? new Date(msg.created_at).toDateString() : 'unknown';
    if (day !== lastDay) {
      groups.push({ type: 'separator', day, label: dayLabel(msg.created_at) });
      lastDay = day;
    }
    groups.push({ type: 'message', ...msg });
  }
  return groups;
}

// ── component ─────────────────────────────────────────────────────────────────

export default function Messages() {
  const { user } = useSelector((s) => s.auth);
  const location = useLocation();

  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv]       = useState(null);
  const [messages, setMessages]           = useState([]);
  const [newMsg, setNewMsg]               = useState('');
  const [search, setSearch]               = useState('');
  const [filter, setFilter]               = useState('all');
  const [loading, setLoading]             = useState(true);
  const [sending, setSending]             = useState(false);

  const [leftWidth, setLeftWidth]   = useState(320);
  const [isDragging, setIsDragging] = useState(false);
  const bodyRef        = useRef(null);
  const messagesEndRef = useRef(null);
  const inputRef       = useRef(null);
  const pollRef        = useRef(null);

  // ── resize ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    const onMove = (e) => {
      if (!isDragging || !bodyRef.current) return;
      const rect = bodyRef.current.getBoundingClientRect();
      setLeftWidth(Math.min(Math.max(e.clientX - rect.left, 260), 520));
    };
    const onUp = () => setIsDragging(false);
    if (isDragging) {
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
      document.body.style.cursor     = 'col-resize';
      document.body.style.userSelect = 'none';
    }
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.body.style.cursor     = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging]);

  // ── data ────────────────────────────────────────────────────────────────────

  const loadConversations = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res   = await messageAPI.getConversations(user.id);
      const convs = res.data || [];
      setConversations(convs);
      if (location.state?.convId) {
        const target = convs.find((c) => String(c.id) === String(location.state.convId));
        setActiveConv(target ?? convs[0] ?? null);
      } else {
        setActiveConv((prev) => prev ?? convs[0] ?? null);
      }
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [user?.id, location.state?.convId]);

  useEffect(() => { loadConversations(); }, [user?.id]);

  const loadMessages = useCallback(async () => {
    if (!activeConv?.id) return;
    try {
      const res = await messageAPI.getMessages(activeConv.id);
      setMessages(res.data || []);
    } catch { /* silent */ }
  }, [activeConv?.id]);

  useEffect(() => {
    loadMessages();
    clearInterval(pollRef.current);
    if (activeConv?.id) pollRef.current = setInterval(loadMessages, 5000);
    return () => clearInterval(pollRef.current);
  }, [activeConv?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── actions ──────────────────────────────────────────────────────────────────

  const handleSelectConv = (conv) => {
    setActiveConv(conv);
    setMessages([]);
    if (user?.id) messageAPI.markAsRead(conv.id, user.id).catch(() => {});
    inputRef.current?.focus();
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!newMsg.trim() || !activeConv || sending) return;
    setSending(true);
    const text = newMsg.trim();
    setNewMsg('');
    try {
      await messageAPI.sendMessage({
        conversation_id: String(activeConv.id),
        sender_id:       user.id,
        content:         text,
        message_type:    'text',
      });
      await loadMessages();
      await loadConversations();
    } catch {
      setNewMsg(text);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  // ── derived ──────────────────────────────────────────────────────────────────

  const unreadTotal = conversations.reduce((n, c) => n + (c.unread_count || 0), 0);

  const filtered = conversations.filter((c) => {
    const matchSearch = (c.subject || '').toLowerCase().includes(search.toLowerCase()) ||
      otherId(c, user?.id).toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || (filter === 'unread' && (c.unread_count || 0) > 0);
    return matchSearch && matchFilter;
  });

  const grouped = groupByDay(messages);

  // group consecutive messages by same sender for avatar display
  const withGroup = grouped.map((item, i) => {
    if (item.type !== 'message') return item;
    const next = grouped[i + 1];
    const isLast = !next || next.type === 'separator' || String(next.sender_id) !== String(item.sender_id);
    return { ...item, isLastInGroup: isLast };
  });

  if (!user) return null;

  // ── render ───────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />

      <div ref={bodyRef} className="ml-64 flex flex-1 min-h-0 overflow-hidden">

        {/* ── LEFT: conversation list ─────────────────────────────────────── */}
        <aside
          style={{ width: leftWidth, minWidth: 260, maxWidth: 520 }}
          className="shrink-0 flex flex-col overflow-hidden shadow-lg"
        >
          {/* Header */}
          <div className="shrink-0 bg-primary-container px-5 pt-5 pb-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-base" style={{ fontVariationSettings: "'FILL' 1" }}>forum</span>
                </div>
                <div>
                  <h2 className="font-display font-black text-white text-base leading-none">Messagerie</h2>
                  {unreadTotal > 0 && (
                    <p className="text-[10px] text-white/40 mt-0.5">{unreadTotal} non lu{unreadTotal > 1 ? 's' : ''}</p>
                  )}
                </div>
              </div>
              <button className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors group" title="Nouvelle conversation">
                <span className="material-symbols-outlined text-white text-base group-hover:rotate-90 transition-transform duration-200">add</span>
              </button>
            </div>
            {/* Search */}
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-white/40 text-base">search</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-full pl-9 pr-4 py-2 bg-white/10 border border-white/10 rounded-xl text-xs text-white placeholder-white/40 focus:bg-white/15 focus:border-white/20 outline-none transition-all"
              />
            </div>
          </div>

          {/* Filter tabs */}
          <div className="shrink-0 bg-primary-container/90 px-4 pb-3 flex items-center gap-1">
            {[['all', 'Tous'], ['unread', 'Non lus']].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setFilter(val)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  filter === val
                    ? 'bg-secondary text-white shadow-sm'
                    : 'text-white/50 hover:text-white hover:bg-white/10'
                }`}
              >
                {label}
                {val === 'unread' && unreadTotal > 0 && (
                  <span className="ml-1 bg-error text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">{unreadTotal}</span>
                )}
              </button>
            ))}
          </div>

          {/* Conversation list */}
          <div className="flex-1 overflow-y-auto bg-white">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 p-8">
                <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                <p className="text-xs text-slate-400">Chargement...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-4 p-8 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center shadow-inner">
                  <span className="material-symbols-outlined text-3xl text-slate-300">chat_bubble_outline</span>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-500">Aucune conversation</p>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Contactez un client depuis le<br />marché des missions.
                  </p>
                </div>
              </div>
            ) : (
              <div>
                {filtered.map((conv) => {
                  const isActive = activeConv?.id === conv.id;
                  const name     = conv.subject || `Conversation #${String(conv.id).slice(0, 6)}`;
                  const gradient = avatarGradient(conv.id);
                  const unread   = conv.unread_count || 0;
                  return (
                    <button
                      key={conv.id}
                      onClick={() => handleSelectConv(conv)}
                      className={`w-full flex items-start gap-3 px-4 py-3.5 text-left transition-all border-l-[3px] group ${
                        isActive
                          ? 'bg-primary/10 border-l-primary-container'
                          : 'border-l-transparent hover:bg-background'
                      }`}
                    >
                      {/* Avatar */}
                      <div className="relative shrink-0">
                        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-black text-sm shadow-md`}>
                          {initials(name)}
                        </div>
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <h4 className={`text-sm truncate pr-2 ${
                            isActive   ? 'font-black text-primary' :
                            unread > 0 ? 'font-bold text-on-surface' :
                                        'font-semibold text-on-surface-variant'
                          }`}>{name}</h4>
                          <span className="text-[10px] text-slate-400 shrink-0">{timeLabel(conv.last_message_at)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p className={`text-xs truncate ${unread > 0 ? 'text-slate-800 font-medium' : 'text-slate-400'}`}>
                            {conv.last_message || 'Démarrer la conversation...'}
                          </p>
                          {unread > 0 && (
                            <span className="shrink-0 min-w-[18px] h-[18px] px-1 rounded-full bg-primary-container text-white text-[10px] font-black flex items-center justify-center">
                              {unread > 9 ? '9+' : unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* ── Divider ─────────────────────────────────────────────────────── */}
        <div
          onMouseDown={(e) => { e.preventDefault(); setIsDragging(true); }}
          className={`relative w-1.5 shrink-0 flex items-center justify-center cursor-col-resize group transition-colors ${
            isDragging ? 'bg-primary-container/40' : 'bg-outline-variant/30 hover:bg-primary-container/20'
          }`}
        >
          <div className={`flex flex-col gap-[3px] transition-opacity ${isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="block w-[3px] h-[3px] rounded-full bg-primary-container/50" />
            ))}
          </div>
        </div>

        {/* ── RIGHT: chat window ──────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-white">
          {!activeConv ? (
            /* Empty state */
            <div className="flex-1 flex flex-col items-center justify-center gap-6 p-12 bg-background/40">
              <div className="relative">
                <div className="w-28 h-28 rounded-3xl bg-primary/10 flex items-center justify-center shadow-card">
                  <span className="material-symbols-outlined text-6xl text-primary">forum</span>
                </div>
                <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-2xl bg-primary-container flex items-center justify-center shadow-card-lg">
                  <span className="material-symbols-outlined text-white text-xl">bolt</span>
                </div>
              </div>
              <div className="text-center">
                <p className="text-xl font-black text-on-surface">Sélectionnez une conversation</p>
                <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">
                  Choisissez une conversation dans la liste,<br />ou contactez un client depuis le marché des missions.
                </p>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white border border-outline rounded-xl shadow-card">
                <span className="material-symbols-outlined text-secondary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span>
                <span className="text-xs text-on-surface-variant">Tous vos messages sont chiffrés de bout en bout</span>
              </div>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="shrink-0 h-16 bg-white border-b border-slate-100 px-5 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatarGradient(activeConv.id)} flex items-center justify-center text-white font-black text-sm shadow-md`}>
                      {initials(activeConv.subject || String(activeConv.id))}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm leading-tight">
                      {activeConv.subject || `Conversation #${activeConv.id}`}
                    </h3>
                    <p className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                      En ligne
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  {[
                    { icon: 'search',    label: 'Rechercher' },
                    { icon: 'call',      label: 'Appel' },
                    { icon: 'videocam',  label: 'Vidéo' },
                    { icon: 'more_vert', label: 'Plus' },
                  ].map(({ icon, label }) => (
                    <button
                      key={icon}
                      title={label}
                      className="p-2 hover:bg-primary/10 rounded-xl transition-colors text-outline hover:text-primary"
                    >
                      <span className="material-symbols-outlined text-[18px]">{icon}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Messages area */}
              <div
                className="flex-1 overflow-y-auto px-6 py-5 space-y-0.5"
                style={{ background: '#f7f9fb' }}
              >
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-400 py-16">
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                      <span className="material-symbols-outlined text-3xl text-primary">waving_hand</span>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold text-slate-500">Démarrez la conversation</p>
                      <p className="text-xs text-slate-400 mt-1">Envoyez un premier message ci-dessous.</p>
                    </div>
                  </div>
                ) : (
                  withGroup.map((item, i) => {
                    if (item.type === 'separator') {
                      return (
                        <div key={`sep-${i}`} className="flex items-center gap-3 py-4">
                          <div className="flex-1 h-px bg-slate-200" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 py-1 bg-slate-100 rounded-full">{item.label}</span>
                          <div className="flex-1 h-px bg-slate-200" />
                        </div>
                      );
                    }
                    const msg  = item;
                    const isMe = String(msg.sender_id) === String(user.id);
                    return (
                      <div key={msg.id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''} ${msg.isLastInGroup ? 'mb-3' : 'mb-0.5'}`}>
                        {/* Avatar — only on last in group for others */}
                        <div className="w-8 shrink-0 flex items-end">
                          {!isMe && msg.isLastInGroup && (
                            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${avatarGradient(activeConv.id)} flex items-center justify-center text-white text-xs font-bold shadow-sm`}>
                              {initials(activeConv.subject || String(activeConv.id))}
                            </div>
                          )}
                        </div>

                        <div className={`flex flex-col gap-0.5 max-w-[62%] ${isMe ? 'items-end' : 'items-start'}`}>
                          <div className={`px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                            isMe
                              ? `bg-primary-container text-white ${msg.isLastInGroup ? 'rounded-2xl rounded-tr-sm' : 'rounded-2xl'}`
                              : `bg-white border border-outline text-on-surface ${msg.isLastInGroup ? 'rounded-2xl rounded-tl-sm' : 'rounded-2xl'}`
                          }`}>
                            {msg.content}
                          </div>
                          {msg.isLastInGroup && (
                            <div className={`flex items-center gap-1.5 px-1 ${isMe ? 'flex-row-reverse' : ''}`}>
                              <span className="text-[10px] text-slate-400">{timeLabel(msg.created_at)}</span>
                              {isMe && (
                                <span className="material-symbols-outlined text-[12px] text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>done_all</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input bar */}
              <div className="shrink-0 bg-white border-t border-slate-100 px-4 py-3">
                <div className="flex items-end gap-2 bg-background border border-outline rounded-2xl px-3 py-2.5 focus-within:bg-white focus-within:border-primary-container/30 focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                  {/* Attach */}
                  <button className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition-colors shrink-0" title="Joindre un fichier">
                    <span className="material-symbols-outlined text-[18px]">attach_file</span>
                  </button>

                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={newMsg}
                    onChange={(e) => {
                      setNewMsg(e.target.value);
                      e.target.style.height = 'auto';
                      e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Écrire un message..."
                    className="flex-1 bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none resize-none leading-relaxed min-h-[22px]"
                    style={{ maxHeight: 120 }}
                  />

                  {/* Emoji */}
                  <button className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-amber-500 transition-colors shrink-0" title="Émojis">
                    <span className="material-symbols-outlined text-[18px]">emoji_emotions</span>
                  </button>

                  {/* Send */}
                  <button
                    onClick={handleSend}
                    disabled={!newMsg.trim() || sending}
                    className="w-9 h-9 bg-primary-container text-white rounded-xl flex items-center justify-center hover:opacity-90 active:scale-95 transition-all disabled:opacity-30 shrink-0 shadow-md"
                  >
                    <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {sending ? 'hourglass_empty' : 'send'}
                    </span>
                  </button>
                </div>
                <div className="flex items-center justify-between mt-1.5 px-1">
                  <p className="text-[10px] text-on-surface-variant flex items-center gap-1">
                    <span className="material-symbols-outlined text-secondary text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span>
                    Chiffré · Shift+Entrée pour nouvelle ligne
                  </p>
                  {newMsg.length > 0 && <p className="text-[10px] text-slate-400">{newMsg.length} car.</p>}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
