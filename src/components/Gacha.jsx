import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../lib/state';
import { pickReward, tierOf } from '../data/presets';
import { dateKey, uid } from '../lib/time';
import { sfx, speak } from '../lib/sound';
import { useImage } from '../lib/image';
import { kidName } from '../lib/special';
import Confetti from './Confetti';
import { FRIENDS, GiftBox, JewelFriend, Sack, Santa } from './SantaArt';

const BOX_COLORS = ['#ff6fa8', '#4fc3f7', '#8ce99a', '#b197fc', '#ffa94d'];
const CHEERS = ['축하해!', '최고야!', '멋져!', '짝짝짝!', '대단해!', '사랑해!'];

function CheerPhoto({ id, i }) {
  const src = useImage(id);
  if (!src) return null;
  return (
    <div className="cheer-pop photo" style={{ animationDelay: `${0.5 + i * 0.15}s` }}>
      <span className="bubble-say">{CHEERS[(i + 2) % CHEERS.length]}</span>
      <img src={src} alt="" />
    </div>
  );
}

/** 산타 할아버지가 선물 보따리에서 선물을 꺼내 주는 뽑기 화면 */
export default function Gacha({ option, onClose }) {
  const { state, update } = useApp();
  const [phase, setPhase] = useState('ready'); // ready → shake → pop → opening → open
  const [result, setResult] = useState(null);
  const kind = option?.kind || 'daily';
  const name = kidName(state.profile);
  const boxColor = useMemo(() => BOX_COLORS[Math.floor(Math.random() * BOX_COLORS.length)], []);

  const special = option?.special;
  const theme = kind === 'special' ? (special?.id === 'bday' ? 'bday' : special?.id === 'kids' ? 'kids' : special?.id === 'xmas' ? 'xmas' : 'party') : kind === 'chance' ? 'chance' : 'xmas';
  const deco = { xmas: '❄️', bday: '🎈', kids: '🎈', party: '🎉', chance: '⭐' }[theme];
  const flakes = useMemo(
    () => Array.from({ length: 26 }, (_, i) => ({ i, left: Math.random() * 100, dur: 6 + Math.random() * 7, delay: -Math.random() * 10, size: 16 + Math.random() * 18 })),
    [],
  );

  const title =
    kind === 'special'
      ? `${special.emoji} ${special.name} 축하해! 특별 선물이야!`
      : kind === 'chance'
        ? `🎟️ “${option.chance.reason.replace(/^[^\p{L}\p{N}]+\s*/u, '')}” 정말 착하구나!`
        : `🎅 ${name}, 오늘도 잘했구나!`;

  useEffect(() => {
    speak(kind === 'special' ? `${special.name} 축하해요! 산타 할아버지가 특별 선물을 가져왔어요!` : `호호호! ${name}, 산타 할아버지가 선물을 가져왔단다!`);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    if (phase !== 'ready') return;
    const picked = pickReward(state.rewards);
    if (!picked) return;
    const tier = tierOf(picked.p);
    const dk = dateKey();
    const entry = {
      id: uid(),
      date: dk,
      at: Date.now(),
      rewardId: picked.reward.id,
      emoji: picked.reward.emoji,
      title: picked.reward.title,
      tier: tier.key,
      given: false,
      kind,
      note: kind === 'special' ? special.name : kind === 'chance' ? option.chance.reason : '',
    };
    // 뽑는 순간 바로 기록 (창을 닫아도 다시 뽑을 수 없게)
    update((s) => {
      s.history.push(entry);
      if (kind === 'daily') s.draws[dk] = entry.id;
      if (kind === 'special') s.specialDraws[dk] = (s.specialDraws[dk] || 0) + 1;
      if (kind === 'chance') {
        const c = s.chances.find((x) => x.id === option.chance.id);
        if (c) {
          c.usedAt = Date.now();
          c.historyId = entry.id;
        }
      }
    });
    setResult({ ...picked, tier });
    setPhase('shake');
    sfx.rattle();
  };

  useEffect(() => {
    if (phase === 'shake') {
      const t = setTimeout(() => {
        setPhase('pop');
        sfx.pop();
        speak('선물 상자를 눌러 봐요!');
      }, 1600);
      return () => clearTimeout(t);
    }
    if (phase === 'opening') {
      const t = setTimeout(() => {
        setPhase('open');
        sfx.fanfare();
        speak(`축하해요! ${result.reward.title}! 엄마 아빠한테 보여 주세요.`);
      }, 700);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [phase, result]);

  const openBox = () => {
    if (phase !== 'pop') return;
    sfx.pop();
    setPhase('opening');
  };

  const big = result && (result.tier.key === 'legend' || result.tier.key === 'rare');

  return createPortal(
    <div className={`gacha-back santa-scene theme-${theme}`}>
      <div className="flakes" aria-hidden="true">
        {flakes.map((f) => (
          <span key={f.i} style={{ left: `${f.left}%`, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, fontSize: f.size }}>
            {deco}
          </span>
        ))}
      </div>
      {phase === 'open' && <Confetti count={big ? 140 : 70} />}

      {phase !== 'open' ? (
        <div className="santa-wrap">
          <h2 className="gacha-title">{phase === 'ready' ? title : phase === 'shake' ? '영차영차… 어떤 선물일까?' : '선물 상자를 눌러 봐!'}</h2>
          <div className="santa-stage">
            <div className="santa-pos">
              <Santa waving={phase === 'ready'} />
            </div>
            <button type="button" className={`sack-btn ${phase === 'shake' ? 'shaking' : ''} ${phase === 'ready' ? 'hint' : ''}`} onClick={start} disabled={phase !== 'ready'} aria-label="선물 보따리">
              <Sack />
            </button>
            {(phase === 'pop' || phase === 'opening') && (
              <button type="button" className={`gift-pop ${phase}`} onClick={openBox} aria-label="선물 상자 열기">
                <GiftBox color={boxColor} open={phase === 'opening'} />
                {phase === 'opening' && <span className="gift-flash" />}
              </button>
            )}
          </div>
          {phase === 'ready' && (
            <button type="button" className="btn huge pulse" onClick={start}>
              🎅 산타 할아버지, 선물 주세요!
            </button>
          )}
        </div>
      ) : (
        <div className="reveal-wrap">
          <div className={`reveal tier-${result.tier.key}`} style={{ '--tier': result.tier.color }}>
            <div className="reveal-tier">
              {result.tier.stars} {result.tier.label}
            </div>
            <div className="reveal-emoji">{result.reward.emoji}</div>
            <h2>{result.reward.title}</h2>
            <p>엄마 아빠한테 보여 주세요! 💌</p>
            <button type="button" className="btn huge" onClick={onClose}>
              고마워요! 🎉
            </button>
          </div>
          <div className="cheer-row">
            {FRIENDS.map((f, i) => (
              <div key={f.name} className="cheer-pop" style={{ animationDelay: `${0.2 + i * 0.15}s` }}>
                <span className="bubble-say">{f.say}</span>
                <JewelFriend f={f} />
              </div>
            ))}
            {state.settings.cheerImages.map((id, i) => (
              <CheerPhoto key={id} id={id} i={i} />
            ))}
          </div>
        </div>
      )}

      {phase === 'ready' && (
        <button type="button" className="gacha-close icon-btn" onClick={onClose} aria-label="닫기">
          ✕
        </button>
      )}
    </div>,
    document.body,
  );
}
