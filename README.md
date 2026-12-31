<p align="center">
  <img src="assets/logo.png" alt="TapTap Platform Agent Plugin" width="128" height="128" />
</p>

# TapTap Platform Full-Lifecycle AI Agent Plugin (`taptap-agent-plugin`)

面向 **TapTap 全生态** 的跨 AI Agent 通用插件与技能包（v2.0.0），同时兼容 **Antigravity、Claude Code、OpenAI Codex、Cursor、Gemini CLI、OpenCode、Windsurf** 等所有支持 [Agent Skills](https://agentskills.io) 开放规范的 AI 编程与运营助手。

完整覆盖 TapTap 六大端口（用户端 / 创作者中心 / TapTap 制造 Maker / 开发者中心控制台 / TapAD 推广平台 / REP · 塔噗 · Dirichlet · TapDB 增长与变现生态），打通 **研发接入 → 发版与素材公告 → 24 项 CLI 线上维护 → TapAD/REP/塔噗买量营销 → IAA/IAP/买断商业化与创作者中心变现** 全闭环。

---

## 六大核心技能（Skills）

| Skill | 覆盖业务与端口 | 核心能力 |
|---|---|---|
| [`taptap-dev-docs`](skills/taptap-dev-docs/SKILL.md) | 研发接入与全端地图 | 官方实时文档索引（`llms.txt` / `create/index.md`）、TapSDK v4（Unity/UE5/Android/iOS/C++）、服务端 API、小游戏、H5、TapPlay/云玩/模拟器、审核合规与 CLI/MCP 环境搭建 |
| [`taptap-maker-player-data`](skills/taptap-maker-player-data/SKILL.md) | TapTap Maker（UrhoX / Lua） | 游戏内排行榜、玩家昵称、云存档（首读保护/大档分块/多设备冲突/离线结算）与激励视频广告开发排错 + 便携 Lua 示例与 Lua 5.4 自测脚本 |
| [`taptap-release-ops`](skills/taptap-release-ops/SKILL.md) | 建游、发版、素材与社区公告 | 5 形态包体上传（H5/小游戏/APK/PC/Maker）、H5 离线试玩包（`taptap-trial`）、题材初筛、资质体检、自测码、提审、商店素材制作上传、官方发帖与详情页公告排期置顶（含 Windows 自动更新脚本） |
| [`taptap-liveops-growth`](skills/taptap-liveops-growth/SKILL.md) | 站内维护与自然增长 | 精确映射 `@taptap/cli` 全部 **24 项**内置技能：经营数据与公开榜单、评价回复与投诉、官方推送、预约里程碑/版本更新/签到/图集/平台招募活动、CBT/OBT 测试计划、限流与故障排查、成员权限管理 |
| [`taptap-ads-promotion`](skills/taptap-ads-promotion/SKILL.md) | 买量投放与内容营销 | TapAD 推广平台（`biz.taptap.cn/sense`）账户/权限/计划创意限额/5 大版位/CPA·oCPA 出价/素材文案红线/财务开票、TapSDK 自归因与 `dcc.iem.taptap.cn` S2S 深度回传（含微信小游戏与 PC 环境变量）、30 分钟模拟联调、REP 资源置换（广告包/流量包）、塔噗内容营销（PUGC/UGC/游赏任务） |
| [`taptap-monetization-creator`](skills/taptap-monetization-creator/SKILL.md) | 商业化变现与创作者中心 | Dirichlet / TapADN 广告聚合与小游戏 IAA（0% 分成、D+1 曝光扶持、引擎广告位边界、激励计划现金/激励点数配比与结算）、TapTap IAP 内购（0% 分成 1% 通道费、子商户、7 天结算）、买断制/DLC/DRM/折扣券，以及创作者中心（`/creator` 发稿、活动广场与满 20 元支付宝月结） |

---

## 跨 AI Agent 安装方式

本仓库按开放标准组织，内置各主流 Agent 的原生入口文件：

| AI Agent | 仓库内置原生适配文件 | 一键安装方式 |
|---|---|---|
| **Antigravity** | `plugin.json` + `rules/AGENTS.md` + `skills/*` + `assets/logo.png` | Windows: `.\scripts\install.ps1 -Target antigravity`<br>macOS/Linux: `./scripts/install.sh --target antigravity` |
| **Claude Code** | `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` + `CLAUDE.md` + `skills/*` | 作为插件加载本仓库，或运行：<br>`.\scripts\install.ps1 -Target claude` / `./scripts/install.sh --target claude` |
| **OpenAI Codex** | `AGENTS.md` + `skills/*` | `.\scripts\install.ps1 -Target codex` / `./scripts/install.sh --target codex` |
| **Cursor** | `.cursor/rules/taptap.mdc` + `skills/*` | `.\scripts\install.ps1 -Target cursor` / `./scripts/install.sh --target cursor`<br>（可选：将 `.cursor/rules/taptap.mdc` 复制到游戏项目 `.cursor/rules/`） |
| **Gemini CLI / OpenCode** | `AGENTS.md` + `skills/*` | `.\scripts\install.ps1 -Target gemini` 或 `-Target opencode` |
| **全部同时安装** | 全套兼容层 | Windows: `.\scripts\install.ps1 -Target all`<br>macOS/Linux: `./scripts/install.sh --target all` |
| **通用 `skills` CLI** | 标准 `skills/<name>/SKILL.md` | `npx skills add guanwenpeng2001-bot/taptap-agent-plugin` |

---

## 底层命令行与 MCP 准备（按需）

1. **安装并登录 `@taptap/cli`**（打通建游、发版、素材、公告、数据、评价、活动、小游戏/H5 调试等 24 项实操能力）：
   ```bash
   # 安装（中国大陆可加 --registry=https://registry.npmmirror.com/ 加速）
   npm i -g @taptap/cli

   # 设备码授权登录（非阻塞）
   taptap-cli auth login --no-wait --json
   ```
2. **官方 MCP（按项目形态按需选用）**：
   - **TapTap 小游戏 MCP**：官方已合并进 `@taptap/cli`，无需单独安装。
   - **TapTap Maker MCP（`@taptap/maker`）**：仅开发 UrhoX / Lua Maker 游戏时接入。
   - **H5 MCP**：仅 H5 项目需要额外 MCP 工具时按官方文档接入。

---

## 核心安全与风控红线

- **严禁跨体系混写 API**：Maker Lua、TapSDK v4、TapSDK v2/v3、TapTap 小游戏、微信小游戏、Dirichlet SSP 严格隔离。
- **动态契约优先**：文档以官方 `llms.txt` / `create/index.md` / `tapaddoc.tapapis.cn` / `ssp.dirichlet.cn/docs` 为准；CLI 以 `taptap-cli skills read` 与 `schema` 为准，绝不编造不存在的接口（如 TapAD 无公开建计划 Marketing API）。
- **作用域锁与读后写**：外部操作先锁定 `developerId` / `appId`，遵循 `expected` 乐观锁 + `--dry-run` + 唯一 `--idempotency-key` + 写后回读。
- **高风险操作人工拍板**：登录授权、主体实名、证件与隐私正文、正式提审、线上内容替换、TapAD 充值/建计费计划/改出价预算/开票、激励计划改分成比例、提现与电子结算单均需人工确认。
- **凭证与隐私脱敏**：严禁打印或提交 Token、Client Token、ServerSecret、手机号、完整玩家 UID 或云档正文。

---

## License

[MIT](LICENSE)
