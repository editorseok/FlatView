import electron from "electron";
import { APP_PATHS, getRendererSource } from "../config/app-paths.js";

const { app, BrowserWindow } = electron;

type BrowserWindowInstance = import("electron").BrowserWindow;

function loadRenderer(window: BrowserWindowInstance): void {
  const rendererSource = getRendererSource({ isPackaged: app.isPackaged });

  if (rendererSource.type === "dev-server") {
    window.loadURL(rendererSource.url);
    return;
  }

  window.loadFile(rendererSource.filePath);
}

export function createMainWindow(): BrowserWindowInstance {
  const window = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 980,
    minHeight: 640,
    show: false,
    title: "FlatView",
    backgroundColor: "#f6f7f9",
    webPreferences: {
      preload: APP_PATHS.preloadFile,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  window.once("ready-to-show", () => {
    window.show();
  });

  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  loadRenderer(window);

  return window;
}
