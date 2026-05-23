# FlatView 에이전트 작업 기록

## 1. 역할 분리

이번 작업은 대표 매니저 에이전트가 전체 설계, 구현, 통합, 최종 검증을 맡고, 두 개의 서브 에이전트가 독립 산출물을 담당하는 방식으로 진행했다.

| 역할 | 담당 |
| --- | --- |
| 매니저 에이전트 | Electron 앱 구현, CSV 파서, renderer UI, 차트, 통합 수정, 최종 검증 |
| 기획/문서화 서브 에이전트 | 제품 기획, 아키텍처, 배포 문서 초안 |
| 테스트/검증 서브 에이전트 | CSV 파서 테스트, 테스트 계획, 검증 문서 초안 |

## 2. 단계별 산출물

| 단계 | 산출물 |
| --- | --- |
| 기획 | `docs/01-planning.md` |
| 개발 설계 | `docs/02-architecture.md` |
| 구현 | `src/main/*`, `src/preload/*`, `src/renderer/*`, `src/shared/csv.ts` |
| 테스트 | `tests/csv.test.js`, `docs/03-test-plan.md` |
| 검증 | `docs/04-verification.md`, `scripts/check-project.js` |
| 배포 | `package.json`, `docs/05-release.md` |

## 3. 통합 메모

- 서브 에이전트 산출물은 최종 구현과 명령어가 일치하도록 매니저 에이전트가 통합 단계에서 갱신했다.
- 앱은 외부 CDN 없이 동작하도록 Electron, Vite, React, TypeScript, CSS로 구성했다.
- main/shared/preload 코드는 TypeScript와 ESM 기반으로 정리했다. Electron의 ESM preload 제약 때문에 preload 소스는 `.mts` 확장자를 사용하고 컴파일 후 `dist/preload/index.mjs`로 실행한다.
- renderer는 Vite React 앱으로 구성하고 `vite build` 결과를 `dist/renderer`에 생성한다.
- CSV 파서와 숫자 컬럼 탐지는 renderer와 Node 테스트가 같은 모듈을 사용한다.
