import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../lib/state';
import { deleteImage, useImage } from '../lib/image';
import { sfx, speak } from '../lib/sound';

export const SCENES = [
  { key: 'sea', icon: '🐠', label: '바닷속', hello: '바닷속으로 풍덩! 헤엄쳐 봐!' },
  { key: 'space', icon: '🚀', label: '우주', hello: '우주로 슝! 둥둥 떠다녀 봐!' },
];
const MAX_SHOW = 20;

/** 흰 바탕을 투명하게 만들고 그림 부분만 잘라 낸다 (보내기 전에) */
export function cutOut(canvas, maxSize = 420) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  let minX = W;
  let minY = H;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4;
      const white = d[i] > 232 && d[i + 1] > 232 && d[i + 2] > 232;
      if (white || d[i + 3] < 20) {
        d[i + 3] = 0;
      } else {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0 || (maxX - minX) * (maxY - minY) < 400) return null;
  ctx.putImageData(img, 0, 0);
  const pad = 6;
  const cw = maxX - minX + 1 + pad * 2;
  const ch = maxY - minY + 1 + pad * 2;
  const s = Math.min(1, maxSize / Math.max(cw, ch));
  const out = document.createElement('canvas');
  out.width = Math.round(cw * s);
  out.height = Math.round(ch * s);
  out.getContext('2d').drawImage(canvas, minX - pad, minY - pad, cw, ch, 0, 0, out.width, out.height);
  return out.toDataURL('image/png');
}

function Creature({ c, onReady, onTap, removing }) {
  const src = useImage(c.img);
  return (
    <button
      type="button"
      ref={(el) => onReady(c.id, el)}
      className={`creature ${removing ? 'removing' : ''}`}
      onPointerDown={(e) => {
        e.preventDefault();
        onTap(c);
      }}
      aria-label="내 그림"
    >
      {src && <img src={src} alt="" draggable="false" />}
    </button>
  );
}

function SeaBg() {
  const bubbles = useMemo(() => Array.from({ length: 18 }, (_, i) => ({ i, left: Math.random() * 100, size: 6 + Math.random() * 22, dur: 6 + Math.random() * 8, delay: -Math.random() * 12 })), []);
  return (
    <div className="bg sea-bg" aria-hidden="true">
      <div className="rays" />
      {bubbles.map((b) => (
        <span key={b.i} className="bubble" style={{ left: `${b.left}%`, width: b.size, height: b.size, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }} />
      ))}
      <svg className="seabed" viewBox="0 0 1200 220" preserveAspectRatio="none">
        <g className="weed">
          <path d="M120 220 C 100 160 150 120 125 60 C 110 30 130 10 140 0" stroke="#2e9e6a" strokeWidth="16" fill="none" strokeLinecap="round" />
          <path d="M160 220 C 180 170 140 130 170 80" stroke="#3bb57a" strokeWidth="12" fill="none" strokeLinecap="round" />
        </g>
        <g className="weed slow">
          <path d="M930 220 C 950 150 900 110 935 40" stroke="#2e9e6a" strokeWidth="16" fill="none" strokeLinecap="round" />
          <path d="M980 220 C 960 170 1000 140 975 90" stroke="#45c486" strokeWidth="12" fill="none" strokeLinecap="round" />
          <path d="M1040 220 C 1060 180 1030 150 1050 110" stroke="#3bb57a" strokeWidth="10" fill="none" strokeLinecap="round" />
        </g>
        <path d="M0 180 Q 150 150 300 175 T 600 170 T 900 180 T 1200 165 V220 H0 Z" fill="#f2d59b" />
        <circle cx="420" cy="182" r="14" fill="#ffb4a2" />
        <path d="M700 190 l12 -30 12 30 z" fill="#ff8fab" />
        <circle cx="780" cy="188" r="9" fill="#fff" opacity=".8" />
      </svg>
    </div>
  );
}

function SpaceBg() {
  const stars = useMemo(() => Array.from({ length: 90 }, (_, i) => ({ i, left: Math.random() * 100, top: Math.random() * 100, s: 1 + Math.random() * 3, d: Math.random() * 4 })), []);
  return (
    <div className="bg space-bg" aria-hidden="true">
      {stars.map((s) => (
        <span key={s.i} className="twinkle" style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
      ))}
      <span className="planet p1" />
      <span className="planet p2" />
      <span className="moon" />
      <span className="shooting" />
    </div>
  );
}

export default function Aquarium({ initialScene = 'sea', newId = null, onClose }) {
  const { state, update } = useApp();
  const [scene, setScene] = useState(initialScene);
  const [removing, setRemoving] = useState(false);
  const boxRef = useRef(null);
  const els = useRef(new Map());
  const sim = useRef(new Map());
  const list = state.creatures.filter((c) => c.scene === scene).slice(-MAX_SHOW);
  const ids = list.map((c) => c.id).join(',');

  useEffect(() => {
    if (newId) {
      sfx.fanfare();
      speak(SCENES.find((s) => s.key === initialScene)?.hello || '');
    }
  }, [newId, initialScene]);

  // 그림들이 헤엄치고 떠다니는 움직임 (매 프레임 직접 위치만 바꿔 가볍게)
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const box = boxRef.current;
      if (box) {
        const W = box.clientWidth;
        const H = box.clientHeight;
        const size = Math.max(110, Math.min(W, H) * 0.24);
        const floor = scene === 'sea' ? H * 0.82 : H;
        els.current.forEach((el, id) => {
          if (!el) return;
          let s = sim.current.get(id);
          if (!s) {
            const fresh = id === newId;
            const sea = scene === 'sea';
            s = {
              x: fresh ? W / 2 : size / 2 + Math.random() * (W - size),
              y: fresh ? H / 2 : size / 2 + Math.random() * (floor - size),
              vx: (Math.random() < 0.5 ? -1 : 1) * (sea ? 40 + Math.random() * 50 : 15 + Math.random() * 30),
              vy: sea ? (Math.random() - 0.5) * 16 : (Math.random() - 0.5) * 40,
              ph: Math.random() * Math.PI * 2,
              rot: 0,
              spin: (Math.random() - 0.5) * 24,
              born: fresh ? t : t - 5000,
              jump: 0,
            };
            sim.current.set(id, s);
          }
          const age = (t - s.born) / 1000;
          const appearing = age < 1.4;
          if (!appearing) {
            const boost = s.jump && t - s.jump < 900 ? 2.2 : 1;
            s.x += s.vx * dt * boost;
            s.y += s.vy * dt * boost;
            if (s.x < size / 2) {
              s.x = size / 2;
              s.vx = Math.abs(s.vx);
            }
            if (s.x > W - size / 2) {
              s.x = W - size / 2;
              s.vx = -Math.abs(s.vx);
            }
            if (s.y < size / 2) {
              s.y = size / 2;
              s.vy = Math.abs(s.vy);
            }
            if (s.y > floor - size / 2) {
              s.y = floor - size / 2;
              s.vy = -Math.abs(s.vy);
            }
            if (scene === 'space') s.rot += s.spin * dt;
          }
          const tt = t / 1000;
          const bob = scene === 'sea' ? Math.sin(tt * 2 + s.ph) * 10 : Math.sin(tt * 0.8 + s.ph) * 14;
          const tilt = scene === 'sea' ? Math.sin(tt * 1.6 + s.ph) * 6 + s.vy * 0.3 : s.rot;
          let scale = 1;
          if (appearing) {
            const p = age / 1.4; // 0 → 1
            scale = p < 0.6 ? (p / 0.6) * 1.45 : 1.45 - ((p - 0.6) / 0.4) * 0.45;
          }
          if (s.jump && t - s.jump < 450) scale *= 1 + Math.sin(((t - s.jump) / 450) * Math.PI) * 0.35;
          el.style.width = `${size}px`;
          el.style.height = `${size}px`;
          el.style.transform = `translate(${s.x - size / 2}px, ${s.y - size / 2 + bob}px) rotate(${tilt}deg) scale(${scale})`;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ids, scene, newId]);

  const onReady = (id, el) => {
    if (el) els.current.set(id, el);
    else els.current.delete(id);
  };

  const onTap = (c) => {
    if (removing) {
      if (!window.confirm('이 그림을 보내지 않고 지울까요?')) return;
      deleteImage(c.img);
      update((s) => void (s.creatures = s.creatures.filter((x) => x.id !== c.id)));
      sim.current.delete(c.id);
      return;
    }
    const s = sim.current.get(c.id);
    if (s) {
      s.jump = performance.now();
      s.vx = -s.vx;
    }
    sfx.pop();
  };

  return createPortal(
    <div className={`aquarium scene-${scene}`} ref={boxRef}>
      {scene === 'sea' ? <SeaBg /> : <SpaceBg />}
      {newId && <div key={newId} className="sparkle-burst" aria-hidden="true">✨</div>}
      {list.map((c) => (
        <Creature key={c.id} c={c} onReady={onReady} onTap={onTap} removing={removing} />
      ))}
      {!list.length && (
        <div className="aqua-empty">
          <div className="big-emoji">{scene === 'sea' ? '🫧' : '🌠'}</div>
          <p>그림을 그리고 ‘✨ 보내기’를 누르면 여기에 나타나요!</p>
        </div>
      )}
      <div className="aqua-bar">
        {SCENES.map((s) => (
          <button key={s.key} type="button" className={`aqua-btn ${scene === s.key ? 'on' : ''}`} onClick={() => setScene(s.key)}>
            {s.icon} {s.label}
          </button>
        ))}
        <span className="spacer" />
        <button type="button" className={`aqua-btn ${removing ? 'on danger' : ''}`} onClick={() => setRemoving((v) => !v)}>
          {removing ? '✔ 다 했어요' : '🧹 정리'}
        </button>
        <button type="button" className="aqua-btn close" onClick={onClose} aria-label="닫기">
          ✕
        </button>
      </div>
      {removing && <div className="aqua-hint">지울 그림을 눌러요</div>}
    </div>,
    document.body,
  );
}
