---
name: playwright-testing
description: Playwright E2E testing for navigation, forms, auth, regressions; never invent test results.
---

# Playwright Testing

## Scope
End-to-end testing with Playwright.

## Guidelines
- Cover critical flows: navigation, forms, auth, PTT UI states, regressions.
- Use stable selectors (roles, labels, test IDs); avoid brittle CSS chains.
- Isolate test data and clean up state.
- Capture traces/screenshots on failure; report only executed results.
- Do not install Playwright dependencies in this phase; document commands for user.
