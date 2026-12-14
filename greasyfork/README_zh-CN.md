<!--
  Greasyfork 专用版本。
  注意：
  1. 不要在 Greasyfork 页面添加站外安装链接。
  2. 图片使用 PYUDNG/Element-Screenshot 的 raw 绝对地址；仓库迁移时同步更新。
-->

# 网页元素截图 Element Screenshot

一键把网页上的任意元素，连同它被滚动隐藏的内容，完整保存成一张长图。

> **AI 生成代码声明**
>
> 本项目的代码由 AI 生成，测试和文档也由 AI 参与生成，并经过人工审阅、自动化测试和真实浏览器验证。请在理解脚本行为后再用于包含敏感信息的页面；截图只在本机完成，不会上传。

## 功能

- **完整长截图**：自动展开元素内部的滚动区域，把屏幕外被裁掉的内容一起截进来。
- **任意元素或整页**：悬停预选，滚轮或 `+` / `-` 切换层级，`Ctrl+A` 截整页。
- **拖拽框选区域**：按住鼠标拖出矩形，松开即截取该区域；每个滚动面板都按各自当前的滚动位置还原，吸顶表头和固定浮层按当前所见呈现。
- **触屏支持**：轻触定位，双指捏合/张开切换层级（张开一直选到整页），底栏有 44px 的层级按钮和「截图」「整页」；长按悬浮按钮打开设置；拖动框选、预览缩放和平移也都能用。
- **高清导出**：支持 1× / 2× / 3×；超大页面自动降采样，避免整次截图失败。
- **复杂背景还原**：保留纯色、渐变、背景图和深色主题，不会把透明区域统一填成白色。
- **不干扰页面**：选择时默认用透明层挡住页面交互，UI 放在 Shadow DOM，渲染在离屏快照里进行，页面样式和滚动位置全程不被改动。
- **可配置**：快捷键、选框颜色/粗细、十字定位线粗细、悬浮按钮、站点策略、背景模式、三语界面、明暗模式和界面强调色。
- **本地处理**：截图不上传；只有内联跨域图片、字体等资源时，才会向资源原始地址发起请求。

## 效果

<table>
  <tr>
    <td width="33%" valign="top">
      <details open>
        <summary><b>元素选择器</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/selector-ui.jpg" width="340" alt="元素选择界面"><br><sub>选择任意元素，滚轮切换层叠层级</sub>
      </details>
    </td>
    <td width="33%" valign="top">
      <details open>
        <summary><b>截图效果</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/screenshot-result.jpg" width="340" alt="截图效果"><br><sub>截图效果</sub>
      </details>
    </td>
    <td width="33%" valign="top">
      <details open>
        <summary><b>设置面板</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/settings-panel.jpg" width="340" alt="设置面板：快捷键、背景、站点策略"><br><sub>快捷键、背景模式、站点策略和三语界面</sub>
      </details>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <details>
        <summary><b>X 帖子</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/X-shot.png" width="340" alt="X 帖子截图"><br><sub>社交长帖：正文、图片与互动栏一起截取</sub>
      </details>
    </td>
    <td width="33%" valign="top">
      <details>
        <summary><b>DeepSeek 对话</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/deepseek-shot.png" width="340" alt="DeepSeek 网页对话长截图"><br><sub>AI 长对话：整段回答完整保存为长图</sub>
      </details>
    </td>
    <td width="33%" valign="top">
      <details>
        <summary><b>Google 图片搜索结果 整页截图</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/google-image-search.jpg" width="340" alt="Google 图片搜索结果整页长截图"><br><sub>包含许多图片的整页长截图</sub>
      </details>
    </td>
  </tr>
</table>

## 使用

### 触发

- 点击页面右下角的相机悬浮按钮；
- 按 `Alt+Shift+S`（可在设置中修改）；
- 或使用脚本菜单「截图元素」。

悬浮按钮可拖动。拖到离视口边缘 10px 以内会贴边：一半藏到视口外并变半透明，鼠标移上去才整体露出；位置和贴边状态会被记住。

### 选择

| 操作                 | 效果                   |
| -------------------- | ---------------------- |
| 移动鼠标             | 预选鼠标下的元素       |
| 滚轮向下 / `-` / `↓` | 选择更内层元素         |
| 滚轮向上 / `+` / `↑` | 选择外层元素           |
| 单击 / `Enter`       | 确认并开始截图         |
| 按住拖动（超过 4px） | 框选矩形区域，松开截图 |
| `Ctrl+A` / `Cmd+A`   | 截取整页               |
| `Esc`                | 取消                   |

选中后：

| 操作               | 效果                       |
| ------------------ | -------------------------- |
| `Ctrl+C` / `Cmd+C` | 复制 PNG 到剪贴板          |
| `Ctrl+S` / `Cmd+S` | 保存 PNG（优先文件选择器） |
| `Esc`              | 关闭结果界面               |

> 默认关闭「鼠标穿透」：选择时页面收不到 hover、点击和 mousemove，截图中不会出现临时 hover 样式。需要截取 hover 状态时，在设置 → 截图 → 选择器中打开它——由页面脚本产生的悬浮效果会进截图，纯 CSS `:hover` 规则不会。
>
> 剪贴板需要浏览器授权；文件选择器仅 Chromium 支持，其他浏览器自动回退为普通下载。

### 触屏

- 轻触页面定位（不立即截图），底栏 `−` / `+` 切换层级，再点「截图」确认；「整页」等价于 `Ctrl+A`。
- 双指同时落下后捏合/张开切换层级：默认张开选外层（一直张开到 `<html>` 整页），捏合选内层；可在 设置 → 截图 → 选择器 打开「反转选择器缩放方向」（同时作用于滚轮和 `+`/`−`）。捏合时顶部显示半透明层数提示。
- 一根手指拖动选择框选区域；松开后选区保留，点「截图」确认才开始截取；选择期间页面不会滚动，请先滚到目标附近。
- 长按悬浮按钮约 0.6 秒，到点立即打开设置（不用等松手；外圈有进度环，按钮尺寸不变），短按仍是开始选择；这是手机浏览器里的设置入口。
- 触屏与鼠标布局按最近一次输入自动切换；鼠标操作保持原有 hover + 单击流程。

### 设置

- **通用**：界面语言（简体中文 / 繁體中文 / English）、「高级设置」开关（默认关，打开后才会出现 iframe深度、展开内部滚动区域等高级项）、恢复默认设置。
- **截图**：导出倍率、跟随页面背景/自定义颜色/透明背景、鼠标穿透（默认关）、反转选择器缩放方向（默认关，滚轮/`+`/`−`/双指换层都用它）、iframe深度（选取与渲染共用，默认 2 层，高级项）。
- **触发**：快捷键、悬浮按钮显示/尺寸、拖动位置。
- **外观**：明暗模式、主题色（设置面板与页内界面的强调色）、选取框颜色/粗细、十字定位线粗细。
- **站点策略**：仅在指定网站运行，或排除指定网站；被排除的页面仍可从脚本菜单临时启用。

## 已知限制

- Closed Shadow DOM 内部无法点选；Open Shadow DOM 可以选中，内部内容会在快照里重建。
- 跨域 iframe 也能截图（框架里需运行本脚本的一份实例），iframe 内部的元素可以穿透选取；不运行脚本的框架只能截到空盒。视频、WebGL/Canvas 内容在快照里冻结为当前像素。
- 超大页面会按浏览器 canvas 上限自动降低导出倍率。
- 区域截图只在当前视口内框选，不支持跨屏拖选；请先滚动到目标位置再拖。
- 区域里每命中一个滚动容器都会多渲染一次：单面板几秒，面板多时可达十几秒（实测 4 个滚动容器约 10～15 秒）。渲染期间页面仍可正常操作，截图内容不受影响，渲染中只显示一个「正在渲染…」小胶囊。
- 区域里滚动容器的伪元素覆盖层、`mix-blend-mode`，以及定位到容器裁剪范围之外的后代，可能与实际略有差异。
- 整页截图中的 `position: sticky/fixed` 元素按渲染器视口处理，可能与逐屏拼接结果不同。
- 跨域字体能否内联取决于样式表是否可读；不可读时会回退为系统字体。
- 默认关闭的「鼠标穿透」会抑制 hover 效果；需要截 hover 状态时请打开它。
- 渲染在主线程完成：克隆已按约 8ms 分片让出事件循环，页面不会长时间卡死，但最后的整页渲染仍可能有 200ms 级卡顿。

## 致谢

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)：开源、好用、高度可自定义的 Harness。
- [Violentmonkey](https://violentmonkey.github.io/) 和 [Violentmonkey MCP](https://github.com/violentmonkey/mcp)：开源、好用、带 AI 开发支持的用户脚本管理器。
- [html-to-image](https://github.com/bubkoo/html-to-image)：实现精密又不失优雅的截图渲染基础设施。
- [Playwright](https://playwright.dev/)、[Vitest](https://vitest.dev/)、[ESLint](https://eslint.org/)、[TypeScript](https://www.typescriptlang.org/)、[Git](https://git-scm.com/)：高质量开发工具链。
- [Vue 3](https://vuejs.org/)、[Tailwind CSS](https://tailwindcss.com/)：现代化的 UI 框架。

## 反馈

请在 Greasyfork 脚本页留言反馈问题。截图只在本机处理，不会上传。

许可：MIT。
