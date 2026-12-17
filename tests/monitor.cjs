const assert=require('node:assert/strict'),launch=require('./chrome.cjs');
const path=require('node:path');
function fixture(){
 const rows=[
 ['林霁','linji','林','#2659ab','#e4efff',620,6,3,48,9,'最近把读完的文章都存成了 Markdown。最有用的习惯，是在开头加一句「当时为什么存下它」。'],
 ['周末实验室','weekend','周','#896638','#fbefdc',5200,21,36,210,96,'做了个小实验，把每天刷到的案例按传播速度排一遍。最早冒出来的几个选题，第二天还在被讨论。'],
 ['北辰','beichen','北','#256753','#d9f2e8',24000,62,188,862,346,'这个月我只改了一个写作习惯。每次动笔前，先把最值得读者带走的那句话写下来，再补过程和例子。']
 ];
 return `<!doctype html><meta charset="utf-8"><style>
 *{box-sizing:border-box}body{margin:0;background:#f5f7fa;color:#111821;font:15px/1.58 -apple-system,BlinkMacSystemFont,sans-serif}
 main{margin:30px 0 0 min(6.4vw,74px);width:min(625px,100vw);border:1px solid #e2e6eb;border-radius:19px;background:#fff;overflow:hidden}
 header,footer,.name,.heads,.counts{display:flex;align-items:center}header,footer{justify-content:space-between;padding:18px 24px}
 header b{font-size:19px}header span,footer{color:#788391;font-size:13px}
 article{border-top:1px solid #e8ebee;display:flex;gap:13px;padding:22px 22px 21px}
 .face{border-radius:50%;width:42px;height:42px;flex:none;display:grid;place-items:center;font-size:18px;font-weight:600}
 section,.name{flex:1;min-width:0}.name{white-space:nowrap;overflow:hidden}.name a{color:inherit;text-decoration:none}.name span{font-weight:650}
 .name small{overflow:hidden;text-overflow:ellipsis;margin:0 5px;font-size:14px;color:#687783}
 .more{font-size:17px;color:#596775;padding-left:10px;font-weight:600}p{margin:7px 0 15px;font-size:16px}
 .counts{color:#647682;font-size:13px;justify-content:space-between;max-width:94%}.counts a{color:inherit;text-decoration:none}
 .counts>*{display:flex;align-items:center;gap:6px}.counts svg{width:17px;height:17px}footer{border-top:1px solid #e8ebee}
 @media(max-width:740px){main{margin:0 auto}article{padding:14px 10px;gap:7px}.face{width:32px;height:32px}.name{font-size:13px}}
 </style><main><header><b>首页</b><span>本地演示 · 模拟数据</span></header>`+
 rows.map(([name,user,abbr,ink,bg,v,r,t,l,b],i)=>{
 const url='/'+user+'/status/'+(123440+i);
 const paths=['M21 11a9 9 0 0 1-9 9H4l1.4-3A9 9 0 1 1 21 11Z','M2 8l4-4 4 4M6 4v12q0 3 3 3h3m10-3-4 4-4-4m4 4V8q0-3-3-3h-3','M12 20 3 11C-1 4 8 0 12 6 16 0 25 4 21 11Z','M4 20v-6m5 6V3m5 17V8m5 12V5','M6 4q0-1 1-1h10q1 0 1 1v17l-6-5-6 5Z'];
 const ico=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[n]+'"/></svg>';
 return `<article data-testid="tweet"><div class="face" style="color:${ink};background:${bg}">${abbr}</div><section>
 <div class="heads"><div class="name" data-testid="User-Name"><a href="/${user}"><span>${name}</span></a><small>@${user} · <a href="${url}"><time datetime="${new Date(Date.now()-3600000).toISOString()}">1 小时</time></a></small></div><div class="more" data-testid="caret">···</div></div>
 <p data-testid="tweetText">${rows[i].at(-1)}</p><div role="group" class="counts" aria-label="${r} replies, ${t} reposts, ${l} likes, ${b} bookmarks, ${v.toLocaleString('en-US')} views">
 <span data-testid="reply">${ico(0)}${r}</span><span data-testid="retweet">${ico(1)}${t}</span><span data-testid="like">${ico(2)}${l}</span><a href="${url}/analytics">${ico(3)}${v.toLocaleString('en-US')}</a><span data-testid="bookmark">${ico(4)}${b}</span></div></section></article>`
 }).join('')+'<footer><span data-testid="SideNav_AccountSwitcher_Button">@demo</span><span>KEARS Pick　·　0.6.0</span></footer></main>';
}
module.exports=fixture;
if(require.main===module)(async()=>{
 const {browser}=await launch();try{
 const p=await browser.newPage();p.setDefaultTimeout(4000);
 const errors=[];p.on('pageerror',e=>errors.push(String(e).slice(0,120)));
 await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'},{name:'prefers-reduced-motion',value:'reduce'}]);
 await p.setViewport({width:1100,height:700,deviceScaleFactor:1.5});await p.setRequestInterception(true);
 p.on('request',r=>r.isNavigationRequest()?r.respond({status:200,contentType:'text/html; charset=utf-8',body:fixture()}):r.abort());
 await p.goto('https://x.com/home');
 const wait=n=>p.waitForFunction(n=>document.querySelectorAll('kears-velocity').length===n,{},n);
 const click=s=>p.evaluate(s=>document.querySelector('kears-desk').shadowRoot.querySelector(s).click(),s);
 await wait(3);
 assert.deepEqual(await p.evaluate(()=>Array.from(document.querySelectorAll('kears-velocity'),e=>e.shadowRoot.querySelector('button').textContent)),['🌱 冒芽 620/h','🚀 起飞 5.2k/h','🔥 热浪 24.0k/h']);
 const b=await p.evaluateHandle(()=>document.querySelectorAll('kears-velocity')[1].shadowRoot.querySelector('button'));
 await b.hover();await p.waitForSelector('kears-ticker',{visible:true});await b.click();await p.mouse.move(5,5);
 await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('.rankRow').length===3);
 assert.equal(await p.evaluate(()=>document.querySelector('kears-desk').shadowRoot.querySelector('.rankRow strong').textContent),'@beichen');
 if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'monitor.png')});
 await click('[data-act=rankSort][data-val=score]');assert.equal(await p.evaluate(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('.rankRow').length),3);
 await click('[data-act=only]');await p.waitForSelector('[data-kd-filtered]');await click('[data-act=only]');await p.waitForSelector('[data-kd-filtered]',{hidden:true});
 await click('.rankRow .locate');await p.waitForSelector('[data-pick-located]');
 await p.evaluate(()=>{let el=document.createElement('div');el.className='xvm-badge';document.querySelector('article').append(el)});await wait(2);
 await p.evaluate(()=>document.querySelector('.xvm-badge').remove());await wait(3);
 await p.evaluate(()=>document.querySelector('time').removeAttribute('datetime'));await wait(2);
 await p.evaluate(()=>{document.querySelector('time').dateTime=new Date(Date.now()-7200000).toISOString();document.querySelector('[role=group]').ariaLabel='1 回复，3 转帖，8 点赞，2 书签，1.2 万 次浏览'});await wait(3);
 assert.equal(await p.evaluate(()=>document.querySelector('kears-velocity').shadowRoot.querySelector('button').textContent),'🚀 起飞 6.0k/h');
 await p.setViewport({width:390,height:700});assert(await p.evaluate(()=>Array.from(document.querySelectorAll('.heads')).every(row=>row.scrollWidth<=row.clientWidth+1)));
 await p.setViewport({width:1100,height:750});await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}]);
 await p.evaluate(()=>{document.body.style.backgroundColor='rgb(0, 0, 0)';document.querySelector('main').style.cssText='background:black;color:white';document.querySelector('header b').textContent='首页 · 夜间'});
 await p.waitForFunction(()=>document.querySelector('kears-velocity').shadowRoot.querySelector('button').classList.contains('dark'));
 await click('[data-act=groupDock]');await click('[data-act=toolMenu]');await click('[data-act=page][data-val=settings]');
 await p.evaluate(()=>{const f=document.querySelector('kears-desk').shadowRoot.querySelector('form[data-form=pulse]');f.elements.trending.value=7000;f.elements.inline.checked=true;f.requestSubmit()});
 await p.waitForFunction(()=>document.querySelectorAll('kears-velocity')[1].shadowRoot.querySelector('button.flat[data-level="0"]'));
 await p.reload();await wait(3);assert(await p.evaluate(()=>document.querySelectorAll('kears-velocity')[1].shadowRoot.querySelector('button.flat[data-level="0"]')!==null));
 assert.deepEqual(errors,[]);console.log('monitor PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,660));process.exitCode=1});
