import "server-only";

import arcjet, { fixedWindow, tokenBucket } from "@arcjet/next";
import { NextRequest, NextResponse } from "next/server";
import { getServerSecret } from "@/lib/server-env";

let aiRateLimiter: ReturnType<typeof arcjet> | undefined;

function getAiRateLimiter() {
  aiRateLimiter ??= arcjet({
    key: getServerSecret("ARCJET_KEY"),
    rules: [
      tokenBucket({
        mode: "LIVE",
        characteristics: ["userId"],
        refillRate: 1,
        interval: 6,
        capacity: 10
      }),
      fixedWindow({
        mode: "LIVE",
        characteristics: ["ip.src"],
        window: "1m",
        max: 60
      })
    ]
  });
  return aiRateLimiter;
}

/**
 * Call inside every expensive AI Route Handler AFTER Supabase auth.getUser().
 * Pass only the verified user.id, never a client- or model-supplied identifier.
 * This helper is not active until a real AI route invokes it.
 */
export async function protectAiRequest(
  request: NextRequest,
  verifiedUserId: string
): Promise<NextResponse | null> {
  if (
    typeof verifiedUserId !== "string" ||
    verifiedUserId.length === 0 ||
    verifiedUserId.length > 128
  ) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const decision = await getAiRateLimiter().protect(request, {
      userId: verifiedUserId,
      requested: 1
    });

    if (decision.conclusion === "ERROR") {
      return NextResponse.json(
        { error: "Security verification is temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (decision.isDenied()) {
      return NextResponse.json(
        { error: "Request limit reached. Please try again later." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    return null;
  } catch {
    return NextResponse.json(
      { error: "Security verification is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
