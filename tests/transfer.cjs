const assert=require('node:assert/strict'),launch=require('./chrome.cjs'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const {browser,id}=await launch();
 try{
  const source=await browser.installExtension(path.resolve(process.env.EXPORT_FIXTURE));
  const p=await browser.newPage();p.setDefaultTimeout(5500);
  await p.goto('chrome-extension://'+source+'/pick-export.html');
  const json=await p.evaluate(async()=>{
    await chrome.storage.sync.set({trending:333,viral:4444,badgeStyle:'inline-classic',featureStarChart:true,unrelated:'excluded'});
    await chrome.storage.local.set({xvm_rate_filter_v1:{enabled:true,scopeHome:true,shortRateThreshold:888,unknown:'excluded'}});
    let data;HTMLAnchorElement.prototype.click=function(){data=fetch(this.href).then(r=>r.text())};
    await document.getElementById('save').onclick();
    return data;
  });
  assert(json&&!json.includes('excluded'));assert.equal(JSON.parse(json).display.trending,333);
  const dest=path.join(process.env.SHOTS,'display-fixture.json');fs.writeFileSync(dest,json);
  await p.goto('chrome-extension://'+id+'/monitor.html');
  p.on('dialog',d=>d.accept());
  await p.evaluate(()=>chrome.storage.local.set({'desk:demo':{stars:['demo']}}));
  await (await p.$('#source')).uploadFile(dest);
  await p.waitForFunction(()=>document.getElementById('migration').textContent.includes('已导入'));
  const val=await p.evaluate(()=>chrome.storage.local.get(['desk:demo','trending','viral','xvm_rate_filter_v1','badgeStyle']));
  assert.equal(val.trending,333);assert.equal(val.viral,4444);assert.equal(val.badgeStyle,'inline-classic');
  assert.equal(val.xvm_rate_filter_v1.enabled,false);assert.equal(val.xvm_rate_filter_v1.shortRateThreshold,888);
  assert.deepEqual(val['desk:demo'].stars,['demo']);console.log('transfer PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,420));process.exitCode=1});
