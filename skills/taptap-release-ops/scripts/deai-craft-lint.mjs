#!/usr/bin/env node
// Standalone 6-Dimension De-AI Craft Linter (Zero-Dependency Node.js 18+)
// Usage: node deai-craft-lint.mjs --dir <targetDir> [--strict] [--include-tests] [--out <report.json>] [--json]
import fs from 'node:fs';
import path from 'node:path';

const TEXT_SLOP_WORDS = [
  '赋能', '深度赋能', '抓手', '核心抓手', '生态闭环', '全链路闭环',
  '全方位', '体系化', '一站式', '降维打击', '重新定义', '旨在',
  '不仅如此', '值得注意的是', '值得一提的是', '不可否认', '毋庸置疑',
  '总而言之', '综上所述', '总的来说', '堪称一绝', '堪称一场',
  '视听盛宴', '视觉盛宴', '震撼来袭', '匠心独运', '极致体验',
  '命运的齿轮', '在这个快节奏的时代', '让我们一起来', '家人们谁懂啊',
];

const BAN_CONTEXT_MARKERS = [
  '禁用', '拦截', 'AI 腔', 'AI 套话', 'AI 味', 'AI_SLOP', 'TEXT_SLOP',
  '反面', '典型病征', '假大空', '避免使用', '绝不写', '黑名单', '禁止出现',
  'slop', 'cliché', 'cliche',
];

const CODE_STUB_PATTERNS = [
  { rule: 'deai.code.todo-stub', re: /(?:^|[\s;{}])\/\/\s*(?:TODO|FIXME)\s*[:：]?\s*(?:implement|待实现|后续补全|placeholder)/i, msg: 'Detected AI placeholder TODO stub instead of real implementation' },
  { rule: 'deai.code.not-implemented', re: /(?:^|[\s;{}])throw\s+new\s+Error\(\s*['"`](?:not\s+implemented|todo|stub)/i, msg: 'Detected Not Implemented stub throwing placeholder error' },
  { rule: 'deai.code.obvious-comment', re: /(?:^|[\s;{}])\/\/\s*(?:increment|decrement|return\s+the\s+result|initialize\s+variables?|loop\s+through|define\s+function)/i, msg: 'Detected obvious filler comment restating literal code' },
];

const UI_SLOP_PATTERNS = [
  { rule: 'deai.ui.saas-purple-gradient', re: /linear-gradient\([^)]*(?:#(?:6366f1|7c3aed|8b5cf6|a855f7|4f46e5)|purple|indigo|violet)[^)]*(?:#(?:3b82f6|ec4899|06b6d4|a855f7|9333ea)|blue|pink|cyan)/i, msg: 'Detected generic AI-slop SaaS purple/indigo gradient' },
  { rule: 'deai.ui.decorative-emoji-spam', re: /(?:🚀|✨|🔥|💡|🎯|⚡).{0,30}(?:🚀|✨|🔥|💡|🎯|⚡).{0,30}(?:🚀|✨|🔥|💡|🎯|⚡)/, msg: 'Detected decorative AI emoji spam in UI/copy' },
];

const isText = (f) => /\.(?:md|txt|mdc)$/i.test(f);
const isCode = (f) => /\.(?:js|mjs|cjs|ts|tsx|jsx|py|cs|gd)$/i.test(f);
const isUi = (f) => /\.(?:html|htm|css|scss|tsx|jsx|vue|svelte)$/i.test(f);

function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { flags[k] = next; i++; }
      else flags[k] = true;
    }
  }
  return flags;
}

export function auditDeAiCraft({ dir, file, strict = false, includeTests = false, out } = {}) {
  const files = [];
  let baseDir = null;
  if (file) {
    const fp = path.resolve(file);
    if (!fs.existsSync(fp)) return { ok: false, filesScanned: 0, errorCount: 1, warningCount: 0, issues: [{ severity: 'ERROR', rule: 'deai.file-not-found', message: fp }] };
    files.push(fp);
    baseDir = path.dirname(fp);
  } else if (dir) {
    baseDir = path.resolve(dir);
    if (!fs.existsSync(baseDir)) return { ok: false, filesScanned: 0, errorCount: 1, warningCount: 0, issues: [{ severity: 'ERROR', rule: 'deai.dir-not-found', message: baseDir }] };
    const skip = new Set(['.git', 'node_modules', 'vendor', 'dist', 'build', '__pycache__', 'examples']);
    if (!includeTests) { skip.add('tests'); skip.add('__tests__'); }
    const walk = (cur) => {
      for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
        if (skip.has(ent.name)) continue;
        const full = path.join(cur, ent.name);
        if (ent.isDirectory()) walk(full);
        else if (isText(ent.name) || isCode(ent.name) || isUi(ent.name)) files.push(full);
      }
    };
    walk(baseDir);
  } else {
    return { ok: false, filesScanned: 0, errorCount: 1, warningCount: 0, issues: [{ severity: 'ERROR', rule: 'deai.missing-target', message: 'Provide --dir or --file' }] };
  }

  const issues = [];
  for (const fp of files) {
    const rel = path.relative(baseDir, fp).replace(/\\/g, '/');
    const lines = fs.readFileSync(fp, 'utf8').split(/\r?\n/);
    let emDash = 0;
    let notBut = 0;
    if (isText(fp)) {
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (BAN_CONTEXT_MARKERS.some((k) => line.toLowerCase().includes(k.toLowerCase()))) continue;
        for (const w of TEXT_SLOP_WORDS) {
          if (line.includes(w)) {
            issues.push({ severity: strict ? 'ERROR' : 'WARN', dimension: 'text', rule: 'deai.text.cliche', file: rel, line: i + 1, token: w, message: `AI-slop phrasing "${w}" detected` });
          }
        }
        if (line.includes('——')) emDash++;
        if (/不是[^。，\n]{1,18}[，,]?\s*而是/.test(line)) notBut++;
      }
      if (lines.length >= 10 && emDash >= 6 && emDash / lines.length > 0.2) {
        issues.push({ severity: 'WARN', dimension: 'text', rule: 'deai.text.emdash-overuse', file: rel, line: 1, message: `Excessive em-dash density (${emDash} lines)` });
      }
      if (notBut >= 3) {
        issues.push({ severity: 'WARN', dimension: 'text', rule: 'deai.text.not-but-pattern', file: rel, line: 1, message: `Repetitive "不是…而是…" framing (${notBut} times)` });
      }
    }
    if (isCode(fp)) {
      for (let i = 0; i < lines.length; i++) {
        for (const p of CODE_STUB_PATTERNS) {
          if (p.re.test(lines[i])) {
            issues.push({ severity: p.rule === 'deai.code.obvious-comment' ? (strict ? 'ERROR' : 'WARN') : 'ERROR', dimension: 'code', rule: p.rule, file: rel, line: i + 1, message: p.msg });
          }
        }
      }
    }
    if (isUi(fp)) {
      for (let i = 0; i < lines.length; i++) {
        for (const p of UI_SLOP_PATTERNS) {
          if (p.re.test(lines[i])) {
            issues.push({ severity: strict ? 'ERROR' : 'WARN', dimension: 'ui', rule: p.rule, file: rel, line: i + 1, message: p.msg });
          }
        }
      }
    }
  }

  const errors = issues.filter((x) => x.severity === 'ERROR');
  const warnings = issues.filter((x) => x.severity === 'WARN');
  const report = { ok: errors.length === 0, schemaVersion: '1.0.0', strict: Boolean(strict), filesScanned: files.length, errorCount: errors.length, warningCount: warnings.length, issues };
  if (out) {
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(path.resolve(out), JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
  return report;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isMain) {
  const f = parseArgs(process.argv.slice(2));
  const res = auditDeAiCraft({ dir: f.dir, file: f.file, strict: Boolean(f.strict), includeTests: Boolean(f['include-tests']), out: f.out });
  if (f.json) console.log(JSON.stringify(res, null, 2));
  else console.log(`De-AI Craft Lint ${res.ok ? 'PASS' : 'FAIL'} | files=${res.filesScanned} | errors=${res.errorCount} | warnings=${res.warningCount}`);
  if (!res.ok) process.exit(1);
}
