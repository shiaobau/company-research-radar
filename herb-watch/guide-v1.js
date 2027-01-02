// 本草行情 · 使用說明。圖片只在使用者開啟說明時載入。
(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const pages = [
    {
      name: '功能總覽',
      entries: [
        ['行情總覽', '前三級共 385 味藥材、539 個品規。先看報價日期，再確認市場、產地及規格。'],
        ['分級瀏覽', '前三級可查價，第四級為目錄。在搜尋欄輸入藥名、別名或品規，即可跨級搜尋。'],
        ['我的關注', '點藥名旁的星號加入「我的關注」。再點一次就能移除。'],
        ['自選組合', '進入「自選組合」，點「編輯組合」即可混選第一至三級的藥材。共 10 組，每組都可另取名稱或清空。'],
        ['品規比較', '點藥材卡片左下的品規數，比較不同市場、產地與規格，並查看近 12 個月走勢。'],
        ['價格走勢', '點藥名或「走勢」，在下方切換 1 年、3 年、5 年或全部期間。'],
        ['幣別切換', '可選人民幣（CNY）或新臺幣（TWD）。點匯率數字可查看來源、日期或調整換算值。']
      ]
    },
    {
      name: '進階應用',
      entries: [
        ['行情警示', '預設涵蓋全站有報價的品規，不限於目前的關注或自選組合。紅鐘表示月漲，綠鐘表示月跌。'],
        ['漲跌排行', '切換「月漲跌」或「年漲跌」，再選「漲幅榜」或「跌幅榜」。'],
        ['自訂警示', '用「統一警示」設定每月漲跌門檻。點品規旁的「⋯」可另設個別警示，個別條件優先，留空則沿用統一門檻。'],
        ['藥材動態', '點警示卡或排行中的藥材，在下方查看走勢及相關新聞。可依月份篩選動態。'],
        ['採購比價', '點品規旁的「⋯」，選「新增採購比價」。輸入每公斤新臺幣單價，至「採購比價」與市場行情對照。'],
        ['更新紀錄', '從網站上方查看查詢起訖時間、成功數量與未取得的品規。'],
        ['每日排程（台灣時間）', '17:37 完整查價。21:37、次日 03:37 與 06:17 補查缺項，全部取得就跳過。若本輪尚未啟動，補查會接手完整查詢。07:37 查詢匯率與新聞。實際時間可能延後。']
      ]
    }
  ];
  function install() {
    const tools = document.querySelector('.top .tools');
    if (!tools || document.getElementById('vGuide')) return;
    const trigger = document.createElement('button');
    trigger.id = 'vGuide';
    trigger.type = 'button';
    trigger.title = '使用說明';
    trigger.setAttribute('aria-label', '使用說明');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.innerHTML = `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
      <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg><span><span>使用</span>說明</span>`;
    tools.prepend(trigger);
    const dialog = document.createElement('dialog');
    dialog.id = 'vGuideDialog';
    dialog.setAttribute('aria-labelledby', 'vGuideTitle');
    dialog.innerHTML = `<div class="vgHead"><h2 id="vGuideTitle" aria-live="polite"></h2>
      <button type="button" id="vgClose" aria-label="關閉使用說明" autofocus>×</button></div>
      <div id="vgView" tabindex="0" role="region" aria-label="導覽內容">
      <img id="vgImage" width="2000" height="2500" draggable="false">
      <div id="vgText" hidden></div></div>
      <div class="vgBar">
      <button type="button" id="vgPrev" aria-label="上一張" title="上一張">‹</button>
      <button type="button" id="vgMode" aria-pressed="false">文字版</button>
      <button type="button" id="vgZoom" aria-pressed="false">放大</button>
      <a id="vgSave">下載圖</a>
      <button type="button" id="vgNext" aria-label="下一張" title="下一張">›</button>
      </div>`;
    document.body.append(dialog);
    const el = id => dialog.querySelector('#vg' + id);
    const viewer = el('View'), graphic = el('Image'), content = el('Text');
    let index = 0, reading = false, zoom = false, gesture = null;
    function scale(on, x = 0, y = 0) {
      zoom = on;
      viewer.classList.toggle('enlarged', on);
      el('Zoom').textContent = on ? '縮小' : '放大';
      el('Zoom').setAttribute('aria-pressed', String(on));
      viewer.scrollLeft = on ? graphic.clientWidth * x - viewer.clientWidth / 2 : 0;
      viewer.scrollTop = on ? graphic.clientHeight * y - viewer.clientHeight / 2 : 0;
    }
    function mode(text) {
      reading = text;
      content.hidden = !text;
      graphic.hidden = text;
      el('Zoom').hidden = text;
      el('Mode').textContent = text ? '圖片版' : '文字版';
      el('Mode').setAttribute('aria-pressed', String(text));
      scale(false);
    }
    function show(n) {
      if (n < 0 || n >= pages.length) return;
      index = n;
      const page = pages[n], num = n + 1;
      const src = new URL('guide-0' + num + '.png', base).href;
      dialog.querySelector('h2').textContent = '使用說明 · ' + page.name + '  ' + num + ' / ' + pages.length;
      el('Prev').disabled = n === 0;
      el('Next').disabled = n === pages.length - 1;
      el('Save').href = src;
      el('Save').download = '本草行情_0' + num + '_' + page.name + '.png';
      content.innerHTML = '<ol>' + page.entries.map(([title, description]) =>
        `<li><strong>${title}</strong><p>${description}</p></li>`).join('') + '</ol>';
      graphic.alt = '本草行情' + page.name + '，點圖放大或選文字版閱讀完整步驟';
      if (graphic.src !== src || (graphic.complete && !graphic.naturalWidth)) graphic.src = src;
      mode(reading);
    }
    trigger.onclick = () => {
      reading = false;
      show(0);
      dialog.showModal();
    };
    el('Close').onclick = () => dialog.close();
    el('Prev').onclick = () => show(index - 1);
    el('Next').onclick = () => show(index + 1);
    el('Mode').onclick = () => mode(!reading);
    el('Zoom').onclick = () => scale(!zoom);
    graphic.onerror = () => mode(true);
    graphic.onclick = event => {
      const rect = graphic.getBoundingClientRect();
      scale(!zoom, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
    };
    dialog.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || zoom) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        show(index + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    viewer.addEventListener('touchstart', e => {
      gesture = !zoom && e.touches.length === 1 ? e.touches[0] : null;
    }, { passive: true });
    viewer.addEventListener('touchcancel', () => { gesture = null; });
    viewer.addEventListener('touchend', e => {
      const start = gesture;
      gesture = null;
      if (!start || e.touches.length || zoom) return;
      const end = e.changedTouches[0], dx = end.clientX - start.clientX;
      if (Math.abs(dx) >= 48 && Math.abs(dx) > 1.5 * Math.abs(end.clientY - start.clientY)) {
        if (e.cancelable) e.preventDefault();
        show(index + (dx < 0 ? 1 : -1));
      }
    }, { passive: false });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})();
