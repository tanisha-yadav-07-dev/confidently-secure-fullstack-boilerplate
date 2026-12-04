# Build SaaS. Start secure.

**A security-first SaaS boilerplate for full-stack developers.** Production-minded architecture, standard webhooks, and ready-to-configure integrations—built to help you ship faster without overlooking security.

Built for SaaS founders, full-stack developers, indie hackers, and startup teams.

## Included foundation

- Next.js App Router + strict TypeScript
- Supabase SSR clients with cookie-based sessions
- Session refresh in the Next.js 16 `proxy.ts` convention
- Per-request nonce-based Content Security Policy and baseline security headers
- Server-side Cloudflare Turnstile verification helper (fail closed)
- Supabase starter migration with RLS, ownership policies, and a private webhook receipt table
- Health endpoint, environment validation, and a small accessible landing page
- No client-side secrets, no client-trusted roles, and no public admin surface

## Integrations roadmap

Arcjet bot protection/rate limits, Google OAuth via Supabase Auth, Stripe checkout + signed webhooks, Shopify OAuth + signed webhooks, and a constrained Groq assistant should be enabled as isolated server-side modules. They are not active until their server configuration, callback validation, database policies, and tests are implemented.

## Requirements

- Node.js 22+
- A Supabase project (use a dedicated project for this starter)
- npm

## Setup

1. Copy `.env.example` to `.env.local`.
2. Add your Supabase project URL and publishable key.
3. Install dependencies with `npm install` and commit the generated `package-lock.json`.
4. Apply the SQL migration using the Supabase CLI after reviewing it in your own project.
5. Run `npm run dev`.
6. Run `npm run lint`, `npm run typecheck`, and `npm run build` before deployment.

The app intentionally does not ship with service-role keys, provider secrets, or live payment credentials. Never put secrets in `NEXT_PUBLIC_*` variables.

## Environment variables

| Variable | Where it is used | Secret? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + server | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser + server | No |
| `TURNSTILE_SECRET_KEY` | Server only | Yes |
| `APP_BASE_URL` | Server configuration | No |

## Security invariants

- Authentication is not authorization: every protected server action/route must call `auth.getUser()` and enforce resource ownership.
- Never authorize from `user_metadata`, client-supplied IDs, hidden UI controls, or a role value stored in browser state.
- Keep service-role/secret keys on trusted servers only. Prefer publishable keys for normal app traffic.
- Verify Turnstile tokens on the server with expected hostname/action checks.
- Verify webhook signatures against the raw request body before processing; persist provider event IDs for idempotency.
- Use explicit RLS policies for every exposed table. Do not add broad `SECURITY DEFINER` functions or views that bypass RLS.
- Never log environment objects, credentials, cookies, authorization headers, OAuth codes, or webhook payload secrets.
- Keep authenticated responses private and non-cacheable.
- Do not enable a provider integration until its callback, signature, replay, ownership, and failure-path tests pass.

## Repository topics

security, secure, saas, saas-boilerplate, full-stack-boilerplate, security-first, secure-by-default, nextjs, typescript, supabase, authentication, authorization, google-oauth, cloudflare-turnstile, captcha, arcjet, bot-protection, rate-limiting, webhook-security, stripe-integration, shopify-integration, api-security, content-security-policy, csp, csrf-protection, input-validation, secure-saas-starter, startup-boilerplate, indie-hackers, production-ready

## Status

This is a starter foundation, not a certification or a claim that every planned integration is production-ready. Run the full test suite and review the generated security configuration for your deployment domains before handling real users or payments.


## Cybersecurity philosophy

> In cybersecurity, the goal is to make the attack more expensive than the reward.

SecureStack is built around this principle: reduce the attack surface, make abuse costly, limit the blast radius, and ensure sensitive actions require server-side verification and explicit authorization. No single control guarantees security; layered defenses, safe defaults, monitoring, and continuous testing work together to raise the cost of attacking the system.
