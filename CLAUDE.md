# TapTap 平台总控路由与全局红线（v4.0 · 1 大脑 + 6 执行引擎 + 5 件套工程闸门）

当用户提出任何与 TapTap 相关的战略规划、增长诊断、研发接入、发版、素材、社区、数据、活动、评价、买量投放、归因回传、换量、商业化变现、创作者中心或子平台操作需求时，先完成**两步定性 + 策略落盘**，再运行工程工具链与对应技能，严禁跨形态混写代码或越界执行写操作。

## 1. 三段式标准闭环：先定性落盘，再跑工程脚本，后执行外部操作

1. **先判是否需要启动「产品与增长总控大脑」**：
   - 凡开放性/结果导向/发版体检需求 → **优先加载 `taptap-growth-brain`** 及 [策略先行与硬闸门协议](skills/taptap-growth-brain/references/strategy-and-gate-protocol.md)，按 **「5 大量化结果导向 + 1 条合规信用一票否决底线」** 落盘 `01_channel_diagnosis.md` 与 `02_execution_checklist.md`，再编排 6 大执行技能。
2. **辨认项目形态**（从工作区源码、绑定信息或 `preflight-check.mjs --form auto` 确认）：
   - **TapTap Maker（UrhoX / Lua）**：含 `.project/settings.json` / `*.lua` / `clientCloud` / `ShowRewardVideoAd`。
   - **TapTap 小游戏（`mini_app`）**：含 `game.json` 与 `tap.*` 小游戏运行时 API。
   - **H5 游戏（`h5`）**：静态网页目录（根下 `index.html`），无 `tap`/`wx` 小游戏运行时（注意：H5 暂不支持 TapAD 站内买量投放）。
   - **客户端原生/引擎游戏（`apk` / `iOS` / `windows`）**：Unity、UE5、Android、iOS、PC C++（新项目统一 TapSDK v4）。
3. **5 件套零依赖工程工具链（`skills/taptap-release-ops/scripts/`，严禁用口头自检替代脚本）**：
   - `probe-env.mjs`：探测本机 `taptap-cli`、登录态（严禁吐明文 Token）、官方技能与 `game-creative-studio` 联动态；
   - `scaffold-adapter.mjs`：一键生成 H5 / `mini_app` / Maker Lua / Unity TapSDK v4 防坑适配层（不改原核心玩法）；
   - `preflight-check.mjs`：五形态红线预检（跨平台 API 混写、无版号 IAP、硬编码密钥、Maker 激励视频完成态、ZIP 洁净度）；
   - `smoke-verify.mjs`：本地运行态/契约冒烟测试（`isEnded` 防吞奖、首读保护、3 秒节流、Maker Lua 契约）；
   - `verify-and-package.mjs`：总闸门验收 + 消费 `game-creative-studio` v3.0 `delivery.json`（二进制真像素检验 + `trailer`/`gameplay_demo_video` 去重校验 + 缺项自动反派 `creative-request.json`）+ 输出 `channel-delivery.json`、`DELIVERY_REPORT.md` 与 `HUMAN_APPROVAL_GATE.md`。
4. **按执行域路由到 6 大执行技能**：
   - 研发接入 / TapSDK v4 / 多引擎性能协议 → `taptap-dev-docs`
   - Maker（Lua）排行榜、昵称、云存档与激励广告 → `taptap-maker-player-data`
   - 建游、资质、五形态传包、宣发工坊 `delivery.json` 接力、商店素材、发帖公告 → `taptap-release-ops`
   - 24 项 CLI 站内运营与维护（数据/榜单/评价/推送/活动/测试计划/限流/成员） → `taptap-liveops-growth`
   - TapAD 买量、S2S 归因（`dcc.iem.taptap.cn`）、REP 换量、塔噗内容营销 → `taptap-ads-promotion`
   - Dirichlet/TapADN IAA、激励计划、TapTap IAP、买断/DLC/DRM、创作者中心 → `taptap-monetization-creator`

## 2. 全局不可违背的红线

- **严禁跳过策略与工程闸门盲发**：正式发版前必落盘 `01_channel_diagnosis.md` 与 `02_execution_checklist.md` 并通过 `verify-and-package.mjs`（0 ERROR）。
- **严禁跨体系混写 API**：TapTap Maker Lua、TapSDK v4、历史 v2/v3、TapTap 小游戏 `tap.*`、微信 `wx.*`、抖音 `tt.*`、快手 `ks.*`、B站 `bl.*` 彼此独立，严禁混写。
- **素材与视频硬红线**：消费 `game-creative-studio` `delivery.json` 时必做真像素检验（`icon >= 512x512 1:1`、`banner_4 >= 1920x1080 16:9 <= 4MB` 无 HUD 残留、`cover_vertical >= 600x900 2:3`）；`trailer` 与 `gameplay_demo_video` 严禁复用同一视频文件或 `videoId`。
- **动态契约优先，绝不编造不存在的 API**：文档以 `developer.taptap.cn/docs/llms.txt`、`create/index.md`、`tapaddoc.tapapis.cn`、`ssp.dirichlet.cn/docs` 为准；CLI 命令以 `taptap-cli skills read <name>`、`taptap-cli schema` 和 `--help` 为准。
- **严格锁定厂商与游戏作用域**：执行外部平台读写前必核 `developerId` 和 `appId`，多主体/同名游戏必列出候选让用户明确选择。
- **安全写入与人工拍板**：外部写操作遵循读后写（带 `expected`）+ `--dry-run` + 唯一 `--idempotency-key` + 写后回读；登录授权、实名、证件/隐私、正式 `submit-review`、线上内容替换、TapAD 充值建计划改出价开票、激励分成变更、提现结算、官方 Push、批量投诉评价必须先展示 `HUMAN_APPROVAL_GATE.md` 并由用户人工确认。
- **凭证与隐私脱敏**：严禁打印或提交本地 Token、Client Token、ServerSecret、App Secret、真实手机号、完整玩家 UID 或财务税号。
- **Windows PowerShell 传参规范**：复杂 JSON 一律写入当前工作目录内的 UTF-8 无 BOM 文件（如 `.taptap/payload.json`），加引号传入 `--data '@.taptap/payload.json'`。
