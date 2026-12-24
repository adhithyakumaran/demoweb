# Local engineering verification — 2026-12-24

- Node.js 24: `npm test`, **6/6 tests passed**.
- Real Chromium, JavaScript disabled: protected-route redirect, invalid login error, valid login, dashboard navigation, four-row employee directory, two-row Engineering filter, task creation, reset preserving reference tasks, report page, and logout all passed.
- Responsive check: 390 × 844 viewport, no horizontal body overflow.
- Browser context and browser closed; ephemeral HTTP server closed normally.
- Paid inference calls: **0**.
- Vercel deployment: **not yet performed or verified**. Normal hosted HTTPS and deployed environment configuration must be checked after deployment.
- TestBuddy model compatibility and autonomous acceptance: **not established by these application tests**. Existing permissions, native approvals and independent verification still apply.

The first browser run detected native login POST rejection under the original `Referrer-Policy: no-referrer` setting. The local diagnostic observed HTTP 403 with “Request origin rejected.” Changing the policy to `same-origin` allowed native form submissions while foreign-origin submissions remained rejected. The complete browser workflow and HTTP regressions were rerun successfully after the correction.
