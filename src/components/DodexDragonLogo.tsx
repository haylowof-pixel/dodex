import React from 'react';
import './DodexDragonLogo.css';

interface DodexDragonLogoProps {
  size?: number;
  className?: string;
  /** Le dragon entier, ou seulement sa tête (par défaut sous 28 px, où le corps ne se lirait plus). */
  pose?: 'entier' | 'tete';
  /** Respire, cligne des yeux, balance la queue. Sans cela, il ne s'anime qu'au survol. */
  animated?: boolean;
}

/** Une lame de cristal : une face claire, une face sombre. Pointe, bord clair, bord sombre, pied de l'arête. */
const Blade = ({ tip, a, b, foot }: { tip: string; a: string; b: string; foot: string }) => (
  <>
    <path className="dd-clair" d={`M${tip}L${a}L${foot}Z`} />
    <path className="dd-sombre" d={`M${tip}L${foot}L${b}Z`} />
  </>
);

/** Une moitié, puis son reflet : le dragon regarde droit devant lui. */
const Both = ({ children }: { children: React.ReactNode }) => (
  <>
    <g>{children}</g>
    <g transform="matrix(-1 0 0 1 112 0)">{children}</g>
  </>
);

/**
 * Le dragon de DODEX, de face : silhouette noire anguleuse, trait fin, cornes et queue en cristal. Les cristaux prennent l'accent du thème.
 * Sa tête est aussi l'icône de la fenêtre et de la barre des tâches (`dodex-icon.png`, fond transparent).
 */
export const DodexDragonLogo: React.FC<DodexDragonLogoProps> = ({ size = 32, className = '', pose, animated = false }) => {
  const uid = React.useId().replace(/:/g, '');
  const head = (pose ?? (size < 28 ? 'tete' : 'entier')) === 'tete';
  const skin = { className: 'dd-peau', fill: `url(#${uid}-peau)`, stroke: `url(#${uid}-trait)` };
  return (
    <svg
      width={size}
      height={size}
      viewBox={head ? '8 -14 96 96' : '-5 -10 122 122'}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`dodex-dragon ${size < 60 ? 'is-small' : ''} ${animated ? 'is-alive' : ''} ${className}`}
      style={{ flexShrink: 0, display: 'block', overflow: 'visible' }}
      role="img"
      aria-label="DODEX"
    >
      <defs>
        <linearGradient id={`${uid}-peau`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c3435" />
          <stop offset="0.5" stopColor="#121617" />
          <stop offset="1" stopColor="#060808" />
        </linearGradient>
        <linearGradient id={`${uid}-trait`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="dd-trait-vif" />
          <stop offset="1" className="dd-trait-doux" />
        </linearGradient>
      </defs>
      {!head && (
        <>
          <g className="dd-queue">
            <path {...skin} d="M76 102C90 106 99 99 99 88C99 82 97 78 93 74C105 78 111 88 109 98C106 110 92 114 76 110Z" />
            <Blade tip="106 40" a="88 68" b="105 71" foot="95 83" />
          </g>
          <g className="dd-corps">
            <path {...skin} d="M46 60L43 73L34 82L28 97L33 110H79L84 97L78 82L69 73L66 60Z" />
            <path className="dd-ligne" d="M43 73L56 92L69 73M56 92V110M34 82L42 110M78 82L70 110" />
          </g>
        </>
      )}
      <g className="dd-tete">
        <Both>
          <path className="dd-clair" d="M99 -8C93 8 81 18 65 23L73 28C87 20 96 8 99 -8Z" />
          <path className="dd-sombre" d="M99 -8C96 8 87 20 73 28L81 33C95 24 101 8 99 -8Z" />
          <Blade tip="101 30" a="82 34" b="77 46" foot="80 40" />
          <Blade tip="90 52" a="75 47" b="69 56" foot="72.5 51" />
        </Both>
        <path {...skin} d="M56 21L68 23L83 32L77 46L69 54L63 69L56 77L49 69L43 54L35 46L29 32L44 23Z" />
        <path d="M56 34L62 47L60 66L56 72L52 66L50 47Z" fill="#fff" fillOpacity="0.05" />
        <Both>
          <path className="dd-ligne" d="M81 33L61 47L59.5 62M58.5 69L61 66.5" />
          <g className="dd-oeil">
            <path d="M61.5 49.5L79 38L74.5 45.5L65 50.5Z" />
          </g>
        </Both>
        <Blade tip="56 9" a="51 24" b="61 24" foot="56 34" />
      </g>
    </svg>
  );
};
