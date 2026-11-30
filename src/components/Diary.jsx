import { useEffect, useRef, useState } from 'react';
import { useApp } from '../lib/state';
import { MOODS, snapItems } from '../lib/records';
import { sfx, speak } from '../lib/sound';

const FIELDS = [
  { key: 'good', icon: '😊', label: '좋았던 일', hint: '오늘 뭐가 제일 좋았어?' },
  { key: 'bad', icon: '😥', label: '속상했던 일', hint: '속상하거나 힘들었던 일이 있었어?' },
  { key: 'memory', icon: '⭐', label: '기억에 남는 일', hint: '오래오래 기억하고 싶은 일은?' },
];

/** 글을 칠 때마다 전체 저장을 하지 않도록 잠깐 모았다가 저장 (한글 입력이 끊기지 않게) */
function DiaryField({ field, value, onCommit }) {
  const [text, setText] = useState(value || '');
  const timer = useRef(null);
  const latest = useRef(text);
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;
  useEffect(() => {
    // 다른 화면(달력)에서 고친 내용만 받아오고, 지금 치고 있는 글은 덮어쓰지 않는다
    if ((value || '') !== latest.current) {
      latest.current = value || '';
      setText(value || '');
    }
  }, [value]);
  // 화면을 떠날 때 아직 저장 안 된 글이 있으면 바로 저장
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        commitRef.current(latest.current);
      }
    },
    [],
  );

  const change = (v) => {
    setText(v);
    latest.current = v;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      commitRef.current(latest.current);
    }, 600);
  };

  return (
    <label className="diary-field">
      <span className="diary-label">
        <b>{field.icon}</b> {field.label}
        <button
          type="button"
          className="icon-btn tiny"
          aria-label="질문 읽어 주기"
          onClick={(e) => {
            e.preventDefault();
            speak(field.hint);
          }}
        >
          🔊
        </button>
      </span>
      <textarea
        rows={2}
        value={text}
        placeholder={`${field.hint} (키보드의 🎤를 눌러 말로 해도 돼요)`}
        onChange={(e) => change(e.target.value)}
        onBlur={() => {
          clearTimeout(timer.current);
          timer.current = null;
          if (latest.current !== (value || '')) onCommit(latest.current);
        }}
      />
    </label>
  );
}

export default function Diary({ dk, items, title = '📔 오늘의 일기', moodQ = '오늘 기분은?' }) {
  const { state, update } = useApp();
  const d = state.diary[dk] || {};

  const save = (k, v) =>
    update((s) => {
      const x = s.diary[dk] || (s.diary[dk] = {});
      x[k] = v;
      x.at = Date.now();
      if (items?.length && !s.dayItems[dk]) s.dayItems[dk] = snapItems(items);
    });

  return (
    <section className="card diary">
      <h3 className="card-title">{title}</h3>
      <div className="mood-row">
        <span className="mood-q">{moodQ}</span>
        {MOODS.map((m) => (
          <button
            key={m.key}
            type="button"
            className={`mood ${d.mood === m.key ? 'on' : ''}`}
            onClick={() => {
              save('mood', d.mood === m.key ? '' : m.key);
              sfx.tap();
              if (d.mood !== m.key) speak(m.label);
            }}
          >
            <span>{m.emoji}</span>
            {m.label}
          </button>
        ))}
      </div>
      <div className="diary-fields">
        {FIELDS.map((f) => (
          <DiaryField key={f.key} field={f} value={d[f.key]} onCommit={(v) => save(f.key, v)} />
        ))}
      </div>
    </section>
  );
}
