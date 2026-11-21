# README 截图与素材

五个 README 共用同一套「三栏六图」表格（2026-11-13 起）：

| 位置 | 图 | 标题 |
| --- | --- | --- |
| 第 1 行 | `assets/selector-ui.jpg` | 元素选择器 / Element picker |
| 第 1 行 | `assets/screenshot-result.jpg` | 截图效果 / Capture result |
| 第 1 行 | `assets/settings-panel.jpg` | 设置面板 / Settings |
| 第 2 行 | `assets/X-shot.png` | X 帖子 / X post |
| 第 2 行 | `assets/deepseek-shot.png` | DeepSeek 对话 / DeepSeek conversation |
| 第 2 行 | `assets/google-image-search.jpg` | Google 图片搜索结果 整页截图 / Google Images, full page |

- 第 1 行三张默认 `<details open>`，第 2 行默认收起。
- GitHub 版（`README.md`、`README.en.md`）用相对路径 `assets/...`。
- Greasyfork 版（`greasyfork/README_*.md`）用 `https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/...` 绝对地址。**新图必须先 push 到 `main`**，否则页面上的图 404；2026-11-13 已 push 并验证三个 raw URL 都返回 200。
- 表格是手写 HTML：`<td width="33%">`、`<details>`、`<summary>`，改完数一下每行 3 个 `<td>`、标签配对。
- 设置面板一律用 `settings-panel.jpg`；旧的 `settings-panel.png` 已删除，别再引用。

## 不要动 `google-image-search.jpg` 的体积

`assets/google-image-search.jpg` 是 1870×12000、约 3.4 MB，**故意保持原尺寸、不压缩**。用户 2026-11-21 拍板：这么长的整页截图会有人想放大看，压小就失去意义。不要为了“优化仓库体积/加载速度”去缩小或降质；真要动先问。

其余几张：`screenshot-result.jpg` 2864×1390（约 200 KB）、`settings-panel.jpg` 1954×1192（约 130 KB）、`selector-ui.jpg` 2864×1388、`X-shot.png` 1196×1936、`deepseek-shot.png` 1536×6362。

## 新增截图时

1. 放进 `assets/`，名字用小写短横线（`google-image-search.jpg`）。
2. 五个 README 的表格同步加一格；Greasyfork 版用 raw 绝对地址。
3. 图片 `alt` 写这张图实际是什么，别从相邻卡片复制（`google-image-search.jpg` 的 `alt` 曾误写成 DeepSeek 那句）。
4. Greasyfork 平台会缓存说明；页面没更新时去脚本页手动 Sync / Update description。
