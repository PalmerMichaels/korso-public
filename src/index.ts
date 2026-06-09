import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { createWorkspaceSummary } from "./analytics.js";
import { formatWorkspace, renderHtmlReport } from "./report.js";
import type { ManufacturingDataset } from "./types.js";

interface CliOptions {
  dataPath: string;
  reportPath: string | null;
  json: boolean;
  help: boolean;
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    console.log(helpText());
    return;
  }

  const dataset = await loadDataset(options.dataPath);
  const summary = createWorkspaceSummary(dataset);

  if (options.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(formatWorkspace(summary));
  }

  if (options.reportPath) {
    const html = renderHtmlReport(summary);
    await mkdir(dirname(options.reportPath), { recursive: true });
    await writeFile(options.reportPath, html, "utf8");
    console.error(`Wrote static report to ${options.reportPath}`);
  }
}

export async function loadDataset(path: string): Promise<ManufacturingDataset> {
  const raw = await readFile(path, "utf8");
  const parsed = JSON.parse(raw) as ManufacturingDataset;
  validateDataset(parsed);
  return parsed;
}

function parseArgs(args: string[]): CliOptions {
  const options: CliOptions = {
    dataPath: resolve("data/seed-factory.json"),
    reportPath: null,
    json: false,
    help: false
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--json") {
      options.json = true;
    } else if (arg === "--data") {
      options.dataPath = resolve(readValue(args, index, "--data"));
      index += 1;
    } else if (arg === "--report") {
      options.reportPath = resolve(readValue(args, index, "--report"));
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return options;
}

function readValue(args: string[], index: number, name: string): string {
  const value = args[index + 1];

  if (!value || value.startsWith("--")) {
    throw new Error(`${name} requires a value`);
  }

  return value;
}

function validateDataset(dataset: ManufacturingDataset): void {
  if (!dataset.generatedAt || !Number.isFinite(dataset.planningWindowHours)) {
    throw new Error("Dataset is missing required workspace metadata");
  }

  if (!Array.isArray(dataset.lines) || dataset.lines.length === 0) {
    throw new Error("Dataset must contain at least one production line");
  }

  if (!dataset.onboarding || !Array.isArray(dataset.roles) || dataset.roles.length === 0) {
    throw new Error("Dataset must contain onboarding state and role definitions");
  }

  if (!Array.isArray(dataset.tasks) || !Array.isArray(dataset.anomalies)) {
    throw new Error("Dataset must contain synthetic tasks and anomaly explanations");
  }

  if (!Array.isArray(dataset.connectors)) {
    throw new Error("Dataset must contain a connector list, even when mocked");
  }

  for (const line of dataset.lines) {
    const numericFields = [
      line.targetUnitsPerHour,
      line.plannedHours,
      line.runtimeHours,
      line.goodUnits,
      line.scrapUnits,
      line.reworkUnits
    ];

    if (!line.id || !line.name || numericFields.some((value) => !Number.isFinite(value) || value < 0)) {
      throw new Error(`Invalid production line record: ${line.id || "unknown"}`);
    }
  }

  for (const connector of dataset.connectors) {
    if (!connector.mocked) {
      throw new Error(`Connector ${connector.name} is not marked as mocked`);
    }
  }
}

function helpText(): string {
  return `Synthetic Factory Intelligence Workspace

Usage:
  npm start -- [options]

Options:
  --data <path>     Load a synthetic dataset JSON file. Defaults to data/seed-factory.json.
  --report <path>   Write a static HTML report to the selected path.
  --json            Print the computed workspace summary as JSON.
  --help            Show this help text.

Clean-room notice:
  Uses synthetic seed data and mocked connectors only. No real third-party services are called.`;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exitCode = 1;
});
