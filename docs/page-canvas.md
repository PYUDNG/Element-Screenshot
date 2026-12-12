# 页面底色与整页画布

这份笔记解释「整页截图（`Ctrl+A`，根元素 `<html>`）」的底色和尺寸是怎么定的，以及为什么这两处都不能按元素截图的直觉来。

## 底色：body 背景画在 canvas 上

浏览器把 `body` 的背景（`html` 透明时）**传播到页面画布**，而不是画在 body 自己的盒子里。克隆树里的 `<html>` 只是 `foreignObject` 里的普通元素，没有画布可传播，于是 body 背景在克隆里完全消失，html-to-image 只好用我们传入的 `backgroundColor` 填满整张画布。

而 `resolveBackdropColor()` 原来的两条路对根元素都是空的：

- 绘制栈：`elementsFromPoint` 在 `<html>` 下方没有任何图层；
- 祖先链：`<html>` 没有祖先。

两条都落空就退回默认的白色。body 盒高通常只有一个视口，于是首屏以下整片变白。

修法：`resolveBackdropColor()` 对 `documentElement` / `body` 直接返回 `pageBaseColor()`（html 叠在画布上、再叠 body）。

### 实测（2026-11-12）

| 页面 | 现象 | 修复前 | 修复后 |
| --- | --- | --- | --- |
| pawchive（2050px 高，body `#17191a`，body 盒高 691px） | 691px 以下全白，页脚浅灰字落在白底 | 白 `255,255,255` | `23,25,26` |
| x.com（9058px 高，body 黑） | 首屏以下两侧白、中间黑 | 白 | `0,0,0` |
| 轻小说文库（`color-scheme: dark`，无背景色） | 内容以外发白 | 白 | `18,18,18` |

## `color-scheme: dark` 的画布

页面可以一个背景色都不设，只声明 `color-scheme: dark`，浏览器就会用深色画布（Chrome 是 `#121212`）作底。`pageBaseColor()` 现在从这个「画布初始色」开始：

- `color-scheme` 只含 `dark` → `#121212`；
- 只含 `light`（或 `normal`）→ 白；
- `light dark` → 看 `prefers-color-scheme`（与浏览器实际选择一致）。

然后再按顺序叠 html、body 的背景色。轻小说文库那页正是这种情况：html/body 背景都是 `rgba(0,0,0,0)`，却因为 `color-scheme: dark` 显示深色。

## 宽度：根元素包含横向溢出（2026-11-12 决定）

`getTargetBox(documentElement)` 的宽度取 `max(scrollWidth, clientWidth)`，高度取 `max(scrollHeight, clientHeight)`：文档比视口宽时，整页截图就是整份文档，横向内容不会被裁掉。

这是**用户确认过的取舍**。曾经试过只取 `clientWidth`，被轻小说文库那页证明是错的判断——那页的横向溢出是页面自身异常（一个 3862px 宽的用户信息表），不是"这个工具不该渲染"：

- 宽度传进副本后内容会重排：该页 `scrollWidth` 4090，把根宽度设成 4090 后表格继续变宽，`fitBoxToLayout()` 二次测量得到 **5427**，最终画布 5427×4697 CSS（`ratio 2` 下 10854×9394）；
- 该页的 `#w8p-background` 是 `position: fixed; inset: 0`、尺寸正好一个视口（1417×679），克隆里它仍锚在左上角；画布宽 5427 时它只覆盖左边 26%，内容被挤在左侧，看起来就是「背景跑到左上角、和内容不重叠」。

**这两个现象都是把画布撑宽后的必然结果**，不是渲染错误：页面在 1417px 视口下本来就是这样排的，固定层也本来就只覆盖视口。所以现在的策略是「页面有多宽就画多宽」，不替页面裁掉横向溢出；真有内容被裁掉，反而是选择的语义不对。

如果以后想给 Ctrl+A 一个"只截视口宽"的选项，可以另加开关，但不要改默认——默认必须是完整文档。

### 实测（该页，横向宽度按 scrollWidth）

- 画布 10854×9394（`ratio 2`），右侧 3/4 是白，背景图只占左边一条；`y=800` 以下（超出一个视口）是 `18,18,18` 的深色画布（颜色修复仍然生效）。
- 背景图只覆盖左边是 1417 视口宽的 `position: fixed` 层，画布再宽它也不会跟着变宽。

## 元素尺寸：按 `box-sizing` 换算（2026-11-21）

元素截图里 `expandElement()` 和 `fitBoxToLayout()` 都会给根元素写显式 `width` / `height`。它们算出来的数字是**边框盒（border box）**——选框、画布、`getTargetBox()` 说的都是边框盒——但 CSS 的 `width` / `height` 对 `content-box` 元素指的是内容盒，浏览器会在数字之外再加上 padding 和 border。

旧实现直接把边框盒数字写进样式表，于是：

- 带 padding 的 `content-box` 元素被自己的 padding + border 撑大一圈。实测 fixture：`padding: 28px 32px`、`border: 1px` 的卡片，边框盒 586×529，输出却是 587 高；
- 更明显的是宽度：展开时会清掉 `max-width`，而这张卡片的宽度是 `auto`（`max-width: 520px` 只是上限）。`max-width` 一去，块元素立刻撑满父级内容盒（1432−64=1368），随后这次「撑开」被当成了要钉的尺寸，输出 1368 宽。

所以现在：

1. `cssSizeOf()` 按 computed `box-sizing` 换算——`border-box` 原样写，`content-box` 减去 padding + border；
2. `scrollWidth` / `scrollHeight` 是**padding box**（含 padding、不含 border），和边框盒比较前要把 border 加回去，否则嵌套展开的滚动容器会短一条边框；
3. 尺寸必须在清 `max-*` **之前**测量，否则 auto 宽度先被撑开，量到的就是撑开后的值；
4. 根元素（`documentElement`）例外：它继续用画布给的 `box.width`，不再叠加 `scrollWidth`。区域截图的渲染面固定是视口，叠加横向溢出会把整页重新排成「比视口宽」的布局，和屏幕上看到的就不一样了。

### 实测（`padding: 28px 32px`、`border: 1px`、`max-width: 520px` 的卡片）

| | 选框 | 修复前 | 修复后 |
| --- | --- | --- | --- |
| 卡片（586×529） | 586 × 529 | 1368 × 587 | 1172 × 1058（`ratio 2`） |
| 卡片里的同源 iframe | — | 空盒/错位 | 正常出图（`#ecfdf5` 绿底） |
| 真实页面（linux.do 话题行） | 726 × 20 | — | 1452 × 40 |
| 区域截图（playground 两面板） | 610 × 310 | — | 1220 × 620 |

## 截图里的滚动条（2026-12-12）

截图里的滚动容器会多出一根横向滚动条，而页面上根本没有横向溢出。修掉它的同时，也把脚本 UI 的字号从页面根字号里解耦了。

### 现象与原因

fixture 的 `.scroll` 只有纵向滚动条（`overflow: auto`、内容 323px、盒高 96px）。截图出来却是纵横两根，下面那根 15px 的横条还把「line 4」压掉一半。

原因是 html-to-image 把每个节点的 **computed `width` / `height`** 内联进克隆，而滚动容器的 computed 宽度已经扣掉了滚动条：

- 页面上：内容 479 + padding 24 + 滚动条 15 + border 2 = 边框盒 520；
- 克隆里：`width: 479px` 表达的是**没有滚动条时**的内容宽度，克隆再画一根 15px 纵向滚动条 → 内容区只剩 464，而子元素被冻结在 479 → 横向溢出 15px → 多出一根横条。

即滚动条的宽度被扣了两次。逐像素证据：把克隆 `<foreignObject>` 的内容放回页面测量，`#long` 是 `width: 464px`、`scrollWidth 503`、`clientWidth 488`，子元素 `479px`。

### 修法

`replaceScrollbars(root)`（`core/capture.ts`）在渲染前遍历副本：

- 先量 `offsetWidth - clientWidth - border`（纵向条宽度）和 `offsetHeight - clientHeight - border`（横向条高度）；
- 把对应方向的 padding 加上这个厚度，再写 `scrollbar-width: none`。

padding 正好补上滚动条让出的空间，所以内容盒、边框盒、子元素宽度都不变（`width: 479px` + `padding-right` 12→27 ⇒ 479+12+27+2 = 520），只是滚动条不再画出来。overlay 滚动条厚度是 0，直接跳过；区域截图里已经替换成背景图的容器同理。

### 结果

| | 修复前 | 修复后 |
| --- | --- | --- |
| fixture 的 `.scroll` | 纵横两根条，「line 4」被压掉一半 | 没有条，4 行完整，文字起点不变 |
| 截图尺寸 | 1172×524 | 1172×524（不变） |

滚动条现在是「不画」而不是「画错」：这和区域截图（切片容器本来就 `scrollbar-width: none`）一致。页面上可见的滚动条不再出现在截图里，是有意的取舍——想把它留下来就得让克隆的边框盒比页面宽 15px，那才是真的画错。

## UI 的字号（2026-12-12）

脚本自己的 UI 之前会跟着页面根字号缩放：Tailwind 4 的间距、字号、圆角都是 rem，`html { font-size: 10px }`（62.5% 那种写法）下 picker 底栏变成 7.5px 字、5px 内边距，而 `text-[11px]` 这类字面量仍是 11px，同一行里字号就不一致；根字号 24px 时底栏又涨到 18px 字。浏览器的「默认字体大小」设置走的是同一条路（页面不写 `html` 字号时，根字号就是它）。

修法：`packages/settings/src/ui-scale.css`（userscript 与 settings 两份 `styles.css` 都 import）在 `.es-root, .es-ui-root` 上钉住设计尺寸：

- `font-size: 16px` + `line-height: 1.5`，继承来的文字不再跟页面走；
- `--spacing: 4px`、`--text-xs/sm/base`、`--radius-md/lg/xl` 换成 px 等价值；
- `rounded` 编译成字面量 `0.25rem` 而不是 custom property，所以单独钉一次。

实测（picker 底栏，根字号 16 / 10 / 24px）：

| 页面根字号 | 底栏字号 | 底栏内边距 |
| --- | --- | --- |
| 16px | 12px | 8px 12px |
| 10px | 12px（修复前 7.5px） | 8px 12px（修复前 5px 7.5px） |
| 24px | 12px（修复前 18px） | 8px 12px（修复前 12px 18px） |

设置面板用同一套 token，同样的根字号下 `.es-root` 保持 16px、`text-sm` / `text-xs` 保持 14 / 12px。

## 相关代码

- `core/background.ts`：`pageBaseColor()`、`canvasColor()`、`resolveBackdropColor()`；
- `core/target.ts`：`getTargetBox()` 的根元素分支（横向取 `scrollWidth`）；
- `core/capture.ts`：`boxModelOf()` / `cssSizeOf()` / `expandElement()` / `fitBoxToLayout()` / `replaceScrollbars()`；
- `packages/settings/src/ui-scale.css`：UI 固定的设计尺寸（两份 `styles.css` 都 import）；
- 测试：`tests/background.test.ts`、`tests/target.test.ts`、`tests/capture.test.ts`（`document root backdrop`、`pins a content-box root`、`grows a content-box root`、`replaces a scrollbar with padding`）。
