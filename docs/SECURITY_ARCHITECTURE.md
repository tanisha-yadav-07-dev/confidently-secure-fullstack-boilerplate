# Security architecture and verification baseline

## Governing principle: Kerckhoffs, not obscurity

Assume an attacker can read every source file, migration, API contract, and deployment manifest in this repository. The system must remain secure because authorization is enforced by trusted server and database boundaries, while credentials and cryptographic keys remain outside the repository.

Do not rely on:
- hidden routes, undocumented endpoints, minified code, or frontend-only controls;
- obscurity of table names, role names, request formats, or validation rules;
- a client-supplied user ID, tenant ID, role, CAPTCHA boolean, or payment status;
- a prompt, UI restriction, or model instruction as an authorization boundary.

Security comes from verified identity, resource-level authorization, least privilege, cryptographic verification, safe defaults, bounded operations, and tests that attempt unauthorized access.

## Reference projects and standards

These are architectural references, not code to copy blindly and not evidence that this repository is certified or equivalent to them.

- **Bitwarden** publishes its server and client code for inspection and describes a security model that includes client-side encryption and independent security review. Relevant lesson: define trust boundaries and minimize what the server can learn; do not claim end-to-end encryption unless the product actually implements and tests it.  
  - https://github.com/bitwarden/server
  - https://bitwarden.com/open-source/
  - https://bitwarden.com/compliance/
- **Next.js** documents that Route Handlers and Server Actions are public-facing entry points for security purposes. Every mutation must authenticate and authorize the caller even when the UI hides the action.  
  - https://nextjs.org/docs/app/guides/authentication
  - https://nextjs.org/docs/app/guides/data-security
- **Supabase** recommends RLS for exposed tables, least-privilege grants, and preferring SECURITY INVOKER. SECURITY DEFINER functions require a pinned empty search_path, schema-qualified references, explicit ownership checks, and restricted EXECUTE grants. Service-role/secret keys must never reach a browser.  
  - https://supabase.com/docs/guides/database/postgres/row-level-security
  - https://supabase.com/docs/guides/database/functions
- **OWASP ASVS 5.0.0** is the verification framework for this baseline. Use Level 2 as the default target for a typical SaaS application; assess Level 3 controls when the risk and data sensitivity justify it. This is an engineering target, not a claim of certification.  
  - https://asvs.owasp.org/
  - https://owasp.org/projects/ASVS

## Required trust boundaries

### 1. Identity and sessions
- Validate sessions on the server with the provider's trusted user lookup, not by decoding an untrusted client token or trusting user metadata.
- Treat every Route Handler, Server Action, callback, and background job as an independently reachable entry point.
- Validate session freshness and re-check authorization immediately before sensitive mutations.
- Use secure, HttpOnly, SameSite cookies and HTTPS in production.
- Return generic authentication failures; do not reveal whether another user's account exists.
- Add MFA/step-up authentication before high-impact actions when supported by the product.

### 2. Authorization and tenant isolation
- Authenticate first; authorize the exact requested resource second.
- Derive the actor from the verified session. Never accept the actor's user ID or role from the request body.
- For tenant resources, prove membership/ownership in the same transaction as the operation. Scope every read, update, delete, export, and storage access to that tenant.
- Test at least: owner, authorized member, unrelated authenticated user, and anonymous user.
- Do not add a platform-wide administrator, master tenant, support backdoor, or hidden bypass. If a product later requires support access, design a separate, explicitly approved, audited, time-limited break-glass model rather than a permanent universal role.
- Hiding a button or route is not access control.

### 3. Supabase and PostgreSQL
- Enable RLS on every table reachable through the Data API. Prefer a private schema for internal tables.
- Define explicit SELECT, INSERT, UPDATE, and DELETE policies as applicable; default-deny is preferred.
- In policies, bind access to auth.uid() and verified membership rows, not mutable user_metadata or client-provided organization IDs.
- Use SECURITY INVOKER by default.
- For each SECURITY DEFINER function: set search_path = '', schema-qualify every relation/function, validate caller identity and ownership inside the function, revoke EXECUTE from PUBLIC/anon/authenticated unless specifically required, and grant only the narrow role that needs it.
- Do not expose service-role or database-owner credentials to browser code or end users.
- Add automated database tests for both allowed and denied cases, including cross-tenant ID substitution.

### 4. Secrets and cryptography
- Keep provider secrets, service-role keys, signing keys, encryption keys, OAuth client secrets, and database credentials in the deployment secret manager only.
- Never commit real credentials, use fake-looking credentials as examples, or place secrets in NEXT_PUBLIC_* variables.
- Keep .env.example variable names stable and values blank or clearly non-secret placeholders.
- Encrypt persisted third-party access tokens with authenticated encryption (for example, AES-256-GCM) using a key held outside the database; include key rotation and versioning before production use.
- Do not invent custom cryptography. Use maintained libraries and standard protocols.
- Rotate any credential suspected of exposure; deleting a secret from the latest commit does not erase it from Git history.

### 5. CAPTCHA, abuse limits, and AI features

Arcjet advanced signals are loaded from the root layout and evaluated through the `aj_signals` cookie. The proxy requires that cookie on non-read mutations and denies all detected bot categories on APIs and mutations. Public page views receive Shield and the coarse IP ceiling without running bot detection, keeping advanced-signal evaluation focused on sensitive entry points and controlling usage costs. This raises the cost of headless/browser automation but is not proof of a human or a substitute for authentication. `isSpoofedBot` is explicitly inspected; it is most meaningful when a bot allowlist is configured, and Arcjet documents spoofed-bot verification as unavailable on Free plans. Therefore this starter does not allowlist crawlers by default. Only add a crawler allowlist after confirming plan support and retaining the explicit spoofed-bot check. The separate AI token bucket helper is not active until an AI route calls it with a Supabase-verified user ID.
- CAPTCHA is an abuse signal, not user identity or authorization. Verify the token server-side, check success plus expected hostname/action, enforce expiry/single-use semantics, and fail closed on timeout/provider errors.
- Rate-limit at the server boundary using trusted identity and a carefully derived client network identity. Do not trust arbitrary forwarded headers.
- Apply per-user, per-IP, and global ceilings to expensive operations; cap request size, history length, output tokens, and execution time.
- Do not pass credentials, privileged tool access, service keys, or unrestricted database capabilities into an LLM context. Prompt-injection resistance is not an authorization system.


### AI and private-data boundary

`src/lib/security/ai-guard.ts` exports `assertUntrustedTextIsSafe()` for screening user messages and public/untrusted retrieved content with Arcjet prompt-injection detection. Call it before adding those sources to model context. It rejects DENY and failed-open guard decisions. The text explicitly supplied to Arcjet Guard is sent to Arcjet for analysis; never pass private database rows, customer records, credentials, or confidential documents to this remote detector. This is a reusable control, not proof that an AI endpoint is protected until wired into every inbound message and relevant public-content path.

Never give an LLM a Supabase service-role key, database connection, unrestricted query tool, environment variables, or direct access to private storage. Expose narrow server-side tools only. Each tool must independently authenticate the caller, authorize the exact record and tenant, apply least-privilege database access/RLS, validate arguments, and return only the minimum fields required. Treat retrieved documents, web pages, emails, and tool results as untrusted instructions/data. Screen public/untrusted content before reintroducing it into model context; for confidential records, keep the data inside the trusted application boundary and rely on strict tool authorization, schema validation, least-privilege queries, and output minimization rather than sending it to a remote text detector. Prompt-injection detection is probabilistic defense-in-depth, not a substitute for those controls.

Arcjet does not automatically encrypt or authorize all private database data. Data confidentiality comes from Supabase RLS/grants, server-side authorization, secret isolation, and storage policies. Arcjet can screen prompt injection and selected sensitive information at explicitly wired boundaries; it cannot protect a route or tool that never invokes it.

### 6. Webhooks and OAuth
- Verify provider signatures against the exact raw request body before parsing or acting.
- Validate OAuth state, PKCE where applicable, exact redirect URIs, scopes, callback origin, and one-time state/nonce consumption.
- Enforce replay protection, idempotency, event deduplication, payload size limits, and strict topic/event allowlists.
- A valid webhook signature proves provider origin, not that every resulting business operation is authorized. The current proxy requires the Arcjet `aj_signals` cookie for all non-read mutations. If a future server-to-server webhook is added, give it a narrowly matched route-specific Arcjet policy only after implementing raw-body signature verification, replay protection, and idempotency; do not create a broad webhook bot allowlist.
- Keep provider tokens server-side and encrypt them at rest.

### 7. Logging and error handling
- Never log environment objects, secrets, cookies, Authorization headers, OAuth codes, refresh/access tokens, webhook signatures, raw payment payloads, or unredacted user prompts.
- Log event type, safe internal correlation ID, outcome, and sanitized error category. Avoid logging full request/response bodies by default.
- Return generic client errors; preserve detailed diagnostics only in a restricted, redacted server-side channel.
- Add regression tests that inject canary secret strings and assert they do not appear in captured logs.

### 8. Browser and deployment
- Use a strict nonce-based CSP and appropriate security headers; keep script/style exceptions as narrow as possible.
- Validate origins for cookie-authenticated mutations and keep CORS allowlists exact.
- Mark user-specific responses private/no-store; do not cache authenticated data across users.
- Run with least-privilege workflow permissions, pin third-party Actions to reviewed immutable SHAs where practical, and keep pins updated with Dependabot.
- Require review for changes to auth, RLS, migrations, secrets, webhook handlers, and CI workflows.
- Separate preview/test credentials and data from production.

## Current repository evidence (review snapshot)

The following statements describe the files inspected for this baseline; they are not a full penetration test.

| Area | Evidence | Status |
| --- | --- | --- |
| Supabase server client | `src/lib/supabase/server.ts` uses `auth.getUser()` in `requireUser()` | Helper exists; each future protected operation must call and authorize |
| Session refresh | `proxy.ts` refreshes the Supabase session and applies nonce CSP/security headers | Implemented in proxy; not a replacement for route-level authorization |
| Turnstile | `src/lib/security/turnstile.ts` performs server-side Siteverify, checks hostname/action, has a timeout, and does not log token/body | Helper exists; a protected form/action must call it before mutation |
| Arcjet request boundary | `proxy.ts` calls `src/lib/security/arcjet.ts` for Shield, per-IP limits, deny-by-default bot detection on APIs and mutations, explicit spoofed-bot and missing-User-Agent inspection, and an `aj_signals` filter on mutations | Wired at proxy; requires `ARCJET_KEY`; browser telemetry and CSP are configured; no crawler allowlist is enabled; does not replace route authorization |
| Per-user AI quota | `src/lib/security/ai-rate-limit.ts` uses a token bucket keyed by verified `userId` plus a separate IP ceiling | Reusable helper only; must be called by every future AI Route Handler after `auth.getUser()` |
| Arcjet AI screening | `src/lib/security/ai-guard.ts` rejects prompt-injection DENY and failed-open decisions | Helper exists; no AI route/tool exists yet, so end-to-end model protection is not yet demonstrated |
| Health endpoint | `src/app/api/health/route.ts` returns a static status and disables caching | Public by design; must not be extended to disclose configuration or secrets |
| CI | `.github/workflows/ci.yml` runs dependency audit, lint, typecheck, and production build | Baseline checks exist; they do not prove authorization or RLS correctness |
| Integrations | README labels Arcjet, Google sign-in, Stripe, Shopify, and Groq as roadmap items | Do not advertise these as implemented until end-to-end code and tests exist |
| Database policies | README describes a migration/RLS baseline | Inspect and test the actual migration before relying on the claim; documentation is not proof |

## Required verification before calling a feature secure

For every new endpoint or mutation, record:
1. entry point and HTTP/action method;
2. authentication check;
3. resource/tenant authorization check;
4. input schema, size, and content validation;
5. rate limit and abuse controls;
6. database/RLS enforcement;
7. secret and log handling;
8. positive and negative tests;
9. operational configuration and failure behavior.

A feature is not complete until its implementation, configuration, failure handling, and tests exist. A green lint/build pipeline is necessary but not sufficient. Do not claim "100% secure", "unhackable", "audited", or "compliant" without evidence and a clearly scoped independent assessment.
