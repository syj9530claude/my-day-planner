import { useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { answerOf, makeSet, tipsOf, unitOf } from '../lib/math';
import { printArea, setPrintPage } from '../lib/image';
import { Pic, Question } from './MathArt';
import Modal from './Modal';

/** 한 장에 들어가는 문제 수: 그림이 큰 단원은 조금만 */
const PER_PAGE = { count: 6, split: 12, seq: 12, skip: 12, mulpic: 8 };
const perPage = (u) => PER_PAGE[u] || 20;

/** 종이 학습지 한 장 (날짜와 이름은 아이가 직접 써 보게 비워 둔다) */
function Sheet({ unit, list, no }) {
  const tip = tipsOf(unit.ex)[0];
  return (
    <section className="ws">
      <header>
        <h1>
          {unit.emoji} {unit.title} {no > 0 && <small>{no}</small>}
        </h1>
        <p>
          날짜 <u /> 이름 <u className="long" />
        </p>
      </header>
      <div className="ws-tip">
        <b>💡 {unit.tip}</b>
        <div>
          {tip.steps.slice(-3).map((s, i) => (
            <figure key={i}>
              <Pic pic={s.pic} />
              <figcaption>{s.say}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <ol className={`ws-list k-${list[0].k}`}>
        {list.map((p, i) => (
          <li key={i}>
            <i>{i + 1}</i>
            <Question p={p} />
          </li>
        ))}
      </ol>
      <footer>참 잘했어요! ☆ ☆ ☆</footer>
    </section>
  );
}

function Answers({ unit, pages }) {
  return (
    <section className="ws answers">
      <header>
        <h1>
          {unit.emoji} {unit.title} <small>정답 (엄마 아빠용)</small>
        </h1>
      </header>
      {pages.map((list, n) => (
        <div key={n}>
          {pages.length > 1 && <h2>{n + 1}번째 장</h2>}
          <ol>
            {list.map((p, i) => (
              <li key={i}>
                <i>{i + 1})</i>
                {answerOf(p)}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}

function printSheets(unit, count, withAnswers) {
  const pages = Array.from({ length: count }, () => makeSet(unit.id, perPage(unit.id)));
  const box = document.createElement('div');
  printArea('sheets').appendChild(box);
  setPrintPage(false, '12mm');
  flushSync(() =>
    createRoot(box).render(
      <>
        {pages.map((list, i) => (
          <Sheet key={i} unit={unit} list={list} no={count > 1 ? i + 1 : 0} />
        ))}
        {withAnswers && <Answers unit={unit} pages={pages} />}
      </>,
    ),
  );
  setTimeout(() => window.print(), 80);
}

export default function MathPrint({ u, onClose }) {
  const unit = unitOf(u);
  const [count, setCount] = useState(1);
  const [answers, setAnswers] = useState(true);
  return (
    <Modal title="🖨️ 종이로 풀기" onClose={onClose}>
      <p className="muted">
        ‘{unit.title}’ 문제를 A4 종이에 인쇄해요. 한 장에 {perPage(u)}문제이고, 인쇄할 때마다 새 문제가 나와요.
      </p>
      <div className="field">
        <span>몇 장 뽑을까요?</span>
        <div className="choice">
          {[1, 2, 3, 5].map((n) => (
            <button key={n} type="button" className={`choice-btn ${count === n ? 'on' : ''}`} aria-pressed={count === n} onClick={() => setCount(n)}>
              {n}장
            </button>
          ))}
        </div>
      </div>
      <label className="switch-row">
        <span>정답지도 같이 (마지막 장)</span>
        <input type="checkbox" checked={answers} onChange={() => setAnswers(!answers)} />
      </label>
      <div className="form-actions">
        <span className="spacer" />
        <button type="button" className="btn ghost" onClick={onClose}>
          닫기
        </button>
        <button type="button" className="btn" onClick={() => printSheets(unit, count, answers)}>
          🖨️ 인쇄하기
        </button>
      </div>
    </Modal>
  );
}
