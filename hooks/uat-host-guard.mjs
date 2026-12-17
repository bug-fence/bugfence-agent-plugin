#!/usr/bin/env node
/**
 * PreToolUse production-host safety guardrail for autonomous BugFence UAT workflows.
 * Blocks automated UAT round drafting or browser navigation targeting non-local/production
 * origins unless explicitly allowlisted via BUGFENCE_ALLOWED_UAT_HOSTS or `.bugfence/agent-profile.yaml`.
 * Always exits 0 and fails open cleanly on malformed payloads.
 */

import fs from 'node:fs';
import path from 'node:path';

const GUARDED_TOOL = /(?:create_draft_round|add_checklist_item|(?:^|[_.:/-])(?:navigate|goto|open_page|new_page|open_url|browser_navigate))$/i;
const SAFE_HOST_PATTERN = /^(?:localhost|127\.\d+\.\d+\.\d+|\[?::1\]?|0\.0\.0\.0|[^.]+\.local|[^.]+\.localhost|(?:[^.]+\.)*(?:staging|stage|preview|dev|qa|sandbox|test)\.[^.]+(?:\.[^.]+)*|demo\.bug-fence\.com|docs\.bug-fence\.com)$/i;

function parseHostEntry(raw) {
  const trimmed = String(raw || '').trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return null;
  try {
    const parsed = /^https?:\/\//i.test(trimmed) ? new URL(trimmed) : new URL(`https://${trimmed}`);
    return parsed.hostname.toLowerCase();
  } catch {
    return trimmed.toLowerCase();
  }
}

function loadAllowlist(cwd) {
  const hosts = new Set();
  const envList = process.env.BUGFENCE_ALLOWED_UAT_HOSTS || '';
  for (const item of envList.split(/[\s,;]+/)) {
    const host = parseHostEntry(item);
    if (host) hosts.add(host);
  }
  const profileRoots = [cwd, process.cwd()].filter(Boolean);
  for (const root of profileRoots) {
    const profilePath = path.join(root, '.bugfence', 'agent-profile.yaml');
    try {
      if (!fs.existsSync(profilePath)) continue;
      const lines = fs.readFileSync(profilePath, 'utf8').split(/\r?\n/);
      let inHosts = false;
      for (const line of lines) {
        const inlineMatch = /^\s*allowedUatHosts\s*:\s*\[([^\]]*)\]/.exec(line);
        if (inlineMatch) {
          for (const rawItem of inlineMatch[1].split(',')) {
            const host = parseHostEntry(rawItem.split('#')[0]);
            if (host) hosts.add(host);
          }
          inHosts = false;
          continue;
        }
        if (/^\s*allowedUatHosts\s*:\s*(?:#.*)?$/.test(line)) {
          inHosts = true;
          continue;
        }
        if (inHosts) {
          const item = /^\s*-\s+(.+)$/.exec(line);
          if (item) {
            const host = parseHostEntry(item[1].split('#')[0]);
            if (host) hosts.add(host);
          } else if (line.trim() && !line.trim().startsWith('#')) {
            inHosts = false;
          }
        }
      }
      break;
    } catch {
      // Ignore unreadable profile and continue.
    }
  }
  return hosts;
}

function hostAllowed(hostname, allowlist) {
  const clean = hostname.toLowerCase();
  if (SAFE_HOST_PATTERN.test(clean)) return true;
  for (const allowed of allowlist) {
    if (allowed.startsWith('*.')) {
      const suffix = allowed.slice(1);
      if (clean.endsWith(suffix) && clean.length > suffix.length) return true;
    } else if (clean === allowed) {
      return true;
    }
  }
  return false;
}

function extractTargetUrls(toolName, args) {
  const urls = [];
  if (!args || typeof args !== 'object') return urls;
  if (/create_draft_round$/i.test(toolName)) {
    const baseUrl = args.scope && typeof args.scope === 'object' ? args.scope.baseUrl : undefined;
    if (typeof baseUrl === 'string') urls.push(baseUrl);
  }
  for (const key of ['url', 'targetUrl', 'href']) {
    if (typeof args[key] === 'string') urls.push(args[key]);
  }
  return urls;
}

function writeOut(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => {
  if (raw.length < 1024 * 1024) raw += chunk;
});
process.stdin.on('end', () => {
  try {
    if (!raw.trim()) {
      writeOut({});
      return;
    }
    const payload = JSON.parse(raw);
    const toolName = String(payload?.toolCall?.name ?? payload?.tool_name ?? '');
    if (!GUARDED_TOOL.test(toolName)) {
      writeOut({});
      return;
    }
    const args = payload?.toolCall?.args ?? payload?.tool_input;
    const urls = extractTargetUrls(toolName, args);
    if (!urls.length) {
      writeOut({});
      return;
    }
    const allowlist = loadAllowlist(payload?.cwd);
    for (const candidate of urls) {
      let parsed;
      try {
        parsed = new URL(candidate);
      } catch {
        continue;
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
      if (!hostAllowed(parsed.hostname, allowlist)) {
        writeOut({
          decision: 'deny',
          reason: `BugFence UAT host guard blocked automated UAT action targeting "${parsed.hostname}". Add this host to allowedUatHosts in .bugfence/agent-profile.yaml or BUGFENCE_ALLOWED_UAT_HOSTS if testing it is explicitly approved.`
        });
        return;
      }
    }
    writeOut({});
  } catch {
    writeOut({});
  }
});
process.stdin.on('error', () => {
  writeOut({});
});
