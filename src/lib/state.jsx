import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { kvGet, kvSet } from './db';
import { DEFAULT_REWARDS } from '../data/presets';
import { prefs } from './sound';

const Ctx = createContext(null);

export const emptyWeek = () => ({ mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] });

export const emptyProfile = () => ({
  photo: null,
  name: '',
  nickname: '',
  gender: '여자',
  birthday: '',
  blood: '',
  kinder: '',
  className: '',
  teacher: '',
  likes: [],
  dislikes: [],
  favColor: '',
  favFood: '',
  favAnimal: '',
  favCharacter: '',
  dream: '',
  friends: '',
  goodAt: '',
  learning: '',
  wakeup: '',
  bedtime: '',
  allergy: '',
});

export const initialState = () => ({
  version: 1,
  profile: emptyProfile(),
  schedule: emptyWeek(),
  checks: {}, // { '2026-11-30': { itemId: true } }
  draws: {}, // { '2026-11-30': historyId }
  history: [], // 뽑은 선물 기록
  rewards: DEFAULT_REWARDS.map((r) => ({ ...r })),
  growth: [], // 키·몸무게 기록
  diary: {}, // { '2026-11-30': { mood, good, bad, memory, at } }
  dayItems: {}, // { '2026-11-30': [그날 계획 사본] } — 나중에 계획을 바꿔도 지난 기록이 유지되게
  scraps: [],
  drawings: [],
  creatures: [], // 바다·우주로 보낸 그림 { id, img, scene, at }
  chances: [], // 착한 일 찬스 { id, reason, at, usedAt, historyId }
  specialDraws: {}, // { '2026-12-25': 특별한 날 보너스로 뽑은 횟수 }
  ddays: [], // 기다리는 날 { id, title, emoji, date: 'YYYY-MM-DD', yearly, at }
  scores: [], // 피아노 악보 사진 { id, title, pages: [이미지 id], at }
  mySongs: [], // 내가 만든 악보 { id, title, beats, bpm, notes: [{ m, len }], at }
  recordings: [], // 내 연주 녹음 { id, title, voice, ms, notes: [[시작ms, 음, 길이ms]], at }
  songStars: {}, // 따라 치기 최고 별 { songId: 1~3 }
  mathStars: {}, // 수학 단원별 최고 별 { 단원: 1~3 }
  mathLog: [], // 푼 학습지 기록 { id, u, date, at, total, first, tips, by }
  mathMiss: [], // 헷갈린 문제 { u, k, a, b, c, at } — 한 번에 맞히면 빠진다
  settings: {
    drawRule: 100,
    sound: true,
    voice: true,
    specialOn: true, // 생일·크리스마스·어린이날 보너스 뽑기
    specialBonus: 1,
    customDays: [], // { id, md: '03-14', name, emoji }
    mathCount: 10, // 수학 한 장에 몇 문제
    mathFrom: 4, // 수학을 어느 단계부터 할지 (아래 단계는 접어 둔다)
    cheerImages: [], // 축하해 줄 친구 사진 (이미지 id)
  },
});

function hydrate(saved) {
  const base = initialState();
  if (!saved) return base;
  return {
    ...base,
    ...saved,
    profile: { ...base.profile, ...saved.profile },
    schedule: { ...base.schedule, ...saved.schedule },
    settings: { ...base.settings, ...saved.settings },
  };
}

export function StateProvider({ children }) {
  const [state, setState] = useState(null);
  const latest = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    kvGet('state')
      .then((s) => setState(hydrate(s)))
      .catch(() => setState(initialState()));
  }, []);

  useEffect(() => {
    if (!state) return;
    latest.current = state;
    prefs.sound = state.settings.sound;
    prefs.voice = state.settings.voice;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => kvSet('state', state), 250);
  }, [state]);

  // 앱을 닫거나 다른 앱으로 넘어갈 때 바로 저장
  useEffect(() => {
    const flush = () => {
      if (latest.current) kvSet('state', latest.current);
    };
    const onVis = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  /** update(draft => { draft.x = 1 }) — 복사본을 고쳐서 바꾼다 */
  const update = useCallback(
    (fn) =>
      setState((s) => {
        const next = structuredClone(s);
        fn(next);
        return next;
      }),
    [],
  );

  const replaceAll = useCallback((s) => setState(hydrate(s)), []);

  if (!state) return <div className="boot">🌈</div>;
  return <Ctx.Provider value={{ state, update, replaceAll }}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);

/** 30초마다 바뀌는 현재 시각 */
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}
