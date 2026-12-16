const assert=require('node:assert/strict');
(async()=>{
const {browser,id}=await require('./chrome.cjs')();
try{
 const page=await browser.newPage();
 page.setDefaultTimeout(4000);
 await page.setRequestInterception(true);
 page.on('request',r=>r.isNavigationRequest()?r.respond({status:200,contentType:'text/html;charset=utf-8',body:`<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><title>演示</title>
 <aside data-testid="SideNav_AccountSwitcher_Button">@demo</aside>
 <div data-testid="HoverCard"><a href="/alice">@alice</a><a href="/alice/followers">800 粉丝</a></div>
 <article data-testid="tweet"><div data-testid="User-Name"><a href="/alice"><span>Alice</span></a>
 <a href="/alice/status/12345"><time datetime="2026-10-03T04:30:00Z">10月3日</time></a></div>
 <div data-testid="tweetText">第一行<br>第二行<img src="data:," alt="✨"> <a href="https://example.org/story">短链接</a></div>
 <a href="/alice/status/12345/analytics">4万</a><div data-testid="like">2K</div></article>`}):r.abort());
 await page.goto('https://x.com/home');
 await page.waitForSelector('[data-tool=hot]');
 const target=browser.waitForTarget(t=>t.url().startsWith('chrome-extension://'+id+'/library.html?u=demo&pending='),{timeout:4000});
 const save=async()=>{await page.hover('article');const el=await page.evaluateHandle(()=>document.querySelector('[data-tool=clip]').shadowRoot.querySelector('button'));await el.click()};
 await save();
 const lib=await (await target).page();
 await lib.waitForFunction(()=>document.getElementById('preview')?.textContent.includes('第二行'));
 // Exercise the real extension and worker using a disposable OPFS directory instead of choosing a user's folder.
 await lib.evaluate(async()=>{const h=await navigator.storage.getDirectory();window.showDirectoryPicker=async()=>h.getDirectoryHandle('素材示例',{create:true})});
 await lib.click('#choose');
 await lib.waitForFunction(()=>document.getElementById('status').textContent.includes('已保存')||!document.getElementById('choose').disabled);
 console.log('first save',await lib.$eval('#status',el=>el.textContent));
 const md=await lib.evaluate(async()=>{
  const records=await Library.clips('demo');if(!records[0])throw Error('Missing file');
  let d=(await Library.folder('demo')).handle;
  for(const name of records[0].parts)d=await d.getDirectoryHandle(name);
  return (await(await d.getFileHandle('post.md')).getFile()).text()
 });
 assert.match(md,/第一行\n第二行✨/);assert.match(md,/views: 40000/);assert.match(md,/fans: 800/);assert.match(md,/https:\/\/example.org\/story/);
 await page.bringToFront();await save();
 await page.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('#toast').textContent.includes('已在素材库'));
 await lib.reload();await lib.waitForSelector('#items article');
 const info=await lib.evaluate(async()=>{
  const d=await Library.folder('demo'),x={id:'12346',user:'alice',name:'Alice',text:'帖子正文',quote:'引用',images:['https://pbs.twimg.com/media/one?format=png','https://pbs.twimg.com/media/two?format=png','https://unexpected.example/x','https://pbs.twimg.com/media/one?format=png']};
  const run=async(fail)=>Library.save('demo',x,d,async src=>{
    if(fail&&src.includes('two'))throw Error('mock failure');
    const blob=await (await fetch(chrome.runtime.getURL('icons/48.png'))).blob();
    return {blob,ext:'png'};
  });
  const a=await run(true),b=await run(false),c=await run(false);
  x.text='不同正文';const changed=await run(false);
  let sub=d.handle;
  for(const p of b.parts)sub=await sub.getDirectoryHandle(p);
  const read=async name=>(await sub.getFileHandle(name)).getFile();
  return {failed:a.failed,files:b.files,duplicate:c.duplicate,revised:changed.parts.at(-1),body:await (await read('post.md')).text(),bytes:(await read('image-02.png')).size,other:(await Library.clips('other')).length}
 });
 console.log(info);assert.equal(info.failed,1);assert.equal(info.files.length,3);assert.ok(info.duplicate);assert.equal(info.other,0);assert.ok(info.revised.endsWith('_3'));assert.match(info.body,/image-02.png/);assert.ok(info.bytes>0);
 await lib.reload();await lib.waitForSelector('#items article');await lib.setViewport({width:1024,height:760});
 console.log('archive PASS');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
