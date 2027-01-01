// Independent staging feed. Only source identifiers and validation digests are stored here.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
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
async function main(){
 const rows=JSON.parse(read('sources.json')),publicKey=read('collector.pem'),prior=JSON.parse(read('updates.json'));
 if(!rows.length || new Set(rows.map(x=>x[0])).size!==rows.length)throw Error('Invalid source list');
 const sample=process.argv.includes('--sample');
 const now=new Date(),today=now.toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
 const plan=sample?[rows[0],rows[Math.floor(rows.length/2)],rows.at(-1)]:rows;
 const ok=[];let failed=0;
 for(const row of plan){
  const [sid,areaId,mId,mbsId]=row;
  if(!/^\d+-\d+$/.test(sid)||!/^\d{15,19}$/.test(mId))throw Error('Unexpected identifier');
  if(ok.length||failed)await pause(4800);
  try{
   const r=await fetch('https://m.zyctd.com/api/price-api/price/getSpecPrice',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(16000),
    headers:{'Content-Type':'application/json','Accept':'application/json','User-Agent':'HerbWatch/2.0 daily price check','Referer':'https://m.zyctd.com/jiage/xq'+sid.split('-')[0]+'.html'},
    body:JSON.stringify({areaId,mId,mbsId,priceType:'month'})
   });
   if([401,403,429].includes(r.status)){console.warn('Collection paused on HTTP',r.status);break}
   if(!r.ok)throw Error('HTTP '+r.status);
   const payload=await r.json();
   const next=extract(row,payload.data,today);
   if(!next)throw Error('Quote validation failed');
   ok.push(next);failed=0;
  }catch(e){
   console.warn('Source check failed',sid,e.name);
   if(++failed>=6)break;
  }
 }
 console.log('Validated',ok.length,'of',plan.length,sample?'sample records':'records');
 if(ok.length){
  prior.batches=[...prior.batches,seal({startedAt:now.toISOString(),at:new Date().toISOString(),ok,total:plan.length,sample},publicKey)].slice(-14);
  writeFileSync(local('updates.json'),JSON.stringify(prior)+'\n');
 }
 if(ok.length<plan.length*.9)process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
