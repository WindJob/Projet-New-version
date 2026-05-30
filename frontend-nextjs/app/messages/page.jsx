'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { messageAPI } from '@/services/api';

export default function MessagesPage() {
  const { user, isAuthenticated } = useSelector(s => s.auth);
  const router = useRouter();
  const [conversations, setConversations] = useState([]);
  const [selected,      setSelected]      = useState(null);
  const [messages,      setMessages]      = useState([]);
  const [text,          setText]          = useState('');
  const [loading,       setLoading]       = useState(true);
  const [sending,       setSending]       = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) { router.replace('/login'); return; }
    if (!user?.id) return;
    messageAPI.getConversations(user.id)
      .then(r => setConversations(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id, isAuthenticated]);

  useEffect(() => {
    if (!selected) return;
    messageAPI.getMessages(selected.id)
      .then(r => setMessages(r.data || []))
      .catch(() => {});
    const interval = setInterval(() => {
      messageAPI.getMessages(selected.id).then(r => setMessages(r.data || [])).catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [selected]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !selected) return;
    setSending(true);
    try {
      await messageAPI.sendMessage({ conversation_id: selected.id, sender_id: user.id, content: text });
      setText('');
      const r = await messageAPI.getMessages(selected.id);
      setMessages(r.data || []);
    } catch {}
    finally { setSending(false); }
  };

  const getOtherParty = (conv) => conv.other_participant_name || conv.other_user || 'Conversation';

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 flex h-screen overflow-hidden">
        {/* Conversations list */}
        <div className="w-80 border-r border-outline bg-white flex flex-col">
          <div className="px-5 py-4 border-b border-outline">
            <h1 className="font-display font-black text-on-surface">Messages</h1>
            <p className="text-xs text-on-surface-variant mt-0.5">{conversations.length} conversation{conversations.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {loading ? (
              <div className="flex justify-center py-10"><div className="w-6 h-6 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
            ) : conversations.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant/20 block mb-3">chat_bubble</span>
                <p className="text-sm text-on-surface-variant">Aucune conversation</p>
              </div>
            ) : (
              conversations.map(conv => (
                <button key={conv.id} onClick={() => setSelected(conv)}
                  className={`w-full flex items-start gap-3 px-5 py-4 border-b border-outline/50 hover:bg-surface-secondary transition-colors text-left ${selected?.id === conv.id ? 'bg-surface-secondary' : ''}`}>
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm shrink-0">
                    {(getOtherParty(conv)[0] || '?').toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">{getOtherParty(conv)}</p>
                    <p className="text-xs text-on-surface-variant truncate mt-0.5">{conv.last_message || 'Aucun message'}</p>
                  </div>
                  {conv.unread_count > 0 && (
                    <span className="w-5 h-5 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {conv.unread_count}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat panel */}
        {selected ? (
          <div className="flex-1 flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 border-b border-outline bg-white flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                {(getOtherParty(selected)[0] || '?').toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-on-surface">{getOtherParty(selected)}</p>
                <p className="text-xs text-secondary">En ligne</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 custom-scrollbar bg-background">
              {messages.map(m => {
                const mine = m.sender_id === user?.id;
                return (
                  <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm ${mine ? 'bg-primary text-white rounded-br-none' : 'bg-white text-on-surface border border-outline rounded-bl-none shadow-card'}`}>
                      <p>{m.content || m.message}</p>
                      <p className={`text-[10px] mt-1 ${mine ? 'text-white/60' : 'text-on-surface-variant'}`}>
                        {m.created_at ? new Date(m.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <form onSubmit={send} className="px-6 py-4 border-t border-outline bg-white flex items-center gap-3">
              <input
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="Écrivez votre message…"
                className="flex-1 px-4 py-3 bg-background border border-outline rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
              <button type="submit" disabled={!text.trim() || sending}
                className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center hover:bg-primary-light transition-colors disabled:opacity-50">
                {sending ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">send</span>}
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-background">
            <div className="text-center">
              <span className="material-symbols-outlined text-6xl text-on-surface-variant/20 block mb-4">chat_bubble</span>
              <p className="text-on-surface-variant font-semibold">Sélectionnez une conversation</p>
              <p className="text-sm text-on-surface-variant/60 mt-1">Choisissez une conversation à gauche pour commencer</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
