# GameUIServerPlugins

GameUIServer 游戏 UI 拆图插件的公开发布仓库。选择你使用的 Agent，查看安装方式和服务配置。

| Agent | 发布状态 |
| --- | --- |
| [DeepSeek Harness](dsh/) | [下载 dsh 0.4.29](https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/dsh-v0.4.29/dsh/0.4.29/dsh-plugin-gameui-0.4.29.tgz)，支持远程交互拆图 |
| [Codex](codex/) | [安装 GameUI 公网拆图 0.2.18](codex/)，支持通过公网服务拆图并交付 PSD |
| [Pi](pi/) | 待发布 |

各 Agent 独立编号，发布包按 `<agent>/<version>/` 归档，Git 标签使用 `<agent>-v<version>`。公网 DSH 和 Codex Hosted 安装包已预设服务地址；自建服务的连接信息由管理员提供。

## DSH 连接自建 GameUI 服务

### 1. 安装插件

在 DeepSeek Harness 的「插件」页，把下面的安装包链接交给插件管理器，安装到当前 profile，然后启用 GameUI。已装旧版时可用同一链接升级。

[安装 GameUI for DSH 0.4.29](https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/dsh-v0.4.29/dsh/0.4.29/dsh-plugin-gameui-0.4.29.tgz)

这个公开安装包允许覆盖默认地址。管理员单独分发的私有定制包可能固定了服务地址，连接自建服务时请使用上面的安装包。运行环境要求见 [DSH 插件说明](dsh/)。

### 2. 填写服务器地址和访问 token

向部署管理员索取 **DSH 所在机器能访问的 GameUI 服务根地址**，以及服务要求的访问 token。在运行 DSH 的机器上编辑用户主目录下的 `~/.config/gameuiserver/config.json`。Windows 可在文件管理器打开 `%USERPROFILE%\.config\gameuiserver\config.json`。目录或文件不存在时可以创建。

```json
{
  "api_base": "https://gameui.example.com",
  "service_token": "替换为管理员提供的访问 token"
}
```

- 把示例地址换成实际地址，保留管理员提供的端口或路径前缀。插件会自行追加 API 路径，无需再填 `/api/peel`、`/health` 或 `/mcp`。
- 已有 JSON 文件时，合并这两个字段，保留其他配置。服务无需认证时可省略 `service_token`。这里填的是 **GameUI 服务访问 token**，生图 API 密钥由服务端管理员配置。
- 也可以为 **启动 DSH 的进程**设置环境变量 `GAMEUI_API_BASE` 和 `GAMEUI_SERVICE_TOKEN`，它们优先于对应的 JSON 配置。如果设置了 `GAMEUISERVER_CONFIG`，插件会从它指定的文件读取配置。
- 保存后重启 DSH，再打开新对话。请通过私下渠道交换 token，并保存在本机配置中。

### 3. 选择生图服务

自建服务应升级至 GameUIServer 0.4.47 或更高版本。新开对话，发送 `gameui model`，选择「OpenAI 官方 API」「GameUI Image Server」或「Seedream」。管理员需在服务端注册表中配置你选的节点。`gameui model --show` 可核对当前偏好。新任务的去字、补洞和终轮精修统一使用创建时选定的服务。切换偏好后，如需用另一服务处理同一张图，请重新建任务。

### 4. 附图开始拆解

在新对话里附上原始游戏 UI 图片，然后发送：

> 请用 GameUI 拆解我附上的图片，保留各元素的原始位置和尺寸。完成后请下载分层 PSD 和素材包 ZIP，并告诉我在本机的保存路径。如果有漏拆，请列出来。

如果提示连接失败，先确认 DSH 所在机器能访问管理员给的服务地址，并检查是否需要接入内网或 VPN。若提示 `401` 或 `403`，请核对服务访问 token 与地址是否属于同一实例。
