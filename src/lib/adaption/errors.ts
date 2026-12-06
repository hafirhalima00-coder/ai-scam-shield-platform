export type AdaptionErrorCode =
  | "not_configured"
  | "disabled"
  | "timeout"
  | "unauthorized"
  | "forbidden"
  | "rate_limited"
  | "bad_request"
  | "server_error"
  | "network"
  | "invalid_response"
  | "schema_mismatch";

const STATUS_MAP: Record<number, AdaptionErrorCode> = {
  400: "bad_request",
  401: "unauthorized",
  403: "forbidden",
  404: "bad_request",
  408: "timeout",
  422: "bad_request",
  429: "rate_limited",
};

export class AdaptionError extends Error {
  readonly code: AdaptionErrorCode;
  readonly status?: number;
  readonly retryable: boolean;

  constructor(code: AdaptionErrorCode, options: { status?: number; retryable?: boolean } = {}) {
    // Messages contain only the code and status — never request headers,
    // prompts, or response bodies that might echo credentials.
    super(options.status ? `adaption_${code}_${options.status}` : `adaption_${code}`);
    this.name = "AdaptionError";
    this.code = code;
    this.status = options.status;
    this.retryable =
      options.retryable ??
      (code === "timeout" || code === "rate_limited" || code === "server_error" || code === "network");
  }
}

export function codeForStatus(status: number): AdaptionErrorCode {
  if (STATUS_MAP[status]) return STATUS_MAP[status];
  if (status >= 500) return "server_error";
  if (status >= 400) return "bad_request";
  return "invalid_response";
}

export function isAdaptionError(value: unknown): value is AdaptionError {
  return value instanceof AdaptionError;
}

export function describeError(error: unknown): {
  code: AdaptionErrorCode;
  status?: number;
} {
  if (isAdaptionError(error)) return { code: error.code, status: error.status };
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
    return { code: "timeout" };
  }
  return { code: "network" };
}
