import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import clsx from 'clsx';
import { paymentAPI } from '../services/api';

const PLAN_COLORS = {
  Standard: 'bg-surface-secondary text-on-surface-variant',
  Basic: 'bg-blue-100 text-blue-700',
  Medium: 'bg-secondary/15 text-secondary',
  Premium: 'bg-amber-100 text-amber-700',
};

export default function ClientPayments() {
  const { user } = useSelector((s) => s.auth);
  const [plans, setPlans] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(null);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [plansRes, subsRes, paymentsRes] = await Promise.all([
        paymentAPI.getPlans(),
        paymentAPI.getSubscriptions(user.id),
        paymentAPI.getPayments(user.id),
      ]);
      setPlans(plansRes.data || []);
      setSubscriptions(subsRes.data || []);
      setPayments(paymentsRes.data || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [user?.id]);

  const activeSub = subscriptions.find((s) => s.status === 'active');
  const activePlan = activeSub ? plans.find((p) => p.id === activeSub.plan_id) : null;

  const formatPrice = (amount, currency) => {
    if (currency === 'XOF') return `${(amount || 0).toLocaleString('fr-FR')} FCFA`;
    return `€${(amount || 0).toFixed(2)}`;
  };

  const handleSubscribe = async (plan) => {
    if (!user?.id) return;
    setSubscribing(plan.id);
    try {
      await paymentAPI.createSubscription({ user_id: user.id, plan_id: plan.id, payment_method: 'card' });
      await load();
    } catch {
      // ignore
    } finally {
      setSubscribing(null);
    }
  };

  const handleCancel = async (subId) => {
    try {
      await paymentAPI.cancelSubscription(subId);
      await load();
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">
        <div className="mb-8">
          <h1 className="font-display text-2xl font-bold text-on-surface">Payments & Plans</h1>
          <p className="text-body-sm text-on-surface-variant mt-1">Manage your subscription and billing</p>
        </div>

        {loading ? (
          <div className="text-center py-12 text-on-surface-variant">Loading...</div>
        ) : (
          <>
            {/* Current subscription */}
            {activeSub ? (
              <div className="bg-secondary/10 border border-secondary/30 rounded-2xl p-6 mb-8 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined fill-icon text-secondary text-3xl">verified</span>
                  <div>
                    <p className="font-display font-bold text-on-surface">Active Subscription — {activePlan?.name || `Plan #${activeSub.plan_id}`}</p>
                    <p className="text-sm text-on-surface-variant">
                      Valid until {new Date(activeSub.end_date).toLocaleDateString('en-US', { dateStyle: 'long' })}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleCancel(activeSub.id)}
                  className="text-error text-sm font-semibold hover:underline"
                >
                  Cancel Subscription
                </button>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 mb-8">
                <p className="font-display font-bold text-amber-900">No active subscription</p>
                <p className="text-sm text-amber-700">Choose a plan below to get started.</p>
              </div>
            )}

            {/* Plans grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-10">
              {plans.map((plan) => {
                const isActive = activeSub?.plan_id === plan.id;
                return (
                  <div key={plan.id} className={clsx('bg-white rounded-2xl border security-shadow p-6 flex flex-col', isActive ? 'border-secondary shadow-md' : 'border-slate-200')}>
                    <div className="mb-4">
                      <span className={clsx('px-3 py-1 rounded-full text-xs font-semibold', PLAN_COLORS[plan.name] || 'bg-surface-secondary text-on-surface-variant')}>
                        {plan.name}
                      </span>
                    </div>
                    <p className="font-display text-3xl font-black text-on-surface mb-1">
                      {formatPrice(plan.price, plan.currency)}<span className="text-sm font-normal text-on-surface-variant">/mo</span>
                    </p>
                    <p className="text-body-sm text-on-surface-variant mb-4">{plan.description}</p>
                    <ul className="space-y-2 mb-6 flex-1">
                      {(plan.features || []).map((f) => (
                        <li key={f} className="flex items-start gap-2 text-sm text-on-surface-variant">
                          <span className="material-symbols-outlined fill-icon text-secondary text-base mt-0.5 shrink-0">check_circle</span>
                          {f}
                        </li>
                      ))}
                    </ul>
                    {isActive ? (
                      <span className="w-full text-center py-2.5 rounded-lg text-sm font-semibold bg-secondary/15 text-secondary">
                        Current Plan
                      </span>
                    ) : (
                      <button
                        onClick={() => handleSubscribe(plan)}
                        disabled={subscribing === plan.id}
                        className="w-full bg-primary-container text-white py-2.5 rounded-lg text-sm font-semibold hover:opacity-90 transition-all disabled:opacity-60"
                      >
                        {subscribing === plan.id ? 'Subscribing...' : plan.price === 0 ? 'Use Free Plan' : `Subscribe — ${formatPrice(plan.price, plan.currency)}/mo`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Payment history */}
            <div className="bg-white rounded-2xl border border-slate-200 security-shadow">
              <div className="p-6 border-b border-slate-100">
                <h2 className="font-display font-bold text-on-surface">Payment History</h2>
              </div>
              {payments.length === 0 ? (
                <div className="p-8 text-center text-on-surface-variant">No payment history yet.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <div key={p.id} className="px-6 py-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-on-surface">Payment #{p.id}</p>
                        <p className="text-xs text-on-surface-variant">{new Date(p.created_at).toLocaleDateString('en-US', { dateStyle: 'medium' })}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className={clsx('text-xs px-2.5 py-1 rounded-full font-semibold', {
                          completed: 'bg-secondary/15 text-secondary',
                          pending: 'bg-amber-100 text-amber-700',
                          failed: 'bg-error-container text-error',
                        }[p.status] || 'bg-surface-secondary text-on-surface-variant')}>
                          {p.status}
                        </span>
                        <p className="font-display font-bold text-on-surface">{formatPrice(p.amount, p.currency)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
