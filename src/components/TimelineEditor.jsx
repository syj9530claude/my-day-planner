import { useEffect, useMemo, useRef, useState } from 'react';
import { durText, fromMin, kidTime, overlapLanes, span, toMin } from '../lib/time';
import { sfx } from '../lib/sound';

// 하루를 세로 막대로 보여 주고, 할 일을 손가락으로 끌어서 시간을 바꾸는 화면
// - 끌면: 시작·끝이 같이 움직여요 (길이는 그대로)
// - 한 번 누르면 '선택' → 블록 바깥 위·아래에 큰 손잡이가 생겨서, 짧은 일도 길이를 바꿀 수 있어요
// - 선택된 일을 한 번 더 누르거나 ✏️를 누르면 고치기 창
// - 빈 곳을 누르면: 선택 해제, 선택된 게 없으면 그 시간에 새 할 일 추가
const PX_PER_MIN = 1.4; // 1시간 = 84px
const SNAP = 10; // 10분 단위로 맞춤
const MIN_DUR = 10;

const wrap = (m) => ((m % 1440) + 1440) % 1440;

/** 자정을 넘는 일은 두 조각(밤 → 24시, 0시 → 아침)으로 나눠 그린다 */
function segmentsOf(it) {
  const [s, e] = span(it);
  if (e <= 1440) return [{ top: s, bottom: e, hasStart: true, hasEnd: true }];
  return [
    { top: s, bottom: 1440, hasStart: true, hasEnd: false },
    { top: 0, bottom: e - 1440, hasStart: false, hasEnd: true },
  ];
}

export default function TimelineEditor({ items, onChange, onOpen, onAdd, onDelete, onUndo, undoCount = 0 }) {
  const boxRef = useRef(null);
  const drag = useRef(null);
  const [draft, setDraft] = useState(null); // 끌고 있는 동안의 미리보기 { id, start, end }
  const draftRef = useRef(null);
  const [selected, setSelected] = useState(null); // 손잡이를 보여 줄 할 일 id

  const shown = useMemo(() => items.map((it) => (draft && draft.id === it.id ? { ...it, start: draft.start, end: draft.end } : it)), [items, draft]);
  const lanes = useMemo(() => overlapLanes(shown), [shown]);

  // 처음에는 아침 7시쯤이 보이게
  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = 6.5 * 60 * PX_PER_MIN;
  }, []);

  const begin = (e, it, mode) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* 무시 */
    }
    drag.current = { id: it.id, mode, y0: e.clientY, s0: toMin(it.start), e0: toMin(it.end), moved: false, pointer: e.pointerId, item: it };
    draftRef.current = { id: it.id, start: it.start, end: it.end };
    setDraft(draftRef.current);
  };

  // ───── 선택 안 한 블록: 쓸면 화면만 내려가고, 톡 누르면 선택 ─────
  const tapRef = useRef(null);
  const onBlockDown = (e, it) => {
    if (selected === it.id) {
      begin(e, it, 'move'); // 선택한 블록만 끌어서 옮길 수 있어요
      return;
    }
    tapRef.current = { id: it.id, x: e.clientX, y: e.clientY, pointer: e.pointerId };
  };
  const onBlockMove = (e) => {
    const t = tapRef.current;
    if (t && t.pointer === e.pointerId && Math.hypot(e.clientX - t.x, e.clientY - t.y) > 8) tapRef.current = null; // 쓸기였어요
    move(e);
  };
  const onBlockUp = (e) => {
    const t = tapRef.current;
    if (t && t.pointer === e.pointerId) {
      tapRef.current = null;
      setSelected(t.id);
      sfx.tap();
      return;
    }
    end(e);
  };
  const onBlockCancel = (e) => {
    tapRef.current = null; // 화면 내리기가 시작되면 브라우저가 취소를 보내요
    end(e);
  };

  const move = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    const raw = e.clientY - d.y0;
    // 흔들림 방지: 살짝 닿은 건 무시하고, 확실히 끌었을 때부터 움직여요
    const dead = d.mode === 'move' ? 14 : 8;
    if (!d.moved && Math.abs(raw) < dead) return;
    d.moved = true;
    const dy = Math.sign(raw) * Math.max(0, Math.abs(raw) - dead);
    const delta = Math.round(dy / PX_PER_MIN / SNAP) * SNAP;
    let s = d.s0;
    let en = d.e0;
    const dur = wrap(d.e0 - d.s0) || 1440;
    if (d.mode === 'move') {
      s = wrap(d.s0 + delta);
      en = wrap(s + dur);
    } else if (d.mode === 'start') {
      // 끝은 그대로, 시작만 (최소 10분은 남기기)
      const newDur = Math.min(1430, Math.max(MIN_DUR, dur - delta));
      s = wrap(d.e0 - newDur);
    } else {
      const newDur = Math.min(1430, Math.max(MIN_DUR, dur + delta));
      en = wrap(d.s0 + newDur);
    }
    const next = { id: d.id, start: fromMin(s), end: fromMin(en) };
    const prev = draftRef.current;
    if (prev && prev.start === next.start && prev.end === next.end) return;
    sfx.tap(); // 10분 칸을 넘을 때마다 '톡'
    draftRef.current = next;
    setDraft(next);
  };

  const end = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointer) return;
    drag.current = null;
    const cur = draftRef.current;
    draftRef.current = null;
    setDraft(null);
    if (!d.moved) {
      // 처음 누르면 선택(손잡이 보이기), 이미 선택된 걸 또 누르면 고치기 창
      if (d.mode === 'move') {
        if (selected === d.id) onOpen(d.item);
        else {
          setSelected(d.id);
          sfx.tap();
        }
      }
      return;
    }
    setSelected(d.id);
    if (cur && (cur.start !== d.item.start || cur.end !== d.item.end)) onChange({ ...d.item, start: cur.start, end: cur.end });
  };

  const addAt = (e) => {
    if (e.target !== e.currentTarget) return;
    if (selected) {
      setSelected(null); // 빈 곳을 누르면 먼저 선택만 풀기
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const m = Math.floor((e.clientY - rect.top) / PX_PER_MIN / 30) * 30;
    onAdd(Math.max(0, Math.min(1410, m)));
  };

  const dragging = draft && shown.find((x) => x.id === draft.id);

  return (
    <div className="timeline-wrap">
      {dragging && (
        <div className="tl-float">
          {dragging.emoji} {dragging.title} · {kidTime(dragging.start)} ~ {kidTime(dragging.end)} ({durText(wrap(toMin(dragging.end) - toMin(dragging.start)) || 1440)})
        </div>
      )}
      <div className="tl-bar">
        <span className="muted">{selected ? '✋ 고른 일을 끌어서 옮겨요' : '👆 옮길 일을 먼저 눌러 골라요'}</span>
        <button type="button" className="btn small ghost" disabled={!undoCount} onClick={() => { onUndo(); setSelected(null); sfx.undo(); }}>
          ↩️ 되돌리기{undoCount ? ` (${undoCount})` : ''}
        </button>
      </div>
      <div className="timeline" ref={boxRef}>
        <div className="tl-hours" style={{ height: 1440 * PX_PER_MIN }}>
          {Array.from({ length: 25 }, (_, h) => (
            <div key={h} className="tl-hour" style={{ top: h * 60 * PX_PER_MIN }}>
              <span>{h === 24 ? '' : kidTime(`${String(h).padStart(2, '0')}:00`)}</span>
            </div>
          ))}
        </div>
        <div className="tl-lane-area" style={{ height: 1440 * PX_PER_MIN }} onClick={addAt} role="presentation">
          {shown.map((it) =>
            segmentsOf(it).map((seg, i) => {
              const info = lanes.get(it.id) || { lane: 0, lanes: 1 };
              const w = 100 / info.lanes;
              const h = (seg.bottom - seg.top) * PX_PER_MIN;
              const active = draft?.id === it.id;
              const sel = selected === it.id;
              return (
                <div
                  key={`${it.id}-${i}`}
                  className={`tl-block ${active ? 'dragging' : ''} ${sel ? 'selected' : ''} ${h < 34 ? 'tiny' : ''}`}
                  style={{ top: seg.top * PX_PER_MIN, height: h, left: `calc(${info.lane * w}% + 3px)`, width: `calc(${w}% - 6px)`, '--c': it.color }}
                  onPointerDown={(e) => onBlockDown(e, it)}
                  onPointerMove={onBlockMove}
                  onPointerUp={onBlockUp}
                  onPointerCancel={onBlockCancel}
                >
                  <span className="tl-inner">
                    <span className="tl-emoji">{it.emoji}</span>
                    <span className="tl-text">
                      <b>{it.title}</b>
                      {h >= 48 && (
                        <small>
                          {kidTime(it.start)} ~ {kidTime(it.end)}
                        </small>
                      )}
                    </span>
                  </span>
                  {sel && seg.hasStart && (
                    <span className="tl-knob top" onPointerDown={(e) => begin(e, it, 'start')} aria-label="시작 시간 바꾸기">
                      <i />
                    </span>
                  )}
                  {sel && seg.hasEnd && (
                    <span className="tl-knob bottom" onPointerDown={(e) => begin(e, it, 'end')} aria-label="끝 시간 바꾸기">
                      <i />
                    </span>
                  )}
                  {sel && i === 0 && (
                    <span className="tl-actions" onPointerDown={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="tl-edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpen(it);
                        }}
                      >
                        ✏️ 고치기
                      </button>
                      <button
                        type="button"
                        className="tl-edit danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!window.confirm(`‘${it.title}’을(를) 지울까요?`)) return;
                          onDelete(it.id);
                          setSelected(null);
                          sfx.undo();
                        }}
                      >
                        🗑️ 지우기
                      </button>
                    </span>
                  )}
                </div>
              );
            }),
          )}
        </div>
      </div>
      <p className="muted tl-help">
        👆 할 일을 한 번 눌러 <b>고른 다음</b> 끌면 시간이 옮겨지고, 위·아래 동그란 손잡이로 길이를 바꿔요. 고르지 않은 일은 쓸어도 화면만 내려가요. 실수했으면 ↩️ 되돌리기!
      </p>
      <p className="muted tl-help small">
        ✏️ 고치기·🗑️ 지우기는 고른 일 오른쪽에 있어요. 빈 곳을 누르면 선택이 풀리고, 한 번 더 누르면 새 할 일이에요.
      </p>
    </div>
  );
}
