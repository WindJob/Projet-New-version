import React, { Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { store } from './store/store';
import { fetchUserAvatar } from './store/slices/authSlice';

import Navigation from './components/Navigation';
import Footer from './components/Footer';
import ErrorBoundary from './components/ErrorBoundary';

// ── Lazy-loaded pages (code splitting par route) ───────────────────────────
const Landing             = React.lazy(() => import('./pages/Landing'));
const Login               = React.lazy(() => import('./pages/Login'));
const Register            = React.lazy(() => import('./pages/Register'));
const SearchProviders     = React.lazy(() => import('./pages/SearchProviders'));
const ProviderProfile     = React.lazy(() => import('./pages/ProviderProfile'));
const Messages            = React.lazy(() => import('./pages/Messages'));
const NotFound            = React.lazy(() => import('./pages/NotFound'));

const ClientDashboard     = React.lazy(() => import('./pages/ClientDashboard'));
const ClientMissions      = React.lazy(() => import('./pages/ClientMissions'));
const MissionWorkspace    = React.lazy(() => import('./pages/MissionWorkspace'));
const ClientPublish       = React.lazy(() => import('./pages/ClientPublish'));
const ClientPayments      = React.lazy(() => import('./pages/ClientPayments'));
const ClientSettings      = React.lazy(() => import('./pages/ClientSettings'));
const ClientNotifications = React.lazy(() => import('./pages/ClientNotifications'));

const ProviderDashboard     = React.lazy(() => import('./pages/ProviderDashboard'));
const ProviderMarketplace   = React.lazy(() => import('./pages/ProviderMarketplace'));
const ProviderProposals     = React.lazy(() => import('./pages/ProviderProposals'));
const ProviderPortfolio     = React.lazy(() => import('./pages/ProviderPortfolio'));
const ProviderVisibility    = React.lazy(() => import('./pages/ProviderVisibility'));
const ProviderVerification  = React.lazy(() => import('./pages/ProviderVerification'));
const ProviderPlans         = React.lazy(() => import('./pages/ProviderPlans'));
const ProviderSettings      = React.lazy(() => import('./pages/ProviderSettings'));
const ProviderNotifications = React.lazy(() => import('./pages/ProviderNotifications'));

const AdminDashboard      = React.lazy(() => import('./pages/AdminDashboard'));
const AdminUsers          = React.lazy(() => import('./pages/AdminUsers'));
const AdminPayments       = React.lazy(() => import('./pages/AdminPayments'));
const AdminPaymentConfig  = React.lazy(() => import('./pages/AdminPaymentConfig'));
const AdminCategories     = React.lazy(() => import('./pages/AdminCategories'));
const AdminPlans          = React.lazy(() => import('./pages/AdminPlans'));
const AdminCampaigns      = React.lazy(() => import('./pages/AdminCampaigns'));
const AdminReports        = React.lazy(() => import('./pages/AdminReports'));
const AdminLogs           = React.lazy(() => import('./pages/AdminLogs'));
const AdminValidation     = React.lazy(() => import('./pages/AdminValidation'));

const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const EmergencyMode  = React.lazy(() => import('./pages/EmergencyMode'));
const ChatbotPage    = React.lazy(() => import('./pages/ChatbotPage'));

// ── Suspense fallback ──────────────────────────────────────────────────────
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
        <span className="text-sm text-gray-400 font-sans">Chargement…</span>
      </div>
    </div>
  );
}

// ── AuthSync ───────────────────────────────────────────────────────────────
function AuthSync() {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((s) => s.auth);
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      dispatch(fetchUserAvatar());
    }
  }, [isAuthenticated, user?.id, dispatch]);
  return null;
}

function AppLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

function ProtectedRoute({ element, allowedRoles }) {
  const { isAuthenticated, user } = useSelector(s => s.auth);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!user) return <PageLoader />;
  const role = (user.role || '').toLowerCase();
  if (allowedRoles && !allowedRoles.includes(role)) {
    const dest = role === 'admin' ? '/admin/dashboard'
      : role === 'provider' ? '/provider/dashboard'
      : '/client/dashboard';
    return <Navigate to={dest} replace />;
  }
  return element;
}

export default function App() {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <Router>
          <AuthSync />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Landing — standalone */}
              <Route path="/"          element={<Landing />} />
              <Route path="/search"    element={<SearchProviders />} />
              <Route path="/provider/:id" element={<AppLayout><ProviderProfile /></AppLayout>} />

              {/* Auth */}
              <Route path="/login"           element={<Login />} />
              <Route path="/register"        element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />

              {/* Special standalone */}
              <Route path="/emergency" element={<EmergencyMode />} />
              <Route path="/chatbot"   element={<ChatbotPage />} />

              {/* Client */}
              <Route path="/client/dashboard"    element={<ProtectedRoute element={<ClientDashboard />}     allowedRoles={['client']} />} />
              <Route path="/client/missions"     element={<ProtectedRoute element={<ClientMissions />}      allowedRoles={['client']} />} />
              <Route path="/client/missions/:id" element={<ProtectedRoute element={<MissionWorkspace />}    allowedRoles={['client']} />} />
              <Route path="/client/publish"      element={<ProtectedRoute element={<ClientPublish />}       allowedRoles={['client']} />} />
              <Route path="/client/payments"     element={<ProtectedRoute element={<ClientPayments />}      allowedRoles={['client']} />} />
              <Route path="/client/settings"     element={<ProtectedRoute element={<ClientSettings />}      allowedRoles={['client']} />} />
              <Route path="/client/notifications" element={<ProtectedRoute element={<ClientNotifications />} allowedRoles={['client']} />} />

              {/* Provider */}
              <Route path="/provider/dashboard"    element={<ProtectedRoute element={<ProviderDashboard />}     allowedRoles={['provider']} />} />
              <Route path="/provider/marketplace"  element={<ProtectedRoute element={<ProviderMarketplace />}   allowedRoles={['provider']} />} />
              <Route path="/provider/proposals"    element={<ProtectedRoute element={<ProviderProposals />}     allowedRoles={['provider']} />} />
              <Route path="/provider/portfolio"    element={<ProtectedRoute element={<ProviderPortfolio />}     allowedRoles={['provider']} />} />
              <Route path="/provider/visibility"   element={<ProtectedRoute element={<ProviderVisibility />}   allowedRoles={['provider']} />} />
              <Route path="/provider/verification" element={<ProtectedRoute element={<ProviderVerification />} allowedRoles={['provider']} />} />
              <Route path="/provider/plans"        element={<ProtectedRoute element={<ProviderPlans />}        allowedRoles={['provider']} />} />
              <Route path="/provider/settings"     element={<ProtectedRoute element={<ProviderSettings />}     allowedRoles={['provider']} />} />
              <Route path="/provider/notifications" element={<ProtectedRoute element={<ProviderNotifications />} allowedRoles={['provider']} />} />

              {/* Admin */}
              <Route path="/admin/dashboard"      element={<ProtectedRoute element={<AdminDashboard />}     allowedRoles={['admin']} />} />
              <Route path="/admin/users"          element={<ProtectedRoute element={<AdminUsers />}         allowedRoles={['admin']} />} />
              <Route path="/admin/validation"     element={<ProtectedRoute element={<AdminValidation />}    allowedRoles={['admin']} />} />
              <Route path="/admin/categories"     element={<ProtectedRoute element={<AdminCategories />}    allowedRoles={['admin']} />} />
              <Route path="/admin/plans"          element={<ProtectedRoute element={<AdminPlans />}         allowedRoles={['admin']} />} />
              <Route path="/admin/campaigns"      element={<ProtectedRoute element={<AdminCampaigns />}     allowedRoles={['admin']} />} />
              <Route path="/admin/payments"       element={<ProtectedRoute element={<AdminPayments />}      allowedRoles={['admin']} />} />
              <Route path="/admin/payment-config" element={<ProtectedRoute element={<AdminPaymentConfig />} allowedRoles={['admin']} />} />
              <Route path="/admin/reports"        element={<ProtectedRoute element={<AdminReports />}       allowedRoles={['admin']} />} />
              <Route path="/admin/logs"           element={<ProtectedRoute element={<AdminLogs />}          allowedRoles={['admin']} />} />

              {/* Messages — client & provider uniquement */}
              <Route path="/messages" element={<ProtectedRoute element={<Messages />} allowedRoles={['client', 'provider']} />} />

              {/* Catch-all */}
              <Route path="*" element={<AppLayout><NotFound /></AppLayout>} />
            </Routes>
          </Suspense>
        </Router>
      </Provider>
    </ErrorBoundary>
  );
}
