// Read public CNY/TWD data independently from the herbs collector.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const path=new URL('./rate.json',import.meta.url);
const bot='https://rate.bot.com.tw/xrt/quote/ltm/CNY';
const mirrors=['https://latest.currency-api.pages.dev/v1/currencies/cny.json','https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/cny.json'];
const numeric=x=>Number.isFinite(x)&&x>1&&x<15;
export function valid(x,today){
 return x && ['bot','reference'].includes(x.source) && numeric(x.rate) &&
 /^\d{4}-\d\d-\d\d$/.test(x.date) && Number.isFinite(Date.parse(x.date)) &&
 new Date(x.date).toISOString().slice(0,10)===x.date && x.date<=today && Date.parse(today)-Date.parse(x.date)<=10*86400000;
}
export function bank(text,today){
 if(!text.includes('即期')||!text.includes('賣出'))return;
 const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/\s+/g,' ').trim();
 const rates=[];
 for(const tr of text.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
  const tds=Array.from(tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),c=>clean(c[1])).filter(Boolean);
  if(!tds.some(x=>/CNY/.test(x)))continue;
  const date=tds.find(x=>/^\d{4}[/-]\d\d[/-]\d\d$/.test(x))?.replaceAll('/','-');
  const prices=tds.filter(x=>/^\d+\.\d+$/.test(x)).map(Number);
  if(prices.length!==4||!prices.every(numeric)||prices[2]>prices[3])continue;
  const x={date,rate:prices[3],source:'bot'};
  if(valid(x,today))rates.push(x);
 }
 return rates.sort((a,b)=>b.date.localeCompare(a.date))[0];
}
async function load(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(13000),headers:{'User-Agent':'HerbWatch/2.1 daily CNY exchange rate'}});
 if(!r.ok)throw Error('HTTP '+r.status);
 return r;
}
export async function refresh(today,previous){
 try{
  const x=bank(await (await load(bot)).text(),today);
  if(x&&x.date>=previous.date)return x;
 }catch(e){console.log('Bank rate unavailable:',e.name)}
 for(const url of mirrors){
  try{
   const body=await (await load(url)).json(),value=body?.cny?.twd;
   if(!numeric(value))continue;
   const x={date:body.date,rate:+value.toFixed(5),source:'reference'};
   if(!valid(x,today)||x.date<previous.date)continue;
   if(x.date===previous.date&&previous.source==='bot')return previous;
   return x;
  }catch(e){console.log('Reference unavailable:',e.name)}
 }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
 const previous=JSON.parse(readFileSync(path,'utf8'));
 const value=await refresh(today,previous);
 if(value){
  const {source,rate,date}=value;
  const checkedAt=new Date().toISOString();
  writeFileSync(path,JSON.stringify({source,rate,date,checkedAt})+'\n');
  console.log('CNY/TWD validated',source,date,rate);
 }else{console.warn('No fresh CNY/TWD quote available, keeping previous data');process.exitCode=1}
}
