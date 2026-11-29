# Remote decision contracts

以下对象直接作为 gameui_peel_run.payload；命令选项放 params。
文件均为任务相对路径；用 gameui_peel_file 下载证据并实际读图。坐标是原图像素，bbox=[left,top,right,bottom]。
ID 为字母开头、最多80位的字母/数字/下划线/短横线。source_sha256 从真实 OCR checkpoint/packet 读取，不编造。

## 文字（prepare 后、peel-init 前）

text-review 必须把每个 OCR ID 恰好分类一次（entries 或 excluded）。示例结构，实际应补全所有记录：

```json
{"source_sha256":"实际哈希","scope":{"regions":[[20,330,1055,1910]],"description":"仅前景弹窗"},"entries":[{"id":"text_007","text":"行李","bbox":[475,393,631,480],"category":"text_static"}],"excluded":[{"id":"text_001","category":"outside_ui_scene_text","reason":"底层HUD"}]}
```

entries.category: text_static / text_bound（普通文字）、image_sprite_candidate（整体美术字）、image_bitmap_font_candidate（位图字证据，不代表已构建字体）。excluded.category: outside_ui_scene_text / non_text_graphic。
漏识别数值可使用新ID并加 source:"host_visual_supplement"。可选 removal_padding 为0–64。
必须按用户目标声明 scope；runtime_scene 不替宿主推断范围。文字和资产框须完整落入一个区域；底层场景/HUD/导航排除。
可选 text-probe：`{"source_sha256":"...","scale":3,"regions":[{"id":"count_probe","bbox":[250,870,290,910]}]}`，1–16区域，scale1–4，缩放后每边最多2048；仅返回候选、不去字。

## 计划

先下载并遵循 init 返回的 planning_rules_file。独立完整边框的底板单独规划；连续固定装饰合并为完整组件；普通文字不重复建图像节点。
peel-global-plan：

```json
{"nodes":[{"id":"panel","kind":"panel","description":"完整橙色框","bbox":[25,337,1050,1907],"positive_points":[[90,1780]],"negative_points":[],"occluded_by":["button"]},{"id":"button","kind":"button","description":"无字旅行按钮","bbox":[363,1741,715,1880],"positive_points":[[540,1810]],"negative_points":[],"occluded_by":[],"parent_id":"panel"}]}
```

kind: panel/card/button/icon/illustration/badge/decoration/logo/progress。只有真实遮挡才建 occluded_by；父子关系或外接框相交不是遮挡，无环/未知依赖。正点在框内。
完整带框物品格或技能格用 card，bbox 取外框，正点覆盖框内底色。icon 可显式设置 include_frame 布尔值，true 保留完整框，false 只取内部前景。
默认global不逐轮重规划；用户明确dynamic时 peel-plan 使用同形 nodes 提交当前顶层。reuse_group 可记录同款候选，仍需后续视觉确认。
peel-amend-geometry（无已接纳mask/已提交轮次）：`{"reason":"看图修正","nodes":[{"id":"button","bbox":[363,1741,715,1880],"positive_points":[[540,1810]],"negative_points":[]}]}`，仅可改几何/点。

## 蒙版与整板

peel-mask-batch 直接用 segment.result.acceptance_batch，不从完整 segmentation_report 猜结构：
`{"items":[{"id":"button","image":"peel/round-000/button_candidate.png","method":"sam","reason":"代码校验通过，后续检查语义","clip_to_bbox":true}]}`。
显式 replace:true 才替换旧蒙版；solid_surface/fill_holes 只用于实心素材；removal_padding(0–64)扩洞、不扩大素材alpha。
可选 surface_defect_mask（原图等大任务内遮罩）和 surface_defect_reason，仅修正审核过的小面积不透明表面缺陷。
接纳后查看 peel/round-NNN/02_final_elements.png，再提交 peel-board（覆盖本轮每个ID）：

```json
{"reason":"按钮有去字涂抹；图标合格","decisions":{"button":{"redraw":true},"icon":{"redraw":false}}}
```

只有同款同状态才填相同 reuse_group；代码再校验兼容。redraw_skipped 时不生图。
peel-import-board params 必须含 image、reason 和逐槽选择。正常采用的槽列入 accept_redraw，例如 ["tile_a"]；全部拒绝传 []，未选槽保持原候选。可选 crop、resize、recover_matte、round、reuse_source_alpha:[ID]、strip_source_paper:[ID]。活动轮可再次导入已复审版本，旧版本和审计保留。核对实际 accepted_slots / rejected_slots，原 alpha 复用只适合轮廓可靠的单主体。
peel-resegment：`{"nodes":[{"id":"button","negative_points":[[364,1742]],"reason":"背景泄漏"}]}`；positive_points 可替换正点；negative_mode:"replace" 替换负点，否则追加。不得改bbox/树。新候选仍用mask-batch replace:true。活动轮须在导出整板前；旧轮受原CLI依赖限制。

## 生图、补底与结束

peel-generate 无payload，params: image、prompt、唯一name、purpose(redraw/background_fill)，可选roi、repair_mask。官方 GPT Image 2 默认补底用 repair-packet.generation_input 黑洞图，省略 repair_mask，fill 用 whole_output。显式原生补洞才用 packet.input 与 repair_mask=packet.mask，按 call.json 的 fill_composite_mode 采用；Flare 保留原生蒙版指引的 whole_output。Hosted Codex 通过 gameui model 选择服务并核对返回的 service；DSH 远程入口使用服务端固定配置，不通过 params 切换 provider。OpenAI 官方 API 的精灵重绘使用白底 RGB 与源 alpha，省略 transparent_output、original_reference 和 repair_mode；这些选项仅按 GameUI Image Server 已验证契约使用。Alpha 不变不能证明 RGB 边缘正常，白底侵入原有彩边会拒收；returned_content_review_required 时先复审 raw，不自动重发。一次显式操作一次尝试，不自动采用。
下载生成图核对内容/数量/槽位，读call.json核对几何与调用状态。仅全画布等比变化可用 peel-generation-restore params name/reason 离线还原，不再次收费。
peel-fill params image/reason，可选 composite_mode(masked_native/whole_output)、protected_mask、protected_blend_radius、match_palette、resize。默认 whole_output；中间轮 protected_mask 沿完整组件/连续材质边界保护尚未提取 UI，不能覆盖移除区。protected_blend_radius 为0–64整数、默认0，仅whole_output且有非空protected_mask时使用。显式原生蒙版按审计采用 masked_native 时省略此参数；seamless:true 已禁用，跨材质Poisson会使补洞偏色。先对照 raw/restored/work_after、空底板和完整独立背景，不用洞外像素不变代替质量验收。检查完整装饰外沿、接缝、残框和泛黄，不用于修复错误分割。重造被删UI/文字是缺陷；测试中间采用也必须在finish保留残留。裸底错误先修复，再提取依赖节点，干净卡片保留redraw:false。
runtime_scene最后一轮 peel-close params reason/residual:[安全标记]，不重绘场景。
peel-layout payload必须列出全部资产parents：`{"parents":{"panel":null,"button":"panel"}}`，无未知父/环。
peel-finish params reason/residual，可选 reuse_reviewed:[已复审代表ID]；随后peel-deliver，检查status/unresolved、元素与重组，下载PSD、ZIP和visual_report_standalone离线HTML。文字是像素层；计划闭合不代表质量通过。

## 可选修正

RGB 边界复审是常规分支：peel-generate 返回 result.status=returned_content_review_required 时，没有 image/restored；保留 raw/audit，不重试。若 recovery.available=true，先实际复审 raw/input 的身份、布局、白色细节和完整外沿，再以 recovery.params 为基础补上 accept_redraw:[逐槽通过的ID]、reason:实际结论，调用 peel-import-board。params 自带 crop 与 recover_matte，不手算、不 resize、不套回被拒绝的源 Alpha。导入后复核透明边缘；available=false 时无安全整板配方，保留原素材或另作明确复审。配方不会自动选择或采用素材；白色图案不保证可安全按白底删除。operation.status=done 不等于视觉通过。此分支新增 API 调用为0。

peel-adopt-refinements：`{"items":[{"id":"button","file":"host/refined.png","reference":"peel/round-000/button_extracted.png","reason":"复审同一组件"}]}`，file/reference均在任务内。rect默认沿用原图绝对位置；显式传rect=[原图x,原图y,宽,高]时不得误用裁片局部坐标。确需移动时须显式allow_reposition:true。
peel-text-alpha-import：`{"source_sha256":"...","entries":[{"id":"text_007","bbox":[475,393,631,480],"mask":"host/glyph.png","mask_sha256":"实际文件哈希","reason":"审核字形alpha"}]}`，mask大小匹配bbox。简写reason将记录为宿主复审；也可显式传method、parameters对象和host_review对象。修正后重新复审finish。
peel-select params id/image/reason 选择已存在历史候选；不改state JSON。

每次修改用当前revision。断线先查operationId；相同requestId和完全相同输入返回原操作，包括失败结果；不换ID盲重试生图。
