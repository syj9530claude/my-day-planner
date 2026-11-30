import { useMemo, useState } from 'react';
import { useApp, useNow } from '../lib/state';
import { DAYS, dateKey, dayKeyOf, dayInfo, isNow, kidTime, minutesLeft, duration, nowMinutes, sortItems, thisWeek, toMin, durText } from '../lib/time';
import { TIERS } from '../data/presets';
import { sfx, speak } from '../lib/sound';
import { useImage } from '../lib/image';
import { snapItems, streak } from '../lib/records';
import { KIND_LABEL, drawOptions, kidName } from '../lib/special';
import { allDdays, dLabel } from '../lib/dday';
import CircleClock from '../components/CircleClock';
import Gacha from '../components/Gacha';
import Diary from '../components/Diary';

const PRAISE = ['참 잘했어요!', '최고야!', '멋져요!', '대단해요!', '훌륭해요!', '짝짝짝!'];

function greeting(h) {
  if (h < 5) return '🌙 깊은 밤이에요';
  if (h < 11) return '🌞 좋은 아침';
  if (h < 17) return '🌤️ 즐거운 오후';
  if (h < 21) return '🌆 포근한 저녁';
  return '🌙 이제 꿈나라 갈 시간';
}

export default function Today({ goParent, goRecords }) {
  const { state, update } = useApp();
  const now = useNow(15000);
  const [stamp, setStamp] = useState(null);
  const [gacha, setGacha] = useState(false);
  const photo = useImage(state.profile.photo);

  const dk = dateKey(now);
  const day = dayKeyOf(now);
  const items = useMemo(() => sortItems(state.schedule[day]), [state.schedule, day]);
  const checks = state.checks[dk] || {};
  const nm = nowMinutes(now);
  // 지금 하는 일이 여러 개면, 먼저 끝나는 일(보통 짧은 일)을 크게 보여 주고 나머지는 '같이 하는 일'로
  const currents = items
    .filter((it) => isNow(it, nm))
    .sort((a, b) => minutesLeft(a, nm) - minutesLeft(b, nm) || toMin(b.start) - toMin(a.start));
  const current = currents[0];
  const together = currents.slice(1);
  const upcoming = items.filter((it) => toMin(it.start) > nm && !currents.some((c) => c.id === it.id));
  const next = upcoming[0];
  const doneIds = useMemo(() => new Set(Object.keys(checks)), [checks]);
  const total = items.length;
  const doneCount = items.filter((it) => checks[it.id]).length;
  const need = Math.ceil((total * state.settings.drawRule) / 100);
  const drawn = state.history.find((h) => h.id === state.draws[dk]);
  const canDraw = total > 0 && doneCount >= need && !drawn;
  const name = kidName(state.profile);
  const opts = drawOptions(state, dk, now, total, doneCount);
  const todayGifts = state.history.filter((h) => h.date === dk);
  // 30일 안에 오는 가장 가까운 기다리는 날
  const soonDday = allDdays(state, now).find((d) => d.n >= 0 && d.n <= 30);
  const week = thisWeek(now);
  const streakDays = useMemo(() => streak(state, now), [state, now]);

  const toggle = (it) => {
    const willBeDone = !checks[it.id];
    update((s) => {
      const c = s.checks[dk] || (s.checks[dk] = {});
      if (c[it.id]) delete c[it.id];
      else c[it.id] = Date.now();
      s.dayItems[dk] = snapItems(items); // 오늘 계획을 기록용으로 남김
    });
    if (willBeDone) {
      const msg = PRAISE[Math.floor(Math.random() * PRAISE.length)];
      setStamp({ id: it.id, msg, key: Date.now() });
      sfx.ding();
      speak(`${it.title}, ${msg}`);
      setTimeout(() => setStamp((s) => (s?.id === it.id ? null : s)), 1600);
      if (doneCount + 1 === need && !drawn) setTimeout(() => speak('선물 뽑기를 할 수 있어요!'), 1500);
    } else {
      sfx.undo();
    }
  };

  const left = current ? minutesLeft(current, nm) : 0;
  const progress = current ? Math.min(100, ((duration(current) - left) / duration(current)) * 100) : 0;

  const specialBanner = opts.specials.length > 0 && (
    <div className="special-banner">
      <span className="sb-emoji">{opts.specials.map((s) => s.emoji).join('')}</span>
      <div>
        <b>
          오늘은 {opts.specials.map((s) => s.name).join(' · ')}! 축하해요!
        </b>
        <small>{opts.specialLeft > 0 ? `할 일을 다 안 해도 특별 선물을 ${opts.specialLeft}번 더 뽑을 수 있어요 🎁` : '특별 선물을 다 뽑았어요 💝'}</small>
      </div>
    </div>
  );

  const gachaLayer = gacha && <Gacha option={gacha} onClose={() => setGacha(null)} />;

  if (!total) {
    return (
      <div className="page today">
        {specialBanner}
        {opts.next && (
          <div className="card reward-bar">
            <div className="reward-text">
              <b>🎁</b>
              <span>뽑을 수 있는 선물이 있어요!</span>
            </div>
            <div className="draw-side">
              <button type="button" className="btn huge gift-btn pulse" onClick={() => setGacha(opts.next)}>
                {opts.next.kind === 'chance' ? '🎟️ 찬스로 뽑기' : `${opts.next.special?.emoji || '🎁'} 특별 선물 뽑기`}
              </button>
            </div>
          </div>
        )}
        {gachaLayer}
        <div className="card empty hero-empty">
          <div className="big-emoji">🗓️</div>
          <h2>오늘({dayInfo(day).full}) 계획이 아직 없어요</h2>
          <p>엄마 아빠랑 같이 계획을 짜 볼까요?</p>
          <button type="button" className="btn big" onClick={goParent}>
            🔒 엄마 아빠 방으로 가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page today">
      <header className="today-head">
        <div className="avatar md">{photo ? <img src={photo} alt="" /> : <span>🧒</span>}</div>
        <div>
          <div className="today-greet">
            {greeting(now.getHours())}, {name}!
          </div>
          <h1>
            {now.getMonth() + 1}월 {now.getDate()}일 {dayInfo(day).full}
          </h1>
          {soonDday && (
            <button type="button" className="today-dday" onClick={() => speak(soonDday.n > 0 ? `${soonDday.title}까지 ${soonDday.n}밤 남았어요.` : `오늘이 바로 ${soonDday.title} 날이에요!`)}>
              {soonDday.emoji} {soonDday.n > 0 ? `${soonDday.title}까지 ${dLabel(soonDday.n)}` : `오늘은 ${soonDday.title}! 🎉`}
            </button>
          )}
        </div>
        <div className="today-clock">{kidTime(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`)}</div>
      </header>
      {specialBanner}

      <div className="today-top">
        <section className="now-card card" style={{ '--c': current?.color || '#f3f0f7' }}>
          {current ? (
            <>
              <div className="now-label">지금 할 일</div>
              <div className="now-main">
                <div className="now-emoji">{current.emoji}</div>
                <div>
                  <h2>{current.title}</h2>
                  <div className="now-time">
                    {kidTime(current.start)} ~ {kidTime(current.end)}
                  </div>
                </div>
              </div>
              <div className="now-bar" aria-label={`${left}분 남았어요`}>
                <span style={{ width: `${progress}%` }} />
                <b>⏳ {durText(left)} 남았어요</b>
              </div>
              <div className="now-actions">
                <button
                  type="button"
                  className="btn ghost big"
                  onClick={() =>
                    speak(`지금은 ${current.title} 시간이에요. ${durText(left)} 남았어요.${together.length ? ` ${together.map((t) => t.title).join(', ')}도 같이 해요.` : ''}`)
                  }
                >
                  🔊 읽어 줘
                </button>
                <button type="button" className={`btn big ${checks[current.id] ? 'done' : ''}`} onClick={() => toggle(current)}>
                  {checks[current.id] ? '✅ 했어요!' : '👍 다 했어요!'}
                </button>
              </div>
              {together.length > 0 && (
                <div className="together">
                  <span className="together-label">🔀 같이 하는 일</span>
                  {together.map((it) => (
                    <button key={it.id} type="button" className={`together-item ${checks[it.id] ? 'done' : ''}`} style={{ '--c': it.color }} onClick={() => toggle(it)}>
                      <span className="ti-emoji">{it.emoji}</span>
                      <span className="ti-title">{it.title}</span>
                      <small>~ {kidTime(it.end)}</small>
                      <b>{checks[it.id] ? '✅' : '👍'}</b>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="empty">
              <div className="big-emoji">🌈</div>
              <h2>지금은 자유 시간!</h2>
            </div>
          )}
          {next && (
            <div className="next-row">
              <span>다음은</span>
              <b>
                {next.emoji} {next.title}
              </b>
              <span className="muted">{kidTime(next.start)}</span>
            </div>
          )}
        </section>

        <section className="today-clock-card card">
          <CircleClock items={items} now={now} doneIds={doneIds} />
        </section>
      </div>

      <section className="card reward-bar">
        <div className="stars" aria-label={`${total}개 중 ${doneCount}개 했어요`}>
          {items.map((it) => (
            <span key={it.id} className={checks[it.id] ? 'on' : ''}>
              {checks[it.id] ? '⭐' : '☆'}
            </span>
          ))}
        </div>
        <div className="reward-text">
          <b>
            {doneCount} / {total}
          </b>
          {drawn ? (
            <span>오늘 선물은 뽑았어요!</span>
          ) : canDraw ? (
            <span>선물 뽑기를 할 수 있어요!</span>
          ) : (
            <span>{need - doneCount}개 더 하면 선물 뽑기! 🎁</span>
          )}
        </div>
        <div className="draw-side">
          {(opts.specialLeft > 0 || opts.chances.length > 0) && (
            <div className="tickets">
              {opts.specialLeft > 0 && (
                <span className="ticket-chip special">
                  {opts.specials[0].emoji} 특별 뽑기 ×{opts.specialLeft}
                </span>
              )}
              {opts.chances.length > 0 && <span className="ticket-chip">🎟️ 찬스 ×{opts.chances.length}</span>}
            </div>
          )}
          <button type="button" className={`btn huge gift-btn ${opts.next ? 'pulse' : ''}`} disabled={!opts.next} onClick={() => setGacha(opts.next)}>
            {opts.next?.kind === 'special' ? `${opts.next.special.emoji} 특별 선물 뽑기` : opts.next?.kind === 'chance' ? '🎟️ 찬스로 뽑기' : '🎁 선물 뽑기'}
          </button>
        </div>
        {todayGifts.length > 0 && (
          <div className="today-gifts">
            {todayGifts.map((g) => (
              <div key={g.id} className={`today-gift tier-${g.tier}`}>
                <span>{g.emoji}</span>
                <div>
                  <small>
                    {TIERS.find((t) => t.key === g.tier)?.label}
                    {g.kind && g.kind !== 'daily' ? ` · ${KIND_LABEL[g.kind].text}` : ''}
                  </small>
                  <b>{g.title}</b>
                  <small>{g.given ? '🎉 받았어요!' : '💌 엄마 아빠한테 보여 주세요'}</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="task-list">
        {items.map((it) => {
          const done = !!checks[it.id];
          const active = currents.some((c) => c.id === it.id);
          const past = !active && toMin(it.start) < nm && !done;
          return (
            <button key={it.id} type="button" className={`task ${done ? 'done' : ''} ${active ? 'active' : ''} ${past ? 'past' : ''}`} style={{ '--c': it.color }} onClick={() => toggle(it)}>
              <span className="task-time">{kidTime(it.start)}</span>
              <span className="task-emoji">{it.emoji}</span>
              <span className="task-title">{it.title}</span>
              <span className="task-check">{done ? '💮' : '⭕'}</span>
              {stamp?.id === it.id && (
                <span key={stamp.key} className="stamp">
                  {stamp.msg}
                </span>
              )}
            </button>
          );
        })}
      </section>

      <Diary dk={dk} items={items} />

      <section className="card week-strip">
        <div className="week-head">
          <h3 className="card-title">🗓️ 이번 주 도장판</h3>
          {streakDays > 1 && <span className="badge">🔥 {streakDays}일 연속 성공!</span>}
          <button type="button" className="btn small ghost" onClick={goRecords}>
            📅 달력으로 보기
          </button>
        </div>
        <div className="week">
          {week.map((d, i) => {
            const k = dateKey(d);
            const dItems = state.schedule[DAYS[i].key];
            const c = state.checks[k] || {};
            const n = dItems.filter((x) => c[x.id]).length;
            const pct = dItems.length ? n / dItems.length : 0;
            const isToday = k === dk;
            const gift = state.history.find((h) => h.id === state.draws[k]);
            return (
              <div key={k} className={`week-day ${isToday ? 'today' : ''}`}>
                <span className="wd">{DAYS[i].label}</span>
                <span className="wring" style={{ '--p': `${pct * 360}deg` }}>
                  <span>{gift ? gift.emoji : pct >= 1 ? '⭐' : n || ''}</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {gachaLayer}
    </div>
  );
}
