import { useState } from 'react';
import { useApp } from '../lib/state';
import { DDAY_EMOJI, allDdays, dLabel, kidText, nextDate, progress } from '../lib/dday';
import { dateKey, uid } from '../lib/time';
import { sfx, speak } from '../lib/sound';
import Modal from './Modal';

const WEEK = '일월화수목금토';

function DdayForm({ initial, onSave, onDelete, onClose }) {
  const [d, setD] = useState(initial);
  const ok = d.title.trim() && d.date;
  return (
    <Modal title={initial.title ? '✏️ 기다리는 날 고치기' : '➕ 기다리는 날 추가'} onClose={onClose}>
      <div className="field">
        <span>그림</span>
        <div className="emoji-grid small">
          {DDAY_EMOJI.map((e) => (
            <button key={e} type="button" className={d.emoji === e ? 'on' : ''} onClick={() => setD({ ...d, emoji: e })}>
              {e}
            </button>
          ))}
        </div>
      </div>
      <label className="field">
        <span>무슨 날이에요?</span>
        <input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="예: 초등학교 입학식, 제주도 여행" />
      </label>
      <label className="field">
        <span>날짜</span>
        <input type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} />
      </label>
      <label className="switch-row">
        <span>🔁 매년 돌아오는 날이에요 (생신, 기념일)</span>
        <input type="checkbox" checked={!!d.yearly} onChange={() => setD({ ...d, yearly: !d.yearly })} />
      </label>
      <div className="form-actions">
        {onDelete && (
          <button type="button" className="btn ghost danger" onClick={onDelete}>
            🗑️ 지우기
          </button>
        )}
        <span className="spacer" />
        <button type="button" className="btn ghost" onClick={onClose}>
          취소
        </button>
        <button type="button" className="btn" disabled={!ok} onClick={() => onSave({ ...d, title: d.title.trim() })}>
          💾 저장
        </button>
      </div>
    </Modal>
  );
}

/** 📅 기다리는 날 (D-day) */
export default function DdayCard() {
  const { state, update } = useApp();
  const [editing, setEditing] = useState(null);
  const [showPast, setShowPast] = useState(false);
  const list = allDdays(state);
  const upcoming = list.filter((d) => d.n >= 0);
  const past = list.filter((d) => d.n < 0);

  const save = (d) => {
    update((s) => {
      const i = s.ddays.findIndex((x) => x.id === d.id);
      if (i >= 0) s.ddays[i] = d;
      else s.ddays.push(d);
    });
    sfx.ding();
    setEditing(null);
  };

  const row = (d) => {
    const when = nextDate(d);
    const p = progress(d, d.n);
    return (
      <li key={d.id} className={`dday-row ${d.n === 0 ? 'today' : ''} ${d.n < 0 ? 'past' : ''}`}>
        <button type="button" className="dday-main" onClick={() => !d.auto && setEditing(d)} disabled={d.auto}>
          <span className="dday-emoji">{d.emoji}</span>
          <span className="dday-info">
            <b>{kidText(d, d.n)}</b>
            <small>
              {when.getFullYear()}년 {when.getMonth() + 1}월 {when.getDate()}일 {WEEK[when.getDay()]}요일
              {d.yearly ? ' · 🔁 매년' : ''}
              {d.auto ? ' · 나의 정보에서 바꿔요' : ''}
            </small>
            {d.n > 0 && (
              <span className="dday-bar" aria-hidden="true">
                <i style={{ width: `${p * 100}%` }} />
              </span>
            )}
          </span>
          <span className="dday-num">{dLabel(d.n)}</span>
        </button>
        <button type="button" className="icon-btn tiny" aria-label="읽어 주기" onClick={() => speak(d.n > 0 ? `${d.title}까지 ${d.n}밤 남았어요.` : kidText(d, d.n))}>
          🔊
        </button>
      </li>
    );
  };

  return (
    <div className="card dday-card">
      <div className="dday-head">
        <h3 className="card-title">📅 기다리는 날</h3>
        <button type="button" className="btn small" onClick={() => setEditing({ id: uid(), title: '', emoji: '🎉', date: '', yearly: false, at: Date.now() })}>
          ➕ 추가
        </button>
      </div>
      {upcoming.length ? (
        <ul className="dday-list">{upcoming.map(row)}</ul>
      ) : (
        <p className="muted">기다리는 날을 넣어 보세요! 입학식, 여행, 할머니 생신… 며칠 남았는지 알려 줄게요. 🗓️</p>
      )}
      {past.length > 0 && (
        <>
          <button type="button" className="chip past-toggle" onClick={() => setShowPast((v) => !v)}>
            {showPast ? '▲ 지난 날 접기' : `▼ 지난 날 ${past.length}개 보기`}
          </button>
          {showPast && <ul className="dday-list">{past.map(row)}</ul>}
        </>
      )}
      {editing && (
        <DdayForm
          initial={{ ...editing, date: editing.date || dateKey() }}
          onClose={() => setEditing(null)}
          onSave={save}
          onDelete={
            state.ddays.some((x) => x.id === editing.id)
              ? () => {
                  update((s) => void (s.ddays = s.ddays.filter((x) => x.id !== editing.id)));
                  setEditing(null);
                }
              : null
          }
        />
      )}
    </div>
  );
}
