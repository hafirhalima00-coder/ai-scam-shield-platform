import { adaptionPing } from "./client";
import { adaptionRequest } from "./client";
import { classifierHealth } from "./classifier";
import { getAdaptionConfig, adaptionHostLabel } from "./config";
import { describeError } from "./errors";
import type {
  AdaptionDatasetSummary,
  AdaptionModel,
  AdaptionModelList,
  AdaptionRunSummary,
} from "./schema";

export interface AdaptionStatus {
  configured: boolean;
  enabled: boolean;
  host: string;
  model: string;
  connectivity: {
    state: "ok" | "degraded" | "unreachable" | "not_configured";
    latencyMs?: number;
    code?: string;
    checkedAt: string;
  };
  models: { id: string; displayName: string }[];
  dataset: AdaptionDatasetSummary | null;
  datasetQuality: {
    status: string;
    gradeBefore?: string;
    gradeAfter?: string;
    scoreBefore?: number;
    scoreAfter?: number;
    improvementPercent?: number;
    percentileAfter?: number;
  } | null;
  training: AdaptionRunSummary | null;
  classifier: ReturnType<typeof classifierHealth>;
  lastSyncedAt: string | null;
  cached: boolean;
}

type Raw = Record<string, unknown>;

function asRecord(value: unknown): Raw | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : null;
}

function str(source: Raw | null, ...keys: string[]): string | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return undefined;
}

function num(source: Raw | null, ...keys: string[]): number | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return undefined;
}

function listFrom(value: unknown): Raw[] {
  if (Array.isArray(value)) return value.filter((item): item is Raw => Boolean(asRecord(item)));
  const record = asRecord(value);
  if (!record) return [];
  for (const key of ["data", "datasets", "runs", "items", "results"]) {
    const candidate = record[key];
    if (Array.isArray(candidate)) {
      return candidate.filter((item): item is Raw => Boolean(asRecord(item)));
    }
  }
  return [];
}

function normalizeDataset(raw: Raw): AdaptionDatasetSummary {
  return {
    id: str(raw, "id", "dataset_id") ?? "unknown",
    name: str(raw, "name", "display_name", "title"),
    status: str(raw, "status", "state"),
    rowCount: num(raw, "row_count", "rows", "num_rows", "rowCount"),
    createdAt: str(raw, "created_at", "createdAt"),
  };
}

function normalizeRun(raw: Raw): AdaptionRunSummary {
  return {
    id: str(raw, "id", "run_id", "experiment_id") ?? "unknown",
    status: str(raw, "status", "state"),
    model: str(raw, "model", "base_model"),
    datasetId: str(raw, "dataset_id"),
    bestWinRate: num(raw, "best_win_rate"),
    iterations: num(raw, "iterations_completed", "iterations"),
    maxIterations: num(raw, "max_iterations"),
    downloadAvailable:
      typeof raw.download_available === "boolean" ? raw.download_available : undefined,
    createdAt: str(raw, "created_at"),
    completedAt: str(raw, "completed_at"),
    error: str(raw, "error"),
  };
}

const CACHE_TTL_MS = 45_000;
let cached: { at: number; value: AdaptionStatus } | null = null;
let inflight: Promise<AdaptionStatus> | null = null;

async function loadStatus(): Promise<AdaptionStatus> {
  const config = getAdaptionConfig();
  const checkedAt = new Date().toISOString();

  if (!config.configured) {
    return {
      configured: false,
      enabled: false,
      host: adaptionHostLabel(),
      model: config.model,
      connectivity: { state: "not_configured", checkedAt },
      models: [],
      dataset: null,
      datasetQuality: null,
      training: null,
      classifier: classifierHealth(),
      lastSyncedAt: null,
      cached: false,
    };
  }

  const ping = await adaptionPing();

  if (!ping.ok) {
    return {
      configured: true,
      enabled: config.enabled,
      host: adaptionHostLabel(),
      model: config.model,
      connectivity: {
        state: ping.code === "unauthorized" || ping.code === "forbidden" ? "degraded" : "unreachable",
        latencyMs: ping.latencyMs,
        code: ping.code,
        checkedAt,
      },
      models: [],
      dataset: null,
      datasetQuality: null,
      training: null,
      classifier: classifierHealth(),
      lastSyncedAt: null,
      cached: false,
    };
  }

  const [modelsResult, datasetsResult, runsResult] = await Promise.allSettled([
    adaptionRequest<AdaptionModelList>("/models", { timeoutMs: 6000 }),
    adaptionRequest<unknown>("/datasets", { timeoutMs: 7000 }),
    adaptionRequest<unknown>("/autoscientist", { timeoutMs: 7000 }),
  ]);

  const models: AdaptionModel[] =
    modelsResult.status === "fulfilled" ? (modelsResult.value.data.data ?? []) : [];

  const datasets = datasetsResult.status === "fulfilled" ? listFrom(datasetsResult.value.data) : [];
  const normalizedDatasets = datasets.map(normalizeDataset);

  const preferred =
    normalizedDatasets.find((item) => item.id === config.datasetId) ??
    normalizedDatasets.find((item) => item.status === "succeeded") ??
    normalizedDatasets[0] ??
    null;

  let datasetQuality: AdaptionStatus["datasetQuality"] = null;
  if (preferred?.id) {
    try {
      const evaluation = await adaptionRequest<Raw>(
        `/datasets/${encodeURIComponent(preferred.id)}/evaluation`,
        { timeoutMs: 6000 },
      );
      const quality = asRecord(evaluation.data.quality);
      datasetQuality = {
        status: str(evaluation.data, "status") ?? "unknown",
        gradeBefore: str(quality, "grade_before"),
        gradeAfter: str(quality, "grade_after"),
        scoreBefore: num(quality, "score_before"),
        scoreAfter: num(quality, "score_after"),
        improvementPercent: num(quality, "improvement_percent"),
        percentileAfter: num(quality, "percentile_after"),
      };
    } catch {
      datasetQuality = null;
    }
  }

  const runs = runsResult.status === "fulfilled" ? listFrom(runsResult.value.data) : [];
  const normalizedRuns = runs.map(normalizeRun);
  const training =
    normalizedRuns.find((run) => run.status === "running" || run.status === "pending") ??
    normalizedRuns[0] ??
    null;

  const errors = [modelsResult, datasetsResult, runsResult].filter(
    (result) => result.status === "rejected",
  ).length;

  return {
    configured: true,
    enabled: config.enabled,
    host: adaptionHostLabel(),
    model: config.model,
    connectivity: {
      state: errors === 0 ? "ok" : errors < 3 ? "degraded" : "unreachable",
      latencyMs: ping.latencyMs,
      checkedAt,
    },
    models: models.slice(0, 12).map((model) => ({
      id: model.id,
      displayName: model.display_name || model.id,
    })),
    dataset: preferred,
    datasetQuality,
    training,
    classifier: classifierHealth(),
    lastSyncedAt: new Date().toISOString(),
    cached: false,
  };
}

export async function getAdaptionStatus(options: { force?: boolean } = {}): Promise<AdaptionStatus> {
  if (!options.force && cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return { ...cached.value, cached: true };
  }
  if (inflight) return inflight;

  inflight = loadStatus()
    .catch((error) => {
      const config = getAdaptionConfig();
      return {
        configured: config.configured,
        enabled: config.enabled,
        host: adaptionHostLabel(),
        model: config.model,
        connectivity: {
          state: "unreachable" as const,
          code: describeError(error).code,
          checkedAt: new Date().toISOString(),
        },
        models: [],
        dataset: null,
        datasetQuality: null,
        training: null,
        classifier: classifierHealth(),
        lastSyncedAt: null,
        cached: false,
      } satisfies AdaptionStatus;
    })
    .then((value) => {
      cached = { at: Date.now(), value };
      inflight = null;
      return value;
    });

  return inflight;
}
