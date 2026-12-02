import { useMemo, useState } from 'react';
import { useApp } from '../lib/state';
import { dateKey, kidTime } from '../lib/time';
import { MOODS, dayRecord, monthStats, moodOf, startOfDay, streak } from '../lib/records';
import { TIERS } from '../data/presets';
import Diary from '../components/Diary';
import { KIND_LABEL } from '../lib/special';
import { daySummary } from '../lib/summary';
import { speak } from '../lib/sound';
import { mathOfDay } from '../lib/math';

/** 📝 하루 요약·총평 — 체크·기분·일기를 바탕으로 앱이 만든 문장 */
function DaySummaryCard({ date }) {
  const { state } = useApp();
  const sm = daySummary(state, date);
  const label = `${date.getMonth() + 1}월 ${date.getDate()}일`;
  if (sm.empty) {
    return (
      <div className="card summary-card empty-sum">
        <h3 className="card-title">📝 {label} 하루 요약</h3>
        <p className="muted">{sm.empty}</p>
      </div>
    );
  }
  return (
    <div className="card summary-card">
      <div className="sum-head">
        <h3 className="card-title">📝 {label} 하루 요약</h3>
        <button type="button" className="icon-btn speak" aria-label="총평 읽어 주기" onClick={() => speak(`${sm.badge.text}. ${sm.review} ${sm.cheer}`)}>
          🔊
        </button>
      </div>
      <div className="sum-badge">
        <span>{sm.badge.icon}</span>
        <b>{sm.badge.text}</b>
      </div>
      <ul className="sum-lines">
        {sm.lines.map((l, i) => (
          <li key={i}>
            <span>{l.icon}</span>
            {l.text}
          </li>
        ))}
      </ul>
      <div className="sum-review">
        <h4>💌 총평</h4>
        <p>{sm.review}</p>
      </div>
      <div className="sum-cheer">{sm.cheer}</div>
    </div>
  );
}

const WEEK = ['월', '화', '수', '목', '금', '토', '일'];

function DayDetail({ date }) {
  const { state } = useApp();
  const r = dayRecord(state, date);
  const today = startOfDay(new Date());
  const future = startOfDay(date) > today;
  const label = `${date.getMonth() + 1}월 ${date.getDate()}일 ${'일월화수목금토'[date.getDay()]}요일`;
  const mood = moodOf(r.diary?.mood);
  const math = mathOfDay(state.mathLog, r.key);

  return (
    <div className="day-detail">
      <div className="card day-summary">
        <div>
          <div className="muted">{future ? '앞으로의 계획' : r.key === dateKey(today) ? '오늘' : '그날의 기록'}</div>
          <h2>
            {label} {mood && <span title={mood.label}>{mood.emoji}</span>}
          </h2>
        </div>
        {!future && r.total > 0 && (
          <div className="big-ring" style={{ '--p': `${r.pct * 360}deg` }}>
            <span>
              <b>{Math.round(r.pct * 100)}</b>%
            </span>
          </div>
        )}
      </div>

      {r.gifts.map((g) => (
        <div key={g.id} className="card gift-line">
          <span className="gift-emoji">{g.emoji}</span>
          <div>
            <small>
              {TIERS.find((t) => t.key === g.tier)?.label} · {KIND_LABEL[g.kind || 'daily'].text}
              {g.note ? ` (${g.note})` : ''}
            </small>
            <b>{g.title}</b>
          </div>
          <span className="muted">{g.given ? '🎉 받았어요' : '💌 아직 안 받았어요'}</span>
        </div>
      ))}

      <div className="card">
        <h3 className="card-title">
          {future ? '🗓️ 할 일' : `✅ 한 일 ${r.done} / ${r.total}`}
        </h3>
        {r.items.length ? (
          <ul className="done-list">
            {r.items.map((it) => (
              <li key={it.id} className={r.checks[it.id] ? 'ok' : ''}>
                <span className="dl-check">{future ? '·' : r.checks[it.id] ? '💮' : '⬜'}</span>
                <span className="dl-emoji" style={{ background: it.color }}>
                  {it.emoji}
                </span>
                <span className="dl-title">{it.title}</span>
                <span className="muted">{kidTime(it.start)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">계획이 없는 날이에요.</p>
        )}
      </div>

      {math && (
        <div className="card gift-line">
          <span className="gift-emoji">🧮</span>
          <div>
            <small>수학 학습지 {math.sheets}장</small>
            <b>
              {math.total}문제를 풀고 {math.first}문제를 한 번에 맞혔어요
            </b>
          </div>
        </div>
      )}

      {!future && (
        <Diary
          key={r.key}
          dk={r.key}
          items={r.items}
          title={r.key === dateKey(today) ? '📔 오늘의 일기' : '📔 그날의 일기'}
          moodQ={r.key === dateKey(today) ? '오늘 기분은?' : '그날 기분은?'}
        />
      )}
    </div>
  );
}

export default function Records() {
  const { state } = useApp();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [sel, setSel] = useState(() => startOfDay(now));
  const stats = useMemo(() => monthStats(state, ym.y, ym.m), [state, ym]);
  const streakDays = useMemo(() => streak(state), [state]);
  const today = startOfDay(now);

  const cells = useMemo(() => {
    const first = new Date(ym.y, ym.m, 1);
    const lead = (first.getDay() + 6) % 7;
    const last = new Date(ym.y, ym.m + 1, 0).getDate();
    const out = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= last; d += 1) out.push(new Date(ym.y, ym.m, d));
    return out;
  }, [ym]);

  const move = (n) =>
    setYm(({ y, m }) => {
      const d = new Date(y, m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const moodTotal = Object.values(stats.moods).reduce((a, b) => a + b, 0);

  return (
    <div className="page records">
      <div className="page-head">
        <h1 className="page-title">📅 나의 기록</h1>
        {streakDays > 0 && <span className="badge big">🔥 {streakDays}일 연속 잘했어요!</span>}
      </div>

      <div className="stat-tiles">
        <div className="tile">
          <span>📈</span>
          <b>{Math.round(stats.avg * 100)}%</b>
          <small>이번 달 평균</small>
        </div>
        <div className="tile">
          <span>⭐</span>
          <b>{stats.perfect}일</b>
          <small>모두 한 날</small>
        </div>
        <div className="tile">
          <span>📔</span>
          <b>{stats.diaryDays}일</b>
          <small>일기 쓴 날</small>
        </div>
        <div className="tile">
          <span>🎁</span>
          <b>{stats.gifts}개</b>
          <small>뽑은 선물</small>
        </div>
      </div>

      <div className="records-body">
        <div className="records-left">
        <div className="card calendar">
          <div className="cal-head">
            <button type="button" className="icon-btn" onClick={() => move(-1)} aria-label="지난 달">
              ‹
            </button>
            <h2>
              {ym.y}년 {ym.m + 1}월
            </h2>
            <button type="button" className="icon-btn" onClick={() => move(1)} aria-label="다음 달">
              ›
            </button>
          </div>
          <div className="cal-grid">
            {WEEK.map((w, i) => (
              <div key={w} className={`cal-w ${i === 5 ? 'sat' : ''} ${i === 6 ? 'sun' : ''}`}>
                {w}
              </div>
            ))}
            {cells.map((d, i) => {
              if (!d) return <div key={`b${i}`} />;
              const r = dayRecord(state, d);
              const past = d <= today;
              const isSel = +d === +sel;
              const isToday = +d === +today;
              const mood = moodOf(r.diary?.mood);
              return (
                <button
                  key={r.key}
                  type="button"
                  className={`cal-day ${isSel ? 'sel' : ''} ${isToday ? 'today' : ''} ${past && r.hasData ? 'has' : ''}`}
                  style={{ '--p': `${past && r.hasData ? r.pct * 360 : 0}deg` }}
                  onClick={() => setSel(d)}
                >
                  <span className="cd-num">{d.getDate()}</span>
                  <span className="cd-mark">{r.gift ? r.gift.emoji : past && r.hasData && r.pct >= 1 ? '⭐' : mood ? mood.emoji : ''}</span>
                </button>
              );
            })}
          </div>
          <p className="muted cal-help">동그라미가 꽉 찰수록 많이 한 날이에요. 날짜를 눌러 보세요!</p>
        </div>
        <DaySummaryCard date={sel} />
        </div>

        <DayDetail date={sel} />
      </div>

      <div className="stats-row">
        <div className="card">
          <h3 className="card-title">🏅 제일 잘 지킨 일</h3>
          {stats.top.length ? (
            <ol className="rank">
              {stats.top.map(([name, n], i) => (
                <li key={name}>
                  <span className="medal">{['🥇', '🥈', '🥉'][i]}</span>
                  <span className="rank-name">{name}</span>
                  <b>{n}번</b>
                </li>
              ))}
            </ol>
          ) : (
            <p className="muted">할 일을 체크하면 여기에 나와요.</p>
          )}
          {stats.missed.length > 0 && (
            <>
              <h3 className="card-title">💪 조금 더 힘내 볼까요?</h3>
              <ul className="rank">
                {stats.missed.map(([name, n]) => (
                  <li key={name}>
                    <span className="medal">🌱</span>
                    <span className="rank-name">{name}</span>
                    <small className="muted">{n}번 놓쳤어요</small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="card">
          <h3 className="card-title">😊 이번 달 기분</h3>
          {moodTotal ? (
            <div className="mood-bars">
              {MOODS.map((m) => {
                const n = stats.moods[m.key] || 0;
                return (
                  <div key={m.key} className="mood-bar">
                    <span>{m.emoji}</span>
                    <div className="bar">
                      <i style={{ width: `${(n / moodTotal) * 100}%` }} />
                    </div>
                    <b>{n}</b>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="muted">일기에 기분을 고르면 여기에 모여요.</p>
          )}
        </div>

        <div className="card">
          <h3 className="card-title">📊 날마다 얼마나 했을까?</h3>
          {stats.days.length ? (
            <div className="day-bars" role="img" aria-label="날짜별 완료 비율">
              {stats.days.map((r) => (
                <button key={r.key} type="button" className="day-bar" onClick={() => setSel(startOfDay(r.date))} title={`${r.date.getDate()}일 ${Math.round(r.pct * 100)}%`}>
                  <i style={{ height: `${Math.max(4, r.pct * 100)}%` }} className={r.pct >= stats.rule ? 'ok' : ''} />
                  <small>{r.date.getDate()}</small>
                </button>
              ))}
            </div>
          ) : (
            <p className="muted">아직 이번 달 기록이 없어요.</p>
          )}
        </div>
      </div>
    </div>
  );
}
