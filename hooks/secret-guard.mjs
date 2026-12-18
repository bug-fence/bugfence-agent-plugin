#!/usr/bin/env node
/**
 * PreToolUse secret guardrail for the BugFence Agent Plugin.
 * Reads Antigravity camelCase protojson or Claude Code hook JSON on stdin,
 * blocks direct `.env`/private-key reads and accidental credential, token, JWT,
 * private key, companion-MCP token, `.bugfence/**` key/webhook, or DB-password exposure,
 * and emits host-native deny JSON.
 * Always exits 0; scans truncated oversized payloads fail-closed and fails open on malformed small inputs.
 */

const SECRET_PREFIX = `${'s'}k_`;
const PUBLIC_PREFIX = `${'p'}k_`;
const RESTRICTED_PREFIX = `${'r'}k_`;
const MAX_STDIN_BYTES = 2 * 1024 * 1024;
const BROWSER_NAV_TOOL = /(?:^|[_.:/-])(?:navigate|goto|open_page|new_page|open_url|browser_navigate|open_browser_url|navigate_browser|browser_subagent|playwright_navigate|puppeteer_navigate|chrome_navigate)$/i;
const SUBAGENT_TOOL = /(?:^|[_.:/-])(?:invoke_subagent|subagent)$/i;
const BROWSER_SUBAGENT_TYPE = /^(?:browser|bugfence-qa)$/i;
const FILE_WRITE_TOOL = /(?:^|[_.:/-])(?:write_file|edit_file|write_to_file|replace_file_content|multi_replace_file_content|write|edit|multiedit)$/i;
const FILE_READ_TOOL = /(?:^|[_.:/-])(?:read_file|view_file|view_file_outline|view_code_item|read)$/i;
const SHELL_TOOL = /(?:^|[_.:/-])(?:run_command|bash|shell|exec_command)$/i;
const BUGFENCE_DIR_PATH_RE = /(?:^|[/\\])\.bugfence[/\\]/i;
const SAFE_ENV_TEMPLATE_RE = /^\.env(?:\.[a-z0-9_-]+)*\.(?:example|sample|template|dist|defaults?)$/i;
const SENSITIVE_BASENAME_RE = /^(?:\.env(?:\..+)?|id_rsa|id_ed25519|id_ecdsa|id_dsa)$|\.(?:pem|key|p12|pfx)$/i;
const SHELL_ENV_DUMP_RE = /(?:^|[;&|]\s*)(?:cat|head|tail|less|more|type|gc|get-content)\b[^\r\n;&|]*(?:^|[\s"'=/\\])\.env(?:\.(?!(?:example|sample|template|dist|defaults?)\b)[A-Za-z0-9._-]+)?(?=$|[\s"'`;&|])/i;

const ALWAYS_BLOCK_RULES = [
  {
    label: 'BugFence secret credential',
    pattern: new RegExp(`\\b${SECRET_PREFIX}(?:ci|live|test)_[A-Za-z0-9_-]{8,}`)
  },
  {
    label: 'restricted live API key',
    pattern: new RegExp(`\\b${RESTRICTED_PREFIX}live_[A-Za-z0-9_-]{12,}`)
  },
  {
    label: 'BugFence SCIM provisioning token',
    pattern: /\bbfscim_[A-Za-z0-9_-]{8,}/
  },
  {
    label: 'BugFence session, extension, or MCP OAuth token',
    pattern: /\bbf_(?:sess|ext|extr|extc|admin|mcp|mcpr)_[A-Za-z0-9._-]{8,}/
  },
  {
    label: 'BugFence fresh verification grant',
    pattern: /\bvg_[A-Za-z0-9_-]{20,}/
  },
  {
    label: 'BugFence server, billing, SMTP, or signing secret assignment',
    pattern: /\bBUGFENCE_(?:(?:MASTER|ADMIN|SECRET|ENTERPRISE|SESSION|INTEGRATIONS|SIGNING|IDENTITY|WEBHOOK|GITHUB_APP_PRIVATE|GITHUB_APP_CLIENT|GITHUB_APP_WEBHOOK|TURNSTILE|DODO_API|DODO_WEBHOOK|RAZORPAY_KEY|RAZORPAY_WEBHOOK|OAUTH_CLIENT|SAML_PRIVATE|AI_API|API)_(?:KEY|SECRET)|SMTP_PASS)\s*[:=]\s*["']?(?!<|\$\{)[A-Za-z0-9._+/=-]{12,}/
  },
  {
    label: 'BugFence admin or secret API header',
    pattern: new RegExp(`\\bX-BugFence-Admin-Key\\s*:\\s*["']?(?!<|\\$\\{)[A-Za-z0-9._-]{8,}|\\bX-BugFence-Key\\s*:\\s*["']?${SECRET_PREFIX}(?:ci|live|test)_[A-Za-z0-9_-]{8,}`, 'i')
  },
  {
    label: 'BugFence review code environment assignment',
    pattern: /\bBUGFENCE_REVIEW_CODE\s*[:=]\s*["']?(?!<|\$\{)[A-Za-z0-9._-]{8,}/
  },
  {
    label: 'BugFence enterprise license key',
    pattern: /\bBFLIC2\.[A-Za-z0-9_-]{16,}/
  },
  {
    label: 'BugFence review code in URL query string',
    pattern: /[?&]bugfence_review=(?!<|\$\{)[A-Za-z0-9._-]{8,}/i
  },
  {
    label: 'BugFence review session header token',
    pattern: /\b(?:X-BugFence-Review|bf_review_token)\s*[:=]\s*["']?(?!<|\$\{)[A-Za-z0-9._-]{12,}/i
  },
  {
    label: 'private key material',
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/
  },
  {
    label: 'GitHub access token',
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/
  },
  {
    label: 'GitLab personal access token',
    pattern: /\bglpat-[A-Za-z0-9_-]{20,}\b/
  },
  {
    label: 'Slack token or incoming webhook URL',
    pattern: /\b(?:xox[baprs]-[A-Za-z0-9-]{10,}|xapp-[0-9]+-[A-Za-z0-9-]{10,})\b|https:\/\/hooks\.slack(?:-gov)?\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+/i
  },
  {
    label: 'Discord or Microsoft Teams incoming webhook URL',
    pattern: /https:\/\/(?:discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]{20,}|[A-Za-z0-9.-]+\.webhook\.office\.com\/webhookb2\/[A-Za-z0-9@._/-]{20,})/i
  },
  {
    label: 'Linear API or OAuth token',
    pattern: /\b(?:lin_api_|lin_oauth_)[A-Za-z0-9_-]{20,}\b/
  },
  {
    label: 'Atlassian or Jira API token',
    pattern: /\bATATT3x[A-Za-z0-9_=-]{20,}\b/
  },
  {
    label: 'Sentry auth token or DSN',
    pattern: /\bsntr(?:ys|yu)_[A-Za-z0-9_-]{20,}\b|https:\/\/[a-f0-9]{32}@[^/\s@]*ingest(?:\.[a-z0-9-]+)?\.sentry\.io\/\d+/i
  },
  {
    label: 'package registry auth token',
    pattern: /\bnpm_[A-Za-z0-9]{30,}\b|(?:^|[\r\n])\s*(?:\/\/[^\s:]+:)?_authToken\s*=\s*["']?(?!<|\$\{)[A-Za-z0-9._-]{16,}/m
  },
  {
    label: 'AWS access key id',
    pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/
  },
  {
    label: 'AI provider API key',
    pattern: /\b(?:sk-ant-[A-Za-z0-9_-]{20,}|sk-proj-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{35})\b/
  },
  {
    label: 'raw JSON Web Token',
    pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/
  },
  {
    label: 'credentials embedded in URL',
    pattern: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|https?):\/\/[^\s/@:]{2,}:(?!<|\$\{)[^\s/@]{4,}@[^\s/]+/i
  },
  {
    label: 'Authorization secret credential',
    pattern: new RegExp(
      `\\bBearer\\s+(?!<|\\$\\{)(?:${SECRET_PREFIX}(?:ci|live|test)_[A-Za-z0-9_-]{8,}|bf_[a-z]+_[A-Za-z0-9._-]{8,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|lin_api_[A-Za-z0-9_-]{20,}|sntr(?:ys|yu)_[A-Za-z0-9_-]{20,})|\\bAuthorization\\s*:\\s*Basic\\s+(?!<|\\$\\{)[A-Za-z0-9+/]{12,}={0,2}\\b`,
      'i'
    )
  },
  {
    label: 'secret exposed via public frontend env variable',
    pattern: new RegExp(
      `\\b(?:VITE|NEXT_PUBLIC|REACT_APP|PUBLIC)_BUGFENCE_(?:SECRET|ADMIN|MASTER|SIGNING|IDENTITY)_KEY\\s*[:=]|\\b(?:VITE|NEXT_PUBLIC|REACT_APP|PUBLIC)_[A-Z0-9_]*\\s*[:=]\\s*["']?${SECRET_PREFIX}(?:ci|live|test)_[A-Za-z0-9_-]{8,}`,
      'i'
    )
  }
];

const HASH_REVIEW_CODE_RULE = {
  label: 'Agent QA review code outside browser navigation',
  pattern: /#bugfence_review=(?!<|\$\{)[A-Za-z0-9._-]{8,}/i
};

const BUGFENCE_DIR_FILE_RULES = [
  {
    label: 'BugFence project key inside .bugfence/ workspace config',
    pattern: new RegExp(`\\b${PUBLIC_PREFIX}(?:live|test)_[A-Za-z0-9_-]{8,}`)
  },
  {
    label: 'webhook URL inside .bugfence/ workspace config',
    pattern: /https?:\/\/[^\s"'`]*webhook[^\s"'`]*/i
  }
];

function collectStrings(value, out, depth = 0) {
  if (depth > 12 || value == null) return;
  if (typeof value === 'string') {
    out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out, depth + 1);
    return;
  }
  if (typeof value === 'object') {
    for (const val of Object.values(value)) collectStrings(val, out, depth + 1);
  }
}

function resolveTargetPath(args) {
  if (!args || typeof args !== 'object') return '';
  for (const key of ['Path', 'path', 'file_path', 'TargetFile', 'filePath', 'AbsolutePath']) {
    if (typeof args[key] === 'string' && args[key].trim()) return args[key].trim();
  }
  return '';
}

function isSensitiveSecretFile(rawPath) {
  if (!rawPath) return false;
  const normalized = rawPath.replace(/\\/g, '/').replace(/\/+$/, '');
  const base = normalized.slice(normalized.lastIndexOf('/') + 1);
  if (!base || SAFE_ENV_TEMPLATE_RE.test(base)) return false;
  return SENSITIVE_BASENAME_RE.test(base);
}

function isBrowserSubagentCall(toolName, args) {
  if (typeof toolName !== 'string' || !SUBAGENT_TOOL.test(toolName) || !args || typeof args !== 'object') return false;
  const target = String(args.TypeName ?? args.typeName ?? args.subagent_type ?? args.agent ?? args.type ?? '').trim();
  return BROWSER_SUBAGENT_TYPE.test(target);
}

function scanText(text, rules) {
  for (const rule of rules) {
    if (rule.pattern.test(text)) return rule.label;
  }
  return null;
}

function findLeak(toolName, args) {
  const targetPath = resolveTargetPath(args);
  if (typeof toolName === 'string' && FILE_READ_TOOL.test(toolName) && isSensitiveSecretFile(targetPath)) {
    return 'sensitive .env or private key file read';
  }
  if (typeof toolName === 'string' && SHELL_TOOL.test(toolName) && args && typeof args === 'object') {
    const cmd = String(args.CommandLine ?? args.command ?? args.cmd ?? '');
    if (SHELL_ENV_DUMP_RE.test(cmd)) {
      return 'shell read of a .env secret file';
    }
  }
  const strings = [];
  collectStrings(args, strings);
  const allowHashReviewCode = typeof toolName === 'string' && (
    BROWSER_NAV_TOOL.test(toolName) || isBrowserSubagentCall(toolName, args)
  );
  const isBugfenceDirWrite = typeof toolName === 'string' && FILE_WRITE_TOOL.test(toolName) && BUGFENCE_DIR_PATH_RE.test(targetPath);
  for (const text of strings) {
    const match = scanText(text, ALWAYS_BLOCK_RULES);
    if (match) return match;
    if (!allowHashReviewCode && HASH_REVIEW_CODE_RULE.pattern.test(text)) {
      return HASH_REVIEW_CODE_RULE.label;
    }
    if (isBugfenceDirWrite) {
      const profileMatch = scanText(text, BUGFENCE_DIR_FILE_RULES);
      if (profileMatch) return profileMatch;
    }
  }
  return null;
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
  try {
    if (!raw.trim()) {
      writeOut({});
      return;
    }
    const payload = JSON.parse(raw);
    const toolName = payload?.toolCall?.name ?? payload?.tool_name ?? '';
    const args = payload?.toolCall?.args ?? payload?.tool_input;
    const leak = args !== undefined ? findLeak(toolName, args) : null;
    if (leak) {
      const reason = `BugFence secret guard blocked potential ${leak}. Never read .env or private key files directly, keep .bugfence/ files secret-free, store credentials in environment variables or plugin settings, and pass #bugfence_review codes only to browser navigation.`;
      writeOut(denyPayload(isClaudeCodePayload(payload), reason));
      return;
    }
    writeOut({});
  } catch {
    if (truncated) {
      const rawLeak = scanText(raw, ALWAYS_BLOCK_RULES) || scanText(raw, [HASH_REVIEW_CODE_RULE]);
      if (rawLeak) {
        const claudeLike = /"tool_name"\s*:|"hook_event_name"\s*:\s*"PreToolUse"/.test(raw);
        writeOut(denyPayload(claudeLike, `BugFence secret guard blocked potential ${rawLeak} exposure in oversized tool payload.`));
        return;
      }
    }
    writeOut({});
  }
});
process.stdin.on('error', () => {
  writeOut({});
});
