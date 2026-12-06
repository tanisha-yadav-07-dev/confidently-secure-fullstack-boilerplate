import "server-only";

import { getServerSecret } from "@/lib/server-env";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_TOKEN_LENGTH = 2048;
const MAX_HOSTNAME_LENGTH = 253;
const MAX_ACTION_LENGTH = 32;

type TurnstileResponse = {
  success?: unknown;
  hostname?: unknown;
  action?: unknown;
};

type VerifyTurnstileInput = {
  token: string;
  expectedHostname: string;
  expectedAction: string;
  remoteIp?: string;
};

/**
 * Verify a Turnstile token on the server before performing a protected
 * operation. Siteverify enforces token expiry and single-use redemption.
 *
 * remoteIp must only come from a trusted platform proxy. Never accept it
 * directly from a client-controlled header.
 */
export async function verifyTurnstileToken(
  input: VerifyTurnstileInput
): Promise<boolean> {
  if (
    typeof input.token !== "string" ||
    input.token.length === 0 ||
    input.token.length > MAX_TOKEN_LENGTH ||
    input.token.trim() !== input.token ||
    typeof input.expectedHostname !== "string" ||
    input.expectedHostname.length === 0 ||
    input.expectedHostname.length > MAX_HOSTNAME_LENGTH ||
    typeof input.expectedAction !== "string" ||
    input.expectedAction.length === 0 ||
    input.expectedAction.length > MAX_ACTION_LENGTH ||
    (input.remoteIp !== undefined && input.remoteIp.length > 64)
  ) {
    return false;
  }

  let secret: string;
  try {
    secret = getServerSecret("TURNSTILE_SECRET_KEY");
  } catch {
    return false;
  }

  const body = new URLSearchParams({
    secret,
    response: input.token
  });

  if (input.remoteIp) {
    body.set("remoteip", input.remoteIp);
  }

  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(5000)
    });

    if (!response.ok) return false;

    const result: unknown = await response.json();
    if (!result || typeof result !== "object") return false;

    const verified = result as TurnstileResponse;
    return (
      verified.success === true &&
      verified.hostname === input.expectedHostname &&
      verified.action === input.expectedAction
    );
  } catch {
    // Fail closed. Never log the token, secret, or provider response body.
    return false;
  }
}
