import { useMemo } from 'react';

/**
 * Generates a clean deterministic SVG QR-style boarding code matrix
 * seeded from the booking PNR so tickets look crisp with zero external requests.
 */
export default function TicketQR({ value = 'SF00000', size = 128 }) {
  const cells = useMemo(() => {
    const dim = 21;
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const isFinder = (r, c, sr, sc) => {
      const dr = r - sr;
      const dc = c - sc;
      if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null;
      if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
      if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
      return false;
    };

    const rects = [];
    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) {
        const f1 = isFinder(r, c, 0, 0);
        const f2 = isFinder(r, c, 0, dim - 7);
        const f3 = isFinder(r, c, dim - 7, 0);
        let filled = false;
        if (f1 !== null) filled = f1;
        else if (f2 !== null) filled = f2;
        else if (f3 !== null) filled = f3;
        else if (r === 6 || c === 6) filled = (r + c) % 2 === 0;
        else {
          hash ^= r * 31 + c * 17;
          hash = Math.imul(hash, 16777619);
          filled = (hash >>> 0) % 100 < 46;
        }
        if (filled) rects.push({ r, c });
      }
    }
    return rects;
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 21 21"
      role="img"
      aria-label={`Ticket code for ${value}`}
      style={{
        background: '#fff',
        padding: 8,
        borderRadius: 10,
        border: '1px solid var(--border-strong)',
        boxSizing: 'content-box',
      }}
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.r}-${cell.c}`}
          x={cell.c}
          y={cell.r}
          width={1}
          height={1}
          fill="#16202a"
        />
      ))}
    </svg>
  );
}
