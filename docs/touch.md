# 触屏支持（main，未发版）

0.10.0 及以前没有任何专门的触屏处理。现在的触屏支持分三块：选择器的两段式
输入、双指捏合换层、以及悬浮按钮长按进入设置。渲染链路没有改动：快照、裁剪和
iframe 合成与输入设备无关。

## 输入判定

- 行为（轻触定位、双指、长按）一律按事件自身的 `event.pointerType` 判断。
- 选择器底栏的触屏/桌面布局按 `state.input` 切换：`ShotApp` 在 `window` 的
  `pointerdown` / `pointermove` 上记录最近一次指针类型，所以二合一电脑用鼠标时
  是桌面布局，用触摸时是触屏布局。
- 不按 UA 或 `(pointer: coarse)` 决定行为。`(pointer: coarse)` 只描述主指针；
  `(any-pointer: coarse)` 才表示存在任何一种粗指针。设置面板这种没有事件上下文的
  静态样式在 `packages/settings/src/styles.css` 的 `@media (any-pointer: coarse)`
  里放大点击区（按钮、链接、文本/数字/搜索输入框至少 40px；开关用透明的
  `::after` 扩大热区；色块除外）。FAB 原有的 `(hover: hover)` 逻辑不变。

## 选择器

相关位置：`packages/userscript/src/core/picker.ts`、
`packages/userscript/src/ui/PickerOverlay.vue`、`src/ui/shot-app.ts`。

- **两段式**：触摸 `pointerdown` 只开始手势（`startDrag`），**不立刻定位**；
  手指没移动就抬起（`pointerup`）时才更新 `cursor`、调用 `onCursor`、用该点重新
  解析层级；随后的 `click` 被捕获监听吞掉，不选中（`handleClick` 在看到
  `touchInput` 时直接 consume）。不能在按下时就定位：双指捏合的第一根手指落下时
  会先产生一个 `pointerdown`，若此时就定位，每次新的捏合都会改掉已选目标。触屏
  底栏的「截图」按钮调用 `picker.confirm()`，它等价于原先的 `selectCurrent()`。
  鼠标仍走 hover + click。
- 同一位置（4px 内）再次轻触用 `keepIndex`，保留用户用捏合选好的层级；换位置才
  重置到最内层。mouse 的 `refresh()` 仍按原逻辑重置。
- **触屏框选也等确认**：单指拖动超过 4px 后，`pointerup` 不会立刻截图；有效的
  矩形通过 `onRegionReady(rect)` 交给 `ShotApp`（`state.marquee` 保留、
  `state.regionPending = true`），picker 保持 active。点是「截图」→
  `picker.confirm()` → `onRegionEnd(rect)` 才开始渲染；「截图」在
  `regionPending` 时也保持可用。拖动不足 8×8 的视为一次轻触（清掉 marquee 后
  定位）；新一次触摸/鼠标按下会通过 `clearPendingRegion()` 清空 pending 区域
  （`onRegionCancel`）并清空旧层级，避免残留选框。桌面鼠标拖拽仍在 `pointerup`
  直接截图，行为不变。
- **解析中**：跨域 iframe 的层级要过桥，`resolve()` 可能返回 Promise。
  `resolving` 为真时触屏的层级按钮和「截图」禁用、捏合不出步、`confirm()`
  直接返回；晚到的答案不会回退用户选层（`invalidate({ keepIndex: true })`）。
  `onHover` 在按压未移动时也接受晚到的答案：`applyStack()` 只在
  `drag?.moved` 为真（真的在框选）时跳过。
- **框选**：选择面有 `touch-action: none`，单指滑动持续收到 `pointermove`。
  `pointercancel` 在 `EARLY_EVENTS` 里，收到时删掉该触点、结束捏合，并取消
  drag（`onRegionCancel`），不会留下冻结的 marquee。`pointerup` 后的
  `endDrag` 会 `stop()`，然后才重新 arm `suppressClick`（500ms 窗口），否则
  `stop()` 会把它清掉，松开时产生的 click 就会落到页面上。
- **双指捏合**：两个触点都要是第一指落下后 200ms 内（`PINCH_JOIN_MS`）且第一指
  位移未超过 4px；否则后到的手指忽略，直到所有手指抬起。开始捏合时取消当前
  drag、`primaryTouch = null`，但**不改位置**。指距相对上次触发每变化
  `PINCH_STEP_RATIO = 1.2` 倍调用一次 `onPinchStep(spread)`，并把基准重置为
  当前指距；每跨一次阈值只走一步，不会一次跳多层。捏合期间忽略新的层级解析
  （`resolving` 时只更新基准）。一指先抬起就结束捏合，剩余手指直到全部抬起都
  忽略。所有 touch 的 click 都被 `touchInput` 吞掉，不选中。
- **缩放方向**：`zoomLayerDelta(outward, inverted)` 统一处理滚轮、`+`/`−`
  （按钮和键盘）与双指：默认 **滚轮向上 / `+` / 张开 = 外层**，最终到
  `<html>`（`depth 1/N`，标签出现「整页」）；**滚轮向下 / `−` / 捏合 = 内层**。
  设置 `picker.invertZoom`（截图 → 选择器，开关文案「反转选择器缩放方向」，
  默认关）一次反转全部四者。`Shift+滚轮`（跳滚动容器）和方向键 `↑`/`↓` 是
  导航不是缩放，不随开关反转；`+`/`−` 按钮的禁用态与无障碍标签也跟着实际
  方向切换。`picker.invertPinch` 是未发版旧键，迁移步骤 2 改名并保留其值。
- **反馈**：选择器顶部居中有一个 `[data-layer-chip]` 胶囊，`bg-white/70`
  （深色 `bg-zinc-900/60`），只显示 `3/6`，不拦事件；`state.pinching` 结束后
  约 300ms 淡出。位置留空时仍会显示 0/0（opacity 0）。
- **触屏底栏**（`state.input === 'touch'`）：
  - 第一行：标题、44px 的 `−` / `3/6` / `+`、44px 的主按钮「截图」
    （`:disabled="state.resolving || !state.hover"`）。
  - 第二行：44px 的「整页」（`picker.selectPage()`，与 Ctrl+A 同一路径）、
    中间一行短提示（框选拖动时「松开手指完成框选」，抬起后「已框选区域，点
    「截图」确认」）、44px 的「关闭」。
  - 桌面布局完全不渲染「截图」和「整页」，仍使用原 24px 按钮和原有提示；
    `state.input` 在页面之间按最近一次输入自动切换。
  - 底栏 `touch-manipulation`；「整页」在解析中也可用。
- **鼠标穿透**：`pointerPassthrough` 打开时选择面通常不渲染。触屏时即使打开该
  开关也仍然渲染选择面（`showPickSurface = !pointerPassthrough || touchInput`），
  因为手指没有 hover，而「鼠标穿透」本来就是鼠标的能力。已知边界：混合设备上
  从纯鼠标状态第一次触摸画面时，选择面要等这次 `pointerdown` 后才出现，这一个
  手势仍可能被浏览器当作滚动/点击交给页面或 iframe；下一次触摸即正常。纯触屏
  从 FAB 轻触启动时 `state.input` 已在启动前变成 touch，没有这个问题。

## 长按 FAB 打开设置

相关位置：`packages/userscript/src/ui/Fab.vue`、`src/ui.css`。

- 仅 `pointerType` 为 `touch` / `pen` 时启用，鼠标不启用（桌面仍用快捷键和脚本
  管理器菜单）。`pointerdown` 启动 600ms 定时器；移动超过 4px 取消并转为拖动；
  **到点的同一刻**（不等松手）就 `navigator.vibrate(10)`（若可用）并打开设置。
- **松手 click 的处理**：设置面板会在手指还按着的时候出现在其下方；FAB 随即卸载、
  pointer capture 被释放，松手时浏览器仍可能产生一次 click，可能落在面板遮罩或
  控件上。因此到点调用 `app.suppressClickAfterRelease()`（picker 的
  `armClickAfterRelease()`）：picker 的 window 捕获 `pointerup` 监听（document-start
  安装，排在页面之前）在手指抬起时把 `suppressClick` 的 500ms 窗口打开，随后
  `handleClick` 在 `!active` 的情况下也先检查该标志并 consume。pointercancel 会
  丢弃这个待命标志。不要改成「在 click 里打开设置」或提前设时效：手指可能继续按住
  很久，click 只会在真正抬起时出现。
- 视觉：按住时按钮尺寸**不变**，只加一层淡主题色和一圈进度环（`v-if="holding"`；
  外圈是 SVG `<circle pathLength="100" class="es-hold-ring">`，CSS 动画 600ms
  填满，颜色用现有主题色；到点打开设置后 `holding` 置 false）。
  `@contextmenu.prevent` + `.es-fab` 的 `-webkit-touch-callout: none` 防止系统长按
  菜单。`(hover: none)` 时 `title` 为「截图元素 · 长按打开设置」。
- 卸载时清掉 hold 定时器。

## 其他触屏细节

- `ResultViewer.vue` 的根节点加了 `touch-none`：之前拖预览遮罩会把背后的页面
  滚走（实测 551→686）。图片自身的 `touchAction: 'none'` 平移逻辑不变。未做
  双指捏合缩放。`ui.css` 在 `(any-pointer: coarse)` 下把预览的操作按钮放大到
  至少 40px。
- `SettingsRoot.vue`：`main` 加 `touch-pan-y overscroll-contain`，
  header/footer/backdrop `touch-none`，横向 tab `touch-pan-x`。之前内容不溢出时
  在 main 上拖会滚到背后页面（实测 0→285），现已验证不滚。
- 触屏选择器打开期间页面不滚动（与桌面拦截 wheel 一致）；没有做「一边框选一边
  滚动」。后到的手指（>200ms）不用于滚动，直接忽略。
- 触屏底栏第一行用 `grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]`：左右两列
  等宽，层级步进器 `justify-self-center`，所以 `− 8/8 +` 始终在整条底栏的
  水平中心；标题可 truncate，截图按钮 `justify-self-end`。桌面底栏不变。
- 浮层里的按钮点击都走 `@click`；pointerdown 仍可能被 picker 的 window 捕获
  监听看到，但 `isUiEvent` 会识别自己 host 的 shadow 树并放行。UI 按钮的
  click 不会被 picker 吞掉。

## 测试与实测

- 单测：`packages/userscript/tests/picker-touch.test.ts`（轻触抬起才定位、确认、
  同点保留层级、框选等确认/取消、pending 清理、捏合步进、新捏合不改目标、晚到
  手指、解析禁用确认、方向映射、1.2 比例、长按释放 click 吞掉），
  `tests/picker.test.ts`（滚轮/`+`/`−` 默认方向、反转后一起反向、方向键不受影响），
  `tests/fab-touch.test.ts`（到阈值立即打开/短按/拖动取消/鼠标不启用/标题提示），
  `tests/picker-overlay.test.ts`（触屏布局、居中、按钮、禁用态、pending 区域、
  层数 chip、鼠标穿透下仍有选择面、桌面布局不变、缩放按钮标签与禁用态随开关切换、
  十字线粗细与居中），`tests/schema.test.ts`、`tests/migrate.test.ts`。
- 实机验证方式（没有 Playwright touch emulation 时）：启动一个独立的
  `msedge.exe --headless=new --remote-debugging-port=… --user-data-dir=<tmp>`，
  用 CDP `Emulation.setDeviceMetricsOverride({ width: 412, height: 915,
  deviceScaleFactor: 2, mobile: true })` 和
  `Emulation.setTouchEmulationEnabled({ enabled: true, maxTouchPoints: 5 })`，
  `Input.dispatchTouchEvent` 发 `touchStart` / `touchMove` / `touchEnd`。
  playground 的 stub 脚本在 `http://127.0.0.1:4176/`。临时脚本放在
  `.playwright-mcp/`（已忽略），不要提交。
- 实测结果（0.10.0 构建 + 本次改动）：触屏底栏 44px，步进器中心与底栏中心
  相同（206 vs 206）；轻触 h1 后选框移动而不截图，确认输出 696×140 =
  h1 348×70 @2x；对 h1 定位后两次双指按下（不张开）目标仍是 h1（4/4），
  张开到 2/4（body）后按 `+` 回到 4/4 仍是 h1；触屏框选松开后不弹结果、
  marquee 保留且「截图」可用，点确认输出 480×460（240×230 @2x）；长按
  800ms 时设置面板已在按住期间打开，松手后仍打开且 window 未收到 click；
  反转开关持久化为 `picker.invertZoom: true` 后，捏合使 5/5 → 3/5、张开回到
  5/5；长按按钮仍 48×48；设置面板内容不溢出时拖动不滚背后页面（pageY 保持
  100）。
- 缩放方向/十字线实测（headless Edge 1280×900 + playground stub）：默认选中
  `h1`（4/4）后，滚轮向上、点 `+` 各 16 次都到 `html`（1/4、徽标「整页」），
  滚轮向下、点 `−` 回到 `h1`；`+`/`−` 的 aria-label 分别是「选择外层元素」/
  「选择内层元素」，最内层时 `−` 禁用。写入 `picker.invertZoom:true` 并刷新后，
  按钮标签/禁用态互换，滚轮向下与 `−` 16 次到 `html`，滚轮向上回到 `h1`。
  `capture.crosshairWidth:4` 时两条定位线宽高均 4px（`left = 光标x − 2`，
  `top = 光标y − 2`）；默认 1px。迁移植入 `{version:1, value:{picker.invertPinch:true}}`
  后存储变成 `version:2`、`picker.invertZoom:true` 且旧键消失，`+` 标签为
  「选择内层元素」；同一页 `capture.crosshairWidth:7` 渲染为 7px。设置面板
  截图页/外观页分别能读到「反转选择器缩放方向」「十字定位线粗细」。

## 未做与边界

- 不支持框选时滚动页面（需要程序化 rAF 滚动 + 把选框锚定到文档坐标 +
  视口外裁剪，单开一轮）。
- 不支持双指在预览里缩放；触碰预览只保留原有的单指平移和点击切换 1×/3×。
- 长按只在 touch/pen 生效；鼠标用户仍使用菜单/快捷键。
- 双指捏合按距离比例换层，没有加速度；默认 1.2 每层，可再调。
