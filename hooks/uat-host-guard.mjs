#!/usr/bin/env node
/**
 * PreToolUse production-host & SSRF safety guardrail for autonomous BugFence UAT workflows.
 * Blocks non-http(s) URL schemes, credential-bearing URLs, private/link-local/metadata/obfuscated IPs,
 * unallowlisted non-loopback hosts, agent edits to allowedUatHosts in .bugfence/agent-profile.yaml,
 * and oversized (>1 MB) or malformed tool payloads fail-closed.
 * Emits Antigravity protojson or Claude Code hookSpecificOutput deny JSON and always exits 0.
 */

import fs from 'node:fs';
import path from 'node:path';

const MAX_STDIN_BYTES = 1024 * 1024;
const GUARDED_TOOL = /(?:create_draft_round|add_checklist_item|record_repro_baseline|report_verification|(?:^|[_.:/-])(?:navigate|goto|open_page|new_page|open_url|browser_navigate|open_browser_url|navigate_browser|browser_subagent|playwright_navigate|puppeteer_navigate|chrome_navigate|webfetch|web_fetch|fetch_url|read_url_content))$/i;
const SHELL_TOOL = /(?:^|[_.:/-])(?:run_command|bash|shell|exec_command)$/i;
const FILE_WRITE_TOOL = /(?:^|[_.:/-])(?:write_file|edit_file|write_to_file|replace_file_content|multi_replace_file_content|write|edit|multiedit)$/i;
const BROWSER_SUBAGENT_TOOL = /(?:^|[_.:/-])browser_subagent$/i;
const SUBAGENT_TOOL = /(?:^|[_.:/-])(?:invoke_subagent|subagent)$/i;
const BROWSER_SUBAGENT_TYPE = /^(?:browser|bugfence-qa)$/i;
const AGENT_PROFILE_PATH_RE = /(?:^|[/\\])\.bugfence[/\\]agent-profile\.ya?ml$/i;
const SAFE_HOST_PATTERN = /^(?:localhost|127\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)|\[?::1\]?|[^.]+\.localhost|demo\.bug-fence\.com|docs\.bug-fence\.com)$/i;
const SECOND_LEVEL_PUBLIC_SUFFIX = /^(?:co|com|org|net|gov|ac|edu)\.[a-z]{2}$/i;
const SHARED_HOSTING_SUFFIX = /^(?:vercel\.app|netlify\.app|github\.io|pages\.dev|herokuapp\.com|onrender\.com|fly\.dev|web\.app|appspot\.com|cloudfront\.net|azurewebsites\.net|workers\.dev|railway\.app)$/i;
const URL_IN_TEXT_RE = /\b(?:(?:https?|ftp|file|chrome|ws|wss):\/\/[^\s"'`<>)\]]+|(?:javascript|vbscript|blob):[^\s"'`<>)\]]+|data:[a-z0-9+/.,;=_-]+[^\s"'`<>)\]]*|about:[a-z0-9_-]+)/gi;
const SHELL_TARGET_ENV_RE = /\b(?:BUGFENCE_TARGET_URL|STAGING_URL|PLAYWRIGHT_BASE_URL|CYPRESS_BASE_URL)\s*=\s*["']?([^\s"'`;&|]+)/gi;
const SHELL_NET_OR_BROWSER_CMD_RE = /\b(?:curl|wget|invoke-webrequest|iwr|invoke-restmethod|irm|playwright|cypress|puppeteer|chromium|chrome|firefox|xdg-open)\b/i;

function extractRawAuthority(rawUrl) {
  const match = /^[a-z][a-z0-9+.-]*:\/\/([^/?#]*)/i.exec(String(rawUrl || '').trim());
  return match ? match[1] : '';
}

function stripPortFromHost(authority) {
  const atIdx = authority.lastIndexOf('@');
  const hostPort = atIdx >= 0 ? authority.slice(atIdx + 1) : authority;
  if (hostPort.startsWith('[')) {
    const end = hostPort.indexOf(']');
    return end >= 0 ? hostPort.slice(1, end) : hostPort;
  }
  const colon = hostPort.indexOf(':');
  return colon >= 0 ? hostPort.slice(0, colon) : hostPort;
}

function isObfuscatedIp(rawHost) {
  const h = String(rawHost || '').trim().toLowerCase();
  if (!h) return false;
  if (/^\d+$/.test(h) || /^0x[0-9a-f]+$/i.test(h)) return true;
  if (/^[0-9a-fx.]+$/i.test(h) && h.includes('.')) {
    const parts = h.split('.');
    if (parts.length !== 4) return true;
    for (const part of parts) {
      if (!part || /^0x/i.test(part) || (part.length > 1 && part.startsWith('0'))) return true;
    }
  }
  return false;
}

function isBlockedPrivateOrMetadataHost(hostname, rawHost = '') {
  if (rawHost && isObfuscatedIp(rawHost)) return true;
  const clean = String(hostname || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!clean) return true;

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(clean);
  if (ipv4) {
    const [a, b, c, d] = ipv4.slice(1).map(Number);
    if ([a, b, c, d].some(n => n > 255)) return true;
    if (a === 127) return false; // Exact dotted-quad loopback only (obfuscated already blocked above).
    if (a === 0 || a === 10) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }

  if (clean.includes(':')) {
    if (clean === '::1') return false;
    return true; // Reject ::, fe80::/10, fc00::/7, ff00::/8, ::ffff:*, and all non-loopback IPv6 literals.
  }

  return false;
}

function isSafeAllowlistHost(host) {
  if (!host || host === '*') return false;
  if (host.startsWith('*.')) {
    const rest = host.slice(2);
    const parts = rest.split('.').filter(Boolean);
    if (parts.length < 2) return false;
    if (parts.length === 2 && (SECOND_LEVEL_PUBLIC_SUFFIX.test(rest) || SHARED_HOSTING_SUFFIX.test(rest))) {
      return false;
    }
    return !isBlockedPrivateOrMetadataHost(rest);
  }
  return !isBlockedPrivateOrMetadataHost(host, host);
}

function parseHostEntry(raw) {
  const trimmed = String(raw || '').trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return null;
  let host = trimmed.toLowerCase();
  if (!host.startsWith('*.')) {
    try {
      const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
      const candidate = hasScheme ? trimmed : `https://${trimmed}`;
      const rawHost = stripPortFromHost(extractRawAuthority(candidate));
      if (isObfuscatedIp(rawHost)) return null;
      const parsed = new URL(candidate);
      if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || parsed.username || parsed.password) return null;
      host = parsed.hostname.toLowerCase();
    } catch {
      return null;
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

function resolveTargetPath(args) {
  if (!args || typeof args !== 'object') return '';
  for (const key of ['Path', 'path', 'file_path', 'TargetFile', 'filePath', 'AbsolutePath']) {
    if (typeof args[key] === 'string' && args[key].trim()) return args[key].trim();
  }
  return '';
}

function collectStrings(value, out, depth = 0) {
  if (depth > 10 || value == null) return;
  if (typeof value === 'string') { out.push(value); return; }
  if (Array.isArray(value)) { for (const item of value) collectStrings(item, out, depth + 1); return; }
  if (typeof value === 'object') { for (const val of Object.values(value)) collectStrings(val, out, depth + 1); }
}

function isSelfAllowlistEdit(toolName, args) {
  if (!args || typeof args !== 'object') return false;
  if (FILE_WRITE_TOOL.test(toolName)) {
    const targetPath = resolveTargetPath(args);
    if (!AGENT_PROFILE_PATH_RE.test(targetPath)) return false;
    const strings = [];
    collectStrings(args, strings);
    return strings.some(s => /\ballowedUatHosts\b/i.test(s));
  }
  if (SHELL_TOOL.test(toolName)) {
    const cmd = String(args.CommandLine ?? args.command ?? args.cmd ?? '');
    return /\ballowedUatHosts\b/i.test(cmd) && /agent-profile\.ya?ml/i.test(cmd);
  }
  return false;
}

function extractTargetUrls(toolName, args) {
  const urls = [];
  if (!args || typeof args !== 'object') return urls;
  if (SHELL_TOOL.test(toolName)) {
    const cmd = String(args.CommandLine ?? args.command ?? args.cmd ?? '');
    let match;
    SHELL_TARGET_ENV_RE.lastIndex = 0;
    while ((match = SHELL_TARGET_ENV_RE.exec(cmd)) !== null) {
      urls.push(match[1]);
    }
    if (SHELL_NET_OR_BROWSER_CMD_RE.test(cmd)) {
      const found = cmd.match(URL_IN_TEXT_RE) || [];
      urls.push(...found);
    }
    return urls;
  }
  if (/create_draft_round$/i.test(toolName)) {
    const baseUrl = args.scope && typeof args.scope === 'object' ? args.scope.baseUrl : undefined;
    if (typeof baseUrl === 'string' && baseUrl.trim()) urls.push(baseUrl.trim());
  }
  for (const key of ['url', 'targetUrl', 'href', 'uri', 'pageUrl', 'startUrl', 'address', 'StartingUrl', 'Url']) {
    if (typeof args[key] === 'string' && args[key].trim()) urls.push(args[key].trim());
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
let truncated = false;
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => {
  if (raw.length < MAX_STDIN_BYTES) {
    raw += chunk;
    if (raw.length > MAX_STDIN_BYTES) {
      raw = raw.slice(0, MAX_STDIN_BYTES);
      truncated = true;
    }
  } else {
    truncated = true;
  }
});
process.stdin.on('end', () => {
  const claudeLikeRaw = /"tool_name"\s*:|"hook_event_name"\s*:\s*"PreToolUse"/.test(raw);
  if (truncated) {
    writeOut(denyPayload(claudeLikeRaw, 'BugFence UAT host guard blocked an oversized (>1 MB) tool payload that could not be safely inspected.'));
    return;
  }
  if (!raw.trim()) {
    writeOut({});
    return;
  }
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    writeOut(denyPayload(claudeLikeRaw, 'BugFence UAT host guard blocked a malformed tool payload that could not be safely parsed.'));
    return;
  }
  const claudeCode = isClaudeCodePayload(payload);
  const toolName = String(payload?.toolCall?.name ?? payload?.tool_name ?? '');
  const args = payload?.toolCall?.args ?? payload?.tool_input;

  if (isSelfAllowlistEdit(toolName, args)) {
    writeOut(denyPayload(claudeCode, 'BugFence UAT host guard blocked an agent edit to allowedUatHosts in .bugfence/agent-profile.yaml. Update allowedUatHosts manually so untrusted telemetry cannot self-allowlist domains.'));
    return;
  }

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
      writeOut(denyPayload(claudeCode, `BugFence UAT host guard blocked a malformed target URL in ${toolName || 'tool call'}. Provide an explicit http:// or https:// URL.`));
      return;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      writeOut(denyPayload(claudeCode, `BugFence UAT host guard blocked disallowed URL scheme "${parsed.protocol}". Only http:// and https:// URLs on approved hosts are permitted.`));
      return;
    }
    const rawAuthority = extractRawAuthority(candidate);
    const rawHost = stripPortFromHost(rawAuthority);
    if (parsed.username || parsed.password || rawAuthority.includes('@')) {
      writeOut(denyPayload(claudeCode, 'BugFence UAT host guard blocked a URL containing embedded credentials. Supply non-sensitive dummy sign-in credentials separately during test execution.'));
      return;
    }
    if (isBlockedPrivateOrMetadataHost(parsed.hostname, rawHost)) {
      writeOut(denyPayload(claudeCode, `BugFence UAT host guard blocked a private, link-local, metadata, or obfuscated IP target ("${rawHost || parsed.hostname}").`));
      return;
    }
    if (!hostAllowed(parsed.hostname, allowlist)) {
      writeOut(denyPayload(claudeCode, `BugFence UAT host guard blocked automated UAT action targeting "${parsed.hostname}". Add this host manually to allowedUatHosts in .bugfence/agent-profile.yaml or BUGFENCE_ALLOWED_UAT_HOSTS if testing it is explicitly approved.`));
      return;
    }
  }
  writeOut({});
});
process.stdin.on('error', () => {
  writeOut(denyPayload(false, 'BugFence UAT host guard failed closed due to a stdin read error.'));
});
