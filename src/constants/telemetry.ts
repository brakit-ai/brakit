// ── PostHog transport ──

export const POSTHOG_HOST = "https://us.i.posthog.com";
export const POSTHOG_CAPTURE_PATH = "/i/v0/e/";
export const POSTHOG_REQUEST_TIMEOUT_MS = 3_000;

// ── Telemetry event names ──

export const TELEMETRY_EVENT_CLI_INVOKED = "cli_invoked" as const;
export const TELEMETRY_EVENT_CLI_UNINSTALL = "cli_uninstall" as const;
export const TELEMETRY_EVENT_SETUP_COMPLETED = "setup_completed" as const;
export const TELEMETRY_EVENT_FIRST_REQUEST = "first_request" as const;
export const TELEMETRY_EVENT_DASHBOARD_VIEWED = "dashboard_viewed" as const;
export const TELEMETRY_EVENT_SESSION = "session" as const;
export const TELEMETRY_EVENT_GRAPH_FEATURE = "graph_feature" as const;

export const TELEMETRY_SDK_NAME = "node" as const;

// ── Exit reasons ──

export const EXIT_REASON_CLEAN = "clean" as const;
export const EXIT_REASON_SIGINT = "sigint" as const;
export const EXIT_REASON_SIGTERM = "sigterm" as const;
export const EXIT_REASON_UNKNOWN = "unknown" as const;

// ── Signal codes ──

export const SIGNAL_EXIT_SIGINT = 130;
export const SIGNAL_EXIT_SIGTERM = 143;

// ── Speed buckets ──

/**
 * Thresholds (in ms) for categorizing endpoint response times
 * into human-readable buckets for telemetry reporting.
 */
export const SPEED_BUCKET_THRESHOLDS = [200, 500, 1_000, 2_000, 5_000] as const;
