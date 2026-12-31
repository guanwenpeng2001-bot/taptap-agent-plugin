---
name: taptap-maker-player-data
description: 在 TapTap Maker Lua 游戏中接入、排查和验收排行榜、玩家昵称、云存档与激励视频广告。适用于 clientCloud、serverCloud、GetUserNickname、ShowRewardVideoAd、广告接入和发奖、个人名次缺失、弱网读榜、回档、多设备冲突及多存档离线结算。商店榜单与开发者后台运营另走运营工具。
---

# TapTap Maker 玩家数据与广告

先回答问题，再按需要改代码。用户只问现有行为时，追到真实调用点、状态变化和持久化时机，说明哪些判断来自代码，哪些已经过运行验证。

## 先确认上下文

1. 识别目标 Maker 项目、运行模式、已加载的 Maker 版本、测试或正式环境以及游客或登录态。用 `maker://status` 或 `maker_status_lite` 核对上下文。只读排查不切环境、不清榜、不覆盖存档。
2. 读目标项目的 `AGENTS.md` 及 `engine-docs/recipes/` 下的相关说明。客户端看 `client-cloud-score.md`，服务端看 `server-cloud-score.md`，昵称看 `network-game-guide.md`，时间看 `server-time.md`。版本变化先核实签名、限制和示例，区分项目约定与平台规则。
3. 在 Lua 源码定位真实读写入口、回调、界面及现有测试。画清一条路径，例如「获得成绩 → 本机保存 → 上报 → 读榜 → 补昵称」。确认哪个环节失败，再决定重试什么。

| 现象或任务 | 优先阅读 | 先做的判断 |
|---|---|---|
| 上榜、名次、翻页、周期、奖励、异常高分 | [排行榜](references/ranking.md) | 本机纪录、云端整数、平台名次、界面名次分别是多少 |
| 本人名字、榜单匿名、昵称缺失或错位 | [玩家昵称](references/nicknames.md) | 完整 UID 有没有拿到，回调是否仍属于这一批用户 |
| 读档失败、回档、大存档、换设备、切档、离线收益 | [云存档](references/cloud-save.md) | 云端明确为空、读取失败、版本冲突分别走哪条分支 |
| 广告开通、广告位配置、播放失败、发奖或免广告权益 | [激励视频广告](references/ads.md) | 先读 maker://ads-integration-guide，区分开通、本地同步、播放、奖励到账 |
| 频繁保存时读榜变慢、上线前回归 | [联合排查与验收](references/verification.md) | 对照读榜耗时、存档上传体积和回调顺序 |

## 交付和验证

- 复用项目已有封装。需要参考代码时看 [Lua 示例](scripts/player_data.lua)，含榜单解析、批量昵称、首次读档保护和广告回调处理。运行方式与适用边界见[验收说明](references/verification.md)。
- 只在获授权的测试范围验证云写入。日志保留请求序号、耗时、大小、错误码、版本比较结果。对外示例用虚构标识，省略真实昵称、完整账号、项目路径、云档正文及凭据。
- 按用户问题说明影响、原因、证据、修复与未验证项。明确区分本地模拟、登录真机、云端回读和正式发布。
