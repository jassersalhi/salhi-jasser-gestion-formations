---
name: api-swagger
description: Use when documenting or changing this project's HTTP API or its OpenAPI/Swagger specification.
---

# API and Swagger workflow

1. Inspect the existing backend routes/controllers, DTOs or schemas, and current API documentation before editing.
2. Preserve established URL, naming, validation, authentication, and error-response conventions.
3. Update the OpenAPI/Swagger description when a route, request, response, or error contract changes. If the project has no OpenAPI setup, do not add one unless the task asks for it.
4. Avoid documenting secrets or real user data. Use representative examples only.
5. Summarize the affected endpoints and any compatibility impact in the task handoff.
