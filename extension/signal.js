// One isolated control per rendered article. Never put labels in X's own tweet text or metrics.
const Signals=(()=>{
  const slots=new WeakMap();
  const chips=new CSSStyleSheet();
  chips.replaceSync(PickSkins.css);
  function styleClassic(el,id,article){
    const tier=Number(el.dataset.tier);
    const flat=document.documentElement.dataset.xvmBadgeStyle==='inline-classic';
    const html=id==='original'?'':PickSkins.render(id,tier,el.dataset.velocity,flat);
    let mount=el.querySelector('kears-skin');
    if(!html){
      mount?.remove();
      if(el.hasAttribute('data-pick-skin'))el.removeAttribute('data-pick-skin');
      return;
    }
    if(!mount?.shadowRoot){
      mount=document.createElement('kears-skin');
      mount.attachShadow({mode:'open'}).adoptedStyleSheets=[chips];el.append(mount);
    }
    if(!el.hasAttribute('data-pick-skin'))el.setAttribute('data-pick-skin','');
    mount.toggleAttribute('data-dark',parseInt(getComputedStyle(article).color.match(/\d+/)?.[0],10)>150);
    if(slots.get(mount)!==html){mount.shadowRoot.innerHTML=html;slots.set(mount,html)}
  }
  const root=document.createElement('kears-ticker');
  root.style.cssText='position:fixed;display:none;pointer-events:none;z-index:2147483647;left:0;top:0';
  const layer=root.attachShadow({mode:'closed'});
  layer.innerHTML='<style>div{font:12.5px/1.75 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;font-variant-numeric:tabular-nums;max-width:calc(100vw - 22px);padding:11px 15px;border-radius:16px;border:1px solid rgba(255,255,255,.12);box-shadow:0 12px 36px rgba(0,0,0,.42);background:rgba(15,17,22,.94);backdrop-filter:blur(16px);color:#f3f1ec;white-space:pre-wrap}</style><div></div>';
  const tip=layer.querySelector('div');
  let active=null;
  function hide(){root.style.display='none';active=null}
  function show(b){
    const data=slots.get(b);if(!data)return;
    if(!root.isConnected)document.documentElement.append(root);
    active=b;tip.textContent=data.description;root.style.display='block';
    const rect=b.getBoundingClientRect();
    root.style.left=Math.max(8,Math.min(innerWidth-root.offsetWidth-8,rect.right-root.offsetWidth))+'px';
    root.style.top=(innerHeight-rect.bottom>=root.offsetHeight+14?rect.bottom+6:Math.max(6,rect.top-root.offsetHeight-6))+'px';
  }
  for(const name of ['scroll','resize','blur'])window.addEventListener(name,hide,true);
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape')hide()});
  function remove(el){if(active===el)hide();el?.remove()}
  function draw(article,x,cfg,open){
    const owned=sel=>Array.from(article.querySelectorAll(sel)).find(el=>el.closest('article[data-testid="tweet"]')===article);
    let host=owned('kears-velocity');
    const xvm=owned('.xvm-badge');
    const skin=PickSkins.normalize(cfg.skin);
    if(xvm)styleClassic(xvm,skin,article);
    const xvmVisible=!!xvm&&getComputedStyle(xvm).display!=='none';
    if(!x||!cfg.show||x.velocity===null||xvmVisible){remove(host);return}
    const user=owned('[data-testid="User-Name"]'),more=owned('[data-testid="caret"]');
    if(!user){remove(host);return}
    let parent=user,anchor=null;
    if(more){
      let n=more;
      while(n.parentElement&&n.parentElement!==article&&!n.parentElement.contains(user))n=n.parentElement;
      if(n.parentElement&&n.parentElement!==article&&n.parentElement.contains(user)){parent=n.parentElement;anchor=n}
    }
    if(!host||!slots.has(host)){
      remove(host);host=document.createElement('kears-velocity');
      host.style.cssText='display:inline-flex;vertical-align:middle;align-self:center;margin-inline-start:auto;flex:0 0 auto;padding:0 4px;position:relative;z-index:2';
      const inner=host.attachShadow({mode:'open'});
      inner.innerHTML=`<style>button{appearance:none;cursor:pointer;display:inline-flex;align-items:center;white-space:nowrap;border:1px solid rgba(22,163,74,.16);border-radius:9999px;padding:2px 8px;line-height:16px;font:620 11.5px/16px -apple-system,BlinkMacSystemFont,"SF Pro Text",sans-serif;font-variant-numeric:tabular-nums;background:rgba(22,163,74,.11);color:#116b36;transition:filter .15s,transform .14s,background .15s}button[data-level="1"]{color:#ae4a05;background:rgba(234,120,24,.13);border-color:rgba(234,120,24,.20)}button[data-level="2"]{color:#b8202c;background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.20)}button.flat{background:transparent;border-color:transparent;font-weight:560;padding:2px 4px}button:hover{filter:brightness(.96) saturate(1.15)}button:active{transform:scale(.95)}button:focus-visible{outline:2px solid #c59741;outline-offset:2px}button.dark{color:#86efac;background:rgba(74,222,128,.13);border-color:rgba(74,222,128,.18)}button.dark[data-level="1"]{color:#fdba74;background:rgba(251,146,60,.14);border-color:rgba(251,146,60,.22)}button.dark[data-level="2"]{color:#fca5a5;background:rgba(248,113,113,.14);border-color:rgba(248,113,113,.22)}button.flat.dark{background:transparent;border-color:transparent}@media(max-width:540px){button{font-size:11px;padding:2px 6px}}button[data-tier]:not(.flat){font-weight:700;letter-spacing:.1px}
button[data-tier="1"]:not(.flat){background:#0057ff;color:white;border-color:transparent}
button[data-tier="2"]:not(.flat){background:linear-gradient(115deg,#bf3000,#c71342);color:white;border-color:transparent}
button[data-tier="3"]:not(.flat){background:linear-gradient(110deg,#30228e,#7324cd);color:white;border-color:transparent}
button[data-tier="4"]:not(.flat){background:linear-gradient(115deg,#003dc2,#6020c9 53%,#bd005b);color:white;border-color:transparent;box-shadow:0 0 0 2px #8168ff38,0 2px 10px #0057ff4d}
@media(max-width:520px){button[data-tier]{font-size:10px;padding:1px 3px}}
@media(prefers-reduced-motion:reduce){button{transition:none}}
button[data-custom][data-tier]{padding:1px 0!important;background:none!important;border:0!important;box-shadow:none!important}</style><button type="button"></button>`;
      inner.adoptedStyleSheets=[chips];
      const b=inner.querySelector('button');
      slots.set(host,{b});
      b.addEventListener('focus',()=>show(host));b.addEventListener('blur',hide);
      b.addEventListener('mouseenter',()=>show(host));b.addEventListener('mouseleave',hide);
      host.addEventListener('click',ev=>{ev.stopPropagation();ev.preventDefault();hide();open(slots.get(host).item.id)},true);
    }
    if(host.parentElement!==parent||anchor&&host.nextElementSibling!==anchor)parent.insertBefore(host,anchor);
    const data=slots.get(host),b=data.b;
    if(active===host&&data.item?.id!==x.id)hide();
    data.item=x;
    const label=Pulse.badge(x);
    const custom=skin!=='original';
    const html=custom?PickSkins.render(skin,x.tier,Pulse.fmt(x.velocity),cfg.inline):'';
    if(custom&&data.html!==html)b.innerHTML=html;
    if(!custom&&(data.html||b.textContent!==label))b.textContent=label;
    data.html=html;
    b.toggleAttribute('data-custom',custom);
    b.dataset.tier=x.tier;b.dataset.level=x.stage;b.classList.toggle('flat',cfg.inline);
    if(!data.color||data.background!==document.body.style.backgroundColor){
      data.background=document.body.style.backgroundColor;
      data.color=getComputedStyle(user).color;
    }
    b.classList.toggle('dark',Number(data.color.match(/\d+/)?.[0])>150);
    data.description=Pulse.describe(x);
    if(custom)data.description=data.description.replace(label,PickSkins.title(skin,x.tier)+' '+Pulse.fmt(x.velocity)+'/h');
    b.setAttribute('aria-label',data.description+'，点击打开流速榜');
    if(active===host)show(host);
  }
  return {draw,hide};
})();
