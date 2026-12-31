---
name: taptap-liveops-growth
description: TapTap 游戏上线后的持续维护与站内自然增长运营：精确映射全部 24 项 TapTap CLI 技能，覆盖经营数据与公开榜单、玩家评价回复与投诉、官方消息推送、预约里程碑/版本更新/签到/图集/平台招募活动、CBT/OBT 测试计划、自然流量与限流故障排查、团队成员权限管理。
---

# TapTap 线上维护与站内自然增长运营

面向游戏建档或上线后的日常数据监控、玩家口碑维护、站内活动拉新、测试招募、限流/故障排查与团队治理。默认通过 `@taptap/cli` 实时契约执行；涉及买量投放（TapAD/REP/塔噗）转 `taptap-ads-promotion`，涉及商业化变现（IAA/IAP/买断/创作者中心）转 `taptap-monetization-creator`。

全部 24 项 CLI 技能精确映射见 [CLI 与控制台能力映射表](references/cli-skills-map.md)。

## 通用前置与安全规则

1. **检查工具与身份**：首次调用 CLI 前确认已安装 `taptap-cli` 且登录态有效（`taptap-cli auth status --json`）；如未安装或需升级，按 `taptap-release-ops` 流程处理。
2. **锁定厂商与游戏**：先通过 `taptap-cli overview --json` 核实 `developerId` 和 `appId`。多厂商账号必须列候选让用户确认，严禁默认替用户选主体。
3. **先读随包契约**：每次操作具体业务模块前，用 `taptap-cli skills read <精确技能名>` 和 `taptap-cli schema <服务> <方法>` 核对当前版本参数。Windows PowerShell 传 JSON 统一写工作目录内 UTF-8 无 BOM 文件并用 `--data '@.taptap/payload.json'`。
4. **写前确认与幂等回读**：对外可见或影响玩家的写操作（发官方推送、提交活动审核/报名、批量投诉评价、变更团队成员权限、发放测试资格/激活码）先 `--dry-run`，向用户展示影响范围获确认后再带唯一 `--idempotency-key` 和 `--yes` 执行，写后回读状态。

## 核心运营场景

### 1. 经营数据、公开榜单与自然增长诊断
- **经营指标与公开榜单**：读 CLI 内置 `taptap-dashboard-stats` 技能，查看中国区公开榜单/名次日报、商店快照、下载/PV/曝光/转化/预约/订单/评分/关注/收藏/论坛活跃度。深度漏斗与事件分析引导看控制台内嵌 `数据分析TapDB`（`https://www.tapdb.com/`）。
- **自然流量与限流排查**：若出现曝光骤降或搜不到游戏，对照官方文档 `product/growth/troubleshooting/traffic-limitation/index.md` 检查违规记录、信用分、包体/审核状态与标签匹配；自然流量扶持可结合编辑推荐（`editorschoice`）、今日游戏（`today`）、活动中心、小游戏桌面快捷方式与社交分享。

### 2. 玩家评价管理与投诉申诉
- 读 CLI 内置 `taptap-player-feedback` 技能，按评分/时间/关键词/互动状态查评价、配图与回复，支持点赞、官方回复、逐条核对后批量投诉并回查。
- **合规红线**：回复专业克制、不泄露隐私、不空头承诺；**严禁任何形式的“好评返现/送礼包换五星”激励好评行为**（触犯反刷评红线会扣减开发者信用分并导致限流）。

### 3. 官方消息推送（Push）
- 读 CLI 内置 `taptap-official-message-push` 技能：先查额度与受众 → 预览链接 → 立即或定时发送（支持取消待发任务） → 查看效果。**已发消息无法撤回**，发送前必须用户确认最终文案与目标链接。

### 4. 站内增长活动、平台招募与测试计划
- **平台招募活动**（`taptap-activity`）：查 TapTap 国内平台官方招募活动、办理厂商报名、按游戏投稿/改稿/撤回与查审。
- **预约里程碑**（`taptap-reserve-milestone`）：查询与追加预约奖励档位、上传奖励图、提审或撤审。
- **新版本运营活动**（`taptap-new-version`）：配置新版本预约页、更新说明图文视频、专项礼包补码、排期展示与标记上线（主包切换走 `taptap-release-ops`）。
- **每日签到与集卡**（`taptap-game-sign`）：配置日期、每日奖励与卡面、补库存、CSV 导码、导出实物中奖名单、提审撤审。
- **图集活动**（`taptap-image-gallery`）：配置活动页、查玩家投稿、按名次设奖、补库存、导码与提审撤审。
- **测试计划**（`taptap-test-plan`）：管理小范围邀请测试（CBT）与公开测试（OBT）、招募问卷、发放资格、导入和管理 CBT 激活码（H5 与关卡游戏暂不支持，改用自测二维码）。
- **详情页公告与论坛发帖**：统一归口 `taptap-release-ops`（`taptap-whats-new` 与 `taptap-community-management`）。

### 5. 团队成员权限、线上故障与违规治理
- **成员与权限**：读 CLI 内置 `taptap-member` 技能，导出名册、邀请/移除成员、改备注、创建分配角色、核对单游戏权限、追查权限变更。移除管理员或改核心发布/财务权限前必须二次确认。
- **线上紧急故障与违规申诉**：线上包体/服崩紧急故障引导使用控制台 `版本管理 -> 游戏故障处理`（对照 `product/growth/troubleshooting/gameglitch/index.md`），违规记录与申诉走厂商后台 `违规记录` 或工单系统（`https://developer.taptap.cn/v3/tickets`）。
