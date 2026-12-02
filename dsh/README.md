# GameUI for DeepSeek Harness

DSH 0.4.25 提供 `gameui-remote-peel` 和生图服务选择工具。看图、规划和复审由当前 DSH 助手完成，公网包直接连接托管服务。首次使用可以在新对话中附上游戏 UI 图。

每轮提取时登记需要精修的素材，全部提取完成后合成一张原尺寸透明板，一次精修并集中审核。遮挡补全仍逐轮审核。服务端需要 GameUIServer 0.4.34（分支 `hybrid_atlas`，提交 `4085c12`）。

需要 Node.js 24.9.0 或以上，以及 DeepSeek Harness `>=0.2.3-rc.1 <0.3.0-0`。当前插件版本为 **0.4.25**，对应 [GameUIServer 源码提交](https://github.com/kevifunau/GameUIServer/commit/7ad8ba2f991576a07e5ba1a89764d2cd892b1cab)。

按原尺寸检查透明边缘，发现锯齿、残边或缺口时登记精修。整板回包尺寸变化时仍逐件审核，按原始像素对应并保留可用素材。

## 安装或升级到 0.4.25

在 Harness 的「插件」页安装 0.4.25 并启用 GameUI。也可以把下面整段复制到 Harness 对话里。

```text
请用插件管理器将 GameUI 安装到当前 profile。如果已经安装，请更新到 0.4.25。安装或更新后启用 GameUI。

安装链接：
https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/dsh-v0.4.25/dsh/0.4.25/dsh-plugin-gameui-0.4.25.tgz

确认 0.4.25 已启用并生效后，只回复“GameUI 0.4.25 已启用”，然后结束本轮。只使用插件管理器，请勿运行终端命令、测试服务连通性、创建测试任务或显示拆图服务器地址。如果插件管理器提示需要重启，请告诉我并结束本轮。
```

## 选择生图 API

启用 0.4.25 后，新开对话，单独发送 `gameui model`。选择「OpenAI 官方 API」或「GameUI Image Server」，插件会保存选择，供后续遮挡补全和素材精修使用。发送 `gameui model --show` 可核对当前设置。选择服务无需附图，也不会发起生图请求。

## 在新对话里拆图

确认插件已启用后，打开一个新对话，附上原始游戏 UI 截图。如果是升级后重试，请重新附上之前的原截图。然后发送下面这段。

```text
请用 GameUI 拆解我附上的原始游戏 UI 截图，保留各元素的原始位置和尺寸。

完成后，请把分层 PSD 和素材包 ZIP 下载到本机，并给我两个文件的保存路径。如果有漏拆或需要手工处理的部分，请一并列出。
```

遇到服务繁忙，稍后重试。
