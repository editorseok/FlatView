# FlatView 개발자 가이드

## 1. 개발 방향

FlatView는 Electron, Vite, React, TypeScript, ESM을 기준으로 구성한다. 앱은 로컬 CSV를 다루는 데 집중하며, 파일 접근은 main 프로세스에 두고 화면은 Vite React renderer가 담당한다.

- main: 앱 생명주기, 창, 메뉴, IPC, 로컬 파일 읽기
- preload: renderer에 노출하는 제한된 bridge API
- renderer: React UI, 표 상태, 필터, 정렬, 페이지네이션, Recharts 차트
- shared: CSV 파서처럼 Node 테스트와 renderer가 함께 쓰는 순수 TypeScript 로직

Electron은 `dist/main/index.js`를 실행한다. Vite는 renderer 소스를 `dist/renderer/`에 빌드한다.

## 2. 실행 산출물

| 영역 | 소스 | 산출물 |
| --- | --- | --- |
| main | `src/main/index.ts` | `dist/main/index.js` |
| preload | `src/preload/index.mts` | `dist/preload/index.mjs` |
| renderer | `src/renderer/main.tsx` | `dist/renderer/index.html` |
| shared | `src/shared/csv.ts` | `dist/shared/csv.js` |

개발 모드에서는 Vite dev server를 띄우고 Electron이 `VITE_DEV_SERVER_URL`을 로드한다. 일반 실행과 패키징에서는 `dist/renderer/index.html`을 로드한다.

렌더러 로드 기준은 `src/main/config/app-paths.ts`의 `getRendererSource()`에 있다. 결과가 `{ type: "dev-server" }`이면 `loadURL()`로 Vite dev server를 열고, `{ type: "static-file" }`이면 `loadFile()`로 빌드된 HTML을 연다.

## 3. 디렉터리 구조

```text
src/
  main/
    app/
      application-menu.ts
      main-window.ts
    config/
      app-paths.ts
    ipc/
      ipc-channels.ts
      register-ipc-handlers.ts
    services/
      csv-file-service.ts
    index.ts
  preload/
    index.mts
  renderer/
    App.tsx
    main.tsx
    index.html
    shared/
      flat-view-api.d.ts
      formatters.ts
    styles/
      app.css
  shared/
    csv.ts
```

`renderer` 안에서는 React 컴포넌트와 화면 전용 유틸을 관리한다. CSV 파서처럼 테스트와 화면이 함께 사용하는 코드는 `src/shared/`에 둔다.

## 4. 주요 명령

```powershell
npm install
npm run dev
npm start
```

- `npm run dev`: Vite dev server와 Electron을 함께 실행한다.
- `npm start`: Electron main/preload와 renderer를 모두 빌드한 뒤 Electron을 실행한다.
- `npm run build:electron`: main, preload, shared TypeScript를 `dist/`에 컴파일한다.
- `npm run build:renderer`: Vite로 React renderer를 `dist/renderer/`에 빌드한다.
- `npm run typecheck`: Electron 쪽 TypeScript와 renderer TypeScript를 모두 검사한다.
- `npm run verify`: 타입 검사, CSV 테스트, renderer 빌드, 프로젝트 구조 검사를 실행한다.

Windows 스크립트의 `set ELECTRON_RUN_AS_NODE=&& electron .`는 현재 셸에 `ELECTRON_RUN_AS_NODE`가 잡혀 있어도 Electron이 Node 모드가 아니라 데스크톱 앱 모드로 실행되도록 값을 비운다.

## 5. 앱 생명주기

`src/main/index.ts`는 Electron 권장 흐름을 따른다.

1. `app.requestSingleInstanceLock()`으로 중복 실행을 제어한다.
2. `registerIpcHandlers()`로 renderer 요청을 받을 IPC 핸들러를 등록한다.
3. `app.whenReady()` 이후 애플리케이션 메뉴와 `BrowserWindow`를 만든다.
4. `activate`에서 창이 없으면 새 창을 만든다.
5. Windows/Linux에서는 `window-all-closed`에서 앱을 종료한다.

창 생성은 `src/main/app/main-window.ts`에 모아 두었다. 개발 모드에서는 Vite dev server URL을 로드하고, 빌드 모드에서는 정적 HTML을 로드한다.

## 6. Preload와 IPC

`src/preload/index.mts`는 `contextBridge.exposeInMainWorld()`로 `window.flatView`만 노출한다.

```ts
window.flatView.openCsvFile();
window.flatView.onOpenCsvRequest(callback);
```

renderer는 `ipcRenderer`나 Node.js API를 직접 알 필요가 없다. 새 IPC 기능을 추가할 때는 다음 파일을 함께 수정한다.

- `src/main/ipc/ipc-channels.ts`: 채널 이름 정의
- `src/main/ipc/register-ipc-handlers.ts`: main 쪽 핸들러 등록
- `src/preload/index.mts`: renderer에 노출할 함수 추가
- `src/renderer/shared/flat-view-api.d.ts`: `window.flatView` 타입 보강

## 7. Renderer 구조

renderer는 Vite React 앱이다.

- `src/renderer/index.html`: Vite HTML 진입점
- `src/renderer/main.tsx`: React root 생성
- `src/renderer/App.tsx`: CSV 열기, 상태 관리, 표, 차트 UI
- `src/renderer/styles/app.css`: 화면 스타일
- `src/renderer/shared/formatters.ts`: 숫자 포맷 등 화면 유틸

`App.tsx`는 React state와 `useMemo`를 사용해 검색, 정렬, 페이지네이션, 차트 데이터 변환 비용을 관리한다. 차트는 Recharts의 `ResponsiveContainer`, `BarChart`, `LineChart`, `ScatterChart`를 사용한다.

## 8. 테스트와 검증

```powershell
npm run typecheck
npm test
npm run build
npm run verify
npm audit --audit-level=high
```

`npm test`는 Electron 쪽 TypeScript를 먼저 빌드한 뒤 Node 내장 테스트 러너로 `tests/csv.test.js`를 실행한다. 테스트는 `dist/shared/csv.js`를 import하므로 실제 컴파일 산출물을 검증한다.

샘플 CSV는 `samples/`에 있다.

- `sales.csv`: 기본 차트 확인
- `sales-10000.csv`: 1만 행 표/검색/페이지네이션 확인
- `csv-edge-cases.csv`: 따옴표, 쉼표, 빈 셀 확인
- `text-only.csv`: 숫자 컬럼이 없을 때의 빈 차트 상태 확인

## 9. 패키징

```powershell
npm run dist
```

패키징 과정은 아이콘 생성, 검증, Electron Builder 실행 순서로 진행된다. 산출물은 `release/`에 생성된다.

- `release/FlatView-Setup-0.1.0-x64.exe`
- `release/FlatView-Portable-0.1.0-x64.exe`
- `release/win-unpacked/`

## 10. 새 기능 추가 위치

- CSV 읽기 정책 변경: `src/main/services/csv-file-service.ts`
- 메뉴 동작 변경: `src/main/app/application-menu.ts`
- IPC 기능 추가: `src/main/ipc/*`, `src/preload/index.mts`, `src/renderer/shared/flat-view-api.d.ts`
- 표/필터/차트 UI 변경: `src/renderer/App.tsx`
- 화면 스타일 변경: `src/renderer/styles/app.css`
- CSV 파싱 규칙 변경: `src/shared/csv.ts`, `tests/csv.test.js`

## 11. 보안 체크

- renderer에서 `fs`, `path`, `ipcRenderer`를 직접 사용하지 않는다.
- preload는 필요한 함수만 감싸서 노출한다.
- `contextIsolation: true`, `nodeIntegration: false`를 유지한다.
- ESM preload 때문에 `sandbox: false`를 사용하므로 외부 URL과 원격 스크립트 로드를 추가하지 않는다.
- IPC 채널 이름은 상수로 관리하고 임의 문자열 호출을 늘리지 않는다.
