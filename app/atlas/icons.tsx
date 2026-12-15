const glyphs = {
  arrow: <path d="M4 12h16m-7-7 7 7-7 7" />,
  back: <path d="M20 12H4m7 7-7-7 7-7" />,
  out: <path d="M5 19 19 5M6 5h13v13" />,
  mail: (
    <>
      <rect x="2" y="4.7" width="20" height="14.6" rx="2" />
      <path d="m3 6 9 7 9-7" />
    </>
  ),
  download: <path d="M12 2v13m-5-5 5 5 5-5M4 15v5h16v-5" />,
  menu: <path d="M3 8h18M3 16h18" />,
  close: <path d="M4 4l16 16M20 4 4 20" />,
  spark: <path stroke="none" fill="currentColor" d="m12 0 2.35 8.98L23 12l-8.65 2.55L12 24l-2.6-9.45L1 12l8.4-3.02Z" />,
  plus: <path d="M5 12h14m-7-7v14" />,
  pause: <path d="M8 5v14m8-14v14" strokeWidth="3.25" />,
  play: <path fill="currentColor" stroke="none" d="m6 3 15 9-15 9Z" />,
  medal: (
    <>
      <circle cx="12" cy="8.5" r="6.5" />
      <path d="m7.5 13-2 9 6.5-3 6.5 3-2-9M9.5 8.5l1.8 1.8L15 7" />
    </>
  ),
};

export function Icon({ name }: { name: keyof typeof glyphs }) {
  return (
    <svg
      className={`glyph g-${name}`}
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.75"
      aria-hidden="true"
    >
      {glyphs[name]}
    </svg>
  );
}

const branch = (
  <>
    <path d="M30 60C9 50 5 32 16 15" fill="none" stroke="currentColor" strokeWidth="1.7" />
    <path d="M14 18c-.5-4 3-9 8-10-1 5-3 8-8 10ZM12 26q3-8 10-8-2 6-10 8ZM11 35q3-7 9-8-1 6-9 8ZM14 45q0-7 5-10 2 6-5 10ZM20 52q-2-7 2-11 4 7-2 11ZM28 58q-5-6-3-11 6 5 3 11ZM12 24C6 21 6 15 7 12q6 6 5 12ZM11 35Q2 31 3 23q8 6 8 12ZM14 45Q5 43 3 35q9 3 11 10ZM20 53Q9 53 7 45q8 1 13 8ZM28 59q-8 4-16-3 7-2 16 3Z" fill="currentColor" />
  </>
);

export function Laurel() {
  return (
    <svg className="prize" aria-hidden="true" viewBox="0 0 76 68" width="68" height="60">
      {branch}
      <g transform="translate(76 0) scale(-1 1)">{branch}</g>
      <g
        transform="translate(20 14) scale(1.5)"
        stroke="currentColor"
        fill="none"
        strokeWidth="1.3"
        strokeLinejoin="round"
      >
        <path d="M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2v1q0 5 5 5m11-6h4v1q0 5-5 5M12 14v5M7 21h10l-1-2H8Z" />
      </g>
      <path fill="currentColor" d="m38 4 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z" />
    </svg>
  );
}

// The approved sky starts here in the preview’s deterministic random sequence.
function starPositions() {
  let seed = 1734102088;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  return Array.from({ length: 69 }, (_, index) => ({
    left: `${(random() * 100).toFixed(1)}%`,
    top: `${(random() * 100).toFixed(1)}%`,
    width: index % 10 === 0 ? 3 : index % 3 === 0 ? 2 : 1,
    opacity: (random() * 0.62 + 0.2).toFixed(2),
  }));
}

const stars = starPositions();

export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      {stars.map((style, index) => <i key={index} style={style} />)}
    </div>
  );
}
