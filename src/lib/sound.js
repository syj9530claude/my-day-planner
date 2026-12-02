// 효과음은 파일 없이 브라우저에서 바로 만든다 (오프라인에서도 동작)
let ac = null;
export const prefs = { sound: true, voice: true };

/** 소리 장치 (피아노도 같이 쓴다). 화면을 누를 때 불러야 아이패드에서 켜진다 */
export function audioContext() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
  }
  // 아이패드는 전화·시리 뒤에 'interrupted'가 되기도 한다
  if (ac.state !== 'running') ac.resume().catch(() => {});
  return ac;
}

function tone(freq, start, dur, type = 'sine', vol = 0.18) {
  const a = audioContext();
  if (!a) return;
  const t0 = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

const play = (fn) => () => {
  if (!prefs.sound) return;
  try {
    fn();
  } catch {
    /* 소리가 안 나도 앱은 계속 */
  }
};

export const sfx = {
  tap: play(() => tone(660, 0, 0.08, 'triangle', 0.08)),
  ding: play(() => {
    tone(880, 0, 0.18);
    tone(1320, 0.12, 0.3);
  }),
  undo: play(() => tone(440, 0, 0.12, 'triangle', 0.1)),
  rattle: play(() => {
    for (let i = 0; i < 14; i += 1) tone(280 + Math.random() * 380, i * 0.1, 0.06, 'square', 0.04);
  }),
  pop: play(() => {
    tone(500, 0, 0.08, 'triangle', 0.2);
    tone(900, 0.06, 0.12, 'triangle', 0.15);
  }),
  fanfare: play(() => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.2));
    tone(1047, 0.5, 0.7, 'triangle', 0.18);
    tone(1319, 0.5, 0.7, 'sine', 0.1);
  }),
};

/** 글을 소리 내어 읽어 준다 (아직 글 읽기가 서툰 아이를 위해) */
export function speak(text) {
  if (!prefs.voice || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ko-KR';
  u.rate = 0.9;
  u.pitch = 1.15;
  const ko = window.speechSynthesis.getVoices().find((v) => v.lang?.startsWith('ko'));
  if (ko) u.voice = ko;
  window.speechSynthesis.speak(u);
}

/** 읽어 주던 말을 멈춘다 (화면을 나갈 때) */
export const hush = () => window.speechSynthesis?.cancel();
