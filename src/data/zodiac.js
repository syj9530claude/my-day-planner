// 별자리(양력 생일 기준)와 띠 — 아이가 읽기 쉬운 말로
export const SIGNS = [
  { name: '염소자리', symbol: '♑', icon: '🐐', from: [12, 22], to: [1, 19], element: '흙', color: '남색', colorHex: '#3f51b5', words: ['성실해요', '참을성 최고', '차근차근'], about: '한 걸음씩 꾸준히 해서 높은 산 꼭대기까지 올라가는 친구예요.', story: '바위산을 씩씩하게 오르는 염소 모양 별자리예요.' },
  { name: '물병자리', symbol: '♒', icon: '🏺', from: [1, 20], to: [2, 18], element: '공기', color: '하늘색', colorHex: '#4fc3f7', words: ['아이디어 뿜뿜', '독특해요', '친구 좋아'], about: '남들이 생각 못 한 재미있는 생각을 잘 떠올리는 발명가 같은 친구예요.', story: '반짝이는 물을 붓는 물병 모양 별자리예요.' },
  { name: '물고기자리', symbol: '♓', icon: '🐟', from: [2, 19], to: [3, 20], element: '물', color: '바다색', colorHex: '#26a69a', words: ['상상력 대장', '마음이 착해요', '그림·음악'], about: '꿈과 상상이 가득하고, 다른 사람 마음을 잘 알아주는 친구예요.', story: '리본으로 꼬리가 묶인 물고기 두 마리 별자리예요.' },
  { name: '양자리', symbol: '♈', icon: '🐏', from: [3, 21], to: [4, 19], element: '불', color: '빨강', colorHex: '#ef5350', words: ['용감해요', '씩씩해요', '처음 도전'], about: '새로운 일을 제일 먼저 해 보고 싶어 하는 용감한 친구예요.', story: '하늘을 날아다니는 황금 털 양의 별자리예요.' },
  { name: '황소자리', symbol: '♉', icon: '🐂', from: [4, 20], to: [5, 20], element: '흙', color: '초록', colorHex: '#66bb6a', words: ['마음 따뜻', '느긋해요', '맛있는 거 좋아'], about: '천천히 하지만 끝까지 해내고, 예쁜 것과 맛있는 걸 좋아하는 친구예요.', story: '꽃밭을 좋아하는 하얀 황소 별자리예요.' },
  { name: '쌍둥이자리', symbol: '♊', icon: '👯', from: [5, 21], to: [6, 21], element: '공기', color: '노랑', colorHex: '#fdd835', words: ['궁금한 게 많아요', '수다쟁이', '친구 금방 사귀어요'], about: '이것저것 궁금한 게 많고 이야기하기를 좋아하는 친구예요.', story: '늘 붙어 다니는 사이좋은 쌍둥이 별자리예요.' },
  { name: '게자리', symbol: '♋', icon: '🦀', from: [6, 22], to: [7, 22], element: '물', color: '은색', colorHex: '#90a4ae', words: ['다정해요', '가족 사랑', '잘 챙겨 줘요'], about: '가족과 친구를 아주 소중히 여기고 잘 챙겨 주는 친구예요.', story: '단단한 껍데기 속에 여린 마음을 가진 게 별자리예요.' },
  { name: '사자자리', symbol: '♌', icon: '🦁', from: [7, 23], to: [8, 22], element: '불', color: '금색', colorHex: '#ffb300', words: ['밝고 당당', '무대 체질', '리더'], about: '해님처럼 밝고, 모두 앞에서 반짝반짝 빛나는 걸 좋아하는 친구예요.', story: '숲속의 왕, 멋진 갈기를 가진 사자 별자리예요.' },
  { name: '처녀자리', symbol: '♍', icon: '🌾', from: [8, 23], to: [9, 22], element: '흙', color: '연두', colorHex: '#9ccc65', words: ['꼼꼼해요', '정리 왕', '도와주기'], about: '꼼꼼하게 정리하고 다른 사람을 잘 도와주는 친구예요.', story: '보리 이삭을 들고 있는 별의 소녀 별자리예요.' },
  { name: '천칭자리', symbol: '♎', icon: '⚖️', from: [9, 23], to: [10, 22], element: '공기', color: '분홍', colorHex: '#f48fb1', words: ['공평해요', '친절해요', '예쁜 거 좋아'], about: '모두에게 공평하고 친절해서 친구들 사이를 잘 이어 주는 친구예요.', story: '양쪽 무게를 똑같이 재는 저울 모양 별자리예요.' },
  { name: '전갈자리', symbol: '♏', icon: '🦂', from: [10, 23], to: [11, 22], element: '물', color: '보라', colorHex: '#8e24aa', words: ['끝까지 해내요', '비밀 지킴이', '집중력'], about: '한번 마음먹으면 끝까지 해내고 비밀을 잘 지키는 친구예요.', story: '꼬리를 번쩍 든 전갈 모양 별자리예요.' },
  { name: '사수자리', symbol: '♐', icon: '🏹', from: [11, 23], to: [12, 21], element: '불', color: '청보라', colorHex: '#5c6bc0', words: ['모험 좋아', '늘 즐거워요', '여행가'], about: '새로운 곳에 가 보는 모험을 좋아하고 늘 웃음이 많은 친구예요.', story: '활을 든, 반은 사람이고 반은 말인 켄타우로스 별자리예요.' },
];

export const ELEMENTS = {
  불: { icon: '🔥', text: '불처럼 활활! 에너지가 넘쳐요' },
  흙: { icon: '🌱', text: '흙처럼 든든! 믿음직해요' },
  공기: { icon: '💨', text: '바람처럼 산뜻! 생각이 빨라요' },
  물: { icon: '💧', text: '물처럼 부드러워! 마음이 깊어요' },
};

const inRange = (m, d, [fm, fd], [tm, td]) => {
  const v = m * 100 + d;
  const f = fm * 100 + fd;
  const t = tm * 100 + td;
  return f <= t ? v >= f && v <= t : v >= f || v <= t;
};

export function getSign(birthday) {
  if (!birthday) return null;
  const [, m, d] = birthday.split('-').map(Number);
  return SIGNS.find((s) => inRange(m, d, s.from, s.to)) || null;
}

const TTI = [
  { name: '쥐', icon: '🐭', text: '부지런하고 영리해요' },
  { name: '소', icon: '🐮', text: '성실하고 듬직해요' },
  { name: '호랑이', icon: '🐯', text: '용감하고 씩씩해요' },
  { name: '토끼', icon: '🐰', text: '상냥하고 귀여워요' },
  { name: '용', icon: '🐲', text: '꿈이 크고 멋져요' },
  { name: '뱀', icon: '🐍', text: '지혜롭고 차분해요' },
  { name: '말', icon: '🐴', text: '활발하고 빨라요' },
  { name: '양', icon: '🐑', text: '착하고 다정해요' },
  { name: '원숭이', icon: '🐵', text: '재주 많고 재밌어요' },
  { name: '닭', icon: '🐔', text: '부지런하고 똑똑해요' },
  { name: '개', icon: '🐶', text: '의리 있고 정직해요' },
  { name: '돼지', icon: '🐷', text: '복이 많고 너그러워요' },
];

/** 띠 (양력 연도 기준 — 1월~2월 초 생일은 설날 기준으로 하면 앞 해 띠일 수 있어요) */
export function getTti(birthday) {
  if (!birthday) return null;
  const y = Number(birthday.slice(0, 4));
  const [, m, d] = birthday.split('-').map(Number);
  return { ...TTI[(((y - 4) % 12) + 12) % 12], early: m === 1 || (m === 2 && d < 20) };
}

/** 만 나이 */
export function getAge(birthday, today = new Date()) {
  if (!birthday) return null;
  const [y, m, d] = birthday.split('-').map(Number);
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age -= 1;
  return age;
}

/** 다음 생일까지 남은 날 (오늘이 생일이면 0) */
export function daysToBirthday(birthday, today = new Date()) {
  if (!birthday) return null;
  const [, m, d] = birthday.split('-').map(Number);
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let next = new Date(t.getFullYear(), m - 1, d);
  if (next < t) next = new Date(t.getFullYear() + 1, m - 1, d);
  return Math.round((next - t) / 86400000);
}
