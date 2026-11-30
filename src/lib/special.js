import { callName } from './time';

/** 화면에서 부르는 이름: 별명이 있으면 별명, 없으면 이름 (+받침이면 '이') */
// 별명이 비어 있고 세 글자 한글 이름이면 성을 빼고 불러요 (김하늘 → 하늘이)
export const shortName = (p) => {
  if (p.nickname) return p.nickname;
  const n = (p.name || '').trim();
  return n.length === 3 && /^[가-힣]+$/.test(n) ? n.slice(1) : n;
};
export const kidName = (p) => callName(shortName(p));
export const appTitle = (p) => (p.nickname || p.name ? `${kidName(p)}의 하루` : '나의 하루');

export const FIXED_DAYS = [
  { id: 'kids', md: '05-05', name: '어린이날', emoji: '🧒' },
  { id: 'xmas', md: '12-25', name: '크리스마스', emoji: '🎄' },
];

const mdOf = (date) => `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** 오늘이 특별한 날인지 (생일, 크리스마스, 어린이날, 엄마 아빠가 넣은 날) */
export function specialDaysOf(state, date) {
  const md = mdOf(date);
  const out = [];
  const b = state.profile.birthday;
  if (b && b.slice(5) === md) out.push({ id: 'bday', md, name: `${kidName(state.profile)} 생일`, emoji: '🎂' });
  [...FIXED_DAYS, ...(state.settings.customDays || [])].forEach((d) => {
    if (d.md === md) out.push(d);
  });
  return out;
}

/** 오늘 뽑을 수 있는 선물 (매일 뽑기 → 특별한 날 보너스 → 착한 일 찬스 순서) */
export function drawOptions(state, dk, date, total, doneCount) {
  const need = Math.ceil((total * state.settings.drawRule) / 100);
  const daily = total > 0 && doneCount >= need && !state.draws[dk];
  const specials = state.settings.specialOn ? specialDaysOf(state, date) : [];
  const specialLeft = specials.length ? Math.max(0, state.settings.specialBonus - (state.specialDraws[dk] || 0)) : 0;
  const chances = state.chances.filter((c) => !c.usedAt);
  let next = null;
  if (daily) next = { kind: 'daily' };
  else if (specialLeft) next = { kind: 'special', special: specials[0] };
  else if (chances.length) next = { kind: 'chance', chance: chances[0] };
  return { need, daily, specials, specialLeft, chances, next, left: (daily ? 1 : 0) + specialLeft + chances.length };
}

export const KIND_LABEL = {
  daily: { icon: '⭐', text: '오늘 잘한 선물' },
  special: { icon: '🎉', text: '특별한 날 선물' },
  chance: { icon: '🎟️', text: '착한 일 찬스 선물' },
};

export const GOOD_DEEDS = [
  '🧹 정리를 잘했어요',
  '🤝 친구·동생을 도와줬어요',
  '🙏 인사를 잘했어요',
  '🥕 골고루 잘 먹었어요',
  '🛒 심부름을 했어요',
  '💪 혼자서 해냈어요',
  '😊 속상해도 잘 참았어요',
  '📚 스스로 공부했어요',
];
