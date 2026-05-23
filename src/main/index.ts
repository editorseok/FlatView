import electron from "electron";
import { createApplicationMenu } from "./app/application-menu.js";
import { createMainWindow } from "./app/main-window.js";
import { registerIpcHandlers } from "./ipc/register-ipc-handlers.js";

const { app, BrowserWindow } = electron;

type BrowserWindowInstance = import("electron").BrowserWindow;

let mainWindow: BrowserWindowInstance | null = null;

function getMainWindow(): BrowserWindowInstance | null {
  return mainWindow;
}

function createWindow(): BrowserWindowInstance {
  mainWindow = createMainWindow();
  return mainWindow;
}

function focusMainWindow(): void {
  if (!mainWindow) {
    return;
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }

  mainWindow.focus();
}

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", focusMainWindow);

  registerIpcHandlers({ getMainWindow });

  app.whenReady().then(() => {
    createApplicationMenu({ getMainWindow });
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
