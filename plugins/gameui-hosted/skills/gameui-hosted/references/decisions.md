# 当前默认：最后一次合板精修（0.4.34）

各轮保存已接纳素材。全部提取后用 peel-extracted-review 集中看图，以 peel-final-board 提交逐件精修决定。补洞仍逐轮检查。提取结束后 peel-final-board 按原尺寸RGBA合成一张透明板，只调用一次 peel-generate purpose=redraw（OpenAI 官方整板使用 size/quality/background=auto，输出 PNG）；当前Agent再通过 peel-refinement-review / peel-import-refinements 一次对应、审核及整数平移。保留raw原像素，不改Alpha、不自动缩放、不中途重复调用。失败/未知先查询，不换名字再发；任何修图兜底先取得用户同意。旧任务的迁移只读取冻结输入，不复用旧生图。以下旧逐轮精修说明不再是新任务默认。

每轮按原尺寸在深浅底色上检查独立 RGBA 素材的完整外沿。明显锯齿、毛边、杂色边、背景残片、缺口或孔洞标记 `redraw:true`，按素材 ID 记录缺陷或跳过精修的依据。

整板回包尺寸变化时仍按原始回包逐件审核。可用项填写原始 `region` 和整数 `placement`，保留回包的素材尺寸。交付报告列出实际采用重绘、沿用原提取及未通过的情况。

## 默认终轮素材审核（0.4.33 起）

本节适用于 host_iterative_peel，优先于下文历史单板导入说明。各轮保存已接纳素材；全部提取结束后，先集中复审，再由 peel-final-board 合成原尺寸透明板，只精修一次，再集中审核原件。**补洞仍逐轮看原始返回和独立下层表面，通过后才继续下一轮。**

全部提取完成后调用 `peel-refinement-review`，返回 before/after 两张汇总板和 manifest。由当前 Agent 一次完成素材对应和质量审核，不额外调用 VLM 服务。汇总板仅在深底按1:1显示，不能用它们作为交付裁片来源。每个 source_key 给出原始图片路径、哈希、素材ID、汇总偏移；匹配 region 使用完整原始回包的 xyxy 像素坐标。

提交 `peel-import-refinements <JSON>`（远程为 payload），覆盖所有 source_key/asset_id：`status` 为 accept/reject/ambiguous/missing，填写真实 `reason` 和 `issues`；采用项另给完整 `region:[x0,y0,x1,y1]` 及原图整数 `placement:[x,y]`，placement 指裁去全透明外沿之前的区域左上角。区域允许超旧槽，代码不运行固定跨槽/Alpha连通块否决；Agent明确像素归属，区域内所有RGBA原值保留，只作裁片与整数平移，不清Alpha、不自动缩放或套旧轮廓。

所有非零Alpha必须有明确区域归属，不能重叠认领；无法匹配的内容写入 `unexpected:[{source_key,region,reason}]`，保留完整原件并记录partial，不自动清理或硬塞入控件。reject/ambiguous/missing 保留原候选并记录未通过，不自动重试或修图。来源哈希、汇总板被改动、坐标非法或摆放超出原图时拒绝整批，不发布半批候选。位置/尺寸变化由Agent审核，不因旧蓝框不重合判质量失败。

再查看最终重组，问题项按需局部复核，然后 finish/deliver。未做终轮审核不能标完整通过。旧真实回包调用 peel-import-board 会返回 deferred_final_refinement_review 指引；未绑定真实调用的历史单板兼容接口不作为默认流程。任何模型输出修图兜底仍须用户明确同意。

# Remote decision contracts

模型编辑用于修复提取缺陷。若 raw 引入新问题，先核对实际输入、图片角色及 API 参数；用法无误后，如实记录模型未完成任务，不自动修补输出或再发一次编辑。针对模型新增问题的任何兜底，必须先取得用户明确同意。已有 recovery、matte、源 Alpha 恢复等工具能力不代表已获授权。正常坐标导入保持返回像素，不能借接入适配替模型修图。

以下对象直接作为 gameui_peel_run.payload；命令选项放 params。
文件均为任务相对路径；用 gameui_peel_file 下载证据并实际读图。坐标是原图像素，bbox=[left,top,right,bottom]。
ID 为字母开头、最多80位的字母/数字/下划线/短横线。source_sha256 从真实 OCR checkpoint/packet 读取，不编造。

## 明确不生图

用户明确禁止本次所有生图（包括补图和精修）时，先用 `image-api-choice`，params 为 `{ "decision": "no-generation", "user_response": "用户真实要求" }`，通过正常 revision/operation 接口记录。只禁止补图或只禁止精修时，由宿主分别限制对应用途，不将其扩大为禁止所有生成；“不要重新生成整张效果图”本身也不等于禁止已授权的拆层修复。此远程入口不接受 configure，不能自行恢复生图权限。已记录该选择时按可见像素继续，无法恢复的下层留 residual，用 peel-close 收尾并交付 partial，不编造补全。

## 文字（prepare 后、peel-init 前）

text-review 必须把每个 OCR ID 恰好分类一次（entries 或 excluded）。示例结构，实际应补全所有记录：

```json
{"source_sha256":"实际哈希","scope":{"regions":[[20,330,1055,1910]],"description":"仅前景弹窗"},"entries":[{"id":"text_007","text":"行李","bbox":[475,393,631,480],"category":"text_static"}],"excluded":[{"id":"text_001","category":"outside_ui_scene_text","reason":"底层HUD"}]}
```

entries.category: text_static / text_bound（普通文字）、image_sprite_candidate（整体美术字）、image_bitmap_font_candidate（位图字证据，不代表已构建字体）。excluded.category: outside_ui_scene_text / non_text_graphic。
漏识别数值可使用新ID并加 source:"host_visual_supplement"。可选 removal_padding 为0–64。
必须按用户目标声明 scope；runtime_scene 不替宿主推断范围。文字和资产框须完整落入一个区域；底层场景/HUD/导航排除。
可选 text-probe：`{"source_sha256":"...","scale":3,"regions":[{"id":"count_probe","bbox":[250,870,290,910]}]}`，1–16区域，scale1–4，缩放后每边最多2048；仅返回候选、不去字。

### 可选 image_api 两路去字

直接调用 prepare，params 用 `{}`。一次 prepare 内并行两路：OCR＋OpenCV 从原图输出文字重建参考 `text_elements.json`，已配置的图像编辑 API 一次选择性去字输出工作图 `ui_without_text.png`；两路共享原图、互不等待，不新增前置看图。已有旧准备产物可沿用；需要生图去字时另建任务。

去字是新增的一次计费调用，与补洞、终轮精修分别计数，不占用终轮合板那次调用。提示词擦除可用基础 Text 重建的文字，保留 Logo、美术标题、品牌图标及角色／道具内部符号；允许合理细节变化，不要求像素一致。失败或结果未知先查 `text_preparation/image-edit/call.json`、编码回包与 raw，不自动重试；OCR 失败不连带重发生图。重复 prepare 复用已保存结果。

已有实测结果可在 params 用 `reuse_preparation` 传任务内清单路径（本地 CLI 为 `--reuse-preparation`），仅限 image_api 模式。六项均须 `{path,sha256}`，文件先上传到任务内，代码校验来源像素、回包与同画布关系后绑定，新增生图计数为 0：

```json
{"source":{"path":"host/reuse/source.png","sha256":"实际哈希"},"text_elements":{"path":"host/reuse/text_elements.json","sha256":"实际哈希"},"work":{"path":"host/reuse/ui_without_text.png","sha256":"实际哈希"},"raw":{"path":"host/reuse/raw.png","sha256":"实际哈希"},"raw_response":{"path":"host/reuse/raw_response.png","sha256":"实际哈希"},"call":{"path":"host/reuse/call.json","sha256":"实际哈希"}}
```

全局模式可直接把合并规划 JSON 作为 text-review 的 payload，顶层携带 source_sha256、work_sha256、status 和可选 scope，文字决定放在 text_review 对象。保留以下独立文字 payload 格式供已有调用使用。image_api 模式的 text-review 用 `decisions` 按文字 ID 合并已有测量（与 entries 互斥），`source_sha256`/`work_sha256` 从 prepare 返回复制。每个 OCR 候选恰好分类或排除一次；无文字时允许空决定。`overrides` 仅在有依据时修正 text/bbox/quad/style/style_estimate，其余样式复用测量值；漏字放 `supplements`，新 ID 加 `source:"host_visual_supplement"` 并附内容、bbox 和类别：

```json
{"source_sha256":"从prepare复制","work_sha256":"从prepare复制","scope":{"regions":[[0,0,720,1280]],"description":"登录页UI"},"decisions":[{"text_id":"text_001","category":"text_bound","parent_id":"guest_login_button"}],"excluded":[{"text_id":"text_004","category":"non_text_graphic","reason":"品牌图案"}],"supplements":[{"id":"text_101","source":"host_visual_supplement","text":"999","bbox":[250,870,290,910],"category":"text_static"}]}
```

类别沿用上方 entries/excluded 的既有取值。text-review 绑定生图工作图并输出最终 `text_layers.json`，返回的 `work` 即 `ui_without_text.png`，直接传 peel-init；不再常规补回美术字，也不再用 OpenCV 覆盖生图结果。明显误擦先报告，不提交继续拆层。工作图与原图同画布，仅裁记录的右／下留边，不自动缩放。

新模式 prepare 已返回同版本组件规则（compact 返回规则文件与完整 OCR 文件路径，须实际读取），两路汇合后一次收齐输入再规划：组件 bbox、提示点按去字工作图，文字核对用原图。正点放可靠不透明内部，避开圆角外侧、阴影、光晕及抗锯齿边缘；完整卡片兼顾底板和人物，bbox 包住外沿与突出部分，负点排除邻件。peel-review 的文字框画在原图（annotated_source）、组件框画在工作图（annotated_work）。后续提取、补洞、终轮精修与交付不变。

## 计划

先下载并遵循 init 返回的 planning_rules_file。独立完整边框的底板单独规划；连续固定装饰合并为完整组件；普通文字不重复建图像节点。
peel-global-plan：

```json
{"nodes":[{"id":"panel","kind":"panel","description":"完整橙色框","bbox":[25,337,1050,1907],"positive_points":[[90,1780]],"negative_points":[],"backend":"sam","occluded_by":["button"]},{"id":"button","kind":"button","description":"无字旅行按钮","bbox":[363,1741,715,1880],"positive_points":[[540,1810]],"negative_points":[],"backend":"sam","occluded_by":[],"parent_id":"panel"}]}
```

kind: panel/card/button/icon/illustration/badge/decoration/logo/progress。只有真实遮挡才建 occluded_by；父子关系或外接框相交不是遮挡，无环/未知依赖。正点在框内。每个图像节点提交 `backend`（`sam`、`rmbg2` 或 `rmbg14`）和实际遮挡者 `occluded_by`。服务端由遮挡关系推导 `z_order`，数值越大越靠前。当前均无遮挡的节点可以同轮处理。
若返回 `next_action=review_plan_containment`，计划尚未冻结。一次对照原图核对 `containment_pairs` 中所有同轮套框：被挡节点的 `occluded_by` 填前景 ID；若可见轮廓彼此分离，在外框节点填 `"bbox_clear_of":{"内框ID":"原图所见的具体原因"}`。用返回的 revision 和新的 request_id 提交完整修订计划，收到 `peel_next` 后继续。
完整带框物品格或技能格用 card，bbox 取外框，正点覆盖框内底色。icon 可显式设置 include_frame 布尔值，true 保留完整框，false 只取内部前景。
默认global不逐轮重规划；用户明确dynamic时 peel-plan 使用同形 nodes 提交当前顶层。reuse_group 可记录同款候选，仍需后续视觉确认。
peel-amend-geometry（无已接纳mask/已提交轮次）：`{"reason":"看图修正","nodes":[{"id":"button","bbox":[363,1741,715,1880],"positive_points":[[540,1810]],"negative_points":[]}]}`，仅可改几何/点。

## 蒙版与整板

peel-mask-batch 的 payload 直接取 segment.result.acceptance_batch。保留返回中的批次字段（如 clip_disjoint_overlaps、round）及每项的 expand_to_mask 等参数。把 clip_to_bbox 设为 true 会将素材裁回规划框，与 expand_to_mask 互斥。正常接收时沿用返回值。
重新分割后，先核对候选。确认要替换已接纳蒙版时，在该项的 `acceptance_batch.items` 条目设置 `replace:true`，再提交批次。首次接纳保留原参数。本轮原蒙版保留在候选历史中。solid_surface/fill_holes 只用于实心素材；removal_padding(0–64)扩洞、不扩大素材alpha。
可选 surface_defect_mask（原图等大任务内遮罩）和 surface_defect_reason，仅修正审核过的小面积不透明表面缺陷。
接纳后查看 peel/round-NNN/02_final_elements.png，再提交 peel-board（覆盖本轮每个ID）：

```json
{"reason":"按钮有去字涂抹；图标合格","decisions":{"button":{"redraw":true},"icon":{"redraw":false}}}
```

只有同款同状态才填相同 reuse_group；代码再校验兼容。redraw_skipped 时不生图。
peel-import-board params 必须含 image、reason 和逐槽选择。正常采用的槽列入 accept_redraw，例如 ["tile_a"]；全部拒绝传 []，未选槽保持原候选。可选 crop、round；手动恢复另需 fallback_approval 与具体操作参数（resize、recover_matte 等）、reuse_source_alpha:[ID]、strip_source_paper:[ID]。活动轮可再次导入已复审版本，旧版本和审计保留。核对实际 accepted_slots / rejected_slots，原 alpha 复用只适合轮廓可靠的单主体。
peel-resegment：`{"nodes":[{"id":"button","negative_points":[[364,1742]],"reason":"背景泄漏"}]}`；positive_points 可替换正点；negative_mode:"replace" 替换负点，否则追加。不得改bbox/树。新候选仍用mask-batch replace:true。活动轮须在导出整板前；旧轮受原CLI依赖限制。

## 生图、补底与结束

**API 只有两类任务**：redraw 精修已有素材，OpenAI 官方终轮整板使用 size/quality/background=auto，输出 PNG，其他 RGBA 精修默认请求透明 PNG；background_fill 用 packet.input 原图加原生 repair mask，默认 opaque PNG。mask/markup 作用第一张目标且互斥，参考图放后，size/quality/background/output_format 优先用原生参数。不再默认白底套旧 Alpha、黑洞补洞、输出贴回或保护区混合。模型 raw 与编码原件保留，image 只作坐标映射视图；先审核 raw，再普通导入或 whole_output 采用。原生能力不足停止，不换模型或自动重试。

## 可选修正

计划已用 parent_id 表达层级。确需在全部提取结束后调整时，peel-layout 的 payload 使用 parents，覆盖每个已提取素材 ID，根节点取 null。例如只有面板和按钮时可提交 `{"parents":{"panel":null,"button":"panel"}}`。

peel-adopt-refinements：`{"items":[{"id":"button","file":"host/refined.png","reference":"peel/round-000/button_extracted.png","reason":"复审同一组件"}]}`，file/reference均在任务内。rect默认沿用原图绝对位置；显式传rect=[原图x,原图y,宽,高]时不得误用裁片局部坐标。确需移动时须显式allow_reposition:true。
peel-text-alpha-import：`{"source_sha256":"...","entries":[{"id":"text_007","bbox":[475,393,631,480],"mask":"host/glyph.png","mask_sha256":"实际文件哈希","reason":"审核字形alpha"}]}`，mask大小匹配bbox。简写reason将记录为宿主复审；也可显式传method、parameters对象和host_review对象。修正后重新复审finish。
peel-select params id/image/reason 选择已存在历史候选；不改state JSON。

每次修改用当前revision。断线先查operationId；相同requestId和完全相同输入返回原操作，包括失败结果；不换ID盲重试生图。

## OpenAI 遮挡补全

根据 peel-repair-packet 返回的 input 和 retained_surfaces，写明移除前景后各区域要延续的底板、材质和边框。OpenAI 补洞时，对照本轮输入，从需要延续的底板选一块无遮挡的可见材质作为参考；需要保持角色或徽标时也选取相应细节。在取包时把这些原图像素框放入 `params.reference_regions`，按顺序说明每张图的用途。参考框必须完全落在本轮蒙版外。若取包提示参考框与蒙版相交，先取无参考的包查看 mask 和 target，移开或缩小该参考框后重新取包。用 `packet.generation_params` 整体构建生成参数，再加入本轮 name 和 prompt。检查每个移除位置，确认底板材质连续，原技能格或奖励格的位置也须露出计划中的下层。以原始回包审核遮挡区域及参考细节。

## 原生透明导入契约

原生精修导入以本文开头终轮契约为准；下文单板命令仅供历史兼容。


模型新增问题先核查 API 用法；确认调用正确仍失败，只保留证据并报告。任何兜底先取得用户对具体操作的明确同意，手动恢复参数 fallback_approval 记录用户真实同意；reason 不是授权。recover_matte、reuse_source_alpha、resize、masked_native、保护区/调色及 generation-restore 均不属于默认流程。不得自动填写授权或根据 recovery.available 推定同意。

终轮 `unexpected` 的 `disposition` 默认为 unresolved（保留证据及partial）。当前Agent明确判断某区域是非素材背景时，可填 non_asset 并写真实reason；只保留原件，不把该区域导成控件，也不因淡Alpha统计自动否决质量。这不是清理Alpha，不能用该分类排除应属于素材的边缘。
