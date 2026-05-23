# FlatView 초보자 튜토리얼

이 문서는 Electron, Vite, React, TypeScript로 CSV viewer 데스크톱 앱을 따라 만들 수 있도록 설명한다. 목표는 로컬 CSV 파일을 열고, 표로 보고, 숫자 컬럼을 차트로 표시하는 Windows 앱을 이해하는 것이다.

## 1. 앱이 동작하는 큰 흐름

```text
사용자
  -> Open CSV 클릭
  -> renderer가 preload API 호출
  -> preload가 IPC로 main에 요청
  -> main이 파일 선택 창을 열고 CSV를 읽음
  -> renderer가 CSV를 파싱하고 React 화면 갱신
```

Electron 앱은 세 영역으로 나뉜다.

| 영역 | 대표 파일 | 역할 |
| --- | --- | --- |
| main | `src/main/index.ts` | 앱 실행, 창 생성, 메뉴, 파일 읽기 |
| preload | `src/preload/index.mts` | main과 renderer 사이의 안전한 다리 |
| renderer | `src/renderer/App.tsx` | React로 만든 실제 화면 |

Vite는 renderer 개발 서버와 renderer 빌드를 담당한다. TypeScript는 main, preload, renderer 코드를 모두 타입 검사한다.

## 2. 프로젝트 준비와 실행

저장소 루트에서 의존성을 설치한다.

```powershell
npm install
```

개발 중에는 Vite dev server와 Electron을 함께 실행한다.

```powershell
npm run dev
```

빌드된 앱을 실행하려면 다음 명령을 사용한다.

```powershell
npm start
```

`npm start`는 `npm run build`를 먼저 실행한다. `build`는 Electron 쪽 TypeScript 컴파일과 Vite renderer 빌드를 모두 수행한다.

Windows 스크립트에 들어 있는 `set ELECTRON_RUN_AS_NODE=&& electron .`는 현재 터미널에 `ELECTRON_RUN_AS_NODE`가 잡혀 있어도 Electron을 데스크톱 앱 모드로 실행하기 위한 안전장치다.

## 3. package.json에서 흐름 보기

처음에는 스크립트 흐름을 먼저 보는 것이 좋다.

```json
{
  "scripts": {
    "dev": "concurrently -k -s first \"npm:dev:renderer\" \"npm:dev:electron\"",
    "dev:renderer": "vite --host 127.0.0.1",
    "dev:electron": "wait-on tcp:127.0.0.1:5173 && npm run build:electron && set VITE_DEV_SERVER_URL=http://127.0.0.1:5173&& set ELECTRON_RUN_AS_NODE=&& electron .",
    "start": "npm run build && set ELECTRON_RUN_AS_NODE=&& electron .",
    "build:electron": "tsc -p tsconfig.electron.json",
    "build:renderer": "vite build"
  }
}
```

`dev`에서는 Vite가 `http://127.0.0.1:5173`을 열고, Electron은 이 주소를 로드한다. `start`에서는 `dist/renderer/index.html`을 로드한다.

## 4. main process 이해하기

main process의 시작점은 `src/main/index.ts`다. Electron 런타임은 컴파일된 `dist/main/index.js`를 실행한다.

핵심 흐름은 다음과 같다.

```ts
const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", focusMainWindow);
  registerIpcHandlers({ getMainWindow });

  app.whenReady().then(() => {
    createApplicationMenu({ getMainWindow });
    createWindow();
  });
}
```

- `requestSingleInstanceLock()`은 앱이 중복 실행되지 않도록 잠금을 요청한다.
- 잠금을 얻지 못하면 이미 실행 중인 앱이 있으므로 종료한다.
- `"second-instance"`는 사용자가 앱을 다시 실행했을 때 기존 창을 앞으로 가져오기 위해 사용한다.
- `registerIpcHandlers()`는 renderer가 요청할 수 있는 기능을 main에 등록한다.
- `app.whenReady()` 이후에 메뉴와 창을 만든다.

처음 Electron을 배울 때는 `app.whenReady().then(createWindow)` 흐름을 가장 먼저 기억하면 좋다.

## 5. BrowserWindow 만들기

창 생성 코드는 `src/main/app/main-window.ts`에 있다.

```ts
const window = new BrowserWindow({
  width: 1360,
  height: 860,
  minWidth: 980,
  minHeight: 640,
  show: false,
  title: "FlatView",
  webPreferences: {
    preload: APP_PATHS.preloadFile,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: false
  }
});

const rendererSource = getRendererSource({ isPackaged: app.isPackaged });

if (rendererSource.type === "dev-server") {
  window.loadURL(rendererSource.url);
} else {
  window.loadFile(rendererSource.filePath);
}
```

중요한 점은 renderer에서 Node.js API를 직접 쓰지 않는다는 것이다.

- `contextIsolation: true`: preload와 웹 화면의 실행 환경을 분리한다.
- `nodeIntegration: false`: React 화면에서 `fs`, `path` 같은 Node API를 직접 쓰지 못하게 한다.
- `preload`: renderer에 허용할 API만 연결한다.
- `sandbox: false`: ESM preload를 쓰기 위한 설정이다. 대신 원격 콘텐츠를 로드하지 않고 API 노출을 최소화한다.

## 6. preload bridge 이해하기

preload 소스는 `src/preload/index.mts`다. `.mts`를 쓰면 TypeScript가 `.mjs`로 컴파일한다.

```ts
contextBridge.exposeInMainWorld("flatView", {
  openCsvFile: () => ipcRenderer.invoke(IPC_CHANNELS.openCsvDialog),
  onOpenCsvRequest: (callback) => {
    const listener = () => callback();
    ipcRenderer.on(IPC_CHANNELS.menuOpenCsv, listener);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.menuOpenCsv, listener);
  }
});
```

renderer에서는 `window.flatView.openCsvFile()`만 호출한다. `ipcRenderer` 전체를 넘겨주지 않는 이유는 화면 코드가 허용되지 않은 IPC를 마음대로 호출하지 못하게 하기 위해서다.

`window.flatView` 타입은 `src/renderer/shared/flat-view-api.d.ts`에 정의한다. 이렇게 하면 React 코드에서도 자동완성과 타입 검사를 받을 수 있다.

## 7. IPC로 CSV 파일 열기

IPC 채널 이름은 `src/main/ipc/ipc-channels.ts`에 모아 둔다.

```ts
export const IPC_CHANNELS = Object.freeze({
  openCsvDialog: "dialog:open-csv",
  menuOpenCsv: "menu:open-csv"
});
```

핸들러는 `src/main/ipc/register-ipc-handlers.ts`에서 등록한다.

```ts
ipcMain.handle(IPC_CHANNELS.openCsvDialog, () =>
  readSelectedCsvFile({
    dialog,
    ownerWindow: getMainWindow()
  })
);
```

실제 파일 선택과 읽기는 `src/main/services/csv-file-service.ts`가 담당한다. 로컬 파일 접근은 운영체제 권한과 관련된 일이므로 renderer가 아니라 main에 두는 것이 안전하다.

## 8. Vite React renderer 만들기

renderer의 시작점은 `src/renderer/index.html`이다.

```html
<div id="root"></div>
<script type="module" src="/main.tsx"></script>
```

`src/renderer/main.tsx`는 React 앱을 붙인다.

```tsx
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

화면의 대부분은 `src/renderer/App.tsx`에 있다. CSV 상태, 검색어, 정렬 상태, 페이지 번호, 선택한 차트 컬럼을 React state로 관리한다.

```ts
type AppState = {
  dataset: ParsedCsv | null;
  fileName: string;
  query: string;
  sort: { index: number | null; direction: "asc" | "desc" };
  page: number;
  pageSize: number;
  chartType: "bar" | "line" | "scatter";
  xIndex: number | null;
  yIndex: number | null;
  numericColumns: NumericColumn[];
};
```

초보자에게 중요한 포인트는 화면에서 바뀌는 값을 React state에 모으는 것이다. 그러면 검색, 정렬, 페이지, 차트 선택이 바뀔 때 어떤 UI가 다시 계산되는지 따라가기 쉬워진다.

## 9. CSV 파싱

CSV 파서는 `src/shared/csv.ts`에 있다. 이 파일은 renderer와 Node 테스트가 함께 사용한다.

```ts
const dataset = parseCsv(content);
const numericColumns = detectNumericColumns(dataset.rows, dataset.headers);
```

반환 구조는 다음과 비슷하다.

```ts
{
  headers: ["Month", "Revenue", "Cost"],
  rows: [
    { id: 1, cells: ["Jan", "12800", "8200"] }
  ],
  rawRows: [
    ["Month", "Revenue", "Cost"],
    ["Jan", "12800", "8200"]
  ]
}
```

`headers`는 표 헤더와 컬럼 선택에 쓰고, `rows`는 표와 차트 데이터 변환에 쓴다.

## 10. 표와 차트 렌더링

`App.tsx`는 `useMemo`로 필터링, 정렬, 페이지 데이터, 차트 데이터를 계산한다.

```ts
const filteredRows = useMemo(() => {
  return getFilteredRows(state.dataset?.rows ?? [], state.query, state.sort);
}, [state.dataset, state.query, state.sort]);
```

차트 데이터는 숫자 컬럼이 선택된 경우에만 만든다.

```ts
const chartSeries = useMemo(() => {
  if (state.xIndex === null || state.yIndex === null) {
    return [];
  }

  return buildSeries(filteredRows, state.xIndex, state.yIndex).slice(0, 240);
}, [filteredRows, state.xIndex, state.yIndex]);
```

차트는 Recharts를 사용한다. 막대, 선, 산점도는 같은 데이터를 다른 컴포넌트로 렌더링한다.

```tsx
<ResponsiveContainer width="100%" height="100%">
  <BarChart data={data}>
    <Bar dataKey="value" />
  </BarChart>
</ResponsiveContainer>
```

1만 행 CSV가 있어도 차트는 앞쪽 240개 포인트만 사용한다. 표는 페이지네이션으로 자세히 보고, 차트는 경향을 빠르게 보는 용도라고 이해하면 좋다.

## 11. 테스트 작성

테스트는 `tests/csv.test.js`에 있다. Node 내장 테스트 러너를 사용한다.

```powershell
npm test
```

검증하는 내용은 다음과 같다.

- 따옴표 안 쉼표 처리
- `""` 이스케이프 처리
- CRLF/LF 줄바꿈 처리
- 빈 셀 보존
- 후행 빈 줄 무시
- 숫자 컬럼 탐지
- 샘플 CSV 파싱
- 1만 행 CSV 파싱

처음에는 UI 테스트보다 순수 함수 테스트부터 작성하는 편이 쉽다. CSV 파서처럼 입력과 출력이 명확한 코드는 안정성을 빠르게 높여 준다.

## 12. 샘플 CSV 사용

`samples/` 폴더에는 수동 테스트용 CSV가 있다.

| 파일 | 용도 |
| --- | --- |
| `sales.csv` | 기본 차트 확인 |
| `sales-10000.csv` | 1만 행 검색/정렬/페이지네이션 확인 |
| `csv-edge-cases.csv` | 따옴표, 쉼표, 빈 셀 확인 |
| `text-only.csv` | 숫자 컬럼이 없을 때의 빈 차트 상태 확인 |

앱 실행 후 `Open CSV`로 샘플을 열면 주요 기능을 바로 확인할 수 있다.

## 13. 검증과 패키징

개발 중에는 다음 명령으로 상태를 확인한다.

```powershell
npm run verify
npm audit --audit-level=high
```

Windows 배포 파일은 다음 명령으로 만든다.

```powershell
npm run dist
```

산출물은 `release/` 폴더에 생성된다.

```text
release/
  FlatView-Setup-0.1.0-x64.exe
  FlatView-Portable-0.1.0-x64.exe
  win-unpacked/
```

## 14. 처음부터 따라 만들 때 추천 순서

1. `package.json`에 Electron, Vite, TypeScript 스크립트를 만든다.
2. `src/main/index.ts`에서 `app.whenReady().then(createWindow)` 흐름을 만든다.
3. `BrowserWindow`가 Vite dev server 또는 `dist/renderer/index.html`을 로드하게 한다.
4. `src/preload/index.mts`에서 `contextBridge`로 작은 API 하나를 노출한다.
5. React renderer에서 버튼 클릭 시 preload API를 호출한다.
6. main에서 파일 선택 대화상자를 열고 CSV 텍스트를 반환한다.
7. `src/shared/csv.ts`에 CSV 파서를 만들고 테스트를 추가한다.
8. React state로 표 검색, 정렬, 페이지네이션을 구현한다.
9. 숫자 컬럼을 탐지하고 Recharts로 차트를 그린다.
10. 샘플 CSV, 사용자 가이드, 개발자 가이드를 정리한다.
11. `npm run verify`와 `npm run dist`로 검증과 패키징을 끝낸다.
