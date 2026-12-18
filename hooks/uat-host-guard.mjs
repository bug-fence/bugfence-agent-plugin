#!/usr/bin/env node
/**
 * PreToolUse production-host safety guardrail for autonomous BugFence UAT workflows.
 * Blocks automated UAT round drafting, browser navigation, browser/QA subagent prompts,
 * or shell test runs targeting non-local/production origins or credential-bearing URLs
 * unless explicitly allowlisted via BUGFENCE_ALLOWED_UAT_HOSTS or `.bugfence/agent-profile.yaml`
 * (walking parent directories in monorepos).
 * Emits Antigravity protojson or Claude Code hookSpecificOutput deny JSON and always exits 0.
 */

import fs from 'node:fs';
import path from 'node:path';

const GUARDED_TOOL = /(?:create_draft_round|add_checklist_item|(?:^|[_.:/-])(?:navigate|goto|open_page|new_page|open_url|browser_navigate|open_browser_url|navigate_browser|browser_subagent|playwright_navigate|puppeteer_navigate|chrome_navigate))$/i;
const SHELL_TOOL = /(?:^|[_.:/-])(?:run_command|bash|shell|exec_command)$/i;
const BROWSER_SUBAGENT_TOOL = /(?:^|[_.:/-])browser_subagent$/i;
const SUBAGENT_TOOL = /(?:^|[_.:/-])(?:invoke_subagent|subagent)$/i;
const BROWSER_SUBAGENT_TYPE = /^(?:browser|bugfence-qa)$/i;
const SAFE_HOST_PATTERN = /^(?:localhost|127\.\d+\.\d+\.\d+|\[?::1\]?|0\.0\.0\.0|[^.]+\.local|[^.]+\.localhost|(?:[^.]+\.)*(?:staging|stage|preview|dev|qa|sandbox|test)\.[^.]+\.[^.]+|demo\.bug-fence\.com|docs\.bug-fence\.com)$/i;
const SECOND_LEVEL_PUBLIC_SUFFIX = /^(?:co|com|org|net|gov|ac|edu)\.[a-z]{2}$/i;
const SHARED_HOSTING_SUFFIX = /^(?:vercel\.app|netlify\.app|github\.io|pages\.dev|herokuapp\.com|onrender\.com|fly\.dev|web\.app|appspot\.com|cloudfront\.net|azurewebsites\.net|workers\.dev|railway\.app)$/i;
const URL_IN_TEXT_RE = /https?:\/\/[^\s"'`<>)\]]+/gi;
const SHELL_TARGET_URL_RE = /\b(?:BUGFENCE_TARGET_URL|STAGING_URL|PLAYWRIGHT_BASE_URL|CYPRESS_BASE_URL)\s*=\s*["']?(https?:\/\/[^\s"'`;&|]+)/gi;

function isSafeAllowlistHost(host) {
  if (!host || host === '*') return false;
  if (host.startsWith('*.')) {
    const rest = host.slice(2);
    const parts = rest.split('.').filter(Boolean);
    if (parts.length < 2) return false;
    if (parts.length === 2 && (SECOND_LEVEL_PUBLIC_SUFFIX.test(rest) || SHARED_HOSTING_SUFFIX.test(rest))) {
      return false;
    }
    return true;
  }
  return true;
}

function parseHostEntry(raw) {
  const trimmed = String(raw || '').trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return null;
  let host = trimmed.toLowerCase();
  if (!host.startsWith('*.')) {
    try {
      const parsed = /^https?:\/\//i.test(trimmed) ? new URL(trimmed) : new URL(`https://${trimmed}`);
      if (parsed.username || parsed.password) return null;
      host = parsed.hostname.toLowerCase();
    } catch {
      host = trimmed.toLowerCase();
    }
  }
  return isSafeAllowlistHost(host) ? host : null;
}

function collectCandidateRoots(cwd) {
  const roots = [];
  const seen = new Set();
  for (const start of [cwd, process.cwd()].filter(Boolean)) {
    let dir = path.resolve(String(start));
    for (let depth = 0; depth < 10; depth++) {
      if (!seen.has(dir)) {
        seen.add(dir);
        roots.push(dir);
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return roots;
}

function loadAllowlist(cwd) {
  const hosts = new Set();
  const envList = process.env.BUGFENCE_ALLOWED_UAT_HOSTS || '';
  for (const item of envList.split(/[\s,;]+/)) {
    const host = parseHostEntry(item);
    if (host) hosts.add(host);
  }
  for (const root of collectCandidateRoots(cwd)) {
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

function isBrowserSubagentCall(toolName, args) {
  if (typeof toolName !== 'string' || !SUBAGENT_TOOL.test(toolName) || !args || typeof args !== 'object') return false;
  const target = String(args.TypeName ?? args.typeName ?? args.subagent_type ?? args.agent ?? args.type ?? '').trim();
  return BROWSER_SUBAGENT_TYPE.test(target);
}

function extractTargetUrls(toolName, args) {
  const urls = [];
  if (!args || typeof args !== 'object') return urls;
  if (SHELL_TOOL.test(toolName)) {
    const cmd = String(args.CommandLine ?? args.command ?? args.cmd ?? '');
    let match;
    SHELL_TARGET_URL_RE.lastIndex = 0;
    while ((match = SHELL_TARGET_URL_RE.exec(cmd)) !== null) {
      urls.push(match[1]);
    }
    return urls;
  }
  if (/create_draft_round$/i.test(toolName)) {
    const baseUrl = args.scope && typeof args.scope === 'object' ? args.scope.baseUrl : undefined;
    if (typeof baseUrl === 'string') urls.push(baseUrl);
  }
  for (const key of ['url', 'targetUrl', 'href', 'uri', 'pageUrl', 'startUrl', 'address', 'StartingUrl']) {
    if (typeof args[key] === 'string') urls.push(args[key]);
  }
  if (BROWSER_SUBAGENT_TOOL.test(toolName) || isBrowserSubagentCall(toolName, args)) {
    for (const key of ['Task', 'task', 'Prompt', 'prompt', 'Message', 'message']) {
      if (typeof args[key] === 'string') {
        const found = args[key].match(URL_IN_TEXT_RE) || [];
        urls.push(...found);
      }
    }
  }
  return urls;
}

function isClaudeCodePayload(payload) {
  return Boolean(payload && typeof payload === 'object' && !payload.toolCall && (
    typeof payload.tool_name === 'string' || payload.hook_event_name === 'PreToolUse'
  ));
}

function denyPayload(claudeCode, reason) {
  if (claudeCode) {
    return {
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: reason
      }
    };
  }
  return { decision: 'deny', reason };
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
    const args = payload?.toolCall?.args ?? payload?.tool_input;
    if (!GUARDED_TOOL.test(toolName) && !SHELL_TOOL.test(toolName) && !isBrowserSubagentCall(toolName, args)) {
      writeOut({});
      return;
    }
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
      if (parsed.username || parsed.password) {
        const reason = 'BugFence UAT host guard blocked a URL containing embedded credentials. Supply non-sensitive dummy sign-in credentials separately during test execution.';
        writeOut(denyPayload(isClaudeCodePayload(payload), reason));
        return;
      }
      if (!hostAllowed(parsed.hostname, allowlist)) {
        const reason = `BugFence UAT host guard blocked automated UAT action targeting "${parsed.hostname}". Add this host to allowedUatHosts in .bugfence/agent-profile.yaml or BUGFENCE_ALLOWED_UAT_HOSTS if testing it is explicitly approved.`;
        writeOut(denyPayload(isClaudeCodePayload(payload), reason));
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
