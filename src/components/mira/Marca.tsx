/** Monograma do Banco Mirante: um M feito de duas serras, com sol âmbar. */
export function Monograma({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="16" className="fill-sidebar-accent" />
      <circle cx="46" cy="19" r="6" className="fill-amber" />
      <path d="M10 48 L23 18 L32 34 L41 22 L54 48 Z" className="fill-sidebar-foreground" />
      <path d="M10 48 L23 30 L32 42 L41 33 L54 48 Z" className="fill-serra-2" />
    </svg>
  );
}

/** Avatar da Mira: um pequeno horizonte. */
export function AvatarMira({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="20" className="fill-primary" />
      <circle cx="26" cy="14" r="4.5" className="fill-amber" />
      <path d="M4 30 L14 15 L20 23 L26 17 L36 30 Z" className="fill-serra-1" />
      <path d="M2 34 L12 24 L19 30 L27 23 L38 34 Z" className="fill-serra-3" />
    </svg>
  );
}

/** Ilustração original: serras em camadas de verde com sol âmbar. */
export function Paisagem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 760 260"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label="Serras em camadas de verde sob um sol âmbar"
    >
      <defs>
        <linearGradient id="ceu-mirante" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--sky-top)" />
          <stop offset="1" stopColor="var(--sky-bottom)" />
        </linearGradient>
        <radialGradient id="halo-mirante">
          <stop offset="0" stopColor="var(--amber)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--amber)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="760" height="260" fill="url(#ceu-mirante)" />
      <circle cx="540" cy="92" r="92" fill="url(#halo-mirante)" />
      <circle cx="540" cy="92" r="34" className="fill-amber" />
      <path
        d="M0 150 C60 120 110 132 170 112 C230 92 270 128 330 118 C400 106 440 70 510 96 C570 118 620 92 680 104 C720 112 745 100 760 96 V260 H0 Z"
        className="fill-serra-1"
      />
      <path
        d="M0 176 C50 160 90 138 150 150 C210 162 250 120 320 138 C380 154 420 132 480 140 C550 150 590 118 650 132 C700 144 735 136 760 128 V260 H0 Z"
        className="fill-serra-2"
      />
      <path
        d="M0 198 C70 178 120 190 180 170 C250 148 290 186 360 174 C430 162 470 180 540 164 C610 148 660 176 760 158 V260 H0 Z"
        className="fill-serra-3"
      />
      <path
        d="M0 222 C80 200 140 214 210 198 C290 180 340 214 420 204 C500 194 560 210 640 194 C690 184 730 196 760 190 V260 H0 Z"
        className="fill-serra-4"
      />
      <path
        d="M0 244 C90 226 170 240 260 228 C350 216 430 240 520 232 C610 224 690 238 760 226 V260 H0 Z"
        className="fill-serra-5"
      />
    </svg>
  );
}
