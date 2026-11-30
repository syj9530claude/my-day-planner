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

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** 글자 폭 어림 (한글은 글자 크기만큼, 영문·숫자·기호는 그 절반 조금 넘게) */
const textW = (t, fs) => [...t].reduce((w, ch) => w + (/[가-힣ㄱ-ㅎ]/.test(ch) ? fs : fs * 0.58), 0);
/** 주어진 길이에 들어가게 자르기 (안 들어가면 …) */
function fitText(t, fs, room) {
  if (textW(t, fs) <= room) return t;
  const chars = [...t];
  while (chars.length > 1 && textW(`${chars.join('')}…`, fs) > room) chars.pop();
  return chars.length > 1 ? `${chars.join('')}…` : '';
}

export default function CircleClock({ items, now = new Date(), showHand = true, onSelect, selectedId, doneIds }) {
  const nowMin = nowMinutes(now);
  const handAngle = ang(nowMin);
  const lanes = useMemo(() => overlapLanes(items), [items]);
  // 큰 조각(바깥)을 먼저, 안쪽 고리를 나중에 그려야 위에 보인다
  // 누른 조각은 맨 나중에 그려서 위로 올라오게
  const ordered = useMemo(
    () => [...items].sort((a, b) => (a.id === selectedId) - (b.id === selectedId) || (lanes.get(a.id)?.lane || 0) - (lanes.get(b.id)?.lane || 0)),
    [items, lanes, selectedId],
  );
  /** 누른 조각은 바깥쪽으로 톡 튀어나오게 */
  const popOut = (it) => {
    if (it.id !== selectedId) return undefined;
    const [s, e] = span(it);
    const a = ang((s + e) / 2);
    return `translate(${f(12 * Math.cos(a))} ${f(12 * Math.sin(a))})`;
  };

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
        // 지금 하는 일: 은은하게 반짝 / 누른 조각: 튀어나오고 그림자 (지금 시각 바늘과 헷갈리지 않게 분홍 테두리는 쓰지 않음)
        const common = {
          fill: it.color,
          stroke: '#fff',
          strokeWidth: sel ? 5 : 3,
          className: `cc-sector ${active ? 'active' : ''} ${sel ? 'selected' : ''}`,
          transform: popOut(it),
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
        // 글자를 놓을 수 있는 반지름 범위 (안쪽 고리가 있으면 그 바깥만)
        const a = inner ? rIn + 2 : shared ? INNER + 4 : HUB + 10;
        const b = inner ? rOut - 2 : R - 6;
        const arcAt = (r) => (dur / 1440) * Math.PI * 2 * r;
        const done = doneIds?.has(it.id);

        // ① 넓은 조각: 그림 위, 이름 아래로 가로쓰기
        const rh = R * 0.62;
        const fsH = dur >= 120 ? 20 : 17;
        const roomH = arcAt(rh) - 12;
        // 이름이 잘리지 않고 다 들어갈 때만 가로쓰기 (아니면 ②처럼 세워 쓰기가 더 잘 보임)
        if (!inner && !shared && dur >= 55 && roomH >= Math.max(textW(it.title, fsH), 44)) {
          const [x, y] = pt(mid, rh);
          const title = fitText(it.title, fsH, roomH);
          return (
            <g key={`l-${it.id}`} className="cc-label" pointerEvents="none" transform={popOut(it)}>
              <text x={x} y={y - 4} textAnchor="middle" fontSize={dur >= 120 ? 38 : 32}>
                {it.emoji}
              </text>
              {title && (
                <text x={x} y={y + 26} textAnchor="middle" fontSize={fsH} className="cc-title">
                  {title}
                </text>
              )}
              {done && (
                <text x={x + 24} y={y - 26} textAnchor="middle" fontSize={20}>
                  ✅
                </text>
              )}
            </g>
          );
        }

        // ② 좁은 조각: 그림은 바깥쪽 끝에, 이름은 바퀴살 방향으로 세워 쓰기
        const es = clamp(arcAt(b - 16) * 0.8, 0, inner ? 24 : 28); // 그림 크기는 조각 폭에 맞춤
        const showEmoji = es >= 13;
        const rE = b - es / 2 - 2;
        const tEnd = showEmoji ? rE - es / 2 - 4 : b - 4;
        const tLen = tEnd - a;
        const fs = clamp(arcAt((a + tEnd) / 2) * 0.72, 0, 16);
        const title = fs >= 10.5 && tLen > 24 ? fitText(it.title, fs, tLen) : '';
        const deg = (mid / 1440) * 360 - 90; // 화면에서의 각도 (오른쪽 = 0°)
        const flip = deg > 90 && deg < 270; // 왼쪽 반은 뒤집어서 거꾸로 안 보이게
        const [tx, ty] = pt(mid, (a + tEnd) / 2);
        const [ex, ey] = pt(mid, rE);
        return (
          <g key={`l-${it.id}`} className="cc-label" pointerEvents="none" transform={popOut(it)}>
            {showEmoji && (
              <text x={ex} y={ey} textAnchor="middle" dominantBaseline="central" fontSize={es}>
                {it.emoji}
              </text>
            )}
            {title && (
              <text transform={`translate(${f(tx)} ${f(ty)}) rotate(${f(flip ? deg + 180 : deg)})`} textAnchor="middle" dominantBaseline="central" fontSize={fs} className="cc-title">
                {title}
              </text>
            )}
            {done && showEmoji && (
              <text x={ex + es * 0.45} y={ey - es * 0.45} textAnchor="middle" dominantBaseline="central" fontSize={Math.max(11, es * 0.55)}>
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
        <g className="cc-hand" pointerEvents="none">
          {/* 진한 남색 바늘 + 노란 끝 + 테두리 밖 '지금' 이름표 */}
          <line x1={C} y1={C} x2={C + (R - 4) * Math.cos(handAngle)} y2={C + (R - 4) * Math.sin(handAngle)} stroke="#fff" strokeWidth="12" strokeLinecap="round" />
          <line x1={C} y1={C} x2={C + (R - 4) * Math.cos(handAngle)} y2={C + (R - 4) * Math.sin(handAngle)} stroke="var(--hand)" strokeWidth="7" strokeLinecap="round" />
          <circle cx={C + (R - 4) * Math.cos(handAngle)} cy={C + (R - 4) * Math.sin(handAngle)} r="10" fill="var(--hand-tip)" stroke="var(--hand)" strokeWidth="3" />
          <g transform={`translate(${f(C + (R + 30) * Math.cos(handAngle))} ${f(C + (R + 30) * Math.sin(handAngle))})`}>
            <rect x="-31" y="-16" width="62" height="32" rx="16" fill="var(--hand-tip)" stroke="var(--hand)" strokeWidth="3" />
            <text textAnchor="middle" dominantBaseline="central" className="cc-now-tag">
              지금
            </text>
          </g>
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
