'use client';
import Link from 'next/link';
import MENWorkLogo from '@/components/MENWorkLogo';

const EMERGENCY_SERVICES = [
  { icon: 'electrical_services', label: 'Panne électrique',    color: 'bg-yellow-100 text-yellow-700', phone: '671234567' },
  { icon: 'plumbing',           label: 'Fuite d\'eau',         color: 'bg-blue-100 text-blue-700',    phone: '677654321' },
  { icon: 'local_fire_dept',    label: 'Incendie / Pompiers',  color: 'bg-red-100 text-red-700',      phone: '118'        },
  { icon: 'medical_services',   label: 'Urgence médicale',     color: 'bg-green-100 text-green-700',  phone: '15'         },
  { icon: 'security',           label: 'Sécurité / Police',   color: 'bg-slate-100 text-slate-700',  phone: '17'         },
  { icon: 'construction',       label: 'Travaux urgents',      color: 'bg-orange-100 text-orange-700',phone: '680000000'  },
];

export default function EmergencyPage() {
  return (
    <div className="min-h-screen bg-red-50">
      {/* Header */}
      <header className="bg-red-600 px-6 py-4 flex items-center justify-between shadow-lg">
        <Link href="/">
          <MENWorkLogo variant="light" />
        </Link>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/20">
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          <span className="text-white text-xs font-bold">MODE URGENCE</span>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Alert banner */}
        <div className="flex items-center gap-4 p-5 bg-red-600 text-white rounded-2xl shadow-lg mb-8">
          <span className="material-symbols-outlined text-4xl fill-icon shrink-0">emergency</span>
          <div>
            <h1 className="font-display text-xl font-black">SOS Urgence MENWORK</h1>
            <p className="text-white/80 text-sm mt-0.5">Contactez immédiatement un professionnel disponible</p>
          </div>
        </div>

        {/* Emergency services */}
        <h2 className="font-bold text-on-surface mb-4">Services d'urgence disponibles</h2>
        <div className="grid grid-cols-2 gap-4 mb-8">
          {EMERGENCY_SERVICES.map(s => (
            <a key={s.label} href={`tel:${s.phone}`}
              className="flex items-center gap-3 p-4 bg-white rounded-2xl border border-outline shadow-card hover:shadow-card-md transition-all active:scale-95">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${s.color}`}>
                <span className="material-symbols-outlined text-2xl fill-icon">{s.icon}</span>
              </div>
              <div>
                <p className="font-bold text-on-surface text-sm">{s.label}</p>
                <p className="text-xs text-secondary font-bold mt-0.5">Appeler {s.phone}</p>
              </div>
            </a>
          ))}
        </div>

        {/* Search CTA */}
        <div className="card p-6 text-center">
          <p className="text-on-surface-variant text-sm mb-4">Ou trouvez un prestataire disponible maintenant</p>
          <Link href="/search"
            className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 transition-colors">
            <span className="material-symbols-outlined text-base fill-icon">search</span>
            Trouver un prestataire en urgence
          </Link>
        </div>

        <div className="mt-6 text-center">
          <Link href="/client/dashboard" className="text-sm text-on-surface-variant hover:text-on-surface transition-colors">
            ← Retour au tableau de bord
          </Link>
        </div>
      </div>
    </div>
  );
}
