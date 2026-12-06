import { NextResponse } from "next/server";
import { analyzeContent, AnalysisError } from "@/lib/analysis/engine";
import { analysisRequestSchema } from "@/lib/analysis/types";
import { checkRateLimit, clientKey, rateLimitHeaders } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const RULE = { limit: 30, windowMs: 10 * 60_000 };

const NO_STORE = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

function errorResponse(
  status: number,
  code: string,
  message: string,
  extraHeaders: Record<string, string> = {},
) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: { ...NO_STORE, ...extraHeaders } },
  );
}

export async function POST(request: Request) {
  const limit = checkRateLimit(`analysis:${clientKey(request)}`, RULE);
  const limitHeaders = rateLimitHeaders(limit);

  if (!limit.allowed) {
    return errorResponse(
      429,
      "rate_limited",
      "Too many analyses from this address. Wait a moment and try again.",
      limitHeaders,
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse(400, "invalid_json", "Request body must be valid JSON.", limitHeaders);
  }

  const parsed = analysisRequestSchema.safeParse(payload);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const field = first?.path.join(".") || "body";
    return errorResponse(
      400,
      "validation_failed",
      `Invalid ${field}: ${first?.message ?? "the request could not be validated."}`,
      limitHeaders,
    );
  }

  try {
    const report = await analyzeContent(parsed.data);
    return NextResponse.json(report, {
      status: 200,
      headers: { ...NO_STORE, ...limitHeaders },
    });
  } catch (error) {
    if (error instanceof AnalysisError) {
      return errorResponse(error.status, error.code, error.message, limitHeaders);
    }
    // Never leak stack traces or provider details to the client.
    return errorResponse(
      500,
      "analysis_failed",
      "The analysis could not be completed. Please try again.",
      limitHeaders,
    );
  }
}
