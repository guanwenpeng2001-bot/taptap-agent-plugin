# TapTap 全平台生态地图

基于 TapTap 各端实际页面结构与官方文档梳理，帮助快速定位业务所属端口、URL 与自动化手段。

## 1. 六大核心端总览

| 平台/端口 | 入口 URL | 核心面向 | 主要模块与能力 |
|---|---|---|---|
| **用户端（主站）** | `https://www.taptap.cn/` | 玩家 / 发行查看前台效果 | 首页信息流（为你推荐 / TapTap 制造 / 新版本 / 编辑推荐）、20+ 排行榜（`/top/download`）、今日游戏（`/app-calendar`）、云游戏（`/web-cloud-game`）、PC 游戏（`/pc`）、社区（`/forum`）、活动中心（`/gifts`：签到/礼包码/图集/抽奖）、个人主页、**TapSight AI 问答**（`https://sight.taptap.cn/`） |
| **创作者中心** | `https://www.taptap.cn/creator` | UGC / PUGC 创作者 & 官方内容运营 | 发布编辑器（`/creator/edit`：视频/长帖图文、最多 18 张头图、同步至最多 2 个论坛、合集、AI 合成声明、定时发布、草稿）、稿件管理（`/creator/works`：全部投稿/活动投稿）、数据中心（`/creator/analytics`）、收益管理（`/creator/revenue`：流量收益/活动收益、支付宝月结）、活动广场、规则说明 |
| **TapTap 制造（Maker）** | `https://maker.taptap.cn/` 与 `https://www.taptap.cn/tap-maker` | AI 原生游戏创作者 / 玩家 | **UrhoX AI Native 引擎**、自然语言对话生游、预置 Demo 二次创作、Benchmark 榜单、本地开发（**Maker CLI & MCP**）、作品展示与手机/PC 即玩信息流 |
| **开发者中心（官网 + 控制台）** | `https://developer.taptap.cn/` 与 `/console` | 游戏研发、发行与运营团队 | 5 大发布形态（手机游戏 / PC 游戏 / Maker 游戏 / H5 游戏 / 小游戏）、文档中心（`/docs/`）、TapTap CLI（`/v3/cli/`）、厂商与单游戏全生命周期控制台 |
| **商业化与增长子平台** | 见下表 | 买量、换量、内容营销与数据 | TapAd、REP 资源置换、塔噗内容营销、TapDB、聚光灯计划、Dirichlet SSP |

## 2. 开发者中心控制台完整结构（`developer.taptap.cn/v3/<vendor_id>/`）

### 厂商层级（`/v3/<vendor_id>/all-app`）
- **顶部工具栏**：厂商切换、`TapTap CLI`、文档、开发者论坛（`www.taptap.cn/forum/g28`）、工单（`/v3/tickets`）、消息中心、用户中心。
- **侧边栏**：
  - `游戏管理`：数据总览、添加游戏
  - `厂商管理`：厂商设置、权限管理
  - `运营`：平台活动、官方号、制作人员认证
  - `财务`：财务主体配置、财务对账
  - `违规记录`：违规记录、信用等级

### 单游戏层级（`/v3/<vendor_id>/app/<app_id>`，1 工作台 + 7 大分类）
1. **工作台**：评分与平台、版本与资料完成度、包体与测试、核心数据表现（曝光/新增/活跃/来源/转化/榜单/留存）、AI 智能分析、玩家洞察与评价。
2. **版本管理**：`版本发布`（编辑页直达 `/v3/<vendor_id>/app/<app_id>/store/update`）、`游戏标签`、`版本记录`、`游戏故障处理`。
3. **数据 & 表现**：`数据表现`、`评分评价`、`数据分析TapDB`（内嵌 `tapdb.com`）、`新版本运营`。
4. **库管理**：`游戏测试`、`游戏包体`、`资质认证`、`游戏素材`。
5. **支付 & 变现**：`广告变现`、`激励计划`（移动端与 PC 另含 `游戏内购 TapTap IAP`、`买断与 DLC`）。
6. **互动运营**：`预约里程碑`、`活动`、`礼包码`、`签到系统`、`活动或公告`、`图集管理`、`调查问卷`、`游戏攻略`、`社区管理`、`官方消息推送`。
7. **游戏服务**：`应用配置`、`TapTap 登录`、`启动校验`、`合规认证`、`正版验证`、`云存档`、`多人联机`、`TapTap 好友`、`成就`、`排行榜`、`内嵌动态`、`游戏角色查询`、`礼包`、`TapLink直达礼包`、`APK 加固`。
8. **设置**：`权限配置`、`分享设置`。

## 3. 关联外部增长与生态子平台

| 子平台 | URL | 核心用途 |
|---|---|---|
| **TapAd 推广投放** | `https://biz.taptap.cn/` | TapTap 站内效果广告投放（CPA 按转化计费、精准定向、智能优化） |
| **TapTap REP 资源置换** | `https://rep.taptap.cn/` | 上传站外带 TapTap 元素的曝光物料，自动估值置换站内广告包/流量包 |
| **TapTap 塔噗内容营销** | `https://tapu.taptap.cn/` | 连接游戏方与创作者的商业内容合作（PUGC 合作、UGC 征集令、游赏任务） |
| **TapDB 数据分析** | `https://www.tapdb.com/` | 留存、付费、事件埋点与归因分析（已内嵌至单游戏控制台） |
| **聚光灯计划（GameJam）** | `https://spotlight.taptap.cn/` | 官方独立游戏创作赛与扶持活动 |
| **Dirichlet 广告聚合** | `https://ssp.dirichlet.cn/docs/` | 小游戏与移动游戏 IAA 广告变现聚合（从开发者中心广告文档跳转） |
| **TapSight AI** | `https://sight.taptap.cn/` | TapTap 站内 AI 游戏搜索与智能问答 |
