// 기록 탭의 '하루 요약·총평' — 체크한 일, 기분, 일기, 선물을 바탕으로 앱이 직접 문장을 만든다 (인터넷·AI 없이)
import { dayRecord, moodOf, startOfDay, streak } from './records';
import { toMin } from './time';
import { kidName } from './special';

/** 날짜마다 같은 문장이 나오게 (화면을 다시 열어도 바뀌지 않도록) */
function pickBy(key, list) {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

const has = (items, words) => items.some((it) => words.some((w) => it.title.includes(w)));
const names = (items, n = 4) => {
  const t = items.slice(0, n).map((it) => it.title);
  return items.length > n ? `${t.join(', ')} 외 ${items.length - n}개` : t.join(', ');
};
const cut = (s, n = 40) => (s.length > n ? `${s.slice(0, n)}…` : s);

export function daySummary(state, date) {
  const r = dayRecord(state, date);
  const today = startOfDay(new Date());
  const day = startOfDay(date);
  const name = kidName(state.profile);

  if (day > today) return { empty: '아직 오지 않은 날이에요. 그날이 되면 하루 요약을 보여 줄게요! 🌱' };
  if (!r.hasData) {
    return {
      empty: +day === +today ? '오늘은 아직 기록이 없어요. 할 일을 체크하거나 일기를 쓰면 하루 요약이 생겨요. ✏️' : '이날은 기록이 없어요. 할 일을 체크하거나 일기를 쓰면 하루 요약이 생겨요. ✏️',
    };
  }

  const isToday = +day === +today;
  const done = r.items.filter((it) => r.checks[it.id]);
  const missed = r.items.filter((it) => !r.checks[it.id]);
  const pct = r.total ? r.done / r.total : 0;
  const mood = moodOf(r.diary?.mood);
  const good = r.diary?.good?.trim();
  const bad = r.diary?.bad?.trim();
  const memory = r.diary?.memory?.trim();

  // 오늘의 칭호
  let badge;
  if (r.total && pct >= 1) badge = { icon: '🏆', text: '약속 지킴이 최고!' };
  else if (pct >= 0.8) badge = { icon: '🌟', text: '거의 다 해낸 날' };
  else if (pct >= 0.5) badge = { icon: '🌱', text: '차근차근 해낸 날' };
  else if (pct > 0) badge = { icon: '🐣', text: '시작이 반인 날' };
  else badge = { icon: '💤', text: isToday ? '이제 시작하는 날' : '쉬어 간 날' };

  // 하루 요약 (사실 위주)
  const lines = [];
  if (r.total) lines.push({ icon: '✅', text: `할 일 ${r.total}개 중 ${r.done}개를 했어요 (${Math.round(pct * 100)}%)` });
  const part = (lo, hi) => done.filter((it) => toMin(it.start) >= lo && toMin(it.start) < hi);
  const morning = part(0, 720);
  const afternoon = part(720, 1080);
  const evening = part(1080, 1440);
  if (morning.length) lines.push({ icon: '🌅', text: `아침: ${names(morning)}` });
  if (afternoon.length) lines.push({ icon: '☀️', text: `오후: ${names(afternoon)}` });
  if (evening.length) lines.push({ icon: '🌙', text: `저녁: ${names(evening)}` });
  if (missed.length && !isToday) lines.push({ icon: '🌱', text: `못 한 일: ${names(missed, 3)}` });
  if (mood) lines.push({ icon: mood.emoji, text: `기분: ${mood.label}` });
  if (good) lines.push({ icon: '😊', text: `좋았던 일: ${cut(good)}` });
  if (bad) lines.push({ icon: '😥', text: `속상했던 일: ${cut(bad)}` });
  if (memory) lines.push({ icon: '⭐', text: `기억에 남는 일: ${cut(memory)}` });
  r.gifts.forEach((g) => lines.push({ icon: '🎁', text: `받은 선물: ${g.emoji} ${g.title}` }));

  // 총평 (칭찬과 공감)
  const k = r.key;
  const when = isToday ? '오늘' : '이날';
  const review = [];
  if (r.total && pct >= 1) review.push(pickBy(k, [`${name}, ${when} 약속한 일을 하나도 빠짐없이 다 해냈어요! 정말 대단해요. 👏`, `와! 할 일을 모두 해낸 ${name}, ${when}의 주인공이에요! 🏆`]));
  else if (pct >= 0.8) review.push(pickBy(k, [`${name}, 거의 다 해냈어요! 조금만 더 하면 완벽해요. 💪`, `${when} 정말 열심히 했네요, ${name}! 멋져요. 🌟`]));
  else if (pct >= 0.5) review.push(pickBy(k, [`${name}, 절반 넘게 해냈어요. 한 걸음씩 잘하고 있어요! 🌱`, `차근차근 해낸 하루였어요. 잘했어요, ${name}! 😊`]));
  else if (pct > 0) review.push(pickBy(k, [`${name}, 몇 가지라도 해낸 게 중요해요. 시작이 반이에요! 🐣`, `조금씩 하다 보면 금방 늘어요. 잘했어요, ${name}! 🙂`]));
  else if (r.total) review.push(isToday ? `${name}, 오늘 할 일을 하나씩 해 볼까요? 할 때마다 도장을 찍어 줄게요! ✨` : `${name}, 이날은 쉬어 갔네요. 쉬는 날도 필요해요. 😌`);

  if (has(done, ['공부', '책', '한글', '수학', '영어', '피아노'])) review.push('스스로 공부하고 배우는 모습이 정말 멋져요. 📚');
  if (has(done, ['정리'])) review.push('정리도 척척, 방이 반짝반짝해졌겠어요. 🧹');
  if (has(done, ['양치', '세수', '목욕'])) review.push('몸도 깨끗하게 챙겼어요. 🫧');
  if (has(done, ['잠자기'])) review.push('약속한 시간에 잠자리에 들어서 키가 쑥쑥 클 거예요. 🌙');

  if (good) review.push(`“${cut(good, 30)}” — 정말 즐거웠겠다!`);
  if (bad || (mood && ['sad', 'angry'].includes(mood.key))) review.push('속상한 일이 있었지만 일기로 마음을 이야기해 줘서 고마워요. 내일은 더 좋은 일이 있을 거예요. 🤗');
  else if (mood?.key === 'tired') review.push('피곤한 날엔 푹 쉬는 게 최고예요. 😴');
  else if (mood && ['great', 'good'].includes(mood.key)) review.push('기분 좋은 하루라서 엄마 아빠도 행복해요. 💖');
  if (memory) review.push(`“${cut(memory, 30)}” — 오래오래 기억하자!`);

  // 지난 기록과 비교 · 연속 기록
  const prevDate = new Date(day);
  prevDate.setDate(prevDate.getDate() - 1);
  const prev = dayRecord(state, prevDate);
  if (prev.hasData && prev.total && r.total && pct > prev.pct + 0.05) review.push(`${isToday ? '어제' : '전날'}보다 ${Math.round((pct - prev.pct) * 100)}% 더 해냈어요! 📈`);
  const st = streak(state, date);
  if (st >= 2) review.push(`🔥 ${st}일 연속 성공 중이에요!`);

  // 내일 응원
  let cheer;
  if (missed.length && !isToday) cheer = `다음엔 ‘${missed[0].title}’도 꼭 해 볼까요? 할 수 있어요! 💪`;
  else if (isToday && missed.length) cheer = `남은 일 ${missed.length}개도 힘내요! 다 하면 선물 뽑기가 기다려요. 🎁`;
  else cheer = pickBy(k, ['내일도 오늘처럼 반짝반짝 빛나는 하루 보내요! ✨', '내일은 어떤 재미있는 일이 있을까? 기대돼요! 🌈']);

  return { badge, lines, review: review.join(' '), cheer };
}
