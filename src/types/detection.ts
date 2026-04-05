import type { Framework } from "./config.js";

export type JsRuntime = "node" | "bun" | "deno";

export type ExitReason = "clean" | "sigint" | "sigterm" | "unknown";

export type HookName = "fetch" | "console" | "error";

export interface StackDetectionResult {
  framework: Framework;
  detectedDependencies: string[];
  configFilesDetected: string[];
  jsRuntime: JsRuntime;
  adapterNames: string[];
  adaptersFailed: string[];
}
