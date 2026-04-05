import type { JsRuntime } from "../types/detection.js";
import { NODE_MODULES_SEGMENT, KNOWN_DEPENDENCY_SET } from "../constants/detection.js";

export function detectJsRuntime(): JsRuntime {
  if ((globalThis as Record<string, unknown>).Bun) return "bun";
  if ((globalThis as Record<string, unknown>).Deno) return "deno";
  return "node";
}

/**
 * Scan require.cache for known packages that are actually loaded at runtime.
 * Returns only names that match KNOWN_DEPENDENCY_SET — no private packages leak.
 * Handles both Unix (/) and Windows (\) path separators.
 */
export function extractLoadedPackages(): string[] {
  try {
    const cache = require.cache;
    if (!cache) return [];

    const seen = new Set<string>();
    const segment = NODE_MODULES_SEGMENT;
    const segmentWin = segment.replaceAll("/", "\\");

    for (const key of Object.keys(cache)) {
      const nm = Math.max(key.lastIndexOf(segment), key.lastIndexOf(segmentWin));
      if (nm === -1) continue;

      const after = key.slice(nm + segment.length);
      const parts = after.split(/[/\\]/);
      const pkgName = parts[0]!.startsWith("@")
        ? `${parts[0]}/${parts[1]}`
        : parts[0]!;

      if (KNOWN_DEPENDENCY_SET.has(pkgName)) seen.add(pkgName);
    }

    return [...seen];
  } catch {
    return [];
  }
}
