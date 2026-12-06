import "server-only";

import arcjet, { detectBot, filter, fixedWindow, shield } from "@arcjet/next";
import { isMissingUserAgent, isSpoofedBot } from "@arcjet/inspect";
import { NextRequest, NextResponse } from "next/server";
import { getServerSecret } from "@/lib/server-env";

const baseRules = [
  shield({ mode: "LIVE" }),
  fixedWindow({ mode: "LIVE", window: "1m", max: 120 })
];

let publicClient: ReturnType<typeof arcjet> | undefined;
let apiClient: ReturnType<typeof arcjet> | undefined;
let mutationClient: ReturnType<typeof arcjet> | undefined;

function getPublicClient() {
  // Public page views get WAF and coarse rate limiting. Run bot detection and
  // advanced-signal evaluation only on API requests and mutations to control
  // usage costs and focus checks on sensitive application entry points.
  publicClient ??= arcjet({
    key: getServerSecret("ARCJET_KEY"),
    rules: baseRules
  });
  return publicClient;
}

function getApiClient() {
  apiClient ??= arcjet({
    key: getServerSecret("ARCJET_KEY"),
    rules: [
      ...baseRules,
      detectBot({ mode: "LIVE", allow: [] })
    ]
  });
  return apiClient;
}

function getMutationClient() {
  mutationClient ??= arcjet({
    key: getServerSecret("ARCJET_KEY"),
    rules: [
      ...baseRules,
      detectBot({ mode: "LIVE", allow: [] }),
      filter({
        mode: "LIVE",
        deny: ['len(http.request.cookie["aj_signals"]) eq 0']
      })
    ]
  });
  return mutationClient;
}

/**
 * Abuse filtering only. Every data handler must still authenticate the user,
 * authorize each record, and rely on database RLS.
 */
export async function protectIncomingRequest(
  request: NextRequest
): Promise<NextResponse | null> {
  try {
    if (!process.env.ARCJET_KEY) {
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Service security is not configured." },
          { status: 503, headers: { "Cache-Control": "no-store" } }
        );
      }
      return null;
    }

    const isApiRequest = request.nextUrl.pathname.startsWith("/api/");
    const isMutation = !["GET", "HEAD", "OPTIONS"].includes(request.method);
    const client = isMutation
      ? getMutationClient()
      : isApiRequest
        ? getApiClient()
        : getPublicClient();

    const decision = await client.protect(request);

    // Arcjet SDKs can fail open on analysis errors. Treat ERROR as unavailable
    // verification, never as an allow decision.
    if (decision.conclusion === "ERROR") {
      return NextResponse.json(
        { error: "Security verification is temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    // Inspect spoofing explicitly. Bot allowlists remain empty by default, so
    // no crawler gets a bypass merely by claiming a trusted User-Agent.
    if (
      decision.results.some(isSpoofedBot) ||
      decision.results.some(isMissingUserAgent)
    ) {
      return NextResponse.json(
        { error: "Request blocked by security policy." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (decision.isDenied()) {
      const status = decision.reason.isRateLimit() ? 429 : 403;
      return NextResponse.json(
        { error: status === 429 ? "Request limit reached." : "Request blocked by security policy." },
        { status, headers: { "Cache-Control": "no-store" } }
      );
    }

    return null;
  } catch {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Security verification is temporarily unavailable." },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }
    return null;
  }
}
