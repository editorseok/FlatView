# FlatView

FlatView is a local-first Windows desktop CSV viewer built with Electron, Vite, React, and TypeScript. It opens CSV files from disk, renders them as a searchable table, and charts numeric columns without sending data to a server.

## Features

- Open local `.csv`, `.txt`, and `.tsv` files through the Windows file picker or drag and drop.
- Parse standard CSV features such as quoted commas, escaped quotes, CRLF/LF line endings, blank cells, and trailing blank lines.
- View data in a paged table with search and column sorting.
- Detect numeric columns and draw bar, line, or scatter charts with Recharts.
- Run fully offline with `contextIsolation`, disabled renderer Node integration, and a narrow preload API.

## Quick Start

```powershell
npm install
npm start
```

`npm start` compiles TypeScript into `dist/` before launching Electron.

For the Vite renderer development server plus Electron:

```powershell
npm run dev
```

Open one of the files in `samples/` to test the viewer quickly. `samples/sales-10000.csv` is included for larger-table smoke testing.

## Verification

```powershell
npm run verify
npm audit --audit-level=high
```

`npm run verify` runs TypeScript checks, CSV tests, the Vite React renderer build, and the project structure check. `npm run build` creates both Electron and renderer build output.

## Build Windows Packages

```powershell
npm run dist
```

Generated files are written to `release/`.

## Documentation

- Product plan: `docs/01-planning.md`
- Architecture: `docs/02-architecture.md`
- Test plan: `docs/03-test-plan.md`
- Release guide: `docs/05-release.md`
- User guide: `docs/06-user-guide.md`
- Developer guide: `docs/07-developer-guide.md`
- Beginner tutorial: `docs/08-beginner-tutorial.md`
