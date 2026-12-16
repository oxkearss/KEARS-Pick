// In-page controls on X. Only use currently rendered rows. No background requests.
const Stream=(()=>{
  const {one,all}=Site;
  let bar,filter='all',pending=new WeakMap(),seen,counts,colors,owner,refresh,active,following,enabled;
  const css=`
    :host{display:block;box-sizing:border-box;min-width:0;font:13.5px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;color:inherit;border-bottom:1px solid color-mix(in srgb,currentColor 10%,transparent);-webkit-font-smoothing:antialiased}
    section{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 10px;padding:10px 16px}
    div{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
    button,select{min-width:0;max-width:100%;font:inherit;font-size:13px;font-weight:580;color:inherit;border:1px solid color-mix(in srgb,currentColor 13%,transparent);border-radius:9999px;padding:5px 12px;background:color-mix(in srgb,currentColor 4%,transparent);cursor:pointer;transition:background .14s ease,border-color .14s ease,color .14s ease,transform .12s ease}
    option{background:Canvas;color:CanvasText}
    button:hover,select:hover{background:color-mix(in srgb,var(--accent) 14%,transparent);border-color:color-mix(in srgb,var(--accent) 45%,transparent)}
    button:active{transform:scale(.97)}
    button[aria-pressed=true],select{color:var(--ink);background:var(--accent);border-color:transparent;font-weight:640;box-shadow:inset 0 1px 0 rgba(255,255,255,.24)}
    button:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    small{display:block;font-size:11.5px;opacity:.58;line-height:1.4}
    b{font-size:11.5px;margin-left:5px;font-variant-numeric:tabular-nums;opacity:.82}
    span{font-size:12.5px;opacity:.72;padding-inline:4px}
    .streamRow{width:100%}
    .streamRow span{margin-right:auto}
    @media(max-width:640px){section{padding:8px 10px;gap:5px}div{gap:4px}button,select{padding:6px 10px;font-size:12.5px}}
    @media(pointer:coarse){button,select{min-height:38px}}
  `;
  function reset(){
    bar?.remove();bar=null;filter='all';pending=new WeakMap();
    clean(new Set());
  }
  function clean(keep){
    for(const el of all('[data-pick-omit],[data-pick-feedback],kears-relation')){
      if(keep.has(el))continue;
      if(el.localName==='kears-relation'){el.remove();continue}
      el.removeAttribute('data-pick-omit');el.removeAttribute('data-pick-feedback');
      el.style.removeProperty('--pick-bg');el.style.removeProperty('--pick-ink');
    }
  }
  function begin(me,state,schedule){
    owner=me;refresh=schedule;seen=new Set();counts={all:0,no:0,yes:0,unknown:0};
    colors=Flow.colors(state.palette);enabled=state.badges;
    following=location.pathname.toLowerCase().replace(/\/$/,'')==='/'+me+'/following';
    active=null;
    if(location.pathname==='/search'){
      const params=new URLSearchParams(location.search),q=params.get('q');
      if(q&&params.get('f')==='live'){
        const groups=state.groups.filter(g=>g.members.length).map(g=>({name:g.name,parts:Flow.queries(g)}));
        const i=groups.findIndex(g=>g.parts.includes(q));
        if(i!==-1)active={groups,i,page:groups[i].parts.indexOf(q)};
      }
    }
  }
  function highlight(c,p,row){
    const native=one('[data-testid="userFollowIndicator"]',c)||all('span',c).find(n=>
      !n.childElementCount&&!n.closest('a,button,[data-testid=UserDescription],kears-relation')&&/^(关注了你|正在关注你|Follows you)$/i.test(n.textContent.trim()));
    if(native)p.followsMe=true;
    if(row&&following){
      // Missing labels are only a hint after an identifiable, loaded Following row stabilizes.
      const stable=one('button[data-testid$="-unfollow"],[role=button][data-testid$="-unfollow"]',c);
      const waiting=one('[aria-busy=true],[role=progressbar]',c)||c.closest('[aria-busy=true]');
      if(p.followsMe||!stable||waiting)pending.delete(c);
      else{
        let rec=pending.get(c);
        if(!rec||rec.user!==p.user||rec.button!==stable){
          rec={user:p.user,button:stable,ready:false};pending.set(c,rec);
          setTimeout(()=>{if(c.isConnected&&pending.get(c)===rec){rec.ready=true;refresh()}},850);
        }else if(rec.ready){p.followsMe=false;p.inferred=true}
      }
    }
    const key=p.followsMe==null?'unknown':p.followsMe?'yes':'no';
    if(row&&following){
      counts.all++;counts[key]++;
      if(filter!=='all'&&filter!==key){c.setAttribute('data-pick-omit','');seen.add(c)}
    }
    if(!enabled||key==='unknown')return;
    let el=native||one('kears-relation',c);
    if(!el){
      el=document.createElement('kears-relation');
      const line=all('span',c).find(n=>n.textContent.trim().toLowerCase()==='@'+p.user&&!n.closest('button'));
      if(line&&!line.closest('a'))line.after(el);
      else if(line?.closest('a'))line.closest('a').after(el);
      else c.append(el);
    }
    if(!native){
      const text=key==='yes'?'关注了你':'未回关*';
      if(el.textContent!==text)el.textContent=text;
      el.title=key==='yes'?'关注了你':'此行未显示「关注了你」，仅供参考';
    }
    el.dataset.pickFeedback=key;seen.add(el);
    el.style.setProperty('--pick-bg',colors[key]);el.style.setProperty('--pick-ink',Flow.ink(colors[key]));
  }
  function mount(primary){
    if(bar?.isConnected&&primary.contains(bar))return;
    bar?.remove();bar=document.createElement('kears-stream');
    const r=bar.attachShadow({mode:'open'});
    const style=document.createElement('style');style.textContent=css;
    r.append(style,document.createElement('section'));
    r.addEventListener('click',ev=>{
      const b=ev.target.closest('button');
      if(!ev.isTrusted||!b||owner!==Site.owner())return;
      ev.preventDefault();ev.stopPropagation();
      if(b.dataset.filter){filter=b.dataset.filter;refresh()}
      if(b.dataset.page&&active)location.assign(Flow.search(active.groups[active.i].parts[Number(b.dataset.page)]));
      if(b.dataset.home)location.assign('https://x.com/home');
    });
    r.addEventListener('change',ev=>{
      if(ev.isTrusted&&active&&ev.target.matches('select')&&owner===Site.owner())location.assign(Flow.search(active.groups[Number(ev.target.value)].parts[0]));
    });
    let header=one('[role=tablist]',primary);
    while(header&&header.parentElement!==primary&&!one('[data-testid=UserCell],article,[data-testid=cellInnerDiv],section',header.parentElement))header=header.parentElement;
    if(header&&header!==primary&&!header.closest('article,[data-testid=UserCell]'))header.after(bar);
    else primary.prepend(bar);
  }
  function finish(escape){
    clean(seen);
    const primary=one('[data-testid=primaryColumn]');
    if(!primary||!following&&!active){bar?.remove();bar=null;return}
    mount(primary);
    bar.style.setProperty('--accent',colors.accent);bar.style.setProperty('--ink',Flow.ink(colors.accent));
    const section=bar.shadowRoot.querySelector('section');
    if(following){
      if(!section.firstChild){
        section.innerHTML='<div role="group" aria-label="回关筛选">'+Object.entries({all:'全部',no:'未回关我',yes:'互关',unknown:'待确认'}).map(([k,label])=>'<button data-filter="'+k+'">'+label+'<b></b></button>').join('')+'</div><small></small>';
      }
      for(const b of all('button',section)){
        const key=b.dataset.filter;
        b.setAttribute('aria-pressed',String(key===filter));
        const n=one('b',b);
        if(n.textContent!==String(counts[key]))n.textContent=counts[key];
      }
      const note=one('small',section);
      note.textContent=(counts[filter]||filter==='all'?'':'当前无匹配 · ')+'仅统计已加载 · * 未见「关注了你」';
    }else{
      const {groups,i,page}=active,n=groups[i].parts.length;
      const options=groups.map((g,k)=>'<option value="'+k+'"'+(i===k?' selected':'')+'>'+escape(g.name)+'</option>').join('');
      const prev=page?'<button data-page="'+(page-1)+'">上一批</button>':'';
      const next=page+1<n?'<button data-page="'+(page+1)+'">下一批</button>':'';
      const html='<div class="streamRow"><select aria-label="切换博主分组">'+options+'</select><span>最新帖子'+(n>1?' · 第 '+(page+1)+' / '+n+' 批':'')+'</span>'+prev+next+'<button data-page="'+page+'">刷新</button><button data-home="1">回首页</button></div>';
      if(bar.markup!==html){bar.markup=html;section.innerHTML=html}
    }
  }
  return {begin,highlight,finish,reset};
})();
