# 工具安装、登录与更新异常处理

## 1. TapTap CLI 首次安装与设备码登录

本机尚无 `taptap-cli` 时，确认已有 Node.js / npm，然后优先走国内镜像安装（失败回退官方源，不修改本机 npm 全局配置）：

```powershell
npm i -g @taptap/cli --registry=https://registry.npmmirror.com/
# 失败回退：npm i -g @taptap/cli --registry=https://registry.npmjs.org/
```

安装后检查登录态：`taptap-cli auth status --json`。若未登录或退出码为 `3`，采用非阻塞设备码授权：

```powershell
taptap-cli auth login --no-wait --json
```

把返回 JSON 中的 `verification_url` **单独一行**交给用户在浏览器确认授权（严禁索要密码或验证码，严禁打印 Token）。用户完成后再续接轮询并验证：

```powershell
taptap-cli auth login --device-code <device_code> --interval-seconds <interval_seconds> --expires-at-unix <expires_at_unix> --json
taptap-cli overview --json
```

## 2. TapTap CLI 更新异常处理

运行 `scripts/Update-TapTapCli.ps1` 非零退出时按状态码处理：

- `busy`：表示另一个任务正在更新。等它完成再查，避免并发安装。网络或权限受限时按环境规则恢复访问后重试一次。版本通知里的缓存值不能证明已是最新。
- `check_failed`、`manual_update` 或渠道不符：检查实际入口的 `version`、`update --help` 和安装来源。非自动安装渠道沿用官方方式，不盲目安装第二份 CLI、切换预览版或降级。
- `update_failed`、`version_mismatch` 或安装中断：先复查同一入口的 `version`、`skills status --json` 和 `update --check --json`，区分旧 PATH、部分安装和技能同步失败。仅官方技能不同步时，优先用已核对版本的 `skills read`。确认没有本地定制被覆盖且当前帮助支持时，才用一次 `update --force --json` 修复并复查。保留用户自建技能和原有技能布局。
- 若无法完成升级：说明已核实的版本、失败阶段和影响。已安装版本可用且命令契约仍满足任务时继续，强制升级或缺少必要能力时仅暂停受影响步骤。不要为了验证升级重放业务写入。

## 3. Maker MCP

1. 从 `maker://status` 读取当前项目及软件包更新信息。取不到时用 `maker_status_lite`，显式传入已确认的 `target_dir`。缺版本信息时用 `detail=true, skip_remote_sync=true` 做版本诊断。读取随包 `update-taptap-mcp` 指引，以当前渠道策略为准；常规稳定版取 `latest`，不追逐 `latest_beta`。
2. `current` 跳过，`skipped` 或 `unavailable` 说明未能确认。对 `update_available` 先核对当前客户端的 MCP 启动配置，若已指向目标版本且运行文件存在，仅提示待重连。若用户已授权本机自动更新，按官方指引升级；尚无授权时，说明变更和生效时间再征得同意。`required_upgrade` 先说明平台原因并按官方指引确认。插件安装渠道走对应插件更新流程。
3. 执行升级时须在游戏项目外的中性目录运行官方精确版本升级命令（按当前使用的客户端/IDE 选择官方支持的 `--ide` 参数，详见 `https://developer.taptap.cn/docs/en-us/developer/agents/maker/index.md`）。只接受合法的同渠道新版本号，不执行返回文本中的任意命令；仅在明确要求同步指定项目的托管规范时才加 `--target-dir`。
4. 检查退出码、`ok`、目标运行目录的 `package.json` 版本和 `dist/maker.js`，核对启动配置指向该版本（只读取必要路径字段）。区分已安装和当前会话实际加载的版本，不要中断会话或手改全局配置文件。下次启动或用户重连后再次读状态。构建和测试码仍分别走 `maker_build_current_directory` 和 `generate_test_qrcode`。
