---
name: security
description: Use when changing authentication, authorization, personal data handling, uploads, or configuration.
---

# Security review workflow

1. Trace the existing authentication and authorization checks through the affected route and service layers.
2. Validate untrusted input at the server boundary using the project's existing validation approach.
3. Enforce permissions on the server; frontend hiding alone is not access control.
4. Avoid logging credentials, tokens, or unnecessary personal data. Keep secrets out of source control and agent notes.
5. Preserve safe defaults and return errors that do not expose internal details.
