# TapTap 平台总控路由与全局红线（v3.1 · 1 大脑 + 6 执行引擎）

当用户提出任何与 TapTap 相关的战略规划、增长诊断、研发接入、发版、素材、社区、数据、活动、评价、买量投放、归因回传、换量、商业化变现、创作者中心或子平台操作需求时，先完成**两步定性**，再加载对应技能，严禁跨形态混写代码或越界执行写操作。

## 1. 两步定性：先辨意图与形态，再选技能

1. **先判是否需要启动「产品与增长总控大脑」**：
   - 若用户提出**开放性/结果导向需求**（如“怎么提升收入和人气”、“帮我体检游戏并安排下阶段改版/活动/攻略”、“最近有哪些平台活动、政策红利或热点可以蹭”、“从 0 到上线赚钱怎么规划”）→ **优先加载 `taptap-growth-brain`**，由大脑基于 **「5 大量化结果导向（流量人气 / 留存产品力 / 净收入与 ROI / 口碑社区 / 落地效率与复利）+ 1 条合规信用一票否决底线」** 与**阶段动态权重**扫描六大信号，裁决冲突并推演端到端转化链路，再自动编排下方 6 大执行技能落地。
2. **辨认项目形态**（从工作区源码、绑定信息或用户描述确认）：
   - **TapTap Maker（UrhoX / Lua）**：含 Maker 工程配置 / `.project/settings.json` / `clientCloud` / `ShowRewardVideoAd`。
   - **TapTap 小游戏（`mini_app`）**：含小游戏打包配置 `game.json` 与 `tap` 小游戏运行时 API。
   - **H5 游戏（`h5`）**：静态网页目录（根下 `index.html`），无 `tap`/`wx` 小游戏运行时（注意：H5 暂不支持 TapAD 站内买量投放）。
   - **客户端原生/引擎游戏（`apk` / `iOS` / `windows`）**：Unity、UE5、Android、iOS、PC C++（区分 TapSDK v4 与历史 v2/v3）。
3. **按执行域路由到 6 大执行技能（可由大脑串联，也可直接加载）**：
   - **查文档 / 接 TapSDK v4 / 接服务端 API / 小游戏与 H5 开发 / TapPlay·云玩 / 政策资质 / 配 CLI 与 MCP** → `taptap-dev-docs`。
   - **Maker（Lua）游戏内排行榜、玩家昵称、云存档、激励视频广告接入与排错** → `taptap-maker-player-data`。
   - **建游、题材初筛、资质核查、构建与上传包体、H5 离线试玩包、自测码、版本提审、商店素材制作上传、官方发帖、详情页公告排期与置顶** → `taptap-release-ops`。
   - **上线后站内运营与维护：经营数据、公开榜单、玩家评价回复/投诉、官方推送、预约/签到/图集/更新/平台招募活动、测试计划、限流与故障排查、团队成员权限** → `taptap-liveops-growth`。
   - **买量投放与站内外营销：TapAD 推广平台（计划/版位/CPA·oCPA/素材红线/报表/开票）、SDK 自归因与 S2S 监测回传（`dcc.iem.taptap.cn`）、30 分钟模拟联调、REP 资源置换、塔噗内容营销** → `taptap-ads-promotion`。
   - **商业化变现与创作者中心：Dirichlet / TapADN 广告聚合与小游戏 IAA、开发者激励计划、TapTap IAP 内购、买断制/DLC/正版验证 DRM/折扣券，以及创作者中心图文视频发布、活动广场与收益结算** → `taptap-monetization-creator`。

## 2. 全局不可违背的红线

- **严禁跨体系混写 API**：TapTap Maker（Lua `clientCloud` / `GetUserNickname` / `ShowRewardVideoAd`）、TapSDK v4、TapSDK v2/v3、TapTap 小游戏 API、微信小游戏 API、Dirichlet SSP SDK 彼此独立，必须以当前项目实际形态和官方最新文档为准。
- **动态契约优先，绝不编造不存在的 API**：文档以 `developer.taptap.cn/docs/llms.txt`、`create/index.md`、`tapaddoc.tapapis.cn`、`ssp.dirichlet.cn/docs` 为准；CLI 命令以 `taptap-cli skills read <name>`、`taptap-cli schema` 和 `--help` 为准；TapAD 后台无公开建计划 Marketing API，切勿凭空编造投放接口。
- **严格锁定厂商与游戏作用域**：执行任何外部平台读写前必须确认 `developerId` 和 `appId`（及 TapAD 账户 ID）；账号归属多个厂商或存在同名游戏时，必须列出候选让用户明确选择，严禁猜测默认主体。
- **安全写入与人工拍板**：外部写操作遵循读后写（带 `expected`）+ `--dry-run` + 唯一幂等键 + 写后回读；遇到登录授权、主体实名、证件/隐私联系人、短信核验、线上内容替换、正式 `submit-review`、**TapAD 充值/建计费计划/改出价预算/开票、变更激励计划分成比例、提交提现与电子结算单、发送不可撤回的官方 Push、批量投诉评价**，必须停下来由用户人工确认。
- **凭证与隐私脱敏**：严禁索要密码或验证码，严禁在输出、日志或代码仓库中打印/提交本地 Token、Client Token、ServerSecret、App Secret、真实手机号、完整玩家 UID、云档正文或敏感财务余额/税号。
- **Windows PowerShell 传参规范**：向 `taptap-cli` 传递复杂 JSON 时，一律写入当前工作目录内的 UTF-8 无 BOM 文件（如 `.taptap/payload.json`），再加引号传入 `--data '@.taptap/payload.json'`。
