import { getAdaptionConfig } from "./config";
import {
  AdaptionError,
  codeForStatus,
  describeError,
  isAdaptionError,
} from "./errors";

export interface AdaptionRequestOptions {
  method?: "GET" | "POST" | "PUT";
  body?: unknown;
  /** Override the configured timeout (ms). */
  timeoutMs?: number;
  /** Retry once on 429/5xx/network. Defaults to true for idempotent reads. */
  retry?: boolean;
  /** Validate the decoded JSON. Throw AdaptionError("schema_mismatch") on failure. */
  validate?: (value: unknown) => void;
}

export interface AdaptionResponse<T> {
  data: T;
  latencyMs: number;
  status: number;
}

const RETRY_DELAY_MS = 350;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hasKey(): string {
  const key = process.env.ADAPTION_API_KEY?.trim();
  if (!key) throw new AdaptionError("not_configured");
  return key;
}

/**
 * Minimal fetch wrapper for the Adaption API.
 *
 * Security notes:
 * - The Authorization header is added here and nowhere else.
 * - Errors are mapped to codes; response bodies are never surfaced raw.
 * - Redirects are not followed, so the bearer token cannot leak elsewhere.
 */
export async function adaptionRequest<T>(
  path: string,
  options: AdaptionRequestOptions = {},
): Promise<AdaptionResponse<T>> {
  const config = getAdaptionConfig();
  if (!config.configured) throw new AdaptionError("not_configured");
  if (!config.enabled) throw new AdaptionError("disabled");

  const key = hasKey();
  const url = `${config.baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  const method = options.method ?? "GET";
  const retry = options.retry ?? method === "GET";
  const timeoutMs = options.timeoutMs ?? config.timeoutMs;
  const attempts = retry ? 2 : 1;

  let lastError: unknown;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const started = Date.now();
    try {
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "AIScamShield/1.0 (+https://github.com/hafirhalima00-coder/ai-scam-shield-platform)",
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: AbortSignal.timeout(timeoutMs),
        redirect: "error",
        cache: "no-store",
      });

      if (!response.ok) {
        const code = codeForStatus(response.status);
        throw new AdaptionError(code, { status: response.status });
      }

      const text = await response.text();
      let data: unknown;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new AdaptionError("invalid_response", { status: response.status });
      }

      if (options.validate) {
        try {
          options.validate(data);
        } catch {
          throw new AdaptionError("schema_mismatch", { status: response.status });
        }
      }

      return {
        data: data as T,
        latencyMs: Date.now() - started,
        status: response.status,
      };
    } catch (error) {
      lastError = error;
      if (!isAdaptionError(error)) {
        const described = describeError(error);
        lastError = new AdaptionError(described.code);
      }
      const adaptionError = lastError as AdaptionError;
      if (!adaptionError.retryable || attempt === attempts - 1) break;
      await sleep(RETRY_DELAY_MS * (attempt + 1));
    }
  }

  throw lastError instanceof AdaptionError ? lastError : new AdaptionError("network");
}

/** Non-throwing probe used by the status panel. */
export async function adaptionPing(timeoutMs = 5000): Promise<{
  ok: boolean;
  latencyMs: number;
  code?: string;
}> {
  const started = Date.now();
  try {
    await adaptionRequest("models", { timeoutMs, retry: false });
    return { ok: true, latencyMs: Date.now() - started };
  } catch (error) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      code: describeError(error).code,
    };
  }
}
