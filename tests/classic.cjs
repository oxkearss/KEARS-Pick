const assert=require('node:assert/strict');
const launch=require('./chrome.cjs');
(async()=>{
 const {browser,id}=await launch();
 try{
 const errors=[];
 const page=async()=>{const p=await browser.newPage();p.on('pageerror',e=>errors.push(String(e).slice(0,190)));p.setDefaultTimeout(4500);return p};
 const p=await page();await p.setViewport({width:1100,height:860});
 await p.goto('chrome-extension://'+id+'/monitor.html');await p.waitForSelector('#mode:enabled');
 await p.waitForFunction(()=>document.querySelector('#panel').contentDocument?.body?.innerText?.length>100);
 const status=()=>p.evaluate(async()=>({mode:document.querySelector('#state').innerText,notice:document.querySelector('#notice').innerText,scripts:(await chrome.scripting.getRegisteredContentScripts()).length}));
 console.log(await status());
 assert.equal((await status()).scripts,0);
 const clean=await p.evaluate(()=>Transfer.parse({format:'kears-display-1',display:{trending:1234,viral:4321,unexpected:'test'},filters:{enabled:true,scopeHome:true,unknown:1}}));
 assert.equal(clean.trending,1234);assert(!clean.unexpected);assert(!clean.xvm_rate_filter_v1.enabled);assert(!clean.xvm_rate_filter_v1.unknown);
 await p.bringToFront();await p.click('#mode');await p.waitForSelector('#mode:enabled');console.log(await status());assert.equal((await status()).scripts,2);
 await p.reload();await p.waitForSelector('#mode:enabled');assert.equal((await status()).scripts,2);
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/classic.png'});
 const x=await page();await x.setRequestInterception(true);
 x.on('request',r=>r.isNavigationRequest()?r.respond({status:200,contentType:'text/html',body:'<!doctype html><html><body><div data-testid="SideNav_AccountSwitcher_Button">@demo</div><main>demo</main></body></html>'}):r.abort());
 await x.goto('https://x.com/home');await x.waitForSelector('kears-desk');await x.waitForSelector('html[data-xvm-badge-style]');
 await x.evaluate(()=>{
   const a=document.createElement('article');a.dataset.testid='tweet';
   a.innerHTML='<article data-testid="tweet"><div style="display:flex"><div data-testid="User-Name"><a href="/someone/status/3214567"><time>1h</time></a></div><button data-testid="caret">...</button></div><a href="/someone/status/3214567/analytics" aria-label="2,345 views">2,345</a></article>';
   a.querySelector('time').dateTime=new Date(Date.now()-3600000).toISOString();document.querySelector('main').append(a);
 });
 await x.waitForSelector('.xvm-badge');await x.waitForFunction(()=>!document.querySelector('kears-velocity'));
 assert.equal(await x.evaluate(()=>document.querySelector('.xvm-badge').dataset.prefix),'🚀');
 await x.evaluate(()=>{
   const b=document.querySelector('.xvm-badge');
   b.style.cssText='position:fixed;bottom:4px;right:8px';
   b.dispatchEvent(new MouseEvent('mouseenter'));
 });
 assert(await x.evaluate(()=>{
   const tip=document.querySelector('.xvm-tooltip');
   return tip.innerText.includes('不足 6 分钟') && tip.innerText.includes('🔥 ≥') && !tip.innerText.includes('☄️') &&
     tip.getBoundingClientRect().bottom<=innerHeight;
 }));
 console.log('native badge + fallback dedup PASS');
 await p.bringToFront();await p.evaluate(()=>chrome.storage.local.set({badgeStyle:'inline-classic'}));console.log('style set');await x.bringToFront();await x.waitForSelector('html[data-xvm-badge-style="inline-classic"]');
 await p.bringToFront();await p.click('#mode');await p.waitForSelector('#mode:enabled');assert.equal((await status()).scripts,0);
 console.log('disabled');await x.bringToFront();await x.reload();await x.waitForSelector('kears-desk');assert(!await x.$('html[data-xvm-badge-style]'));
 assert.deepEqual(errors,[]);console.log('classic PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e).slice(0,500),e.stack?.split('\n').slice(-3));process.exitCode=1});
