import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from 'react-leaflet';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { userAPI } from '../services/api';

// Fix default marker icons broken by webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const USER_ICON = L.divIcon({
  className: '',
  html: `<div style="width:18px;height:18px;background:#1D4ED8;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 3px rgba(29,78,216,.35)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const PROVIDER_ICON = L.divIcon({
  className: '',
  html: `<div style="width:28px;height:28px;background:#0f2557;border:2px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.3)"><span style="display:block;width:10px;height:10px;background:#fff;border-radius:50%;margin:7px"></span></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

/* ── constants ─────────────────────────────────────────────────── */
const CATS = [
  { value: '',                        label: 'Toutes catégories', icon: 'apps'               },
  { value: 'Informatique & Tech',     label: 'Tech & Dev',        icon: 'computer'           },
  { value: 'Design & Créativité',     label: 'Design',            icon: 'draw'               },
  { value: 'Marketing & Digital',     label: 'Marketing',         icon: 'ads_click'          },
  { value: 'Juridique & Fiscal',      label: 'Juridique',         icon: 'balance'            },
  { value: 'Bâtiment & Architecture', label: 'Bâtiment',          icon: 'construction'       },
  { value: 'Santé & Bien-être',       label: 'Santé',             icon: 'medical_services'   },
];

const RADIUS_OPTS = [5, 10, 25, 50, 100];

const SORT_OPTS = [
  { value: 'rating',     label: 'Mieux notés',    icon: 'star'          },
  { value: 'distance',   label: 'Plus proches',   icon: 'near_me'       },
  { value: 'price_asc',  label: 'Prix croissant', icon: 'arrow_upward'  },
  { value: 'price_desc', label: 'Prix décroissant', icon: 'arrow_downward' },
];

const RATINGS = [
  { value: '4.5', label: '4,5 et plus' },
  { value: '4.0', label: '4,0 et plus' },
  { value: '3.5', label: '3,5 et plus' },
];

/* ── MapFly — centres automatiquement quand les coords changent ── */
function MapFly({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lng != null) map.flyTo([lat, lng], 12, { duration: 1.2 });
  }, [lat, lng, map]);
  return null;
}

/* ── MapClickHandler — clic sur la carte pour placer sa position ── */
function MapClickHandler({ onMapClick }) {
  useMapEvents({ click: (e) => onMapClick(e.latlng.lat, e.latlng.lng) });
  return null;
}

/* ── ProviderCard ───────────────────────────────────────────────── */
function ProviderCard({ provider, highlighted, onHover }) {
  const initials = provider.full_name
    ? provider.full_name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : provider.title?.slice(0, 2).toUpperCase() || '??';

  const isVerified = provider.verification_status === 'verified';
  const hasDist    = provider.distance_km != null;

  return (
    <Link
      to={`/provider/${provider.id}`}
      onMouseEnter={() => onHover && onHover(provider.id)}
      onMouseLeave={() => onHover && onHover(null)}
      className={clsx(
        'group bg-white rounded-2xl border shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col',
        highlighted ? 'border-primary-container ring-2 ring-primary-container/30' : 'border-slate-100',
      )}
    >
      <div className="h-1.5 bg-gradient-to-r from-primary-container to-secondary" />

      <div className="p-5 flex flex-col gap-4 flex-1">
        {/* header */}
        <div className="flex items-start gap-3">
          <div className="shrink-0">
            {provider.avatar_url ? (
              <img src={provider.avatar_url} alt={provider.full_name} className="w-12 h-12 rounded-xl object-cover" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-primary-container flex items-center justify-center text-white font-black text-base font-display">
                {initials}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 mb-0.5">
              <h3 className="font-bold text-slate-900 text-sm truncate">{provider.full_name || 'Prestataire'}</h3>
              {isVerified && (
                <span className="material-symbols-outlined text-secondary text-[16px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate">{provider.title || 'Expert indépendant'}</p>
            <div className="flex items-center gap-1 mt-1">
              <span className="material-symbols-outlined text-amber-400 text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
              <span className="text-xs font-bold text-slate-700">{provider.rating?.toFixed(1) || '0,0'}</span>
              <span className="text-[11px] text-slate-400">({provider.total_reviews || 0} avis)</span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="font-black text-slate-900 text-sm">{provider.hourly_rate ? `${Number(provider.hourly_rate).toLocaleString('fr-FR')}` : '—'}</p>
            <p className="text-[10px] text-slate-400 font-medium">FCFA/heure</p>
          </div>
        </div>

        {/* skills */}
        {(provider.skills || []).length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {(provider.skills || []).slice(0, 4).map((skill) => (
              <span key={skill} className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[11px] font-medium rounded-full">{skill}</span>
            ))}
            {(provider.skills || []).length > 4 && (
              <span className="px-2 py-0.5 bg-slate-100 text-slate-400 text-[11px] rounded-full">+{provider.skills.length - 4}</span>
            )}
          </div>
        )}

        {/* footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-auto">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
            {provider.city || provider.location || 'Télétravail'}
          </div>
          <div className="flex items-center gap-1.5">
            {hasDist && (
              <span className="flex items-center gap-0.5 text-[11px] px-2 py-0.5 rounded-full font-semibold bg-blue-50 text-blue-700">
                <span className="material-symbols-outlined text-[11px]">near_me</span>
                {provider.distance_km < 1
                  ? `${Math.round(provider.distance_km * 1000)} m`
                  : `${provider.distance_km.toFixed(1)} km`}
              </span>
            )}
            <span className={clsx(
              'flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-semibold',
              isVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500',
            )}>
              <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                {isVerified ? 'verified_user' : 'schedule'}
              </span>
              {isVerified ? 'Vérifié' : 'En attente'}
            </span>
          </div>
        </div>
      </div>

      <div className="px-5 pb-4 opacity-0 group-hover:opacity-100 transition-opacity -mt-2">
        <div className="w-full py-2 bg-primary-container/5 border border-primary-container/20 rounded-lg text-center text-xs font-semibold text-primary-container">
          Voir le profil →
        </div>
      </div>
    </Link>
  );
}

/* ── Skeleton ───────────────────────────────────────────────────── */
function CardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 animate-pulse">
      <div className="flex gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-slate-200 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 bg-slate-200 rounded w-3/4" />
          <div className="h-3 bg-slate-200 rounded w-1/2" />
          <div className="h-3 bg-slate-200 rounded w-1/3" />
        </div>
        <div className="w-16 space-y-1.5">
          <div className="h-4 bg-slate-200 rounded" />
          <div className="h-3 bg-slate-200 rounded w-2/3 ml-auto" />
        </div>
      </div>
      <div className="flex gap-1.5 mb-4">
        {[40, 56, 48, 36].map((w) => <div key={w} className="h-5 bg-slate-100 rounded-full" style={{ width: w }} />)}
      </div>
      <div className="h-px bg-slate-100 mb-3" />
      <div className="flex justify-between">
        <div className="h-3 bg-slate-100 rounded w-24" />
        <div className="h-5 bg-slate-100 rounded-full w-20" />
      </div>
    </div>
  );
}

/* ── Main component ─────────────────────────────────────────────── */
export default function SearchProviders() {
  const [searchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    query:     searchParams.get('q')        || '',
    city:      searchParams.get('city')     || '',
    category:  searchParams.get('category') || '',
    minRate:   '',
    maxRate:   '',
    rating:    '',
    sort:      'rating',
    radius_km: 25,
  });

  const [providers,    setProviders]   = useState([]);
  const [total,        setTotal]       = useState(0);
  const [loading,      setLoading]     = useState(true);
  const [error,        setError]       = useState(null);
  const [userCoords,   setUserCoords]  = useState(null);   // {lat, lng}
  const [geoLoading,   setGeoLoading]  = useState(false);
  const [geoError,     setGeoError]    = useState(null);
  const [showMap,      setShowMap]     = useState(false);
  const [hoveredId,    setHoveredId]   = useState(null);
  const [geoEnabled,   setGeoEnabled]  = useState(false);
  const [geoLabel,     setGeoLabel]    = useState('');     // nom de la position détectée
  const [addrInput,    setAddrInput]   = useState('');
  const [addrLoading,  setAddrLoading] = useState(false);

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val }));

  const resetFilters = () => {
    setFilters((f) => ({ ...f, minRate: '', maxRate: '', rating: '', city: '', category: '', sort: 'rating' }));
    setGeoEnabled(false);
    setUserCoords(null);
    setGeoError(null);
    setGeoLabel('');
    setAddrInput('');
  };

  /* ── Appliquer des coordonnées (GPS, saisie, ou clic carte) ───── */
  const applyCoords = useCallback((lat, lng, label = '') => {
    setUserCoords({ lat, lng });
    setGeoEnabled(true);
    setGeoLabel(label);
    setGeoError(null);
    setFilters((f) => ({ ...f, sort: 'distance' }));
    setShowMap(true);
  }, []);

  const activeFilterCount = useMemo(() =>
    [filters.minRate, filters.maxRate, filters.rating, filters.city, filters.category, geoEnabled ? 'geo' : ''].filter(Boolean).length,
  [filters, geoEnabled]);

  /* ── GPS ─────────────────────────────────────────────────────── */
  const handleGeolocate = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError('La géolocalisation n\'est pas supportée par votre navigateur.');
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        applyCoords(pos.coords.latitude, pos.coords.longitude, 'GPS');
      },
      (err) => {
        setGeoLoading(false);
        const msgs = {
          1: 'Permission refusée. Autorisez la localisation dans les paramètres du navigateur.',
          2: 'Position introuvable. Essayez "Saisir une ville" ci-dessous.',
          3: 'Délai dépassé. Essayez "Saisir une ville" ci-dessous.',
        };
        setGeoError(msgs[err.code] || 'GPS indisponible. Utilisez la saisie manuelle.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [applyCoords]);

  /* ── Géocodage manuel (saisie d'adresse/ville) ───────────────── */
  const handleManualGeocode = useCallback(async (e) => {
    e?.preventDefault();
    const addr = addrInput.trim();
    if (!addr) return;
    setAddrLoading(true);
    setGeoError(null);
    try {
      const res = await userAPI.geocodeAddress(addr);
      applyCoords(res.data.latitude, res.data.longitude, addr);
      setAddrInput('');
    } catch {
      setGeoError(`Adresse "${addr}" introuvable. Essayez "Abidjan", "Dakar", "Paris"…`);
    } finally {
      setAddrLoading(false);
    }
  }, [addrInput, applyCoords]);

  const disableGeo = () => {
    setGeoEnabled(false);
    setUserCoords(null);
    setGeoError(null);
    setGeoLabel('');
    setFilters((f) => ({ ...f, sort: f.sort === 'distance' ? 'rating' : f.sort }));
  };

  /* ── Fetch ───────────────────────────────────────────────────── */
  const fetchProviders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { limit: 100 };
      if (filters.query)    params.query      = filters.query;
      if (filters.city)     params.city       = filters.city;
      if (filters.rating)   params.min_rating = filters.rating;
      if (filters.minRate)  params.min_price  = filters.minRate;
      if (filters.maxRate)  params.max_price  = filters.maxRate;
      if (filters.category) params.category   = filters.category;

      // Pass geo params to backend so distance_km comes back calculated
      if (geoEnabled && userCoords) {
        params.lat       = userCoords.lat;
        params.lng       = userCoords.lng;
        params.radius_km = filters.radius_km;
      }

      // Map sort
      if (filters.sort === 'distance' && geoEnabled) params.sort_by = 'distance';
      else if (filters.sort === 'rating')             params.sort_by = 'rating';
      else if (filters.sort === 'price_asc')          params.sort_by = 'price_asc';
      else if (filters.sort === 'price_desc')         params.sort_by = 'price_desc';

      const res = await userAPI.searchProviders(params);
      let results = res.data.results || [];

      // Client-side filters fallbacks
      if (filters.category) {
        const cat = filters.category.toLowerCase();
        results = results.filter((p) => {
          const inCategory     = (p.category      || '').toLowerCase().includes(cat);
          const inCategoryName = (p.category_name || '').toLowerCase().includes(cat);
          const inSkills       = (p.skills || []).some((s) => s.toLowerCase().includes(cat));
          return inCategory || inCategoryName || inSkills;
        });
      }
      if (filters.minRate) results = results.filter((p) => p.hourly_rate >= Number(filters.minRate));
      if (filters.maxRate) results = results.filter((p) => !p.hourly_rate || p.hourly_rate <= Number(filters.maxRate));
      if (filters.sort === 'price_asc')  results.sort((a, b) => (a.hourly_rate || 0) - (b.hourly_rate || 0));
      if (filters.sort === 'price_desc') results.sort((a, b) => (b.hourly_rate || 0) - (a.hourly_rate || 0));

      setProviders(results);
      setTotal(res.data.total || results.length);
    } catch {
      setError('Impossible de charger les prestataires. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  }, [filters, geoEnabled, userCoords]);

  useEffect(() => {
    const t = setTimeout(fetchProviders, 300);
    return () => clearTimeout(t);
  }, [fetchProviders]);

  /* ── Map center ─────────────────────────────────────────────── */
  const mapCenter = useMemo(() => {
    if (userCoords) return [userCoords.lat, userCoords.lng];
    const first = providers.find((p) => p.latitude && p.longitude);
    if (first) return [first.latitude, first.longitude];
    return [7.5, -5.0]; // Default: West Africa
  }, [userCoords, providers]);

  /* ── Providers with coords (for map) ───────────────────────── */
  const mappableProviders = useMemo(
    () => providers.filter((p) => p.latitude && p.longitude),
    [providers]
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* ── HERO ──────────────────────────────────────────────── */}
      <div className="bg-[#E0F2FE] pt-20 pb-8 px-6">
        <div className="max-w-container mx-auto">
          <div className="flex items-start justify-between gap-6 mb-6">
            <div>
              <h1 className="text-3xl font-black text-on-surface font-display mb-2">
                Services Informatiques <br className="hidden sm:block" />Professionnels
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-on-surface-variant">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-base text-secondary fill-icon">location_on</span>
                  Douala, Cameroun
                  <button className="text-teal font-semibold ml-1">Modifier</button>
                </span>
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-base text-secondary fill-icon">verified</span>
                  <span className="text-secondary font-semibold">{total} professionnels vérifiés</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-base text-amber-400 fill-icon">star</span>
                  Note moyenne: <span className="font-bold">4.8/5</span>
                </span>
              </div>
            </div>
            <div className="hidden md:flex flex-col items-end gap-2 shrink-0">

              <div className="flex flex-col items-end gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  {/* GPS button */}
                  <button
                    onClick={geoEnabled ? disableGeo : handleGeolocate}
                    disabled={geoLoading}
                    title={geoEnabled ? `Position : ${geoLabel} (${userCoords?.lat?.toFixed(3)}, ${userCoords?.lng?.toFixed(3)})` : 'Utiliser ma position GPS'}
                    className={clsx(
                      'flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all',
                      geoEnabled
                        ? 'bg-teal text-white hover:bg-teal-dark'
                        : 'bg-white border border-outline text-on-surface hover:border-teal hover:text-teal',
                      geoLoading && 'opacity-60 cursor-not-allowed',
                    )}
                  >
                    <span className={clsx('material-symbols-outlined text-[18px]', geoLoading && 'animate-spin')}
                      style={{ fontVariationSettings: geoEnabled ? "'FILL' 1" : "'FILL' 0" }}>
                      {geoLoading ? 'progress_activity' : 'my_location'}
                    </span>
                    {geoLoading ? 'Localisation…' : geoEnabled ? `📍 ${geoLabel || 'Ma position'}` : 'Ma position GPS'}
                  </button>

                  {/* Map toggle */}
                  <button
                    onClick={() => setShowMap((v) => !v)}
                    className={clsx(
                      'flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all',
                      showMap
                        ? 'bg-primary text-white'
                        : 'bg-white border border-outline text-on-surface hover:border-primary hover:text-primary',
                    )}
                  >
                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: showMap ? "'FILL' 1" : "'FILL' 0" }}>map</span>
                    {showMap ? 'Liste' : 'Carte'}
                  </button>

                  {/* Search bar */}
                  <div className="relative w-56">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">search</span>
                    <input
                      type="text"
                      value={filters.query}
                      onChange={(e) => setFilter('query', e.target.value)}
                      placeholder="Rechercher développeur, designer…"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-outline rounded-xl text-on-surface placeholder:text-slate-400 text-sm outline-none focus:border-teal transition-all"
                    />
                  </div>
                </div>

                {/* Manual address geocoding */}
                <form onSubmit={handleManualGeocode} className="flex items-center gap-2">
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[15px]">location_city</span>
                    <input
                      type="text"
                      value={addrInput}
                      onChange={(e) => setAddrInput(e.target.value)}
                      placeholder="Saisir une ville : Douala, Yaoundé…"
                      className="w-64 pl-8 pr-3 py-2 bg-white border border-outline rounded-lg text-on-surface placeholder:text-slate-400 text-xs outline-none focus:border-teal transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!addrInput.trim() || addrLoading}
                    className="flex items-center gap-1.5 px-3 py-2 bg-teal text-white rounded-lg text-xs font-semibold hover:bg-teal-dark disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <span className={clsx('material-symbols-outlined text-[14px]', addrLoading && 'animate-spin')}>
                      {addrLoading ? 'progress_activity' : 'arrow_forward'}
                    </span>
                    {addrLoading ? '' : 'Chercher ici'}
                  </button>
                </form>
              </div>
            </div>
            </div>{/* closes flex items-start justify-between */}

            {/* geo error */}
            {geoError && (
              <div className="mb-4 flex items-center gap-2 px-4 py-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                <span className="material-symbols-outlined text-[16px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
                {geoError}
              </div>
            )}

            {/* Search input row */}
            <div className="flex gap-3 mt-4 mb-5">
              <div className="relative flex-1 max-w-xl">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">search</span>
                <input
                  type="text"
                  value={filters.query}
                  onChange={(e) => setFilter('query', e.target.value)}
                  placeholder="Rechercher développeur, designer, technicien…"
                  className="w-full pl-12 pr-4 py-3 bg-white border border-outline rounded-xl text-on-surface placeholder:text-slate-400 text-sm outline-none focus:border-teal shadow-sm"
                />
              </div>
              <button
                onClick={fetchProviders}
                className="px-6 py-3 bg-teal text-white rounded-xl font-bold text-sm hover:bg-teal-dark transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-base">search</span>
                Rechercher
              </button>
            </div>

            {/* category chips */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {CATS.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setFilter('category', cat.value === filters.category ? '' : cat.value)}
                  className={clsx(
                    'flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all shrink-0',
                    filters.category === cat.value
                      ? 'bg-primary text-white shadow-sm'
                      : 'bg-white text-on-surface-variant border border-outline hover:border-teal hover:text-teal',
                  )}
                >
                  <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: filters.category === cat.value ? "'FILL' 1" : "'FILL' 0" }}>{cat.icon}</span>
                  {cat.label}
                </button>
              ))}
            </div>
        </div>
      </div>

        {/* ── CONTENT ─────────────────────────────────────────── */}
        <div className="max-w-container mx-auto px-6 py-8 flex gap-6">

          {/* filter panel */}
          <aside className="w-64 shrink-0 bg-white border border-outline rounded-2xl p-5 self-start sticky top-20">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-slate-600 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>filter_list</span>
                <h3 className="font-bold text-slate-800 text-sm">Filtres</h3>
                {activeFilterCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-primary-container text-white text-[10px] font-black flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              {activeFilterCount > 0 && (
                <button onClick={resetFilters} className="text-xs text-primary-container font-semibold hover:underline">
                  Réinitialiser
                </button>
              )}
            </div>

            <div className="space-y-6">
              {/* Geo radius (shown only when geo is active) */}
              {geoEnabled && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Rayon de recherche</label>
                  <div className="flex flex-wrap gap-1.5">
                    {RADIUS_OPTS.map((r) => (
                      <button
                        key={r}
                        onClick={() => setFilter('radius_km', r)}
                        className={clsx(
                          'px-3 py-1.5 rounded-full text-xs font-semibold transition-all',
                          filters.radius_km === r
                            ? 'bg-primary-container text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                        )}
                      >
                        {r} km
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Ville */}
              {!geoEnabled && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Ville</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                    <input
                      type="text"
                      value={filters.city}
                      onChange={(e) => setFilter('city', e.target.value)}
                      placeholder="Abidjan, Dakar…"
                      className="w-full pl-8 pr-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm outline-none focus:bg-white focus:border-primary-container focus:ring-1 focus:ring-primary-container/30 transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>
              )}

              {/* Tarif horaire */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tarif (FCFA/heure)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={filters.minRate}
                    onChange={(e) => setFilter('minRate', e.target.value)}
                    className="w-full py-2.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm outline-none focus:bg-white focus:border-primary-container transition-all text-center placeholder:text-slate-400"
                  />
                  <span className="text-slate-300 font-bold shrink-0">—</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={filters.maxRate}
                    onChange={(e) => setFilter('maxRate', e.target.value)}
                    className="w-full py-2.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm outline-none focus:bg-white focus:border-primary-container transition-all text-center placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Note minimale */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Note minimale</label>
                <div className="space-y-1.5">
                  {RATINGS.map((r) => (
                    <label
                      key={r.value}
                      onClick={() => setFilter('rating', filters.rating === r.value ? '' : r.value)}
                      className={clsx(
                        'flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-all',
                        filters.rating === r.value
                          ? 'bg-primary-container/8 border border-primary-container/20'
                          : 'hover:bg-slate-50',
                      )}
                    >
                      <div className="flex items-center gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <span key={i} className={clsx('material-symbols-outlined text-[13px]', i < Math.floor(Number(r.value)) ? 'text-amber-400' : 'text-slate-200')} style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                        ))}
                      </div>
                      <span className={clsx('text-xs font-semibold', filters.rating === r.value ? 'text-primary-container' : 'text-slate-600')}>
                        {r.label}
                      </span>
                      {filters.rating === r.value && (
                        <span className="ml-auto material-symbols-outlined text-primary-container text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      )}
                    </label>
                  ))}
                </div>
              </div>

              {/* Tri */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Trier par</label>
                <div className="space-y-1.5">
                  {SORT_OPTS
                    .filter((opt) => opt.value !== 'distance' || geoEnabled)
                    .map((opt) => (
                      <label
                        key={opt.value}
                        onClick={() => setFilter('sort', opt.value)}
                        className={clsx(
                          'flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-all',
                          filters.sort === opt.value
                            ? 'bg-primary-container/8 border border-primary-container/20'
                            : 'hover:bg-slate-50',
                        )}
                      >
                        <span className={clsx(
                          'w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0',
                          filters.sort === opt.value ? 'border-primary-container' : 'border-slate-300',
                        )}>
                          {filters.sort === opt.value && <span className="w-1.5 h-1.5 rounded-full bg-primary-container" />}
                        </span>
                        <span className="material-symbols-outlined text-[14px] text-slate-400">{opt.icon}</span>
                        <span className={clsx('text-xs font-semibold', filters.sort === opt.value ? 'text-primary-container' : 'text-slate-600')}>
                          {opt.label}
                        </span>
                      </label>
                    ))}
                </div>
              </div>

              {/* Verified info */}
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="material-symbols-outlined text-emerald-600 text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
                  <p className="text-sm font-bold text-emerald-800">Experts vérifiés</p>
                </div>
                <p className="text-xs text-emerald-700 leading-relaxed">
                  Tous les prestataires sont rigoureusement contrôlés et vérifiés avant d'apparaître sur la plateforme.
                </p>
              </div>
            </div>
          </aside>

          {/* main content area */}
          <div className="flex-1 flex flex-col min-w-0">

            {/* Map panel */}
            {showMap && (
              <div className="relative border-b border-slate-200" style={{ height: 380 }}>
                <MapContainer
                  center={mapCenter}
                  zoom={userCoords ? 11 : 5}
                  style={{ width: '100%', height: '100%' }}
                  scrollWheelZoom={true}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapFly lat={userCoords?.lat} lng={userCoords?.lng} />
                  <MapClickHandler onMapClick={(lat, lng) => applyCoords(lat, lng, `${lat.toFixed(3)}, ${lng.toFixed(3)}`)} />

                  {/* User location */}
                  {userCoords && (
                    <>
                      <Marker position={[userCoords.lat, userCoords.lng]} icon={USER_ICON}>
                        <Popup>
                          <div className="text-xs font-semibold text-blue-700">📍 Votre position</div>
                        </Popup>
                      </Marker>
                      <Circle
                        center={[userCoords.lat, userCoords.lng]}
                        radius={filters.radius_km * 1000}
                        pathOptions={{ color: '#1D4ED8', fillColor: '#1D4ED8', fillOpacity: 0.06, weight: 1.5, dashArray: '6 4' }}
                      />
                    </>
                  )}

                  {/* Provider markers */}
                  {mappableProviders.map((p) => (
                    <Marker key={p.id} position={[p.latitude, p.longitude]} icon={PROVIDER_ICON}>
                      <Popup>
                        <div className="min-w-[160px]">
                          <p className="font-bold text-slate-800 text-sm mb-0.5">{p.full_name || 'Prestataire'}</p>
                          <p className="text-xs text-slate-500 mb-1">{p.title || ''}</p>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-amber-500">★ {p.rating?.toFixed(1) || '—'}</span>
                            {p.distance_km != null && (
                              <span className="text-blue-600 font-semibold">
                                {p.distance_km < 1 ? `${Math.round(p.distance_km * 1000)} m` : `${p.distance_km.toFixed(1)} km`}
                              </span>
                            )}
                          </div>
                          <a href={`/provider/${p.id}`} className="mt-2 block text-center text-xs text-blue-600 font-semibold hover:underline">
                            Voir le profil →
                          </a>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>

                {/* Map overlay — position info */}
                {userCoords && geoLabel && (
                  <div className="absolute top-3 left-3 z-[1000] bg-white/95 backdrop-blur-sm rounded-xl px-3 py-2 shadow-sm text-xs text-slate-700 flex items-center gap-2 border border-slate-100">
                    <span className="material-symbols-outlined text-blue-600 text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>my_location</span>
                    <span><strong>{geoLabel}</strong></span>
                    <span className="text-slate-400 font-mono">{userCoords.lat.toFixed(4)}, {userCoords.lng.toFixed(4)}</span>
                  </div>
                )}

                {/* Map overlay — count + click hint */}
                <div className="absolute bottom-3 left-3 z-[1000] bg-white/90 backdrop-blur-sm rounded-xl px-3 py-2 shadow-sm text-xs text-slate-600 flex items-center gap-2 border border-slate-100">
                  <span className="w-3 h-3 rounded-full bg-primary-container inline-block shrink-0" />
                  {mappableProviders.length} prestataire{mappableProviders.length !== 1 ? 's' : ''} géolocalisé{mappableProviders.length !== 1 ? 's' : ''}
                  {userCoords && <> · rayon <strong>{filters.radius_km} km</strong></>}
                </div>
                <div className="absolute bottom-3 right-3 z-[1000] bg-white/80 backdrop-blur-sm rounded-lg px-2.5 py-1.5 shadow-sm text-[11px] text-slate-500 flex items-center gap-1.5 border border-slate-100">
                  <span className="material-symbols-outlined text-[13px]">touch_app</span>
                  Cliquez sur la carte pour placer votre position
                </div>
              </div>
            )}

            {/* results area */}
            <div className="flex-1">
              {/* results header */}
              <div className="flex items-center justify-between mb-5">
                <p className="text-sm text-slate-500">
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] animate-spin text-primary-container">progress_activity</span>
                      Recherche en cours…
                    </span>
                  ) : (
                    <>{total > 0
                      ? <><strong className="text-slate-800">{total}</strong> résultat{total > 1 ? 's' : ''}{geoEnabled && <span className="ml-1 text-blue-600 font-medium">· Près de moi ({filters.radius_km} km)</span>}</>
                      : 'Aucun résultat'}</>
                  )}
                </p>
                {activeFilterCount > 0 && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>filter_alt</span>
                    {activeFilterCount} filtre{activeFilterCount > 1 ? 's' : ''} actif{activeFilterCount > 1 ? 's' : ''}
                    <button onClick={resetFilters} className="text-primary-container font-semibold hover:underline">× Effacer</button>
                  </div>
                )}
              </div>

              {/* error */}
              {error && (
                <div className="mb-6 flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm">
                  <span className="material-symbols-outlined text-[18px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
                  {error}
                </div>
              )}

              {/* grid */}
              {loading ? (
                <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-4">
                  {[...Array(9)].map((_, i) => <CardSkeleton key={i} />)}
                </div>
              ) : providers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center mb-5">
                    <span className="material-symbols-outlined text-4xl text-slate-300">
                      {geoEnabled ? 'location_off' : 'search_off'}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-700 text-lg mb-2">Aucun prestataire trouvé</h3>
                  <p className="text-slate-400 text-sm max-w-xs">
                    {geoEnabled
                      ? `Aucun prestataire dans un rayon de ${filters.radius_km} km. Essayez d'augmenter le rayon.`
                      : 'Essayez d\'ajuster vos filtres ou votre recherche pour trouver des experts disponibles.'}
                  </p>
                  {geoEnabled ? (
                    <button
                      onClick={() => setFilter('radius_km', Math.min(filters.radius_km * 2, 100))}
                      className="mt-5 px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity"
                    >
                      Agrandir le rayon
                    </button>
                  ) : (
                    <button
                      onClick={resetFilters}
                      className="mt-5 px-5 py-2 bg-primary-container text-white rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity"
                    >
                      Réinitialiser les filtres
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-4">
                  {providers.map((p) => (
                    <ProviderCard
                      key={p.id}
                      provider={p}
                      highlighted={hoveredId === p.id}
                      onHover={showMap ? setHoveredId : null}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      <Footer />
    </div>
  );
}
