#!/usr/bin/env node
/**
 * TapTap Agent Plugin v4.2 自动化正反例回归测试套件（零依赖 Node.js 18+）
 * 用法：node tests/run-tests.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const scriptsDir = path.join(repoRoot, 'skills', 'taptap-release-ops', 'scripts');

function runNode(scriptName, args = []) {
  const full = path.join(scriptsDir, scriptName);
  const res = spawnSync(process.execPath, [full, ...args], { encoding: 'utf8' });
  return { status: res.status, stdout: res.stdout || '', stderr: res.stderr || '' };
}

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function makeTinyPng(filePath, width, height) {
  // Valid minimal PNG header (signature + IHDR) sufficient for binary header inspection
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrLen = Buffer.alloc(4);
  ihdrLen.writeUInt32BE(13, 0);
  const ihdrType = Buffer.from('IHDR', 'ascii');
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // RGB (no alpha)
  const crc = Buffer.alloc(4);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, Buffer.concat([sig, ihdrLen, ihdrType, ihdrData, crc]));
}

const tmpRoot = makeTempDir('taptap-plugin-v4-test-');
let passed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err.message}`);
    process.exitCode = 1;
  }
}

try {
  // 1. probe-env.mjs
  test('probe-env.mjs outputs valid JSON without secret leaks', () => {
    const r = runNode('probe-env.mjs', ['--json']);
    assert.equal(r.status, 0, r.stderr);
    const data = JSON.parse(r.stdout);
    assert.equal(data.schema_version, '4.0.0');
    assert.ok(data.node.startsWith('v'));
    assert.ok(!/gho_|ghp_/.test(r.stdout), 'Must never print raw tokens');
  });

  // 2. scaffold-adapter.mjs for mini_app, h5, maker, unity
  const miniAppDir = path.join(tmpRoot, 'good-miniapp');
  const h5Dir = path.join(tmpRoot, 'good-h5');
  const makerDir = path.join(tmpRoot, 'good-maker');
  const unityDir = path.join(tmpRoot, 'good-unity');

  test('scaffold-adapter.mjs generates all 4 form-factor adapters cleanly', () => {
    for (const [form, dir] of [
      ['mini_app', miniAppDir],
      ['h5', h5Dir],
      ['maker', makerDir],
      ['unity', unityDir],
    ]) {
      const r = runNode('scaffold-adapter.mjs', ['--form', form, '--out', dir]);
      assert.equal(r.status, 0, `${form} scaffold failed: ${r.stderr}`);
      const parsed = JSON.parse(r.stdout);
      assert.equal(parsed.ok, true);
      assert.ok(parsed.files.length >= 1);
    }
    fs.writeFileSync(path.join(h5Dir, 'index.html'), '<!doctype html><script type="module" src="./taptap-h5-adapter.js"></script>');
  });

  // 3. preflight-check.mjs POSITIVE fixtures
  test('preflight-check.mjs PASSES clean mini_app, h5, and maker fixtures', () => {
    for (const [form, dir] of [
      ['mini_app', miniAppDir],
      ['h5', h5Dir],
      ['maker', makerDir],
    ]) {
      const r = runNode('preflight-check.mjs', ['--dir', dir, '--form', form, '--json']);
      assert.equal(r.status, 0, `${form} expected PASS, got: ${r.stdout}`);
      const j = JSON.parse(r.stdout);
      assert.equal(j.summary.errors, 0);
    }
  });

  // 4. preflight-check.mjs NEGATIVE fixtures (must block with exact rule IDs!)
  test('preflight-check.mjs BLOCKS cross-platform wx.*/tt.* API mix-up (while ignoring comments)', () => {
    const badDir = path.join(tmpRoot, 'neg-cross-api');
    fs.mkdirSync(badDir, { recursive: true });
    fs.writeFileSync(path.join(badDir, 'game.json'), '{"deviceOrientation":"portrait"}');
    fs.writeFileSync(
      path.join(badDir, 'game.js'),
      '// wx.login() inside comment should NOT trigger\nwx.login({ success() {} });\n',
    );
    const r = runNode('preflight-check.mjs', ['--dir', badDir, '--form', 'mini_app', '--json']);
    assert.notEqual(r.status, 0, 'Expected failure on wx.login()');
    const j = JSON.parse(r.stdout);
    const rules = j.issues.map((i) => i.rule);
    assert.ok(rules.includes('tap.api.cross-platform-mix'), `Missing rule in ${JSON.stringify(rules)}`);
    assert.equal(j.issues.filter((i) => i.rule === 'tap.api.cross-platform-mix').length, 1, 'Comment line must be ignored');
  });

  test('preflight-check.mjs BLOCKS IAP without --has-isbn and hardcoded secrets', () => {
    const badDir = path.join(tmpRoot, 'neg-iap-secret');
    fs.mkdirSync(badDir, { recursive: true });
    fs.writeFileSync(path.join(badDir, 'index.html'), '<html></html>');
    fs.writeFileSync(
      path.join(badDir, 'pay.js'),
      'const server_secret = "abcdef1234567890secret";\nTapTapIAP.requestPayment({ sku: "gold" });\n',
    );
    const r = runNode('preflight-check.mjs', ['--dir', badDir, '--form', 'h5', '--json']);
    assert.notEqual(r.status, 0);
    const rules = JSON.parse(r.stdout).issues.map((i) => i.rule);
    assert.ok(rules.includes('tap.compliance.iap-without-isbn'));
    assert.ok(rules.includes('tap.security.hardcoded-secret'));
  });

  test('preflight-check.mjs BLOCKS unguarded Maker ShowRewardVideoAd', () => {
    const badMaker = path.join(tmpRoot, 'neg-maker-ad');
    fs.mkdirSync(badMaker, { recursive: true });
    fs.writeFileSync(
      path.join(badMaker, 'bad.lua'),
      'function play()\n  ShowRewardVideoAd("slot1", function() GiveCoins(100) end)\nend\n',
    );
    const r = runNode('preflight-check.mjs', ['--dir', badMaker, '--form', 'maker', '--json']);
    assert.notEqual(r.status, 0);
    const rules = JSON.parse(r.stdout).issues.map((i) => i.rule);
    assert.ok(rules.includes('tap.maker.ad-missing-completion-guard'));
  });

  // 5. smoke-verify.mjs runtime assertions
  test('smoke-verify.mjs PASSES runtime mock harness for mini_app, h5, and maker', () => {
    for (const [form, dir] of [
      ['mini_app', miniAppDir],
      ['h5', h5Dir],
      ['maker', makerDir],
    ]) {
      const r = runNode('smoke-verify.mjs', ['--dir', dir, '--form', form, '--json']);
      assert.equal(r.status, 0, `${form} smoke failed: ${r.stdout} ${r.stderr}`);
      const j = JSON.parse(r.stdout);
      assert.equal(j.ok, true);
      assert.ok(j.passed >= 2, `Expected >=2 assertions for ${form}`);
    }
  });

  // 6. verify-and-package.mjs: strategy doc gate + creative-studio handoff + duplicate video guard
  test('verify-and-package.mjs BLOCKS when strategy docs are missing', () => {
    const out = path.join(tmpRoot, 'out-missing-docs');
    const r = runNode('verify-and-package.mjs', ['--dir', miniAppDir, '--out', out, '--json']);
    assert.notEqual(r.status, 0);
    const j = JSON.parse(r.stdout);
    assert.ok(j.errors.some((e) => e.rule === 'tap.gate.missing-strategy-doc'));
  });

  test('verify-and-package.mjs PASSES with strategy docs + creative delivery.json and emits creative-request.json for missing screenshots', () => {
    const docs = path.join(tmpRoot, 'docs-ok');
    fs.mkdirSync(docs, { recursive: true });
    fs.writeFileSync(
      path.join(docs, '01_channel_diagnosis.md'),
      '# TapTap 诊断与策略裁决\n形态：mini_app；版号状态：无版号纯 IAA（禁止接入任何 IAP 内购）；六大信号（数据/评价/在招活动/政策/热点/本地源码）已实查完成，当前处于首发冷启阶段，优先保障一次过审率、首屏留存与商店转化率。',
    );
    fs.writeFileSync(
      path.join(docs, '02_execution_checklist.md'),
      '# TapTap 执行与人工门禁清单\n1. 完成本地预检与运行态冒烟；2. 对接宣发工坊素材；3. 人工确认 developerId/appId 与 submit-review 提审动作。',
    );

    const mediaDir = path.join(tmpRoot, 'creative-ok');
    const iconPath = path.join(mediaDir, 'icon.png');
    const bannerPath = path.join(mediaDir, 'banner.png');
    const coverPath = path.join(mediaDir, 'cover.png');
    const trailerPath = path.join(mediaDir, 'trailer.mp4');
    makeTinyPng(iconPath, 512, 512);
    makeTinyPng(bannerPath, 1920, 1080);
    makeTinyPng(coverPath, 1200, 1800);
    fs.writeFileSync(trailerPath, Buffer.from('fake-mp4-trailer-bytes-1'));

    const deliveryPath = path.join(mediaDir, 'delivery.json');
    fs.writeFileSync(
      deliveryPath,
      JSON.stringify({
        schema_version: '3.0.0',
        game_name: 'TestGame',
        channels: {
          taptap: [
            { slot: 'icon', type: 'image', path: iconPath },
            { slot: 'banner_4', type: 'image', path: bannerPath },
            { slot: 'cover_vertical', type: 'image', path: coverPath },
            { slot: 'trailer_16x9', type: 'video', path: trailerPath },
          ],
        },
      }),
    );

    const out = path.join(tmpRoot, 'out-pass');
    const r = runNode('verify-and-package.mjs', [
      '--dir',
      miniAppDir,
      '--docs-dir',
      docs,
      '--creative-delivery',
      deliveryPath,
      '--out',
      out,
      '--json',
    ]);
    assert.equal(r.status, 0, r.stdout);
    const j = JSON.parse(r.stdout);
    assert.equal(j.passed_all_gates, true);
    assert.equal(j.gates.creative_handoff.mapped_slots.length, 4);
    assert.ok(fs.existsSync(path.join(out, 'creative-request.json')), 'Expected reverse creative-request.json for missing screenshots');
    assert.ok(fs.existsSync(path.join(out, 'HUMAN_APPROVAL_GATE.md')));
    assert.ok(fs.existsSync(path.join(out, 'taptap-upload-plan.json')));
  });

  test('verify-and-package.mjs BLOCKS duplicate trailer & gameplay_demo_video file reuse', () => {
    const mediaDir = path.join(tmpRoot, 'creative-dup-vid');
    const vidPath = path.join(mediaDir, 'same.mp4');
    fs.mkdirSync(mediaDir, { recursive: true });
    fs.writeFileSync(vidPath, Buffer.from('identical-video-bytes'));
    const deliveryPath = path.join(mediaDir, 'delivery.json');
    fs.writeFileSync(
      deliveryPath,
      JSON.stringify({
        schema_version: '3.0.0',
        channels: {
          taptap: [
            { slot: 'trailer_16x9', type: 'video', path: vidPath },
            { slot: 'gameplay_demo_video', type: 'video', path: vidPath },
          ],
        },
      }),
    );
    const out = path.join(tmpRoot, 'out-dup-vid');
    const r = runNode('verify-and-package.mjs', [
      '--dir',
      miniAppDir,
      '--skip-docs',
      '--creative-delivery',
      deliveryPath,
      '--out',
      out,
      '--json',
    ]);
    assert.notEqual(r.status, 0);
    const j = JSON.parse(r.stdout);
    assert.ok(j.errors.some((e) => e.rule === 'tap.creative.duplicate-trailer-gameplay-video'));
  });

  // 7. Real proof-sample-game delivery.json integration test (when present on host)
  const realDelivery = path.resolve(
    repoRoot,
    '..',
    'game-creative-studio-agent-plugin',
    'examples',
    'proof-sample-game',
    'delivery.json',
  );
  if (fs.existsSync(realDelivery)) {
    test('verify-and-package.mjs validates REAL game-creative-studio proof-sample-game delivery.json', () => {
      const out = path.join(tmpRoot, 'out-real-proof');
      const r = runNode('verify-and-package.mjs', [
        '--dir',
        h5Dir,
        '--skip-docs',
        '--creative-delivery',
        realDelivery,
        '--out',
        out,
        '--json',
      ]);
      assert.equal(r.status, 0, r.stdout);
      const j = JSON.parse(r.stdout);
      assert.equal(j.passed_all_gates, true);
      assert.ok(j.gates.creative_handoff.mapped_slots.length >= 5);
    });
  }

  // 8. proactive-ops-engine.mjs: dual-sided flywheel + decay watchdog + Creative Studio v3.1 intake loop
  test('proactive-ops-engine.mjs generates 7 GM artifacts, detects metric decay vs prev snapshot & passes Creative Studio v3.1 intake', () => {
    const ops1 = path.join(tmpRoot, 'ops-week1');
    const r1 = runNode('proactive-ops-engine.mjs', [
      '--dir',
      h5Dir,
      '--game-name',
      '示例游戏',
      '--role',
      'both',
      '--stage',
      'growth',
      '--date',
      '2027-01-20',
      '--monthly-revenue',
      '50000',
      '--out',
      ops1,
      '--json',
    ]);
    assert.equal(r1.status, 0, r1.stdout + r1.stderr);
    const j1 = JSON.parse(r1.stdout);
    assert.equal(j1.ok, true);
    assert.ok(fs.existsSync(j1.outputs.flywheel_md));
    assert.ok(fs.existsSync(j1.outputs.product_demand_json));
    assert.ok(fs.existsSync(j1.outputs.creative_demand_json));
    assert.ok(fs.existsSync(j1.outputs.creator_incentive_brief));
    assert.ok(fs.existsSync(j1.outputs.revenue_reinvest_json));
    assert.ok(fs.existsSync(j1.outputs.competitor_watch_md));
    assert.ok(fs.existsSync(j1.outputs.patrol_snapshot));

    // Week 2 decay watchdog test (CTR -25%, rating -0.4, creator posts -50%)
    const decayedMetrics = path.join(tmpRoot, 'decayed.json');
    fs.writeFileSync(
      decayedMetrics,
      JSON.stringify({
        rating: 7.7,
        ctr_pct: 3.1,
        cvr_pct: 19.0,
        weekly_impressions: 8000,
        weekly_creator_posts: 2,
        d1_retention_pct: 28.0,
      }),
    );
    const ops2 = path.join(tmpRoot, 'ops-week2');
    const r2 = runNode('proactive-ops-engine.mjs', [
      '--dir',
      h5Dir,
      '--game-name',
      '示例游戏',
      '--role',
      'creator',
      '--prev-snapshot',
      j1.outputs.patrol_snapshot,
      '--metrics',
      decayedMetrics,
      '--out',
      ops2,
      '--json',
    ]);
    assert.equal(r2.status, 0, r2.stdout + r2.stderr);
    const j2 = JSON.parse(r2.stdout);
    assert.ok(j2.decay_alerts_count >= 3, `Expected >=3 decay alerts, got ${j2.decay_alerts_count}`);
    assert.ok(j2.trigger_reasons.includes('ctr_decay_refresh'));
    assert.ok(j2.trigger_reasons.includes('rating_crisis_hotfix'));

    // End-to-end closed-loop verification with game-creative-studio v3.1 intake_channel_demand.py
    const intakeScript = path.resolve(
      repoRoot,
      '..',
      'game-creative-studio-agent-plugin',
      'skills',
      'creative-director-brain',
      'scripts',
      'intake_channel_demand.py',
    );
    if (fs.existsSync(intakeScript)) {
      const intakeOut = path.join(tmpRoot, 'gcs-intake');
      const pyRes = spawnSync(
        process.platform === 'win32' ? 'python' : 'python3',
        [intakeScript, '--demand', j1.outputs.creative_demand_json, '--out', intakeOut, '--json'],
        { encoding: 'utf8' },
      );
      assert.equal(pyRes.status, 0, pyRes.stdout + pyRes.stderr);
      const pj = JSON.parse(pyRes.stdout);
      assert.equal(pj.ok, true);
      assert.ok(pj.queue_count >= 4);
    }
  });

  if (process.exitCode) {
    console.error(`\nTAPTAP v4.2 TESTS FAILED (passed=${passed}).`);
  } else {
    // De-AI craft lint CLI smoke (positive clean doc + negative AI-slop catch)
    {
      const deaiScript = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills/taptap-release-ops/scripts/deai-craft-lint.mjs');
      const deaiTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'deai-test-'));
      try {
        fs.writeFileSync(path.join(deaiTmp, 'clean.md'), '# 版本说明\n本次修复第 3 关存档卡顿，帧率从 42 提升到 59。\n');
        const okRes = spawnSync(process.execPath, [deaiScript, '--dir', deaiTmp, '--strict', '--json'], { encoding: 'utf8' });
        assert.equal(okRes.status, 0, 'deai-craft-lint should pass on clean doc');
        fs.writeFileSync(path.join(deaiTmp, 'slop.md'), '# 说明\n全面赋能玩家体验，打造生态闭环，值得一提的是这不仅是一次升级而且是全方位革新！\n');
        const badRes = spawnSync(process.execPath, [deaiScript, '--dir', deaiTmp, '--strict', '--json'], { encoding: 'utf8' });
        assert.notEqual(badRes.status, 0, 'deai-craft-lint should reject AI-slop doc');
      } finally {
        fs.rmSync(deaiTmp, { recursive: true, force: true });
      }
    }
    console.log(`\nALL ${passed} TAPTAP v4.2 TESTS PASSED.`);
  }
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
