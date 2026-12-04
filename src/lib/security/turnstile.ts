import "server-only";

import { getServerSecret } from "@/lib/server-env";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_TOKEN_LENGTH = 2048;

type TurnstileResponse = {
  success: boolean;
  hostname?: string;
  action?: string;
};

type VerifyTurnstileInput = {
  token: string;
  expectedHostname: string;
  expectedAction: string;
  remoteIp?: string;
};

/**
 * Verify a Turnstile token on the server.
 *
 * Hostname and action are mandatory so a valid token from another site or
 * application flow cannot be accepted accidentally. Pass remoteIp only when
 * it comes from a trusted platform proxy, never directly from an arbitrary
 * client-supplied header.
 *
 * Returns false for invalid tokens, provider errors, malformed responses,
 * and network timeouts. Never logs tokens or provider response bodies.
 */
export async function verifyTurnstileToken(
  input: VerifyTurnstileInput
): Promise<boolean> {
  if (
    typeof input.token !== "string" ||
    input.token.length === 0 ||
    input.token.length > MAX_TOKEN_LENGTH ||
    !input.expectedHostname ||
    !input.expectedAction
  ) {
    return false;
  }

  const body = new URLSearchParams({
    secret: getServerSecret("TURNSTILE_SECRET_KEY"),
    response: input.token
  });

  if (input.remoteIp) {
    body.set("remoteip", input.remoteIp);
  }

  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded"
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(5000)
    });

    if (!response.ok) {
      return false;
    }

    const result = (await response.json()) as TurnstileResponse;

    return (
      result.success === true &&
      result.hostname === input.expectedHostname &&
      result.action === input.expectedAction
    );
  } catch {
    // Fail closed. Do not expose provider/network errors to callers or logs.
    return false;
  }
}
