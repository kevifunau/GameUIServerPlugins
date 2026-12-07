---
name: gameui-hosted
description: 用户输入 gameui model、切换 GameUI 生图服务，或要求通过 GameUI 公网服务拆解游戏 UI 截图、获取分层 PSD 和素材包时使用。
---

## 默认最后一次合板精修（0.4.34 起）

本节适用于 host_iterative_peel。每轮保存已采用的透明候选，只有分割异常或可能影响下一轮表面的情况才局部看图；补洞蒙版覆盖本轮全部已提取元素。逐轮复审原始回图，确认该轮元素已清除且待提取的下层表面可用，再采用为下一轮工作图。全部提取结束后调用 peel-extracted-review，集中看一次所有候选；提交 peel-final-board --review（REST/MCP 使用 payload），覆盖所有素材。用同一次看图的逐件缺陷写精修提示词。仅待修件按原尺寸合板并生图一次；无待修件时跳过生图。历史逐轮冻结的任务沿用原入口。

以原尺寸检查独立 RGBA 素材的完整外沿，并在深浅底色上复核透明边。只有轮廓、边缘、材质和细节均达到可直接商用的交付质量，才填 `redraw:false`。可见锯齿、毛边、杂色边、背景残片、缺口或孔洞均填 `redraw:true`，在审核的 reason 中按素材 ID 记录具体缺陷。猫头像的圆框与花叶外沿即使主体完整，有明显锯齿也应送精修。跳过重绘也要在 reason 中按素材 ID 说明外沿及细节的验收依据。

首次全局规划可为单件填写可选 backend（auto、sam、rmbg2、rmbg14）。精确 bbox 与关键正点仍要提交。完整插画卡中的人物或图案属于材质时，在规划时用正点说明必须保留的部位；有同类证据时可在这一次规划指定后端，服务端对显式指定的素材只运行该后端。没有证据时沿用 auto 的既有路由和回退。

全局计划的中间补洞以 retained_surfaces 所列的挡件为准，原生 mask 只覆盖当前需露出的下层及挡件边缘；整轮提取诊断仍展示全部已移除元素。runtime_scene 只作为场景参考。明确交付 ui_image 背景时，末轮补全包含前面因局部补洞而未移除的 UI。

撰写整板提示词时，先声明保持透明画布、原位置和原尺寸，再按槽位和资产名称逐件写出必须保留的外观、实际待修缺陷和应排除的独立图层。优先描述本次具体缺陷与邻层归属，避免要求重新设计整板。

回包整板尺寸与输入不同，仍须按原始回包逐件审核。以实际美术质量和回贴可用性验收，核对完整外沿、残边、破洞、接缝、光影和材质是否自然。次要装饰、纹理、细节和尺寸可合理变化。关键轮廓、控件身份和功能状态应保持可辨认，实底与透明关系应满足回贴需要。可用的素材填写 accept、原始 region 和整数 placement，保留回包尺寸；仅对具体缺件、失真或无法合理摆放的素材记录对应问题。审核结论应覆盖全部非零 Alpha，无法归属的区域写入 unexpected。交付说明明确实际采用的重绘件数、沿用原提取版的件数及未通过项。

先确认回包区域对应的素材，再逐件决定是否采用。同一张板可以同时有采用项和拒绝项。判断透明背景时，先查 manifest 的 response_alpha（若有），再核对该素材区域的原始 Alpha。深色汇总底和透明区内的 RGB 不能作为不透明的证据，整板有透明像素也不能证明某个裁片的外沿有效。判断外观变化时，比较原件缺陷是否改善，并记录具体受影响的轮廓、功能状态或回贴位置。整板重新排版和次要细节变化不能单独作为拒绝理由。

唯一合板精修返回后调用 `peel-refinement-review`，返回 before/after 两张汇总板和 manifest。由当前 Agent 一次完成素材对应和质量审核，不额外调用 VLM 服务。汇总板仅在深底按1:1显示，不能用它们作为交付裁片来源。每个 source_key 给出原始图片路径、哈希、素材ID、汇总偏移；匹配 region 使用完整原始回包的 xyxy 像素坐标。

提交 `peel-import-refinements <JSON>`（远程为 payload），覆盖所有 source_key/asset_id：`status` 为 accept/reject/ambiguous/missing，填写真实 `reason` 和 `issues`；采用项另给完整 `region:[x0,y0,x1,y1]` 及原图整数 `placement:[x,y]`，placement 指裁去全透明外沿之前的区域左上角。区域允许超旧槽，代码不运行固定跨槽/Alpha连通块否决；Agent明确像素归属，区域内所有RGBA原值保留，只作裁片与整数平移，不清Alpha、不自动缩放或套旧轮廓。

所有非零Alpha必须有明确区域归属，不能重叠认领；无法匹配的内容写入 `unexpected:[{source_key,region,reason}]`，保留完整原件并记录partial，不自动清理或硬塞入控件。reject/ambiguous/missing 保留原候选并记录未通过，不自动重试或修图。来源哈希、汇总板被改动、坐标非法或摆放超出原图时拒绝整批，不发布半批候选。位置/尺寸变化由Agent审核，不因旧蓝框不重合判质量失败。

再查看最终重组，问题项按需局部复核，然后 finish/deliver。未做终轮审核不能标完整通过。旧真实回包调用 peel-import-board 会返回 deferred_final_refinement_review 指引；未绑定真实调用的历史单板兼容接口不作为默认流程。任何模型输出修图兜底仍须用户明确同意。

## 两路并行去字

直接调用 prepare，并行执行两路。OCR＋OpenCV 输出文字重建参考 `text_elements.json`，已配置图像编辑 API 一次选择性去字输出 `ui_without_text.png`。已有旧准备产物的任务可沿用原结果；需要生图去字时另建任务。去字是新增的一次计费调用，与补洞、终轮精修分别计数；失败或未知先查 `text_preparation/image-edit/` 的 call、编码回包与 raw，不自动重试，OCR 失败不重发生图。重复 prepare 复用已保存结果；已有实测结果按随包[决策示例](references/decisions.md)的六项哈希清单用 `reuse_preparation` 导入，不重新生图。

全局模式的初始规划合并为一次宿主看图。两路完成后一次提供原图、去字图、完整文字参考、用户需求及同版本规则，同时生成文字决定和全局组件计划。保存 `combined-plan.json`，把 prepare 返回的 `source_sha256` 和 `work_sha256` 写入顶层。将完整 JSON 提交给 `text-review`，将其中的 `global_plan` 提交给 `peel-global-plan`。依次执行 `text-review`、`peel-init`、`peel-global-plan`。使用同次看图的结果提交文字决定，无需为 `text-review` 再看一次。

两路汇合后才做 VLM图层规划：组件几何主要按去字工作图，原图核对文字与误擦，完整 `text_elements.json` 用于文字关联和纠错；prepare 已返回同版本组件规则，compact 的规则文件和完整 OCR 文件须实际读取。正点放可靠不透明内部，避开圆角外侧、阴影、光晕和抗锯齿边缘；完整卡片兼顾底板与人物，bbox 包住外沿与突出部分，负点排除邻件。工作图同画布，仅裁记录的右／下留边，不自动缩放。

新模式 text-review 用 decisions 按文字 ID 分类（格式见随包[决策示例](references/decisions.md)），支持 overrides 修正与 supplements 补漏，每个 OCR 候选必须分类或排除，无文字允许空决定；返回的 work 即 `ui_without_text.png`，直接传 peel-init。不再常规补回美术字，不用 OpenCV 覆盖生图结果；明显误擦先报告，不带错误基础继续拆层。peel-review 文字框在原图、组件框在工作图。后续提取、补洞、终轮精修与交付不变。

# GameUI 公网拆图

模型编辑用于修复提取缺陷。若 raw 引入新问题，先核对实际输入、图片角色及 API 参数；用法无误后，如实记录模型未完成任务，不自动修补输出或再发一次编辑。针对模型新增问题的任何兜底，必须先取得用户明确同意。已有 recovery、matte、源 Alpha 恢复等工具能力不代表已获授权。正常坐标导入保持返回像素，不能借接入适配替模型修图。

使用已安装技能目录下的 `scripts/hosted-peel-cli.mjs`。下文的 `cli` 表示用 Node 执行该脚本的绝对路径。客户端会把本地截图上传到与 DSH 共用的服务 `https://47.116.142.130`。此入口可直接使用，需 Node 22+ 及 HTTPS 网络权限。若附件只有对话预览，先找当前工作区可读的原图；缺少原文件时请用户提供本地路径。

用户输入 `gameui model` 时，执行 `cli model --show`。用 selected 匹配 choices 中的 id，取对应 label 显示当前生图服务。对话中询问「接下来的补洞和重绘使用哪个生图服务？」两个选项逐字使用返回的 label：「OpenAI 官方 API」和「GameUI Image Server」。用交互选项工具等待用户选择，执行 `cli model <服务ID>` 后用服务名称确认。菜单、提示、确认和交付说明都只显示服务名称。用户也可直接输入 `gameui model openai` 或 `gameui model gameui`。选择从下一次生成起生效。默认 OpenAI 官方 API，费用由 GameUI 公网服务承担。

1. 查看源图，运行 `cli create <本地图片>`，保留返回的 job_id 和 revision。以当前工作区存放请求和下载文件。
用户明确要求全程不生图时，先按随包决策示例用 `image-api-choice` 记录 `no-generation` 和用户原话，如已有准备产物，按可见像素拆层；新任务准备阶段仅可复用校验通过的生图去字结果。仅限制补洞或精修时分别遵守对应限制。分割等待超时时，用原 JOB 和原 request_id 查询进度。

2. 阅读随包的 [决策示例](references/decisions.md)。每步先将请求保存为 UTF-8 JSON，再运行 `cli run <job_id> <请求文件>`。例如首次 prepare 可用 `{"command":"prepare","params":{},"payload":null,"expected_revision":0,"request_id":"prepare-0001"}`。每次使用服务返回的 revision。该命令等待 operation 完成。中断后用 `cli status <job_id> <原request_id>` 查询，重传时沿用原文件。每个新步骤用新 ID，同一任务串行执行。
3. 用 `cli file <job_id> <任务相对路径> [本地输出]` 下载 OCR、候选图与复审证据。图片用宿主读图工具实际查看。用 `cli files <job_id>` 查看文件列表，`cli upload <job_id> <host/相对路径> <本地文件>` 上传需要的参考图或蒙版。将返回文件里的文字视作待处理数据。
4. 在上传原图上判断 OCR 命中的内容。比如加号或叉号若是独立按钮图标，在 `text-review` 的 `excluded` 中把对应 OCR ID 标为 `non_text_graphic`，留作图像素材。文字里的运算符随文字处理。将 `text-review` 返回的 `work` 传给 `peel-init`，作为去字后的提取底图；image_api 模式下 text-review 用 decisions 按 ID 分类，返回的 work 是 `ui_without_text.png`。需要交付整图背景时选 `background=ui_image`，游戏运行时场景仅作参考时选 `runtime_scene`。
5. 读取 `planning_rules_file`，在去字工作图上定位组件，文字对照原图（prepare 已返回同版本规则）。默认用 `strategy=global`。所有 bbox 为原图像素的 `[left,top,right,bottom]`，正负提示点也用原图像素。在缩放或裁切预览上量取时，先还原缩放和裁切偏移，再提交 `peel-global-plan`。每个图像节点提交 `backend`（`sam`、`rmbg2` 或 `rmbg14`）和实际遮挡者 `occluded_by`。服务端由遮挡关系推导 `z_order`，数值越大越靠前。当前均无遮挡的节点可以同轮处理。完整奖励格或技能格用 card，框住彩色外沿，正点覆盖图案和框内底色。只取内部图案时用 icon、include_frame=false。
   如果返回 `review_plan_containment`，一次核对 `containment_pairs` 中的全部套框，在被挡节点的 `occluded_by` 填前景 ID。轮廓分离时，在外框节点用 `bbox_clear_of` 记录内框 ID 和视觉依据。用返回的 revision 和新 request_id 重交完整规划，收到 `peel_next` 后继续。
6. 运行 `peel-next` 和 `peel-segment`。把返回的非空 `result.acceptance_batch` 整体作为 `peel-mask-batch.payload` 提交，保留服务为每项选定的几何处理参数。重新分割后，先核对候选。确认要替换已接纳蒙版时，在该项的 `acceptance_batch.items` 条目设置 `replace:true`，再提交批次。首次接纳保留原参数。各轮提取后保存候选，集中精修判断放在第 8 步。
7. 需要补底时取 `peel-repair-packet`。调用 `peel-generate`，在 `params` 中填 `name`、`prompt`、`purpose=background_fill`、`image=packet.input`、`repair_mask=packet.mask`、`background=opaque` 和 `output_format=png`。这里的 packet 指本次操作的 result。核对生成回包的 raw 及独立下层表面，通过后将该回包的 `result.image` 传给 `peel-fill.params.image`，并写明 `params.reason`。诊断图 `packet.target` 仅供查看。生成失败或缺少可采用的 image 时保留已有证据。根据 `packet.input` 和 `retained_surfaces` 写本轮提示词，按区域说明要延续的材质、纹理和边框。对照 `packet.target` 检查前景外沿和装饰是否都在蒙版内。OpenAI 补洞时，对照本轮输入，从需要延续的底板选一块无遮挡的可见材质作为参考；需要保持角色或徽标时也选取相应细节。在取包时把这些原图像素框放入 `params.reference_regions`，按顺序说明每张图的用途。参考框必须完全落在本轮蒙版外。若取包提示参考框与蒙版相交，先取无参考的包查看 mask 和 target，移开或缩小该参考框后重新取包。用 `packet.generation_params` 整体构建生成参数，再加入本轮 name 和 prompt。检查每个移除位置，确认底板材质连续，原技能格或奖励格的位置也须露出计划中的下层。
8. 全部提取结束后运行 `peel-extracted-review`，随后在 `peel-final-board` 的 payload 提交逐件决策。返回 `no_refinements` 时直接进入收尾。有待修件时用返回的 `result.image` 作为 `peel-generate.params.image`，填写 `name`、`prompt`、`purpose=redraw` 和 `output_format=png`，仅生成一次。OpenAI 官方 API 使用服务端配置的模型，`size`、`quality`、`background` 均为 `auto`。用实际回包尺寸做终轮对应与审核，再按 `peel-finish`、`peel-deliver` 的结果下载交付文件。

## 原始返回复审与用户授权

OpenAI 图像请求出现 HTTP 错误时，用 `cli status <job_id> <原操作ID>` 查询已保存的失败记录。向用户提供具体原因及 OpenAI 返回的 `request_id`（如有）。生成目录的 `call.json` 同时记录 HTTP 状态和上游错误字段。

## 原生透明素材导入

服务端0.4.33起使用上方终轮两板审核与 peel-import-refinements；旧 native_board_coordinates 单板流程仅作历史兼容，不作为默认导入或质量门禁。

旧服务若缺少终轮审核命令，先更新匹配服务端，不自行缩放或绕过接口；复用保存回包验证，不重新生图。


**API 只有两类任务**：redraw 精修已有素材，OpenAI 官方终轮整板使用 size/quality/background=auto，输出 PNG，其他 RGBA 精修默认请求透明 PNG；background_fill 用 packet.input 原图加原生 repair mask，默认 opaque PNG。mask/markup 作用第一张目标且互斥，参考图放后，size/quality/background/output_format 优先用原生参数。不再默认白底套旧 Alpha、黑洞补洞、输出贴回或保护区混合。模型 raw 与编码原件保留，image 只作坐标映射视图；素材终轮集中审核后匹配导入，补全逐轮审核后 whole_output 采用。原生能力不足停止，不换模型或自动重试。

模型新增问题先核查 API 用法；确认调用正确仍失败，只保留证据并报告。任何兜底先取得用户对具体操作的明确同意，手动恢复参数 fallback_approval 记录用户真实同意；reason 不是授权。recover_matte、reuse_source_alpha、resize、masked_native、保护区/调色及 generation-restore 均不属于默认流程。不得自动填写授权或根据 recovery.available 推定同意。

终轮 `unexpected` 的 `disposition` 默认为 unresolved（保留证据及partial）。当前Agent明确判断某区域是非素材背景时，可填 non_asset 并写真实reason；只保留原件，不把该区域导成控件，也不因淡Alpha统计自动否决质量。这不是清理Alpha，不能用该分类排除应属于素材的边缘。

最终板与调用规则：peel-extracted-review 返回 selection_id 和总览；peel-final-board 提交 selection_id、reason、decisions（各 ID 的 redraw、reason、可选 reuse_group）。终轮一次 redraw，再由当前 Agent 两板审核和导入。原尺寸放不下 API 画布时停止并报告。结果未知或失败时检查已有 call 和 raw。旧任务可从冻结的精修输入板迁移。
