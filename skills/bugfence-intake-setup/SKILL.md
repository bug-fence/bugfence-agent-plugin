---
name: bugfence-intake-setup
description: >-
  Use this skill when auditing or designing BugFence project intakes, custom UAT forms, routing rules, Privacy Shield settings, or external tracker connectors via read-only setup MCP tools.
---

# BugFence Intake, Forms & Connector Audit Runbook

Inspect project setup, validate custom UAT/feedback form changes safely, and check tracker sync health while keeping all live configuration changes behind human review.

## 1. Preflight

1. Call `bugfence_status` and confirm the `setup` (and optionally `integrations`) toolset is granted.
2. Check `.bugfence/agent-profile.yaml` if present for repository-specific allowed UAT hosts or Privacy Shield selectors.
3. Remember that `setup` and `integrations` MCP tools are **strictly read-only** — agents inspect, validate, and propose changes, while humans apply configuration in the BugFence dashboard.

## 2. Audit Intakes, Forms & Privacy Shield

1. Call `get_project_setup`, `list_intakes`, `get_forms_config`, `list_recipes`, `list_route_rules`, and `list_field_mappings`.
2. Verify:
   - Allowed origins include staging/local UAT hosts without exposing overly broad wildcards.
   - Capture ceiling and Privacy Shield configuration match the team's data sensitivity requirements (`data-bugfence-mask`, `data-bugfence-block`, masked inputs).
   - Custom UAT/feedback form templates capture the fields developers and product owners actually need without bloating required fields.
3. When designing or refining a custom form, validate your candidate JSON with `validate_form_config` before presenting it to the human owner.

## 3. Audit External Connectors (Optional)

If `integrations` is granted, call `get_connector_status` and `list_sync_activity` to detect disabled connectors, sync errors, or missing field mappings (connector status never returns tokens or signing secrets).

## 4. Propose Actionable Diffs for Human Apply

Present a short, prioritized checklist of validated improvements (with validated form JSON if applicable) for a workspace Owner/Admin to apply in BugFence Dashboard. Never attempt to embed secrets, webhook URLs, or credentials in proposed configs.
