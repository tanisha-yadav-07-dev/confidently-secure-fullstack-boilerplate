# Security Policy

## Supported versions

This project is under active development. Until a tagged release policy is published, only the latest state of the default branch is considered for security fixes.

## Reporting a vulnerability

Please do not publish exploitable vulnerability details in a public issue.

Use GitHub's **Report a vulnerability** feature / private security advisory for this repository. Include:

- A concise description of the affected component.
- Reproduction steps or a proof of concept that does not access real user data.
- The impact and any known prerequisites.
- A suggested mitigation, if available.

Do not include credentials, personal data, live tokens, or secrets in a report.

## Security design principles

- Authentication and authorization are separate checks.
- Authorization must be enforced on the server and at the database boundary.
- Secrets remain server-side and must never be logged.
- External tokens and webhook signatures must be verified before sensitive operations.
- Security controls fail closed when verification cannot be completed.
- Every exposed database table must have explicit row-level security policies.

## Scope note

A security feature is only considered implemented when its code path, configuration, failure handling, and tests are present. Roadmap items and documentation examples are not evidence that an integration is active.
