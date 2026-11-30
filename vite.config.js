import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' → 빌드 결과물을 어떤 주소(하위 폴더, 정적 호스팅)에 올려도 동작
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5180, host: true },
});
