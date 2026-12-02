import { useCallback, useEffect, useRef, useState } from 'react';
import { isBlack, noteColor, noteOn, solfege } from '../lib/piano';

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/**
 * 피아노 건반. 여러 손가락으로 함께 누르고, 쓸어서 주르륵 칠 수도 있다.
 * lit: 자동 연주 중인 음들 / hint: 다음에 칠 음 / onPlay(m, 손가락), onLift(m, 손가락): 누를 때와 뗄 때
 */
export default function Keyboard({ from, to, voice, names, lit = [], hint, onPlay, onLift }) {
  const fingers = useRef(new Map()); // pointerId → { m, off }
  const boxRef = useRef(null);
  const [down, setDown] = useState([]);
  const opts = useRef({});
  opts.current = { voice, onPlay, onLift };

  const sync = () => setDown([...fingers.current.values()].map((x) => x.m).filter(Boolean));

  const press = useCallback((id, x, y) => {
    const key = document.elementFromPoint(x, y)?.closest?.('[data-m]');
    const m = key && boxRef.current.contains(key) ? Number(key.dataset.m) : 0;
    const cur = fingers.current.get(id);
    if (cur && cur.m === m) return;
    cur?.off();
    if (cur?.m) opts.current.onLift?.(cur.m, id);
    fingers.current.set(id, { m, off: m ? noteOn(m, opts.current.voice) : () => {} });
    sync();
    if (m) opts.current.onPlay?.(m, id);
  }, []);

  const lift = useCallback((id) => {
    const cur = fingers.current.get(id);
    if (!cur) return;
    cur.off();
    if (cur.m) opts.current.onLift?.(cur.m, id);
    fingers.current.delete(id);
    sync();
  }, []);

  // 다른 앱으로 넘어가거나 탭을 나가면 울리던 소리를 멈춘다
  useEffect(() => {
    const map = fingers.current;
    const all = () => {
      map.forEach((v, id) => {
        v.off();
        if (v.m) opts.current.onLift?.(v.m, id);
      });
      map.clear();
      setDown([]);
    };
    const onVis = () => document.visibilityState === 'hidden' && all();
    window.addEventListener('blur', all);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', all);
      document.removeEventListener('visibilitychange', onVis);
      map.forEach((v) => v.off());
      map.clear();
    };
  }, []);

  const keys = range(from, to);
  const whites = keys.filter((m) => !isBlack(m));
  const w = 100 / whites.length;
  const cls = (m) => `${down.includes(m) || lit.includes(m) ? 'down' : ''} ${hint === m ? 'hint' : ''}`;
  const keyProps = (m) => ({
    type: 'button',
    'data-m': m,
    'aria-label': solfege(m),
    tabIndex: -1,
    style: { '--nc': noteColor(m) },
  });

  return (
    <div
      className="keys"
      ref={boxRef}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button) return;
        e.preventDefault();
        press(e.pointerId, e.clientX, e.clientY);
      }}
      onPointerMove={(e) => fingers.current.has(e.pointerId) && press(e.pointerId, e.clientX, e.clientY)}
      onPointerUp={(e) => lift(e.pointerId)}
      onPointerCancel={(e) => lift(e.pointerId)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && lift(e.pointerId)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {whites.map((m) => (
        <button key={m} {...keyProps(m)} className={`wkey ${cls(m)}`}>
          {hint === m && <span className="key-hint">👇</span>}
          {names && <b>{solfege(m)}</b>}
        </button>
      ))}
      {keys.filter(isBlack).map((m) => {
        const i = whites.filter((x) => x < m).length;
        return (
          <button key={m} {...keyProps(m)} className={`bkey ${cls(m)}`} style={{ '--nc': noteColor(m), left: `${i * w}%`, width: `${w * 0.62}%` }}>
            {hint === m && <span className="key-hint">👇</span>}
          </button>
        );
      })}
    </div>
  );
}
