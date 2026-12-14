<!--
  Greasyfork 繁體中文版本。
  注意：
  1. 不要在 Greasyfork 頁面加入站外安裝連結。
  2. 圖片使用 PYUDNG/Element-Screenshot 的 raw 絕對網址；倉庫搬家時同步更新。
-->

# 網頁元素截圖 Element Screenshot

一鍵把網頁上的任意元素，連同它被捲動隱藏的内容，完整保存成一張長圖。

> **AI 生成程式碼聲明**
>
> 本專案的程式碼由 AI 生成，測試和文件也由 AI 參與生成，並經過人工審閱、自動化測試和真實瀏覽器驗證。請在理解腳本行為後再用於包含敏感資訊的頁面；截圖只在本機完成，不會上傳。

## 功能

- **完整長截圖**：自動展開元素內部的捲動區域，把畫面外被裁掉的内容一起截進來。
- **任意元素或整頁**：滑鼠懸停預選，滾輪或 `+` / `-` 切換層級，`Ctrl+A` 截取整頁。
- **拖曳框選區域**：按住滑鼠拖出矩形，放開即截取該區域；每個捲動面板都依各自目前的捲動位置還原，吸頂表頭和固定浮層依目前所見呈現。
- **觸控支援**：輕觸定位，雙指捏合/張開切換層級（張開一直選到整頁），底欄有 44px 的層級按鈕和「截圖」「整頁」；長按懸浮按鈕開啟設定；拖曳框選、預覽縮放和平移也都能用。
- **高畫質匯出**：支援 1× / 2× / 3×；超大頁面自動降採樣，避免整次截圖失敗。
- **複雜背景還原**：保留純色、漸層、背景圖和深色主題，不會把透明區域統一填成白色。
- **不干擾頁面**：選取時預設用透明層擋住頁面互動，UI 放在 Shadow DOM，轉譯在離屏快照裡進行，頁面樣式和捲動位置全程不被改動。
- **可設定**：快速鍵、選框顏色/粗細、十字定位線粗細、懸浮按鈕、站點策略、背景模式、三語介面、明暗模式和介面強調色。
- **本機處理**：截圖不上傳；只有內聯跨域圖片、字型等資源時，才會向資源原始網址發起請求。

## 效果

<table>
  <tr>
    <td width="33%" valign="top">
      <details open>
        <summary><b>元素選擇器</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/selector-ui.jpg" width="340" alt="元素選擇介面"><br><sub>選取任意元素，滾輪切換層疊層級</sub>
      </details>
    </td>
    <td width="33%" valign="top">
      <details open>
        <summary><b>截圖效果</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/screenshot-result.jpg" width="340" alt="截圖效果"><br><sub>截圖效果</sub>
      </details>
    </td>
    <td width="33%" valign="top">
      <details open>
        <summary><b>設定面板</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/settings-panel.jpg" width="340" alt="設定面板：快速鍵、背景、站點策略"><br><sub>快速鍵、背景模式、站點策略和三語介面</sub>
      </details>
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <details>
        <summary><b>X 貼文</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/X-shot.png" width="340" alt="X 貼文截圖"><br><sub>社群長貼文：正文、圖片與互動列一起截取</sub>
      </details>
    </td>
    <td width="33%" valign="top">
      <details>
        <summary><b>DeepSeek 對話</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/deepseek-shot.png" width="340" alt="DeepSeek 網頁對話長截圖"><br><sub>AI 長對話：整段回答完整保存為長圖</sub>
      </details>
    </td>
    <td width="33%" valign="top">
      <details>
        <summary><b>Google 圖片搜尋結果 整頁截圖</b></summary>
        <img src="https://raw.githubusercontent.com/PYUDNG/Element-Screenshot/main/assets/google-image-search.jpg" width="340" alt="Google 圖片搜尋結果整頁長截圖"><br><sub>包含許多圖片的整頁長截圖</sub>
      </details>
    </td>
  </tr>
</table>

## 使用

### 觸發

- 點擊頁面右下角的相機懸浮按鈕；
- 按 `Alt+Shift+S`（可在設定中修改）；
- 或使用腳本選單「截圖元素」。

懸浮按鈕可拖曳。拖到離視窗邊緣 10px 以內會貼邊：一半藏到視窗外並變半透明，滑鼠移上去才整體露出；位置和貼邊狀態會被記住。

### 選取

| 操作                 | 效果                   |
| -------------------- | ---------------------- |
| 移動滑鼠             | 預選滑鼠下的元素       |
| 滾輪向下 / `-` / `↓` | 選擇更內層元素         |
| 滾輪向上 / `+` / `↑` | 選擇外層元素           |
| 單擊 / `Enter`       | 確認並開始截圖         |
| 按住拖曳（超過 4px） | 框選矩形區域，放開截圖 |
| `Ctrl+A` / `Cmd+A`   | 截取整頁               |
| `Esc`                | 取消                   |

選取後：

| 操作               | 效果                       |
| ------------------ | -------------------------- |
| `Ctrl+C` / `Cmd+C` | 複製 PNG 到剪貼簿          |
| `Ctrl+S` / `Cmd+S` | 儲存 PNG（優先檔案選擇器） |
| `Esc`              | 關閉結果介面               |

> 預設關閉「滑鼠穿透」：選取時頁面收不到 hover、點擊和 mousemove，截圖中不會出現臨時 hover 樣式。需要截取 hover 狀態時，在設定 → 截圖 → 選擇器中打開它——由頁面腳本產生的懸浮效果會進截圖，純 CSS `:hover` 規則不會。
>
> 剪貼簿需要瀏覽器授權；檔案選擇器僅 Chromium 支援，其他瀏覽器自動回退為一般下載。

### 觸控

- 輕觸頁面定位（不立即截圖），底欄 `−` / `+` 切換層級，再點「截圖」確認；「整頁」等同 `Ctrl+A`。
- 雙指同時落下後捏合/張開切換層級：預設張開選外層（一直張開到 `<html>` 整頁），捏合選內層；可在 設定 → 截圖 → 選擇器 打開「反轉選擇器縮放方向」（同時作用於滾輪和 `+`/`−`）。捏合時頂部顯示半透明層數提示。
- 一根手指拖曳選擇框選區域；放開後選區保留，點「截圖」確認才開始截取；選取期間頁面不會捲動，請先捲到目標附近。
- 長按懸浮按鈕約 0.6 秒，到點立即開啟設定（不用等放開；外圈有進度環，按鈕尺寸不變），短按仍是開始選取；這是手機瀏覽器裡的設定入口。
- 觸控與滑鼠版面依最近一次輸入自動切換；滑鼠操作維持原有 hover + 單擊流程。

### 設定

- **一般**：介面語言（简体中文 / 繁體中文 / English）、「進階設定」開關（預設關，打開後才會出現 iframe深度、展開內部捲動區域等進階項）、還原預設設定。
- **截圖**：匯出倍率、跟隨頁面背景/自訂顏色/透明背景、滑鼠穿透（預設關）、反轉選擇器縮放方向（預設關，滾輪/`+`/`−`/雙指換層都用它）、iframe深度（選取與轉譯共用，預設 2 層，進階項）。
- **觸發**：快速鍵、懸浮按鈕顯示/尺寸、拖曳位置。
- **外觀**：明暗模式、主題色（設定面板與頁內介面的強調色）、選取框顏色/粗細、十字定位線粗細。
- **站點策略**：僅在指定網站執行，或排除指定網站；被排除的頁面仍可從腳本選單暫時啟用。

## 已知限制

- Closed Shadow DOM 內部無法點選；Open Shadow DOM 可以選取，內部内容會在快照裡重建。
- 跨域 iframe 也能截圖（頁框裡需執行本腳本的一份實例），iframe 內部的元素可以穿透選取；不執行腳本的頁框只能截到空盒。影片、WebGL/Canvas 内容在快照裡凍結為目前像素。
- 超大頁面會依瀏覽器 canvas 上限自動降低匯出倍率。
- 區域截圖只在目前視窗內框選，不支援跨螢幕拖曳；請先捲動到目標位置再拖曳。
- 區域裡每命中一個捲動容器都會多渲染一次：單面板幾秒，面板多時可達十幾秒（實測 4 個捲動容器約 10～15 秒）。轉譯期間頁面仍可正常操作，截圖内容不受影響，轉譯中只顯示一個「正在轉譯…」小膠囊。
- 區域裡捲動容器的偽元素覆蓋層、`mix-blend-mode`，以及定位到容器裁剪範圍之外的後代，可能與實際略有差異。
- 整頁截圖中的 `position: sticky/fixed` 元素依渲染器視窗處理，可能與逐屏拼接結果不同。
- 跨域字型能否內聯取決於樣式表是否可讀；不可讀時會回退為系統字型。
- 預設關閉的「滑鼠穿透」會抑制 hover 效果；需要截 hover 狀態時請打開它。
- 渲染在主執行緒完成：複製已按約 8ms 分片讓出事件迴圈，頁面不會長時間卡死，但最後的整頁渲染仍可能有 200ms 級卡頓。

## 致謝

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)：開源、好用、高度可自訂的 Harness。
- [Violentmonkey](https://violentmonkey.github.io/) 與 [Violentmonkey MCP](https://github.com/violentmonkey/mcp)：開源、好用、帶 AI 開發支援的使用者腳本管理器。
- [html-to-image](https://github.com/bubkoo/html-to-image)：實現精密又不失優雅的截圖渲染基礎設施。
- [Playwright](https://playwright.dev/)、[Vitest](https://vitest.dev/)、[ESLint](https://eslint.org/)、[TypeScript](https://www.typescriptlang.org/)、[Git](https://git-scm.com/)：高品質開發工具鏈。
- [Vue 3](https://vuejs.org/)、[Tailwind CSS](https://tailwindcss.com/)：現代化的 UI 框架。

## 回饋

請在 Greasyfork 腳本頁留言回饋問題。截圖只在本機處理，不會上傳。

授權：MIT。
