'use client';
import Sidebar from '@/components/Sidebar';

export default function AdminCampaigns() {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-black text-on-surface">Campagnes marketing</h1>
          <p className="text-on-surface-variant text-sm mt-1">Gérer les campagnes promotionnelles de la plateforme</p>
        </div>
        <div className="card p-16 text-center">
          <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">campaign</span>
          <p className="text-on-surface-variant font-semibold mb-2">Module campagnes</p>
          <p className="text-sm text-on-surface-variant/60">Les fonctionnalités de campagnes seront disponibles prochainement.</p>
        </div>
      </main>
    </div>
  );
}
