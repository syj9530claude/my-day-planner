import { useMemo } from 'react';
import { span, nowMinutes, isNow, overlapLanes } from '../lib/time';

// 24시간 원형 시간표. 맨 위가 밤 12시(자정), 맨 아래가 낮 12시.
// 같은 시간에 하는 일이 있으면, 먼저 시작한 일은 큰 조각으로 두고 같이 하는 일은 안쪽 고리에 그린다.
const SIZE = 600;
const C = SIZE / 2;
const R = 236;
const HUB = 52; // 가운데 동그라미 바깥
const INNER = R * 0.6; // 안쪽 고리가 차지하는 바깥 경계

const ang = (m) => (m / 1440) * Math.PI * 2 - Math.PI / 2;
const pt = (m, r) => [C + r * Math.cos(ang(m)), C + r * Math.sin(ang(m))];
const f = (n) => n.toFixed(2);

function sectorPath(s, e0, rIn, rOut) {
  const full = e0 - s >= 1440;
  if (full && rIn <= 0) return null;
  const e = full ? s + 1439.9 : e0;
  const [x1, y1] = pt(s, rOut);
  const [x2, y2] = pt(e, rOut);
  const large = e - s > 720 ? 1 : 0;
  if (rIn <= 0) return `M${C} ${C} L${f(x1)} ${f(y1)} A${rOut} ${rOut} 0 ${large} 1 ${f(x2)} ${f(y2)} Z`;
  const [x3, y3] = pt(e, rIn);
  const [x4, y4] = pt(s, rIn);
  return `M${f(x1)} ${f(y1)} A${rOut} ${rOut} 0 ${large} 1 ${f(x2)} ${f(y2)} L${f(x3)} ${f(y3)} A${rIn} ${rIn} 0 ${large} 0 ${f(x4)} ${f(y4)} Z`;
}

/** 조각의 안쪽·바깥쪽 반지름 */
function bandOf(info) {
  if (!info || info.lane === 0) return [0, R];
  const w = (INNER - HUB) / (info.lanes - 1);
  const rIn = HUB + (info.lane - 1) * w;
  return [rIn, rIn + w];
}

const short = (t, n) => (t.length > n ? `${t.slice(0, n)}…` : t);

export default function CircleClock({ items, now = new Date(), showHand = true, onSelect, selectedId, doneIds }) {
  const nowMin = nowMinutes(now);
  const handAngle = ang(nowMin);
  const lanes = useMemo(() => overlapLanes(items), [items]);
  // 큰 조각(바깥)을 먼저, 안쪽 고리를 나중에 그려야 위에 보인다
  const ordered = useMemo(() => [...items].sort((a, b) => (lanes.get(a.id)?.lane || 0) - (lanes.get(b.id)?.lane || 0)), [items, lanes]);

  return (
    <svg className="circle-clock" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="동그라미 시간표">
      <defs>
        <filter id="cc-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#d48aa8" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* 바깥 테두리와 빈 시간 */}
      <circle cx={C} cy={C} r={R + 44} fill="var(--clock-rim)" filter="url(#cc-shadow)" />
      <circle cx={C} cy={C} r={R} fill="var(--clock-empty)" />

      {/* 일정 조각 */}
      {ordered.map((it) => {
        const [s, e] = span(it);
        const [rIn, rOut] = bandOf(lanes.get(it.id));
        const d = sectorPath(s, e, rIn, rOut);
        const active = showHand && isNow(it, nowMin);
        const sel = selectedId === it.id;
        const common = {
          fill: it.color,
          stroke: active || sel ? 'var(--pink-deep)' : '#fff',
          strokeWidth: active || sel ? 7 : 3,
          className: `cc-sector ${active ? 'active' : ''}`,
          onClick: onSelect ? () => onSelect(it) : undefined,
          style: onSelect ? { cursor: 'pointer' } : undefined,
        };
        return d ? <path key={it.id} d={d} {...common} /> : <circle key={it.id} cx={C} cy={C} r={R} {...common} />;
      })}

      {/* 글자와 그림 */}
      {ordered.map((it) => {
        const [s, e] = span(it);
        const dur = e - s;
        const mid = (s + e) / 2;
        const info = lanes.get(it.id);
        const inner = info && info.lane > 0;
        const shared = info && info.lanes > 1;
        const [rIn, rOut] = bandOf(info);
        // 안쪽 고리는 고리 가운데에, 안쪽 고리와 겹치는 큰 조각은 바깥쪽에 글자를 둔다
        const rLabel = inner ? (rIn + rOut) / 2 : shared ? R * 0.8 : null;
        const arc = (dur / 1440) * Math.PI * 2 * (rLabel || R * 0.64);
        if (dur < 20 || (inner && arc < 30)) return null;
        const big = !inner && dur >= 55 && !(shared && arc < 70);
        const [x, y] = pt(mid, rLabel || (big ? R * 0.64 : R * 0.76));
        const done = doneIds?.has(it.id);
        return (
          <g key={`l-${it.id}`} className="cc-label" pointerEvents="none">
            <text x={x} y={big ? y - 4 : y + 10} textAnchor="middle" fontSize={big ? 38 : 26}>
              {it.emoji}
            </text>
            {big && (
              <text x={x} y={y + 30} textAnchor="middle" fontSize={dur >= 120 ? 20 : 16} className="cc-title">
                {short(it.title, dur >= 120 ? 7 : 5)}
              </text>
            )}
            {done && (
              <text x={x + (big ? 26 : 18)} y={big ? y - 26 : y - 10} textAnchor="middle" fontSize={big ? 24 : 18}>
                ✅
              </text>
            )}
          </g>
        );
      })}

      {/* 시각 눈금 */}
      {Array.from({ length: 24 }, (_, h) => {
        const [x1, y1] = pt(h * 60, R);
        const [x2, y2] = pt(h * 60, R + (h % 3 === 0 ? 14 : 8));
        const [tx, ty] = pt(h * 60, R + 30);
        return (
          <g key={h}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ink-soft)" strokeWidth={h % 3 === 0 ? 3 : 2} />
            <text x={tx} y={ty + 7} textAnchor="middle" className={`cc-hour ${h % 3 === 0 ? 'major' : ''}`}>
              {h}
            </text>
          </g>
        );
      })}

      {/* 지금 시각 바늘 */}
      {showHand && (
        <g className="cc-hand">
          <line
            x1={C}
            y1={C}
            x2={C + (R - 8) * Math.cos(handAngle)}
            y2={C + (R - 8) * Math.sin(handAngle)}
            stroke="var(--pink-deep)"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle cx={C + (R - 8) * Math.cos(handAngle)} cy={C + (R - 8) * Math.sin(handAngle)} r="11" fill="var(--pink-deep)" stroke="#fff" strokeWidth="4" />
        </g>
      )}
      <circle cx={C} cy={C} r="46" fill="#fff" stroke="var(--pink)" strokeWidth="5" />
      <text x={C} y={C - 4} textAnchor="middle" fontSize="30">
        {nowMin >= 360 && nowMin < 1080 ? '☀️' : '🌙'}
      </text>
      {showHand && (
        <text x={C} y={C + 26} textAnchor="middle" className="cc-now">
          {String(now.getHours()).padStart(2, '0')}:{String(now.getMinutes()).padStart(2, '0')}
        </text>
      )}
    </svg>
  );
}
