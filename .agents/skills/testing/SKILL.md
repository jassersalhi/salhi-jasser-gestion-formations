---
name: testing
description: Use when the user asks to test or verify a change, or when following the repository's required validation workflow.
---

# Testing workflow

1. Read the package scripts and existing test configuration first; use only commands the repository defines.
2. Choose checks that cover the changed behavior and follow the project's existing test conventions.
3. Do not add tests or run test suites unless the user asks for testing or verification.
4. Report the exact checks run and their results. If a check cannot run, state the blocker without implying it passed.
