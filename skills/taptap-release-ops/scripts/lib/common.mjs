#!/usr/bin/env node
/**
 * Zero-dependency shared inspection utilities for TapTap Agent Plugin v4.0.
 * Provides comment-stripped scanning, binary PNG/JPEG/WebP dimension parsing,
 * pure-Node ZIP Central Directory parsing, SHA-256 hashing, and secret redaction.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.taptap',
  '.venv',
  'venv',
  '__pycache__',
  '.cache',
  'Library',
  'Temp',
  'Logs',
]);

export function walkFiles(rootDir, skipDirs = SKIP_DIRS) {
  const results = [];
  function walk(dir) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (skipDirs.has(ent.name)) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile()) results.push(full);
    }
  }
  walk(rootDir);
  return results;
}

/**
 * Strip JS/TS/C# single-line and multi-line comments while preserving line numbers
 * and string literals so line-number reporting stays exact and comments never cause false positives.
 */
export function stripCStyleComments(source) {
  let out = '';
  let i = 0;
  const n = source.length;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;

  while (i < n) {
    const ch = source[i];
    const next = i + 1 < n ? source[i + 1] : '';

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        out += '\n';
      } else {
        out += ' ';
      }
      i++;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        out += '  ';
        i += 2;
      } else {
        out += ch === '\n' ? '\n' : ' ';
        i++;
      }
      continue;
    }
    if (inSingle) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'" || ch === '\n') inSingle = false;
      i++;
      continue;
    }
    if (inDouble) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"' || ch === '\n') inDouble = false;
      i++;
      continue;
    }
    if (inTemplate) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '`') inTemplate = false;
      i++;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      out += '  ';
      i += 2;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      out += '  ';
      i += 2;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === '`') inTemplate = true;
    out += ch;
    i++;
  }
  return out;
}

/**
 * Strip Lua -- and --[[ ... ]] comments while preserving line numbers.
 */
export function stripLuaComments(source) {
  let out = '';
  let i = 0;
  const n = source.length;
  let inSingle = false;
  let inDouble = false;
  let inLineComment = false;
  let inBlockComment = false;

  while (i < n) {
    const ch = source[i];
    const next = i + 1 < n ? source[i + 1] : '';
    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        out += '\n';
      } else out += ' ';
      i++;
      continue;
    }
    if (inBlockComment) {
      if (ch === ']' && next === ']') {
        inBlockComment = false;
        out += '  ';
        i += 2;
      } else {
        out += ch === '\n' ? '\n' : ' ';
        i++;
      }
      continue;
    }
    if (inSingle) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'" || ch === '\n') inSingle = false;
      i++;
      continue;
    }
    if (inDouble) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"' || ch === '\n') inDouble = false;
      i++;
      continue;
    }
    if (ch === '-' && next === '-') {
      if (source.slice(i, i + 4) === '--[[') {
        inBlockComment = true;
        out += '    ';
        i += 4;
        continue;
      }
      inLineComment = true;
      out += '  ';
      i += 2;
      continue;
    }
    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    out += ch;
    i++;
  }
  return out;
}

/**
 * Pure-Node binary image header parser supporting PNG, JPEG, and WebP.
 * Returns { ok, format, width, height, sizeBytes, sizeMB, aspectRatio, hasAlpha?, error? }.
 */
export function inspectImage(filePath) {
  if (!fs.existsSync(filePath)) {
    return { ok: false, error: 'File not found' };
  }
  const stat = fs.statSync(filePath);
  const sizeBytes = stat.size;
  const sizeMB = Number((sizeBytes / (1024 * 1024)).toFixed(3));
  const buf = fs.readFileSync(filePath);

  // PNG: 89 50 4E 47 0D 0A 1A 0A, IHDR width at 16, height at 20, colorType at 25
  if (
    buf.length >= 26 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const colorType = buf[25];
    const hasAlpha = colorType === 4 || colorType === 6;
    return {
      ok: width > 0 && height > 0,
      format: 'png',
      width,
      height,
      sizeBytes,
      sizeMB,
      aspectRatio: height > 0 ? Number((width / height).toFixed(4)) : 0,
      hasAlpha,
    };
  }

  // JPEG: FF D8
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset++;
        continue;
      }
      while (offset < buf.length && buf[offset] === 0xff) offset++;
      if (offset >= buf.length) break;
      const marker = buf[offset++];
      if (marker === 0xd9 || marker === 0xda) break;
      if (offset + 2 > buf.length) break;
      const segLen = buf.readUInt16BE(offset);
      if (segLen < 2 || offset + segLen > buf.length) break;
      // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof && offset + 7 <= buf.length) {
        const height = buf.readUInt16BE(offset + 3);
        const width = buf.readUInt16BE(offset + 5);
        return {
          ok: width > 0 && height > 0,
          format: 'jpeg',
          width,
          height,
          sizeBytes,
          sizeMB,
          aspectRatio: height > 0 ? Number((width / height).toFixed(4)) : 0,
          hasAlpha: false,
        };
      }
      offset += segLen;
    }
    return { ok: false, format: 'jpeg', sizeBytes, sizeMB, error: 'JPEG SOF marker not found' };
  }

  // WebP: RIFF....WEBP
  if (
    buf.length >= 30 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    const chunk = buf.toString('ascii', 12, 16);
    let width = 0;
    let height = 0;
    if (chunk === 'VP8X' && buf.length >= 30) {
      width = 1 + buf.readUIntLE(24, 3);
      height = 1 + buf.readUIntLE(27, 3);
    } else if (chunk === 'VP8 ' && buf.length >= 30) {
      width = buf.readUInt16LE(26) & 0x3fff;
      height = buf.readUInt16LE(28) & 0x3fff;
    } else if (chunk === 'VP8L' && buf.length >= 25) {
      const b0 = buf[21];
      const b1 = buf[22];
      const b2 = buf[23];
      const b3 = buf[24];
      width = 1 + (((b1 & 0x3f) << 8) | b0);
      height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    }
    return {
      ok: width > 0 && height > 0,
      format: 'webp',
      width,
      height,
      sizeBytes,
      sizeMB,
      aspectRatio: height > 0 ? Number((width / height).toFixed(4)) : 0,
    };
  }

  return { ok: false, sizeBytes, sizeMB, error: 'Unsupported or corrupted image header' };
}

/**
 * Pure-Node ZIP Central Directory inspector (reads EOCD + CEN headers).
 */
export function inspectZip(zipPath) {
  if (!fs.existsSync(zipPath)) {
    return { ok: false, error: 'ZIP file not found' };
  }
  const buf = fs.readFileSync(zipPath);
  const compressedBytes = buf.length;
  // Find End of Central Directory signature 0x06054b50 from end
  const minPos = Math.max(0, buf.length - 65557);
  let eocdPos = -1;
  for (let i = buf.length - 22; i >= minPos; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos < 0) {
    return { ok: false, compressedBytes, error: 'Invalid ZIP: EOCD signature not found' };
  }
  const totalEntries = buf.readUInt16LE(eocdPos + 10);
  const cdSize = buf.readUInt32LE(eocdPos + 12);
  const cdOffset = buf.readUInt32LE(eocdPos + 16);

  const entries = [];
  let uncompressedBytes = 0;
  let pos = cdOffset;
  const end = Math.min(buf.length, cdOffset + cdSize);
  while (pos + 46 <= end && buf.readUInt32LE(pos) === 0x02014b50) {
    const compSize = buf.readUInt32LE(pos + 20);
    const uncompSize = buf.readUInt32LE(pos + 24);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const name = buf.toString('utf8', pos + 46, pos + 46 + nameLen);
    entries.push({ name, compressedSize: compSize, uncompressedSize: uncompSize });
    uncompressedBytes += uncompSize;
    pos += 46 + nameLen + extraLen + commentLen;
  }

  return {
    ok: true,
    compressedBytes,
    compressedMB: Number((compressedBytes / (1024 * 1024)).toFixed(3)),
    uncompressedBytes,
    uncompressedMB: Number((uncompressedBytes / (1024 * 1024)).toFixed(3)),
    entryCount: entries.length || totalEntries,
    entries,
  };
}

export function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

export function redactSecrets(text) {
  if (!text) return '';
  return String(text)
    .replace(/(gho_|ghp_|sk-|Bearer\s+)[A-Za-z0-9._-]{8,}/gi, '$1***REDACTED***')
    .replace(
      /((?:token|secret|password|cookie|apikey|api_key|client_token|server_secret)\s*["']?\s*[:=]\s*["']?)([^"'\s,;}{]{6,})/gi,
      '$1***REDACTED***',
    );
}
