#!/usr/bin/env node
/**
 * TapTap 渠道主理人主动运营、平台×创作者双向飞轮、竞品盯盘与周度巡检引擎（v4.1 · 零依赖 Node.js 18+）
 *
 * 用法：
 *   node proactive-ops-engine.mjs --dir <项目目录> [--game-name <名称>]
 *     [--role publisher|creator|both] [--stage cold_start|growth|scale|crisis]
 *     [--date YYYY-MM-DD] [--monthly-revenue <数字>] [--prev-snapshot <上周快照json>]
 *     [--metrics <本周指标json>] [--out <输出目录>] [--json]
 *
 * 产出 7 件套主动决策资产：
 *   1. 01_platform_creator_flywheel.md   (平台底牌 × 创作者双向飞轮与14天政策/节日雷达)
 *   2. 02_product_demand.json + PRODUCT_ACTION_BRIEF.md  (主动倒逼产品/研发侧的高杠杆需求单)
 *   3. 03_creative_demand.json + CREATIVE_CAMPAIGN_BRIEF.md (直连 game-creative-studio v3.1 的 6x6 作战单)
 *   4. 04_creator_incentive_brief.md     (内容创作者/评测攻略视频博主招募与“一鱼四吃”变现 Brief)
 *   5. 05_revenue_reinvest_model.json    (收益反哺分配模型：创作者激励池 + REP/买量杠杆 + 产品迭代)
 *   6. 06_competitor_viral_watch.md      (同品类竞品与爆款内容 4 维反拆盯盘表)
 *   7. 07_weekly_patrol_report.md + patrol-snapshot.json (周度自动巡检、衰退预警与下周 /schedule 指令)
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
let targetDir = '.';
let gameName = '';
let role = 'both';
let stage = 'growth';
let dateStr = '';
let monthlyRevenue = 10000;
let prevSnapshotPath = '';
let metricsPath = '';
let outDir = '';
let wantJson = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--dir' && args[i + 1]) targetDir = args[++i];
  else if (args[i] === '--game-name' && args[i + 1]) gameName = args[++i];
  else if (args[i] === '--role' && args[i + 1]) role = args[++i];
  else if (args[i] === '--stage' && args[i + 1]) stage = args[++i];
  else if (args[i] === '--date' && args[i + 1]) dateStr = args[++i];
  else if (args[i] === '--monthly-revenue' && args[i + 1]) monthlyRevenue = Number(args[++i]) || 0;
  else if (args[i] === '--prev-snapshot' && args[i + 1]) prevSnapshotPath = args[++i];
  else if (args[i] === '--metrics' && args[i + 1]) metricsPath = args[++i];
  else if (args[i] === '--out' && args[i + 1]) outDir = args[++i];
  else if (args[i] === '--json') wantJson = true;
}

if (!['publisher', 'creator', 'both'].includes(role)) {
  console.error(`Invalid --role "${role}". Expected publisher, creator, or both.`);
  process.exit(2);
}
if (!['cold_start', 'growth', 'scale', 'crisis'].includes(stage)) {
  console.error(`Invalid --stage "${stage}". Expected cold_start, growth, scale, or crisis.`);
  process.exit(2);
}

const root = path.resolve(targetDir);
const effectiveName = gameName || path.basename(root) || 'TargetGame';
const effectiveOut = outDir ? path.resolve(outDir) : path.join(root, '.taptap', 'proactive-ops');
fs.mkdirSync(effectiveOut, { recursive: true });

const nowDate = dateStr ? new Date(`${dateStr}T00:00:00Z`) : new Date();
const isoDate = Number.isNaN(nowDate.getTime()) ? new Date().toISOString().slice(0, 10) : nowDate.toISOString().slice(0, 10);

function getUpcomingWindows(baseDate) {
  const year = baseDate.getUTCFullYear();
  const events = [
    { name: '元旦小长假与新年热玩节点', mmdd: '01-01', type: 'holiday', prep: '新年限定福利码 + 跨年冲榜活动 + 新年避坑评测' },
    { name: '寒假与春节档期（全年流量峰值）', mmdd: '02-01', type: 'peak_season', prep: '春节主题关卡/皮肤 + 签到集卡 + 塔噗高赏金征集令' },
    { name: '清明与春季新游试玩节点', mmdd: '04-05', type: 'holiday', prep: 'H5 离线试玩包 + 新版本预约页 + 春季攻略合集' },
    { name: '五一黄金周流量脉冲', mmdd: '05-01', type: 'holiday', prep: '五一图集晒图赛 + 官方 Push 召回 + 达人实机评测' },
    { name: '端午与高考后暑期预热', mmdd: '06-10', type: 'peak_season', prep: '学生党高口碑安利评测 + 联机/排行榜赛季' },
    { name: '暑期档全站流量高峰', mmdd: '07-15', type: 'peak_season', prep: '大版本更新 + 聚光灯/平台招募活动报名 + REP 流量金加投' },
    { name: '开学季与中秋国庆双节档', mmdd: '10-01', type: 'holiday', prep: '国庆 7 天签到集卡 + 创作者高奖金游赏任务' },
    { name: '双十一与年末年度盘点/榜单冲刺', mmdd: '11-11', type: 'platform_event', prep: '年度听劝总结帖 + 买断/DLC 限时折扣券 + 年度口碑评测' },
  ];
  const upcoming = [];
  for (const ev of events) {
    for (const y of [year, year + 1]) {
      const target = new Date(`${y}-${ev.mmdd}T00:00:00Z`);
      const diffDays = Math.round((target.getTime() - baseDate.getTime()) / 86400000);
      if (diffDays >= -2 && diffDays <= 35) {
        upcoming.push({ ...ev, date: `${y}-${ev.mmdd}`, days_away: diffDays });
      }
    }
  }
  if (upcoming.length === 0) {
    upcoming.push({
      name: '周末活跃脉冲 + 官方常规平台招募窗口',
      date: isoDate,
      days_away: 5,
      type: 'recurring',
      prep: '每周五前更新详情页公告置顶 + 查 taptap-cli activity 报名在招专题 + 投放 2 篇高转化实测攻略',
    });
  }
  return upcoming.sort((a, b) => a.days_away - b.days_away);
}

function loadJsonSafe(p) {
  if (!p || !fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

const prevSnap = loadJsonSafe(prevSnapshotPath);
const curMetrics = loadJsonSafe(metricsPath) || {
  rating: 8.2,
  ctr_pct: 4.5,
  cvr_pct: 22.0,
  weekly_impressions: 12000,
  weekly_creator_posts: 6,
  d1_retention_pct: 32.0,
};

const decayAlerts = [];
const triggerReasons = ['weekly_patrol', `stage_${stage}`, `role_${role}`];
if (prevSnap && prevSnap.metrics) {
  const p = prevSnap.metrics;
  if (typeof p.ctr_pct === 'number' && p.ctr_pct > 0 && (curMetrics.ctr_pct - p.ctr_pct) / p.ctr_pct <= -0.15) {
    decayAlerts.push({
      metric: 'ctr_pct',
      severity: 'P0',
      detail: `商店点击率从 ${p.ctr_pct}% 跌至 ${curMetrics.ctr_pct}%（跌幅 >=15%），触发素材工坊头图/PV 自动换血`,
    });
    triggerReasons.push('ctr_decay_refresh');
  }
  if (typeof p.rating === 'number' && curMetrics.rating - p.rating <= -0.2) {
    decayAlerts.push({
      metric: 'rating',
      severity: 'P0',
      detail: `近7日评分从 ${p.rating} 跌至 ${curMetrics.rating}（跌幅 >=0.2），触发差评聚类热修 + 避坑攻略 + 官方听劝反转`,
    });
    triggerReasons.push('rating_crisis_hotfix');
  }
  if (
    typeof p.weekly_impressions === 'number' &&
    p.weekly_impressions > 0 &&
    (curMetrics.weekly_impressions - p.weekly_impressions) / p.weekly_impressions <= -0.2
  ) {
    decayAlerts.push({
      metric: 'weekly_impressions',
      severity: 'P0',
      detail: `周自然曝光从 ${p.weekly_impressions} 跌至 ${curMetrics.weekly_impressions}（跌幅 >=20%），触发限流排查 + 平台招募报名 + 塔噗游赏加码`,
    });
    triggerReasons.push('impression_drop_recovery');
  }
  if (
    typeof p.weekly_creator_posts === 'number' &&
    p.weekly_creator_posts > 0 &&
    (curMetrics.weekly_creator_posts - p.weekly_creator_posts) / p.weekly_creator_posts <= -0.3
  ) {
    decayAlerts.push({
      metric: 'weekly_creator_posts',
      severity: 'P0',
      detail: `站内创作者周投稿从 ${p.weekly_creator_posts} 跌至 ${curMetrics.weekly_creator_posts}（跌幅 >=30%），触发创作者让利包（TapLink 专属礼包 + 征集令奖池升级）`,
    });
    triggerReasons.push('creator_supply_boost');
  }
}

const upcomingWindows = getUpcomingWindows(nowDate);
if (upcomingWindows.some((w) => w.days_away <= 14)) {
  triggerReasons.push('upcoming_14d_window');
}

// Revenue reinvestment allocation by stage (Platform <-> Creator <-> Product Flywheel)
const ALLOC_MAP = {
  cold_start: { creator_incentive_pct: 0.30, platform_leverage_pct: 0.25, product_iteration_pct: 0.30, reserve_pct: 0.15 },
  growth: { creator_incentive_pct: 0.25, platform_leverage_pct: 0.30, product_iteration_pct: 0.25, reserve_pct: 0.20 },
  scale: { creator_incentive_pct: 0.20, platform_leverage_pct: 0.35, product_iteration_pct: 0.20, reserve_pct: 0.25 },
  crisis: { creator_incentive_pct: 0.25, platform_leverage_pct: 0.15, product_iteration_pct: 0.45, reserve_pct: 0.15 },
};
const alloc = ALLOC_MAP[stage];
const reinvestModel = {
  schema_version: '1.0.0',
  channel: 'taptap',
  stage,
  monthly_revenue_cny: monthlyRevenue,
  platform_fee_note: 'TapTap IAA 与 IAP/买断平台均 0% 分成（仅 1% 支付通道费），IAA 收益可叠加 D+1 首页曝光扶持与激励点数换 REP 流量金',
  allocation: {
    creator_incentive_pool_cny: Math.round(monthlyRevenue * alloc.creator_incentive_pct),
    platform_leverage_rep_tapad_cny: Math.round(monthlyRevenue * alloc.platform_leverage_pct),
    product_iteration_cny: Math.round(monthlyRevenue * alloc.product_iteration_pct),
    reserve_cny: Math.round(monthlyRevenue * alloc.reserve_pct),
  },
  creator_payout_structure: [
    '塔噗游赏任务（按有效下载/预约 CPS·CPA 结算，让中小创作者零门槛稳定赚佣金）',
    '创作者中心活动广场征集令奖池（叠加平台流量收益，实现单稿“流量+奖金+游赏+专属礼包归因”四重收益）',
    '头部/垂类评测与硬核攻略作者阶梯复购返佣（凭专属 TapLink 直达礼包/兑换码核验真实带量）',
  ],
  flywheel_bottleneck:
    decayAlerts.length > 0
      ? decayAlerts.map((a) => `${a.metric}: ${a.detail}`)
      : ['当前无显著衰退告警，建议把 IAA 激励点数部分兑换为 REP 流量金，同时扩大塔噗游赏任务覆盖面'],
};

// 1. 01_platform_creator_flywheel.md
const flywheelMd = `# TapTap 平台底牌 × 创作者双向飞轮作战蓝图（${effectiveName} · ${isoDate}）

- **当前视角**：\`${role}\`（\`publisher\`=产品主理人 / \`creator\`=内容创作者 / \`both\`=双视角共赢推演）
- **生命周期阶段**：\`${stage}\` | **触发信号**：\`${triggerReasons.join(', ')}\`

## 一、平台底牌 × 创作者利益双向推演
1. **TapTap 平台要什么**：高信任度真实实机评测、能直接帮玩家过关且被 **TapSight AI** 引用的结构化攻略、高完播 H5 离线试玩包（\`taptap-trial\`）、健康活跃的论坛与评价口碑。
2. **对内容创作者（视频/评测/攻略/分享引流）最有利的“一鱼四吃”路径**：
   - ① **创作者中心流量收益**（月结满 20 元支付宝结算）+ 单稿同步投递最多 **2 个游戏论坛** + 合集沉淀 + 定时发布卡开服/更新高峰；
   - ② **活动广场征集令现金池**（发文前必查 \`/creator/activities\` 一键绑定活动标签）；
   - ③ **塔噗（\`tapu.taptap.cn\`）游赏任务 / PUGC 商单 / UGC 征集令**（中小博主优先吃按有效转化结算的游赏任务）；
   - ④ **向游戏方要专属 TapLink 直达礼包/兑换码**放在文末与视频简介，转化率翻倍并沉淀真实带量数据谈阶梯复购；进阶可用 **TapTap Maker** 二创视频同款梗游吃 0% 分成 IAA。
3. **对产品创作者（游戏方）最有利的杠杆策略**：
   - 用 **IAA 0% 分成 + D+1 首页曝光扶持 + 激励点数换 REP 流量金 + 官网挂件换 TapAD 广告包** 省下硬广现金，反哺 **${Math.round(alloc.creator_incentive_pct * 100)}%（约 ¥${reinvestModel.allocation.creator_incentive_pool_cny}/月）** 到创作者激励池与专属 TapLink 福利，撬动站内真实口碑与长尾自然流量。

## 二、未来 14–35 天节日与平台窗口雷达（T-14 倒排卡位）
${upcomingWindows.map((w) => `- **[T${w.days_away >= 0 ? '-' + w.days_away : '+' + Math.abs(w.days_away)} 天 · ${w.date}] ${w.name}**：${w.prep}`).join('\n')}

## 三、未吃满官方免费红利自查
- [ ] 是否已用 \`taptap-cli activity\` 扫描当月国内在招平台招募活动并报名？
- [ ] 是否已开通 \`TapLink 直达礼包\` 与创作者专属 \`礼包码\` 打通达人带量归因？
- [ ] 是否已补齐 \`游戏攻略\` / \`内嵌动态\` 结构化长帖以承接 **TapSight AI** 长尾问答引流？
- [ ] 是否已申请官网挂件 **REP 资源置换**（零现金换 TapAD 广告包与优选流量包）？
`;

// 2. 02_product_demand.json & PRODUCT_ACTION_BRIEF.md
const productDemands = [
  {
    id: 'tap_prod_taplink_creator_kit',
    priority: decayAlerts.some((a) => a.metric === 'weekly_creator_posts') ? 'P0' : 'P1',
    title: '开通创作者专属 TapLink 直达礼包与兑换码批次',
    why_platform_and_creator_win: '让评测/攻略/视频创作者能给粉丝发独家福利，拉升创作者游赏任务转化率 2x+，同时精准归因发阶梯返佣',
    dev_effort: 'S (0.5 天)',
    acceptance: '开发者中心生成可追踪批次礼包码/TapLink，验证点链接直达拉起领奖',
  },
  {
    id: 'tap_prod_creator_footage_hooks',
    priority: 'P1',
    title: '内置“高能名场面/流派对比”快速复现入口或 H5 离线试玩切片（taptap-trial）',
    why_platform_and_creator_win: '降低内容创作者拍摄与试错成本，提升 TapTap 详情页零门槛试玩转化率（CVR）',
    dev_effort: 'M (1–2 天)',
    acceptance: '创作者 3 分钟内能录到高冲突实机画面；H5 试玩包可离线秒开',
  },
  {
    id: 'tap_prod_event_easter_egg',
    priority: upcomingWindows[0].days_away <= 14 ? 'P0' : 'P2',
    title: `为「${upcomingWindows[0].name}」准备轻量主题彩蛋/限时挑战榜与兑换码`,
    why_platform_and_creator_win: '满足 TapTap 平台招募活动入选门槛，同时给创作者提供新鲜选题与攻略钩子',
    dev_effort: 'S-M (1–3 天)',
    acceptance: '活动期上线主题玩法/周榜并同步配置签到与图集活动',
  },
];
if (stage === 'crisis' || decayAlerts.some((a) => a.metric === 'rating')) {
  productDemands.unshift({
    id: 'tap_prod_p0_review_hotfix',
    priority: 'P0',
    title: '基于近 7 天 1–3 星差评聚类执行 P0 体验热修与“听劝”专项包',
    why_platform_and_creator_win: '止住评分下跌防限流，同时把“官方听劝快速修复”做成创作者二创反杀素材',
    dev_effort: 'M (1–2 天)',
    acceptance: '逐条关闭前 3 大高频差评痛点并在更新日志公开致谢反馈玩家',
  });
}

const productDemandDoc = {
  schema_version: '1.0.0',
  demand_type: 'channel_proactive_product_demand',
  generated_at: new Date().toISOString(),
  source_channel: 'taptap',
  game_name: effectiveName,
  stage,
  trigger_reasons: triggerReasons,
  demands: productDemands,
};

const productBriefMd = `# TapTap 渠道主动向产品/研发侧发起的需求单（${effectiveName}）\n\n` +
  productDemands
    .map(
      (d) =>
        `## [${d.priority}] ${d.title}\n- **研发工期**：${d.dev_effort}\n- **平台与创作者双赢逻辑**：${d.why_platform_and_creator_win}\n- **验收标准**：${d.acceptance}\n`,
    )
    .join('\n');

// 3. 03_creative_demand.json (strictly aligned with game-creative-studio v3.1 intake_channel_demand.py!)
const creativeDeliverables = [
  {
    id: 'taptap_pv_refresh',
    slot: 'trailer_16x9',
    media_type: 'video',
    style: 'brand_pv',
    aspect_ratio: '16:9',
    priority: decayAlerts.some((a) => a.metric === 'ctr_pct') || stage === 'cold_start' ? 'P0' : 'P1',
    target_audience: 'TapTap 核心发现流与新游热玩榜玩家',
    hook_angle: '电影级强冲突剧情开场 + 原生拟音 + Match Cut 无缝切真引擎高潮实机',
    creator_use_case: '商店主宣传片 + 授权站内创作者做 Reaction/拆解二创底片',
    hard_constraints: ['1280x720+ HD CG + 40-55% real gameplay', 'LRA >= 4.0 LU', '严禁与 gameplay_demo_video 复用同文件'],
    due_window: 'T-10 days before campaign window',
  },
  {
    id: 'taptap_gameplay_raw',
    slot: 'gameplay_demo_video',
    media_type: 'video',
    style: 'gameplay_raw',
    aspect_ratio: '16:9',
    priority: 'P1',
    target_audience: '看重实机真实度的硬核鉴赏玩家',
    hook_angle: '0 秒直入高能实机 + 左上角极简章节条，零废帧建立下载信任',
    creator_use_case: '商店实机展示槽位 + 给攻略作者提供清晰无遮挡演示参考',
    hard_constraints: ['real gameplay >= 90%', 'never reuse trailer video'],
    due_window: 'T-10 days',
  },
  {
    id: 'taptap_guide_geo_video',
    slot: 'community_guide_video',
    media_type: 'video',
    style: 'guide_walkthrough',
    aspect_ratio: '16:9',
    priority: 'P0',
    target_audience: 'TapTap 论坛卡关玩家与 TapSight AI 搜索用户',
    hook_angle: '真人先劝退再真香 + 3 个新手必踩数值坑实证拆解 + 文末挂专属 TapLink 礼包指引',
    creator_use_case: '官方号/创作者中心同步双论坛发布 + 沉淀为塔噗创作者样板脚本',
    hard_constraints: ['single voiceover + SRT', 'shot <= 8.5s', 'evidence_card only (no guessed red boxes)'],
    due_window: 'T-7 days',
  },
  {
    id: 'taptap_store_refresh',
    slot: 'banner_4',
    media_type: 'image',
    style: 'store_official',
    aspect_ratio: '16:9',
    priority: decayAlerts.some((a) => a.metric === 'ctr_pct') ? 'P0' : 'P1',
    target_audience: 'TapTap 首页推荐卡片与榜单浏览人群',
    hook_angle: `围绕「${upcomingWindows[0].name}」重排纯净主视觉与清晰标题字标，零 HUD 杂乱残留`,
    creator_use_case: '商店头图 + 详情页公告封面',
    hard_constraints: ['>=1920x1080 16:9 <=4MB', 'zero HUD clutter (avoid PREAUDIT rejection)'],
    due_window: 'T-10 days',
  },
  {
    id: 'taptap_devlog_post',
    slot: 'forum_devlog_note',
    media_type: 'image',
    style: 'devlog_newspaper',
    aspect_ratio: '3:4',
    priority: 'P1',
    target_audience: 'TapTap 论坛深度粉与创作者社区',
    hook_angle: '制作人“听劝迭代”真实开发日报 + 版本改动实测对比，引导评论区讨论与评测',
    creator_use_case: '论坛长帖头图 + 激发创作者跟进点评',
    hard_constraints: ['xhs_render DOM 0-error', 'zero AI cliché wording'],
    due_window: 'T-5 days',
  },
];

const creativeDemandDoc = {
  schema_version: '1.0.0',
  demand_type: 'channel_proactive_creative_demand',
  generated_at: new Date().toISOString(),
  source_channel: 'taptap',
  source_plugin: 'taptap-agent-plugin',
  role_perspective: role,
  game_name: effectiveName,
  game_root: root,
  stage,
  trigger_reasons: triggerReasons,
  platform_kpi_alignment: '对齐 TapTap 真实实机高转化发现感、TapSight AI 权威攻略供给与健康社区口碑',
  creator_benefit_angle: '提供可二创素材底片、实证攻略样板与专属 TapLink 礼包钩子，帮创作者实现“流量+征集奖金+塔噗游赏+复购”四重收益',
  competitor_gap_angle: '竞品普遍堆砌华丽但虚浮的宣发图且缺乏真实数据避坑攻略，我方用“先劝退再真香+实测数值证据+官方听劝”直接差异化反杀',
  deliverables: creativeDeliverables,
};

const creativeBriefMd = `# TapTap 主动向 game-creative-studio 派发的素材作战单（${effectiveName}）\n\n` +
  `> 可直接运行：\`python <creative-studio>/skills/creative-director-brain/scripts/intake_channel_demand.py --demand "${path.join(effectiveOut, '03_creative_demand.json')}" --out <batchDir>\`\n\n` +
  creativeDeliverables
    .map(
      (d) =>
        `- **[${d.priority}] \`${d.slot}\` (\`${d.style}\` · ${d.aspect_ratio})**：${d.hook_angle}\n  - 创作者/渠道用途：${d.creator_use_case}\n  - 硬约束：${d.hard_constraints.join('；')}`,
    )
    .join('\n');

// 4. 04_creator_incentive_brief.md (Directly usable by Content Creators / Evaluators / Guide Authors!)
const creatorBriefMd = `# TapTap 内容创作者共创招募与“一鱼四吃”变现手册（${effectiveName}）

> 面向：游戏评测博主、硬核攻略作者、实况/整活视频 UP 主、社区安利写手（无论千粉新人还是垂类大号均有对应变现通道）。

## 一、创作者本次可叠加的 4 重真实报酬
1. **TapTap 创作者中心流量收益**（\`www.taptap.cn/creator\`，满 20 元支付宝月结）—— 记得同步投递至 **2 个相关论坛** + 加入合集 + 定时发在周末/开服高峰。
2. **官方活动广场奖金池**（\`/creator/activities\`）—— 投稿前先勾选当期开放的「创作征集令」活动标签，一稿双吃。
3. **塔噗游赏任务 / PUGC 商单 / UGC 征集令佣金**（\`tapu.taptap.cn/mobile/home\`）—— 按有效下载/预约或阶梯播放拿现金；本期游戏方建议激励池预算约 **¥${reinvestModel.allocation.creator_incentive_pool_cny}/月**。
4. **专属 TapLink 直达礼包 / 兑换码转化加权**—— 向官方领取你的**专属粉丝兑换码**放在评论区置顶与视频简介，提高转化率并作为阶梯复购返佣凭证。

## 二、3 套高完播、高转化、不掉粉的爆款选题模板
1. **【先劝退再真香·真实评测】**：“玩了 8 小时《${effectiveName}》，这 2 个缺点我先骂为敬，但第 3 个机制真让我停不下来”（带真实游玩时长截图 + 专属礼包码）。
2. **【保姆级避坑攻略·吃 TapSight AI 长尾】**：“新手别乱花初始资源！实测 5 套流派数值对比，照着这份一图流少走 3 天弯路”（结构化表格 + 清晰结论，易被论坛加精和 TapSight AI 引用）。
3. **【高能翻车/整活挑战·短平快引流】**：“开局 60 秒挑战极限翻盘，谁能破我这把记录评论区发图！”（强互动引发评论区晒图，推高自然推荐池）。

## 三、创作者必守合规防限流底线
- 含 AI 生成画面/配音/文本时，发布页务必勾选 **「此帖包含 AI 合成内容」**；
- 严禁标题党假封面、搬运洗稿、站外微信私域硬导流；视频误伤限流走 \`/creator/rules\` 视频审核申诉。
`;

// 5. 06_competitor_viral_watch.md (4-dimension competitor & category viral teardown)
const competitorMd = `# TapTap 同品类竞品与爆款内容 4 维主动盯盘表（${effectiveName} · ${isoDate}）

> 执行前请先通过 \`taptap-cli store-rank\` 拉取同品类新品榜/热玩榜 Top 5，并抽查其近期高赞评测、论坛精华攻略与热门短视频，填入并滚动迭代下表：

| 拆解维度 | 竞品 / 爆款样本观察重点 | 可直接复用的有效套路 | 竞品被骂的痛点 / 我方差异化反杀角度 |
|---|---|---|---|
| **1. 商店第一眼钩子** | 图标主体识别度、\`banner_4\` 视觉冲突、PV 前 5 秒是否直给高潮 | 强对比构图 + 无 HUD 纯净画面 + 0 秒冲突开场 | 竞品宣传片与实机割裂 → 我方用「电影 CG Match Cut 45% 真引擎实机 + 独立 \`gameplay_raw\`」建立碾压级信任 |
| **2. 创作者爆款内容结构** | 近期高赞评测/攻略的标题公式、吐槽切入点、评论区提问焦点 | “真实时长背书 + 数值实证表格 + 避坑清单” | 竞品缺乏官方配合的攻略资料包与专属福利码 → 我方给创作者配齐素材矿山 + \`TapLink\` 专属礼包码 |
| **3. 玩家差评与空白需求** | 抓竞品 1–3 星高赞差评（逼氪/广告多/引导差/优化烂/不听劝） | 提前避开同类设计雷区 | 把竞品最大槽点做成我方宣传中的 **L4 诚实对比铁证**（例如“零逼氪、自愿激励广告、官方 48 小时听劝热修”） |
| **4. 平台活动与政策打法** | 竞品是否上了编辑推荐/今日游戏/签到集卡/图集活动/塔噗征集令 | 复用已被验证的高转化活动形式 | 提前 14 天卡位「${upcomingWindows[0].name}」并叠加 **IAA D+1 曝光 + REP 换量 + 塔噗游赏** 组合拳 |
`;

// 6. 07_weekly_patrol_report.md & patrol-snapshot.json
const patrolSnapshot = {
  schema_version: '1.0.0',
  channel: 'taptap',
  date: isoDate,
  game_name: effectiveName,
  stage,
  role,
  metrics: curMetrics,
  decay_alerts: decayAlerts,
  trigger_reasons: triggerReasons,
  next_window: upcomingWindows[0],
};

const patrolMd = `# TapTap 周度主动巡检与自驱经营报告（${effectiveName} · ${isoDate}）

## 一、本周关键指标与衰退告警（Decay Watchdog）
- 评分：**${curMetrics.rating}** | 商店 CTR：**${curMetrics.ctr_pct}%** | 详情页 CVR：**${curMetrics.cvr_pct}%** | 周曝光：**${curMetrics.weekly_impressions}** | 创作者周投稿：**${curMetrics.weekly_creator_posts}** | 次留：**${curMetrics.d1_retention_pct}%**
- **环比衰退告警（${decayAlerts.length} 项）**：
${decayAlerts.length === 0 ? '  - ✅ 暂无触发衰退红线（已对比上次快照或建立首周基线）。' : decayAlerts.map((a) => `  - 🚨 **[${a.severity}] ${a.metric}**：${a.detail}`).join('\n')}

## 二、本周已自动生成的可拍板三方工单
1. **平台×创作者双向飞轮蓝图**：\`01_platform_creator_flywheel.md\`
2. **向产品侧发起的迭代/活动需求单**：\`02_product_demand.json\` / \`PRODUCT_ACTION_BRIEF.md\`（${productDemands.length} 项）
3. **向宣发工坊派发的 6×6 作战单**：\`03_creative_demand.json\` / \`CREATIVE_CAMPAIGN_BRIEF.md\`（${creativeDeliverables.length} 项）
4. **内容创作者招募与四重变现 Brief**：\`04_creator_incentive_brief.md\`
5. **收益反哺飞轮测算模型**：\`05_revenue_reinvest_model.json\`
6. **竞品与爆款 4 维反拆盯盘表**：\`06_competitor_viral_watch.md\`

## 三、下周自动巡检续跑与 \`/schedule\` 推荐配置
> 建议在聊天中使用 \`/schedule\` 设置每周一自动执行一轮 TapTap 巡检并对比本次快照：
\`\`\`bash
node skills/taptap-release-ops/scripts/proactive-ops-engine.mjs \\
  --dir "${root}" --game-name "${effectiveName}" --role ${role} --stage ${stage} \\
  --prev-snapshot "${path.join(effectiveOut, 'patrol-snapshot.json')}" \\
  --out "${effectiveOut}" --json
\`\`\`
`;

fs.writeFileSync(path.join(effectiveOut, '01_platform_creator_flywheel.md'), flywheelMd, 'utf8');
fs.writeFileSync(path.join(effectiveOut, '02_product_demand.json'), JSON.stringify(productDemandDoc, null, 2), 'utf8');
fs.writeFileSync(path.join(effectiveOut, 'PRODUCT_ACTION_BRIEF.md'), productBriefMd, 'utf8');
fs.writeFileSync(path.join(effectiveOut, '03_creative_demand.json'), JSON.stringify(creativeDemandDoc, null, 2), 'utf8');
fs.writeFileSync(path.join(effectiveOut, 'CREATIVE_CAMPAIGN_BRIEF.md'), creativeBriefMd, 'utf8');
fs.writeFileSync(path.join(effectiveOut, '04_creator_incentive_brief.md'), creatorBriefMd, 'utf8');
fs.writeFileSync(path.join(effectiveOut, '05_revenue_reinvest_model.json'), JSON.stringify(reinvestModel, null, 2), 'utf8');
fs.writeFileSync(path.join(effectiveOut, '06_competitor_viral_watch.md'), competitorMd, 'utf8');
fs.writeFileSync(path.join(effectiveOut, '07_weekly_patrol_report.md'), patrolMd, 'utf8');
fs.writeFileSync(path.join(effectiveOut, 'patrol-snapshot.json'), JSON.stringify(patrolSnapshot, null, 2), 'utf8');

const summary = {
  ok: true,
  schema_version: '4.1.0',
  channel: 'taptap',
  game_name: effectiveName,
  role,
  stage,
  date: isoDate,
  trigger_reasons: triggerReasons,
  decay_alerts_count: decayAlerts.length,
  decay_alerts: decayAlerts,
  upcoming_windows: upcomingWindows.slice(0, 3),
  out_dir: effectiveOut,
  outputs: {
    flywheel_md: path.join(effectiveOut, '01_platform_creator_flywheel.md'),
    product_demand_json: path.join(effectiveOut, '02_product_demand.json'),
    creative_demand_json: path.join(effectiveOut, '03_creative_demand.json'),
    creator_incentive_brief: path.join(effectiveOut, '04_creator_incentive_brief.md'),
    revenue_reinvest_json: path.join(effectiveOut, '05_revenue_reinvest_model.json'),
    competitor_watch_md: path.join(effectiveOut, '06_competitor_viral_watch.md'),
    weekly_patrol_report: path.join(effectiveOut, '07_weekly_patrol_report.md'),
    patrol_snapshot: path.join(effectiveOut, 'patrol-snapshot.json'),
  },
};

if (wantJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(`=== TapTap Proactive Ops Engine v4.1 [${role}/${stage}] -> ${effectiveOut} ===`);
  console.log(`Triggers: ${triggerReasons.join(', ')} | Decay alerts: ${decayAlerts.length} | Creative deliverables: ${creativeDeliverables.length}`);
}
