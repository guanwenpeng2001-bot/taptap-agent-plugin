# TapTap 多引擎接入与性能优化实操协议（v4.0）

针对 TapTap 五大形态，提供可逐项核验的接入与性能基线，严禁跨体系混写 API。

## 1. H5 游戏（静态网页 / 离线试玩包 `taptap-trial`）
- **路径与打包**：根目录下必须有 `index.html`，所有资源使用 `./` 相对路径；严禁依赖服务端 SPA History 回退，使用 Hash 路由。
- **首屏与弱网**：首屏核心 JS + 首帧贴图压缩控制，启用音频用户手势解锁与 `visibilitychange` 静音/恢复。
- **平台能力推荐**：首次发版前优先询问开发者是否接入云存档、排行榜、成就（使用 `scaffold-adapter.mjs --form h5` 生成首读锁与 3 秒节流封装）。

## 2. TapTap 小游戏（`mini_app`）
- **运行时边界**：仅调用 TapTap 小游戏 `tap.*` 运行时，严禁混写 `wx.*`、`tt.*`、`ks.*`、`bl.*`、`dy.*`。
- **分包与首包**：首屏仅加载主包必需逻辑与启动图，大音效/高关卡资源拆入 `subpackages` 或合规 CDN。
- **广告与存档**：使用 `scaffold-adapter.mjs --form mini_app` 生成单例防吞奖激励视频与首读锁存档，并通过 `smoke-verify.mjs` 实测。

## 3. TapTap Maker（UrhoX / Lua）
- **数据闭环**：遵循 `taptap-maker-player-data` 规范，使用 `clientCloud` / `serverCloud`、`GetUserNickname`、`ShowRewardVideoAd`；必须保证先 Load 再 Save、弱网容错、广告完成态校验。
- **自测**：本地维护 `selftest.lua` 并运行 `smoke-verify.mjs --form maker` 验证契约。

## 4. 原生客户端（Unity / UE5 / Android APK / iOS / PC Windows）
- **SDK 版本**：统一对接 **TapSDK v4**（禁止新项目引入 `TDSGlobal`/`TapBootstrap` 等 v2/v3 旧命名空间），动态契约以 `developer.taptap.cn/docs/llms.txt` 为准。
- **敏感凭证**：`ClientToken` / `ServerSecret` 绝不写死在客户端源码或公开仓库，走 CI 构建注入或服务端签发。
- **PC 分发与 TapPlay**：支持键鼠与手柄映射、16:9 / 窗口化清晰缩放，同时在商店资料补齐 `windows-exclusive.cover_vertical`（2:3 竖封）。
