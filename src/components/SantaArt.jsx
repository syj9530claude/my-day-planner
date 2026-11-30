// 선물 뽑기 화면 그림: 산타 할아버지, 선물 보따리, 선물 상자, 반짝이 요정 친구들 (직접 그린 그림)

export function Santa({ waving = true }) {
  return (
    <svg className="santa-svg" viewBox="0 0 230 300" aria-hidden="true">
      {/* 장화 */}
      <rect x="72" y="246" width="30" height="34" rx="8" fill="#d32f2f" />
      <rect x="124" y="246" width="30" height="34" rx="8" fill="#d32f2f" />
      <ellipse cx="84" cy="286" rx="24" ry="11" fill="#3e2723" />
      <ellipse cx="142" cy="286" rx="24" ry="11" fill="#3e2723" />
      {/* 몸 */}
      <path d="M40 262 Q 28 158 113 148 Q 198 158 186 262 Z" fill="#e53935" />
      <rect x="107" y="158" width="12" height="66" rx="5" fill="#fff" />
      <rect x="36" y="222" width="154" height="22" fill="#2b2b2b" />
      <rect x="99" y="218" width="28" height="30" rx="5" fill="none" stroke="#ffca28" strokeWidth="6" />
      <path d="M42 260 H184" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
      {/* 팔 */}
      <path d="M52 178 Q 20 196 28 234" stroke="#e53935" strokeWidth="28" strokeLinecap="round" fill="none" />
      <circle cx="28" cy="238" r="16" fill="#2e7d32" />
      <g className={waving ? 'santa-wave' : ''}>
        <path d="M172 178 Q 208 166 212 132" stroke="#e53935" strokeWidth="28" strokeLinecap="round" fill="none" />
        <circle cx="212" cy="126" r="16" fill="#2e7d32" />
      </g>
      {/* 얼굴 */}
      <circle cx="113" cy="104" r="48" fill="#ffd9b8" />
      <path d="M64 104 Q 60 192 113 198 Q 166 192 162 104 Q 144 142 113 140 Q 82 142 64 104 Z" fill="#fff" />
      <circle cx="84" cy="116" r="9" fill="#ffab91" opacity="0.75" />
      <circle cx="142" cy="116" r="9" fill="#ffab91" opacity="0.75" />
      <path d="M88 101 Q 95 93 102 101" stroke="#3b2a2a" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M124 101 Q 131 93 138 101" stroke="#3b2a2a" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M86 132 Q 99 118 113 128 Q 127 118 140 132 Q 127 140 113 133 Q 99 140 86 132 Z" fill="#fff" stroke="#eee" strokeWidth="2" />
      <circle cx="113" cy="120" r="10" fill="#ff8a80" />
      <path d="M102 146 Q 113 156 124 146" stroke="#c62828" strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* 모자 */}
      <path d="M64 78 Q 98 6 154 28 Q 182 40 184 78 Z" fill="#e53935" />
      <path d="M152 28 Q 196 28 202 70" stroke="#e53935" strokeWidth="20" fill="none" strokeLinecap="round" />
      <circle cx="203" cy="78" r="14" fill="#fff" />
      <rect x="56" y="68" width="116" height="24" rx="12" fill="#fff" />
    </svg>
  );
}

export function Sack() {
  return (
    <svg className="sack-svg" viewBox="0 0 170 180" aria-hidden="true">
      <rect x="44" y="18" width="30" height="30" rx="4" fill="#4fc3f7" transform="rotate(-12 59 33)" />
      <rect x="84" y="10" width="34" height="34" rx="4" fill="#ffd54f" transform="rotate(10 101 27)" />
      <rect x="98" y="8" width="6" height="36" fill="#e91e63" transform="rotate(10 101 27)" />
      <path d="M30 66 Q 6 170 85 175 Q 164 170 140 66 Q 85 82 30 66 Z" fill="#a0522d" />
      <path d="M30 66 Q 85 82 140 66 Q 136 52 85 50 Q 34 52 30 66 Z" fill="#7b3b18" />
      <path d="M50 66 Q 85 74 120 66" stroke="#f5c542" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="122" cy="74" r="7" fill="#f5c542" />
      <path d="M60 110 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2z" fill="#ffe082" opacity="0.9" />
      <rect x="98" y="120" width="26" height="22" rx="4" fill="#8d4520" opacity="0.6" />
    </svg>
  );
}

export function GiftBox({ color = '#ff6fa8', open = false }) {
  return (
    <svg className={`giftbox-svg ${open ? 'open' : ''}`} viewBox="0 0 140 150" aria-hidden="true">
      <rect x="18" y="62" width="104" height="80" rx="8" fill={color} />
      <rect x="62" y="62" width="16" height="80" fill="#ffe27a" />
      <g className="gift-lid">
        <rect x="10" y="44" width="120" height="26" rx="8" fill={color} style={{ filter: 'brightness(1.1)' }} />
        <rect x="62" y="44" width="16" height="26" fill="#ffe27a" />
        <path d="M70 44 C 40 10 22 40 70 44 C 118 40 100 10 70 44 Z" fill="#ffe27a" stroke="#f2b705" strokeWidth="3" />
      </g>
    </svg>
  );
}

// 보석 모양
const GEMS = {
  heart: 'M0 9 C -10 2 -13 -5 -8 -9 C -4 -12 0 -9 0 -5 C 0 -9 4 -12 8 -9 C 13 -5 10 2 0 9 Z',
  star: 'M0 -11 L3 -3 L11 -3 L5 2 L7 10 L0 5 L-7 10 L-5 2 L-11 -3 L-3 -3 Z',
  diamond: 'M-9 -3 L-4 -9 L4 -9 L9 -3 L0 10 Z',
  moon: 'M4 -10 A 10 10 0 1 0 4 10 A 7.5 7.5 0 1 1 4 -10 Z',
  clover: 'M0 0 m-5 -5 a5 5 0 1 1 5 5 a5 5 0 1 1 5 5 a5 5 0 1 1 -5 -5 a5 5 0 1 1 -5 -5 Z',
};

export const FRIENDS = [
  { name: '하트 요정', body: '#ffc1dc', cheek: '#ff7eb3', gem: 'heart', gemColor: '#ff3d8b', say: '축하해!' },
  { name: '별 요정', body: '#fff1a8', cheek: '#ffb347', gem: 'star', gemColor: '#ffb300', say: '최고야!' },
  { name: '다이아 요정', body: '#c9e9ff', cheek: '#7cc4ff', gem: 'diamond', gemColor: '#29a3ff', say: '반짝반짝!' },
  { name: '달 요정', body: '#e3d4ff', cheek: '#b58cff', gem: 'moon', gemColor: '#8e5cff', say: '멋져!' },
  { name: '네잎 요정', body: '#cff5dc', cheek: '#6fdc95', gem: 'clover', gemColor: '#22b35e', say: '짝짝짝!' },
];

/** 반짝이 요정 친구 — 이마에 보석, 작은 날개, 두 팔 번쩍 */
export function JewelFriend({ f }) {
  return (
    <svg className="friend-svg" viewBox="0 0 120 140" aria-hidden="true">
      <ellipse cx="22" cy="70" rx="20" ry="28" fill="#ffffff" opacity="0.75" transform="rotate(-25 22 70)" />
      <ellipse cx="98" cy="70" rx="20" ry="28" fill="#ffffff" opacity="0.75" transform="rotate(25 98 70)" />
      <path d="M30 70 L14 40" stroke={f.body} strokeWidth="12" strokeLinecap="round" />
      <path d="M90 70 L106 40" stroke={f.body} strokeWidth="12" strokeLinecap="round" />
      <circle cx="14" cy="38" r="8" fill={f.body} />
      <circle cx="106" cy="38" r="8" fill={f.body} />
      <ellipse cx="45" cy="128" rx="12" ry="8" fill={f.cheek} />
      <ellipse cx="75" cy="128" rx="12" ry="8" fill={f.cheek} />
      <path d="M60 22 C 98 22 108 56 106 84 C 104 114 86 126 60 126 C 34 126 16 114 14 84 C 12 56 22 22 60 22 Z" fill={f.body} />
      <circle cx="38" cy="22" r="9" fill={f.body} />
      <circle cx="82" cy="22" r="9" fill={f.body} />
      <g transform="translate(60 44) scale(1.25)">
        <path d={GEMS[f.gem]} fill={f.gemColor} stroke="#fff" strokeWidth="1.6" />
        <circle cx="-3" cy="-4" r="2" fill="#fff" opacity="0.9" />
      </g>
      <ellipse cx="44" cy="78" rx="9" ry="12" fill="#3a2a3f" />
      <ellipse cx="76" cy="78" rx="9" ry="12" fill="#3a2a3f" />
      <circle cx="47" cy="73" r="3.5" fill="#fff" />
      <circle cx="79" cy="73" r="3.5" fill="#fff" />
      <circle cx="42" cy="83" r="1.8" fill="#fff" />
      <circle cx="74" cy="83" r="1.8" fill="#fff" />
      <ellipse cx="30" cy="94" rx="8" ry="5" fill={f.cheek} opacity="0.6" />
      <ellipse cx="90" cy="94" rx="8" ry="5" fill={f.cheek} opacity="0.6" />
      <path d="M50 96 Q 60 108 70 96" stroke="#3a2a3f" strokeWidth="4" fill="#ff8fab" strokeLinecap="round" />
    </svg>
  );
}
