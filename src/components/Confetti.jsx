import { useMemo } from 'react';

const COLORS = ['#ff7eb3', '#ffd166', '#06d6a0', '#4cc9f0', '#b388ff', '#ff9f1c'];

export default function Confetti({ count = 60 }) {
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        dur: 1.8 + Math.random() * 1.6,
        color: COLORS[i % COLORS.length],
        size: 8 + Math.random() * 10,
        round: Math.random() > 0.5,
      })),
    [count],
  );
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b) => (
        <span
          key={b.id}
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.round ? b.size : b.size * 0.5,
            borderRadius: b.round ? '50%' : 2,
            background: b.color,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
          }}
        />
      ))}
    </div>
  );
}
