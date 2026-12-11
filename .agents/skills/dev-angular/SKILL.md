---
name: dev-angular
description: Use when implementing or changing Angular frontend features in this repository.
---

# Angular development workflow

1. Confirm the frontend is Angular by checking its package manifest and workspace configuration before using Angular-specific commands or patterns.
2. Follow the existing feature/module/component structure, routing, state management, and styling conventions.
3. Keep components focused; place reusable data access and business logic in the existing service or domain layer.
4. Reuse the project's form, validation, loading, and error-display patterns.
5. Keep API types aligned with the backend contract and avoid hard-coded credentials or environment-specific URLs.
