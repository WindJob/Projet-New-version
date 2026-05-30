import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import MENWorkLogo from './MENWorkLogo';

const providerNav = [
  { icon: 'dashboard',         label: 'Tableau de bord',    to: '/provider/dashboard'    },
  { icon: 'explore',           label: 'Marketplace',        to: '/provider/marketplace'  },
  { icon: 'description',       label: 'Propositions',       to: '/provider/proposals'    },
  { icon: 'work',              label: 'Portfolio',          to: '/provider/portfolio'    },
  { icon: 'trending_up',       label: 'Visibilité',         to: '/provider/visibility'   },
  { icon: 'workspace_premium', label: 'Forfaits',           to: '/provider/plans'        },
  { icon: 'chat',              label: 'Messages',           to: '/messages'              },
  { icon: 'smart_toy',         label: 'Assistant IA',       to: '/chatbot'               },
  { icon: 'notifications',     label: 'Notifications',      to: '/provider/notifications' },
  { icon: 'settings',          label: 'Paramètres',         to: '/provider/settings'     },
];

const clientNav = [
  { icon: 'dashboard',     label: 'Tableau de bord',    to: '/client/dashboard'     },
  { icon: 'search',        label: 'Trouver un pro',     to: '/search'               },
  { icon: 'assignment',    label: 'Mes missions',       to: '/client/missions'      },
  { icon: 'add_circle',    label: 'Publier une mission', to: '/client/publish'      },
  { icon: 'receipt_long',  label: 'Paiements',          to: '/client/payments'      },
  { icon: 'chat',          label: 'Messages',           to: '/messages'             },
  { icon: 'smart_toy',     label: 'Assistant IA',       to: '/chatbot'              },
  { icon: 'notifications', label: 'Notifications',      to: '/client/notifications' },
  { icon: 'settings',      label: 'Paramètres',         to: '/client/settings'      },
];

const adminNav = [
  { icon: 'dashboard',         label: "Vue d'ensemble",   to: '/admin/dashboard'       },
  { icon: 'people',            label: 'Utilisateurs',     to: '/admin/users'           },
  { icon: 'verified_user',     label: 'Validation',       to: '/admin/validation'      },
  { icon: 'category',          label: 'Catégories',       to: '/admin/categories'      },
  { icon: 'workspace_premium', label: 'Forfaits',         to: '/admin/plans'           },
  { icon: 'payments',          label: 'Paiements',        to: '/admin/payments'        },
  { icon: 'tune',              label: 'Config. paiements', to: '/admin/payment-config' },
  { icon: 'campaign',          label: 'Campagnes',        to: '/admin/campaigns'       },
  { icon: 'flag',              label: 'Signalements',     to: '/admin/reports'         },
  { icon: 'history',           label: 'Journaux',         to: '/admin/logs'            },
];

function NavSection({ items, location, isLight }) {
  return (
    <div className="mb-1">
      {items.map(item => {
        const active = location.pathname === item.to
          || (item.to !== '/' && location.pathname.startsWith(item.to));

        if (isLight) {
          return (
            <Link key={item.to} to={item.to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium mb-0.5 transition-colors ${
                active
                  ? 'bg-blue-600 text-white font-semibold shadow-sm'
                  : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              <span className="material-symbols-outlined text-[19px]"
                style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}>
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        }

        return (
          <Link key={item.to} to={item.to}
            className={active ? 'sidebar-link-active' : 'sidebar-link'}>
            <span className={`material-symbols-outlined text-[19px] ${active ? 'fill-icon' : ''}`}>
              {item.icon}
            </span>
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

export default function Sidebar({ variant }) {
  const { user }  = useSelector(s => s.auth);
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const location  = useLocation();

  const isLight = variant === 'light'
    || (variant == null && (user?.role === 'provider' || user?.role === 'client'));

  const nav = user?.role === 'admin' ? adminNav
    : user?.role === 'provider'      ? providerNav
    : clientNav;

  const roleLabel = user?.role === 'admin'    ? 'Administrateur'
    : user?.role === 'provider' ? 'Prestataire'
    : 'Client';

  const handleLogout = () => { dispatch(logout()); navigate('/login'); };

  return (
    <aside className={`fixed top-0 left-0 h-screen w-64 flex flex-col z-40 overflow-hidden ${
      isLight ? 'bg-white border-r border-slate-200 shadow-sm' : 'bg-sidebar'
    }`}>

      {/* Logo */}
      <div className={`px-5 py-5 border-b ${isLight ? 'border-slate-100' : 'border-white/5'}`}>
        <Link to="/">
          <MENWorkLogo variant={isLight ? 'default' : 'light'} size="md" />
        </Link>
      </div>

      {/* User info */}
      <div className={`px-4 py-4 border-b ${isLight ? 'border-slate-100 bg-slate-50/80' : 'border-white/5'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0 ${
            user?.role === 'admin'    ? 'bg-red-500'
            : user?.role === 'provider' ? 'bg-blue-600'
            : 'bg-secondary'
          }`}>
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-semibold truncate ${isLight ? 'text-slate-800' : 'text-white'}`}>
              {user?.name || 'Utilisateur'}
            </p>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-0.5 inline-block border ${
              isLight
                ? user?.role === 'admin'    ? 'bg-red-50 text-red-600 border-red-200'
                  : user?.role === 'provider' ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : user?.role === 'admin'    ? 'bg-red-500/20 text-red-400 border-transparent'
                  : user?.role === 'provider' ? 'bg-blue-500/20 text-blue-300 border-transparent'
                  : 'bg-green-500/20 text-green-400 border-transparent'
            }`}>
              {roleLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 custom-scrollbar">
        <NavSection items={nav} location={location} isLight={isLight} />
      </nav>

      {/* SOS — client uniquement */}
      {user?.role === 'client' && (
        <div className={`px-4 py-3 border-t ${isLight ? 'border-slate-100' : 'border-white/5'}`}>
          <Link to="/emergency"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
              isLight
                ? 'bg-red-50 border border-red-200 text-red-500 hover:bg-red-100'
                : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
            }`}>
            <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>emergency</span>
            SOS Urgence
          </Link>
        </div>
      )}

      {/* Logout */}
      <div className={`px-4 py-4 border-t ${isLight ? 'border-slate-100' : 'border-white/5'}`}>
        <button onClick={handleLogout}
          className={isLight
            ? 'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full text-red-500 hover:bg-red-50 transition-colors'
            : 'sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-500/10'
          }>
          <span className="material-symbols-outlined text-[19px]">logout</span>
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
