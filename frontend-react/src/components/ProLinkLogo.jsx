import { useId } from 'react';

/**
 * MENWorkMark — icon seul (nœuds réseau formant un "P")
 * MENWorkLogo — icône + texte (export default)
 *
 * transparent={true}  → pas de fond (pour filigrane)
 */

export function MENWorkMark({ size = 40, className = '', transparent = false }) {
  const uid     = useId().replace(/:/g, '-');
  const bgId    = `pl-bg-${uid}`;
  const grnId   = `pl-gr-${uid}`;
  const glowId  = `pl-gw-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* Background gradient */}
        <linearGradient id={bgId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%"   stopColor="#0c1528" />
          <stop offset="100%" stopColor="#131b2e" />
        </linearGradient>

        {/* Green gradient for P bump */}
        <linearGradient id={grnId} x1="12" y1="8" x2="32" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%"   stopColor="#6cf8bb" />
          <stop offset="100%" stopColor="#009d6c" />
        </linearGradient>

        {/* Soft inner glow */}
        <radialGradient id={glowId} cx="50%" cy="0%" r="70%" gradientUnits="userSpaceOnUse">
          <stop offset="0%"   stopColor="#006c49" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#006c49" stopOpacity="0"   />
        </radialGradient>
      </defs>

      {/* Background */}
      {!transparent && (
        <>
          <rect width="40" height="40" rx="9" fill={`url(#${bgId})`} />
          {/* Corner glow */}
          <rect width="40" height="40" rx="9" fill={`url(#${glowId})`} />
          {/* Subtle inner border */}
          <rect x="0.5" y="0.5" width="39" height="39" rx="8.5"
            stroke="rgba(255,255,255,0.06)" strokeWidth="1" fill="none" />
        </>
      )}

      {/* ── P vertical stem (white) ── */}
      <line
        x1="12" y1="9" x2="12" y2="31"
        stroke="rgba(255,255,255,0.88)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* ── P top horizontal + bump + mid horizontal (green) ── */}
      {/* Top arm: (12,9) → (22,9) */}
      <line
        x1="12" y1="9" x2="22" y2="9"
        stroke={`url(#${grnId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Right curve: (22,9) cubic-bezier → (22,21), bulge at x≈31 */}
      <path
        d="M 22 9 C 32 9 32 21 22 21"
        stroke={`url(#${grnId})`}
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
      {/* Middle arm: (22,21) → (12,21) */}
      <line
        x1="22" y1="21" x2="12" y2="21"
        stroke={`url(#${grnId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* ── Junction nodes ── */}
      {/* Top-left — main junction, bright mint */}
      <circle cx="12" cy="9"  r="3.8" fill="#6cf8bb" />
      <circle cx="12" cy="9"  r="2"   fill="#131b2e" />
      {/* Mid-left — main junction, bright mint */}
      <circle cx="12" cy="21" r="3.8" fill="#6cf8bb" />
      <circle cx="12" cy="21" r="2"   fill="#131b2e" />
      {/* Bottom — dim endpoint */}
      <circle cx="12" cy="31" r="2.4" fill="rgba(255,255,255,0.22)" />
      {/* Top-right — secondary node */}
      <circle cx="22" cy="9"  r="2.6" fill="#4edea3" fillOpacity="0.9" />
      {/* Mid-right — secondary node */}
      <circle cx="22" cy="21" r="2.6" fill="#4edea3" fillOpacity="0.9" />

      {/* Tiny connecting dot at curve apex (x≈31, y≈15) */}
      <circle cx="31" cy="15" r="1.4" fill="#4edea3" fillOpacity="0.45" />
    </svg>
  );
}

export default function MENWorkLogo({ iconSize = 38, className = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <MENWorkMark size={iconSize} />
      <div>
        <p className="text-[15px] font-black text-white leading-none tracking-tight font-display">
          MENWork
        </p>
        <p className="text-[8px] font-bold text-slate-600 uppercase tracking-[0.18em] mt-[3px]">
          Enterprise
        </p>
      </div>
    </div>
  );
}
