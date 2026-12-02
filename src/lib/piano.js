// 피아노 소리와 음 계산 (소리 파일 없이 브라우저에서 바로 만든다 → 오프라인에서도 동작)
import { audioContext } from './sound';

// 음은 미디 번호로 다룬다: 가운데 도(C4) = 60, 0 = 쉼표
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const DIATONIC = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]; // 반음 → 도레미파솔라시 순서
const DO_RE_MI = ['도', '레', '미', '파', '솔', '라', '시'];
export const NOTE_COLORS = ['#ef4444', '#f97316', '#d9a400', '#22a352', '#0ea5c6', '#3b62e0', '#9333ea'];

export const isBlack = (m) => [1, 3, 6, 8, 10].includes(m % 12);
export const degree = (m) => DIATONIC[m % 12];
export const solfege = (m) => (m ? `${DO_RE_MI[degree(m)]}${isBlack(m) ? '♯' : ''}` : '쉼');
export const noteColor = (m) => NOTE_COLORS[degree(m)];
/** 오선에서의 자리: 가운데 도 = 0, 레 = 1 … */
export const staffStep = (m) => (Math.floor(m / 12) - 5) * 7 + degree(m);

/** "C4 C4 G4/2 R" → [{ m: 60, len: 1 }, …]  (/숫자 = 박자, R = 쉼표) */
export function parseNotes(text) {
  return text
    .trim()
    .split(/[\s|]+/)
    .map((t) => {
      const [p, len] = t.split('/');
      const n = { len: len ? Number(len) : 1 };
      if (p === 'R') return { ...n, m: 0 };
      const [, name, sharp, oct] = p.match(/^([A-G])(#?)(\d)$/);
      return { ...n, m: (Number(oct) + 1) * 12 + STEP[name] + (sharp ? 1 : 0) };
    });
}

export const VOICES = [
  { key: 'piano', icon: '🎹', label: '피아노' },
  { key: 'box', icon: '🎠', label: '오르골' },
  { key: 'organ', icon: '⛪', label: '오르간' },
];
const HARMONICS = {
  piano: [0, 1, 0.48, 0.26, 0.14, 0.1, 0.05, 0.03],
  box: [0, 1, 0, 0, 0.42, 0, 0, 0.12],
  organ: [0, 1, 0.55, 0.35, 0.3, 0, 0.12, 0, 0.1],
};

let bus = null;
const waves = {};
function output(a) {
  if (!bus) {
    // 여러 건반을 한꺼번에 눌러도 소리가 찢어지지 않게
    const comp = a.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 6;
    bus = a.createGain();
    bus.gain.value = 0.75;
    const half = a.createGain();
    half.gain.value = 0.5;
    const soft = a.createWaveShaper(); // 작은 소리는 그대로, 너무 큰 소리만 둥글게
    soft.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(((i - 512) / 512) * 2));
    bus.connect(comp).connect(half).connect(soft).connect(a.destination);
  }
  return bus;
}

/** 건반을 누른다. 돌려주는 함수를 부르면 손을 뗀 것처럼 소리가 잦아든다. */
export function noteOn(m, voice = 'piano') {
  const a = audioContext();
  if (!a || !m) return () => {};
  if (!waves[voice]) {
    const h = HARMONICS[voice];
    waves[voice] = a.createPeriodicWave(new Float32Array(h.length), new Float32Array(h));
  }
  const t = a.currentTime;
  const osc = a.createOscillator();
  osc.setPeriodicWave(waves[voice]);
  osc.frequency.value = 440 * 2 ** ((m - 69) / 12);
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  const g = a.createGain();
  const peak = voice === 'organ' ? 0.2 : 0.42;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + (voice === 'organ' ? 0.03 : 0.005));
  let life = 30;
  if (voice === 'organ') {
    filter.frequency.value = 3200;
  } else {
    // 처음엔 또랑또랑, 점점 부드럽게. 높은 음일수록 빨리 사라진다
    life = voice === 'box' ? 2.2 : Math.max(1.6, 5 - (m - 48) * 0.07);
    filter.frequency.setValueAtTime(voice === 'box' ? 9000 : 5200, t);
    filter.frequency.exponentialRampToValueAtTime(voice === 'box' ? 3000 : 900, t + life * 0.6);
    g.gain.setTargetAtTime(0, t + 0.005, life / 4.5);
  }
  osc.connect(filter).connect(g).connect(output(a));
  osc.start(t);
  osc.stop(t + life + 0.5);

  let off = false;
  return () => {
    if (off) return;
    off = true;
    const now = Math.max(a.currentTime, t + 0.06); // 아주 빨리 톡 쳐도 소리가 또렷하게
    const tail = voice === 'box' ? 0.35 : 0.09;
    g.gain.cancelScheduledValues(now);
    g.gain.setTargetAtTime(0, now, tail);
    try {
      osc.stop(now + tail * 8);
    } catch {
      /* 이미 끝난 소리 */
    }
  };
}

/** 아이패드가 '무음'이어도 피아노 소리는 나게 (iPadOS 17+). 탭을 나가면 원래대로 */
export function setPlaybackMode(on) {
  try {
    if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto';
  } catch {
    /* 지원하지 않는 기기 */
  }
}
