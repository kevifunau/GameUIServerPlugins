# GameUI for Codex

**GameUI 公网拆图 0.2.18** 需要带插件命令的 Codex、Git 和 Node.js 22 或更高版本。安装时访问 GitHub，拆图时通过 HTTPS 将游戏 UI 图片上传到 `47.116.142.130`。

用户明确要求全程不生图时，插件会在当前任务记录这一选择，只交付可见像素，注明无法补全的部分。较慢的本地分割可以继续运行；客户端等待超时后，使用原操作 ID 查询进度。

OpenAI 整板重绘使用服务端配置的模型，尺寸、质量、背景均为 Auto，输出 PNG。OpenAI 返回 HTTP 错误时，原操作记录会显示具体原因和上游返回的 request_id，便于定位。

全部提取后集中审核透明候选，只把待修件合板。终轮回包逐件审核，核对原始 Alpha 和摆放。

默认并行执行 OCR 测量和图像编辑 API 去字。Codex 一次规划文字与组件，服务端按计划和 OCR 数据合成可编辑文字层。组件分割按计划选择 SAM 或 RMBG，服务端根据遮挡关系推导层序。每轮补洞覆盖本轮全部已提取组件。

## 升级已有插件

跟随市场主分支的用户在终端依次执行以下两行。

```sh
codex plugin marketplace upgrade gameui-hosted
codex plugin add gameui-hosted@gameui-hosted
```

如果上次安装使用了 `--ref codex-v0.2.7` 等固定标签，或者添加的是本地解压目录，先执行 `codex plugin marketplace remove gameui-hosted`，再按下面的首次安装命令切到主分支。以后可直接使用上面两行升级。

升级后确认版本为 `0.2.18`，新开 Codex 对话，重新上传上次用的原图，再选择「GameUI 公网拆图」。

## 首次安装

```sh
codex plugin marketplace add https://github.com/kevifunau/GameUIServerPlugins.git --ref main
codex plugin add gameui-hosted@gameui-hosted
```

安装输出应显示 `0.2.18`。新开 Codex 对话，选择「GameUI 公网拆图」，附上测试图或提供本地路径，发送「把这张游戏 UI 拆成图层，给我 PSD、素材 ZIP 和离线报告」。

在 Codex 对话发送 `gameui model` 可选择 OpenAI 官方 API 或 GameUI Image Server。默认使用 OpenAI 官方 API，费用由 GameUI 公网服务承担。选择保存在本机，从下一次生图开始生效。

## 下载固定版本

需要手动安装时，下载并解压 ZIP，按包内 README 操作。[市场安装包 ZIP](https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/codex-v0.2.18/codex/0.2.18/gameui-hosted-marketplace-0.2.18.zip) · [SHA256SUMS](0.2.18/SHA256SUMS)

需要直接在终端使用 `gameui` 命令时，可安装同版本的 CLI。

```sh
npm install -g https://raw.githubusercontent.com/kevifunau/GameUIServerPlugins/codex-v0.2.18/codex/0.2.18/gameui-hosted-cli-0.2.18.tgz
gameui model
```
