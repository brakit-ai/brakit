import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from "vitest";
import { printBanner, startTerminalInsights } from "../../src/output/terminal.js";
import { makeInsight, makeStatefulIssue, makeAnalysisUpdate } from "../helpers/factories.js";
import { EventBus } from "../../src/core/event-bus.js";
import type { Services } from "../../src/core/services.js";
import { DASHBOARD_PREFIX } from "../../src/constants/index.js";

describe("printBanner", () => {
  it("prints proxy, target, and dashboard URLs", () => {
    const spy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    printBanner(3000, 3001);
    const output = spy.mock.calls.map((c) => c[0]).join("");
    expect(output).toContain("localhost:3000");
    expect(output).toContain("localhost:3001");
    expect(output).toContain(DASHBOARD_PREFIX);
    spy.mockRestore();
  });
});

describe("startTerminalInsights", () => {
  let spy: MockInstance;
  let bus: EventBus;
  let services: Services;

  beforeEach(() => {
    spy = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    bus = new EventBus();
    services = {
      bus,
      metricsStore: {
        getEndpoint: vi.fn().mockReturnValue(undefined),
        recordRequest: vi.fn(),
        getAll: vi.fn().mockReturnValue([]),
        getLiveEndpoints: vi.fn().mockReturnValue([]),
        reset: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      },
    } as unknown as Services;
  });

  afterEach(() => {
    spy.mockRestore();
  });

  function getOutput(): string {
    return spy.mock.calls.map((c: unknown[]) => c[0]).join("");
  }

  it("prints summary line for new issues", () => {
    const dispose = startTerminalInsights(services, 3000);
    const issues = [makeStatefulIssue({ severity: "warning", title: "Slow Endpoint" })];
    bus.emit("analysis:updated", makeAnalysisUpdate([makeInsight({ severity: "warning", title: "Slow Endpoint" })], [], issues));
    const output = getOutput();
    expect(output).toContain("1 new issue");
    expect(output).toContain(DASHBOARD_PREFIX);
    expect(output).toContain("Fix brakit findings");
    expect(output).not.toContain("Slow Endpoint");
    dispose();
  });

  it("skips info-severity issues", () => {
    const dispose = startTerminalInsights(services, 3000);
    const issues = [makeStatefulIssue({ severity: "info", title: "Info Issue", rule: "info-rule" })];
    bus.emit("analysis:updated", makeAnalysisUpdate([makeInsight({ severity: "info", title: "Info Issue" })], [], issues));
    expect(getOutput()).toBe("");
    dispose();
  });

  it("deduplicates same issue across calls", () => {
    const dispose = startTerminalInsights(services, 3000);
    const issues = [makeStatefulIssue()];
    const update = makeAnalysisUpdate([makeInsight()], [], issues);

    bus.emit("analysis:updated", update);
    const firstOutput = getOutput();
    expect(firstOutput).toContain("1 new issue");

    spy.mockClear();
    bus.emit("analysis:updated", update);
    expect(getOutput()).toBe("");
    dispose();
  });

  it("prints nothing for empty issues array", () => {
    const dispose = startTerminalInsights(services, 3000);
    bus.emit("analysis:updated", makeAnalysisUpdate([], [], []));
    expect(getOutput()).toBe("");
    dispose();
  });

  it("summarizes multiple issues as a count", () => {
    const dispose = startTerminalInsights(services, 3000);
    const issues = [
      makeStatefulIssue({ severity: "warning", title: "Issue A", rule: "rule-a" }),
      makeStatefulIssue({ severity: "critical", title: "Issue B", rule: "rule-b" }),
      makeStatefulIssue({ severity: "warning", title: "Issue C", rule: "rule-c" }),
    ];
    bus.emit("analysis:updated", makeAnalysisUpdate([], [], issues));
    const output = getOutput();
    expect(output).toContain("3 new issues");
    expect(output).not.toContain("Issue A");
    expect(output).not.toContain("Issue B");
    expect(output).not.toContain("Issue C");
    dispose();
  });

  it("shows compact resolved summary", () => {
    const dispose = startTerminalInsights(services, 3000);
    const issues = [
      makeStatefulIssue({ severity: "warning", title: "Fixed" }, { state: "resolved" }),
      makeStatefulIssue({ severity: "warning", title: "Fixed 2", rule: "rule-2" }, { state: "resolved" }),
    ];
    bus.emit("analysis:updated", makeAnalysisUpdate([], [], issues));
    const output = getOutput();
    expect(output).toContain("2 issues resolved");
    expect(output).not.toContain("Fixed");
    dispose();
  });

  it("shows compact regressed summary", () => {
    const dispose = startTerminalInsights(services, 3000);
    const issues = [
      makeStatefulIssue({ severity: "warning", title: "Regressed" }, { state: "regressed" }),
    ];
    bus.emit("analysis:updated", makeAnalysisUpdate([], [], issues));
    const output = getOutput();
    expect(output).toContain("1 issue regressed");
    expect(output).toContain(DASHBOARD_PREFIX);
    dispose();
  });
});
