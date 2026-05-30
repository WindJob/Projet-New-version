'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import MENWorkLogo from '@/components/MENWorkLogo';
import { chatbotAPI } from '@/services/api';

const SUGGESTIONS_DEFAULT = [
  'Comment trouver un bon prestataire ?',
  'Quels services sont disponibles sur MENWORK ?',
  'Comment fonctionne le paiement ?',
  'Comment devenir prestataire certifié ?',
];

export default function ChatbotPage() {
  const { user }  = useSelector(s => s.auth);
  const [messages, setMessages] = useState([{ role: 'bot', content: 'Bonjour ! Je suis l\'assistant IA de MENWORK. Comment puis-je vous aider ?' }]);
  const [input,    setInput]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [convId,   setConvId]   = useState(null);
  const [suggestions, setSuggestions] = useState(SUGGESTIONS_DEFAULT);
  const bottomRef = useRef(null);

  useEffect(() => {
    chatbotAPI.getSuggestions().then(r => setSuggestions(r.data?.suggestions || SUGGESTIONS_DEFAULT)).catch(() => {});
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (text) => {
    if (!text.trim() || loading) return;
    const userMsg = { role: 'user', content: text };
    setMessages(p => [...p, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const res = await chatbotAPI.sendMessage(user?.id || 'anonymous', text, convId);
      const data = res.data;
      if (data.conversation_id) setConvId(data.conversation_id);
      setMessages(p => [...p, { role: 'bot', content: data.response || data.message || 'Désolé, je n\'ai pas pu traiter votre demande.' }]);
    } catch {
      setMessages(p => [...p, { role: 'bot', content: 'Désolé, je rencontre des difficultés techniques. Veuillez réessayer.' }]);
    } finally {
      setLoading(false);
    }
  };

  const clear = async () => {
    if (convId) await chatbotAPI.clearConversation(convId).catch(() => {});
    setMessages([{ role: 'bot', content: 'Conversation réinitialisée. Comment puis-je vous aider ?' }]);
    setConvId(null);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-sidebar px-6 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <MENWorkLogo variant="light" size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/20 border border-secondary/30">
            <div className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
            <span className="text-secondary text-xs font-bold">Assistant IA</span>
          </div>
          <button onClick={clear} className="p-2 text-slate-400 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-base">refresh</span>
          </button>
          {user ? (
            <Link href={user.role === 'admin' ? '/admin/dashboard' : user.role === 'provider' ? '/provider/dashboard' : '/client/dashboard'}
              className="px-4 py-2 bg-white/10 text-white rounded-xl text-sm font-semibold hover:bg-white/20 transition-colors">
              Tableau de bord
            </Link>
          ) : (
            <Link href="/login" className="px-4 py-2 bg-teal text-white rounded-xl text-sm font-semibold hover:bg-teal-dark transition-colors">
              Connexion
            </Link>
          )}
        </div>
      </header>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 max-w-3xl mx-auto w-full custom-scrollbar">
        {/* Suggestions */}
        {messages.length <= 1 && (
          <div className="mb-6">
            <p className="text-xs text-on-surface-variant font-semibold uppercase tracking-wide mb-3">Questions fréquentes</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => send(s)}
                  className="px-4 py-2 bg-white border border-outline rounded-full text-sm text-on-surface hover:border-teal hover:text-teal transition-colors">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'bot' && (
                <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shrink-0 mr-3">
                  <span className="material-symbols-outlined text-white text-sm fill-icon">smart_toy</span>
                </div>
              )}
              <div className={`max-w-lg px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-primary text-white rounded-br-none'
                  : 'bg-white border border-outline text-on-surface rounded-bl-none shadow-card'
              }`}>
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shrink-0 mr-3">
                <span className="material-symbols-outlined text-white text-sm fill-icon">smart_toy</span>
              </div>
              <div className="px-4 py-3 bg-white border border-outline rounded-2xl rounded-bl-none shadow-card">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-on-surface-variant animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-on-surface-variant animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-on-surface-variant animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-outline bg-white px-4 py-4">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-3">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Posez votre question…"
              disabled={loading}
              className="flex-1 px-5 py-3.5 bg-background border border-outline rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
            <button type="submit" disabled={!input.trim() || loading}
              className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center hover:bg-primary-light transition-colors disabled:opacity-50">
              <span className="material-symbols-outlined text-base">send</span>
            </button>
          </form>
          <p className="text-center text-xs text-on-surface-variant mt-3">
            Assistant IA MENWORK · Les réponses sont générées automatiquement
          </p>
        </div>
      </div>
    </div>
  );
}
