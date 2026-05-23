import fs from "node:fs";

const requiredFiles = [
  "src/main/index.ts",
  "src/main/app/application-menu.ts",
  "src/main/app/main-window.ts",
  "src/main/config/app-paths.ts",
  "src/main/ipc/ipc-channels.ts",
  "src/main/ipc/register-ipc-handlers.ts",
  "src/main/services/csv-file-service.ts",
  "src/preload/index.mts",
  "src/renderer/index.html",
  "src/renderer/App.tsx",
  "src/renderer/main.tsx",
  "src/renderer/shared/flat-view-api.d.ts",
  "src/renderer/shared/formatters.ts",
  "src/renderer/styles/app.css",
  "src/shared/csv.ts",
  "build/icon.ico",
  "scripts/create-icon.ps1",
  "tsconfig.json",
  "tsconfig.electron.json",
  "tsconfig.renderer.json",
  "vite.config.ts",
  "samples/sales.csv",
  "samples/sales-10000.csv",
  "samples/csv-edge-cases.csv",
  "samples/text-only.csv",
  "README.md",
  "docs/01-planning.md",
  "docs/02-architecture.md",
  "docs/03-test-plan.md",
  "docs/04-verification.md",
  "docs/05-release.md",
  "docs/06-user-guide.md",
  "docs/07-developer-guide.md",
  "docs/08-beginner-tutorial.md"
];

const missing = requiredFiles.filter((filePath) => !fs.existsSync(filePath));

if (missing.length > 0) {
  console.error(`Missing required files:\n${missing.join("\n")}`);
  process.exit(1);
}

console.log("Project structure check passed.");
