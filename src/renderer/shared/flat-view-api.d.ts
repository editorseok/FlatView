export {};

type FlatViewOpenCsvResult =
  | {
      canceled: true;
    }
  | {
      canceled: false;
      content: string;
      fileName: string;
      filePath: string;
    };

declare global {
  interface Window {
    flatView?: {
      openCsvFile: () => Promise<FlatViewOpenCsvResult>;
      onOpenCsvRequest: (callback: () => void) => () => void;
    };
  }
}
