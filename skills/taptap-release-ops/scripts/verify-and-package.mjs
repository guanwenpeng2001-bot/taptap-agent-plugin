#!/usr/bin/env node
/**
 * TapTap 全链路硬闸门验收、宣发工坊 delivery.json 双向交接与发版封包器（v4.0）
 * 用法：
 *   node verify-and-package.mjs --dir <项目目录> [--form auto|h5|mini_app|maker|apk|windows]
 *     [--docs-dir <策略文档目录>] [--creative-delivery <delivery.json路径>]
 *     [--out <交付报告输出目录>] [--has-isbn] [--skip-docs] [--json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { inspectImage, sha256File } from './lib/common.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
let targetDir = '.';
let form = 'auto';
let docsDir = '';
let creativeDeliveryPath = '';
let outDir = '';
let hasIsbn = false;
let skipDocs = false;
let wantJson = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--dir' && args[i + 1]) targetDir = args[++i];
  else if (args[i] === '--form' && args[i + 1]) form = args[++i];
  else if (args[i] === '--docs-dir' && args[i + 1]) docsDir = args[++i];
  else if (args[i] === '--creative-delivery' && args[i + 1]) creativeDeliveryPath = args[++i];
  else if (args[i] === '--out' && args[i + 1]) outDir = args[++i];
  else if (args[i] === '--has-isbn') hasIsbn = true;
  else if (args[i] === '--skip-docs') skipDocs = true;
  else if (args[i] === '--json') wantJson = true;
}

const root = path.resolve(targetDir);
const effectiveDocsDir = docsDir ? path.resolve(docsDir) : root;
const effectiveOutDir = outDir ? path.resolve(outDir) : path.join(root, '.taptap', 'release-verification');
fs.mkdirSync(effectiveOutDir, { recursive: true });

const errors = [];
const warnings = [];

// 1. Strategy-first document gate
const docGate = { skipped: skipDocs, files: {} };
if (!skipDocs) {
  for (const docName of ['01_channel_diagnosis.md', '02_execution_checklist.md']) {
    const p = path.join(effectiveDocsDir, docName);
    const exists = fs.existsSync(p) && fs.readFileSync(p, 'utf8').trim().length >= 80;
    docGate.files[docName] = { path: p, ok: exists };
    if (!exists) {
      errors.push({
        gate: 'strategy_docs',
        rule: 'tap.gate.missing-strategy-doc',
        message: `缺少或内容过短的策略/执行清单文档：${docName}（请先按 taptap-growth-brain 落盘诊断与人工门禁清单）`,
      });
    }
  }
}

// 2. Run preflight-check.mjs
const preflightArgs = [path.join(__dirname, 'preflight-check.mjs'), '--dir', root, '--form', form, '--json'];
if (hasIsbn) preflightArgs.push('--has-isbn');
const preflightRun = spawnSync(process.execPath, preflightArgs, { encoding: 'utf8' });
let preflightResult = { ok: false, issues: [] };
try {
  preflightResult = JSON.parse(preflightRun.stdout || '{}');
} catch {
  errors.push({ gate: 'preflight', rule: 'tap.preflight.parse-failed', message: preflightRun.stderr || 'Preflight failed' });
}
if (!preflightResult.ok) {
  for (const iss of preflightResult.issues || []) {
    if (iss.level === 'error') errors.push({ gate: 'preflight', ...iss });
    else warnings.push({ gate: 'preflight', ...iss });
  }
} else {
  for (const iss of preflightResult.issues || []) {
    if (iss.level === 'warn') warnings.push({ gate: 'preflight', ...iss });
  }
}

// 3. Run smoke-verify.mjs
const smokeRun = spawnSync(
  process.execPath,
  [path.join(__dirname, 'smoke-verify.mjs'), '--dir', root, '--form', preflightResult.form || form, '--json'],
  { encoding: 'utf8' },
);
let smokeResult = { ok: false, checks: [] };
try {
  smokeResult = JSON.parse(smokeRun.stdout || '{}');
} catch {
  errors.push({ gate: 'smoke', rule: 'tap.smoke.parse-failed', message: smokeRun.stderr || 'Smoke check failed' });
}
if (!smokeResult.ok) {
  for (const c of smokeResult.checks || []) {
    if (!c.passed) errors.push({ gate: 'smoke', rule: c.name, message: c.detail });
  }
}

// 4. Consume game-creative-studio delivery.json (bidirectional handoff)
const creativeHandoff = {
  provided: Boolean(creativeDeliveryPath),
  source: creativeDeliveryPath ? path.resolve(creativeDeliveryPath) : null,
  mapped_slots: [],
  missing_slots: [],
  upload_plan_path: null,
  creative_request_path: null,
};

const REQUIRED_STORE_SLOTS = [
  { slot: 'icon', minW: 512, minH: 512, ratio: 1.0, ratioTol: 0.03, maxMB: 4, desc: 'TapTap 1:1 直角图标 >=512x512' },
  { slot: 'banner_4', minW: 1920, minH: 1080, ratio: 16 / 9, ratioTol: 0.04, maxMB: 4, desc: 'TapTap 16:9 横版宣传图 >=1920x1080 <=4MB' },
];

if (creativeDeliveryPath) {
  const absDelivery = path.resolve(creativeDeliveryPath);
  if (!fs.existsSync(absDelivery)) {
    errors.push({ gate: 'creative_handoff', rule: 'tap.creative.missing-file', message: `未找到 delivery.json：${absDelivery}` });
  } else {
    const delivery = JSON.parse(fs.readFileSync(absDelivery, 'utf8'));
    const tapAssets = delivery?.channels?.taptap || [];
    const seenVideoHashes = new Map();
    const presentSlots = new Set();

    for (const item of tapAssets) {
      const assetPath = path.isAbsolute(item.path || '')
        ? item.path
        : path.resolve(path.dirname(absDelivery), item.rel_path || item.path || '');
      const slot = item.slot || 'unknown';
      presentSlots.add(slot);

      if (!fs.existsSync(assetPath)) {
        errors.push({
          gate: 'creative_handoff',
          rule: 'tap.creative.asset-missing',
          message: `delivery.json 中的 TapTap 物料缺失：${slot} -> ${assetPath}`,
        });
        continue;
      }

      if (item.type === 'image') {
        const img = inspectImage(assetPath);
        if (!img.ok) {
          errors.push({
            gate: 'creative_handoff',
            rule: 'tap.creative.invalid-image',
            message: `图片解析失败（${slot}）：${img.error}`,
          });
          continue;
        }
        const spec = REQUIRED_STORE_SLOTS.find((s) => s.slot === slot);
        if (spec) {
          if (img.width < spec.minW || img.height < spec.minH) {
            errors.push({
              gate: 'creative_handoff',
              rule: 'tap.creative.resolution-too-low',
              message: `${slot} 分辨率 ${img.width}x${img.height} 低于 TapTap 要求 >=${spec.minW}x${spec.minH}`,
            });
          }
          if (Math.abs(img.aspectRatio - spec.ratio) > spec.ratioTol) {
            errors.push({
              gate: 'creative_handoff',
              rule: 'tap.creative.aspect-mismatch',
              message: `${slot} 宽高比 ${img.aspectRatio} 不符合要求 ${spec.ratio.toFixed(2)}`,
            });
          }
          if (img.sizeMB > spec.maxMB) {
            errors.push({
              gate: 'creative_handoff',
              rule: 'tap.creative.image-over-4mb',
              message: `${slot} 体积 ${img.sizeMB}MB 超过 TapTap 4MB 红线`,
            });
          }
        }
        if (slot === 'cover_vertical' && (img.width < 600 || img.height < 900 || Math.abs(img.aspectRatio - 2 / 3) > 0.04)) {
          errors.push({
            gate: 'creative_handoff',
            rule: 'tap.creative.cover-vertical-invalid',
            message: `PC 竖版封面 cover_vertical (${img.width}x${img.height}) 不符合 >=600x900 (2:3) 规范`,
          });
        }
        creativeHandoff.mapped_slots.push({
          slot,
          type: 'image',
          path: assetPath,
          width: img.width,
          height: img.height,
          format: img.format,
          size_mb: img.sizeMB,
          cli_command_preview: `taptap-cli upload "<relative-path-in-cwd>" # slot=${slot}`,
        });
      } else if (item.type === 'video') {
        const hash = sha256File(assetPath);
        const scene = slot.includes('gameplay') ? 'gameplay_demo_video' : 'trailer';
        if (seenVideoHashes.has(hash) && seenVideoHashes.get(hash) !== scene) {
          errors.push({
            gate: 'creative_handoff',
            rule: 'tap.creative.duplicate-trailer-gameplay-video',
            message: `TapTap 严禁 trailer 与 gameplay_demo_video 复用同一视频文件（SHA-256 冲突：${slot}）`,
          });
        }
        seenVideoHashes.set(hash, scene);
        creativeHandoff.mapped_slots.push({
          slot,
          type: 'video',
          scene,
          path: assetPath,
          sha256: hash.slice(0, 16),
          cli_command_preview: `taptap-cli upload-video "<relative-path-in-cwd>" --scene ${scene}`,
        });
      } else {
        creativeHandoff.mapped_slots.push({ slot, type: item.type || 'copy', path: assetPath });
      }
    }

    for (const req of REQUIRED_STORE_SLOTS) {
      if (!presentSlots.has(req.slot)) {
        creativeHandoff.missing_slots.push(req);
      }
    }
    const screenshotCount = tapAssets.filter((a) => (a.slot || '').startsWith('screenshot')).length;
    if (screenshotCount < 3) {
      creativeHandoff.missing_slots.push({
        slot: 'screenshots',
        desc: `TapTap 商店需 3–10 张清晰实机截图（当前 ${screenshotCount} 张）`,
      });
    }

    const uploadPlanPath = path.join(effectiveOutDir, 'taptap-upload-plan.json');
    fs.writeFileSync(
      uploadPlanPath,
      JSON.stringify(
        {
          schema_version: '4.0.0',
          dry_run_only: true,
          note: 'Copy target media into CWD/.taptap/ before running taptap-cli upload; never auto-submit without human confirmation.',
          mapped_slots: creativeHandoff.mapped_slots,
        },
        null,
        2,
      ),
      'utf8',
    );
    creativeHandoff.upload_plan_path = uploadPlanPath;

    if (creativeHandoff.missing_slots.length > 0) {
      const reqPath = path.join(effectiveOutDir, 'creative-request.json');
      fs.writeFileSync(
        reqPath,
        JSON.stringify(
          {
            schema_version: '3.0.0',
            target_plugin: 'game-creative-studio',
            channel: 'taptap',
            game_name: delivery.game_name || path.basename(root),
            missing_slots: creativeHandoff.missing_slots,
            hard_rules: [
              'icon >=512x512 1:1 直角方图，禁透明底与自裁圆角',
              'banner_4 >=1920x1080 16:9 <=4MB 纯净主视觉，禁 HUD 残留与拼贴触发 PREAUDIT',
              'screenshots 3-10 张清晰真实实机',
              'trailer 与 gameplay_demo_video 严禁复用同一视频文件',
            ],
          },
          null,
          2,
        ),
        'utf8',
      );
      creativeHandoff.creative_request_path = reqPath;
      warnings.push({
        gate: 'creative_handoff',
        rule: 'tap.creative.missing-optional-or-store-slots',
        message: `已生成反向补齐工单 creative-request.json（缺 ${creativeHandoff.missing_slots.map((s) => s.slot).join(', ')}）`,
      });
    }
  }
}

// 5. Write channel-delivery.json, DELIVERY_REPORT.md & HUMAN_APPROVAL_GATE.md
const passed = errors.length === 0;
const deliveryObj = {
  schema_version: '4.0.0',
  channel: 'taptap',
  generated_at: new Date().toISOString(),
  project_root: root,
  form: preflightResult.form || form,
  has_isbn: hasIsbn,
  passed_all_gates: passed,
  summary: { errors: errors.length, warnings: warnings.length },
  gates: {
    strategy_docs: docGate,
    preflight: { ok: preflightResult.ok, summary: preflightResult.summary },
    smoke: { ok: smokeResult.ok, passed: smokeResult.passed, failed: smokeResult.failed },
    creative_handoff: creativeHandoff,
  },
  errors,
  warnings,
};

const deliveryJsonPath = path.join(effectiveOutDir, 'channel-delivery.json');
fs.writeFileSync(deliveryJsonPath, JSON.stringify(deliveryObj, null, 2), 'utf8');

const gateMd = `# TapTap 不可逆写操作人工拍板门禁单

> 在以下任意动作执行前，必须由人工明确确认厂商（\`developerId\`）、游戏（\`appId\`）与影响范围：

- [ ] 1. 确认 \`taptap-cli auth status --json\` 当前账号与目标 \`developerId\` / \`appId\` 无误
- [ ] 2. 确认所有素材写入与包体绑定已先执行 \`--dry-run\` 预演并复核 \`expected\` 字段
- [ ] 3. 确认正式 \`submit-review\` 提审版本包号、更新日志与资质（软著/ICP/版号/适龄）
- [ ] 4. 若涉及官方消息 Push、批量投诉评价、撤回在审包、下线旧公告/置顶：已单独二次确认
- [ ] 5. 若涉及 TapAD 充值/建计划/改出价、REP 兑换、激励分成或提现结算：已由人工在控制台确认
`;
fs.writeFileSync(path.join(effectiveOutDir, 'HUMAN_APPROVAL_GATE.md'), gateMd, 'utf8');

const reportMd = `# TapTap 发版与验收报告（v4.0）

- **状态**：${passed ? '✅ PASS（全部硬闸门通过）' : '❌ FAIL（存在阻断项）'}
- **项目形态**：\`${deliveryObj.form}\` | **版号模式**：\`${hasIsbn ? '有版号（可 IAP）' : '无版号（仅 IAA/免费）'}\`
- **统计**：Errors = ${errors.length} | Warnings = ${warnings.length}
- **宣发工坊联动**：${creativeHandoff.provided ? `已接入（匹配 ${creativeHandoff.mapped_slots.length} 项物料）` : '未传入 `--creative-delivery`'}
${creativeHandoff.creative_request_path ? `- **反向补图工单**：\`${creativeHandoff.creative_request_path}\`` : ''}

## 阻断错误（Errors）
${errors.length === 0 ? '- 无' : errors.map((e) => `- **[${e.gate}/${e.rule}]** ${e.message}`).join('\n')}

## 提醒项（Warnings）
${warnings.length === 0 ? '- 无' : warnings.map((w) => `- **[${w.gate}/${w.rule}]** ${w.message}`).join('\n')}
`;
fs.writeFileSync(path.join(effectiveOutDir, 'DELIVERY_REPORT.md'), reportMd, 'utf8');

if (wantJson) {
  console.log(JSON.stringify(deliveryObj, null, 2));
} else {
  console.log(`=== TapTap Verify & Package v4.0: ${passed ? 'PASS' : 'FAIL'} ===`);
  console.log(`Report: ${path.join(effectiveOutDir, 'DELIVERY_REPORT.md')}`);
  console.log(`Errors: ${errors.length} | Warnings: ${warnings.length}`);
}

process.exit(passed ? 0 : 1);
