const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
const {browser,id}=await require('./chrome.cjs')();
try{
 const page=await browser.newPage();
 await page.setViewport({width:1120,height:720,deviceScaleFactor:2});
 await page.setRequestInterception(true);
 page.on('request',r=>r.isNavigationRequest()?r.respond({status:200,contentType:'text/html;charset=utf-8',body:`<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><title>KEARS Pick</title>
 <style>body{margin:0;background:radial-gradient(ellipse at 15% 77%,#c2d9ff 0%,transparent 20%),radial-gradient(ellipse at 4% 44%,#dee9ff,transparent 24%),#f5f7fc;color:#181e29;font-family:-apple-system,sans-serif}aside{margin:60px 350px}
 @media(prefers-color-scheme:dark){body{background:radial-gradient(ellipse at 13% 78%,#264c95,transparent 24%),#101620}}
 </style><aside data-testid="SideNav_AccountSwitcher_Button">@demo</aside>`}):r.abort());
 await page.goto('https://x.com/home');
 await page.waitForFunction(()=>document.querySelector('kears-desk')?.shadowRoot.querySelector('[data-act=compact]'));
 for(const theme of ['light','dark']){
   await page.emulateMediaFeatures([{name:'prefers-color-scheme',value:theme},{name:'prefers-reduced-motion',value:'reduce'}]);
   const first=await page.evaluateHandle(()=>document.querySelector('kears-desk').shadowRoot.querySelector('[data-act=compact]'));
   await first.click();await page.mouse.move(600,200);
   await page.waitForFunction(()=>!document.querySelector('kears-desk').shadowRoot.querySelector('.flyout').hidden);
   const box=await page.evaluate(()=>document.querySelector('kears-desk').shadowRoot.querySelector('.flyout').getBoundingClientRect().toJSON());
   console.log(theme,box);assert.equal(box.width,0);
   await page.screenshot({path:path.join(process.env.SHOTS,theme+'.png'),clip:{x:0,y:285,width:305,height:405}});
   await page.keyboard.press('Escape');
   await page.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('.flyout').hidden);
   await page.mouse.click(700,310);
 }
}finally{await browser.close()}
})()
