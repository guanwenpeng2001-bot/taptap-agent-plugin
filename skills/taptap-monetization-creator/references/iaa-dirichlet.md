# IAA 广告变现与 Dirichlet / TapADN 聚合指南

官方文档入口：
- TapTap IAA 广告变现：`https://developer.taptap.cn/docs/en-us/product/monetization/ads/iaa-game/index.md`
- Dirichlet 媒体管理平台与文档：`https://ssp.dirichlet.cn/`、`https://ssp.dirichlet.cn/docs/`

## 1. 三种接入模式与主体说明

- **账号与主体**：`ssp.dirichlet.cn` 为独立登录页（支持邮箱或“其他登录方式 -> TapTap”），**复用 TapTap 开发者中心的主体资质认证信息**，不支持主体错配。
- **3 种技术模式**：
  1. **直连 `TapADN SDK`**（Android / iOS / Unity）：接入 TapADN 单源变现。
  2. **`TapADN SDK（聚合）`**（向 Dirichlet BD 申请白名单）：支持 **Bidding + Waterfall**，签署授权托管协议后可在一个后台统一托管 **Dirichlet + 穿山甲（CSJ）+ 优量汇（YLH）** 流量并统一对账结算。
  3. **第三方聚合自定义 ADN**：将 TapADN 广告位配置进 GroMore 等第三方聚合平台（见 `ssp.dirichlet.cn/docs/gromore-custom-adn/`）。

## 2. 按引擎/形态划分的开通路径与广告位边界

| 游戏形态 / 引擎 | 开通与配置入口 | 支持的广告样式 | 代码传参差异 |
|---|---|---|---|
| **TapTap Maker（UrhoX） / H5 / PC（Win & macOS）** | TapTap 开发者中心 `支付 & 变现 -> 广告变现`（或小游戏广告页）自助开通 | **仅支持激励视频**（调用非激励视频返回 `errno=100`） | 代码中**不需要**传 `adUnitId`；可用 `taptap-cli game-service ad-config get` 核对开关 |
| **TapTap 小游戏（Unity / Cocos / Laya / Egret · Android & iOS）** | Dirichlet 平台（`ssp.dirichlet.cn`）建媒体与广告位 | 支持全 4 类：**激励视频、Banner、插屏、原生模板** | 需传入 Dirichlet 创建的 `adUnitId`；可用 `taptap-cli game-service ad-config get` 查配置 |
| **原生客户端手游（Android / iOS / Unity）** | Dirichlet 平台（`ssp.dirichlet.cn`） | 激励视频、开屏、Banner、插屏、信息流（**新建信息流仅支持自渲染**，不再支持新建模板渲染）、可玩广告 | 按 TapADN SDK / 聚合 SDK 接入 |

## 3. 核心收益政策、曝光扶持与开发者激励计划

- **零平台分成**：TapTap 小游戏 / H5 / 开发者中心 IAA 广告变现 **0% 平台分成**（个人与企业开发者均可，现金收益 100% 归开发者，个人按规定代扣代缴个税、企业开票结算）。
- **自带首页曝光扶持**：合规变现流量（走外部第三方聚合竞价的流量除外），每产生 **1 元广告收益约获赠 4–6 次 TapTap 首页推荐曝光**，系统按 `D+1` 自动结算发放。
- **开发者中心 `广告变现` 页结算**（`/operation/ad-monetization`）：每月 **28 日** 更新上月广告收益，发起提现后约 **7 个工作日** 到账（不同文档/后台显示门槛按实际页面为准：实机控制台广告变现页显示最低提现 10 元，官方文档小游戏结算说明标注 100 元，以控制台实际可提现按钮提示为准）。
- **开发者中心 `激励计划`**（`/operation/incentive-plan`）：
  - 签约后可配置当月收益结构（如 `现金 100% · 激励点数 0%` 或按比例分配）。
  - **现金收入**：每月 28 日综合广告与内购表现结算，最低提现金额 **100 元**。
  - **游戏激励点数**：按单游戏独立记录，可兑换为 **REP 流量金** 或 **TapTap 制造积分**。
- **Dirichlet 独立 SSP 结算**：T+1 报表（eCPM、预估收益）；标准流程：`生成结算明细 -> 确认明细 -> 生成结算单 -> 确认结算单 -> 电子签 -> 上传发票 -> 平台审核 -> 完成结算`（**须盖公章或合同专用章，严禁盖财务章**）。

## 4. 测试与审核不可逾越的红线

- **测试规范**：必须通过 Dirichlet `流量管理 -> 测试工具` 配合测试位验证展示、关闭、发奖和无填充降级；**严禁刷正式广告位**。广告位从测试切正式会触发 Dirichlet 审核。
- **体验与审核红线**：
  - **激励视频**：必须由玩家**主动点击**触发，看完完整发放，禁止自动弹出、诱导误点、未看完发奖或看完不发奖；
  - **插屏广告**：仅在自然停顿点（过关/结算）展示，两次间隔 **≥ 2 分钟**，严禁刚启动游戏即弹插屏或打断核心操作；
  - **Banner 广告**：严禁遮挡底部核心操作按钮或贴近安全区诱导误触；
  - **无填充/弱网**：优雅跳过并友好提示，严禁卡死游戏流程；
  - **交互合规**：严禁强跳下载、假关闭按钮、超高灵敏度摇一摇误触及低俗擦边素材（TapTap 不会静默开启自动安装）。
