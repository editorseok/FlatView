# FlatView 아키텍처

## 1. 전체 구조

FlatView는 Electron의 main, preload, renderer 프로세스를 분리해 구성한다. main 프로세스는 앱 생명주기와 로컬 파일 접근을 담당하고, preload는 안전한 IPC 경계를 제공하며, renderer는 Vite React 앱으로 사용자 인터페이스와 데이터 시각화를 담당한다.

```text
사용자
  |
  v
Renderer UI
  |
  | window.flatView.openCsvFile()
  v
Preload API
  |
  | ipcRenderer.invoke("dialog:open-csv")
  v
Main Process
  |
  | dialog.showOpenDialog, fs.readFile
  v
Local CSV File
```

## 2. 프로세스별 책임

### 2.1 Main 프로세스

Main 프로세스는 운영체제와 맞닿은 작업을 담당한다. 소스 진입점은 `src/main/index.ts`이며, TypeScript 컴파일 후 Electron은 `dist/main/index.js`를 실행한다. 앱 시작 흐름은 Electron 공식 튜토리얼의 권장 패턴에 맞춰 `app.whenReady().then(createWindow)`를 중심으로 구성한다.

- Electron 앱 초기화
- `BrowserWindow` 생성
- Windows 파일 선택 대화상자 실행
- 사용자가 선택한 CSV 파일 읽기
- IPC 핸들러 등록
- 앱 종료, 창 닫기 등 생명주기 처리

Main 프로세스는 렌더러에서 전달받은 임의 경로를 무조건 읽지 않는다. 기본 흐름은 main 프로세스가 직접 파일 선택 대화상자를 열고, 사용자가 선택한 파일만 읽는 방식으로 제한한다.

### 2.2 Preload 스크립트

Preload는 main과 renderer 사이의 좁은 API 계층이다. 소스는 `src/preload/index.mts`이며, TypeScript 컴파일 후 `dist/preload/index.mjs`로 실행된다. Electron의 sandboxed preload는 ESM import를 지원하지 않으므로, 이 앱은 `contextIsolation: true`와 `nodeIntegration: false`를 유지한 상태에서 ESM preload를 위해 `sandbox: false`를 사용한다.

- `contextBridge.exposeInMainWorld`로 제한된 API만 노출
- `ipcRenderer.invoke` 호출을 감싼 함수 제공
- 렌더러에 Node.js, `ipcRenderer`, `fs` 전체를 직접 노출하지 않음

예상 API 형태:

```ts
window.flatView = {
  openCsvFile: () => Promise<CsvOpenResult>,
  onOpenCsvRequest: (callback) => () => void
}
```

### 2.3 Renderer

Renderer는 Vite + React + TypeScript로 구성되며 화면 상태와 사용자 상호작용을 담당한다.

- 빈 상태, 로딩 상태, 오류 상태 표시
- CSV 테이블 렌더링
- 컬럼 선택 UI 제공
- Recharts 기반 차트 렌더링
- 파싱 결과와 차트 상태 관리

Renderer는 로컬 파일 시스템에 직접 접근하지 않는다. 모든 파일 접근은 preload를 통해 main 프로세스에 요청한다.

### 2.4 Renderer 로드 방식

FlatView는 실행 방식에 따라 renderer를 다르게 로드한다.

| 실행 방식 | 명령 | 로드 방식 |
| --- | --- | --- |
| 개발 | `npm run dev` | Vite dev server URL을 `BrowserWindow.loadURL()`로 로드 |
| 로컬 production 실행 | `npm start` | 빌드된 `dist/renderer/index.html`을 `BrowserWindow.loadFile()`로 로드 |
| 배포 패키지 | `npm run dist` 결과물 | 패키지 안의 `dist/renderer/index.html`을 `BrowserWindow.loadFile()`로 로드 |

구분 기준은 `VITE_DEV_SERVER_URL`과 `app.isPackaged`다. `VITE_DEV_SERVER_URL`이 있고 패키징 앱이 아닐 때만 dev server를 사용한다. 패키징된 앱은 환경 변수가 남아 있어도 항상 정적 파일을 로드한다.

## 3. 보안 설정

`BrowserWindow`는 다음 설정을 기본값으로 사용한다.

```ts
webPreferences: {
  preload: APP_PATHS.preloadFile,
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: false
}
```

보안 원칙:

- `contextIsolation: true`로 렌더러 전역과 preload 컨텍스트를 분리한다.
- `nodeIntegration: false`로 렌더러에서 Node.js API 사용을 차단한다.
- ESM preload 제약 때문에 `sandbox: false`를 사용한다. 대신 원격 콘텐츠를 로드하지 않고 preload 노출 API를 최소화한다.
- `enableRemoteModule`은 사용하지 않는다.
- 외부 URL 로드와 임의 스크립트 삽입을 허용하지 않는다.
- IPC 채널은 명시적으로 정의한 이름만 사용한다.

## 4. IPC 설계

초기 버전의 핵심 IPC는 CSV 파일 열기와 메뉴 이벤트 전달이다.

| 채널 | 방향 | 설명 |
| --- | --- | --- |
| `dialog:open-csv` | renderer -> main | 파일 선택 대화상자를 열고 선택된 CSV를 읽어 반환 |
| `menu:open-csv` | main -> renderer | 메뉴의 파일 열기 명령을 현재 창에 전달 |

응답 타입 예시:

```ts
type CsvOpenResult =
  | {
      canceled: false;
      fileName: string;
      filePath: string;
      content: string;
    }
  | {
      canceled: true;
    };
```

렌더러에 전체 파일 경로를 표시할지는 UI 정책에 따라 결정한다. 개인정보 노출을 줄이기 위해 기본 화면에는 파일명만 표시하고, 필요 시 상세 정보 영역에서 경로를 보여주는 방식을 권장한다.

## 5. 로컬 파일 처리

파일 처리 흐름:

1. 사용자가 renderer에서 파일 열기 버튼을 누른다.
2. preload API가 `dialog:open-csv` IPC를 호출한다.
3. main 프로세스가 `dialog.showOpenDialog`를 실행한다.
4. 사용자가 선택한 첫 번째 파일을 `fs.readFile`로 읽는다.
5. main 프로세스가 파일명과 원문 텍스트를 renderer에 반환한다.
6. renderer가 CSV를 파싱하고 표/차트 상태를 갱신한다.

파일 선택 옵션:

```ts
{
  properties: ["openFile"],
  filters: [
    { name: "CSV Files", extensions: ["csv"] },
    { name: "All Files", extensions: ["*"] }
  ]
}
```

인코딩은 초기 버전에서 UTF-8을 기본으로 한다. 추후 필요하면 EUC-KR/CP949 감지나 사용자가 인코딩을 선택하는 기능을 추가할 수 있다.

## 6. CSV 파서 구조

CSV 파싱은 초기 버전에서 앱 내부의 `src/shared/csv.ts` 모듈이 담당한다. 외부 CDN이나 원격 스크립트를 사용하지 않고, renderer와 Node 테스트가 같은 파서를 공유한다.

## 6. 모듈 구조

```text
src/
  main/
    app/        # 창과 메뉴
    config/     # 앱 경로
    ipc/        # IPC 채널과 핸들러 등록
    services/   # OS 파일 접근
    index.ts    # main ESM/TypeScript 진입점
  preload/
    index.mts   # ESM preload bridge source
  renderer/
    App.tsx     # React 앱 루트
    main.tsx    # Vite React 진입점
    shared/     # renderer 전용 유틸과 Window 타입
    styles/     # CSS
  shared/       # Node 테스트와 renderer가 공유하는 순수 TypeScript 로직
```

권장 책임 분리:

- `parseCsv(text)`는 원문 문자열을 받아 `{ headers, rows, rawRows }` 구조를 반환한다.
- 파싱 오류는 UI에서 표시 가능한 오류 객체로 변환한다.
- 빈 파일, 헤더 없음, 행 길이 불일치 등 경계 조건을 명시적으로 처리한다.

데이터 모델 예시:

```ts
type CsvData = {
  headers: string[];
  rows: Array<{ id: number; cells: string[] }>;
  rawRows: string[][];
};
```

파서 처리 기준:

- 따옴표로 감싼 쉼표 처리
- 따옴표 내부 줄바꿈 처리
- 빈 값 처리
- 브라우저 렌더러 환경에서 사용 가능
- TypeScript 타입 지원 또는 타입 정의 제공

## 7. 표 렌더링 구조

표 컴포넌트는 CSV 데이터 모델을 입력으로 받아 헤더와 행을 표시한다.

권장 구성:

- `DataTable`: 전체 표 영역과 스크롤 컨테이너
- `TableHeader`: 컬럼 헤더
- `TableRows`: 행 렌더링
- `EmptyState`: 파일 미선택 상태
- `ErrorState`: 파싱 또는 파일 읽기 실패 상태

대용량 CSV 대응:

- 초기 구현은 React 컴포넌트 기반 테이블로 시작한다.
- 렌더링 성능 문제가 확인되면 가상 스크롤을 적용한다.
- 데이터 파싱과 차트 데이터 변환은 렌더링 루프 안에서 반복 계산하지 않는다.

## 8. 차트 구조

차트는 CSV 데이터와 사용자가 선택한 컬럼을 기반으로 별도 데이터셋을 만들어 렌더링한다.

차트 상태 예시:

```ts
type ChartState = {
  xColumn: string | null;
  yColumn: string | null;
  chartType: "line" | "bar";
};
```

차트 데이터 변환:

1. X축 컬럼 값을 라벨로 사용한다.
2. Y축 컬럼 값을 숫자로 변환한다.
3. 숫자로 변환할 수 없는 행은 제외하거나 누락 값으로 처리한다.
4. 유효한 데이터가 부족하면 차트 대신 안내 상태를 표시한다.

현재 구현은 React 생태계에서 널리 쓰이는 Recharts를 사용한다. 차트 라이브러리 선택 기준:

- Electron renderer에서 안정적으로 동작
- React 또는 선택한 UI 프레임워크와 통합 용이
- 반응형 크기 조절 지원
- 선 그래프와 막대 그래프 지원

## 9. 오류 처리 전략

주요 오류와 처리 방식:

| 상황 | 처리 |
| --- | --- |
| 사용자가 파일 선택 취소 | 기존 화면 유지 또는 빈 상태 유지 |
| 파일 읽기 실패 | 오류 메시지 표시 |
| 빈 CSV | "표시할 데이터가 없습니다" 상태 표시 |
| 헤더 파싱 실패 | CSV 형식 오류 표시 |
| 숫자 데이터 부족 | 차트 영역에 안내 메시지 표시 |

오류는 앱 전체를 중단시키지 않고 해당 영역에서 복구 가능한 상태로 표시한다.

## 10. 테스트 관점

우선 테스트 대상:

- CSV 파서의 정상/오류 케이스
- 숫자 컬럼 판별 및 차트 데이터 변환
- IPC 응답 타입 처리
- 파일 선택 취소 시 상태 유지
- 빈 파일, 헤더만 있는 파일, 따옴표 포함 CSV 처리

렌더러 UI는 핵심 사용자 흐름 중심으로 테스트한다.
