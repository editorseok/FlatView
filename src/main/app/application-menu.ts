import electron from "electron";
import { IPC_CHANNELS } from "../ipc/ipc-channels.js";

const { Menu } = electron;

type BrowserWindowInstance = import("electron").BrowserWindow;
type MenuInstance = import("electron").Menu;

type CreateApplicationMenuOptions = {
  getMainWindow: () => BrowserWindowInstance | null;
};

export function createApplicationMenu({ getMainWindow }: CreateApplicationMenuOptions): MenuInstance {
  const applicationMenu = Menu.buildFromTemplate([
    {
      label: "File",
      submenu: [
        {
          accelerator: "CommandOrControl+O",
          label: "Open CSV...",
          click: () => {
            getMainWindow()?.webContents.send(IPC_CHANNELS.menuOpenCsv);
          }
        },
        { type: "separator" },
        { role: "quit" }
      ]
    },
    {
      label: "View",
      submenu: [
        { role: "reload" },
        { role: "toggleDevTools" },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" }
      ]
    }
  ]);

  Menu.setApplicationMenu(applicationMenu);
  return applicationMenu;
}
