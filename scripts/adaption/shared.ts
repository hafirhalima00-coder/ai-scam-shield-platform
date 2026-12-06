/**
 * Shared helpers for the Adaption build-time scripts.
 *
 * Secrets are read from .env.local / .env once and never printed. Scripts are
 * the only place where write operations (dataset creation, adaptation,
 * training) are possible; none of this is exposed through public routes.
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const ROOT = process.cwd();
const STATE_PATH = resolve(ROOT, "data/adaption/state.json");

export function loadEnv(): void {
  for (const file of [".env.local", ".env"]) {
    const path = resolve(ROOT, file);
    if (!existsSync(path)) continue;
    const text = readFileSync(path, "utf8");
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      let value = line.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = value;
    }
  }
}

export function requireKey(): string {
  const key = process.env.ADAPTION_API_KEY?.trim();
  if (!key) {
    console.error("ADAPTION_API_KEY is not set in .env.local.");
    process.exit(1);
  }
  return key;
}

export function baseUrl(): string {
  return (process.env.ADAPTION_BASE_URL?.trim() ||
    "https://api.prod.adaptionlabs.ai/api/v1").replace(/\/+$/, "");
}

export async function api<T>(
  path: string,
  init: { method?: string; body?: unknown; timeoutMs?: number } = {},
): Promise<T> {
  const key = requireKey();
  const url = `${baseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const response = await fetch(url, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(init.timeoutMs ?? 60_000),
    cache: "no-store",
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(
      `Adaption ${response.status} on ${init.method ?? "GET"} ${path}: ${text.slice(0, 900)}`,
    );
  }
  return (text ? JSON.parse(text) : {}) as T;
}

export function sleep(ms: number) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

export function sha256(filePath: string): string {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

export interface DatasetStatus {
  dataset_id?: string;
  status?: string;
  row_count?: number;
  progress?: { percent?: number; processed_rows?: number; total_rows?: number } | null;
  error_data?: { message?: string; code?: string } | null;
}

export async function getDatasetStatus(id: string): Promise<DatasetStatus> {
  return api<DatasetStatus>(`/datasets/${encodeURIComponent(id)}/status`);
}

export async function waitForRows(
  id: string,
  options: { timeoutMs?: number; intervalMs?: number } = {},
): Promise<DatasetStatus> {
  const timeoutMs = options.timeoutMs ?? 10 * 60_000;
  const intervalMs = options.intervalMs ?? 5_000;
  const started = Date.now();
  let last: DatasetStatus = {};

  while (Date.now() - started < timeoutMs) {
    last = await getDatasetStatus(id);
    const rows = last.row_count ?? 0;
    console.log(
      `  dataset ${id}: status=${last.status ?? "?"} rows=${rows}` +
        (last.progress?.percent !== undefined ? ` progress=${last.progress.percent}%` : ""),
    );
    if (rows > 0 && (last.status === "awaiting_input" || last.status === "succeeded")) {
      return last;
    }
    if (last.status === "failed") {
      throw new Error(
        `Dataset processing failed: ${last.error_data?.code ?? ""} ${last.error_data?.message ?? ""}`,
      );
    }
    await sleep(intervalMs);
  }

  throw new Error("Timed out waiting for the uploaded dataset to be ready.");
}

export interface State {
  datasetId?: string;
  datasetName?: string;
  rowCount?: number;
  adaptRunId?: string;
  adaptEstimate?: { credits?: number; minutes?: number; quotedAt?: string };
  trainingId?: string;
  updatedAt?: string;
}

export function loadState(): State {
  if (!existsSync(STATE_PATH)) return {};
  try {
    return JSON.parse(readFileSync(STATE_PATH, "utf8")) as State;
  } catch {
    return {};
  }
}

export function saveState(patch: Partial<State>): State {
  const next = { ...loadState(), ...patch, updatedAt: new Date().toISOString() };
  mkdirSync(dirname(STATE_PATH), { recursive: true });
  writeFileSync(STATE_PATH, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  return next;
}

export function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

export function argValue(name: string): string | undefined {
  const prefix = `--${name}=`;
  const found = process.argv.find((value) => value.startsWith(prefix));
  return found ? found.slice(prefix.length) : undefined;
}
