import "server-only";

import { detectPromptInjection, launchArcjet } from "@arcjet/guard";
import { getServerSecret } from "@/lib/server-env";

const MAX_UNTRUSTED_TEXT_LENGTH = 12_000;

let arcjetGuard: ReturnType<typeof launchArcjet> | undefined;

function getArcjetGuard() {
  arcjetGuard ??= launchArcjet({
    key: getServerSecret("ARCJET_KEY")
  });
  return arcjetGuard;
}

const promptInjectionRule = detectPromptInjection();

/**
 * Screen untrusted text before it is placed in an AI model context.
 *
 * Call this for user messages and public/untrusted retrieved content only.
 * Do NOT send private database rows, customer records, credentials, or other
 * confidential content to this remote prompt detector. Arcjet receives the
 * text explicitly supplied for prompt-injection analysis. A successful scan
 * is not authorization to read or disclose private records.
 *
 * Arcjet Guard can fail open for some policy/service errors. This helper
 * explicitly rejects failed-open decisions so unchecked content never reaches
 * the model through this boundary.
 */
export async function assertUntrustedTextIsSafe(
  label: "ai.user_message" | "ai.public_retrieved_content",
  text: string
): Promise<void> {
  if (
    typeof text !== "string" ||
    text.length === 0 ||
    text.length > MAX_UNTRUSTED_TEXT_LENGTH
  ) {
    throw new Error("UNTRUSTED_CONTENT_REJECTED");
  }

  const decision = await getArcjetGuard().guard({
    label,
    rules: [promptInjectionRule(text)]
  });

  if (decision.conclusion === "DENY" || decision.hasFailedOpen()) {
    throw new Error("UNTRUSTED_CONTENT_REJECTED");
  }
}
