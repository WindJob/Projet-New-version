import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { MapContainer, TileLayer, Marker, Circle, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import clsx from 'clsx';
import Sidebar from '../components/Sidebar';
import { userAPI, messageAPI } from '../services/api';

/* ── Leaflet default icon fix ────────────────────────────────────── */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl:       require('leaflet/dist/images/marker-icon.png'),
  shadowUrl:     require('leaflet/dist/images/marker-shadow.png'),
});

/* ── Constants ───────────────────────────────────────────────────── */
const ABIDJAN     = { lat: 5.3484, lng: -4.0266 };
const MAX_SHOWN   = 15;
const SERPAPI_KEY = process.env.REACT_APP_SERPAPI_KEY;

const CATEGORIES = [
  { key: 'all',       label: 'Tous',        icon: 'public'         },
  { key: 'health',    label: 'Santé',        icon: 'local_hospital' },
  { key: 'electric',  label: 'Électricité',  icon: 'bolt'           },
  { key: 'plumber',   label: 'Plomberie',    icon: 'plumbing'       },
  { key: 'locksmith', label: 'Serrurerie',   icon: 'lock_open'      },
  { key: 'transport', label: 'Transport',    icon: 'local_taxi'     },
  { key: 'tech',      label: 'Tech & Dev',   icon: 'code'           },
  { key: 'legal',     label: 'Juridique',    icon: 'gavel'          },
  { key: 'security',  label: 'Sécurité',     icon: 'shield'         },
  { key: 'medical',   label: 'Paramédical',  icon: 'emergency'      },
];

/* ── Emergency AI Knowledge Base ─────────────────────────────────── */
const EMERGENCY_KB = [
  {
    patterns: [/fuite|plomb|eau.*tuyau|tuyau.*eau|robinet|canalisation|inondation|dégât.*eau/i],
    category: 'plumber',
    answer: `**Fuite d'eau — premiers gestes immédiats :**

1. Coupez l'arrivée d'eau principale (vanne générale, souvent sous l'évier ou à l'entrée)
2. Ouvrez les robinets pour vider les canalisations et réduire la pression
3. Protégez les appareils électriques et soulevez les objets au sol
4. Photographiez les dégâts pour votre assurance habitation
5. Si vous êtes en immeuble, avertissez le gardien et les voisins en-dessous

Contactez un plombier d'urgence disponible ci-dessous.`,
  },
  {
    patterns: [/électric|électrique|courant.*coupé|panne.*lumière|lumière.*panne|disjoncteur|court.circuit|étincelle|odeur.*brûlé|brûlé.*odeur/i],
    category: 'electric',
    answer: `**Urgence électrique — premiers gestes :**

1. Coupez le disjoncteur général immédiatement sans attendre
2. Ne touchez jamais un câble nu ou un appareil sous tension
3. En cas de feu électrique : n'utilisez surtout pas d'eau — extincteur CO₂ uniquement
4. Si odeur de brûlé : aérez la pièce et restez à distance des prises et câbles
5. N'allumez aucun interrupteur tant que la cause n'est pas identifiée

Un électricien certifié disponible peut intervenir immédiatement.`,
  },
  {
    patterns: [/serrur|porte.*bloqué|bloqué.*porte|clé.*perdu|enfermé|coincé.*porte|porte.*coincé|accès.*impossible|porte.*cassé/i],
    category: 'locksmith',
    answer: `**Porte bloquée — à faire en attendant le serrurier :**

1. Ne forcez pas la serrure, vous risquez de l'endommager davantage
2. Vérifiez les autres accès possibles (fenêtre du rez-de-chaussée, porte de service)
3. Contactez le gardien ou le syndic si vous êtes en immeuble
4. Préparez une pièce d'identité — le serrurier peut vous la demander
5. Choisissez un serrurier certifié pour éviter les arnaques tarifaires

Un serrurier MENWork vérifié peut intervenir rapidement ci-dessous.`,
  },
  {
    patterns: [/médecin|docteur|santé|fièvre|douleur|blessé|blessure|urgence.*médical|malaise|accident.*personne|inconscient/i],
    category: 'health',
    answer: `**Urgence médicale — premiers réflexes :**

• En cas de danger vital immédiat : appelez le **15 (SAMU)** ou **18 (Pompiers)**
• Restez calme, parlez à la personne pour la rassurer
• Ne déplacez pas un blessé sauf danger immédiat (feu, eau, effondrement)
• Si inconscient et respire : position latérale de sécurité (PLS)
• Si inconscient et ne respire pas : débutez le massage cardiaque (30 compressions + 2 insufflations)

Contactez un médecin ou paramédical disponible ci-dessous.`,
  },
  {
    patterns: [/voiture.*panne|panne.*voiture|véhicule.*arrêté|moteur.*calé|accident.*voiture|collision|pneu.*crevé/i],
    category: 'transport',
    answer: `**Panne ou accident de véhicule — premiers gestes :**

1. Activez les feux de détresse immédiatement
2. Garez-vous en sécurité sur le côté de la route ou une aire de stationnement
3. Sortez du véhicule par le côté opposé à la circulation
4. Placez le triangle de signalisation à 30 mètres en amont
5. En cas d'accident avec blessé : appelez le **18** et ne déplacez pas les victimes

Un service de transport ou de dépannage disponible ci-dessous.`,
  },
  {
    patterns: [/vol|cambriolage|intrusion|agression|menace|effraction|suspect|danger.*sécurité|sécurité.*danger/i],
    category: 'security',
    answer: `**Situation de sécurité — conduite à tenir :**

• En cas de danger immédiat : appelez la **Police (17)** ou la **Gendarmerie (111)**
• Ne confrontez pas l'intrus — votre vie vaut plus que vos biens
• Éloignez-vous discrètement et attendez dans un lieu sûr
• Mémorisez les descriptions : signalement, véhicule, direction de fuite
• Après l'incident : déposez une plainte et contactez votre assurance

Un agent de sécurité disponible peut sécuriser votre site ci-dessous.`,
  },
];

function matchEmergencyKB(message) {
  for (const e of EMERGENCY_KB) {
    if (e.patterns.some((p) => p.test(message))) return e;
  }
  return null;
}

function detectCategory(text) {
  const t = text.toLowerCase();
  if (/plombier|plomberie|fuite|tuyau/.test(t))              return 'plumber';
  if (/électricien|électrique|courant|disjoncteur/.test(t))  return 'electric';
  if (/serrurier|serrure|porte bloquée/.test(t))             return 'locksmith';
  if (/infirmier|paramédical|urgentiste|ambulance/.test(t))  return 'medical';
  if (/médecin|docteur|santé/.test(t))                       return 'health';
  if (/chauffeur|transport|taxi|véhicule/.test(t))           return 'transport';
  if (/sécurité|agent|gardien/.test(t))                      return 'security';
  return null;
}

async function fetchEmergencyAI(description) {
  const params = new URLSearchParams({
    engine:  'google_ai_mode',
    q:       `urgence ${description} premiers gestes que faire immédiatement`,
    api_key: SERPAPI_KEY,
    hl:      'fr',
  });
  const res = await fetch(`https://serpapi.com/search.json?${params}`);
  if (!res.ok) throw new Error(`SerpAPI ${res.status}`);
  const data = await res.json();

  if (data.ai_overview?.text_blocks?.length > 0) {
    const paragraphs = [];
    for (const block of data.ai_overview.text_blocks) {
      if (block.type === 'paragraph' || !block.type) {
        const t = block.snippet || block.text || '';
        if (t) paragraphs.push(t);
      } else if (block.type === 'list' && block.items?.length) {
        paragraphs.push(block.items.map((it) => `• ${it.snippet || it.title || it.text || it}`).join('\n'));
      }
    }
    if (paragraphs.length > 0) {
      const text = paragraphs.join('\n\n');
      return { text, engine: 'google_ai', category: detectCategory(text) };
    }
  }
  if (data.answer_box?.answer || data.answer_box?.snippet) {
    const text = data.answer_box.answer || data.answer_box.snippet;
    return { text, engine: 'answer_box', category: detectCategory(text) };
  }
  if (data.organic_results?.length > 0) {
    const snippets = data.organic_results.slice(0, 2).map((r) => r.snippet).filter(Boolean);
    if (snippets.length > 0) {
      const text = snippets.join('\n\n');
      return { text, engine: 'organic', category: detectCategory(text) };
    }
  }
  return null;
}

/* ── Rich text renderer (emergency dark theme) ───────────────────── */
function RichText({ content }) {
  const renderInline = (text) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((p, i) =>
      p.startsWith('**') && p.endsWith('**')
        ? <strong key={i} className="font-semibold text-white">{p.slice(2, -2)}</strong>
        : <span key={i} className="text-slate-300">{p}</span>
    );
  };

  return (
    <div className="space-y-1">
      {content.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        if (/^(\d+)\.\s/.test(line)) {
          const m = line.match(/^(\d+)\.\s+(.*)/);
          return (
            <div key={i} className="flex items-start gap-2 text-sm leading-relaxed">
              <span className="text-red-400 font-black shrink-0 min-w-[18px] mt-0.5">{m[1]}.</span>
              <span>{renderInline(m[2])}</span>
            </div>
          );
        }
        if (/^[•-]\s/.test(line)) {
          return (
            <div key={i} className="flex items-start gap-2 text-sm leading-relaxed">
              <span className="text-red-400 shrink-0 mt-1.5 text-[8px]">●</span>
              <span className="text-slate-300">{renderInline(line.replace(/^[•-]\s/, ''))}</span>
            </div>
          );
        }
        return <p key={i} className="text-sm leading-relaxed">{renderInline(line)}</p>;
      })}
    </div>
  );
}

/* ── Mock providers ──────────────────────────────────────────────── */
const buildMock = (c) => [
  { id:'m1',  full_name:'Dr. Aminata Bah',      title:'Médecin Généraliste',     category:'health',    available:true,  rating:4.9, total_reviews:142, phone:'+225 05 98 76 54', hourly_rate:15000, lat:c.lat+0.006, lng:c.lng-0.003 },
  { id:'m2',  full_name:'Kwame Asante',          title:'Plombier Urgence 24h',    category:'plumber',   available:true,  rating:4.8, total_reviews:87,  phone:'+225 07 12 34 56', hourly_rate:8000,  lat:c.lat-0.004, lng:c.lng+0.007 },
  { id:'m3',  full_name:'Marie-France Koffi',    title:'Serrurier 24h/24',        category:'locksmith', available:true,  rating:5.0, total_reviews:38,  phone:'+225 01 23 45 67', hourly_rate:12000, lat:c.lat+0.009, lng:c.lng-0.008 },
  { id:'m4',  full_name:'Ibrahim Coulibaly',     title:'Électricien Certifié',    category:'electric',  available:false, rating:4.7, total_reviews:63,  phone:'+225 07 55 44 33', hourly_rate:10000, lat:c.lat-0.011, lng:c.lng+0.005 },
  { id:'m5',  full_name:'Moussa Diarra',         title:'Chauffeur VTC Premium',   category:'transport', available:true,  rating:4.6, total_reviews:211, phone:'+225 07 77 88 99', hourly_rate:5000,  lat:c.lat+0.003, lng:c.lng+0.013 },
  { id:'m6',  full_name:'Aya Traoré',            title:'Développeuse Full-Stack', category:'tech',      available:true,  rating:4.9, total_reviews:56,  phone:'+225 07 34 56 78', hourly_rate:20000, lat:c.lat-0.008, lng:c.lng-0.001 },
  { id:'m7',  full_name:'Kofi Mensah',           title:'Consultant Juridique',    category:'legal',     available:false, rating:4.5, total_reviews:29,  phone:'+225 05 67 89 01', hourly_rate:25000, lat:c.lat+0.007, lng:c.lng-0.015 },
  { id:'m8',  full_name:'Fatou Diallo',          title:'Infirmière Diplômée',     category:'medical',   available:true,  rating:4.8, total_reviews:74,  phone:'+225 07 11 22 33', hourly_rate:9000,  lat:c.lat-0.013, lng:c.lng+0.006 },
  { id:'m9',  full_name:'Seydou Koné',           title:'Agent de Sécurité',       category:'security',  available:true,  rating:4.6, total_reviews:45,  phone:'+225 07 44 55 66', hourly_rate:7000,  lat:c.lat+0.014, lng:c.lng+0.009 },
  { id:'m10', full_name:'Aïssatou Ndiaye',       title:'Pharmacienne',            category:'health',    available:false, rating:4.9, total_reviews:91,  phone:'+225 05 33 44 55', hourly_rate:11000, lat:c.lat-0.006, lng:c.lng-0.012 },
  { id:'m11', full_name:'Cheick Oumar Sanogo',   title:'Électricien Industriel',  category:'electric',  available:true,  rating:4.4, total_reviews:33,  phone:'+225 07 88 99 00', hourly_rate:13000, lat:c.lat+0.016, lng:c.lng-0.004 },
  { id:'m12', full_name:'Dr. Paul Atta',         title:'Urgentiste',              category:'medical',   available:true,  rating:5.0, total_reviews:118, phone:'+225 05 22 33 44', hourly_rate:20000, lat:c.lat-0.003, lng:c.lng+0.016 },
  { id:'m13', full_name:'Yéo Mariam',            title:'Ambulancière',            category:'health',    available:true,  rating:4.7, total_reviews:52,  phone:'+225 07 66 77 88', hourly_rate:8000,  lat:c.lat+0.011, lng:c.lng+0.003 },
  { id:'m14', full_name:'Bakary Traoré',         title:'Chauffeur Ambulance',     category:'transport', available:false, rating:4.5, total_reviews:67,  phone:'+225 05 11 22 33', hourly_rate:6000,  lat:c.lat-0.015, lng:c.lng-0.007 },
  { id:'m15', full_name:'Aminata Kouyaté',       title:'Garde du Corps',          category:'security',  available:true,  rating:4.8, total_reviews:28,  phone:'+225 07 99 00 11', hourly_rate:15000, lat:c.lat+0.002, lng:c.lng-0.018 },
];

/* ── Helpers ─────────────────────────────────────────────────────── */
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371, r = Math.PI / 180;
  const dL = (lat2-lat1)*r, dN = (lng2-lng1)*r;
  const a = Math.sin(dL/2)**2 + Math.cos(lat1*r)*Math.cos(lat2*r)*Math.sin(dN/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}
const fmtDist = (km) => km < 1 ? `${Math.round(km*1000)} m` : `${km.toFixed(1)} km`;
const fmtETA  = (km) => {
  const min = Math.round(km / 0.5 * 10);
  if (min < 5)  return '< 5 min';
  if (min < 60) return `~${min} min`;
  return `~${Math.floor(min/60)}h${min%60>0?String(min%60).padStart(2,'0'):''}`;
};

/* ── Leaflet icons ───────────────────────────────────────────────── */
const makeProviderIcon = (available, selected = false, rank = 0) => L.divIcon({
  className: '',
  html: `
    <div style="position:relative; width:${selected?44:34}px; height:${selected?44:34}px;">
      ${selected ? `<div style="position:absolute;inset:-5px;border-radius:50%;border:2px solid rgba(239,68,68,0.6);opacity:0.8;"></div>` : ''}
      <div style="
        width:100%; height:100%;
        background:${available ? (selected?'#059669':'#10b981') : '#475569'};
        border:${selected?'3.5px':'2.5px'} solid white;
        border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);
        box-shadow:0 4px 14px rgba(0,0,0,0.6)${selected?', 0 0 0 4px rgba(239,68,68,0.3)':''};
      ">
        <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;transform:rotate(45deg);">
          <span style="font-size:${selected?11:9}px;font-weight:900;color:white;line-height:1;">${rank>0?rank:'•'}</span>
        </div>
      </div>
    </div>`,
  iconSize:    [selected?44:34, selected?44:34],
  iconAnchor:  [selected?22:17, selected?44:34],
  popupAnchor: [0, selected?-46:-36],
});

const USER_ICON = L.divIcon({
  className: '',
  html: `
    <div style="width:28px;height:28px;position:relative;">
      <div style="position:absolute;inset:-10px;border-radius:50%;background:rgba(59,130,246,0.15);border:1.5px solid rgba(59,130,246,0.25);"></div>
      <div style="position:absolute;inset:-4px;border-radius:50%;background:rgba(59,130,246,0.2);"></div>
      <div style="position:absolute;inset:0;border-radius:50%;background:#3b82f6;border:3px solid white;box-shadow:0 3px 12px rgba(59,130,246,0.6);"></div>
      <div style="position:absolute;inset:0;border-radius:50%;display:flex;align-items:center;justify-content:center;">
        <div style="width:6px;height:6px;border-radius:50%;background:white;"></div>
      </div>
    </div>`,
  iconSize:   [28, 28],
  iconAnchor: [14, 14],
});

/* ── MapController ───────────────────────────────────────────────── */
function MapController({ target }) {
  const map = useMap();
  const prev = useRef(null);
  useEffect(() => {
    if (!target) return;
    const key = `${target.lat},${target.lng},${target.zoom}`;
    if (prev.current === key) return;
    prev.current = key;
    map.flyTo([target.lat, target.lng], target.zoom ?? 14, { duration: 1.2, easeLinearity: 0.4 });
  }, [target, map]);
  return null;
}

/* ── Provider card ───────────────────────────────────────────────── */
function ProviderCard({ p, rank, selected, onClick, onContact, cardRef }) {
  const initials = p.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'PR';
  const eta = p.distance !== undefined ? fmtETA(p.distance) : null;

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      className={clsx(
        'flex-shrink-0 w-[288px] flex flex-col rounded-2xl border cursor-pointer transition-all duration-200 select-none overflow-hidden',
        selected
          ? 'bg-gradient-to-b from-slate-700/80 to-slate-800/90 border-red-500/50 shadow-xl shadow-red-500/10 scale-[1.02]'
          : 'bg-slate-800/70 border-slate-700/40 hover:bg-slate-700/60 hover:border-slate-600/60 hover:shadow-lg'
      )}
    >
      {/* top stripe */}
      <div className={clsx(
        'h-0.5 w-full',
        selected ? 'bg-gradient-to-r from-red-500 to-red-400' :
        p.available ? 'bg-gradient-to-r from-emerald-500/60 to-emerald-400/40' : 'bg-slate-700'
      )} />

      <div className="p-4 flex flex-col gap-3">

        {/* header row */}
        <div className="flex items-start gap-3">
          <div className={clsx(
            'w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] font-black mt-0.5',
            rank === 1 ? 'bg-amber-400 text-amber-900' :
            rank === 2 ? 'bg-slate-300 text-slate-700' :
            rank === 3 ? 'bg-amber-700/60 text-amber-200' :
            'bg-slate-700 text-slate-400'
          )}>
            {rank}
          </div>

          <div className="relative shrink-0">
            {p.avatar_url
              ? <img src={p.avatar_url} alt={p.full_name} className="w-11 h-11 rounded-xl object-cover ring-2 ring-slate-600" />
              : <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center text-white font-black text-sm ring-2 ring-slate-600">
                  {initials}
                </div>
            }
            <span className={clsx(
              'absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-slate-800',
              p.available ? 'bg-emerald-400' : 'bg-slate-500'
            )} />
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-bold text-white text-sm truncate leading-tight">{p.full_name}</p>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">{p.title}</p>
            <span className={clsx(
              'inline-flex items-center gap-1 mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full border',
              p.available
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25'
                : 'bg-slate-700/80 text-slate-500 border-slate-600/50'
            )}>
              <span className={clsx('w-1.5 h-1.5 rounded-full', p.available ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500')} />
              {p.available ? 'Disponible' : 'Occupé'}
            </span>
          </div>
        </div>

        {/* metrics */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-slate-900/50 rounded-lg px-2 py-1.5 text-center">
            <div className="flex items-center justify-center gap-0.5 mb-0.5">
              <span className="material-symbols-outlined text-amber-400 text-[11px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
              <span className="text-white font-black text-xs">{(p.rating||0).toFixed(1)}</span>
            </div>
            <p className="text-[9px] text-slate-500">{p.total_reviews||0} avis</p>
          </div>
          {p.distance !== undefined ? (
            <div className="bg-slate-900/50 rounded-lg px-2 py-1.5 text-center">
              <p className="text-white font-black text-xs mb-0.5">{fmtDist(p.distance)}</p>
              <p className="text-[9px] text-slate-500">distance</p>
            </div>
          ) : (
            <div className="bg-slate-900/50 rounded-lg px-2 py-1.5 text-center">
              <p className="text-slate-500 text-xs">—</p>
            </div>
          )}
          {eta ? (
            <div className="bg-slate-900/50 rounded-lg px-2 py-1.5 text-center">
              <p className="text-blue-400 font-black text-xs mb-0.5">{eta}</p>
              <p className="text-[9px] text-slate-500">arrivée</p>
            </div>
          ) : (
            <div className="bg-slate-900/50 rounded-lg px-2 py-1.5 text-center">
              <p className="text-white font-bold text-[10px] mb-0.5">{(p.hourly_rate||0).toLocaleString('fr-FR')}</p>
              <p className="text-[9px] text-slate-500">FCFA/h</p>
            </div>
          )}
        </div>

        {/* actions */}
        <div className="flex gap-2">
          {p.phone && (
            <a
              href={`tel:${p.phone}`}
              onClick={(e) => e.stopPropagation()}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 border border-emerald-600/30 transition-all active:scale-95"
            >
              <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>call</span>
              Appeler
            </a>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onContact(p); }}
            className={clsx(
              'flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-slate-700/70 text-slate-300 hover:bg-slate-600 hover:text-white border border-slate-600/50 transition-all active:scale-95',
              p.phone ? 'px-3' : 'flex-1'
            )}
          >
            <span className="material-symbols-outlined text-[14px]">chat</span>
            {!p.phone && 'Message'}
          </button>
        </div>

        {/* phone number display */}
        {p.phone && (
          <p className="text-center text-[10px] text-slate-600 font-mono -mt-1">{p.phone}</p>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   Main component
══════════════════════════════════════════════════════════════════ */
export default function EmergencyMode() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector((s) => s.auth);

  /* GPS */
  const [position,    setPosition]    = useState(null);
  const [gpsStatus,   setGpsStatus]   = useState('pending');
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const watchIdRef       = useRef(null);
  const hasFlewToUserRef = useRef(false);

  /* providers */
  const [providers,  setProviders]  = useState([]);
  const [loadingP,   setLoadingP]   = useState(false);
  const [dataSource, setDataSource] = useState(null);
  const lastFetchRef = useRef(null);

  /* UI */
  const [category,  setCategory]  = useState('all');
  const [selected,  setSelected]  = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const cardRefs = useRef({});
  const sheetRef = useRef(null);

  /* AI Triage */
  const [showAiTriage, setShowAiTriage] = useState(false);
  const [aiInput,      setAiInput]      = useState('');
  const [aiAdvice,     setAiAdvice]     = useState(null);
  const [aiLoading,    setAiLoading]    = useState(false);
  const aiInputRef = useRef(null);

  /* ── GPS watch ── */
  useEffect(() => {
    if (!navigator.geolocation) { setGpsStatus('unavailable'); return; }
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsAccuracy(pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null);
        setGpsStatus('active');
      },
      () => setGpsStatus('denied'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );
    return () => { if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current); };
  }, []);

  useEffect(() => {
    if (position && !hasFlewToUserRef.current) {
      hasFlewToUserRef.current = true;
      setFlyTarget({ lat: position.lat, lng: position.lng, zoom: 14 });
    }
  }, [position]);

  /* ── focus AI input when panel opens ── */
  useEffect(() => {
    if (showAiTriage && !aiAdvice) setTimeout(() => aiInputRef.current?.focus(), 80);
  }, [showAiTriage, aiAdvice]);

  /* ── fetch providers ── */
  const fetchProviders = useCallback(async (pos) => {
    setLoadingP(true);
    try {
      const res = await userAPI.searchProviders({ lat: pos.lat, lng: pos.lng, radius: 20, limit: 30, sort: 'distance' });
      const raw = res.data?.results || res.data || [];
      if (raw.length > 0) {
        const withDist = raw
          .map((p) => ({ ...p, distance: (p.lat && p.lng) ? haversineKm(pos.lat, pos.lng, p.lat, p.lng) : undefined }))
          .sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999))
          .slice(0, MAX_SHOWN);
        setProviders(withDist);
        setDataSource('api');
        return;
      }
    } catch { /* fall through */ }

    const center = pos || ABIDJAN;
    const mocked = buildMock(center)
      .map((p) => ({ ...p, distance: haversineKm(center.lat, center.lng, p.lat, p.lng) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, MAX_SHOWN);
    setProviders(mocked);
    setDataSource('mock');
  }, []);

  useEffect(() => {
    if (!position) return;
    const prev = lastFetchRef.current;
    if (prev && haversineKm(position.lat, position.lng, prev.lat, prev.lng) < 0.15) return;
    const t = setTimeout(() => { fetchProviders(position); lastFetchRef.current = position; }, 800);
    return () => clearTimeout(t);
  }, [position, fetchProviders]);

  useEffect(() => {
    if (providers.length === 0) fetchProviders(ABIDJAN);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── AI Triage ── */
  const handleAiTriage = useCallback(async () => {
    const q = aiInput.trim();
    if (!q || aiLoading) return;
    setAiLoading(true);
    try {
      const kb = matchEmergencyKB(q);
      if (kb) {
        setAiAdvice({ text: kb.answer, engine: 'kb', category: kb.category });
        if (kb.category) setCategory(kb.category);
      } else {
        const result = await fetchEmergencyAI(q);
        if (result?.text) {
          setAiAdvice(result);
          if (result.category) setCategory(result.category);
        } else {
          setAiAdvice({
            text: 'Je n\'ai pas trouvé de conseils spécifiques pour cette situation.\n\n• En cas de danger vital : appelez le **15 (SAMU)** ou **18 (Pompiers)**\n• Pour toute urgence sécuritaire : appelez le **17 (Police)**\n\nConsultez les prestataires disponibles ci-dessous.',
            engine: 'fallback',
            category: null,
          });
        }
      }
    } catch {
      setAiAdvice({
        text: 'Le service IA est momentanément indisponible.\n\n• Urgence médicale : **15 (SAMU)** ou **18 (Pompiers)**\n• Urgence sécuritaire : **17 (Police)**\n\nContactez directement un prestataire ci-dessous.',
        engine: 'error',
        category: null,
      });
    } finally {
      setAiLoading(false);
    }
  }, [aiInput, aiLoading]);

  const resetAiTriage = useCallback(() => {
    setAiAdvice(null);
    setAiInput('');
  }, []);

  /* ── Select provider ── */
  const handleSelect = useCallback((p) => {
    setSelected((prev) => {
      const next = prev?.id === p.id ? null : p;
      if (next?.lat && next?.lng) setFlyTarget({ lat: next.lat, lng: next.lng, zoom: 15 });
      return next;
    });
    setTimeout(() => {
      const el = cardRefs.current[p.id];
      if (el && sheetRef.current) el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }, 120);
  }, []);

  /* ── Contact ── */
  const handleContact = useCallback(async (p) => {
    if (!isAuthenticated) { navigate('/login'); return; }
    try {
      const res = await messageAPI.createConversation({
        participant1_id: user?.id,
        participant2_id: p.user_id || p.id,
        subject: `🚨 Urgence — ${p.full_name}`,
      });
      navigate('/messages', { state: { convId: res.data.id } });
    } catch { /* silent */ }
  }, [isAuthenticated, navigate, user]);

  const handleRecenter = useCallback(() => {
    const pos = position || ABIDJAN;
    setFlyTarget({ lat: pos.lat, lng: pos.lng, zoom: 14 });
  }, [position]);

  /* ── Derived ── */
  const filtered = useMemo(() =>
    category === 'all' ? providers : providers.filter((p) => p.category === category),
  [providers, category]);

  const availCount = useMemo(() => filtered.filter((p) => p.available).length, [filtered]);

  const catCounts = useMemo(() => {
    const m = {};
    providers.forEach((p) => { m[p.category] = (m[p.category] || 0) + 1; });
    return m;
  }, [providers]);

  const GPS_INFO = {
    pending:     { label: 'Localisation en cours…',              color: 'text-amber-400',   dot: 'bg-amber-400',   pulse: true  },
    active:      { label: 'GPS actif',                           color: 'text-emerald-400', dot: 'bg-emerald-400', pulse: true  },
    denied:      { label: 'GPS refusé — position approximative', color: 'text-red-400',     dot: 'bg-red-500',     pulse: false },
    unavailable: { label: 'GPS non disponible',                  color: 'text-slate-500',   dot: 'bg-slate-600',   pulse: false },
  };
  const gpsInfo = GPS_INFO[gpsStatus] || GPS_INFO.pending;

  const aiPanelOpen = showAiTriage || !!aiAdvice;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950">
      <Sidebar />

      <div className="ml-60 flex-1 flex flex-col h-screen overflow-hidden">

        {/* ══ HEADER ══════════════════════════════════════════════ */}
        <header className="shrink-0 bg-slate-950/98 border-b border-slate-800/80 z-[1000] relative">

          {/* top bar */}
          <div className="flex items-center justify-between px-5 py-3 gap-4">

            <div className="flex items-center gap-3 min-w-0">
              <button onClick={() => navigate('/client/dashboard')}
                className="p-2 hover:bg-slate-800 rounded-xl transition-colors text-slate-500 hover:text-white shrink-0">
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              </button>
              <div className="w-px h-6 bg-slate-800 shrink-0" />

              <div className="relative shrink-0">
                <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-600/30 flex items-center justify-center">
                  <span className="material-symbols-outlined text-red-400 text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>emergency</span>
                </div>
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 border-2 border-slate-950 animate-pulse" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="font-display font-black text-white text-base leading-none tracking-tight">Mode Urgence</h1>
                  <span className="text-[9px] font-black text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full tracking-widest uppercase shrink-0">24h/24</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', gpsInfo.dot, gpsInfo.pulse && 'animate-pulse')} />
                  <p className={clsx('text-[11px] font-medium', gpsInfo.color)}>
                    {gpsInfo.label}
                    {gpsStatus === 'active' && position && (
                      <span className="text-slate-500 ml-1">
                        {position.lat.toFixed(4)}, {position.lng.toFixed(4)}
                        {gpsAccuracy && ` · ±${gpsAccuracy}m`}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {loadingP && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700/50 rounded-xl">
                  <span className="material-symbols-outlined text-[13px] text-blue-400 animate-spin">progress_activity</span>
                  <span className="text-[11px] text-slate-400 font-medium">Actualisation</span>
                </div>
              )}

              <div className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="text-emerald-400 text-xs font-bold">{availCount} dispo{availCount > 1 ? 's' : ''}</span>
              </div>

              <div className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800/80 border border-slate-700/60 rounded-xl">
                <span className="material-symbols-outlined text-slate-400 text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>groups</span>
                <span className="text-slate-300 text-xs font-bold">{filtered.length} / {MAX_SHOWN}</span>
              </div>

              {dataSource === 'mock' && (
                <div className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                  <span className="material-symbols-outlined text-amber-400 text-[12px]">science</span>
                  <span className="text-amber-400 text-[10px] font-bold">Démo</span>
                </div>
              )}
            </div>
          </div>

          {/* category chips */}
          <div className="flex gap-2 overflow-x-auto px-5 pb-3 scrollbar-hide">
            {CATEGORIES.map((cat) => {
              const count = cat.key === 'all' ? providers.length : (catCounts[cat.key] || 0);
              return (
                <button
                  key={cat.key}
                  onClick={() => { setCategory(cat.key); setSelected(null); }}
                  className={clsx(
                    'flex items-center gap-1.5 pl-3 pr-3.5 py-1.5 rounded-full whitespace-nowrap text-[11px] font-bold transition-all shrink-0',
                    category === cat.key
                      ? 'bg-red-600 text-white shadow-lg shadow-red-700/30'
                      : 'bg-slate-800/80 text-slate-400 border border-slate-700/60 hover:bg-slate-700 hover:text-white'
                  )}
                >
                  <span className="material-symbols-outlined text-[12px]"
                    style={{ fontVariationSettings: category === cat.key ? "'FILL' 1" : "'FILL' 0" }}>
                    {cat.icon}
                  </span>
                  {cat.label}
                  {count > 0 && (
                    <span className={clsx(
                      'ml-0.5 text-[9px] font-black px-1.5 py-0.5 rounded-full',
                      category === cat.key ? 'bg-white/20 text-white' : 'bg-slate-700 text-slate-400'
                    )}>{count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </header>

        {/* ══ MAP ════════════════════════════════════════════════ */}
        <div className="flex-1 relative" style={{ zIndex: 0 }}>
          <MapContainer
            center={[ABIDJAN.lat, ABIDJAN.lng]}
            zoom={13}
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
            attributionControl={false}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              subdomains="abcd"
              maxZoom={19}
            />

            {position && (
              <>
                <Marker position={[position.lat, position.lng]} icon={USER_ICON} zIndexOffset={200}>
                  <Popup>
                    <div style={{ fontFamily:'sans-serif', fontSize:12, minWidth:130 }}>
                      <strong style={{ color:'#3b82f6', fontSize:13 }}>📍 Votre position</strong>
                      <div style={{ color:'#64748b', marginTop:4, fontSize:11 }}>
                        {position.lat.toFixed(5)}, {position.lng.toFixed(5)}
                      </div>
                      {gpsAccuracy && (
                        <div style={{ color:'#94a3b8', marginTop:2, fontSize:10 }}>Précision : ±{gpsAccuracy} m</div>
                      )}
                    </div>
                  </Popup>
                </Marker>
                {gpsAccuracy && gpsAccuracy > 50 && (
                  <Circle center={[position.lat, position.lng]} radius={gpsAccuracy}
                    pathOptions={{ color:'#3b82f6', fillColor:'#3b82f6', fillOpacity:0.06, weight:1, opacity:0.4, dashArray:'4 4' }} />
                )}
                <Circle center={[position.lat, position.lng]} radius={1000}
                  pathOptions={{ color:'#3b82f6', fillColor:'#3b82f6', fillOpacity:0.04, weight:1, opacity:0.2 }} />
                <Circle center={[position.lat, position.lng]} radius={3000}
                  pathOptions={{ color:'#3b82f6', fillColor:'transparent', fillOpacity:0, weight:0.8, opacity:0.12 }} />
              </>
            )}

            {filtered.map((p, idx) => p.lat && p.lng ? (
              <Marker
                key={p.id}
                position={[p.lat, p.lng]}
                icon={makeProviderIcon(p.available, selected?.id === p.id, idx + 1)}
                zIndexOffset={selected?.id === p.id ? 1000 : idx === 0 ? 500 : 0}
                eventHandlers={{ click: () => handleSelect(p) }}
              >
                <Popup>
                  <div style={{ fontFamily:'sans-serif', minWidth:180, maxWidth:220 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                      <div style={{
                        width:32, height:32, borderRadius:8, background:'linear-gradient(135deg,#475569,#334155)',
                        display:'flex', alignItems:'center', justifyContent:'center',
                        fontSize:13, fontWeight:900, color:'white', flexShrink:0,
                      }}>
                        {p.full_name?.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2)}
                      </div>
                      <div>
                        <strong style={{ fontSize:13, color:'#1e293b', display:'block' }}>{p.full_name}</strong>
                        <span style={{ fontSize:11, color:'#64748b' }}>{p.title}</span>
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:6, marginBottom:8, flexWrap:'wrap' }}>
                      <span style={{
                        fontSize:10, fontWeight:700, padding:'2px 8px', borderRadius:999,
                        background: p.available ? '#d1fae5' : '#f1f5f9',
                        color: p.available ? '#059669' : '#94a3b8',
                      }}>
                        {p.available ? '● Disponible' : '● Occupé'}
                      </span>
                      {p.distance !== undefined && (
                        <span style={{ fontSize:10, fontWeight:700, padding:'2px 8px', borderRadius:999, background:'#eff6ff', color:'#3b82f6' }}>
                          📍 {fmtDist(p.distance)}
                        </span>
                      )}
                    </div>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:11, color:'#94a3b8', marginBottom:p.phone?8:0 }}>
                      <span>⭐ {(p.rating||0).toFixed(1)} ({p.total_reviews||0})</span>
                      <span>{(p.hourly_rate||0).toLocaleString('fr-FR')} FCFA/h</span>
                    </div>
                    {p.phone && (
                      <a href={`tel:${p.phone}`} style={{
                        display:'flex', alignItems:'center', gap:6, fontSize:11, fontWeight:700,
                        color:'#059669', textDecoration:'none', background:'#d1fae5',
                        padding:'5px 10px', borderRadius:8,
                      }}>
                        📞 {p.phone}
                      </a>
                    )}
                  </div>
                </Popup>
              </Marker>
            ) : null)}

            <MapController target={flyTarget} />
          </MapContainer>

          {/* top center badge */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[900] pointer-events-none">
            <div className="flex items-center gap-2 px-4 py-2 bg-slate-950/80 border border-slate-700/60 backdrop-blur-md rounded-full">
              <span className="material-symbols-outlined text-emerald-400 text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
              <span className="text-[11px] font-semibold text-slate-300">Prestataires vérifiés MENWork</span>
              <span className="w-1 h-1 rounded-full bg-slate-600" />
              <span className="text-[11px] text-slate-500">{MAX_SHOWN} plus proches</span>
            </div>
          </div>

          {/* legend */}
          <div className="absolute bottom-4 left-3 z-[900] bg-slate-950/85 border border-slate-700/50 backdrop-blur-md rounded-2xl px-3.5 py-3 space-y-2">
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2.5">Légende</p>
            {[
              { color: 'bg-blue-500',    label: 'Votre position', round: true  },
              { color: 'bg-emerald-500', label: 'Disponible',     round: false },
              { color: 'bg-slate-500',   label: 'Occupé',         round: false },
            ].map(({ color, label, round }) => (
              <div key={label} className="flex items-center gap-2 text-[11px] text-slate-400">
                <div className={clsx('w-3 h-3 border-2 border-white/60 shrink-0', color, round ? 'rounded-full' : 'rounded-sm rotate-[-45deg]')} />
                {label}
              </div>
            ))}
          </div>

          {/* zoom + recenter */}
          <div className="absolute right-3 top-3 z-[900] flex flex-col gap-1.5">
            {[{ icon: 'add', delta: 1 }, { icon: 'remove', delta: -1 }].map(({ icon, delta }) => (
              <button
                key={icon}
                onClick={() => setFlyTarget((prev) => prev
                  ? { ...prev, zoom: Math.max(2, Math.min(18, (prev.zoom||14)+delta)) }
                  : { lat: (position||ABIDJAN).lat, lng: (position||ABIDJAN).lng, zoom: 14+delta }
                )}
                className="w-9 h-9 bg-slate-900/90 border border-slate-700/60 text-white rounded-xl font-bold text-base hover:bg-slate-800 active:scale-95 transition-all flex items-center justify-center backdrop-blur-sm shadow-lg"
              >
                <span className="material-symbols-outlined text-[18px]">{icon}</span>
              </button>
            ))}
            <button
              onClick={handleRecenter}
              className="w-9 h-9 bg-blue-600/20 border border-blue-500/30 text-blue-400 rounded-xl hover:bg-blue-600/30 active:scale-95 transition-all flex items-center justify-center backdrop-blur-sm shadow-lg mt-1"
              title="Recentrer"
            >
              <span className="material-symbols-outlined text-[17px]" style={{ fontVariationSettings: "'FILL' 1" }}>my_location</span>
            </button>
          </div>
        </div>

        {/* ══ BOTTOM SHEET ════════════════════════════════════════ */}
        <div className="shrink-0 bg-slate-950/98 border-t border-slate-800/70" style={{ zIndex: 100, position: 'relative' }}>

          {/* sheet header */}
          <div className="flex items-center justify-between px-5 py-2.5 border-b border-slate-800/50">
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-red-400 text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>emergency</span>
              <h2 className="text-white text-sm font-bold">Prestataires à proximité</h2>
              <span className="text-slate-600 text-xs">—</span>
              <span className="text-slate-400 text-xs">
                {gpsStatus === 'active' ? 'triés par distance réelle' : 'triés par estimation'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {/* AI triage toggle */}
              <button
                onClick={() => {
                  if (aiPanelOpen) { setShowAiTriage(false); resetAiTriage(); }
                  else setShowAiTriage(true);
                }}
                className={clsx(
                  'flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition-all',
                  aiPanelOpen
                    ? 'bg-red-600/20 text-red-400 border-red-600/30 hover:bg-red-600/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700/60 hover:text-white hover:bg-slate-700'
                )}
              >
                <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                Aide IA
                {!aiPanelOpen && <span className="material-symbols-outlined text-[11px]">expand_less</span>}
              </button>

              {selected && (
                <button onClick={() => setSelected(null)}
                  className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-300 transition-colors px-2 py-1 hover:bg-slate-800 rounded-lg">
                  <span className="material-symbols-outlined text-[13px]">close</span>
                  Désélectionner
                </button>
              )}
              <button
                onClick={() => { setLoadingP(true); fetchProviders(position || ABIDJAN).finally(() => setLoadingP(false)); }}
                className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-blue-400 transition-colors px-2 py-1 hover:bg-slate-800 rounded-lg"
              >
                <span className={clsx('material-symbols-outlined text-[13px]', loadingP && 'animate-spin')}>refresh</span>
                Actualiser
              </button>
            </div>
          </div>

          {/* ── AI Triage Panel ── */}
          {aiPanelOpen && (
            <div className="border-b border-slate-800/50 bg-slate-900/40">
              {!aiAdvice ? (
                /* input form */
                <div className="flex gap-2 px-5 py-3">
                  <div className="flex-1 flex items-center gap-3 bg-slate-800/60 border border-slate-700/50 rounded-xl px-4 py-2.5 focus-within:border-red-500/50 focus-within:ring-1 focus-within:ring-red-500/20 transition-all">
                    <span className="material-symbols-outlined text-red-400/60 text-[16px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                    <input
                      ref={aiInputRef}
                      value={aiInput}
                      onChange={(e) => setAiInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAiTriage()}
                      placeholder="Décrivez votre urgence (ex. fuite d'eau, panne électrique, porte bloquée…)"
                      className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none min-w-0"
                    />
                  </div>
                  <button
                    onClick={handleAiTriage}
                    disabled={!aiInput.trim() || aiLoading}
                    className="px-4 py-2.5 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1.5 shrink-0"
                  >
                    {aiLoading
                      ? <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                      : <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
                    }
                    {aiLoading ? 'Analyse…' : 'Analyser'}
                  </button>
                </div>
              ) : (
                /* advice card */
                <div className="px-5 py-3">
                  <div className="bg-slate-800/80 border border-red-500/20 rounded-xl p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="w-6 h-6 rounded-lg bg-red-600/20 border border-red-500/30 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-red-400 text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>emergency</span>
                        </div>
                        <span className="text-xs font-bold text-white">Conseils d'urgence</span>
                        <span className="text-[9px] text-slate-500 bg-slate-900/60 border border-slate-700/50 px-2 py-0.5 rounded-full">
                          {aiAdvice.engine === 'kb' ? 'MENWork' : aiAdvice.engine === 'google_ai' ? 'Google AI' : 'IA'}
                        </span>
                        {aiAdvice.category && (
                          <span className="text-[9px] font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <span className="material-symbols-outlined text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                            Catégorie sélectionnée automatiquement
                          </span>
                        )}
                      </div>
                      <button
                        onClick={resetAiTriage}
                        className="text-slate-600 hover:text-slate-400 transition-colors shrink-0 mt-0.5"
                      >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                      </button>
                    </div>

                    <RichText content={aiAdvice.text} />

                    <button
                      onClick={resetAiTriage}
                      className="mt-3 text-[11px] text-slate-500 hover:text-slate-300 flex items-center gap-1 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[12px]">arrow_back</span>
                      Poser une autre question
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* cards */}
          {filtered.length === 0 ? (
            <div className="flex items-center gap-3 px-5 py-4 text-sm text-slate-500">
              <span className="material-symbols-outlined text-[18px]">search_off</span>
              Aucun prestataire dans cette catégorie.
            </div>
          ) : (
            <div ref={sheetRef} className="flex gap-3 overflow-x-auto px-5 py-3 scrollbar-hide">
              {filtered.map((p, idx) => (
                <ProviderCard
                  key={p.id}
                  p={p}
                  rank={idx + 1}
                  selected={selected?.id === p.id}
                  onClick={() => handleSelect(p)}
                  onContact={handleContact}
                  cardRef={(el) => { cardRefs.current[p.id] = el; }}
                />
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
