#!/usr/bin/env node
/**
 * TapTap 全五形态（H5 / mini_app / Maker Lua / APK / Windows）深度本地预检脚本（v4.0）
 * 用法：
 *   node preflight-check.mjs --dir <项目目录> [--form auto|h5|mini_app|maker|apk|windows] [--has-isbn] [--json]
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  walkFiles,
  stripCStyleComments,
  stripLuaComments,
  inspectImage,
  inspectZip,
} from './lib/common.mjs';

const args = process.argv.slice(2);
let targetDir = '.';
let formArg = 'auto';
let hasIsbn = false;
let wantJson = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--dir' && args[i + 1]) targetDir = args[++i];
  else if (args[i] === '--form' && args[i + 1]) formArg = args[++i];
  else if (args[i] === '--has-isbn') hasIsbn = true;
  else if (args[i] === '--json') wantJson = true;
}

const root = path.resolve(targetDir);
if (!fs.existsSync(root)) {
  console.error(`Directory not found: ${root}`);
  process.exit(2);
}

const files = walkFiles(root);
const relFiles = files.map((f) => path.relative(root, f).replace(/\\/g, '/'));

function detectForm() {
  if (formArg !== 'auto') return formArg;
  if (
    fs.existsSync(path.join(root, '.project', 'settings.json')) ||
    relFiles.some((f) => f.endsWith('.lua'))
  ) {
    return 'maker';
  }
  if (fs.existsSync(path.join(root, 'game.json'))) return 'mini_app';
  if (relFiles.some((f) => f.toLowerCase().endsWith('.apk'))) return 'apk';
  if (relFiles.some((f) => f.toLowerCase().endsWith('.exe'))) return 'windows';
  if (fs.existsSync(path.join(root, 'index.html'))) return 'h5';
  return 'h5';
}

const form = detectForm();
const issues = [];
const add = (level, rule, file, line, message) =>
  issues.push({
    level,
    rule,
    file: file ? path.relative(root, file).replace(/\\/g, '/') : '',
    line: line || 1,
    message,
  });

const JS_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx']);
const CS_EXTS = new Set(['.cs', '.java', '.kt', '.swift', '.mm', '.cpp', '.h']);
const LUA_EXTS = new Set(['.lua']);
const HTML_EXTS = new Set(['.html', '.htm']);

let totalBytes = 0;
let zipSummary = [];

// 1. Form-specific structure checks
if (form === 'h5') {
  const indexHtml = path.join(root, 'index.html');
  if (!fs.existsSync(indexHtml)) {
    add('error', 'tap.h5.missing-index-html', root, 1, 'H5 构建目录缺少根目录 index.html');
  } else {
    const html = fs.readFileSync(indexHtml, 'utf8');
    if (/(src|href)\s*=\s*["']\/(?!\/)/i.test(html)) {
      add(
        'warn',
        'tap.h5.root-absolute-path',
        indexHtml,
        1,
        'index.html 存在以 "/" 开头的绝对路径引用，在子路径托管或离线试玩包中易 404，请改为相对路径 "./"',
      );
    }
  }
}

if (form === 'mini_app') {
  const gameJsonPath = path.join(root, 'game.json');
  if (!fs.existsSync(gameJsonPath)) {
    add('error', 'tap.miniapp.missing-game-json', root, 1, 'TapTap 小游戏根目录缺少 game.json');
  } else {
    try {
      const gj = JSON.parse(fs.readFileSync(gameJsonPath, 'utf8'));
      if (!gj.deviceOrientation) {
        add('warn', 'tap.miniapp.missing-orientation', gameJsonPath, 1, 'game.json 建议显式声明 deviceOrientation');
      }
    } catch (err) {
      add('error', 'tap.miniapp.invalid-game-json', gameJsonPath, 1, `game.json 解析失败：${err.message}`);
    }
  }
}

if (form === 'maker') {
  const hasLua = relFiles.some((f) => f.endsWith('.lua'));
  if (!hasLua) {
    add('error', 'tap.maker.missing-lua', root, 1, 'Maker 项目未找到任何 .lua 脚本文件');
  }
}

if (form === 'apk' && !relFiles.some((f) => f.toLowerCase().endsWith('.apk'))) {
  add('error', 'tap.apk.missing-apk', root, 1, '未找到 .apk 安装包文件');
}

if (form === 'windows' && !relFiles.some((f) => f.toLowerCase().endsWith('.exe'))) {
  add('error', 'tap.windows.missing-exe', root, 1, 'Windows 构建目录未找到 .exe 可执行文件');
}

// 2. Scan all files for size, secrets, cross-platform API mix-up, ISBN/IAP, Maker contracts
const SECRET_PATTERNS = [
  {
    rule: 'tap.security.hardcoded-secret',
    re: /\b(?:client_?token|server_?secret|app_?secret|taptap_?token)\s*[:=]\s*["'][A-Za-z0-9_\-+=/.]{12,}["']/i,
    msg: '检测到疑似硬编码 TapTap ClientToken / ServerSecret / Token，严禁写入仓库或前端代码',
  },
  {
    rule: 'tap.security.gh-token',
    re: /\b(?:gho_|ghp_|sk-)[A-Za-z0-9]{16,}/,
    msg: '检测到疑似明文令牌（GitHub/API Key），请立即移除并走环境变量',
  },
];

const CROSS_PLATFORM_RE = /\b(wx|tt|ks|bl|dy)\.[A-Za-z_]\w*\s*\(/;
const IAP_PATTERNS = [
  /\bTapTapIAP\b/i,
  /\brequestPayment\b/,
  /\brequestMidasPayment\b/,
  /\bpayOrder\b/,
  /\bcreateOrder\s*\(/,
  /\bTapBilling\b/i,
];
const DEPRECATED_V2_V3_RE = /\b(TDSGlobal|TapBootstrap|TapCommon\.Init|com\.tapsdk\.bootstrap)\b/;

for (const file of files) {
  const stat = fs.statSync(file);
  totalBytes += stat.size;
  const ext = path.extname(file).toLowerCase();
  const base = path.basename(file).toLowerCase();

  if (ext === '.map' && (form === 'h5' || form === 'mini_app')) {
    add('warn', 'tap.build.sourcemap-present', file, 1, '发布包中包含 .map SourceMap 文件，建议构建时剔除以减小包体并保护源码');
  }

  if (ext === '.zip') {
    const z = inspectZip(file);
    zipSummary.push({ file: path.relative(root, file).replace(/\\/g, '/'), ...z, entries: undefined });
    if (!z.ok) {
      add('error', 'tap.zip.corrupted', file, 1, `ZIP 包结构异常：${z.error}`);
    } else if (z.entries.some((e) => /(^|\/)(node_modules|\.git|\.taptap)\//.test(e.name))) {
      add('error', 'tap.zip.forbidden-dir', file, 1, 'ZIP 包内混入了 node_modules / .git / .taptap 目录');
    }
  }

  if (stat.size > 4 * 1024 * 1024 && (ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp')) {
    const img = inspectImage(file);
    add(
      'warn',
      'tap.asset.image-too-large',
      file,
      1,
      `图片体积 ${img.sizeMB || (stat.size / 1048576).toFixed(2)} MB 超过 4MB 建议上限（TapTap 商店图硬限 ≤ 4MB）`,
    );
  }

  if (!JS_EXTS.has(ext) && !CS_EXTS.has(ext) && !LUA_EXTS.has(ext) && !HTML_EXTS.has(ext) && ext !== '.json') {
    continue;
  }

  const raw = fs.readFileSync(file, 'utf8');
  const clean = LUA_EXTS.has(ext)
    ? stripLuaComments(raw)
    : JS_EXTS.has(ext) || CS_EXTS.has(ext)
      ? stripCStyleComments(raw)
      : raw;
  const lines = clean.split(/\r?\n/);

  lines.forEach((line, idx) => {
    const lineNo = idx + 1;
    for (const sp of SECRET_PATTERNS) {
      if (sp.re.test(line)) add('error', sp.rule, file, lineNo, sp.msg);
    }

    if ((form === 'mini_app' || form === 'h5') && JS_EXTS.has(ext)) {
      const m = line.match(CROSS_PLATFORM_RE);
      if (m) {
        add(
          'error',
          'tap.api.cross-platform-mix',
          file,
          lineNo,
          `检测到跨平台小游戏 API 调用 "${m[0]}"，TapTap ${form} 严禁混写 wx.*/tt.*/ks.*/bl.*/dy.*`,
        );
      }
    }

    if (!hasIsbn && (JS_EXTS.has(ext) || CS_EXTS.has(ext) || LUA_EXTS.has(ext))) {
      for (const iapRe of IAP_PATTERNS) {
        if (iapRe.test(line)) {
          add(
            'error',
            'tap.compliance.iap-without-isbn',
            file,
            lineNo,
            '未传入 --has-isbn（无广电版号），严禁接入内购支付/充值接口',
          );
          break;
        }
      }
    }

    if (CS_EXTS.has(ext) && DEPRECATED_V2_V3_RE.test(line)) {
      add(
        'warn',
        'tap.sdk.deprecated-v2-v3',
        file,
        lineNo,
        '检测到历史 TapSDK v2/v3 接口，建议新项目统一接入 TapSDK v4（以 developer.taptap.cn/docs/llms.txt 为准）',
      );
    }
  });

  // Maker Lua contract checks
  if (form === 'maker' && LUA_EXTS.has(ext) && !base.includes('selftest')) {
    if (/\bShowRewardVideoAd\s*\(/.test(clean)) {
      const hasCompletionGuard =
        /\bisEnded\b|\brewarded\b|\bresult\s*==\s*true\b|\bsuccess\s*==\s*true\b|\bcompleted\b/i.test(clean);
      if (!hasCompletionGuard) {
        add(
          'error',
          'tap.maker.ad-missing-completion-guard',
          file,
          1,
          '检测到调用 ShowRewardVideoAd 但未校验广告完整播放完成态（isEnded/rewarded/completed），存在未看完就发奖或吞奖风险',
        );
      }
    }
    if (/\bclientCloud\s*\.\s*Save\s*\(/.test(clean) && !/\bclientCloud\s*\.\s*Load\s*\(/.test(clean)) {
      add(
        'warn',
        'tap.maker.cloud-save-without-load',
        file,
        1,
        '该 Lua 文件调用了 clientCloud.Save 但未见对应的 clientCloud.Load 首读保护，请确认已防空档覆写',
      );
    }
  }
}

const errors = issues.filter((i) => i.level === 'error');
const warnings = issues.filter((i) => i.level === 'warn');
const result = {
  ok: errors.length === 0,
  schema_version: '4.0.0',
  form,
  has_isbn: hasIsbn,
  root,
  scanned_files: files.length,
  total_mb: Number((totalBytes / (1024 * 1024)).toFixed(3)),
  zips: zipSummary,
  summary: { errors: errors.length, warnings: warnings.length },
  issues,
};

if (wantJson) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`=== TapTap Preflight Check v4.0 [form=${form}, isbn=${hasIsbn}] ===`);
  console.log(`Files: ${result.scanned_files} | Total: ${result.total_mb} MB | Errors: ${errors.length} | Warnings: ${warnings.length}`);
  for (const iss of issues) {
    console.log(`[${iss.level.toUpperCase()}] (${iss.rule}) ${iss.file}:${iss.line} - ${iss.message}`);
  }
}

process.exit(errors.length === 0 ? 0 : 1);
