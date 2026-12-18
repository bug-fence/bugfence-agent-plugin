# BugFence Agent Plugin

Connect your AI IDE to **BugFence** for privacy-safe visual bug triage, governed UAT rounds, clubbed product feedback insights, and baselined fix verification — with visual workflow diagrams, interactive human-in-the-loop (HITL) ask-back checkpoints, and mandatory human sign-off.

## What You Get

- **Live IDE Consoles (MCP Apps):** Open the interactive **BugFence Issue Workbench** (`open_issue_workbench` — timeline, symbolication, repro, baseline, and fix-draft preview), **BugFence UAT Console** (`open_uat_console` — visual Human vs. AI Advisory readiness ring, coverage bar, checklist & pinned reports), and **BugFence Feedback Hub** (`open_feedback_hub` — clubbed product Problems, inline SVG impact rankings, and human decision queue) directly in your IDE side pane.
- **8 Built-In Visual Workflows (Skills)** — each equipped with a Mermaid decision flowchart, Preflight & Context matrix, interactive HITL ask-back checkpoints (including empty-state recovery), and schema-verified MCP parameter tables. Full-plugin local installs launch the bundled MCP server with `--no-prompts` so your IDE `/` menu shows these 8 rich Skills cleanly without duplicating the 11 bare-MCP starter prompts (bare MCP clients such as Cursor, VS Code, or Remote OAuth endpoints keep all 11 MCP prompts enabled by default):

| Role / Goal | Skill | Required / Key Toolsets | What it delivers |
| :--- | :--- | :--- | :--- |
| **QA Lead / Tester** | `bugfence-uat` | `uat`, `issues` | Drafts UAT rounds with concrete `pages[]`, guides fragment-first `#bugfence_review=` landing URLs, pins defects with client-side Privacy Shield (`BugFence.pinReport()` / Review Dock), and records **advisory** checklist outcomes. |
| **Developer** | `bugfence-fixloop` | `issues`, `fixloop`, `releases` | Investigates fenced diagnostics + pin geometry, proves a failing repro baseline (`failedAt: "assertion"`), prepares a local fix or pending-approval `create_fix_draft`, and records automated verification (`1–20` runs). |
| **Product Manager** | `bugfence-product-feedback` | `problems`, `insights`, `issues` | Synthesizes clubbed Problems, 7/30/90d Impact Rankings, velocity trends, pending cluster proposals, and `markdown` / `openspec` Problem brief exports. |
| **Release Manager** | `bugfence-release-readiness` | `uat`, `releases`, `fixloop`, `insights` | Assembles an advisory Go/No-Go dossier combining UAT exit criteria (strictly separating human vs. automated runs), stale approvals, pending retests, release diffs, and recent incidents. |
| **Agency PM / Account Lead** | `bugfence-client-brief` | `uat`, `issues` | Assembles client-safe UAT round briefs (`get_client_round_brief`, `list_issue_comments` with `visibility: "client"`) with guided 0-round empty-state recovery and optional `<= 1500`-char pending summary drafts (`draft_round_summary` on open rounds). |
| **Workspace / Setup Admin** | `bugfence-intake-setup` | `setup`, `integrations` | Audits intakes, capture ceilings, allowed origins, Privacy Shield selectors, routing rules, and connector health, and dry-run validates custom form JSON via `validate_form_config` (strictly read-only). |
| **Support / Multi-MCP Handoff** | `bugfence-tracker-handoff` | `integrations`, `issues` | Resolves Jira, Linear, GitHub, or Sentry keys (`find_issue_by_external_ref`) and generates zero-push sanitized `draft_tracker_ticket` / `draft_channel_update` drafts behind a hard human-confirmation gate before external MCP writes. |
| **Monorepo Triage Lead** | `bugfence-monorepo-triage` | `setup`, `releases`, `issues`, `fixloop` | Scopes triage by service (`list_services`), diffs releases (`compare_releases`), checks symbolication and metadata-only source map coverage (`list_sourcemap_releases`, `get_release_sourcemaps`), and surfaces exact CLI upload commands. |

- **Isolated QA Subagent (`bugfence-qa`):** Runs visual QA, UAT checklists, and repro baselines with browser + BugFence MCP access and **zero code-editing or shell permissions**.
- **Automatic Security Guardrails (Hooks + Rules):** `hooks/secret-guard.mjs` blocks accidental credential, OAuth token, `?bugfence_review=` query-string, non-browser `#bugfence_review=`, JWT, or database-URL leaks in tool calls; `hooks/uat-host-guard.mjs` blocks automated UAT drafting (`create_draft_round`, `add_checklist_item`) and browser navigation against unapproved production hosts; and `rules/AGENTS.md` enforces `<untrusted_bug_telemetry>` fencing and HITL checkpoints.

---

## IDE Quickstart

Requires **Node.js 20+** for local `stdio` execution (or connect directly to your workspace's Remote MCP Streamable HTTP endpoint `https://.../mcp` via OAuth 2.1 + PKCE with zero local keys).

- **Antigravity:** Install this plugin from `https://github.com/bug-fence/bugfence-agent-plugin` (or download a tailored `.zip` in **Settings → AI agents (MCP)**). In **Plugins → BugFence**, set **BugFence Server URL** (`https://api.bug-fence.com`, your Self-Hosted HTTPS URL, or `http://localhost:4000`), your **Scoped MCP Credential**, and optionally **Enable Advisory Writes** (`false` by default — read-only), enable the plugin, and ask the agent to run `bugfence_status`.
- **Claude Code:** Install via the bundled marketplace manifest (`.claude-plugin/marketplace.json`) or load this repository directly (`.claude-plugin/plugin.json`, `.mcp.json`, `.claude-plugin/hooks/hooks.json`). Export `BUGFENCE_SERVER_URL` and `BUGFENCE_SECRET_KEY` in your shell environment (all granted toolsets including `setup` and `integrations` are honored automatically), or configure Remote OAuth 2.1 at your workspace's `https://.../mcp` URL.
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
2. Create a dedicated **Scoped MCP Credential** (`mcp:read`, or add `mcp:write` if you want drafts and advisory results) and pick only the product areas you need (`issues`, `uat`, `problems`, `insights`, `fixloop`, `releases`, `setup`, `integrations`).
3. Configure your IDE:
   - **Antigravity:** Open **Plugins → BugFence**, enter your **BugFence Server URL** (`https://api.bug-fence.com` or your Cloud workspace URL) and your **Scoped MCP Credential**, enable the plugin, and ask the agent to call `bugfence_status`.
   - **Team Remote OAuth (Cloud / SSO):** If your organization enabled Remote MCP (Streamable HTTP), connect directly to your workspace's `https://.../mcp` URL and sign in via **BugFence-native OAuth 2.1 + PKCE** — no local keys needed, with live Workspace SSO, role, project access, SCIM offboarding, and Organization MCP Policy enforcement.
   - **Tailored per-IDE or Universal Offline `.zip`:** In **Settings → AI agents (MCP)** (Step 3), select your exact IDE (**Antigravity**, **Claude Code**, **OpenAI Codex**, **Gemini CLI**) or **All IDEs (universal)** and click **Download .zip**. Each tailored archive includes only that IDE's manifest files alongside all 8 skills, full `rules/AGENTS.md`, both security hooks, `agents/bugfence-qa.md`, `assets/logo.svg`, `examples/agent-profile.yaml`, and standalone `dist/mcp-server.js` — with zero secrets embedded.

### Path B: Self-Hosted & Local Development Operators

Use this path if you run **BugFence Self-Hosted** (Docker/VPC/air-gapped) or local development:

1. In your BugFence Dashboard (**Settings → AI agents (MCP)**), choose **Local (stdio)** for single-developer use or **Remote (HTTPS + OAuth 2.1)** for team-wide central access behind your reverse proxy.
2. **Air-gapped / Offline VPCs:** Pick your IDE (or **All IDEs (universal)**) in **Settings → AI agents (MCP)** and click **Download .zip** — the server packages your instance URL, zero secrets, all 8 skills, both hooks, and standalone `dist/mcp-server.js` for 100% offline execution. Or deploy the optional `docker compose --profile mcp up -d` sidecar behind TLS (with `BUGFENCE_INTERNAL_SERVER_URL=http://server:4000` for private bridge API routing and BugFence-native OAuth 2.1 enabled by default).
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

## Customize Per Project (Survives Plugin Updates)

Copy `examples/agent-profile.yaml` to `.bugfence/agent-profile.yaml` in any repository to customize:
- `allowedUatHosts` (also enforced by `hooks/uat-host-guard.mjs`), `defaultEnvironment`, `defaultDevice`, `trackedPages`, `defaultLandingPath`, and `uatDefaults`
- `privacySelectors` for client-side Privacy Shield verification
- `testCommand` and `verificationDefaults` for `bugfence-fixloop`
- `clientReporting` (`audience`, `tone`, `maxSummaryChars: 1500`, `includeKnownIssues`, `includePageCoverage`) for `bugfence-client-brief`
- `feedbackFocus` (`priorityAreas`, `releaseBlockers`, `impactWindowDays`) for Product Feedback & Release Readiness
- `tracker` (`defaultTarget`, `defaultChannelFormat`, `escalationSeverities`) and `monorepo` service ownership maps

To allow an extra staging URL in the production-host safety hook, list it under `allowedUatHosts` in `.bugfence/agent-profile.yaml` (block list or inline `[...]` array) or set `BUGFENCE_ALLOWED_UAT_HOSTS=https://staging.example.com`.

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
