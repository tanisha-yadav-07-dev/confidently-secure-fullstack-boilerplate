import "server-only";

export function getServerSecret(name: "TURNSTILE_SECRET_KEY" | "ARCJET_KEY"): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required server configuration: ${name}`);
  }

  return value;
}
