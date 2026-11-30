import { useMemo, useState } from 'react';
import { useApp, useNow } from '../lib/state';
import { DAYS, dateKey, dayKeyOf, durText, duration, kidTime, sortItems, isNow, nowMinutes } from '../lib/time';
import { speak } from '../lib/sound';
import CircleClock from '../components/CircleClock';

export default function ClockPage() {
  const { state } = useApp();
  const now = useNow();
  const today = dayKeyOf(now);
  const [day, setDay] = useState(today);
  const [picked, setPicked] = useState(null);
  const items = useMemo(() => sortItems(state.schedule[day]), [state.schedule, day]);
  const isToday = day === today;
  const done = useMemo(() => new Set(Object.keys((isToday && state.checks[dateKey(now)]) || {})), [state.checks, isToday, now]);
  const current = isToday ? items.find((it) => isNow(it, nowMinutes(now))) : null;
  const show = picked && items.some((x) => x.id === picked.id) ? picked : current;

  return (
    <div className="page clock-page">
      <div className="day-tabs">
        {DAYS.map((d) => (
          <button
            key={d.key}
            type="button"
            className={`day-tab ${d.key === day ? 'on' : ''} ${d.key === 'sat' ? 'sat' : ''} ${d.key === 'sun' ? 'sun' : ''}`}
            onClick={() => {
              setDay(d.key);
              setPicked(null);
            }}
          >
            {d.label}
            {d.key === today && <small>오늘</small>}
          </button>
        ))}
      </div>

      <div className="clock-layout">
        <div className="clock-big">
          <CircleClock items={items} now={now} showHand={isToday} onSelect={setPicked} selectedId={picked?.id} doneIds={done} />
        </div>

        <aside className="clock-side">
          {show ? (
            <div className="card pick-card" style={{ '--c': show.color }}>
              <div className="pick-label">{show === current && !picked ? '지금은' : '이 시간에는'}</div>
              <div className="pick-emoji">{show.emoji}</div>
              <h2>{show.title}</h2>
              <p>
                {kidTime(show.start)} ~ {kidTime(show.end)}
                <br />
                <small>{durText(duration(show))} 동안</small>
              </p>
              <button type="button" className="btn ghost" onClick={() => speak(`${kidTime(show.start)}부터 ${kidTime(show.end)}까지 ${show.title} 시간이에요.`)}>
                🔊 읽어 줘
              </button>
            </div>
          ) : (
            <div className="card empty">
              <div className="big-emoji">👆</div>
              <p>{items.length ? '동그라미 조각을 눌러 보세요!' : '이 요일은 아직 계획이 없어요.'}</p>
            </div>
          )}

          <ul className="legend">
            {items.map((it) => (
              <li key={it.id}>
                <button type="button" className={picked?.id === it.id ? 'on' : ''} onClick={() => setPicked(it)}>
                  <i style={{ background: it.color }} />
                  <span>{it.emoji}</span>
                  {it.title}
                  {done.has(it.id) && ' ✅'}
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
