const assert=require('node:assert/strict'),launch=require('./chrome.cjs');
(async()=>{
 const {browser,id}=await launch();
 try{
  const base='chrome-extension://'+id+'/',url='https://x.com/demoauthor/status/886420';
  const page=async(where,inner)=>{
    const page=await browser.newPage();await page.setRequestInterception(true);
    page.on('request',r=>r.isNavigationRequest()?r.respond({status:200,contentType:'text/html; charset=utf-8',body:
      '<!doctype html><meta charset="utf-8"><aside data-testid="SideNav_AccountSwitcher_Button">@demo</aside><article data-testid="tweet"><div data-testid="User-Name"><a href="/demoauthor"><span>示例作者</span></a> <a href="'+url+'"><time datetime="2026-12-14T09:00:00Z">1h</time></a></div><div data-testid="twitterArticleTitle">完整文章验证</div>'+inner+
      '<a href="'+url+'/analytics">5300</a></article>'}):r.abort());
    await page.goto(where);await page.waitForSelector('kears-tools',{timeout:5000});return page
  };
  const detail=await page(url,'<div data-testid="twitterArticleReadView"><div data-testid="longformRichTextComponent"><h2>第一个小标题</h2><p>段落一</p><ul><li>步骤甲</li><li>步骤乙</li></ul></div><div data-testid="longformRichTextComponent"><p>最后一段 <a href="https://example.org/read">参考</a></p></div></div>');
  assert.equal(await detail.evaluate(()=>document.querySelectorAll('kears-article-tools kears-action').length),3);
  const home=await page('https://x.com/home','<div data-testid="tweetText">截断的预览…</div>');
  const worker=await (await browser.waitForTarget(t=>t.url()===base+'worker.js')).worker();
  // Supply a pre-rendered, intercepted detail tab instead of allowing any external navigation.
  const found=await worker.evaluate(async url=>{
    const detail=(await chrome.tabs.query({url}))[0];if(!detail)return false;
    const create=chrome.tabs.create.bind(chrome.tabs);
    chrome.tabs.create=async opts=>{
      if(opts.url?.startsWith('https:')){
        if(opts.url!==url||opts.active!==false)throw Error('Unexpected request');
        return detail;
      }
      return create(opts);
    };
    return true;
  },url);assert(found);
  const prompts=[];home.on('dialog',d=>{prompts.push(d.message());d.dismiss()});
  const start=browser.waitForTarget(t=>t.url().startsWith(base+'library.html?u=demo&pending='),{timeout:6500});
  const clip=await home.evaluateHandle(()=>document.querySelector('kears-action[data-tool=clip]').shadowRoot.querySelector('button'));await clip.click();
  const lib=await (await start).page();assert.deepEqual(prompts,[]);
  await lib.waitForFunction(()=>document.getElementById('preview')?.textContent.includes('最后一段'));
  await lib.evaluate(async()=>{const h=await navigator.storage.getDirectory();window.showDirectoryPicker=async()=>h.getDirectoryHandle('归档',{create:true})});
  await lib.click('#choose');await lib.waitForSelector('#items article button',{timeout:4500});
  const saved=await lib.evaluate(async()=>{
    let d=(await Library.folder('demo')).handle;const record=(await Library.clips('demo'))[0];
    for(const part of record.parts)d=await d.getDirectoryHandle(part);
    const text=await (await(await d.getFileHandle('post.md')).getFile()).text();
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async str=>window.copied=str}});
    return {text,partial:record.partial,other:await Library.clips('another')};
  });
  assert(!saved.partial);assert.deepEqual(saved.other,[]);assert.match(saved.text,/# 完整文章验证\n\n## 第一个小标题/);
  assert.match(saved.text,/步骤甲/);assert.match(saved.text,/最后一段 参考 \(https:\/\/example.org\/read\)/);assert(!saved.text.includes('截断的预览'));
  assert(detail.isClosed());await lib.click('#items article button');await lib.waitForFunction(()=>window.copied,{timeout:2500});assert.equal(await lib.evaluate(()=>window.copied),saved.text);
  console.log('fulltext PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack?.slice(0,550));process.exitCode=1});
