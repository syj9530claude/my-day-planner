// 수학 놀이: 문제 만들기와 '쉬운 방법(비법)' 만들기. 화면 없이 계산만 한다.
//
// 문제 모양 { u: 단원, k: 종류, a, b, c }
//   count  그림 a개 세기            seq    a부터 b씩 커지는 수 4개 중 c번째가 빈칸
//   bond   전체 a를 b와 나머지로 (c: 0 나머지가 빈칸 / 1 전체가 빈칸)
//   add    a + b = □                sub    a − b = □
//   fill   a와 더해 10 (c: 0 → a + □ = 10 / 1 → □ + a = 10)
//   three  세 수 계산. s: '+-'면 a + b − c = □
//   mul    a × b = □ (a씩 b묶음. c가 1이면 묶음 그림을 같이 보여 준다)
//
// 비법 모양 { name, steps: [{ say: 읽어 줄 말, pic: 그림, eq: 식, ask }] }
//   마지막 단계에는 ask가 있다: 문제를 푸는 중에는 답 대신 이 물음을 보여 준다.
//   마지막 식의 {13}은 답 자리 — 푸는 중에는 ?로 가린다.

const NATIVE = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

/** 숫자 뒤에 알맞은 말 붙이기: j(8, '을') → '8을', j(5, '을') → '5를' */
export function j(n, w) {
  const last = n % 10;
  const closed = ![2, 4, 5, 9].includes(last); // 영·일·삼·육·칠·팔·십은 받침이 있다
  if (w === '으로') return `${n}${[0, 3, 6].includes(last) ? '으로' : '로'}`;
  const open = { 을: '를', 이: '가', 은: '는', 과: '와', 이에요: '예요' }[w];
  return `${n}${closed ? w : open}`;
}

const calc = (x, op, y) => (op === '+' ? x + y : x - y);
const SIGN = { '+': '+', '-': '−' };
const SAY = { '+': '더하기', '-': '빼기' };
const OPS = { add: '+', sub: '−', mul: '×' };

export function answerOf(p) {
  if (p.k === 'count') return p.a;
  if (p.k === 'seq') return p.a + p.b * p.c;
  if (p.k === 'bond') return p.c ? p.a : p.a - p.b;
  if (p.k === 'fill') return 10 - p.a;
  if (p.k === 'mul') return p.a * p.b;
  if (p.k === 'three') return calc(calc(p.a, p.s[0], p.b), p.s[1], p.c);
  return p.k === 'add' ? p.a + p.b : p.a - p.b;
}

/** 식을 칸으로 나눈 것. null이 빈칸 */
export function cellsOf(p) {
  if (p.k === 'seq') return seq(4, (i) => (i === p.c ? null : p.a + p.b * i));
  if (p.k === 'fill') return p.c ? [null, '+', p.a, '=', 10] : [p.a, '+', null, '=', 10];
  if (p.k === 'three') return [p.a, SIGN[p.s[0]], p.b, SIGN[p.s[1]], p.c, '=', null];
  return [p.a, OPS[p.k], p.b, '=', null];
}

export const pid = (p) => [p.k, p.a, p.b ?? '', p.c ?? '', p.s ?? ''].join('_');

/** 짧은 글로: 8 + 5 (엄마 아빠 기록용) */
export function textOf(p) {
  if (p.k === 'count') return `그림 ${p.a}개 세기`;
  if (p.k === 'seq') return cellsOf(p).map((x) => x ?? '□').join(', ');
  if (p.k === 'bond') return p.c ? `${j(p.b, '과')} ${p.a - p.b} 모으기` : `${j(p.a, '을')} ${j(p.b, '과')} □로 가르기`;
  return cellsOf(p).map((x) => x ?? '□').join(' ');
}

/** 소리로 읽어 줄 문제 */
export function sayOf(p) {
  if (p.k === 'count') return '그림이 모두 몇 개일까요?';
  if (p.k === 'seq') return '빈칸에 들어갈 수는 몇일까요?';
  if (p.k === 'bond') return p.c ? `${j(p.b, '과')} ${j(p.a - p.b, '을')} 모으면 몇일까요?` : `${j(p.a, '은')} ${j(p.b, '과')} 몇으로 가를 수 있을까요?`;
  if (p.k === 'fill') return `${j(p.a, '과')} 몇을 더하면 10이 될까요?`;
  if (p.k === 'three') return `${p.a} ${SAY[p.s[0]]} ${p.b} ${SAY[p.s[1]]} ${j(p.c, '은')} 몇일까요?`;
  if (p.k === 'mul' && p.c) return `${p.a}씩 ${p.b}묶음이면 모두 몇일까요?`;
  return `${p.a} ${{ add: '더하기', sub: '빼기', mul: '곱하기' }[p.k]} ${j(p.b, '은')} 몇일까요?`;
}

// ───────── 단원 ─────────
const pairs = (as, bs, fn) => as.flatMap((a) => bs.map((b) => fn(a, b))).filter(Boolean);
const from = (lo, hi, step = 1) => seq(Math.floor((hi - lo) / step) + 1, (i) => lo + i * step);

/** 두 자리 수끼리 (끝자리가 0인 수는 빼고) */
const two = (fn) => pairs(from(11, 98), from(11, 98), (a, b) => a % 10 && b % 10 && fn(a, b));
/** 구구단 단원 */
function times(id, emoji, [x, y], tip, [a, b]) {
  return {
    id, stage: 6, emoji, title: `${x}단과 ${y}단`, sub: `${x} × ${x === a ? b : 4}, ${y} × 7처럼`, tip,
    ex: { k: 'mul', a, b },
    pool: () => pairs([x, y], from(1, 9), (m, n) => ({ k: 'mul', a: m, b: n })),
  };
}

export const STAGES = [
  { key: 1, icon: '🌱', title: '수와 친해지기' },
  { key: 2, icon: '🌼', title: '더하기와 빼기 시작' },
  { key: 3, icon: '🌳', title: '10보다 큰 수' },
  { key: 4, icon: '🚀', title: '큰 수 더하기 빼기' },
  { key: 5, icon: '🔥', title: '받아올림과 받아내림' },
  { key: 6, icon: '✨', title: '곱셈과 구구단' },
];

export const UNITS = [
  {
    id: 'count', stage: 1, emoji: '🍓', title: '몇 개일까?', sub: '15까지 세기', tip: '5개씩 묶어서 세면 빨라요.',
    ex: { k: 'count', a: 8 },
    pool: () => from(4, 15).map((a) => ({ k: 'count', a })),
  },
  {
    id: 'seq', stage: 1, emoji: '🐛', title: '수의 순서', sub: '50까지 빈칸 채우기', tip: '바로 옆의 수를 보고 1만큼 앞이나 뒤로 가요.',
    ex: { k: 'seq', a: 6, b: 1, c: 2 },
    pool: () => pairs(from(1, 47), from(0, 3), (a, c) => ({ k: 'seq', a, b: 1, c })),
  },
  {
    id: 'split', stage: 1, emoji: '🍡', title: '가르기와 모으기', sub: '9까지', tip: '동그라미를 그려서 둘로 묶어 봐요.',
    ex: { k: 'bond', a: 7, b: 3, c: 0 },
    pool: () => from(3, 9).flatMap((a) => pairs(from(1, a - 1), [0, 1], (b, c) => ({ k: 'bond', a, b, c }))),
  },
  {
    id: 'add9', stage: 2, emoji: '🐣', title: '작은 수 더하기', sub: '답이 9까지', tip: '큰 수부터 시작해서 이어 세요.',
    ex: { k: 'add', a: 3, b: 5 },
    pool: () => pairs(from(1, 8), from(1, 8), (a, b) => a + b <= 9 && { k: 'add', a, b }),
  },
  {
    id: 'sub9', stage: 2, emoji: '🍪', title: '작은 수 빼기', sub: '9까지', tip: '조금 빼면 거꾸로 세고, 많이 빼면 사이를 세요.',
    ex: { k: 'sub', a: 7, b: 2 },
    pool: () => pairs(from(2, 9), from(1, 9), (a, b) => b <= a && { k: 'sub', a, b }),
  },
  {
    id: 'ten', stage: 2, emoji: '🤝', title: '10의 짝꿍', sub: '10 만들기와 10에서 빼기', tip: '짝꿍을 외워요: 1과 9, 2와 8, 3과 7, 4와 6, 5와 5.',
    ex: { k: 'fill', a: 7, c: 0 },
    pool: () => from(1, 9).flatMap((a) => [{ k: 'fill', a, c: 0 }, { k: 'fill', a, c: 1 }, { k: 'sub', a: 10, b: a }]),
  },
  {
    id: 'teen', stage: 3, emoji: '🍫', title: '십몇 놀이', sub: '10과 낱개로 나누기', tip: '10은 그대로 두고 낱개끼리만 계산해요.',
    ex: { k: 'add', a: 13, b: 4 },
    pool: () => [
      ...from(1, 9).map((b) => ({ k: 'add', a: 10, b })),
      ...pairs(from(11, 18), from(1, 8), (a, b) => (a % 10) + b <= 9 && { k: 'add', a, b }),
      ...pairs(from(11, 19), from(1, 9), (a, b) => b <= a % 10 && { k: 'sub', a, b }),
      ...from(11, 19).map((a) => ({ k: 'sub', a, b: 10 })),
    ],
  },
  {
    id: 'add20', stage: 3, emoji: '🎈', title: '10을 넘는 더하기', sub: '8 + 5처럼', tip: '큰 수를 먼저 10으로 만들고 남은 수를 더해요.',
    ex: { k: 'add', a: 8, b: 5 },
    pool: () => pairs(from(2, 9), from(2, 9), (a, b) => a + b > 10 && { k: 'add', a, b }),
  },
  {
    id: 'sub20', stage: 3, emoji: '🎏', title: '십몇에서 빼기', sub: '13 − 5처럼', tip: '10에서 먼저 빼고 남은 낱개를 더해요.',
    ex: { k: 'sub', a: 13, b: 5 },
    pool: () => pairs(from(11, 18), from(2, 9), (a, b) => b > a - 10 && { k: 'sub', a, b }),
  },
  {
    id: 'tens', stage: 4, emoji: '🏰', title: '몇십과 몇십몇', sub: '30 + 20, 45 + 3처럼', tip: '10묶음은 10묶음끼리, 낱개는 낱개끼리 계산해요.',
    ex: { k: 'add', a: 45, b: 3 },
    pool: () => [
      ...pairs(from(10, 80, 10), from(10, 80, 10), (a, b) => a + b <= 90 && { k: 'add', a, b }),
      ...pairs(from(20, 90, 10), from(10, 80, 10), (a, b) => b < a && { k: 'sub', a, b }),
      ...pairs(from(21, 58), from(1, 8), (a, b) => a % 10 && (a % 10) + b <= 9 && { k: 'add', a, b }),
      ...pairs(from(21, 59), from(1, 9), (a, b) => b <= a % 10 && { k: 'sub', a, b }),
    ],
  },
  {
    id: 'add2', stage: 4, emoji: '🚂', title: '두 자리 더하기', sub: '23 + 45처럼', tip: '몇십끼리, 몇끼리 따로 더해서 모아요.',
    ex: { k: 'add', a: 23, b: 45 },
    pool: () => two((a, b) => (a % 10) + (b % 10) < 10 && a + b < 100 && { k: 'add', a, b }),
  },
  {
    id: 'sub2', stage: 4, emoji: '🛶', title: '두 자리 빼기', sub: '58 − 23처럼', tip: '몇십끼리, 몇끼리 따로 빼요.',
    ex: { k: 'sub', a: 58, b: 23 },
    pool: () => two((a, b) => a - b >= 10 && a % 10 >= b % 10 && { k: 'sub', a, b }),
  },
  {
    id: 'addc1', stage: 5, emoji: '🎢', title: '몇십을 넘는 더하기', sub: '27 + 5처럼', tip: '먼저 몇십을 딱 채우고 남은 수를 더해요.',
    ex: { k: 'add', a: 27, b: 5 },
    pool: () => pairs(from(12, 89), from(2, 9), (a, b) => a % 10 && (a % 10) + b >= 10 && { k: 'add', a, b }),
  },
  {
    id: 'subc1', stage: 5, emoji: '🛝', title: '몇십을 지나는 빼기', sub: '32 − 7처럼', tip: '먼저 몇십까지 빼고, 남은 만큼 더 빼요.',
    ex: { k: 'sub', a: 32, b: 7 },
    pool: () => pairs(from(20, 98), from(2, 9), (a, b) => b > a % 10 && { k: 'sub', a, b }),
  },
  {
    id: 'three', stage: 5, emoji: '🚦', title: '세 수 계산', sub: '7 + 5 + 3, 8 + 7 − 6처럼', tip: '더하기만 있으면 10이 되는 짝꿍을 먼저 찾아요.',
    ex: { k: 'three', a: 7, b: 5, c: 3, s: '++' },
    pool: () => {
      const tens = pairs(from(1, 9), from(1, 9), (x, c) => [[x, 10 - x, c], [c, x, 10 - x], [x, c, 10 - x]])
        .flat()
        .map(([a, b, c]) => ({ k: 'three', a, b, c, s: '++' }));
      const steps = pairs(from(5, 18), from(2, 9), (a, b) => from(2, 9).flatMap((c) => ['+-', '-+', '--'].map((s) => ({ k: 'three', a, b, c, s }))))
        .flat()
        .filter((p) => {
          const mid = calc(p.a, p.s[0], p.b);
          const end = answerOf(p);
          return mid > 0 && mid < 19 && end > 0 && end < 19 && (p.s !== '+-' || (p.a < 10 && mid > 10)) && (p.s[0] === '+' || p.a > 10) && p.b !== p.c;
        });
      const seen = new Set();
      return [...tens, ...steps].filter((p) => !seen.has(pid(p)) && seen.add(pid(p)));
    },
  },
  {
    id: 'addc2', stage: 5, emoji: '🏔️', title: '두 자리 더하기 도전', sub: '27 + 35처럼', tip: '몇십끼리 더하고, 몇끼리 더하고, 둘을 모아요.',
    ex: { k: 'add', a: 27, b: 35 },
    pool: () => two((a, b) => (a % 10) + (b % 10) >= 10 && a + b < 100 && { k: 'add', a, b }),
  },
  {
    id: 'subc2', stage: 5, emoji: '🌋', title: '두 자리 빼기 도전', sub: '52 − 27처럼', tip: '몇십을 먼저 빼고, 남은 몇을 또 빼요.',
    ex: { k: 'sub', a: 52, b: 27 },
    pool: () => pairs(from(30, 98), from(11, 89), (a, b) => b % 10 && b < a && b % 10 > a % 10 && { k: 'sub', a, b }),
  },
  {
    id: 'add100', stage: 5, emoji: '💯', title: '100을 넘는 더하기', sub: '86 + 57처럼', tip: '몇십끼리 더한 수와 몇끼리 더한 수를 모아요.',
    ex: { k: 'add', a: 86, b: 57 },
    pool: () => two((a, b) => a + b > 100 && { k: 'add', a, b }),
  },
  {
    id: 'skip', stage: 6, emoji: '🐸', title: '뛰어 세기', sub: '2, 3, 4, 5, 10씩', tip: '몇씩 커지는지 먼저 찾아요.',
    ex: { k: 'seq', a: 3, b: 3, c: 2 },
    pool: () =>
      [[2, from(2, 14, 2)], [3, from(3, 18, 3)], [4, from(4, 24, 4)], [5, from(5, 30, 5)], [10, from(10, 60, 10)]].flatMap(([b, as]) =>
        pairs(as, [1, 2, 3], (a, c) => ({ k: 'seq', a, b, c })),
      ),
  },
  {
    id: 'mulpic', stage: 6, emoji: '🍇', title: '몇씩 몇 묶음', sub: '그림으로 곱셈 시작', tip: '4씩 3묶음은 4를 3번 더한 거예요. 400a0×00a03이라고 써요.',
    ex: { k: 'mul', a: 4, b: 3, c: 1 },
    pool: () => pairs(from(2, 6), from(2, 5), (a, b) => ({ k: 'mul', a, b, c: 1 })),
  },
  times('mul25', '🖐️', [2, 5], '2단은 쌍둥이 수, 5단은 끝이 5와 0이에요.', [5, 3]),
  times('mul34', '🍀', [3, 4], '3씩, 4씩 뛰어 세면 돼요. 4단은 2단의 두 배예요.', [4, 6]),
  times('mul67', '🎯', [6, 7], '5단을 먼저 구하고 나머지를 더해요.', [7, 4]),
  times('mul89', '👑', [8, 9], '9단은 10배에서 한 번만 빼면 돼요.', [9, 6]),
  {
    id: 'mulmix', stage: 6, emoji: '🏆', title: '구구단 왕', sub: '2단부터 9단까지 섞어서', tip: '앞뒤를 바꿔도 답이 같아요. 쉬운 쪽으로 바꿔서 풀어요.',
    ex: { k: 'mul', a: 8, b: 3 },
    pool: () => pairs(from(2, 9), from(2, 9), (a, b) => ({ k: 'mul', a, b })),
  },
];
export const unitOf = (id) => UNITS.find((u) => u.id === id);

/** 화면에만 있는 특별한 학습지 (단원은 아님) */
export const EXTRA = {
  mix: { id: 'mix', emoji: '🎲', title: '골고루 섞어 풀기' },
  miss: { id: 'miss', emoji: '🔁', title: '헷갈린 문제 다시' },
};
export const titleOf = (id) => (unitOf(id) || EXTRA[id])?.title || '';

const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const r = Math.floor(Math.random() * (i + 1));
    [a[i], a[r]] = [a[r], a[i]];
  }
  return a;
};
const tag = (u, list) => list.map((p) => ({ ...p, u }));

/** 겹치지 않게 n개 뽑기 (문제 가짓수가 모자라면 한 바퀴 더) */
function take(list, n) {
  if (!list.length) return [];
  let out = [];
  while (out.length < n) out = [...out, ...shuffle(list).slice(0, n - out.length)];
  // 같은 문제가 바로 이어 나오지 않게
  for (let i = 1; i < out.length; i += 1) {
    if (pid(out[i]) !== pid(out[i - 1])) continue;
    const s = out.findIndex((p, x) => pid(p) !== pid(out[i]) && pid(out[x - 1] || {}) !== pid(out[i]) && pid(out[x + 1] || {}) !== pid(out[i]));
    if (s >= 0) [out[i], out[s]] = [out[s], out[i]];
  }
  return out;
}

/** 한 단원 문제 n개. 전에 헷갈린 문제가 있으면 조금 섞어 준다 */
export function makeSet(u, n, misses = []) {
  const pool = tag(u, unitOf(u).pool());
  const again = shuffle(misses.filter((m) => m.u === u)).slice(0, Math.floor(n / 5));
  const ids = new Set(again.map(pid));
  return shuffle([...again, ...take(pool.filter((p) => !ids.has(pid(p))), n - again.length)]);
}

/** 이 단계부터 있는 단원들 (쉬운 단계는 건너뛸 수 있게) */
export const unitsFrom = (stage) => UNITS.filter((u) => u.stage >= stage);

/** 해 본 단원에서 골고루 */
export function makeMix(units, n) {
  const us = shuffle(units);
  const per = us.map((u, i) => take(tag(u, unitOf(u).pool()), Math.floor(n / us.length) + (i < n % us.length ? 1 : 0)));
  return shuffle(per.flat());
}

export const starsFor = (first, total) => (first >= total * 0.9 ? 3 : first >= total * 0.6 ? 2 : 1);

// ───────── 비법 ─────────
// 그림: frames(10칸 상자) / line(수직선) / bond(가르기) / blocks(10묶음과 낱개) / pairs(10의 짝꿍)
//      jump(큰 뛰기) / col(세로셈) / groups(묶음) / array(점 줄 세우기) / times(구구단)
/** 10칸 상자. 글자 하나가 한 칸: a 분홍, b 파랑, A·B 지운 것, q 빈칸 강조 */
const frames = (...boxes) => ({ t: 'frames', boxes: boxes.map((s) => s.padEnd(10, '.')) });
/** 이어진 동그라미를 10칸씩 나눠 담기 */
const inTens = (s) => frames(...(s.match(/.{1,10}/g) || ['']));
const rep = (c, n) => c.repeat(n);
/** 수직선: start에서 n번 뛰기 (d씩, 음수면 뒤로). span: 뛰기 전에도 같은 눈금이 보이게 끝까지의 칸 수 */
function line(start, n, d, { hide, span = n } = {}) {
  const u = Math.abs(d);
  const end = start + span * d;
  const lo = Math.max(0, Math.min(start, end) - u);
  return { t: 'line', lo, hi: Math.max(start, end) + u, unit: u, start, n, d, hide };
}
const bond = (top, l, r) => ({ t: 'bond', top, l, r });
const blocks = (a, b = null, cut = [0, 0]) => ({ t: 'blocks', a, b, cut });
const split10 = (n) => [Math.floor(n / 10), n % 10];

function tipCount(n) {
  const all = inTens(rep('a', n));
  const steps = [{ say: '손가락으로 하나씩 짚으면서 세요. 센 그림은 표시해 두세요.', pic: all }];
  if (n >= 5) steps.push({ say: '5개씩 묶으면 빨라요. 상자 한 줄이 5개예요.', pic: inTens(rep('a', 5) + rep('b', Math.min(5, n - 5)) + rep('a', Math.min(5, Math.max(0, n - 10)))) });
  if (n > 10) steps.push({ say: '꽉 찬 상자는 10개! 10 다음부터 이어서 세요.', pic: inTens(rep('a', 10) + rep('b', n - 10)) });
  steps.push({ say: `모두 ${n}개예요!`, ask: '모두 몇 개일까요?', pic: all });
  return [{ name: '묶어서 세기', steps }];
}

function tipSeq(p) {
  const ans = answerOf(p);
  const d = p.b;
  const back = p.c === 0;
  const near = back ? ans + d : ans - d;
  return [
    {
      name: '옆의 수 보기',
      steps: [
        { say: d === 1 ? '수가 1씩 커지고 있어요.' : `옆의 수를 봐요. ${d}씩 커지고 있어요.`, pic: { ...line(p.a, 3, d), hide: ans } },
        { say: back ? `${j(near, '을')} 봐요. 바로 앞의 수니까 ${j(d, '을')} 빼면 돼요.` : `${j(near, '을')} 봐요. ${near}에서 ${d}만큼 더 가요.`, pic: line(near, 1, back ? -d : d, { hide: ans }) },
        { say: `빈칸은 ${j(ans, '이에요')}!`, ask: '빈칸에 들어갈 수는 몇일까요?', pic: line(near, 1, back ? -d : d), eq: `${near} ${back ? '−' : '+'} ${d} = {${ans}}` },
      ],
    },
  ];
}

function tipSplit(a, b) {
  const c = a - b;
  return [
    {
      name: '동그라미로 묶기',
      steps: [
        { say: `동그라미를 ${a}개 놓아요.`, pic: frames(rep('a', a)) },
        { say: `그중에서 ${b}개를 따로 묶어요.`, pic: frames(rep('a', b) + rep('b', c)) },
        { say: `남은 동그라미는 ${c}개! ${j(a, '은')} ${j(b, '과')} ${j(c, '으로')} 가를 수 있어요.`, ask: '파란 동그라미는 몇 개일까요?', pic: frames(rep('a', b) + rep('b', c)), eq: `${a} = ${b} + {${c}}` },
      ],
    },
    tipBetween(a, b),
  ];
}

function tipBetween(a, b) {
  const c = a - b;
  return {
    name: '사이 세기',
    steps: [
      { say: `${b}에서 출발해요.`, pic: line(b, 0, 1, { span: c }) },
      { say: `${j(a, '이')} 될 때까지 한 칸씩 가요. 몇 번 뛰었는지 세요.`, pic: line(b, c, 1) },
      { say: `${NATIVE[c]} 번 뛰었어요! 답은 ${j(c, '이에요')}.`, ask: '몇 번 뛰었을까요?', pic: line(b, c, 1), eq: `${a} − ${b} = {${c}}` },
    ],
  };
}

const tipDouble = (a) => ({
  name: '쌍둥이 수',
  steps: [
    { say: `${j(a, '과')} ${a}, 똑같은 수가 둘이에요. 쌍둥이 수는 통째로 외우면 편해요.`, pic: frames(rep('a', a), rep('b', a)) },
    { say: `${a} 더하기 ${j(a, '은')} ${a * 2}! 세 번 따라 말해 봐요.`, ask: `${a} 더하기 ${j(a, '은')} 몇일까요?`, pic: frames(rep('a', a), rep('b', a)), eq: `${a} + ${a} = {${a * 2}}` },
  ],
});

function tipAddSmall(a, b) {
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  const sum = a + b;
  const heard = from(big + 1, sum).join(', ');
  const on = {
    name: '큰 수부터 이어 세기',
    steps:
      small === 1
        ? [
            { say: '1을 더하면 바로 다음 수가 돼요.', pic: line(big, 0, 1, { span: 1 }) },
            { say: `${big} 다음 수는 ${sum}!`, ask: `${big} 다음 수는 몇일까요?`, pic: line(big, 1, 1), eq: `${a} + ${b} = {${sum}}` },
          ]
        : [
            { say: a === b ? `${j(big, '을')} 마음속에 쏙 넣어요.` : `더 큰 수는 ${j(big, '이에요')}. ${j(big, '을')} 마음속에 쏙 넣어요.`, pic: line(big, 0, 1, { span: small }) },
            { say: `${big} 다음 수부터 손가락을 접으면서 ${NATIVE[small]} 번 세요.`, pic: line(big, small, 1) },
            { say: `${heard}! 답은 ${j(sum, '이에요')}.`, ask: '마지막에 센 수는 몇일까요?', pic: line(big, small, 1), eq: `${a} + ${b} = {${sum}}` },
          ],
  };
  const draw = {
    name: '그림으로 모으기',
    steps: [
      { say: `분홍 동그라미를 ${a}개 놓아요.`, pic: frames(rep('a', a)) },
      { say: `이어서 파란 동그라미를 ${b}개 놓아요.`, pic: frames(rep('a', a) + rep('b', b)) },
      { say: `모두 세면 ${j(sum, '이에요')}!`, ask: '모두 몇 개일까요?', pic: frames(rep('a', a) + rep('b', b)), eq: `${a} + ${b} = {${sum}}` },
    ],
  };
  return a === b ? [on, draw, tipDouble(a)] : [on, draw];
}

function tipFill(x) {
  const y = 10 - x;
  return [
    {
      name: '빈칸 세기',
      steps: [
        { say: `10칸 상자에 동그라미를 ${x}개 넣었어요.`, pic: frames(rep('a', x)) },
        { say: '꽉 차려면 몇 개가 더 필요할까요? 빈칸을 세요.', pic: frames(rep('a', x) + rep('q', y)) },
        { say: `빈칸이 ${y}개! ${j(x, '과')} ${j(y, '은')} 10의 짝꿍이에요.`, ask: '빈칸은 몇 개일까요?', pic: frames(rep('a', x) + rep('q', y)), eq: `${x} + {${y}} = 10` },
      ],
    },
    tipPair(x, `${x} + {${y}} = 10`),
  ];
}
const tipPair = (x, eq) => ({
  name: '10의 짝꿍 외우기',
  steps: [
    { say: '1과 9, 2와 8, 3과 7, 4와 6, 5와 5. 둘을 더하면 10이 되는 짝꿍이에요.', pic: { t: 'pairs', x: 0 } },
    { say: `${x}의 짝꿍은 ${10 - x}!`, ask: `${x}의 짝꿍은 누구일까요?`, pic: { t: 'pairs', x }, eq },
  ],
});

function tipSubSmall(a, b) {
  const c = a - b;
  const eq = `${a} − ${b} = {${c}}`;
  if (!c) {
    return [
      {
        name: '똑같은 수 빼기',
        steps: [
          { say: `${a}개가 있어요.`, pic: frames(rep('a', a)) },
          { say: '있는 만큼 다 빼면 하나도 안 남아요. 답은 0이에요.', ask: '하나도 안 남았어요. 하나도 없는 수는 무엇일까요?', pic: frames(rep('A', a)), eq },
        ],
      },
    ];
  }
  const cross = {
    name: '지우면서 세기',
    steps: [
      { say: `동그라미를 ${a}개 놓아요.`, pic: frames(rep('a', a)) },
      { say: `뒤에서부터 ${b}개를 지워요.`, pic: frames(rep('a', c) + rep('A', b)) },
      { say: `남은 건 ${c}개예요!`, ask: '안 지운 동그라미는 몇 개일까요?', pic: frames(rep('a', c) + rep('A', b)), eq },
    ],
  };
  const back = {
    name: '거꾸로 세기',
    steps: [
      { say: `${j(a, '을')} 마음속에 쏙 넣어요.`, pic: line(a, 0, -1, { span: b }) },
      { say: `${a} 앞의 수로 거꾸로 ${NATIVE[b]} 번 세요.`, pic: line(a, b, -1) },
      { say: `${from(c, a - 1).reverse().join(', ')}! 답은 ${j(c, '이에요')}.`, ask: '마지막에 센 수는 몇일까요?', pic: line(a, b, -1), eq },
    ],
  };
  const list = b <= 3 ? [back, cross] : c <= 3 ? [tipBetween(a, b), cross] : [cross, tipBetween(a, b)];
  return a === 10 ? [tipPair(b, eq), ...list] : list;
}

function tipAddCarry(a, b) {
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  const need = 10 - big;
  const rest = small - need;
  const sum = a + b;
  const last = { say: `10에 ${j(rest, '을')} 더하면 ${j(sum, '이에요')}!`, ask: `10에 ${j(rest, '을')} 더하면 몇일까요?`, pic: frames(rep('a', big) + rep('b', need), rep('b', rest)), eq: `10 + ${rest} = {${sum}}` };
  const tips = [
    {
      name: '10 만들기',
      steps: [
        { say: `${a === b ? '' : '더 큰 수 '}${j(big, '을')} 봐요. ${j(big, '이')} 10이 되려면 ${need}개가 더 필요해요.`, pic: frames(rep('a', big) + rep('q', need), rep('b', small)), eq: `${big} + ${need} = 10` },
        { say: `${j(small, '을')} ${j(need, '과')} ${j(rest, '으로')} 갈라요.`, pic: bond(small, need, rest) },
        { say: `${need}개를 옮겨서 10을 꽉 채워요. ${rest}개가 남았어요.`, pic: last.pic, eq: `${big} + ${need} = 10` },
        last,
      ],
    },
  ];
  if (a === b) tips.push(tipDouble(a));
  if (big - small === 1) {
    tips.push({
      name: '쌍둥이 수 이용하기',
      steps: [
        { say: `${j(small, '과')} ${j(big, '은')} 하나 차이! 쌍둥이 수 ${small} 더하기 ${j(small, '을')} 먼저 해요.`, pic: frames(rep('a', small), rep('a', small)), eq: `${small} + ${small} = ${small * 2}` },
        { say: `1이 더 있으니까 ${small * 2} 다음 수, ${j(sum, '이에요')}!`, ask: `${small * 2} 다음 수는 몇일까요?`, pic: frames(rep('a', small), `${rep('a', small)}b`), eq: `${small * 2} + 1 = {${sum}}` },
      ],
    });
  }
  if (big === 9) {
    tips.push({
      name: '9는 10이라고 생각하기',
      steps: [
        { say: `9는 10이랑 1 차이예요. 10이라고 생각하고 더해요.`, pic: frames(`${rep('a', 9)}q`, rep('b', small)), eq: `10 + ${small} = ${10 + small}` },
        { say: `1을 더 많이 더했으니까 1을 다시 빼요. ${j(sum, '이에요')}!`, ask: `1을 더 많이 더했어요. ${10 + small}에서 1을 빼면 몇일까요?`, pic: line(10 + small, 1, -1), eq: `${10 + small} − 1 = {${sum}}` },
      ],
    });
  }
  return tips;
}

function tipSubBorrow(a, b) {
  const ones = a - 10;
  const ans = a - b;
  const left = 10 - b;
  const rest = b - ones;
  const tens10 = rep('a', left) + rep('A', b);
  return [
    {
      name: '10에서 먼저 빼기',
      steps: [
        { say: `${j(a, '을')} ${j(10, '과')} ${j(ones, '으로')} 갈라요.`, pic: bond(a, 10, ones) },
        { say: `10에서 ${j(b, '을')} 먼저 빼요. ${j(left, '이')} 남아요.`, pic: frames(tens10, rep('b', ones)), eq: `10 − ${b} = ${left}` },
        { say: `남은 ${j(left, '과')} 낱개 ${j(ones, '을')} 모으면 ${j(ans, '이에요')}!`, ask: `남은 ${j(left, '과')} 낱개 ${j(ones, '을')} 모으면 몇일까요?`, pic: frames(tens10, rep('b', ones)), eq: `${left} + ${ones} = {${ans}}` },
      ],
    },
    {
      name: '두 번에 나눠 빼기',
      steps: [
        { say: `먼저 낱개 ${j(ones, '을')} 다 빼서 10을 만들어요.`, pic: frames(rep('a', 10), rep('B', ones)), eq: `${a} − ${ones} = 10` },
        { say: `${j(b, '을')} 빼야 하는데 ${j(ones, '을')} 뺐으니까, 아직 ${j(rest, '을')} 더 빼야 해요.`, pic: bond(b, ones, rest) },
        { say: `10에서 ${j(rest, '을')} 빼면 ${j(ans, '이에요')}!`, ask: `10에서 ${j(rest, '을')} 빼면 몇일까요?`, pic: frames(rep('a', ans) + rep('A', rest), rep('B', ones)), eq: `10 − ${rest} = {${ans}}` },
      ],
    },
  ];
}

// ───────── 비법: 두 자리 수 ─────────
/** 큰 뛰기. pts를 차례로 지나간다. upto: 몇 번째 뛰기까지 보일지 */
const jump = (pts, upto = pts.length - 1) => ({ t: 'jump', pts, upto });
/** 세로셈. show: 0 쓰기만 / 1 일의 자리까지 / 2 다. lend: 받아내림 표시 */
const col = (a, op, b, show, lend = false) => ({ t: 'col', a, op, b, show, lend });

function tipColAdd(a, b) {
  const [ta, oa] = split10(a);
  const [tb, ob] = split10(b);
  const o = oa + ob;
  const up = o >= 10;
  const tens = [up && 1, ta, tb].filter(Boolean);
  const said = `십의 자리는 ${tens.join(' 더하기 ')}`;
  return {
    name: '세로로 쓰기',
    steps: [
      { say: '자리를 맞춰서 위아래로 써요. 일의 자리부터 더해요.', pic: col(a, '+', b, 0) },
      { say: up ? `${oa} 더하기 ${j(ob, '은')} ${o}. 일의 자리에 ${j(o - 10, '을')} 쓰고, 10은 십의 자리 위에 작은 1로 올려요.` : `${oa} 더하기 ${j(ob, '은')} ${o}. 일의 자리에 ${j(o, '을')} 써요.`, pic: col(a, '+', b, 1), eq: `${oa} + ${ob} = ${o}` },
      { say: `${said}. 답은 ${j(a + b, '이에요')}!`, ask: `${said}. 그럼 답은 몇일까요?`, pic: col(a, '+', b, 2), eq: `${a} + ${b} = {${a + b}}` },
    ],
  };
}

function tipColSub(a, b) {
  const [ta, oa] = split10(a);
  const [tb, ob] = split10(b);
  const ans = a - b;
  const lend = ob > oa;
  const t = lend ? ta - 1 : ta;
  const o = (lend ? oa + 10 : oa) - ob;
  const steps = [{ say: '자리를 맞춰서 위아래로 써요. 일의 자리부터 빼요.', pic: col(a, '-', b, 0) }];
  if (lend) steps.push({ say: `${oa}에서 ${j(ob, '은')} 못 빼요. 십의 자리에서 10을 빌려 와요. 십의 자리 ${j(ta, '은')} ${j(t, '이')} 돼요.`, pic: col(a, '-', b, 0, true) });
  steps.push({ say: `${lend ? oa + 10 : oa}에서 ${j(ob, '을')} 빼면 ${o}. 일의 자리에 ${j(o, '을')} 써요.`, pic: col(a, '-', b, 1, lend), eq: `${lend ? oa + 10 : oa} − ${ob} = ${o}` });
  const said = tb ? `십의 자리는 ${t} 빼기 ${tb}` : `십의 자리는 뺄 게 없으니까 ${t} 그대로`;
  steps.push({ say: `${said}. 답은 ${j(ans, '이에요')}!`, ask: `${said}. 그럼 답은 몇일까요?`, pic: col(a, '-', b, 2, lend), eq: `${a} − ${b} = {${ans}}` });
  return { name: '세로로 쓰기', steps };
}

/** 27 + 5: 30을 먼저 채우기 */
function tipAddUp(a, b) {
  const goal = (Math.floor(a / 10) + 1) * 10;
  const need = goal - a;
  const rest = b - need;
  const sum = a + b;
  const steps = [{ say: `${j(a, '이')} ${j(goal, '이')} 되려면 ${j(need, '이')} 더 필요해요.`, pic: jump([a, goal], 1), eq: `${a} + ${need} = ${goal}` }];
  if (rest) {
    steps.push({ say: `${j(b, '을')} ${j(need, '과')} ${j(rest, '으로')} 갈라요.`, pic: bond(b, need, rest) });
    steps.push({ say: `${goal}에 남은 ${j(rest, '을')} 더하면 ${j(sum, '이에요')}!`, ask: `${goal}에 남은 ${j(rest, '을')} 더하면 몇일까요?`, pic: jump([a, goal, sum]), eq: `${goal} + ${rest} = {${sum}}` });
  } else steps.push({ say: `${j(b, '을')} 더하면 딱 ${j(sum, '이에요')}!`, ask: `${a}에 ${j(b, '을')} 더하면 딱 몇십이 돼요. 몇일까요?`, pic: jump([a, sum]), eq: `${a} + ${b} = {${sum}}` });
  return [{ name: '몇십 채우기', steps }, tipColAdd(a, b)];
}

/** 32 − 7: 30까지 먼저 빼기 */
function tipSubDown(a, b) {
  const [t, o] = split10(a);
  const ans = a - b;
  const base = t * 10;
  const rest = b - o;
  const low = base - 10;
  const lend = {
    name: '10 빌려 오기',
    steps: [
      { say: `${j(a, '을')} ${j(low, '과')} ${j(o + 10, '으로')} 갈라요.`, pic: bond(a, low, o + 10) },
      { say: `${o + 10}에서 ${j(b, '을')} 빼면 ${j(o + 10 - b, '이에요')}.`, pic: frames(rep('a', 10 - b) + rep('A', b), rep('b', o)), eq: `${o + 10} − ${b} = ${o + 10 - b}` },
      { say: `${low}에 ${j(o + 10 - b, '을')} 더하면 ${j(ans, '이에요')}!`, ask: `${low}에 ${j(o + 10 - b, '을')} 더하면 몇일까요?`, pic: bond(null, low, o + 10 - b), eq: `${low} + ${o + 10 - b} = {${ans}}` },
    ],
  };
  // 30 − 7처럼 딱 몇십이면 빌려 오기가 더 쉽다
  if (!o) return [lend, tipColSub(a, b)];
  return [
    {
      name: '몇십까지 먼저 빼기',
      steps: [
        { say: `${a}에서 ${j(o, '을')} 빼면 딱 ${j(base, '이')} 돼요.`, pic: jump([a, base]), eq: `${a} − ${o} = ${base}` },
        { say: `${j(b, '을')} ${j(o, '과')} ${j(rest, '으로')} 갈랐으니까, 아직 ${j(rest, '을')} 더 빼야 해요.`, pic: bond(b, o, rest) },
        { say: `${base}에서 ${j(rest, '을')} 빼면 ${j(ans, '이에요')}!`, ask: `${base}에서 ${j(rest, '을')} 빼면 몇일까요?`, pic: jump([a, base, ans]), eq: `${base} − ${rest} = {${ans}}` },
      ],
    },
    lend,
    tipColSub(a, b),
  ];
}

/** 39처럼 몇십에 가까운 수는 40으로 생각하기 */
function tipNearAdd(a, b) {
  const x = b % 10 >= 8 ? b : a;
  const y = x === b ? a : b;
  const goal = Math.ceil(x / 10) * 10;
  const d = goal - x;
  return {
    name: '몇십으로 생각하기',
    steps: [
      { say: `${j(x, '은')} ${goal}에 가까워요. ${goal}이라고 생각하고 더해요.`, pic: jump([y, y + goal]), eq: `${y} + ${goal} = ${y + goal}` },
      { say: `${j(d, '을')} 더 많이 더했으니까 ${j(d, '을')} 다시 빼요. ${j(a + b, '이에요')}!`, ask: `${j(d, '을')} 더 많이 더했어요. ${y + goal}에서 ${j(d, '을')} 빼면 몇일까요?`, pic: jump([y, y + goal, a + b]), eq: `${y + goal} − ${d} = {${a + b}}` },
    ],
  };
}

function tipAdd2(a, b) {
  const A = split10(a);
  const B = split10(b);
  const t = (A[0] + B[0]) * 10;
  const o = A[1] + B[1];
  const tips = [
    {
      name: '몇십끼리, 몇끼리',
      steps: [
        { say: `${j(a, '은')} ${j(A[0] * 10, '과')} ${A[1]}, ${j(b, '은')} ${j(B[0] * 10, '과')} ${j(B[1], '이에요')}.`, pic: blocks(A, B) },
        { say: `몇십끼리 더해요. ${A[0] * 10} 더하기 ${j(B[0] * 10, '은')} ${j(t, '이에요')}.`, pic: blocks([A[0], 0], [B[0], 0]), eq: `${A[0] * 10} + ${B[0] * 10} = ${t}` },
        { say: `몇끼리 더해요. ${A[1]} 더하기 ${j(B[1], '은')} ${j(o, '이에요')}.`, pic: blocks([0, A[1]], [0, B[1]]), eq: `${A[1]} + ${B[1]} = ${o}` },
        { say: `${j(t, '과')} ${j(o, '을')} 모으면 ${j(a + b, '이에요')}!`, ask: `${j(t, '과')} ${j(o, '을')} 모으면 몇일까요?`, pic: bond(null, t, o), eq: `${t} + ${o} = {${a + b}}` },
      ],
    },
    tipColAdd(a, b),
  ];
  if (o >= 10 && (A[1] >= 8 || B[1] >= 8)) tips.push(tipNearAdd(a, b));
  return tips;
}

function tipSub2(a, b) {
  const A = split10(a);
  const B = split10(b);
  const ans = a - b;
  if (A[1] >= B[1]) {
    const t = (A[0] - B[0]) * 10;
    const o = A[1] - B[1];
    return [
      {
        name: '몇십끼리, 몇끼리',
        steps: [
          { say: `${j(a, '은')} ${inBlocks(A)}예요.`, pic: blocks(A) },
          { say: `몇십끼리 빼요. ${A[0] * 10} 빼기 ${j(B[0] * 10, '은')} ${j(t, '이에요')}.`, pic: blocks(A, null, [B[0], 0]), eq: `${A[0] * 10} − ${B[0] * 10} = ${t}` },
          { say: `몇끼리 빼요. ${A[1]} 빼기 ${j(B[1], '은')} ${j(o, '이에요')}.`, pic: blocks(A, null, B), eq: `${A[1]} − ${B[1]} = ${o}` },
          { say: `${j(t, '과')} ${j(o, '을')} 모으면 ${j(ans, '이에요')}!`, ask: `${j(t, '과')} ${j(o, '을')} 모으면 몇일까요?`, pic: blocks(split10(ans)), eq: `${t} + ${o} = {${ans}}` },
        ],
      },
      tipColSub(a, b),
    ];
  }
  const mid = a - B[0] * 10;
  const base = mid - A[1];
  const rest = B[1] - A[1];
  const pts = A[1] ? [a, mid, base, ans] : [a, mid, ans];
  const tips = [
    {
      name: '나눠서 빼기',
      steps: [
        { say: `${j(b, '을')} ${j(B[0] * 10, '과')} ${j(B[1], '으로')} 갈라요.`, pic: bond(b, B[0] * 10, B[1]) },
        { say: `${a}에서 ${j(B[0] * 10, '을')} 먼저 빼면 ${j(mid, '이에요')}.`, pic: jump(pts, 1), eq: `${a} − ${B[0] * 10} = ${mid}` },
        ...(A[1] ? [{ say: `이제 ${j(B[1], '을')} 빼요. 먼저 ${j(A[1], '을')} 빼서 ${j(base, '을')} 만들어요.`, pic: jump(pts, 2), eq: `${mid} − ${A[1]} = ${base}` }] : []),
        { say: `${base}에서 ${A[1] ? '남은 ' : ''}${j(rest, '을')} 빼면 ${j(ans, '이에요')}!`, ask: `${base}에서 ${A[1] ? '남은 ' : ''}${j(rest, '을')} 빼면 몇일까요?`, pic: jump(pts), eq: `${base} − ${rest} = {${ans}}` },
      ],
    },
    tipColSub(a, b),
  ];
  const goal = (B[0] + 1) * 10;
  const d = goal - b;
  if (d <= 2 && a > goal) {
    tips.push({
      name: '몇십으로 생각하기',
      steps: [
        { say: `${j(b, '은')} ${goal}에 가까워요. ${j(goal, '을')} 뺀다고 생각해요.`, pic: jump([a, a - goal]), eq: `${a} − ${goal} = ${a - goal}` },
        { say: `${j(d, '을')} 더 많이 뺐으니까 ${j(d, '을')} 다시 더해요. ${j(ans, '이에요')}!`, ask: `${j(d, '을')} 더 많이 뺐어요. ${a - goal}에 ${j(d, '을')} 더하면 몇일까요?`, pic: jump([a, a - goal, ans]), eq: `${a - goal} + ${d} = {${ans}}` },
      ],
    });
  }
  return tips;
}

function tipThree({ a, b, c, s }) {
  const mid = calc(a, s[0], b);
  const ans = calc(mid, s[1], c);
  const say = (x, op, y) => `${x} ${SAY[op]} ${y}`;
  const order = {
    name: '앞에서부터 차례로',
    steps: [
      { say: `앞의 두 수를 먼저 계산해요. ${a} ${SAY[s[0]]} ${j(b, '은')} ${j(mid, '이에요')}.`, pic: jump([a, mid, ans], 1), eq: `${a} ${SIGN[s[0]]} ${b} = ${mid}` },
      { say: `이어서 ${say(mid, s[1], j(c, '은'))} ${j(ans, '이에요')}!`, ask: `이어서 ${say(mid, s[1], j(c, '은'))} 몇일까요?`, pic: jump([a, mid, ans]), eq: `${mid} ${SIGN[s[1]]} ${c} = {${ans}}` },
    ],
  };
  if (s !== '++') return [order];
  const [x, y, z] = a + b === 10 ? [a, b, c] : b + c === 10 ? [b, c, a] : [a, c, b];
  return [
    {
      name: '10의 짝꿍 먼저',
      steps: [
        { say: `더하기만 있을 때는 순서를 바꿔도 돼요. 10이 되는 짝꿍을 찾아요. ${j(x, '과')} ${y}!`, pic: { t: 'pairs', x }, eq: `${x} + ${y} = 10` },
        { say: `10에 남은 ${j(z, '을')} 더하면 ${j(ans, '이에요')}!`, ask: `10에 남은 ${j(z, '을')} 더하면 몇일까요?`, pic: frames(rep('a', x) + rep('b', y), rep('a', z)), eq: `10 + ${z} = {${ans}}` },
      ],
    },
    order,
  ];
}

// ───────── 비법: 곱셈 ─────────
const DIGIT = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
/** 56 → 오십육 (구구단을 노래처럼 읽게) */
const sino = (n) => `${n >= 10 ? `${n >= 20 ? DIGIT[Math.floor(n / 10)] : ''}십` : ''}${DIGIT[n % 10]}`;
/** 점 a개씩 b줄. by: 'row' 줄마다 다른 색 / 'col' 칸마다 다른 색 / 숫자 n: 앞에서 n칸까지 분홍 */
const array = (a, b, by = 'row') => ({ t: 'array', a, b, by });

function tipMul(a, b) {
  const n = a * b;
  const eq = `${a} × ${b} = {${n}}`;
  if (b === 1) {
    return [
      {
        name: '한 묶음',
        steps: [
          { say: `${a} 곱하기 1은 ${a}씩 한 묶음이에요.`, pic: { t: 'groups', a, b } },
          { say: `한 묶음뿐이니까 그대로 ${j(a, '이에요')}!`, ask: '한 묶음뿐이면 모두 몇일까요?', pic: { t: 'groups', a, b }, eq },
        ],
      },
    ];
  }
  const skip = {
    name: '뛰어 세기',
    steps: [
      { say: `${a} 곱하기 ${j(b, '은')} ${a}씩 ${b}묶음이에요.`, pic: { t: 'groups', a, b } },
      { say: `0에서 출발해서 ${a}씩 ${NATIVE[b]} 번 뛰어요.`, pic: line(0, b, a) },
      { say: `${from(a, n, a).join(', ')}! 답은 ${j(n, '이에요')}.`, ask: '마지막에 도착한 수는 몇일까요?', pic: line(0, b, a), eq },
    ],
  };
  const table = {
    name: '구구단 노래',
    steps: [
      { say: `${a}단을 노래처럼 읽어 봐요. 답은 ${a}씩 커져요.`, pic: { t: 'times', a, b: 0 } },
      { say: `${sino(a)} ${sino(b)} ${sino(n)}! ${a} 곱하기 ${j(b, '은')} ${j(n, '이에요')}.`, ask: `${a} 곱하기 ${j(b - 1, '은')} ${j(n - a, '이에요')}. 거기에 ${j(a, '을')} 더하면 몇일까요?`, pic: { t: 'times', a, b }, eq },
    ],
  };
  const tips = [];
  if (a === 9) {
    tips.push({
      name: '10배에서 빼기',
      steps: [
        { say: `9는 10보다 1 작아요. 먼저 10 곱하기 ${j(b, '을')} 해요. ${j(b * 10, '이에요')}.`, pic: array(10, b, 9), eq: `10 × ${b} = ${b * 10}` },
        { say: `한 줄에 하나씩, ${b}개를 빼요. ${j(n, '이에요')}!`, ask: `한 줄에 하나씩, ${b}개를 빼요. ${b * 10}에서 ${j(b, '을')} 빼면 몇일까요?`, pic: array(10, b, 9), eq: `${b * 10} − ${b} = {${n}}` },
      ],
    });
  } else if (a > 5) {
    const r5 = a - 5;
    tips.push({
      name: '5단으로 쪼개기',
      steps: [
        { say: `${j(a, '은')} ${j(5, '과')} ${j(r5, '이에요')}. 5단과 ${r5}단으로 쪼개요.`, pic: array(a, b, 5) },
        { say: `분홍 점은 5 곱하기 ${b}, ${j(b * 5, '이에요')}.`, pic: array(a, b, 5), eq: `5 × ${b} = ${b * 5}` },
        { say: `파란 점은 ${r5} 곱하기 ${b}, ${j(b * r5, '이에요')}.`, pic: array(a, b, 5), eq: `${r5} × ${b} = ${b * r5}` },
        { say: `${j(b * 5, '과')} ${j(b * r5, '을')} 더하면 ${j(n, '이에요')}!`, ask: `${j(b * 5, '과')} ${j(b * r5, '을')} 더하면 몇일까요?`, pic: array(a, b, 5), eq: `${b * 5} + ${b * r5} = {${n}}` },
      ],
    });
  }
  tips.push(skip);
  if (a === 4 && b > 2) {
    tips.push({
      name: '2단을 두 번',
      steps: [
        { say: `4는 2가 두 번이에요. 먼저 2 곱하기 ${j(b, '은')} ${j(b * 2, '이에요')}.`, pic: array(4, b, 2), eq: `2 × ${b} = ${b * 2}` },
        { say: `똑같은 걸 한 번 더 더해요. ${j(n, '이에요')}!`, ask: `똑같은 걸 한 번 더 더해요. ${b * 2} 더하기 ${j(b * 2, '은')} 몇일까요?`, pic: array(4, b, 2), eq: `${b * 2} + ${b * 2} = {${n}}` },
      ],
    });
  }
  if (a > b && a !== 5) {
    tips.push({
      name: '앞뒤 바꾸기',
      steps: [
        { say: `점이 ${a}개씩 ${b}줄 있어요. ${a} 곱하기 ${j(b, '이에요')}.`, pic: array(a, b, 'row') },
        { say: `세로로 보면 ${b}개씩 ${a}줄이에요. ${b} 곱하기 ${j(a, '과')} 답이 같아요!`, pic: array(a, b, 'col') },
        { say: `${b} 곱하기 ${j(a, '은')} ${n}. 그래서 ${a} 곱하기 ${b}도 ${j(n, '이에요')}!`, ask: `더 쉬운 ${b}단으로 생각해요. ${b} 곱하기 ${j(a, '은')} 몇일까요?`, pic: array(a, b, 'col'), eq: `${b} × ${a} = {${n}}` },
      ],
    });
  }
  return [...tips, table];
}

/** 23은 '10묶음 2개, 낱개 3개' */
const inBlocks = ([t, o]) => [t && `10묶음 ${t}개`, o && `낱개 ${o}개`].filter(Boolean).join(', ');

function tipBlocksAdd(a, b) {
  const A = split10(a);
  const B = split10(b);
  const sum = a + b;
  const steps = [{ say: `${j(a, '은')} ${inBlocks(A)}예요. ${j(b, '은')} ${inBlocks(B)}예요.`, pic: blocks(A, B) }];
  if (A[0] && B[0]) steps.push({ say: `10묶음끼리 더해요. ${A[0]} 더하기 ${j(B[0], '은')} ${A[0] + B[0]}, 10묶음이 ${A[0] + B[0]}개예요.`, pic: blocks(A, B), eq: `${A[0]} + ${B[0]} = ${A[0] + B[0]}` });
  else if (A[1]) steps.push({ say: `${A[0] * 10}은 그대로 두고 낱개끼리 더해요. ${A[1]} 더하기 ${j(B[1], '은')} ${j(A[1] + B[1], '이에요')}.`, pic: blocks(A, B), eq: `${A[1]} + ${B[1]} = ${A[1] + B[1]}` });
  const S = split10(sum);
  steps.push({
    say: S[1] ? `${j(S[0] * 10, '과')} ${j(S[1], '을')} 모으면 ${j(sum, '이에요')}!` : `10묶음이 ${S[0]}개니까 ${j(sum, '이에요')}!`,
    ask: S[1] ? `${j(S[0] * 10, '과')} ${j(S[1], '을')} 모으면 몇일까요?` : `10묶음이 ${S[0]}개면 몇일까요?`,
    pic: blocks(S),
    eq: `${a} + ${b} = {${sum}}`,
  });
  return [{ name: B[0] ? '10묶음끼리 더하기' : '낱개끼리 더하기', steps }];
}

function tipBlocksSub(a, b) {
  const A = split10(a);
  const B = split10(b);
  const ans = a - b;
  const S = split10(ans);
  const steps = [
    { say: `${j(a, '은')} ${inBlocks(A)}예요.`, pic: blocks(A) },
    B[0]
      ? { say: `10묶음에서 ${B[0]}개를 빼요. 10묶음이 ${S[0] ? `${S[0]}개 남아요` : '하나도 안 남아요'}.`, pic: blocks(A, null, B), eq: `${A[0]} − ${B[0]} = ${S[0]}` }
      : { say: `${A[0] * 10}은 그대로 두고 낱개에서 ${B[1]}개를 빼요. 낱개가 ${S[1] ? `${S[1]}개 남아요` : '하나도 안 남아요'}.`, pic: blocks(A, null, B), eq: `${A[1]} − ${B[1]} = ${S[1]}` },
    { say: `남은 건 ${inBlocks(S)}. 답은 ${j(ans, '이에요')}!`, ask: `남은 건 ${inBlocks(S)}. 모두 몇일까요?`, pic: blocks(S), eq: `${a} − ${b} = {${ans}}` },
  ];
  return [{ name: B[0] ? '10묶음끼리 빼기' : '낱개끼리 빼기', steps }];
}

/** 이 문제를 쉽게 푸는 방법들 (첫 번째가 가장 추천하는 방법) */
export function tipsOf(p) {
  const { a, b } = p;
  if (p.k === 'count') return tipCount(a);
  if (p.k === 'seq') return tipSeq(p);
  if (p.k === 'bond') return p.c ? tipAddSmall(b, a - b) : tipSplit(a, b);
  if (p.k === 'fill') return tipFill(a);
  if (p.k === 'three') return tipThree(p);
  if (p.k === 'mul') return tipMul(a, b);
  if (p.k === 'add') {
    if (a < 10) return a + b > 10 ? tipAddCarry(a, b) : tipAddSmall(a, b);
    if (b > 10 && a % 10 && b % 10) return tipAdd2(a, b);
    return (a % 10) + (b % 10) >= 10 ? tipAddUp(a, b) : tipBlocksAdd(a, b);
  }
  if (a <= 10) return tipSubSmall(a, b);
  if (b > 10 && b % 10) return tipSub2(a, b);
  if (b % 10 <= a % 10) return tipBlocksSub(a, b);
  return a < 20 ? tipSubBorrow(a, b) : tipSubDown(a, b);
}

// ───────── 기록 ─────────
// 학습지 한 장의 기록 { id, u, date, at, total, first: 한 번에 맞힌 수, tips: 비법을 본 문제 수, by: { 단원: [한 번에 맞힌 수, 푼 수] }, retry: 헷갈린 문제만 다시 푼 것 }

/** 그날 푼 수학: 몇 문제, 한 번에 몇 개 (안 풀었으면 null) */
export function mathOfDay(log, date) {
  const list = log.filter((l) => l.date === date);
  if (!list.length) return null;
  return { sheets: list.length, total: list.reduce((s, l) => s + l.total, 0), first: list.reduce((s, l) => s + l.first, 0) };
}

/** 단원별로 최근 다섯 장에서 한 번에 맞힌 비율 (엄마 아빠 기록용) */
export function unitStats(log) {
  return UNITS.map((unit) => {
    const mine = log.filter((l) => l.by?.[unit.id]);
    const recent = mine.filter((l) => !l.retry).slice(-5).map((l) => l.by[unit.id]); // 방금 틀린 걸 다시 푼 건 빼고
    const total = recent.reduce((s, x) => s + x[1], 0);
    return { unit, solved: mine.reduce((s, l) => s + l.by[unit.id][1], 0), rate: total ? recent.reduce((s, x) => s + x[0], 0) / total : null };
  });
}
