# Build SaaS. Start secure.

**A security-first, full-stack SaaS boilerplate for developers who want security built into the foundation—not bolted on later.**

Production-minded architecture, reusable security controls, and integration-ready patterns to help you ship faster without treating security as an afterthought.

Built for SaaS founders, full-stack developers, indie hackers, and startup teams.

> **Cybersecurity philosophy**
>
> In cybersecurity, the goal is to make the attack more expensive than the reward.

Our approach is to reduce the attack surface, raise the cost of abuse, limit the blast radius, and protect sensitive operations with layered controls. No single tool makes an application secure. Good architecture, strict authorization, safe defaults, monitoring, and continuous verification work together.

## What is included

- **Next.js App Router and TypeScript** — a small, structured application foundation.
- **Supabase SSR authentication clients** — browser and server clients with cookie-based sessions.
- **Session refresh proxy** — uses the Next.js 16 `proxy.ts` convention.
- **Security headers and CSP** — per-request nonce-based Content Security Policy and baseline browser protections.
- **Cloudflare Turnstile verification helper** — server-side Siteverify, expected hostname/action checks, five-minute expiry and single-use token validation; fails closed.
- **Arcjet request protection** — Shield WAF, per-IP limits, deny-by-default bot checks, and explicit spoofed-bot inspection.
- **Arcjet advanced browser signals** — browser telemetry is loaded globally; browser mutations require the `aj_signals` cookie.
- **Per-user AI quota helper** — token-bucket limits keyed by verified Supabase user ID plus a separate per-IP ceiling; must be called by each future AI route.
- **Arcjet AI prompt guard** — reusable fail-closed prompt-injection screening for untrusted user messages and public retrieved content before model context. Confidential records must not be sent to the remote detector.
- **Database security baseline** — profile ownership policies, row-level security, and a non-exposed schema for webhook receipts.
- **Environment validation** — public configuration is separated from server-only secrets.
- **CI workflow** — lint, TypeScript validation, and a production build.

## Technology

- Next.js 16
- React 19
- TypeScript
- Supabase Auth and PostgreSQL
- Cloudflare Turnstile (server verification helper)
- Arcjet Next.js SDK (Shield, bot detection, advanced signals, filters, rate limiting)
- Arcjet Inspect (spoofed-bot and missing-user-agent inspection)
- Arcjet Guard (AI prompt-injection screening; explicitly supplied text is sent to Arcjet for analysis, so do not submit confidential database content)

## Quick start

### Requirements

- Node.js 22.21.0 or newer
- npm
- A Supabase project

### Install

```bash
git clone https://github.com/tanisha-yadav-07-dev/confidently-secure-fullstack-boilerplate.git
cd confidently-secure-fullstack-boilerplate
cp .env.example .env.local
npm install
```

Add the Supabase project URL and publishable key to `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
ARCJET_KEY=YOUR_ARCJET_KEY
TURNSTILE_SECRET_KEY=YOUR_TURNSTILE_SECRET_KEY
```

Then run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Database

Review and apply the migration in `supabase/migrations/` using the Supabase CLI or SQL editor. Apply migrations to a dedicated development project first; do not run unreviewed migrations against a production database.

### Validate locally

```bash
npm run lint
npm run typecheck
npm run build
```

The CI workflow currently installs from `package.json`. Generate and commit `package-lock.json` with your chosen npm version before relying on `npm ci` for reproducible installs.

## Environment variables

| Variable | Purpose | Exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key | Public |
| `TURNSTILE_SECRET_KEY` | Cloudflare Siteverify secret | Server only |
| `ARCJET_KEY` | Arcjet site key for request and AI guard protection | Server only |

Never place service-role keys, OAuth client secrets, payment secrets, webhook signing secrets, or private API keys in a `NEXT_PUBLIC_*` variable.

## Security model

### Authentication is not authorization

A valid session identifies a user; it does not grant access to every resource. Every protected Route Handler, Server Action, and server-side operation must independently validate the user with Supabase `auth.getUser()` and enforce ownership or membership for the requested resource.

### Database access

- Enable RLS on every table exposed through the Supabase Data API.
- Write explicit policies for each operation.
- Scope reads and writes to the authenticated user or verified organization membership.
- Never trust client-supplied ownership IDs, user metadata, hidden UI controls, or browser state for authorization.
- Keep privileged service-role operations on trusted server code only.

### Bot and abuse protection

Turnstile must be verified server-side. The supplied helper checks success, hostname, and action. A production form must call it before performing the protected operation and must not treat a browser-side callback or boolean as proof of verification. The current starter has the verifier but no signup/login form wired to it yet.

Arcjet is wired into `proxy.ts`: Shield and a 120-request-per-minute fixed-window limit cover dynamic requests. APIs and mutations deny all detected bot categories by default; `isSpoofedBot` and missing-User-Agent inspection are explicit checks. Public page views receive Shield and the coarse IP ceiling without invoking bot detection. Arcjet advanced-signal evaluation is usage-based; this implementation invokes bot detection only on APIs and mutations, not every public page view. Monitor usage in the Arcjet dashboard and confirm plan pricing before production rollout. No crawler is allowlisted by default; if a future SEO requirement adds a crawler allowlist, verify spoofed-bot detection is available on the Arcjet plan before enabling it. Browser mutations also require Arcjet's `aj_signals` cookie. The Arcjet browser script is loaded in the root layout and the CSP permits the required Arcjet signal origins and WebAssembly execution. This telemetry is an abuse signal, not authentication or proof of a human; keep authorization and per-user quotas independent. Configure `ARCJET_KEY` in every Vercel environment. In production, missing configuration, Arcjet exceptions, or an Arcjet `ERROR` conclusion return 503 rather than silently bypassing the check. These request controls do not replace authentication, tenant authorization, RLS, or per-user quotas on costly AI actions. `src/lib/security/ai-rate-limit.ts` provides a per-verified-user token bucket (10-token burst, refilling one token every six seconds) plus a separate 60-per-minute IP ceiling. It is not active until every AI Route Handler calls it after `auth.getUser()` and passes only the verified `user.id`.

Turnstile tokens are time-limited and single-use at Cloudflare Siteverify. The helper rejects invalid tokens, hostname/action mismatches, provider failures, and timeouts. A form or server action is not protected until it explicitly calls this helper before its mutation; never accept a client-supplied `captchaVerified` flag. Configure the Cloudflare widget in **Managed** mode and restrict its allowed hostnames in Cloudflare. The widget must be added to each relevant form; that UI and its server mutation are not present in this starter yet.

### Webhooks and integrations

Provider integrations are not enabled merely because their names appear in the roadmap. Before enabling one:

- Verify signatures against the provider's required raw request body.
- Validate callback state, redirect URI, and OAuth scopes.
- Enforce replay protection and idempotency.
- Persist event IDs and process retries safely.
- Authorize every resulting database operation.
- Keep provider credentials server-side and redact them from logs.

### Logging and secrets

Never log environment objects, access tokens, refresh tokens, cookies, authorization headers, OAuth codes, webhook signatures, payment data, or raw secret-bearing provider payloads. Log safe event identifiers and sanitized error categories instead.

## Integration roadmap

The following remain planned integration points, not claims of completed functionality:
- Google sign-in through Supabase Auth
- Stripe checkout and signed webhooks
- Shopify OAuth and signed webhooks
- A constrained Groq-powered support assistant (the Arcjet AI screening helper exists, but there is not yet an AI route or model/tool implementation to wire it into)

Each integration should be implemented as an isolated server-side module with explicit configuration, authorization, validation, safe logging, and tests before it is advertised as ready.

## Repository topics

`security` · `cybersecurity` · `secure` · `saas` · `saas-boilerplate` · `full-stack-boilerplate` · `nextjs` · `nextjs-starter` · `typescript` · `supabase` · `postgresql` · `authentication` · `authorization` · `captcha` · `cloudflare-turnstile` · `bot-protection` · `rate-limiting` · `api-security` · `security-headers` · `indie-hackers`

## Project status

This repository is a starter foundation under active development. It is not a security certification, and it does not claim that the planned integrations are production-ready. Review the code, configure your own provider credentials, add application-specific authorization and tests, and run a security review before handling real users, payments, or sensitive data.

## License

No license has been added yet. Until a license is chosen and committed, the repository should not be treated as granting general permission to reuse, modify, or redistribute its code.
