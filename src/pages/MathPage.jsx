import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../lib/state';
import { EXTRA, STAGES, UNITS, answerOf, makeMix, makeSet, mathOfDay, pid, sayOf, starsFor, titleOf, unitOf, unitsFrom } from '../lib/math';
import { hush, sfx, speak } from '../lib/sound';
import { dateKey, uid } from '../lib/time';
import { Question, TipPlayer } from '../components/MathArt';
import MathPrint from '../components/MathPrint';
import Modal from '../components/Modal';
import Confetti from '../components/Confetti';

const RUN_KEY = 'math-run';
const MISS_MAX = 60;
const YES = ['딩동댕!', '맞았어요!', '척척박사!', '좋아요!', '바로 그거예요!'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const ASK = { add: '더하면 몇일까요?', sub: '빼면 몇일까요?', mul: '곱하면 몇일까요?', three: '차례로 계산하면?' };
const friendOf = (u) => STAGES.findIndex((s) => s.key === unitOf(u).stage);

// 풀던 학습지는 다른 탭에 다녀오거나 앱을 껐다 켜도 이어서 (그날만)
function loadRun() {
  try {
    const r = JSON.parse(localStorage.getItem(RUN_KEY));
    return r?.date === dateKey() && r.list?.length > r.i && r.results?.length === r.i ? r : null;
  } catch {
    return null;
  }
}
function saveRun(r) {
  try {
    if (r) localStorage.setItem(RUN_KEY, JSON.stringify(r));
    else localStorage.removeItem(RUN_KEY);
  } catch {
    /* 저장 못 해도 계속 풀 수 있게 */
  }
}

const Stars = ({ n }) => (
  <span className="mt-stars" role="img" aria-label={n ? `별 ${n}개` : '아직 별이 없어요'}>
    {[1, 2, 3].map((i) => (
      <i key={i} className={i <= n ? 'on' : ''}>
        ★
      </i>
    ))}
  </span>
);

// ───────── 학습지 풀기: 맞을 때까지 기다려 주고, 틀리면 비법을 보여 준다 (시간 재기 없음) ─────────
function Play({ run, setRun, onFinish, onQuit }) {
  const { update } = useApp();
  const [input, setInput] = useState('');
  const [mark, setMark] = useState(''); // '' | ok | no
  const [say, setSay] = useState('');
  const [tip, setTip] = useState(run.tries > 1);
  const timer = useRef(0);
  const p = run.list[run.i];
  const { tries } = run;

  useEffect(() => () => clearTimeout(timer.current), []);

  const toggleTip = () => {
    if (mark === 'ok') return;
    hush();
    setTip(!tip);
    if (!tip && !run.tipped) setRun({ ...run, tipped: true });
  };

  const right = () => {
    sfx.ding();
    hush();
    setMark('ok');
    setSay(pick(YES));
    if (!tries) {
      update((s) => {
        s.mathMiss = s.mathMiss.filter((m) => pid(m) !== pid(p));
      });
    }
    const next = { ...run, results: [...run.results, { ok: !tries, tip: run.tipped }], i: run.i + 1, tries: 0, tipped: false };
    timer.current = setTimeout(() => {
      setMark('');
      setSay('');
      setInput('');
      setTip(false);
      if (next.i < next.list.length) setRun(next);
      else onFinish(next);
    }, 1000);
  };

  const wrong = () => {
    const t = tries + 1;
    sfx.undo();
    setMark('no');
    if (t === 1) {
      // 처음 틀린 문제는 '헷갈린 문제'에 모아 둔다
      update((s) => {
        s.mathMiss = [{ ...p, at: Date.now() }, ...s.mathMiss.filter((m) => pid(m) !== pid(p))].slice(0, MISS_MAX);
      });
    }
    const msg = t === 1 ? '괜찮아요! 다시 생각해 봐요.' : t === 2 ? '비법을 같이 봐요!' : '답을 알려 줄게요. 따라 써 봐요!';
    setSay(msg);
    if (t === 1) speak(msg);
    else setTip(true);
    setRun({ ...run, tries: t, tipped: run.tipped || t > 1 });
    timer.current = setTimeout(() => {
      setMark('');
      setInput('');
    }, 700);
  };

  const press = (k) => {
    if (mark) return;
    if (k === 'ok') {
      if (!input) return;
      if (Number(input) === answerOf(p)) right();
      else wrong();
      return;
    }
    sfx.tap();
    if (k === 'del') setInput((v) => v.slice(0, -1));
    else setInput((v) => (v === '0' ? k : v.length < 3 ? v + k : v));
  };

  // 아이패드에 키보드를 연결했을 때도 쓸 수 있게
  const pressRef = useRef(press);
  pressRef.current = press;
  useEffect(() => {
    const onKey = (e) => {
      if (/^\d$/.test(e.key)) pressRef.current(e.key);
      else if (e.key === 'Backspace') pressRef.current('del');
      else if (e.key === 'Enter') {
        e.preventDefault();
        pressRef.current('ok');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={`mt-play ${tip ? 'with-tip' : ''}`}>
      <div className="mt-play-top">
        <button type="button" className="btn small ghost" onClick={onQuit}>
          ✕ 그만
        </button>
        <div className="mt-dots" aria-hidden="true">
          {run.list.map((_, i) => (
            <i key={i} className={i < run.i ? (run.results[i].ok ? 'ok' : 'again') : i === run.i ? 'now' : ''} />
          ))}
        </div>
        <b>
          {run.i + 1} / {run.list.length}
        </b>
      </div>

      <div className="mt-desk">
        <div className="mt-paper">
          <div className="mt-ask">
            <button type="button" className="icon-btn" onClick={() => speak(sayOf(p))} aria-label="문제 읽어 주기">
              🔊
            </button>
            <span>{p.k === 'count' ? '모두 몇 개일까요?' : p.k === 'bond' ? (p.c ? '두 수를 모으면?' : '둘로 가르면?') : p.k === 'seq' ? '빈칸에 알맞은 수는?' : p.k === 'fill' ? '10이 되려면?' : ASK[p.k]}</span>
          </div>
          <div className="mt-center">
            <Question key={run.i} p={p} value={input} mark={mark} tappable />
          </div>
          <div className={`mt-cheer ${mark}`} aria-live="polite">
            {say}
          </div>
        </div>
        {tip && <TipPlayer key={run.i} p={p} ask reveal={tries > 2} friend={friendOf(p.u)} />}
      </div>

      <div className="mt-side">
        <button type="button" className={`btn mt-tip-btn ${tries && !tip ? 'pulse' : ''}`} onClick={toggleTip} aria-pressed={tip}>
          {tip ? '비법 닫기' : '💡 비법 보기'}
        </button>
        <div className="mt-keys">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map((k) => (
            <button key={k} type="button" className={`key ${k === 'ok' ? 'key-ok' : ''}`} disabled={k === 'ok' && !input} aria-label={k === 'del' ? '지우기' : undefined} onClick={() => press(k)}>
              {k === 'del' ? '⌫' : k === 'ok' ? '확인' : k}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ───────── 단원: 비법을 먼저 배우고 풀기 ─────────
function UnitView({ u, onBack, onStart, onPrint }) {
  const { state, update } = useApp();
  const unit = unitOf(u);
  const [ex, setEx] = useState({ ...unit.ex, u });
  const count = state.settings.mathCount;
  const another = () => {
    let next = ex;
    while (pid(next) === pid(ex)) next = { ...pick(unit.pool()), u };
    setEx(next);
  };
  return (
    <div className="mt-scroll">
      <div className="mt-head">
        <button type="button" className="btn small ghost" onClick={onBack}>
          ◀ 목록
        </button>
        <h1>
          {unit.emoji} {unit.title}
        </h1>
        <Stars n={state.mathStars[u] || 0} />
      </div>
      <div className="mt-unit">
        <div className="card mt-learn">
          <div className="mt-learn-head">
            <h2>💡 비법 배우기</h2>
            <button type="button" className="btn small ghost" onClick={another}>
              🎲 다른 문제로 보기
            </button>
          </div>
          <div className="mt-ex">
            <Question p={ex} value="?" />
          </div>
          <TipPlayer key={pid(ex)} p={ex} friend={friendOf(u)} />
        </div>
        <div className="card mt-go">
          <h2>✏️ 이제 풀어 볼까요?</h2>
          <p className="mt-motto">{unit.tip}</p>
          <div className="choice" role="group" aria-label="몇 문제 풀까요?">
            {[5, 10, 20].map((n) => (
              <button key={n} type="button" className={`choice-btn ${count === n ? 'on' : ''}`} aria-pressed={count === n} onClick={() => update((s) => void (s.settings.mathCount = n))}>
                {n}문제
              </button>
            ))}
          </div>
          <button type="button" className="btn huge" onClick={() => onStart(u)}>
            ✏️ 풀기 시작
          </button>
          <button type="button" className="btn ghost" onClick={onPrint}>
            🖨️ 종이로 풀기
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MathPage() {
  const { state, update } = useApp();
  const [run, setRunState] = useState(loadRun); // { u, date, list, i, tries, tipped, results, retry }
  const [unit, setUnit] = useState(null);
  const [done, setDone] = useState(null); // { u, stars, first, total, again }
  const [printing, setPrinting] = useState(false);
  const [showEasy, setShowEasy] = useState(false);

  useEffect(() => hush, []);
  const setRun = useCallback((r) => {
    saveRun(r);
    setRunState(r);
  }, []);

  const n = state.settings.mathCount;
  const stars = state.mathStars;
  const { mathFrom } = state.settings;
  const units = unitsFrom(mathFrom);

  /** given: 방금 헷갈린 문제만 다시 풀 때 (별에는 넣지 않는다) */
  const start = (u, given) => {
    hush();
    let list = given;
    if (!list && u === 'mix') {
      const played = units.filter((x) => stars[x.id]);
      list = makeMix((played.length > 1 ? played : units.slice(0, 3)).map((x) => x.id), n);
    } else if (!list) list = u === 'miss' ? state.mathMiss.slice(0, n) : makeSet(u, n, state.mathMiss);
    setDone(null);
    if (list.length) setRun({ u, date: dateKey(), list, i: 0, tries: 0, tipped: false, results: [], retry: !!given });
  };

  const finish = (r) => {
    const total = r.list.length;
    const first = r.results.filter((x) => x.ok).length;
    const got = starsFor(first, total);
    const by = {};
    r.list.forEach((p, i) => {
      const x = by[p.u] || [0, 0];
      by[p.u] = [x[0] + (r.results[i].ok ? 1 : 0), x[1] + 1];
    });
    update((s) => {
      s.mathLog.push({ id: uid(), u: r.u, date: dateKey(), at: Date.now(), total, first, tips: r.results.filter((x) => x.tip).length, by, ...(r.retry && { retry: true }) });
      if (unitOf(r.u) && !r.retry) s.mathStars[r.u] = Math.max(s.mathStars[r.u] || 0, got);
    });
    setRun(null);
    setDone({ u: r.u, stars: got, first, total, again: r.list.filter((_, i) => !r.results[i].ok) });
    sfx.fanfare();
    speak(got === 3 ? '와! 정말 잘했어요!' : '끝까지 해냈어요! 멋져요!');
  };

  const quit = () => {
    if (run.results.length && !window.confirm('학습지를 그만 풀까요? 끝까지 풀어야 별을 받을 수 있어요.')) return;
    hush();
    setRun(null);
  };

  const today = mathOfDay(state.mathLog, dateKey());
  // 별 두 개를 받은 가장 높은 단원 다음을 권한다 (쉬운 단원을 건너뛰어도 뒤로 돌아가지 않게)
  const high = units.map((x) => (stars[x.id] || 0) > 1).lastIndexOf(true);
  const low = (x) => (stars[x.id] || 0) < 2;
  const nextUnit = units.slice(high + 1).find(low) || units.find(low);
  const after = done && unitOf(done.u) && UNITS[UNITS.findIndex((x) => x.id === done.u) + 1];

  const stage = (st) => (
    <section key={st.key}>
      <h2 className="section-title">
        {st.icon} {st.title}
      </h2>
      <div className="mt-grid">
        {UNITS.filter((x) => x.stage === st.key).map((x) => (
          <button key={x.id} type="button" className={`mt-card s${st.key} ${nextUnit?.id === x.id ? 'next' : ''}`} onClick={() => setUnit(x.id)}>
            {nextUnit?.id === x.id && <em>여기 해 봐요!</em>}
            <span>{x.emoji}</span>
            <b>{x.title}</b>
            <small>{x.sub}</small>
            <Stars n={stars[x.id] || 0} />
          </button>
        ))}
      </div>
    </section>
  );

  return (
    <div className="math">
      {run && <Play run={run} setRun={setRun} onFinish={finish} onQuit={quit} />}

      {!run && unit && (
        <UnitView
          key={unit}
          u={unit}
          onBack={() => {
            hush();
            setUnit(null);
          }}
          onStart={start}
          onPrint={() => {
            hush();
            setPrinting(true);
          }}
        />
      )}

      {!run && !unit && (
        <div className="mt-scroll">
          <div className="page-head">
            <h1 className="page-title">🧮 수학 놀이</h1>
            {today && <span className="badge big">오늘 {today.total}문제 풀었어요!</span>}
          </div>
          <div className="mt-extra">
            <button type="button" className="mt-special mix" onClick={() => start('mix')}>
              <span>{EXTRA.mix.emoji}</span>
              <b>{EXTRA.mix.title}</b>
              <small>풀어 본 것들을 섞어서 {n}문제</small>
            </button>
            <button type="button" className="mt-special again" disabled={!state.mathMiss.length} onClick={() => start('miss')}>
              <span>{EXTRA.miss.emoji}</span>
              <b>{EXTRA.miss.title}</b>
              <small>{state.mathMiss.length ? `${state.mathMiss.length}문제가 기다려요` : '지금은 하나도 없어요'}</small>
            </button>
          </div>
          {STAGES.filter((st) => st.key >= mathFrom).map(stage)}
          {mathFrom > 1 && (
            <button type="button" className="btn ghost mt-easy" onClick={() => setShowEasy(!showEasy)} aria-expanded={showEasy}>
              {showEasy ? '▲ 쉬운 단계 접기' : '🌱 쉬운 단계도 보기'}
            </button>
          )}
          {showEasy && STAGES.filter((st) => st.key < mathFrom).map(stage)}
        </div>
      )}

      {printing && unit && <MathPrint u={unit} onClose={() => setPrinting(false)} />}

      {done && (
        <Modal onClose={() => setDone(null)} className="piano-finish">
          {done.stars > 1 && <Confetti count={70} />}
          <div className="finish-stars">
            {[1, 2, 3].map((i) => (
              <span key={i} className={i <= done.stars ? 'on' : ''}>
                ⭐
              </span>
            ))}
          </div>
          <h2>{done.stars === 3 ? '와! 정말 잘했어요!' : '끝까지 해냈어요!'}</h2>
          <p className="mt-result">
            {done.total}문제 중 <b>{done.first}문제</b>를 한 번에 맞혔어요. <small className="muted">({titleOf(done.u)})</small>
          </p>
          <div className="finish-actions">
            {done.again.length > 0 && (
              <button type="button" className="btn big" onClick={() => start(done.u, done.again)}>
                🔁 헷갈린 {done.again.length}문제 다시
              </button>
            )}
            {(done.u !== 'miss' || state.mathMiss.length > 0) && (
              <button type="button" className="btn big ghost" onClick={() => start(done.u)}>
                ✏️ 한 장 더
              </button>
            )}
            {after && done.stars > 1 && (
              <button
                type="button"
                className={`btn big ${done.again.length ? 'ghost' : ''}`}
                onClick={() => {
                  setDone(null);
                  setUnit(after.id);
                }}
              >
                {after.emoji} 다음: {after.title}
              </button>
            )}
            <button
              type="button"
              className="btn big ghost"
              onClick={() => {
                setDone(null);
                setUnit(null);
              }}
            >
              📋 목록
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
