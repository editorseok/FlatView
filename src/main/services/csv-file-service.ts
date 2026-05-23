import fs from "node:fs/promises";
import path from "node:path";

type BrowserWindowInstance = import("electron").BrowserWindow;
type DialogInstance = import("electron").Dialog;
type OpenDialogOptions = import("electron").OpenDialogOptions;

type ReadSelectedCsvFileOptions = {
  dialog: DialogInstance;
  ownerWindow: BrowserWindowInstance | null;
};

type CsvOpenResult =
  | {
      canceled: true;
    }
  | {
      canceled: false;
      content: string;
      fileName: string;
      filePath: string;
    };

export async function readSelectedCsvFile({
  dialog,
  ownerWindow
}: ReadSelectedCsvFileOptions): Promise<CsvOpenResult> {
  const options: OpenDialogOptions = {
    title: "Open CSV",
    properties: ["openFile"],
    filters: [
      { name: "CSV files", extensions: ["csv", "tsv", "txt"] },
      { name: "All files", extensions: ["*"] }
    ]
  };

  const result = ownerWindow
    ? await dialog.showOpenDialog(ownerWindow, options)
    : await dialog.showOpenDialog(options);

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true };
  }

  const filePath = result.filePaths[0];
  const content = await fs.readFile(filePath, "utf8");

  return {
    canceled: false,
    content,
    fileName: path.basename(filePath),
    filePath
  };
}
