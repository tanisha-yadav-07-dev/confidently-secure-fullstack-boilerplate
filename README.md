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
- **Turnstile verification helper** — server-side Siteverify call; requires the expected hostname and action and fails closed.
- **Database security baseline** — profile ownership policies, row-level security, and a non-exposed schema for webhook receipts.
- **Environment validation** — public configuration is separated from server-only secrets.
- **CI workflow** — lint, TypeScript validation, and a production build.

## Technology

- Next.js 16
- React 19
- TypeScript
- Supabase Auth and PostgreSQL
- Cloudflare Turnstile (server verification helper)

## Quick start

### Requirements

- Node.js 22 or newer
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
| `APP_BASE_URL` | Reserved for canonical application URL configuration | Server configuration |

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

Turnstile must be verified server-side. The supplied helper checks success, hostname, and action. A production form must call it before performing the protected operation and must not treat a browser-side callback or boolean as proof of verification.

Add rate limiting and abuse monitoring at the server/API boundary before exposing expensive or sensitive operations.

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

The following are planned integration points, not claims of completed functionality:

- Arcjet bot detection and rate limiting
- Google sign-in through Supabase Auth
- Stripe checkout and signed webhooks
- Shopify OAuth and signed webhooks
- A constrained Groq-powered support assistant

Each integration should be implemented as an isolated server-side module with explicit configuration, authorization, validation, safe logging, and tests before it is advertised as ready.

## Repository topics

`security` · `secure` · `cybersecurity` · `saas` · `saas-boilerplate` · `full-stack-boilerplate` · `security-first` · `nextjs` · `typescript` · `supabase` · `authentication` · `authorization` · `cloudflare-turnstile` · `captcha` · `bot-protection` · `rate-limiting` · `api-security` · `webhook-security` · `stripe-integration` · `shopify-integration`

## Project status

This repository is a starter foundation under active development. It is not a security certification, and it does not claim that the planned integrations are production-ready. Review the code, configure your own provider credentials, add application-specific authorization and tests, and run a security review before handling real users, payments, or sensitive data.

## License

No license has been added yet. Until a license is chosen and committed, the repository should not be treated as granting general permission to reuse, modify, or redistribute its code.
