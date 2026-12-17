const assert=require('node:assert/strict');
const launch=require('./chrome.cjs');
const fixture=require('./monitor.cjs');
(async()=>{
 const {browser}=await launch();
 try{
 const p=await browser.newPage();p.setDefaultTimeout(4800);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.setViewport({width:1100,height:880,deviceScaleFactor:1.5});
 await p.setRequestInterception(true);
 p.on('request',r=>r.isNavigationRequest()?r.respond({status:200,contentType:'text/html;charset=utf-8',body:fixture().replace('24,000','153,000')}):r.abort());
 await p.goto('https://x.com/home');
 const ready=()=>p.waitForFunction(()=>document.querySelectorAll('kears-velocity').length===3);
 await ready();
 const click=s=>p.evaluate(s=>document.querySelector('kears-desk').shadowRoot.querySelector(s).click(),s);
 for(const s of ['[data-act=groupDock]','[data-act=toolMenu]','[data-act=page][data-val=settings]'])await click(s);
 const list=await p.evaluate(()=>{const el=document.querySelector('kears-desk').shadowRoot.querySelector('.kp-list');el.scrollIntoView({block:'center'});return [...el.querySelectorAll('input')].map(x=>x.value)});
 assert.equal(list.length,8);
 const select=async id=>{
  await p.evaluate(id=>{const f=document.querySelector('kears-desk').shadowRoot.querySelector('[data-form=pulse]');f.querySelector('[value="'+id+'"]').click();if(f.querySelectorAll('.kp-samples .'+id).length!==5)throw Error('preview mismatch');f.requestSubmit()},id);
  await p.waitForFunction(id=>[...document.querySelectorAll('kears-velocity')].every(el=>id==='original'?!el.shadowRoot.querySelector('.kp-chip'):el.shadowRoot.querySelector('.kp-chip.'+id)),{},id);
 };
 for(const id of [...list.slice(1),'original','mini'])await select(id);
 if(process.env.SHOTS){
  const form=await p.evaluateHandle(()=>document.querySelector('kears-desk').shadowRoot.querySelector('[data-form=pulse]'));
  await form.evaluate(el=>el.scrollIntoView({block:'center'}));
  await new Promise(r=>setTimeout(r,500));
  await form.screenshot({path:process.env.SHOTS+'/picker.png'});
 }
 await p.reload();await ready();
 await p.waitForFunction(()=>document.querySelector('kears-velocity').shadowRoot.querySelector('.mini'));
 await p.evaluate(()=>{const el=document.createElement('span');el.className='xvm-badge';el.dataset.tier='4';el.dataset.velocity='123k';document.querySelector('article').append(el)});
 await p.waitForFunction(()=>document.querySelector('.xvm-badge kears-skin')?.shadowRoot?.querySelector('.mini.t4'));
 assert.equal(await p.evaluate(()=>document.querySelectorAll('kears-velocity').length),2);
 assert.deepEqual(errors,[]);console.log('8 templates, restore, persistence, classic PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
