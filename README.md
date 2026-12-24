# Northstar Demo Workspace

A dedicated fictional application for TestBuddy browser discovery, coverage analysis, native testcase generation and execution. It runs on Vercel with no database and no runtime dependencies. All pages and forms work without JavaScript. It does not alter TestBuddy or bypass its approvals, budgets, scope checks or verification.

## Run locally

Use Node.js 24:

```sh
npm install
cp .env.example .env
npm run dev
```

On Windows, copy `.env.example` to `.env` using File Explorer or `Copy-Item .env.example .env`. Open `http://127.0.0.1:3000/login`.

Default **demo-only** account (unless overridden in your environment):

| Field | Value |
| --- | --- |
| Email | `qa@example.test` |
| Password | `DemoOnly!234` |

These are fictional sandbox credentials, not real service credentials. Set your own `DEMO_EMAIL` and `DEMO_PASSWORD` in Vercel if the deployment will be public. Do not use real customer information. Sessions are HMAC-signed, HttpOnly and SameSite=Lax; hosted cookies also use Secure. Cookie contents are signed, not encrypted, so task text must remain fictional.

## Deploy to Vercel

1. Push **this directory's own Git repository** to a new GitHub repository. No remote is configured automatically.
2. Import that repository in Vercel. Choose **Other** as the framework, Node.js **24.x**, and repository root as Root Directory. Leave Build Command and Output Directory unset. There is no frontend build step.
3. Add environment variables:
   - `SESSION_SECRET`: a randomly generated secret of at least 32 characters. Required on Vercel; missing/short values return HTTP 503.
   - `DEMO_EMAIL`: your chosen sandbox login email, or the default above.
   - `DEMO_PASSWORD`: your chosen sandbox password, or the default above.
4. Generate a secret locally with:

   ```sh
   node --input-type=module -e "import {randomBytes} from 'node:crypto'; console.log(randomBytes(32).toString('hex'))"
   ```

5. Deploy. Open `https://YOUR-DEPLOYMENT.vercel.app/login` and check login manually. Environment variable changes require redeployment.
6. If Vercel Deployment Protection is enabled, a browser launched by TestBuddy may hit Vercel's login before reaching this app. Use an appropriately accessible dedicated demo deployment, following your Vercel account policy. This application does not bypass deployment protection.

Vercel routes all application paths to `api/index.js`, which uses the same handler as the local server. See [Vercel's Node.js runtime documentation](https://vercel.com/docs/functions/runtimes/node-js) and [rewrites documentation](https://vercel.com/docs/routing/rewrites). A live Vercel deployment is a separate validation step; local tests alone do not prove hosted acceptance.

## Configure the authorized TestBuddy application

Use your actual deployed origin, never an example domain. Save sandbox login values using TestBuddy's existing protected credential bindings; never paste them into Omnis chat.

| Setting | Value |
| --- | --- |
| Entry URL | `https://YOUR-DEPLOYMENT.vercel.app/login` |
| Authentication | Saved login testcase |
| Environment / role | `TEST` / `QA Demo` |
| Navigation scope | Same origin; `/login`, `/dashboard`, `/employees`, `/projects`, `/tasks`, `/reports` |
| Exclude during discovery | `/logout`, `/reset` |
| Login form | `#login-form`, method POST, action `/login` |
| Email field | `#email` |
| Password field | `#password` |
| Submit control | `#login-button` |
| Post-login URL | Exact deployed origin + `/dashboard` |
| Dashboard proof | `#dashboard-heading` |
| Employee table | `#employees-table` |

Saved login recipe: open browser → navigate `/login` → fill protected email → fill protected password → click `#login-button` → verify exact `/dashboard` URL → close browser. Use the normal TestBuddy editor and protected bindings; do not write cleartext credentials into canonical test assets.

For an initial read-only generation qualification, use the employee directory table as a possible target **only if fresh discovery and manual coverage comparison establish that it is genuinely uncovered**. This app does not preselect the agent's scenario or provide controlled model answers.

The initial production discovery contract supports tightly scoped navigation and the saved login POST. Employee filter queries and task writes are additional app workflows; they require separately supported/reviewed interaction scope. Their existence here does not grant TestBuddy permission to execute them. Fresh owner budget and exact-operation approvals still apply.

## State, safety and limitations

- Four fixed employees, three fixed projects and two fixed reference tasks.
- At most eight new tasks per session; data follows the signed browser cookie, not a database or shared server memory.
- Task creation, reset and logout require matching CSRF tokens. Same-origin checks reject foreign form origins.
- Session expiry: two hours after login. Browser restarts with a new profile start fresh. Logging out/resetting is explicit.
- No email, payments, downloads, uploads, remote APIs, analytics, webfonts, scripts, sockets or external dependencies.
- Stable IDs, semantic headings, labels, native forms and deterministic reference data support inspection without fabricating selectors.
- Reports summarize application data; they are **not** execution evidence or a substitute for TestBuddy's verified run reports.
- This is a publicly reachable testing sandbox, not production identity infrastructure. No real accounts, customer data, shared durable persistence or concurrent cross-browser task collaboration.
- Do not edit the app mid-acceptance to force a passing testcase. Pin the deployment/revision for each acceptance session.

## Test

```sh
npm test
```

Tests start the real HTTP handler on an ephemeral local port. They cover authentication, protected pages, filtered reads, native form writes, CSRF, origin rejection, cookie tampering, session isolation, input limits, reset/logout and missing hosted configuration. No paid model calls are used.

See [docs/test-scenarios.md](docs/test-scenarios.md) for explicit baseline scenarios and supported expected results.
