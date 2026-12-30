import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {randomBytes,createCipheriv,publicEncrypt,createHash} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
const digest=s=>createHash('sha256').update(s).digest('hex');
export function parse(page,row,day){
 const s=page.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;|&#xA0;|&ensp;|&emsp;/gi,' ').replace(/\s+/g,'');
 let m=s.match(/([\u4e00-\u9fa5]{1,10})最新价格[:：]?(\d+(?:\.\d+)?)元\/公斤[〗】\]]?(\d{4}-\d\d-\d\d)/);
 if(!m||digest(m[1])!==row.name||!(+m[2]>0&&+m[2]<1e7)||m[3]>day||!(Date.parse(m[3])>=Date.parse(day)-86400000*10))return;
 const before=s.slice(0,m.index);
 let valid=false;const labels=before.slice(-1500);for(let j=0;j<=labels.length-row.len;j++){if(digest(labels.slice(j,j+row.len))===row.spec){valid=true;break}}if(!valid)return;
 const separated=page.replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ');
 function pct(k){let q=separated.match(new RegExp(k+'\\s*([+\\-]?\\s*\\d+(?:\\.\\d+)?)\\s+([+\\-]?\\s*\\d+(?:\\.\\d+)?)\\s*%'));return q?Number(q[2].replace(/\s/g,'')):null}
 let mo=pct('较上月'),yr=pct('较去年');if(mo===null||yr===null||mo< -100||yr< -100||mo>100000||yr>100000)return;
 return [row.i,m[3],+m[2],mo,yr]
}
export function seal(data,key){
 const k=randomBytes(32),iv=randomBytes(12),c=createCipheriv('aes-256-gcm',k,iv);
 const box=Buffer.concat([c.update(JSON.stringify(data)),c.final(),c.getAuthTag()]);
 return [publicEncrypt({key,oaepHash:'sha256'},k),iv,box].map(x=>x.toString('base64'))
}
async function main(){
 const {key,items}=JSON.parse(read('tools/herb-sources.json','utf8')),path='herb-watch/updates.json';
 const prior=JSON.parse(read(path,'utf8')),now=new Date(),day=now.toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
 let ok=[],failed=0,blocked=false;
 const seen=prior.lastChecked||{},hold=prior.unavailableUntil||{};
 const tomorrow=new Date(+now+86400000*7).toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
 const sample=process.argv.includes('--sample');
 const rank=new Map(items.map((row,i)=>[row.i,i]));
 const plan=(sample?[items[50],items[54],items[58],items[63],items[70],items.at(-1)]:items)
 .filter(r=>!hold[r.i]||hold[r.i]<=day)
 .sort((a,b)=>(seen[a.i]||'').localeCompare(seen[b.i]||'')||rank.get(a.i)-rank.get(b.i));
 let denied=0;
 console.log('Planned checks:',plan.length,'of',items.length,'sources');
 for(const row of plan){
  if(!/^https:\/\/m\.zyctd\.com\/jiage\/xq\d+\.html\?/.test(row.url))throw Error('Unexpected source');
  let result;
  try{
   const resp=await fetch(row.url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'HerbWatch/1.0 daily price check','Accept':'text/html'}});
   if([401,429].includes(resp.status)){console.warn('Stopped on HTTP',resp.status);blocked=true;break}
   if(resp.status===403){
    console.warn('Source refused item',row.i,'- no retry. Retaining earlier value.');
    hold[row.i]=tomorrow;
    if(!ok.length||++denied>=2){blocked=true;break}
    await sleep(60000);continue;
   }
   if(resp.ok)denied=0;
   if(!resp.ok)console.warn('HTTP',resp.status,'item',row.i);
   if(resp.ok){const html=await resp.text();result=parse(html,row,day);if(!result)console.log('Rejected incomplete or outdated record',row.i)}
  }catch(e){console.log('Transport error',row.i,e.name)}
  if(result){ok.push(result);seen[row.i]=day;delete hold[row.i];failed=0}else if(++failed>=8)break;
  await sleep(7500)
 }
 console.log('Source checks accepted '+ok.length+' of '+plan.length+' records.');
 prior.lastChecked=seen;prior.unavailableUntil=hold;
 if(ok.length){
  prior.batches=[...prior.batches,seal({at:now.toISOString(),ok},key)].slice(-35);
  write(path,JSON.stringify(prior)+'\n')
 }
 if(blocked||!ok.length||ok.length<plan.length*.85){console.error('Source incomplete. Retaining earlier encrypted quotes.');process.exitCode=1}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)await main();
