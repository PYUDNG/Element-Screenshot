import type { LocaleDefinition } from '@element-screenshot/settings'

const zhCN: LocaleDefinition = {
  code: 'zh-CN',
  label: '简体中文',
  messages: {
    app: {
      menu: {
        capture: '截图元素',
        settings: '设置',
        enableHere: '在此站点启用'
      },
      tab: {
        capture: '截图',
        trigger: '触发',
        appearance: '外观',
        sites: '站点'
      },
      group: {
        picker: '选择器',
        frame: '选择框',
        theme: '主题',
        advanced: '高级',
        output: '输出',
        shortcut: '快捷键',
        fab: '悬浮按钮',
        rules: '加载策略',
        layering: '层级'
      },
      field: {
        shortcut: '触发快捷键',
        shortcutDesc: '在任意页面按下该组合键即可进入元素选择模式。',
        pointerPassthrough: '鼠标穿透',
        pointerPassthroughDesc:
          '允许触发并截图渲染部分悬浮效果（受技术所限，纯 CSS 悬浮效果无法渲染进截图）。',
        invertZoom: '反转选择器缩放方向',
        invertZoomDesc:
          '默认滚轮向上、+ 按钮和双指张开会走向外层（直到整页）；开启后改为滚轮向下、− 按钮和双指捏合走向外层。',
        frameDepth: 'iframe深度',
        frameDepthDesc:
          '页面中存在嵌套的多层iframe时，最多处理几层iframe。层级越多，渲染时间越长。',
        frameDepth1: '1 层',
        frameDepth2: '2 层',
        frameDepth3: '3 层',
        frameDepth4: '4 层',
        frameDepth5: '5 层',
        frameDepth6: '6 层',
        borderColor: '边框颜色',
        borderColorDesc: '预选元素时边框的颜色。',
        borderWidth: '边框粗细',
        borderWidthDesc: '预选元素时边框的像素宽度。',
        crosshairWidth: '十字定位线粗细',
        crosshairWidthDesc: '选择元素时贯穿视口的十字定位线宽度。',
        scale: '导出倍率',
        scaleDesc: '自动模式按设备像素比渲染，超出画布上限时会自动缩小。',
        scaleAuto: '自动',
        backgroundAuto: '跟随页面背景',
        backgroundAutoDesc: '自动读取元素背后的页面背景色，避免导出图片与页面实际颜色不一致。',
        background: '背景颜色',
        backgroundDesc: '关闭“跟随页面背景”后使用的填充色。',
        transparent: '透明背景',
        transparentDesc: '导出透明 PNG，并忽略背景颜色设置。',
        expandNested: '展开内部滚动区域',
        expandNestedDesc:
          '默认只展开选中元素自己的滚动内容。开启后还会递归展开内部的滚动子区域，外层元素会被撑高、重新排版。',
        primaryColor: '主题色',
        primaryColorDesc: '脚本界面的强调色，影响设置面板、悬浮按钮、选择器和结果预览。',
        zIndex: '界面层级',
        zIndexDesc:
          '脚本在页面内的全部浮层（悬浮按钮、选择器、渲染提示、结果预览、消息提示）共用的 z-index，范围 10–2147483647。被页面或其他脚本的浮层盖住时调高，盖住页面内容时调低；设置面板固定在比它高一级的位置（最高 2147483647）。',
        advanced: '高级设置',
        advancedDesc: '显示偏技术向的设置项，例如 iframe 深度、展开内部滚动区域和界面层级。',
        fabShow: '显示悬浮按钮',
        fabShowDesc: '在页面边缘显示可拖动的截图按钮。',
        fabSize: '悬浮按钮尺寸',
        fabSizeDesc: '按钮的直径，单位为像素。',
        fabPosition: '悬浮按钮位置',
        resetFab: '重置悬浮按钮位置',
        resetFabDesc: '把按钮移回右下角。',
        include: '仅在这些网站运行',
        includeDesc:
          '留空表示所有网站。每行一条规则，支持 example.com、*.example.com、https://example.com/* 或 /正则/。',
        exclude: '不在这些网站运行',
        excludeDesc: '匹配的网站不会加载脚本界面，规则格式同上。',
        placeholderHost: 'example.com',
        placeholderUrl: 'https://*.example.com/*'
      },
      hint: {
        pickTitle: '选择元素',
        pick: '滚轮或 + / − 切换层级 · Shift+滚轮 跳到可滚动层 · 拖动框选区域 · Ctrl+A 整页 · Esc 退出',
        touchPick: '轻触定位 · 双指换层 · 拖动框选',
        touchRegion: '松开手指完成框选',
        touchRegionReady: '已框选区域，点「截图」确认',
        region: '松开鼠标截取所选区域',
        selected: 'Ctrl+C 复制 · Ctrl+S 保存',
        zoom: '滚轮或 ± 缩放 · 拖动平移',
        rendering: '正在渲染…',
        renderingNote: '可以继续使用页面，完成后会弹出结果',
        ready: '已就绪',
        failed: '渲染失败',
        preview: '截图预览',
        previewUnavailable: '暂时无法预览，但仍可复制或保存',
        fullPage: '整页',
        scrollable: '可滚动',
        inFrame: '框架',
        shallower: '选择外层元素',
        deeper: '选择内层元素',
        esc: 'Esc 关闭'
      },
      action: {
        copy: '复制',
        save: '保存',
        close: '关闭',
        cancel: '取消',
        capture: '截图'
      },
      toast: {
        copied: '截图已复制到剪贴板',
        copyFailed: '复制失败，请改用保存',
        saved: '截图已保存',
        saveFailed: '保存失败',
        captureFailed: '截图渲染失败',
        captureFailedDetail: '截图渲染失败：{reason}',
        notReady: '截图尚未完成',
        downscaled: '页面过大，已自动降低导出倍率',
        enabledHere: '已为当前站点启用'
      },
      site: {
        invalidRule: '规则格式无效'
      },
      fab: {
        label: '截图元素',
        settingsHint: '长按打开设置'
      }
    }
  }
}

const zhTW: LocaleDefinition = {
  code: 'zh-TW',
  label: '繁體中文',
  messages: {
    app: {
      menu: {
        capture: '截圖元素',
        settings: '設定',
        enableHere: '在此站點啟用'
      },
      tab: {
        capture: '截圖',
        trigger: '觸發',
        appearance: '外觀',
        sites: '站點'
      },
      group: {
        picker: '選擇器',
        frame: '選擇框',
        theme: '主題',
        advanced: '進階',
        output: '輸出',
        shortcut: '快速鍵',
        fab: '懸浮按鈕',
        rules: '載入策略',
        layering: '層級'
      },
      field: {
        shortcut: '觸發快速鍵',
        shortcutDesc: '在任何頁面按下此組合鍵即可進入元素選擇模式。',
        pointerPassthrough: '滑鼠穿透',
        pointerPassthroughDesc:
          '允許觸發並截圖渲染部分懸浮效果（受技術所限，純 CSS 懸浮效果無法渲染進截圖）。',
        invertZoom: '反轉選擇器縮放方向',
        invertZoomDesc:
          '預設滾輪向上、+ 按鈕和雙指張開會走向外層（直到整頁）；開啟後改為滾輪向下、− 按鈕和雙指捏合走向外層。',
        frameDepth: 'iframe深度',
        frameDepthDesc:
          '頁面中存在巢狀的多層iframe時，最多處理幾層iframe。層級越多，轉譯時間越長。',
        frameDepth1: '1 層',
        frameDepth2: '2 層',
        frameDepth3: '3 層',
        frameDepth4: '4 層',
        frameDepth5: '5 層',
        frameDepth6: '6 層',
        borderColor: '邊框顏色',
        borderColorDesc: '預選元素時邊框的顏色。',
        borderWidth: '邊框粗細',
        borderWidthDesc: '預選元素時邊框的像素寬度。',
        crosshairWidth: '十字定位線粗細',
        crosshairWidthDesc: '選取元素時貫穿視口的十字定位線寬度。',
        scale: '匯出倍率',
        scaleDesc: '自動模式依裝置像素比渲染，超出畫布上限時會自動縮小。',
        scaleAuto: '自動',
        backgroundAuto: '跟隨頁面背景',
        backgroundAutoDesc: '自動讀取元素背後的頁面背景色，避免匯出圖片與頁面實際顏色不一致。',
        background: '背景顏色',
        backgroundDesc: '關閉「跟隨頁面背景」後使用的填色。',
        transparent: '透明背景',
        transparentDesc: '匯出透明 PNG，並忽略背景顏色設定。',
        expandNested: '展開內部捲動區域',
        expandNestedDesc:
          '預設只展開選取元素自己的捲動內容。開啟後還會遞迴展開內部的捲動子區域，外層元素會被撐高、重新排版。',
        primaryColor: '主題色',
        primaryColorDesc: '腳本介面的強調色，影響設定面板、懸浮按鈕、選擇器與結果預覽。',
        zIndex: '介面層級',
        zIndexDesc:
          '腳本在頁面內的全部浮層（懸浮按鈕、選擇器、渲染提示、結果預覽、訊息提示）共用的 z-index，範圍 10–2147483647。被頁面或其他腳本的浮層蓋住時調高，蓋住頁面內容時調低；設定面板固定在比它高一層的位置（最高 2147483647）。',
        advanced: '進階設定',
        advancedDesc: '顯示偏技術向的設定項目，例如 iframe 深度、展開內部捲動區域和介面層級。',
        fabShow: '顯示懸浮按鈕',
        fabShowDesc: '在頁面邊緣顯示可拖曳的截圖按鈕。',
        fabSize: '懸浮按鈕尺寸',
        fabSizeDesc: '按鈕的直徑，單位為像素。',
        fabPosition: '懸浮按鈕位置',
        resetFab: '重設懸浮按鈕位置',
        resetFabDesc: '將按鈕移回右下角。',
        include: '僅在這些網站執行',
        includeDesc:
          '留空表示所有網站。每行一條規則，支援 example.com、*.example.com、https://example.com/* 或 /正規表達式/。',
        exclude: '不在這些網站執行',
        excludeDesc: '符合的網站不會載入腳本介面，規則格式同上。',
        placeholderHost: 'example.com',
        placeholderUrl: 'https://*.example.com/*'
      },
      hint: {
        pickTitle: '選擇元素',
        pick: '滾輪或 + / − 切換層級 · Shift+滾輪 跳到可捲動層 · 拖曳框選區域 · Ctrl+A 整頁 · Esc 離開',
        touchPick: '輕觸定位 · 雙指換層 · 拖曳框選',
        touchRegion: '放開手指完成框選',
        touchRegionReady: '已框選區域，點「截圖」確認',
        region: '放開滑鼠截取所選區域',
        selected: 'Ctrl+C 複製 · Ctrl+S 儲存',
        zoom: '滾輪或 ± 縮放 · 拖曳平移',
        rendering: '正在轉譯…',
        renderingNote: '可以繼續使用頁面，完成後會彈出結果',
        ready: '已就緒',
        failed: '轉譯失敗',
        preview: '截圖預覽',
        previewUnavailable: '暫時無法預覽，但仍可複製或儲存',
        fullPage: '整頁',
        scrollable: '可捲動',
        inFrame: '頁框',
        shallower: '選擇外層元素',
        deeper: '選擇內層元素',
        esc: 'Esc 關閉'
      },
      action: {
        copy: '複製',
        save: '儲存',
        close: '關閉',
        cancel: '取消',
        capture: '截圖'
      },
      toast: {
        copied: '截圖已複製到剪貼簿',
        copyFailed: '複製失敗，請改用儲存',
        saved: '截圖已儲存',
        saveFailed: '儲存失敗',
        captureFailed: '截圖轉譯失敗',
        captureFailedDetail: '截圖轉譯失敗：{reason}',
        notReady: '截圖尚未完成',
        downscaled: '頁面過大，已自動降低匯出倍率',
        enabledHere: '已為目前站點啟用'
      },
      site: {
        invalidRule: '規則格式無效'
      },
      fab: {
        label: '截圖元素',
        settingsHint: '長按開啟設定'
      }
    }
  }
}

const en: LocaleDefinition = {
  code: 'en',
  label: 'English',
  messages: {
    app: {
      menu: {
        capture: 'Capture element',
        settings: 'Settings',
        enableHere: 'Enable on this site'
      },
      tab: {
        capture: 'Capture',
        trigger: 'Trigger',
        appearance: 'Appearance',
        sites: 'Sites'
      },
      group: {
        picker: 'Selector',
        frame: 'Selection frame',
        theme: 'Theme',
        advanced: 'Advanced',
        output: 'Output',
        shortcut: 'Shortcut',
        fab: 'Floating button',
        rules: 'Loading policy',
        layering: 'Layering'
      },
      field: {
        shortcut: 'Trigger shortcut',
        shortcutDesc: 'Press this combination on any page to start picking an element.',
        pointerPassthrough: 'Mouse passthrough',
        pointerPassthroughDesc:
          'Let picking trigger hover effects, and capture the ones the page renders. Effects that exist only as CSS :hover rules cannot be rendered into the capture.',
        invertZoom: 'Reverse picker zoom direction',
        invertZoomDesc:
          'By default, rolling the wheel up, pressing +, or spreading two fingers walks toward outer layers (up to the full page). Turn this on to walk outward with wheel down, −, or pinching in instead.',
        frameDepth: 'iframe depth',
        frameDepthDesc:
          'How many levels of nested iframes to handle. Every extra level takes longer to render.',
        frameDepth1: '1 level',
        frameDepth2: '2 levels',
        frameDepth3: '3 levels',
        frameDepth4: '4 levels',
        frameDepth5: '5 levels',
        frameDepth6: '6 levels',
        borderColor: 'Border color',
        borderColorDesc: 'Color of the frame shown while picking.',
        borderWidth: 'Border width',
        borderWidthDesc: 'Frame width in pixels.',
        crosshairWidth: 'Crosshair thickness',
        crosshairWidthDesc: 'Width of the crosshair that spans the viewport while picking an element.',
        scale: 'Export scale',
        scaleDesc:
          'Auto uses the device pixel ratio and downscales automatically when the canvas limit is reached.',
        scaleAuto: 'Auto',
        backgroundAuto: 'Match page background',
        backgroundAutoDesc:
          'Sample the page color behind the element so exports match what you see.',
        background: 'Background color',
        backgroundDesc: 'Fill color used when “Match page background” is off.',
        transparent: 'Transparent background',
        transparentDesc: 'Export a transparent PNG and ignore the background color.',
        expandNested: 'Expand nested scroll areas',
        expandNestedDesc:
          'Only the selected element’s own scroll content is expanded. Turning this on also expands scrollable descendants, which reflows and grows the outer element.',
        primaryColor: 'Accent color',
        primaryColorDesc:
          'Accent used across the script UI: settings panel, floating button, picker and result viewer.',
        zIndex: 'UI z-index',
        zIndexDesc:
          'One z-index shared by every overlay the script draws inside the page: floating button, picker, rendering chip, preview and toasts (range 10–2147483647). Raise it when a page or another script covers them, lower it when they cover something they should not. The settings panel always sits one level above it, capped at 2147483647.',
        advanced: 'Advanced settings',
        advancedDesc:
          'Show the technical settings, such as iframe depth, expanding nested scroll areas and the UI z-index.',
        fabShow: 'Show floating button',
        fabShowDesc: 'Show a draggable capture button at the edge of the page.',
        fabSize: 'Floating button size',
        fabSizeDesc: 'Button diameter in pixels.',
        fabPosition: 'Floating button position',
        resetFab: 'Reset floating button position',
        resetFabDesc: 'Move the button back to the bottom-right corner.',
        include: 'Only run on these sites',
        includeDesc:
          'Leave empty to run everywhere. One rule per line: example.com, *.example.com, https://example.com/* or /regex/.',
        exclude: 'Never run on these sites',
        excludeDesc: 'Matching sites do not load the UI. Same rule formats as above.',
        placeholderHost: 'example.com',
        placeholderUrl: 'https://*.example.com/*'
      },
      hint: {
        pickTitle: 'Pick an element',
        pick: 'Wheel or + / − to change layer · Shift+wheel jumps to a scroll container · Drag to select a region · Ctrl+A full page · Esc to exit',
        touchPick: 'Tap to position · Pinch to switch layer · Drag to select a region',
        touchRegion: 'Release to finish the region',
        touchRegionReady: 'Region selected — tap Capture to confirm',
        region: 'Release to capture the selected region',
        selected: 'Ctrl+C to copy · Ctrl+S to save',
        zoom: 'Wheel or ± to zoom · Drag to pan',
        rendering: 'Rendering…',
        renderingNote: 'Keep using the page — the result opens when it is done',
        ready: 'Ready',
        failed: 'Render failed',
        preview: 'Screenshot preview',
        previewUnavailable: 'Preview is unavailable — you can still copy or save',
        fullPage: 'Full page',
        scrollable: 'Scrollable',
        inFrame: 'iframe',
        shallower: 'Select outer element',
        deeper: 'Select inner element',
        esc: 'Esc to close'
      },
      action: {
        copy: 'Copy',
        save: 'Save',
        close: 'Close',
        cancel: 'Cancel',
        capture: 'Capture'
      },
      toast: {
        copied: 'Screenshot copied to clipboard',
        copyFailed: 'Copy failed — use Save instead',
        saved: 'Screenshot saved',
        saveFailed: 'Save failed',
        captureFailed: 'Screenshot rendering failed',
        captureFailedDetail: 'Screenshot rendering failed: {reason}',
        notReady: 'Screenshot is not ready yet',
        downscaled: 'Page is very large; export scale was reduced',
        enabledHere: 'Enabled for this site'
      },
      site: {
        invalidRule: 'Invalid rule'
      },
      fab: {
        label: 'Capture element',
        settingsHint: 'Long-press for settings'
      }
    }
  }
}

export const appMessages: LocaleDefinition[] = [zhCN, zhTW, en]
