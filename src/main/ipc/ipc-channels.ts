type IpcChannels = {
  openCsvDialog: "dialog:open-csv";
  menuOpenCsv: "menu:open-csv";
};

export const IPC_CHANNELS: Readonly<IpcChannels> = Object.freeze({
  openCsvDialog: "dialog:open-csv",
  menuOpenCsv: "menu:open-csv"
});
