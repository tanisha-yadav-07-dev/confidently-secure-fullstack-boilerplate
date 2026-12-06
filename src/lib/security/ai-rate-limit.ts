import "server-only";

import arcjet, { fixedWindow, tokenBucket } from "@arcjet/next";
import { NextRequest, NextResponse } from "next/server";
import { getServerSecret } from "@/lib/server-env";

let perUserLimiter: ReturnType<typeof arcjet> | undefined;
let perIpLimiter: ReturnType<typeof arcjet> | undefined;

function getPerUserLimiter() {
  perUserLimiter ??= arcjet({
    key: getServerSecret("ARCJET_KEY"),
    characteristics: ["userId"],
    rules: [
      tokenBucket({
        mode: "LIVE",
        refillRate: 1,
        interval: 6,
        capacity: 10
      })
    ]
  });
  return perUserLimiter;
}

function getPerIpLimiter() {
  perIpLimiter ??= arcjet({
    key: getServerSecret("ARCJET_KEY"),
    rules: [
      fixedWindow({
        mode: "LIVE",
        window: "1m",
        max: 60
      })
    ]
  });
  return perIpLimiter;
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
    // Keep the authenticated identity bucket separate from the IP bucket.
    // This prevents an IP rule from accidentally being keyed by userId.
    const userDecision = await getPerUserLimiter().protect(request, {
      userId: verifiedUserId,
      requested: 1
    });

    if (userDecision.conclusion === "ERROR") {
      return NextResponse.json(
        { error: "Security verification is temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (userDecision.isDenied()) {
      return NextResponse.json(
        { error: "Request limit reached. Please try again later." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    const ipDecision = await getPerIpLimiter().protect(request);

    if (ipDecision.conclusion === "ERROR") {
      return NextResponse.json(
        { error: "Security verification is temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (ipDecision.isDenied()) {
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
