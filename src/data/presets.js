// 시간표에 쓸 활동, 색, 기본 선물 상자, 예시 시간표, 기본 색칠 도안

export const COLORS = [
  '#ffb3c7', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff',
  '#a0c4ff', '#bdb2ff', '#ffc6ff', '#ffe5ec', '#d8f3dc',
  '#cde7ff', '#e9d5ff',
];

export const ACTIVITIES = [
  { emoji: '🌞', title: '일어나기', color: '#fdffb6' },
  { emoji: '🪥', title: '세수·양치', color: '#9bf6ff' },
  { emoji: '🍳', title: '아침밥', color: '#ffd6a5' },
  { emoji: '👗', title: '옷 입기', color: '#ffc6ff' },
  { emoji: '🎒', title: '유치원 갈 준비', color: '#caffbf' },
  { emoji: '🏫', title: '유치원', color: '#a0c4ff' },
  { emoji: '🍱', title: '점심밥', color: '#ffd6a5' },
  { emoji: '🍪', title: '간식', color: '#ffb3c7' },
  { emoji: '🧸', title: '놀이 시간', color: '#ffc6ff' },
  { emoji: '🛝', title: '바깥 놀이', color: '#caffbf' },
  { emoji: '📚', title: '책 읽기', color: '#bdb2ff' },
  { emoji: '✏️', title: '한글 공부', color: '#cde7ff' },
  { emoji: '🔢', title: '수학 공부', color: '#cde7ff' },
  { emoji: '🔤', title: '영어', color: '#cde7ff' },
  { emoji: '🎹', title: '피아노', color: '#e9d5ff' },
  { emoji: '🥋', title: '태권도', color: '#ffe5ec' },
  { emoji: '🩰', title: '발레', color: '#ffe5ec' },
  { emoji: '🏊', title: '수영', color: '#9bf6ff' },
  { emoji: '🎨', title: '미술', color: '#fdffb6' },
  { emoji: '✂️', title: '만들기', color: '#ffc6ff' },
  { emoji: '🖍️', title: '그림 그리기', color: '#fdffb6' },
  { emoji: '🧹', title: '정리 정돈', color: '#d8f3dc' },
  { emoji: '🍚', title: '저녁밥', color: '#ffd6a5' },
  { emoji: '🛁', title: '목욕', color: '#9bf6ff' },
  { emoji: '📺', title: 'TV 보기', color: '#e9d5ff' },
  { emoji: '🚗', title: '가족 나들이', color: '#caffbf' },
  { emoji: '👵', title: '할머니 댁', color: '#ffe5ec' },
  { emoji: '🎒', title: '내일 준비', color: '#d8f3dc' },
  { emoji: '🌙', title: '잠자기', color: '#bdb2ff' },
];

export const EXTRA_EMOJI = [
  '⭐', '💖', '🌈', '🦄', '🐶', '🐱', '🐰', '🌸', '🍓', '🍉', '🍦', '🎵',
  '⚽', '🚲', '🪀', '🧩', '🎲', '🧁', '🥛', '💊', '🦷', '🙏', '💤', '🏃',
  '🧘', '🌳', '🐠', '🎤', '📝', '🧪', '🪁', '🎀',
];

const it = (start, end, title, emoji, color) => ({ start, end, title, emoji, color });

export const SAMPLE_WEEKDAY = [
  it('07:30', '08:00', '일어나기·세수', '🌞', '#fdffb6'),
  it('08:00', '08:30', '아침밥', '🍳', '#ffd6a5'),
  it('08:30', '09:00', '유치원 갈 준비', '🎒', '#caffbf'),
  it('09:00', '15:00', '유치원', '🏫', '#a0c4ff'),
  it('15:00', '15:30', '간식', '🍪', '#ffb3c7'),
  it('15:30', '17:00', '놀이 시간', '🧸', '#ffc6ff'),
  it('17:00', '17:30', '한글·수학 공부', '✏️', '#cde7ff'),
  it('17:30', '18:30', '바깥 놀이', '🛝', '#caffbf'),
  it('18:30', '19:30', '저녁밥', '🍚', '#ffd6a5'),
  it('19:30', '20:00', '목욕', '🛁', '#9bf6ff'),
  it('20:00', '20:30', '책 읽기', '📚', '#bdb2ff'),
  it('20:30', '21:00', '정리·내일 준비', '🧹', '#d8f3dc'),
  it('21:00', '07:30', '잠자기', '🌙', '#e9d5ff'),
];

export const SAMPLE_WEEKEND = [
  it('08:00', '08:30', '일어나기·세수', '🌞', '#fdffb6'),
  it('08:30', '09:30', '아침밥', '🍳', '#ffd6a5'),
  it('09:30', '12:00', '가족 나들이', '🚗', '#caffbf'),
  it('12:00', '13:00', '점심밥', '🍱', '#ffd6a5'),
  it('13:00', '15:00', '만들기·그림', '✂️', '#ffc6ff'),
  it('15:00', '15:30', '간식', '🍪', '#ffb3c7'),
  it('15:30', '18:00', '놀이 시간', '🧸', '#fdffb6'),
  it('18:00', '19:00', '저녁밥', '🍚', '#ffd6a5'),
  it('19:00', '19:30', '목욕', '🛁', '#9bf6ff'),
  it('19:30', '20:30', 'TV 보기', '📺', '#e9d5ff'),
  it('20:30', '21:00', '책 읽기', '📚', '#bdb2ff'),
  it('21:00', '08:00', '잠자기', '🌙', '#cde7ff'),
];

/**
 * 선물 상자: weight가 클수록 자주 나온다. (확률 = weight / 전체 weight 합)
 * 쉬운 건 자주, 어려운 건 아주 가끔.
 */
export const DEFAULT_REWARDS = [
  { id: 'r1', emoji: '💖', title: '엄마 아빠 칭찬 듬뿍', weight: 26 },
  { id: 'r2', emoji: '🤗', title: '꼬옥 안아 주기 10초', weight: 20 },
  { id: 'r3', emoji: '⭐', title: '칭찬 스티커 1장', weight: 16 },
  { id: 'r4', emoji: '📖', title: '잠자리 동화책 1권 더', weight: 11 },
  { id: 'r5', emoji: '🎶', title: '엄마 아빠랑 댄스 타임', weight: 8 },
  { id: 'r6', emoji: '🍦', title: '좋아하는 간식 하나', weight: 7 },
  { id: 'r7', emoji: '⏰', title: '놀이 시간 20분 더', weight: 5 },
  { id: 'r8', emoji: '🎬', title: '주말에 영화 같이 보기', weight: 3 },
  { id: 'r9', emoji: '🪙', title: '용돈 1,000원', weight: 2.5 },
  { id: 'r10', emoji: '🍕', title: '먹고 싶은 메뉴로 외식', weight: 1 },
  { id: 'r11', emoji: '💰', title: '용돈 5,000원', weight: 0.3 },
  { id: 'r12', emoji: '🎁', title: '갖고 싶은 장난감 선물', weight: 0.2 },
];

export const TIERS = [
  { key: 'legend', label: '전설', stars: '👑', min: 0, color: '#ff4fa3' },
  { key: 'rare', label: '희귀', stars: '★★★', min: 0.01, color: '#8e5cff' },
  { key: 'good', label: '좋아요', stars: '★★', min: 0.04, color: '#2fa3ff' },
  { key: 'normal', label: '보통', stars: '★', min: 0.1, color: '#ffa726' },
];

/** 확률로 등급을 정한다: 10% 이상 보통, 4~10% 좋아요, 1~4% 희귀, 1% 미만 전설 */
export function tierOf(p) {
  return [...TIERS].reverse().find((t) => p >= t.min) || TIERS[0];
}

export function pickReward(rewards) {
  const pool = rewards.filter((r) => r.weight > 0);
  const total = pool.reduce((a, r) => a + Number(r.weight), 0);
  if (!total) return null;
  let x = Math.random() * total;
  for (const r of pool) {
    x -= Number(r.weight);
    if (x < 0) return { reward: r, p: r.weight / total };
  }
  const last = pool[pool.length - 1];
  return { reward: last, p: last.weight / total };
}

export const SCRAP_CATEGORIES = ['티니핑', '색칠공부', '만들기', '종이접기', '기타'];

// ───── 기본 색칠 도안 (직접 그린 단순한 선 그림, 인터넷 없이도 사용 가능) ─────
const svgPage = (body) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600" viewBox="0 0 600 800"><rect width="600" height="800" fill="#fff"/><g fill="none" stroke="#222" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`,
  )}`;

const smallHeart = (x, y, s) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 30 C -32 8 -42 -12 -26 -27 C -13 -38 0 -30 0 -18 C 0 -30 13 -38 26 -27 C 42 -12 32 8 0 30 Z"/>`;

const petals = (cx, cy, r) =>
  Array.from({ length: 6 }, (_, i) => `<ellipse cx="${cx}" cy="${cy - r}" rx="${r * 0.5}" ry="${r * 0.72}" transform="rotate(${i * 60} ${cx} ${cy})"/>`).join('') +
  `<circle cx="${cx}" cy="${cy}" r="${r * 0.48}"/>`;

export const BUILTIN_PAGES = [
  {
    id: 'b-heart',
    title: '하트 친구',
    src: svgPage(`
      <path d="M300 700 C 110 565 55 430 88 318 C 120 205 252 190 300 292 C 348 190 480 205 512 318 C 545 430 490 565 300 700 Z"/>
      <circle cx="235" cy="405" r="20"/><circle cx="365" cy="405" r="20"/>
      <path d="M250 475 Q300 525 350 475"/>
      <ellipse cx="190" cy="460" rx="26" ry="16"/><ellipse cx="410" cy="460" rx="26" ry="16"/>
      ${smallHeart(110, 140, 1.2)}${smallHeart(300, 110, 1)}${smallHeart(490, 150, 1.4)}
      ${smallHeart(80, 690, 1)}${smallHeart(520, 700, 1.1)}`),
  },
  {
    id: 'b-flower',
    title: '꽃밭',
    src: svgPage(`
      <circle cx="490" cy="120" r="58"/>
      <path d="M490 30 V45 M490 195 V210 M400 120 H415 M565 120 H580 M427 57 L437 67 M543 173 L553 183 M553 57 L543 67 M437 173 L427 183"/>
      <path d="M150 420 V690 M300 360 V690 M450 440 V690"/>
      <path d="M150 560 C 95 520 80 560 95 590 C 120 600 145 585 150 560 Z"/>
      <path d="M300 520 C 360 480 380 520 365 550 C 340 560 310 545 300 520 Z"/>
      <path d="M450 590 C 395 550 380 590 395 620 C 420 630 445 615 450 590 Z"/>
      ${petals(150, 360, 62)}${petals(300, 290, 72)}${petals(450, 380, 60)}
      <path d="M0 700 Q 150 665 300 700 T 600 700"/>`),
  },
  {
    id: 'b-icecream',
    title: '아이스크림',
    src: svgPage(`
      <path d="M190 470 L410 470 L300 760 Z"/>
      <path d="M230 530 L370 530 M255 600 L345 600 M240 470 L330 700 M360 470 L270 700"/>
      <path d="M180 470 C 150 470 140 420 175 400 C 160 340 230 310 260 340 C 290 300 360 310 365 350 C 410 330 450 380 425 420 C 455 440 445 475 415 470 Z"/>
      <path d="M215 345 C 200 280 250 230 300 240 C 350 230 400 280 385 345"/>
      <circle cx="300" cy="205" r="30"/>
      <path d="M300 175 C 305 140 325 115 350 105"/>
      <circle cx="250" cy="400" r="8"/><circle cx="330" cy="380" r="8"/><circle cx="380" cy="425" r="8"/>`),
  },
  {
    id: 'b-cat',
    title: '고양이',
    src: svgPage(`
      <path d="M140 330 L165 150 L270 250"/><path d="M460 330 L435 150 L330 250"/>
      <path d="M175 205 L190 270 M425 205 L410 270"/>
      <ellipse cx="300" cy="440" rx="200" ry="180"/>
      <ellipse cx="225" cy="410" rx="28" ry="36"/><ellipse cx="375" cy="410" rx="28" ry="36"/>
      <path d="M285 470 L315 470 L300 490 Z"/>
      <path d="M300 490 Q 300 520 265 520 M300 490 Q 300 520 335 520"/>
      <path d="M140 460 L230 475 M135 505 L230 495 M460 460 L370 475 M465 505 L370 495"/>
      <path d="M200 620 Q 300 700 400 620 L 420 760 L 180 760 Z"/>`),
  },
  {
    id: 'b-rainbow',
    title: '무지개 구름',
    src: svgPage(`
      <path d="M40 560 A260 260 0 0 1 560 560"/>
      <path d="M80 560 A220 220 0 0 1 520 560"/>
      <path d="M120 560 A180 180 0 0 1 480 560"/>
      <path d="M160 560 A140 140 0 0 1 440 560"/>
      <path d="M200 560 A100 100 0 0 1 400 560"/>
      <path d="M40 560 H200 M400 560 H560"/>
      <path fill="#fff" d="M20 620 C 0 580 40 545 75 560 C 85 520 150 515 165 555 C 200 545 230 580 210 615 C 215 650 175 665 150 650 C 120 675 70 670 60 645 C 30 655 10 640 20 620 Z"/>
      <path fill="#fff" d="M390 620 C 370 580 410 545 445 560 C 455 520 520 515 535 555 C 570 545 600 580 580 615 C 585 650 545 665 520 650 C 490 675 440 670 430 645 C 400 655 380 640 390 620 Z"/>
      <path d="M300 690 l14 30 33 4 -24 23 6 33 -29 -16 -29 16 6 -33 -24 -23 33 -4 z"/>
      <path d="M110 160 l10 22 24 3 -18 16 5 24 -21 -12 -21 12 5 -24 -18 -16 24 -3 z"/>
      <path d="M480 150 l10 22 24 3 -18 16 5 24 -21 -12 -21 12 5 -24 -18 -16 24 -3 z"/>`),
  },
];
