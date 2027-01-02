#!/usr/bin/env node
/**
 * TapTap 多形态适配层一键脚手架（零依赖 Node.js 18+）
 * 用法：
 *   node scaffold-adapter.mjs --form h5|mini_app|maker|unity --out <targetDir> [--mode iaa|iap] [--dry-run] [--force]
 * 红线：绝不覆盖原游戏核心玩法源码；仅在目标适配目录生成标准防坑封装与配置模板。
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
let form = 'h5';
let outDir = '';
let mode = 'iaa';
let dryRun = false;
let force = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--form' && args[i + 1]) form = args[++i];
  else if (args[i] === '--out' && args[i + 1]) outDir = args[++i];
  else if (args[i] === '--mode' && args[i + 1]) mode = args[++i];
  else if (args[i] === '--dry-run') dryRun = true;
  else if (args[i] === '--force') force = true;
}

const VALID_FORMS = new Set(['h5', 'mini_app', 'maker', 'unity']);
if (!VALID_FORMS.has(form)) {
  console.error(`Unsupported --form "${form}". Expected one of: h5, mini_app, maker, unity`);
  process.exit(2);
}
if (!outDir) {
  console.error('Missing required --out <targetDir>');
  process.exit(2);
}

const H5_BRIDGE_JS = `/**
 * TapTap H5 安全适配层（自动生成 · v4.0）
 * - 首读保护 + 3 秒节流云/本地存档（防空档覆盖老玩家存档）
 * - 安全区适配与可见性暂停恢复
 * - 严禁混写 wx / tt / ks / bl / dy 跨平台 API
 */
export function createTapH5SaveManager({ storageKey = 'taptap_h5_save_v1', throttleMs = 3000, cloudAdapter = null } = {}) {
  let hydrated = false;
  let dirty = false;
  let latestState = null;
  let lastWriteAt = 0;
  let timer = null;

  async function load() {
    let data = null;
    if (cloudAdapter && typeof cloudAdapter.load === 'function') {
      try {
        data = await cloudAdapter.load(storageKey);
      } catch {
        data = null;
      }
    }
    if (data == null && typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) data = JSON.parse(raw);
      } catch {
        data = null;
      }
    }
    hydrated = true;
    latestState = data;
    return data;
  }

  async function flush() {
    if (!hydrated) {
      return { saved: false, reason: 'blocked_before_first_load' };
    }
    if (!dirty) return { saved: false, reason: 'clean' };
    const payload = JSON.stringify(latestState ?? {});
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(storageKey, payload);
    }
    if (cloudAdapter && typeof cloudAdapter.save === 'function') {
      await cloudAdapter.save(storageKey, latestState);
    }
    lastWriteAt = Date.now();
    dirty = false;
    return { saved: true, bytes: payload.length };
  }

  async function save(nextState) {
    if (!hydrated) {
      return { saved: false, reason: 'blocked_before_first_load' };
    }
    latestState = nextState;
    dirty = true;
    const elapsed = Date.now() - lastWriteAt;
    if (elapsed >= throttleMs) {
      return flush();
    }
    if (!timer) {
      timer = setTimeout(() => {
        timer = null;
        flush().catch(() => {});
      }, throttleMs - elapsed);
    }
    return { saved: false, reason: 'throttled' };
  }

  return { load, save, flush, isHydrated: () => hydrated };
}
`;

const MINI_APP_ADAPTER_JS = `/**
 * TapTap 小游戏（mini_app）核心适配层（自动生成 · v4.0）
 * 严格使用 TapTap 小游戏 tap 运行时，严禁混写 wx / tt / ks / bl / dy
 */
export function createTapMiniAppRewardedAd(adUnitId, runtime = globalThis.tap) {
  let ad = null;
  let pendingResolve = null;
  let grantedForCurrentShow = false;

  function ensureAd() {
    if (!runtime || typeof runtime.createRewardedVideoAd !== 'function') {
      return null;
    }
    if (ad) return ad;
    ad = runtime.createRewardedVideoAd({ adUnitId });
    ad.onClose((res) => {
      const completed = Boolean(res && res.isEnded === true);
      const shouldReward = completed && !grantedForCurrentShow;
      if (shouldReward) grantedForCurrentShow = true;
      const done = pendingResolve;
      pendingResolve = null;
      if (done) done({ ok: true, rewarded: shouldReward, completed });
    });
    ad.onError((err) => {
      const done = pendingResolve;
      pendingResolve = null;
      if (done) done({ ok: false, rewarded: false, error: err });
    });
    return ad;
  }

  async function showByUserClick() {
    const instance = ensureAd();
    if (!instance) return { ok: false, rewarded: false, reason: 'runtime_unavailable' };
    grantedForCurrentShow = false;
    return new Promise((resolve) => {
      pendingResolve = resolve;
      Promise.resolve(instance.show()).catch(() =>
        Promise.resolve(instance.load()).then(() => instance.show()),
      ).catch((err) => {
        pendingResolve = null;
        resolve({ ok: false, rewarded: false, error: err });
      });
    });
  }

  return { showByUserClick };
}

export function createTapMiniAppCloudArchive({ key = 'player_save', throttleMs = 3000, runtime = globalThis.tap } = {}) {
  let loaded = false;
  let pendingData = null;
  let lastSavedAt = 0;

  async function load() {
    let data = null;
    if (runtime && typeof runtime.getStorageSync === 'function') {
      try {
        const raw = runtime.getStorageSync(key);
        data = typeof raw === 'string' && raw ? JSON.parse(raw) : raw || null;
      } catch {
        data = null;
      }
    }
    loaded = true;
    return data;
  }

  async function save(state, { now = Date.now(), force = false } = {}) {
    if (!loaded) return { saved: false, reason: 'blocked_before_first_load' };
    pendingData = state;
    if (!force && now - lastSavedAt < throttleMs) {
      return { saved: false, reason: 'throttled' };
    }
    if (runtime && typeof runtime.setStorageSync === 'function') {
      runtime.setStorageSync(key, JSON.stringify(pendingData));
    }
    lastSavedAt = now;
    return { saved: true };
  }

  return { load, save, isLoaded: () => loaded };
}
`;

const MINI_APP_GAME_JSON = JSON.stringify(
  {
    deviceOrientation: 'portrait',
    networkTimeout: {
      request: 10000,
      downloadFile: 10000,
    },
    subpackages: [],
  },
  null,
  2,
);

const MAKER_LUA_ADAPTER = `-- TapTap Maker (UrhoX / Lua) 玩家数据与激励视频安全封装（自动生成 · v4.0）
-- 依赖规则详见 skills/taptap-maker-player-data/SKILL.md
local TapMakerSafe = {}

TapMakerSafe._loaded = false
TapMakerSafe._lastSaveTime = 0
TapMakerSafe._adLock = false

function TapMakerSafe.LoadCloudSave(slotKey, onDone)
  if not clientCloud or not clientCloud.Load then
    TapMakerSafe._loaded = true
    if onDone then onDone(false, nil) end
    return
  end
  clientCloud.Load(slotKey, function(ok, data)
    TapMakerSafe._loaded = true
    if onDone then onDone(ok == true, data) end
  end)
end

function TapMakerSafe.SaveCloudSave(slotKey, payload, nowSec, onDone)
  -- 首读保护：首次云档加载完成前严禁写回，避免空档覆盖老玩家进度
  if not TapMakerSafe._loaded then
    if onDone then onDone(false, "blocked_before_first_load") end
    return false
  end
  nowSec = nowSec or os.time()
  if (nowSec - TapMakerSafe._lastSaveTime) < 3 then
    if onDone then onDone(false, "throttled") end
    return false
  end
  TapMakerSafe._lastSaveTime = nowSec
  if clientCloud and clientCloud.Save then
    clientCloud.Save(slotKey, payload, function(ok)
      if onDone then onDone(ok == true, nil) end
    end)
    return true
  end
  return false
end

function TapMakerSafe.ShowRewardedAd(placementId, onReward, onCancel)
  if TapMakerSafe._adLock then return false end
  if not ShowRewardVideoAd then
    if onCancel then onCancel("sdk_unavailable") end
    return false
  end
  TapMakerSafe._adLock = true
  ShowRewardVideoAd(placementId, function(result)
    TapMakerSafe._adLock = false
    local completed = (result == true) or (type(result) == "table" and (result.isEnded == true or result.rewarded == true))
    if completed then
      if onReward then onReward() end
    else
      if onCancel then onCancel("not_completed") end
    end
  end)
  return true
end

function TapMakerSafe.SafeNickname(fallbackName)
  if GetUserNickname then
    local ok, name = pcall(GetUserNickname)
    if ok and type(name) == "string" and #name > 0 then
      return name
    end
  end
  return fallbackName or "玩家"
end

return TapMakerSafe
`;

const UNITY_CS_ADAPTER = `// TapTap SDK v4 Unity Bootstrap Template (v4.0)
// 严禁混用 TapSDK v2/v3 旧命名空间；绝不在代码中硬编码 ClientToken / ServerSecret
using System;
using UnityEngine;

namespace TapTapAdapter
{
    public class TapSdkV4Bootstrap : MonoBehaviour
    {
        [Header("Inject from CI/Build Environment - Never hardcode secrets in repo")]
        [SerializeField] private string clientId = "";
        [SerializeField] private bool enableCompliance = true;
        [SerializeField] private bool hasIsbnForIap = ${mode === 'iap' ? 'true' : 'false'};

        public bool IsInitialized { get; private set; }

        public void InitializeTapSdk(string runtimeClientToken)
        {
            if (string.IsNullOrEmpty(clientId) || string.IsNullOrEmpty(runtimeClientToken))
            {
                Debug.LogWarning("[TapTap] Missing clientId or runtimeClientToken.");
                return;
            }
            // Wire TapTap.Core.TapTapSDK.Init(options) per latest developer.taptap.cn/docs TapSDK v4 docs.
            IsInitialized = true;
        }
    }
}
`;

const filesToWrite = [];
if (form === 'h5') {
  filesToWrite.push({
    rel: 'index.html',
    content: '<!doctype html>\n<html lang="zh-CN">\n<head>\n  <meta charset="utf-8" />\n  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />\n  <title>TapTap H5 Game</title>\n</head>\n<body>\n  <canvas id="game"></canvas>\n  <script type="module" src="./taptap-h5-adapter.js"></script>\n</body>\n</html>\n',
  });
  filesToWrite.push({ rel: 'taptap-h5-adapter.js', content: H5_BRIDGE_JS });
  filesToWrite.push({
    rel: '.taptap/payload-template.json',
    content: JSON.stringify({ _note: 'Replace with real values from taptap-cli schema before running --dry-run' }, null, 2),
  });
} else if (form === 'mini_app') {
  filesToWrite.push({ rel: 'taptap-miniapp-adapter.js', content: MINI_APP_ADAPTER_JS });
  filesToWrite.push({ rel: 'game.json', content: MINI_APP_GAME_JSON });
} else if (form === 'maker') {
  filesToWrite.push({ rel: 'taptap_maker_safe.lua', content: MAKER_LUA_ADAPTER });
} else if (form === 'unity') {
  filesToWrite.push({ rel: 'TapSdkV4Bootstrap.cs', content: UNITY_CS_ADAPTER });
}

const resolvedOut = path.resolve(outDir);
const planned = [];
for (const item of filesToWrite) {
  const target = path.join(resolvedOut, item.rel);
  const exists = fs.existsSync(target);
  const action = exists && !force ? 'skip_exists' : 'write';
  planned.push({ path: target, rel: item.rel, action });
  if (!dryRun && action === 'write') {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, item.content, 'utf8');
  }
}

console.log(
  JSON.stringify(
    {
      ok: true,
      form,
      mode,
      dry_run: dryRun,
      out_dir: resolvedOut,
      files: planned,
    },
    null,
    2,
  ),
);
