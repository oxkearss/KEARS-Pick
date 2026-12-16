const assert=require('node:assert/strict'),launch=require('./chrome.cjs'),path=require('node:path'),shell=require('./shortcuts.cjs');
const rows=[['林霁','linji','在写工具，也在写使用它们的人。',true,'#e8eefb'],['北辰','beichen','记录设计、摄影与日常。',false,'#def0dd'],['周末实验室','weekend','每周一场小实验。',true,'#f6e7d0'],['桃子','peach','独立开发，偶尔分享手记。',false,'#fce3e6'],['新月','luna','还在加载这位用户的信息。',null,'#eae6fa']];
const row=([name,id,bio,back,col],i)=>`<div data-testid="UserCell" id="${id}"><div class="face" style="background:${col}">${name[0]}</div><div class="person"><a href="/${id}"><span>${name}</span></a><div><span>@${id}</span>${back?'<span data-testid="userFollowIndicator"><span>关注了你</span></span>':''}</div><div>${bio}</div></div>${back===null?'<i role="progressbar">…</i>':'<button data-testid="'+(i+1)+'-unfollow" class="native">正在关注</button>'}</div>`;
function scene(search){
 const a=shell().replace('<main>','<main data-testid="primaryColumn">');
 const before=a.slice(0,a.indexOf('<header>'))+`<style>
 [role=tablist]{display:flex;justify-content:space-around;color:#697888;border-bottom:1px solid #eee}
 [role=tablist]>div{padding:12px 6px;font-weight:600}[role=tablist] .on{border-bottom:3px solid #169bf1;color:#101314}
 [data-testid=UserCell]{display:flex;align-items:center;gap:5px;padding:15px 20px;border-bottom:1px solid #f1f2f4}
 .person{flex:1;margin-left:8px}.person a{color:inherit;text-decoration:none;font-weight:650}.person div:first-of-type{color:#617183;font-size:14px}.person div+div{margin-top:4px}
 .native{background:white;border:1px solid #cdd5dc;border-radius:20px;padding:8px 16px;color:inherit;font-weight:650}
 </style><header><b>←　${search?'搜索':'我的关注'}</b><span>本地演示 · 模拟数据</span></header>`;
 return search?before+'<div role="tablist"><div>热门</div><div class="on">最新</div><div>用户</div><div>媒体</div></div>'+a.slice(a.indexOf('<article')):before+'<div role="tablist"><div>认证关注者</div><div>关注者</div><div class="on">正在关注</div></div><section>'+rows.map(row).join('')+'</section>'+a.slice(a.indexOf('<footer>'))
}
(async()=>{
 const {browser,id}=await launch();try{
 const p=await browser.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 await p.setViewport({width:978,height:790,deviceScaleFactor:1.5});
 await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'},{name:'prefers-reduced-motion',value:'reduce'}]);
 await p.setRequestInterception(true);p.on('request',r=>r.isNavigationRequest()?r.respond({status:200,contentType:'text/html;charset=utf-8',body:scene(new URL(r.url()).pathname==='/search')}):r.abort());
 const store=await browser.newPage();await store.goto('chrome-extension://'+id+'/popup.html');
 await store.evaluate(async()=>{
   const edit=async op=>(await chrome.runtime.sendMessage({channel:'desk-edit',owner:'demo',op})).data;
   for(const [name,users] of [['设计灵感',['linji','weekend','beichen']],['AI 组',Array.from({length:65},(_,i)=>'member_'+i)]]){
     const g=(await edit({kind:'group',name})).groups.at(-1);
     await edit({kind:'bulk',id:g.id,users});
   }
 });
 await p.bringToFront();
 const shot=async name=>{await p.mouse.move(960,68);if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')})};
 const click=async (selector,host='kears-desk')=>{
   const el=await p.waitForFunction((s,h)=>document.querySelector(h)?.shadowRoot.querySelector(s),{},selector,host);await el.click()
 };
 const stream=s=>click(s,'kears-stream');
 const visible=()=>p.evaluate(()=>[...document.querySelectorAll('[data-testid=UserCell]')].filter(el=>getComputedStyle(el).visibility!=='hidden').map(el=>el.id));
 const settle=async(n)=>p.waitForFunction(n=>document.querySelectorAll('[data-pick-omit]').length===n,{},n);
 await p.goto('https://x.com/demo/following');await p.waitForSelector('kears-stream');
 assert.equal(await p.$$eval('[data-pick-feedback=no]',a=>a.length),0);
 await p.waitForFunction(()=>document.querySelectorAll('[data-pick-feedback=no]').length===2);
 assert.equal(await p.$$eval('[data-pick-feedback=yes]',a=>a.length),2);
 assert.equal(await p.$eval('#linji [data-pick-feedback]',el=>getComputedStyle(el).backgroundColor),'rgb(242, 204, 117)');
 await shot('following');await stream('[data-filter=no]');await settle(3);assert.deepEqual(await visible(),['beichen','peach']);
 await shot('filtered');
 await p.evaluate(()=>document.querySelector('#peach .person').insertAdjacentHTML('beforeend','<span data-testid="userFollowIndicator">Follows you</span>'));
 await settle(4);assert.deepEqual(await visible(),['beichen']);
 await p.evaluate(()=>{const a=document.querySelector('#beichen a');a.href='/other';a.textContent='Other'});
 await settle(5);await settle(4);
 await stream('[data-filter=unknown]');await p.waitForFunction(()=>!document.querySelector('#luna').hasAttribute('data-pick-omit'));
 assert.deepEqual(await visible(),['luna']);await stream('[data-filter=yes]');await settle(2);
 assert.deepEqual(await visible(),['linji','weekend','peach']);await stream('[data-filter=all]');await settle(0);
 console.log('filter and recycled rows OK');
 const page=async name=>{await click('[data-act=groupDock]');await click('[data-act=toolMenu]');await click('[data-act=page][data-val='+name+']')};
 await page('people');await click('[data-act=record]');await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('#results').textContent.includes('未回关我*'));
 await click('.close');await page('settings');await shot('theme');
 await p.evaluate(()=>{
   const r=document.querySelector('kears-desk').shadowRoot;
   const form=r.querySelector('[data-form=palette]');
   for(const [k,v] of Object.entries({accent:'#6056e1',yes:'#207653',no:'#be2851'})){
     const el=form.elements[k];el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));
   }
   form.requestSubmit();
 });
 await p.waitForFunction(()=>getComputedStyle(document.querySelector('#linji [data-pick-feedback]')).backgroundColor==='rgb(32, 118, 83)');
 await click('[data-act=option][data-val=badges]');await p.waitForFunction(()=>!document.querySelector('[data-pick-feedback]'));
 await click('[data-act=option][data-val=badges]');await p.waitForSelector('[data-pick-feedback]');
 await p.reload();await p.waitForSelector('[data-pick-feedback=no]');
 assert.equal(await p.$eval('#beichen [data-pick-feedback]',el=>getComputedStyle(el).backgroundColor),'rgb(190, 40, 81)');
 await page('settings');await click('[data-act=resetColors]');await p.waitForFunction(()=>document.querySelector('kears-desk').style.getPropertyValue('--accent')==='#c59741');
 await click('.close');await stream('[data-filter=no]');await settle(3);
 await p.evaluate(()=>document.querySelector('footer span').textContent='@someone');
 await p.waitForFunction(()=>!document.querySelector('kears-stream'));await settle(0);
 await p.evaluate(()=>document.querySelector('footer span').textContent='@demo');await p.waitForSelector('kears-stream');
 await p.evaluate(()=>{history.pushState({},'','/someone/following');window.dispatchEvent(new PopStateEvent('popstate'))});
 await p.waitForFunction(()=>!document.querySelector('kears-stream'));assert.equal(await p.$$eval('[data-pick-feedback=no]',a=>a.length),0);
 console.log('account isolation and palette OK');
 const count=(await browser.pages()).length;
 await click('[data-act=groupDock]');await Promise.all([p.waitForNavigation(),click('.tags [data-act=liveGroup]')]);
 await p.waitForSelector('kears-stream');
 assert.equal((await browser.pages()).length,count);
 const url=new URL(p.url());assert.equal(url.pathname,'/search');assert.equal(url.searchParams.get('q'),'from:linji OR from:weekend OR from:beichen');assert.equal(url.searchParams.get('f'),'live');
 await shot('group-native');
 await Promise.all([p.waitForNavigation(),(async()=>{await p.evaluate(()=>document.querySelector('kears-stream').shadowRoot.querySelector('select').focus());await p.keyboard.press('a')})()]);
 await p.waitForSelector('kears-stream');assert(new URL(p.url()).searchParams.get('q').length<=450);
 await Promise.all([p.waitForNavigation(),stream('[data-page="1"]')]);assert(!new URL(p.url()).searchParams.get('q').includes('from:member_0 '));
 await Promise.all([p.waitForNavigation(),stream('[data-home]')]);assert.equal(new URL(p.url()).pathname,'/home');assert.deepEqual(errors,[]);
 console.log('Stream PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(-540));process.exitCode=1})
