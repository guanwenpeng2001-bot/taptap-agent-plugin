---
name: taptap-release-ops
description: 在 TapTap 各类游戏项目（H5、Tap 小游戏、Android APK、PC Windows、TapTap Maker/Spark）中执行游戏创建、资质核查、构建与上传包体、自测二维码、版本提审、商店素材制作与上传、官方论坛发帖、更新公告排期与置顶。支持安装/自动更新 TapTap CLI、官方技能和 Maker MCP。
---

# TapTap 发版、素材与社区公告运营

从用户要求的动作开始，到可核实的交付状态结束。用户说“提审，不用发公告”，收到提审受理响应即回报并结束；说“做一套宣传图”，交付本地成品；说“用已有帖子置顶一周”，直接查该链接对应的公告条目；说“只存草稿”，保存后返回草稿链接即结束。

| 任务 | 按需阅读 |
|---|---|
| 建游、题材风险初筛（`taptap-game-content-review`）、多形态构建/传包、H5 离线试玩包（`taptap-trial`）、测试码、资质体检、绑包与提审 | [版本与审核](references/release.md) |
| 图标、横竖封面、宣传图、实机截图、视频、素材入库或写入商店草稿 | [素材制作与上传](references/materials.md) |
| 与 `game-creative-studio` v3.0 双向交接（消费 `delivery.json` + 反向生成 `creative-request.json`） | [宣发工坊双向交接协议](references/creative-studio-handoff.md) |
| TapTap 过审拒审 Top 20 排雷清单、PREAUDIT 与资质合规红线 | [过审拒审 Top 20 排雷协议](references/review-rejection-top20.md) |
| 写公告、创建帖子草稿、官方发布、详情页公告与置顶 | [社区与公告](references/community.md) |
| CLI 首次安装/登录、自动升级与 Maker MCP 更新异常处理 | [安装与更新处理](references/updates.md) |

## v4.0 本地 5 件套工程工具链（位于本技能 `scripts/` 目录）

发版、接入或素材入库前，优先运行以下零依赖 Node.js 18+ 脚本拿真实证据，禁止口头“看起来没问题”：
- `node scripts/proactive-ops-engine.mjs --dir <dir> --role both --out <opsDir> --json — **主动运营中枢（双向飞轮 / 三方提单 / 竞品盯盘 / 衰退预警与周巡检）**
- `` — 环境、`taptap-cli` 登录态与 `game-creative-studio` 探测（自动脱敏）
- `node scripts/scaffold-adapter.mjs --form h5|mini_app|maker|unity --out <dir>` — 生成防坑适配层模板
- `node scripts/preflight-check.mjs --dir <dir> --form auto [--has-isbn] --json` — 五形态静态红线预检
- `node scripts/smoke-verify.mjs --dir <dir> --json` — 激励视频 `isEnded`/云档首读锁/Maker Lua 契约冒烟验证
- `node scripts/verify-and-package.mjs --dir <dir> --docs-dir <docs> [--creative-delivery <delivery.json>] --out <out>` — 总闸门验收、消费 `delivery.json` 生成 `taptap-upload-plan.json` 与 `creative-request.json`，产出 `HUMAN_APPROVAL_GATE.md`

## 按需检查与更新工具

每个任务首次使用某种工具前检查一次。纯文案、使用已有资料的本地制图等不调用工具的任务跳过。用户指定版本、离线或只查版本时遵守限制。更新工具不授权改游戏、构建、送审或发布。已进入上传、预检或提交的流程先完成或查清结果，避免中途切换版本。

**TapTap CLI 和官方技能。** 商店资料、建游、包体、审核、素材库和社区操作（包括查找厂商或游戏）：
- 若本机尚未安装 `taptap-cli`，按 [安装与更新处理](references/updates.md) 引导安装 `@taptap/cli` 并通过 `taptap-cli auth login --no-wait --json` 完成设备码授权登录。
- 若本机已安装：
  - **Windows**：运行 [Update-TapTapCli.ps1](scripts/Update-TapTapCli.ps1)（从本文件所在目录解析脚本绝对路径，保持游戏工作目录不变）：
    ```powershell
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "<技能目录>\scripts\Update-TapTapCli.ps1"
    ```
  - **macOS / Linux**：直接运行 `taptap-cli update --check --json` 检查最新稳定版，发现新版且支持自动更新时运行 `taptap-cli update --json`，再运行 `taptap-cli skills status --json` 复核内置技能版本。

- 默认通过官方 `update --check --json` 查最新稳定版，发现新版自动执行 `update --json`，复核实际版本、内置技能和全局同步记录。仅查版本加 `-CheckOnly`。按 JSON 的 `cli` 路径调用后续命令。找不到命令时定位已安装的 `@taptap/cli`，将其启动器目录临时加入当前进程 PATH 再试。
- `current` 或 `updated` 后，用同一入口的 `skills read taptap-cli` 和 `skills read <业务技能名>` 读取随包指引（按需用 `skills list` 找入口），并用 `schema <服务> [资源] <操作>` 或 `--help` 核对实时契约。升级后重新做相关预检。
- 非零退出先看 [安装与更新处理](references/updates.md)。仅在发生升级、待重连或更新异常时简报版本和影响，**绝不输出配置、令牌和原始安装日志**。

**Maker MCP。** 仅在源码构建、Maker 测试码、Maker 广告配置核验时使用当前项目的 Maker MCP；操作已有商店包、H5、APK、PC 或小游戏时无需启动 Maker。首次使用前按 [Maker 更新流程](references/updates.md#maker-mcp) 核对版本策略。

## 执行运营任务

1. **锁定厂商与游戏作用域**：平台操作前先运行 `taptap-cli auth status --json` 与 `taptap-cli overview --json`（或结合当前项目绑定信息）核对游戏名、`appId` 和 `developerId`。账号归属多个厂商、存在同名游戏或项目绑定冲突时，必须列出全部候选让用户明确选择，严禁猜测默认主体；后续全部操作锁定此次确认的作用域。
2. **多形态轨道与官方手册对齐**：首次整包发布或跨形态发版（H5 / APK / Windows / Tap 小游戏 / Maker），按 [版本与审核](references/release.md) 对应读取官方 `https://developer.taptap.cn/docs/create/index.md` 及其形态子页。发布 H5 或 Tap 小游戏且源码尚未接入云存档/排行榜/成就时，须在首次打包前主动弹出建议由开发者选择是否接入（不主动推销多人联机/自建服）。
3. **Windows 安全传参、幂等与故障恢复**：
   - 所有上传文件和 JSON 载荷文件**必须位于当前工作目录内**（建议统一放在 `.taptap/`，上传 H5 时会自动排除）。Windows PowerShell 传递复杂 JSON 时，一律写成 UTF-8 无 BOM 文件并加引号传 `--data '@.taptap/payload.json'`。
   - 外部写入遵循 **读后写（带 `expected`）→ `--dry-run` 预演 → 唯一 `--idempotency-key` + `--yes` 执行 → 写后回读**。幂等键仅在重试同一笔状态不明的请求时复用，严禁跨批次或后续版本更新复用旧键。
   - 涉及替换线上内容（撤回在审包、下线旧公告、取消旧置顶）及正式 `submit-review` 前，必须向用户说明影响并确认。超时、断线或返回状态不明时，先按包号、版本、草稿 ID、素材 ID 或公告源链接回读，再决定是否重试。
4. **人工交接规范**：遇到登录授权、主体实名、证件/隐私正文、短信核验或控制台专属页时，停下说明在哪个厂商/哪款游戏做什么，把直达 URL **单独占一行输出**（手动拼接资料编辑页统一用 `https://developer.taptap.cn/v3/<developerId>/app/<appId>/store/update`），用户完成后必用只读 CLI 回读核验。
