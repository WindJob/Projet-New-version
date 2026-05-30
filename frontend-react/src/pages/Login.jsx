import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, loginWithGoogle } from '../store/slices/authSlice';
import Navbar from '../components/Navbar';
import MENWorkLogo from '../components/MENWorkLogo';

export default function Login() {
  const [form, setForm]         = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const { loading, error } = useSelector(s => s.auth);

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    const res = await dispatch(loginUser(form));
    if (res.meta.requestStatus === 'fulfilled') {
      const role = res.payload?.user?.role;
      navigate(role === 'admin' ? '/admin/dashboard' : role === 'provider' ? '/provider/dashboard' : '/client/dashboard');
    }
  };

  const handleGoogle = async () => {
    if (!window.google) return;
    window.google.accounts.id.initialize({
      client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID,
      callback: async ({ credential }) => {
        const res = await dispatch(loginWithGoogle(credential));
        if (res.meta.requestStatus === 'fulfilled') {
          const role = res.payload?.user?.role;
          navigate(role === 'admin' ? '/admin/dashboard' : role === 'provider' ? '/provider/dashboard' : '/client/dashboard');
        }
      },
    });
    window.google.accounts.id.prompt();
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="pt-24 pb-16 px-4">
        <div className="max-w-md mx-auto">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <MENWorkLogo size="lg" />
          </div>

          <div className="bg-white border border-outline rounded-2xl shadow-card-md p-8">
            <h1 className="font-display text-2xl font-black text-on-surface mb-1 text-center">Connexion</h1>
            <p className="text-sm text-on-surface-variant mb-8 text-center">
              Pas encore de compte ?{' '}
              <Link to="/register" className="text-teal font-semibold hover:underline">Inscription</Link>
            </p>

            {error && (
              <div className="flex items-center gap-3 p-3.5 bg-error-container text-error rounded-xl text-sm mb-6 border border-error/20">
                <span className="material-symbols-outlined text-base fill-icon flex-shrink-0">error</span>
                {typeof error === 'string' ? error : JSON.stringify(error)}
              </div>
            )}

            {/* Google */}
            <button onClick={handleGoogle} type="button"
              className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-outline rounded-xl text-sm font-semibold text-on-surface bg-white hover:bg-surface-secondary transition-colors mb-5">
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Connexion avec Google
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-outline" />
              <span className="text-xs text-on-surface-variant font-medium">ou</span>
              <div className="flex-1 h-px bg-outline" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Adresse email</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg">person</span>
                  <input name="email" type="email" value={form.email}
                    onChange={handleChange} required autoComplete="email"
                    readOnly onFocus={e => e.target.removeAttribute('readOnly')}
                    placeholder="votre Adresse email"
                    className="input-field pl-11" />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="label mb-0">Mot de passe</label>
                  <Link to="/forgot-password" className="text-xs text-teal hover:underline font-medium">
                    Mot de passe oublié ?
                  </Link>
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg">lock</span>
                  <input name="password" type={showPass ? 'text' : 'password'} value={form.password}
                    onChange={handleChange} required autoComplete="current-password"
                    readOnly onFocus={e => e.target.removeAttribute('readOnly')}
                    placeholder="••••••••"
                    className="input-field pl-11 pr-12" />
                  <button type="button" onClick={() => setShowPass(v => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors">
                    <span className="material-symbols-outlined text-lg">{showPass ? 'visibility_off' : 'visibility'}</span>
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full py-3.5 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors flex items-center justify-center gap-2 mt-2">
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Connexion en cours…
                  </>
                ) : 'Se connecter'}
              </button>
            </form>

            <p className="text-xs text-on-surface-variant mt-6 text-center">
              En vous connectant, vous acceptez nos{' '}
              <Link to="#" className="text-teal hover:underline">CGU</Link>{' '}et notre{' '}
              <Link to="#" className="text-teal hover:underline">politique de confidentialité</Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
