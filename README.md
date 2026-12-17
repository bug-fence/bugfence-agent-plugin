# BugFence Agent Plugin

Connect your AI IDE to **BugFence** for privacy-safe visual bug triage, governed UAT rounds, clubbed product feedback insights, and baselined fix verification — with human sign-off always enforced.

## What You Get

- **Live IDE Consoles (MCP Apps):** Open the interactive **BugFence Issue Workbench** (timeline, symbolication, repro, baseline, and fix-draft preview), **BugFence UAT Console** (visual readiness ring, coverage bar, checklist & pinned reports), and **BugFence Feedback Hub** (clubbed product Problems, impact rankings, and human decision queue) directly in your IDE side pane.
- **8 Built-In Workflows (Skills):**
  - `bugfence-uat` — Draft and execute browser UAT checklists with client-side Privacy Shield pinning and advisory results.
  - `bugfence-fixloop` — Investigate fenced diagnostics, record a failing repro baseline, draft a fix, and verify closure.
  - `bugfence-product-feedback` — Turn user reports, pinned comments, and feature requests into impact-ranked Problem themes and suggestions.
  - `bugfence-release-readiness` — Build a Go/No-Go release readiness dossier from exit criteria, suspect commits, and pending retests.
  - `bugfence-intake-setup` — Audit intake forms, routing rules, Privacy Shield settings, and connector health.
  - `bugfence-tracker-handoff` — Resolve external Jira, Linear, GitHub, or Sentry references to BugFence evidence and generate zero-push ticket/channel drafts requiring explicit human confirmation before external MCP writes.
  - `bugfence-client-brief` — Assemble client-safe UAT round briefs and pending-approval stakeholder summary drafts.
  - `bugfence-monorepo-triage` — Scope triage to monorepo services, compare regressions between releases, and audit source map coverage.
- **Isolated QA Subagent (`bugfence-qa`):** Runs visual QA and UAT verification with browser + BugFence MCP access and **zero code-editing permissions**.
- **Automatic Security Guardrails (Hooks + Rules):** Blocks accidental credential, review-code, JWT, or database-URL leaks in tool calls, blocks automated UAT runs against unapproved production hosts, and fences all user telemetry in `<untrusted_bug_telemetry>`.

---

## IDE Quickstart

Requires **Node.js 20+** for local `stdio` execution (or connect directly to your workspace's Remote MCP Streamable HTTP endpoint `https://.../mcp` via OAuth 2.1 + PKCE with zero local keys).

- **Antigravity:** Install this plugin from `https://github.com/bug-fence/bugfence-agent-plugin` (or download a tailored `.zip` in **Settings → AI agents (MCP)**). In **Plugins → BugFence**, set **BugFence Server URL** (`https://api.bug-fence.com`, your Self-Hosted HTTPS URL, or `http://localhost:4000`) and your **Scoped MCP Credential**, enable the plugin, and ask the agent to run `bugfence_status`.
- **Claude Code:** Install via the bundled marketplace manifest (`.claude-plugin/marketplace.json`) or load this repository directly (`.claude-plugin/plugin.json`, `.mcp.json`, `.claude-plugin/hooks/hooks.json`). Export `BUGFENCE_SERVER_URL` and `BUGFENCE_SECRET_KEY` in your shell environment, or configure Remote OAuth 2.1 at your workspace's `https://.../mcp` URL.
- **Gemini CLI:** Install this repository as a Gemini CLI extension (`gemini-extension.json`, `rules/AGENTS.md`):
  ```bash
  gemini extensions install https://github.com/bug-fence/bugfence-agent-plugin
  ```
  When prompted, enter your `BUGFENCE_SERVER_URL` and sensitive `BUGFENCE_SECRET_KEY`.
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

All sessions stay **read-only by default** even if your credential or OAuth token includes write scope. To enable permitted draft and advisory write tools (`create_draft_round`, `add_checklist_item`, `record_checklist_result`, `record_repro_baseline`, `create_fix_draft`, `report_verification`, `add_issue_note`):

- Set `BUGFENCE_MCP_ENABLE_WRITE=true` in your OS environment (or in your local client config / remote MCP sidecar) and restart your IDE or MCP server:
  - **Windows (PowerShell):** `[Environment]::SetEnvironmentVariable('BUGFENCE_MCP_ENABLE_WRITE', 'true', 'User')`
  - **macOS / Linux (shell profile):** `export BUGFENCE_MCP_ENABLE_WRITE=true`
- Local `stdio` keys also require `mcp:write` plus the matching toolset; BugFence-native Remote OAuth 2.1 sessions require a live non-Viewer workspace role allowed by Org MCP Policy plus OAuth `bugfence:write`; optional external OIDC mode requires service credential `mcp:write` plus OAuth `bugfence:write`.
- Optional: set `BUGFENCE_MCP_TOOLSETS=issues,uat,fixloop` to narrow a session further (it can never widen a credential or org policy grant).

---

## Customize Per Project (Survives Plugin Updates)

Copy `examples/agent-profile.yaml` to `.bugfence/agent-profile.yaml` in any repository to customize allowed staging/preview UAT hosts, test commands, device names, Privacy Shield selectors, and feedback priorities — without modifying the plugin itself.

To allow an extra staging URL in the production-host safety hook, list it under `allowedUatHosts` in `.bugfence/agent-profile.yaml` or set `BUGFENCE_ALLOWED_UAT_HOSTS=https://staging.example.com`.

---

## Security & Human-in-the-Loop Governance

- **Least privilege:** Only dedicated scoped MCP credentials with `mcp:read` are accepted; full-access project keys and admin keys are rejected before any API call.
- **Privacy Shield & zero-media MCP:** Client-side masking (`data-bugfence-mask`, `data-bugfence-block`) redacts sensitive data before capture. `get_bug_diagnostics` never sends raw screenshots, screen recordings, or DOM replay blobs — it returns Privacy-Shielded diagnostics including pixel-free visual/media metadata and safe Evidence Console links, network summaries (`networkSummary`, slow `>= 1.5s` and failed requests, sanitized JSON API error snippets, and opt-in bounded `includeNetworkLog`), timestamped replay chapter summaries, and Core Web Vitals. Across all MCP tools and consoles, BugFence masks reporter emails, strips internal workspace user IDs, and fences untrusted text inside `<untrusted_bug_telemetry>`.
- **Humans own every decision:** Automated checklist results, Agent QA findings, and fix drafts are strictly advisory. Humans retain exclusive authority to open/close rounds, approve fix drafts, open pull requests, push tracker tickets, mint or revoke Agent QA round tokens, and record final UAT sign-off.
- **Responsible disclosure & hook auditing:** See [SECURITY.md](./SECURITY.md) for vulnerability reporting (`security@bug-fence.com`), credential hygiene rules, and local verification instructions for `hooks/secret-guard.mjs`, `hooks/uat-host-guard.mjs`, and `dist/mcp-server.js`.

---

## Documentation & License

- [Agent Plugins & IDE Setup Guide](https://docs.bug-fence.com/agent-plugins/)
- [MCP Server Reference & Toolsets](https://docs.bug-fence.com/mcp/)
- [Rounds, UAT & Agent QA Tokens](https://docs.bug-fence.com/rounds-and-uat/)
- [Problems & Product Insights](https://docs.bug-fence.com/problems-and-insights/)
- [Baselined Fix Verification](https://docs.bug-fence.com/fix-verification/)
- [Privacy Shield & Client-Side Masking](https://docs.bug-fence.com/sdk/privacy/)
- [Self-Hosted Installation](https://docs.bug-fence.com/self-hosting/installation/) & [Self-Hosted Security](https://docs.bug-fence.com/self-hosting/security/)
- [Security Policy](./SECURITY.md) · [Apache-2.0 License](./LICENSE)
