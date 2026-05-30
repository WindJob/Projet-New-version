'use client';
import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { paymentAPI } from '@/services/api';

export default function ProviderPlans() {
  const { user }  = useSelector(s => s.auth);
  const [plans,   setPlans]   = useState([]);
  const [activeSub,setActiveSub]=useState(null);
  const [loading, setLoading] = useState(true);
  const [subbing, setSubbing] = useState(null);
  const [msg,     setMsg]     = useState('');

  useEffect(() => {
    Promise.all([
      paymentAPI.getPlans(),
      user?.id ? paymentAPI.getSubscriptions(user.id) : Promise.resolve({ data: [] }),
    ]).then(([plansRes, subsRes]) => {
      setPlans(plansRes.data || []);
      const active = (subsRes.data || []).find(s => s.status === 'active');
      setActiveSub(active || null);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [user?.id]);

  const subscribe = async (planId) => {
    setSubbing(planId);
    try {
      await paymentAPI.createSubscription({ user_id: user.id, plan_id: planId });
      setMsg('Abonnement souscrit avec succès !');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      setMsg(err.response?.data?.detail || 'Erreur lors de la souscription');
      setTimeout(() => setMsg(''), 3000);
    } finally {
      setSubbing(null);
    }
  };

  const COLORS = ['from-blue-500 to-blue-700', 'from-blue-600 to-indigo-700', 'from-indigo-600 to-purple-700', 'from-emerald-500 to-teal-600'];

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="mb-8">
          <h1 className="font-display text-2xl font-black text-on-surface">Forfaits de visibilité</h1>
          <p className="text-on-surface-variant text-sm mt-1">Boostez votre profil et décrochez plus de missions</p>
        </div>

        {msg && <div className={`flex items-center gap-3 p-3 rounded-xl text-sm mb-5 ${msg.includes('succès') ? 'bg-secondary/10 text-secondary border border-secondary/20' : 'bg-error-container text-error border border-error/20'}`}><span className="material-symbols-outlined text-base fill-icon">{msg.includes('succès') ? 'check_circle' : 'error'}</span>{msg}</div>}

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {plans.map((plan, i) => {
              const isActive = activeSub?.plan_id === plan.id;
              return (
                <div key={plan.id} className={`relative rounded-2xl bg-gradient-to-br ${COLORS[i % COLORS.length]} p-6 text-white shadow-md overflow-hidden`}>
                  {isActive && (
                    <div className="absolute top-4 right-4 bg-white text-blue-700 text-[10px] font-black px-2 py-0.5 rounded-full">Actif</div>
                  )}
                  <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-white/10 -translate-y-1/2 translate-x-1/4 pointer-events-none" />
                  <div className="relative">
                    <span className="material-symbols-outlined text-3xl fill-icon mb-3 block">workspace_premium</span>
                    <h2 className="font-display text-xl font-black mb-1">{plan.name}</h2>
                    <p className="text-white/70 text-sm mb-4">{plan.description || 'Boostez votre visibilité sur la plateforme'}</p>
                    <p className="text-3xl font-black mb-1">{plan.price ? `${Number(plan.price).toLocaleString('fr-FR')} FCFA` : 'Gratuit'}</p>
                    {plan.duration_days && <p className="text-white/60 text-xs mb-5">/ {plan.duration_days} jours</p>}
                    {(plan.features || []).map((f, j) => (
                      <div key={j} className="flex items-center gap-2 text-sm mb-1.5">
                        <span className="material-symbols-outlined text-sm fill-icon">check_circle</span>
                        {f}
                      </div>
                    ))}
                    <button
                      disabled={isActive || subbing === plan.id}
                      onClick={() => subscribe(plan.id)}
                      className="mt-5 w-full py-2.5 bg-white text-blue-700 rounded-xl font-black text-sm hover:bg-blue-50 transition-colors shadow-sm disabled:opacity-50"
                    >
                      {subbing === plan.id ? 'Chargement…' : isActive ? 'Forfait actuel' : 'Souscrire'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
