# GameUI for Codex

**GameUI 公网拆图 0.2.8** 需要带插件命令的 Codex、Git 和 Node.js 22 或更高版本。安装时访问 GitHub，拆图时通过 HTTPS 将游戏 UI 图片上传到 `47.116.142.130`。

本版明确了首轮 bbox 和提示点的原图坐标系，修正了蒙版接收示例，并区分了补底诊断图与可采用的生成结果。生图请求缺少目标图时，CLI 会在本地指出应填的字段。

## 升级已有插件

跟随市场主分支的用户在终端依次执行以下两行。

```sh
codex plugin marketplace upgrade gameui-hosted
codex plugin add gameui-hosted@gameui-hosted
```

如果上次安装使用了 `--ref codex-v0.2.7` 等固定标签，或者添加的是本地解压目录，先执行 `codex plugin marketplace remove gameui-hosted`，再按下面的首次安装命令切到主分支。以后可直接使用上面两行升级。

## 首次安装

```sh
codex plugin marketplace add https://github.com/kevifunau/GameUIServerPlugins.git --ref main
codex plugin add gameui-hosted@gameui-hosted
```

安装输出应显示 `0.2.8`。新开 Codex 对话，选择「GameUI 公网拆图」，附上测试图或提供本地路径，发送「把这张游戏 UI 拆成图层，给我 PSD、素材 ZIP 和离线报告」。

在 Codex 对话发送 `gameui model` 可选择 OpenAI 官方 API 或 GameUI Image Server。默认使用 OpenAI 官方 API，费用由 GameUI 公网服务承担。选择保存在本机，从下一次生图开始生效。

## 下载固定版本

需要手动安装时，下载并解压 ZIP，按包内 README 操作。[市场安装包 ZIP](https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/codex-v0.2.8/codex/0.2.8/gameui-hosted-marketplace-0.2.8.zip) · [SHA256SUMS](0.2.8/SHA256SUMS)

需要直接在终端使用 `gameui` 命令时，可安装同版本的 CLI。

```sh
npm install -g https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/codex-v0.2.8/codex/0.2.8/gameui-hosted-cli-0.2.8.tgz
gameui model
```
