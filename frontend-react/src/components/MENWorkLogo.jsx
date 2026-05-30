import React from 'react';

export default function MENWorkLogo({ size = 'md', variant = 'default', className = '' }) {
  const sizes = {
    sm:  { w: 28,  textMain: 'text-sm',  textSub: 'text-[9px]'  },
    md:  { w: 36,  textMain: 'text-base', textSub: 'text-[10px]' },
    lg:  { w: 44,  textMain: 'text-lg',  textSub: 'text-xs'     },
    xl:  { w: 56,  textMain: 'text-xl',  textSub: 'text-sm'     },
  };
  const s = sizes[size] || sizes.md;
  const isLight = variant === 'light';

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* MC monogram — blue M + green C */}
      <svg width={s.w} height={s.w} viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="44" height="44" rx="10" fill="transparent"/>
        {/* M — blue */}
        <text x="2" y="33" fontFamily="'Manrope', 'Inter', sans-serif" fontWeight="900"
          fontSize="28" fill="#1E3A8A" letterSpacing="-1">M</text>
        {/* C — green */}
        <text x="22" y="33" fontFamily="'Manrope', 'Inter', sans-serif" fontWeight="900"
          fontSize="28" fill="#059669" letterSpacing="-1">C</text>
      </svg>

      {/* Text */}
      <div className="flex flex-col leading-none">
        <span className={`font-display font-black ${s.textMain} tracking-tight leading-none ${
          isLight ? 'text-white' : 'text-primary'
        }`}>
          MENWORK
        </span>
        <span className={`font-sans font-medium ${s.textSub} tracking-widest uppercase leading-none mt-0.5 ${
          isLight ? 'text-blue-200' : 'text-on-surface-variant'
        }`}>
          Cameroun
        </span>
      </div>
    </div>
  );
}
