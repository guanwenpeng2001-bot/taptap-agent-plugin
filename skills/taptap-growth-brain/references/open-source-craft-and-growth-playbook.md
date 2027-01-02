# TapTap 零调教开箱即用：开源精工、盲玩验收与增长实战手册

本手册将本插件随仓内置的 MIT 开源方法论（`vendor/`）直接编译为 **TapTap 平台开箱即用执行标准**。凡涉及 **TapTap Maker（UrhoX/Lua）构建验收、新玩家盲玩排雷、游戏内上屏文案与社区帖去 AI 味、商店 ASO、首发编排与 A/B 测款**，直接按本手册路由，无需人工反复调教。

---

## 1. 随仓开源资产直连地图（按任务秒选）

| 实战任务 | 优先加载的随仓开源参考 | TapTap 本土落地重点 |
|---|---|---|
| **TapTap Maker（UrhoX/Lua）构建与 `.meta` 避坑** | [taptap-maker.md](../../../vendor/novel-to-game/skills/game-build/references/taptap-maker.md) | 严守 Lua 5.4 + `.ui.json` 与工程内 `engine-docs/`，禁拿 H5/`tap.*`/`wx.*` 冒充；`taptap-maker preview` 与 `git sync` 纪律；`ShowRewardVideoAd` 仅 `result.success == true` 发奖 |
| **新玩家盲玩 QA 与 P0–P3 缺陷定级** | [blind-playtest-method.md](../../../vendor/novel-to-game/skills/game-qa/references/blind-playtest-method.md) | 发版前按「前 3 秒扫视 → 首次循环 → 退出重进存档核验 → 双视口（1280×720 / 390×844）」跑盲玩，杜绝“能编译就等于好玩” |
| **游戏内上屏文字审校（去策划腔/系统腔）** | [player-copy-polish.md](../../../vendor/novel-to-game/skills/game-build/references/player-copy-polish.md) | 清零元说明、内部字段与策划术语（如“物理单体高伤”/“好感度不足”），保留世界观与数值真相 |
| **社区帖/更新公告/评价回复彻底去 AI 味** | [avoid-ai-writing/SKILL.md](../../../vendor/avoid-ai-writing/skills/avoid-ai-writing/SKILL.md) · [patterns.md](../../../vendor/avoid-ai-writing/skills/avoid-ai-writing/references/patterns.md) · [ai-writing-detector/SKILL.md](../../../vendor/avoid-ai-writing/skills/ai-writing-detector/SKILL.md) | TapTap 核心玩家对“客服公关腔/AI 八股”极度敏感，发帖、公告、差评回复前必须过一遍 AI 味扫描与重写 |
| **TapTap 商店页 ASO、详情页文案与转化心理** | [aso/SKILL.md](../../../vendor/marketingskills/skills/aso/SKILL.md) · [copywriting/SKILL.md](../../../vendor/marketingskills/skills/copywriting/SKILL.md) · [marketing-psychology/SKILL.md](../../../vendor/marketingskills/skills/marketing-psychology/SKILL.md) · [market-copy/SKILL.md](../../../vendor/ai-marketing-claude/skills/market-copy/SKILL.md) | 标题/副标题/前 2 句简介先给“爽点 + 差异化品类词 + 实机证据”，首图与五图按首屏转化逻辑排兵布阵 |
| **首发里程碑编排、社区口碑发酵与竞品拆解** | [launch/SKILL.md](../../../vendor/marketingskills/skills/launch/SKILL.md) · [market-launch/SKILL.md](../../../vendor/ai-marketing-claude/skills/market-launch/SKILL.md) · [community-marketing/SKILL.md](../../../vendor/marketingskills/skills/community-marketing/SKILL.md) · [market-competitors/SKILL.md](../../../vendor/ai-marketing-claude/skills/market-competitors/SKILL.md) | 对齐 TapTap 预约里程碑、CBT/OBT 测试、论坛开发日志、签到/图集与聚光灯窗口，做竞品 4 维差异化卡位 |
| **商店图/活动标题/激励点 A/B 实验样本量校验** | [ab-testing/SKILL.md](../../../vendor/marketingskills/skills/ab-testing/SKILL.md) · [sample-size-guide.md](../../../vendor/marketingskills/skills/ab-testing/references/sample-size-guide.md) | 拒绝 200 次曝光就下结论；用最小可检测效应（MDE）反推实验周期，先测首图 CTR 再测页内 CVR |

---

## 2. 零调教四步开箱流水线

1. **产品与形态预检（先保不踩雷）**：
   - 先跑 `skills/taptap-release-ops/scripts/preflight-check.mjs --form auto` 确认形态（Maker / `mini_app` / `h5` / `apk` / `windows`），严禁跨体系混写 API。
   - 若为 TapTap Maker，先核对 `vendor/novel-to-game/skills/game-build/references/taptap-maker.md`：检查资源 `.meta`、图片长边 ≤ 2048px、`taptap-maker preview` 实机日志与扣积分人工确认。
2. **新玩家盲玩 + 上屏文字审校（提留存与首评）**：
   - 用 `blind-playtest-method.md` 走完 6 段盲玩旅程，任何 `P0/P1`（黑屏、主线死路、按钮压脸、重启丢档、广告半途关闭错发奖）必在提审前清零。
   - 用 `player-copy-polish.md` 扫一遍标题、新手引导、按钮、结算卡与阻断提示，把策划黑话改成玩家一眼能懂的短句。
3. **商店页转化 + 社区人味改写（提 CTR 与 TapTap 评分）**：
   - 结合 `aso` + `copywriting` + `marketing-psychology` 打磨商店简介、更新日志、开发者的话与差评回复。
   - 用 `ai-writing-detector` / `avoid-ai-writing` 剔除“重塑/赋能/沉浸式/总而言之/不仅……而且……”等 AI 腔套话，保留具体版本改动数字与坦诚开发者口吻。
4. **首发与长线实验闭环（放大自然流量）**：
   - 结合 `market-competitors` + `proactive-ops-engine.mjs` 输出 7 件套主动运营工单与直连 `game-creative-studio` 的素材需求单。
   - 商店图标/头图/活动文案换血前先按 `ab-testing` 算出样本量门槛，配合 `taptap-dashboard-stats` 验收 CTR、CVR 与近 7 天评分趋势。

---

## 3. TapTap 平台边界熔断（开源通用法不可覆盖的铁律）

- **形态绝对隔离**：TapTap Maker（Lua 5.4）、TapSDK v4、TapTap 小游戏（`tap.*`）与 H5 互不通用；任何外部文案或脚本示例若出现 `wx.*` / `tt.*` / `ks.*` / `bl.*`，立即剔除。
- **合规与信用一票否决**：无版号严禁接内购 IAP；激励广告仅完整播放回调成功才发奖；严禁诱导刷好评或虚假对比踩踏竞品；`trailer` 与 `gameplay_demo_video` 严禁复用同一视频。
- **对外动作强制人工拍板**：正式 `submit-review`、官方 Push、批量投诉评价、TapAD 充值改出价、Maker 扣积分生成与云端构建，一律输出 `HUMAN_APPROVAL_GATE.md` 等待用户确认。

完整第三方开源许可声明见插件根目录 [THIRD_PARTY_NOTICES.md](../../../THIRD_PARTY_NOTICES.md)。
