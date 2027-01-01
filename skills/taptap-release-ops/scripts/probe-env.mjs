#!/usr/bin/env node
/**
 * TapTap 全生态开发环境与工具链一键探测器（零依赖 Node.js 18+）
 * 用法：node probe-env.mjs [--json]
 * 红线：绝不打印任何 Token、ClientToken、ServerSecret 或凭证原文。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { redactSecrets } from './lib/common.mjs';

const wantJson = process.argv.includes('--json');

function runSafe(cmd, args, timeoutMs = 8000) {
  try {
    const res = spawnSync(cmd, args, {
      encoding: 'utf8',
      timeout: timeoutMs,
      shell: process.platform === 'win32',
    });
    return {
      ok: res.status === 0,
      status: res.status,
      stdout: redactSecrets((res.stdout || '').trim()),
      stderr: redactSecrets((res.stderr || '').trim()),
    };
  } catch (err) {
    return { ok: false, status: -1, stdout: '', stderr: redactSecrets(err.message) };
  }
}

const nodeVer = process.version;
const npmCheck = runSafe('npm', ['--version']);
const taptapVer = runSafe('taptap-cli', ['--version']);
const taptapAuth = taptapVer.ok ? runSafe('taptap-cli', ['auth', 'status', '--json']) : { ok: false };
const taptapSkills = taptapVer.ok ? runSafe('taptap-cli', ['skills', 'status', '--json']) : { ok: false };
const luaCheck = runSafe('lua', ['-v']);
const pyCheck = runSafe(process.platform === 'win32' ? 'python' : 'python3', ['--version']);

let authLoggedIn = false;
let authSummary = 'not_checked';
if (taptapAuth.ok && taptapAuth.stdout) {
  try {
    const parsed = JSON.parse(taptapAuth.stdout);
    const data = parsed.data || parsed;
    authLoggedIn = Boolean(data.loggedIn ?? data.authenticated ?? data.isLogin ?? parsed.ok);
    authSummary = authLoggedIn ? 'authenticated' : 'not_logged_in';
  } catch {
    authLoggedIn = /logged|authenticated|true/i.test(taptapAuth.stdout);
    authSummary = authLoggedIn ? 'authenticated_text' : 'unknown';
  }
}

let skillsCount = null;
if (taptapSkills.ok && taptapSkills.stdout) {
  try {
    const parsed = JSON.parse(taptapSkills.stdout);
    const list = parsed.data?.skills || parsed.skills || [];
    if (Array.isArray(list)) skillsCount = list.length;
  } catch {
    // ignore parse failure
  }
}

const home = os.homedir();
const creativePluginPaths = [
  path.join(home, '.gemini', 'config', 'plugins', 'game-creative-studio', 'plugin.json'),
  path.join(home, '.claude', 'skills', 'creative-director-brain', 'SKILL.md'),
];
const creativeStudioInstalled = creativePluginPaths.some((p) => fs.existsSync(p));

const repairs = [];
if (!taptapVer.ok) {
  repairs.push('npm i -g @taptap/cli --registry=https://registry.npmmirror.com/');
}
if (taptapVer.ok && !authLoggedIn) {
  repairs.push('taptap-cli auth login --no-wait --json');
}
if (!creativeStudioInstalled) {
  repairs.push('Optional: install game-creative-studio-agent-plugin for delivery.json store/PV automation');
}

const report = {
  schema_version: '4.0.0',
  platform: process.platform,
  arch: process.arch,
  node: nodeVer,
  npm: npmCheck.ok ? npmCheck.stdout : null,
  python: pyCheck.ok ? (pyCheck.stdout || pyCheck.stderr) : null,
  lua: luaCheck.ok ? (luaCheck.stdout || luaCheck.stderr) : null,
  taptap_cli: {
    installed: taptapVer.ok,
    version: taptapVer.ok ? taptapVer.stdout.split(/\r?\n/)[0] : null,
    auth_status: authSummary,
    logged_in: authLoggedIn,
    official_skills_count: skillsCount,
  },
  integrations: {
    game_creative_studio_installed: creativeStudioInstalled,
  },
  recommended_actions: repairs,
};

if (wantJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log('=== TapTap Environment Probe (v4.0) ===');
  console.log(`OS: ${report.platform} (${report.arch}) | Node: ${report.node} | npm: ${report.npm || 'missing'}`);
  console.log(`taptap-cli: ${report.taptap_cli.installed ? report.taptap_cli.version : 'NOT INSTALLED'} | auth: ${report.taptap_cli.auth_status}`);
  console.log(`Lua: ${report.lua || 'not installed (optional, only for Maker local selftest)'}`);
  console.log(`game-creative-studio plugin: ${creativeStudioInstalled ? 'INSTALLED (delivery.json ready)' : 'not detected'}`);
  if (repairs.length) {
    console.log('\nRecommended setup commands:');
    for (const r of repairs) console.log(`  - ${r}`);
  }
}
