import { useState } from 'react';
import { useApp } from '../lib/state';
import { sfx, speak } from '../lib/sound';
import { ProfileForm } from './Profile';

// 처음 열었을 때: 이름을 등록하기 전까지 보여 주는 소개 화면
export default function Welcome({ onDone }) {
  const { state, update } = useApp();
  const [step, setStep] = useState(0);

  if (step === 0) {
    return (
      <div className="welcome">
        <div className="welcome-card">
          <div className="welcome-emoji" aria-hidden="true">
            <span>🌈</span>
            <span>⭐</span>
            <span>🎁</span>
          </div>
          <h1>반가워요! 👋</h1>
          <p>
            여기는 나만의 하루 계획표예요.
            <br />
            먼저 나를 소개해 줄래요?
          </p>
          <button
            type="button"
            className="btn huge pulse"
            onClick={() => {
              sfx.tap();
              speak('반가워요! 먼저 이름을 알려 줄래요?');
              setStep(1);
            }}
          >
            시작하기 ✨
          </button>
          <p className="muted small">엄마 아빠랑 같이 써 보세요. 이름만 넣어도 시작할 수 있어요.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="main welcome-form">
      <h1 className="page-title">✏️ 나를 소개해요</h1>
      <p className="muted">별표(*)가 있는 이름만 꼭 넣으면 돼요. 나머지는 나중에 ‘나’ 탭에서 더 넣을 수 있어요.</p>
      <ProfileForm
        profile={state.profile}
        saveLabel="다 했어요! 🎉"
        onSave={(next) => {
          update((s) => {
            s.profile = next;
          });
          sfx.fanfare();
          speak(`반가워요, ${next.nickname || next.name}! 이제 시작해 볼까요?`);
          window.scrollTo(0, 0);
          onDone();
        }}
      />
    </div>
  );
}
