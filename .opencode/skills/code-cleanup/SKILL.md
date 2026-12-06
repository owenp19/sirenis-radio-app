---
name: code-cleanup
description: Detect dead code, unused imports/dependencies/components/styles/files; never delete without reference checks.
---

# Code Cleanup

## Scope
Identify cleanup candidates safely.

## Checklist
- Dead code, unused imports, duplicate functions, unused deps, orphan components/styles/files.
- Verify references with search and build/test context before removal.
- Remove only with evidence; prefer small, reversible cleanup.
- Do not delete generated/vendor/lock files unless explicitly required and verified.
