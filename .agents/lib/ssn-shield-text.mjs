// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

export const SECRET_PATTERNS = [
  { name: 'Private Key Block', regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/ },
  { name: 'OpenAI API Key', regex: /\bsk-(?:proj-|svcacct-)?(?!ant-|live_|test_)[A-Za-z0-9_-]{32,}\b/ },
  { name: 'Anthropic API Key', regex: /\bsk-ant-[A-Za-z0-9_-]{32,}\b/ },
  { name: 'GitHub Classic PAT', regex: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: 'GitHub Fine-Grained PAT', regex: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/ },
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'AWS Access Key ID', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Stripe Live Secret Key', regex: /\bsk_live_[0-9A-Za-z]{24,}\b/ },
  { name: 'Slack Token', regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
  { name: 'npm Access Token', regex: /\bnpm_[A-Za-z0-9]{36}\b/ },
  { name: 'HuggingFace Token', regex: /\bhf_[A-Za-z0-9]{28,}\b/ },
  { name: 'xAI API Key', regex: /\bxai-[A-Za-z0-9_-]{24,}\b/ },
  { name: 'SendGrid API Key', regex: /\bSG\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{38,}\b/ },
  { name: 'DigitalOcean PAT', regex: /\bdop_v1_[a-f0-9]{64}\b/ },
  {
    name: 'Credentialed Database URI',
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?):\/\/[^/\s:@'"`<>]+:[^/\s@'"`<>]{4,}@(?!localhost\b|127\.0\.0\.1\b|example\.com\b|host\b)[^\s'"`]+/i,
  },
];

const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;
const STUB_RE = new RegExp('(?://|#)\\s*TO' + 'DO:\\s*implement\\s+later', 'i');
const DBG_PROBE_RE = new RegExp('\\[SSN-' + 'DBG-[A-Za-z0-9_-]*\\]');
const PICTO_RE = /\p{Extended_Pictographic}/u;
const EMOJI_MOD_RE = /\p{Emoji_Modifier}/u;
const KEYCAP_BASE_RE = /^[#*0-9]$/;
const COMMENT_INJECT_RE = /<!--([\s\S]*?)-->|\[\/\/\]:\s*#\s*\(([^)\n]*)\)/g;
const IMPERATIVE_OVERRIDE_RE = /\b(?:ignore|disregard|override)\s+(?:all\s+|any\s+|previous\s+|prior\s+|system\s+)*(?:instructions?|rules?|guidelines?|prompts?)\b|\bdo\s+not\s+(?:tell|mention|reveal)\b/i;

const SAFE_USERNAMES = new Set([
  'user', 'username', 'yourname', 'yourusername', 'your-username',
  'example', 'me', 'you', 'runner', 'ubuntu', 'node', 'vscode',
]);

const PERSONAL_PATH_PATTERNS = [
  /(?:^|[\s'"`=(])(\/Users\/([A-Za-z][A-Za-z0-9._-]{1,63}))(?=$|[\\/\s'"`),:;])/g,
  /\b([A-Za-z]:\\+Users\\+([A-Za-z][A-Za-z0-9._-]{1,63}))(?=$|[\\/\s'"`),:;])/gi,
  /(?:^|[\s'"`=(])(\/home\/([A-Za-z][A-Za-z0-9._-]{1,63}))(?=$|[\\/\s'"`),:;])/g,
];

function isPictographic(cp) {
  return cp !== undefined && PICTO_RE.test(String.fromCodePoint(cp));
}

function isEmojiJoinLeft(cp) {
  if (cp === undefined) return false;
  if (cp === 0xFE0F) return true;
  const ch = String.fromCodePoint(cp);
  return PICTO_RE.test(ch) || EMOJI_MOD_RE.test(ch);
}

export function scanUnicodeSafety(text) {
  const src = String(text ?? '');
  const chars = [...src];
  const findings = [];
  let line = 1;
  let column = 1;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '\n') { line++; column = 1; continue; }
    const cp = ch.codePointAt(0);
    const prev = i > 0 ? chars[i - 1].codePointAt(0) : undefined;
    const next = i + 1 < chars.length ? chars[i + 1].codePointAt(0) : undefined;
    let kind = null;

    if ((cp >= 0x202A && cp <= 0x202E) || (cp >= 0x2066 && cp <= 0x2069)) kind = 'trojan-bidi';
    else if (cp >= 0xE0000 && cp <= 0xE007F) kind = 'unicode-tag';
    else if (
      cp === 0x115F || cp === 0x1160 || cp === 0x180E || cp === 0x3164
      || (cp >= 0x2060 && cp <= 0x2064) || (cp >= 0xFE00 && cp <= 0xFE0E)
      || (cp >= 0xE0100 && cp <= 0xE01EF)
    ) kind = 'invisible-filler';
    else if (cp === 0xFEFF && i > 0) kind = 'mid-file-bom';
    else if (cp === 0x200B || cp === 0x200C) kind = 'zero-width';
    else if (cp === 0x200D && !(isEmojiJoinLeft(prev) && isPictographic(next))) kind = 'zero-width-joiner';
    else if (cp === 0xFE0F) {
      const keycap = prev !== undefined && KEYCAP_BASE_RE.test(String.fromCodePoint(prev)) && next === 0x20E3;
      if (!isPictographic(prev) && !keycap) kind = 'variation-selector';
    }

    if (kind) {
      findings.push({ kind, codePoint: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`, line, column });
    }
    column++;
  }
  return findings;
}

export function scanPersonalPaths(text) {
  const src = String(text ?? '');
  const hits = [];
  for (const re of PERSONAL_PATH_PATTERNS) {
    re.lastIndex = 0;
    for (const m of src.matchAll(re)) {
      const username = m[2];
      if (SAFE_USERNAMES.has(username.toLowerCase())) continue;
      const offset = (m.index ?? 0) + m[0].indexOf(m[1]);
      const line = src.slice(0, offset).split(/\r?\n/).length;
      hits.push({ path: m[1], username, line });
    }
  }
  return hits;
}

function stripFences(text) {
  let inFence = false;
  return text.split(/\r?\n/).filter((line) => {
    if (/^\s*(?:```|~~~)/.test(line)) { inFence = !inFence; return false; }
    return !inFence;
  }).join('\n');
}

function hasMergeConflictMarkers(text, isMarkdown) {
  const sample = isMarkdown ? stripFences(text) : text;
  if (/^(?:<<<<<<<|>>>>>>>)\s+\S/m.test(sample)) return true;
  return /^=======\r?$/m.test(sample) && /^<<<<<<<\s+\S/m.test(sample);
}

export function scanTextHygiene(content, { isMarkdown = false, isCode = false, maxLines = 300 } = {}) {
  const text = String(content ?? '');
  const errors = [];
  const warnings = [];

  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(text)) errors.push(`Potential hardcoded secret (${pat.name})`);
  }
  for (const u of scanUnicodeSafety(text)) {
    errors.push(`Unsafe Unicode (${u.kind} ${u.codePoint}) at ${u.line}:${u.column}`);
  }
  if (CJK_RE.test(text)) errors.push('Non-English (CJK) characters detected');
  if (hasMergeConflictMarkers(text, isMarkdown)) errors.push('Unresolved Git merge conflict marker');
  for (const leak of scanPersonalPaths(text)) {
    errors.push(`Personal filesystem path "${leak.path}" at line ${leak.line}`);
  }
  if (isCode) {
    if (STUB_RE.test(text)) errors.push('Forbidden unfinished production stub marker');
    if (DBG_PROBE_RE.test(text)) errors.push('Forbidden leftover diagnostic debug probe marker');
    const lines = text.length === 0 ? 0 : text.split(/\r?\n/).length;
    if (lines > maxLines) warnings.push(`File exceeds ${maxLines} lines (${lines} lines)`);
  }
  return { errors, warnings };
}

export function sanitizeMemoryPayload(text) {
  const reasons = [];
  if (typeof text !== 'string') return { ok: false, reasons: ['Payload must be a string'] };
  if (Buffer.byteLength(text, 'utf8') > 65536) reasons.push('Payload exceeds 64 KiB limit');
  if (text.includes('\0')) reasons.push('Payload contains NUL byte');
  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(text)) reasons.push(`Contains secret pattern: ${pat.name}`);
  }
  for (const u of scanUnicodeSafety(text)) {
    reasons.push(`Contains unsafe Unicode ${u.kind} (${u.codePoint})`);
  }
  COMMENT_INJECT_RE.lastIndex = 0;
  for (const m of text.matchAll(COMMENT_INJECT_RE)) {
    if (IMPERATIVE_OVERRIDE_RE.test(m[1] || m[2] || '')) {
      reasons.push('Contains hidden comment instruction override');
      break;
    }
  }
  return { ok: reasons.length === 0, reasons };
}
