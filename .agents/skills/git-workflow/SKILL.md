---
name: git-workflow
description: Use when preparing, reviewing, or handing off source-control changes.
---

# Git workflow

1. Inspect `git status` and the diff before editing so existing user changes are preserved.
2. Keep changes focused on the requested task; do not revert unrelated work.
3. Review the final diff for generated files, local configuration, credentials, and accidental formatting churn.
4. Do not commit, push, create a branch, or open a pull request unless the user asks.
5. In the handoff, summarize the changed areas and note any uncommitted work that should remain.
