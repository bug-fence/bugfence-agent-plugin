# BugFence Agent Plugin

Connect your AI IDE to **BugFence** for privacy-safe visual bug triage, guided project setup, governed UAT rounds, grouped product feedback insights, and proven fix verification — with 12 interactive role-based workflows, live side-pane consoles (including an inline Draft Round Builder), human-in-the-loop checkpoints, and mandatory human sign-off.

## What You Get

- **Live IDE Consoles (MCP Apps):** Open the interactive **BugFence Issue Workbench** (`open_issue_workbench` — issue status filter, Privacy-Shielded visual evidence previews when workspace policy permits, diagnostics with failed/slow requests, reproduction steps, timeline, symbolication, recent comments, fix-loop verification, and capability-gated internal note composer), **BugFence UAT Console** (`open_uat_console` — visual Human vs. AI Advisory readiness ring, coverage bar, checklist & pinned reports, plus an inline **Draft Round Builder** that auto-opens on zero-round projects with pre-populated origins, observed/tracked routes, and draft checklist items), and **BugFence Feedback Hub** (`open_feedback_hub` — grouped product Problems, inline SVG impact rankings, and human decision queue) directly in your IDE side pane.
- **12 Role- & Mode-Separated Interactive Workflows** — covering all 88 MCP tools (77 read / 11 write), 15 prompts, and 8 resources, each with an upfront 2-line **Connection & Workspace Check** (flagging repo/project mismatches immediately), read-only context auto-discovery (never reading `.env`), structured pickers/checkboxes (`interaction.mode`: `guided` | `compact`, with `[x]`/`[ ]` YAML fallback cards), a Mermaid decision flowchart, explicit human-in-the-loop checkpoints, schema-verified field tables, and a plain-English **What Changed & Where to Check** closing receipt. Full-plugin local installs launch the bundled MCP server with `--no-prompts` so your IDE `/` menu shows only these 12 rich Skills without duplicating the 15 bare-MCP starter prompts (bare MCP clients like Cursor, VS Code, and Remote OAuth endpoints keep all 15 MCP prompts enabled by default):

| Skill | Mode | Role | Required Toolsets | What it delivers |
| :--- | :--- | :--- | :--- | :--- |
| **`bugfence-project-setup`** | Setup / Code | Developer / Admin | None (uses granted areas) | Takes a new project from zero to verified (or finishes gaps on an already-verified project with repo-mismatch detection) via an 8-stage readiness scorecard, SDK/Privacy Shield/Origins/Releases/Source Maps/Services onboarding, Native Connectors vs. Companion MCP guidance, and `.bugfence/` profile, smoke checklist & playbook scaffolding. |
| **`bugfence-overview`** | Read-only | Anyone / Onboarding | None (uses granted areas) | Verifies connection, deployment mode, permissions, and delivers a 1-screen pulse of open bugs, incidents, active UAT, pending retests, and grouped feedback. |
| **`bugfence-triage`** | Read-only | Developer / Support | `issues` | Investigates open bugs, raw reports (`list_bug_reports`), batch Talk-through walkthroughs (`list_talkthrough_sessions`, `get_talkthrough_session` with `target.component`/`testId`, sibling root-cause clustering, `fieldProvenance`, `guidedReplaySteps`, bare-MCP prompt `talkthrough_fix_handoff`), timelines (`get_issue_timeline`), grouped reports (`list_issue_reports`), and trace-linked issues (`get_related_issues`) without editing code. |
| **`bugfence-fix-verify`** | Code + Write | Developer | `issues`, `fixloop` | Proves a failing reproduction baseline (`failedAt: "assertion"`), clusters batch Talk-through findings (`target.component`/`testId`, `guidedReplaySteps`, `talkthrough_fix_handoff`), applies a local patch or pending-approval `create_fix_draft`, and records automated verification (`1–20` runs). |
| **`bugfence-uat-plan`** | Plan / Draft | QA Lead / PM | `uat` | Designs a UAT round (`releaseVersion`, explicit `environment`, concrete relative `pages[]`, `devices`, `exitCriteria`) and draft checklist for human review and opening (no browser). |
| **`bugfence-uat-run`** | Browser QA | QA / Tester | `uat` | Executes an open UAT checklist in the browser on concrete `#bugfence_review=` landing pages with Privacy Shield pinning (`BugFence.pinReport()` / interactive Review Side Drawer `bf-review-checklist-*` & Unified Widget Studio handoff), optional Talk-through `guidedReplaySteps` replay (`talkthrough_qa_replay`), and advisory outcomes. |
| **`bugfence-release-diff`** | Read-only | Developer / Eng Lead | `releases` | Compares two releases (`compare_releases`), scopes triage by monorepo service (`list_services`), runs 7-check CI release diagnostics (`get_release_diagnostics`, `get_repository_setup_status`), inspects suspect commits, and audits metadata-only source map coverage. |
| **`bugfence-release-readiness`** | Read-only | Release Manager | `uat` or `releases` | Assembles an advisory Go/No-Go dossier from UAT exit criteria (strictly separating human vs. advisory runs), stale approvals, pending retests, release diffs, and live incidents. |
| **`bugfence-product-feedback`** | Read-only | Product Manager | `problems` | Synthesizes grouped user feedback (Problems), 7/30/90d Impact Rankings, velocity trends, pending human proposals, and `markdown` / `openspec` spec brief exports. |
| **`bugfence-client-brief`** | Read / Draft | Agency / Account Lead | `uat` | Assembles client-safe UAT updates (`get_client_round_brief`, `list_issue_comments` with `visibility: "client"`) and optional `<= 1500`-char pending summary drafts (`draft_round_summary`). |
| **`bugfence-tracker-handoff`** | Read / Draft | Support / Developer | `integrations` | Resolves Jira, Linear, GitHub, GitLab, Azure DevOps, or Sentry keys (`find_issue_by_external_ref`) and builds zero-push `draft_tracker_ticket` / `draft_channel_update` drafts behind a hard human-confirmation gate. |
| **`bugfence-setup-audit`** | Read-only | Admin / Owner | `setup` | Audits SDK setup readiness, triage flows (`get_project_flows`), workflow recipe previews (`preview_recipe`), Privacy Shield, routing rules, and connector sync health, and dry-run validates custom form JSON (`validate_form_config`). |

- **Single-Server Native-First Architecture:** This plugin ships only the BugFence MCP server — never bundling third-party GitHub, Jira, Linear, GitLab, Azure DevOps, Slack, or Sentry MCP servers or credentials. Prefer BugFence's built-in **Native Connectors** (Jira/Linear/GitHub/GitLab/Azure DevOps/Sentry sync + `BF-<n>` PR linking + Slack/Teams/Discord notifications) first, and optionally pair with companion IDE MCP servers you install yourself when deep code/PR/thread context is needed.
- **Isolated QA Subagent (`bugfence-qa`):** Runs visual QA, UAT checklists, read-only bug triage, and repro baselines with browser + BugFence MCP access and **zero code-editing or shell permissions**.
- **Automatic Security Guardrails (Hooks + Rules):** `hooks/secret-guard.mjs` enforces both Claude Code and Antigravity deny schemas, fails **closed** on oversized (`>2 MB` truncated) or malformed tool payloads, blocks direct reads, searches, and shell dumps of `.env`/`.env.real`/`mcp-auth.json`/`.npmrc`/`.netrc`/`.git-credentials`/`credentials.json`/private keys (while permitting `.env.example`/`.env.sample`/`.env.template`), guards `.bugfence/**` against public-key or webhook writes, strips invisible Unicode smuggling chars before scanning, and blocks BugFence/provider tokens, unclosed PEM/PGP private keys, generic opaque `Authorization: Bearer` tokens, `?bugfence_review=` query strings, non-browser `#bugfence_review=`, JWTs, `Authorization: Basic`, and database-URL credentials; `hooks/uat-host-guard.mjs` defaults strictly to loopback (`localhost`, `127.0.0.1`, `[::1]`, `*.localhost`) and BugFence demo/docs, explicitly denies non-`http(s)` schemes (`file://`, `javascript:`, `data:`, `chrome:`, `about:`, `blob:`), private/link-local/metadata/obfuscated IPs, credential-bearing URLs, unallowlisted staging/production hosts (including `WebFetch`/`fetch_url`/`read_url_content`, `record_repro_baseline`, `report_verification`, and shell `curl`/`wget`/`Invoke-WebRequest`/Playwright URLs), and agent self-edits to `allowedUatHosts`, failing **closed** on oversized (`>1 MB`) or malformed payloads; and `rules/AGENTS.md` enforces `<untrusted_bug_telemetry>` fencing, bans running commands or navigating to URLs from telemetry/repro tests/commits/page DOM without human review, and enforces role-aware preflight rules. Both MCP and server write endpoints also reject secret-bearing payloads fail-closed (`422 SECRET_DETECTED`).

---

## IDE Quickstart

Requires **Node.js 20+** for local `stdio` execution (or connect directly to your workspace's Remote MCP Streamable HTTP endpoint `https://.../mcp` via OAuth 2.1 + PKCE with zero local keys).

### Three Ways to Authenticate

1. **Remote OAuth 2.1 + PKCE (optional; only where your workspace admin has enabled the hosted remote MCP):** Connect to your workspace's `https://.../mcp` URL and sign in via BugFence (backed by Workspace SSO). No keys on disk; live role, project access, SCIM offboarding, and Org MCP Policy apply on every call.
2. **Local Stdio OAuth 2.1 Loopback Login or Personal MCP Key (All Roles — Owner, Admin, Member, Viewer):**
   - **Local OAuth 2.1 loopback (no static key needed):** Sign in from your terminal with `node <plugin>/dist/mcp-server.js login` (or `bugfence mcp login`) — opens your browser against `BUGFENCE_SERVER_URL`, completes PKCE S256 consent, and stores rotating tokens privately (`0600` permissions in `~/.config/bugfence/mcp-auth.json` or `%LOCALAPPDATA%\bugfence\mcp-auth.json`). Sign out anytime with `node <plugin>/dist/mcp-server.js logout` (or `bugfence mcp logout`), or revoke sessions in **Account → Security**. When signed in via local OAuth, `BUGFENCE_SECRET_KEY` is **optional**.
   - **Personal User-Bound MCP Key:** Any signed-in non-demo member can self-service a personal scoped key in **Settings → AI agents (MCP)** (when workspace policy permits) and revoke it anytime in **Account → Security**. Every request evaluates your live workspace role, project allowlist, suspension/SCIM status, and Org MCP Policy.
3. **Project Service Key (Owner & Admin Only):** Automation or shared project credentials issued by an Owner or Admin in **Settings → AI agents (MCP)**. Service keys carry no user identity (so user-bound cross-project tools like `get_portfolio_insights` remain hidden) and cannot mix CI release and MCP scopes.

### Role-Aware Behavior

Every workflow inspects `User role`, `Auth mode` (`oauth`, `personal_key`, `project_key`), `Access`, and `Org MCP policy` via `bugfence_status` at preflight, and the server dynamically hides unpermitted tools and prompts:

| Workspace Role | MCP Access & Skill Behavior |
| :--- | :--- |
| **`viewer`** | **Strictly read-only** (subject to `allowViewerMcp` and `viewerAllowedToolsets`, defaulting to `issues`, `uat`, `problems`, `insights`, `releases`). Full read-only skills work (`bugfence-overview`, `bugfence-triage` without notes, `bugfence-release-diff`, `bugfence-release-readiness`, `bugfence-product-feedback` including `export_problem_brief`); `bugfence-client-brief` degrades to chat-only output (skipping `draft_round_summary`); `bugfence-setup-audit` / `bugfence-tracker-handoff` stop cleanly if their toolsets are restricted; write/QA/setup skills (`bugfence-project-setup`, `bugfence-uat-plan`, `bugfence-uat-run`, `bugfence-fix-verify`, and `bugfence-qa` writes) stop cleanly or stay advisory chat-only. |
| **`member`** | **Read + optional advisory/triage writes** (when `BUGFENCE_MCP_ENABLE_WRITE=true` and org policy allows). Hands off Dashboard-only configuration (`allowedOrigins`, CI keys, connectors, forms, opening/closing rounds, and Agent QA round tokens) to an `admin` or `owner`. |
| **`admin` / `owner`** | **Read + optional advisory/triage writes** plus direct Dashboard deep links for human-only tasks. Even for `owner`/`admin`, MCP intentionally keeps the advisory/triage safety ceiling (never mutates billing, SSO/SCIM, roles, credentials, project deletion, UAT sign-off, waivers, or publishing). |
| **External `tester` / `client` & Demo** | External portal accounts are **blocked** from MCP OAuth and personal keys. Demo sandboxes are **strictly read-only** (`403 DEMO_RESTRICTED` on mutations). |

- **Antigravity:** Install this plugin via `agy plugin install https://github.com/bug-fence/bugfence-agent-plugin` (or download a tailored `.zip` in **Settings → AI agents (MCP)**). In **Plugins → BugFence**, set **BugFence Server URL** (`https://app.bug-fence.com`, your Self-Hosted HTTPS URL, or `http://localhost:4000`), optionally provide a **Scoped MCP Credential** (or leave it empty after running `node <plugin>/dist/mcp-server.js login` / `bugfence mcp login`), optionally toggle **Enable Advisory Writes** (`false` by default — read-only), enable the plugin, and run `/bugfence-overview`.
- **Claude Code:** Install via the bundled marketplace manifest (`.claude-plugin/marketplace.json`) or load this repository directly (`.claude-plugin/plugin.json`, `.mcp.json`, `.claude-plugin/hooks/hooks.json`):
  ```bash
  claude plugin marketplace add bug-fence/bugfence-agent-plugin
  claude plugin install bugfence@bugfence-marketplace
  ```
  Either sign in via local OAuth (`bugfence mcp login`), export `BUGFENCE_SERVER_URL` and `BUGFENCE_SECRET_KEY`, or configure Remote OAuth 2.1 at your workspace's `https://.../mcp` URL.
- **Gemini CLI:** Install this repository as a Gemini CLI extension (`gemini-extension.json`, `rules/AGENTS.md`):
  ```bash
  gemini extensions install https://github.com/bug-fence/bugfence-agent-plugin
  ```
  When prompted, enter your `BUGFENCE_SERVER_URL`, optional `BUGFENCE_SECRET_KEY` (leave blank if using local OAuth `login`), and optional `BUGFENCE_MCP_ENABLE_WRITE` (`false` by default).
- **OpenAI Codex:** Install via the bundled Codex marketplace (`.codex-plugin/plugin.json` + `.agents/plugins/marketplace.json`):
  ```bash
  codex plugin marketplace add bug-fence/bugfence-agent-plugin
  ```
  (Or download the tailored Codex `.zip` from **Settings → AI agents (MCP)**) and either run `bugfence mcp login` or provide `BUGFENCE_SERVER_URL` and `BUGFENCE_SECRET_KEY` in your environment.
- **Cursor & VS Code / GitHub Copilot:** This repository ships `.cursor-plugin/plugin.json` for **Cursor** and `.github/plugin/marketplace.json` for **GitHub Copilot / VS Code** (`copilot plugin marketplace add bug-fence/bugfence-agent-plugin`). You can also register the standalone local runtime (`dist/mcp-server.js`) directly in your MCP client config (using local OAuth `login` or passing `BUGFENCE_SERVER_URL` and `BUGFENCE_SECRET_KEY` via environment variables), or point your MCP client at your Remote Streamable HTTP URL (`https://.../mcp`) with OAuth 2.1 + PKCE:
  ```json
  {
    "mcpServers": {
      "bugfence": {
        "command": "node",
        "args": ["/path/to/bugfence-agent-plugin/dist/mcp-server.js"],
        "env": {
          "BUGFENCE_SERVER_URL": "https://app.bug-fence.com",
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

1. Open your BugFence project → **Settings → AI agents (MCP)** (available to **Owners**, **Admins**, **Members**, and **Viewers** subject to Organization MCP Policy).
2. Authenticate using your preferred path:
   - **Remote OAuth 2.1 + PKCE:** Connect directly to your workspace's `https://.../mcp` URL and sign in via BugFence (backed by Workspace SSO). No keys on disk; narrow toolsets or force read-only right on the consent screen, and revoke anytime in **Account → Security**.
   - **Local OAuth 2.1 loopback (`login`):** Run `node <plugin>/dist/mcp-server.js login` or `bugfence mcp login` (optional `logout`) for rotating per-user tokens without setting `BUGFENCE_SECRET_KEY`.
   - **Personal MCP Key (all non-demo roles) or Project Service Key (Owners/Admins):** Issue a scoped credential (`mcp:read`, plus optional `mcp:write` for non-Viewers) with a role preset (**Developer**, **QA & UAT**, **Product**, **Agency / Support**, **Setup & Admin**) or custom product areas (`issues`, `uat`, `problems`, `insights`, `fixloop`, `releases`, `setup`, `integrations`) and an expiration bounded by workspace policy.
3. Configure your IDE:
   - **Antigravity:** Open **Plugins → BugFence**, enter your **BugFence Server URL** (`https://app.bug-fence.com` or your Cloud workspace URL), optionally enter your **Scoped MCP Credential** (or use local OAuth `login`), enable the plugin, and run `/bugfence-project-setup` (new project, non-Viewer) or `/bugfence-overview`.
   - **Tailored per-IDE or Universal Offline `.zip` (with Optional Role/Access Skill Pruning):** In **Settings → AI agents (MCP)** (Step 3), select your exact IDE (**Antigravity**, **Claude Code**, **OpenAI Codex**, **Gemini CLI**) or **All IDEs (universal)**, optionally check **"Only include skills for selected access"** (`pruneSkills=1`, which prunes `skills/` to match your live role, write access, and granted toolsets — e.g., strictly the 6 Viewer-safe skills for Viewer downloads), and click **Download .zip**. Each archive includes only that IDE's manifests alongside `rules/AGENTS.md`, both security hooks, `agents/bugfence-qa.md`, `assets/logo.svg`, `examples/`, and standalone `dist/mcp-server.js` — with zero secrets embedded.

### Path B: Self-Hosted & Local Development Operators

Use this path if you run **BugFence Self-Hosted** (Docker/VPC/air-gapped) or local development:

1. In your BugFence Dashboard (**Settings → AI agents (MCP)**), choose **Local (stdio)** for single-developer use or **Remote (HTTPS + OAuth 2.1)** for team-wide central access behind your reverse proxy.
2. **Air-gapped / Offline VPCs:** Pick your IDE (or **All IDEs (universal)**) in **Settings → AI agents (MCP)** — optionally enabling **"Only include skills for selected access"** (`pruneSkills=1`) — and click **Download .zip** — the server packages your instance URL, zero secrets, matched skills, both hooks, and standalone `dist/mcp-server.js` for 100% offline execution. Or deploy the optional `docker compose --profile mcp up -d` sidecar behind TLS (with `BUGFENCE_INTERNAL_SERVER_URL=http://server:4000` for private bridge API routing and BugFence-native OAuth 2.1 enabled by default).
3. Enter your instance URL (for example `https://bugs.your-company.com` or `http://localhost:4000` locally) and authenticate via local OAuth loopback `login`, a Personal MCP Key, or a Project Service Key. Non-localhost URLs must use `https://`.

### Enabling Advisory Writes (Optional)

All sessions stay **read-only by default** even if your credential or OAuth token includes write scope. To enable permitted draft, note, status, and advisory write tools (`create_draft_round`, `add_checklist_item`, `record_checklist_result`, `draft_round_summary`, `record_repro_baseline`, `create_fix_draft`, `report_verification`, `add_issue_note`, `add_report_note`, `update_issue_status`, `resolve_bug`):

- **Antigravity & Gemini CLI:** Set the optional **Enable Advisory Writes (`BUGFENCE_MCP_ENABLE_WRITE`)** plugin setting to `true` (default: `false`), or set `BUGFENCE_MCP_ENABLE_WRITE=true` in your OS environment and restart your IDE.
- **OpenAI Codex, Cursor & VS Code:** Set `BUGFENCE_MCP_ENABLE_WRITE=true` in your OS environment (or local MCP `env` / remote MCP sidecar) and restart your IDE or MCP server:
  - **Windows (PowerShell):** `[Environment]::SetEnvironmentVariable('BUGFENCE_MCP_ENABLE_WRITE', 'true', 'User')`
  - **macOS / Linux (shell profile):** `export BUGFENCE_MCP_ENABLE_WRITE=true`
- **Claude Code:** Export `BUGFENCE_MCP_ENABLE_WRITE=true` in your shell before launching Claude Code (`.mcp.json` passes `${BUGFENCE_MCP_ENABLE_WRITE:-false}` through automatically).
- Local `stdio` keys also require `mcp:write` plus the matching toolset (and for Personal MCP Keys, a live non-Viewer workspace role permitted by Org MCP Policy); BugFence-native OAuth 2.1 sessions (Remote or Local loopback) require a live non-Viewer workspace role allowed by Org MCP Policy plus OAuth `bugfence:write`; optional external OIDC mode requires service credential `mcp:write` plus OAuth `bugfence:write`. Viewers and Demo workspaces remain strictly read-only regardless of `BUGFENCE_MCP_ENABLE_WRITE`.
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

To allow a non-loopback staging URL in the host safety hook (only `localhost`, `127.0.0.1`, `[::1]`, `*.localhost`, `demo.bug-fence.com`, and `docs.bug-fence.com` are built-in safe), a human must list it manually under `allowedUatHosts` in `.bugfence/agent-profile.yaml` (block list or inline `[...]` array — never bare `*`, `*.com`, private/metadata IPs, or 2-label shared PaaS wildcards like `*.vercel.app`; agents are blocked from self-editing `allowedUatHosts`) or set `BUGFENCE_ALLOWED_UAT_HOSTS=staging.example.com`.

---

## Security & Human-in-the-Loop Governance

- **Least privilege:** Only dedicated scoped MCP credentials with `mcp:read` are accepted; full-access project keys, public browser keys, and admin keys are rejected before any API call.
- **Fragment-first review links:** All round review links (team links, share links, personal reviewer links, and Agent QA round tokens) default to `#bugfence_review=<code>` hash fragments targeted at concrete landing pages so HTTP redirects preserve the code and tokens never leak into host server logs or `Referer` headers.
- **Privacy Shield & governed visual media:** Client-side masking (`data-bugfence-mask`, `data-bugfence-block`) redacts sensitive data before capture. `get_bug_diagnostics` stays pixel-free by default — returning Privacy-Shielded diagnostics, annotation mark geometry, keyframe metadata, masked replay failure layout trees, safe Evidence Console links, network summaries (`networkSummary`, slow `>= 1.5s` and failed requests, sanitized JSON API error snippets, and opt-in bounded `includeNetworkLog`), timestamped replay chapter summaries, and Core Web Vitals. On demand, `get_report_media` fetches EXIF/metadata-stripped screenshots, Talk-through moment images, and video keyframes/contact-sheet grids when workspace policy permits (`allowMcpMedia: true` by default across all plans; owners can toggle instant zero-media mode in **Settings → Agent governance & audit**; `isMinorUser` hard-blocked; visual prompt-injection containment notice attached; raw `.webm`/`.mp4` streams and raw `rrweb` DOM replays permanently excluded). Across all MCP tools and consoles, BugFence masks reporter emails, strips internal workspace user IDs, and fences untrusted text inside `<untrusted_bug_telemetry>`.
- **Humans own every decision:** Automated checklist results, Agent QA findings, summary drafts, and fix drafts are strictly advisory. Humans retain exclusive authority to open/close rounds, approve fix drafts, open pull requests, push tracker tickets, publish/deliver client summaries, mint or revoke Agent QA round tokens, and record final UAT sign-off.
- **Responsible disclosure & hook auditing:** See [SECURITY.md](./SECURITY.md) for vulnerability reporting (`security@bug-fence.com`), credential hygiene rules, and local verification instructions for `hooks/secret-guard.mjs`, `hooks/uat-host-guard.mjs`, and `dist/mcp-server.js`.

---

## Documentation & License

- [Agent Plugins & IDE Setup Guide](https://docs.bug-fence.com/agent-plugins/)
- [MCP Server Reference & Toolsets](https://docs.bug-fence.com/mcp/)
- [Talk-through Voice Capture](https://docs.bug-fence.com/talk-through/)
- [Rounds, UAT & Agent QA Tokens](https://docs.bug-fence.com/rounds-and-uat/)
- [Agent QA on Staging Sites](https://docs.bug-fence.com/agent-qa-staging/)
- [Problems & Product Insights](https://docs.bug-fence.com/problems-and-insights/)
- [Baselined Fix Verification](https://docs.bug-fence.com/fix-verification/)
- [Privacy Shield & Client-Side Masking](https://docs.bug-fence.com/sdk/privacy/)
- [Self-Hosted Installation](https://docs.bug-fence.com/self-hosting/installation/) & [Self-Hosted Security](https://docs.bug-fence.com/self-hosting/security/)
- [Security Policy](./SECURITY.md) · [Apache-2.0 License](./LICENSE)
