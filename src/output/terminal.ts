import pc from "picocolors";
import { VERSION } from "../index.js";
import { DASHBOARD_PREFIX, UNICODE_ARROW, UNICODE_EM_DASH, UNICODE_CHECK_MARK } from "../constants/index.js";
import type { Services } from "../core/services.js";
import type { AnalysisUpdate } from "../core/event-bus.js";

function print(line: string): void {
  process.stdout.write(line + "\n");
}

export function printBanner(proxyPort: number, targetPort: number): void {
  print("");
  print(`  ${pc.bold(pc.magenta("brakit"))} ${pc.dim(`v${VERSION}`)}`);
  print("");
  print(
    `  ${pc.dim("proxy")}      ${pc.bold(`http://localhost:${proxyPort}`)}`,
  );
  print(
    `  ${pc.dim("target")}     ${pc.dim(`http://localhost:${targetPort}`)}`,
  );
  print(
    `  ${pc.dim("dashboard")}  ${pc.bold(pc.magenta(`http://localhost:${proxyPort}${DASHBOARD_PREFIX}`))}`,
  );
  print("");
}

function pluralize(n: number, word: string): string {
  return n === 1 ? `${n} ${word}` : `${n} ${word}s`;
}

export function startTerminalInsights(
  services: Services,
  proxyPort: number,
): () => void {
  const bus = services.bus;
  const printedKeys = new Set<string>();
  const resolvedKeys = new Set<string>();
  const dashUrl = `http://localhost:${proxyPort}${DASHBOARD_PREFIX}`;
  const prefix = `  ${pc.magenta(pc.bold("brakit"))} ${pc.dim(UNICODE_ARROW)}`;
  const actionHint = `${pc.underline(dashUrl)} ${pc.dim("or run")} ${pc.bold('"Fix brakit findings"')} ${pc.dim("in your AI tool")}`;

  return bus.on("analysis:updated", ({ issues }: AnalysisUpdate) => {
    let newCount = 0;
    let resolvedCount = 0;
    let regressedCount = 0;

    for (const si of issues) {
      if (si.aiStatus === "wont_fix") continue;

      if (si.state === "resolved") {
        if (resolvedKeys.has(si.issueId)) continue;
        resolvedKeys.add(si.issueId);
        printedKeys.delete(si.issueId);
        resolvedCount++;
        continue;
      }

      if (si.state === "regressed") {
        if (!printedKeys.has(si.issueId)) {
          printedKeys.add(si.issueId);
          resolvedKeys.delete(si.issueId);
          regressedCount++;
        }
        continue;
      }

      resolvedKeys.delete(si.issueId);
      if (si.issue.severity === "info") continue;
      if (printedKeys.has(si.issueId)) continue;
      printedKeys.add(si.issueId);
      newCount++;
    }

    if (newCount > 0) {
      print("");
      print(`${prefix} ${pc.yellow(pluralize(newCount, "new issue"))} ${pc.dim(UNICODE_EM_DASH)} ${actionHint}`);
    }

    if (regressedCount > 0) {
      print("");
      print(`${prefix} ${pc.red(pluralize(regressedCount, "issue") + " regressed")} ${pc.dim(UNICODE_EM_DASH)} ${actionHint}`);
    }

    if (resolvedCount > 0) {
      print("");
      print(`${prefix} ${pc.green(pluralize(resolvedCount, "issue") + " resolved " + UNICODE_CHECK_MARK)}`);
    }
  });
}
