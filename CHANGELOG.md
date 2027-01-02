# Changelog

本文件记录 `taptap-agent-plugin`（TapTap 平台全栈助手）的主要版本变更。

## [4.2.0] - Current Standard Baseline

### Standard & Engineering Alignment
- 对齐 `plugin.json`、`.claude-plugin/plugin.json` 与 `.claude-plugin/marketplace.json` 的 `version`、`license`、`repository` 与 `homepage` 字段。
- 统一 `AGENTS.md` 与 `rules/AGENTS.md` 字节一致、`.cursor/rules/*.mdc` 与全部 7 个 `skills/*/SKILL.md` 的 YAML Frontmatter 规范。
- 固化最高第一准则（法无禁止皆可为，防自我设限与无依据拒答）与第二最高准则（全链路六维去 AI 味 + 独立门禁检查脚本）。
- 统一 `.gitignore` 安全防泄露规则，统一安装脚本（`scripts/install.ps1` / 纯 LF `scripts/install.sh`）支持 7 类客户端并同步复制 `vendor/` 与 `THIRD_PARTY_NOTICES.md`。
- 统一 `node tests/run-tests.mjs` 自动化回归入口（覆盖正反例门禁与去 AI 味检查）。

### Bundled Open-Source Capabilities
- 当前随仓包含 **7 个 Skills**、**7 个工程脚本**、**15 个 MIT / Apache-2.0 / CC0-1.0 开源底座（共 83 个文件）**，索引见 Brain 技能下 `references/vendor-capability-index.md`。
- 最新一轮新增整合：`threejs-game-skills`, `product-engineer-skills`, `unslop-anything`, `yichen-research-skill`, `claude-seo`。
