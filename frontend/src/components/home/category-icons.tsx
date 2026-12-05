import React from 'react';

export type CategoryIconName =
  | 'correntes'
  | 'aneis'
  | 'pulseiras'
  | 'pingentes'
  | 'cordoes'
  | 'brincos';

function SparkleStar({
  cx,
  cy,
  size = 3.2,
  className = 'evorah-ico-sparkle',
}: {
  cx: number;
  cy: number;
  size?: number;
  className?: string;
}) {
  const s = size;
  const k = size * 0.28;
  return (
    <path
      d={`M ${cx} ${cy - s} Q ${cx} ${cy - k} ${cx + s} ${cy} Q ${cx} ${cy + k} ${cx} ${cy + s} Q ${cx} ${cy + k} ${cx - s} ${cy} Q ${cx} ${cy - k} ${cx} ${cy - s} Z`}
      fill="currentColor"
      stroke="none"
      className={className}
    />
  );
}

const ICONS: Record<CategoryIconName, React.ReactNode> = {
  correntes: (
    <>
      {/* Elo inferior esquerdo */}
      <g className="evorah-ico-part evorah-ico-chain-bottom">
        <g transform="rotate(-45 17 39)">
          <rect
            x="9.5"
            y="34"
            width="15"
            height="10"
            rx="5"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <rect
            x="12.6"
            y="36.8"
            width="8.8"
            height="4.4"
            rx="2.2"
            strokeWidth="1.05"
            strokeOpacity="0.72"
          />
        </g>
      </g>

      {/* Elo superior direito */}
      <g className="evorah-ico-part evorah-ico-chain-top">
        <g transform="rotate(-45 39 17)">
          <rect
            x="31.5"
            y="12"
            width="15"
            height="10"
            rx="5"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <rect
            x="34.6"
            y="14.8"
            width="8.8"
            height="4.4"
            rx="2.2"
            strokeWidth="1.05"
            strokeOpacity="0.72"
          />
        </g>
      </g>

      {/* Elo central de acoplamento Grumet */}
      <g className="evorah-ico-part evorah-ico-chain-center">
        <g transform="rotate(-45 28 28)">
          <rect
            x="19.5"
            y="24"
            width="17"
            height="8"
            rx="4"
            fill="currentColor"
            fillOpacity="0.2"
          />
          <line
            x1="23.5"
            y1="28"
            x2="32.5"
            y2="28"
            strokeWidth="1.15"
            strokeOpacity="0.85"
          />
        </g>
      </g>

      <SparkleStar cx={45} cy={11} size={3.2} />
      <SparkleStar cx={12} cy={46} size={2.3} className="evorah-ico-sparkle evorah-ico-sparkle-delay" />
    </>
  ),

  aneis: (
    <>
      <g className="evorah-ico-part evorah-ico-ring">
        {/* Aro anatômico esculpido */}
        <path
          d="M 21 22.8 A 13.5 13.5 0 1 0 35 22.8"
          fill="currentColor"
          fillOpacity="0.09"
        />
        <path
          d="M 23.3 25 A 10 10 0 1 0 32.7 25"
          strokeWidth="1.1"
          strokeOpacity="0.75"
        />
        {/* Reflexo metálico na lateral do aro */}
        <path
          d="M 18.2 35 A 10.5 10.5 0 0 0 23.5 43.2"
          strokeWidth="1"
          strokeOpacity="0.6"
        />

        {/* Coroa lapidada (corte esmeralda / sinete) */}
        <path
          d="M 21.2 17.2 L 23.8 11.8 H 32.2 L 34.8 17.2 L 31.4 22.6 H 24.6 Z"
          fill="currentColor"
          fillOpacity="0.18"
        />
        <path
          d="M 24.4 17.2 L 25.9 14.3 H 30.1 L 31.6 17.2 L 29.8 20 H 26.2 Z"
          strokeWidth="1.05"
          strokeOpacity="0.85"
        />
        <path
          d="M 23.8 11.8 L 25.9 14.3 M 32.2 11.8 L 30.1 14.3 M 21.2 17.2 H 24.4 M 31.6 17.2 H 34.8 M 24.6 22.6 L 26.2 20 M 31.4 22.6 L 29.8 20"
          strokeWidth="0.95"
          strokeOpacity="0.65"
        />
      </g>

      <SparkleStar cx={14} cy={14} size={3.1} />
      <SparkleStar cx={42} cy={12} size={2.6} className="evorah-ico-sparkle evorah-ico-sparkle-delay" />
    </>
  ),

  pulseiras: (
    <>
      <g className="evorah-ico-part evorah-ico-bracelet">
        <g transform="rotate(-14 28 28)">
          {/* Arco posterior do bracelete */}
          <path
            d="M 9.5 26.5 C 9.5 17.5, 46.5 17.5, 46.5 26.5"
            strokeOpacity="0.58"
          />
          <path
            d="M 13.5 27 C 13.5 20.8, 42.5 20.8, 42.5 27"
            strokeWidth="1.05"
            strokeOpacity="0.45"
          />

          {/* Corpo frontal esculpido com profundidade */}
          <path
            d="M 9.5 26.5 C 9.5 35.5, 46.5 35.5, 46.5 26.5 L 46.5 31.5 C 46.5 40.5, 9.5 40.5, 9.5 31.5 Z"
            fill="currentColor"
            fillOpacity="0.14"
          />

          {/* Canaleta escovada + marcas de dobradiça */}
          <path
            d="M 15.5 31.8 V 36.2 M 40.5 31.8 V 36.2"
            strokeWidth="1.05"
            strokeOpacity="0.7"
          />

          {/* Fecho arquitetônico central */}
          <rect
            x="24.2"
            y="33.2"
            width="7.6"
            height="5.2"
            rx="1.2"
            fill="currentColor"
            fillOpacity="0.24"
          />
          <circle cx="28" cy="35.8" r="1" fill="currentColor" stroke="none" />
        </g>
      </g>

      <SparkleStar cx={44} cy={16} size={3} />
    </>
  ),

  pingentes: (
    <>
      {/* Corrente superior ancorada */}
      <path d="M 10 8 Q 18 16.5 26.2 20" strokeOpacity="0.8" />
      <path d="M 46 8 Q 38 16.5 29.8 20" strokeOpacity="0.8" />

      {/* Pingente + contra-argola com balanço pendular no hover */}
      <g className="evorah-ico-pendant">
        <ellipse
          cx="28"
          cy="21"
          rx="2.3"
          ry="3.1"
          fill="currentColor"
          fillOpacity="0.14"
        />
        {/* Cruz arquitetônica biselada */}
        <path
          d="M 25.4 24.4 H 30.6 V 31.2 H 37.2 V 36.2 H 30.6 V 47.6 H 25.4 V 36.2 H 18.8 V 31.2 H 25.4 Z"
          fill="currentColor"
          fillOpacity="0.15"
        />
        {/* Eixo interno lapidado */}
        <path
          d="M 28 27.2 V 44.8 M 21.8 33.7 H 34.2"
          strokeWidth="1.05"
          strokeOpacity="0.8"
        />
      </g>

      <SparkleStar cx={38} cy={23} size={2.7} />
    </>
  ),

  cordoes: (
    <>
      {/* Camada interna: corrente fina veneziana */}
      <g className="evorah-ico-part evorah-ico-cord-inner">
        <path
          d="M 18 9 C 19 22, 22.8 30.5, 28 30.5 C 33.2 30.5, 37 22, 38 9"
          strokeWidth="1.25"
          strokeOpacity="0.72"
        />
        <circle cx="28" cy="30.5" r="1.4" fill="currentColor" stroke="none" />
      </g>

      {/* Camada externa: cordão baiano / trançado encorpado */}
      <g className="evorah-ico-part evorah-ico-cord-outer">
        <path
          d="M 11.5 9 C 11.5 31.5, 18 45.5, 28 45.5 C 38 45.5, 44.5 31.5, 44.5 9"
          fill="none"
        />
        <path
          d="M 15.3 9 C 15.3 28.8, 20.8 41.5, 28 41.5 C 35.2 41.5, 40.7 28.8, 40.7 9"
          strokeWidth="1.2"
          strokeOpacity="0.78"
        />
        {/* Trama diagonal do cordão trançado */}
        <path
          d="M 12.2 15.5 L 15.6 13.8 M 13.4 23 L 16.8 21.3 M 15.8 30.5 L 19 28.6 M 19.6 37.2 L 22.2 34.6 M 24.8 42.2 L 26.2 39 M 31.2 42.2 L 29.8 39 M 36.4 37.2 L 33.8 34.6 M 40.2 30.5 L 37 28.6 M 42.6 23 L 39.2 21.3 M 43.8 15.5 L 40.4 13.8"
          strokeWidth="1.15"
          strokeOpacity="0.88"
        />
      </g>

      <SparkleStar cx={28} cy={17} size={2.6} />
    </>
  ),

  brincos: (
    <>
      {/* Argola esquerda (primeiro plano) */}
      <g className="evorah-ico-hoop-left">
        <circle cx="19" cy="11.5" r="1.4" fill="currentColor" stroke="none" />
        <path d="M 19 13 V 17.2" strokeWidth="1.4" />
        <circle
          cx="19"
          cy="28"
          r="10.5"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <circle
          cx="19"
          cy="28"
          r="6.6"
          fill="none"
          strokeWidth="1.2"
          strokeOpacity="0.82"
        />
        <path
          d="M 12.2 25.5 A 7.6 7.6 0 0 0 14.5 33.6"
          strokeWidth="1"
          strokeOpacity="0.65"
        />
      </g>

      {/* Argola direita (par em composição editorial) */}
      <g className="evorah-ico-hoop-right">
        <circle cx="37" cy="15.5" r="1.4" fill="currentColor" stroke="none" />
        <path d="M 37 17 V 21.2" strokeWidth="1.4" />
        <circle
          cx="37"
          cy="32"
          r="10.5"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <circle
          cx="37"
          cy="32"
          r="6.6"
          fill="none"
          strokeWidth="1.2"
          strokeOpacity="0.82"
        />
        <path
          d="M 43.8 29.5 A 7.6 7.6 0 0 1 41.5 37.6"
          strokeWidth="1"
          strokeOpacity="0.65"
        />
      </g>

      <SparkleStar cx={30} cy={13} size={2.9} />
    </>
  ),
};

interface CategoryIconProps {
  name: CategoryIconName;
  className?: string;
}

export function CategoryIcon({ name, className = '' }: CategoryIconProps) {
  return (
    <svg
      viewBox="0 0 56 56"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}
