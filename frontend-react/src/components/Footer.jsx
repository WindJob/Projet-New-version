import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import MENWorkLogo from './MENWorkLogo';

const SERVICES = ['Développement Web', 'Design Graphique', 'Réparation PC', 'Cybersécurité', 'Formation IT'];
const COMPANY  = [{ label: 'À propos', to: '/#about' }, { label: 'Comment ça marche', to: '/#how-it-works' }, { label: 'Devenir prestataire', to: '/register?type=provider' }, { label: 'FAQ', to: '/#faq' }, { label: 'Blog', to: '#' }, { label: 'Contact', to: '#' }];
const LEGAL    = [{ label: 'CGU', to: '#' }, { label: 'Confidentialité', to: '#' }, { label: 'Mentions légales', to: '#' }];

export default function Footer() {
  const [email, setEmail] = useState('');

  return (
    <footer className="bg-sidebar text-sidebar-text">
      <div className="max-w-container mx-auto px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-10">

          {/* Brand */}
          <div className="lg:col-span-1">
            <MENWorkLogo variant="light" size="md" className="mb-4" />
            <p className="text-sm text-slate-400 leading-relaxed mb-5">
              Plateforme de mise en relation avec les meilleurs professionnels IT de Douala.
            </p>
            <div className="flex items-center gap-3">
              {[
                { icon: 'M5,3H19A2,2 0 0,1 21,5V19A2,2 0 0,1 19,21H5A2,2 0 0,1 3,19V5A2,2 0 0,1 5,3M18,5H15.5C14.1,5 13,6.1 13,7.5V10H18V13H13V21H10V13H8V10H10V7.5C10,4.4 12.4,2 15.5,2H18V5Z', title: 'Facebook' },
                { icon: 'M22.46,6C21.69,6.35 20.86,6.58 20,6.69C20.88,6.16 21.56,5.32 21.88,4.31C21.05,4.81 20.13,5.16 19.16,5.36C18.37,4.5 17.26,4 16,4C13.65,4 11.73,5.92 11.73,8.29C11.73,8.63 11.77,8.96 11.84,9.27C8.28,9.09 5.11,7.38 3,4.79C2.63,5.42 2.42,6.16 2.42,6.94C2.42,8.43 3.17,9.75 4.33,10.5C3.62,10.5 2.96,10.3 2.38,10C2.38,10 2.38,10 2.38,10.03C2.38,12.11 3.86,13.85 5.82,14.24C5.46,14.34 5.08,14.39 4.69,14.39C4.42,14.39 4.15,14.36 3.89,14.31C4.43,16 6,17.26 7.89,17.29C6.43,18.45 4.58,19.13 2.56,19.13C2.22,19.13 1.88,19.11 1.54,19.07C3.44,20.29 5.7,21 8.12,21C16,21 20.33,14.46 20.33,8.79C20.33,8.6 20.33,8.42 20.32,8.23C21.16,7.63 21.88,6.87 22.46,6Z', title: 'Twitter' },
                { icon: 'M7.8,2H16.2C19.4,2 22,4.6 22,7.8V16.2A5.8,5.8 0 0,1 16.2,22H7.8C4.6,22 2,19.4 2,16.2V7.8A5.8,5.8 0 0,1 7.8,2M7.6,4A3.6,3.6 0 0,0 4,7.6V16.4C4,18.39 5.61,20 7.6,20H16.4A3.6,3.6 0 0,0 20,16.4V7.6C20,5.61 18.39,4 16.4,4H7.6M17.25,5.5A1.25,1.25 0 0,1 18.5,6.75A1.25,1.25 0 0,1 17.25,8A1.25,1.25 0 0,1 16,6.75A1.25,1.25 0 0,1 17.25,5.5M12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9Z', title: 'Instagram' },
                { icon: 'M19,3A2,2 0 0,1 21,5V19A2,2 0 0,1 19,21H5A2,2 0 0,1 3,19V5A2,2 0 0,1 5,3H19M18.5,18.5V13.2A3.26,3.26 0 0,0 15.24,9.94C14.39,9.94 13.4,10.46 12.92,11.24V10.13H10.13V18.5H12.92V13.57C12.92,12.8 13.54,12.17 14.31,12.17A1.4,1.4 0 0,1 15.71,13.57V18.5H18.5M6.88,8.56A1.68,1.68 0 0,0 8.56,6.88C8.56,5.95 7.81,5.19 6.88,5.19A1.69,1.69 0 0,0 5.19,6.88C5.19,7.81 5.95,8.56 6.88,8.56M8.27,18.5V10.13H5.5V18.5H8.27Z', title: 'LinkedIn' },
              ].map(({ icon, title }) => (
                <a key={title} href="#" title={title}
                  className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center hover:bg-secondary/30 transition-colors">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-slate-400"><path d={icon} /></svg>
                </a>
              ))}
            </div>
          </div>

          {/* Services */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4">Nos Services</h4>
            <ul className="space-y-2">
              {SERVICES.map(s => (
                <li key={s}>
                  <Link to="/search" className="text-sm text-slate-400 hover:text-white transition-colors">
                    {s}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/search" className="text-sm text-secondary hover:text-secondary-light font-medium transition-colors">
                  Voir tous les services →
                </Link>
              </li>
            </ul>
          </div>

          {/* Entreprise */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4">Entreprise</h4>
            <ul className="space-y-2">
              {COMPANY.map(c => (
                <li key={c.label}>
                  <Link to={c.to} className="text-sm text-slate-400 hover:text-white transition-colors">
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="text-white font-bold text-sm mb-4">Restez informé</h4>
            <p className="text-sm text-slate-400 mb-4">Recevez nos offres et actualités</p>
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Votre email"
                className="flex-1 px-3 py-2.5 bg-white/10 border border-white/20 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-secondary"
              />
              <button
                onClick={() => setEmail('')}
                className="px-4 py-2.5 bg-secondary text-white rounded-lg text-sm font-semibold hover:bg-secondary-light transition-colors"
              >
                S'abonner
              </button>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            © 2026 MENWORK. Tous droits réservés.
          </p>
          <div className="flex items-center gap-4">
            {LEGAL.map(l => (
              <Link key={l.label} to={l.to} className="text-xs text-slate-500 hover:text-white transition-colors">
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
