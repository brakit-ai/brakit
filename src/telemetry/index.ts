export { isTelemetryEnabled, setTelemetryEnabled } from "./config.js";
export { trackEvent } from "./transport.js";
export { Session } from "./session.js";
export type { PythonStackInfo } from "./session.js";

import { Session } from "./session.js";
import { TELEMETRY_EVENT_GRAPH_FEATURE } from "../constants/telemetry.js";
import { isTelemetryEnabled } from "./config.js";
import { trackEvent } from "./transport.js";

/** Singleton session instance. Created once per process. */
export const session = new Session();

export function recordGraphFeature(feature: string, detail?: string): void {
  trackEvent(TELEMETRY_EVENT_GRAPH_FEATURE, {
    feature,
    ...(detail ? { detail } : {}),
  });
}

export function flushSession(services: Parameters<Session["flush"]>[0]): void {
  if (!isTelemetryEnabled()) return;
  session.flush(services);
}
