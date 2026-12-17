// The page gets no access to the extension's history. Render text nodes only.
const Profiles=(()=>{
 const records=new WeakMap(),seen=new Map(),pending=new Map();
 let owner='',rows={},loaded=false,notify=null,timer=0,ticket=0,active=null,closing=0;
 const portal=document.createElement('kears-profile-tip');
 portal.style.cssText='position:fixed;z-index:2147483646;display:none;max-width:calc(100vw - 20px)';
 const layer=portal.attachShadow({mode:'closed'});
 layer.innerHTML=`<style>
 *{box-sizing:border-box}section{width:min(325px,calc(100vw - 20px));max-height:min(430px,calc(100vh - 24px));overflow:auto;overscroll-behavior:contain;padding:15px 16px;border:1px solid #8090a742;border-radius:16px;background:var(--card,#fff);color:var(--ink,#121b29);box-shadow:0 8px 34px #07183226;font:13px/1.62 -apple-system,BlinkMacSystemFont,sans-serif}
 header{font-weight:700;font-size:15px;margin-bottom:8px}small{font-size:11px;color:var(--sub,#5d6878);display:block;margin-top:10px}
 p{border-top:1px solid #8794a62e;margin:8px 0 0;padding-top:7px}strong{display:block;color:var(--accent,#0057d9);font-size:12px;margin-bottom:2px}
 section.night{--card:#18212b;--ink:#edf2f8;--accent:#86beff;--sub:#adbdce}
 </style><section role="tooltip"></section>`;
 const card=layer.querySelector('section');
 function hide(){clearTimeout(closing);portal.style.display='none';active=null}
 function leave(){clearTimeout(closing);closing=setTimeout(hide,160)}
 portal.addEventListener('mouseenter',()=>clearTimeout(closing));
 portal.addEventListener('mouseleave',leave);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 document.addEventListener('pointerdown',e=>{if(active&&!e.composedPath().includes(active)&&!e.composedPath().includes(portal))hide()},true);
 for(const ev of ['resize','scroll','blur'])window.addEventListener(ev,e=>{if(active&&e.target!==portal)hide()},true);
 function show(host,index){
   const {tags,dark,number}=records.get(host);
   clearTimeout(closing);active=host;records.get(host).index=index;
   if(!portal.isConnected)document.documentElement.append(portal);
   card.classList.toggle('night',dark);card.replaceChildren();
   const add=(tag,s)=>{const node=document.createElement(tag);node.textContent=s;card.append(node);return node};
   add('header',index<0?'博主画像 · 全部依据':'为什么显示「'+tags[index].name+'」？');
   if(index<0)for(const t of tags){const p=add('p',t.reason);const title=document.createElement('strong');title.textContent=t.name;p.prepend(title)}
   else add('div',tags[index].reason);
   add('small','本机近 30 天观察 · '+number+' 条去重样本 · 非 𝕏 官方结论');
   portal.style.display='block';card.scrollTop=0;
   const box=host.getBoundingClientRect();
   portal.style.left=Math.max(10,Math.min(innerWidth-portal.offsetWidth-10,box.left))+'px';
   portal.style.top=(box.bottom+portal.offsetHeight+16<=innerHeight?box.bottom+6:Math.max(10,box.top-portal.offsetHeight-6))+'px';
 }
 const style=new CSSStyleSheet();
 style.replaceSync(`
 :host{display:block;position:relative;z-index:2;max-width:100%;min-width:0;margin:3px 0 4px}
 div{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
 button{border:0;cursor:pointer;border-radius:5px;padding:2px 6px;font:560 11.5px/16px -apple-system,BlinkMacSystemFont,sans-serif;white-space:nowrap;color:var(--c);background:var(--b)}
 button:hover,button:focus-visible{outline:1.5px solid currentColor;outline-offset:1px}
 .gray{--c:#41556c;--b:#edf2f7}.blue{--c:#064cc9;--b:#e6f0ff}.rose{--c:#a51d54;--b:#ffe8f1}.green{--c:#05634e;--b:#daf6ec}.gold{--c:#844500;--b:#ffefca}
 .night .gray{--c:#c4d1e0;--b:#273445}.night .blue{--c:#99c6ff;--b:#172f54}.night .rose{--c:#ffafd1;--b:#482037}.night .green{--c:#78e6c0;--b:#10382f}.night .gold{--c:#ffda83;--b:#432f12}
 @media(max-width:500px){button{font-size:11px;padding:1px 4px}}
 `);
 // A row can enter the viewport without a React mutation.
 const entering=new IntersectionObserver(entries=>{
   if(owner&&entries.some(x=>x.isIntersecting))notify();
 });
 function remove(a){
   for(const h of a.querySelectorAll('kears-profile'))if(h.closest(Site.postSelector)===a){if(active===h)hide();entering.unobserve(h);h.remove()}
 }
 function reset(){hide();entering.disconnect();document.querySelectorAll('kears-profile').forEach(h=>h.remove())}
 function begin(me,on,schedule){
   if(active&&!active.isConnected)hide();
   const next=on?me:'';
   if(owner===next)return;
   reset();clearTimeout(timer);pending.clear();seen.clear();owner=next;notify=schedule;rows={};loaded=false;
   const n=++ticket;
   if(owner){
     const key='profiles:'+owner;
     chrome.storage.local.get(key).then(data=>{if(ticket===n){rows=data[key]||{};loaded=true;schedule()}}).catch(()=>{});
   }
 }
 chrome.storage.onChanged.addListener((changes,area)=>{
   const change=changes['profiles:'+owner];
   if(area==='local'&&owner&&change){rows=change.newValue||{};loaded=true;notify()}
 });
 function collect(x,net){
   const item=ProfileRules.sample(x,net),signature=JSON.stringify(item);
   if(seen.get(x.id)===signature)return;
   seen.set(x.id,signature);if(seen.size>2000)seen.delete(seen.keys().next().value);
   pending.set(x.id,item);
   if(!timer)timer=setTimeout(async()=>{
     timer=0;const items=[...pending.values()],who=owner;pending.clear();
     try{
       const result=await chrome.runtime.sendMessage({channel:'pick-profiles',owner:who,items});
       if(!result?.ok)throw Error();
     }catch{if(owner===who)for(const p of items)seen.delete(p.id)}
   },350);
 }
 async function clear(me){
   const r=await chrome.runtime.sendMessage({channel:'pick-profiles',owner:me,clear:true});
   if(!r?.ok)throw Error('清除失败，请刷新后重试');
 }
 function draw(a,x,net,me,state){
   const u=net?.author;
   if(!loaded||owner!==me||!u||u.user!==x.user||u.user===me||a.parentElement?.closest(Site.postSelector))return remove(a);
   const own=sel=>[...a.querySelectorAll(sel)].find(el=>el.closest(Site.postSelector)===a);
   const name=own('[data-testid="User-Name"]');
   if(!name)return remove(a);
   const bounds=name.getBoundingClientRect();
   if(!document.hidden&&!a.hasAttribute('data-kd-filtered')&&bounds.height>0&&bounds.bottom>0&&bounds.top<innerHeight)collect(x,net);
   const r=rows[u.uid],tags=ProfileRules.tags(u,r,state.threshold);
   if(!tags.length)return remove(a);
   let anchor=name;
   const caret=own('[data-testid="caret"]');
   if(caret){
     while(anchor.parentElement&&anchor.parentElement!==a&&!anchor.contains(caret))anchor=anchor.parentElement;
     if(!anchor.contains(caret)||anchor.contains(own('[data-testid="tweetText"]')))anchor=name;
   }
   if(anchor.parentElement===a&&getComputedStyle(a).display==='flex')anchor=name;
   let host=own('kears-profile');
   if(!host||!records.has(host)){
     host?.remove();host=document.createElement('kears-profile');
     const root=host.attachShadow({mode:'closed'});root.adoptedStyleSheets=[style];
     const line=document.createElement('div');root.append(line);
     records.set(host,{line});host.addEventListener('mouseleave',leave);
     host.addEventListener('click',e=>{e.stopPropagation();e.preventDefault()});
   }
   if(host.previousElementSibling!==anchor){anchor.after(host);entering.observe(host)}
   const rec=records.get(host),dark=Number(getComputedStyle(name).color.match(/\d+/)?.[0])>150;
   const number=r?.posts?.filter(p=>Date.now()-p.at<30*86400000).length||0;
   const signature=JSON.stringify([x.id,tags,dark,number]);
   if(rec.signature===signature)return;
   const reopen=active===host&&rec.id===x.id?rec.index:null;
   if(active===host)hide();
   Object.assign(rec,{tags,dark,number,signature,id:x.id});
   rec.line.className=dark?'night':'';rec.line.replaceChildren();
   const button=(key,color,index)=>{
     const b=document.createElement('button');b.type='button';b.className=color;b.textContent=key;
     b.setAttribute('aria-label',index<0?'全部画像依据':key+'，'+tags[index].reason);
     b.addEventListener('mouseenter',()=>show(host,index));b.addEventListener('focus',()=>show(host,index));
     b.addEventListener('click',()=>show(host,index));b.addEventListener('blur',leave);rec.line.append(b);
   };
   tags.slice(0,4).forEach((t,j)=>button(t.name,t.color,j));
   if(tags.length>4)button('+'+(tags.length-4),'gray',-1);
   if(reopen!=null&&reopen<tags.length)show(host,reopen);
 }
 return {begin,draw,remove,clear,reset};
})();
