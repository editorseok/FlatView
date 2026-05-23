import path from "node:path";
import { fileURLToPath } from "node:url";

const configDirectory = path.dirname(fileURLToPath(import.meta.url));
// This file runs from dist/main/config, so ../.. points to the dist directory.
const compiledAppRoot = path.resolve(configDirectory, "../..");

type AppPaths = {
  rendererDevServerUrl?: string;
  preloadFile: string;
  rendererHtmlFile: string;
};

type RendererSource =
  | {
      type: "dev-server";
      url: string;
    }
  | {
      type: "static-file";
      filePath: string;
    };

type GetRendererSourceOptions = {
  isPackaged: boolean;
};

const rendererDevServerUrl = process.env.VITE_DEV_SERVER_URL?.trim() || undefined;

export const APP_PATHS: AppPaths = Object.freeze({
  rendererDevServerUrl,
  preloadFile: path.join(compiledAppRoot, "preload", "index.mjs"),
  rendererHtmlFile: path.join(compiledAppRoot, "renderer", "index.html")
});

export function getRendererSource({ isPackaged }: GetRendererSourceOptions): RendererSource {
  if (!isPackaged && APP_PATHS.rendererDevServerUrl) {
    return {
      type: "dev-server",
      url: APP_PATHS.rendererDevServerUrl
    };
  }

  return {
    type: "static-file",
    filePath: APP_PATHS.rendererHtmlFile
  };
}
