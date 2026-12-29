import React, { useState } from 'react';

interface DodexEggLogoProps {
  size?: number;
  className?: string;
  /** Conserve la compatibilité d'API pour le rendu grand format. */
  full?: boolean;
}

/**
 * Emblème officiel DODEX : monogramme « D » forgé en or 24K brossé entourant
 * un œuf Dofus lumineux et son étoile-boussole à 4 branches.
 * Utilise le rendu HD transparent (`./dodex-icon.png`) avec halo adaptatif au
 * thème actif, et bascule sur un SVG vectoriel fidèle en cas d'indisponibilité.
 */
export const DodexEggLogo: React.FC<DodexEggLogoProps> = ({ size = 32, className = '' }) => {
  const [imgError, setImgError] = useState(false);
  const uid = React.useId().replace(/:/g, '');
  const radius = Math.max(4, Math.round(size * 0.22));

  if (!imgError) {
    return (
      <img
        src="./dodex-icon.png"
        alt="DODEX"
        width={size}
        height={size}
        onError={() => setImgError(true)}
        className={`dodex-crest-svg ${className}`}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          objectFit: 'contain',
          flexShrink: 0,
          display: 'block',
          filter: 'drop-shadow(0 0 8px color-mix(in srgb, var(--kg-accent, #ecc46a) 35%, transparent))',
        }}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`dodex-crest-svg ${className}`}
      style={{ flexShrink: 0, display: 'block' }}
      role="img"
      aria-label="DODEX"
    >
      <defs>
        <linearGradient id={`${uid}-gold`} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'var(--kg-highlight, #fff4d4)' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--kg-accent, #ecc46a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--kg-secondary, #d48244)' }} />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#060609" stroke={`url(#${uid}-gold)`} strokeWidth="1.8" strokeOpacity="0.7" />
      <path
        d="M18 14 H34 C44.5 14 51 21 51 32 C51 43 44.5 50 34 50 H18 Z M25 21 V43 H33.5 C40 43 44 38.5 44 32 C44 25.5 40 21 33.5 21 Z"
        fill={`url(#${uid}-gold)`}
        fillRule="evenodd"
      />
      <ellipse cx="33.5" cy="32" rx="6.2" ry="8.5" fill={`url(#${uid}-gold)`} fillOpacity="0.24" stroke={`url(#${uid}-gold)`} strokeWidth="1.3" />
      <path d="M33.5 26.2 L34.8 30.7 L39.2 32 L34.8 33.3 L33.5 37.8 L32.2 33.3 L27.8 32 L32.2 30.7 Z" fill={`url(#${uid}-gold)`} />
    </svg>
  );
};
