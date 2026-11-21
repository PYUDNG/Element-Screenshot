# iframe 的用户文案口径

面向用户的文案里，iframe 不叫「帧」。

## 结论

| 语言 | 徽标 | 嵌套 |
| --- | --- | --- |
| 简体中文 | `框架` | `框架×2` |
| 繁体中文 | `頁框` | `頁框×2` |
| English | `iframe` | `iframe×2` |

- 中文文案里不出现「帧 / 幀」；英文里 `frame` 只保留在「选择框」语义上（`Selection frame`、边框颜色/粗细的描述）。
- 内部文档、代码标识符继续用「帧」当简写（`frameDepth`、`renderFrameViewport`），不受这条约束。

## 为什么繁中用「頁框」

2026-11-21 直接查了 Chromium 的语言包：下载 `chrome/app/resources/generated_resources_zh-TW.xtb` / `_zh-CN.xtb` / `_en-GB.xtb`，用数字消息 id 把三种语言对齐（xtb 里只有 id，没有消息名）。

| 英文原文 | zh-TW | zh-CN |
| --- | --- | --- |
| Reload frame | 重新載入頁框 | 重新加载框架 |
| Subframe: | 子頁框： | 子框架： |
| PDF subframe: | PDF 子頁框： | PDF 子框架： |
| … images or web frames … | …圖片或網站頁框等內容 | …例如图片或 Web 框架 |
| View Frame Source（Title Case） | 檢視頁框原始碼 | 查看框架的源代码 |
| View frame source（sentence case） | 檢視框架原始碼 | 查看框架的源代码 |

同一份 zh-TW 表里「頁框」出现 10 次、「框架」1 次；zh-CN 表里「框架」11 次、「頁框」0 次。

所以 **Chrome 的繁体中文主流译名是「頁框」**，但它自己并不统一：唯一那处「框架」是较新的 sentence-case “View frame source”（Windows 右键 iframe 时菜单里显示的正是它，同一菜单里的「重新載入頁框」却又是頁框）。我们跟多数用法，也因为「重新載入頁框」「子頁框」就是用户在同界面里看到的词。

如果以后改口径（比如跟着那条新译文统一成「框架」，或反过来把简中也改成「頁框」），只需改下面的字符串和测试期望，别顺手改其他文案。

## 改哪里

- 字符串：`packages/userscript/src/messages.ts` 的 `app.hint.inFrame`（三个语言各一条）。
- 徽标拼接：`packages/userscript/src/ui/PickerOverlay.vue` 里 `${t('app.hint.inFrame')}×${frameLevel}`。
- 测试：
  - `packages/userscript/tests/messages.test.ts` —— 三个语言各自的徽标文案；中文整体不得含「帧/幀」；英文除三条「选择框」外不得出现 `frame`。
  - `packages/userscript/tests/picker-overlay.test.ts` —— 用真实 i18n 挂载组件，断言渲染出的徽标是 `框架` / `頁框` / `iframe`，嵌套是 `框架×2`。
- 文档：`README.md`、`README.en.md`、`greasyfork/README_zh-CN.md`、`greasyfork/README_zh-TW.md`、`greasyfork/README_en.md`（繁中说明用「頁框」）。

三处（字符串、测试、文档）要一起改，否则测试会先挂。

## 查证方法（可复用）

```powershell
$base = 'https://chromium.googlesource.com/chromium/src/+/main/chrome/app/resources/'
(Invoke-WebRequest ($base + 'generated_resources_zh-TW.xtb?format=TEXT') -UseBasicParsing).Content
```

拿到 base64 后 `[Convert]::FromBase64String()` 写盘，再正则找 `<translation id="(\d+)"[^>]*>(.*?)</translation>`；同一个 id 在三种语言的表里是同一个字符串，拿 en-GB 的英文去对 zh-TW 的译文最省事。带 `<ph>` 占位符的条目要先把子标签剥掉再比对。

语言包页面：<https://chromium.googlesource.com/chromium/src/+/main/chrome/app/resources/>；英文原文在 <https://chromium.googlesource.com/chromium/src/+/main/chrome/app/generated_resources.grd>（`IDS_CONTENT_CONTEXT_VIEWFRAMESOURCE` 在 grd 里出现两次，就是上面 Title Case / sentence case 两个变体的来源）。
