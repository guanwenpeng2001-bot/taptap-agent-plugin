# 社区帖子与详情页公告

## 写作、草稿与发布

- 公告写清玩家能体验的变化、入口和生效状态。已提审的版本用“已提交审核”或“上线后可体验”；“已上线”取自商店状态。普通帖子按用户的目的撰写，如招募、攻略或活动说明。若用户只要文案，直接交付标题和正文。
- 发官方帖时先用 `community-management get-community-forum-publish-options` 核对目标论坛、身份和子版块。授权作用域与实际投递目标分别确认；`forum_bindings[].app_id` 指向目标论坛。选择接口提供的官方身份，若不可用，应说明限制并由用户决定是否改用个人身份。
- 用 `create-community-topic-draft` 建草稿，标题、`contents` 和 `forum_bindings` 位于请求顶层。`contents` 为富文本节点数组序列化后的 JSON 字符串，每段可用 `{"type":"paragraph","children":[{"text":"段落文字"}]}`。改稿用 `update-community-topic-draft`，发布用 `publish-community-topic-draft`，两者按当前契约传顶层 `draft_id` 与完整 `document`。需要恢复时先用 `get-community-topic-draft` 检查保存内容与发布状态。
- 给用户预览时交付服务端返回的 `preview_url`。若已明确授权跳过预览直接发布，核对最终文案和目标后执行。发布成功以 `moment_id` 和 `publish_url` 为凭，说明内容审核或可见状态以平台实际返回为准。

## 公告位、排期和置顶

1. 使用已发布帖的 `publish_url` 或用户给出的受支持来源链接。先用 `whats-new find-by-url` 查重；已有条目按需更新排期、上线或置顶，沿用原 `content_id`。仅要求发论坛帖时，到帖子发布回执即可。
2. 用 `whats-new get-overview` 和 `whats-new list` 读在线容量、置顶位置、现有条目的标题及到期时间。核对用途、展示期、业务时区，以及详情页或 PC 库的置顶位置。满位时列出实际占用项；只有置顶满时可仅取消指定旧条目的置顶，在线容量也满时才涉及下线。用户选定替换对象后，执行前再次核对其 ID 和标题。
3. 需要下线旧条目时用 `whats-new update-status`，回读旧条目和空位后再新建。新公告用 `whats-new create`，以已发布链接作为 `url`，公告的 `type` 和 `label_type` 均为 `announcement`。展示期用秒级 Unix 时间戳；用户选“一周”时，从实际开始时间加 604800 秒。游戏详情页置顶用 `top_types=["app_detail"]`，PC 库为 `pc_inventory`。仅调整已有条目的置顶可用 `whats-new save-top` 并核对其操作范围。
4. 用 `whats-new get` 回读链接、`status`、`invalid`、起止时间和 `top_types`；再从总览核对指定位置的 ID。若旧条目已下线而新建中断，先按来源链接查找新条目，再恢复剩余步骤。交付时给帖子链接、详情页配置状态、带时区的起止时间及旧条目处理结果。
