# GameUI for DeepSeek Harness

当前公开版本为 **0.4.10**，需要 Node.js 24.9.0 或以上，以及满足 `>=0.2.2-rc.1 <0.3.0-0` 的 DeepSeek Harness。交互拆图由 Harness 识图、规划和逐轮复审，GameUIServer 执行分割、生图和导出。

## 安装

在已启用插件管理器的 Harness 对话里发送下面这句话。

> 请将 https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/dsh-v0.4.10/dsh/0.4.10/dsh-plugin-gameui-0.4.10.tgz 安装到当前 profile，并启用 GameUI 插件。

## 连接服务

向服务管理员领取 HTTPS 服务根地址和服务访问令牌，在运行 Harness 的电脑上把下面两项填写到 `~/.config/gameuiserver/config.json`。已有配置可直接合并这两项。

```json
{
  "api_base": "https://gameui.example.com",
  "service_token": "<管理员提供的服务访问令牌>"
}
```

将示例域名替换为实际地址。也可用 `GAMEUI_API_BASE` 和 `GAMEUI_SERVICE_TOKEN` 设置这两项。保存后重新加载插件或重启 Harness。交互拆图使用服务端生图配置；只有选择自主拆图时才需要另配个人生图接口。

## 首次拆图

附上一张游戏 UI 截图，并告诉助手：

> 用 gameui-remote-peel 拆这张图，逐轮检查，最后把 PSD、ZIP 和逐轮报告下载到本机，并列出未解决项。

成功建任务后，`gameui_peel_create` 返回 `job_id` 和 `revision`。如果返回 401，核对服务访问令牌并重新加载插件。

## 版本记录

**0.4.10** 为首个公开归档版，远程交互请求支持 Bearer 服务令牌。客户端代码来自 GameUIServer 提交 `c39ca92`。
