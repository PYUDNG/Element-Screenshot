# 资源重新获取与防盗链

截图不是把页面的 `<img>` 原样搬进 SVG：html-to-image 会把每个 `src` 不是 data
URL 的图片、背景图、字体都**重新下载**一遍再内联（SVG `foreignObject` 里加载不了
外部资源）。这条下载走 `fetch`，而构建时 `gm-fetch-plugin` 把 html-to-image 的
`fetch` 重写成了 `GM_xmlhttpRequest`，于是请求由用户脚本管理器发出，**不带
`Referer`**。

对绝大多数站点无所谓，对防盗链站点就是致命的：2026-12-13 用户在 Edge 的纯图片
页面（从 Pixiv 右键「在新标签页中查看图像」打开的
`i.pximg.net/img-master/.../*.jpg`）里截图，图片整块空白，控制台是

```
[element-screenshot] image skipped: data:image/jpeg;base64,PGh0bWw+DQo8aGVhZD48dGl0…
```

把 base64 解开是 nginx 的 403 页（`<html><head><title>403 Forbidden</title>…`）。

## 原因链

1. `embedImageNode()` 用 `resourceToDataURL(url, getMimeType(url), options)` 取图；
2. `fetchAsDataURL()` 只把 **404** 当失败，403 会把响应体当内容返回；
3. `getMimeType(url)` 看扩展名给出 `image/jpeg`，`makeDataUrl()` 就把 403 的
   HTML 包成了 `data:image/jpeg;base64,…`（扩展名不可靠时则是 `data:text/html…`）；
4. 克隆里的 `<img>` 解码这个 data URL 失败 → `onerror` → `handleImageError` →
   打一条 `image skipped`，元素保持空白，整次截图继续。

真正的触发点是第 2 步之前的请求本身。同一台机器、同一个 Edge、同一个
Violentmonkey 5.5.1，对同一个 URL 实测（2026-12-13）：

| 请求方式 | 状态 | Content-Type | 大小 |
| --- | --- | --- | --- |
| `GM_xmlhttpRequest`（脚本里的 fetch） | 403 | `text/html` | 548 B |
| `GM_xmlhttpRequest` + `Referer: <图片自己的 URL>` | 200 | `image/jpeg` | 1,292,198 B |
| `GM_xmlhttpRequest` + `Referer: https://www.pixiv.net/` | 200 | `image/jpeg` | 1,292,198 B |
| 页面自己的 `fetch()`（浏览器带 referrer） | 200 | `image/jpeg` | 1,292,198 B |
| PowerShell，无 Referer | 403 | `text/html` | 146 B |
| PowerShell + 任意本站或 pixiv 的 Referer | 200 | `image/jpeg` | 1,292,198 B |

`i.pximg.net` 只放过「Referer 是 pixiv 或它自己」的请求；管理器发出的请求没有
Referer，于是 403。

**HTTP 缓存会把它藏起来。** 图片刚作为文档加载过，同 URL 的 `GM_xmlhttpRequest`
会命中缓存直接 200，截图正常。所以复现要用一个没进过缓存的 URL（追加
`?esfresh=1` 这类查询串）。这也是为什么本地测试和「随手截一张」都看不到问题，
而用户在那张新标签页里必现。

## 修复

`gmFetch`（`packages/userscript/src/net/gm-fetch.ts`）在响应非 2xx 时，按浏览器
默认的 `strict-origin-when-cross-origin` 策略补一个 `Referer` 重试一次：

- 同源 → 完整页面 URL（去掉 `#` 片段）；
- 跨域 → 只发来源（`https://host/`；HTTPS → HTTP 降级按规范不发）；
- 只有 GET / HEAD 重试，且调用方自己设了 `Referer` 时不插手；
- **只有重试成功才采用重试结果**，否则保留第一次响应（`response.ok` 为假时的
  错误体依旧是原来那个）。

`referrerFor(url, pageUrl)` 是纯函数，策略细节和边界都由
`packages/userscript/tests/gm-fetch.test.ts` 覆盖。

## 真实页面验证（2026-12-13）

图像文档 `…_p0_master1200.jpg?esfresh=1` / `?esfresh=2`（后者用修复后的构建）：

| | 修复前（0.9.1） | 修复后 |
| --- | --- | --- |
| 预览尺寸 | 2400 × 2400（DPR 2） | 1388 × 1388 |
| 160 × 160 采样颜色数 | 10（空白） | 21,077 |
| 控制台 | 两条 `image skipped: data:text/html;base64,…403…` | 无警告 |

## 已知边界

- **200 + HTML 的防盗链不触发重试**：有些 CDN 用 200 返回「禁止盗链」，这时
  仍会内联一段 HTML，`<img>` 解码失败后退化成空白（截图不中断）。要覆盖它就得
  在图片路径上校验响应的 `Content-Type`，`resourceToDataURL` 是所有资源共用的，
  加校验会误伤字体和 CSS，暂不做。
- **管理器忽略 `Referer` 时退化为旧行为**：`Referer` 是 fetch 的禁止头，
  Violentmonkey 让我们通过 `GM_xmlhttpRequest` 的 `headers` 传过去（实测有效），
  其他管理器若不支持，重试只是再发一次同样的请求，结果和修复前一致。
- **每张失败的图多一次请求**：404/500 这类真错误也会重试一次，收益是没有的；
  代价每页最多多一轮失败请求。
- **XHR 垫片没有重试**：`createGMXHRClass` 是给别的库用的，html-to-image 走的是
  被重写的 `fetch`。真需要时再把 `referrerFor()` 接到它上面。
