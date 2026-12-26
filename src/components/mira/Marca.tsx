/** Monograma do Banco Mirante: um M de traço contínuo, com o segundo pico mais alto. */
export function Monograma({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="18" className="fill-card" />
      <path
        d="M15 47 V25 C15 19 20 18 23 23 L32 37 L42 20 C45 14 50 15 50 21 V47"
        fill="none"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-primary"
      />
      <circle cx="50" cy="11" r="3.5" className="fill-serra-3" />
    </svg>
  );
}

/** Avatar da Mira: duas curvas ascendentes sobre vermelho. */
export function AvatarMira({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="20" className="fill-primary" />
      <path
        d="M8 30 C17 30 25 25 32 15"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-serra-2"
      />
      <path
        d="M8 24 C16 24 23 19 29 10"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-primary-foreground"
      />
      <circle cx="32" cy="8.5" r="2.25" className="fill-primary-foreground" />
    </svg>
  );
}

/** Ilustração original: curvas ascendentes em camadas de rosa, coral, vermelho e vinho sobre branco. */
export function Paisagem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 760 260"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label="Curvas ascendentes em camadas de rosa, coral, vermelho e vinho sobre fundo branco"
    >
      <defs>
        <linearGradient id="ceu-mirante" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--sky-top)" />
          <stop offset="1" stopColor="var(--sky-bottom)" />
        </linearGradient>
        <radialGradient id="halo-mirante">
          <stop offset="0" stopColor="var(--serra-3)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--serra-3)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="vermelho-mirante" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="var(--serra-5)" />
          <stop offset="1" stopColor="var(--serra-4)" />
        </linearGradient>
      </defs>
      <rect width="760" height="260" fill="url(#ceu-mirante)" />
      <circle cx="168" cy="84" r="78" fill="url(#halo-mirante)" />
      <circle cx="168" cy="84" r="26" className="fill-serra-3" />
      <g fill="none" strokeLinecap="round" className="stroke-serra-2" strokeWidth="1.5">
        <path d="M-10 150 C190 146 400 104 580 40 S730 -8 770 -14" />
        <path d="M-10 128 C180 122 380 78 560 16 S720 -30 770 -36" opacity="0.6" />
      </g>
      <path d="M0 184 C190 180 390 142 570 82 S725 26 760 18 V260 H0 Z" className="fill-serra-1" />
      <path d="M0 204 C200 200 405 170 585 116 S730 64 760 56 V260 H0 Z" className="fill-serra-2" />
      <path
        d="M0 222 C215 220 420 196 600 150 S735 104 760 96 V260 H0 Z"
        className="fill-serra-3"
      />
      <path
        d="M0 238 C235 238 440 220 620 184 S740 146 760 138 V260 H0 Z"
        fill="url(#vermelho-mirante)"
      />
      <path
        d="M0 250 C260 252 470 242 640 214 S745 186 760 180 V260 H0 Z"
        className="fill-serra-5"
      />
      <path d="M0 258 C280 260 500 256 665 240 S750 224 760 220 V260 H0 Z" className="fill-vinho" />
    </svg>
  );
}
