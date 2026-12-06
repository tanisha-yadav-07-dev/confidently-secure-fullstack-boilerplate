import "server-only";

import { detectPromptInjection, launchArcjet } from "@arcjet/guard";
import { getServerSecret } from "@/lib/server-env";

const MAX_UNTRUSTED_TEXT_LENGTH = 12_000;

function createArcjetGuard() {
  return launchArcjet({
    key: getServerSecret("ARCJET_KEY")
  });
}

const promptInjectionRule = detectPromptInjection();

/**
 * Screen untrusted text before it is placed in an AI model context.
 *
 * Call this for user messages AND for untrusted retrieved content (web pages,
 * uploaded documents, emails, integration responses, and tool output). A
 * successful scan is not authorization to read or disclose private records.
 *
 * Arcjet Guard can fail open for some policy/service errors. This helper
 * explicitly rejects failed-open decisions so unchecked content never reaches
 * the model through this boundary.
 */
export async function assertUntrustedTextIsSafe(
  label: "ai.user_message" | "ai.retrieved_content",
  text: string
): Promise<void> {
  if (
    typeof text !== "string" ||
    text.length === 0 ||
    text.length > MAX_UNTRUSTED_TEXT_LENGTH
  ) {
    throw new Error("UNTRUSTED_CONTENT_REJECTED");
  }

  const decision = await createArcjetGuard().guard({
    label,
    rules: [promptInjectionRule(text)]
  });

  if (decision.conclusion === "DENY" || decision.hasFailedOpen()) {
    throw new Error("UNTRUSTED_CONTENT_REJECTED");
  }
}
