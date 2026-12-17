const assert=require('node:assert/strict'),launch=require('./chrome.cjs'),fixture=require('./monitor.cjs'),path=require('node:path');
(async()=>{
 const {browser,id}=await launch();
 try{
 const p=await browser.newPage(),store=await browser.newPage();
 await store.goto('chrome-extension://'+id+'/popup.html');
 await p.bringToFront();p.setDefaultTimeout(5200);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.setViewport({width:738,height:900,deviceScaleFactor:2});
 await p.setRequestInterception(true);
 const data=['demo_001','demo_002','demo_003'].map((user,i)=>({tweet_results:{result:{
   rest_id:String(123440+i),views:{count:String([5200,5200,24000][i])},
   legacy:{favorite_count:[248,210,862][i],retweet_count:[3,36,188][i],reply_count:[6,21,62][i],quote_count:5,is_quote_status:false},
   core:{user_results:{result:{rest_id:String(871+i),core:{screen_name:user},legacy:{
     followers_count:[2538,16000,760][i],friends_count:[2400,345,123][i],description:['AI 编程','视觉设计','独立开发'][i],
     followed_by:i===2,following:i===2}}}}}}}));
 const home=()=>fixture().replaceAll('linji','demo_001').replaceAll('weekend','demo_002').replaceAll('beichen','demo_003').replace('48 likes','248 likes').replace('>48</span>','>248</span>').replace('0.6.0','0.7.7').replace('620 views','5,200 views').replace('>620</a>','>5,200</a>').replace('林霁','示例博主甲').replace('周末实验室','示例博主乙').replace('北辰','示例博主丙');
 p.on('request',r=>r.url().includes('/i/api/graphql/')?r.respond({status:200,contentType:'application/json',body:JSON.stringify({data})}):r.isNavigationRequest()?r.respond({status:200,contentType:'text/html; charset=utf-8',body:home()}):r.abort());
 await p.goto('https://x.com/home');
 const fetchData=()=>p.evaluate(async()=>{await (await fetch('/i/api/graphql/mock/HomeTimeline')).json()});
 await fetchData();
 await p.waitForFunction(()=>document.querySelectorAll('kears-profile').length===3);
 await new Promise(r=>setTimeout(r,700));console.log('hosts ready');
 await fetchData();await new Promise(r=>setTimeout(r,600));
 const read=()=>store.evaluate(async()=> (await chrome.storage.local.get('profiles:demo'))['profiles:demo']);
 const saved=await read();assert.equal(saved['871'].posts.length,1);
 assert(!JSON.stringify(saved).includes('demo_001'));
 const box=await (await p.$('kears-profile')).boundingBox();
 await p.mouse.move(box.x+158,box.y+9);
 await p.waitForSelector('kears-profile-tip',{visible:true});
 const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png'),captureBeyondViewport:false,clip:{x:34,y:8,width:652,height:750}})};
 await new Promise(r=>setTimeout(r,350));
 assert(await p.evaluate(()=>document.querySelector('kears-profile-tip').offsetHeight>70));

 if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'卡片.png')});
 await shot('悬停依据');
 await p.mouse.move(box.x+212,box.y+9);
 await new Promise(r=>setTimeout(r,300));
 await shot('互动率');
 await p.keyboard.press('Escape');await p.waitForSelector('kears-profile-tip',{hidden:true});
 await p.mouse.move(4,4);await shot('博主画像');
 await p.setViewport({width:375,height:780});
 assert(await p.evaluate(()=>[...document.querySelectorAll('kears-profile')].every(h=>h.getBoundingClientRect().right<=innerWidth)));
 await p.evaluate(()=>{document.body.style.backgroundColor='black';document.querySelector('main').style.cssText='background:black;color:white';document.querySelector('header b').textContent='模拟夜间页面'});
 await new Promise(r=>setTimeout(r,250));
 if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'窄屏.png')});
 const edit=value=>store.evaluate(value=>chrome.runtime.sendMessage({channel:'desk-edit',owner:'demo',op:{kind:'option',key:'profiles',value}}),value);
 await edit(false);await p.waitForFunction(()=>!document.querySelector('kears-profile'));
 await edit(true);await p.waitForSelector('kears-profile');
 await p.evaluate(()=>document.querySelector('[data-testid=SideNav_AccountSwitcher_Button]').textContent='@other');
 await p.waitForFunction(()=>!document.querySelector('kears-profile'));
 assert.equal(await store.evaluate(async()=>!!(await chrome.storage.local.get('profiles:other'))['profiles:other']),false);
 await edit(false);
 const cleared=await store.evaluate(()=>chrome.runtime.sendMessage({channel:'pick-profiles',owner:'demo',clear:true}));
 assert(cleared.ok);assert.equal(await read(),undefined);assert.deepEqual(errors,[]);
 console.log('profile UI PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
