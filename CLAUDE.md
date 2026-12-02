# CLAUDE.md — 나의 하루 (아이패드용 아이 하루 계획표)

이 저장소에서 일하는 Claude를 위한 안내예요. 작업 전에 끝까지 읽어 주세요.

## 꼭 지킬 규칙

1. **사용자에게는 항상 한국어로 답해요.** (진행 상황, 질문, 마무리 모두)
2. **이 저장소는 공개(public)예요. 아이의 실명·사진·생일·유치원 등 개인정보를 코드, 주석, 커밋 메시지, README 어디에도 넣지 마세요.**
   - 아이 이름은 앱 안에서 등록하는 방식이에요. 코드에는 이름이 필요 없어요.
   - 예시가 필요하면 `하늘이`, `김하늘` 같은 가상의 이름을 써요.
3. **저작권 캐릭터(티니핑 등)를 그리거나 따라 만들지 마세요.** 대신 직접 디자인한 캐릭터(`src/components/SantaArt.jsx`의 반짝이 요정 친구들)를 쓰거나, 엄마 아빠가 앱에서 올리는 사진 기능을 써요.
   - 노래도 마찬가지예요. `src/data/songs.js`에는 **저작권이 끝난 곡의 멜로디만** 넣고 가사는 넣지 않아요. 요즘 만화·가요 악보는 사용자가 앱에서 사진으로 올리거나 직접 만들어요.
4. 사용자는 7살 아이의 부모예요. 화면 글은 **아이가 읽기 쉬운 말**로, 버튼은 **크게**(아이패드 손가락 기준, 최소 44~52px), 소리·읽어 주기(🔊)를 활용해요.
5. 서버나 DB는 없어요. **모든 데이터는 아이패드 브라우저의 IndexedDB에만** 저장돼요. 백엔드를 추가하자고 먼저 제안하지 마세요(사용자가 원할 때만).

## 기술 구성

- React 18 + Vite 5, 라우터 없음(탭 상태로 화면 전환), 외부 UI 라이브러리 없음
- 상태: `src/lib/state.jsx` — 전체 상태를 하나의 객체로 들고 `update(draft => {...})`로 고쳐요(내부에서 structuredClone). 250ms 뒤 IndexedDB `kv` 저장소의 `state` 키에 저장
- 이미지(사진, 그림, 도안)는 상태에 넣지 않고 `img:<id>` 키로 따로 저장 (`src/lib/image.js`의 `saveImage`, `useImage`)
- 정적 배포 + 서비스 워커(`public/sw.js`)로 오프라인 동작, `vite.config.js`의 `base: './'`

### 상태(데이터) 모양을 바꿀 때

- 이미 아이패드에 저장된 데이터가 있어요. **필드 이름을 바꾸거나 지우지 말고, 새 필드는 추가만** 하세요.
- 새 필드는 `initialState()`에 기본값을 넣으면 `hydrate()`가 예전 데이터에 자동으로 채워 줘요. (`profile`, `schedule`, `settings`는 한 단계 안쪽까지 합쳐짐. 더 깊은 객체를 추가하면 `hydrate`도 같이 고치세요.)

## 폴더 안내

| 화면 | 파일 |
|---|---|
| 탭 메뉴, 첫 실행 분기, 앱 제목 | `src/App.jsx`, `src/pages/Welcome.jsx` |
| ☀️ 오늘(체크·선물 뽑기·일기) | `src/pages/Today.jsx`, `src/components/Diary.jsx` |
| 🎅 선물 뽑기 화면 | `src/components/Gacha.jsx`, `src/components/SantaArt.jsx`, `src/components/Confetti.jsx` |
| 🕐 원형 시간표 | `src/components/CircleClock.jsx`, `src/pages/ClockPage.jsx` |
| 📅 기록·통계 | `src/pages/Records.jsx`, `src/lib/records.js` |
| 🧒 나(프로필·별자리·띠) | `src/pages/Profile.jsx`, `src/data/zodiac.js` |
| 🎨 그림·바다/우주 보내기 | `src/pages/Draw.jsx`, `src/components/Aquarium.jsx` |
| 🎹 피아노(따라 치기·악보 사진·악보 만들기) | `src/pages/Piano.jsx`, `src/components/Keyboard.jsx`, `src/components/SheetMusic.jsx`, `src/lib/piano.js`, `src/data/songs.js` |
| 🧮 수학(연산 학습지·비법·인쇄) | `src/pages/MathPage.jsx`, `src/components/MathArt.jsx`(문제·비법 그림), `src/components/MathPrint.jsx`(종이 학습지), `src/lib/math.js`(단원·문제·비법 만들기), `src/pages/ParentMath.jsx`(부모용 기록) |
| ✂️ 도안함 | `src/pages/Scrap.jsx` |
| 🌌 별자리 하늘 지도 | `src/pages/Sky.jsx`, `src/lib/sky.js`, `src/data/stars.js` |
| 🔒 엄마아빠 방 | `src/pages/Parent.jsx`, `src/pages/ParentChances.jsx`, `src/pages/Planner.jsx`, `src/components/ParentGate.jsx` |
| 특별한 날·찬스·이름 규칙 | `src/lib/special.js` |
| 기본 선물·예시 시간표·기본 도안 | `src/data/presets.js` |
| 시간 계산, 이름 뒤 '이' 붙이기 | `src/lib/time.js` |
| 디자인(색·크기·애니메이션) | `src/styles.css` (색은 `:root` 변수) |

## 명령

```bash
npm install
npm run dev     # http://localhost:5180
npm run build   # 작업이 끝나면 반드시 빌드가 통과하는지 확인
```

## 배포

- `main` 브랜치에 올라가면 GitHub Actions(`.github/workflows/deploy.yml`)가 빌드해서 GitHub Pages에 자동 배포해요. (1~2분)
- 주소: https://syj9530claude.github.io/my-day-planner/
- 클라우드 세션에서 브랜치·PR로 작업했다면, 사용자에게 **PR을 합치면(Merge) 배포된다**고 알려 주세요.
- 배포 후 아이패드에서는 홈 화면 앱을 완전히 껐다 켜면 새 버전이 나와요.
- 서비스 워커 캐시 구조(`public/sw.js`의 `CACHE` 이름)를 크게 바꿀 때는 이름 버전을 올려요(`myday-v1` → `myday-v2`).

## 작업이 끝나면

1. `npm run build` 통과 확인
2. 가능하면 브라우저에서 아이패드 크기(가로 1180×820, 세로 820×1180)로 화면 확인
3. 바뀐 점을 사용자에게 한국어로, 아이 부모가 이해하기 쉽게 정리
