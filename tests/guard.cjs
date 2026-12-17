const assert=require('node:assert/strict'),launch=require('./chrome.cjs'),path=require('node:path'),shell=require('./shortcuts.cjs');
function darkShell(){
 return shell().replace('<main>',`<style>
 body{background:#000!important;color:#e7e9ea!important}
 main{background:#000!important;border-color:#2f3336!important;color:#e7e9ea!important}
 header,article,footer{border-color:#2f3336!important;color:#e7e9ea!important}
 aside{color:#e7e9ea!important}
 aside a{background:#eff3f4!important;color:#0f1419!important}
 .stickyTop{position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between;padding:10px 16px;background:rgba(0,0,0,.82);backdrop-filter:blur(12px);border-bottom:1px solid #2f3336}
 .profileHead{padding:16px;border-bottom:1px solid #2f3336}
 .profileHead .line{display:flex;align-items:center;gap:8px;justify-content:flex-end}
 .nativeBtn{border:1px solid #536471;border-radius:9999px;background:transparent;color:#e7e9ea;padding:6px 14px;font-weight:700}
 .subBtn{border:0;border-radius:9999px;background:#7856ff;color:#fff;padding:6px 14px;font-weight:700}
 .composer{padding:14px 16px;border-bottom:1px solid #2f3336}
 .editor{min-height:44px;padding:8px 0;outline:none}
 .attachWrap{position:relative;margin:8px 0;width:360px;height:180px;border-radius:16px;background:linear-gradient(135deg,#1d2633,#2e3b4e);overflow:hidden}
 .removeImg{position:absolute;top:8px;right:8px;width:32px;height:32px;border-radius:50%;border:0;background:rgba(15,20,25,.78);color:#fff;font-size:18px;cursor:pointer}
 .toolRow{display:flex;align-items:center;gap:8px;padding-top:8px;border-top:1px solid #2f3336}
 #hover{position:fixed;z-index:100;left:360px;top:150px;box-shadow:0 8px 28px rgba(255,255,255,.12);border:1px solid #2f3336;background:#000;border-radius:20px;padding:18px;width:316px;color:#e7e9ea}
 #hover .line{display:flex;align-items:center;gap:8px}#hover .spacer{flex:1}
 #hover .follow{border:0;border-radius:9999px;background:#eff3f4;color:#0f1419;font-weight:700;padding:8px 18px}
 .modalWrap{position:fixed;inset:0;z-index:999;background:rgba(91,112,131,.4);display:flex;align-items:flex-start;justify-content:center;padding-top:50px}
 .modalBox{width:560px;background:#000;border:1px solid #2f3336;border-radius:16px;padding:16px;color:#e7e9ea}
 </style><main data-testid="primaryColumn">`);
}
(async()=>{
 const {browser,id}=await launch();
 try{
  const p=await browser.newPage();p.setDefaultTimeout(5000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.setViewport({width:1040,height:760,deviceScaleFactor:1.5});
  await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'},{name:'prefers-reduced-motion',value:'reduce'}]);
  await p.setRequestInterception(true);
  p.on('request',r=>{
    if(r.url().includes('/i/api/graphql/'))return r.respond({status:200,contentType:'application/json;charset=utf-8',body:JSON.stringify({data:{home:{home_timeline_urt:{instructions:[{entries:[{entryId:'tweet-999002',content:{itemContent:{tweet_results:{result:{rest_id:'999002',views:{count:'18400',state:'EnabledWithCount'},legacy:{id_str:'999002',favorite_count:53,retweet_count:12,reply_count:57,bookmark_count:27,created_at:new Date(Date.now()-7200000).toUTCString()}}}}}},{entryId:'promoted-tweet-999003',content:{itemContent:{promotedMetadata:{},tweet_results:{result:{rest_id:'999003',views:{count:'999999',state:'EnabledWithCount'},legacy:{id_str:'999003',favorite_count:1,retweet_count:0,reply_count:0,bookmark_count:0,created_at:new Date(Date.now()-3600000).toUTCString()}}}}}}]}]}}}})});
    return r.isNavigationRequest()?r.respond({status:200,contentType:'text/html;charset=utf-8',body:darkShell()}):r.abort();
  });
  const store=await browser.newPage();await store.goto('chrome-extension://'+id+'/popup.html');
  await store.evaluate(async()=>{
    const edit=async op=>(await chrome.runtime.sendMessage({channel:'desk-edit',owner:'demo',op})).data;
    for(const u of ['linji','weekend','beichen','peach','luna','dawn'])await edit({kind:'star',user:u,on:true});
    const g=(await edit({kind:'group',name:'AI 组'})).groups.at(-1);
    await edit({kind:'bulk',id:g.id,users:['linji','beichen']});
    await edit({kind:'option',key:'shade',value:true});
  });
  await p.bringToFront();
  await p.goto('https://x.com/home');
  await p.waitForSelector('kears-tools');
  const shot=async name=>{await p.mouse.move(1020,40);if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')})};

  // Verify hidden orbitFly is truly hidden (not leaked in top-left corner).
  const hiddenFly=await p.evaluate(()=>getComputedStyle(document.querySelector('kears-desk').shadowRoot.querySelector('.flyout')).display);
  assert.equal(hiddenFly,'none','closed flyout must have display:none');

  // Bug #2a: Inline composer image X remove button works even with shade + composer format enabled.
  await p.evaluate(()=>{
    window.removedInline=0;
    const c=document.createElement('div');c.className='composer';
    c.innerHTML='<div data-testid="UserAvatar-Container-demo"></div><div contenteditable="true" data-testid="tweetTextarea_0" class="editor">hello</div><div data-testid="attachments"><div class="attachWrap"><img src="blob:https://x.com/demo-img" alt="img"><button type="button" class="removeImg" aria-label="移除">×</button></div></div><div data-testid="toolBar" class="toolRow"><button type="button">图</button></div>';
    c.querySelector('.removeImg').onclick=()=>{window.removedInline++;c.querySelector('.attachWrap').remove()};
    document.querySelector('main').prepend(c);
  });
  await p.waitForSelector('[data-testid="toolBar"] kears-action[data-tool="format"]');
  await p.click('.removeImg');
  assert.equal(await p.evaluate(()=>window.removedInline),1,'inline composer image remove button must be clickable');

  // Bug #2b: Modal composer hides #dock and image X remove button works cleanly.
  await p.evaluate(()=>{
    window.removedModal=0;
    const m=document.createElement('div');m.className='modalWrap';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
    m.innerHTML='<div class="modalBox"><div contenteditable="true" data-testid="tweetTextarea_0" class="editor">modal post</div><div data-testid="attachments"><div class="attachWrap"><img src="blob:https://x.com/demo-modal" alt="img"><button type="button" class="removeImg modalRemove" aria-label="Remove">×</button></div></div><div data-testid="toolBar" class="toolRow"><button type="button">图</button></div></div>';
    m.querySelector('.modalRemove').onclick=()=>{window.removedModal++;m.querySelector('.attachWrap').remove()};
    document.body.append(m);
  });
  await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('#dock').hidden);
  await p.click('.modalRemove');
  assert.equal(await p.evaluate(()=>window.removedModal),1,'modal composer image remove button must be clickable');
  await p.evaluate(()=>{document.querySelector('.modalWrap').remove();document.querySelector('.composer').remove()});
  await p.waitForFunction(()=>!document.querySelector('kears-desk').shadowRoot.querySelector('#dock').hidden);

  // Turn off shade for dark-mode visual shots.
  await store.bringToFront();
  await store.evaluate(()=>chrome.runtime.sendMessage({channel:'desk-edit',owner:'demo',op:{kind:'option',key:'shade',value:false}}));
  await p.bringToFront();

  // Screenshot 1 & 3 regression: HoverCard with real X column-wrapped placementTracking overlapping the '+' button.
  await p.evaluate(()=>{
    const h=document.createElement('div');h.id='hover';h.dataset.testid='HoverCard';
    h.style.left='160px';h.style.top='340px';
    h.innerHTML='<div class="line" style="display:flex;justify-content:space-between;align-items:flex-start"><a href="/beichen" data-testid="UserAvatar-Container-beichen"><div style="width:52px;height:52px;border-radius:50%;background:#324a67"></div></a><div data-testid="placementTracking" style="display:flex;flex-direction:column"><button data-testid="123-unfollow" class="follow">正在关注</button></div></div><div data-testid="UserName"><h3>北辰</h3><small>@beichen</small></div><p>写作与设计。暗色模式视觉核对。</p><div style="margin-top:46px;padding:10px;border:1px solid #2f3336;border-radius:9999px;text-align:center">个人资料概要</div>';
    document.body.append(h);
  });
  await p.waitForSelector('#hover kears-star');
  const cardMetrics=await p.evaluate(()=>{
    const star=document.querySelector('#hover kears-star').getBoundingClientRect();
    const follow=document.querySelector('#hover [data-testid="123-unfollow"]').getBoundingClientRect();
    const plus=document.querySelector('kears-desk').shadowRoot.querySelector('[data-act=compact]');
    return {star:{l:star.left,r:star.right,t:star.top},follow:{l:follow.left,t:follow.top},occluded:plus.hasAttribute('data-occluded'),hiddenStyle:getComputedStyle(plus).visibility};
  });
  assert(cardMetrics.star.r<=cardMetrics.follow.l+1,'star must sit to the LEFT of Following, got '+JSON.stringify(cardMetrics));
  assert(Math.abs(cardMetrics.star.t-cardMetrics.follow.t)<8,'star must align horizontally with Following, got '+JSON.stringify(cardMetrics));
  assert.equal(cardMetrics.occluded,true,'+ button must hide when covered by HoverCard');
  assert.equal(cardMetrics.hiddenStyle,'hidden','occluded + button must have visibility:hidden');
  await shot('dark-home-hover');
  await p.evaluate(()=>document.querySelector('#hover').remove());
  await p.waitForFunction(()=>!document.querySelector('kears-desk').shadowRoot.querySelector('[data-act=compact]').hasAttribute('data-occluded'));

  // Screenshot 2 regression: Right '+' shows ONLY Special Follow avatars (no taskbar); Left '≡' has the taskbar.
  const tap=async s=>{const el=await p.evaluateHandle(s=>document.querySelector('kears-desk').shadowRoot.querySelector(s),s);await el.click()};
  await tap('[data-act=compact]');
  await p.waitForFunction(()=>!document.querySelector('kears-desk').shadowRoot.querySelector('.orbitFly').hidden);
  assert.equal(await p.evaluate(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('.orbitFly .orbitTools,.orbitFly .dockBar,.orbitFly [data-act=toolMenu]').length),0,'right + orbit must NOT contain taskbar or extra tools');
  await shot('dark-orbit');
  await tap('[data-act=groupDock]');
  await p.waitForFunction(()=>!document.querySelector('kears-desk').shadowRoot.querySelector('.groupFly').hidden);
  assert.equal(await p.evaluate(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('.groupFly .dockBar .hub,.groupFly .dockBar [data-act=marked],.groupFly .dockBar .bookmarkLink,.groupFly .dockBar [data-act=library],.groupFly .dockBar [data-act=toolMenu]').length),5,'left hamburger flyout must contain the 5-item taskbar');
  await shot('dark-group');
  // Direct member removal button inside hamburger group flyout keeps panel open and removes member immediately.
  assert.equal(await p.evaluate(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('.groupFly .removeMember').length),2,'groupFly must render a remove button per member');
  assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('kears-desk').shadowRoot.querySelector('.groupFly .creators')).maxHeight),'120px','creators list max-height must cap at 3 rows');
  await tap('.groupFly .removeMember');
  await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('.groupFly .removeMember').length===1);
  assert.equal(await p.evaluate(()=>document.querySelector('kears-desk').shadowRoot.querySelector('.groupFly').hidden),false,'removing a member must keep groupFly open');
  // Clicking the active group's count triangle collapses and re-expands the detail section cleanly.
  await tap('.groupFly .tagPair [data-act=selectGroup]');
  await p.waitForFunction(()=>!document.querySelector('kears-desk').shadowRoot.querySelector('.groupFly .creators'));
  await shot('dark-group-collapsed');
  await tap('.groupFly .tagPair [data-act=selectGroup]');
  await p.waitForFunction(()=>!!document.querySelector('kears-desk').shadowRoot.querySelector('.groupFly .creators'));
  await p.keyboard.press('Escape');

  // Screenshot 4 regression: Timeline tweet shows bookmark count next to native icon-only bookmark button.
  await p.evaluate(()=>{
    const art=document.createElement('article');art.dataset.testid='tweet';
    art.innerHTML='<div data-testid="User-Name"><a href="/suxiaole"><span>苏乐</span></a><span>@suxiaole</span><a href="/suxiaole/status/999001"><time datetime="'+new Date(Date.now()-3600000).toISOString()+'">1小时</time></a></div><div data-testid="tweetText">测试书签数量显示</div><div role="group" aria-label="5 回复、2 转帖、7 喜欢、42 书签、523 次观看"><button data-testid="reply">5</button><button data-testid="retweet">2</button><button data-testid="like">7</button><a href="/suxiaole/status/999001/analytics">523</a><button data-testid="bookmark" aria-label="书签"><div style="display:flex;align-items:center"><svg width="18" height="18"></svg></div></button></div>';
    art.querySelector('[data-testid="bookmark"]').onclick=function(){this.dataset.testid=this.dataset.testid==='bookmark'?'removeBookmark':'bookmark'};
    document.querySelector('main').prepend(art);
  });
  await p.waitForSelector('article kears-bm-count');
  assert.equal(await p.$eval('article kears-bm-count',el=>el.textContent),'42','timeline bookmark count must show 42');
  await p.click('article [data-testid="bookmark"]');
  await p.waitForFunction(()=>document.querySelector('article kears-bm-count')?.textContent==='43');
  // Existing mock articles whose bookmark button already renders a native digit must NOT get a duplicate kears-bm-count.
  assert.equal(await p.$$eval('kears-bm-count',a=>a.length),1,'must not duplicate native bookmark counters');

  // X new no-views timeline layout regression: tweet with NO analytics link and NO views in aria-label
  // still renders velocity badge, bookmark count, and restored native-style view count from passive GraphQL fetch.
  await p.evaluate(async()=>{
    document.documentElement.lang='zh-CN';
    const art=document.createElement('article');art.dataset.testid='tweet';art.id='noViewsTweet';
    art.innerHTML='<div class="heads"><div data-testid="User-Name"><a href="/kyxbtc"><span>孔义兴</span></a><span>@KyxBtc</span><a href="/kyxbtc/status/999002"><time datetime="'+new Date(Date.now()-7200000).toISOString()+'">2小时</time></a></div><div data-testid="caret">···</div></div><div data-testid="tweetText">新版隐藏浏览量布局测试</div><div role="group" aria-label="57 回复、53 喜欢" style="display:flex;align-items:center;justify-content:space-between;margin-top:8px"><div style="flex:1"><button data-testid="reply" style="background:none;border:0;color:rgb(113,118,123)">57</button></div><div style="flex:1"><button data-testid="retweet" style="background:none;border:0;color:rgb(113,118,123)">12</button></div><div style="flex:1"><button data-testid="like" style="background:none;border:0;color:rgb(249,24,128)">53</button></div><div style="display:flex;align-items:center;gap:10px"><button data-testid="bookmark" aria-label="书签" style="background:none;border:0;color:rgb(113,118,123)"><div style="display:flex;align-items:center"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4.5C4 3.12 5.119 2 6.5 2h11C18.881 2 20 3.12 20 4.5v18.44l-8-5.71-8 5.71V4.5z"/></svg></div></button></div></div>';
    document.querySelector('main').prepend(art);
    await fetch('/i/api/graphql/demo/HomeTimeline');
  });
  await p.waitForFunction(()=>document.querySelector('#noViewsTweet kears-velocity')?.shadowRoot?.querySelector('button')?.textContent==='🚀 起飞 9.2k/h');
  await p.waitForFunction(()=>document.querySelector('#noViewsTweet kears-bm-count')?.textContent==='27');
  await p.waitForFunction(()=>document.querySelector('#noViewsTweet kears-view-count .kears-view-num')?.textContent==='1.8万');
  const viewCheck=await p.evaluate(()=>{
    const el=document.querySelector('#noViewsTweet kears-view-count');
    const a=el?.querySelector('a');
    const likeSlot=document.querySelector('#noViewsTweet [data-testid="like"]').parentElement;
    return {
      href:a?.getAttribute('href'),
      afterLike:likeSlot.nextElementSibling===el,
      color:getComputedStyle(el).color,
      nativeTweetCount:document.querySelectorAll('article:not(#noViewsTweet) kears-view-count').length
    };
  });
  assert.equal(viewCheck.href,'/kyxbtc/status/999002/analytics','restored view link must point to tweet analytics');
  assert.equal(viewCheck.afterLike,true,'kears-view-count must sit right after like slot');
  assert.equal(viewCheck.color,'rgb(113, 118, 123)','restored view count must inherit neutral metric color even when like is pink');
  assert.equal(viewCheck.nativeTweetCount,0,'tweets with native analytics links must NOT get duplicate kears-view-count');
  await shot('dark-restored-views');

  // Bug #1a: Profile page with a sticky top header containing Subscribe & Follow buttons.
  await p.evaluate(()=>{
    history.pushState({},'','/beichen');window.dispatchEvent(new PopStateEvent('popstate'));
    const main=document.querySelector('main');
    const wrap=document.createElement('div');wrap.id='profileWrap';
    wrap.innerHTML='<div class="stickyTop" id="stickyBar"><div><b>北辰</b></div><div><button class="subBtn" data-testid="subscribeButton">订阅</button> <button class="nativeBtn" data-testid="99-unfollow">正在关注</button></div></div><div class="profileHead" id="realProfile"><div class="line"><button class="nativeBtn" data-testid="userActions">···</button><button class="nativeBtn" data-testid="99-unfollow">正在关注</button><button class="subBtn">订阅</button></div><div data-testid="UserName"><b>北辰</b><span>@beichen</span></div></div>';
    main.prepend(wrap);
  });
  await p.waitForSelector('#realProfile kears-star');
  assert.equal(await p.evaluate(()=>document.querySelectorAll('#stickyBar kears-star').length),0,'kears-star must NEVER inject into sticky top header');
  assert.equal(await p.evaluate(()=>document.querySelectorAll('#realProfile kears-star').length),1,'kears-star must inject into profile header action bar');

  // Bug #1b: Own profile must NOT get +分组 or kears-star.
  await p.evaluate(()=>{
    history.pushState({},'','/demo');window.dispatchEvent(new PopStateEvent('popstate'));
    document.querySelector('#profileWrap').innerHTML='<div class="profileHead" id="myProfile"><div data-testid="UserName"><b>Demo</b><span>@demo</span></div></div>';
  });
  await new Promise(r=>setTimeout(r,200));
  assert.equal(await p.evaluate(()=>document.querySelectorAll('#myProfile kears-action,#myProfile kears-star').length),0,'own profile must not get +分组 or kears-star');

  assert.deepEqual(errors,[]);
  console.log('guard PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e.message);process.exitCode=1});
