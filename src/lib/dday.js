// 기다리는 날(D-day) 계산
import { kidName } from './special';

const DAY = 86400000;
const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** 다음에 오는 그날 (매년 반복이면 올해·내년 중 가까운 날) */
export function nextDate(dd, today = new Date()) {
  const t = startOf(today);
  const base = parse(dd.date);
  if (!dd.yearly) return base;
  let next = new Date(t.getFullYear(), base.getMonth(), base.getDate());
  if (next < t) next = new Date(t.getFullYear() + 1, base.getMonth(), base.getDate());
  return next;
}

/** 남은 날 수 (0 = 오늘, 음수 = 지난 날) */
export const daysLeft = (dd, today = new Date()) => Math.round((nextDate(dd, today) - startOf(today)) / DAY);

/** "D-12", "D-DAY", "D+3" */
export const dLabel = (n) => (n === 0 ? 'D-DAY' : n > 0 ? `D-${n}` : `D+${-n}`);

/** 아이가 알기 쉬운 말 */
export function kidText(dd, n) {
  if (n === 0) return `🎉 오늘이 바로 ${dd.title}!`;
  if (n === 1) return `내일이 ${dd.title}! 하룻밤만 자면 돼요`;
  if (n > 1) return `${n}밤 자면 ${dd.title}!`;
  return `${dd.title}${josa(dd.title, '이', '가')} ${-n}일 지났어요`;
}

/** 받침에 따라 조사 고르기 (입학식이 / 여행이 → 여행이, 소풍이 / 파티가) */
function josa(word, withBatchim, without) {
  const ch = word.charCodeAt(word.length - 1);
  if (ch < 0xac00 || ch > 0xd7a3) return without;
  return (ch - 0xac00) % 28 ? withBatchim : without;
}

/** 기다림 막대 (등록한 날부터 그날까지 얼마나 왔는지 0~1) */
export function progress(dd, n, today = new Date()) {
  if (n <= 0) return 1;
  const target = nextDate(dd, today);
  let from = dd.at ? startOf(new Date(dd.at)) : new Date(target - 30 * DAY);
  if (dd.yearly && from > startOf(today)) from = new Date(target - 365 * DAY);
  if (dd.yearly && target - from > 366 * DAY) from = new Date(target - 365 * DAY);
  const total = Math.max(1, (target - from) / DAY);
  return Math.max(0.03, Math.min(1, 1 - n / total));
}

/** 생일(프로필)까지 합친 목록, 가까운 순 */
export function allDdays(state, today = new Date()) {
  const list = state.ddays.map((d) => ({ ...d }));
  if (state.profile.birthday) {
    list.push({ id: 'bday', title: `${kidName(state.profile)} 생일`, emoji: '🎂', date: state.profile.birthday, yearly: true, auto: true });
  }
  return list
    .map((d) => ({ ...d, n: daysLeft(d, today) }))
    .sort((a, b) => (a.n < 0) - (b.n < 0) || (a.n >= 0 ? a.n - b.n : b.n - a.n));
}

export const DDAY_EMOJI = ['🎒', '🏫', '✈️', '🚗', '🏖️', '🎂', '🎁', '🎄', '🎡', '🎢', '🦁', '👵', '👴', '👶', '💍', '🎉', '🎹', '🏆', '⛺', '🌸'];
