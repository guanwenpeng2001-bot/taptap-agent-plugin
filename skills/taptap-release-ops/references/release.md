# 版本与审核

## 1. 按项目形态取得目标包（与官方发版子页对齐）

首次发版或不确定形态差异时，先对照官方总手册 `https://developer.taptap.cn/docs/create/index.md`；新建游戏草稿时 `package_type`（`h5` / `mini_app` / `apk` / `windows`）一经确定不可跨类型替换。

| 项目与意图 | 执行路径与官方子页 |
|---|---|
| **Maker / Spark 项目（提交构建）** | 用 `maker://status` 或 `maker_status_lite` 核对显式项目目录。检查工作区、暂存区、未推送提交和本次文件清单。用 `maker_build_current_directory` 指定 `target_dir`、`files` 和提交说明（配套资源与元数据一起提交）。分别记录本地提交、远端推送和构建回执；平台构建后可能追加远端提交。子页：`https://developer.taptap.cn/docs/create/mini-app-maker.md` |
| **Maker 项目（手机自测）** | 对同一目录调用 `generate_test_qrcode`，交付可扫描二维码并记录游戏版本和自测版本 ID。只请求本地预览时遵循项目预览流程。 |
| **H5 游戏（`h5`）** | 确认实际构建产物目录（根下含可运行 `index.html` 且无 `tap`/`wx` 小游戏运行时，避免把含 `game.json` 元数据的 H5 误判为 `mini_app`）。首次打包前若未接入云存档/排行榜/成就，必先弹出选择建议。用 `upload-h5-package <build-dir-or-zip> --screen-orientation <0\|1>` 上传，可用 `test-qr-code` 生成自测码；创建后默认仅开通 `MOBILE`，需在 `platform-status` 两阶段追加 `PC_OFFICIAL`。 |
| **Tap 小游戏（`mini_app`）** | 含 `game.json` 目录或 ZIP（≤ 20 MB），用 `upload-mini-app-package`。子页：`https://developer.taptap.cn/docs/create/mini-app-maker.md` |
| **Android APK / PC Windows** | 按类型使用 `upload-apk` 或 `upload-pc-package`（PC 需核对单槽 `"0"` / 双分支 `"1"+"2"` 绑定与最低配置）。子页：`https://developer.taptap.cn/docs/create/apk.md` / `https://developer.taptap.cn/docs/create/windows.md` |
| **提审已有包** | 先查 `app list-packages` 核对可绑定候选与当前绑定，直接复用已核实的目标包，无需重复构建上传。 |

> **新建游戏防坑**：`app create` 须传 `--dev-id`、`title`、`category`（16 个合法枚举之一：`rpg`/`casual`/`action`/`strategy`/`simulation`/`trivia`/`arcade`/`adventure`/`sports`/`racing`/`puzzle`/`educational`/`music`/`word`/`board`/`card`）与 `package_type`。检查回执 `package_type_saved === true`；若为 `false`，保留原 `app_id` 调 `package-management recover-package-type-declaration` 补存，不要重复建游。

## 2. 绑包、整版体检与提交审核

1. **定位草稿版本**：用 `app list-versions` 定位当前资料版本，再用 `app get-version` 读取状态和 revision。若需新草稿，按当前 `app create-draft` 契约从本游戏创建并回读。目标版本已在审时，核实审核事件和绑定；更换在审包涉及撤回时，必须先向用户说明影响。
2. **核对包体就绪状态**：
   - **Maker / Spark**：用 `package-management list-spark-versions` 对照本次构建的时间与版本，用 `app list-packages` 传 `{"package_types":["spark"]}` 确认候选为 `ready`。区分展示版本、自测版本 ID、Spark 包号和审核单号；新构建刚结束列表未出现时，等待后只读重查，无法对应时保留待绑定状态。
   - **H5 / 小游戏 / APK / PC**：用 `app list-packages` 确认目标 `package_id`（字符串，勿用上传阶段 `artifact_id`）为 `ready`。
3. **绑定包体（先 `--dry-run` 再写入 + 回读）**：
   - **Spark**：给 `app +bind-spark-version` 传候选的 `package_id` 原值作为 `version_code`，原样带入刚读到的 `package_slots.main.expected`。先 `--dry-run`，再用返回 apply 参数与同一幂等键执行，验收字段为 `currentMainPackage.spark_version_code`。
   - **其他包型**：给 `app select-package` 传对应槽位（H5 / 小游戏 / APK / Maker 均绑 `main` 槽；H5 即使开 PC 分发也只绑 `main` 槽不绑 `windows` 槽）、`package` 与原样 `expected`（仅首次空槽为 `{"kind":"none"}`），写后回读 `app list-packages`。已有绑定正确则跳过写入。
4. **整版体检与资料保存**：
   - 绑包后优先跑 `app +readiness --json` 一次性拿齐资料缺项、资质、隐私进度和阻塞项。
   - 读取资料仅用 9 个合法 `module_id`：`basic-info`、`assets-upload`、`profile-promotion`、`windows-exclusive`、`platform-status`、`release-settings`、`package`、`developer-info`、`other-settings`。
   - 跨模块字段可合并进同一个 `changes` 数组（每批 ≤ 10 条）调用 `app save-changes`，每条必带刚读到的 `expected`（首次为空传 `null`，不传 `""` 或 `[]`）。遇到 409/`stale` 重读最新值，绝不自动 `force: true` 覆盖。适龄分级走 `qualification save-age-grade`，商店标签需在控制台修改。
5. **快照、预检与送审**：
   - 用 `app prepare-review-snapshot` 检查草稿中会一并送审的改动，已有无关待审修改先向用户厘清范围。
   - 对同一草稿执行 `app precheck-review`，分别核对业务阻断（blockers）、警告和预审结果。上线档期规则：**「发布到 TapTap」默认过审自动上线；「只提审」沿用已授权档期，无授权档期则按手动发布提审**；预检与提交必须使用同一份 `REVIEW_DATA` JSON。
   - 处理全部阻断并向用户展示版本、包体、各端开放状态与上线安排获明确确认后，执行 `app submit-review`，保存审核单号。提交超时先读版本和最近审核事件，不盲目重提。
6. **回执**：提审接口明确受理后立即报告版本、审核单号并附已有测试二维码，不等待 Git 同步。仅在提交结果不明或用户要求跟进时，用 `app get-version` 和 `review_submitted` 事件核对。涉及源码时另列提交 SHA、远端状态和构建结果。
