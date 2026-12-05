## Summary

<!-- What changed and why? -->

## Security impact

- [ ] No new secret or credential is added to source control.
- [ ] No secret is exposed through `NEXT_PUBLIC_*`, client bundles, errors, or logs.
- [ ] Every new Route Handler and Server Action authenticates and authorizes on the server.
- [ ] Tenant/resource ownership is checked server-side and enforced by database RLS where applicable.
- [ ] Inputs, request sizes, and expensive operations are bounded.
- [ ] External callbacks/webhooks verify signatures, state, replay protection, and idempotency where applicable.
- [ ] Failure paths deny access or fail closed; no security bypass is added.
- [ ] Tests cover both permitted and denied access, including cross-tenant access where applicable.
- [ ] Database migrations use least privilege and safe function settings/grants.
- [ ] Logs contain no credentials, tokens, cookies, authorization headers, or raw secret-bearing payloads.

## Verification

- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm run build`
- [ ] `npm audit --audit-level=high`
- [ ] Relevant unit/integration/database tests
- [ ] Security docs and environment examples updated without changing existing environment variable names unnecessarily

## Notes

<!-- Explain any control that does not apply and any manual provider/deployment setup still required. -->
