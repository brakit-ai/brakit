import { platform, release, arch } from "node:os";
import { spawn } from "node:child_process";
import { VERSION } from "../index.js";
import {
  POSTHOG_HOST,
  POSTHOG_CAPTURE_PATH,
  POSTHOG_REQUEST_TIMEOUT_MS,
  TELEMETRY_SDK_NAME,
} from "../constants/telemetry.js";
import { getOrCreateConfig, isTelemetryEnabled } from "./config.js";
import { brakitDebug } from "../utils/log.js";

const POSTHOG_KEY: string = process.env.POSTHOG_API_KEY ?? "";

function commonProperties(): Record<string, unknown> {
  return {
    brakit_version: VERSION,
    node_version: process.version,
    os: `${platform()}-${release()}`,
    arch: arch(),
    $lib: "brakit",
    $process_person_profile: false,
    $geoip_disable: true,
  };
}

/** Fire-and-forget event delivery via detached child process. Never blocks the host app. */
export function sendToPosthog(
  event: string,
  properties: Record<string, unknown>,
): void {
  if (!isTelemetryEnabled() || !POSTHOG_KEY) return;

  const config = getOrCreateConfig();
  const payload = {
    api_key: POSTHOG_KEY,
    event,
    distinct_id: config.anonymousId,
    timestamp: new Date().toISOString(),
    properties: { ...commonProperties(), ...properties },
  };

  try {
    const serializedPayload = JSON.stringify(payload);
    const url = `${POSTHOG_HOST}${POSTHOG_CAPTURE_PATH}`;
    // Safety: JSON.stringify guarantees valid string literals — url is a constant and
    // serializedPayload contains only JSON-safe characters, so eval injection is not possible.
    const child = spawn(
      process.execPath,
      [
        "-e",
        `fetch(${JSON.stringify(url)},{method:"POST",headers:{"content-type":"application/json"},body:${JSON.stringify(serializedPayload)},signal:AbortSignal.timeout(${POSTHOG_REQUEST_TIMEOUT_MS})}).catch(()=>{})`,
      ],
      { detached: true, stdio: "ignore" },
    );
    child.unref();
  } catch (err) {
    brakitDebug(`telemetry send failed: ${err}`);
  }
}

export function trackEvent(
  event: string,
  properties: Record<string, unknown>,
): void {
  sendToPosthog(event, { sdk: TELEMETRY_SDK_NAME, ...properties });
}
