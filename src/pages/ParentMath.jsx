import { useApp } from '../lib/state';
import { STAGES, mathOfDay, pid, textOf, titleOf, unitStats } from '../lib/math';
import { dateKey, thisWeek } from '../lib/time';

/** 엄마 아빠 방: 수학을 얼마나 풀었고 무엇을 어려워하는지 */
export default function ParentMath() {
  const { state, update } = useApp();
  const { mathLog: log, mathMiss: miss } = state;
  const week = thisWeek()
    .map((d) => mathOfDay(log, dateKey(d)))
    .filter(Boolean);
  const total = week.reduce((s, d) => s + d.total, 0);
  const first = week.reduce((s, d) => s + d.first, 0);
  const stats = unitStats(log).filter((x) => x.solved);
  const weak = stats.filter((x) => x.rate < 0.7).sort((a, b) => a.rate - b.rate)[0];

  return (
    <div className="parent-section">
      <div className="card">
        <h3 className="card-title">🧮 이번 주 수학</h3>
        {total ? (
          <p>
            {week.length}일 동안 <b>{total}문제</b>를 풀고, <b>{Math.round((first / total) * 100)}%</b>를 한 번에 맞혔어요.
          </p>
        ) : (
          <p className="muted">이번 주에는 아직 푼 학습지가 없어요.</p>
        )}
        {weak && (
          <p className="info-note">
            ‘{weak.unit.title}’ 단원을 어려워하고 있어요. 🧮 수학 탭에서 그 단원의 <b>비법 배우기</b>를 같이 넘겨 보세요. 비법: {weak.unit.tip}
          </p>
        )}
        {log.length > 0 && (
          <p className="muted">
            가장 최근: {log.at(-1).date.slice(5).replace('-', '/')} {titleOf(log.at(-1).u)} {log.at(-1).total}문제 중 {log.at(-1).first}문제 (비법을 본 문제 {log.at(-1).tips}개)
          </p>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">🪜 어디서부터 할까요?</h3>
        <p className="muted">고른 단계부터 보여 줘요. 더 쉬운 단계는 접어 두고, 필요할 때 펼쳐 볼 수 있어요.</p>
        <div className="choice">
          {STAGES.map((st) => (
            <button key={st.key} type="button" className={`choice-btn ${state.settings.mathFrom === st.key ? 'on' : ''}`} aria-pressed={state.settings.mathFrom === st.key} onClick={() => update((s) => void (s.settings.mathFrom = st.key))}>
              {st.icon} {st.title}
            </button>
          ))}
        </div>
      </div>

      {stats.length > 0 && (
        <div className="card">
          <h3 className="card-title">📊 단원별로 한 번에 맞힌 비율</h3>
          <p className="muted">최근에 푼 다섯 장을 기준으로 계산해요.</p>
          <ul className="pm-bars">
            {stats.map(({ unit, solved, rate }) => (
              <li key={unit.id}>
                <b>
                  {unit.emoji} {unit.title}
                </b>
                <div className="pm-bar">
                  <i className={rate < 0.6 ? 'low' : rate < 0.85 ? 'mid' : ''} style={{ width: `${rate * 100}%` }} />
                </div>
                <small>
                  {Math.round(rate * 100)}% · 모두 {solved}문제
                </small>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <h3 className="card-title">🔁 헷갈린 문제</h3>
        <p className="muted">처음에 틀린 문제예요. 나중에 한 번에 맞히면 저절로 사라져요.</p>
        {miss.length ? (
          <>
            <div className="pm-miss">
              {miss.map((m) => (
                <span key={pid(m)}>{textOf(m)}</span>
              ))}
            </div>
            <button type="button" className="btn small ghost" onClick={() => window.confirm('헷갈린 문제 목록을 비울까요?') && update((s) => void (s.mathMiss = []))}>
              목록 비우기
            </button>
          </>
        ) : (
          <p>지금은 없어요. 👏</p>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">💬 이렇게 도와주세요</h3>
        <ul className="steps">
          <li>손가락으로 세도 괜찮아요. 충분히 세어 본 뒤에 저절로 외워져요.</li>
          <li>빨리 푸는 것보다 “어떻게 풀었어?” 하고 방법을 말해 보게 하면 좋아요.</li>
          <li>하루 5~10문제씩 짧게, 자주 하는 편이 한 번에 많이 하는 것보다 좋아요.</li>
          <li>‘몇십을 넘는 더하기(27 + 5)’가 편해진 뒤에 ‘두 자리 더하기 도전(27 + 35)’으로 넘어가면 훨씬 쉬워요.</li>
          <li>구구단은 외우기 전에 ‘몇씩 몇 묶음’과 ‘뛰어 세기’로 뜻을 먼저 알게 해 주세요.</li>
        </ul>
      </div>
    </div>
  );
}
