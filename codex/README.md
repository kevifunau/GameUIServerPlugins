# GameUI for Codex

**GameUI 公网拆图 0.1.0** 适用于带插件命令的 Codex。请在运行 Codex 的机器上安装 Git 和 Node.js 22 或更高版本。安装时需要访问 GitHub，拆图时需要通过 HTTPS 访问 `47.116.142.130`。

在 Windows 终端（PowerShell 或 CMD）复制整行执行：

```powershell
cmd /c "codex plugin marketplace add https://github.com/kevifunau/GameUIServerPlugins.git --ref codex-v0.1.0 && codex plugin add gameui-hosted@gameui-hosted"
```

在 macOS / Linux 终端执行：

```sh
codex plugin marketplace add https://github.com/kevifunau/GameUIServerPlugins.git --ref codex-v0.1.0 && codex plugin add gameui-hosted@gameui-hosted
```

安装成功后新开 Codex 对话，选择「GameUI 公网拆图」，附上测试图或提供本地路径，发送「把这张游戏 UI 拆成图层，给我 PSD、素材 ZIP 和离线报告」。插件会将图片上传到 GameUI 公网服务，当前入口免填 token。

也可下载同一版本的[安装包 ZIP](https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/codex-v0.1.0/codex/0.1.0/gameui-hosted-marketplace-0.1.0.zip)和 [SHA256SUMS](0.1.0/SHA256SUMS)。手动安装步骤在 ZIP 内的 README 中。
