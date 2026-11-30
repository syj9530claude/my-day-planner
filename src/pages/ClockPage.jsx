import { useMemo, useState } from 'react';
import { useApp, useNow } from '../lib/state';
import { DAYS, dateKey, dayKeyOf, durText, duration, kidTime, sortItems, isNow, nowMinutes, thisWeek } from '../lib/time';
import { speak } from '../lib/sound';
import CircleClock from '../components/CircleClock';

const REL = { '-2': '그저께', '-1': '어제', 0: '오늘', 1: '내일', 2: '모레' };

export default function ClockPage() {
  const { state } = useApp();
  const now = useNow();
  const today = dayKeyOf(now);
  const [day, setDay] = useState(today);
  const [picked, setPicked] = useState(null);
  const items = useMemo(() => sortItems(state.schedule[day]), [state.schedule, day]);
  const isToday = day === today;
  // 이번 주(월~일) 실제 날짜
  const week = thisWeek(now);
  const date = week[DAYS.findIndex((d) => d.key === day)];
  const diff = Math.round((date - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  const dateLabel = `${date.getMonth() + 1}월 ${date.getDate()}일 ${DAYS.find((d) => d.key === day).full}`;
  const done = useMemo(() => new Set(Object.keys(state.checks[dateKey(date)] || {})), [state.checks, date]);
  const current = isToday ? items.find((it) => isNow(it, nowMinutes(now))) : null;
  const show = picked && items.some((x) => x.id === picked.id) ? picked : current;

  return (
    <div className="page clock-page">
      <div className="clock-date">
        <span className="cd-cal" aria-hidden="true">
          <small>{date.getMonth() + 1}월</small>
          <b>{date.getDate()}</b>
        </span>
        <div>
          <h1>{dateLabel}</h1>
          <span className={`cd-rel ${diff === 0 ? 'today' : ''}`}>{REL[diff] || (diff < 0 ? `${-diff}일 전` : `${diff}일 뒤`)}</span>
        </div>
        <button type="button" className="icon-btn speak" aria-label="날짜 읽어 주기" onClick={() => speak(`${REL[diff] || ''} ${dateLabel}이에요.`)}>
          🔊
        </button>
      </div>

      <div className="day-tabs">
        {DAYS.map((d, i) => (
          <button
            key={d.key}
            type="button"
            className={`day-tab ${d.key === day ? 'on' : ''} ${d.key === 'sat' ? 'sat' : ''} ${d.key === 'sun' ? 'sun' : ''} ${d.key === today ? 'is-today' : ''}`}
            onClick={() => {
              setDay(d.key);
              setPicked(null);
            }}
          >
            {d.label}
            <small>
              {week[i].getMonth() + 1}/{week[i].getDate()}
            </small>
            {d.key === today && <span className="today-dot">오늘</span>}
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
              <div className={`pick-label ${show === current && !picked ? 'now' : 'picked'}`}>{show === current && !picked ? '🕐 지금은' : '👆 누른 시간에는'}</div>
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
