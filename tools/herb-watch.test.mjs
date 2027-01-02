import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cycle,slots,makePlan,run} from '../herb-watch/collect.mjs';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const day='2027-01-02';
const digest=createHash('sha256').update('name|spec').digest('hex');
const rows=Array.from({length:539},(_,i)=>[(i+1)+'-0',123456,'1123456'+String(i).padStart(8,'0'),i,digest]);
const at=t=>new Date(t+'+08:00');
const when=h=>at((h<'12:00'?'2027-01-03':day)+'T'+h+':00');
async function check(slot,state=null,fail=[],opts={}){
 const requests=[],pauses=[];
 const result=await run({rows,slot,state,clock:()=>when(slot==='manual'||slot==='sample'?'19:00':slot),
  wait:async ms=>{pauses.push(ms)},request:async(url,o)=>{
   const {mId,mbsId:i}=JSON.parse(o.body);requests.push(i);
   if(fail.includes(i))throw new DOMException('fail','TimeoutError');
   return {ok:true,json:async()=>({data:{TodayPriceInfo:{MID:mId,MBID:i+1,MName:'name',MSpec:'spec',DayPrice:12,Date:day,MonthDiffRate:'-1%',YearDiffRate:'0%'}}})}
  },...opts});
 if(requests.length)assert.deepEqual(pauses,Array(requests.length-1).fill(4800));
 return {...result,requests};
}
test('UTC schedules put early morning in the prior collection day, even across new year',()=>{
 const yml=read('.github/workflows/herb-watch.yml');
 for(const [cron,h] of Object.entries(slots)){
  assert.ok(yml.includes("cron: '"+cron+"'"));
  const [m,u]=cron.split(' ').map(Number);
  assert.equal(when(h).getUTCHours(),u);assert.equal(when(h).getUTCMinutes(),m);
  assert.equal(cycle(when(h)).day,day);
 }
 for(const name of ['herb-watch','herb-watch-news'])assert.match(read('.github/workflows/'+name+'.yml'),/cron: '37 23 \* \* \*'/);
 for(const name of ['herb-watch-test','herb-watch-test-news'])assert.doesNotMatch(read('.github/workflows/'+name+'.yml'),/cron:/);
 assert.equal(cycle(at('2028-01-01T17:36:59')).day,'2027-12-31');
 assert.equal(cycle(at('2028-01-01T17:37:00')).day,'2028-01-01');
});
test('539 -> 4 -> 1 -> 0. No duplicate calls or plaintext quotes in coverage',async()=>{
 const a=await check('17:37',null,[9,30,305,538]);
 assert.equal(a.batch.ok.length,535);assert.equal(a.batch.total,539);assert.equal(a.batch.mode,'full');
 assert.deepEqual(a.updated.missing,[9,30,305,538]);
 assert.deepEqual(Object.keys(a.updated),['day','catalog','slots','missing','paused']);
 const b=await check('21:37',a.updated,[30]);assert.deepEqual(b.requests,[9,30,305,538]);
 assert.equal(b.batch.mode,'repair');assert.equal(b.batch.misses[0][1],'timeout');
 assert.deepEqual(b.batch.remaining,['31-0']);
 const c=await check('03:37',b.updated);assert.deepEqual(c.requests,[30]);
 assert.equal(c.updated.day,day);assert.deepEqual(c.updated.missing,[]);
 assert.equal(c.batch.ok[0][1],day);
 const d=await check('06:17',c.updated);assert.deepEqual(d.requests,[]);assert.ok(d.skip);
 assert.equal(makePlan(rows,c.updated,at('2027-01-03T17:37:00'),'17:37').plan.length,539);
});
test('a missed main run falls back once, ignores late main, redundant slots and samples',async()=>{
 const a=await check('03:37',null,[4,7]);assert.equal(a.batch.mode,'fallback');assert.equal(a.requests.length,539);
 for(const slot of ['17:37','03:37'])assert.ok((await check(slot,a.updated)).skip);
 const b=await check('06:17',a.updated,[7]);assert.deepEqual(b.requests,[4,7]);
 const c=await check('manual',b.updated,[0]);assert.equal(c.requests.length,539);assert.deepEqual(c.updated.missing,[]);
 const d=await check('sample',b.updated);assert.equal(d.requests.length,3);assert.equal(d.updated,null);
});
test('respect source refusals and circuit breaker, keep prior prices on failure',async()=>{
 for(const status of [401,403,429]){
  const a=await check('17:37',null,[],{request:async()=>({ok:false,status})});
  assert.equal(a.batch.misses[0][1],'HTTP '+status);assert.equal(a.batch.misses[1][1],'paused');
  assert.equal(a.updated.missing.length,539);assert.ok((await check('21:37',a.updated)).skip);
 }
 const interrupted=await check('17:37',null,[0,1,2,3,4,5,6]);
 assert.equal(interrupted.requests.length,6);assert.equal(interrupted.batch.misses.length,539);
 assert.equal(interrupted.batch.misses[6][1],'interrupted');
 let n=0;
 const cap=await check('17:37',null,[],{clock:()=>new Date(+when('17:37')+(n++>2?80*60000:0))});
 assert.equal(cap.batch.ok.length,1);assert.equal(cap.updated.missing.length,538);assert.equal(cap.batch.misses[0][1],'budget');
});
test('reject invalid checkpoints, wrong quote identities and unknown schedule',async()=>{
 const a=await check('17:37',null,[],{request:async()=>({ok:true,json:async()=>({data:{TodayPriceInfo:{MID:'x'}}})})});
 assert.equal(a.batch.ok.length,0);assert.equal(a.batch.misses[0][1],'invalid');
 assert.throws(()=>makePlan(rows,{...a.updated,missing:[700]},when('21:37'),'21:37'));
 assert.throws(()=>makePlan(rows,null,when('17:37'),'unknown'));
});
