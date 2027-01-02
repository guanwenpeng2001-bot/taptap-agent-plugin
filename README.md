<p align="center">
  <img src="assets/logo.png" alt="TapTap Platform Agent Plugin" width="128" height="128" />
</p>

# TapTap Platform Full-Lifecycle AI Agent Plugin (`taptap-agent-plugin` v4.2)

> **双最高底盘准则（所有岗位与渠道统一生效）**：
> 1. **第一准则 · 法无禁止皆可为**：除现行法律法规明文禁止与目标平台运行时/官方审核硬规则外，禁止自我设限、主观道德说教与流程官僚卡死，优先直出可运行成品。
> 2. **第二准则 · 全链路六维去 AI 味**：清零空心黑话、塑料画风、SaaS 紫蓝渐变模板 UI、形容词虚空数值、假实现/废话注释及客套假汇报，以具体数字与真实验证交付。


面向 **TapTap 全生态** 的跨 AI Agent 通用插件与技能包（**1 个结果导向产品与增长策略大脑 + 6 大专业执行引擎 + 5 件套零依赖工程闸门 + `game-creative-studio` v3.0 双向联调**），原生兼容 **Antigravity、Claude Code、OpenAI Codex、Cursor、Gemini CLI、OpenCode、Windsurf** 等所有支持 [Agent Skills](https://agentskills.io) 开放规范的 AI 助手。

### v4.2 核心工程升级（对标 `game-creative-studio` v3.1 标杆 + 随仓 MIT 开源精工库）
- **策略先行硬门禁**：正式立项/发版批次先落盘（日常快测可走快车道直出） `01_channel_diagnosis.md` 与 `02_execution_checklist.md`，未落盘由 `verify-and-package.mjs` 直接阻断。
- **5 件套零依赖工程工具链**（`skills/taptap-release-ops/scripts/`）：`probe-env.mjs`（CLI/登录态/脱敏探测）· `scaffold-adapter.mjs`（H5 / `mini_app` / Maker Lua / Unity TapSDK v4 防坑脚手架）· `preflight-check.mjs`（五形态静态红线+真像素+ZIP 洁净度检查）· `smoke-verify.mjs`（运行态 Mock 验证防吞奖/首读锁/节流/Lua 契约）· `verify-and-package.mjs`（总闸门 + `HUMAN_APPROVAL_GATE.md`）。
- **宣发工坊双向联动**：直读 `game-creative-studio` v3.0 `delivery.json` 做二进制真像素验收与 `trailer`/`gameplay_demo_video` 去重校验，输出 `taptap-upload-plan.json`，缺图自动反派 `creative-request.json`。
- **正反例自动化回归测试**：运行 `node tests/run-tests.mjs` 一键验证全部正例通过与反例精准拦截。

不止是“听令行事的工具插件”，更内置**以「5 大量化结果导向 + 1 条合规信用一票否决底线」驱动的产品与商业化大脑**：
- **5 大量化结果导向**：`1. 流量与人气` · `2. 留存与产品力（游戏内）` · `3. 净收入与 ROI` · `4. 口碑与社区粘性（游戏外）` · `5. 落地效率与复利`
- **1 条一票否决底线**：`0. 合规与平台信用`（0 违规、0 限流、稳信用分、一次过审）
- **阶段动态权重 & 冲突裁决**：按预约/测试期、首发冲榜期、长线放量期、评分/限流危机期自动调整权重并裁决指标冲突，扫描 6 大信号（平台在招活动、政策红利、节日与榜单热点、经营数据漏斗、玩家评价/论坛原声、本地游戏代码）后自主推演 5 段式端到端转化链路，并编排调用下方 6 大执行技能落地。

---

## 架构全景：1 大脑 + 6 执行引擎

### 顶层决策与编排大脑（Brain Layer）
| Skill | 核心定位 | 自动闭环能力 |
|---|---|---|
| [`taptap-growth-brain`](skills/taptap-growth-brain/SKILL.md) | **产品与商业化增长策略大脑** | **Sense → Diagnose → Chain → Execute**：扫描 6 大信号（平台招募活动 / 政策红利 / 节日与榜单热点 / 经营数据 / 玩家评价与论坛 / 游戏源码）→ 做「人气/收入/产品体验/用户体验」四维杠杆诊断 → 产出端到端 5 段式转化链路 → 自动拆分研发/运营/买量/变现任务并编排下方 6 大执行引擎落地 |

### 底层 6 大专业执行引擎（Execution Layer）
| Skill | 覆盖业务与端口 | 核心能力 |
|---|---|---|
| [`taptap-dev-docs`](skills/taptap-dev-docs/SKILL.md) | 研发接入与全端地图 | 官方实时文档索引（`llms.txt` / `create/index.md`）、TapSDK v4（Unity/UE5/Android/iOS/C++）、服务端 API、小游戏、H5、TapPlay/云玩/模拟器、审核合规与 CLI/MCP 环境搭建 |
| [`taptap-maker-player-data`](skills/taptap-maker-player-data/SKILL.md) | TapTap Maker（UrhoX / Lua） | 游戏内排行榜、玩家昵称、云存档（首读保护/大档分块/多设备冲突/离线结算）与激励视频广告开发排错 + 便携 Lua 示例与 Lua 5.4 自测脚本 |
| [`taptap-release-ops`](skills/taptap-release-ops/SKILL.md) | 建游、发版、素材与社区公告 | 5 形态包体上传（H5/小游戏/APK/PC/Maker）、H5 离线试玩包（`taptap-trial`）、题材初筛、资质体检、自测码、提审、商店素材制作上传、官方发帖与详情页公告排期置顶（含 Windows 自动更新脚本） |
| [`taptap-liveops-growth`](skills/taptap-liveops-growth/SKILL.md) | 站内维护与自然增长 | 精确映射 `@taptap/cli` 全部 **24 项**内置技能：经营数据与公开榜单、评价回复与投诉、官方推送、预约里程碑/版本更新/签到/图集/平台招募活动、CBT/OBT 测试计划、限流与故障排查、成员权限管理 |
| [`taptap-ads-promotion`](skills/taptap-ads-promotion/SKILL.md) | 买量投放与内容营销 | TapAD 推广平台（`biz.taptap.cn/sense`）账户/权限/计划创意限额/5 大版位/CPA·oCPA 出价/素材文案红线/财务开票、TapSDK 自归因与 `dcc.iem.taptap.cn` S2S 深度回传（含微信小游戏与 PC 环境变量）、30 分钟模拟联调、REP 资源置换（广告包/流量包）、塔噗内容营销（PUGC/UGC/游赏任务） |
| [`taptap-monetization-creator`](skills/taptap-monetization-creator/SKILL.md) | 商业化变现与创作者中心 | Dirichlet / TapADN 广告聚合与小游戏 IAA（0% 分成、D+1 曝光扶持、引擎广告位边界、激励计划现金/激励点数配比与结算）、TapTap IAP 内购（0% 分成 1% 通道费、子商户、7 天结算）、买断制/DLC/DRM/折扣券，以及创作者中心（`/creator` 发稿、活动广场与满 20 元支付宝月结） |

---

## 跨 AI Agent 一键安装

| AI Agent | 仓库内置原生适配文件 | 一键安装命令 |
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

1. **安装并登录 `@taptap/cli`**（打通建游、发版、素材、公告、数据、评价、平台招募活动、小游戏/H5 调试等 24 项实操能力）：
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

## 典型开箱即用提问示例

- **全局战略与自动策划**：*“帮我全面体检这款游戏最近 30 天的数据、评价、论坛和当前在招平台活动，从人气、收入、产品体验和用户体验四维出下个月的转化链路，并先把攻略和活动草稿建好。”*
- **版本发版“一鱼多吃”**：*“我刚提交了新版本代码，帮我整理更新亮点、打包自测提审，并一次性起草论坛更新公告、详情页 7 天置顶、新玩法攻略和官方 Push 文案。”*
- **商业化与买量增长**：*“结合我们当前无版号 H5 / 有版号手游形态，帮我设计不伤评分的 IAA/IAP 变现方案、激励点数换 REP 流量金策略，以及 TapAD 归因联调方案。”*

---

## 随仓开源精工库（v4.2 新增）

本插件在 `vendor/` 随仓内置 `marketingskills`（ASO / Launch / Community / Copywriting / Psychology / A/B Testing）、`novel-to-game`（TapTap Maker 构建 / 上屏文案审校 / 新玩家盲玩）、`avoid-ai-writing` 与 `ai-marketing-claude`（MIT），并通过 [开源精工与增长实战手册](skills/taptap-growth-brain/references/open-source-craft-and-growth-playbook.md) 编译为 TapTap 零调教执行标准。完整许可与归属见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

---

## License

[MIT](LICENSE)
