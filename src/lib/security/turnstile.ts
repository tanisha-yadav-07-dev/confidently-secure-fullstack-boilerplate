import "server-only";
import { getServerSecret } from "@/lib/env";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type TurnstileResponse = {
  success: boolean;
  hostname?: string;
  action?: string;
  "error-codes"?: string[];
};

export async function verifyTurnstileToken(input: {
  token: string;
  remoteIp?: string;
  expectedHostname?: string;
  expectedAction?: string;
}): Promise<boolean> {
  if (!input.token || input.token.length > 2048) return false;

  const body = new URLSearchParams({
    secret: getServerSecret("TURNSTILE_SECRET_KEY"),
    response: input.token
  });
  if (input.remoteIp) body.set("remoteip", input.remoteIp);

  const response = await fetch(VERIFY_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(5000)
  });

  if (!response.ok) return false;
  const result = (await response.json()) as TurnstileResponse;

  if (!result.success) return false;
  if (input.expectedHostname && result.hostname !== input.expectedHostname) return false;
  if (input.expectedAction && result.action !== input.expectedAction) return false;
  return true;
}