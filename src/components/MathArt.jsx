import { useEffect, useMemo, useState } from 'react';
import { cellsOf, tipsOf } from '../lib/math';
import { speak } from '../lib/sound';
import { FRIENDS, JewelFriend } from './SantaArt';

const PINK = '#ff7fb3';
const BLUE = '#5fb0ff';
const INK = '#4a3b4f';
const SOFT = '#8a7a90';
const LINE = '#d9cbdc';
const range = (n) => Array.from({ length: n }, (_, i) => i);

// ───────── 비법 그림 ─────────
function Frames({ boxes }) {
  const C = 44;
  const W = C * 5;
  const gap = 26;
  return (
    <svg className="mt-pic" viewBox={`-4 -4 ${boxes.length * (W + gap) - gap + 8} ${C * 2 + 8}`} style={{ maxWidth: boxes.length * 290 }}>
      {boxes.map((box, b) => (
        <g key={b} transform={`translate(${b * (W + gap)} 0)`}>
          <rect width={W} height={C * 2} rx="10" fill="#fff" stroke={LINE} strokeWidth="3" />
          <path d={`M0 ${C}H${W}${[1, 2, 3, 4].map((i) => `M${i * C} 0V${C * 2}`).join('')}`} stroke={LINE} strokeWidth="2" />
          {[...box].map((ch, i) => {
            const x = (i % 5) * C + C / 2;
            const y = Math.floor(i / 5) * C + C / 2;
            if (ch === '.') return null;
            if (ch === 'q') return <circle key={i} cx={x} cy={y} r="15" fill="#fff7d6" stroke="#ffb703" strokeWidth="3" strokeDasharray="6 5" />;
            const gone = ch !== ch.toLowerCase();
            return (
              <g key={i}>
                <circle cx={x} cy={y} r="16" fill={ch.toLowerCase() === 'a' ? PINK : BLUE} opacity={gone ? 0.25 : 1} />
                {gone && <path d={`M${x - 13} ${y - 13}L${x + 13} ${y + 13}M${x + 13} ${y - 13}L${x - 13} ${y + 13}`} stroke="#e5484d" strokeWidth="4" strokeLinecap="round" />}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

function NumberLine({ lo, hi, unit, start, n, d, hide }) {
  const G = 60;
  const ticks = range((hi - lo) / unit + 1).map((i) => lo + i * unit);
  const X = (v) => ((v - lo) / unit) * G + 30;
  const end = start + n * d;
  return (
    <svg className="mt-pic" viewBox={`0 0 ${(ticks.length - 1) * G + 60} 118`} style={{ maxWidth: Math.max(300, ticks.length * 72) }}>
      <path d={`M12 70H${(ticks.length - 1) * G + 48}`} stroke={LINE} strokeWidth="5" strokeLinecap="round" />
      {range(n).map((i) => {
        const a = X(start + i * d);
        const b = X(start + (i + 1) * d);
        const s = Math.sign(b - a);
        return (
          <g key={i}>
            <path d={`M${a + s * 5} 56Q${(a + b) / 2} 10 ${b - s * 5} 54`} fill="none" stroke={BLUE} strokeWidth="4" strokeLinecap="round" />
            <path d={`M${b - s * 16} 46L${b - s * 5} 55L${b - s * 4} 40`} fill="none" stroke={BLUE} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            {n > 1 && Math.abs(d) === 1 && (
              <text x={(a + b) / 2} y="26" textAnchor="middle" className="mt-t" fontSize="18" fill="#2f7fd6">
                {i + 1}
              </text>
            )}
          </g>
        );
      })}
      {ticks.map((v) => {
        const q = hide === v;
        const on = v === start || (n > 0 && v === end) || q;
        return (
          <g key={v}>
            <circle cx={X(v)} cy="70" r="6" fill={v === start ? PINK : n && v === end ? BLUE : LINE} />
            {on && <rect x={X(v) - 23} y="81" width="46" height="34" rx="12" fill={q ? '#fff0a8' : v === start ? '#ffd3e5' : '#d3e8ff'} />}
            <text x={X(v)} y="106" textAnchor="middle" className="mt-t" fontSize="25" fill={on ? INK : SOFT}>
              {q ? '?' : v}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** 가르기·모으기 그림. null은 빈칸 (blank에 들어갈 글자를 넘긴다) */
export function Bond({ top, l, r, blank = '', blankClass = '', className = 'mt-pic' }) {
  const dot = (v, x, y, fill) => {
    const empty = v === null;
    return (
      <g className={empty ? `mt-bond-blank ${blankClass}` : ''}>
        <circle cx={x} cy={y} r="35" fill={empty ? '#fff' : fill} stroke={empty ? '#ff4f93' : 'none'} strokeWidth="4" strokeDasharray={empty ? '9 6' : undefined} />
        <text x={x} y={y + 14} textAnchor="middle" className="mt-t" fontSize="40" fill={INK}>
          {empty ? blank : v}
        </text>
      </g>
    );
  };
  return (
    <svg className={className} viewBox="0 0 230 190" style={{ maxWidth: 250 }}>
      <path d="M115 42L52 145M115 42L178 145" stroke={LINE} strokeWidth="6" strokeLinecap="round" />
      {dot(top, 115, 42, '#fff0a8')}
      {dot(l, 52, 145, '#ffc4dc')}
      {dot(r, 178, 145, '#c2e0ff')}
    </svg>
  );
}

/** 10묶음은 긴 막대, 낱개는 작은 네모 */
function Blocks({ a, b, cut }) {
  const S = 13;
  const H = S * 10;
  const shapes = [];
  let x = 4;
  const put = ([t, o], color, [ct, co]) => {
    range(t).forEach((i) => {
      const gone = i >= t - ct;
      shapes.push(
        <g key={`${x}t`} opacity={gone ? 0.3 : 1}>
          <rect x={x} y="4" width={S + 3} height={H} rx="4" fill={color} />
          <path d={range(9).map((k) => `M${x} ${4 + S * (k + 1)}h${S + 3}`).join('')} stroke="#fff" strokeWidth="1.6" />
        </g>,
      );
      if (gone) shapes.push(<path key={`${x}x`} d={`M${x - 1} 40l${S + 5} 56m0 -56l-${S + 5} 56`} stroke="#e5484d" strokeWidth="4" strokeLinecap="round" />);
      x += S + 9;
    });
    if (t && o) x += 8;
    range(o).forEach((i) => {
      const cx = x + Math.floor(i / 5) * 26;
      const cy = 4 + H - 22 - (i % 5) * 26;
      const gone = i >= o - co;
      shapes.push(<rect key={`${x}o${i}`} x={cx} y={cy} width="21" height="21" rx="5" fill={color} opacity={gone ? 0.3 : 1} />);
      if (gone) shapes.push(<path key={`${x}ox${i}`} d={`M${cx + 2} ${cy + 2}l17 17m0 -17l-17 17`} stroke="#e5484d" strokeWidth="4" strokeLinecap="round" />);
    });
    x += Math.ceil(o / 5) * 26;
  };
  put(a, PINK, cut);
  if (b) {
    shapes.push(
      <text key="plus" x={x + 22} y="84" textAnchor="middle" className="mt-t" fontSize="40" fill={SOFT}>
        +
      </text>,
    );
    x += 46;
    put(b, BLUE, [0, 0]);
  }
  return (
    <svg className="mt-pic" viewBox={`0 0 ${x + 4} ${H + 8}`} style={{ maxWidth: Math.max(90, (x + 4) * 1.25) }}>
      {shapes}
    </svg>
  );
}

function Pairs({ x, ask }) {
  return (
    <div className="mt-pairs">
      {[1, 2, 3, 4, 5].map((s) => {
        const mine = x && (s === x || 10 - s === x);
        // 묻는 중에는 짝꿍을 가린다 (5와 5는 오른쪽만)
        const show = (v, right) => (mine && ask && (v !== x || (s === 5 && right)) ? '?' : v);
        return (
          <div key={s} className={mine ? 'on' : x ? 'off' : ''}>
            <b>{show(s, false)}</b>
            <span>🤝</span>
            <b>{show(10 - s, true)}</b>
          </div>
        );
      })}
    </div>
  );
}

/** 큰 뛰기: 거치는 수만 나란히 놓고 +3, −20처럼 적는다 */
function Jump({ pts, upto, ask }) {
  const G = 130;
  const order = [...pts].sort((a, b) => a - b);
  const X = (v) => order.indexOf(v) * G + 60;
  const W = (order.length - 1) * G + 120;
  const top = 96;
  return (
    <svg className="mt-pic" viewBox={`0 0 ${W} ${top + 62}`} style={{ maxWidth: W * 1.15 }}>
      <path d={`M20 ${top}H${W - 20}`} stroke={LINE} strokeWidth="6" strokeLinecap="round" />
      {pts.slice(0, upto).map((v, i) => {
        const a = X(v);
        const b = X(pts[i + 1]);
        const s = Math.sign(b - a);
        const far = Math.abs(b - a) / G;
        const d = pts[i + 1] - v;
        const up = far > 1 ? 4 : 34; // 멀리 뛸 때는 더 높이 (겹치지 않게)
        const c = d > 0 ? BLUE : '#ff7a59';
        return (
          <g key={i}>
            <path d={`M${a + s * 8} ${top - 12}Q${(a + b) / 2} ${up * 2 - top + 20} ${b - s * 8} ${top - 14}`} fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" />
            <path d={`M${b - s * 24} ${top - 20}L${b - s * 8} ${top - 13}L${b - s * 9} ${top - 31}`} fill="none" stroke={c} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <text x={(a + b) / 2} y={up + (far > 1 ? 20 : 12)} textAnchor="middle" className="mt-t mt-halo" fontSize="26" fill={d > 0 ? '#2f7fd6' : '#d9480f'}>
              {d > 0 ? `+${d}` : `−${-d}`}
            </text>
          </g>
        );
      })}
      {pts.slice(0, upto + 1).map((v, i) => {
        const hide = ask && i === pts.length - 1;
        return (
          <g key={v}>
            <circle cx={X(v)} cy={top} r="8" fill={i ? BLUE : PINK} />
            <rect x={X(v) - 36} y={top + 14} width="72" height="42" rx="14" fill={hide ? '#fff0a8' : i ? '#d3e8ff' : '#ffd3e5'} />
            <text x={X(v)} y={top + 45} textAnchor="middle" className="mt-t" fontSize="30" fill={INK}>
              {hide ? '?' : v}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** 세로셈. 올린 1과 빌려 온 10은 작은 글씨로 */
function Column({ a, op, b, show, lend, ask }) {
  const ans = op === '+' ? a + b : a - b;
  const C = 52;
  const right = 196;
  const digit = (n, i) => String(n)[String(n).length - 1 - i]; // i번째 자리 (0이 일의 자리)
  const at = (i) => right - i * C;
  const up = op === '+' && (a % 10) + (b % 10) >= 10 && show > 0;
  const row = (n, y, fill) =>
    range(String(n).length).map((i) => (
      <text key={i} x={at(i)} y={y} textAnchor="middle" className="mt-t" fontSize="46" fill={fill}>
        {digit(n, i)}
      </text>
    ));
  return (
    <svg className="mt-pic" viewBox="0 0 250 214" style={{ maxWidth: 260 }}>
      <rect x={at(0) - C / 2} y="2" width={C} height="210" rx="12" fill={show === 1 || (lend && !show) ? '#fff3c4' : '#f4eef6'} />
      <rect x={at(1) - C / 2} y="2" width={C} height="210" rx="12" fill={show === 2 ? '#fff3c4' : '#eef5ff'} />
      {up && (
        <text x={at(1)} y="28" textAnchor="middle" className="mt-t" fontSize="26" fill="#e5484d">
          1
        </text>
      )}
      {row(a, 76, INK)}
      {lend && (
        <g>
          <path d={`M${at(1) - 16} 74L${at(1) + 16} 42`} stroke="#e5484d" strokeWidth="4" strokeLinecap="round" />
          <text x={at(1)} y="30" textAnchor="middle" className="mt-t" fontSize="28" fill="#e5484d">
            {Math.floor(a / 10) - 1}
          </text>
          <text x={at(0)} y="30" textAnchor="middle" className="mt-t" fontSize="24" fill="#e5484d">
            10
          </text>
        </g>
      )}
      <text x={at(2) - 14} y="132" textAnchor="middle" className="mt-t" fontSize="42" fill={SOFT}>
        {op === '+' ? '+' : '−'}
      </text>
      {row(b, 132, INK)}
      <path d="M16 150H226" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {show === 1 && (
        <text x={at(0)} y="200" textAnchor="middle" className="mt-t" fontSize="46" fill="#ff4f93">
          {digit(ans, 0)}
        </text>
      )}
      {show === 2 &&
        (ask ? (
          <>
            <text x={at(0)} y="200" textAnchor="middle" className="mt-t" fontSize="46" fill="#ff4f93">
              {digit(ans, 0)}
            </text>
            <text x={at(1)} y="200" textAnchor="middle" className="mt-t" fontSize="46" fill="#ffb703">
              ?
            </text>
          </>
        ) : (
          row(ans, 200, '#ff4f93')
        ))}
    </svg>
  );
}

/** 접시마다 a개씩 b묶음 */
export function Groups({ a, b, className = 'mt-pic' }) {
  const S = 84;
  const per = b > 5 ? Math.ceil(b / 2) : b;
  const cols = a > 4 ? 3 : 2;
  const rows = Math.ceil(a / cols);
  const gap = a > 6 ? 21 : 24;
  return (
    <svg className={className} viewBox={`0 0 ${per * S} ${Math.ceil(b / per) * S}`} style={{ maxWidth: per * 104 }}>
      {range(b).map((g) => (
        <g key={g} transform={`translate(${(g % per) * S + S / 2} ${Math.floor(g / per) * S + S / 2})`}>
          <circle r="38" fill="#fff" stroke={LINE} strokeWidth="3" />
          {range(a).map((i) => {
            const y = Math.floor(i / cols);
            const inRow = y === rows - 1 ? a - cols * (rows - 1) : cols;
            return <circle key={i} cx={((i % cols) - (inRow - 1) / 2) * gap} cy={(y - (rows - 1) / 2) * gap} r="9" fill={g % 2 ? BLUE : PINK} />;
          })}
        </g>
      ))}
    </svg>
  );
}

/** 점을 a칸 b줄로 */
function Dots({ a, b, by }) {
  const S = 24;
  return (
    <svg className="mt-pic" viewBox={`0 0 ${a * S} ${b * S}`} style={{ maxWidth: a * 34 }}>
      {range(a * b).map((i) => {
        const x = i % a;
        const y = Math.floor(i / a);
        const pink = by === 'row' ? y % 2 === 0 : by === 'col' ? x % 2 === 0 : x < by;
        return <circle key={i} cx={x * S + S / 2} cy={y * S + S / 2} r="9.5" fill={pink ? PINK : BLUE} />;
      })}
    </svg>
  );
}

function Times({ a, b, ask }) {
  return (
    <div className="mt-times">
      {range(9).map((i) => (
        <span key={i} className={i + 1 === b ? 'on' : ''}>
          {a} × {i + 1} = <b>{ask && i + 1 === b ? '?' : a * (i + 1)}</b>
        </span>
      ))}
    </div>
  );
}

const PICS = { frames: Frames, line: NumberLine, blocks: Blocks, pairs: Pairs, jump: Jump, col: Column, groups: Groups, array: Dots, times: Times };

export function Pic({ pic, ask }) {
  const { t, ...props } = pic;
  if (t === 'bond') return <Bond {...props} blank={ask ? '?' : props.l + props.r} />;
  const Art = PICS[t];
  return <Art {...props} ask={ask} />;
}

// ───────── 문제 ─────────
const FOODS = ['🍓', '🍎', '🐥', '⭐', '🍬', '🐠', '🌷', '🚗', '🧁', '🐞', '🎈', '🍪'];

/** 흩어진 그림들. 누르면 '센 것' 표시가 된다 */
function CountField({ n, tappable }) {
  const [seen, setSeen] = useState([]);
  const items = useMemo(() => range(n).map((i) => ({ dx: ((i * 37) % 17) - 8, dy: ((i * 53) % 19) - 9, r: ((i * 71) % 31) - 15 })), [n]);
  const emoji = FOODS[n % FOODS.length];
  return (
    <div className="mt-count">
      {items.map((it, i) => {
        const on = seen.includes(i);
        const style = { transform: `translate(${it.dx}px, ${it.dy}px) rotate(${it.r}deg)` };
        if (!tappable) {
          return (
            <span key={i} style={style}>
              {emoji}
            </span>
          );
        }
        return (
          <button key={i} type="button" className={on ? 'on' : ''} style={style} aria-pressed={on} aria-label={`${i + 1}번째 그림`} onClick={() => setSeen((l) => (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]))}>
            {emoji}
          </button>
        );
      })}
    </div>
  );
}

/** 문제 한 개. value: 지금 쓴 답, mark: 'ok' | 'no' | '' */
export function Question({ p, value = '', mark = '', tappable = false }) {
  const blank = <span className={`mt-blank ${mark}`}>{value || (tappable ? <i>?</i> : '')}</span>;
  if (p.k === 'count') {
    return (
      <div className="mt-q k-count">
        <CountField key={p.a} n={p.a} tappable={tappable} />
        <div className="mt-eq">
          {blank}
          <small>개</small>
        </div>
      </div>
    );
  }
  if (p.k === 'bond') {
    const c = p.a - p.b;
    return (
      <div className="mt-q">
        <Bond top={p.c ? null : p.a} l={p.b} r={p.c ? c : null} blank={value || (tappable ? '?' : '')} blankClass={mark} className="mt-bond" />
      </div>
    );
  }
  return (
    <div className={`mt-q k-${p.k} ${p.k === 'mul' && p.c ? 'with-groups' : ''}`}>
      {p.k === 'mul' && p.c === 1 && (
        <>
          <Groups a={p.a} b={p.b} className="mt-groups" />
          <small>
            {p.a}씩 {p.b}묶음
          </small>
        </>
      )}
      <div className="mt-eq">
        {cellsOf(p).map((c, i) => (c === null ? <span key={i}>{blank}</span> : <b key={i} className={typeof c === 'string' ? 'op' : ''}>{c}</b>))}
      </div>
    </div>
  );
}

// ───────── 비법 보기 ─────────
/** 식의 {13}을 답 또는 ?로 */
function Eq({ eq, ask }) {
  const [a, ans, b] = eq.split(/[{}]/);
  return (
    <div className="mt-tip-eq">
      {a}
      {ans && <em>{ask ? '?' : ans}</em>}
      {b}
    </div>
  );
}

/**
 * 요정이 한 단계씩 알려 준다.
 * ask: 문제를 푸는 중이라 마지막에 답을 말하지 않고 물어본다 / reveal: 여러 번 틀려서 답까지 알려 준다
 */
export function TipPlayer({ p, ask = false, reveal = false, friend = 0 }) {
  const tips = useMemo(() => tipsOf(p), [p]);
  const [way, setWay] = useState(0);
  const [at, setAt] = useState(0);
  const tip = tips[Math.min(way, tips.length - 1)];
  const step = tip.steps[Math.min(at, tip.steps.length - 1)];
  const asking = ask && !reveal && !!step.ask;
  const text = asking ? step.ask : step.say;

  // 답을 알려 줄 차례가 되면 마지막 단계로
  useEffect(() => {
    if (reveal) setAt(tip.steps.length - 1);
  }, [reveal, tip]);
  useEffect(() => speak(text), [text]);

  const last = at >= tip.steps.length - 1;
  return (
    <div className="mt-tip">
      {tips.length > 1 && (
        <div className="mt-ways" role="group" aria-label="푸는 방법 고르기">
          {tips.map((t, i) => (
            <button
              key={t.name}
              type="button"
              className={`chip ${i === way ? 'on' : ''}`}
              aria-pressed={i === way}
              onClick={() => {
                setWay(i);
                setAt(0);
              }}
            >
              {i === 0 ? '⭐ ' : ''}
              {t.name}
            </button>
          ))}
        </div>
      )}
      <div className="mt-say">
        <span className="mt-friend">
          <JewelFriend f={FRIENDS[friend % FRIENDS.length]} />
        </span>
        <p aria-live="polite">{text}</p>
        <button type="button" className="icon-btn" onClick={() => speak(text)} aria-label="다시 읽어 주기">
          🔊
        </button>
      </div>
      <div className="mt-board">
        <Pic pic={step.pic} ask={asking} />
        {step.eq && <Eq eq={step.eq} ask={asking} />}
      </div>
      <div className="mt-steps">
        <button type="button" className="btn small ghost" disabled={!at} onClick={() => setAt(at - 1)}>
          ◀ 앞
        </button>
        <span aria-label={`${tip.steps.length}단계 중 ${at + 1}단계`}>
          {tip.steps.map((_, i) => (
            <i key={i} className={i <= at ? 'on' : ''} />
          ))}
        </span>
        {last ? (
          <button type="button" className="btn small ghost" onClick={() => setAt(0)}>
            ↺ 처음부터
          </button>
        ) : (
          <button type="button" className="btn small" onClick={() => setAt(at + 1)}>
            다음 ▶
          </button>
        )}
      </div>
    </div>
  );
}
