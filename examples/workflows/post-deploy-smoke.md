# Post-Deploy Staging Smoke Playbook (Example)

Copy this file to `.bugfence/workflows/post-deploy-smoke.md` and register it under `customPlaybooks` in `.bugfence/agent-profile.yaml`.

> **Safety notice:** Team playbooks compose built-in BugFence skills safely. They can customize ordering, defaults, and reporting format, but **never** weaken `rules/AGENTS.md`, `hooks/secret-guard.mjs`, `hooks/uat-host-guard.mjs`, Privacy Shield masking, or human sign-off boundaries.

## When to Run

Use after deploying a release candidate to staging to confirm zero regressions, source-map coverage, and UAT readiness before asking a human lead for sign-off.

## Steps

1. **Connection & Repo Check (`bugfence-overview`):**
   - Verify active project, deployment mode, and that the local repository matches `project.repo`.
2. **Release Regression & Source Map Check (`bugfence-release-diff`):**
   - Compare the previous staging release (`base`) against the newly deployed release (`head`).
   - Confirm uploaded hidden source maps cover the `head` release (metadata-only; provide CLI upload command if missing).
3. **UAT Round Readiness (`bugfence-release-readiness` or `bugfence-uat-plan`):**
   - If an open UAT round already tracks this release, assemble an advisory Go/No-Go dossier separating human vs. automated outcomes.
   - If no UAT round exists yet, ask the user before drafting a new round seeded from `.bugfence/checklists/smoke.yaml`.
4. **Stakeholder Summary (Optional — `bugfence-client-brief`):**
   - Ask whether to draft a plain-language stakeholder update (always showing exact text before any `draft_round_summary` write).
5. **Final Receipt:**
   - End with **What Changed & Where to Check** (`Local files`, `BugFence changes`, `Dashboard links`, `Human steps left`).
