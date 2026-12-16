const assert=require('node:assert/strict'),launch=require('./chrome.cjs'),path=require('node:path'),shell=require('./shortcuts.cjs');
const names=['linji','weekend','beichen','hongdou','starfield','island','shiguang','lemon','paperboat','dawn','xueye','qingmu','east','berry','sunday','rock','summer','wave','sunny','mount','koala','sense','toki','wabi','morning'];
const face=i=>'https://pbs.twimg.com/profile_images/'+i+'/avatar.png';
function artwork(i){
  const colors=['f9c573','275358','b2d3ff','ea7756','182336','90bfa9','bbacd7','fae691','758baa','f39666','2c5369','a3ccb3','eee1c1','ae596b','c7daf4','344459','ffe085','68babb','fec290','8ab2c2','77958f','f0917e','576ba2','e8c888','95b370'];
  const shapes=[
  '<circle cx="43" cy="20" r="11" fill="#fff5cf"/><path d="M0 47L21 22L45 49L64 27V64H0" fill="#a8552f"/><path d="M0 54L17 44L32 48L54 35L64 43V64H0" fill="#693626"/>',
  '<circle cx="31" cy="32" r="22" fill="#fbedd6"/><path d="M21 20L45 23L33 46L21 36Z" fill="#d99c4e"/><path d="M21 20L45 23L24 29Z" fill="white"/>',
  '<ellipse cx="32" cy="51" rx="21" ry="18" fill="#3f4f80"/><circle cx="32" cy="28" r="14" fill="#f7c69d"/><path d="M18 32Q10 5 36 11Q53 12 47 30L37 20L27 24L30 20Z" fill="#242235"/><g fill="none" stroke="#34303f" stroke-width="2"><circle cx="26" cy="28" r="5"/><circle cx="39" cy="28" r="5"/><path d="M31 28h3"/></g>',
  '<g fill="#fff1cc">'+Array.from({length:7},(_,n)=>'<ellipse cx="32" cy="19" rx="7" ry="11" transform="rotate('+n*360/7+' 32 32)"/>').join('')+'</g><circle cx="32" cy="32" r="7" fill="#362923"/>',
  '<circle cx="32" cy="31" r="15" fill="#ffdd94"/><ellipse cx="32" cy="32" rx="25" ry="6" fill="none" stroke="#fcf5e2" stroke-width="2" transform="rotate(-30 32 32)"/><circle cx="18" cy="12" r="2" fill="white"/>',
  '<path d="M32 7 57 48H9Z" fill="#fdf5d7"/><path d="M30 26L52 54H5Z" fill="#277369"/><path d="M32 7 44 27L35 21L26 25Z" fill="#fff"/>',
  '<path d="M12 17L24 22Q31 20 40 22L53 16V38Q52 53 32 53T12 38Z" fill="#f7eee0"/><g fill="#343446"><circle cx="24" cy="33" r="3"/><circle cx="40" cy="33" r="3"/><path d="M28 39h8l-4 4Z"/></g>',
  '<ellipse transform="rotate(35 32 34)" cx="32" cy="34" rx="14" ry="20" fill="#f6a62d"/><path d="M40 18Q23 21 23 8Q36 7 40 18Z" fill="#376840"/>'];
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" fill="#'+colors[i]+'"/>'+shapes[i%8]+'</svg>';
}
function scene(){
 return shell().replace('<main>',`<style>
 #hover{position:fixed;z-index:100;left:360px;top:151px;box-shadow:0 6px 26px #1013182b;border:1px solid #e7e9eb;background:white;border-radius:20px;padding:18px;width:316px;color:#101318}
 #hover h3{margin:9px 0 0;font-size:18px}#hover a{color:inherit;text-decoration:none}
 #hover p{font-size:14px;margin:10px 0}#hover small{color:#677782;font-size:14px}
 #hover .line, #profile .line {display:flex;align-items:center}.line img{display:block;width:58px;height:58px;border-radius:50%}.line .spacer{flex:1}button.follow{border:0;border-radius:40px;background:#101214;color:#fff;font-weight:600;font-size:14px;padding:8px 19px}
 #hover [data-testid=UserName]{line-height:1.3}#hover .counts{justify-content:start;gap:14px;margin:10px 0 6px}#hover b{color:#101214}
 </style><main>`);
}
(async()=>{
 const {browser,id}=await launch();
 try{
  const p=await browser.newPage();p.setDefaultTimeout(4000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.setViewport({width:978,height:746,deviceScaleFactor:1.5});
  await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:'light'},{name:'prefers-reduced-motion',value:'reduce'}]);
  await p.setRequestInterception(true);p.on('request',r=>{
    const i=r.url().match(/profile_images\/(\d+)\//)?.[1];
    if(i!=null)return r.respond({status:200,contentType:'image/svg+xml',body:artwork(+i)});
    return r.isNavigationRequest()?r.respond({status:200,contentType:'text/html;charset=utf-8',body:scene()}):r.abort()
  });
  await p.goto('https://x.com/home');await p.waitForSelector('kears-tools');
  const click=async s=>{const el=await p.evaluateHandle(s=>document.querySelector('kears-desk').shadowRoot.querySelector(s),s);await el.click()};
  const shot=async name=>{await p.mouse.move(958,56);if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')})};
  const plus='[data-act=compact]';
  await click(plus);await click('.suggest');await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelector('.favorite[data-user=linji]'));
  await p.keyboard.press('Escape');
  await p.evaluate(src=>{
    window.nativeClicks=0;
    document.querySelector('.face').addEventListener('mouseenter',()=>{
      const c=document.createElement('div');c.id='hover';c.dataset.testid='HoverCard';
      c.innerHTML='<div class="line"><a href="/beichen" data-testid="UserAvatar-Container-beichen"><img src="'+src+'"></a><span class="spacer"></span><button data-testid="123-follow" class="follow">关注</button></div><div data-testid="UserName"><h3>北辰</h3><small>@beichen</small></div><p>写作与设计。分享日常观察、阅读笔记和独立创作的经验。</p><div class="counts"><span><b>162</b> 正在关注</span><a href="/beichen/followers"><b>2,380</b> 关注者</a></div>';
      c.querySelector('button').onclick=()=>window.nativeClicks++;document.body.append(c);
    },{once:true});
  },face(2));
  await p.hover('.face');await p.waitForSelector('#hover kears-star');
  const star=async(s,value)=>{
    const h=await p.evaluateHandle(s=>document.querySelector(s+' kears-star').shadowRoot.querySelector('button'),s);
    await h.click();
    await p.waitForFunction((s,v)=>document.querySelector(s+' kears-star')?.shadowRoot.querySelector('button').ariaPressed===String(v),{},s,value)
  };
  assert.equal(await p.evaluate(()=>document.querySelectorAll('#hover kears-star').length),1);
  await star('#hover',true);assert.equal(await p.evaluate(()=>window.nativeClicks),0);
  await p.waitForFunction(()=>document.querySelectorAll('article')[2].querySelector('[data-tool=favorite]').shadowRoot.querySelector('button').ariaPressed==='true');
  await p.evaluate(()=>{document.querySelector('kears-desk').shadowRoot.querySelector('#toast').textContent=''});
  await shot('hover-star');await star('#hover',false);
  await p.evaluate(()=>{
    const a=document.querySelector('#hover .line a');
    a.dataset.testid='UserAvatar-Container-weekend';a.href='/weekend';a.querySelector('img').src='https://pbs.twimg.com/profile_images/1/avatar.png';
    document.querySelector('#hover small').textContent='@weekend';
  });
  await p.waitForSelector('#hover kears-star[data-user="weekend"]');await star('#hover',true);
  assert.equal(await p.evaluate(()=>document.querySelectorAll('#hover kears-star').length),1);
  await p.evaluate(()=>{
    document.querySelector('#hover').remove();
    history.pushState({},'', '/beichen');window.dispatchEvent(new PopStateEvent('popstate'));
    const h=document.createElement('div');h.id='profile';h.dataset.testid='primaryColumn';h.innerHTML='<div class="line"><a href="/beichen/photo" data-testid="UserAvatar-Container-beichen"><img src="https://pbs.twimg.com/profile_images/2/avatar.png"></a><span class="spacer"></span><button data-testid="userActions">···</button><button class="follow" data-testid="123-follow">关注</button></div><div data-testid="UserName"><b>北辰</b><span>@beichen</span></div>';document.querySelector('main').prepend(h);
    h.querySelectorAll('button').forEach(n=>n.onclick=()=>window.nativeClicks++);
  });
  await p.waitForSelector('#profile kears-star');await star('#profile',true);assert.equal(await p.evaluate(()=>window.nativeClicks),0);
  const store=await browser.newPage();await store.goto('chrome-extension://'+id+'/popup.html');
  const st=await store.evaluate(async()=>(await chrome.storage.local.get('desk:demo'))['desk:demo']);
  assert.deepEqual(st.stars,['linji','weekend','beichen']);assert.equal(st.starFaces.weekend,face(1));assert.equal(st.starFaces.beichen,face(2));
  const set=async n=>{await store.bringToFront();await store.evaluate(async(state,users,urls)=>chrome.storage.local.set({'desk:demo':{...state,stars:users,starFaces:urls}}),st,names.slice(0,n),Object.fromEntries(names.slice(0,n).map((u,i)=>[u,face(i)])));await p.bringToFront()};
  await p.bringToFront();await p.goto('https://x.com/home');await p.waitForSelector('kears-tools');
  await set(8);await p.waitForFunction(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('.favorite').length===8);await click(plus);
  const check=async n=>{
    await p.waitForFunction(n=>{const a=[...document.querySelector('kears-desk').shadowRoot.querySelectorAll('.favorite img')];return a.length===n&&a.every(i=>i.naturalWidth)}, {},n);
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    const data=await p.evaluate(()=>{
      const r=document.querySelector('kears-desk').shadowRoot;
      const els=Array.from(r.querySelectorAll('.favorite'));
      return els.map(a=>{const b=a.getBoundingClientRect(),i=a.querySelector('img').getBoundingClientRect();return [a.dataset.ring,b.x,b.y,b.width,b.height,i.width,i.height,r.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('a')===a]});
    });assert.equal(new Set(data.map(d=>d[0])).size,n>10?2:1);
    for(const [j,[ring,x,y,w,h,iw,ih,hit]] of data.entries()){
      assert(hit&&iw>30&&Math.abs(iw-ih)<1&&x>=0&&y>=0&&x+w<=p.viewport().width&&y+h<=p.viewport().height,'unreachable '+JSON.stringify(data[j]));
      for(const [,a,b] of data.slice(j+1))assert(Math.hypot(x-a,y-b)>w-.5,'overlap');
    }
  };
  await check(8);await shot('orbit-one');
  await p.keyboard.press('Escape');
  await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
  await click(plus);
  const starts=await p.evaluate(async()=>{
    const root=document.querySelector('kears-desk').shadowRoot;
    const b=root.querySelector('[data-act=compact]').getBoundingClientRect();
    const avatars=Array.from(root.querySelectorAll('.favorite'));
    const motion=avatars.map(a=>a.getAnimations().find(m=>m.animationName==='fan-out'));
    if(motion.some(m=>!m))return false;
    for(const m of motion){m.pause();m.currentTime=0}
    const centered=avatars.every(a=>{
      const r=a.getBoundingClientRect();
      return Math.hypot(r.x+r.width/2-b.x-b.width/2,r.y+r.height/2-b.y-b.height/2)<1;
    });
    for(const m of motion)m.play();
    await Promise.all(motion.map(m=>m.finished));
    return centered;
  });
  assert(starts,'avatars did not animate from the actual plus');await check(8);
  await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await set(10);await check(10);await set(11);await check(11);
  await set(17);await check(17);await shot('orbit-two');
  await set(25);await check(25);
  await p.setViewport({width:390,height:744});await check(25);
  await p.keyboard.press('Escape');await p.setViewport({width:978,height:746});await click(plus);await check(25);
  await click('[data-act=groupDock]');await click('.hub');assert.equal(await p.evaluate(()=>document.querySelector('kears-desk').shadowRoot.querySelectorAll('form[data-form=star],input[placeholder="@账号"]').length),0);
  await click('.close');await click(plus);await click('.favorite[data-user=beichen]');
  await p.waitForFunction(()=>location.pathname==='/beichen');assert.deepEqual(errors,[]);console.log('rings PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message,e.stack.slice(-410));process.exitCode=1})
