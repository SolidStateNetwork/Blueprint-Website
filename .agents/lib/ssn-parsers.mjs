// SPDX-License-Identifier: MIT
// Copyright (c) 2026 SolidStateNetwork

function stripYamlComment(raw) {
  let single = false, double = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (double && ch === '\\') { i++; continue; }
    if (!double && ch === "'") { if (single && raw[i + 1] === "'") i++; else single = !single; }
    else if (!single && ch === '"') double = !double;
    else if (!single && !double && ch === '#' && (i === 0 || /\s/.test(raw[i - 1]))) return raw.slice(0, i).trim();
  }
  return raw.trim();
}

function parseYamlScalar(token, key, errors) {
  if (token === '') return '';
  if (token.startsWith('"')) {
    if (!/^"(?:[^"\\]|\\.)*"$/.test(token)) { errors.push(`${key}: unterminated double-quoted string`); return token; }
    try { return JSON.parse(token); } catch { return token.slice(1, -1); }
  }
  if (token.startsWith("'")) {
    if (!/^'(?:[^']|'')*'$/.test(token)) { errors.push(`${key}: unterminated single-quoted string`); return token; }
    return token.slice(1, -1).replace(/''/g, "'");
  }
  if (token.includes(': ')) errors.push(`${key}: unquoted scalar contains ": " (quote the value)`);
  if (/^[@`]/.test(token)) errors.push(`${key}: unquoted scalar starts with reserved YAML indicator "${token[0]}"`);
  return token === 'true' ? true : token === 'false' ? false : token;
}

function parseInlineArray(token, key, errors) {
  const inner = token.slice(1, -1).trim();
  if (!inner) return [];
  const items = [];
  let cur = '', quote = '';
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      cur += ch;
      if (quote === '"' && ch === '\\' && i + 1 < inner.length) cur += inner[++i];
      else if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") { quote = ch; cur += ch; }
    else if (ch === ',') { items.push(parseYamlScalar(cur.trim(), key, errors)); cur = ''; }
    else cur += ch;
  }
  if (quote) errors.push(`${key}: unterminated quote in inline array`);
  if (cur.trim()) items.push(parseYamlScalar(cur.trim(), key, errors));
  return items;
}

export function parseFrontmatterStrict(raw) {
  const clean = String(raw ?? '').replace(/^\uFEFF/, '');
  const match = clean.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return { ok: false, data: {}, body: clean, errors: ['Missing leading YAML frontmatter block (---)'] };
  const body = clean.slice(match[0].length);
  const lines = match[1].split(/\r?\n/);
  const data = Object.create(null), errors = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const top = line.match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/);
    if (!top) { errors.push(`Invalid frontmatter syntax on line ${i + 2}: "${line.trim()}"`); continue; }
    const key = top[1];
    if (Object.hasOwn(data, key)) errors.push(`Duplicate frontmatter key: "${key}"`);
    const valToken = stripYamlComment(top[2] ?? '');

    if (/^[|>](?:[+-]?\d*|\d+[+-]?)?$/.test(valToken)) {
      if (key === 'description' && valToken.startsWith('|')) {
        errors.push('description: literal block scalar "|" is forbidden; use an inline string or folded ">"');
      }
      const chunks = [];
      while (i + 1 < lines.length && (lines[i + 1].trim() === '' || /^\s+/.test(lines[i + 1]))) chunks.push(lines[++i].trim());
      data[key] = valToken.startsWith('>') ? chunks.filter(Boolean).join(' ') : chunks.join('\n').trim();
    } else if (valToken.startsWith('[') && valToken.endsWith(']')) {
      data[key] = parseInlineArray(valToken, key, errors);
    } else if (valToken === '') {
      const list = [], map = Object.create(null);
      let mode = null;
      while (i + 1 < lines.length) {
        const next = lines[i + 1];
        if (!next.trim() || /^\s*#/.test(next)) { i++; continue; }
        if (!/^\s+/.test(next)) break;
        i++;
        const itemMatch = next.match(/^\s+-\s+(.*)$/);
        const kvMatch = !itemMatch && next.match(/^\s+([A-Za-z0-9_-]+):\s*(.*)$/);
        if (itemMatch && mode !== 'map') {
          mode = 'list';
          list.push(parseYamlScalar(stripYamlComment(itemMatch[1]), `${key}[]`, errors));
        } else if (kvMatch && mode !== 'list') {
          mode = 'map';
          if (Object.hasOwn(map, kvMatch[1])) errors.push(`Duplicate nested key: "${key}.${kvMatch[1]}"`);
          const kvVal = stripYamlComment(kvMatch[2]);
          if (kvVal === '') {
            const mapIndent = next.match(/^\s*/)[0].length;
            while (i + 1 < lines.length) {
              const child = lines[i + 1];
              if (!child.trim() || /^\s*#/.test(child)) { i++; continue; }
              if (child.match(/^\s*/)[0].length <= mapIndent) break;
              i++;
            }
            map[kvMatch[1]] = '[nested]';
          } else {
            map[kvMatch[1]] = parseYamlScalar(kvVal, `${key}.${kvMatch[1]}`, errors);
          }
        } else errors.push(`Invalid nested YAML under "${key}" on line ${i + 2}`);
      }
      data[key] = mode === 'list' ? list : mode === 'map' ? { ...map } : '';
    } else data[key] = parseYamlScalar(valToken, key, errors);
  }
  return { ok: errors.length === 0, data: { ...data }, body, errors };
}

export function parseJsonNoDuplicates(raw, label = 'JSON') {
  const src = String(raw ?? '').replace(/^\uFEFF/, '');
  const stack = [];
  let line = 1, col = 1;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === '\n') { line++; col = 1; continue; }
    const top = stack[stack.length - 1];
    if (ch === '{') stack.push({ kind: 'obj', keys: new Set(), expectKey: true });
    else if (ch === '[') stack.push({ kind: 'arr' });
    else if (ch === '}' || ch === ']') stack.pop();
    else if (ch === ',' && top?.kind === 'obj') top.expectKey = true;
    else if (ch === '"') {
      const keyLine = line, keyCol = col;
      let j = i + 1;
      while (j < src.length) {
        if (src[j] === '\n') { line++; col = 0; }
        if (src[j] === '\\') { j += 2; col += 2; continue; }
        if (src[j] === '"') break;
        j++; col++;
      }
      const token = src.slice(i, j + 1);
      if (top?.kind === 'obj' && top.expectKey) {
        let k = j + 1;
        while (k < src.length && /\s/.test(src[k])) k++;
        if (src[k] === ':') {
          let decoded = token.slice(1, -1);
          try { decoded = JSON.parse(token); } catch { /* syntax error reported below */ }
          if (top.keys.has(decoded)) throw new Error(`Duplicate JSON key "${decoded}" in ${label} at ${keyLine}:${keyCol}`);
          top.keys.add(decoded);
          top.expectKey = false;
        }
      }
      col += (j - i) + 1; i = j; continue;
    }
    col++;
  }
  try { return JSON.parse(src); } catch (err) { throw new Error(`Invalid JSON in ${label}: ${err.message}`); }
}

export function validateShape(value, schema, pathPrefix = '$') {
  const errors = [];
  if (!schema || typeof schema !== 'object') return { ok: true, errors };
  if (schema.oneOf && !schema.oneOf.some((sub) => validateShape(value, sub, pathPrefix).ok)) {
    return { ok: false, errors: [`${pathPrefix}: value does not match any allowed schema in oneOf`] };
  }
  if ('const' in schema && !Object.is(value, schema.const)) errors.push(`${pathPrefix}: expected ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${pathPrefix}: must be one of ${schema.enum.join(', ')}`);
  if (schema.type) {
    const allowed = Array.isArray(schema.type) ? schema.type : [schema.type];
    const actual = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
    if (!allowed.some((t) => (t === 'integer' ? Number.isInteger(value) : t === actual))) {
      return { ok: false, errors: [...errors, `${pathPrefix}: expected ${allowed.join('|')}, got ${actual}`] };
    }
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(`${pathPrefix}: length < ${schema.minLength}`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push(`${pathPrefix}: length > ${schema.maxLength}`);
    if (schema.pattern && !(schema.pattern instanceof RegExp ? schema.pattern : new RegExp(schema.pattern)).test(value)) {
      errors.push(`${pathPrefix}: pattern mismatch`);
    }
  } else if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${pathPrefix}: < ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${pathPrefix}: > ${schema.maximum}`);
  } else if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(`${pathPrefix}: minItems ${schema.minItems}`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(`${pathPrefix}: maxItems ${schema.maxItems}`);
    if (schema.uniqueItems && new Set(value.map((x) => JSON.stringify(x))).size !== value.length) errors.push(`${pathPrefix}: duplicate items`);
    if (schema.items) value.forEach((item, idx) => errors.push(...validateShape(item, schema.items, `${pathPrefix}[${idx}]`).errors));
  } else if (value && typeof value === 'object') {
    for (const req of schema.required || []) if (!Object.hasOwn(value, req)) errors.push(`${pathPrefix}: missing required key "${req}"`);
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(value)) {
      if (Object.hasOwn(props, k)) errors.push(...validateShape(v, props[k], `${pathPrefix}.${k}`).errors);
      else if (schema.additionalProperties === false) errors.push(`${pathPrefix}: unexpected key "${k}"`);
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
        errors.push(...validateShape(v, schema.additionalProperties, `${pathPrefix}.${k}`).errors);
      }
    }
  }
  return { ok: errors.length === 0, errors };
}
