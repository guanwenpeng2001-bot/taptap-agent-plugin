# TapAD 归因监测与 S2S 回传技术规范

官方技术文档入口：`https://tapaddoc.tapapis.cn/`。正式起量前必须先跑通归因与模拟联调。

## 1. 两种归因模式选型

### 模式 A：TapSDK 自归因（官方推荐，Android / iOS 客户端首选）
1. 集成 TapSDK 核心库（Android 需 `com.taptap.sdk:tap-core:4.10.7+`）。
2. 在客户端按规范上报关键事件：`device_login`（设备激活）、`user_login`（调用 `setUser`）、`charge`（充值付费）。
3. 通过 TapDB / 控制台验证数据入库。
4. 提工单或联系 TapAD 运营申请开启自归因白名单，可选 **双跑（API + SDK）** 或 **仅用 SDK**。

### 模式 B：传统监测链接 + S2S 深度转化回传（自建归因 / 第三方平台如热力引擎、热云、Gravity Engine）
在 TapAD 后台 `设置 -> 游戏配置 -> 监测链接` 中填写点击监测 URL，TapAD 在发生点击时替换以下大写宏变量下发：

| 宏变量 | 含义 |
|---|---|
| `{IDFA}` / `{IDFA_MD5}` / `{CAID}` / `{PAID}` | iOS 设备与替代标识 |
| `{OAID}` / `{OAID_MD5}` / `{ANID}` / `{IMEI}` | Android 设备标识 |
| `{TAPTAP_DL_CLICK_ID}` | PC 原生 Windows 下载点击标识（见第 3 节） |
| `{TAP_TRACK_ID}` / `{TAP_PROJECT_ID}` | TapAD 归因点击 ID 与项目 ID（S2S 回传核心字段） |
| `{DEEP_CALLBACK_URL}` | 平台下发的深度转化回调模板地址 |
| `{TIME}` / `{IP}` / `{IPV6}` | 点击时间与客户端 IP |
| `{ORG_ID}` / `{ADSET_ID}` / `{CREATIVE_ID}` / `{CONVERSION_TYPE}` | 账户、计划、创意与转化类型标识 |
| `{DEVICE}` | 设备类型枚举：`0`=Android，`1`=iOS，`4`=PC |

## 2. S2S 深度转化回传接口

服务端归因匹配成功后，调用以下 HTTP GET 接口向 TapAD 回传转化：

```text
GET https://dcc.iem.taptap.cn/v1/deep/callback
```

关键查询参数：
- `tap_track_id`：来自点击监测宏 `{TAP_TRACK_ID}`（或小游戏/PC 启动参数）
- `tap_project_id`：来自 `{TAP_PROJECT_ID}`
- `event_type`：转化事件枚举
  - `1` = 激活
  - `2` = 注册
  - `3` = 付费（必须附带 `amount`，单位为**整数分**，严禁传元或小数）
  - `4` = 次日留存
  - `5` = 全渠道首次吊起
  - `6` = 关键事件
  - `7` = 用户标签
  - `10` = 小游戏打开
- `event_timestamp`：事件发生时的**秒级 Unix 时间戳**
- `replenish=1`（可选）：补传历史遗漏转化时携带
- `project_type=3`（特定场景）：微信小游戏投放归因必传

## 3. 特殊形态归因对接

- **TapTap iOS 投放微信小游戏**：玩家跳转打开微信小游戏时，启动路径参数会携带 `source=taptap`、`tap_track_id`、`tap_project_id`；服务端直接调用 `https://dcc.iem.taptap.cn/v1/deep/callback` 并带 `project_type=3` 回传打开（`event_type=10`）/注册/付费。
- **PC 原生 Windows 游戏**：监测链接使用 `{TAPTAP_DL_CLICK_ID}`（`device=4`）；玩家通过 TapTap PC 客户端启动游戏时，客户端通过系统环境变量读取 `TAPTAP_DL_CLICK_ID`（例如 C# `Environment.GetEnvironmentVariable("TAPTAP_DL_CLICK_ID")`）并上传业务服务端完成归因回传。

## 4. 30 分钟免费模拟联调流程

1. 进入 TapAD 后台 `设置 -> 游戏配置 -> 模拟联调`。
2. 填入测试手机当前登录的 **TapTap User ID** 与测试转化目标（激活 / 付费等），开启联调。
3. 系统开放 **30 分钟** 专属测试窗口：测试账号在 TapTap 站内触发广告展示、点击与下载/付费时**不产生真实扣费**。
4. 核对联调日志收到对应点击与回调成功回执后，方可开启正式投放计划。
