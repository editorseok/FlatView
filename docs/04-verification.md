# FlatView 검증 기록

## 1. 검증 기준

초기 버전은 다음 조건을 만족하면 통과로 본다.

- `src/shared/csv.ts`가 `parseCsv`, `detectNumericColumns`, `buildSeries`, `summarizeColumn`을 제공한다.
- `src/main/index.ts`는 TypeScript/ESM main 진입점으로 작성되고 `dist/main/index.js`로 컴파일된다.
- `src/preload/index.mts`는 제한된 ESM preload bridge로 작성되고 `dist/preload/index.mjs`로 컴파일된다.
- renderer는 Vite React TypeScript 앱으로 작성되고 `dist/renderer`로 빌드된다.
- `parseCsv(input)`은 `{ headers, rows, rawRows }` 구조를 반환한다.
- `rawRows`는 원본 CSV의 행/셀 구조를 문자열 배열로 보존한다.
- `headers`는 빈 헤더와 중복 헤더를 화면 표시 가능한 이름으로 정규화한다.
- `rows`는 표 렌더링과 차트 변환에 사용할 수 있는 `{ id, cells }` 배열이다.
- 따옴표로 감싼 쉼표, 이스케이프 따옴표, CRLF/LF, 빈 셀, 후행 빈 줄이 올바르게 처리된다.
- `detectNumericColumns(rows, headers)`는 차트 Y축 후보 컬럼 메타데이터를 반환한다.
- 비어 있는 셀은 숫자 컬럼 판별에서 불리하게 처리하지 않는다.
- 텍스트 중심 컬럼은 숫자 컬럼 후보에서 제외된다.
- renderer는 숫자 컬럼이 없을 때 차트 영역을 빈 상태로 유지한다.

## 2. 실행 명령

TypeScript 빌드:

```powershell
npm run build:electron
```

전체 앱 빌드:

```powershell
npm run build
```

CSV 단위 테스트:

```powershell
npm test
```

프로젝트 구조 검증:

```powershell
npm run check
```

전체 검증:

```powershell
npm run verify
```

개발 실행:

```powershell
npm start
```

자동화 셸에서 `ELECTRON_RUN_AS_NODE`가 설정되어 있으면 Electron이 Node 모드로 실행될 수 있으므로, npm 실행 스크립트는 TypeScript 빌드 후 `set ELECTRON_RUN_AS_NODE=&& electron .`로 해당 값을 제거하고 Electron을 실행한다.

ESM preload 검증:

- `src/preload/index.mts` 소스와 `dist/preload/index.mjs` 출력을 사용한다.
- `contextIsolation: true`를 유지한다.
- `nodeIntegration: false`를 유지한다.
- Electron의 ESM preload 제약 때문에 `sandbox: false`를 사용한다.

Windows 패키징:

```powershell
npm run dist
```

## 3. 합격 조건

- `npm test`가 종료 코드 `0`으로 완료된다.
- `npm run check`가 필수 앱/문서 파일을 모두 찾는다.
- 개발 실행에서 앱 창이 열리고 `Open CSV`, `Sample`, 검색, 정렬, 페이지 이동, 차트 컨트롤이 동작한다.
- 패키징 환경에서는 `release/` 아래에 Windows 설치형 또는 portable 산출물이 생성된다.
- 설치형과 portable 산출물은 서로 다른 파일명을 사용한다.
- `samples/`의 CSV 파일은 테스트와 수동 검증에 사용할 수 있다.
- `samples/sales-10000.csv`는 1만 데이터 행을 포함한다.

## 4. 수동 검증 체크리스트

- [ ] Windows 11에서 `npm start`로 앱이 실행된다.
- [ ] `Open CSV` 버튼으로 로컬 CSV 파일을 열 수 있다.
- [ ] `Sample` 버튼으로 샘플 데이터가 표시된다.
- [ ] 헤더, 행 수, 컬럼 수, 숫자 컬럼 수가 갱신된다.
- [ ] 표 검색과 컬럼 정렬이 동작한다.
- [ ] X축/Y축 선택 후 막대, 선, 산점도 차트가 표시된다.
- [ ] 숫자 컬럼이 없는 CSV도 앱이 중단되지 않는다.
- [ ] 잘못된 따옴표 CSV는 오류 메시지를 표시한다.
- [ ] 패키징된 앱에서도 CSV 열기가 동작한다.

## 5. 알려진 리스크

- 초기 버전은 UTF-8 텍스트 읽기를 기본으로 한다. CP949/EUC-KR CSV는 추후 인코딩 선택 기능이 필요할 수 있다.
- 매우 큰 CSV는 표 페이지네이션으로 렌더링 부담을 낮췄지만, 파싱 자체는 렌더러에서 수행한다.
- 구분자는 쉼표를 기준으로 한다. TSV 파일은 파일 선택 목록에 포함되어 있으나 탭 구분 파싱은 별도 확장이 필요하다.
- 차트는 표시 품질을 위해 필터링된 데이터 중 앞쪽 240개 포인트만 그린다.
