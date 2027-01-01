---
name: taptap-dev-docs
description: TapTap 全平台生态地图、最新官方开发者文档实时查询，以及 TapSDK v4（Unity/UE5/Android/iOS/C++）、服务端 API、TapTap 小游戏、H5 游戏接入开发与 CLI/MCP 环境搭建。遇到 TapTap 任何研发接入、能力选型、政策资质或子平台入口问题时使用。
---

# TapTap 开发者文档与集成接入

本技能负责 **研发接入、能力选型、官方文档实时查询、合规政策核对与本地 CLI/MCP 工具初始化**。
- 如果是 **TapTap Maker（UrhoX / Lua）** 内的排行榜、昵称、云存档或激励视频开发，转用 `taptap-maker-player-data`。
- 如果是 **建游、上传包体、自测码、提审、商店素材或社区公告**，转用 `taptap-release-ops`。
- 如果是 **上线后数据、榜单、评价、推送或平台活动维护**，转用 `taptap-liveops-growth`。

| 需求 | 按需阅读 |
|---|---|
| 了解 TapTap 各端（用户/创作者/Maker/开发者控制台/TapAd/REP/塔噗/TapDB）与功能位置 | [全平台生态地图](references/platform-map.md) |
| 查找 TapSDK v4、服务端 API、小游戏、H5、合规与审核政策的精确文档链接 | [官方文档索引与专题路由](references/docs-index.md) |
| H5 / Tap 小游戏 / Maker Lua / Unity·UE5·APK·PC 多引擎接入与性能优化实操基线 | [多引擎接入与性能优化协议](references/engine-and-perf-protocol.md) |

## 实时文档工作流（绝不凭记忆编造接口）

TapTap 官方维护了面向 AI Agent 的最新 Markdown 索引，接入任何能力前必须先拉取对应最新文档：

1. **确认游戏形态与目标版本**：
   - 先识别项目源码形态：`h5`（静态 `index.html` 且无 `tap`/`wx` 小游戏 API）、`mini_app`（含 `game.json` 与小游戏运行时）、`apk` / `iOS` / `windows`（Unity / UE5 / Android / iOS / C++）、或 `Maker`（UrhoX / Lua）。
   - 对客户端 SDK，确认项目使用的是 **TapSDK v4（当前主线）** 还是历史 **v2 / v3**；不要把 v3 写法套进 v4，也不要把 Maker Lua 或微信小游戏 API 套进 TapSDK。
2. **先读索引再读具体页面**：
   - 总索引：`https://developer.taptap.cn/docs/llms.txt`
   - AI 发版与三端接入总手册（中文）：`https://developer.taptap.cn/docs/create/index.md`
   - 按需分流读取专题索引：`sdk/llms.txt`、`api/llms.txt`、`minigame/llms.txt`、`product/llms.txt`、`agents/llms.txt`（详见 [docs-index.md](references/docs-index.md)）。
   - 若用户给了某个 TapTap 文档链接，优先尝试读取同路径的 `index.md`。
3. **核对前置条件与控制台配置**：
   - 接入任何服务前，确认开发者中心「游戏服务 -> 应用配置」中的 `Client ID`、`Client Token`、包名/签名、回调地址或域名白名单是否已配置。
   - 用占位符编写配置示例，严禁把真实 `Client Token`、`App Secret`、私钥或用户 Token 硬编码提交到代码库。

## 关键研发接入规范与红线

- **H5 / Tap 小游戏三大系统优先接入**：在 H5 或 Tap 小游戏发版前，如源码尚未接入 **云存档、排行榜、成就**，应按官方手册 `https://developer.taptap.cn/docs/create/services.md` 主动向开发者提供三项能力的设计建议，待确认后可通过 `taptap-cli` 自动建资源、导 ID 并集成（普通浏览器环境需做好降级）。不要在常规发版链路中主动推销多人联机/自建服（会显著增加审核项）。
- **H5 全屏与安全区红线**：画布全屏无黑条，HUD 与可点控件避开胶囊与手势区；顶部只取一份安全区，**严禁把 `env(safe-area-inset-top)` 与 `menuRect.bottom` 相加**；布局与安全区统一用 **CSS 逻辑像素**，仅 Canvas 缓冲乘 `devicePixelRatio`，严禁混用物理像素与逻辑像素。
- **合规与商业化红线**：
  - 中国大陆无版号游戏不得含内购（IAP）计费；
  - 实名认证与防沉迷、隐私政策弹窗须按合规顺序在收集设备信息或初始化 SDK 前处理；
  - 广告不得空白占位、仿系统通知、无法关闭或退后台弹出；
  - H5 / 小游戏开发可直接使用 `taptap-cli development`（本地预览、真机局域网二维码、静态检查）和 `taptap-cli game-service`（云存档、排行榜、成就、IAP、广告配置、域名白名单）。

## 本地 CLI 与 MCP 环境搭建

1. **`@taptap/cli`（TapTap 全平台核心底座，含小游戏开发与绝大多数控制台操作）**：
   - 先检测是否已安装：`taptap-cli --version`。
   - 未安装时在有 Node.js 环境下安装（优先国内镜像，失败回退官方源，不修改本机 npm 全局源配置）：
     ```powershell
     npm i -g @taptap/cli --registry=https://registry.npmmirror.com/
     # 若失败回退：npm i -g @taptap/cli --registry=https://registry.npmjs.org/
     ```
   - 设备码登录（非阻塞）：运行 `taptap-cli auth login --no-wait --json`，将返回的 `verification_url` 单独一行交由用户在浏览器确认授权，再带上 `device_code` 等参数续接轮询并用 `taptap-cli overview --json` 核验。
   - 实时自查能力：`taptap-cli skills list`、`taptap-cli skills read <name>`、`taptap-cli schema <service> <method>`。
2. **官方 MCP 选型**：
   - **TapTap 小游戏 MCP**：官方已迁移统一至 `@taptap/cli`，直接安装 `@taptap/cli` 即可，无需单独装旧版小游戏 MCP。
   - **Maker CLI 与 MCP（`@taptap/maker`）**：仅开发 TapTap Maker（UrhoX / Lua）项目时需要，参考 `https://developer.taptap.cn/docs/en-us/developer/agents/maker/index.md`。
   - **H5 MCP**：用于 H5 项目快速对接部署与平台服务，参考 `https://developer.taptap.cn/docs/en-us/developer/agents/h5/index.md`。
