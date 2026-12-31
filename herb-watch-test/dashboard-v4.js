// Optional presentation layer. Installed by the unlocked dashboard before its first render.
// The quote loader and browser storage stay in the original dashboard.
window.installHerbUI = function installHerbUI(){
'use strict';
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
cfg.sets=Array.from({length:5},(_,i)=>{
 const prev=cfg.sets?.[i];
 return {name:prev?.name||groupDefault(i),ids:[...new Set(prev?.ids??(i===0?cfg.ids:[]))].filter(id=>herbs[id])}
});
cfg.setIndex=Number.isInteger(cfg.setIndex)&&cfg.setIndex>=0&&cfg.setIndex<5?cfg.setIndex:0;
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
 place.innerHTML=`<b>1 CNY = ${fxNum(user.rate)} TWD</b><span>${manual?'手動匯率':fxName(daily)+' · '+daily.date}${!manual&&fxWarning?' · 沿用上次資料':''}</span>`;
 $('#fx').title=manual?'調整匯率或恢復每日更新':'每日更新匯率與來源';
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
 const endpoints=['https://raw.githubusercontent.com/shiaobau/company-research-radar/main/herb-watch-test/rate.json','./rate.json'];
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
 fxStamp()
}
dialog.addEventListener('close',()=>{if(fxPending&&!dialog.open){const x=fxPending;fxPending=null;applyRate(x)}});
function openFx(){
 const auto=user.fxMode==='auto',bot=daily.source==='bot';
 modal('人民幣換算匯率',`<form id="rateForm">
 <div class="fxpanel"><b>1 CNY = ${fxNum(daily.rate)} TWD</b><div>${tierLink(bot?'https://rate.bot.com.tw/xrt/quote/ltm/CNY':'https://github.com/fawazahmed0/exchange-api',fxName(daily))} · ${daily.date}</div></div>
 <label>換算方式<select id="fxMode"><option value="auto" ${auto?'selected':''}>每日自動更新</option><option value="manual" ${!auto?'selected':''}>手動指定匯率</option></select></label>
 <label id="manualRow">每 1 CNY 可換算的 TWD<input id="rate" type="number" step="0.00001" min="0.00001" max="1000" required value="${user.manualRate||user.rate}"></label>
 <p class="hint">每日台灣時間 19:17 排程查詢臺灣銀行人民幣即期賣出價。臺銀無法讀取時採用 Currency API 每日參考匯率，兩者都無法更新時沿用上次有效值。</p>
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
$('#fx').onclick=$('#fxSummary').onclick=openFx;
function groupsPaint(){
 const active=cfg.mode==='custom';
 $('#groupTray').hidden=!active;
 $('#customize').innerHTML=icon('edit')+(active?'編輯組合':'管理自選');
 $('#groupTray').innerHTML=cfg.sets.map((s,i)=>`<button data-set="${i}" aria-pressed="${i===cfg.setIndex}" title="${safe(s.name)}"><span>${safe(s.name)}</span><small>${s.ids.length} 味</small></button>`).join('');
 $('#scope option[value="custom"]').textContent='自選 · '+chosenGroup().name;
}
function activateGroup(i){
 cfg.setIndex=i;cfg.ids=chosenGroup().ids;cfg.mode='custom';cfg.scope='custom';
 direction='all';idx=0;$('#homeQuery').value='';save();board()
}
$('#groupTray').onclick=e=>{const item=e.target.closest('[data-set]');if(item)activateGroup(+item.dataset.set)};
function editGroups(){
 const drafts=cfg.sets.map(s=>({name:s.name,ids:new Set(s.ids)}));let i=cfg.setIndex;
 modal('管理自選組合',`<div class="groupsForm">
 <div class="editTabs" id="editTabs"></div>
 <label class="rename">組合名稱<input id="groupName" autocomplete="off" maxlength="18"></label>
 <div class="groupTools"><input type="search" id="choose" placeholder="搜尋藥名、品規或產地" aria-label="搜尋藥材"><button id="selectedOnly" class="outline" aria-pressed="false">只看已選</button></div>
 <div class="between bulk"><b id="selcount"></b><div class="row"><button id="allFav" class="textbtn">加入關注清單</button><button id="addPage" class="textbtn">加入本頁</button><button id="clearSel" class="danger">清空本組</button></div></div>
 <div id="checklist"></div>
 <div class="between"><span class="hint">可儲存空白組合。關閉視窗會放棄未儲存的修改。</span><button class="primary" id="doneSel">儲存並套用</button></div>
 </div>`,true);
 let only=false;
 const count=()=>{
  $('#selcount').textContent='已選 '+drafts[i].ids.size+' 味';
  $('#editTabs').innerHTML=drafts.map((s,j)=>`<button data-edit-set="${j}" aria-pressed="${j===i}"><span>${safe(s.name.trim()||groupDefault(j))}</span><small>${s.ids.size}</small></button>`).join('')
 };
 const paint=()=>{
  count();const ids=drafts[i].ids;
  $('#checklist').innerHTML=group('all').filter(d=>(!only||ids.has(d.id))&&match(d,$('#choose').value)).map(d=>`<label><input type="checkbox" value="${d.id}" ${ids.has(d.id)?'checked':''}>${d.name}</label>`).join('')||'<p class="hint">沒有符合的藥材</p>';
  $('#selectedOnly').setAttribute('aria-pressed',only)
 };
 const select=j=>{i=j;only=false;$('#groupName').value=drafts[j].name;$('#choose').value='';$('#checklist').scrollTop=0;paint()};
 $('#groupName').oninput=e=>{drafts[i].name=e.target.value;count()};
 $('#editTabs').onclick=e=>{const t=e.target.closest('[data-edit-set]');if(t)select(+t.dataset.editSet)};
 $('#choose').oninput=paint;
 $('#selectedOnly').onclick=()=>{only=!only;paint()};
 $('#checklist').onchange=e=>{const id=+e.target.value;if(e.target.checked)drafts[i].ids.add(id);else drafts[i].ids.delete(id);only?paint():count()};
 $('#clearSel').onclick=()=>{drafts[i].ids.clear();paint()};
 $('#allFav').onclick=()=>{user.fav.forEach(id=>drafts[i].ids.add(id));paint()};
 $('#addPage').onclick=()=>{shown().filter(d=>herbs[d.id]).forEach(d=>drafts[i].ids.add(d.id));paint()};
 $('#doneSel').onclick=()=>{
  cfg.sets=drafts.map((d,j)=>({ids:[...d.ids],name:d.name.trim()||groupDefault(j)}));
  dialog.close();activateGroup(i);toast('已儲存 '+chosenGroup().name+' · '+cfg.ids.length+' 味')
 };
 select(i)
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
 const pool=monitored(cfg.scope==='page'?shown():group(cfg.scope),cfg.scope==='rules');
 const items=pool.map(d=>({d,t:triggers(d)})).filter(x=>x.t.length).sort((a,b)=>Number(!!cfg.rules[b.d.sid])-Number(!!cfg.rules[a.d.sid])||Math.abs(b.d.mo)-Math.abs(a.d.mo)||byName(a.d,b.d));
 const counts={all:items.length,up:0,down:0,same:0};
 items.forEach(x=>counts[tone(x.d.mo)]++);
 const matched=direction==='all'?items:items.filter(x=>tone(x.d.mo)===direction);
 $('#alertNum').textContent=items.length+' / '+pool.length+' 個品規達標';
 $('#exceptions').innerHTML=icon('list')+'個別設定 ('+Object.keys(cfg.rules).length+')';
 $('#monitor').value=cfg.monitor;$('#monitor').disabled=cfg.scope==='rules';
 $('#noticeSize').value=String(cfg.noticeSize);
 $('#alertMeta').innerHTML=`<div id="directions" class="row">${[['all','全部'],['up','上漲'],['down','下跌'],['same','持平']].filter(([k])=>k!=='same'||counts.same||direction===k).map(([k,l])=>`<button class="${k}" data-dir="${k}" aria-pressed="${direction===k}">${k==='all'?'':flagFor(k,l)}${l} ${counts[k]}</button>`).join('')}</div><span>統一條件　${threshold(cfg.rise,true)}　${threshold(cfg.fall,false)}</span>`;
 $('#directions').onclick=e=>{const b=e.target.closest('[data-dir]');if(b){direction=b.dataset.dir;alerts()}};
 rot=0;
 const size=cfg.noticeSize||matched.length||1,pages=Math.max(1,Math.ceil(matched.length/size));
 function paint(){
  const first=rot*size;
  $('#notices').innerHTML=(matched.length?`<div class="noticegrid">${matched.slice(first,first+size).map(({d,t})=>`<button class="notice ${tone(d.mo)}" data-view="${d.sid}">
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
 }
 function turn(by){rot=(rot+by+pages)%pages;paint()}
 paint();
 if(pages>1)timerNotice=setInterval(()=>{if(page===3&&!paused&&!dialog.open&&!document.hidden&&!$('.alerts').matches(':hover,:focus-within'))turn(1)},12000)
}
$('#scope').onchange=e=>{cfg.scope=e.target.value;direction='all';save();alerts()};
$('#monitor').onchange=e=>{cfg.monitor=e.target.value;direction='all';save();board()};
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
 groupsPaint();original.board();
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
 const status=$('#statusline');
 status.firstElementChild.textContent=unit()+' / kg　·　卡片顯示主規格，鈴鐺涵蓋監看中的品規。';
 $('#runstate').insertAdjacentHTML('beforebegin','<span>每日 19:17（台灣時間）排程更新，網頁每 15 分鐘檢查一次。</span>')
};
const annotateBatch=()=>{
 const el=$('#runstate');
 if(el&&el.textContent.includes('3 / 3 個品規')&&el.textContent.startsWith('最近匯入'))el.textContent=el.textContent.replace('最近匯入','最近抽查')
};
new MutationObserver(annotateBatch).observe($('#statusline'),{subtree:true,childList:true});
for(const btn of $$('[data-mode]')){
 btn.onclick=()=>{
  cfg.mode=btn.dataset.mode;idx=0;direction='all';
  if(cfg.mode==='custom')cfg.scope='custom';else if(cfg.scope==='custom')cfg.scope='all';
  $('#homeQuery').value='';save();board()
 }
}
compare=()=>{
 original.compare();
 $('#compare .toolbar [data-alert]')?.remove();
 $$('#compare .ops').forEach((cell,i)=>cell.innerHTML=ops(specs(current)[i]));
 moneyLabels('#compare .money');
 $('#compare .hint').textContent='點選「走勢」切換品規。主規格用於看板與排行，點「⋯」可單獨設定警示或採購比價。'
};
trend=()=>{
 original.trend();moneyLabels('#stats strong');
 $('#history').onclick=historyTable
};
historyTable=()=>{original.historyTable();moneyLabels('.hist tbody td:not(:first-child)')};
rank=()=>{original.rank();moneyLabels('#leaders button>span:nth-child(3)')};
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
 const p=$$('#body p').find(x=>x.querySelector('b')?.textContent==='個人設定');
 if(p)p.innerHTML='<b>個人設定</b>　關注與自選以藥材為單位。警示預設涵蓋所有有報價的品規，也可切換成主規格。個別條件優先，鈴鐺顏色依該品規月漲跌顯示。更換主規格或匯率時，已儲存的採購紀錄保留原值。測試版與原站分開儲存，清除網站資料會刪除本機紀錄。'
};
$('#basis').onclick=$('#info').onclick=info;
let refreshing=false;
async function checkRate(){
 if(refreshing)return;
 refreshing=true;
 try{await fetchRate()}catch{fxWarning=true;fxStamp()}finally{refreshing=false}
}
checkRate();setInterval(checkRate,900000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkRate()});
};
