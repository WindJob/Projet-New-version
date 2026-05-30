import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { categoryAPI } from '../services/api';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const DEFAULT_CATEGORIES = [
  { name: 'Informatique',  icon: 'computer',            color: 'bg-blue-100 text-blue-600',    desc: 'Développeurs web, designers UI/UX, graphistes et experts IT pour tous vos projets digitaux.' },
  { name: 'Santé',         icon: 'medical_services',    color: 'bg-red-100 text-red-600',      desc: 'Médecins, infirmiers, pharmaciens et professionnels de santé qualifiés à votre service.' },
  { name: 'Electricité',   icon: 'electrical_services', color: 'bg-yellow-100 text-yellow-600',desc: 'Électriciens certifiés pour installations, dépannages et mises aux normes.' },
  { name: 'Education',     icon: 'school',              color: 'bg-violet-100 text-violet-600',desc: 'Professeurs, formateurs et tuteurs pour tous niveaux et toutes matières.' },
  { name: 'Plomberie',     icon: 'plumbing',            color: 'bg-cyan-100 text-cyan-600',    desc: 'Plombiers professionnels pour installations, réparations et urgences.' },
  { name: 'Maçonnerie',    icon: 'construction',        color: 'bg-orange-100 text-orange-600',desc: 'Maçons qualifiés pour constructions, rénovations et travaux de bâtiment.' },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Décrivez votre besoin', desc: 'Publiez une mission ou recherchez un professionnel par service et localisation.', icon: 'search' },
  { step: '02', title: 'Choisissez un professionnel', desc: 'Consultez les profils vérifiés, les avis et les compétences des prestataires.', icon: 'person_search' },
  { step: '03', title: 'Contactez et convenez', desc: 'Échangez directement avec le prestataire via la messagerie intégrée et définissez les modalités ensemble.', icon: 'forum' },
  { step: '04', title: 'Mission accomplie', desc: 'Le professionnel intervient selon votre accord. Laissez un avis pour aider la communauté.', icon: 'task_alt' },
];

export default function Landing() {
  const [query, setQuery]         = useState('');
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const navigate = useNavigate();

  useEffect(() => {
    categoryAPI.getCategories()
      .then(r => {
        const cats = (r.data || []).slice(0, 6);
        if (cats.length >= 4) {
          setCategories(cats.map((c, i) => {
            const def = DEFAULT_CATEGORIES[i % DEFAULT_CATEGORIES.length];
            return {
              name:  c.name,
              icon:  def?.icon  || 'work',
              color: def?.color || 'bg-blue-100 text-blue-600',
              desc:  def?.desc  || '',
            };
          }));
        }
      })
      .catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/search${query ? `?q=${encodeURIComponent(query)}` : ''}`);
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section
        className="relative pt-16 flex items-center overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=1920&q=90)',
          backgroundSize: 'cover',
          backgroundPosition: 'center 75%',
          height: '480px',
        }}
      >
        {/* Dark overlay for text legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/40 to-black/20" />

        <div className="relative z-10 max-w-container mx-auto px-6 py-16 w-full">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl sm:text-5xl font-black text-white leading-tight mb-4">
              Réservez des <span className="text-teal">services fiables</span> pour vos besoins
            </h1>
            <p className="text-blue-200 text-lg mb-8">
              Avoir un service de qualité n'a jamais été autant facile
            </p>

            {/* Search bar */}
            <form onSubmit={handleSearch}>
              <div className="flex gap-0 bg-white rounded-xl overflow-hidden shadow-hero max-w-xl">
                <input
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Entrez le service recherché"
                  className="flex-1 px-5 py-3.5 text-sm text-on-surface placeholder:text-slate-400 focus:outline-none border-0 bg-white"
                />
                <button
                  type="submit"
                  className="px-6 py-3.5 bg-teal text-white font-bold text-sm hover:bg-teal-dark transition-colors flex items-center gap-2 flex-shrink-0"
                >
                  <span className="material-symbols-outlined text-base">search</span>
                  Rechercher
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* ── Categories ───────────────────────────────────────────────────── */}
      <section className="py-16 bg-white">
        <div className="max-w-container mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="font-display text-3xl font-bold text-on-surface mb-2">Nos Services Disponibles</h2>
            <p className="text-on-surface-variant">Trouvez le professionnel qu'il vous faut parmi nos catégories</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <Link
                key={cat.name}
                to={`/search?category=${encodeURIComponent(cat.name)}`}
                className="flex flex-col p-5 bg-white border border-outline rounded-xl hover:shadow-card-md hover:border-teal/30 transition-all group"
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-3 ${cat.color || 'bg-blue-100 text-blue-600'}`}>
                  <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>{cat.icon}</span>
                </div>
                <h3 className="font-bold text-on-surface text-base mb-1 group-hover:text-teal transition-colors">
                  {cat.name}
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed mb-3 flex-1">{cat.desc}</p>
                <span className="text-sm font-semibold text-teal">32 professionnels →</span>
              </Link>
            ))}
          </div>

          {/* Load more chevron */}
          <div className="flex justify-center mt-6">
            <button
              onClick={() => navigate('/search')}
              className="w-10 h-10 rounded-full bg-teal/10 flex items-center justify-center hover:bg-teal/20 transition-colors"
            >
              <span className="material-symbols-outlined text-teal">keyboard_arrow_down</span>
            </button>
          </div>
        </div>
      </section>

      {/* ── How it works ──────────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-16 bg-background">
        <div className="max-w-container mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <h2 className="font-display text-2xl font-bold text-on-surface mb-4">Comment ça fonctionne</h2>
              <p className="text-on-surface-variant leading-relaxed mb-6">
                Trouver un professionnel qualifié n'a jamais été aussi simple. Publiez votre besoin, parcourez les profils vérifiés et contactez directement le prestataire de votre choix via la messagerie intégrée.
              </p>
              <div className="space-y-4">
                {HOW_IT_WORKS.map((step) => (
                  <div key={step.step} className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-secondary text-lg fill-icon">{step.icon}</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-on-surface text-sm">{step.title}</h4>
                      <p className="text-xs text-on-surface-variant mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* MC logo / Brand panel */}
            <div className="rounded-2xl bg-secondary p-10 flex flex-col items-center justify-center text-center min-h-[280px]">
              <div className="w-24 h-24 rounded-2xl bg-white/20 flex items-center justify-center mb-5">
                <span className="text-white font-black text-4xl font-display">MC</span>
              </div>
              <p className="text-white font-bold text-lg">MENWORK CAMEROUN</p>
              <p className="text-green-100 text-sm mt-1">Plateforme de services professionnels</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Service Quality Section ──────────────────────────────────────── */}
      <section className="py-16 bg-white">
        <div className="max-w-container mx-auto px-6">
          <h2 className="font-bold text-on-surface text-lg mb-6 uppercase tracking-wide">SERVICE DE QUALITÉ</h2>
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            {/* App mockup card */}
            <div className="rounded-xl overflow-hidden border border-outline shadow-card-md bg-white">
              <div className="h-48 bg-sidebar flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-2xl bg-secondary/20 border border-secondary/30 flex items-center justify-center mx-auto mb-3">
                    <span className="font-black text-2xl text-white font-display">MC</span>
                  </div>
                  <p className="text-white font-bold text-sm">MENWORK</p>
                  <div className="mt-3 flex justify-center">
                    <button className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                      <span className="material-symbols-outlined text-white text-base fill-icon">play_arrow</span>
                    </button>
                  </div>
                </div>
              </div>
              <div className="p-4">
                <p className="text-sm text-on-surface-variant">votre app store MENWORK</p>
              </div>
            </div>

            {/* Alert card */}
            <div className="rounded-xl border border-outline p-6 flex flex-col justify-between">
              <div className="h-32 bg-background rounded-lg flex items-center justify-center border border-outline mb-4">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant">construction</span>
              </div>
              <button className="w-full py-3 bg-secondary text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-secondary-light transition-colors">
                <span className="material-symbols-outlined text-base fill-icon">notifications</span>
                ALERTE SERVICE
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Join CTA ──────────────────────────────────────────────────────── */}
      <section
        className="py-16 relative overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1600&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-black/60" />
        <div className="relative z-10 max-w-container mx-auto px-6">
          <h2 className="font-bold text-white text-lg mb-6 uppercase tracking-wide">VOS PRESTATAIRES</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {/* Provider */}
            <div className="rounded-2xl bg-white border-l-4 border-secondary p-8 shadow-card-md">
              <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center mb-5">
                <span className="material-symbols-outlined text-secondary text-xl fill-icon">business_center</span>
              </div>
              <h3 className="font-display text-xl font-bold text-on-surface mb-3">Je propose mes services</h3>
              <p className="text-on-surface-variant text-sm mb-5 leading-relaxed">
                Développez votre activité en rejoignant notre réseau de professionnels de confiance et accédez à de nouveaux clients.
              </p>
              <ul className="space-y-2 mb-6">
                {['Inscription gratuite', 'Gestion de calendrier', 'Portfolio en ligne', 'Paiements rapides'].map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-sm text-secondary fill-icon">check_circle</span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link to="/register?type=provider"
                className="block w-full py-3 bg-secondary text-white rounded-xl text-sm font-bold text-center hover:bg-secondary-light transition-colors">
                Créer mon profil
              </Link>
            </div>

            {/* Client */}
            <div className="rounded-2xl bg-primary p-8">
              <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center mb-5">
                <span className="material-symbols-outlined text-white text-xl fill-icon">person_search</span>
              </div>
              <h3 className="font-display text-xl font-bold text-white mb-3">Je cherche un service</h3>
              <p className="text-blue-200 text-sm mb-5 leading-relaxed">
                Trouvez rapidement des experts qualifiés pour vos projets : plomberie, électricité, ménage, jardinage et plus encore.
              </p>
              <ul className="space-y-2 mb-6">
                {['Recherche par quartier', 'Profils vérifiés', 'Avis clients authentiques', 'Paiement sécurisé'].map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-blue-200">
                    <span className="material-symbols-outlined text-sm text-secondary fill-icon">check_circle</span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link to="/register"
                className="block w-full py-3 bg-white text-primary rounded-xl text-sm font-bold text-center hover:bg-blue-50 transition-colors">
                Commencer maintenant
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
