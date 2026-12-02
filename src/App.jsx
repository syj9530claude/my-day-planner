import { useEffect, useState } from 'react';
import { useApp } from './lib/state';
import { audioContext, sfx } from './lib/sound';
import Today from './pages/Today';
import ClockPage from './pages/ClockPage';
import Profile from './pages/Profile';
import Draw from './pages/Draw';
import Scrap from './pages/Scrap';
import Parent from './pages/Parent';
import Records from './pages/Records';
import Sky from './pages/Sky';
import Piano from './pages/Piano';
import MathPage from './pages/MathPage';
import ParentGate from './components/ParentGate';
import Welcome from './pages/Welcome';
import { appTitle } from './lib/special';

const TABS = [
  { key: 'today', icon: '☀️', label: '오늘' },
  { key: 'clock', icon: '🕐', label: '시간표' },
  { key: 'record', icon: '📅', label: '기록' },
  { key: 'me', icon: '🧒', label: '나' },
  { key: 'math', icon: '🧮', label: '수학' },
  { key: 'draw', icon: '🎨', label: '그림' },
  { key: 'piano', icon: '🎹', label: '피아노' },
  { key: 'scrap', icon: '✂️', label: '도안' },
  { key: 'sky', icon: '🌌', label: '별자리' },
  { key: 'parent', icon: '🔒', label: '엄마아빠' },
];

const UNLOCK_MS = 10 * 60 * 1000; // 엄마 아빠 방은 10분 뒤 자동으로 잠김

export default function App() {
  const { state } = useApp();
  const [tab, setTab] = useState(() => {
    try {
      return sessionStorage.getItem('tab') || 'today';
    } catch {
      return 'today';
    }
  });
  const [unlockedAt, setUnlockedAt] = useState(0);
  const [colorReq, setColorReq] = useState(null);
  const [skyFocus, setSkyFocus] = useState(null);
  const [pianoFull, setPianoFull] = useState(false); // 피아노를 크게: 아래 메뉴 숨기기
  const unlocked = Date.now() - unlockedAt < UNLOCK_MS;

  useEffect(() => {
    try {
      sessionStorage.setItem('tab', tab);
    } catch {
      /* 저장 못 해도 괜찮음 */
    }
    window.scrollTo(0, 0);
  }, [tab]);

  // 등록한 이름으로 앱 제목·홈 화면 이름을 바꾼다 (예: 하늘이의 하루)
  const title = appTitle(state.profile);
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', title);
    const link = document.querySelector('link[rel="manifest"]');
    if (link) {
      const base = new URL('./', window.location.href).href;
      const manifest = {
        name: title,
        short_name: title,
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#fff7fb',
        theme_color: '#ffd6e7',
        icons: [
          { src: `${base}icon.svg`, sizes: 'any', type: 'image/svg+xml' },
          { src: `${base}icon-180.png`, sizes: '180x180', type: 'image/png' },
        ],
      };
      link.href = `data:application/manifest+json,${encodeURIComponent(JSON.stringify(manifest))}`;
    }
  }, [title]);

  const go = (k) => {
    if (k === 'piano') audioContext(); // 효과음을 꺼 두었어도 피아노 소리는 켜지게
    sfx.tap();
    setTab(k);
  };

  const pending = state.history.filter((h) => !h.given).length;

  // 아직 이름을 등록하지 않았으면 먼저 소개 화면부터
  if (!state.profile.name.trim()) return <Welcome onDone={() => setTab('today')} />;

  return (
    <div className={`app tab-${tab} ${tab === 'piano' && pianoFull ? 'full' : ''}`}>
      <main className="main">
        {tab === 'today' && <Today goParent={() => go('parent')} goRecords={() => go('record')} />}
        {tab === 'clock' && <ClockPage />}
        {tab === 'record' && <Records />}
        {tab === 'me' && (
          <Profile
            goSky={(name) => {
              setSkyFocus({ name, at: Date.now() });
              go('sky');
            }}
          />
        )}
        {tab === 'sky' && (
          <div className="sky-wrap">
            <Sky focus={skyFocus} />
          </div>
        )}
        {/* 그림은 다른 탭에 다녀와도 지워지지 않게 늘 붙여 둔다 */}
        <div className="draw-wrap" hidden={tab !== 'draw'}>
          <Draw request={colorReq} />
        </div>
        {tab === 'math' && <MathPage />}
        {tab === 'piano' && <Piano full={pianoFull} setFull={setPianoFull} />}
        {tab === 'scrap' && (
          <Scrap
            onColor={(src) => {
              setColorReq({ src, at: Date.now() });
              go('draw');
            }}
          />
        )}
        {tab === 'parent' &&
          (unlocked ? <Parent onLock={() => setUnlockedAt(0)} /> : <ParentGate onPass={() => setUnlockedAt(Date.now())} />)}
      </main>

      <nav className="tabbar" aria-label="메뉴">
        {TABS.map((t) => (
          <button key={t.key} type="button" className={`tab ${tab === t.key ? 'on' : ''}`} onClick={() => go(t.key)} aria-current={tab === t.key ? 'page' : undefined}>
            <span className="tab-icon">{t.key === 'parent' && unlocked ? '🔓' : t.icon}</span>
            <span className="tab-label">{t.label}</span>
            {t.key === 'parent' && pending > 0 && <span className="count">{pending}</span>}
          </button>
        ))}
      </nav>
    </div>
  );
}
