import { useEffect, useState } from 'react';

/** True one frame after mount, so CSS transitions animate from zero. */
export function useEntered() {
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return entered;
}

export type Tone = 'lavender' | 'eucalyptus' | 'peach';

export function BarList({
  rows,
  label,
  unit,
  tone = 'lavender',
}: {
  rows: { key: string; label: string; value: number }[];
  label: string;
  unit: string;
  tone?: Tone;
}) {
  const entered = useEntered();
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className={`barList ${tone}`} aria-label={label}>
      {rows.map((r, i) => (
        <li key={r.key}>
          <span className="barLabel">{r.label}</span>
          <span
            className="barTrack"
            data-tip={`${r.label}: ${r.value} ${unit}`}
            role="img"
            aria-label={`${r.label}: ${r.value} ${unit}`}
          >
            <i
              style={{
                width: entered ? `${(r.value / max) * 100}%` : '0%',
                transitionDelay: `${i * 40}ms`,
              }}
            />
          </span>
          <b className="barValue">{r.value}</b>
        </li>
      ))}
    </ul>
  );
}

export function Donut({
  segments,
  total,
  caption,
  label,
}: {
  segments: { key: string; label: string; value: number; tone: Tone }[];
  total: number;
  caption: string;
  label: string;
}) {
  const entered = useEntered();
  const [active, setActive] = useState<string>();
  const r = 46;
  let offset = 0;
  const shown = segments.find((s) => s.key === active);
  return (
    <div className="donutWrap">
      <svg
        className="donut"
        viewBox="0 0 120 120"
        role="img"
        aria-label={label}
      >
        <circle className="donutTrack" cx="60" cy="60" r={r} />
        {segments.map((s) => {
          const share = total ? (s.value / total) * 100 : 0;
          const gap = segments.filter((x) => x.value > 0).length > 1 ? 1.6 : 0;
          const length = Math.max(0, share - gap);
          const el = (
            <circle
              key={s.key}
              className={`donutSeg ${s.tone} ${active && active !== s.key ? 'dim' : ''}`}
              cx="60"
              cy="60"
              r={r}
              pathLength="100"
              strokeDasharray={`${entered ? length : 0} 100`}
              strokeDashoffset={-offset}
              transform="rotate(-90 60 60)"
              onMouseEnter={() => setActive(s.key)}
              onMouseLeave={() => setActive(undefined)}
            />
          );
          offset += share;
          return el;
        })}
        <text className="donutValue" x="60" y="60" textAnchor="middle">
          {shown ? shown.value : total}
        </text>
        <text className="donutCaption" x="60" y="76" textAnchor="middle">
          {shown ? shown.label.toLowerCase() : caption}
        </text>
      </svg>
      <ul className="legend">
        {segments.map((s) => (
          <li
            key={s.key}
            onMouseEnter={() => setActive(s.key)}
            onMouseLeave={() => setActive(undefined)}
          >
            <i className={`swatch ${s.tone}`} aria-hidden="true" />
            <span>{s.label}</span>
            <b>{s.value}</b>
            <small>{total ? Math.round((s.value / total) * 100) : 0}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Ring({
  value,
  max,
  label,
  tone = 'peach',
  size = 64,
}: {
  value: number;
  max: number;
  label: string;
  tone?: Tone;
  size?: number;
}) {
  const entered = useEntered();
  const share = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <svg
      className={`ring ${tone}`}
      width={size}
      height={size}
      viewBox="0 0 44 44"
      role="img"
      aria-label={label}
    >
      <circle className="ringTrack" cx="22" cy="22" r="18" />
      <circle
        className="ringValue"
        cx="22"
        cy="22"
        r="18"
        pathLength="100"
        strokeDasharray={`${entered ? share : 0} 100`}
        transform="rotate(-90 22 22)"
      />
      <text x="22" y="25" textAnchor="middle">
        {Math.round(share)}%
      </text>
    </svg>
  );
}

export function SplitMeter({
  parts,
  label,
}: {
  parts: { key: string; label: string; value: number; tone: Tone | 'muted' }[];
  label: string;
}) {
  const entered = useEntered();
  const total = parts.reduce((n, p) => n + p.value, 0);
  return (
    <div className="splitMeter" role="img" aria-label={label}>
      {parts.map((p) =>
        p.value > 0 ? (
          <span
            key={p.key}
            className={p.tone}
            data-tip={`${p.label}: ${p.value}`}
            style={{
              flexGrow: entered ? p.value / Math.max(1, total) : 0.0001,
            }}
          />
        ) : null,
      )}
    </div>
  );
}
