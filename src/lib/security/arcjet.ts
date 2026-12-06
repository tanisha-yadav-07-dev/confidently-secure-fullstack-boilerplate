import "server-only";

import arcjet, { detectBot, fixedWindow, shield } from "@arcjet/next";
import { NextRequest, NextResponse } from "next/server";
import { getServerSecret } from "@/lib/server-env";

const baseRules = [
  shield({ mode: "LIVE" }),
  fixedWindow({
    mode: "LIVE",
    window: "1m",
    max: 120
  })
];

let baseClient: ReturnType<typeof arcjet> | undefined;
let apiClient: ReturnType<typeof arcjet> | undefined;

function getBaseClient() {
  baseClient ??= arcjet({
    key: getServerSecret("ARCJET_KEY"),
    rules: baseRules
  });
  return baseClient;
}

function getApiClient() {
  apiClient ??= arcjet({
    key: getServerSecret("ARCJET_KEY"),
    rules: [
      ...baseRules,
      detectBot({
        mode: "LIVE",
        allow: ["CATEGORY:WEBHOOK"]
      })
    ]
  });
  return apiClient;
}

/**
 * Apply Arcjet to every dynamic request at the Next.js proxy boundary.
 * Shield and a per-IP fixed-window ceiling cover all dynamic traffic.
 * Detected automated clients are additionally denied on API endpoints and
 * non-read mutations, including Server Action POSTs.
 *
 * This is defense-in-depth abuse filtering. It does not authenticate a
 * caller, authorize a record, replace Supabase RLS, or secure direct database
 * access. Every data operation must still enforce those controls itself.
 */
export async function protectIncomingRequest(
  request: NextRequest
): Promise<NextResponse | null> {
  try {
    if (!process.env.ARCJET_KEY) {
      // Do not silently run an unprotected production deployment.
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Service security is not configured." },
          { status: 503 }
        );
      }
      return null;
    }

    const isApiRequest = request.nextUrl.pathname.startsWith("/api/");
    const isMutation = !["GET", "HEAD", "OPTIONS"].includes(request.method);
    const client = isApiRequest || isMutation ? getApiClient() : getBaseClient();

    const decision = await client.protect(request);

    if (decision.isDenied()) {
      return NextResponse.json(
        { error: "Request blocked by security policy." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    return null;
  } catch {
    // Fail closed if Arcjet is configured but its protection check fails.
    // No request body, headers, token, or provider error is logged.
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Security verification is temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }
    return null;
  }
}
