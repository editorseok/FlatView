# FlatView 배포 문서

## 1. 대상 환경

FlatView의 초기 배포 대상은 Windows 11 데스크톱 환경이다.

권장 개발 환경:

- Windows 11
- Node.js LTS
- npm 또는 프로젝트에서 채택한 패키지 매니저
- Git

## 2. 개발 실행

저장소 루트에서 의존성을 설치한다.

```powershell
npm install
```

Electron 개발 실행 명령을 실행한다.

```powershell
npm start
```

동일한 실행을 선호하는 경우 다음 별칭도 사용할 수 있다.

```powershell
npm run dev
```

`npm start`와 `npm run dev`는 먼저 TypeScript를 `dist/`로 컴파일한 뒤 `set ELECTRON_RUN_AS_NODE=&& electron .` 형식으로 실행된다. 이 명령은 실행 전에 `ELECTRON_RUN_AS_NODE` 환경 변수를 제거해 Electron이 Node 모드가 아닌 데스크톱 앱 모드로 실행되도록 한다.

개발 실행 확인 항목:

- 앱 창이 열린다.
- 파일 열기 버튼으로 Windows 파일 선택 대화상자가 열린다.
- CSV 파일을 선택하면 표가 표시된다.
- 컬럼을 선택하면 차트가 표시된다.

## 3. 테스트

전체 테스트 명령:

```powershell
npm test
```

권장 테스트 범위:

- CSV 파서 단위 테스트
- 차트 데이터 변환 단위 테스트
- 렌더러 상태 전환 테스트
- main/preload IPC 계약 테스트
- Windows에서 실제 CSV 파일 열기 수동 테스트

수동 테스트용 CSV 예시:

```csv
date,sales,region
2026-01-01,120,Seoul
2026-01-02,145,Busan
2026-01-03,98,Incheon
```

핵심 수동 테스트 시나리오:

1. 정상 CSV 파일을 열어 표가 표시되는지 확인한다.
2. X축을 `date`, Y축을 `sales`로 선택해 차트가 표시되는지 확인한다.
3. 빈 CSV 파일을 열었을 때 앱이 중단되지 않는지 확인한다.
4. 따옴표와 쉼표가 포함된 CSV가 올바르게 파싱되는지 확인한다.
5. 숫자가 아닌 컬럼을 Y축으로 선택했을 때 안내 상태가 표시되는지 확인한다.
6. 파일 선택을 취소했을 때 앱 상태가 깨지지 않는지 확인한다.

## 4. 패키징

Windows 배포 파일 생성 명령:

```powershell
npm run dist
```

테스트를 생략하고 패키징만 실행해야 하는 경우:

```powershell
npm run package:win
```

패키징 단계에서 확인할 항목:

- main, preload, renderer 산출물이 모두 포함된다.
- `dist/main/index.js` ESM 진입점이 포함된다.
- `dist/preload/index.mjs` ESM preload bridge가 포함된다.
- Vite가 생성한 `dist/renderer` React 앱이 포함된다.
- TypeScript 소스가 `dist/`로 컴파일된 뒤 패키징된다.
- `nodeIntegration`이 비활성화되어 있다.
- preload 경로가 패키징 후에도 올바르게 해석된다.
- 앱 아이콘과 제품명이 반영된다.
- Windows 설치 파일 또는 실행 파일이 생성된다.

## 5. 산출물 위치

빌드/패키징 산출물 위치는 사용하는 도구에 따라 달라질 수 있다.

권장 기본 위치:

```text
dist/
release/
```

이 프로젝트의 Electron Builder 설정은 다음 위치에 Windows 산출물을 생성한다.

```text
release/
```

예상 산출물:

- `FlatView-Setup-<version>-x64.exe`
- `FlatView-Portable-<version>-x64.exe`
- `win-unpacked/`

최종 프로젝트 설정에서 실제 산출물 경로가 확정되면 이 문서의 경로를 패키징 설정과 일치하도록 갱신한다.

## 6. 배포 전 체크리스트

기능 확인:

- [ ] Windows 11에서 앱이 실행된다.
- [ ] CSV 파일 선택 대화상자가 열린다.
- [ ] 정상 CSV 파일이 표로 표시된다.
- [ ] 컬럼 선택 UI가 동작한다.
- [ ] 선택한 컬럼으로 차트가 표시된다.
- [ ] 파일 선택 취소 시 앱이 안정적으로 유지된다.
- [ ] 빈 파일 또는 손상된 CSV에서 오류 메시지가 표시된다.

보안 확인:

- [ ] `contextIsolation`이 활성화되어 있다.
- [ ] `nodeIntegration`이 비활성화되어 있다.
- [ ] renderer에서 `fs`나 `ipcRenderer`를 직접 사용할 수 없다.
- [ ] preload에서 필요한 API만 노출한다.
- [ ] 원격 콘텐츠를 로드하지 않는다.

품질 확인:

- [ ] `npm test`가 통과한다.
- [ ] `npm run build` 또는 패키징 명령이 성공한다.
- [ ] 설치 후 앱 실행이 가능하다.
- [ ] 패키징된 앱에서 CSV 파일 열기가 동작한다.
- [ ] 주요 오류 상태가 사용자에게 이해 가능한 문구로 표시된다.
- [ ] `samples/`의 CSV 파일로 표와 차트 흐름을 확인했다.

릴리스 메타데이터:

- [ ] 앱 버전이 확정되어 있다.
- [ ] 제품명이 `FlatView`로 표시된다.
- [ ] Windows 아이콘이 `build/icon.ico`로 설정되어 있다.
- [ ] 릴리스 노트가 작성되어 있다.
- [ ] 산출물 파일명을 버전과 일치시켰다.

## 7. 릴리스 절차

1. 의존성을 설치한다.
2. 테스트를 실행한다.
3. 빌드를 실행한다.
4. Windows 패키징 명령을 실행한다.
5. 생성된 설치 파일 또는 실행 파일을 깨끗한 Windows 11 환경에서 실행해 본다.
6. CSV 열기, 표 표시, 차트 표시 핵심 흐름을 확인한다.
7. 체크리스트를 완료한 뒤 산출물을 배포 위치에 업로드한다.
