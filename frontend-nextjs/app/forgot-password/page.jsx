'use client';
import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import MENWorkLogo from '@/components/MENWorkLogo';

export default function ForgotPasswordPage() {
  const [email, setEmail]   = useState('');
  const [sent,  setSent]    = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setSent(true);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <div className="pt-24 pb-16 px-4">
        <div className="max-w-md mx-auto">
          <div className="flex justify-center mb-8">
            <MENWorkLogo size="lg" />
          </div>

          <div className="bg-white border border-outline rounded-2xl shadow-card-md p-8">
            {sent ? (
              <div className="text-center">
                <div className="w-16 h-16 rounded-2xl bg-secondary/10 flex items-center justify-center mx-auto mb-4">
                  <span className="material-symbols-outlined text-secondary text-3xl fill-icon">mark_email_read</span>
                </div>
                <h1 className="font-display text-xl font-black text-on-surface mb-2">Email envoyé !</h1>
                <p className="text-sm text-on-surface-variant mb-6">
                  Si un compte existe pour <strong>{email}</strong>, vous recevrez un lien de réinitialisation sous peu.
                </p>
                <Link href="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-light transition-colors">
                  <span className="material-symbols-outlined text-base">arrow_back</span>
                  Retour à la connexion
                </Link>
              </div>
            ) : (
              <>
                <h1 className="font-display text-2xl font-black text-on-surface mb-1 text-center">Mot de passe oublié</h1>
                <p className="text-sm text-on-surface-variant mb-8 text-center">
                  Entrez votre email et nous vous enverrons un lien de réinitialisation.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="label">Adresse email</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg">email</span>
                      <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                        placeholder="votre@email.com"
                        className="input-field pl-11"
                      />
                    </div>
                  </div>

                  <button type="submit" disabled={loading}
                    className="w-full py-3.5 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Envoi en cours…
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-base">send</span>
                        Envoyer le lien
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-5 pt-5 border-t border-outline text-center">
                  <Link href="/login" className="text-sm text-primary font-semibold hover:underline flex items-center justify-center gap-1">
                    <span className="material-symbols-outlined text-base">arrow_back</span>
                    Retour à la connexion
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
