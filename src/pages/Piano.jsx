import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../lib/state';
import { SONGS } from '../data/songs';
import { VOICES, noteOn, setPlaybackMode, solfege } from '../lib/piano';
import { deleteImage, readFile, resizeDataUrl, saveImage, useImage } from '../lib/image';
import { uid } from '../lib/time';
import { speak } from '../lib/sound';
import SheetMusic from '../components/SheetMusic';
import Keyboard from '../components/Keyboard';
import Modal from '../components/Modal';
import Confetti from '../components/Confetti';

const SPEEDS = [
  { key: 'slow', icon: '🐢', label: '느리게', k: 0.65 },
  { key: 'normal', icon: '🐰', label: '보통', k: 1 },
  { key: 'fast', icon: '🚀', label: '빠르게', k: 1.35 },
];
const LENGTHS = [
  { len: 0.5, label: '반 박' },
  { len: 1, label: '1박' },
  { len: 1.5, label: '1박 반' },
  { len: 2, label: '2박' },
  { len: 3, label: '3박' },
  { len: 4, label: '4박' },
];
const RANGES = [
  { from: 48, to: 72, label: '낮은 소리' },
  { from: 60, to: 84, label: '가운데' },
  { from: 72, to: 96, label: '높은 소리' },
];
/** ‘도’를 / ‘솔’을 / ‘파♯’을 */
const withJosa = (m) => `‘${solfege(m)}’${/[솔♯]$/.test(solfege(m)) ? '을' : '를'}`;
const nextOf = (list, cur) => list[(list.findIndex((x) => x.key === cur.key) + 1) % list.length];
const blankSong = () => ({ id: uid(), title: '', beats: 4, bpm: 104, notes: [] });

// 만들던 악보는 다른 탭에 다녀오거나 앱을 껐다 켜도 남아 있게
const REC_MAX = 10 * 60 * 1000; // 녹음은 한 번에 10분까지
const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
const DRAFT_KEY = 'piano-draft';
function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
    return Array.isArray(d?.notes) ? { ...blankSong(), ...d } : blankSong();
  } catch {
    return blankSong();
  }
}

function Pages({ score, single = false }) {
  const [i, setI] = useState(0);
  const page = Math.min(i, score.pages.length - 1);
  const src = useImage(score.pages[page]);
  const [big, setBig] = useState(true); // 처음엔 폭에 꽉 차게 (손가락으로 내려 봐요)
  return (
    <div className={`score-pages ${big ? 'big' : ''}`}>
      <div className="score-scroll" key={page}>{src && <img src={src} alt={`${score.title} ${page + 1}쪽`} draggable="false" />}</div>
      <div className="score-nav">
        <button type="button" className="icon-btn" onClick={() => setBig((v) => !v)} aria-label={big ? '한눈에 보기' : '크게 보기'}>
          {big ? '➖' : '🔍'}
        </button>
        {score.pages.length > 1 && (
          <>
            <button type="button" className="icon-btn" disabled={!page} onClick={() => setI(page - 1)} aria-label="앞 쪽">
              ◀
            </button>
            <b>
              {page + 1}/{score.pages.length}
            </b>
            <button type="button" className="icon-btn" disabled={page >= score.pages.length - 1} onClick={() => setI(page + 1)} aria-label="다음 쪽">
              ▶
            </button>
          </>
        )}
        {!single && <small>{score.title}</small>}
      </div>
    </div>
  );
}

function ScoreThumb({ score, onOpen }) {
  const src = useImage(score.pages[0]);
  return (
    <button type="button" className="song-card photo" onClick={onOpen}>
      <span className="song-thumb">{src && <img src={src} alt="" />}</span>
      <b>{score.title}</b>
      <small>{score.pages.length}쪽</small>
    </button>
  );
}

export default function Piano({ full, setFull }) {
  const { state, update } = useApp();
  const [view, setView] = useState({ type: 'home' }); // home | song(id) | photo(id) | rec(id) | make
  const [voice, setVoice] = useState(VOICES[0]);
  const [names, setNames] = useState(true);
  const [oct, setOct] = useState(1);
  const [speed, setSpeed] = useState(SPEEDS[1]);
  const [mode, setMode] = useState('free'); // free | listen | follow | play(녹음 재생)
  const [pos, setPos] = useState(-1);
  const [wrong, setWrong] = useState(null); // 틀렸을 때 알려 줄 음
  const [finish, setFinish] = useState(null); // { stars }
  const [draft, setDraft] = useState(loadDraft);
  const [len, setLen] = useState(1);
  const [withPhoto, setWithPhoto] = useState('');
  const [adding, setAdding] = useState(null); // { files, title }
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(null); // 악보 이름 입력 중
  const fileRef = useRef(null);
  const moreRef = useRef(null);
  const player = useRef({ timer: 0, off: null });
  const misses = useRef(0);
  const rec = useRef(null); // 녹음 중: { t0, notes, held }
  const [recOn, setRecOn] = useState(false);
  const [recMs, setRecMs] = useState(0);
  const [playMs, setPlayMs] = useState(0);
  const [lit, setLit] = useState([]); // 재생 중에 눌린 건반
  const [naming, setNaming] = useState(null); // 녹음 이름 바꾸기
  const posRef = useRef(-1);

  useEffect(() => {
    setPlaybackMode(true);
    return () => setPlaybackMode(false);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* 저장 못 해도 계속 만들 수 있게 */
    }
  }, [draft]);

  const songs = useMemo(() => [...SONGS, ...state.mySongs.map((s) => ({ ...s, mine: true, emoji: '📝' }))], [state.mySongs]);
  const song = view.type === 'song' ? songs.find((s) => s.id === view.id) : view.type === 'make' ? draft : null;
  const take = view.type === 'rec' ? state.recordings.find((r) => r.id === view.id) : null;
  const score = view.type === 'photo' ? state.scores.find((s) => s.id === view.id) : null;
  const sidePhoto = view.type === 'make' && state.scores.find((s) => s.id === withPhoto);

  const jump = (i) => {
    posRef.current = i;
    setPos(i);
  };
  const stop = useCallback(() => {
    clearTimeout(player.current.timer);
    player.current.off?.();
    player.current.off = null;
    posRef.current = -1;
    setPos(-1);
    setLit([]);
    setPlayMs(0);
    setMode('free');
    setWrong(null);
  }, []);
  useEffect(
    () => () => {
      clearTimeout(player.current.timer);
      player.current.off?.();
    },
    [],
  );
  // 다른 앱으로 넘어가면 자동 연주를 멈춘다
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== 'hidden') return;
      if (player.current.off) stop();
      finishRef.current();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [stop]);

  // ───── ⏺ 녹음: 소리가 아니라 '어떤 건반을 언제, 얼마나' 눌렀는지 적어 둔다 (마이크를 쓰지 않음) ─────
  const startRec = () => {
    if (mode === 'play') stop();
    rec.current = { t0: 0, notes: [], held: new Map() };
    setRecMs(0);
    setRecOn(true);
  };
  const recDown = (m, finger) => {
    const r = rec.current;
    if (!r) return;
    const now = performance.now();
    if (!r.notes.length) r.t0 = now; // 첫 건반을 누른 순간부터 시작
    r.held.set(finger, r.notes.length);
    r.notes.push([Math.round(now - r.t0), m, 0]);
  };
  const recUp = (m, finger) => {
    const r = rec.current;
    const i = r?.held.get(finger);
    if (i === undefined) return;
    r.notes[i][2] = Math.max(40, Math.round(performance.now() - r.t0 - r.notes[i][0]));
    r.held.delete(finger);
  };
  /** 녹음을 끝내고 저장한다. 저장한 녹음의 id를 돌려준다 (아무것도 안 쳤으면 null) */
  const finishRec = () => {
    const r = rec.current;
    if (!r) return null;
    [...r.held.keys()].forEach((finger) => recUp(0, finger));
    rec.current = null;
    setRecOn(false);
    if (!r.notes.length) return null;
    const id = uid();
    const d = new Date();
    update((s) => {
      const day = `${d.getMonth() + 1}월 ${d.getDate()}일 연주`;
      const n = s.recordings.filter((x) => x.title.startsWith(day)).length + 1;
      s.recordings.unshift({ id, title: `${day} ${n}`, voice: voice.key, ms: Math.max(...r.notes.map(([t, , len2]) => t + len2)), notes: r.notes, at: d.getTime() });
    });
    return id;
  };
  const finishRef = useRef(finishRec);
  finishRef.current = finishRec;
  useEffect(() => () => void finishRef.current(), []); // 다른 탭으로 가도 치던 건 저장
  useEffect(() => {
    if (!recOn) return undefined;
    const t = setInterval(() => {
      const r = rec.current;
      if (!r?.notes.length) return;
      const ms = performance.now() - r.t0;
      setRecMs(ms);
      if (ms > REC_MAX) finishRef.current();
    }, 250);
    return () => clearInterval(t);
  }, [recOn]);

  // ───── ▶ 녹음 재생 ─────
  const playTake = (tk) => {
    stop();
    setMode('play');
    const acts = tk.notes.flatMap(([t, m, d], i) => [{ t, m, i, on: true }, { t: t + d, m, i, on: false }]).sort((a, b) => a.t - b.t || a.on - b.on);
    const offs = new Map();
    const t0 = performance.now() + 150;
    let k = 0;
    player.current.off = () => {
      offs.forEach((x) => x.off());
      offs.clear();
    };
    const tick = () => {
      const now = performance.now() - t0;
      let changed = false;
      while (k < acts.length && acts[k].t <= now + 4) {
        const a = acts[k];
        if (a.on) offs.set(a.i, { m: a.m, off: noteOn(a.m, tk.voice) });
        else {
          offs.get(a.i)?.off();
          offs.delete(a.i);
        }
        changed = true;
        k += 1;
      }
      if (changed) setLit([...offs.values()].map((x) => x.m));
      if (k >= acts.length) {
        stop();
        return;
      }
      setPlayMs(Math.max(0, now));
      player.current.timer = setTimeout(tick, Math.max(0, Math.min(200, acts[k].t - (performance.now() - t0))));
    };
    tick();
  };

  const open = (v) => {
    stop();
    if (v.type === 'make' || v.type === 'rec') finishRec();
    setFinish(null);
    setView(v);
  };

  // ───── 🎧 들려줘 ─────
  const listen = (target) => {
    stop();
    if (!target.notes.length) return;
    setMode('listen');
    const beat = 60000 / (target.bpm * speed.k);
    const step = (i) => {
      player.current.off?.();
      if (i >= target.notes.length) {
        stop();
        return;
      }
      const n = target.notes[i];
      jump(i);
      player.current.off = noteOn(n.m, voice.key);
      player.current.timer = setTimeout(() => step(i + 1), n.len * beat);
    };
    step(0);
  };

  // ───── 👆 따라 치기: 맞는 건반을 누를 때까지 기다려 준다 ─────
  const skipRests = (i) => {
    let k = i;
    while (k < song.notes.length && !song.notes[k].m) k += 1;
    return k;
  };
  const follow = () => {
    stop();
    setFinish(null);
    misses.current = 0;
    setMode('follow');
    jump(skipRests(0));
  };

  const onPlay = (m, finger) => {
    recDown(m, finger);
    if (view.type === 'make') {
      if (mode === 'free') setDraft((d) => ({ ...d, notes: [...d.notes, { m, len }] }));
      return;
    }
    if (mode !== 'follow' || posRef.current < 0) return;
    if (song.notes[posRef.current].m !== m) {
      misses.current += 1;
      setWrong(song.notes[posRef.current].m);
      return;
    }
    setWrong(null);
    const k = skipRests(posRef.current + 1);
    if (k < song.notes.length) {
      jump(k);
      return;
    }
    // 끝까지 쳤다! (틀려도 별 1개는 꼭 준다)
    const total = song.notes.filter((n) => n.m).length;
    const stars = misses.current <= 2 ? 3 : misses.current <= total * 0.25 ? 2 : 1;
    const id = song.id;
    stop();
    update((s) => {
      s.songStars[id] = Math.max(s.songStars[id] || 0, stars);
    });
    setTimeout(() => {
      setFinish({ stars });
      speak(stars === 3 ? '와! 정말 잘 쳤어요!' : '끝까지 해냈어요! 멋져요!');
    }, 700);
  };

  // ───── 📷 악보 사진 ─────
  const pickFiles = (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    return files;
  };
  const storePages = async (files) => {
    const ids = [];
    for (const f of files) ids.push(await saveImage(await resizeDataUrl(await readFile(f), 2000, 'image/jpeg', 0.88)));
    return ids;
  };
  const saveScore = async () => {
    setBusy(true);
    try {
      const pages = await storePages(adding.files);
      const id = uid();
      update((s) => void s.scores.unshift({ id, title: adding.title.trim() || '내 악보', pages, at: Date.now() }));
      setAdding(null);
      open({ type: 'photo', id });
    } catch {
      window.alert('사진을 저장하지 못했어요. 다른 사진으로 해 볼까요?');
    } finally {
      setBusy(false);
    }
  };
  const addPages = async (files) => {
    if (!files.length) return;
    setBusy(true);
    try {
      const pages = await storePages(files);
      update((s) => void s.scores.find((x) => x.id === score.id)?.pages.push(...pages));
    } catch {
      window.alert('사진을 저장하지 못했어요. 다른 사진으로 해 볼까요?');
    } finally {
      setBusy(false);
    }
  };

  // ───── ✏️ 악보 만들기 ─────
  const saveDraft = () => {
    const title = saving.trim() || '내가 만든 노래';
    const done = { ...draft, title, at: Date.now() };
    update((s) => {
      const i = s.mySongs.findIndex((x) => x.id === done.id);
      if (i >= 0) s.mySongs[i] = done;
      else s.mySongs.unshift(done);
    });
    setSaving(null);
    setDraft(blankSong());
    open({ type: 'song', id: done.id });
  };
  const editSong = () => {
    if (draft.notes.length && draft.id !== song.id && !window.confirm('만들던 악보가 있어요. 그만두고 이 악보를 고칠까요?')) return;
    const { mine, emoji, ...rest } = song;
    setDraft(rest);
    open({ type: 'make' });
  };

  const fixedRange = view.type === 'song' || view.type === 'rec';
  // 내가 만든 악보가 낮은·높은 소리를 쓰면 그 음이 다 보이는 자리로
  const songRange = useMemo(() => {
    const ms = take ? take.notes.map((n) => n[1]) : (song?.notes || []).filter((n) => n.m).map((n) => n.m);
    if (!fixedRange || !ms.length) return null;
    const lo = Math.min(60, ...ms);
    const hi = Math.max(84, ...ms);
    return { from: Math.floor(lo / 12) * 12, to: Math.ceil(hi / 12) * 12 };
  }, [song, take, fixedRange]);
  const keysRange = songRange || RANGES[oct];
  const cur = song && pos >= 0 ? song.notes[pos] : null;

  return (
    <div className={`piano ${score || sidePhoto ? 'with-photo' : ''}`}>
      <div className="piano-top">
        {view.type === 'home' ? (
          <h1>🎹 피아노</h1>
        ) : (
          <>
            <button type="button" className="btn small ghost" onClick={() => open({ type: 'home' })}>
              ◀ 노래 목록
            </button>
            <h1>{view.type === 'make' ? '✏️ 악보 만들기' : `${song?.emoji || (take ? '🎙️' : '📷')} ${song?.title || score?.title || take?.title || ''}`}</h1>
          </>
        )}
        <span className="spacer" />
        {view.type !== 'make' && (
          <button
            type="button"
            className={`btn small rec-btn ${recOn ? 'on' : ''}`}
            onClick={() => {
              if (!recOn) {
                startRec();
                return;
              }
              const id = finishRec();
              if (id) open({ type: 'rec', id });
            }}
          >
            {recOn ? (recMs ? `⏹ 녹음 끝 ${clock(recMs)}` : '⏹ 건반을 눌러요!') : '🔴 녹음'}
          </button>
        )}
        <button type="button" className="btn small ghost" disabled={recOn} onClick={() => setVoice(nextOf(VOICES, voice))} aria-label="소리 바꾸기">
          {voice.icon} {voice.label}
        </button>
        <button type="button" className={`btn small ${names ? '' : 'ghost'}`} aria-pressed={names} onClick={() => setNames((v) => !v)}>
          도레미
        </button>
        {!fixedRange && (
          <button type="button" className="btn small ghost" onClick={() => setOct((oct + 1) % 3)} aria-label="건반 자리 바꾸기">
            ↔ {RANGES[oct].label}
          </button>
        )}
        <button type="button" className="btn small ghost" onClick={() => setFull(!full)} aria-pressed={full}>
          {full ? '⤡ 메뉴 보기' : '⤢ 크게'}
        </button>
      </div>

      <div className="piano-stage">
        {view.type === 'home' && (
          <div className="song-home">
            <h2>🎵 기본 노래</h2>
            <div className="song-grid">
              {SONGS.map((s) => (
                <button key={s.id} type="button" className="song-card" onClick={() => open({ type: 'song', id: s.id })}>
                  <span className="song-emoji">{s.emoji}</span>
                  <b>{s.title}</b>
                  <small className="song-stars">{'⭐'.repeat(state.songStars[s.id] || 0) || ['', '쉬워요', '보통이에요', '도전!'][s.level]}</small>
                </button>
              ))}
            </div>
            <h2>🎙️ 내 연주 녹음</h2>
            {state.recordings.length ? (
              <div className="song-grid">
                {state.recordings.map((r) => (
                  <button key={r.id} type="button" className="song-card rec" onClick={() => open({ type: 'rec', id: r.id })}>
                    <span className="song-emoji">▶️</span>
                    <b>{r.title}</b>
                    <small>{clock(r.ms)}</small>
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted">위의 🔴 녹음을 누르고 건반을 쳐 보세요. 내가 친 노래를 다시 들을 수 있어요!</p>
            )}
            <h2>📷 내 악보 사진</h2>
            <div className="song-grid">
              <button type="button" className="song-card add" onClick={() => fileRef.current.click()}>
                <span className="song-emoji">➕</span>
                <b>악보 사진 넣기</b>
                <small>여러 장도 돼요</small>
              </button>
              {state.scores.map((s) => (
                <ScoreThumb key={s.id} score={s} onOpen={() => open({ type: 'photo', id: s.id })} />
              ))}
            </div>
            <h2>📝 내가 만든 악보</h2>
            <div className="song-grid">
              <button type="button" className="song-card add" onClick={() => open({ type: 'make' })}>
                <span className="song-emoji">✏️</span>
                <b>{draft.notes.length ? '이어서 만들기' : '악보 만들기'}</b>
                <small>건반을 눌러 만들어요</small>
              </button>
              {songs
                .filter((s) => s.mine)
                .map((s) => (
                  <button key={s.id} type="button" className="song-card" onClick={() => open({ type: 'song', id: s.id })}>
                    <span className="song-emoji">{s.emoji}</span>
                    <b>{s.title}</b>
                    <small className="song-stars">{'⭐'.repeat(state.songStars[s.id] || 0) || `음 ${s.notes.length}개`}</small>
                  </button>
                ))}
            </div>
          </div>
        )}

        {view.type === 'song' && song && (
          <>
            <div className="piano-tools">
              <button type="button" className={`btn ${mode === 'listen' ? 'danger' : ''}`} onClick={() => (mode === 'listen' ? stop() : listen(song))}>
                {mode === 'listen' ? '⏹ 멈춰' : '🎧 들려줘'}
              </button>
              <button type="button" className={`btn ${mode === 'follow' ? 'danger' : 'follow'}`} onClick={() => (mode === 'follow' ? stop() : follow())}>
                {mode === 'follow' ? '⏹ 그만' : '👆 따라 치기'}
              </button>
              <button type="button" className="btn ghost" disabled={mode === 'listen'} onClick={() => setSpeed(nextOf(SPEEDS, speed))} aria-label="빠르기 바꾸기">
                {speed.icon} {speed.label}
              </button>
              <span className="piano-say" aria-live="polite">
                {mode === 'follow' && cur ? (wrong ? `괜찮아요! ${withJosa(wrong)} 찾아봐요 👇` : `${withJosa(cur.m)} 눌러요 👇`) : ''}
              </span>
              {song.mine && (
                <>
                  <button type="button" className="btn ghost" onClick={editSong}>
                    ✏️ 고치기
                  </button>
                  <button
                    type="button"
                    className="btn ghost danger"
                    onClick={() => {
                      if (!window.confirm(`‘${song.title}’ 악보를 지울까요?`)) return;
                      const { id } = song;
                      open({ type: 'home' });
                      update((s) => {
                        s.mySongs = s.mySongs.filter((x) => x.id !== id);
                        delete s.songStars[id];
                      });
                    }}
                  >
                    🗑️ 지우기
                  </button>
                </>
              )}
            </div>
            <SheetMusic song={song} at={pos} doneTo={Math.max(0, pos)} names={names} />
          </>
        )}

        {view.type === 'rec' && take && (
          <div className="take">
            <button type="button" className="take-play" onClick={() => (mode === 'play' ? stop() : playTake(take))} aria-label={mode === 'play' ? '멈추기' : '재생하기'}>
              {mode === 'play' ? '⏹' : '▶'}
            </button>
            <div className="take-bar" aria-hidden="true">
              <i style={{ width: `${Math.min(100, (playMs / take.ms) * 100)}%` }} />
            </div>
            <div className="take-time">
              {clock(playMs)} / {clock(take.ms)}
            </div>
            <div className="take-actions">
              <button type="button" className="btn ghost" onClick={() => setNaming(take.title)}>
                ✏️ 이름 바꾸기
              </button>
              <button
                type="button"
                className="btn ghost danger"
                onClick={() => {
                  if (!window.confirm(`‘${take.title}’ 녹음을 지울까요?`)) return;
                  const { id } = take;
                  open({ type: 'home' });
                  update((s) => void (s.recordings = s.recordings.filter((x) => x.id !== id)));
                }}
              >
                🗑️ 지우기
              </button>
            </div>
          </div>
        )}

        {view.type === 'photo' && score && (
          <>
            <div className="piano-tools">
              <button type="button" className="btn ghost" disabled={busy} onClick={() => moreRef.current.click()}>
                {busy ? '넣는 중…' : '➕ 쪽 더 넣기'}
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setWithPhoto(score.id);
                  open({ type: 'make' });
                }}
              >
                ✏️ 이걸 보고 따라 치기 악보 만들기
              </button>
              <button
                type="button"
                className="btn ghost danger"
                onClick={() => {
                  if (!window.confirm(`‘${score.title}’ 악보 사진을 지울까요?`)) return;
                  const { id, pages } = score;
                  open({ type: 'home' });
                  pages.forEach(deleteImage);
                  update((s) => void (s.scores = s.scores.filter((x) => x.id !== id)));
                }}
              >
                🗑️ 지우기
              </button>
            </div>
            <Pages key={score.id} score={score} single />
          </>
        )}

        {view.type === 'make' && (
          <>
            <div className="piano-tools">
              <div className="len-pick" role="group" aria-label="음 길이">
                {LENGTHS.map((l) => (
                  <button key={l.len} type="button" className={`choice-btn ${len === l.len ? 'on' : ''}`} onClick={() => setLen(l.len)}>
                    {l.label}
                  </button>
                ))}
              </div>
              <button type="button" className="btn ghost" onClick={() => setDraft((d) => ({ ...d, notes: [...d.notes, { m: 0, len }] }))}>
                쉬기
              </button>
              <button type="button" className="btn ghost" disabled={!draft.notes.length} onClick={() => setDraft((d) => ({ ...d, notes: d.notes.slice(0, -1) }))}>
                ⌫ 하나 지우기
              </button>
              <button type="button" className="btn ghost" onClick={() => setDraft((d) => ({ ...d, beats: d.beats === 4 ? 3 : 4 }))} aria-label="한 마디 박자 바꾸기">
                {draft.beats}박자
              </button>
              <button type="button" className={`btn ${mode === 'listen' ? 'danger' : 'ghost'}`} disabled={!draft.notes.length} onClick={() => (mode === 'listen' ? stop() : listen(draft))}>
                {mode === 'listen' ? '⏹ 멈춰' : '🎧 들어 보기'}
              </button>
              <button type="button" className="btn" disabled={!draft.notes.length} onClick={() => setSaving(draft.title)}>
                💾 저장
              </button>
              {state.scores.length > 0 && (
                <select className="photo-select" value={sidePhoto ? withPhoto : ''} onChange={(e) => setWithPhoto(e.target.value)} aria-label="같이 볼 악보 사진">
                  <option value="">📷 사진 없이</option>
                  {state.scores.map((s) => (
                    <option key={s.id} value={s.id}>
                      📷 {s.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className={`make-area ${sidePhoto ? 'split' : ''}`}>
              {sidePhoto && <Pages key={sidePhoto.id} score={sidePhoto} />}
              <div className="make-sheet">
                {!draft.notes.length && <p className="make-empty">음 길이를 고르고 아래 건반을 누르면 여기에 음표가 생겨요 🎶</p>}
                <SheetMusic song={draft} at={mode === 'listen' ? pos : -1} names={names} caret={mode !== 'listen'} />
              </div>
            </div>
          </>
        )}
      </div>

      <Keyboard from={keysRange.from} to={keysRange.to} voice={voice.key} names={names} lit={mode === 'play' ? lit : mode === 'listen' && cur ? [cur.m] : undefined} hint={mode === 'follow' ? cur?.m : null} onPlay={onPlay} onLift={recUp} />

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = pickFiles(e);
          if (files.length) setAdding({ files, title: '' });
        }}
      />
      <input ref={moreRef} type="file" accept="image/*" multiple hidden onChange={(e) => addPages(pickFiles(e))} />

      {adding && (
        <Modal title="📷 악보 사진 넣기" onClose={() => !busy && setAdding(null)}>
          <p className="muted">사진 {adding.files.length}장을 한 곡으로 묶어요. 이 아이패드에만 저장돼요.</p>
          <label className="field">
            <span>노래 이름</span>
            <input value={adding.title} onChange={(e) => setAdding({ ...adding, title: e.target.value })} placeholder="예: 내가 좋아하는 노래" />
          </label>
          <div className="form-actions">
            <span className="spacer" />
            <button type="button" className="btn ghost" disabled={busy} onClick={() => setAdding(null)}>
              취소
            </button>
            <button type="button" className="btn" disabled={busy} onClick={saveScore}>
              {busy ? '저장 중…' : '💾 저장'}
            </button>
          </div>
        </Modal>
      )}

      {naming !== null && take && (
        <Modal title="✏️ 녹음 이름 바꾸기" onClose={() => setNaming(null)}>
          <label className="field">
            <span>이름</span>
            <input value={naming} onChange={(e) => setNaming(e.target.value)} placeholder="예: 할머니께 들려줄 노래" />
          </label>
          <div className="form-actions">
            <span className="spacer" />
            <button type="button" className="btn ghost" onClick={() => setNaming(null)}>
              취소
            </button>
            <button
              type="button"
              className="btn"
              disabled={!naming.trim()}
              onClick={() => {
                update((s) => {
                  const r = s.recordings.find((x) => x.id === take.id);
                  if (r) r.title = naming.trim();
                });
                setNaming(null);
              }}
            >
              저장
            </button>
          </div>
        </Modal>
      )}

      {saving !== null && (
        <Modal title="💾 악보 이름 짓기" onClose={() => setSaving(null)}>
          <label className="field">
            <span>노래 이름</span>
            <input value={saving} onChange={(e) => setSaving(e.target.value)} placeholder="예: 나의 첫 노래" />
          </label>
          <div className="form-actions">
            <span className="spacer" />
            <button type="button" className="btn ghost" onClick={() => setSaving(null)}>
              취소
            </button>
            <button type="button" className="btn" onClick={saveDraft}>
              저장
            </button>
          </div>
        </Modal>
      )}

      {finish && (
        <Modal onClose={() => setFinish(null)} className="piano-finish">
          <Confetti count={70} />
          <div className="finish-stars">
            {[1, 2, 3].map((i) => (
              <span key={i} className={i <= finish.stars ? 'on' : ''}>
                ⭐
              </span>
            ))}
          </div>
          <h2>{finish.stars === 3 ? '와! 정말 잘 쳤어요!' : '끝까지 해냈어요!'}</h2>
          <div className="finish-actions">
            <button type="button" className="btn big ghost" onClick={follow}>
              🔁 한 번 더
            </button>
            <button type="button" className="btn big" onClick={() => open({ type: 'home' })}>
              🎵 다른 노래
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
