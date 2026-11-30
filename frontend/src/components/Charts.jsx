import { useEffect, useRef, useState } from 'react';

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const update = () => setWidth(Math.round(node.getBoundingClientRect().width));
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/**
 * Step chart: the value holds until the next point, which suits "how many things
 * happen in each week" better than a smoothed line that implies in-between values.
 */
export function StepChart({ data, height = 250, emptyText }) {
  const [ref, width] = useWidth();
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const pad = { top: 18, right: 14, bottom: 30, left: 30 };
  const max = Math.max(3, ...data.map((item) => item.value));
  const niceMax = max % 2 ? max + 1 : max;
  const innerW = Math.max(width - pad.left - pad.right, 10);
  const innerH = height - pad.top - pad.bottom;
  const slot = innerW / data.length;
  const y = (value) => pad.top + innerH - (value / niceMax) * innerH;

  let line = '';
  data.forEach((item, index) => {
    const x0 = pad.left + index * slot;
    const x1 = x0 + slot;
    line += `${index === 0 ? 'M' : 'L'}${x0},${y(item.value)} L${x1},${y(item.value)} `;
  });
  const area = data.length
    ? `${line} L${pad.left + innerW},${pad.top + innerH} L${pad.left},${pad.top + innerH} Z`
    : '';
  const ticks = [0, niceMax / 2, niceMax];

  return (
    <div className="chart-frame" ref={ref} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Events per week for the next six weeks">
          <defs>
            <linearGradient id="stepFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--violet)" stopOpacity=".26" />
              <stop offset="100%" stopColor="var(--violet)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={pad.left} x2={pad.left + innerW} y1={y(tick)} y2={y(tick)} className="chart-grid" />
              <text x={pad.left - 10} y={y(tick) + 4} textAnchor="end" className="chart-tick">{tick}</text>
            </g>
          ))}
          {total > 0 && (
            <>
              <path d={area} fill="url(#stepFill)" />
              <path d={line} className="chart-line" />
              {data.map((item, index) => item.value > 0 && (
                <circle key={item.label} cx={pad.left + index * slot + slot / 2} cy={y(item.value)} r="4.5" className="chart-dot" />
              ))}
            </>
          )}
          {data.map((item, index) => (
            <text key={item.label} x={pad.left + index * slot + slot / 2} y={height - 8} textAnchor="middle" className="chart-tick">{item.label}</text>
          ))}
        </svg>
      )}
      {total === 0 && <p className="chart-empty">{emptyText}</p>}
    </div>
  );
}

export function Donut({ segments, centerLabel, size = 168 }) {
  const total = segments.reduce((sum, item) => sum + item.value, 0);
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${centerLabel}: ${total} total`}>
        <circle cx={size / 2} cy={size / 2} r={radius} className="donut-track" strokeWidth={stroke} />
        {total > 0 && segments.map((segment) => {
          if (!segment.value) return null;
          const length = (segment.value / total) * circumference;
          const gap = segments.filter((item) => item.value).length > 1 ? 4 : 0;
          const node = (
            <circle
              key={segment.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={segment.color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${Math.max(length - gap, 0.5)} ${circumference}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
          offset += length;
          return node;
        })}
      </svg>
      <div className="donut-center">
        <b>{total}</b>
        <span>{centerLabel}</span>
      </div>
    </div>
  );
}
