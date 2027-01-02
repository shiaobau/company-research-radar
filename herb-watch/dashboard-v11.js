// Optional presentation layer. Installed by the unlocked dashboard before its first render.
// The quote loader and browser storage stay in the original dashboard.
window.installHerbUI = function installHerbUI(){
'use strict';
if(window.herbStore?.migrated){
 for(const b of user.buys||[])if(!b.spec&&bySid.has(b.sid))b.spec=meta(bySid.get(b.sid));
 save()
}
const original={board,modal,compare,trend,stamp,rank,table,buys,historyTable,info,buyEditor};
modal=(...args)=>{original.modal(...args);dialog.scrollTop=0};
$('.heading .sub').insertAdjacentHTML('afterend','<button id="fxSummary" aria-label="匯率與換算方式"></button>');
$('#tiles').insertAdjacentHTML('beforebegin','<div id="groupTray" hidden></div>');
const panel=$('.alerts'),title=panel.firstElementChild,filters=$('#scope').parentElement;
panel.insertBefore(filters,$('#notices'));
title.insertAdjacentHTML('beforeend','<div class="row settings"><button id="exceptions" class="mutedBtn">個別設定</button></div>');
$('.alerts .settings').append($('#rules'));
filters.insertAdjacentHTML('beforebegin','<div class="alertOptions"></div>');
$('.alertOptions').append(filters);
filters.insertAdjacentHTML('beforeend',`<select id="monitor" aria-label="監看品規"><option value="all">全部品規</option><option value="primary">主規格</option></select>
<select id="noticeSize" aria-label="警示格數"><option value="6">6 格</option><option value="9">9 格</option><option value="12">12 格</option><option value="0">全部展開</option></select>`);
filters.insertAdjacentHTML('afterend','<div id="alertMeta"></div>');

function safe(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')}
Object.assign(paths,{
 graph:'M3 4v16h18M6 15l5-6 4 3 6-8',
 pin:'M8 3h8l-1 7 4 4v1H5v-1l4-4-1-7ZM12 15v7',
 check:'M5 12l4 4L19 6', edit:'M14 5l5 5M4 20l4-1L21 6l-4-4L4 15z',
 sliders:'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h9m4 0h5M7 4h4v4H7zM12 10h4v4h-4zM13 16h4v4h-4z',
 list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',
 dots:'M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0'
});
const groupDefault=i=>'組合 '+(i+1);
cfg.sets=Array.from({length:10},(_,i)=>{
 const prev=cfg.sets?.[i];
 return {name:prev?.name||groupDefault(i),ids:[...new Set(prev?.ids??(i===0?cfg.ids:[]))].filter(id=>herbs[id])}
});
cfg.setIndex=Number.isInteger(cfg.setIndex)&&cfg.setIndex>=0&&cfg.setIndex<cfg.sets.length?cfg.setIndex:0;
const chosenGroup=()=>cfg.sets[cfg.setIndex];
cfg.ids=chosenGroup().ids;
cfg.monitor??='all';
cfg.noticeSize=[6,9,12,0].includes(cfg.noticeSize)?cfg.noticeSize:9;
let direction='all';
const cash=(amount,cur=unit())=>`<span class="cash">${amount}<small>${cur}</small></span>`;
const amount=n=>cash(price(n));
const todayTW=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
const fxValid=x=>x&&['bot','reference'].includes(x.source)&&Number.isFinite(x.rate)&&x.rate>1&&x.rate<15&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&x.date<=todayTW()&&Number.isFinite(Date.parse(x.date));
const fxName=x=>x.source==='bot'?'臺銀即期賣出':'Currency API 參考匯率';
const fxSeed={"source":"bot","rate":4.986,"date":"2026-12-31","checkedAt":"2026-12-31T14:45:12.002Z"};
let daily=fxValid(user.fxCache)&&user.fxCache.date>=fxSeed.date?user.fxCache:fxSeed;
const fxNum=x=>Number(x.toFixed(5)).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:5});
if(!user.fxMode){user.fxMode='auto';if(user.rate!==4.979)user.manualRate=user.rate}
if(user.fxMode!=='manual')user.rate=daily.rate;
let fxPending=null,fxWarning=false;
function fxStamp(){
 const manual=user.fxMode==='manual';
 const place=$('#fxSummary');
 const rate='1 CNY = '+fxNum(user.rate)+' TWD',state=manual?'手動':fxWarning?'沿用':'';
 const sourceText=manual?'手動指定匯率':fxName(daily)+' · '+daily.date+(fxWarning?' · 沿用上次資料':'');
 place.innerHTML='<b>'+rate+'</b>'+(state?'<small>'+state+'</small>':'');
 place.title=sourceText+' · 點選設定匯率';
 place.setAttribute('aria-label','設定匯率，'+rate+'，'+sourceText);
 place.setAttribute('aria-haspopup','dialog');
}
function applyRate(x){
 if(!fxValid(x)||x.date<daily.date)return;
 if(x.date===daily.date&&daily.source==='bot'&&x.source!=='bot')return;
 const previous=user.rate;
 if(user.fxCache?.checkedAt===x.checkedAt&&x.rate===daily.rate&&x.source===daily.source){fxStamp();return}
 daily=x;user.fxCache=x;
 if(user.fxMode==='auto')user.rate=x.rate;
 save();
 if(user.rate!==previous)render();else fxStamp()
}
async function fetchRate(){
 const endpoints=['https://raw.githubusercontent.com/shiaobau/company-research-radar/main/herb-watch/rate.json','./rate.json'];
 let data=null;
 for(const url of endpoints){
  try{
   const r=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
   if(!r.ok)continue;
   const v=await r.json();
   if(fxValid(v)&&v.date>=daily.date){data=v;break}
  }catch{}
 }
 fxWarning=!data||Date.parse(todayTW())-Date.parse(data.date)>4*86400000;
 if(data){
  if(dialog.open)fxPending=data;else applyRate(data)
 }
 fxStamp();return !!data
}
dialog.addEventListener('close',()=>{if(fxPending&&!dialog.open){const x=fxPending;fxPending=null;applyRate(x)}});
function openFx(){
 const auto=user.fxMode==='auto',bot=daily.source==='bot';
 modal('人民幣換算匯率',`<form id="rateForm">
 <div class="fxpanel"><b>1 CNY = ${fxNum(daily.rate)} TWD</b><div>${tierLink(bot?'https://rate.bot.com.tw/xrt/quote/ltm/CNY':'https://github.com/fawazahmed0/exchange-api',fxName(daily))} · ${daily.date}</div>${fxWarning?'<div>目前沿用上次取得的參考匯率。</div>':''}</div>
 <label>換算方式<select id="fxMode"><option value="auto" ${auto?'selected':''}>每日自動更新</option><option value="manual" ${!auto?'selected':''}>手動指定匯率</option></select></label>
 <label id="manualRow">每 1 CNY 可換算的 TWD<input id="rate" type="number" step="0.00001" min="0.00001" max="1000" required value="${user.manualRate||user.rate}"></label>
 <p class="hint">每日台灣時間 07:37 排程查詢臺灣銀行人民幣即期賣出價。臺銀無法讀取時採用 Currency API 每日參考匯率，兩者都無法更新時沿用上次有效值。</p>
 <p class="hint">匯率套用到看板、月價及台幣警示。既有採購紀錄保留當時的換算金額。</p>
 <button class="primary">儲存換算方式</button></form>`);
 const sync=()=>{$('#manualRow').hidden=$('#rate').disabled=$('#fxMode').value==='auto'};
 $('#fxMode').onchange=sync;sync();
 $('#rateForm').onsubmit=e=>{
  e.preventDefault();user.fxMode=$('#fxMode').value;
  if(user.fxMode==='manual')user.manualRate=+$('#rate').value;
  user.rate=user.fxMode==='manual'?user.manualRate:daily.rate;
  dialog.close();save(user.fxMode==='auto'?'已啟用每日更新':'已使用手動匯率');render()
 }
}
$('#fx').hidden=true;$('#fxSummary').onclick=openFx;
// Independent selection screen. Editing a list never changes the level filter on the market board.
const editPage=document.createElement('section');
editPage.id='setWorkspace';editPage.hidden=true;
$('#board').after(editPage);
const setNav=$('#customize');
const editorRoot=editPage;
const tierShort=['全部','一級','二級','三級','四級'];
const two=n=>String(n).padStart(2,'0');
const pickedSet=()=>cfg.sets[editingIndex];
let editingIndex=cfg.setIndex,viewTier=0,only=false,editorOpen=false,sourcePage=[];
const pool=()=>group('all');
const namesFor=ids=>ids.map(id=>herbs[id]).filter(Boolean).sort(byName);
const originalRender=render;
function groupsPaint(){
 const active=cfg.mode==='custom';
 $('#groupTray').hidden=!active;
 $('#customize').hidden=!active;$('#customize').innerHTML=icon('edit')+'編輯組合';
 $('#groupTray').innerHTML=cfg.sets.map((s,i)=>`<button data-set="${i}" aria-pressed="${i===cfg.setIndex}" title="${safe(s.name)}"><span>${safe(s.name)}</span><small>${s.ids.length} 味</small></button>`).join('');
 refreshScopes();
}
function activateGroup(i){
 editingIndex=cfg.setIndex=i;cfg.ids=chosenGroup().ids;cfg.mode='custom';cfg.scope='all';
 expanded=false;direction='all';idx=0;$('#homeQuery').value='';save();board()
}
$('#groupTray').onclick=e=>{const item=e.target.closest('[data-set]');if(item)activateGroup(+item.dataset.set)};
function editorLayout(){
 editorRoot.innerHTML=`<div class="swHeading"><div><h1>自選組合</h1><p>同一組可自由混選第一至三級，切換分級不會清除已選藥材。</p></div>
 <button class="primary" id="doneSel">查看本組行情 ${icon('graph')}</button></div>
 <div class="swLayout"><aside class="card swGroups"><div class="swTitle"><h2>我的組合</h2><span>10 組</span></div>
 <div id="editTabs" aria-label="切換自選組合"></div></aside>
 <div class="card swMain">
 <div class="swName"><label for="groupName">組合名稱</label><div><input id="groupName" autocomplete="off" maxlength="18" aria-label="組合名稱">${icon('edit')}</div>
 <span class="swHint" id="swSave">變更會自動儲存在此瀏覽器</span></div>
 <div class="swSummary"><div class="swTitle"><h2 id="selcount" aria-live="polite"></h2><span id="swTotals"></span>
 <button id="clearSel" class="danger">清空本組</button></div>
 <div id="selChips"></div></div>
 <div class="swTools"><label class="search">${icon('search')}<input type="search" id="choose" placeholder="搜尋藥名、別名、品規或產地" aria-label="搜尋藥材"></label>
 <button id="allFav" class="outline">匯入關注清單</button><button id="addPage" class="outline">加入本頁</button></div>
 <div class="swFilters"><div id="swLevels" role="group" aria-label="篩選分級"></div><button id="selectedOnly" aria-pressed="false">只看已選</button></div>
 <div id="swFeedback"></div><div id="checklist" aria-label="可選藥材"></div>
 <div class="swFoot"><small>第四級為品種目錄，尚無報價。</small><button id="showSet" class="primary">查看本組行情 →</button></div>
 </div></div>`;
 $('#editTabs').onclick=e=>{const tab=e.target.closest('[data-edit-set]');if(tab)switchGroup(+tab.dataset.editSet)};
 $('#groupName').oninput=()=>{pickedSet().name=$('#groupName').value.trim()||groupDefault(editingIndex);persistEdit();paintTabs()};
 $('#groupName').onblur=()=>{$('#groupName').value=pickedSet().name};
 $('#groupName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()};
 $('#choose').oninput=()=>renderChoices();
 $('#swLevels').onclick=e=>{const b=e.target.closest('[data-filter-tier]');if(b){viewTier=+b.dataset.filterTier;renderChoices()}};
 $('#selectedOnly').onclick=()=>{only=!only;viewTier=0;$('#choose').value='';renderChoices()};
 $('#allFav').onclick=()=>addMany(user.fav);
 $('#addPage').onclick=()=>addMany(sourcePage);
 $('#selChips').onclick=e=>{const b=e.target.closest('[data-unpick]');if(b)updatePicks([+b.dataset.unpick],false)};
 $('#checklist').onchange=e=>{
  if(!e.target.matches('input[type=checkbox]'))return;
  updatePicks([+e.target.value],e.target.checked,!only);
 };
 $('#clearSel').onclick=()=>{
  const target=pickedSet();if(!target.ids.length)return;
  modal('清空這個組合？',`<p>將移除「${safe(target.name)}」的 ${target.ids.length} 味藥材，組合名稱、其他組合及關注清單都會保留。</p><div class="swConfirm"><button class="outline" id="swCancel">取消</button><button class="primary" id="swConfirm">確定清空</button></div>`);
  $('#swCancel').onclick=()=>dialog.close();
  $('#swConfirm').onclick=()=>{dialog.close();only=false;updatePicks(target.ids.slice(),false)}
 };
 $('#doneSel').onclick=$('#showSet').onclick=()=>{
  hideEditor();page=3;activateGroup(editingIndex);render();window.scrollTo(0,0)
 }
}
function persistEdit(){
 cfg.ids=chosenGroup().ids;save();
 $('#swSave').textContent='變更會自動儲存在此瀏覽器';
}
function updatePicks(values,add,keepList=false){
 const ids=new Set(pickedSet().ids);
 for(const id of values)if(herbs[id])add?ids.add(id):ids.delete(id);
 pickedSet().ids=[...ids];persistEdit();paintSelection();
 if(!keepList)renderChoices(true)
}
function addMany(ids){
 const before=pickedSet().ids.length;
 updatePicks(ids,true);
 const n=pickedSet().ids.length-before;
 toast(n?'已加入 '+n+' 味':'本組已包含這些藥材')
}
function paintTabs(){
 $('#editTabs').innerHTML=cfg.sets.map((s,j)=>`<button data-edit-set="${j}" aria-pressed="${j===editingIndex}" title="${safe(s.name)}"><i>${two(j+1)}</i><span>${safe(s.name)}</span><small>${s.ids.length} 味</small></button>`).join('')
}
function paintSelection(){
 paintTabs();
 const items=namesFor(pickedSet().ids);
 $('#selcount').textContent='已選 '+items.length+' 味';
 $('#swTotals').textContent=[1,2,3].map(t=>tierShort[t]+' '+items.filter(v=>v.level===t).length).join('　');
 $('#clearSel').disabled=!items.length;
 $('#selChips').innerHTML=items.map(v=>`<button data-unpick="${v.id}" title="移除${v.name}" aria-label="移除${v.name}"><span class="swTag t${v.level}">${tierShort[v.level]}</span>${v.name}<span aria-hidden="true">×</span></button>`).join('')||'<span class="swHint">從下方勾選藥材，可跨級加入同一組。</span>';
}
function renderChoices(keepScroll=false){
 const list=$('#checklist'),last=keepScroll?list.scrollTop:0,ids=new Set(pickedSet().ids),key=$('#choose').value.trim();
 const results=pool().filter(d=>(!only||ids.has(d.id))&&match(d,key));
 const filtered=results.filter(d=>!viewTier||d.level===viewTier);
 $('#swLevels').innerHTML=[0,1,2,3].map(t=>`<button data-filter-tier="${t}" aria-pressed="${viewTier===t}">${t?tiers[t]:'全部'}<small>${t?results.filter(x=>x.level===t).length:results.length}</small></button>`).join('');
 $('#selectedOnly').setAttribute('aria-pressed',String(only));
 $('#selectedOnly').textContent=only?'顯示全部':'只看已選';
 $('#swFeedback').textContent=(only?'已選藥材':'可選藥材')+' · '+filtered.length+' 味　按繁中筆畫排列';
 list.innerHTML=filtered.map(d=>`<label><input type="checkbox" value="${d.id}" ${ids.has(d.id)?'checked':''} aria-label="${d.name}"><span>${d.name}</span><small class="swTag t${d.level}">${tierShort[d.level]}</small></label>`).join('')||`<div class="swNone">${!ids.size&&only?'本組還沒有藥材。':viewTier&&results.length?'本級沒有符合項目，請切換至「全部」。':'找不到符合的藥材，請更換關鍵字。'} <button id="swReset" class="textbtn">顯示全部藥材</button></div>`;
 if($('#swReset'))$('#swReset').onclick=()=>{viewTier=0;only=false;$('#choose').value='';renderChoices()};
 list.scrollTop=last
}
function switchGroup(i){
 editingIndex=i;only=false;viewTier=0;$('#choose').value='';
 $('#groupName').value=pickedSet().name;
 paintSelection();renderChoices();
}
function hideEditor(){
 editorOpen=false;editorRoot.hidden=true;
 document.body.classList.remove('editingSets');
}
function editGroups(event){
 if(editorOpen)return;
 sourcePage=lastBoardPage.slice();
 if(!$('#editTabs'))editorLayout();
 $('#allFav').disabled=!user.fav.length;$('#addPage').disabled=!sourcePage.length;
 $('#addPage').textContent=sourcePage.length?'加入看板本頁 '+sourcePage.length+' 味':'加入看板本頁';
 $('#addPage').hidden=!sourcePage.length;
 editorOpen=true;editorRoot.hidden=false;
 document.body.classList.add('editingSets');
 switchGroup(cfg.setIndex);window.scrollTo(0,0)
}

$('#customize').onclick=editGroups;

monitored=function monitored(list,rulesOnly=false){
 return list.flatMap(c=>specs(c.id).filter(q=>cfg.rules[q.sid]||(!rulesOnly&&(cfg.monitor==='all'||q===herbs[c.id]))))
}
function flagFor(kind,title){
 return `<span class="flag ${kind}" role="img" title="${safe(title)}" aria-label="${safe(title)}">${bell}</span>`
}
const dirName={up:'上漲',down:'下跌',same:'持平達標'};
function alertFlags(d){
 const hits=monitored([d]).filter(q=>triggers(q).length);
 return ['up','down','same'].map(side=>{
  const covered=hits.filter(q=>tone(q.mo)===side);
  return covered.length?flagFor(side,dirName[side]+'警示 · '+covered.map(q=>meta(q)+' '+pct(q.mo)).join('、')):''
 }).join('')
}
const threshold=(n,up)=>n>0?(up?'月漲 ≥ ':'月跌 ≥ ')+n+'%':(up?'月漲關閉':'月跌關閉');
alerts=function alerts(){
 clearInterval(timerNotice);
 refreshBadge();if(!inAlerts)return;
 paintMarket();
 const pool=monitored(scopeList(),cfg.scope==='rules');
 const items=pool.map(d=>({d,t:triggers(d)})).filter(x=>x.t.length).sort((a,b)=>Number(!!cfg.rules[b.d.sid])-Number(!!cfg.rules[a.d.sid])||Math.abs(b.d.mo)-Math.abs(a.d.mo)||byName(a.d,b.d));
 const counts={all:items.length,up:0,down:0,same:0};
 items.forEach(x=>counts[tone(x.d.mo)]++);
 const matched=direction==='all'?items:items.filter(x=>tone(x.d.mo)===direction);
 $('#alertNum').textContent=items.length+' / '+pool.length+' 個品規達標';
 $('#exceptions').innerHTML=icon('list')+'個別設定清單';
 $('#monitor').value=cfg.monitor;$('#monitor').disabled=cfg.scope==='rules';
 $('#noticeSize').value=String(cfg.noticeSize);
 alertSelection=matched.map(x=>x.d);
 const counter=(k,l,n)=>`<button class="${k}" data-dir="${k}" aria-pressed="${direction===k}"><span>${k==='all'?icon('list'):flagFor(k,l)}${l}</span><b>${n}</b></button>`;
 $('#summaryCards').innerHTML=counter('all','全部警示',counts.all)+counter('up','上漲警示',counts.up)+counter('down','下跌警示',counts.down)+(counts.same?counter('same','持平達標',counts.same):'')+`<button class="manual" id="customRuleList" title="全站個別設定清單，包含尚未達標的品規"><span>${icon('sliders')}個別設定</span><b>${choices.filter(q=>cfg.rules[q.sid]).length}</b></button>`;
 $('#customRuleList').onclick=showRules;
 $('#summaryCards').onclick=e=>{const b=e.target.closest('[data-dir]');if(b){direction=b.dataset.dir;alerts()}};
 $('#alertMeta').innerHTML=`<span>統一條件　${threshold(cfg.rise,true)}　${threshold(cfg.fall,false)}</span>`;
 $('#scopeHint').textContent=$('#scope').selectedOptions[0]?.textContent+' · '+(direction==='all'?'全部':dirName[direction])+' '+matched.length+' 個品規';

 const newKey=[cfg.scope,direction,cfg.monitor,cfg.noticeSize].join('/');
 if(newKey!==alertFilterKey){if(expanded&&!topSid)collapse();rot=0;alertFilterKey=newKey}
 const size=cfg.noticeSize||matched.length||1,pages=Math.max(1,Math.ceil(matched.length/size));
 if(expanded&&alertSid){
  const position=matched.findIndex(x=>x.d.sid===alertSid);
  if(position<0)collapse();else rot=Math.floor(position/size)
 }
 rot=Math.min(rot,pages-1);
 function paint(){
  parkTrend();
  const first=rot*size;
  $('#notices').innerHTML=(matched.length?`<div class="noticegrid">${matched.slice(first,first+size).map(({d,t})=>`<button class="notice ${tone(d.mo)}" aria-controls="vTrend" aria-expanded="false" data-view="${d.sid}">
   <span class="nTop">${flagFor(tone(d.mo),dirName[tone(d.mo)]+'警示')}<b>${d.name}</b><b>${pct(d.mo)}</b></span>
   <span class="nPrice">${amount(d.p)}<span>${meta(d)}</span></span>
   <span class="nReason">${cfg.rules[d.sid]?'個別 · ':''}${t.join('、')} · ${short(d)}</span>
  </button>`).join('')}</div>`:`<div class="quiet">${pool.length?'目前沒有符合這組條件的品規。':'此範圍沒有可監看的品規。'}</div>`)+
  `<div class="between bottom"><span>每個品規只計一次，第四級目錄未納入。${cfg.monitor==='primary'?'已另設條件的品規仍會監看。':'點選警示可查看該品規走勢。'}</span>${pages>1?`<div class="row"><button id="pause">${paused?'繼續':'暫停'}輪播</button><button id="backAlert">上一組</button><span>${rot+1} / ${pages}</span><button id="turn">下一組</button></div>`:''}</div>`;
  if(pages>1){
   $('#pause').onclick=()=>{paused=!paused;paint()};
   $('#backAlert').onclick=()=>turn(-1);
   $('#turn').onclick=()=>turn(1)
  }
  newsBadges();pauseState();if(expanded)paintTrend()
 }
 function turn(by){if(expanded)collapse();rot=(rot+by+pages)%pages;paint()}
 paint();
 if(pages>1)timerNotice=setInterval(()=>{if(inAlerts&&!expanded&&!paused&&!dialog.open&&!queryWindow.open&&!document.hidden&&!$('.alerts').matches(':hover')&&!document.activeElement?.closest('#notices button:not(.notice)'))turn(1)},12000)
}
$('#scope').onchange=e=>{cfg.scope=e.target.value;direction='all';save();alerts()};
$('#monitor').onchange=e=>{cfg.monitor=e.target.value;direction='all';save();render()};
$('#noticeSize').onchange=e=>{cfg.noticeSize=+e.target.value;save();alerts()};
const field=(label,id,v,hint,required=false)=>`<label>${label}<input type="number" min="0" max="10000000" step="0.01" id="${id}" value="${v??''}" placeholder="${hint}" ${required?'required':''}></label>`;
function unified(){
 modal('統一警示',`<form id="globalRuleForm">
 <p>所有監看中的品規共用下列月漲跌門檻。輸入 0 可關閉該方向。</p>
 <div class="pair">${field('月漲幅達（%）','rise',cfg.rise,'關閉',true)}${field('月跌幅達（%）','fall',cfg.fall,'關閉',true)}</div>
 <div id="estimate" class="fxpanel"></div>
 <p class="hint">個別設定優先，空白欄位沿用統一條件。看板會以紅鐘標示上漲、綠鐘標示下跌。</p>
 <button class="primary">儲存統一警示</button><button type="button" class="mutedBtn" id="editExceptions">管理個別設定 (${Object.keys(cfg.rules).length})</button></form>`);
 const estimate=()=>{
  const a=+$('#rise').value,b=+$('#fall').value;
  const stats=x=>x.filter(q=>(a>0&&q.mo>=a)||(b>0&&q.mo<=-b)).length;
  $('#estimate').innerHTML=`<b>套用統一門檻的試算</b><div>全部品規　${stats(quotes)} / ${quotes.length}　·　主規格　${stats(herbs)} / ${rows.size}</div><small>試算不含個別條件或清單篩選。</small>`
 };
 $('#globalRuleForm').oninput=estimate;estimate();
 $('#editExceptions').onclick=showRules;
 $('#globalRuleForm').onsubmit=e=>{e.preventDefault();cfg.rise=+$('#rise').value;cfg.fall=+$('#fall').value;direction='all';dialog.close();save('已更新統一警示');render()}
}
function showRules(){
 const specific=choices.filter(d=>cfg.rules[d.sid]);
 modal('個別警示設定',`<div class="between"><span class="hint">共 ${specific.length} 個品規，包含尚未達標的設定。</span><button class="outline" id="addRule">＋ 新增設定</button></div>
 <div class="rulesList">${specific.map(d=>{
  const r=cfg.rules[d.sid],hit=triggers(d);
  const desc=[r.low?'目標價 ≤ '+fmt(r.low)+' '+r.unit:'',r.high?'上限 ≥ '+fmt(r.high)+' '+r.unit:'',r.rise!=null?threshold(r.rise,true):'',r.fall!=null?threshold(r.fall,false):''].filter(Boolean).join('　');
  return `<div class="specCard"><div class="between"><div><b>${d.name}</b>　${meta(d)}</div><span class="${hit.length?tone(d.mo):'same'}">${hit.length?'已達標':'未達標'}</span></div><p>${desc}</p><div class="between"><span class="meta">${amount(d.p)} · 月 ${pct(d.mo)}</span><div class="row"><button class="textbtn" data-alert="${d.sid}">編輯</button><button class="danger" data-clear-rule="${d.sid}">移除</button></div></div></div>`
 }).join('')||'<div class="quiet">目前沒有個別設定，所有品規都沿用統一條件。</div>'}</div>`,true);
 $('#addRule').onclick=()=>rules(shown().find(d=>d.sid)?.sid||selected().sid);
 $('.rulesList').onclick=e=>{
  const b=e.target.closest('[data-clear-rule]');if(!b)return;
  if(!b.hasAttribute('data-confirm')){b.dataset.confirm='1';b.textContent='確認移除';return}
  delete cfg.rules[b.dataset.clearRule];save();render();showRules()
 }
}
rules=function rules(id){
 modal('個別品規警示',`<form id="rulesForm">
 <label>選取藥材及品規<select id="ruleHerb">${choices.map(d=>`<option value="${d.sid}" ${d.sid===id?'selected':''}>${cfg.rules[d.sid]?'★ ':''}${d.name} · ${meta(d)}</option>`).join('')}</select></label>
 <div id="oneRule"></div><p id="warn" class="danger"></p><button class="primary">儲存個別設定</button>
 <div class="between"><button type="button" id="goRules" class="mutedBtn">查看個別設定清單</button><button type="button" class="danger" id="removeRule">恢復統一條件</button></div></form>`);
 const redraw=()=>{
  const d=bySid.get(id),r=cfg.rules[id]||{};
  $('#oneRule').innerHTML=`<div class="between"><b>${fmt(d.p)} CNY / kg</b><select aria-label="條件幣別" id="ru"><option value="CNY">人民幣 CNY</option><option value="TWD">新臺幣 TWD</option></select></div>
  <div class="pair">${field('採購目標價 ≤','low',r.low,'不限') }${field('價格上限 ≥','high',r.high,'不限') }${field('月漲幅（%）','rup',r.rise,'沿用 '+cfg.rise+'%') }${field('月跌幅（%）','rdown',r.fall,'沿用 '+cfg.fall+'%')}</div>
  <p class="hint">漲跌欄留空沿用統一警示，填 0 關閉該方向。任一條件達標即顯示，每次只修改這個品規。</p>`;
  $('#ru').value=r.unit||'CNY';$('#warn').textContent='';
  $('#removeRule').hidden=!cfg.rules[id]
 };
 $('#ruleHerb').onchange=e=>{id=e.target.value;redraw()};redraw();
 $('#goRules').onclick=showRules;
 $('#removeRule').onclick=()=>{delete cfg.rules[id];dialog.close();save('已恢復統一條件');render()};
 $('#rulesForm').onsubmit=e=>{
  e.preventDefault();const opt={unit:$('#ru').value};
  for(const [key,field] of [['low','low'],['high','high'],['rise','rup'],['fall','rdown']]){
   const v=$('#'+field).value;if(v!==''&&(+v>0||['rise','fall'].includes(key)))opt[key]=+v
  }
  if(opt.high&&opt.low&&opt.high<=opt.low){$('#warn').textContent='上限須大於採購目標價';return}
  if(Object.keys(opt).length>1)cfg.rules[id]=opt;else delete cfg.rules[id];
  dialog.close();save('個別警示已更新');render()
 }
}
$('#rules').onclick=unified;
$('#exceptions').onclick=showRules;

function miniTrend(v){
 const h=v.h.slice(-12),valid=h.filter(Number.isFinite),min=Math.min(...valid),max=Math.max(...valid);
 let path='',dots='';
 h.forEach((n,i)=>{
  if(n==null)return;
  const x=6+i*20,y=max===min?24:42-36*(n-min)/(max-min);
  path+=(h[i-1]==null?'M':'L')+x+' '+y;
  dots+=`<circle cx="${x}" cy="${y}" r="3.4" fill="currentColor" stroke="white"><title>${monthLabel(60+i)}　${price(n)} ${unit()}</title></circle>`
 });
 return `<button class="miniTrend" data-view="${v.sid}" data-twelve aria-label="查看${meta(v)}近 12 個月走勢">
  <span class="between"><b>近 12 個月</b><span>${valid.length===12?unit()+' / kg':valid.length+' 筆月價'}</span></span>
  ${valid.length?`<svg viewBox="0 0 232 48" class="${tone(valid.at(-1)-valid[0])}" fill="none"><path stroke="#d4e2dd" stroke-dasharray="3 3" d="M6 24H226"/><path d="${path}" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>${dots}</svg>`:'<span>暫無月價</span>'}
  <span class="between"><span>${monthLabel(60)}</span><span>${monthLabel(71)}</span></span></button>`
}
function ops(v,card=false){
 const active=!card&&v===selected(),isMain=v===herbs[v.id];
 return `<button data-view="${v.sid}" ${card?'data-twelve':''} class="look ${active?'now':''}" ${active?'disabled':''}>${icon(active?'check':'graph')}${active?'檢視中':'走勢'}</button>${isMain?'':`<button data-main="${v.sid}">${icon('pin')}設為主規格</button>`}<button data-more="${v.sid}" aria-label="${meta(v)}更多操作" title="個別警示與採購比價">${icon('dots')}</button>`
}
function more(sid){
 const d=bySid.get(sid);
 modal(d.name+' · 更多操作',`<p>${meta(d)}　${amount(d.p)} / kg</p><div class="moreMenu">
 <button data-view="${sid}" data-twelve>${icon('graph')}近 12 個月走勢</button>
 <button data-purchase="${sid}">${icon('plus')}新增採購比價</button>
 <button data-alert="${sid}">${icon('sliders')}${cfg.rules[sid]?'編輯':'設定'}個別警示</button>
 <button id="seeRules">${icon('list')}個別設定清單</button></div>`);
 $('#seeRules').onclick=showRules
}
specCards=function specCards(id){
 return specs(id).map(v=>{
 const main=herbs[id]===v,hits=(main||cfg.monitor==="all"||cfg.rules[v.sid])?triggers(v):[];
 return `<div class="specCard specGrid ${main?'chosen':''}">
 <div><div class="row"><b>${meta(v)}</b> ${hits.length?flagFor(tone(v.mo),hits.join('、')):''} ${main?'<span class="master">主規格</span>':''}</div>
 <div class="meta row"><strong>${amount(v.p)}</strong><span class="${tone(v.mo)}">月 ${pct(v.mo)}</span>${source(v,v.date)}</div>
 <div class="row ops">${ops(v,true)}</div></div>${miniTrend(v)}</div>`
 }).join('')
}

$('#rules').innerHTML=icon('sliders')+'統一警示';
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-twelve'))months=12;
 if(b.dataset.more)more(b.dataset.more)
},true);

// Decorate numeric cells only. Calculations and spreadsheet values remain numeric.
function moneyLabels(selector,currency=unit()){
 for(const el of $$(selector)){
  if(!el.childElementCount&&/^[\d,.]+$/.test(el.textContent.trim()))el.innerHTML=cash(el.textContent.trim(),currency)
 }
}
stamp=()=>{original.stamp();fxStamp()};
board=()=>{
 parkTrend();groupsPaint();original.board();
 moneyLabels('#tiles .number b');
 for(const card of $$('#tiles .tile:not(.absent)')){
  const d=herbs[+card.dataset.group];if(!d)continue;
  const header=card.querySelector('.row');
  header.querySelectorAll('.flag').forEach(el=>el.remove());
  header.insertAdjacentHTML('beforeend',alertFlags(d))
 }
 const empty=$('#tiles .empty');
 if(empty&&!homeSearch()&&cfg.mode==='custom'){
  empty.innerHTML='這個組合目前為空。 <button class="outline" id="emptyEdit">挑選藥材</button>';
  $('#emptyEdit').onclick=editGroups
 }
 finishBoard();
};

compare=()=>{
 original.compare();
 $('#compare .toolbar [data-alert]')?.remove();
 $$('#compare .ops').forEach((cell,i)=>cell.innerHTML=ops(specs(current)[i]));
 moneyLabels('#compare .money');
 $('#compare .hint').textContent='點選「走勢」切換品規。主規格用於看板與排行，點「⋯」可單獨設定警示或採購比價。'
};
trend=()=>{
 original.trend();moneyLabels('#stats strong');
 $('#history').onclick=historyTable;paintMarkers()
};
historyTable=()=>{original.historyTable();moneyLabels('.hist tbody td:not(:first-child)')};
rank=()=>{};
table=()=>{original.table();moneyLabels('#market .money')};
$('#query').oninput=$('#area').onchange=$('#move').onchange=table;
buys=()=>{
 original.buys();moneyLabels('#purchases tbody td:nth-child(3),#purchases tbody td:nth-child(4)','TWD');
 for(const el of $$('#purchases th'))el.textContent=el.textContent.replace('NT$','TWD')
};
buyEditor=sid=>{
 original.buyEditor(sid);
 const label=$('#cost').parentElement.firstChild;
 if(label.nodeType===3)label.textContent='採購單價（TWD／公斤）';
 const baseUpdate=$('#cost').oninput;
 const update=()=>{
  baseUpdate();const d=$('#diff');
  d.innerHTML=d.innerHTML.replace('NT$','TWD').replace('人民幣','CNY')
 };
 $('#herb').onchange=$('#cost').oninput=update;update()
};
info=()=>{
 original.info();
 for(const el of $$('#body b'))if(el.textContent==='四級名單為測試用暫編')el.textContent='四級名單為暫編分級';
 const p=$$('#body p').find(x=>x.querySelector('b')?.textContent==='個人設定');
 if(p)p.innerHTML='<b>個人設定</b>　關注與自選以藥材為單位。警示預設涵蓋所有有報價的品規，也可切換成主規格。個別條件優先，鈴鐺顏色依該品規月漲跌顯示。更換主規格或匯率時，已儲存的採購紀錄保留原值。個人資料僅儲存在這台裝置，清除網站資料會刪除本機紀錄。'
};
$('#basis').onclick=$('#info').onclick=()=>{info();updateInfo()};


// Combine the board, favorites, and inline details without changing the storage format.
let inAlerts=false,expanded=false,lastBoardPage=[],alertSelection=[],sortKey='name',sortSign=1;
const home=$('#board'),tiles=$('#tiles'),nav=$('nav'),tools=$('.tools'),brand=$('.brand');
const make=(tag,id,cls='')=>{const el=document.createElement(tag);el.id=id;el.className=cls;return el};
const navHome=$('nav [data-page="3"]'),navBuy=$('nav [data-page="2"]'),navAlarm=make('button','vAlarm');
const mainNav=[navHome,navAlarm,navBuy];
document.body.classList.add('herb6');
nav.classList.add('vNav');
for(const item of nav.querySelectorAll('[data-page]'))item.hidden=true;
navHome.hidden=navBuy.hidden=false;
brand.classList.add('siteName');brand.querySelector('.staging')?.remove();document.title='本草行情｜中藥材行情看板';
paths.overview='M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z';
paths.receipt='M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6M9 12h6M9 16h3';
navHome.innerHTML=icon('overview')+'行情總覽';navHome.classList.add('vHome');
navBuy.innerHTML=icon('receipt')+'採購比價';
navAlarm.innerHTML=bell+'行情警示<small id="vBadge"></small>';
navHome.after(navAlarm);nav.append(navBuy);
const updateBtn=make('button','vHistoryButton','flat');
paths.recent='M3 4v5h5M3.5 9a9 9 0 1 1 1 8M12 7v5l3 2';
paths.duration='M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2';
updateBtn.innerHTML=icon('recent')+'更新紀錄';updateBtn.setAttribute('aria-haspopup','dialog');tools.prepend(updateBtn);
const strip=make('div','vStrip');
const heading=$('.heading'),sub=$('.heading .sub'),fxBox=$('#fxSummary');
const updateAt=make('button','vTime'),totals=make('span','vTotals');
heading.prepend(strip);strip.append(sub,updateAt);
strip.after(totals);heading.querySelector('.exchange').prepend(fxBox);
const controls=$('.boardbar'),row=make('div','vModes'),modes=$('#modes'),tierBar=$('.tierbar'),note=$('.tiernote');
tierBar.before(row);row.append(modes,$('#customize'));
const modeBtn=mode=>$('#modes [data-mode="'+mode+'"]');
modeBtn('fav').innerHTML='我的關注<small id="vStars"></small>';modeBtn('custom').textContent='自選組合';
const searchBox=$('#homeQuery').closest('.search')||$('#homeQuery');
controls.prepend(searchBox);
row.after($('#groupTray'));tierBar.append(note);
const favView=make('div','vFavView','switch');
favView.innerHTML='<button data-format="cards">卡片</button><button data-format="list">列表</button>';
row.append(favView);
const favList=make('div','vFavList','card');
favList.hidden=true;tiles.before(favList);
const scope=$('#scope'),alarm=make('section','vAlertPage');
home.after(alarm);alarm.hidden=true;alarm.append(panel);
panel.insertAdjacentHTML('beforebegin','<div id="summaryCards"></div>');
panel.querySelector('.alertOptions').insertAdjacentHTML('afterend','<div id="scopeHint"></div>');
scope.setAttribute('aria-label','警示範圍');
function refreshScopes(){
 const options=[['all','全部藥材'],['tier1','第一級'],['tier2','第二級'],['tier3','第三級'],['fav','我的關注'],['page','看板本頁'],['rules','已有個別設定']];
 const opts=options.concat(cfg.sets.map((s,i)=>[i===cfg.setIndex?'custom':'set'+i,'自選 '+two(i+1)+' · '+s.name]));
 if(!opts.some(([v])=>v===cfg.scope))cfg.scope='all';
 scope.replaceChildren(...opts.map(([value,label])=>new Option(label,value)));
 scope.value=cfg.scope
}
function scopeList(){
 if(cfg.scope.startsWith('tier'))return pool().filter(d=>d.level===Number(cfg.scope.slice(4)));
 if(cfg.scope.startsWith('set'))return namesFor(cfg.sets[+cfg.scope.slice(3)]?.ids||[]);
 if(cfg.scope==='page')return isList()?favRows():shown().filter(d=>herbs[d.id]);
 return group(cfg.scope)
}

// The market compares every quoted movement in the chosen pool, independently of alert thresholds.
const marketBox=make('section','marketBoard');
alarm.prepend(marketBox);
marketBox.innerHTML=`<div class="marketHeading"><h2>市場行情總覽</h2>
 <div class="marketFilters">
 <div class="switch" role="group" aria-label="排行期間"><button data-period="mo" aria-pressed="true" class="on">月漲跌</button><button data-period="yr" aria-pressed="false">年漲跌</button></div>
 <select id="rankScope" aria-label="排行榜範圍"></select>
 <select id="rankSpec" aria-label="排行品規"><option value="primary">主規格</option><option value="all">全部品規</option></select>
 </div></div>
 <div id="marketCounts"></div>
 <section id="rankBlock" class="card" aria-label="漲跌排行榜">
 <div class="rankTop"><h2 id="rankTitle">月漲跌排行</h2><small id="rankCount"></small>
 <select id="rankLimit" aria-label="每榜顯示數量"><option value="10">前 10 名</option><option value="20">前 20 名</option><option value="50">前 50 名</option><option value="0">全部名次</option></select>
 <button id="rankFold" aria-expanded="true" aria-controls="rankContent">收合排行</button></div>
 <div id="rankContent"><div id="rankTabs" class="switch" role="group" aria-label="選擇漲跌榜"><button data-side="up">漲幅榜</button><button data-side="down">跌幅榜</button></div>
 <div id="rankGrid"></div>
 <div class="rankFoot">依漲跌幅排序，不受警示門檻限制。點選品規可展開走勢及藥材動態。</div></div></section>`;
const ranking={period:'mo',scope:'all',spec:'primary',limit:10,side:'up'};
const rankGrid=$('#rankGrid');
let topSid='';
const alertHead=panel.querySelector('h2');
if(alertHead)alertHead.textContent='行情警示清單';
const alertBar=$('#summaryCards');
panel.insertBefore(alertBar,panel.querySelector('.alertOptions'));
function rankList(){
 const s=ranking.scope;
 let data=s==='fav'?group('fav'):s.startsWith('tier')?pool().filter(d=>d.level===Number(s.slice(4))):s.startsWith('set')?namesFor(cfg.sets[Number(s.slice(3))]?.ids||[]):pool();
 return ranking.spec==='primary'?data:data.flatMap(d=>specs(d.id))
}
function rankItem(d,n,side){
 if(!d)return `<div class="rankBlank ${side}" aria-hidden="true"></div>`;
 const change=pct(d[ranking.period]);
 return `<button class="rankItem ${side}" data-rank-sid="${safe(d.sid)}" aria-controls="vTrend" aria-expanded="false">
 <span class="place">${n}</span><span class="rankHerb"><b>${safe(d.name)}</b><small title="${safe(meta(d))}">${safe(meta(d))}</small></span>
 <span class="mobileSpec" aria-hidden="true">${safe(meta(d))}</span><span class="rankLine">${spark(d)}</span><span class="rankRate">${amount(d.p)}</span>
 <b class="rankMove">${change}</b></button>`
}
function changeRankSide(side){
 ranking.side=side;rankGrid.dataset.side=side;
 for(const b of $$('#rankTabs [data-side]')){
  const active=b.dataset.side===side;
  b.setAttribute('aria-pressed',active);b.classList.toggle('on',active)
 }
}
function paintMarket(){
 if(!inAlerts)return;
 if(topSid)parkTrend();
 const scopes=[['all','全部藥材'],['tier1','第一級'],['tier2','第二級'],['tier3','第三級'],['fav','我的關注'],...cfg.sets.map((s,i)=>['set'+i,'自選 '+two(i+1)+' · '+s.name])];
 $('#rankScope').replaceChildren(...scopes.map(([key,name])=>new Option(name,key)));$('#rankScope').value=ranking.scope;
 $('#rankSpec').value=ranking.spec;$('#rankLimit').value=String(ranking.limit);
 for(const b of $$('[data-period]')){
  const active=b.dataset.period===ranking.period;b.classList.toggle('on',active);b.setAttribute('aria-pressed',active)
 }
 const k=ranking.period,caption=k==='mo'?'月漲跌':'年漲跌';
 const list=rankList(),valid=list.filter(d=>Number.isFinite(d[k]));
 const order=(a,b)=>Math.abs(b[k])-Math.abs(a[k])||byName(a,b)||stroke.compare(meta(a),meta(b))||stroke.compare(a.sid,b.sid);
 const ups=valid.filter(q=>q[k]>0).sort(order),downs=valid.filter(q=>q[k]<0).sort(order);
 const flat=valid.length-ups.length-downs.length;
 const counter=(type,label,n)=>`<div class="marketStat ${type}"><span>${label}</span><strong>${n}</strong></div>`;
 const globalCount=$('#vBadge').textContent;
 $('#marketCounts').innerHTML=counter('up','上漲',ups.length)+counter('down','下跌',downs.length)+counter('steady','持平',flat)+
  `<button class="marketStat flagged" id="jumpToAlerts" title="前往下方的行情警示清單"><span>${bell} 全站警示</span><strong>${globalCount}</strong><small>查看清單 ↓</small></button>`;
 $('#jumpToAlerts').onclick=()=>{panel.scrollIntoView({block:'start'});$('#scope').focus({preventScroll:true})};
 $('#rankTitle').textContent=caption+'排行';
 $('#rankCount').textContent=(ranking.spec==='primary'?'每味取主規格':'依品規分列')+' · '+valid.length+(ranking.spec==='primary'?' 味':' 個品規')+(valid.length<list.length?'，另有 '+(list.length-valid.length)+' 筆缺值':'');
 const heading=(side,name,total)=>`<div class="rankHeader ${side}"><span class="place">#</span><b>${name} <small>${total}</small></b><span class="rankLine">近 12 月</span><span>報價／kg</span><span>${caption}</span></div>`;
 const n=Math.min(Math.max(ups.length,downs.length),ranking.limit||Infinity);
 let html=heading('up','漲幅榜',ups.length)+heading('down','跌幅榜',downs.length);
 function line(d,i,side,total){
  if(!total&&i===0)return `<div class="rankNo ${side}">${list.length?'沒有'+(side==='up'?'上漲':'下跌')+'的品規':'此範圍尚無報價'}</div>`;
  return rankItem(d,i+1,side)
 }
 for(let i=0;i<Math.max(1,n);i++)html+=line(ups[i],i,'up',ups.length)+line(downs[i],i,'down',downs.length);
 rankGrid.innerHTML=html;
 changeRankSide(ranking.side);
 if(topSid&&!rankAnchor())collapse()
}
function rankAnchor(){return [...rankGrid.querySelectorAll('[data-rank-sid]')].find(el=>el.dataset.rankSid===topSid)}
function setRank(key,value){
 if(topSid)collapse();
 ranking[key]=value;paintMarket()
}
$('#rankScope').onchange=e=>setRank('scope',e.target.value);
$('#rankSpec').onchange=e=>setRank('spec',e.target.value);
$('#rankLimit').onchange=e=>setRank('limit',+e.target.value);
$('#rankFold').onclick=e=>{
 const el=$('#rankContent');if(topSid)collapse();
 el.hidden=!el.hidden;e.currentTarget.setAttribute('aria-expanded',!el.hidden);e.currentTarget.textContent=el.hidden?'展開排行':'收合排行'
};
marketBox.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.period){setRank('period',b.dataset.period);return}
 if(b.dataset.side){if(topSid)collapse();changeRankSide(b.dataset.side);return}
 if(!b.dataset.rankSid)return;
 const d=bySid.get(b.dataset.rankSid);if(!d)return;
 if(topSid===d.sid){collapse();return}
 collapse();topSid=d.sid;changeRankSide(b.classList.contains('up')?'up':'down');
 current=d.id;viewed=d.sid;expanded=true;months=12;paintTrend(true)
});

function refreshBadge(){
 const n=monitored(pool()).filter(v=>triggers(v).length).length;
 $('#vBadge').textContent=n;navAlarm.title='全站共有 '+n+' 個品規達標';
 navAlarm.setAttribute('aria-label','行情警示，全站 '+n+' 個品規達標');
 $('#vStars').textContent=String(user.fav.length)
}
function navState(){
 const index=page===2?2:inAlerts?1:0;
 mainNav.forEach((b,i)=>{b.classList.toggle('on',index===i);if(index===i)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 alarm.hidden=!inAlerts||editorOpen;panel.hidden=!inAlerts;
 if(inAlerts||editorOpen)home.hidden=true;
 $('#export').hidden=editorOpen;
 document.body.classList.toggle('vBuy',page===2);
 document.body.classList.toggle('vAlarms',inAlerts)
}
function changePage(index){
 if(editorOpen)hideEditor();
 if(inAlerts!==(index===1)||index===2)collapse();
 if(index===1&&!inAlerts){
  direction='all';cfg.scope='all';rot=0;alertFilterKey=''
 }
 inAlerts=index===1;page=index===2?2:3;
 if(!inAlerts)clearInterval(timerNotice);
 render();window.scrollTo(0,0)
}
nav.addEventListener('click',e=>{
 const n=mainNav.indexOf(e.target.closest('button'));
 if(n>=0){e.preventDefault();e.stopImmediatePropagation();changePage(n)}
},true);
for(const btn of $$('[data-mode]')){
 btn.onclick=()=>{
  if(cfg.mode===btn.dataset.mode)return;
  if(cfg.mode!=='custom'&&btn.dataset.mode==='custom')lastBoardPage=(isList()?favRows():shown()).filter(d=>herbs[d.id]).map(d=>d.id);
  cfg.mode=btn.dataset.mode;idx=0;direction='all';expanded=false;
  cfg.scope='all';
  $('#homeQuery').value='';save();board()
 }
}
favView.onclick=e=>{
 const button=e.target.closest('[data-format]');if(!button)return;
 cfg.favView=button.dataset.format;expanded=false;idx=0;save();board()
};
$('#tiers').addEventListener('click',()=>{expanded=false},true);
$('#homeQuery').addEventListener('input',()=>{expanded=false},true);
for(const id of ['#prev','#next','#sizes'])$(id).addEventListener('click',()=>{expanded=false},true);
const isList=()=>cfg.mode==='fav'&&cfg.favView==='list';
let market='',movement='';
function favRows(){
 const all=listing().filter(d=>(!market||d.market===market)&&(!movement||tone(d.mo)===movement));
 return all.sort((a,b)=>sortSign*(sortKey==='name'?byName(a,b):typeof a[sortKey]==='number'?a[sortKey]-b[sortKey]:stroke.compare(a[sortKey],b[sortKey]))||byName(a,b))
}
function paintList(){
 const markets=Array.from(new Set(group('fav').map(d=>d.market))).sort(stroke.compare);
 if(!markets.includes(market))market='';
 const fields=[['name','藥材'],['market','市場／產地'],['spec','主規格'],['p','單價 / kg'],['mo','月漲跌'],['yr','年漲跌'],['date','報價日']];
 const data=favRows();
 favList.innerHTML=`<div class="row vListTools"><strong>我的關注 · ${data.length} 味</strong><select id="vMarket" aria-label="市場或產地"><option value="">全部市場</option>${markets.map(t=>`<option>${safe(t)}</option>`).join('')}</select><select id="vMove" aria-label="月漲跌"><option value="">全部漲跌</option><option value="up">上漲</option><option value="down">下跌</option><option value="same">持平</option></select></div>
 <div class="scroll"><table><thead><tr>${fields.map(([key,label])=>`<th><button data-sort-key="${key}">${label} ${sortKey===key?(sortSign>0?'↑':'↓'):'↕'}</button></th>`).join('')}<th>操作</th></tr></thead><tbody>${data.map(d=>`<tr data-favorite="${d.id}"><td><button class="namebtn" data-view="${d.sid}">${d.name}</button> ${alertFlags(d)}</td><td>${d.market}</td><td>${d.spec}</td><td>${amount(d.p)}</td><td class="${tone(d.mo)}">${pct(d.mo)}</td><td class="${tone(d.yr)}">${pct(d.yr)}</td><td>${source(d,d.date)}</td><td><div class="row">${star(d)}<button class="textbtn" data-group="${d.id}">${numberOf(d)} 品規</button><button class="textbtn" data-view="${d.sid}">走勢</button><button class="textbtn" data-purchase="${d.sid}">比價</button></div></td></tr>`).join('')}</tbody></table></div>${data.length?'':'<div class="quiet">目前沒有符合的藥材。可調整篩選，或點選星號加入關注。</div>'}`;
 $('#vMarket').value=market;$('#vMove').value=movement;
 $('#vMarket').onchange=e=>{market=e.target.value;expanded=false;board()};
 $('#vMove').onchange=e=>{movement=e.target.value;expanded=false;board()};
 favList.onclick=e=>{
  const key=e.target.closest('[data-sort-key]')?.dataset.sortKey;
  if(key){sortSign=sortKey===key?-sortSign:1;sortKey=key;board()}
 }
}
const regularExport=$('#export').onclick;
$('#export').onclick=()=>{
 if(page===2||(!inAlerts&&cfg.mode!=='fav'))return regularExport();
 if(inAlerts){
  if(!alertSelection.length)return toast('目前沒有可匯出的警示');
  const table=[['藥材','市場','品規','日期','CNY/kg','TWD/kg','月漲跌率%','符合條件','來源網址'],...alertSelection.map(d=>[d.name,d.market,d.spec,d.date,d.p,d.p*user.rate,d.mo/100,triggers(d).join('、'),d.url])];
  download(xlsx({行情警示:table}),'本草行情_行情警示_'+lastDate()+'.xlsx');return
 }
 const rows=isList()?favRows():listing();
 if(!rows.length)return toast('目前沒有可匯出的關注藥材');
 download(workbook(rows,false),'本草行情_我的關注_'+lastDate()+'.xlsx')
};


// Keep the original chart, switchable periods, comparison controls and ranks alive while the grid is repainted.
const parking=make('div','vPark'),detail=make('section','vTrend'),chartRow=make('div','vCharts');
parking.hidden=true;home.after(parking);parking.append(detail);
const trendPane=$('#chart').closest('.trend')||$('#chart').closest('.card')||$('#chart').parentElement;
const rankPane=$('#leaders')?.closest('.rank')||$('#leaders')?.closest('.card');
const closeDetail=make('button','vCollapse','textbtn');
closeDetail.textContent='收合走勢 ×';
const chartHead=make('div','vChartHead','between');
const chartLabel=make('strong','vChartLabel');
chartHead.append(chartLabel,closeDetail);
let alertSid='',alertFilterKey='';
const reason=make('div','vReason');
reason.hidden=true;
const newsPane=make('section','vNews','card');
detail.append(chartHead,reason,chartRow,newsPane);
const comparison=$('#compare');
if(rankPane&&rankPane!==trendPane)rankPane.hidden=true;
const panels=[trendPane,comparison];
const slots=panels.map(el=>{const marker=document.createComment('market');el.before(marker);return marker});
function restoreOverview(){
 panels.forEach((el,i)=>{if(el.parentNode!==slots[i].parentNode)slots[i].after(el)})
}
function parkTrend(){
 if(detail.parentElement!==parking)parking.append(detail);
 $$('.vPicked').forEach(el=>{el.classList.remove('vPicked');(el.matches('.notice,.rankItem')?el:el.querySelector('[data-view]'))?.setAttribute('aria-expanded','false')})
}
function collapse(){
 expanded=false;alertSid='';topSid='';parkTrend();pauseState()
}
function pauseState(){
 const btn=$('#pause');
 if(!btn)return;
 btn.disabled=inAlerts&&expanded;btn.textContent=btn.disabled?'檢視中，輪播已暫停':paused?'繼續輪播':'暫停輪播'
}
function showReason(){
 const d=bySid.get(alertSid);
 reason.hidden=!inAlerts||!d;
 if(reason.hidden)return;
 const r=cfg.rules[d.sid]||{},rule=[threshold(r.rise??cfg.rise,true),threshold(r.fall??cfg.fall,false)];
 if(r.low)rule.push('目標價 ≤ '+fmt(r.low)+' '+r.unit);
 if(r.high)rule.push('上限 ≥ '+fmt(r.high)+' '+r.unit);
 reason.innerHTML=flagFor(tone(d.mo),'觸發警示')+'<div><b>'+safe(d.name+' · '+meta(d))+'</b>　'+safe(triggers(d).join('、'))+'<div>'+ (cfg.rules[d.sid]?'個別設定':'統一條件')+'　'+safe(rule.join('　'))+'</div></div><button class="outline" data-alert="'+d.sid+'">編輯警示</button>';
 if(viewed!==alertSid)reason.insertAdjacentHTML('beforeend','<button class="textbtn" data-view="'+alertSid+'">返回達標品規</button>');
}
closeDetail.onclick=collapse;
function anchorFor(d){
 if(inAlerts&&topSid)return rankAnchor();
 if(inAlerts)return [...alarm.querySelectorAll('.notice')].find(b=>b.dataset.view===alertSid);
 if(isList())return favList.querySelector('[data-favorite="'+d.id+'"]');
 return tiles.querySelector('.tile[data-group="'+d.id+'"]')
}
function placeTrend(){
 if(!expanded||page!==3||editorOpen)return;
 const anchor=anchorFor(selected());
 if(!anchor){collapse();return}
 for(const el of panels){
  const target=el===comparison?detail:chartRow;
  if(el.parentElement!==target)target.append(el);
  el.hidden=false
 }
 const from=detail.parentElement;
 if(inAlerts&&topSid){
  const end=anchor.classList.contains('up')?anchor.nextElementSibling:anchor;
  if(end&&end!==detail&&detail.previousElementSibling!==end)end.after(detail)
 }else if(!inAlerts&&isList()){
  if(detail.previousElementSibling!==favList)favList.after(detail)
 }else{
  const grid=inAlerts?anchor.parentElement:tiles;
  const cards=[...grid.querySelectorAll(inAlerts?':scope > .notice':':scope > .tile')];
  const columns=Math.max(1,getComputedStyle(grid).gridTemplateColumns.split(' ').length);
  const end=cards[Math.min(cards.length,Math.ceil((cards.indexOf(anchor)+1)/columns)*columns)-1];
  if(!end)return;
  if(detail.previousElementSibling!==end)end.after(detail)
 }
 anchor.classList.add('vPicked');
 (inAlerts?anchor:anchor.querySelector('[data-view]'))?.setAttribute('aria-expanded','true');
 if(from!==detail.parentElement)requestAnimationFrame(()=>{if(expanded){draw();paintMarkers()}})
}
function paintTrend(reveal=false){
 if(!expanded||page!==3||editorOpen)return;
 placeTrend();if(!expanded)return;
 chartLabel.textContent=selected().name+' · 月價走勢';
 showReason();trend();compare();renderNews();pauseState();
 if(reveal)requestAnimationFrame(()=>{
  if(!expanded||editorOpen)return;
  const r=detail.getBoundingClientRect();
  if(r.top<68||r.top>innerHeight*.52)window.scrollBy({top:r.top-96,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
 })
}
const fitDetails=new ResizeObserver(()=>placeTrend());
fitDetails.observe(tiles);fitDetails.observe(alarm);
function showTrend(id,sid,toggle=false,keepPeriod=false){
 const d=bySid.get(sid)||herbs[id];if(!d)return openGroup(id);
 if(inAlerts){
  if(toggle&&topSid)collapse();
  if(toggle&&expanded&&alertSid===d.sid){collapse();return}
  if(!topSid&&(toggle||!alertSid))alertSid=d.sid;
  if(!keepPeriod||!expanded||current!==d.id)months=12;
  parkTrend();current=d.id;viewed=d.sid;expanded=true;paintTrend(true);return
 }
 if(toggle&&expanded&&current===d.id&&!inAlerts&&page===3){collapse();return}
 const outside=inAlerts||page!==3;
 if(editorOpen)hideEditor();
 inAlerts=false;page=3;
 if(!keepPeriod||!expanded||current!==d.id)months=12;
 current=d.id;viewed=d.sid;expanded=true;
 if(outside||!anchorFor(d)){
  if(isList()&&!favRows().some(v=>v.id===d.id)){cfg.favView='cards'}
  if(!isList()){
   const locate=()=>listing().findIndex(v=>v.id===d.id);
   let pos=locate();
   if(pos<0){$('#homeQuery').value='';pos=locate()}
   if(pos<0){cfg.mode='all';cfg.tier=d.level;pos=locate()}
   idx=Math.max(0,Math.floor(pos/limit()))
  }
  render()
 }else parkTrend();
 paintTrend(true)
}
selectHerb=function(id,sid){showTrend(id,sid,false,!!sid&&expanded&&current===id)};
document.addEventListener('click',e=>{
 const btn=e.target.closest('button,a');
 const tile=e.target.closest('#tiles > .tile:not(.absent)');
 if(tile&&(!btn||btn.hasAttribute('data-view'))){
  e.stopImmediatePropagation();
  const id=+tile.dataset.group;
  showTrend(id,herbs[id].sid,true);return
 }
 const row=e.target.closest('#vFavList [data-favorite]');
 if(row&&(!btn||btn.hasAttribute('data-view'))){
  e.stopImmediatePropagation();const id=+row.dataset.favorite;
  showTrend(id,herbs[id].sid,true);return
 }
 if(btn?.hasAttribute('data-view')&&bySid.has(btn.dataset.view)){
  e.stopImmediatePropagation();if(dialog.open)dialog.close();
  const v=bySid.get(btn.dataset.view);showTrend(v.id,v.sid,btn.classList.contains('notice'),!!btn.closest('#compare'));return
 }
 if(btn?.closest('#ranges')&&btn.dataset.n){
  e.stopImmediatePropagation();months=+btn.dataset.n;trend()
 }
},true);
function finishBoard(){
 const tiered=cfg.mode==='all',fav=cfg.mode==='fav',list=isList();
 $('#basis').hidden=!tiered;favView.hidden=!fav;
 $('#homeQuery').placeholder=tiered?'跨級搜尋藥名、別名或品規':fav?'搜尋我的關注':'搜尋此組合';
 $('#homeQuery').setAttribute('aria-label',$('#homeQuery').placeholder);
 $('#groupTray').hidden=cfg.mode!=='custom';$('#customize').hidden=cfg.mode!=='custom';
 for(const b of $$('[data-format]')){const active=(b.dataset.format==='list')===list;b.classList.toggle('on',active);b.setAttribute('aria-pressed',active)}
 tiles.hidden=list;favList.hidden=!list;
 controls.classList.toggle('vListActive',list);
 if(list)paintList();
 for(const tile of tiles.querySelectorAll('.tile:not(.absent)')){
  const btn=tile.querySelector('[data-view]');
  btn?.setAttribute('aria-controls','vTrend');btn?.setAttribute('aria-expanded','false')
 }
 const empty=tiles.querySelector('.empty');
 if(empty&&fav&&!homeSearch())empty.textContent='尚未加入關注。可在分級瀏覽中點選藥材右上角的星號。';
 const status=$('#statusline');
 if(status.firstElementChild)status.firstElementChild.textContent=unit()+' / kg　·　點選藥材可展開或收合走勢。';
 if($('#runstate'))$('#runstate').textContent=feedState;
 panel.hidden=!inAlerts;
 if(inAlerts&&tiered&&cfg.tier===4&&!homeSearch())alerts();
 if(!inAlerts)clearInterval(timerNotice);
 refreshBadge();if(!inAlerts)paintTrend();newsBadges()
}
render=function(){
 if(editorOpen){fxStamp();refreshBadge();return}
 if(page===0){showTrend(current,viewed);return}
 if(page===1){page=3;cfg.mode='fav'}
 restoreOverview();originalRender();
 navState();refreshBadge();
 if(inAlerts){alarm.hidden=false;panel.hidden=false;placeTrend()}
 else if(page===3&&!editorOpen){home.hidden=false;placeTrend()}
};


// News attribution stays at herb level. No personal lists or search terms leave the browser.
const bulletinKinds={all:'全部',market:'市場快訊',origin:'產地快訊',analysis:'品種分析'};
let newsData=new Map(),newsUpdated='',newsProblem=false,newsHerb=-1,newsKind='all',newsCount=5,newsMonth='',newsPromise=null;
const newsHosts=/^(?:[a-z0-9-]+\.)+(?:cn|com|net|org|tw|hk)$/i;
const bannedHosts=/(^|\.)(zyctd\.com|yt1998\.com|zyczsw\.com|cnfin\.com)$/i;
const recognizedNews=record=>{
 try{
  const u=new URL(record.url);
  return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&newsHosts.test(u.hostname)&&!bannedHosts.test(u.hostname)&&
   ['market','origin','analysis'].includes(record.kind)&&Array.isArray(record.herbs)&&
   typeof record.title==='string'&&record.title.trim()&&record.title.length<=145&&typeof record.source==='string'&&
   /^\d{4}-\d\d-\d\d$/.test(record.date)&&record.date<=todayTW()&&new Date(record.date).toISOString().startsWith(record.date)
 }catch{return false}
};
const newsById=id=>newsData.get(id)||[];
const recentById=id=>newsById(id).filter(row=>Date.parse(todayTW())-Date.parse(row.date)<7*86400000).length;
function useNews(data){
 if(!Array.isArray(data.items)||!Number.isFinite(Date.parse(data.checked))||data.items.length>1500)throw Error('Bad news index');
 if(Date.parse(data.checked)<Date.parse(newsUpdated))return;
 const map=new Map(),known=new Map(),seen=new Set();
 const synonyms={'红枣':'大棗','紅棗':'大棗','麦冬':'麥門冬','黃芪':'黃耆','枸杞':'枸杞子','元胡':'延胡索','白芨':'白及','藏红花':'西紅花','藏紅花':'西紅花','薏仁':'薏苡仁','桑葚':'桑椹'};
 for(const d of catalog)if(herbs[d.id])for(const key of [d.cn,d.name])known.set(key,d.id);
 const list=data.items.filter(recognizedNews).sort((a,b)=>b.date.localeCompare(a.date));
 for(const row of list){
  if(seen.has(row.url))continue;seen.add(row.url);
  const ids=new Set(row.herbs.map(name=>known.get(synonyms[name]||name)).filter(Number.isInteger));
  // Headlines without an explicit tag require an exact named herb. Prefer longer names.
  if(!row.herbs.length&&row.feed==='gdelt'){
   let title=row.title.replace(/南板藍根|藤三七|番木瓜|馬蹄蓮|夢百合|大黃魚|三七互娛|人參與|人參加|紅花崗|黑芝麻智能|菊花腦/g,' ');
   for(const name of [...known.keys()].sort((a,b)=>b.length-a.length)){
    if(name.length>=2&&title.includes(name)){ids.add(known.get(name));title=title.replaceAll(name,' ')}
   }
  }
  for(const id of ids){if(!map.has(id))map.set(id,[]);map.get(id).push(row)}
 }
 newsData=map;newsUpdated=data.checked;newsProblem=false;
}
function newsSync(){
 if(newsPromise)return newsPromise;
 newsPromise=(async()=>{
  let success=false;
  for(const uri of ['https://raw.githubusercontent.com/shiaobau/company-research-radar/main/herb-watch/news.json','./news.json']){
   try{
    const r=await fetch(uri,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
    if(!r.ok)continue;useNews(await r.json());success=true;break
   }catch{}
  }
  newsProblem=!success;
  newsBadges();if(expanded)renderNews()
  return success
 })().finally(()=>{newsPromise=null});
 return newsPromise
}
paths.ext??='M14 4h6v6m0-6L10 14m1-9H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-6';
paths.news='M4 4h14v16H5a2 2 0 0 1-2-2V8m15-1h3v11a2 2 0 0 1-2 2h-1M7 8h7m-7 4h8m-8 4h5';
function newsBadges(){
 for(const el of $$('#tiles>.tile:not(.absent),#notices .notice')){
  const alert=el.classList.contains('notice');
  const id=alert?bySid.get(el.dataset.view)?.id:+el.dataset.group;
  const n=recentById(id),prev=el.querySelector('.vNewsCount');
  if(!n){prev?.remove();continue}
  if(prev&&prev.dataset.total===String(n))continue;
  const b=prev||document.createElement('span');
  b.className='vNewsCount';b.dataset.total=n;b.innerHTML=icon('news')+n;
  b.title='近 7 日有 '+n+' 則藥材動態';b.setAttribute('aria-label',b.title);
  if(!prev)(el.querySelector(alert?'.nReason':'.row')||el).append(b)
 }
}
function renderNews(){
 if(!expanded)return;
 const d=selected();
 if(newsHerb!==d.id){newsHerb=d.id;newsKind='all';newsMonth='';newsCount=5}
 let all=newsById(d.id);
 if(newsMonth&&!all.some(r=>r.date.startsWith(newsMonth)))newsMonth='';
 const within=all.filter(r=>!newsMonth||r.date.startsWith(newsMonth));
 const matching=within.filter(r=>newsKind==='all'||r.kind===newsKind);
 const tabs=Object.entries(bulletinKinds).map(([k,label])=>`<button data-kind="${k}" aria-pressed="${newsKind===k}">${label}<small>${within.filter(r=>k==='all'||r.kind===k).length}</small></button>`).join('');
 const content=matching.slice(0,newsCount).map(v=>`<a class="vStory" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="${safe(v.url)}"><time datetime="${v.date}">${v.date}</time><span class="kind-${v.kind}">${bulletinKinds[v.kind]}</span><strong>${safe(v.title)} ${icon('ext')}</strong><small>${safe(v.source)}${v.feed==='gdelt'?' · 索引':''}</small></a>`).join('');
 const empty=!newsUpdated?(newsProblem?'動態暫時無法載入，稍後會自動重試。':'正在讀取藥材動態…'):all.length?'這個分類或月份沒有相關報導。':'目前沒有收錄此藥材的相關報導。';
 const sizes=matching.length>5?`<label>顯示 <select id="vNewsLimit" aria-label="動態顯示筆數">${[5,10,20].map(n=>`<option value="${n}" ${n===newsCount?'selected':''}>${n} 則</option>`).join('')}</select></label>`:'';
 newsPane.innerHTML=`<div class="between vNewsTop"><h2>${icon('news')}${safe(d.name)} · 藥材動態</h2><span>近 7 日 ${recentById(d.id)} 則</span>${sizes}</div>
 <div class="vNewsFilters">${tabs}${newsMonth?`<button id="vResetMonth">${newsMonth} × 清除月份</button>`:''}</div>
 <div class="vStories">${content||`<p class="vNoNews">${empty}</p>`}</div>
 <div class="vNewsFoot"><span>依藥材彙整，報導可能涉及不同市場或品規。點選標題在新分頁閱讀。</span><span>${newsProblem&&newsUpdated?'同步失敗，沿用舊資料 · ':''}${newsUpdated?'索引檢查 '+twClock(newsUpdated)+' · ':''}公開消息與 <a href="https://www.gdeltproject.org/" target="_blank" rel="noopener noreferrer">GDELT Project</a>（索引日期可能與發稿日不同）</span></div>`;
 newsPane.onclick=e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.dataset.kind)newsKind=button.dataset.kind;
  else if(button.id==='vResetMonth')newsMonth='';else return;
  renderNews()
 };
 if($('#vNewsLimit'))$('#vNewsLimit').onchange=e=>{newsCount=+e.target.value;renderNews()};
 paintMarkers()
}
function paintMarkers(){
 const chart=$('#chart');
 if(!expanded||!chart||!chart.clientWidth)return;
 const svg=chart.querySelector('svg'),axis=svg?.querySelector('path[stroke-dasharray]');
 let line=$('#vMonths');
 if(!line){line=make('div','vMonths');chart.after(line)}
 line.replaceChildren();line.hidden=true;
 const periods=monthKeys.slice(-months),events=new Map();
 for(const row of newsById(current)){
  const month=row.date.slice(0,7);
  if(periods.includes(month))events.set(month,1+(events.get(month)||0))
 }
 if(!events.size||!axis)return;
 const [left,,right]=axis.getAttribute('d').match(/-?[\d.]+/g)?.map(Number)||[];
 if(!Number.isFinite(left)||!Number.isFinite(right))return;
 line.hidden=false;
 const points=[];
 for(const [m,count] of events){
  const x=left+(right-left)*periods.indexOf(m)/(months-1);
  const adjacent=points.find(p=>Math.abs(p.x-x)<30);
  if(adjacent){adjacent.rows.push([m,count]);continue}
  points.push({x,rows:[[m,count]]})
 }
 for(const pt of points){
  const b=document.createElement('button');b.style.left=pt.x+'px';
  b.textContent=pt.rows.reduce((a,r)=>a+r[1],0);
  b.title=pt.rows.map(([m,n])=>m+' · '+n+' 則藥材動態').join('、');
  b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',pt.rows.some(([m])=>newsMonth===m));
  b.onclick=()=>{
   if(pt.rows.length===1)selectMonth(pt.rows[0][0]);
   else{
    modal('選擇動態月份',`<div class="moreMenu">${pt.rows.map(([m,n])=>`<button data-news-month="${m}">${m}　${n} 則</button>`).join('')}</div>`);
    $$('[data-news-month]').forEach(btn=>btn.onclick=()=>{dialog.close();selectMonth(btn.dataset.newsMonth)})
   }
  };
  line.append(b)
 }
 function selectMonth(m){newsKind='all';newsMonth=m;renderNews();newsPane.scrollIntoView({block:'start'})}
}
new ResizeObserver(()=>requestAnimationFrame(paintMarkers)).observe($('#chart'));


// Report source dates separately from Taiwan-local collection and browser check times.
let full=null,sample=null,refreshing=null,redrawPending=false,checked='',lastFail='';
const twClock=t=>new Date(t).toLocaleString('sv-SE',{timeZone:'Asia/Taipei',hour12:false}).slice(5,16).replace('-','/');
function paintTimes(){
 const dates=quotes.map(x=>x.date).sort();
 const first=dates[0],last=dates.at(-1);
 sub.textContent='報價日 '+(first===last?last:first+' ～ '+last);
 totals.textContent=rows.size+' 味／'+quotes.length+' 品規';
 paintRun();
 if($('#runstate'))$('#runstate').textContent=feedState;
}
stamp=()=>{fxStamp();paintTimes()};
function updateInfo(){
 const detail=round?'最近一次查詢完成於 '+twClock(round.time)+'，本輪累計取得 '+round.count+' / '+quotes.length+' 個品規。':'尚未讀到整批更新紀錄，原有行情快照會繼續保留。';
 const recent=sample?'最近抽查 '+twClock(sample.at)+'，取得 '+sample.ok.length+' / '+sample.total+' 個品規。':'';
 $('#body').insertAdjacentHTML('afterbegin',`<div class="fxpanel"><b>資料更新 · 台灣時間</b><p>收錄 ${totals.textContent}</p><p>每日 17:37 向中藥材天地網查詢全部報價。21:37、次日 03:37 和 06:17 只補查未取得的品規，全部取得後就跳過。若本輪未啟動，補查時會接手完整查詢。來源限制存取時暫停本輪補查。實際執行可能延後，報價日依來源資料顯示。</p><p>每日 07:37 分別查詢人民幣匯率和 GDELT 新聞索引。依藥材名稱配對，消息僅供參考，未必與行情變動有關。${newsUpdated?'最近檢查 '+twClock(newsUpdated)+'。':''}</p><p>${detail}${recent}</p><p>匯率來源　${fxName(daily)} · ${daily.date} ${user.fxMode==='manual'?'（使用自訂換算值）':''}</p><p>網頁每 15 分鐘自動檢查。開啟網頁、切回分頁或查看更新紀錄時也會自動同步。${checked?'最近檢查 '+checked+'。':''}${lastFail}</p>
 <div class="vInfoControls"><button type="button" id="vInfoLog" aria-haspopup="dialog">更新紀錄</button></div></div>`)
}

let round=null;
const localDay=t=>new Date(t).toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
function updateReceipts(rows){
 const batches=rows.filter(b=>Number.isSafeInteger(b.total)&&b.total>=b.ok.length&&b.total>0);
 if(!batches.length||Date.parse(batches.at(-1).at)<lastMerged)return;
 const coverage=new Map(),log=[];
 for(const b of batches){
  const modern=Array.isArray(b.remaining)&&/^\d{4}-\d\d-\d\d$/.test(b.day);
  const day=modern?b.day:localDay(b.at),ids=new Set(b.ok.map(q=>q[0]).filter(x=>bySid.has(x)));
  const misses=Array.isArray(b.misses)?b.misses.filter(x=>Array.isArray(x)&&bySid.has(x[0])):
    b.total===quotes.length?quotes.filter(d=>!ids.has(d.sid)).map(d=>[d.sid,'legacy']):[];
  const item={time:b.at,start:b.startedAt,total:b.total,count:ids.size,sample:!!b.sample,mode:b.mode,slot:b.slot,day,misses,paused:!!b.paused};
  if(!b.sample&&(modern||b.total===quotes.length)){
   const known=coverage.get(day)||new Set();
   for(const sid of ids)known.add(sid);
   coverage.set(day,known);
   const remaining=modern?b.remaining.filter(sid=>bySid.has(sid)):quotes.filter(d=>!known.has(d.sid)).map(d=>d.sid);
   item.outstanding=remaining.length;
   round={time:b.at,day,modern,remaining,count:quotes.length-remaining.length,paused:!!b.paused};
  }
  log.push(item)
 }
 receipts=log.slice(-14).reverse()
}
function failText(code){
 const reasons={timeout:'連線逾時',network:'連線失敗',invalid:'報價資料未通過檢核',format:'回傳格式異常',paused:'來源限制存取，暫停查詢',interrupted:'連續失敗，暫停本批',budget:'本批時間不足',legacy:'舊紀錄未提供原因',
  EAI_AGAIN:'網域解析失敗',ENOTFOUND:'找不到主機',ECONNREFUSED:'連線被拒',ECONNRESET:'連線中斷',ETIMEDOUT:'連線逾時',UND_ERR_CONNECT_TIMEOUT:'連線逾時',UND_ERR_SOCKET:'連線中斷'};
 return Object.hasOwn(reasons,code)?reasons[code]:/^HTTP \d{3}$/.test(code)?'來源回應 '+code:'未記錄原因'
}
function missingList(list,heading){
 if(!list.length)return '';
 return `<details class="vMiss"><summary>${heading}（${list.length}）</summary>${list.map(([sid,why])=>{
  const d=bySid.get(sid);
  return `<div><strong>${safe(d.name)}</strong> ${safe(meta(d))}<small>${why?safe(failText(why))+' · ':''}現有報價日 ${safe(d.date)}</small></div>`
 }).join('')}</details>`
}
function roundMarkup(){
 if(!round)return '';
 const n=round.remaining.length;
 const label=round.modern?'輪次':'歷史紀錄';
 const older=quotes.filter(x=>x.date<round.day).length;
 return `<div class="vRound ${n?'vOpen':''}"><strong>${safe(round.day)} ${label} · 累計取得 ${round.count} / ${quotes.length}</strong>
 <small>${n?(round.paused?'來源限制存取，本輪暫停補查。':'尚有 '+n+' 個品規未取得。'):'全部品規均已取得。'}${older?'其中 '+older+' 個品規的報價日較早。':'報價日以各品規為準。'}</small>
 ${missingList(round.remaining.map(x=>[x]),'查看尚缺品規')}</div>`
}

let lastMerged=0;
function mergeQuotes(batches){
 if(!Array.isArray(batches))throw Error('No data');
 const rows=batches.filter(b=>b&&Array.isArray(b.ok)&&(b.ok.length||Array.isArray(b.remaining))&&Number.isFinite(Date.parse(b.at))).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
 let changed=0,latest='';
 const today=todayTW();
 const valid=([sid,date,p,mo,yr])=>bySid.has(sid)&&typeof date==='string'&&/^\d{4}-\d\d-\d\d$/.test(date)&&date<=today&&date>=bySid.get(sid).date&&[p,mo,yr].every(Number.isFinite)&&p>0;
 const data=rows.filter(b=>Date.parse(b.at)>lastMerged).flatMap(b=>b.ok).filter(valid);
 for(const q of data)if(q[1]>latest)latest=q[1];
 for(let j=0;j<72&&monthKeys.at(-1)<latest.slice(0,7);j++){
  const [y,m]=monthKeys.at(-1).split('-').map(Number);
  monthKeys.push(new Date(Date.UTC(y,m,1)).toISOString().slice(0,7));monthKeys.shift();
  for(const q of quotes){q.h.push(null);q.h.shift()}changed++
 }
 for(const [sid,date,p,mo,yr,history] of data){
  const d=bySid.get(sid);if(date<d.date)continue;
  if(d.date!==date||d.p!==p||d.mo!==mo||d.yr!==yr){Object.assign(d,{date,p,mo,yr});changed++}
  if(Array.isArray(history))for(const [month,value] of history){
   const i=monthKeys.indexOf(month);
   if(i>=0&&Number.isFinite(value)&&value>0&&d.h[i]!==value){d.h[i]=value;changed++}
  }
 }
 updateReceipts(rows);
 if(rows.length)lastMerged=Math.max(lastMerged,Date.parse(rows.at(-1).at));
 const complete=rows.filter(b=>!b.sample&&b.total>=quotes.length).at(-1);
 const test=rows.filter(b=>b.sample).at(-1);
 if(complete&&(!full||complete.at>=full.at))full=complete;
 if(test&&(!sample||test.at>=sample.at))sample=test;
 feedState=(round?'最近查詢 '+twClock(round.time)+' · 本輪取得 '+round.count+' / '+quotes.length+' 品規':sample?'最近抽查 '+sample.ok.length+' 筆 · 尚無整批更新':'使用行情快照')+'　｜　每日 17:37 排程';
 return {changed,available:rows.length>0,partial:!round||round.remaining.length>0}
}
async function syncAll(){
 checkRuns();
 const baseline=daily.checkedAt;newsSync().catch(()=>{newsProblem=true});
 const [quotesResult,rateResult]=await Promise.allSettled([Promise.resolve().then(()=>window.herbStore.read()).then(mergeQuotes),fetchRate()]);
 const ok=quotesResult.status==='fulfilled'&&quotesResult.value.available,rateOK=rateResult.status==='fulfilled'&&rateResult.value;
 const changed=quotesResult.value?.changed||baseline!==daily.checkedAt;
 const partial=quotesResult.value?.partial;
 checked=twClock(Date.now());
 lastFail=[ok?'':'報價同步失敗，沿用現有資料。',rateOK?'':'匯率同步失敗，沿用原值。'].join('');
 if(!ok)feedState='無法讀取最新報價，沿用現有資料';
 if(changed){
  if(dialog.open||editorOpen)redrawPending=true;
  else render()
 }
 paintTimes();
 const result=lastFail?(ok||rateOK?'部分更新完成。':'')+lastFail:
   partial?(full?'行情僅部分更新，未取得的品規沿用舊值。':'已同步匯率與抽查報價，尚無整批更新。'):
   changed?'已同步最新報價與匯率。':'已是網站最新資料。';
 return result+(user.fxMode==='manual'?' 換算仍使用手動匯率。':'')
}
function refresh(){
 if(!refreshing)refreshing=syncAll().catch(()=>{lastFail='同步失敗，已保留原有資料。'}).finally(()=>{
  refreshing=null;drawReceipts()
 });
 return refreshing
}
const workflowPage='https://github.com/shiaobau/company-research-radar/actions/workflows/herb-watch.yml';
const runsFeed='https://api.github.com/repos/shiaobau/company-research-radar/actions/workflows/herb-watch.yml/runs?branch=main&per_page=10';
let receipts=[],activeRun=null,runPending=null,lastRunCheck=0,runUnknown=false;
let recentJobs=[];
const queryWindow=make('dialog','vQueryDialog');
document.body.append(queryWindow);
queryWindow.setAttribute('aria-labelledby','vQueryHeading');
queryWindow.addEventListener('click',e=>{
 if(e.target!==queryWindow)return;
 const rect=queryWindow.getBoundingClientRect();
 if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)queryWindow.close()
});
function statusLabel(){
 if(activeRun){
  const kind=/補查/.test(activeRun.display_title)?'補查':'完整查詢';
  return kind+(activeRun.status==='in_progress'?'進行中':'排隊中')
 }
 if(!round)return sample?'待首次整批更新':'尚無整批紀錄';
 return (!round.remaining.length?'更新完成 ':round.paused?'暫停補查 ':'部分更新 ')+twClock(round.time)
}
function paintRun(){
 updateAt.textContent=statusLabel();
 updateAt.title=(activeRun?statusLabel()+' · ':'')+feedState+'。點選查看更新紀錄（台灣時間）';
 updateAt.dataset.state=activeRun?'busy':round&&!round.remaining.length?'ok':'waiting';
 if(!queryWindow.open)return;
 const msg=$('#vRunNote'),link=$('#vProceed');
 if(!msg)return;
 msg.hidden=false;
 if(activeRun){
  const start=activeRun.run_started_at||activeRun.created_at;
  msg.textContent=statusLabel()+(usableTime(start)?' · '+dateTime(start)+(activeRun.status==='in_progress'?' 啟動，已執行 '+elapsed(start,new Date().toISOString()):' 排隊'):'')+'。請勿重複啟動。'
 }
 else if(runUnknown)msg.textContent='暫時無法確認排程狀態，請先在 GitHub 查看是否已有查詢執行中。';
 else if(runPending)msg.textContent='正在確認是否已有查詢執行中…';
 else msg.hidden=true;
 if(!link)drawReceipts();
 if(link){
  $('#vQueryHeading').textContent=activeRun?statusLabel():'要進行完整查詢嗎？';
  $('#vStartSteps').hidden=!!activeRun;
  $('#vAbort').textContent=activeRun?'關閉':'取消';
  link.href=activeRun?'https://github.com/shiaobau/company-research-radar/actions/runs/'+activeRun.id:workflowPage;
  link.textContent=activeRun?'查看執行進度':runUnknown?'前往 GitHub 檢查':'前往 GitHub 確認';
  link.setAttribute('aria-disabled',String(!!runPending))
 }
}
function checkRuns(force=false){
 if(runPending)return runPending;
 if(!force&&Date.now()-lastRunCheck<30000)return Promise.resolve();
 lastRunCheck=Date.now();
 runPending=(async()=>{
  const r=await fetch(runsFeed,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(5500)});
  if(!r.ok)throw Error();
  const data=await r.json();
  if(!Array.isArray(data.workflow_runs))throw Error();
  recentJobs=data.workflow_runs.filter(x=>Number.isSafeInteger(x.id)&&x.head_branch==='main'&&['schedule','workflow_dispatch'].includes(x.event)&&!/匯率|部署驗證/.test(x.display_title||x.name||''));
  activeRun=recentJobs.find(x=>['requested','waiting','pending','queued','in_progress'].includes(x.status))||null;
  runUnknown=false
 })().catch(()=>{runUnknown=true;activeRun=null}).finally(()=>{runPending=null;paintRun()});
 paintRun();return runPending
}
function openQuery(content,verify=false){
 queryWindow.innerHTML=content;queryWindow.scrollTop=0;
 $('#vAbort').onclick=()=>queryWindow.close();
 if(!queryWindow.open)queryWindow.showModal();
 $('#vAbort').focus({preventScroll:true});
 checkRuns(verify);paintRun()
}
function confirmFull(){
 openQuery(`<div class="vQueryBody">
  <div class="vQueryHeading"><span>${icon('duration')}</span><h2 id="vQueryHeading">要進行完整查詢嗎？</h2></div>
  <div class="vDuration" id="vDuration"><span>預估執行時間</span><b>50～85 分鐘</b><small>另計 GitHub 排隊時間</small></div>
  <p>查詢 <b>${rows.size} 味藥材、${quotes.length} 個品規</b>，並更新匯率。</p>
  <p id="vStartSteps">請用有權限的 GitHub 帳號點選 <b>Run workflow</b>，保留 <b>main</b> 分支並確認執行。</p>
  <p class="vQueryHint">送出後可關閉網頁。查詢會在背景執行，完成後網站會自動同步。</p>
  <p id="vRunNote" role="status" hidden></p>
  <div class="vQueryFoot"><button type="button" id="vAbort">取消</button>
   <a id="vProceed" href="${workflowPage}" target="_blank" rel="noopener noreferrer" aria-describedby="vDuration">前往 GitHub 確認</a></div>
 </div>`,true);
 $('#vProceed').onclick=e=>{
  if(runPending){e.preventDefault();return}
  lastRunCheck=0;queryWindow.close()
 }
}

// Batch timestamps come from the quote collector. A job that never published a
// batch still has a workflow start, but cannot supply a quote count.
const usableTime=t=>typeof t==='string'&&Number.isFinite(Date.parse(t));
const dateTime=t=>usableTime(t)?new Date(t).toLocaleString('sv-SE',{timeZone:'Asia/Taipei',hour12:false}).replaceAll('-','/'):'未記錄';
function elapsed(start,end){
 if(!usableTime(start)||!usableTime(end)||Date.parse(start)>Date.parse(end))return '未記錄';
 const secs=Math.round((Date.parse(end)-Date.parse(start))/1000);
 return (secs>=3600?Math.floor(secs/3600)+' 小時 ':'')+(Math.floor(secs/60)%60?Math.floor(secs/60)%60+' 分 ':'')+secs%60+' 秒'
}
function receiptMarkup(r){
 const title={repair:'補查',fallback:'補做完整查詢',manual:'手動完整查詢',full:'完整查詢',sample:'抽查'}[r.mode];
 const label=r.sample?'抽查':(title||'整批')+(r.count===r.total?'完成':' · 部分更新');
 const slot=/^\d\d:\d\d$/.test(r.slot)?r.slot+' 排程':'';
 return `<li><div><b class="batchTag ${r.sample?'trial':r.count===r.total?'complete':'partial'}">${safe(label)}</b><span>${slot||r.total+' 個品規'}</span></div>
 <dl><dt>開始查詢</dt><dd>${dateTime(r.start)}</dd><dt>完成查詢</dt><dd>${dateTime(r.time)}</dd><dt>總耗時</dt><dd>${elapsed(r.start,r.time)}</dd></dl>
 <div class="batchResult"><span>成功 <b>${r.count}</b> / ${r.total}</span><span class="${r.count<r.total?'missed':''}">未取得 <b>${r.total-r.count}</b></span></div>
 ${missingList(r.misses,'本次未取得明細')}</li>`
}
function drawReceipts(){
 const host=$('#vReceiptsData');
 if(!queryWindow.open||!host)return;
 const body=receipts.map(receiptMarkup).join('');
 const summary=$('#vRoundSummary'),summaryHtml=roundMarkup();
 if(summary._html!==summaryHtml){summary.innerHTML=summaryHtml;summary._html=summaryHtml}
 if(host._html!==body){host.innerHTML=body||'<li>尚無已發布的查詢紀錄。</li>';host._html=body}
 const extra=$('#vJobIssue');
 const newest=recentJobs.find(x=>x.status==='completed'&&['failure','timed_out','cancelled'].includes(x.conclusion));
 const start=newest?.run_started_at||newest?.created_at;
 extra.hidden=!newest||!usableTime(start)||receipts.some(r=>!r.sample&&Date.parse(r.time)>=Date.parse(start));
 if(!extra.hidden)extra.textContent='排程 '+dateTime(start)+' 啟動，'+(newest.conclusion==='cancelled'?'已取消':newest.conclusion==='timed_out'?'已逾時':'執行異常')+'。未收到該次報價筆數，請查看 GitHub 紀錄。';
 const note=$('#vReceiptNote');
 note.textContent=lastFail||('台灣時間 17:37 完整查詢，21:37、次日 03:37 和 06:17 補查缺項。07:37 更新匯率與新聞。首頁顯示實際完成時間。');
}
function showUpdates(){
 openQuery(`<div class="vQueryBody vHistory">
  <div class="vQueryHeading"><span>${icon('recent')}</span><h2 id="vQueryHeading">更新紀錄</h2></div>
  <p class="vQueryHint" id="vReceiptNote"></p>
  <p id="vRunNote" role="status" hidden></p>
  <p id="vJobIssue" hidden></p>
  <div id="vRoundSummary"></div>
  <ul id="vReceiptsData" class="vReceipts"></ul>
  <p class="vQueryHint">最多列出 14 批。補齊後自動跳過後續補查，未取得的品規沿用前次價格。<a href="${workflowPage}" target="_blank" rel="noopener noreferrer">查看 GitHub 排程</a></p>
  <div class="vQueryFoot"><button type="button" id="vAbort">關閉</button><button id="vLogFull">管理員完整查詢</button></div>
 </div>`);
 $('#vLogFull').onclick=()=>{confirmFull();$('#vAbort').onclick=showUpdates};
 drawReceipts();
 refresh().then(drawReceipts)
}
updateBtn.onclick=showUpdates;
updateAt.onclick=showUpdates;updateAt.setAttribute('aria-haspopup','dialog');
document.addEventListener('click',e=>{if(e.target.closest('#vInfoLog'))showUpdates()});

live=function(){
 if(!window.herbStore)return;
 if(window.herbStore.problem)toast('無法讀取先前的個人紀錄，已暫停寫入。請重新整理再試。');
 dialog.addEventListener('close',()=>{if(redrawPending&&!dialog.open&&!editorOpen){redrawPending=false;render()}});
 refresh();setInterval(()=>{if(!document.hidden)refresh()},900000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
};

};
