import type { CSSProperties } from 'react';

export function InkFilters() {
  return <svg className="ink-filter-definitions" width="0" height="0" aria-hidden="true">
    <defs>
      <filter id="printed-ink" x="-3%" y="-6%" width="106%" height="112%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".76" numOctaves="3" seed="14" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .333 .333 .333 0 0" />
        <feComponentTransfer result="dry-ink"><feFuncA type="table" tableValues=".84 .91 .97 1 1" /></feComponentTransfer>
        <feComposite in="SourceGraphic" in2="dry-ink" operator="in" result="impression" />
        <feDisplacementMap in="impression" in2="grain" scale=".2" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="written-ink" x="-3%" y="-8%" width="106%" height="116%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".47 .8" numOctaves="3" seed="6" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .333 .333 .333 0 0" />
        <feComponentTransfer result="ink-density"><feFuncA type="table" tableValues=".8 .9 .97 1 1" /></feComponentTransfer>
        <feComposite in="SourceGraphic" in2="ink-density" operator="in" result="ink" />
        <feDisplacementMap in="ink" in2="grain" scale=".15" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>;
}

export function Icon({ name, size = 18, className = '' }: { name: 'arrow' | 'book' | 'quill' | 'settings' | 'check' | 'download' | 'close' | 'back' | 'sun' | 'seal'; size?: number; className?: string }) {
  const paths = {
    arrow: <><path d="M5 12h14M14 7l5 5-5 5" /></>,
    back: <><path d="M19 12H5m5-5-5 5 5 5" /></>,
    book: <><path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14" /></>,
    quill: <><path d="M4 21 16 9M7 17C5 8 13 2 21 3c1 8-5 16-14 14Zm6-6 6 1M11 13l-1-5" /></>,
    settings: <><path d="m10 3-.5 3-2 1-2.7-1-2 3.5L5 11v2l-2.2 1.5 2 3.5 2.7-1 2 1 .5 3h4l.5-3 2-1 2.7 1 2-3.5L19 13v-2l2.2-1.5-2-3.5-2.7 1-2-1L14 3Z" /><circle cx="12" cy="12" r="3" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" /></>,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
    seal: <><path d="m12 2 3 2 3.5.5.5 3.5 2 4-2 3-.5 3.5-3.5.5-3 2-3-2-3.5-.5L5 15l-2-3 2-4 .5-3.5L9 4Z" /><path d="m8 12 3 3 5-6" /></>,
  };
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function Monogram({ small = false }: { small?: boolean }) {
  return <svg className={`monogram ${small ? 'small' : ''}`} viewBox="0 0 60 66" fill="none" aria-hidden="true">
    <path d="M30 2 57 33 30 64 3 33Z" stroke="currentColor" strokeWidth=".8" />
    <path d="M30 8 51 33 30 58 9 33Z" stroke="currentColor" strokeWidth=".5" />
    <path d="M28 2h4M28 64h4M2 31v4m56-4v4" stroke="currentColor" />
    <text x="29.5" y="44" textAnchor="middle" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="35" fill="currentColor">D</text>
  </svg>;
}

export function Engraving({ variant = 'philosophy', className = '' }: { variant?: string; className?: string }) {
  return <svg className={`engraving ${className}`} viewBox="0 0 280 260" fill="none" aria-hidden="true">
    <defs>
      <filter id={`ink-${variant}`}><feTurbulence type="fractalNoise" baseFrequency=".065" numOctaves="3" seed="8" result="noise" /><feDisplacementMap in="SourceGraphic" in2="noise" scale=".8" /></filter>
    </defs>
    <g stroke="currentColor" strokeWidth=".75" filter={`url(#ink-${variant})`}>
      <circle cx="140" cy="115" r="78" strokeWidth=".4" opacity=".35" />
      <circle cx="140" cy="115" r="73" strokeWidth=".4" opacity=".3" strokeDasharray="1 4" />
      {[false, true].map(flip => <g key={String(flip)} transform={flip ? 'translate(280 0) scale(-1 1)' : undefined}>
        <path d="M146 231C72 212 39 130 89 54M144 233C69 213 35 133 86 54" />
        {Array.from({ length: 10 }, (_, i) => {
          const t = i / 10;
          const y = 209 - t * 147;
          const x = 57 + 46 * Math.pow((t - .53) * 1.8, 2);
          return <g key={i} transform={`translate(${x} ${y}) rotate(${-34 + t * 74})`}>
            <path d="M0 0C-24-5-35-20-31-33-14-28-3-16 0 0ZM0 0C12-10 20-24 16-37 2-28-4-12 0 0Z" />
            <path d="m0 0-27-29M0 0l14-32" strokeWidth=".65" />
            {[0, 1, 2, 3].map(n => <g key={n} opacity=".55"><path d={`M${-7 - n * 5} ${-7 - n * 5}l-8 0m8 0 0-7M${3 + n * 3} ${-7 - n * 6}l6-3m-6 3-3-6`} strokeWidth=".45" /></g>)}
          </g>;
        })}
      </g>)}
      <path d="m120 233 10-6 11 4 11-4 9 6-8 4-12-4-13 5Z" />
      <path d="m130 236-5 13 15-7 13 7-3-12M133 239l-4 6m18-6 3 6" />
      <g transform="translate(140 57)">
        <circle r="7" /><circle r="4.5" strokeWidth=".4" />
        {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M0 -${i % 2 ? 11 : 10}v-${i % 2 ? 5 : 10}`} transform={`rotate(${i * 22.5})`} strokeWidth=".6" />)}
      </g>
      {variant === 'constitution' ? <g>
        <path d="M140 90v75m-7-67h14m-39 14h64m-31-9-6 9h12Zm-33 10-15 29h30Zm64 0-15 29h30ZM95 142c2 12 24 12 26 0m38 0c2 12 24 12 26 0m-64 28h38m-32-6h26" />
        <path d="M137 122v39m6-39v39m-36-43-10 21m10-16-7 16m70-21-9 21m9-16-6 16" opacity=".4" />
      </g> : variant === 'personal-code' ? <g>
        <path d="m140 88 27 50-27 48-27-48Zm0 0v98m-27-48h54m-27-34 18 34-18 31-18-31Z" />
        <circle cx="140" cy="138" r="5" /><path d="M140 78v5m0 108v5m-37-58h6m62 0h6" />
        <path d="m140 104 18 34h-18Z" fill="currentColor" opacity=".14" />
      </g> : <g>
        <path d="M140 131c-15-10-31-13-43-11v45c15-3 28 0 43 9 15-9 28-12 43-9v-45c-12-2-28 1-43 11Zm0 0v43" />
        <path d="m97 124-5-1v47c17-3 33 0 48 9 15-9 31-12 48-9v-47l-5 1m-88 45c16-3 32 2 45 9 13-7 29-12 45-9" />
        {[0, 1, 2, 3, 4].map(i => <g key={i} opacity=".55"><path d={`M103 ${130 + i * 6}c9 0 20 3 30 8m14 0c10-5 21-8 30-8`} strokeWidth=".6" /></g>)}
        <path d="m137 112 23-31c0 14-7 25-20 28m4-5 8-14m-6 11 6-1m-3-5 1-7" />
      </g>}
      <path d="M125 199h30m-24 4h18" strokeWidth=".5" />
      <path d="m140 194 2 2-2 2-2-2Z" fill="currentColor" />
    </g>
  </svg>;
}

export function SealMark({ style, small = false }: { style: string; small?: boolean }) {
  return <span className={`seal-mark seal-${style} ${small ? 'seal-small' : ''}`} aria-hidden="true">
    <span className="seal-ring"><span className="seal-letter">D</span><span className="seal-star">✦</span></span>
  </span>;
}

export function Progress({ value }: { value: number }) {
  return <div className="progress-track" role="progressbar" aria-label="Manuscript completion" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><div style={{ '--progress': `${value}%` } as CSSProperties} /></div>;
}
