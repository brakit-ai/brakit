import type { Services } from "../core/services.js";
import type { Framework, JsRuntime, ExitReason, StackDetectionResult } from "../types/index.js";
import {
  SPEED_BUCKET_THRESHOLDS,
  TELEMETRY_EVENT_SESSION,
  TELEMETRY_EVENT_DASHBOARD_VIEWED,
  TELEMETRY_SDK_NAME,
} from "../constants/telemetry.js";
import { readConfig, getOrCreateConfig } from "./config.js";
import { sendToPosthog, trackEvent } from "./transport.js";

export interface TelemetryTransport {
  send: typeof sendToPosthog;
  track: typeof trackEvent;
}

export interface PythonStackInfo {
  framework: string;
  adapters: string[];
  pythonVersion: string;
}

const defaultTransport: TelemetryTransport = { send: sendToPosthog, track: trackEvent };

export class Session {
  private readonly transport: TelemetryTransport;

  constructor(transport: TelemetryTransport = defaultTransport) {
    this.transport = transport;
  }

  // ── Setup phase ──
  private startTime = 0;
  private framework: Framework = "unknown";
  private packageManager = "";
  private isCustomCommand = false;
  private adapters: string[] = [];
  private setupDurationMs = 0;
  private setupSucceeded = false;

  // ── Detection ──
  private detectedDependencies: string[] = [];
  private adaptersFailed: string[] = [];
  private configFilesDetected: string[] = [];
  private jsRuntime: JsRuntime = "node";
  private loadedPackages: string[] = [];

  // ── Python SDK ──
  private pythonConnected = false;
  private pythonFramework = "unknown";
  private pythonAdapters: string[] = [];
  private pythonVersion = "";

  // ── Runtime accumulation ──
  private requestCount = 0;
  private insightTypes = new Set<string>();
  private rulesTriggered = new Set<string>();
  private tabsViewed = new Set<string>();
  private dashboardOpened = false;
  private explainUsed = false;
  private firstRequestAt = 0;
  private dashboardOpenedAt = 0;
  private exitReason: ExitReason = "unknown";

  // ── Setup phase ──

  init(
    framework: Framework,
    packageManager: string,
    isCustomCommand: boolean,
    adapters: string[],
  ): void {
    getOrCreateConfig();
    this.startTime = Date.now();
    this.framework = framework;
    this.packageManager = packageManager;
    this.isCustomCommand = isCustomCommand;
    this.adapters = adapters;
  }

  recordSetup(detection: StackDetectionResult, durationMs: number): void {
    this.detectedDependencies = detection.detectedDependencies;
    this.adaptersFailed = detection.adaptersFailed;
    this.configFilesDetected = detection.configFilesDetected;
    this.jsRuntime = detection.jsRuntime;
    this.setupDurationMs = durationMs;
    this.setupSucceeded = true;
  }

  // ── Runtime events ──

  recordFirstRequest(loadedPackages: string[]): void {
    if (!this.firstRequestAt) this.firstRequestAt = Date.now();
    this.loadedPackages = loadedPackages;
  }

  recordPythonStack(info: PythonStackInfo): void {
    this.pythonConnected = true;
    this.pythonFramework = info.framework;
    this.pythonAdapters = info.adapters;
    this.pythonVersion = info.pythonVersion;
  }

  recordDashboardOpened(): void {
    if (this.dashboardOpened) return;
    this.dashboardOpened = true;
    this.dashboardOpenedAt = Date.now();
    this.transport.track(TELEMETRY_EVENT_DASHBOARD_VIEWED, {
      time_to_dashboard_ms:
        this.startTime > 0 ? Date.now() - this.startTime : null,
      request_count_at_open: this.requestCount,
    });
  }

  recordTabViewed(tab: string): void {
    this.tabsViewed.add(tab);
  }

  recordExplainUsed(): void {
    this.explainUsed = true;
  }

  recordExitReason(reason: ExitReason): void {
    if (this.exitReason === "unknown") this.exitReason = reason;
  }

  // ── Pre-flush snapshot from services ──

  recordCounts(requestCount: number, insightTypes: string[], rulesTriggered: string[]): void {
    this.requestCount = requestCount;
    for (const t of insightTypes) this.insightTypes.add(t);
    for (const r of rulesTriggered) this.rulesTriggered.add(r);
  }

  // ── Serialization ──

  /** Build the full PostHog session payload. Single source of truth for all fields. */
  toPostHogPayload(services: Services): Record<string, unknown> {
    const metricsStore = services.metricsStore;
    const analysisEngine = services.analysisEngine;
    const live = metricsStore.getLiveEndpoints();
    const insights = analysisEngine.getInsights();
    const findings = analysisEngine.getFindings();

    let totalRequests = 0;
    let totalDuration = 0;
    let slowestP95 = 0;
    for (const ep of live) {
      totalRequests += ep.summary.totalRequests;
      totalDuration += ep.summary.p95Ms * ep.summary.totalRequests;
      if (ep.summary.p95Ms > slowestP95) slowestP95 = ep.summary.p95Ms;
    }

    const now = Date.now();
    return {
      sdk: TELEMETRY_SDK_NAME,

      // Stack detection
      framework: this.framework,
      package_manager: this.packageManager,
      js_runtime: this.jsRuntime,
      framework_detection_candidates: this.detectedDependencies,
      config_files_detected: this.configFilesDetected,
      loaded_packages: this.loadedPackages,
      loaded_package_count: this.loadedPackages.length,
      adapters_detected: this.adapters,
      adapters_failed: this.adaptersFailed,

      // Python SDK
      python_connected: this.pythonConnected,
      python_framework: this.pythonFramework,
      python_adapters: this.pythonAdapters,
      python_version: this.pythonVersion,

      // Session metadata
      is_custom_command: this.isCustomCommand,
      first_session: readConfig() === null,
      setup_succeeded: this.setupSucceeded,
      setup_duration_ms: this.setupDurationMs,
      session_duration_s: Math.ceil((now - this.startTime) / 1000),
      session_duration_ms: now - this.startTime,
      exit_reason: this.exitReason,

      // Usage
      request_count: this.requestCount,
      error_count: services.errorStore.getAll().length,
      query_count: services.queryStore.getAll().length,
      fetch_count: services.fetchStore.getAll().length,
      endpoint_count: live.length,
      avg_duration_ms:
        totalRequests > 0 ? Math.round(totalDuration / totalRequests) : 0,
      slowest_endpoint_bucket: speedBucket(slowestP95),

      // Analysis
      insight_count: insights.length,
      finding_count: findings.length,
      insight_types: [...this.insightTypes],
      rules_triggered: [...this.rulesTriggered],

      // Dashboard engagement
      tabs_viewed: [...this.tabsViewed],
      dashboard_opened: this.dashboardOpened,
      explain_used: this.explainUsed,

      // Timing
      time_to_first_request_ms: this.firstRequestAt
        ? this.firstRequestAt - this.startTime
        : null,
      time_to_dashboard_ms: this.dashboardOpenedAt
        ? this.dashboardOpenedAt - this.startTime
        : null,
    };
  }

  flush(services: Services): void {
    this.transport.send(TELEMETRY_EVENT_SESSION, this.toPostHogPayload(services));
    getOrCreateConfig();
  }
}

export function speedBucket(ms: number): string {
  if (ms === 0) return "none";
  const t = SPEED_BUCKET_THRESHOLDS;
  if (ms < t[0]) return `<${t[0]}ms`;
  for (let i = 1; i < t.length; i++) {
    if (ms < t[i]) return `${t[i - 1]}-${t[i]}ms`;
  }
  return `>${t[t.length - 1]}ms`;
}
