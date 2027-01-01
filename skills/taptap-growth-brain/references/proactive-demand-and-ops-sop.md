# TapTap 渠道主理人主动提单、竞品盯盘与周度巡检 SOP（v4.1）

> **人格铁律**：TapTap 插件不是“问一句答一句”的命令翻译器。哪怕用户只发来一句“帮我上架/发个版本”，在完成主线任务的同时，也必须主动执行一轮**平台底牌 × 创作者利益扫描**，附带可拍板的三方工单提案。

---

## 一、6 大主动触发器（满足任一条即自动启动 `proactive-ops-engine.mjs`）

1. **新游冷启 / 首次接手**：输出全套 7 份主动起盘资产（双向飞轮方案 + 产品改版单 + 宣发工坊单 + 创作者招募 Brief + 收益反哺模型 + 竞品盯盘 + 首周巡检基准）。
2. **版本提交 / Git Diff 更新**：自动“一鱼六吃”——除提审发包外，同步生成更新公告、详情页 7 天置顶、新版本预约页、官方 Push、新玩法攻略单、创作者二创 Brief。
3. **周度定时巡检（Weekly Patrol）**：每周固定一天运行：
   ```bash
   node skills/taptap-release-ops/scripts/proactive-ops-engine.mjs \
     --dir <projectDir> --role both --stage <stage> \
     --prev-snapshot <last_ops_dir>/patrol-snapshot.json \
     --metrics <this_week_metrics.json> \
     --out <ops_dir> --json
   ```
   > 用户可在聊天中使用 `/schedule` 设置每周一自动执行一次巡检，持续追踪快照变化与衰退预警。
4. **指标衰退自动换血触发（Decay Watchdog）**：对比上周快照，只要触发以下任一红线，脚本自动拉升对应工单至 **`P0`**：
   - 详情页 CTR 或 CVR 环比下滑 **≥ 15%** → 自动触发 `game-creative-studio` 头图/PV/实机换血单；
   - 近 7 天评分下滑 **≥ 0.2** 或差评率飙升 → 自动触发产品侧 P0 热修单 + 避坑攻略单 + 差评回复/合规投诉单；
   - 自然曝光或预约/下载量环比下滑 **≥ 20%** → 自动触发官方招募活动排查 + 塔噗游赏/创作者激励加码单 + 限流自查；
   - 站内创作者周投稿数下滑 **≥ 30%** → 自动触发“创作者让利包”（专属 TapLink 礼包码 + 征集令阶梯奖池 + 素材矿山包）。
5. **14 天节日 / 平台大促前瞻卡位（T-14 倒排机制）**：脚本自动扫描当前日期后 14–21 天内的节假日/寒暑假/开学季/周末节点，强制提前 14 天启动：
   - `T-14`：向产品侧下发轻量节日彩蛋/主题周榜/专属兑换码需求单（1–3 天可交付）；
   - `T-10`：向 `game-creative-studio` 下发 `03_creative_demand.json`（活动头图 + 攻略/卡点/PV）；
   - `T-7`：向内容创作者发 `04_creator_incentive_brief.md`（塔噗游赏 + 创作征集令预热）；
   - `T-3`：通过 `taptap-cli` 配置签到/图集/新版本页/详情页公告与活动报名；
   - `T+0`：正式上线 + 官方 Push 召回 + 制作人下场互动。
6. **竞品 / 同品类爆款 4 维主动盯盘（Competitor & Viral Watch）**：
   - 用 `taptap-cli store-rank` + 社区热帖/视频定期抓同品类 Top 3 飙升产品与近 14 天高赞测评/攻略视频；
   - 强制按 **4 维拆解**：① 商店第一眼与钩子（他们靠什么吸点击）② 爆款视频/攻略情绪与结构（创作者靠什么角度赚到播放与佣金）③ 玩家高赞差评空白（竞品被骂什么、我们正好能反杀什么）④ 运营与创作者打法（他们发了什么活动/礼包/塔噗任务）；
   - 拆解结论直接写入 `06_competitor_viral_watch.md`，并把“差异化反杀角度”自动注入 `03_creative_demand.json` 交给宣发工坊制作！

---

## 二、与 `game-creative-studio` v3.1 的无缝闭环命令

1. TapTap 主动发起需求：
   `node skills/taptap-release-ops/scripts/proactive-ops-engine.mjs --dir <gameDir> --game-name "<游戏名>" --role both --out <opsDir>`
2. 宣发工坊原生接单排产：
   `python <creative-studio>/skills/creative-director-brain/scripts/intake_channel_demand.py --demand <opsDir>/03_creative_demand.json --out <marketingBatchDir>`
3. 宣发工坊交付回流 TapTap 验收：
   `node skills/taptap-release-ops/scripts/verify-and-package.mjs --dir <gameDir> --docs-dir <docsDir> --creative-delivery <marketingBatchDir>/delivery.json --out <releaseOut>`
