import { useRef, useState } from 'react';
import { useApp } from '../lib/state';
import { FIXED_DAYS, GOOD_DEEDS, kidName } from '../lib/special';
import { deleteImage, readFile, saveImage, squareDataUrl, useImage } from '../lib/image';
import { uid } from '../lib/time';
import { sfx } from '../lib/sound';

const DAY_EMOJI = ['🎉', '🎊', '🧧', '🌕', '🎃', '💝', '🌸', '🎈', '🏆', '👶'];

function CheerThumb({ id, onRemove }) {
  const src = useImage(id);
  return (
    <div className="cheer-thumb">
      {src && <img src={src} alt="" />}
      <button type="button" className="icon-btn tiny" onClick={onRemove} aria-label="빼기">
        ✕
      </button>
    </div>
  );
}

export default function ParentChances() {
  const { state, update } = useApp();
  const [reason, setReason] = useState('');
  const [given, setGiven] = useState('');
  const [day, setDay] = useState({ m: '1', d: '1', name: '', emoji: '🎉' });
  const fileRef = useRef(null);
  const name = kidName(state.profile);
  const unused = state.chances.filter((c) => !c.usedAt);
  const used = state.chances.filter((c) => c.usedAt).slice(-8).reverse();
  const st = state.settings;

  const give = (r) => {
    const text = (r || reason).trim();
    if (!text) return;
    update((s) => void s.chances.push({ id: uid(), reason: text, at: Date.now(), usedAt: null }));
    setReason('');
    setGiven(text);
    sfx.ding();
    setTimeout(() => setGiven(''), 2500);
  };

  const addDay = () => {
    if (!day.name.trim()) return;
    const md = `${day.m.padStart(2, '0')}-${day.d.padStart(2, '0')}`;
    update((s) => void s.settings.customDays.push({ id: uid(), md, name: day.name.trim(), emoji: day.emoji }));
    setDay({ m: '1', d: '1', name: '', emoji: '🎉' });
  };

  const addCheer = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    const ids = [];
    for (const f of files.slice(0, 6)) ids.push(await saveImage(await squareDataUrl(await readFile(f), 360)));
    update((s) => void (s.settings.cheerImages = [...s.settings.cheerImages, ...ids].slice(-6)));
  };

  const bday = state.profile.birthday;

  return (
    <div className="parent-section">
      <div className="card">
        <h3 className="card-title">🎟️ 착한 일 찬스 주기</h3>
        <p className="muted">{name}가 착한 일을 하면 찬스를 주세요. 찬스 1개로 선물을 한 번 더 뽑을 수 있어요. (언제든 쓸 수 있어요)</p>
        <div className="chips deed-chips">
          {GOOD_DEEDS.map((g) => (
            <button key={g} type="button" className="chip big" onClick={() => give(g)}>
              {g}
            </button>
          ))}
        </div>
        <div className="row gap">
          <input className="deed-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="직접 쓰기: 예) 할머니께 전화 드렸어요" onKeyDown={(e) => e.key === 'Enter' && give()} />
          <button type="button" className="btn" onClick={() => give()} disabled={!reason.trim()}>
            🎟️ 찬스 주기
          </button>
        </div>
        {given && <p className="note">🎟️ 찬스를 줬어요! “{given}”</p>}

        <h3 className="card-title">아직 안 쓴 찬스 {unused.length}개</h3>
        {unused.length ? (
          <ul className="chance-list">
            {unused.map((c) => (
              <li key={c.id}>
                <span className="ticket">🎟️</span>
                <span className="chance-reason">{c.reason}</span>
                <small className="muted">{new Date(c.at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}</small>
                <button type="button" className="icon-btn tiny" aria-label="찬스 취소" onClick={() => window.confirm('이 찬스를 취소할까요?') && update((s) => void (s.chances = s.chances.filter((x) => x.id !== c.id)))}>
                  🗑️
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">없어요.</p>
        )}
        {used.length > 0 && (
          <>
            <h3 className="card-title">최근에 쓴 찬스</h3>
            <ul className="chance-list used">
              {used.map((c) => {
                const h = state.history.find((x) => x.id === c.historyId);
                return (
                  <li key={c.id}>
                    <span className="ticket">✅</span>
                    <span className="chance-reason">{c.reason}</span>
                    <span>{h ? `${h.emoji} ${h.title}` : ''}</span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">🎉 특별한 날 보너스 뽑기</h3>
        <label className="switch-row">
          <span>특별한 날에는 선물을 더 뽑을 수 있어요</span>
          <input type="checkbox" checked={st.specialOn} onChange={() => update((s) => void (s.settings.specialOn = !s.settings.specialOn))} />
        </label>
        {st.specialOn && (
          <>
            <div className="field" style={{ marginTop: 12 }}>
              <span>몇 번 더 뽑을까요? (할 일을 다 안 해도 뽑을 수 있어요)</span>
              <div className="choice">
                {[1, 2, 3].map((n) => (
                  <button key={n} type="button" className={`choice-btn ${st.specialBonus === n ? 'on' : ''}`} onClick={() => update((s) => void (s.settings.specialBonus = n))}>
                    {n}번
                  </button>
                ))}
              </div>
            </div>
            <ul className="day-list">
              <li>
                <span className="day-emoji">🎂</span>
                <span className="day-name">{name} 생일</span>
                <span className="muted">{bday ? `${Number(bday.slice(5, 7))}월 ${Number(bday.slice(8, 10))}일` : '‘나’ 탭에서 생일을 넣어 주세요'}</span>
              </li>
              {FIXED_DAYS.map((d) => (
                <li key={d.id}>
                  <span className="day-emoji">{d.emoji}</span>
                  <span className="day-name">{d.name}</span>
                  <span className="muted">
                    {Number(d.md.slice(0, 2))}월 {Number(d.md.slice(3))}일
                  </span>
                </li>
              ))}
              {st.customDays.map((d) => (
                <li key={d.id}>
                  <span className="day-emoji">{d.emoji}</span>
                  <span className="day-name">{d.name}</span>
                  <span className="muted">
                    {Number(d.md.slice(0, 2))}월 {Number(d.md.slice(3))}일
                  </span>
                  <button type="button" className="icon-btn tiny" aria-label="지우기" onClick={() => update((s) => void (s.settings.customDays = s.settings.customDays.filter((x) => x.id !== d.id)))}>
                    🗑️
                  </button>
                </li>
              ))}
            </ul>
            <div className="add-day">
              <select value={day.emoji} onChange={(e) => setDay({ ...day, emoji: e.target.value })} aria-label="그림">
                {DAY_EMOJI.map((e) => (
                  <option key={e}>{e}</option>
                ))}
              </select>
              <select value={day.m} onChange={(e) => setDay({ ...day, m: e.target.value })} aria-label="월">
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={String(i + 1)}>
                    {i + 1}월
                  </option>
                ))}
              </select>
              <select value={day.d} onChange={(e) => setDay({ ...day, d: e.target.value })} aria-label="일">
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i} value={String(i + 1)}>
                    {i + 1}일
                  </option>
                ))}
              </select>
              <input value={day.name} onChange={(e) => setDay({ ...day, name: e.target.value })} placeholder="예: 입학식, 동생 생일" />
              <button type="button" className="btn" onClick={addDay} disabled={!day.name.trim()}>
                ➕ 추가
              </button>
            </div>
            <p className="muted small">설날·추석처럼 해마다 날짜가 바뀌는 날은 그해 날짜로 넣어 주세요.</p>
          </>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">🧚 같이 축하해 줄 친구 사진</h3>
        <p className="muted">
          {name}가 좋아하는 인형이나 장난감, 스티커 사진을 넣으면 선물을 뽑을 때 반짝이 친구들과 함께 나와서 축하해 줘요. (최대 6장)
        </p>
        <div className="cheer-thumbs">
          {st.cheerImages.map((id) => (
            <CheerThumb
              key={id}
              id={id}
              onRemove={() => {
                deleteImage(id);
                update((s) => void (s.settings.cheerImages = s.settings.cheerImages.filter((x) => x !== id)));
              }}
            />
          ))}
          {st.cheerImages.length < 6 && (
            <button type="button" className="cheer-add" onClick={() => fileRef.current.click()}>
              ➕
              <small>사진 넣기</small>
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={addCheer} />
        </div>
      </div>
    </div>
  );
}
