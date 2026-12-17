#!/usr/bin/env node
/**
 * PreToolUse secret guardrail for the BugFence Agent Plugin.
 * Reads camelCase protojson on stdin, inspects toolCall.args for accidental credential,
 * token, JWT, private key, or DB-password exposure, and emits strict protojson on stdout.
 * Always exits 0 and fails open cleanly on malformed input or benign tool calls.
 */

const SECRET_PREFIX = `${'s'}k_`;
const BROWSER_NAV_TOOL = /(?:^|[_.:/-])(?:navigate|goto|open_page|new_page|open_url|browser_navigate|open_browser_url|navigate_browser|browser_subagent)$/i;

const ALWAYS_BLOCK_RULES = [
  {
    label: 'BugFence secret credential',
    pattern: new RegExp(`\\b${SECRET_PREFIX}(?:ci|live|test)_[A-Za-z0-9_-]{8,}`)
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
    label: 'BugFence server key assignment',
    pattern: /\bBUGFENCE_(?:MASTER|ADMIN|SECRET|ENTERPRISE|SESSION|INTEGRATIONS)_KEY\s*[:=]\s*["']?(?!<|\$\{)[A-Za-z0-9._-]{12,}/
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
    label: 'GitHub personal access token',
    pattern: /\b(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/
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
    label: 'Bearer secret credential',
    pattern: new RegExp(`\\bBearer\\s+${SECRET_PREFIX}(?:ci|live|test)_[A-Za-z0-9_-]{8,}`, 'i')
  }
];

const HASH_REVIEW_CODE_RULE = {
  label: 'Agent QA review code outside browser navigation',
  pattern: /#bugfence_review=(?!<|\$\{)[A-Za-z0-9._-]{8,}/i
};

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

function findLeak(toolName, args) {
  const strings = [];
  collectStrings(args, strings);
  const allowHashReviewCode = typeof toolName === 'string' && BROWSER_NAV_TOOL.test(toolName);
  for (const text of strings) {
    for (const rule of ALWAYS_BLOCK_RULES) {
      if (rule.pattern.test(text)) return rule.label;
    }
    if (!allowHashReviewCode && HASH_REVIEW_CODE_RULE.pattern.test(text)) {
      return HASH_REVIEW_CODE_RULE.label;
    }
  }
  return null;
}

function writeOut(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => {
  if (raw.length < 2 * 1024 * 1024) raw += chunk;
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
      writeOut({
        decision: 'deny',
        reason: `BugFence secret guard blocked potential ${leak} exposure in tool arguments. Store credentials in environment variables or plugin setup variables, and pass #bugfence_review codes only to browser navigation.`
      });
      return;
    }
    writeOut({});
  } catch {
    writeOut({});
  }
});
process.stdin.on('error', () => {
  writeOut({});
});
