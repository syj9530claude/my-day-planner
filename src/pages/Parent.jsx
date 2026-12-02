import { useRef, useState } from 'react';
import { useApp } from '../lib/state';
import { DEFAULT_REWARDS, TIERS, tierOf } from '../data/presets';
import { kvClear, kvEntries, kvSet } from '../lib/db';
import { uid } from '../lib/time';
import { appTitle } from '../lib/special';
import Planner from './Planner';
import ParentChances from './ParentChances';
import ParentMath from './ParentMath';
import { KIND_LABEL } from '../lib/special';

/** "0.5"처럼 소수점을 입력하는 도중에도 글자가 사라지지 않게 문자열로 들고 있는다 */
function WeightInput({ value, onChange }) {
  const [text, setText] = useState(String(value));
  return (
    <input
      inputMode="decimal"
      value={text}
      onChange={(e) => {
        const v = e.target.value.replace(/[^0-9.]/g, '');
        setText(v);
        const n = parseFloat(v);
        onChange(Number.isNaN(n) ? 0 : n);
      }}
      onBlur={() => setText(String(value))}
    />
  );
}

function RewardsEdit() {
  const { state, update } = useApp();
  const total = state.rewards.reduce((a, r) => a + (Number(r.weight) || 0), 0);
  const set = (id, k, v) =>
    update((s) => {
      const r = s.rewards.find((x) => x.id === id);
      r[k] = k === 'weight' ? Math.max(0, Number(v) || 0) : v;
    });
  const sorted = state.rewards;

  return (
    <div className="parent-section">
      <div className="card">
        <h3 className="card-title">🎯 언제 선물을 뽑을 수 있나요?</h3>
        <div className="choice">
          {[50, 70, 80, 100].map((v) => (
            <button key={v} type="button" className={`choice-btn ${state.settings.drawRule === v ? 'on' : ''}`} onClick={() => update((s) => void (s.settings.drawRule = v))}>
              {v === 100 ? '모두 했을 때' : `${v}% 이상 했을 때`}
            </button>
          ))}
        </div>
        <p className="muted">하루에 한 번만 뽑을 수 있어요.</p>
      </div>

      <div className="card">
        <h3 className="card-title">🎁 선물 상자</h3>
        <p className="muted">
          ‘뽑힐 정도’ 숫자가 클수록 자주 나와요. 칭찬처럼 쉬운 건 크게, 장난감처럼 어려운 건 아주 작게(0.1~0.5) 넣어 주세요.
        </p>
        <div className="tier-legend">
          {[...TIERS].reverse().map((t) => (
            <span key={t.key} className="tier-badge" style={{ '--tier': t.color }}>
              {t.stars} {t.label}
            </span>
          ))}
        </div>
        <ul className="reward-rows">
          {sorted.map((r) => {
            const p = total ? r.weight / total : 0;
            const tier = tierOf(p);
            return (
              <li key={r.id}>
                <input className="emoji-input" value={r.emoji} onChange={(e) => set(r.id, 'emoji', e.target.value)} aria-label="그림" />
                <input className="title" value={r.title} onChange={(e) => set(r.id, 'title', e.target.value)} aria-label="선물 이름" />
                <label className="weight">
                  <small>뽑힐 정도</small>
                  <WeightInput value={r.weight} onChange={(v) => set(r.id, 'weight', v)} />
                </label>
                <span className="prob">
                  <b>{(p * 100).toFixed(p < 0.01 ? 2 : 1)}%</b>
                  <span className="tier-badge" style={{ '--tier': tier.color }}>
                    {tier.label}
                  </span>
                  <small>{p > 0 ? `약 ${Math.max(1, Math.round(1 / p))}번에 1번` : '안 나와요'}</small>
                </span>
                <button type="button" className="icon-btn" aria-label="지우기" onClick={() => update((s) => void (s.rewards = s.rewards.filter((x) => x.id !== r.id)))}>
                  🗑️
                </button>
              </li>
            );
          })}
        </ul>
        <div className="form-actions">
          <button type="button" className="btn" onClick={() => update((s) => void s.rewards.push({ id: uid(), emoji: '🎀', title: '새 선물', weight: 5 }))}>
            ➕ 선물 추가
          </button>
          <span className="spacer" />
          <button
            type="button"
            className="btn ghost"
            onClick={() => window.confirm('선물 상자를 처음 상태로 되돌릴까요?') && update((s) => void (s.rewards = DEFAULT_REWARDS.map((x) => ({ ...x }))))}
          >
            ↩️ 기본값으로
          </button>
        </div>
      </div>
    </div>
  );
}

function History() {
  const { state, update } = useApp();
  const list = [...state.history].reverse();
  const pending = list.filter((h) => !h.given).length;
  return (
    <div className="parent-section card">
      <h3 className="card-title">📜 뽑은 선물 기록</h3>
      <p className="muted">{pending ? `아직 안 준 선물이 ${pending}개 있어요.` : '모든 선물을 다 줬어요! 👏'}</p>
      {list.length === 0 ? (
        <div className="empty">
          <div className="big-emoji">🎁</div>
          <p>아직 뽑은 선물이 없어요.</p>
        </div>
      ) : (
        <ul className="history">
          {list.map((h) => {
            const tier = TIERS.find((t) => t.key === h.tier);
            return (
              <li key={h.id} className={h.given ? 'given' : ''}>
                <span className="h-date">{h.date.slice(5).replace('-', '/')}</span>
                <span className="h-emoji">{h.emoji}</span>
                <span className="h-title">
                  {h.title}
                  {h.kind && h.kind !== 'daily' && (
                    <small className="h-kind">
                      {KIND_LABEL[h.kind].icon} {h.note || KIND_LABEL[h.kind].text}
                    </small>
                  )}
                </span>
                <span className="tier-badge" style={{ '--tier': tier?.color }}>
                  {tier?.label}
                </span>
                <button
                  type="button"
                  className={`btn small ${h.given ? 'ghost' : ''}`}
                  onClick={() =>
                    update((s) => {
                      const x = s.history.find((y) => y.id === h.id);
                      x.given = !x.given;
                    })
                  }
                >
                  {h.given ? '✔ 줬어요' : '선물 주기'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Settings() {
  const { state, update, replaceAll } = useApp();
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');

  const exportAll = async () => {
    const entries = await kvEntries();
    const data = Object.fromEntries(entries);
    data.state = state;
    const blob = new Blob([JSON.stringify({ app: 'my-day-planner', at: new Date().toISOString(), data })], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${appTitle(state.profile).replace(/\s/g, '')}-백업-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    setMsg('백업 파일을 만들었어요. ‘파일’ 앱이나 다운로드 폴더에서 찾을 수 있어요.');
  };

  const importAll = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const json = JSON.parse(await f.text());
      if (json.app !== 'my-day-planner' || !json.data?.state) throw new Error('bad');
      if (!window.confirm('백업 파일로 지금 데이터를 모두 바꿀까요?')) return;
      await kvClear();
      await Promise.all(Object.entries(json.data).map(([k, v]) => kvSet(k, v)));
      replaceAll(json.data.state);
      setMsg('백업을 불러왔어요! ✅');
    } catch {
      setMsg('이 파일은 백업 파일이 아니에요.');
    }
  };

  const wipe = async () => {
    if (!window.confirm('정말 모든 데이터(정보, 계획, 그림, 도안)를 지울까요? 되돌릴 수 없어요.')) return;
    await kvClear();
    window.location.reload();
  };

  const toggle = (k) => update((s) => void (s.settings[k] = !s.settings[k]));

  return (
    <div className="parent-section">
      <div className="card">
        <h3 className="card-title">🔈 소리</h3>
        <label className="switch-row">
          <span>효과음 (도장, 선물 뽑기)</span>
          <input type="checkbox" checked={state.settings.sound} onChange={() => toggle('sound')} />
        </label>
        <label className="switch-row">
          <span>읽어 주기 (할 일을 소리로 알려 줘요)</span>
          <input type="checkbox" checked={state.settings.voice} onChange={() => toggle('voice')} />
        </label>
      </div>

      <div className="card">
        <h3 className="card-title">💾 백업</h3>
        <p className="muted">
          모든 데이터는 이 아이패드 안에만 저장돼요. 가끔 백업 파일을 만들어 두면 기기를 바꾸거나 Safari 데이터를 지워도 되살릴 수 있어요.
        </p>
        <div className="row gap wrap">
          <button type="button" className="btn" onClick={exportAll}>
            📤 백업 파일 만들기
          </button>
          <button type="button" className="btn ghost" onClick={() => fileRef.current.click()}>
            📥 백업 불러오기
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importAll} />
        </div>
        {msg && <p className="note">{msg}</p>}
      </div>

      <div className="card">
        <h3 className="card-title">📱 아이패드에 앱처럼 설치하기</h3>
        <ol className="steps">
          <li>Safari로 이 페이지를 열어요.</li>
          <li>
            주소창 옆 <b>공유 버튼(□↑)</b>을 눌러요.
          </li>
          <li>
            <b>홈 화면에 추가</b>를 눌러요.
          </li>
          <li>홈 화면의 아이콘으로 열면 전체 화면 앱처럼 쓸 수 있어요.</li>
        </ol>
      </div>

      <div className="card danger-zone">
        <h3 className="card-title">⚠️ 처음부터 다시</h3>
        <button type="button" className="btn danger" onClick={wipe}>
          모든 데이터 지우기
        </button>
      </div>
    </div>
  );
}

const TABS = [
  { key: 'plan', label: '📅 계획 짜기' },
  { key: 'rewards', label: '🎁 선물 상자' },
  { key: 'chances', label: '🎟️ 찬스·특별한 날' },
  { key: 'history', label: '📜 선물 기록' },
  { key: 'math', label: '🧮 수학' },
  { key: 'settings', label: '⚙️ 설정·백업' },
];

export default function Parent({ onLock }) {
  const { state } = useApp();
  const [tab, setTab] = useState('plan');
  const pending = state.history.filter((h) => !h.given).length;
  return (
    <div className="page parent">
      <div className="parent-head">
        <h1 className="page-title">🔓 엄마 아빠 방</h1>
        <button type="button" className="btn small ghost" onClick={onLock}>
          🔒 잠그기
        </button>
      </div>
      <div className="seg">
        {TABS.map((t) => (
          <button key={t.key} type="button" className={`seg-btn ${tab === t.key ? 'on' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
            {t.key === 'history' && pending > 0 && <span className="count">{pending}</span>}
          </button>
        ))}
      </div>
      {tab === 'plan' && <Planner />}
      {tab === 'rewards' && <RewardsEdit />}
      {tab === 'chances' && <ParentChances />}
      {tab === 'history' && <History />}
      {tab === 'math' && <ParentMath />}
      {tab === 'settings' && <Settings />}
    </div>
  );
}
