# TapTap CLI（24 项内置技能）与控制台能力映射表

以下为 `@taptap/cli`（实测 v2026.12.30）内置的**全部 24 个精确技能名**，执行前可直接运行 `taptap-cli skills read <精确技能名>` 与 `taptap-cli schema <服务> <方法>` 获取实时契约。

## 1. `@taptap/cli` 全部 24 个内置技能精确表

| 精确 CLI 技能名 | 能力摘要 | 归口本插件 Skill |
|---|---|---|
| `taptap-cli` | 查找命令与业务 Skill、判断身份权限、核对写入确认规则、解读 JSON 与排错 | 通用 |
| `taptap-identity` | 登录 TapTap、申请厂商入驻、查账号权限、定位 `developerId` 与 `appId` | 通用 |
| `taptap-development` | 查开发文档/跨端兼容/错误码；H5/小游戏本地预览、截屏、安全区与日志调试、联机诊断、性能优化与构建检查 | `taptap-dev-docs` |
| `taptap-game-service` | 管理游戏内排行榜、成就、分享模板、广告位及小游戏内购商品/简称/支付面板/发货回调/沙盒测试、查云存档与调试反馈 | `taptap-dev-docs` / `taptap-monetization-creator` |
| `taptap-game-content-review` | 依据平台审核规范对计划发行或已有游戏的题材、玩法、关卡、奖励进行内容风险预审 | `taptap-release-ops` |
| `taptap-publish-game` | 新建游戏草稿、创建前风险核查、确认厂商/类型/包体方向并预览创建 | `taptap-release-ops` |
| `taptap-app-edit` | 维护与发布已有游戏：素材规格/资料保存/带包上架/换包/提审撤审/排期/小游戏域名白名单与广告开关/绑 Spark | `taptap-release-ops` |
| `taptap-qualification` | 核对上架资质缺口、版号/备案/隐私/AI/IP 材料、引导敏感页办理、保存非敏感草稿与增量提审 | `taptap-release-ops` |
| `taptap-package-management` | 查包体库/线上包/待处理版本、诊断 APK/Windows/H5/小游戏/Maker 包体、自测二维码与小游戏开发版 | `taptap-release-ops` |
| `taptap-materials` | 盘点物料目录/压缩包，上传图片/视频及 APK/Windows/H5/小游戏包并重试失败项 | `taptap-release-ops` |
| `taptap-asset-library` | 检索或生成图标/宣传图/Windows 素材、整理校验实机截图、收录图文视频并查转码审核状态 | `taptap-release-ops` |
| `taptap-trial` | 制作、验包、本地预览、上传、扫码自测国内 **H5 离线试玩包**，提交/撤回试玩审核与查驳回原因 | `taptap-release-ops` |
| `taptap-community-management` | 按游戏和子版块查论坛帖子与回复、上传配图/视频、建草稿、发帖与回复 | `taptap-release-ops` |
| `taptap-whats-new` | 管理游戏详情页和 PC 库的活动与公告位：排期、置顶排序、上下线、排查失效内容与查看曝光点击 | `taptap-release-ops` |
| `taptap-dashboard-stats` | 查公开榜单/名次日报、商店快照、下载/PV/曝光/转化/预约/订单/评分/关注/收藏/论坛活跃度 | `taptap-liveops-growth` |
| `taptap-player-feedback` | 查评价/配图/回复、点赞、官方回复、逐条核对后批量投诉并回查 | `taptap-liveops-growth` |
| `taptap-official-message-push` | 向关注用户推官方消息：查额度与受众、预览、立即/定时发送、取消待发、查效果（已发不可撤回） | `taptap-liveops-growth` |
| `taptap-activity` | 查国内平台官方招募活动、厂商报名、按游戏投稿/改稿/撤回与查审 | `taptap-liveops-growth` |
| `taptap-reserve-milestone` | 配置预约里程碑奖励档位、上传奖励图、提审或撤审 | `taptap-liveops-growth` |
| `taptap-new-version` | 配置新版本预约页与运营活动、更新说明、专项礼包补码、排期与标记上线 | `taptap-liveops-growth` |
| `taptap-game-sign` | 配置签到活动/每日奖励/集卡、补库存、CSV 导码、导出实物中奖名单、提审撤审 | `taptap-liveops-growth` |
| `taptap-image-gallery` | 配置图集活动页、查玩家投稿、按名次设奖、补库存、导码与提审撤审 | `taptap-liveops-growth` |
| `taptap-test-plan` | 管理 CBT/OBT 测试计划、招募、发放资格、导入和管理 CBT 激活码 | `taptap-liveops-growth` |
| `taptap-member` | 导出成员名册、邀请/移除成员、角色分配、核对单游戏权限与权限变更追查 | `taptap-liveops-growth` |

## 2. 非 CLI 覆盖项的精确归口

- **买量投放与营销（需浏览器/后台 + S2S 归因代码）**：TapAD（`biz.taptap.cn/sense`）、REP 资源置换（`rep.taptap.cn`）、塔噗（`tapu.taptap.cn`） → 详见 `taptap-ads-promotion`。
- **商业化变现与创作者中心**：Dirichlet SSP 广告位创建/电子签结算（`ssp.dirichlet.cn`）、开发者中心激励计划配比与提现、IAP 子商户申请、买断定价与财务对账、创作者中心发稿与月结（`www.taptap.cn/creator`） → 详见 `taptap-monetization-creator`。
- **网页控制台人工办理项**：主体实名认证、短信/人脸核验、版号/软著/ICP 证件原件上传、隐私联系人与自定义正文、商店游戏标签（`版本管理 -> 游戏标签`）、紧急故障处理（`版本管理 -> 游戏故障处理`）、TapDB 深度漏斗分析、工单申诉（`/v3/tickets`）。
