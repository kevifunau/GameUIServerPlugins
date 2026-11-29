# GameUI for Codex

本版同步白边校验、默认补底与选择性重绘指引；需要服务端同时更新到 GameUIServer 的 `hybrid_atlas` 分支，包含 `c701735` 修复（当前交接提交 `100e074`），并由维护者在服务器上重启服务。插件发布不代表公网服务已更新或通过部署后验收。官方 GPT Image 2 默认黑洞输入、不强制原生蒙版、whole_output；干净卡片不重绘，seamless/Poisson 已禁用。

**GameUI 公网拆图 0.2.2** 适用于带插件命令的 Codex。请在运行 Codex 的机器上安装 Git 和 Node.js 22 或更高版本。安装时需要访问 GitHub，拆图时需要通过 HTTPS 访问 `47.116.142.130`。

在 Windows 终端（PowerShell 或 CMD）复制整行执行：

```powershell
cmd /c "codex plugin marketplace add https://github.com/kevifunau/GameUIServerPlugins.git --ref codex-v0.2.2 && codex plugin add gameui-hosted@gameui-hosted"
```

在 macOS / Linux 终端执行：

```sh
codex plugin marketplace add https://github.com/kevifunau/GameUIServerPlugins.git --ref codex-v0.2.2 && codex plugin add gameui-hosted@gameui-hosted
```

安装成功后新开 Codex 对话，选择「GameUI 公网拆图」，附上测试图或提供本地路径，发送「把这张游戏 UI 拆成图层，给我 PSD、素材 ZIP 和离线报告」。插件会将图片上传到 GameUI 公网服务，当前入口免填 token。

也可下载同一版本的[安装包 ZIP](https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/codex-v0.2.2/codex/0.2.2/gameui-hosted-marketplace-0.2.2.zip)和 [SHA256SUMS](0.2.2/SHA256SUMS)。手动安装步骤在 ZIP 内的 README 中。

在 Codex 对话发送 `gameui model`，从 OpenAI 官方 API 和 GameUI Image Server 中选择。默认 OpenAI 官方 API，费用由 GameUI 公网服务承担。选择会在本机保留，从下一次生成起生效。两项服务都可用于重绘和补洞。

已固定到旧版标签的用户可以让 Codex 移除名为 `gameui-hosted` 的旧市场，重新按本页的命令添加 `codex-v0.2.2` 并安装插件，再新开对话。

想直接在系统终端输入相同命令，可安装随插件发布的 CLI：

```sh
npm install -g https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/codex-v0.2.2/codex/0.2.2/gameui-hosted-cli-0.2.2.tgz
gameui model
```
