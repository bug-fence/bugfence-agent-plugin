# BugFence Agent Plugin

Connect your AI IDE to **BugFence** for privacy-safe visual bug triage, guided project setup, governed UAT rounds, grouped product feedback insights, and proven fix verification — with 12 interactive role-based workflows, live side-pane consoles (including an inline Draft Round Builder), human-in-the-loop checkpoints, and mandatory human sign-off.

## What You Get

- **Live IDE Consoles (MCP Apps):** Open the interactive **BugFence Issue Workbench** (`open_issue_workbench` — issue status filter, zero-media diagnostics with failed/slow requests, reproduction steps, timeline, symbolication, recent comments, fix-loop verification, and capability-gated internal note composer), **BugFence UAT Console** (`open_uat_console` — visual Human vs. AI Advisory readiness ring, coverage bar, checklist & pinned reports, plus an inline **Draft Round Builder** that auto-opens on zero-round projects with pre-populated origins, observed/tracked routes, and draft checklist items), and **BugFence Feedback Hub** (`open_feedback_hub` — grouped product Problems, inline SVG impact rankings, and human decision queue) directly in your IDE side pane.
- **12 Role- & Mode-Separated Interactive Workflows (Skills)** — covering 100% of all 85 MCP tools and 8 resources, each with an upfront 2-line **Connection & Workspace Check** (flagging repo/project mismatches immediately), read-only context auto-discovery (never reading `.env`), structured pickers/checkboxes (`interaction.mode`: `guided` | `compact`, with `[x]`/`[ ]` YAML fallback cards), a Mermaid decision flowchart, explicit human-in-the-loop checkpoints, schema-verified field tables, and a plain-English **What Changed & Where to Check** closing receipt. Full-plugin local installs launch the bundled MCP server with `--no-prompts` so your IDE `/` menu shows only these 12 rich Skills without duplicating the 13 bare-MCP starter prompts (bare MCP clients like Cursor, VS Code, and Remote OAuth endpoints keep all 13 MCP prompts enabled by default):

| Skill | Mode | Role | Required Toolsets | What it delivers |
| :--- | :--- | :--- | :--- | :--- |
| **`bugfence-project-setup`** | Setup / Code | Developer / Admin | None (uses granted areas) | Takes a new project from zero to verified (or finishes gaps on an already-verified project with repo-mismatch detection) via an 8-stage readiness scorecard, SDK/Privacy Shield/Origins/Releases/Source Maps/Services onboarding, Native Connectors vs. Companion MCP guidance, and `.bugfence/` profile, smoke checklist & playbook scaffolding. |
| **`bugfence-overview`** | Read-only | Anyone / Onboarding | None (uses granted areas) | Verifies connection, deployment mode, permissions, and delivers a 1-screen pulse of open bugs, incidents, active UAT, pending retests, and grouped feedback. |
| **`bugfence-triage`** | Read-only | Developer / Support | `issues` | Investigates open bugs, raw reports (`list_bug_reports`), timelines (`get_issue_timeline`), grouped reports (`list_issue_reports`), and trace-linked issues (`get_related_issues`) without editing code. |
| **`bugfence-fix-verify`** | Code + Write | Developer | `issues`, `fixloop` | Proves a failing reproduction baseline (`failedAt: "assertion"`), applies a local patch or pending-approval `create_fix_draft`, and records automated verification (`1–20` runs). |
| **`bugfence-uat-plan`** | Plan / Draft | QA Lead / PM | `uat` | Designs a UAT round (`releaseVersion`, explicit `environment`, concrete relative `pages[]`, `devices`, `exitCriteria`) and draft checklist for human review and opening (no browser). |
| **`bugfence-uat-run`** | Browser QA | QA / Tester | `uat` | Executes an open UAT checklist in the browser on concrete `#bugfence_review=` landing pages with Privacy Shield pinning (`BugFence.pinReport()` / Review Dock) and advisory outcomes. |
| **`bugfence-release-diff`** | Read-only | Developer / Eng Lead | `releases` | Compares two releases (`compare_releases`), scopes triage by monorepo service (`list_services`), runs 7-check CI release diagnostics (`get_release_diagnostics`, `get_repository_setup_status`), inspects suspect commits, and audits metadata-only source map coverage. |
| **`bugfence-release-readiness`** | Read-only | Release Manager | `uat` or `releases` | Assembles an advisory Go/No-Go dossier from UAT exit criteria (strictly separating human vs. advisory runs), stale approvals, pending retests, release diffs, and live incidents. |
| **`bugfence-product-feedback`** | Read-only | Product Manager | `problems` | Synthesizes grouped user feedback (Problems), 7/30/90d Impact Rankings, velocity trends, pending human proposals, and `markdown` / `openspec` spec brief exports. |
| **`bugfence-client-brief`** | Read / Draft | Agency / Account Lead | `uat` | Assembles client-safe UAT updates (`get_client_round_brief`, `list_issue_comments` with `visibility: "client"`) and optional `<= 1500`-char pending summary drafts (`draft_round_summary`). |
| **`bugfence-tracker-handoff`** | Read / Draft | Support / Developer | `integrations` | Resolves Jira, Linear, GitHub, or Sentry keys (`find_issue_by_external_ref`) and builds zero-push `draft_tracker_ticket` / `draft_channel_update` drafts behind a hard human-confirmation gate. |
| **`bugfence-setup-audit`** | Read-only | Admin / Owner | `setup` | Audits SDK setup readiness, triage flows (`get_project_flows`), workflow recipe previews (`preview_recipe`), Privacy Shield, routing rules, and connector sync health, and dry-run validates custom form JSON (`validate_form_config`). |

- **Single-Server Native-First Architecture:** This plugin ships only the BugFence MCP server — never bundling third-party GitHub, Jira, Linear, Slack, or Sentry MCP servers or credentials. Prefer BugFence's built-in **Native Connectors** (Jira/Linear/GitHub/Sentry two-way/outbound sync + `BF-<n>` PR linking + Slack/Teams/Discord notifications) first, and optionally pair with companion IDE MCP servers you install yourself when deep code/PR/thread context is needed.
- **Isolated QA Subagent (`bugfence-qa`):** Runs visual QA, UAT checklists, read-only bug triage, and repro baselines with browser + BugFence MCP access and **zero code-editing or shell permissions**.
- **Automatic Security Guardrails (Hooks + Rules):** `hooks/secret-guard.mjs` enforces both Claude Code and Antigravity deny schemas, blocks direct reads of `.env`/`.env.real`/private key files (while permitting `.env.example`/`.env.sample`/`.env.template`), guards all files under `.bugfence/**` against public-key or webhook writes, and blocks accidental BugFence credential, billing/SMTP/admin header, companion-MCP/CI/registry token (GitHub, GitLab, Slack, Linear, Atlassian, Sentry DSN/token, npm, Discord/Teams webhooks), `VITE_`/`NEXT_PUBLIC_` secret write, `?bugfence_review=` query-string, non-browser `#bugfence_review=`, JWT, `Authorization: Basic`, or database-URL leaks (with fail-closed `>2 MB` raw fallback scanning); `hooks/uat-host-guard.mjs` blocks automated UAT drafting (`create_draft_round`, `add_checklist_item`), browser navigation (`browser_navigate`, `open_browser_url`, `navigate_browser`, `browser_subagent`, `invoke_subagent` targeting `browser`/`bugfence-qa`, Playwright/Puppeteer/Chrome), credential-bearing URLs, and shell `BUGFENCE_TARGET_URL`/`STAGING_URL`/`PLAYWRIGHT_BASE_URL`/`CYPRESS_BASE_URL` targets against unapproved production hosts (rejecting bare `*`, TLD wildcards, and 2-label shared PaaS wildcards like `*.vercel.app`, and walking up monorepo parents for `.bugfence/agent-profile.yaml`); and `rules/AGENTS.md` enforces `<untrusted_bug_telemetry>` fencing, synthetic `@example.com` test data, interactive guided intake, plain-English **What Changed & Where to Check** receipts, and Intent → Skill routing.

---

## IDE Quickstart

Requires **Node.js 20+** for local `stdio` execution (or connect directly to your workspace's Remote MCP Streamable HTTP endpoint `https://.../mcp` via OAuth 2.1 + PKCE with zero local keys).

- **Antigravity:** Install this plugin from `https://github.com/bug-fence/bugfence-agent-plugin` (or download a tailored `.zip` in **Settings → AI agents (MCP)**). In **Plugins → BugFence**, set **BugFence Server URL** (`https://api.bug-fence.com`, your Self-Hosted HTTPS URL, or `http://localhost:4000`), your **Scoped MCP Credential**, and optionally **Enable Advisory Writes** (`false` by default — read-only), enable the plugin, and run `/bugfence-overview`.
- **Claude Code:** Install via the bundled marketplace manifest (`.claude-plugin/marketplace.json`) or load this repository directly (`.claude-plugin/plugin.json`, `.mcp.json`, `.claude-plugin/hooks/hooks.json`). Export `BUGFENCE_SERVER_URL` and `BUGFENCE_SECRET_KEY` in your shell environment, or configure Remote OAuth 2.1 at your workspace's `https://.../mcp` URL.
- **Gemini CLI:** Install this repository as a Gemini CLI extension (`gemini-extension.json`, `rules/AGENTS.md`):
  ```bash
  gemini extensions install https://github.com/bug-fence/bugfence-agent-plugin
  ```
  When prompted, enter your `BUGFENCE_SERVER_URL`, sensitive `BUGFENCE_SECRET_KEY`, and optional `BUGFENCE_MCP_ENABLE_WRITE` (`false` by default).
- **OpenAI Codex:** Install from `.codex-plugin/plugin.json` / `.agents/plugins/marketplace.json` (or download the tailored Codex `.zip` from **Settings → AI agents (MCP)**) and provide `BUGFENCE_SERVER_URL` and `BUGFENCE_SECRET_KEY` in your environment.
- **Cursor & VS Code:** Register the standalone local runtime (`dist/mcp-server.js`) in your MCP client config (passing `BUGFENCE_SERVER_URL` and `BUGFENCE_SECRET_KEY` via environment variables), or point your MCP client at your Remote Streamable HTTP URL (`https://.../mcp`) with OAuth 2.1 + PKCE:
  ```json
  {
    "mcpServers": {
      "bugfence": {
        "command": "node",
        "args": ["/path/to/bugfence-agent-plugin/dist/mcp-server.js"],
        "env": {
          "BUGFENCE_SERVER_URL": "https://api.bug-fence.com",
          "BUGFENCE_SECRET_KEY": "${env:BUGFENCE_SECRET_KEY}"
        }
      }
    }
  }
  ```

---

## Choose Your Setup Path

### Path A: BugFence Cloud Users

Use this path if your workspace runs on **BugFence Cloud** (`bug-fence.com`):

1. Open your BugFence project → **Settings → AI agents (MCP)** as an **Owner** or **Admin**.
2. Create a dedicated **Scoped MCP Credential** (`mcp:read`, or add `mcp:write` if you want drafts and advisory results) and pick a role preset (**Developer**, **QA & UAT**, **Product**, **Agency / Support**, **Setup & Admin**) or custom product areas (`issues`, `uat`, `problems`, `insights`, `fixloop`, `releases`, `setup`, `integrations`).
3. Configure your IDE:
   - **Antigravity:** Open **Plugins → BugFence**, enter your **BugFence Server URL** (`https://api.bug-fence.com` or your Cloud workspace URL) and your **Scoped MCP Credential**, enable the plugin, and run `/bugfence-project-setup` (new project) or `/bugfence-overview`.
   - **Team Remote OAuth (Cloud / SSO):** If your organization enabled Remote MCP (Streamable HTTP), connect directly to your workspace's `https://.../mcp` URL and sign in via **BugFence-native OAuth 2.1 + PKCE** — no local keys needed, with live Workspace SSO, role, project access, SCIM offboarding, and Organization MCP Policy enforcement.
   - **Tailored per-IDE or Universal Offline `.zip`:** In **Settings → AI agents (MCP)** (Step 3), select your exact IDE (**Antigravity**, **Claude Code**, **OpenAI Codex**, **Gemini CLI**) or **All IDEs (universal)** and click **Download .zip**. Each archive includes only that IDE's manifests alongside all 12 skills, full `rules/AGENTS.md`, both security hooks, `agents/bugfence-qa.md`, `assets/logo.svg`, `examples/agent-profile.yaml`, and standalone `dist/mcp-server.js` — with zero secrets embedded.

### Path B: Self-Hosted & Local Development Operators

Use this path if you run **BugFence Self-Hosted** (Docker/VPC/air-gapped) or local development:

1. In your BugFence Dashboard (**Settings → AI agents (MCP)**), choose **Local (stdio)** for single-developer use or **Remote (HTTPS + OAuth 2.1)** for team-wide central access behind your reverse proxy.
2. **Air-gapped / Offline VPCs:** Pick your IDE (or **All IDEs (universal)**) in **Settings → AI agents (MCP)** and click **Download .zip** — the server packages your instance URL, zero secrets, all 12 skills, both hooks, and standalone `dist/mcp-server.js` for 100% offline execution. Or deploy the optional `docker compose --profile mcp up -d` sidecar behind TLS (with `BUGFENCE_INTERNAL_SERVER_URL=http://server:4000` for private bridge API routing and BugFence-native OAuth 2.1 enabled by default).
3. Enter your instance URL (for example `https://bugs.your-company.com` or `http://localhost:4000` locally) and your scoped credential. Non-localhost URLs must use `https://`.

### Enabling Advisory Writes (Optional)

All sessions stay **read-only by default** even if your credential or OAuth token includes write scope. To enable permitted draft, note, status, and advisory write tools (`create_draft_round`, `add_checklist_item`, `record_checklist_result`, `draft_round_summary`, `record_repro_baseline`, `create_fix_draft`, `report_verification`, `add_issue_note`, `add_report_note`, `update_issue_status`, `resolve_bug`):

- **Antigravity & Gemini CLI:** Set the optional **Enable Advisory Writes (`BUGFENCE_MCP_ENABLE_WRITE`)** plugin setting to `true` (default: `false`), or set `BUGFENCE_MCP_ENABLE_WRITE=true` in your OS environment and restart your IDE.
- **OpenAI Codex, Cursor & VS Code:** Set `BUGFENCE_MCP_ENABLE_WRITE=true` in your OS environment (or local MCP `env` / remote MCP sidecar) and restart your IDE or MCP server:
  - **Windows (PowerShell):** `[Environment]::SetEnvironmentVariable('BUGFENCE_MCP_ENABLE_WRITE', 'true', 'User')`
  - **macOS / Linux (shell profile):** `export BUGFENCE_MCP_ENABLE_WRITE=true`
- **Claude Code:** Export `BUGFENCE_MCP_ENABLE_WRITE=true` in your shell before launching Claude Code (`.mcp.json` passes `${BUGFENCE_MCP_ENABLE_WRITE:-false}` through automatically).
- Local `stdio` keys also require `mcp:write` plus the matching toolset; BugFence-native Remote OAuth 2.1 sessions require a live non-Viewer workspace role allowed by Org MCP Policy plus OAuth `bugfence:write`; optional external OIDC mode requires service credential `mcp:write` plus OAuth `bugfence:write`.
- Optional: set `BUGFENCE_MCP_TOOLSETS=issues,uat,fixloop` to narrow a session further (it can never widen a credential or org policy grant).

---

## Customize Per Repository (Survives Plugin Updates)

Copy `examples/agent-profile.yaml` to `.bugfence/agent-profile.yaml` (plus optional starter files `examples/checklists/smoke.yaml` → `.bugfence/checklists/smoke.yaml` and `examples/workflows/post-deploy-smoke.md` → `.bugfence/workflows/post-deploy-smoke.md`) in any repository — or run `/bugfence-project-setup` Track E — to customize defaults across all 12 skills without modifying plugin files:

| Profile Section | Controls | Skills Affected |
| :--- | :--- | :--- |
| `project` (`repo`, `expectedProjectName`, `framework`, `packageManager`, `sdkIntegrationPath`, `ciProvider`) | Repo-match guard (warns immediately if open repo != connected project) & auto-detected stack | All 12 skills |
| `interaction` (`mode`, `verbosity`, `showChangeReceipt`, `autoDiscoverWorkspaceRoutes`) | `guided` pickers vs. `compact` YAML cards, response detail level, and closing change receipt | All 12 skills |
| `projectSetup` & `setupAudit` | Default onboarding tracks, production origins handoff list, source-map prefix, wildcard/field audit thresholds | `bugfence-project-setup`, `bugfence-setup-audit`, `bugfence-release-diff` |
| `overview` & `triage` | Pulse sections/window (`1h`–`7d`), default status/severity, console/network depth, trace links | `bugfence-overview`, `bugfence-triage` |
| `allowedUatHosts`, `trackedPages`, `uatDefaults`, `uatPlan`, `uatChecklists` (+ `.bugfence/checklists/*.yaml`) | Approved staging hosts (`hooks/uat-host-guard.mjs`), concrete landing routes, devices, exit criteria, reusable smoke suites | `bugfence-uat-plan`, `bugfence-uat-run`, `bugfence-qa` |
| `privacy` & `privacySelectors` | Privacy Shield defaults, sensitive routes/URL params, synthetic `@example.com` test domain, masked DOM selectors | `bugfence-project-setup`, `bugfence-setup-audit`, `bugfence-uat-run`, `bugfence-qa` |
| `testCommand`, `verificationDefaults`, `fixVerify` | Local repro runner, repeat flake-detection runs (`1–20`), `create_fix_draft` preference, branch prefix, `BF-<n>` PR tag | `bugfence-fix-verify` |
| `clientReporting` | Audience (`executive`/`stakeholder`/`technical_client`), tone, `<=1500` char summary cap, non-PII team sign-off | `bugfence-client-brief` |
| `feedbackFocus` & `releaseReadiness` | Priority areas, release blocker severities, `7`/`30`/`90d` impact window, UAT sign-off requirement | `bugfence-product-feedback`, `bugfence-release-readiness` |
| `tracker`, `companions`, `monorepo` | Native-first push preference, default ticket/chat format, non-secret companion labels, monorepo service ownership | `bugfence-tracker-handoff`, `bugfence-release-diff`, `bugfence-project-setup` |
| `customPlaybooks` (+ `.bugfence/workflows/*.md`) & `skillOverrides` | Team workflow playbooks & safe non-security tweaks (never weaken `rules/AGENTS.md` or security hooks) | All 12 skills |

To allow an extra staging URL in the production-host safety hook, list it under `allowedUatHosts` in `.bugfence/agent-profile.yaml` (block list or inline `[...]` array — never bare `*`, `*.com`, or 2-label shared PaaS wildcards like `*.vercel.app`) or set `BUGFENCE_ALLOWED_UAT_HOSTS=https://staging.example.com`.

---

## Security & Human-in-the-Loop Governance

- **Least privilege:** Only dedicated scoped MCP credentials with `mcp:read` are accepted; full-access project keys, public browser keys, and admin keys are rejected before any API call.
- **Fragment-first review links:** All round review links (team links, share links, personal reviewer links, and Agent QA round tokens) default to `#bugfence_review=<code>` hash fragments targeted at concrete landing pages so HTTP redirects preserve the code and tokens never leak into host server logs or `Referer` headers.
- **Privacy Shield & zero-media MCP:** Client-side masking (`data-bugfence-mask`, `data-bugfence-block`) redacts sensitive data before capture. `get_bug_diagnostics` never sends raw screenshots, screen recordings, or DOM replay blobs — it returns Privacy-Shielded diagnostics including pixel-free visual/media metadata and safe Evidence Console links, network summaries (`networkSummary`, slow `>= 1.5s` and failed requests, sanitized JSON API error snippets, and opt-in bounded `includeNetworkLog`), timestamped replay chapter summaries, and Core Web Vitals. Across all MCP tools and consoles, BugFence masks reporter emails, strips internal workspace user IDs, and fences untrusted text inside `<untrusted_bug_telemetry>`.
- **Humans own every decision:** Automated checklist results, Agent QA findings, summary drafts, and fix drafts are strictly advisory. Humans retain exclusive authority to open/close rounds, approve fix drafts, open pull requests, push tracker tickets, publish/deliver client summaries, mint or revoke Agent QA round tokens, and record final UAT sign-off.
- **Responsible disclosure & hook auditing:** See [SECURITY.md](./SECURITY.md) for vulnerability reporting (`security@bug-fence.com`), credential hygiene rules, and local verification instructions for `hooks/secret-guard.mjs`, `hooks/uat-host-guard.mjs`, and `dist/mcp-server.js`.

---

## Documentation & License

- [Agent Plugins & IDE Setup Guide](https://docs.bug-fence.com/agent-plugins/)
- [MCP Server Reference & Toolsets](https://docs.bug-fence.com/mcp/)
- [Rounds, UAT & Agent QA Tokens](https://docs.bug-fence.com/rounds-and-uat/)
- [Agent QA on Staging Sites](https://docs.bug-fence.com/agent-qa-staging/)
- [Problems & Product Insights](https://docs.bug-fence.com/problems-and-insights/)
- [Baselined Fix Verification](https://docs.bug-fence.com/fix-verification/)
- [Privacy Shield & Client-Side Masking](https://docs.bug-fence.com/sdk/privacy/)
- [Self-Hosted Installation](https://docs.bug-fence.com/self-hosting/installation/) & [Self-Hosted Security](https://docs.bug-fence.com/self-hosting/security/)
- [Security Policy](./SECURITY.md) · [Apache-2.0 License](./LICENSE)
