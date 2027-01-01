# TapTap 策略先行与硬闸门执行协议（v4.0）

> 对标 `game-creative-studio` v3.0 反偷懒铁律：**接到任何建游、发版、体检、增长或商业化需求，禁止跳过诊断直接写代码或调外部写接口**。必须先落盘两份决策文档，再执行工程脚本与 CLI 干跑验收。

## 1. 强制落盘双文档（`verify-and-package.mjs` 硬门禁）

| 必落盘文件 | 核心内容 | 缺失后果 |
|---|---|---|
| `01_channel_diagnosis.md` | ① 项目形态识别（`h5` / `mini_app` / `maker` / `apk` / `windows`）② 资质与版号边界（无版号纯 IAA/免费 vs 有版号 IAP/买断）③ 6 大信号实查证据（数据/评价/活动/政策/热点/源码）④ 阶段动态权重与冲突裁决 | `verify-and-package.mjs` 直接 `ERROR` 阻断 |
| `02_execution_checklist.md` | ① 5 段式端到端转化链路 ② 本次涉及的代码/素材/配置改动清单 ③ 不可逆外部写操作清单与人工拍板门禁（`submit-review` / Push / TapAD / REP / 批量投诉 / 替换线上公告） | `verify-and-package.mjs` 直接 `ERROR` 阻断 |

## 2. 本地 5 件套工程工具链标准流水线

1. **环境探测**：`node skills/taptap-release-ops/scripts/probe-env.mjs --json` — 确认 `@taptap/cli` 版本、登录态（严禁打印 Token）、内置 24 项技能与 `game-creative-studio` 安装态。
2. **适配层脚手架（不改原核心玩法）**：`node skills/taptap-release-ops/scripts/scaffold-adapter.mjs --form <h5|mini_app|maker|unity> --out <adapterDir>`。
3. **五形态本地红线预检**：`node skills/taptap-release-ops/scripts/preflight-check.mjs --dir <projectDir> --form auto [--has-isbn] --json` — 检查跨体系 API 混写、无版号 IAP、明文密钥、H5 绝对路径、Maker 激励视频完成态守卫与 ZIP 洁净度。
4. **运行态/契约冒烟验证**：`node skills/taptap-release-ops/scripts/smoke-verify.mjs --dir <projectDir> --json` — 实测激励视频提前关闭不发奖、完整播放发奖一次、云存档首读保护与 3 秒节流、Maker Lua 契约。
5. **总闸门验收 + 宣发工坊联动 + 封包**：`node skills/taptap-release-ops/scripts/verify-and-package.mjs --dir <projectDir> --docs-dir <docsDir> --creative-delivery <delivery.json> --out <outDir>` — 校验商店图真像素与视频去重、产出 `taptap-upload-plan.json`、`creative-request.json`（缺项反向派单）、`channel-delivery.json`、`DELIVERY_REPORT.md` 与 `HUMAN_APPROVAL_GATE.md`。

## 3. 人工拍板红线（脚本无法绕过）

凡涉及 `taptap-cli` 正式 `submit-review`、线上内容替换、发送官方 Push、批量投诉评价、TapAD 充值改出价、REP 兑换、分成或提现结算，必须展示 `HUMAN_APPROVAL_GATE.md` 并等待用户明确确认后才可执行。
