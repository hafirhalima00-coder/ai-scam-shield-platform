/**
 * Server-only configuration for the Adaption integration.
 *
 * This module must never be imported from a client component: it reads
 * process.env.ADAPTION_API_KEY. The key is never returned to callers,
 * serialized, logged, or included in error messages.
 */

export const ADAPTION_DEFAULT_BASE = "https://api.prod.adaptionlabs.ai/api/v1";
export const ADAPTION_DEFAULT_MODEL = "deepseek-v4-flash";
export const ADAPTION_DEFAULT_TIMEOUT_MS = 9000;

export interface AdaptionConfig {
  configured: boolean;
  enabled: boolean;
  baseUrl: string;
  model: string;
  timeoutMs: number;
  datasetId?: string;
}

function intFromEnv(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return parsed;
}

export function getAdaptionConfig(): AdaptionConfig {
  const apiKey = process.env.ADAPTION_API_KEY?.trim();
  const configured = Boolean(apiKey);
  const enabled = configured && process.env.ADAPTION_ENABLED !== "false";
  return {
    configured,
    enabled,
    baseUrl: (process.env.ADAPTION_BASE_URL?.trim() || ADAPTION_DEFAULT_BASE).replace(/\/+$/, ""),
    model: process.env.ADAPTION_MODEL?.trim() || ADAPTION_DEFAULT_MODEL,
    timeoutMs: intFromEnv(process.env.ADAPTION_TIMEOUT_MS, ADAPTION_DEFAULT_TIMEOUT_MS),
    datasetId: process.env.ADAPTION_DATASET_ID?.trim() || undefined,
  };
}

/** Safe, non-secret host label for UI display (never includes the key). */
export function adaptionHostLabel(): string {
  try {
    return new URL(getAdaptionConfig().baseUrl).host;
  } catch {
    return "api.prod.adaptionlabs.ai";
  }
}
