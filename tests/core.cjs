const {test}=require('node:test'),a=require('node:assert/strict'),D=require('../extension/core.js');
test('only overrides hidden, unknown remains visible, pause restores',()=>{
 const s=D.fresh();
 for(const [name,user,mode] of [['A','alice','hide'],['B','alice','only'],['C','carol','only']]){
   D.edit(s,{kind:'group',name,user});D.edit(s,{kind:'mode',id:s.groups.at(-1).id,value:mode});
 }
 a.deepEqual(['alice','bob','carol',''].map(D.rule(s)),[true,false,true,true]);s.pause=true;a.ok(D.rule(s)('bob'));
});
test('empty only group does not blank timeline',()=>a.ok(D.rule({groups:[{mode:'only',members:[]}]})('alice')));
test('duplicate names rejected and member import deduplicated',()=>{
 const s=D.fresh();D.edit(s,{kind:'group',name:'观察'});
 a.throws(()=>D.edit(s,{kind:'group',name:'观察'}));
 D.edit(s,{kind:'bulk',id:s.groups[0].id,users:['amy','amy','<svg>']});a.deepEqual(s.groups[0].members,['amy']);
});
test('25 stars and reorder',()=>{
 const s=D.fresh();for(let i=0;i<25;i++)D.edit(s,{kind:'star',user:'u'+i,on:true});
 a.throws(()=>D.edit(s,{kind:'star',user:'next',on:true}));
 D.edit(s,{kind:'move',user:'u1',by:-1});a.equal(s.stars[0],'u1')
});
test('independent observations are merged without overwriting an unknown field',()=>{
 const s=D.fresh();for(const r of [{following:true,fans:13},{followsMe:true,following:null}])D.edit(s,{kind:'people',rows:[{user:'alice',...r}]});
 a.equal(s.people.length,1);a.equal(s.people[0].following,true);a.equal(s.people[0].fans,13);
});
test('numeric locales and unknown',()=>a.deepEqual(['1.5万','1,209','2.1K','1M',''].map(D.number),[15000,1209,2100,1000000,null]));
test('protect snippets while preserving punctuation',()=>{
 a.equal(D.format('价格 1,299.50 元，访问 https://example.com/a.b。','split'),'价格 1,299.50 元，\n访问 https://example.com/a.b。');
 a.equal(D.format('## 标题\n**重点**','clean'),'标题\n重点')
});
test('search quoted text + sort stable and ignore missing data',()=>{
 const rows=[{user:'u',quote:'Xxx',likes:null},{user:'a',text:'Xx',likes:12}];
 a.deepEqual(D.read(rows,{term:'xx',sort:'likes'}).map(x=>x.user),['a','u']);a.equal(rows[0].user,'u');
});
test('high exposure needs a denominator and all three thresholds',()=>{
 const t=D.fresh().threshold;
 a.equal(D.metrics({views:40000},800,t).ratio,50);
 a.ok(D.metrics({views:40000},800,t).hit);
 for(const [views,fans] of [[40000,null],[40000,0],[8900,100],[10000,3500],[80000,6000],[null,100]])a.equal(D.metrics({views},fans,t).hit,false);
});
test('bookmark labels do not create billions and magnitudes retain their units',()=>{
 a.equal(D.number('13 bookmarks'),13);a.equal(D.number('1.2K views'),1200);a.equal(D.number('1.2 万 次浏览'),12000);a.equal(D.number('2 311 views'),2311);
});
test('special follows keep only X profile images and clear them on unstar',()=>{
 const s=D.fresh(),face='https://pbs.twimg.com/profile_images/32/test.jpg';
 D.edit(s,{kind:'star',user:'a',on:true,face});a.equal(s.starFaces.a,face);
 D.edit(s,{kind:'star',user:'b',on:true,face:'https://example.org/icon'});a.equal(s.starFaces.b,undefined);
 D.edit(s,{kind:'star',user:'a',on:false});a.equal(s.starFaces.a,undefined);
});
test('copy action uses current text and original links, with no file access',async()=>{
 const src=require('node:fs').readFileSync(require.resolve('../extension/desk.js'),'utf8');
 let copied='',notice='';
 const copy=require('node:vm').runInNewContext('('+src.slice(src.indexOf('async function copyPost('),src.indexOf('function tweetTools('))+')',{completePost:async x=>x,navigator:{clipboard:{writeText:async v=>{copied=v}}},toast:s=>notice=s,uri:()=> 'https://x.com/demo/status/42'});
 await copy({user:'demo',text:'正文',quote:'上\n下',images:['https://pbs.twimg.com/media/fixture'],partial:true});
 a.match(copied,/demo\/status\/42/);a.match(copied,/> 上\n> 下/);a.match(copied,/配图 1/);a.match(notice,/可见部分/);
});
