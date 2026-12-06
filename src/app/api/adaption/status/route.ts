import { NextResponse } from "next/server";
import { getAdaptionStatus } from "@/lib/adaption/status";
import { checkRateLimit, clientKey, rateLimitHeaders } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const RULE = { limit: 60, windowMs: 60_000 };

export async function GET(request: Request) {
  const limit = checkRateLimit(`adaption-status:${clientKey(request)}`, RULE);
  const headers = {
    ...rateLimitHeaders(limit),
    "Cache-Control": "no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
  };

  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many status requests." } },
      { status: 429, headers },
    );
  }

  try {
    const url = new URL(request.url);
    const status = await getAdaptionStatus({ force: url.searchParams.get("refresh") === "1" });
    return NextResponse.json(status, { status: 200, headers });
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "status_unavailable",
          message: "The Adaption status could not be loaded.",
        },
      },
      { status: 503, headers },
    );
  }
}
