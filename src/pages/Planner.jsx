import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../lib/state';
import { DAYS, dayKeyOf, durText, duration, fromMin, kidTime, overlaps, sortItems, toMin, uid } from '../lib/time';
import { ACTIVITIES, COLORS, EXTRA_EMOJI, SAMPLE_WEEKDAY, SAMPLE_WEEKEND } from '../data/presets';
import CircleClock from '../components/CircleClock';
import TimelineEditor from '../components/TimelineEditor';
import Modal from '../components/Modal';

/** 같은 시간에 하는 일 찾기: id → 같이 하는 일 목록 */
function togetherMap(items) {
  const map = new Map();
  items.forEach((a) => {
    const with_ = items.filter((b) => b.id !== a.id && overlaps(a, b));
    if (with_.length) map.set(a.id, with_);
  });
  return map;
}

function ItemEditor({ initial, onSave, onDelete, onClose }) {
  const [it, setIt] = useState(initial);
  const [moreEmoji, setMoreEmoji] = useState(false);
  const set = (k, v) => setIt((x) => ({ ...x, [k]: v }));
  const dur = duration(it);

  return (
    <Modal title={initial.title ? '✏️ 할 일 고치기' : '➕ 할 일 추가'} onClose={onClose} wide>
      <div className="editor">
        <div className="field">
          <span>무엇을 할까요? (누르면 바로 채워져요)</span>
          <div className="preset-grid">
            {ACTIVITIES.map((a) => (
              <button
                key={a.title}
                type="button"
                className={`preset ${it.title === a.title ? 'on' : ''}`}
                style={{ background: a.color }}
                onClick={() => setIt((x) => ({ ...x, ...a }))}
              >
                <span>{a.emoji}</span>
                {a.title}
              </button>
            ))}
          </div>
        </div>

        <div className="editor-row">
          <div className="editor-preview" style={{ background: it.color }}>
            <button type="button" className="emoji-pick" onClick={() => setMoreEmoji((v) => !v)} aria-label="그림 바꾸기">
              {it.emoji}
            </button>
            <input className="title-input" value={it.title} placeholder="할 일 이름" onChange={(e) => set('title', e.target.value)} />
          </div>
          <div className="time-pick">
            <label className="field">
              <span>시작</span>
              <input type="time" step="300" value={it.start} onChange={(e) => set('start', e.target.value)} />
            </label>
            <span className="arrow">→</span>
            <label className="field">
              <span>끝</span>
              <input type="time" step="300" value={it.end} onChange={(e) => set('end', e.target.value)} />
            </label>
            <div className="dur-text">
              {durText(dur)}
              {toMin(it.end) <= toMin(it.start) && <small> (다음 날까지)</small>}
            </div>
            <small className="muted">💡 다른 일과 시간이 겹쳐도 괜찮아요. (예: 간식 먹으면서 TV 보기)</small>
          </div>
        </div>

        <div className="quick-dur">
          {[10, 20, 30, 60, 90, 120].map((m) => (
            <button key={m} type="button" className="chip" onClick={() => set('end', fromMin(toMin(it.start) + m))}>
              {durText(m)}
            </button>
          ))}
        </div>

        {moreEmoji && (
          <div className="emoji-grid">
            {[...new Set([...ACTIVITIES.map((a) => a.emoji), ...EXTRA_EMOJI])].map((e) => (
              <button
                key={e}
                type="button"
                className={it.emoji === e ? 'on' : ''}
                onClick={() => {
                  set('emoji', e);
                  setMoreEmoji(false);
                }}
              >
                {e}
              </button>
            ))}
          </div>
        )}

        <div className="field">
          <span>색깔</span>
          <div className="swatches">
            {COLORS.map((c) => (
              <button key={c} type="button" className={`swatch ${it.color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => set('color', c)} aria-label={c} />
            ))}
          </div>
        </div>

        <div className="form-actions">
          {onDelete && (
            <button type="button" className="btn danger ghost" onClick={onDelete}>
              🗑️ 지우기
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="btn ghost" onClick={onClose}>
            취소
          </button>
          <button type="button" className="btn" disabled={!it.title.trim() || it.start === it.end} onClick={() => onSave({ ...it, title: it.title.trim() })}>
            💾 저장
          </button>
        </div>
      </div>
    </Modal>
  );
}

function CopyDialog({ from, onCopy, onClose }) {
  const [targets, setTargets] = useState([]);
  const toggle = (k) => setTargets((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k]));
  const others = DAYS.filter((d) => d.key !== from);
  return (
    <Modal title={`📋 ${DAYS.find((d) => d.key === from).full} 계획 복사하기`} onClose={onClose}>
      <p className="muted">고른 요일의 계획이 지금 요일 계획으로 바뀌어요.</p>
      <div className="day-checks">
        {others.map((d) => (
          <button key={d.key} type="button" className={`day-check ${targets.includes(d.key) ? 'on' : ''}`} onClick={() => toggle(d.key)}>
            {d.label}
          </button>
        ))}
      </div>
      <div className="row gap">
        <button type="button" className="chip" onClick={() => setTargets(['mon', 'tue', 'wed', 'thu', 'fri'].filter((k) => k !== from))}>
          평일 모두
        </button>
        <button type="button" className="chip" onClick={() => setTargets(['sat', 'sun'].filter((k) => k !== from))}>
          주말 모두
        </button>
      </div>
      <div className="form-actions">
        <span className="spacer" />
        <button type="button" className="btn" disabled={!targets.length} onClick={() => onCopy(targets)}>
          복사하기
        </button>
      </div>
    </Modal>
  );
}

export default function Planner() {
  const { state, update } = useApp();
  const [day, setDay] = useState(() => dayKeyOf(new Date()));
  const [editing, setEditing] = useState(null);
  const [copying, setCopying] = useState(false);
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem('planner-view') || 'timeline';
    } catch {
      return 'timeline';
    }
  });
  const changeView = (v) => {
    setView(v);
    try {
      localStorage.setItem('planner-view', v);
    } catch {
      /* 저장 못 해도 괜찮음 */
    }
  };
  const items =useMemo(() => sortItems(state.schedule[day]), [state.schedule, day]);
  const together = useMemo(() => togetherMap(items), [items]);
  const info = DAYS.find((d) => d.key === day);
  const planned = items.reduce((a, it) => a + duration(it), 0);

  // ↩️ 되돌리기: 요일마다 바꾸기 전 계획을 최대 20번까지 기억
  const undoStack = useRef({});
  const [undoN, setUndoN] = useState(0);
  useEffect(() => setUndoN(undoStack.current[day]?.length || 0), [day]);
  const pushUndo = () => {
    const st = undoStack.current[day] || (undoStack.current[day] = []);
    st.push(structuredClone(state.schedule[day]));
    if (st.length > 20) st.shift();
    setUndoN(st.length);
  };
  const undoLast = () => {
    const st = undoStack.current[day];
    const prev = st?.pop();
    if (!prev) return;
    update((s) => {
      s.schedule[day] = prev;
    });
    setUndoN(st.length);
  };

  const save = (it) => {
    pushUndo();
    update((s) => {
      const list = s.schedule[day];
      const i = list.findIndex((x) => x.id === it.id);
      if (i >= 0) list[i] = it;
      else list.push(it);
    });
    setEditing(null);
  };

  const remove = (id) => {
    pushUndo();
    update((s) => {
      s.schedule[day] = s.schedule[day].filter((x) => x.id !== id);
    });
    setEditing(null);
  };

  const addNew = () => {
    const last = items[items.length - 1];
    const start = last && toMin(last.end) > toMin(last.start) ? last.end : '09:00';
    setEditing({ id: uid(), start, end: fromMin(toMin(start) + 30), title: '', emoji: '⭐', color: COLORS[items.length % COLORS.length] });
  };

  const loadSample = () => {
    const hasAny = DAYS.some((d) => state.schedule[d.key].length);
    if (hasAny && !window.confirm('지금 있는 계획이 예시 시간표로 바뀌어요. 괜찮을까요?')) return;
    update((s) => {
      DAYS.forEach((d) => {
        const src = d.key === 'sat' || d.key === 'sun' ? SAMPLE_WEEKEND : SAMPLE_WEEKDAY;
        s.schedule[d.key] = src.map((x) => ({ ...x, id: uid() }));
      });
    });
  };

  const copyTo = (targets) => {
    update((s) => {
      targets.forEach((k) => {
        s.schedule[k] = s.schedule[day].map((x) => ({ ...x, id: uid() }));
      });
    });
    setCopying(false);
  };

  return (
    <div className="planner">
      <div className="day-tabs">
        {DAYS.map((d) => (
          <button key={d.key} type="button" className={`day-tab ${d.key === day ? 'on' : ''} ${d.key === 'sat' ? 'sat' : ''} ${d.key === 'sun' ? 'sun' : ''}`} onClick={() => setDay(d.key)}>
            {d.label}
            <small>{state.schedule[d.key].length}개</small>
          </button>
        ))}
      </div>

      <div className="planner-body">
        <div className="planner-clock card">
          <CircleClock items={items} showHand={false} onSelect={(it) => setEditing(it)} />
          <p className="muted center">
            {info.full} · 계획한 시간 {durText(Math.min(planned, 1440))}
          </p>
        </div>

        <div className="planner-list card">
          <div className="planner-tools">
            <button type="button" className="btn" onClick={addNew}>
              ➕ 할 일 추가
            </button>
            <button type="button" className="btn ghost" disabled={!items.length} onClick={() => setCopying(true)}>
              📋 다른 요일로 복사
            </button>
            <button type="button" className="btn ghost" onClick={loadSample}>
              ✨ 예시 시간표
            </button>
            {items.length > 0 && (
              <button
                type="button"
                className="btn ghost danger"
                onClick={() => {
                  if (!window.confirm(`${info.full} 계획을 모두 지울까요?`)) return;
                  pushUndo();
                  update((s) => void (s.schedule[day] = []));
                }}
              >
                🧽 비우기
              </button>
            )}
          </div>

          {together.size > 0 && (
            <div className="info-note">🔀 같은 시간에 같이 하는 일이 있어요. 동그라미 시간표에서는 안쪽 고리로, 오늘 화면에서는 ‘같이 하는 일’로 보여요.</div>
          )}

          <div className="seg view-seg">
            <button type="button" className={`seg-btn ${view === 'timeline' ? 'on' : ''}`} onClick={() => changeView('timeline')}>
              ✋ 끌어서 고치기
            </button>
            <button type="button" className={`seg-btn ${view === 'list' ? 'on' : ''}`} onClick={() => changeView('list')}>
              📋 목록으로 보기
            </button>
          </div>

          {view === 'timeline' ? (
            <TimelineEditor
              key={day}
              items={items}
              onOpen={(it) => setEditing(it)}
              onChange={(it) => {
                pushUndo();
                update((s) => {
                  const list = s.schedule[day];
                  const i = list.findIndex((x) => x.id === it.id);
                  if (i >= 0) list[i] = it;
                });
              }}
              onDelete={(id) => {
                pushUndo();
                update((s) => void (s.schedule[day] = s.schedule[day].filter((x) => x.id !== id)));
              }}
              onUndo={undoLast}
              undoCount={undoN}
              onAdd={(m) => setEditing({ id: uid(), start: fromMin(m), end: fromMin(m + 30), title: '', emoji: '⭐', color: COLORS[items.length % COLORS.length] })}
            />
          ) : items.length === 0 ? (
            <div className="empty">
              <div className="big-emoji">🗓️</div>
              <p>
                아직 {info.full} 계획이 없어요.
                <br />
                ‘할 일 추가’나 ‘예시 시간표’로 시작해 보세요.
              </p>
            </div>
          ) : (
            <ul className="plan-items">
              {items.map((it) => (
                <li key={it.id} className={together.has(it.id) ? 'together' : ''}>
                  <button type="button" className="plan-item" onClick={() => setEditing(it)}>
                    <span className="plan-emoji" style={{ background: it.color }}>
                      {it.emoji}
                    </span>
                    <span className="plan-title">
                      {it.title}
                      {together.has(it.id) && (
                        <span className="together-badge">
                          🔀 {together
                            .get(it.id)
                            .map((o) => o.emoji)
                            .join('')}{' '}
                          같이
                        </span>
                      )}
                    </span>
                    <span className="plan-time">
                      {kidTime(it.start)} ~ {kidTime(it.end)}
                      <small>{durText(duration(it))}</small>
                    </span>
                    <span className="chev">›</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {editing && (
        <ItemEditor
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={save}
          onDelete={state.schedule[day].some((x) => x.id === editing.id) ? () => remove(editing.id) : null}
        />
      )}
      {copying && <CopyDialog from={day} onClose={() => setCopying(false)} onCopy={copyTo} />}
    </div>
  );
}
