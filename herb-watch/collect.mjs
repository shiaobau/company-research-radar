// One full round per Taipei evening. Encrypted batches and the checkpoint ship together.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash,createPublicKey} from 'node:crypto';
import {setTimeout as pause} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {seal} from '../tools/herb-update.mjs';
const local=name=>new URL(name,import.meta.url);
const read=name=>readFileSync(local(name),'utf8');
const rate=s=>typeof s==='string' && /^[+-]?\d+(\.\d+)?%$/.test(s.trim()) ? Number(s.trim().slice(0,-1)) : NaN;
const hash=s=>createHash('sha256').update(s).digest('hex');
const validPrice=x=>Number.isFinite(x)&&x>0&&x<1e7;
export function extract(row,data,today){
 const [sid,area,mid,,digest]=row, t=data?.TodayPriceInfo;
 if(!t || String(t.MID)!==mid || String(t.MBID)!==sid.split('-')[0] || mid.slice(1,7)!==String(area))return;
 const norm=s=>String(s).trim().replace(/\s+/g,' ');
 if(hash(norm(t.MName)+'|'+norm(t.MSpec))!==digest || !validPrice(t.DayPrice))return;
 const date=t.Date,mo=rate(t.MonthDiffRate),yr=rate(t.YearDiffRate);
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date>today||Date.parse(today)-Date.parse(date)>864000000)return;
 if(![mo,yr].every(x=>Number.isFinite(x)&&x>=-100&&x<100000))return;
 const months=[];
 for(const y of data.HistoryPriceList||[])for(const m of y.ListTdMonthPrice||[]){
  const d=y.Year+'-'+String(m.Month).padStart(2,'0');
  if(m.IsHave&&validPrice(m.Price)&&/^\d{4}-(0[1-9]|1[012])$/.test(d)&&d<=today.slice(0,7)&&d>='2027-01')months.push([d,m.Price]);
 }
 return [sid,date,t.DayPrice,mo,yr,months.slice(-72)];
}

export const slots={'37 9 * * *':'17:37','37 13 * * *':'21:37','37 19 * * *':'03:37','17 22 * * *':'06:17'};
const pad=n=>String(n).padStart(2,'0');
export function cycle(now){
 // The collection day starts at 17:37 UTC+8, not at midnight.
 const localTime=new Date(+now+8*3600000);
 const day=new Date(+localTime-(17*60+37)*60000).toISOString().slice(0,10);
 return {day,today:localTime.toISOString().slice(0,10),clock:pad(localTime.getUTCHours())+':'+pad(localTime.getUTCMinutes())};
}
export function makePlan(rows,prior,now,slot){
 const {day,today,clock}=cycle(now);
 if(!rows.length||new Set(rows.map(x=>x[0])).size!==rows.length)throw Error('Invalid sources');
 if(!['manual','sample',...Object.values(slots)].includes(slot))throw Error('Unknown slot');
 const ids=rows.map(x=>x[0]),catalog=hash(JSON.stringify(rows));
 const state=prior?.day===day&&prior.catalog===catalog?prior:null;
 const sample=slot==='sample',manual=slot==='manual';
 const base={today,day,slot,catalog,sample,manual,clock};
 if(sample)return {...base,mode:'sample',plan:[rows[0],rows[Math.floor(rows.length/2)],rows.at(-1)]};
 if(prior?.day>day)return {...base,skip:'newer round already recorded'};
 if(state?.paused)return {...base,skip:'source paused this round'};
 if(state&&(!Array.isArray(state.missing)||state.missing.some(i=>!Number.isInteger(i)||i<0||i>=ids.length)||new Set(state.missing).size!==state.missing.length||!Array.isArray(state.slots)))throw Error('Invalid checkpoint');
 // Jobs can arrive out of order. A late primary never repeats a fallback full round.
 if(state&&!manual){
  if(!state.missing.length)return {...base,skip:'already complete'};
  if(slot==='17:37'||state.slots.includes(slot))return {...base,skip:'slot already handled'};
 }
 const mode=manual?'manual':state?'repair':slot==='17:37'?'full':'fallback';
 const unresolved=state?state.missing:rows.map((_,i)=>i);
 const plan=mode==='repair'?unresolved.map(i=>rows[i]):rows;
 return {...base,mode,unresolved,plan,slots:manual?(state?.slots||[]):[...(state?.slots||[]),slot]};
}
export function checkpoint(rows,plan,ok,paused){
 const seen=new Set(ok.map(x=>x[0]));
 const missing=plan.unresolved.filter(i=>!seen.has(rows[i][0]));
 return {day:plan.day,catalog:plan.catalog,slots:plan.slots,missing,paused:!!paused};
}
export async function collect(plan,{request=fetch,wait=pause,clock=()=>new Date(),deadline=Infinity}={}){
 const ok=[],misses=[];let consecutive=0,paused=false,stop='';
 const list=plan.plan;
 for(let i=0;i<list.length;i++){
  const [sid,areaId,mId,mbsId]=list[i];
  if(!/^\d+-\d+$/.test(sid)||!/^\d{15,19}$/.test(mId))throw Error('Unexpected identifier');
  if(+clock()+26000>deadline)stop='budget';
  if(stop){for(const row of list.slice(i))misses.push([row[0],stop]);break}
  if(i)await wait(4800);
  let reason='';
  try{
   const r=await request('https://m.zyctd.com/api/price-api/price/getSpecPrice',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{'Content-Type':'application/json','Accept':'application/json','User-Agent':'HerbWatch/3.0 daily price check','Referer':'https://m.zyctd.com/jiage/xq'+sid.split('-')[0]+'.html'},
    body:JSON.stringify({areaId,mId,mbsId,priceType:'month'})
   });
   if(!r.ok){
    reason='HTTP '+r.status;
    if([401,403,429].includes(r.status)){paused=true;stop='paused'}
   }else{
    const payload=await r.json();
    const next=extract(list[i],payload.data,cycle(clock()).today);
    if(next){ok.push(next);consecutive=0;continue}
    reason='invalid';
   }
  }catch(e){
   const code=e.cause?.code;
   reason=e.name==='TimeoutError'||e.name==='AbortError'?'timeout':e.name==='SyntaxError'?'format':
    ['ENOTFOUND','EAI_AGAIN','ECONNRESET','ECONNREFUSED','ETIMEDOUT','UND_ERR_CONNECT_TIMEOUT','UND_ERR_SOCKET'].includes(code)?code:'network';
  }
  misses.push([sid,reason]);
  if(++consecutive>=6&&!stop)stop='interrupted';
 }
 return {ok,misses,paused};
}
export async function run({rows,state,slot,clock=()=>new Date(),request,wait}){
 const now=clock(),plan=makePlan(rows,state,now,slot);
 if(plan.skip)return {skip:plan.skip,day:plan.day};
 const {ok,misses,paused}=await collect(plan,{clock,request,wait,deadline:+now+79*60000});
 const updated=plan.sample?null:checkpoint(rows,plan,ok,paused);
 const batch={startedAt:now.toISOString(),at:clock().toISOString(),ok,total:plan.plan.length,
  sample:plan.sample,mode:plan.mode,day:plan.day,slot:plan.slot,misses,paused,
  remaining:updated?.missing.map(i=>rows[i][0])};
 return {batch,updated};
}
async function main(){
 const rows=JSON.parse(read('sources.json')),sample=process.argv.includes('--sample');
 const slot=sample?'sample':process.env.GITHUB_EVENT_NAME==='schedule'?slots[process.env.HERB_SCHEDULE]:
   process.env.GITHUB_EVENT_NAME==='workflow_dispatch'?'manual':undefined;
 const file='coverage-v11.json',updates='updates-v11.json';
 const state=existsSync(local(file))?JSON.parse(read(file)):null;
 const prior=JSON.parse(read(updates));
 if(!Array.isArray(prior.batches))throw Error('Missing encrypted feed');
 // The existing recipient is shared by the two dashboards. Never accept private material.
 const recipient=read('../herb-watch-test/collector.pem');
 if(!/^-----BEGIN PUBLIC KEY-----\s+[A-Za-z0-9+/=\r\n]+-----END PUBLIC KEY-----\s*$/.test(recipient)||
    hash(recipient)!=='8af7f42ca224a16be616bb94284d3307dc6c2e6008257bbd6da32659e924c78f')throw Error('Expected pinned public recipient');
 const key=createPublicKey(recipient);
 if(key.type!=='public'||key.asymmetricKeyType!=='rsa')throw Error('Expected public RSA recipient');
 const result=await run({rows,state,slot});
 if(result.skip){console.log(result.day,result.skip);return}
 const {batch,updated}=result;
 console.log(batch.day,batch.mode,'validated',batch.ok.length,'of',batch.total,'remaining',updated?.missing.length??'sample');
 const reasons={};
 for(const [,reason] of batch.misses)reasons[reason]=(reasons[reason]||0)+1;
 if(batch.misses.length)console.warn('Source checks',reasons);
 const encrypted=seal(batch,key);
 if(!sample){
  // Store counts and source indexes only. Reasons and quote values are sealed.
  prior.batches=[...prior.batches,encrypted].slice(-35);
  writeFileSync(local(updates),JSON.stringify(prior)+'\n');
  writeFileSync(local(file),JSON.stringify(updated)+'\n');
 }
 // A single missing quote in a small repair is not a workflow failure.
 const critical=batch.paused||!batch.ok.length||(batch.mode!=='repair'&&batch.ok.length<batch.total*.9);
 if(critical||(batch.slot==='06:17'&&updated.missing.length))process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
