import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { StateProvider } from './lib/state';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StateProvider>
      <App />
    </StateProvider>
  </React.StrictMode>,
);

// 배포한 뒤에는 오프라인에서도 열리도록 서비스 워커 등록
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// 저장 공간을 브라우저가 함부로 지우지 않게 요청
navigator.storage?.persist?.().catch(() => {});
