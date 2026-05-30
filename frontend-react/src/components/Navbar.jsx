import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import MENWorkLogo from './MENWorkLogo';

const NAV_LINKS = [
  { label: 'Accueil',             to: '/'                        },
  { label: 'Services',            to: '/search'                  },
  { label: 'Comment ça marche',   to: '/#how-it-works'           },
  { label: 'Devenir Prestataire', to: '/register?type=provider'  },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const location  = useLocation();

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  const handleNavClick = (e, link) => {
    if (!link.to.includes('#')) return;
    e.preventDefault();
    const [path, hash] = link.to.split('#');
    const target = () => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    if (location.pathname !== (path || '/')) {
      navigate(path || '/');
      setTimeout(target, 350);
    } else {
      target();
    }
    setMenuOpen(false);
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const dashboardPath = user?.role === 'admin'
    ? '/admin/dashboard'
    : user?.role === 'provider'
    ? '/provider/dashboard'
    : '/client/dashboard';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-sidebar">
      <div className="max-w-container mx-auto px-6">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link to="/">
            <MENWorkLogo variant="light" />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map(l => (
              <Link
                key={l.to}
                to={l.to}
                onClick={(e) => handleNavClick(e, l)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                  ${location.pathname === l.to
                    ? 'text-teal font-semibold'
                    : 'text-slate-300 hover:text-white'}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          {/* Right actions */}
          <div className="hidden lg:flex items-center gap-3">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setDropOpen(v => !v)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white hover:bg-white/10 transition-colors"
                >
                  <div className="w-7 h-7 rounded-full bg-teal flex items-center justify-center text-white text-xs font-bold">
                    {user?.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <span className="max-w-[120px] truncate">{user?.name || 'Mon compte'}</span>
                  <span className="material-symbols-outlined text-sm">expand_more</span>
                </button>
                {dropOpen && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl shadow-card-xl border border-outline py-1 animate-fade-in">
                    <Link to={dashboardPath} onClick={() => setDropOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-on-surface hover:bg-surface-secondary transition-colors">
                      <span className="material-symbols-outlined text-base text-primary fill-icon">dashboard</span>
                      Tableau de bord
                    </Link>
                    <Link to="/messages" onClick={() => setDropOpen(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm text-on-surface hover:bg-surface-secondary transition-colors">
                      <span className="material-symbols-outlined text-base text-primary">chat</span>
                      Messages
                    </Link>
                    <div className="border-t border-outline my-1" />
                    <button onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-error hover:bg-red-50 transition-colors">
                      <span className="material-symbols-outlined text-base">logout</span>
                      Déconnexion
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login"
                  className="px-5 py-2 rounded-lg text-sm font-semibold text-white border border-white/40 hover:bg-white/10 transition-colors">
                  Connexion
                </Link>
                <Link to="/register"
                  className="px-5 py-2 rounded-lg text-sm font-semibold bg-teal text-white hover:bg-teal-dark transition-colors">
                  Inscription
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(v => !v)}
            className="lg:hidden p-2 rounded-lg text-white hover:bg-white/10 transition-colors"
          >
            <span className="material-symbols-outlined">{menuOpen ? 'close' : 'menu'}</span>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="lg:hidden bg-sidebar border-t border-white/10 animate-fade-in">
          <div className="px-4 py-4 space-y-1">
            {NAV_LINKS.map(l => (
              <Link key={l.to} to={l.to}
                onClick={(e) => handleNavClick(e, l)}
                className={`flex items-center px-4 py-3 rounded-xl text-sm font-medium transition-colors
                  ${location.pathname === l.to ? 'text-teal font-semibold' : 'text-slate-300 hover:text-white hover:bg-white/5'}`}>
                {l.label}
              </Link>
            ))}
            <div className="border-t border-white/10 pt-3 mt-3 space-y-2">
              {isAuthenticated ? (
                <>
                  <Link to={dashboardPath} className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5">
                    <span className="material-symbols-outlined text-base text-teal fill-icon">dashboard</span>
                    Tableau de bord
                  </Link>
                  <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10">
                    <span className="material-symbols-outlined text-base">logout</span>
                    Déconnexion
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="block w-full px-4 py-3 text-center rounded-xl text-sm font-semibold text-white border border-white/30 hover:bg-white/10">
                    Connexion
                  </Link>
                  <Link to="/register" className="block w-full px-4 py-3 text-center rounded-xl text-sm font-semibold bg-teal text-white hover:bg-teal-dark">
                    Inscription
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
