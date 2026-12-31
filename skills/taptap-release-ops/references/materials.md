# 素材制作与上传

先确定交付位置：本地设计成品、游戏素材库、商店资料草稿或论坛帖子。相同图片用于不同位置时，上传方法和回执不同。

## 1. 盘点规格与红线

从当前游戏取得正式名称、投放平台（是否开 PC）、目标素材位、画风和源文件。已有文件夹或压缩包可用 `materials +inspect` 检查；已有线上素材可用 `asset-library search-assets` 检索。以下为常见硬性规格（最终以 `app get-module` 实时返回的 `image_spec` / `video_spec` / `required` 为准）：

| 物料 | 所属模块与字段 | 关键规格与避坑红线 |
|---|---|---|
| **游戏图标** | `basic-info` → `icon` | ≥ 512×512，1:1 **直角方图** PNG/JPG；禁默认图标、纯白/纯黑/透明底；不要自裁圆角 |
| **横版宣传图** | `assets-upload` → `banner_4` | 16:9、≥ 1920×1080、≤ 4 MB 干净主视觉与完整游戏标题字标；**严禁残留游戏内 HUD/按钮/角标，严禁代码生硬拼贴“纯色文字+缩略图”**（会触发 `PREAUDIT` 机审拒绝） |
| **PC 竖版封面** | `windows-exclusive` → `cover_vertical` | ≥ 600×900（2:3），须含完整游戏名/Logo，同横版宣传图纯净主视觉红线（开 PC 分发时需备齐） |
| **实机截图** | `assets-upload` → `screenshots` | 3–10 张清晰实机画面，无模糊拉伸/黑边；严禁虚构不存在的玩法画面 |
| **视频 / 方图** | `assets-upload` → `trailer` / `gameplay_demo_video` / `square_promo_image` | `trailer` 与 `gameplay_demo_video` **不能复用同一个 `videoId`**；保存可玩状态或上传竖版录屏后需重读 `assets-upload` 确认是否动态变为必填 |

## 2. 制作与导出

制作宣传图时，可调用已安装的 `taptap-promo-materials`；没有该技能时，按本项目规格和确认的美术来源制作。先做能代表核心玩法的主图，再按实际要求派生横封、竖封、图标、透明 Logo 或壁纸，分别检查裁切、标题完整性与小图可读性。

实机截图与实录视频取自实际游玩画面（H5 项目可用 `taptap-cli development preview start <build-dir> --mode web --headless --json` 搭配 `preview screenshot --target viewport --burst --count 3 --check-spec screenshot` 采样，结束务必 `preview stop`）。输出时给出用途、文件、像素或时长和校验结果。

## 3. 上传到素材库

- 图片用 `taptap-cli upload <工作目录内相对路径>`（可并发上传多张）；视频按用途使用 `upload-video --scene trailer|gameplay_demo_video` 或 `asset-library +upload-video`。
- 完整保存服务端返回的 `url` 和完整 `info`（含 `size`、`format`、`width`、`height`、`image_ave.rgb`）或视频 ID；批量上传记录逐文件结果，只恢复失败项。需要验证视频可播时，用 `asset-library get-video-detail` 跟踪转码。

## 4. 写商店资料

用户要求换商店图或填写资料时：
1. 先用 `app get-module` 读目标字段、`current_value` 和现有素材顺序。
2. 按 `app save-changes` schema 写入指定槽位：图片必须原样带上返回的 `url` 和完整 `info`（缺字段或手填主色调会 400），带入刚读到的 `expected`；保留其他槽位与仍需展示的截图；视频传返回 ID。
3. 写后回读该模块（并在变更分发状态后重读 `assets-upload` 查动态必填项），核对位置、顺序、URL 或视频 ID。交付时分别说明本地导出、素材入库和草稿回填完成到了哪一步。

论坛插图或视频使用 `community-management +upload-image` / `+upload-video` 返回的社区资源，详见 [社区与公告](community.md)。
