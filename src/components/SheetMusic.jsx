import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { isBlack, noteColor, solfege, staffStep } from '../lib/piano';

// 오선 악보 — 줄 간격 10을 기준으로 그리고 K배로 키운다. 맨 윗줄 y=0, 맨 아랫줄 y=40
const K = 1.35;
const TOP = 30; // 윗줄 위 여백
const BOTTOM = 77; // 윗줄 아래로 쓰는 높이 (계이름 포함)
const CLEF_W = 46;
const noteY = (m) => 50 - staffStep(m) * 5;
const noteW = (len) => 26 + Math.min(4, len) * 9;

/** 음들을 마디로 나눈다 */
function toBars(song) {
  const bars = [];
  let bar = [];
  let acc = song.pickup ? song.beats - song.pickup : 0;
  song.notes.forEach((n, i) => {
    bar.push({ ...n, i });
    acc += n.len;
    if (acc >= song.beats - 0.001) {
      bars.push(bar);
      bar = [];
      acc = 0;
    }
  });
  if (bar.length) bars.push(bar);
  return bars;
}

function Clef() {
  return (
    <path
      d="M15 34 C9 33 9 24 16 24 C24 24 25 37 15 39 C4 40 0 29 6 21 C11 14 20 9 19 -4 C18 -13 12 -11 12 -2 C12 9 16 34 18 46 C19 55 9 56 8 49"
      fill="none"
      stroke="#4a3b4f"
      strokeWidth="2.6"
      strokeLinecap="round"
      transform="translate(4 0)"
    />
  );
}

function Rest({ x, len }) {
  if (len >= 2) return <rect x={x - 6} y={len >= 4 ? 10 : 15} width="12" height="5" fill="#4a3b4f" />;
  if (len < 1) return <path d={`M${x - 3} 14 q4 4 7 0 l-5 16`} fill="none" stroke="#4a3b4f" strokeWidth="2.4" strokeLinecap="round" />;
  return <path d={`M${x - 3} 8 l6 8 q-6 5 1 11 q-8 -2 -3 7`} fill="none" stroke="#4a3b4f" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />;
}

function Note({ n, x, status, names }) {
  const len = n.len;
  if (!n.m) return <Rest x={x} len={len} />;
  const y = noteY(n.m);
  const color = noteColor(n.m);
  const hollow = len >= 2;
  const up = y > 20;
  const sx = up ? x + 5.6 : x - 5.6;
  const ledger = [];
  for (let ly = 50; ly <= y; ly += 10) ledger.push(ly);
  for (let ly = -10; ly >= y; ly -= 10) ledger.push(ly);
  const dotted = [0.75, 1.5, 3].includes(len);
  return (
    <g className={`sm-note ${status}`}>
      {status === 'now' && <rect x={x - 15} y={-26} width="30" height={BOTTOM + 22} rx="12" fill="#ffe27a" opacity="0.75" />}
      {ledger.map((ly) => (
        <line key={ly} x1={x - 11} x2={x + 11} y1={ly} y2={ly} stroke="#9a8aa0" strokeWidth="1.2" />
      ))}
      {isBlack(n.m) && (
        <text x={x - 14} y={y + 5} textAnchor="middle" fontSize="15" fill={color}>
          ♯
        </text>
      )}
      <ellipse cx={x} cy={y} rx="6.4" ry="4.8" transform={`rotate(-18 ${x} ${y})`} fill={hollow ? '#fff' : color} stroke={color} strokeWidth={hollow ? 2.6 : 1} />
      {len < 4 && <line x1={sx} x2={sx} y1={y} y2={up ? y - 32 : y + 32} stroke={color} strokeWidth="1.9" strokeLinecap="round" />}
      {len < 1 && <path d={up ? `M${sx} ${y - 32} q10 8 5 19` : `M${sx} ${y + 32} q10 -8 5 -19`} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />}
      {dotted && <circle cx={x + 11} cy={y % 10 === 0 ? y - 4 : y} r="2" fill={color} />}
      {names && (
        <text x={x} y={72} textAnchor="middle" fontSize="13" className="sm-name" fill={color}>
          {solfege(n.m)}
        </text>
      )}
    </g>
  );
}

/**
 * song: { notes: [{ m, len }], beats, pickup? }
 * at: 지금 칠 음 번호 (-1이면 없음) / doneTo: 이 번호 앞까지는 친 음 / caret: 맨 끝에 입력 자리 표시
 */
function SheetMusic({ song, at = -1, doneTo = 0, names = true, caret = false }) {
  const boxRef = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = boxRef.current;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // 화면 폭에 맞게 마디를 줄로 나누고, 줄이 꽉 차게 벌린다
  const lines = useMemo(() => {
    const W = Math.max(240, width / K - 4);
    const out = [];
    let line = [];
    let used = CLEF_W;
    toBars(song).forEach((bar) => {
      const w = bar.reduce((a, n) => a + noteW(n.len), 14);
      if (line.length && used + w > W) {
        out.push({ bars: line, used });
        line = [];
        used = CLEF_W;
      }
      line.push({ bar, w });
      used += w;
    });
    if (line.length || !out.length) out.push({ bars: line, used });
    return out.map(({ bars, used: u }) => {
      const k = u > W * 0.6 ? (W - CLEF_W) / Math.max(1, u - CLEF_W) : 1;
      let x = CLEF_W;
      const notes = [];
      const barX = [];
      bars.forEach(({ bar, w }) => {
        let nx = x + 8 * k;
        bar.forEach((n) => {
          notes.push({ n, x: nx + (noteW(n.len) * k) / 2 - noteW(n.len) * 0.12 * k });
          nx += noteW(n.len) * k;
        });
        x += w * k;
        barX.push(x);
      });
      return { notes, barX, end: x, W };
    });
  }, [song, width]);

  // 지금 칠 음이 있는 줄이 보이게 내려 준다 (이 상자 안에서만)
  const focus = caret ? song.notes.length - 1 : at;
  const lineAt = lines.findIndex((l) => l.notes.some(({ n }) => n.i === focus));
  useEffect(() => {
    const box = boxRef.current;
    const el = box?.children[lineAt];
    if (el) box.scrollTo({ top: Math.max(0, el.offsetTop - box.offsetTop - 8), behavior: 'smooth' });
  }, [lineAt]);

  return (
    <div className="sheet" ref={boxRef} aria-label="악보">
      {width > 0 &&
        lines.map((l, li) => {
          const last = li === lines.length - 1;
          return (
            <svg key={li} width={l.W * K} height={(TOP + BOTTOM) * K} viewBox={`0 ${-TOP} ${l.W} ${TOP + BOTTOM}`}>
              {[0, 10, 20, 30, 40].map((y) => (
                <line key={y} x1="0" x2={l.W} y1={y} y2={y} stroke="#b9acbe" strokeWidth="1" />
              ))}
              <Clef />
              {l.barX.map((x, i) => (
                <line key={x} x1={x - 1} x2={x - 1} y1="0" y2="40" stroke="#7d6c83" strokeWidth={last && !caret && i === l.barX.length - 1 ? 3 : 1.2} />
              ))}
              {l.notes.map(({ n, x }) => (
                <Note key={n.i} n={n} x={x} names={names} status={n.i === at ? 'now' : n.i < doneTo ? 'done' : ''} />
              ))}
              {caret && last && <rect className="sm-caret" x={Math.min(l.W - 6, l.end + 8)} y="-6" width="4" height="52" rx="2" fill="#ff4f93" />}
            </svg>
          );
        })}
    </div>
  );
}

export default memo(SheetMusic);
