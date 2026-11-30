import { useMemo, useState } from 'react';

// 아이가 실수로 설정을 바꾸지 않도록 간단한 덧셈 문제로 잠금 (비밀번호 아님)
export default function ParentGate({ onPass }) {
  const [seed, setSeed] = useState(0);
  const [input, setInput] = useState('');
  const [wrong, setWrong] = useState(false);
  const { a, b } = useMemo(() => {
    void seed;
    return { a: 12 + Math.floor(Math.random() * 37), b: 13 + Math.floor(Math.random() * 37) };
  }, [seed]);

  const press = (k) => {
    setWrong(false);
    if (k === '←') return setInput((v) => v.slice(0, -1));
    if (k === '확인') {
      if (Number(input) === a + b) return onPass();
      setWrong(true);
      setInput('');
      setSeed((s) => s + 1);
      return undefined;
    }
    if (input.length < 3) setInput((v) => v + k);
    return undefined;
  };

  return (
    <div className="gate">
      <div className="gate-card">
        <div className="gate-icon">🔒</div>
        <h2>엄마 아빠 방</h2>
        <p className="muted">계획 짜기와 선물 설정은 어른이 해요.</p>
        <div className="gate-q">
          {a} + {b} = <span className={`gate-input ${wrong ? 'shake' : ''}`}>{input || '?'}</span>
        </div>
        {wrong && <p className="gate-wrong">다시 해 볼까요?</p>}
        <div className="keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '←', '0', '확인'].map((k) => (
            <button key={k} type="button" className={`key ${k === '확인' ? 'key-ok' : ''}`} onClick={() => press(k)}>
              {k}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
