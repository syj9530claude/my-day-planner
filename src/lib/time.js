export const DAYS = [
  { key: 'mon', label: '월', full: '월요일' },
  { key: 'tue', label: '화', full: '화요일' },
  { key: 'wed', label: '수', full: '수요일' },
  { key: 'thu', label: '목', full: '목요일' },
  { key: 'fri', label: '금', full: '금요일' },
  { key: 'sat', label: '토', full: '토요일' },
  { key: 'sun', label: '일', full: '일요일' },
];

const JS_DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export const dayKeyOf = (date) => JS_DAY[date.getDay()];
export const dayInfo = (key) => DAYS.find((d) => d.key === key);

export function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export const toMin = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export const fromMin = (min) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** [시작분, 끝분] — 끝이 시작보다 이르면 다음날로 넘어가는 일정(예: 잠자기 21:00~07:30) */
export function span(item) {
  const s = toMin(item.start);
  let e = toMin(item.end);
  if (e <= s) e += 1440;
  return [s, e];
}

export const duration = (item) => {
  const [s, e] = span(item);
  return e - s;
};

export function isNow(item, nowMin) {
  const [s, e] = span(item);
  return (nowMin >= s && nowMin < e) || (nowMin + 1440 >= s && nowMin + 1440 < e);
}

/** 지금 일정이 끝날 때까지 남은 분 */
export function minutesLeft(item, nowMin) {
  const [s, e] = span(item);
  const n = nowMin >= s ? nowMin : nowMin + 1440;
  return Math.max(0, e - n);
}

/** 두 일정이 시간이 겹치는지 (자정을 넘는 일정도 고려) */
export function overlaps(a, b) {
  const [sa, ea] = span(a);
  const [sb, eb] = span(b);
  const hit = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;
  return hit(sa, ea, sb, eb) || hit(sa + 1440, ea + 1440, sb, eb) || hit(sa, ea, sb + 1440, eb + 1440);
}

/**
 * 같은 시간에 하는 일을 동그라미 시간표의 바깥·안쪽 고리로 나누기.
 * 돌려주는 값: id → { lane: 0이 가장 바깥, lanes: 그 시간대 고리 수 }
 */
export function overlapLanes(items) {
  const sorted = sortItems(items);
  const lane = new Map();
  sorted.forEach((it) => {
    const used = new Set(sorted.filter((o) => lane.has(o.id) && overlaps(it, o)).map((o) => lane.get(o.id)));
    let l = 0;
    while (used.has(l)) l += 1;
    lane.set(it.id, l);
  });
  const out = new Map();
  sorted.forEach((it) => {
    let max = lane.get(it.id);
    sorted.forEach((o) => {
      if (o.id !== it.id && overlaps(it, o)) max = Math.max(max, lane.get(o.id));
    });
    out.set(it.id, { lane: lane.get(it.id), lanes: max + 1 });
  });
  return out;
}

export const sortItems =(items) => [...items].sort((a, b) => toMin(a.start) - toMin(b.start));

/** 아이가 읽기 쉬운 시각: "오전 7시 30분" */
export function kidTime(t) {
  const m = toMin(t);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const ap = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ap} ${h12}시${mm ? ` ${mm}분` : ''}`;
}

export function durText(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h}시간` : '', m ? `${m}분` : ''].filter(Boolean).join(' ') || '0분';
}

export const nowMinutes = (d = new Date()) => d.getHours() * 60 + d.getMinutes();

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

/** 이번 주 월~일의 Date 배열 */
export function thisWeek(d = new Date()) {
  const base = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const offset = (base.getDay() + 6) % 7; // 월요일=0
  base.setDate(base.getDate() - offset);
  return DAYS.map((_, i) => {
    const x = new Date(base);
    x.setDate(base.getDate() + i);
    return x;
  });
}

/** 받침이 있으면 '이'를 붙인다: 하늘 → 하늘이, 하나 → 하나 */
export function callName(name) {
  if (!name) return '우리 아이';
  const ch = name.charCodeAt(name.length - 1);
  if (ch < 0xac00 || ch > 0xd7a3) return name;
  return (ch - 0xac00) % 28 ? `${name}이` : name;
}
