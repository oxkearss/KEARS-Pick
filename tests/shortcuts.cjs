const assert=require('node:assert/strict'),launch=require('./chrome.cjs'),path=require('node:path');
const fixture=require('./monitor.cjs');
function shell(){
 return fixture().replace('<main>',`<style>
 body{background:#fff}main{width:626px;margin:0 0 0 329px;border-radius:0;border-block:0;min-height:100vh}
 aside{position:fixed;left:48px;top:20px;width:250px}
 aside div{padding:12px 13px;font-size:18px;display:flex;align-items:center;gap:21px}
 aside div svg{width:24px;height:24px}aside a{margin-top:20px;background:#101214;color:#fff;font-weight:650;display:grid;place-items:center;width:238px;height:52px;border-radius:30px;font-size:17px;text-decoration:none}
 aside .logo{font-size:30px;line-height:32px;font-weight:650;padding-bottom:22px}
 @media(max-width:800px){aside{left:4px;width:66px}aside a{width:50px}aside div span{display:none}main{margin-left:92px;width:calc(100vw - 93px)}}
 </style><aside><div class="logo">𝕏</div>`+
 ['首页','探索','通知','私信','书签','列表','个人资料','更多'].map((name,i)=>'<div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+[
 'M3 10 12 3l9 7v11h-6v-8H9v8H3Z','M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0','M4 17h16l-2-4V9a6 6 0 1 0-12 0v4ZM10 20q2 3 4 0','M3 5h18v14H3zM3 6l9 7 9-7','M6 3h12v18l-6-4-6 4Z','M4 3h16v18H4zM8 8h8M8 12h8M8 16h4','M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7Z','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12h.5M12 12h.5M17 12h.5'][i]+'"/></svg><span>'+name+'</span></div>').join('')+
 '<a href="/compose/post" data-testid="SideNav_NewTweet_Button">发帖</a></aside><main>');
}
module.exports=shell;
if(require.main===module)(async()=>{
 const {browser}=await launch();try{
 const p=await browser.newPage();p.setDefaultTimeout(4500);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'},{name:'prefers-reduced-motion',value:'reduce'}]);
 await p.setViewport({width:978,height:746,deviceScaleFactor:1.5});await p.setRequestInterception(true);
 p.on('request',r=>r.isNavigationRequest()?r.respond({status:200,contentType:'text/html; charset=utf-8',body:shell()}):r.abort());
 await p.goto('https://x.com/home');
 await p.waitForSelector('kears-tools');await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('#dock.pinned'));
 await p.evaluate(()=>{window.eventsSeen={post:0,tweet:0};document.querySelector('aside').onclick=e=>{e.preventDefault();window.eventsSeen.post++};document.querySelector('main').onclick=()=>window.eventsSeen.tweet++});
 const tap=async s=>{const h=await p.evaluateHandle(s=>document.querySelector('kears-desk').shadowRoot.querySelector(s),s);await h.click()};
 const tool=async (name,i=0)=>{const h=await p.evaluateHandle((name,i)=>document.querySelectorAll('article')[i].querySelector('[data-tool="'+name+'"]').shadowRoot.querySelector('button'),name,i);await h.click()};
 const shot=async name=>{await p.mouse.move(966,72);if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')})};
 const plus='[data-act=compact]';
 const measure=()=>p.evaluate(()=>{
   const r=document.querySelector('kears-desk').shadowRoot;
   const box=s=>{const {x,y,right,bottom,width,height}=s.getBoundingClientRect();return {x,y,right,bottom,width,height}};
   return {plus:box(r.querySelector('[data-act=compact]')),nav:box(document.querySelector('aside a')),menu:box(r.querySelector('.flyout')),count:r.querySelectorAll('.favorite').length};
 });
 const rect=await measure();assert.equal(rect.nav.right-rect.plus.right,6);assert(Math.abs(rect.plus.y-rect.nav.y-6)<=.51);
 await shot('plus');
 const groups='[data-act=groupDock]';
 const has=async text=>p.waitForFunction(t=>document.querySelector('kears-desk').shadowRoot.querySelector('.groupFly')?.innerText.includes(t),{},text);
 const submit=async (name,value)=>{
   await tap('.groupFly input[name='+name+']');await p.keyboard.type(value);await p.keyboard.press('Enter')
 };
 await tap(groups);await has('海外基建');
 await tap('[data-act=suggestGroup][data-val="海外基建"]');await has('改名');
 await submit('users','@linji @beichen @weekend');await has('@linji');
 await submit('label','AI 组');await has('AI 组');
 await submit('label','审美');await has('审美');
 await tap('[data-act=quickRename]');await p.keyboard.type('审美组');await p.keyboard.press('Enter');await has('审美组');
 await submit('label','设计组');await has('设计组');
 await tap('.tags [data-act=selectGroup]');await has('@beichen');
 await shot('group');
 assert.equal(await p.evaluate(()=>document.querySelector('kears-desk').shadowRoot.querySelector('.creator').getAttribute('href')),'https://x.com/linji');
 await p.keyboard.press('Escape');

 await tap(plus);await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('.flyout:not([hidden])'));
 assert.equal((await measure()).count,0);await p.keyboard.press('Escape');
 await tool('favorite');await tool('favorite',2);await tool('later',1);
 await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('.favorite').length===2);
 await p.waitForFunction(()=>!document.querySelector('kears-desk').shadowRoot.querySelector('#toast').textContent);
 await tap(plus);await shot('favorites');
 const panel=await measure();assert(panel.menu.width===0&&Math.abs(panel.menu.y-panel.plus.y-panel.plus.height/2)<1&&Math.abs(panel.menu.x-panel.plus.x-panel.plus.width/2)<1);
 assert.deepEqual(await p.evaluate(()=>window.eventsSeen),{post:0,tweet:0});
 assert.deepEqual(await p.evaluate(()=>Array.from(document.querySelector('kears-desk').shadowRoot.querySelectorAll('.flyout a'),n=>n.href)),['https://x.com/linji','https://x.com/beichen']);
 await tap(groups);await tap('[data-act=marked]');await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('.card').length===1);
 await tap('.close');await tool('pick',1);await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('.sheet').innerText.includes('@weekend'));await tap('.close');
 await p.click('aside a');assert.equal(await p.evaluate(()=>window.eventsSeen.post),1);
 await p.evaluate(()=>{const a=document.querySelector('aside a');a.replaceWith(a.cloneNode(true));document.querySelector('aside').style.top='50px'});
 await p.waitForFunction(()=>Math.abs(document.querySelector('kears-desk').shadowRoot.querySelector('[data-act=compact]').getBoundingClientRect().y-document.querySelector('aside a').getBoundingClientRect().y-6)<1);
 await p.setViewport({width:740,height:760});await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('#dock.beside'));
 const small=await measure();assert(small.plus.right<=92&&small.plus.x>small.nav.x+small.nav.width/2);
 await tap(plus);assert((await measure()).menu.x>=5);await p.mouse.click(730,40);assert.equal((await measure()).menu.width,0);
 await p.reload();await p.waitForFunction(()=>document.querySelector('kears-desk')?.shadowRoot.querySelectorAll('.favorite').length===2);
 await p.waitForFunction(()=>document.querySelectorAll('[data-tool=later]')[1].shadowRoot.querySelector('button').ariaPressed==='true');
 await tap(groups);await has('审美组');await p.keyboard.press('Escape');
 await p.evaluate(()=>{document.querySelectorAll('article')[1].remove();history.pushState({},'', '/explore');window.dispatchEvent(new PopStateEvent('popstate'))});
 await p.waitForFunction(()=>document.querySelectorAll('kears-tools').length===2);
 await tap(groups);await tap('[data-act=marked]');await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('.card')?.innerText.includes('周末实验室'));
 await tap('.close');
 await p.evaluate(()=>{document.querySelector('[data-testid="SideNav_AccountSwitcher_Button"]').textContent='@demoother'});
 await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('.favorite').length===0);
 await tap(groups);await tap('[data-act=marked]');
 await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('.sheet')?.innerText.includes('还没有收藏'));
 await tap('.close');
 await p.evaluate(()=>document.querySelector('aside').remove());await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('#dock:not(.pinned)'));
 await p.setViewport({width:390,height:730});
 assert(await p.evaluate(()=>Array.from(document.querySelectorAll('kears-tools')).every(n=>n.scrollWidth<=n.clientWidth+1)));
 assert.deepEqual(errors,[]);console.log('shortcuts PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,560));process.exitCode=1});
