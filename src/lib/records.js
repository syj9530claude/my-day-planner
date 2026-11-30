import { dateKey, dayKeyOf, sortItems } from './time';

/** 그날 계획을 사본으로 남긴다 (계획표를 나중에 바꿔도 지난 기록은 그대로) */
export const snapItems = (items) => items.map(({ id, title, emoji, start, end, color }) => ({ id, title, emoji, start, end, color }));

export const MOODS = [
  { key: 'great', emoji: '😆', label: '신나요' },
  { key: 'good', emoji: '😊', label: '좋아요' },
  { key: 'soso', emoji: '🙂', label: '그냥 그래요' },
  { key: 'tired', emoji: '😪', label: '피곤해요' },
  { key: 'sad', emoji: '😢', label: '슬퍼요' },
  { key: 'angry', emoji: '😠', label: '화나요' },
];
export const moodOf = (key) => MOODS.find((m) => m.key === key);

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** 하루 기록 한 묶음 */
export function dayRecord(state, date) {
  const key = dateKey(date);
  const snap = state.dayItems[key];
  const checks = state.checks[key] || {};
  const items = snap || sortItems(state.schedule[dayKeyOf(date)]);
  const total = items.length;
  const done = items.filter((it) => checks[it.id]).length;
  const diary = state.diary[key];
  const gifts = state.history.filter((h) => h.date === key); // 매일 뽑기 + 특별한 날 + 찬스
  const gift = gifts[0];
  const hasData = !!(snap || Object.keys(checks).length || (diary && (diary.mood || diary.good || diary.bad || diary.memory)));
  return { key, date, items, checks, total, done, pct: total ? done / total : 0, diary, gift, gifts, hasData: hasData || gifts.length > 0 };
}

/** 한 달 통계 (오늘까지, 기록이 있는 날만) */
export function monthStats(state, year, month, today = new Date()) {
  const last = new Date(year, month + 1, 0).getDate();
  const t0 = startOfDay(today);
  const days = [];
  for (let d = 1; d <= last; d += 1) {
    const date = new Date(year, month, d);
    if (date > t0) break;
    const r = dayRecord(state, date);
    if (r.hasData) days.push(r);
  }
  const rule = state.settings.drawRule / 100;
  const perfect = days.filter((r) => r.total && r.pct >= 1).length;
  const avg = days.length ? days.reduce((a, r) => a + r.pct, 0) / days.length : 0;
  const diaryDays = days.filter((r) => r.diary && (r.diary.good || r.diary.bad || r.diary.memory || r.diary.mood)).length;
  const gifts = days.reduce((a, r) => a + r.gifts.length, 0);

  const doneBy = new Map();
  const missBy = new Map();
  const isToday = (r) => r.key === dateKey(today);
  days.forEach((r) => {
    r.items.forEach((it) => {
      const name = `${it.emoji} ${it.title}`;
      if (r.checks[it.id]) doneBy.set(name, (doneBy.get(name) || 0) + 1);
      else if (!isToday(r)) missBy.set(name, (missBy.get(name) || 0) + 1);
    });
  });
  const top = [...doneBy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const missed = [...missBy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);

  const moods = {};
  days.forEach((r) => {
    if (r.diary?.mood) moods[r.diary.mood] = (moods[r.diary.mood] || 0) + 1;
  });

  return { days, perfect, avg, diaryDays, gifts, top, missed, moods, rule };
}

/** 연속으로 잘한 날 (선물 뽑기 기준 이상) — 오늘을 아직 못 채웠으면 어제부터 센다 */
export function streak(state, today = new Date()) {
  const rule = state.settings.drawRule / 100;
  let n = 0;
  const d = startOfDay(today);
  const ok = (date) => {
    const r = dayRecord(state, date);
    return r.hasData && r.total && r.pct >= rule;
  };
  if (!ok(d)) d.setDate(d.getDate() - 1);
  while (ok(d) && n < 400) {
    n += 1;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
