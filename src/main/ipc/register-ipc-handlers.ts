import electron from "electron";
import { readSelectedCsvFile } from "../services/csv-file-service.js";
import { IPC_CHANNELS } from "./ipc-channels.js";

const { dialog, ipcMain } = electron;

type BrowserWindowInstance = import("electron").BrowserWindow;

type RegisterIpcHandlersOptions = {
  getMainWindow: () => BrowserWindowInstance | null;
};

export function registerIpcHandlers({ getMainWindow }: RegisterIpcHandlersOptions): void {
  ipcMain.handle(IPC_CHANNELS.openCsvDialog, () =>
    readSelectedCsvFile({
      dialog,
      ownerWindow: getMainWindow()
    })
  );
}
