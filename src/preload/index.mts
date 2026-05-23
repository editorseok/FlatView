import electron from "electron";

const { contextBridge, ipcRenderer } = electron;

const IPC_CHANNELS = Object.freeze({
  openCsvDialog: "dialog:open-csv",
  menuOpenCsv: "menu:open-csv"
});

contextBridge.exposeInMainWorld("flatView", {
  openCsvFile: () => ipcRenderer.invoke(IPC_CHANNELS.openCsvDialog),
  onOpenCsvRequest: (callback: () => void) => {
    if (typeof callback !== "function") {
      throw new TypeError("Open CSV listener must be a function.");
    }

    const listener = () => callback();
    ipcRenderer.on(IPC_CHANNELS.menuOpenCsv, listener);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.menuOpenCsv, listener);
  }
});
