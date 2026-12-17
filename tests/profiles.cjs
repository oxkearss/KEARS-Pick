const assert=require('node:assert/strict'),test=require('node:test'),R=require('../extension/profile-rules.js');
const now=Date.UTC(2026,11,17),day=86400000;
const a=R.author({uid:'41',user:'ALICE',fans:2538,following:2400,bio:'AI 编程',kind:'post',quotes:5,created:now-30*day});
const net={author:a,views:30000,likes:900,retweets:100,replies:40};
const sample=n=>R.sample({id:String(n),text:'测试 Codex'},net);
const tags=(p=a,r,threshold)=>R.tags(p,r,threshold,now).map(t=>t.name);
test('ratio boundaries, real relationships, age and missing values',()=>{
 assert.deepEqual(tags(),['2,538 粉丝','AI 编程','疑似互粉号','新号']);
 for(const [fans,following] of [[800,1000],[1250,1000],[5000,4500],[980,999],[null,2010],[1500,null]])
   assert(!tags({...a,fans,following}).includes('疑似互粉号'));
 assert(tags({...a,follows:true,followed:true}).includes('互关'));
 assert(tags({...a,fans:15000,following:500,created:now-3300*day}).includes('老号'));
 assert(tags({...a,fans:15000,following:500}).includes('大V'));
 assert.equal(R.author({uid:'__proto__',user:'demo'}),null);
 assert.equal(R.author({uid:'1',user:'<script>'}),null);
});
test('dedup, thresholds, no extrapolation from missing quote counts',()=>{
 let rows=R.merge({},[sample(1),sample(1)],now);
 assert.equal(rows['41'].posts.length,1);
 assert(!tags(a,rows['41']).includes('潜力博主'));
 assert(tags(a,rows['41']).includes('高互动'));
 for(const x of [{views:1999,actions:800},{views:5000,actions:null}]){
   assert(!tags(a,{posts:[{...sample(1),...x,at:now}]}).includes('高互动'));
 }
 assert(tags({...a,fans:5000},{posts:[{...sample(1),views:5000,actions:1,at:now}]}).includes('低活跃'));
 rows=R.merge(rows,[sample(2),sample(3),sample(4),sample(5)],now);
 for(const n of ['潜力博主','垂直博主','原创型','值得关注'])assert(tags(a,rows['41']).includes(n),n);
 assert(!tags(a,rows['41'],{fans:500,views:100,ratio:2}).includes('潜力博主'));
 assert(!JSON.stringify(rows).includes('Codex'));
 assert(tags(a,{posts:rows['41'].posts.map(p=>({...p,kind:'reply'}))}).includes('高回复'));
});
test('growth needs baseline, expiry, per-author and overall limits',()=>{
 const rows=R.merge({},[sample(1)],now-7*day);
 assert(tags({...a,fans:3000},rows['41']).includes('高速成长'));
 assert(!tags({...a,fans:2550},rows['41']).includes('高速成长'));
 assert(!tags({...a,fans:3000}).includes('高速成长'));
 R.merge(rows,Array.from({length:34},(_,i)=>sample(i)),now);
 assert.equal(rows['41'].posts.length,20);
 assert.equal(rows['41'].days.length,2);
 assert.equal(Object.keys(R.merge(rows,[],now+31*day)).length,0);
 assert.equal(Object.keys(R.merge({},Array.from({length:220},(_,i)=>({...sample(i),uid:String(i)})),now)).length,200);
});
