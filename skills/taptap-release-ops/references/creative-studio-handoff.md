# TapTap × `game-creative-studio` v3.0 双向标准交接协议

本协议打通 **宣发素材工坊（`game-creative-studio` v3.0）** 与 **TapTap 平台发版（`taptap` v4.0）**，避免重复手工搬运、尺寸返工或触发 `PREAUDIT` 机审拒绝。

## 1. 正向消费：`delivery.json` → TapTap 商店与社区槽位

执行 `verify-and-package.mjs --creative-delivery <path/to/delivery.json>` 时，脚本自动读取 `channels.taptap` 并逐项做二进制图像头解析与 SHA-256 校验：

| `delivery.json` `slot` | TapTap 目标模块与字段 | 硬规格与机审避坑校验 |
|---|---|---|
| `icon` | `basic-info.icon` | ≥ 512×512，1:1 直角方图，≤ 4MB；禁透明底、禁自裁圆角、禁默认引擎图标 |
| `banner_4` | `assets-upload.banner_4` | ≥ 1920×1080，16:9，≤ 4MB；纯净主视觉 + 完整字标；严禁游戏 HUD/按钮残留与低质拼贴 |
| `cover_vertical` | `windows-exclusive.cover_vertical` | ≥ 600×900，2:3，≤ 4MB；含完整标题字标（开启 PC 分发时必填） |
| `screenshots` / `screenshot_*` | `assets-upload.screenshots` | 3–10 张清晰实机画面，无拉伸黑边、无虚构玩法 |
| `trailer_16x9` / `trailer` | `assets-upload.trailer` | 走 `upload-video --scene trailer`；16:9 大片 PV 优先 |
| `gameplay_demo_video` | `assets-upload.gameplay_demo_video` | 走 `upload-video --scene gameplay_demo_video`；**SHA-256 严禁与 `trailer` 相同** |
| `forum_copy` | 官方论坛公告/首发长文草稿 | 去 AI 味校验，作为 `community-management` 发帖草稿输入 |

## 2. 反向派单：`creative-request.json`

当本地发版体检发现缺少 `icon`、`banner_4` 或 `screenshots < 3` 时，`verify-and-package.mjs` 自动在输出目录生成 `creative-request.json`，列出缺口槽位与 TapTap 硬红线，可直接交给 `game-creative-studio` 补产并重新验收。

## 3. Windows 安全上传约束

- `taptap-cli upload` 仅接受**当前工作目录内的相对路径**，请先将验证通过的物料复制到游戏根目录下的 `.taptap/staging/`（上传 H5 包时 `.taptap/` 会自动排除）。
- 写入 `app save-changes` 时，图片必须原样带入上传回执的 `url` 与完整 `info`（含 `image_ave.rgb`）以及刚回读的 `expected`。
