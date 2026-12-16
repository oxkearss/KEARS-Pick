const assert=require('node:assert/strict'),path=require('node:path');
const fixture=(me='demo')=>`<!doctype html><html lang="zh-CN"><title>(6) X</title><link rel="icon" href="data:,"><style>
body{font:16px/1.5 -apple-system,sans-serif;color:#14202a;max-width:670px;margin:0 auto}
article{padding:18px;border-bottom:1px solid #ddd}a{text-decoration:none;color:inherit}
aside{position:fixed;left:25px;top:25px}button{background:none;border:none}
</style><aside data-testid="SideNav_AccountSwitcher_Button"><span data-testid="UserAvatar-Container-${me}"></span>@${me}</aside>
<div data-testid="primaryColumn">
<div data-testid="HoverCard"><a href="/alice">@alice</a></div>
<div data-testid="UserCell"><a href="/alice"><span>Alice</span></a><span data-testid="userFollowIndicator">关注了你</span><i data-testid="123-unfollow"></i><span data-testid="icon-verified"></span></div>
<div data-testid="UserCell"><a href="/mika"><span>Mika</span></a><i data-testid="456-follow"></i></div>
<div><div data-testid="tweetTextarea_0" contenteditable="true"># 新工具，今天发布。</div><div data-testid="toolBar"></div></div>
${[['alice','林间笔记','实测了 5 款本地转录工具。嘈杂的咖啡馆里，漏字最少的那款，反而是体积最小的。','98'],
['mika','Mika 的工具箱','把浏览器书签按“下次要做什么”整理了一遍，终于用上了那些收藏很久的文章。','2.1K'],
['neo','独立开发周记','今天上线了第一个插件。想和大家分享一下，怎么在首版里做减法。','318'],
['hana','Hana','A small update to my writing workflow. Write first, then edit.','54'],
['alice','林间笔记','户外录音最简单的办法，先找一面背风的墙。','103'],
['kai','凯的工作室','把这一周的读书笔记做成索引，下一次可以按问题找回原文。','201']].map(([u,n,t,l],i)=>`<article data-testid="tweet"><div data-testid="User-Name"><a href="/${u}"><span>${n}</span> @${u}</a> <a href="/${u}/status/${101+i}"><time datetime="2026-12-0${i+1}T10:00:00Z">12 月</time></a></div><div data-testid="tweetText">${t}</div>${i===2?'<div data-testid="quoteTweet"><div data-testid="tweetText">从用户最常用的一个操作开始。</div></div>':''}<button data-testid="like">${l}</button><button data-testid="reply">回复</button><button data-testid="caret">···</button></article>`).join('')}</div></html>`;
(async()=>{
const {browser,id}=await require('./chrome.cjs')();
try{
 const p=await browser.newPage(),issues=[];
 await p.setViewport({width:1320,height:860});
 await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'}]);
 await p.setRequestInterception(true);
 p.on('request',r=>r.isNavigationRequest()?r.respond({status:200,contentType:'text/html;charset=utf-8',body:fixture()}):r.abort());
 p.on('pageerror',e=>issues.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});
 p.on('dialog',async d=>d.accept());
 p.setDefaultTimeout(4500);
 const wait=async(s)=>p.waitForFunction(s=>!!document.querySelector('kears-desk')?.shadowRoot.querySelector(s),{},s);
 const ev=(fn,...args)=>p.evaluate((source,...args)=>Function('r','args','return ('+source+')(r,...args)')(document.querySelector('kears-desk').shadowRoot,args),fn.toString(),...args);
 const click=async(s)=>{await wait(s);await ev((r,s)=>r.querySelector(s).click(),s)};
 const act=(a,v)=>click('[data-act="'+a+'"]'+(v?'[data-val="'+v+'"]':''));
 const field=(k,v)=>ev((r,k,v)=>{const el=r.querySelector('[data-field="'+k+'"]');el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},k,v);
 const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')})};
 const page=async n=>{if(!await ev(r=>r.querySelector('nav')!==null)){await act('groupDock');await act('toolMenu')}await act('page',n);await wait('main')};
 const until=async expr=>p.waitForFunction(expr);
 const has=async s=>p.waitForFunction(s=>document.querySelector('kears-desk').shadowRoot.querySelector('main')?.textContent.includes(s),{},s);
 await p.goto('https://x.com/home');await wait('#dock button');console.log('installed',id);
 assert.match(await ev(r=>r.querySelector('#dock').innerText),/特关/);
 await act('compact');await new Promise(r=>setTimeout(r,350));await shot('menu');
 await act('compact');
 await p.evaluate(()=>document.querySelector('[data-testid="HoverCard"] kears-action').shadowRoot.querySelector('button').click());
 await wait('form');await ev(r=>{r.querySelector('input[name=label]').value='AI 研究';r.querySelector('form').requestSubmit()});
 await has('AI 研究');await act('star','alice');await has('已特别关注');
 await shot('pick');
 await p.evaluate(()=>{document.querySelector('[data-testid=caret]').onclick=()=>{const el=document.createElement('div');el.setAttribute('role','menuitem');el.textContent='Add/remove from Lists';document.body.append(el)}});
 await act('native');await until("document.querySelector('[data-kd-native]')");await p.evaluate(()=>document.querySelector('[data-kd-native]').remove());
 await page('groups');await wait('[data-field^=mode]');
 const mode=await ev(r=>r.querySelector('[data-field^=mode]').dataset.field);
 await field(mode,'only');await until("document.querySelectorAll('[data-kd-filtered]').length===4");
 await shot('groups');await act('close');
 await p.evaluate(()=>document.querySelector('kears-reveal kears-action').shadowRoot.querySelector('button').click());
 await until("document.querySelectorAll('[data-kd-filtered]').length===3");
 await p.reload();await wait('#dock button');await until("document.querySelectorAll('[data-kd-filtered]').length===4");
 await act('groupDock');await act('toolMenu');await act('pause');await act('groupDock');await until("!document.querySelector('[data-kd-filtered]')");
 console.log('groups, filters, reveal, persistence OK');
 await page('reader');await wait('.card');await new Promise(r=>setTimeout(r,550));await shot('reader');
 assert.equal(await ev(r=>r.querySelectorAll('.card').length),6);
 await field('sort','likes');assert.equal(await ev(r=>r.querySelector('.card').dataset.id),'102');
 await field('sort','date');assert.equal(await ev(r=>r.querySelector('.card').dataset.id),'106');
 await field('type','quote');assert.equal(await ev(r=>r.querySelectorAll('.card').length),1);
 await act('save','103');await act('reset');await act('saved');assert.equal(await ev(r=>r.querySelectorAll('.card').length),1);
 await act('reset');await field('term','咖啡馆');assert.equal(await ev(r=>r.querySelectorAll('.card').length),1);
 await act('close');console.log('reader OK');
 await p.evaluate(()=>{history.pushState({},'','/demo/followers');document.body.append(document.createElement('div'))});
 await new Promise(r=>setTimeout(r,120));await page('people');await act('record');await has('2 位用户');await field('rel','both');await has('1 位用户');await field('rel','no');await has('Mika');await field('rel','');await shot('people');
 await page('stars');await has('@alice');await page('settings');await act('option','quiet');await until("document.title==='X'");
 await act('option','shade');await until("document.querySelector('[data-kd-mask]')");
 await act('option','keys');await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('[data-val=keys]').getAttribute('aria-checked')==='true');
 await shot('settings');await act('close');
 await p.evaluate(()=>document.querySelector('[data-tool=format]').shadowRoot.querySelector('button').click());await act('split');assert.match(await ev(r=>r.querySelector('textarea').value),/，\n今天/);await act('clean');assert(!await ev(r=>r.querySelector('textarea').value.startsWith('#')));await act('close');
 console.log('relations, stars, DND, mask, format OK');
 await p.evaluate(()=>{history.pushState({},'','/alice/status/101');document.title='detail';document.querySelector('[data-testid=reply]').onclick=()=>document.body.dataset.hit='yes'});
 await new Promise(r=>setTimeout(r,100));await p.keyboard.press('1');await until("document.body.dataset.hit==='yes'");
 await p.evaluate(()=>{document.body.dataset.hit='no';document.querySelector('[contenteditable]').focus()});await p.keyboard.press('1');assert.equal(await p.evaluate(()=>document.body.dataset.hit),'no');
 await p.evaluate(()=>{document.querySelector('aside').innerHTML='<span data-testid="UserAvatar-Container-two"></span>@two'});
 await until("!document.querySelector('[data-kd-mask]')");await page('groups');await has('还没有分组');
 await p.setViewport({width:390,height:800});await page('reader');await shot('mobile');
 await act('close');
 await p.evaluate(()=>{const post=document.querySelector('article').cloneNode(true);post.querySelectorAll('kears-action').forEach(el=>el.remove());post.querySelector('time').closest('a').href='/alice/status/999';post.querySelector('[data-testid=tweetText]').textContent='<svg onload=alert(1)>';document.body.append(post)});
 await until("document.querySelectorAll('article kears-action[data-tool=pick]').length===7");
 await page('reader');await has('<svg onload=alert(1)>');assert.equal(await ev(r=>r.querySelectorAll('article svg').length),0);
 assert(await ev(r=>r.querySelector('main').scrollWidth<=r.querySelector('main').clientWidth+1));
 assert.equal(await p.evaluate(()=>document.querySelectorAll('article kears-action[data-tool=pick]').length),7);
 console.log('keyboard, switch, mobile OK');
 const popup=await browser.newPage();await popup.goto('chrome-extension://'+id+'/popup.html');await popup.waitForSelector('button');assert.equal(await popup.title(),'KEARS Pick');
 assert.deepEqual(issues,[]);console.log('PASS');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
