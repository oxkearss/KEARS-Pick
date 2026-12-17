'use strict';
const ProfileRules=(()=>{
 const day=86400000;
 const count=n=>Number.isSafeInteger(n)&&n>=0&&n<1e13?n:null;
 const id=x=>typeof x==='string'&&/^\d{1,24}$/.test(x);
 const topics=[
  ['AI 编程',/codex|cursor|claude code|vibe\s*coding|AI\s*(编程|开发|写代码)|copilot/i],
  ['AI 视频',/seedance|veo\s*[23]|可灵|AI\s*视频|视频生成/i],
  ['AI 绘画',/midjourney|stable diffusion|AI\s*(绘画|生图)|comfyui|图像生成/i],
  ['智能体',/\bagents?\b|智能体|openclaw/i],
  ['设计',/figma|设计师|平面设计|视觉设计|交互设计|\bUI\b|\bUX\b/i],
  ['出海',/独立站|海外增长|出海|跨境电商/i],
  ['Web3',/web3|区块链|以太坊|比特币|\bBTC\b|\bETH\b/i],
  ['独立开发',/独立开发|indie hacker|独立产品/i],
  ['AI 工具',/人工智能|chatgpt|gemini|大模型|AI\s*工具/i]
 ];
 const topic=s=>topics.findIndex(([,re])=>re.test(s));
 function author(x){
   if(!x||!id(x.uid)||typeof x.user!=='string'||!/^\w{1,15}$/.test(x.user))return null;
   return {uid:x.uid,user:x.user.toLowerCase(),fans:count(x.fans),following:count(x.following),
    follows:x.follows===true,followed:x.followed===true,created:count(x.created),
    bio:topic(typeof x.bio==='string'?x.bio.slice(0,300):''),quotes:count(x.quotes),
    kind:['post','quote','reply','repost'].includes(x.kind)?x.kind:'unknown'};
 }
 function sample(x,net){
   const a=net.author;
   const metrics=[net.likes,net.retweets,net.replies,a.quotes].map(count);
   return {uid:a.uid,id:x.id,fans:a.fans,views:count(net.views),kind:a.kind,
    topic:topic(String(x.text||'').slice(0,1200)),actions:metrics.includes(null)?null:metrics.reduce((s,n)=>s+n,0)};
 }
 // Keyed by stable author ID; never persist handles, bio, text or relationship flags.
 function merge(rows,items,now){
   const today=Math.floor(now/day);
   for(const uid of Object.keys(rows)){
     const r=rows[uid];
     r.posts=r.posts.filter(x=>now-x.at<30*day);
     r.days=r.days.filter(x=>today-x[0]<30);
     if(!r.posts.length)delete rows[uid];
   }
   for(const x of items){
     if(!id(x.uid)||!id(x.id))continue;
     const r=rows[x.uid]??={posts:[],days:[]};
     const old=r.posts.find(v=>v.id===x.id);
     const fields={id:x.id,views:x.views,actions:x.actions,topic:x.topic,kind:x.kind};
     if(!old||Object.keys(fields).some(k=>fields[k]!==old[k])){
       r.posts=[{...fields,at:now},...r.posts.filter(v=>v!==old)].slice(0,20);
       r.last=now;
     }
     if(count(x.fans)!==null&&r.days[0]?.[0]!==today)r.days.unshift([today,x.fans]);
   }
   const ids=Object.keys(rows).sort((a,b)=>rows[b].last-rows[a].last);
   for(const uid of ids.slice(200))delete rows[uid];
   return rows;
 }
 function tags(a,r={},threshold,now=Date.now()){
   const out=[],add=(name,reason,color='blue')=>out.push({name,reason,color});
   const posts=(r.posts||[]).filter(x=>now-x.at<30*day);
   const f=a.fans,n=a.following,ratio=n>0&&f!=null?f/n:null;
   const pair='粉丝 '+f?.toLocaleString('zh-CN')+'，关注 '+n?.toLocaleString('zh-CN')+'，粉关比约 '+ratio?.toFixed(2)+'。';
   if(f!=null)add(f.toLocaleString('zh-CN')+' 粉丝','当前页面返回的粉丝数，可能与最新值有差异。','gray');
   if(a.follows)add(a.followed?'互关':'关注了你',a.followed?'页面显示你们互相关注。':'页面显示对方关注了你。','green');
   const own=posts.filter(p=>p.kind==='post');
   const counts=topics.map((_,i)=>own.filter(x=>x.topic===i).length);
   const top=Math.max(...counts),best=counts.indexOf(top);
   if(a.bio>=0)add(topics[a.bio][0],'简介匹配「'+topics[a.bio][0]+'」方向的关键词，仅作参考。');
   else if(top>=2)add(topics[best][0],own.length+' 条独立发帖样本中有 '+top+' 条命中该方向的关键词。');
   if(ratio!==null&&n>=1000&&f<5000&&ratio>0.8&&ratio<1.25)
     add('疑似互粉号',pair+'关注 ≥ 1,000，粉丝 < 5,000，粉关比在 0.8 与 1.25 之间。仅凭数量推测，未核实互粉行为。','rose');
   if(f>=10000&&ratio>=10)add('大V',pair+'粉丝 ≥ 1 万且粉关比 ≥ 10。','gold');
   const complete=posts.filter(x=>x.views>0&&x.actions!=null&&x.kind!=='repost');
   const views=complete.reduce((s,p)=>s+p.views,0),actions=complete.reduce((s,p)=>s+p.actions,0);
   const high=views>=2000&&actions/views>=.03;
   if(high||(views>=2000&&f>=5000&&actions/views<.001)){
     add(high?'高互动':'低活跃',complete.length+' 条完整样本，赞、转发、回复和引用共 '+actions+' 次 ÷ '+views+' 次浏览 = '+(actions/views*100).toFixed(2)+'%。至少 2,000 次浏览，'+(high?'互动率 ≥ 3%。':'粉丝 ≥ 5,000 且互动率 < 0.1%。仅指样本互动偏低。'),high?'green':'gray');
   }
   const t=threshold||{fans:5000,views:10000,ratio:10};
   const hits=own.filter(p=>f>0&&f<=t.fans&&p.views>=t.views&&p.views/f>=t.ratio).length;
   const potential=hits>=2;
   if(potential)add('潜力博主',own.length+' 条独立发帖里有 '+hits+' 条达标（至少 2 条）。粉丝 ≤ '+t.fans+'，单帖浏览 ≥ '+t.views+' 且 ≥ 当前粉丝数的 '+t.ratio+' 倍。','gold');
   const elapsed=Math.floor(now/day);
   const base=(r.days||[]).find(([d,v])=>elapsed-d>=7&&elapsed-d<=10&&v>0);
   const growing=!!base&&f-base[1]>=50&&f/base[1]>=1.1;
   if(growing)add('高速成长',(elapsed-base[0])+' 天前 '+base[1]+' 粉 → 现在 '+f+' 粉，增长 '+((f/base[1]-1)*100).toFixed(1)+'%。与 7–10 天前记录比较，增长 ≥ 10% 且净增 ≥ 50。','green');
   const focused=own.length>=5&&top/own.length>=.7;
   if(focused)add('垂直博主',own.length+' 条独立发帖中 '+top+' 条命中「'+topics[best][0]+'」。至少 5 条，且同一方向 ≥ 70%。');
   const known=posts.filter(x=>x.kind!=='unknown'),replies=known.filter(x=>x.kind==='reply').length;
   if(known.length>=5&&own.length/known.length>=.8)add('原创型',known.length+' 条可识别样本中 '+own.length+' 条非转发、非引用、非回复。至少 5 条且占比 ≥ 80%，不判断内容版权。');
   if(known.length>=5&&replies/known.length>=.5)add('高回复',known.length+' 条可识别样本中 '+replies+' 条为作者发出的回复。至少 5 条且占比 ≥ 50%。');
   const signals=['高互动','潜力博主','高速成长','垂直博主'].filter((_,i)=>[high,potential,growing,focused][i]);
   if(known.length>=5&&signals.length>=2)add('值得关注',known.length+' 条可识别样本，至少 5 条，四项中命中至少两项。已命中「'+signals.join('、')+'」。仅供你挑选。','gold');
   if(a.created>0&&a.created<=now){
     const age=Math.floor((now-a.created)/day),date=new Date(a.created),anniversary=new Date(a.created);
     anniversary.setUTCFullYear(date.getUTCFullYear()+8);
     if(age<90||now>anniversary.getTime())add(age<90?'新号':'老号',date.toISOString().slice(0,10)+' 注册，'+(age<90?'不足 90 天。':'已超过 8 年。'),'gray');
   }
   return out;
 }
 return {author,sample,merge,tags,topic};
})();
if(typeof module!=='undefined')module.exports=ProfileRules;
