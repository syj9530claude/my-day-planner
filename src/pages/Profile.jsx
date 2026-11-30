import { useRef, useState } from 'react';
import { useApp } from '../lib/state';
import { getSign, getTti, getAge, daysToBirthday, ELEMENTS } from '../data/zodiac';
import { readFile, squareDataUrl, saveImage, deleteImage, useImage } from '../lib/image';
import { callName, dateKey, uid } from '../lib/time';
import { shortName } from '../lib/special';
import { speak, sfx } from '../lib/sound';
import Modal from '../components/Modal';
import DdayCard from '../components/DdayCard';

const BLOODS = ['A', 'B', 'O', 'AB', '몰라요'];
const GENDERS = ['여자', '남자'];
const FAV_COLORS = [
  ['빨강', '#ff6b6b'], ['주황', '#ffa94d'], ['노랑', '#ffd43b'], ['초록', '#69db7c'], ['하늘', '#74c0fc'],
  ['파랑', '#4dabf7'], ['보라', '#b197fc'], ['분홍', '#f783ac'], ['하양', '#f1f3f5'], ['검정', '#495057'],
];

export function ZodiacCard({ birthday, compact = false, onFindSky }) {
  const sign = getSign(birthday);
  const tti = getTti(birthday);
  if (!sign) return null;
  const el = ELEMENTS[sign.element];
  return (
    <div className={`zodiac ${compact ? 'compact' : ''}`} style={{ '--zc': sign.colorHex }}>
      <div className="zodiac-main">
        <div className="zodiac-symbol" aria-hidden="true">
          <span>{sign.icon}</span>
          <b>{sign.symbol}</b>
        </div>
        <div>
          <div className="zodiac-label">나의 별자리</div>
          <h3>{sign.name}</h3>
          <div className="zodiac-range">
            {sign.from[0]}월 {sign.from[1]}일 ~ {sign.to[0]}월 {sign.to[1]}일
          </div>
        </div>
        <button type="button" className="icon-btn speak" aria-label="읽어 주기" onClick={() => speak(`${sign.name}. ${sign.about} ${sign.story}`)}>
          🔊
        </button>
      </div>
      <p className="zodiac-about">{sign.about}</p>
      <div className="chips">
        {sign.words.map((w) => (
          <span key={w} className="chip">
            ✨ {w}
          </span>
        ))}
      </div>
      {!compact && (
        <div className="zodiac-facts">
          <div>
            <span>{el.icon}</span>
            <b>{sign.element}의 별자리</b>
            <small>{el.text}</small>
          </div>
          <div>
            <span className="dot" style={{ background: sign.colorHex }} />
            <b>행운의 색</b>
            <small>{sign.color}</small>
          </div>
          <div>
            <span>🌌</span>
            <b>별자리 이야기</b>
            <small>{sign.story}</small>
          </div>
          {tti && (
            <div>
              <span>{tti.icon}</span>
              <b>{tti.name}띠</b>
              <small>
                {tti.text}
                {tti.early ? ' (설날 전 생일이면 앞 해 띠일 수도 있어요)' : ''}
              </small>
            </div>
          )}
        </div>
      )}
      {onFindSky && (
        <button type="button" className="btn find-sky" onClick={() => onFindSky(sign.name)}>
          🌌 밤하늘에서 {sign.name} 찾기
        </button>
      )}
    </div>
  );
}

function TagInput({ value, onChange, placeholder }) {
  const [text, setText] = useState('');
  const add = () => {
    const t = text.trim();
    if (t && !value.includes(t)) onChange([...value, t]);
    setText('');
  };
  return (
    <div className="tag-input">
      <div className="chips">
        {value.map((t) => (
          <button key={t} type="button" className="chip removable" onClick={() => onChange(value.filter((x) => x !== t))}>
            {t} ✕
          </button>
        ))}
      </div>
      <div className="row">
        <input
          value={text}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="btn small" onClick={add}>
          추가
        </button>
      </div>
    </div>
  );
}

function Choice({ options, value, onChange }) {
  return (
    <div className="choice">
      {options.map((o) => (
        <button key={o} type="button" className={`choice-btn ${value === o ? 'on' : ''}`} onClick={() => onChange(value === o ? '' : o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

const WEEK = '일월화수목금토';

/**
 * 생일 고르기 — 년·월·일을 큰 칸에서 하나씩 골라요.
 * (아이패드 사파리의 달력 칸은 몇 년 전 날짜를 고르기 어렵고, 가끔 값이 안 들어가서 직접 만들었어요)
 * 저장 모양은 예전과 같은 'YYYY-MM-DD'.
 */
function BirthdayPicker({ value, onChange }) {
  const [y0, m0, d0] = value ? value.split('-').map(Number) : [0, 0, 0];
  const [parts, setParts] = useState({ y: y0 || '', m: m0 || '', d: d0 || '' });
  const now = new Date();
  const thisYear = now.getFullYear();
  const years = Array.from({ length: 20 }, (_, i) => thisYear - i);
  const lastDay = parts.y && parts.m ? new Date(parts.y, parts.m, 0).getDate() : 31;

  const pick = (k) => (e) => {
    const next = { ...parts, [k]: e.target.value ? Number(e.target.value) : '' };
    // 2월 30일처럼 없는 날이 되면 그 달의 마지막 날로 맞춰요
    if (next.y && next.m && next.d) {
      const max = new Date(next.y, next.m, 0).getDate();
      if (next.d > max) next.d = max;
    }
    setParts(next);
    if (next.y && next.m && next.d) {
      const pad = (n) => String(n).padStart(2, '0');
      let key = `${next.y}-${pad(next.m)}-${pad(next.d)}`;
      if (key > dateKey(now)) key = dateKey(now); // 아직 안 온 날은 고를 수 없어요
      onChange(key);
    } else {
      onChange('');
    }
  };

  const full = parts.y && parts.m && parts.d;
  const weekday = full ? WEEK[new Date(parts.y, parts.m - 1, parts.d).getDay()] : '';

  return (
    <div className="bday-pick">
      <div className="bday-selects">
        <select value={parts.y} onChange={pick('y')} aria-label="태어난 해">
          <option value="">년</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}년
            </option>
          ))}
        </select>
        <select value={parts.m} onChange={pick('m')} aria-label="태어난 달">
          <option value="">월</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1}월
            </option>
          ))}
        </select>
        <select value={parts.d} onChange={pick('d')} aria-label="태어난 날">
          <option value="">일</option>
          {Array.from({ length: lastDay }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1}일
            </option>
          ))}
        </select>
      </div>
      {full ? <small className="muted">🗓️ {weekday}요일에 태어났어요</small> : null}
    </div>
  );
}

export function ProfileForm({ profile, onSave, onCancel, saveLabel = '💾 저장하기' }) {
  const [p, setP] = useState(profile);
  const [photoPreview, setPhotoPreview] = useState(null);
  const camRef = useRef(null);
  const albumRef = useRef(null);
  const savedPhoto = useImage(p.photo);
  const set = (k) => (v) => setP((x) => ({ ...x, [k]: v?.target ? v.target.value : v }));

  const onPhoto = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setPhotoPreview(await squareDataUrl(await readFile(f)));
  };

  const submit = async (e) => {
    e.preventDefault();
    let next = { ...p, name: p.name.trim(), nickname: p.nickname.trim() };
    // 이름을 바꿨는데 별명이 예전 이름에서 자동으로 만든 것이면 새로 만든다
    const oldAuto = profile.name.length === 3 ? profile.name.slice(1) : null;
    if (next.name !== profile.name && next.nickname === oldAuto) next.nickname = '';
    // 별명을 비워 두면 세 글자 이름은 성을 빼고 부른다 (김하늘 → 하늘)
    if (!next.nickname && next.name.length === 3 && /^[가-힣]+$/.test(next.name)) next.nickname = next.name.slice(1);
    if (photoPreview) {
      const id = await saveImage(photoPreview);
      if (profile.photo) deleteImage(profile.photo);
      next = { ...next, photo: id };
    }
    onSave(next);
  };

  const field = (label, k, props = {}) => (
    <label className="field">
      <span>{label}</span>
      <input value={p[k] || ''} onChange={set(k)} {...props} />
    </label>
  );

  return (
    <form className="profile-form" onSubmit={submit}>
      <section className="card form-photo">
        <div className="avatar xl">
          {photoPreview || savedPhoto ? <img src={photoPreview || savedPhoto} alt="" /> : <span>🧒</span>}
        </div>
        <div className="col">
          <button type="button" className="btn" onClick={() => camRef.current.click()}>
            📷 사진 찍기
          </button>
          <button type="button" className="btn ghost" onClick={() => albumRef.current.click()}>
            🖼️ 앨범에서 고르기
          </button>
          <input ref={camRef} type="file" accept="image/*" capture="user" hidden onChange={onPhoto} />
          <input ref={albumRef} type="file" accept="image/*" hidden onChange={onPhoto} />
        </div>
      </section>

      <section className="card">
        <h3 className="card-title">🙋 기본 정보</h3>
        <div className="grid2">
          {field('이름 *', 'name', { required: true, placeholder: '예: 설유진' })}
          {field('부르는 이름 (별명)', 'nickname', { placeholder: '비우면 이름에서 성을 빼고 불러요' })}
          <div className="field">
            <span>생일</span>
            <BirthdayPicker value={p.birthday} onChange={set('birthday')} />
          </div>
          <div className="field">
            <span>나이</span>
            <div className="auto-value">{p.birthday ? `만 ${getAge(p.birthday)}살 🎈` : '생일을 넣으면 자동으로 계산돼요'}</div>
          </div>
          <div className="field">
            <span>성별</span>
            <Choice options={GENDERS} value={p.gender} onChange={set('gender')} />
          </div>
          <div className="field">
            <span>혈액형</span>
            <Choice options={BLOODS} value={p.blood} onChange={set('blood')} />
          </div>
        </div>
        {p.birthday && <ZodiacCard birthday={p.birthday} compact />}
      </section>

      <section className="card">
        <h3 className="card-title">🏫 유치원</h3>
        <div className="grid3">
          {field('유치원', 'kinder', { placeholder: '예: 해님유치원' })}
          {field('반', 'className', { placeholder: '예: 별님반' })}
          {field('선생님', 'teacher', { placeholder: '예: 김지수 선생님' })}
        </div>
      </section>

      <section className="card">
        <h3 className="card-title">💕 좋아하는 것 · 싫어하는 것</h3>
        <div className="grid2">
          <div className="field">
            <span>좋아하는 것</span>
            <TagInput value={p.likes} onChange={set('likes')} placeholder="예: 티니핑, 딸기" />
          </div>
          <div className="field">
            <span>싫어하는 것</span>
            <TagInput value={p.dislikes} onChange={set('dislikes')} placeholder="예: 당근, 천둥" />
          </div>
        </div>
        <div className="field">
          <span>좋아하는 색</span>
          <div className="swatches">
            {FAV_COLORS.map(([name, hex]) => (
              <button
                key={name}
                type="button"
                className={`swatch ${p.favColor === name ? 'on' : ''}`}
                style={{ background: hex }}
                onClick={() => set('favColor')(p.favColor === name ? '' : name)}
                aria-label={name}
                title={name}
              />
            ))}
            {p.favColor && <b className="swatch-name">{p.favColor}</b>}
          </div>
        </div>
        <div className="grid3">
          {field('좋아하는 음식', 'favFood')}
          {field('좋아하는 동물', 'favAnimal')}
          {field('좋아하는 캐릭터', 'favCharacter')}
        </div>
      </section>

      <section className="card">
        <h3 className="card-title">🌟 더 알려 줄래요?</h3>
        <div className="grid2">
          {field('나의 꿈', 'dream', { placeholder: '예: 화가, 선생님' })}
          {field('단짝 친구', 'friends')}
          {field('내가 잘하는 것', 'goodAt', { placeholder: '예: 줄넘기, 그림' })}
          {field('요즘 배우는 것', 'learning', { placeholder: '예: 피아노, 한글' })}
          <label className="field">
            <span>일어나는 시간</span>
            <input type="time" value={p.wakeup} onChange={set('wakeup')} />
          </label>
          <label className="field">
            <span>자는 시간</span>
            <input type="time" value={p.bedtime} onChange={set('bedtime')} />
          </label>
        </div>
        {field('알레르기 · 조심할 것 (어른용)', 'allergy', { placeholder: '예: 땅콩 알레르기' })}
      </section>

      <div className="form-actions sticky">
        {onCancel && (
          <button type="button" className="btn ghost big" onClick={onCancel}>
            취소
          </button>
        )}
        <button type="submit" className="btn big">
          {saveLabel}
        </button>
      </div>
    </form>
  );
}

function GrowthCard() {
  const { state, update } = useApp();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ date: dateKey(), height: '', weight: '' });
  const list = [...state.growth].sort((a, b) => b.date.localeCompare(a.date));
  const latest = list[0];
  const prev = list[1];
  const diff = latest && prev && latest.height && prev.height ? (latest.height - prev.height).toFixed(1) : null;

  const add = (e) => {
    e.preventDefault();
    if (!form.height && !form.weight) return;
    update((s) => {
      s.growth.push({ id: uid(), date: form.date, height: Number(form.height) || null, weight: Number(form.weight) || null });
    });
    setForm({ date: dateKey(), height: '', weight: '' });
  };

  return (
    <div className="card growth">
      <h3 className="card-title">📏 키 재기</h3>
      {latest ? (
        <div className="growth-now">
          {latest.height && (
            <div>
              <b>{latest.height}</b>cm
            </div>
          )}
          {latest.weight && (
            <div>
              <b>{latest.weight}</b>kg
            </div>
          )}
          {diff > 0 && <span className="badge">지난번보다 {diff}cm 쑥!</span>}
        </div>
      ) : (
        <p className="muted">아직 기록이 없어요.</p>
      )}
      <button type="button" className="btn small ghost" onClick={() => setOpen(true)}>
        ✏️ 기록하기
      </button>
      {open && (
        <Modal title="📏 키 · 몸무게 기록" onClose={() => setOpen(false)}>
          <form className="grid3" onSubmit={add}>
            <label className="field">
              <span>날짜</span>
              <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </label>
            <label className="field">
              <span>키 (cm)</span>
              <input inputMode="decimal" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} />
            </label>
            <label className="field">
              <span>몸무게 (kg)</span>
              <input inputMode="decimal" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
            </label>
            <button type="submit" className="btn">
              추가
            </button>
          </form>
          <ul className="growth-list">
            {list.map((g) => (
              <li key={g.id}>
                <span>{g.date}</span>
                <span>{g.height ? `${g.height}cm` : '-'}</span>
                <span>{g.weight ? `${g.weight}kg` : '-'}</span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="지우기"
                  onClick={() =>
                    update((s) => {
                      s.growth = s.growth.filter((x) => x.id !== g.id);
                    })
                  }
                >
                  🗑️
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
}

export default function Profile({ goSky }) {
  const { state, update } = useApp();
  const p = state.profile;
  const [editing, setEditing] = useState(!p.name);
  const photo = useImage(p.photo);
  const age = getAge(p.birthday);
  const dday = daysToBirthday(p.birthday);
  const nick = shortName(p);
  const giftCount = state.history.length;

  if (editing) {
    return (
      <div className="page">
        <h1 className="page-title">✏️ 나를 소개해요</h1>
        <ProfileForm
          profile={p}
          onCancel={() => setEditing(false)}
          onSave={(next) => {
            update((s) => {
              s.profile = next;
            });
            sfx.ding();
            setEditing(false);
            window.scrollTo(0, 0);
          }}
        />
      </div>
    );
  }

  const info = [
    ['🎂', '생일', p.birthday ? `${Number(p.birthday.slice(5, 7))}월 ${Number(p.birthday.slice(8, 10))}일` : ''],
    ['🩸', '혈액형', p.blood && p.blood !== '몰라요' ? `${p.blood}형` : p.blood],
    ['🏫', '유치원', [p.kinder, p.className].filter(Boolean).join(' ')],
    ['👩‍🏫', '선생님', p.teacher],
    ['🎨', '좋아하는 색', p.favColor],
    ['🍓', '좋아하는 음식', p.favFood],
    ['🐾', '좋아하는 동물', p.favAnimal],
    ['🦄', '좋아하는 캐릭터', p.favCharacter],
    ['🌟', '나의 꿈', p.dream],
    ['👭', '단짝 친구', p.friends],
    ['🏅', '잘하는 것', p.goodAt],
    ['📖', '요즘 배우는 것', p.learning],
    ['⏰', '일어나는 시간', p.wakeup],
    ['😴', '자는 시간', p.bedtime],
  ].filter(([, , v]) => v);

  return (
    <div className="page profile">
      <section className="hero card">
        <div className="avatar xl ring">{photo ? <img src={photo} alt="" /> : <span>🧒</span>}</div>
        <div className="hero-text">
          <div className="hello">안녕! 나는</div>
          <h1>{callName(nick)}예요</h1>
          <div className="chips">
            {age !== null && <span className="chip big">🎈 {age}살</span>}
            {p.gender && <span className="chip big">{p.gender === '여자' ? '👧' : '👦'} {p.gender}</span>}
            {p.kinder && <span className="chip big">🏫 {p.kinder}</span>}
          </div>
          {dday !== null && (
            <div className="dday">{dday === 0 ? '🎉 오늘은 내 생일! 축하해요! 🎂' : `🎂 내 생일까지 ${dday}밤 남았어요`}</div>
          )}
        </div>
        <button
          type="button"
          className="icon-btn speak"
          aria-label="읽어 주기"
          onClick={() => speak(`안녕! 나는 ${callName(nick)}예요. ${age !== null ? `${age}살이에요.` : ''} ${p.likes.length ? `나는 ${p.likes.join(', ')}을 좋아해요.` : ''}`)}
        >
          🔊
        </button>
        <button type="button" className="btn small ghost edit-btn" onClick={() => setEditing(true)}>
          ✏️ 고치기
        </button>
      </section>

      <div className="profile-grid">
        <DdayCard />
        {p.birthday ? (
          <ZodiacCard birthday={p.birthday} onFindSky={goSky} />
        ) : (
          <div className="card empty">
            <div className="big-emoji">🌌</div>
            <p>생일을 넣으면 나의 별자리를 알려 줄게요!</p>
            <button type="button" className="btn" onClick={() => setEditing(true)}>
              생일 넣기
            </button>
          </div>
        )}

        <div className="card">
          <h3 className="card-title">💕 좋아해요</h3>
          <div className="chips">
            {p.likes.length ? p.likes.map((t) => <span key={t} className="chip like">💗 {t}</span>) : <span className="muted">아직 없어요</span>}
          </div>
          <h3 className="card-title">🙅 싫어해요</h3>
          <div className="chips">
            {p.dislikes.length ? p.dislikes.map((t) => <span key={t} className="chip dislike">💧 {t}</span>) : <span className="muted">아직 없어요</span>}
          </div>
        </div>

        {info.length > 0 && (
          <div className="card info-card">
            <h3 className="card-title">📒 나의 이야기</h3>
            <dl className="info-list">
              {info.map(([icon, k, v]) => (
                <div key={k}>
                  <dt>
                    {icon} {k}
                  </dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <GrowthCard />

        <div className="card trophy">
          <h3 className="card-title">🏆 내가 모은 선물</h3>
          <div className="trophy-num">
            <b>{giftCount}</b>개
          </div>
          <div className="trophy-row">
            {state.history.slice(-12).map((h) => (
              <span key={h.id} title={h.title}>
                {h.emoji}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
