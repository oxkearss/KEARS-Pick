const test=require('node:test'),assert=require('node:assert/strict');
const pulse=require('../extension/pulse.js');
const now=1780000000000;
const calc=(views,age=1,other={})=>pulse.rate({views,date:now-3600000*age,likes:100,retweets:25,replies:5,bookmarks:15,...other},undefined,now);
test('Monitor boundary stages and badge rounding',()=>{
  assert.deepEqual([999,1000,9999,10000,1200000].map(v=>pulse.badge(calc(v))),['🌱 冒芽 999/h','🚀 起飞 1.0k/h','🚀 起飞 10.0k/h','🔥 热浪 10.0k/h','☄️ 炸场 1.2M/h']);
  assert.equal(calc(600,.001).velocity,6000);assert.equal(calc(600,2).velocity,300);
  assert.equal(calc(10000).score,29);assert.equal(calc(10000,1,{bookmarks:null}).score,null);
  for(const x of [calc(null),calc(undefined),calc(90,-1)])assert.equal(x.stage,null);
  assert.throws(()=>pulse.options({trending:500,viral:500}));
  global.Desk=require('../extension/core.js');
  const mediaGroup={closest:()=>fakeA,querySelector:()=>null,getAttribute:()=>'图像'};
  const actionGroup={closest:()=>fakeA,querySelector:s=>s.includes('reply')?{}:null,getAttribute:()=>'5 回复、2 转帖、7 喜欢、12 书签、523 次观看'};
  const fakeA={querySelectorAll:s=>s==='[role="group"]'?[mediaGroup,actionGroup]:s==='[role="group"][aria-label]'?[mediaGroup,actionGroup]:[]};
  const parsed=pulse.stats(fakeA,{views:null,likes:null,date:now-7200000});
  assert.equal(parsed.views,523);assert.equal(parsed.bookmarks,12);
});
if(process.env.MONITOR_REFERENCE)test('parity with local 1.18.17 across sample ages and engagement levels',()=>{
  const src=require('node:fs').readFileSync(process.env.MONITOR_REFERENCE,'utf8');
  const ref=require('node:vm').runInNewContext(src.slice(src.indexOf('function formatVelocity('),src.indexOf('\n}',src.indexOf('function computeScore('))+2)+';({computeScore,formatVelocity})',{Date:class extends Date{static now(){return now}},velocityThresholds:pulse.defaults});
  for(let i=1;i<=500;i++){
    const x=calc(i*i,i%17/5,{likes:i%1000,retweets:i%102,bookmarks:i%77,replies:i%9});
    const y=ref.computeScore({...x,createdAt:x.date});assert.equal(y.velocity,x.velocity);assert.equal(y.score,x.score);assert.equal(y.isHot,x.stage===2);assert.equal(ref.formatVelocity(x.velocity),pulse.fmt(x.velocity));
  }
});

test('visual tiers track custom thresholds without changing filters',()=>{
 const cfg=pulse.options({trending:200,viral:800});
 const rows=[199,200,799,800,3999,4000,7999,8000].map(v=>pulse.rate(calc(v),cfg,now));
 assert.deepEqual(rows.map(x=>x.tier),[0,1,1,2,2,3,3,4]);
 assert.deepEqual(rows.map(x=>x.stage),[0,1,1,2,2,2,2,2]);
 assert.match(pulse.describe(rows[7]),/☄️ ≥8,000/);
});
