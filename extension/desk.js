(()=>{
'use strict';
if(document.querySelector('kears-desk'))return;
const host=document.createElement('kears-desk');
document.documentElement.append(host);
const root=host.attachShadow({mode:'open'});
const $=s=>root.querySelector(s);
const {one,all}=Site;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const checked=(a,b)=>a===b?' selected':'';
const opts=(pairs,value)=>pairs.map(([v,label])=>'<option value="'+e(v)+'"'+checked(v,value)+'>'+e(label)+'</option>').join('');
const sel=(key,pairs,val,label)=>'<select data-field="'+key+'" aria-label="'+e(label)+'">'+opts(pairs,val)+'</select>';
const link=(url,label,cl='blue')=>'<a class="'+cl+'" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(label)+'</a>';
const userLink=u=>link('https://x.com/'+u,'@'+u);
const uri=x=>'https://x.com/'+x.user+'/status/'+x.id;
const btn=(id,label,cls='',value='',title='')=>'<button type="button" data-act="'+id+'" data-val="'+e(value)+'" class="'+cls+'"'+(title?' title="'+e(title)+'" aria-label="'+e(title)+'"':'')+'>'+label+'</button>';
const mark='<img class="brand" width="28" height="28" src="'+KD_ICON+'" alt="">';
const paths={bookmark:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',saved:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',rank:'M3 17 9 11l4 4 8-10M14 5h7v7',library:'M3 6h7l2 2h9v12H3zM3 6V4h7l2 2h7v2',people:'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0zM4 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M18 5q5 4 0 7M19 14q4 1 3 7',reader:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',groups:'M4 6h16M4 12h16M4 18h16',stars:'m12 2 3 6.5 7 1-5 5 1.3 7-6.3-3.4-6.3 3.4L7 14.5l-5-5 7-1z',settings:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z'};
const icon=k=>'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>';
const avatar=u=>'<span class="avatar">'+e(u[0].toUpperCase())+'</span>';
const empty=(h,p)=>'<div class="empty"><strong>'+e(h)+'</strong>'+e(p)+'</div>';
const names={reader:'网格阅读',groups:'本地分组',people:'关注与粉丝',stars:'特别关注',settings:'设置'};
root.innerHTML='<style>' + KD_CSS + PickSkins.css + PickSkins.pickerCSS + '.flow:has(.kp-chip){background:none!important;padding:0}' + '</style><div id="dock"></div><div id="dialog"></div><div role="status" id="toast"></div>';
let compact=true, dockMarkup='', sourcePost=null, staleNotified=false;
let state=Desk.fresh(),me='',ready=false,route='',view='',target='',draft='',focusBefore,timeout,expiry,frame,loading=0,offset=60;
let counts=new Map(),saving=new Set(),posts=new Map(),people=new Map(),marks=new Set(),shown=new Set(),translations=new Map(),bookmarkAdjust=new Map(),netMetrics=new Map();
window.addEventListener('message',ev=>{
  if(ev.source!==window||ev.data?.__kearsPickMetrics!==1||!Array.isArray(ev.data.items))return;
  let changed=false;
  for(const item of ev.data.items){
    if(!item||!/^\d{1,24}$/.test(String(item.id||'')))continue;
    const prev=netMetrics.get(item.id);
    const next={
      author:ProfileRules.author(item.author),
      views:Number.isFinite(item.views)?item.views:(prev?.views??null),
      likes:Number.isFinite(item.likes)?item.likes:(prev?.likes??null),
      retweets:Number.isFinite(item.retweets)?item.retweets:(prev?.retweets??null),
      replies:Number.isFinite(item.replies)?item.replies:(prev?.replies??null),
      bookmarks:Number.isFinite(item.bookmarks)?item.bookmarks:(prev?.bookmarks??null),
      date:Number.isFinite(item.date)&&item.date>0?item.date:(prev?.date??0)
    };
    if(next.author||prev?.author||!prev||prev.views!==next.views||prev.bookmarks!==next.bookmarks||prev.likes!==next.likes){changed=true}
    netMetrics.set(item.id,next);
    if(netMetrics.size>2000)netMetrics.delete(netMetrics.keys().next().value);
  }
  if(changed)schedule();
});
try{window.postMessage({__kearsPickMetricsSync:1},location.origin)}catch{}
let filter={term:'',type:'',sort:'',group:'',saved:false},relations={term:'',rel:'',verified:'',min:''};
const dark=matchMedia('(prefers-color-scheme:dark)');
let palette=Flow.colors();
function theme(){
  host.toggleAttribute('dark',state.theme==='dark'||(state.theme==='auto'&&dark.matches));
  palette=Flow.colors(state.palette);
  host.style.setProperty('--accent',palette.accent);
  host.style.setProperty('--accent-ink',Flow.ink(palette.accent));
  const [r,g,b]=palette.accent.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  const lum=.2126*r+.7152*g+.0722*b;
  host.style.setProperty('--k-ink',lum>.72?'#111317':'#ffffff');
}
dark.addEventListener('change',theme);
function toast(msg){clearTimeout(timeout);$('#toast').textContent=msg;timeout=setTimeout(()=>$('#toast').textContent='',3000)}
let shelf=new Map(),shelfTicket=0,writingMarks=new Set(),markReady=false;
async function savedQuery(op,post){
  const owner=me;
  if(!ready||!owner||Site.owner()!==me)throw Error('请等待 X 账号加载');
  const r=await chrome.runtime.sendMessage({channel:'pick-saved',op,post,owner});
  if(owner!==me||Site.owner()!==owner)throw Error('账号已切换');
  if(!r?.ok)throw Error(r?.error||'本地收藏暂时不可用');
  return r.data;
}
async function refreshShelf(full=view==='reader'&&filter.saved){
  const ticket=++shelfTicket;
  const rows=await savedQuery(full?'list':'ids');
  if(ticket!==shelfTicket)return;
  if(full)shelf=new Map(rows.map(x=>[x.id,x]));
  marks=new Set(full?shelf.keys():rows);markReady=true;
  schedule();
  if(view==='reader'&&!root.activeElement?.matches('input,textarea,select'))render(true);
}
async function toggleMark(x){
  if(!x||writingMarks.has(x.id))return;
  const owner=me;
  writingMarks.add(x.id);
  try{
    if(!markReady)await refreshShelf();
    if(owner!==me||!markReady)return;
    const remove=marks.has(x.id);
    await savedQuery(remove?'drop':'add',x);
    if(me!==owner)return;
    if(remove){marks.delete(x.id);shelf.delete(x.id)}
    else{marks.add(x.id);shelf.set(x.id,x)}
    schedule();if(view==='reader')render(true);
    toast(remove?'已取消本地收藏':'已收藏到本机，点 ≡ → 收藏 查看');
  }finally{writingMarks.delete(x.id)}
}
async function showSaved(){
  filter={term:'',saved:true};open('reader');
  await refreshShelf(true);
}
function postById(id){
  const current=posts.get(id),saved=shelf.get(id);
  if(view==='reader'&&filter.saved&&saved)return saved.partial&&current&&!current.partial?current:saved;
  return current||saved;
}

function update(){
  theme();clearTimeout(expiry);
  if(state.quiet>Date.now())expiry=setTimeout(()=>{scan();if(view==='settings')render()},state.quiet-Date.now()+30);
  schedule();
}
async function edit(op){
  if(!me||!ready||Site.owner()!==me)throw Error('请等待 X 加载当前账号');
  const owner=me;
  const r=await chrome.runtime.sendMessage({channel:'desk-edit',owner,op});
  if(!r?.ok){render(true);throw Error(r?.error||'保存失败')}
  if(owner!==me)return;
  state=r.data;update();render(true);
}
function safely(p){Promise.resolve(p).catch(err=>toast(err.message||'操作失败，请刷新页面'))}
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==='local'&&ready&&changes['pick-saved:'+me])safely(refreshShelf());
  const item=changes['desk:'+me];
  if(area==='local'&&ready&&item){state=item.newValue||Desk.fresh();update();
    if(view&&!root.activeElement?.matches('input,textarea,select'))render(true)}
});
chrome.runtime.onMessage.addListener((m,s,send)=>{
  if(!m?.desk)return;
  if((names[m.desk]||m.desk==='rank')&&ready)open(m.desk);
  if(m.desk==='library'&&ready)safely(archive());
  if(m.desk==='saved'&&ready)safely(showSaved());
  const total=all(Site.postSelector).length,velCount=all('kears-velocity').length,xvmCount=all('.xvm-badge').length;
  const ver=chrome.runtime.getManifest?.().version||'';
  const velText=!config().show?'流速已关闭':'流速 '+velCount+'/'+total+(xvmCount?' · 经典 '+xvmCount:'');
  send({ok:ready,text:ready?(state.shade?'录屏遮挡中':'@'+me)+(ver?' · v'+ver:'')+' · '+velText:'请登录 X 并等待侧栏加载。'});
});
chrome.runtime.onMessage.addListener((msg,sender,send)=>{
  if(msg?.channel!=='pick-read-article'||sender.id!==chrome.runtime.id||sender.tab)return;
  if(location.pathname.replace(/\/$/,'').toLowerCase()!=='/'+msg.user+'/status/'+msg.id||!Site.owner())return;
  if(Site.owner()!==msg.owner){send({wrongAccount:true});return}
  const a=all(Site.postSelector).find(a=>Site.status(a)?.id===msg.id&&Site.status(a)?.user===msg.user);
  if(!a)return;
  const expand=one('button[data-testid="tweet-text-show-more-link"],button[data-testid="showMore"]',a);
  if(expand&&expand.closest(Site.postSelector)===a&&!expand.dataset.pickTried&&!expand.closest('a')&&/^(show more|read more|显示更多|展开全文|显示全文|查看更多)$/i.test(expand.textContent.trim())){
    expand.dataset.pickTried='1';expand.click();return;
  }
  const post=Site.post(a);
  if(!post?.partial)send({post:Pulse.stats(a,post)});
});
async function completePost(x){
  if(!x?.partial)return x;
  const owner=me;
  toast('正在打开原帖，读取全文…');
  const result=await chrome.runtime.sendMessage({channel:'pick-fulltext',owner,user:x.user,id:x.id});
  if(owner!==me||Site.owner()!==owner)throw Error('X 账号已切换，操作已停止');
  const full=result?.post;
  if(!result?.ok||!full||full.partial||full.id!==x.id||full.user!==x.user||
    (x.types.includes('article')&&!full.articleBody)||(!x.types.includes('article')&&full.text.length<x.text.replace(/[…\s.]+$/g,'').length)){
    if(!confirm('未能读取全文。确定只处理当前可见的部分？取消后可打开原帖、展开正文再试。'))return null;
    return x;
  }
  const merged={...x,...full,date:full.date||x.date,images:full.images.length?full.images:x.images};
  if(posts.has(x.id))posts.set(x.id,merged);
  schedule();
  return merged;
}

async function archive(x){
  if(!ready||!me||me!==Site.owner())return toast('账号刚刚切换，请刷新后重试');

  if(x&&saving.has(x.id))return toast('正在保存这条帖子');
  const owner=me;
  if(x){saving.add(x.id);schedule();toast('正在保存正文和配图…')}
  const source=x;
  try{
    if(x?.partial){x=await completePost(x);if(!x)return}
    const r=await chrome.runtime.sendMessage({channel:'pick-archive',action:x?'save':'open',owner,post:x});
    if(owner!==me)return;
    if(!r?.ok)throw Error(r?.error||'未保存，请检查素材库权限');
    const info=r.result;
    if(info.opened)return toast(x?'请在素材库页面确认保存位置':'已打开素材库');
    toast((info.duplicate?'已在素材库':info.partial?'已存可见部分':'已保存 Markdown')+' · '+(info.files.length-1)+' 张配图'+(info.failed?' · '+info.failed+' 张下载失败，请重试':''));
  }finally{if(source){saving.delete(source.id);schedule()}}
}
// Keep the plus outside X's own anchor so its clicks cannot submit or open the composer.
const faces=new Map();
let postButton,anchorFrame=0;
const resizeDock=new ResizeObserver(placeSoon);
function placeSoon(){
  if(!anchorFrame)anchorFrame=requestAnimationFrame(()=>{anchorFrame=0;placeDock()});
}
window.addEventListener('resize',placeSoon);
window.addEventListener('scroll',placeSoon,true);
function placeDock(){
  const node=$('#dock');
  if(!ready||!node.firstChild)return;
  const next=all('[data-testid="SideNav_NewTweet_Button"],header a[href="/compose/post"],nav a[href="/compose/post"]').find(x=>x.getClientRects().length);
  if(next!==postButton){
    resizeDock.disconnect();postButton=next;
    if(next)resizeDock.observe(next);
  }
  const r=next?.getBoundingClientRect();
  const anchored=!!r&&r.width>=32&&r.height>=32&&r.bottom<=innerHeight+2&&r.top>=-2&&r.right>0&&r.left<innerWidth;
  const wide=anchored&&r.width>=154;
  const edge=anchored&&!wide?one('[data-testid="primaryColumn"],main[role="main"],main')?.getBoundingClientRect().left:null;
  const clamp=(v,hi)=>Math.max(6,Math.min(v,hi-6));
  let size,x,y,gx,gy;
  if(wide){
    size=Math.min(40,Math.max(28,Math.round(r.height-10)));
    x=clamp(r.right-size-6,innerWidth-size);
    y=clamp(r.top+(r.height-size)/2,innerHeight-size);
    gx=r.left+6;
    gy=y;
  }else if(anchored){
    // Narrow icon-only rail: pair ≡ (left) and K (right) horizontally beneath the circular Post button.
    const hasEdge=!!edge&&edge>r.left+44;
    const maxRight=hasEdge?Math.min(innerWidth-6,edge-6):innerWidth-6;
    const symW=hasEdge?Math.max(0,edge-r.right)*2+r.width-12:maxRight-6;
    const railW=Math.max(52,Math.min(maxRight-6,symW));
    const gap=railW<64?4:6;
    size=Math.min(30,Math.max(24,Math.floor((railW-gap)/2)));
    const pairW=size*2+gap;
    const cx=r.left+r.width/2;
    const pairLeft=Math.max(6,Math.min(cx-pairW/2,maxRight-pairW));
    gx=pairLeft;
    x=pairLeft+size+gap;
    const acctEl=one('[data-testid="SideNav_AccountSwitcher_Button"]');
    const acct=acctEl&&acctEl.getBoundingClientRect();
    const hasAcct=!!acct&&acct.height>0&&acct.top>r.bottom;
    const belowRoom=(hasAcct?acct.top:innerHeight-6)-r.bottom;
    if(belowRoom>=size+12){
      y=hasAcct&&belowRoom<=size+40?r.bottom+(belowRoom-size)/2:r.bottom+10;
    }else if(r.top-size-10>=6){
      y=r.top-size-10;
    }else{
      y=clamp(r.bottom+6,innerHeight-size);
    }
    gy=y;
  }else{
    size=34;
    x=56;
    y=Math.max(6,innerHeight-123);
    gx=14;
    gy=y;
  }
  node.classList.toggle('pinned',anchored);
  node.classList.toggle('beside',anchored&&!wide);
  const layout=[x,y,gx,gy,size].map(Math.round).join('/');
  if(node.dataset.layout!==layout){node.dataset.layout=layout;node.style.cssText='left:'+Math.round(x)+'px;top:'+Math.round(y)+'px;bottom:auto;--plus:'+size+'px;--gx:'+Math.round(gx)+'px;--gy:'+Math.round(gy)+'px'}
  node.hidden=!!one('[role="dialog"][aria-modal="true"],[data-testid="sheetDialog"],[role="dialog"] [data-testid^="tweetTextarea_"]');
  node.classList.toggle('open',!compact&&!node.hidden);
  const plusEl=$('[data-act=compact]'),groupEl=$('[data-act=groupDock]');
  if(compact&&!node.hidden){
    const overlays=all('[data-testid="HoverCard"],[data-testid="Dropdown"],[role="menu"]').map(el=>el.getBoundingClientRect()).filter(b=>b.width>0&&b.height>0);
    const hits=(bx,by,bw,bh)=>overlays.some(o=>o.left<bx+bw+2&&o.right>bx-2&&o.top<by+bh+2&&o.bottom>by-2);
    if(plusEl)plusEl.toggleAttribute('data-occluded',hits(x,y,size,size));
    if(groupEl)groupEl.toggleAttribute('data-occluded',hits(gx,gy,size,size));
  }else{
    plusEl?.removeAttribute('data-occluded');
    groupEl?.removeAttribute('data-occluded');
  }
  if(node.hidden||compact)return;
  const panel=$('.flyout');
  if(mode==='quick'){positionOrbit(panel);return}
  const w=panel.offsetWidth,h=panel.offsetHeight;
  let px=gx,py=Math.min(gy,y)-h-9;
  if(py<6&&Math.max(gy,y)+size+9+h<innerHeight-6)py=Math.max(gy,y)+size+9;
  else if(py<6&&x+size+10+w<innerWidth-6){px=x+size+10;py=y+size/2-h/2}
  panel.style.left=Math.round(clamp(px,innerWidth-w))+'px';
  panel.style.top=Math.round(clamp(py,innerHeight-h))+'px';
}
let mode='quick',groupId='',renaming=false,groupOpen=true;
function dockBar(){
  return '<div class="dockBar"><button class="hub" data-act="page" data-val="stars" title="管理特别关注" aria-label="管理特别关注">'+mark+'</button>'+
    btn('marked','收藏'+(marks.size?' '+marks.size:''))+
    '<a class="bookmarkLink" href="https://x.com/i/bookmarks" target="_blank" rel="noopener noreferrer" aria-label="X 书签">书签</a>'+
    btn('library','素材库')+btn('toolMenu','更多')+'</div>';
}
function groupFlyout(){
  const active=state.groups.find(g=>g.id===groupId)||state.groups[0];
  const editing=renaming&&active;
  const add='<form data-form="quickName" data-id="'+(editing?active.id:'')+'"><input name="label" aria-label="分组名称" placeholder="输入新分组名" maxlength="32" required value="'+(editing?e(active.name):'')+'"><button class="addName">'+(editing?'保存':'新建')+'</button>'+(editing?btn('endRename','取消'):'')+'</form>';
  const header='<div class="favHead">'+mark+'<strong>KEARS <span class="brandSub">Pick</span></strong>'+btn('page','管理','manage','groups')+'</div>'+add;
  if(!active)return header+'<div class="favEmpty">也可以点名称建组，再到帖子下点「分组」添加博主。</div><div class="tags">'+['海外基建','AI 组','审美组','外观设计','设计灵感'].map(n=>btn('suggestGroup','＋ '+n,'',n)).join('')+'</div>'+dockBar();
  const tabs='<div class="tags">'+state.groups.map(g=>{
    const isActive=g===active&&groupOpen;
    return '<span class="tagPair '+(isActive?'selected':'')+'">'+btn(g.members.length?'liveGroup':'selectGroup',e(g.name),'',g.id,g.members.length?'在 X 刷「'+g.name+'」':'添加组员')+'<button type="button" data-act="selectGroup" data-val="'+e(g.id)+'" aria-expanded="'+isActive+'" title="'+(isActive?'收起':'展开')+'「'+e(g.name)+'」成员">'+g.members.length+' 人 '+(isActive?'▴':'▾')+'</button></span>';
  }).join('')+'</div>';
  if(!groupOpen)return header+tabs+dockBar();
  const members=active.members.filter(u=>!state.shade||u!==me).map(u=>{
    const img=faces.get(u)||state.starFaces?.[u];
    const picture=img&&/^https:\/\/pbs\.twimg\.com\/profile_images\//.test(img)?'<img referrerpolicy="no-referrer" alt="" src="'+e(img)+'">':'';
    return '<div class="creatorRow"><a class="creator" href="https://x.com/'+e(u)+'" target="_blank" rel="noopener noreferrer"><span>'+e(u[0].toUpperCase())+picture+'</span><b class="truncate">@'+e(u)+'</b><i>↗</i></a>'+btn('quickOut','×','removeMember',active.id+':'+u,'从「'+active.name+'」移出 @'+u)+'</div>';
  }).join('');
  return header+tabs+'<div class="groupTitle"><strong>'+e(active.name)+'</strong>'+btn('quickRename','改名','',active.id)+(members?btn('liveGroup','在 X 刷本组','',active.id):'')+'</div>'+
    (members?'<div class="creators">'+members+'</div>':'<small>在下方输入账号，或在推文下点「分组」。</small>')+
    '<form data-form="quickAdd" data-id="'+active.id+'"><input name="users" aria-label="博主账号" placeholder="@账号，可用空格分隔" required><button class="addName">加入</button></form>'+dockBar();
}
async function nameGroup(name,id){
  name=name.trim();
  await edit({kind:'group',name,id:id||undefined});
  groupId=state.groups.find(g=>g.name===name)?.id||'';
  groupOpen=true;renaming=false;dock();$('.flyout [name=users]')?.focus({preventScroll:true});
}

// Right '+' opens Special Follow avatars only, keeping the orbit completely clean.
function portrait(u){
  const src=faces.get(u)||state.starFaces?.[u]||'';
  const image=/^https:\/\/pbs\.twimg\.com\/profile_images\//.test(src)?'<img referrerpolicy="no-referrer" alt="" src="'+e(src)+'">':'';
  return '<span class="personFace">'+e(u.slice(0,2).toUpperCase())+image+'</span>';
}
const recentAuthors=()=>[...new Set([
  ...all(Site.postSelector).map(a=>Site.status(a)?.user),...people.keys(),...faces.keys(),...[...posts.values()].reverse().map(x=>x.user)
])].filter(u=>Desk.valid(u)&&u!==me&&!state.stars.includes(u));
function orbit(users){
  const empty=!users.length,entries=empty?recentAuthors().slice(0,6):users;
  const nodes=entries.map((u,i)=>{
    const label=(empty?'加星 ':'')+'@'+u;
    const tag=empty?'button type="button" data-act="quickStar" data-val="'+e(u)+'"':'a href="https://x.com/'+e(u)+'"';
    return '<'+tag+' class="satellite '+(empty?'suggest':'favorite')+'" data-user="'+e(u)+'" aria-label="'+e(label)+'" style="--delay:'+Math.min(100,i*15)+'ms">'+portrait(u)+(empty?'<b>☆</b>':'')+'<small>'+e(label)+'</small>'+(empty?'</button>':'</a>');
  }).join('');
  return '<div class="constellation" role="group" aria-label="特别关注">'+nodes+'</div>'+
    (entries.length?'':'<button class="emptyStar" data-act="page" data-val="stars">点作者资料卡的 ☆ 加星</button>');
}
function positionOrbit(panel){
  const plus=$('[data-act=compact]').getBoundingClientRect(),group=$('[data-act=groupDock]').getBoundingClientRect();
  const cx=plus.x+plus.width/2,cy=plus.y+plus.height/2;
  const nodes=all('.satellite',panel);
  const key=[cx,cy,group.x,group.y,innerWidth,innerHeight,nodes.length].join('/');
  if(panel.dataset.layout===key)return;
  panel.dataset.layout=key;
  const layout=Flow.fan(nodes.length,cx,cy,innerWidth,innerHeight,{x:group.x+group.width/2,y:group.y+group.height/2});
  panel.style.left=cx+'px';panel.style.top=cy+'px';
  nodes.forEach((el,i)=>{
    const pos=layout.slots[i];el.hidden=!pos;if(!pos)return;
    el.dataset.ring=pos.band+1;
    el.style.setProperty('--dx',pos.x+'px');el.style.setProperty('--dy',pos.y+'px');
    el.classList.toggle('below',cy+pos.y<54);
    el.style.setProperty('--labelShift',Math.min(0,innerWidth-cx-pos.x-75)+Math.max(0,75-cx-pos.x)+'px');
  });
  const hint=$('.emptyStar');
  if(hint){hint.style.left=layout.toolX+'px';hint.style.top=layout.toolY+'px'}
}

function dock(){
  if(!ready)return;
  const on=state.groups.some(g=>g.mode!=='normal'&&g.members.length);
  const list={rank:'流速榜',reader:'网格阅读',groups:'本地分组',people:'关注与粉丝',stars:'特别关注',settings:'设置'};
  const users=state.stars.filter(u=>!(state.shade&&u===me));
  const grouping=!compact&&mode==='groups',tools=!compact&&mode==='tools',leftOpen=grouping||tools;
  const body=grouping?groupFlyout():tools?
    '<div class="favHead">'+mark+'<strong>常用工具</strong>'+btn('backGroups','返回分组','manage')+'</div>'+
    '<div class="quickGrid">'+Object.entries(list).map(([k,label])=>btn('page',icon(k)+label,'',k)).join('')+'</div>'+
    (config().only?btn('only','关闭仅看热门','blue'):'')+(on?btn('pause',state.pause?'启用分组过滤':'暂停分组过滤','blue'):''):orbit(users);
  const kLogo='<svg class="kMark" width="22" height="22" viewBox="0 0 100 100" aria-hidden="true"><rect x="20" y="16" width="14" height="68" rx="1.5" fill="currentColor"/><polygon points="44,50 61,50 78,67 78,84" fill="currentColor"/><polygon class="kWing" points="44,50 78,16 78,33 61,50" fill="currentColor"/></svg><svg class="kClose" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const html='<div class="flyout '+(grouping?'groupFly':tools?'toolFly':'orbitFly'+(users.length>10?' wideOrbit':''))+'" id="shortcuts" '+(compact?'hidden':'')+'>'+body+'</div>'+
    '<button data-act="groupDock" aria-label="博主分组与常用工具" aria-controls="shortcuts" aria-expanded="'+leftOpen+'" title="博主分组、收藏、书签与工具">'+icon('groups')+'</button>'+
    '<button data-act="compact" aria-controls="shortcuts" aria-label="特别关注" aria-expanded="'+(!compact&&mode==='quick')+'" title="特别关注">'+kLogo+'<span>特关</span></button>';
  if(dockMarkup!==html){
    dockMarkup=html;
    const node=$('#dock');
    if(!node.firstElementChild)node.innerHTML=html;
    else{
      // Keep both Post shortcuts mounted across feed updates and cross-tab edits.
      const template=document.createElement('template');template.innerHTML=html;
      node.firstElementChild.replaceWith(template.content.firstElementChild);
      for(const key of ['groupDock','compact']){
        const sel='[data-act="'+key+'"]';
        node.querySelector(sel).setAttribute('aria-expanded',template.content.querySelector(sel).getAttribute('aria-expanded'));
      }
    }
  }
  placeDock();
}
root.addEventListener('error',ev=>{if(ev.target.matches?.('.personFace img,.creator img'))ev.target.hidden=true},true);
root.addEventListener('click',ev=>{
  if(ev.target.closest('.flyout a'))setTimeout(()=>{compact=true;dock()},0);
});

document.addEventListener('pointerdown',ev=>{
  if(!compact&&!ev.composedPath().includes($('#dock'))){compact=true;dock()}
},true);
function close(){
  view='';target='';draft='';$('#dialog').replaceChildren();
  if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});
}
function open(page,user=''){
  if(!ready){toast('请登录 X 并等待账号加载');return}
  if(!compact){compact=true;dock()}
  if(!view)focusBefore=$('[data-act=compact]')||document.activeElement;
  view=page;target=user;offset=60;$('#toast').textContent='';
  render();$('.close')?.focus({preventScroll:true});
}
function render(keep=false){
  if(!view)return;
  const scroll=keep?$('main')?.scrollTop:0;
  const small=view==='pick'||view==='write'||view==='rank';
  const previous=$('nav .on')?.getBoundingClientRect();
  let head=small?'<div class="grow"></div>':'<nav>'+Object.entries(names).map(([k,n])=>btn('page',n,k===view?'on':'',k)).join('')+'</nav>';
  $('#dialog').innerHTML='<div class="veil"><div class="sheet '+(view==='rank'?'rank':small?'small':view==='reader'?'wide':'medium')+'" role="dialog" aria-modal="'+(view!=='rank')+'" aria-label="'+e(view==='rank'?'本页流速榜':names[view]||'快捷工具')+'"><header>'+mark+'<strong>KEARS <span class="blue">Pick</span></strong>'+head+btn('close','×','bare close','','关闭')+'</header><main></main></div></div>';
  $('main').innerHTML=({rank,reader,groups,people:analysis,stars,settings,pick,write})[view]();
  results();refreshRank();if(scroll)$('main').scrollTop=scroll;
  if(previous&&!keep&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const el=$('nav .on');
    if(el){
      const dest=el.getBoundingClientRect();
      const bar=document.createElement('i');bar.className='slip';
      el.append(bar);
      bar.animate([{transform:'translateX('+(previous.left-dest.left)+'px) scaleX('+(previous.width/dest.width)+')'},{transform:'none'}],{duration:240,easing:'cubic-bezier(.18,.88,.25,1)'});
    }
  }
}
const groupOptions=()=>state.groups.map(g=>[g.id,g.name]);
function addForm(){return '<form data-form="new"><input class="grow" aria-label="新分组" name="label" required maxlength="32" placeholder="新分组，例如 AI 研究"><button class="solid">新建'+(target?'并加入':'')+'</button></form>'}
function nativeButton(u){
  const menu=a=>one('[data-testid="caret"]',a);
  const post=sourcePost?.isConnected&&Site.status(sourcePost)?.user===u?sourcePost:all(Site.postSelector).find(a=>Site.status(a)?.user===u&&menu(a));
  if(post&&menu(post))return menu(post);
  if(location.pathname.toLowerCase()==='/'+u)return one('[data-testid="userActions"]');
}
async function nativeMenu(u){
  const b=nativeButton(u);
  if(!b)return toast('原帖已离开页面，请从作者主页管理 X 名单');
  close();
  if(one('[role="menu"]'))return toast('请先关闭已打开的 X 菜单');
  b.click();
  // Only highlight the menu item. The user selects the List and submits on X.
  for(let i=0;i<18;i++){
    await new Promise(resolve=>setTimeout(resolve,80));
    const item=all('[role="menuitem"]').find(x=>/add[^.]*remove.*lists?|添加.*(?:列表|名单)|(?:列表|名单).*移除|リストに追加/i.test(x.textContent));
    if(item){item.setAttribute('data-kd-native','');setTimeout(()=>item.removeAttribute('data-kd-native'),6000);return toast('请在高亮菜单里选择 X 名单')}
  }
  toast('请使用 X 菜单中的名单管理，或前往作者主页');
}
function pick(){
  let star=state.stars.includes(target);
  return '<div class="stack"><div class="row">'+avatar(target)+'<h2 class="grow">@'+e(target)+'</h2>'+btn('star',star?'★ 已特别关注':'☆ 特别关注',star?'on':'',target)+'</div><div class="sub">勾选保存到本机，不会修改 X 名单。</div><div>'+state.groups.map(g=>'<label class="row item"><input type="checkbox" data-member="'+g.id+'" '+(g.members.includes(target)?'checked':'')+'><strong class="grow">'+e(g.name)+'</strong><small>'+g.members.length+' 人</small></label>').join('')+'</div>'+addForm()+(nativeButton(target)?btn('native','打开 X 名单菜单','blue'):'')+'<div class="row">'+btn('page','管理分组','bare blue','groups')+'<span class="grow"></span>'+link('https://x.com/'+target,'前往主页管理 X 名单 ↗')+'</div><small>在对方主页点「···」→「添加到列表或从列表移除」。</small></div>';
}
function groups(){
  const modes=[['normal','正常'],['only','只看'],['hide','隐藏']];
  return '<div class="narrow stack"><div class="row wrap"><h1 class="grow">本地分组</h1>'+link('https://x.com/i/lists','X 原生列表 ↗','btn')+btn('pause',state.pause?'启用过滤':'暂停过滤',state.pause?'solid':'')+'</div><p class="sub">仅过滤 X 首页。多个「只看」组合并显示，优先于隐藏。空组不参与过滤。</p>'+addForm()+
  (state.groups.length?state.groups.map(g=>'<section class="box stack"><div class="row wrap"><h2 class="grow">'+e(g.name)+' <small>'+g.members.length+' 人</small></h2>'+sel('mode-'+g.id,modes,g.mode,'分组显示方式')+btn('rename','改名','bare',g.id)+btn('remove','删除','bare warn',g.id)+'</div><div class="tabs">'+g.members.map(u=>'<span class="chip">'+userLink(u)+btn('out','×','',g.id+':'+u,'移出分组')+'</span>').join('')+'</div><form data-form="add" data-id="'+g.id+'"><input class="grow" name="users" required placeholder="@账号，可粘贴多个，用空格分隔"><button>加入</button></form><div class="row wrap">'+btn('liveGroup','在 X 刷本组','solid',g.id)+btn('byGroup','本页网格','blue',g.id)+btn('bulk','导入本页作者','bare',g.id)+'</div></section>').join(''):empty('还没有分组','先建一个组，再点帖子旁的「＋ 分组」。'))+
  '<div class="muted">导入仅处理当前页面已浏览到的作者或成员，不自动滚动，也不会同步 X 名单。</div></div>';
}
function flowChip(x){
  const c=config(),id=PickSkins.normalize(c.skin);
  return id==='original'?Pulse.badge(x):PickSkins.render(id,x.tier,Pulse.fmt(x.velocity),c.inline);
}
function config(){return state.pulse||Pulse.defaults}
function enrich(x){return Pulse.rate(Desk.metrics(x,counts.get(x.user)??state.people.find(p=>p.user===x.user)?.fans,state.threshold),config())}
let ranking='velocity',lastRanking='';
function rank(){
  const cfg=config();
  return '<div class="row"><h2 class="grow">本页流速榜</h2>'+btn('rankGrid','网格阅读','bare blue')+'</div><div class="row choices">'+[['velocity','流速'],['score','评分'],['views','浏览量'],['bookmarks','收藏数']].map(([k,label])=>btn('rankSort',label,k===ranking?'on':'',k)).join('')+'</div><div class="row"><small class="grow" id="sample"></small>'+btn('only',cfg.only?'恢复首页':'首页仅看热门',cfg.only?'on pill':'pill')+'</div><div id="ranking"></div><div class="row bottom"><small class="grow">刷新或换页后重新统计</small>'+btn('page','监控设置','bare blue','settings')+'</div>'
}
function refreshRank(){
  const el=$('#ranking');if(!el)return;
  const allRows=[...posts.values()].map(enrich).filter(x=>Number.isFinite(x[ranking]));
  const rows=allRows.sort((a,b)=>b[ranking]-a[ranking]).slice(0,config().limit);
  const sample=rows.length+' / '+posts.size+' 条 · '+({velocity:'平均浏览 / 小时',score:'互动数据完整',views:'浏览次数',bookmarks:'收藏次数'})[ranking];
  if($('#sample').textContent!==sample)$('#sample').textContent=sample;
  const html=rows.map((x,i)=>{
    const value=ranking==='velocity'?flowChip(x):ranking==='score'?x.score+' 分':Pulse.fmt(x[ranking]);
    return '<div class="rankRow '+(x.id===target?'current':'')+'"><span class="pos">'+String(i+1).padStart(2,'0')+'</span><div class="grow"><div class="row"><strong class="grow truncate">'+(state.shade&&x.user===me?'已遮挡':'@'+e(x.user))+'</strong><b class="flow lvl'+x.stage+'">'+value+'</b></div>'+
    btn('locate',e(x.text||'查看媒体帖'),'locate',x.id,'定位到时间线，或打开原帖')+
    '<div class="row meta"><small class="grow">'+(x.views==null?'':Pulse.fmt(x.views)+' 浏览')+(x.score!=null?' · '+x.score+' 分':'')+'</small>'+btn('file','存素材','bare blue',x.id)+link(uri(x),'原帖 ↗')+'</div></div></div>'
  }).join('')||empty('还没有可排行的帖子',ranking==='score'?'缺少部分互动指标，试试流速或浏览量。':'继续浏览，数据会出现在这里。');
  if(el!==lastRanking?.el||lastRanking.html!==html){el.innerHTML=html;lastRanking={el,html}}
}
function monitorSettings(){
  const c=config();
  return '<section class="box stack"><div class="row"><h3 class="grow">流速与热度</h3>'+btn('page','本页流速榜','bare blue','rank')+'</div><form data-form="pulse" class="stack"><div class="row wrap"><label class="row"><input name="show" type="checkbox" '+(c.show?'checked':'')+'>显示流速</label><label class="row"><input name="inline" type="checkbox" '+(c.inline?'checked':'')+'>极简样式</label><label class="row"><input name="only" type="checkbox" '+(c.only?'checked':'')+'>首页仅看热门</label></div>'+
  PickSkins.picker(c)+'<div class="row wrap">'+[['trending','🚀 火箭 / 小时'],['viral','🔥 火焰 / 小时']].map(([k,n])=>'<label class="grow">'+n+'<br><input style="width:100%" name="'+k+'" type="number" min="1" max="1000000000" step="1" required value="'+c[k]+'"></label>').join('')+'<label>榜单条数<br><select name="limit">'+opts([5,10,20,50].map(v=>[v,v]),c.limit)+'</select></label></div><small>总浏览量 ÷ 发布小时数。前 6 分钟按 6 分钟计。🌱 冒芽低于 🚀 起飞门槛。🔥 热浪门槛的 5 倍为 ⚡ 超载，10 倍为 ☄️ 炸场。仅看热门时，缺少流速的帖子仍显示。</small><div class="row"><button class="solid">保存流速设置</button><span class="grow"></span>'+btn('classic','经典 X Monitor 设置 ↗','bare blue')+'</div></form></section>';
}
function reader(){
  if(!state.groups.some(g=>g.id===filter.group))filter.group='';
  return '<div class="row wrap"><h1 class="grow">网格阅读</h1>'+btn('hits','低粉高曝光',filter.hits?'on':'')+btn('saved','收藏 '+marks.size,filter.saved?'on':'')+btn('library',icon('library')+'素材库','bare blue')+btn('reset','重置','bare')+'</div><p class="sub">'+(filter.saved?'本机收藏 · 按收藏时间排列，独立于 X 书签。':'本页最近 400 条 · 收藏跨页保留，存素材写入指定文件夹。')+'</p><div class="tools"><input type="search" placeholder="搜索帖子、作者或引用" aria-label="搜索帖子" data-field="term" value="'+e(filter.term)+'">'+sel('group',[['','全部分组'],...groupOptions()],filter.group,'筛选分组')+sel('type',[['','全部类型'],['text','纯文字'],['media','图片与视频'],['quote','引用'],['article','长文']],filter.type,'帖子类型')+sel('sort',[['','原始顺序'],['date','最新发布'],['velocity','平均流速'],['score','爆帖评分'],['bookmarks','收藏最多'],['likes','点赞最多'],['views','浏览最多'],['ratio','曝光倍数']],filter.sort,'排序方式')+'</div><div id="results"></div>';
}
function card(x){
  const long=x.text.length>180;
  return '<article class="card" data-id="'+x.id+'"><div class="row">'+avatar(x.user)+'<div class="grow"><strong class="truncate">'+e(state.shade&&x.user===me?'已遮挡':x.name)+'</strong><small>'+(state.shade&&x.user===me?'':userLink(x.user))+(x.date?' · '+new Date(x.date).toLocaleDateString('zh-CN',{month:'short',day:'numeric'}):'')+'</small></div>'+btn('pick','＋ 分组','pill',x.user)+'</div>'+
    (x.velocity!=null&&config().show?'<div class="row"><b class="flow lvl'+x.stage+'">'+flowChip(x)+'</b><small>'+(x.score==null?'':x.score+' 分')+'</small></div>':'')+
    (x.hit?'<span class="outlier">低粉高曝光 · '+x.fans.toLocaleString()+' 粉丝 / '+x.views.toLocaleString()+' 浏览 · '+ +x.ratio.toFixed(1)+'×</span>':'')+
    '<p class="'+(long?'fold':'')+'">'+e(x.text||'媒体帖子')+'</p>'+(long?btn('expand','展开全文','bare blue'):'')+
    (x.photo?'<img loading="lazy" referrerpolicy="no-referrer" class="media" src="'+e(x.photo)+'" alt="帖子配图">':'')+(x.quote?'<blockquote>'+e(x.quote)+'</blockquote>':'')+
    (translations.has(x.id)?'<blockquote>'+e(translations.get(x.id))+'</blockquote>':'')+
    '<footer class="row wrap"><span class="grow">♡ '+(x.likes??'—')+'</span>'+btn('translate',translations.has(x.id)?'收起译文':'翻译','bare',x.id)+btn('save',marks.has(x.id)?'已收藏':'收藏',marks.has(x.id)?'on':'bare',x.id)+btn('copyMD','复制 MD','bare',x.id)+btn('file','存素材','clip',x.id)+link(uri(x),'原帖 ↗')+'</footer></article>';
}
function analysis(){
  return '<div class="row wrap"><h1 class="grow">关注与粉丝</h1>'+link('https://x.com/'+me+'/following','我的关注 ↗','btn')+link('https://x.com/'+me+'/followers','我的粉丝 ↗','btn')+'</div><p class="sub">在这两个页面手动向下浏览，再点「记录本页」。合并已见用户。带 * 的未回关依据页面标签推测，旧记录可能过期。</p><div class="tools">'+btn('record','记录本页 '+people.size+' 人','solid')+btn('resetPeople','清空记录','bare warn')+'</div><div class="tools"><input type="search" placeholder="搜索昵称或账号" aria-label="搜索昵称或账号" data-field="term" value="'+e(relations.term)+'">'+sel('rel',[['','全部关系'],['mine','我关注的'],['fans','关注我的'],['both','互关'],['backNo','未回关我'],['no','我未回关'],['unknown','回关待核对']],relations.rel,'关系类型')+sel('verified',[['','全部认证'],['yes','有认证标识'],['no','未见认证标识']],relations.verified,'认证筛选')+'<input type="number" min="0" data-field="min" aria-label="最低粉丝数" placeholder="最低粉丝数" style="width:125px" value="'+e(relations.min)+'"></div><div id="results"></div>';
}
function results(){
  if(!$('#results'))return;
  let html='',size=0;
  if(view==='reader'){
    const enriched=[...(filter.saved?shelf:posts).values()].map(enrich);
    const rows=Desk.read(enriched.filter(x=>!filter.hits||x.hit),{...filter,members:state.groups.find(g=>g.id===filter.group)?.members,marks:filter.saved?marks:null});
    size=rows.length;
    const t=state.threshold||Desk.fresh().threshold;
    html=size?'<div class="cards">'+rows.slice(0,offset).map(card).join('')+'</div>':empty(filter.saved&&!marks.size?'还没有收藏':posts.size||filter.saved?'没有匹配的帖子':'还没有读到帖子',filter.saved&&!marks.size?'在推文下点「收藏」，下次打开仍能阅读。':posts.size||filter.saved?'试试清除筛选，或回到 X 浏览更多帖子。':'打开首页或一个 X List，浏览几条帖子后再来。');
    if(filter.hits)html='<div class="muted" style="margin-bottom:10px">粉丝 ≤ '+t.fans+' · 浏览 ≥ '+t.views+' · 曝光 ≥ '+t.ratio+' 倍。可判定 '+enriched.filter(x=>x.ratio!==null).length+' / '+enriched.length+' 条。悬停作者查看粉丝数后再筛选，缺数据的帖子不参与。</div>'+html;
  }else{
    let f=relations;
    const rows=state.people.filter(p=>[p.user,p.name].join(' ').toLowerCase().includes(f.term.toLowerCase().replace(/^@/,''))&&
      (!f.verified||p.verified===(f.verified==='yes'))&&(!f.min||(p.fans!=null&&p.fans>=+f.min))&&
      (!f.rel||({mine:p.following,fans:p.followsMe,both:p.following&&p.followsMe,backNo:p.following&&p.followsMe===false,no:p.followsMe&&p.following===false,unknown:p.following&&p.followsMe==null})[f.rel]));
    size=rows.length;html=size?rows.slice(0,offset).map(p=>'<div class="item row wrap">'+avatar(p.user)+'<div class="grow"><strong>'+e(p.name)+'</strong> '+(p.verified?'<span class="blue">✓</span>':'')+'<br>'+userLink(p.user)+'</div><small>粉丝 '+(p.fans??'未知')+' · '+new Date(p.seen).toLocaleDateString('zh-CN')+'</small><span class="chip">'+(p.following&&p.followsMe?'互关':p.following&&p.followsMe===false?'未回关我'+(p.inferred?'*':''):p.following?'已关注 · 回关待核对':p.followsMe?(p.following===false?'关注我 · 我未回关':'关注我'):'待核对')+'</span>'+btn('pick','分组','',p.user)+'</div>').join(''):empty('没有匹配的记录','仅在页面明确提供时记录粉丝数。先浏览自己的关注或粉丝列表并记录。');
  }
  $('#results').innerHTML='<p class="sub" style="margin-bottom:12px">'+size+' '+(view==='reader'?'条帖子':'位用户')+'</p>'+html+(size>offset?'<div class="tools">'+btn('more','显示更多')+'</div>':'');
}
function stars(){
  const users=state.stars.filter(u=>!state.shade||u!==me);
  const choices=recentAuthors().slice(0,40);
  const row=(u,on)=>'<div class="row personRow">'+portrait(u)+'<div class="grow truncate">'+userLink(u)+'</div>'+
    (on?btn('up','↑','bare',u,'前移')+btn('down','↓','bare',u,'后移'):'')+
    btn('star',on?'★':'☆','starChoice '+(on?'on':''),u,(on?'取消特别关注':'加入特别关注')+' @'+u)+'</div>';
  return '<div class="narrow stack"><h1>特别关注 <small>'+users.length+' / 25</small></h1><p class="sub">点击星星就能添加或取消。仅保存在本机，不改变 X 关注关系。</p>'+
    (users.length?'<div class="starList">'+users.map(u=>row(u,true)).join('')+'</div>':'')+
    (choices.length?'<h3>本页作者</h3><div class="starList">'+choices.map(u=>row(u,false)).join('')+'</div>':!users.length?empty('还没有特别关注','鼠标移到头像上，点资料卡上的 ☆。也可以在对方主页或帖子下加星。'):'')+'</div>';
}
function tuning(){
  const t=state.threshold||Desk.fresh().threshold;
  return '<div class="row item"><strong class="grow">本机 Markdown 素材库</strong>'+btn('library','选择文件夹 ↗','blue')+'</div><details class="item"><summary>低粉高曝光 · 调整门槛</summary><p class="sub">曝光倍数 = 浏览量 ÷ 粉丝数。只对已知数据进行判断。</p><form data-form="limit" class="tools">'+[['fans','最多粉丝'],['views','最少浏览'],['ratio','最小倍数']].map(([k,n])=>'<label>'+n+'<br><input style="width:110px" type="number" step="any" min="0.01" required name="'+k+'" value="'+t[k]+'"></label>').join('')+'<button class="solid">保存</button></form></details>';
}
function colorSettings(){
  const presets=[['黑金','#c59741'],['极光紫','#8b5cf6'],['晴空蓝','#3b82f6'],['森系绿','#10b981'],['落日橘','#f97316'],['樱桃红','#f43f5e']];
  const bar='<div class="presetRow" role="group" aria-label="推荐主题主色">'+presets.map(([name,hex])=>'<button type="button" class="presetDot'+(palette.accent.toLowerCase()===hex?' on':'')+'" data-act="presetColor" data-val="'+hex+'" title="切换为'+name+'"><i style="background:'+hex+'"></i><span>'+name+'</span></button>').join('')+'</div>';
  return '<form class="box colors" data-form="palette"><div class="row wrap"><h3 class="grow">配色</h3>'+btn('resetColors','恢复黑金','bare')+'<button class="solid">保存配色</button></div>'+bar+'<div class="swatches">'+
    Object.entries({accent:'插件主色',yes:'关注了你',no:'未回关我'}).map(([k,n])=>'<label style="background:'+palette[k]+';color:'+Flow.ink(palette[k])+'">'+n+'<input aria-label="'+n+'" type="color" name="'+k+'" value="'+palette[k]+'"></label>').join('')+
    '</div></form>';
}
function toggle(k,label,desc){
  return '<div class="row item"><div class="grow"><strong>'+label+'</strong><p class="sub">'+desc+'</p></div><button role="switch" aria-label="'+label+'" aria-checked="'+!!(k==='profiles'?state.profiles!==false:k==='quiet'?state.quiet>Date.now():state[k])+'" class="toggle" data-act="option" data-val="'+k+'"></button></div>';
}
function settings(){
  const quiet=state.quiet>Date.now();
  return '<div class="narrow stack"><h1>设置</h1><p class="sub">'+(state.shade?'录屏遮挡中':'当前账号 @'+me)+' · 数据保存在本机浏览器</p><div class="row item"><strong class="grow">显示主题</strong>'+sel('theme',[['auto','跟随系统'],['light','浅色'],['dark','深色']],state.theme,'显示主题')+'</div>'+
  colorSettings()+toggle('badges','关注高亮','标出关注了你的人，在自己的关注列表中提示可能未回关的人')+
  '<section class="box stack">'+toggle('profiles','博主画像','悬停、聚焦或点按标签查看依据。仅统计看到的样本，按当前账号在本机记录，关闭后停止采集。')+
  '<div class="row wrap"><small class="grow">近 30 天，最多 200 位博主，每人 20 条。仅供参考。</small>'+btn('clearProfiles','清空画像记录','bare')+'</div></section>'+
  monitorSettings()+tuning()+[['quiet','勿扰一小时',quiet?'隐藏通知数字至 '+new Date(state.quiet).toLocaleTimeString():'隐藏 X 通知角标和标题计数'],['shade','录屏遮挡','模糊页面上识别到的本人资料，录屏前仍需检查画面'],['composer','输入优化','在发帖框旁显示排版预览，可复制结果'],['keys','详情页快捷键','1 回复 · 2 打开引用菜单 · 3 点赞 · 4 原生书签。后两项先确认。']].map(args=>toggle(...args)).join('')+
  '<div class="muted">按 Alt / Option + Shift + X 打开阅读器，Esc 关闭。中英翻译在本机运行。首次可能需要 Chrome 下载语言包，也可在原帖使用 X 翻译。</div></div>';
}
function write(){
  return '<div class="stack"><h2>排版预览</h2><small>只修改下方副本。复制后由你粘贴回 X。</small><textarea aria-label="排版副本" rows="8">'+e(draft)+'</textarea><div class="tabs">'+btn('clean','清除格式')+btn('split','按标点换行')+btn('undo','恢复原稿','bare')+'</div>'+btn('copy','复制结果','solid')+'</div>';
}
function users(s){return [...new Set(s.split(/[\s，,；;]+/).map(t=>t.replace(/^@/,'').toLowerCase()).filter(Desk.valid))]}
root.addEventListener('submit',ev=>{
  ev.preventDefault();
  const f=ev.target,v=new FormData(f),list=users(String(v.get('users')||''));
  if(f.dataset.form==='palette')return safely(edit({kind:'palette',colors:Object.fromEntries(v)}).then(()=>toast('已保存配色')));
  if(f.dataset.form==='quickName')return safely(nameGroup(String(v.get('label')),f.dataset.id));
  if(f.dataset.form==='quickAdd'){
    if(!list.length)return toast('请输入有效的 X 账号');
    return safely(edit({kind:'bulk',id:f.dataset.id,users:list}).then(()=>{dock();const input=$('.flyout [name=users]');if(input)input.value=''}));
  }
  if(f.dataset.form==='pulse'){
    const config={skin:PickSkins.normalize(v.get('skin')),trending:Number(v.get('trending')),viral:Number(v.get('viral')),show:v.has('show'),inline:v.has('inline'),only:v.has('only'),limit:Number(v.get('limit'))};
    return safely(edit({kind:'pulse',config}).then(()=>toast('已保存流速设置')));
  }
  if(f.dataset.form==='limit')return safely(edit({kind:'threshold',...Object.fromEntries(v)}));
  if(f.dataset.form==='new')safely(edit({kind:'group',name:String(v.get('label')),user:target}));
  else if(!list.length)toast('请输入有效的 X 账号');
  else safely(edit({kind:'bulk',id:f.dataset.id,users:list}));
});
root.addEventListener('input',ev=>{
  const el=ev.target,key=el.dataset.field;
  if(el.type==='color'){el.parentElement.style.background=el.value;el.parentElement.style.color=Flow.ink(el.value);return}
  if(!key)return;
  if(key.startsWith('mode-'))safely(edit({kind:'mode',id:key.slice(5),value:el.value}));
  else if(['theme','layout'].includes(key))safely(edit({kind:'option',key,value:el.value}));
  else{(view==='people'?relations:filter)[key]=el.value;offset=60;results()}
});
root.addEventListener('change',ev=>{
  const el=ev.target;
  if(el.name==='skin'&&el.form?.dataset.form==='pulse'){
    el.form.querySelector('.kp-samples').innerHTML=PickSkins.samples(el.value);
  }
  if(el.dataset.member)safely(edit({kind:'member',id:el.dataset.member,user:target,on:el.checked}));
});
async function translate(id,b){
  if(translations.has(id)){translations.delete(id);results();return}
  const source=postById(id)?.text,owner=me,current=route;
  if(!source)return toast('没有可翻译的文字');
  const targetLanguage=/[\u4e00-\u9fff]/.test(source)?'en':'zh';
  const pair={sourceLanguage:targetLanguage==='zh'?'en':'zh',targetLanguage};
  b.disabled=true;b.textContent='翻译中';
  let model;
  try{
    if(!globalThis.Translator)throw Error();
    const availability=await Translator.availability(pair);
    if(availability==='unavailable')throw Error();
    if(availability!=='available'&&!confirm('允许 Chrome 初始化本机中英翻译？如缺少语言包，Chrome 将联网下载。译文在本机生成。'))return;
    b.textContent='准备模型';
    model=await Translator.create(pair);
    const text=await model.translate(source);
    if(owner===me&&current===route){translations.set(id,text);if(view==='reader')results()}
  }catch{toast('本机中英翻译模型未就绪，请打开原帖使用 X 翻译')}
  finally{model?.destroy();b.disabled=false;b.textContent='翻译'}
}
async function click(b){
  const a=b.dataset.act,v=b.dataset.val;
  const g=state.groups.find(x=>x.id===v);
  if(a==='resetColors')return edit({kind:'palette',colors:Flow.defaults});
  if(a==='presetColor'&&/^#[0-9a-f]{6}$/i.test(v))return edit({kind:'palette',colors:{...palette,accent:v}}).then(()=>toast('已切换主题主色'));
  if(a==='compact'||a==='groupDock'){
    const next=a==='compact'?'quick':'groups';
    compact=!compact&&(mode===next||(a==='groupDock'&&mode==='tools'));mode=next;renaming=false;dock();
    $(compact?'[data-act='+a+']':mode==='groups'?'.flyout [name=label]':'.flyout .satellite,.flyout .emptyStar')?.focus({preventScroll:true});
  }
  if(a==='toolMenu'||a==='backGroups'||a==='backOrbit'){
    mode=a==='toolMenu'?'tools':'groups';dock();
    $('.flyout [name=label],.toolFly .quickGrid button')?.focus({preventScroll:true});
  }
  if(a==='quickStar'&&!state.stars.includes(v))await toggleStar(v);
  if(a==='selectGroup'||a==='quickRename'||a==='endRename'){
    const activeId=(state.groups.find(x=>x.id===groupId)||state.groups[0])?.id||'';
    if(a==='selectGroup'){
      if(v&&v===activeId)groupOpen=!groupOpen;
      else{if(v)groupId=v;groupOpen=true}
      renaming=false;
    }else{
      if(v)groupId=v;
      if(a==='quickRename')groupOpen=true;
      renaming=a==='quickRename';
    }
    dock();
    if(renaming){const f=$('.flyout [name=label]');f?.focus();f?.select()}
  }
  if(a==='suggestGroup')await nameGroup(v);
  if(a==='page'){if(v==='reader'&&b.closest('.flyout'))filter={term:''};open(v)}
  if(a==='marked')await showSaved();
  if(a==='library'){compact=true;dock();await archive()}
  if(a==='file'&&postById(v))await archive(enrich(postById(v)));
  if(a==='copyMD'&&postById(v))await copyPost(postById(v));
  if(a==='classic'){await chrome.runtime.sendMessage({channel:'pick-monitor-settings'})}
  if(a==='rankGrid'){filter={sort:ranking,term:''};open('reader')}
  if(a==='rankSort'){ranking=v;render()}
  if(a==='only'){await edit({kind:'pulse',config:{only:!config().only}})}
  if(a==='locate'){
    const post=posts.get(v);if(!post)return;
    const row=all(Site.postSelector).find(x=>Site.status(x)?.id===v);
    if(row){close();shown.add(v);reveal(row,v,false);row.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});row.setAttribute('data-pick-located','');setTimeout(()=>row.removeAttribute('data-pick-located'),1800)}
    else window.open(uri(post),'_blank','noopener,noreferrer');
  }
  if(a==='hits'){filter.hits=!filter.hits;render()}
  if(a==='close')close();
  if(a==='pick'){sourcePost=null;open('pick',v)}
  if(a==='native')await nativeMenu(target);
  if(a==='star')await toggleStar(v);
  if(a==='up'||a==='down')await edit({kind:'move',user:v,by:a==='up'?-1:1});
  if(a==='pause')await edit({kind:'option',key:'pause',value:!state.pause});
  if(a==='clearProfiles'&&confirm('清空当前账号的博主画像样本？清空后将先关闭画像，可随时重新开启。')){
    const owner=me;
    await edit({kind:'option',key:'profiles',value:false});
    await Profiles.clear(owner);toast('已清空画像记录');
  }
  if(a==='option')await edit({kind:'option',key:v,value:v==='profiles'?state.profiles===false:v==='quiet'?state.quiet<=Date.now():!state[v]});
  if(a==='out'||a==='quickOut'){
    const [id,user]=v.split(':');
    await edit({kind:'member',id,user,on:false});
    if(a==='quickOut'){dock();toast('已移出 @'+user)}
  }
  if(a==='remove'&&g&&confirm('删除本机分组「'+g.name+'」及分组内 '+g.members.length+' 条成员关联？不会改变 X 名单。'))await edit({kind:'remove',id:v});
  if(a==='rename'&&g){const name=prompt('修改分组名称',g.name);if(name)await edit({kind:'group',id:v,name})}
  if(a==='liveGroup'&&g){
    const q=Flow.queries(g)[0];
    if(!q)return toast('先在分组里添加博主');
    location.assign(Flow.search(q));return;
  }
  if(a==='byGroup'){filter={term:'',group:v};open('reader')}
  if(a==='bulk'&&g){
    const list=[...new Set(people.size?[...people.keys()]:[...posts.values()].map(x=>x.user))].filter(u=>!g.members.includes(u));
    if(!list.length)return toast('本页没有新的可导入作者');
    if(confirm('将本页 '+list.length+' 位'+(people.size?'列表成员':'帖子作者')+'加入本地组「'+g.name+'」？\n'+list.slice(0,8).map(u=>'@'+u).join(' ')+(list.length>8?' …':'')))await edit({kind:'bulk',id:v,users:list});
  }
  if(a==='more'){offset+=60;results()}
  if(a==='saved'){filter.saved=!filter.saved;render();if(filter.saved)await refreshShelf(true)}
  if(a==='save')await toggleMark(postById(v));
  if(a==='translate')await translate(v,b);
  if(a==='expand'){const p=b.parentElement.querySelector('p');b.textContent=p.classList.toggle('fold')?'展开全文':'收起'}
  if(a==='reset'){filter={term:''};render()}
  if(a==='record'){
    const part=location.pathname.toLowerCase().split('/');
    if(part[1]!==me||!['followers','following','verified_followers'].includes(part[2]))return toast('请先打开你自己的关注或粉丝页');
    if(!people.size)return toast('当前没有识别到用户，请向下浏览后再试');
    await edit({kind:'people',rows:[...people.values()]});toast('已合并本页 '+people.size+' 条记录');
  }
  if(a==='resetPeople'&&state.people.length&&confirm('清空本机当前账号的 '+state.people.length+' 条关系记录？不会改变 X 关系。'))await edit({kind:'resetPeople'});
  if(a==='clean'||a==='split')$('textarea').value=Desk.format($('textarea').value,a);
  if(a==='undo')$('textarea').value=draft;
  if(a==='copy'){
    const el=$('textarea');el.focus();el.select();
    try{await navigator.clipboard.writeText(el.value);toast('已复制，可回到 X 粘贴')}
    catch{toast(document.execCommand('copy')?'已复制':'已选中，请按 ⌘C 复制')}
  }
}
root.addEventListener('click',ev=>{
  if(ev.target.matches('.veil'))close();
  const b=ev.target.closest('button[data-act]');if(b&&(!['file','copyMD','quickStar','liveGroup'].includes(b.dataset.act)||ev.isTrusted))safely(click(b));
});
document.addEventListener('keydown',ev=>{
  if(!ev.isTrusted||ev.isComposing||ev.repeat||ev.defaultPrevented)return;
  if(!compact&&!root.activeElement?.matches('input')&&['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(ev.key)){
    const buttons=all('.flyout a,.flyout button',root);
    buttons[(buttons.indexOf(root.activeElement)+(['ArrowUp','ArrowLeft'].includes(ev.key)?-1:1)+buttons.length)%buttons.length]?.focus();
    ev.preventDefault();ev.stopPropagation();return;
  }
  if(!compact&&ev.key==='Escape'){compact=true;dock();$(mode==='quick'?'[data-act=compact]':'[data-act=groupDock]').focus();return}
  if(view){
    if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();close()}
    else if(ev.key==='Tab'&&view!=='rank'){
      const f=all('.sheet :is(button:not(:disabled),a,input,select,textarea)',root).filter(x=>x.getClientRects().length);
      if(ev.shiftKey&&root.activeElement===f[0]){ev.preventDefault();f.at(-1)?.focus()}
      else if(!ev.shiftKey&&root.activeElement===f.at(-1)){ev.preventDefault();f[0]?.focus()}
    }
    return;
  }
  if(root.activeElement?.matches('input,textarea,select')||ev.target.closest?.('input,textarea,select,[contenteditable=true],[role=textbox]'))return;
  if(ev.code==='KeyX'&&ev.altKey&&ev.shiftKey){ev.preventDefault();open('reader');return}
  if(one('[role=dialog],[role=menu]')||!ready||!state.keys||ev.altKey||ev.shiftKey||ev.ctrlKey||ev.metaKey||!/^[1-4]$/.test(ev.key)||!location.pathname.includes('/status/'))return;
  ev.preventDefault();ev.stopPropagation();const msg=Site.shortcut(ev.key);if(msg)toast(msg);
},true);
const toolIcons={
  favorite:paths.stars,pick:paths.groups,clip:paths.library,
  later:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
  copy:'M9 9h11v12H9zM15 6V3H4v12h2'
};
function action(container,id,label,fn,anchor=null,info=''){
  const inline=container.matches('kears-tools,kears-article-tools');
  let el=Array.from(container.querySelectorAll('kears-action[data-tool="'+id+'"]')).find(n=>!inline||n.parentElement===container);
  if(el&&!el.shadowRoot){el.remove();el=null}
  if(!el){
    el=document.createElement('kears-action');el.dataset.tool=id;
    const r=el.attachShadow({mode:'open'});
    r.innerHTML='<style>button{display:inline-flex;align-items:center;justify-content:center;gap:4px;font:600 12px/1.35 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;color:var(--pick-button-ink,#0f1419);background:var(--pick-button-bg,transparent);border:1px solid var(--pick-button-edge,rgba(15,20,25,.16));padding:5px 11px;border-radius:9999px;white-space:nowrap;cursor:pointer;transition:background .14s ease,border-color .14s ease,color .14s ease,transform .12s ease}button:hover{background:var(--pick-button-hover,rgba(197,151,65,.14));border-color:var(--pick-button-edge-hover,rgba(197,151,65,.46));color:var(--pick-button-ink-hover,var(--pick-button-ink,#0f1419))}button:active{transform:scale(.96)}button:focus-visible{outline:2px solid #c59741;outline-offset:2px}button:disabled{cursor:default;opacity:.75;transform:none}button.tool{padding:4px 8px;min-height:28px;font-size:12px;font-weight:540;border-color:transparent;background:transparent;color:var(--pick-secondary,#536471)}button.tool:hover,button.tool.on{color:var(--pick-accent,#926819);background:var(--pick-tint,rgba(197,151,65,.13));border-color:transparent}button.tool.clip{color:var(--pick-secondary,#536471);background:transparent;padding-inline:8px}button.tool.clip:hover{color:var(--pick-accent,#926819);background:var(--pick-tint,rgba(197,151,65,.13))}button.tool:active{opacity:.7}button.tool.favorite.on{color:var(--pick-star,#9b680b);background:var(--pick-tint,rgba(197,151,65,.15))}button.tool.favorite.on svg{fill:currentColor}button.tool.later.on svg{fill:currentColor}button.tool:disabled{color:var(--pick-accent,#926819)}@media(max-width:600px){button.tool{gap:3px;font-size:11.5px;min-height:30px;padding-inline:5px}button.tool.clip{padding-inline:6px}}@media(pointer:coarse){button{min-height:36px}}</style><button type="button"></button>';
    el.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();if(!['clip','copy','favorite','location'].includes(id)||ev.isTrusted)el.run?.()},true);
    if(anchor?.matches('[data-testid=User-Name]'))anchor.append(el);else if(anchor)anchor.after(el);else container.append(el);
  }
  const b=el.shadowRoot.querySelector('button');
  if(b.dataset.label!==label||b.title!==info){
    b.dataset.label=label;b.title=info;b.setAttribute('aria-label',info||label);
    if(inline){
      b.className='tool '+id;
      b.innerHTML=(toolIcons[id]?'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+toolIcons[id]+'"/></svg>':'')+e(label);
    }else b.textContent=label;
  }
  el.run=fn;b.disabled=!fn;return b;
}
// Use a separate button and a separate click target from X's native Follow action.
const starControls=new WeakMap(),pendingStars=new Set();
function isStickyHeader(el,boundary){
  for(let n=el;n&&n!==boundary&&n!==document.body;n=n.parentElement){
    const pos=getComputedStyle(n).position;
    if(pos==='sticky'||pos==='fixed')return true;
  }
  return false;
}
function isDarkSurface(el){
  const m=getComputedStyle(el).color.match(/\d+/g);
  return Number(m?.[0])>150;
}
function profileIdentity(c){
  if(c.matches('[data-testid="UserName"]')){
    const name=Site.handle(c);
    if(name)return name;
    const path=location.pathname.match(/^\/(\w{1,15})(?:\/(?:with_replies|media|highlights|articles|likes))?\/?$/i);
    return path&&!/^(home|explore|settings|messages|notifications|i|search|compose)$/i.test(path[1])?path[1].toLowerCase():'';
  }
  return Site.handle(c);
}
function profileStar(c,u){
  let host=starControls.get(c);
  if(!u||!Desk.valid(u)||u===me){host?.remove();starControls.delete(c);return}
  const profile=c.matches('[data-testid="UserName"]');
  let target=c;
  if(profile){
    const area=c.closest('[data-testid="primaryColumn"],main')||c.parentElement;
    const avatar=area&&all('[data-testid^="UserAvatar-Container-"]',area).find(n=>!n.closest('article,[data-testid="UserCell"],[data-testid="HoverCard"],[role="tooltip"]')&&n.dataset.testid.toLowerCase()==='useravatar-container-'+u);
    if(avatar)rememberFace(avatar,u);
    const matchBtn=scope=>all('[data-testid="userActions"],[data-testid$="-follow"],[data-testid$="-unfollow"]',scope).find(n=>!n.closest('article,[data-testid="UserCell"],[data-testid="HoverCard"],[role="tooltip"],[data-testid="sidebarColumn"]')&&!isStickyHeader(n,area));
    let row=null;
    for(let p=c.parentElement;p&&p!==area&&!row;p=p.parentElement){
      if(!isStickyHeader(p,area))row=matchBtn(p);
    }
    if(!row&&area)row=matchBtn(area);
    if(row)target=row;
  }else{
    const native=one('[data-testid$="-follow"],[data-testid$="-unfollow"],[data-testid="userActions"]',c);
    if(native)target=native;
  }
  if(!host){
    host=document.createElement('kears-star');starControls.set(c,host);
    const dom=host.attachShadow({mode:'open'});
    dom.innerHTML='<style>button{display:grid;place-items:center;box-sizing:border-box;height:34px;width:34px;padding:0;border-radius:9999px;cursor:pointer;color:#536471;background:#ffffff;border:1px solid #cfd9de;transition:background .15s,border-color .15s,color .15s,transform .14s}button:hover{color:#9a6b14;background:rgba(197,151,65,.12);border-color:rgba(197,151,65,.55)}button.night{color:#cfd9de;background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.22)}button.night:hover{color:#f1cb73;background:rgba(197,151,65,.18);border-color:rgba(226,192,112,.6)}button:active{transform:scale(.9)}button:focus-visible{outline:2px solid #c59741;outline-offset:2px}button[aria-pressed=true],button.night[aria-pressed=true]{color:#f2cb72;background:#141518;border-color:rgba(212,175,100,.68)}button[aria-pressed=true]:hover,button.night[aria-pressed=true]:hover{background:#1d1e22;border-color:#e4be6c}button[aria-pressed=true] svg{fill:currentColor}button:disabled{cursor:wait}@media(prefers-reduced-motion:reduce){button{transition:none}}</style><button type="button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"><path d="'+paths.stars+'"/></svg></button>';
    for(const t of ['pointerdown','mousedown','touchstart','keydown','keyup'])host.addEventListener(t,ev=>ev.stopPropagation());
    host.addEventListener('click',ev=>{
      ev.preventDefault();ev.stopPropagation();
      const user=host.dataset.user;
      if(!ev.isTrusted||!c.isConnected||profileIdentity(c)!==user||Site.owner()!==me){schedule();return}
      rememberFace(c,user);
      safely(toggleStar(user));
    },true);
  }
  host.dataset.user=u;
  const b=host.shadowRoot.querySelector('button');
  const on=state.stars.includes(u),hint=(on?'取消特别关注':'加入特别关注')+' @'+u;
  b.classList.toggle('night',isDarkSurface(c));
  b.title=hint;b.setAttribute('aria-label',hint);b.setAttribute('aria-pressed',String(on));b.disabled=pendingStars.has(u);
  if(target!==c){
    let anchor=target.closest('button,a,[role=button]')||target;
    if(anchor.contains(c))anchor=target;
    // Climb out of vertical/single-child wrappers (like X's placementTracking in HoverCard)
    // until reaching the horizontal flex row so the star sits directly to the LEFT of Following.
    const limit=profile?(c.closest('[data-testid="primaryColumn"],main')||document.body):c;
    while(anchor.parentElement&&anchor.parentElement!==limit){
      const p=anchor.parentElement,ps=getComputedStyle(p);
      const siblings=Array.from(p.children).filter(n=>n!==host).length;
      const isCol=ps.display.includes('flex')&&ps.flexDirection==='column';
      const isWrap=p.matches('[data-testid="placementTracking"]')||siblings<=1;
      if((isCol||isWrap)&&!p.contains(c))anchor=p;
      else break;
    }
    if(anchor.parentElement&&anchor.previousElementSibling!==host)anchor.before(host);
    const parent=host.parentElement;
    if(parent){
      const ps=getComputedStyle(parent);
      const prev=host.previousElementSibling;
      const pushRight=ps.display.includes('flex')&&ps.flexDirection!=='column'&&ps.justifyContent==='space-between'&&!!prev&&!prev.matches('button,kears-star,[data-testid="userActions"]');
      if(pushRight)host.dataset.pushRight='1';
      else host.removeAttribute('data-push-right');
    }
  }else{
    host.removeAttribute('data-push-right');
    const before=one('kears-action[data-tool=pick]',c);
    if(host.parentElement!==c||before?.parentElement===c&&host.nextElementSibling!==before)c.insertBefore(host,before?.parentElement===c?before:null);
  }
  return host;
}
async function toggleStar(u){
  if(pendingStars.has(u))return;
  const owner=me,adding=!state.stars.includes(u);
  pendingStars.add(u);
  try{
    await saveStar(u);
    if(me===owner)toast(adding?'★ 已特别关注 @'+u+'，点发帖旁的 ＋ 查看':'已取消特别关注 @'+u);
  }finally{pendingStars.delete(u);schedule()}
}

function saveStar(u){
  return edit({kind:'star',user:u,on:!state.stars.includes(u),face:faces.get(u)});
}
function rememberFace(node,u){
  const img=all('img[src^="https://pbs.twimg.com/profile_images/"]',node).find(el=>{
    const owner=el.closest('[data-testid^="UserAvatar-Container-"]');
    return owner?owner.dataset.testid.toLowerCase()==='useravatar-container-'+u:el.closest('a')?.pathname?.toLowerCase()==='/'+u;
  });
  if(img&&(faces.size<600||faces.has(u)||state.stars.includes(u)))faces.set(u,img.src);
  else if(node.matches('[data-testid="UserName"]')){
    const img=all('a[href$="/photo"] img, [data-testid^="UserAvatar-Container-"] img').find(x=>!x.closest('article,[data-testid="UserCell"],[role=tooltip],[data-testid="HoverCard"]')&&x.closest('a')?.pathname?.toLowerCase()==='/'+u+'/photo');
    if(img?.src.startsWith('https://pbs.twimg.com/profile_images/'))faces.set(u,img.src);
  }
}
async function copyPost(x){
  if(x.partial){x=await completePost(x);if(!x)return}
  const lines=['[@'+x.user+']('+uri(x)+')',x.text];
  if(x.quote)lines.push('> '+x.quote.replace(/\n/g,'\n> '));
  if(x.images.length)lines.push(...x.images.map((url,i)=>'![配图 '+(i+1)+']('+url+')'));
  if(x.partial)lines.push('> 正文可能折叠，请查看原帖。');
  try{await navigator.clipboard.writeText(lines.filter(Boolean).join('\n\n'));toast(x.partial?'已复制可见部分，请核对原帖':'已复制 Markdown')}
  catch{draft=lines.filter(Boolean).join('\n\n');open('write');$('textarea')?.select();toast('自动复制未获允许，正文已选中，按 ⌘C 复制')}
}
function tweetTools(a,x){
  const own=s=>all(s,a).find(n=>n.closest(Site.postSelector)===a);
  let bar=own('kears-tools');
  let after=all('[role="group"]',a).find(n=>n.closest(Site.postSelector)===a&&one('[data-testid="reply"],[data-testid="like"],[data-testid="unlike"],[data-testid="bookmark"],a[href*="/analytics"]',n));
  if(after){
    while(after.parentElement&&after.parentElement!==a){
      const style=getComputedStyle(after.parentElement);
      if(!style.display.includes('flex')||style.flexDirection!=='row')break;
      after=after.parentElement;
    }
  }
  if(!bar){bar=document.createElement('kears-tools');bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','推文快捷操作')}
  if(after&&after.nextElementSibling!==bar)after.after(bar);
  else if(!after&&!bar.isConnected)a.append(bar);
  const color=getComputedStyle(a).color.match(/\d+/g);
  bar.toggleAttribute('night',Number(color?.[0])>150);
  bar.style.setProperty('--pick-accent','color-mix(in srgb,'+palette.accent+' 63%,'+(bar.hasAttribute('night')?'white':'black')+')');
  bar.style.setProperty('--pick-tint',palette.accent+'1a');
  rememberFace(a,x.user);
  const star=state.stars.includes(x.user),marked=marks.has(x.id);
  const n=state.groups.filter(g=>g.members.includes(x.user)).length;
  const run=fn=>()=>{if(Site.status(a)?.id!==x.id||Site.owner()!==me){schedule();return}fn()};
  const favorite=action(bar,'favorite',star?'已特关':'特关',run(()=>safely(toggleStar(x.user))),null,(star?'取消特别关注':'特别关注')+' @'+x.user);
  favorite.classList.toggle('on',star);favorite.setAttribute('aria-pressed',String(star));
  action(bar,'pick',n?'分组 '+n:'分组',run(()=>{sourcePost=a;open('pick',x.user)}),null,'管理 @'+x.user+' 的分组').classList.toggle('on',n>0);
  const later=action(bar,'later',marked?'已收藏':'收藏',run(()=>safely(toggleMark(x))),null,marked?'取消本机收藏':'收藏到本机，刷新后保留');
  later.classList.toggle('on',marked);later.setAttribute('aria-pressed',String(marked));
  action(bar,'copy','复制 MD',run(()=>safely(copyPost(x))),null,'复制 Markdown，含原帖和配图链接');
  action(bar,'clip',saving.has(x.id)?'保存中':'存素材',run(()=>safely(archive(enrich(x)))),null,'保存 Markdown 和配图到本机');
  const detail=location.pathname.split('/')[3]===x.id;
  const lead=detail&&(own('[data-testid="twitterArticleReadView"],[data-testid="twitterArticleRichTextView"]')||(x.text.length>500&&own('[data-testid="tweetText"]')));
  let top=own('kears-article-tools');
  if(lead&&!lead.closest('a')){
    if(!top){top=document.createElement('kears-article-tools');top.setAttribute('role','toolbar');top.setAttribute('aria-label','文章工具')}
    if(lead.previousElementSibling!==top)lead.before(top);
    top.toggleAttribute('night',bar.hasAttribute('night'));
    action(top,'copy','复制全文 MD',run(()=>safely(copyPost(x))),null,'复制全文 Markdown');
    action(top,'clip',saving.has(x.id)?'保存中':'存素材',run(()=>safely(archive(enrich(x)))),null,'保存全文和配图');
    action(top,'location','设置目录',run(()=>safely(archive())),null,'选择本地文件夹或查看保存记录');
  }else top?.remove();
  const measured=enrich(x);
  if(measured.hit)action(bar,'hot','曝光 '+ +measured.ratio.toFixed(1)+'×',null);
  else one('kears-action[data-tool=hot]',bar)?.remove();
}
function bookmarkBadge(a,x){
  const own=s=>all(s,a).find(n=>n.closest(Site.postSelector)===a);
  const btn=own('[data-testid="bookmark"],[data-testid="removeBookmark"]');
  if(!btn)return;
  const existing=one('kears-bm-count',btn);
  // Skip when classic X Monitor already injects its counter or X natively shows a count (detail page).
  if(one('.xvm-bookmark-count',btn)){existing?.remove();return}
  const nativeText=Array.from(btn.childNodes).some(n=>{
    if(n.nodeName==='KEARS-BM-COUNT')return false;
    if(n.nodeType===3)return /\d/.test(n.textContent);
    if(n.nodeType!==1)return false;
    const clone=n.cloneNode(true);
    clone.querySelectorAll('kears-bm-count').forEach(k=>k.remove());
    return /\d/.test(clone.textContent);
  });
  if(nativeText){existing?.remove();return}
  const val=bookmarkAdjust.has(x.id)?bookmarkAdjust.get(x.id):x.bookmarks;
  if(!Number.isFinite(val)||val<=0){existing?.remove();return}
  const label=Pulse.fmt(val);
  const el=existing||document.createElement('kears-bm-count');
  el.setAttribute('aria-hidden','true');
  if(el.textContent!==label)el.textContent=label;
  const inner=btn.querySelector(':scope > div')||btn;
  if(el.parentElement!==inner)inner.append(el);
}
function formatViewCount(n){
  if(!Number.isFinite(n)||n<0)return '';
  const zh=/^zh/i.test(document.documentElement.lang||'');
  if(zh){
    if(n>=1e8)return +(n/1e8).toFixed(n>=1e9?0:1)+'亿';
    if(n>=1e4)return +(n/1e4).toFixed(n>=1e5?0:1)+'万';
    return Math.round(n).toLocaleString('en-US');
  }
  if(n>=1e6)return +(n/1e6).toFixed(n>=1e7?0:1)+'M';
  if(n>=1e3)return +(n/1e3).toFixed(n>=1e4?0:1)+'K';
  return String(Math.round(n));
}
function viewBadge(a,x){
  const own=s=>all(s,a).find(n=>n.closest(Site.postSelector)===a);
  const existing=own('kears-view-count');
  const bar=all('[role="group"]',a).find(n=>n.closest(Site.postSelector)===a&&one('[data-testid="reply"],[data-testid="like"],[data-testid="unlike"],[data-testid="bookmark"],[data-testid="removeBookmark"]',n));
  if(!bar){existing?.remove();return}
  const nativeView=all('a[href*="/analytics"]:not([data-kears-views]),[data-testid="viewCount"]',a)
    .find(n=>n.closest(Site.postSelector)===a&&!n.closest('kears-view-count'));
  const detail=location.pathname.split('/')[3]===x.id;
  if(nativeView||detail){existing?.remove();return}
  if(!Number.isFinite(x.views)||x.views<=0){existing?.remove();return}
  const likeBtn=one('[data-testid="like"],[data-testid="unlike"]',bar)||one('[data-testid="retweet"],[data-testid="unretweet"]',bar)||one('[data-testid="reply"]',bar);
  const likeSlot=likeBtn&&Array.from(bar.children).find(ch=>ch.contains(likeBtn));
  if(!likeSlot){existing?.remove();return}
  const label=formatViewCount(x.views);
  if(!label){existing?.remove();return}
  const href='/'+x.user+'/status/'+x.id+'/analytics';
  const title=x.views.toLocaleString('zh-CN')+' 次观看 · 点击查看推文数据';
  let el=existing;
  if(!el){
    el=document.createElement('kears-view-count');
    el.innerHTML='<a data-kears-views="1" role="link"><span class="kears-view-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="18.75" height="18.75" fill="currentColor"><path d="M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z"/></svg></span><span class="kears-view-num"></span></a>';
    el.querySelector('a').addEventListener('click',ev=>ev.stopPropagation());
  }
  const linkEl=el.querySelector('a');
  const numEl=el.querySelector('.kears-view-num');
  if(linkEl.getAttribute('href')!==href)linkEl.setAttribute('href',href);
  if(linkEl.getAttribute('aria-label')!==title){linkEl.setAttribute('aria-label',title);linkEl.setAttribute('title',title)}
  if(numEl.textContent!==label)numEl.textContent=label;
  const sample=one('[data-testid="reply"],[data-testid="retweet"],[data-testid="unretweet"]',bar)||likeBtn;
  const ink=sample?getComputedStyle(sample).color:'';
  if(ink&&ink!=='rgb(249, 24, 128)'&&ink!=='rgb(0, 186, 124)')el.style.color=ink;
  else el.style.color=isDarkSurface(a)?'rgb(113, 118, 123)':'rgb(83, 100, 113)';
  if(likeSlot.nextElementSibling!==el)likeSlot.after(el);
}
document.addEventListener('click',ev=>{
  const b=ev.target?.closest?.('[data-testid="bookmark"],[data-testid="removeBookmark"]');
  if(!b)return;
  const a=b.closest(Site.postSelector),st=a&&Site.status(a);
  if(!st)return;
  const base=bookmarkAdjust.has(st.id)?bookmarkAdjust.get(st.id):(posts.get(st.id)?.bookmarks??0);
  const delta=b.getAttribute('data-testid')==='removeBookmark'?-1:1;
  bookmarkAdjust.set(st.id,Math.max(0,(Number.isFinite(base)?base:0)+delta));
  setTimeout(schedule,0);
},true);

function addPerson(c,u,anchor){
  if(!u||u===me)return;
  rememberFace(c,u);
  const n=state.groups.filter(g=>g.members.includes(u)).length;
  const button=action(c,'pick',(n?'分组 '+n:'＋ 分组'),()=>{sourcePost=c.closest('article');open('pick',u)},anchor);
  const night=isDarkSurface(c);
  if(n>0){
    button.style.setProperty('--pick-button-bg','color-mix(in srgb,'+palette.accent+' '+(night?'20%':'14%')+','+(night?'#111317':'#ffffff')+')');
    button.style.setProperty('--pick-button-edge','color-mix(in srgb,'+palette.accent+' '+(night?'52%':'40%')+','+(night?'#111317':'#ffffff')+')');
    button.style.setProperty('--pick-button-ink','color-mix(in srgb,'+palette.accent+' 64%,'+(night?'#fff5dc':'#1f1503')+')');
  }else{
    button.style.setProperty('--pick-button-bg',night?'rgba(255,255,255,.04)':'#ffffff');
    button.style.setProperty('--pick-button-edge',night?'rgba(255,255,255,.22)':'#cfd9de');
    button.style.setProperty('--pick-button-ink',night?'#e7e9ea':'#0f1419');
  }
  button.style.setProperty('--pick-button-hover','color-mix(in srgb,'+palette.accent+' '+(night?'22%':'14%')+','+(night?'#111317':'#ffffff')+')');
  button.style.setProperty('--pick-button-edge-hover','color-mix(in srgb,'+palette.accent+' 58%,transparent)');
  button.style.setProperty('--pick-button-ink-hover','color-mix(in srgb,'+palette.accent+' 70%,'+(night?'#fff5dc':'#1f1503')+')');
}
function reveal(a,key,hide){
  const old=one(':scope > kears-reveal',a);
  if(!hide){a.removeAttribute('data-kd-filtered');old?.remove();return}
  a.setAttribute('data-kd-filtered','');
  const el=old||document.createElement('kears-reveal');
  if(!old)a.append(el);
  action(el,'show','已过滤 · 显示这条',()=>{shown.add(key);schedule()});
}
function reset(){
  Profiles.reset();
  Stream.reset();
  compact=true;faces.clear();bookmarkAdjust.clear();
  sourcePost=null;posts.clear();people.clear();shown.clear();translations.clear();filter={term:''};relations={term:''};
  close();
  lastRanking='';Signals.hide();
  all('kears-action,kears-star,kears-tools,kears-article-tools,kears-reveal,kears-velocity,kears-bm-count,kears-view-count').forEach(n=>n.remove());
  for(const a of all('[data-kd-filtered]'))a.removeAttribute('data-kd-filtered');
  Site.privacy('',false,false);
}
async function scan(){
  if(!chrome.runtime?.id){
    if(!staleNotified){staleNotified=true;toast('KEARS Pick 已更新，请刷新当前 X 页面（⌘R）生效')}
    return;
  }
  const who=Site.owner(),path=location.pathname+(location.pathname==='/search'?location.search:'');
  if(who!==me){
    Profiles.begin('',false,schedule);
    if(me)netMetrics.clear();
    reset();counts.clear();marks.clear();shelf.clear();shelfTicket++;markReady=false;groupId='';me=who;state=Desk.fresh();ready=false;$('#dock').hidden=true;$('#dock').style.display='none';
    const ticket=++loading;
    if(!me)return;
    const key='desk:'+me;
    const data=await chrome.storage.local.get(key);
    if(ticket!==loading||Site.owner()!==who){schedule();return}
    state=data[key]||Desk.fresh();ready=true;update();safely(refreshShelf(false));
  }
  if(!ready){
    if(!who)for(const a of all(Site.postSelector)){
      const x=Site.post(a);Signals.draw(a,x?Pulse.rate(Pulse.stats(a,x)):null,Pulse.defaults,()=>toast('登录 X 后可查看流速榜'));
    }
    return;
  }
  if(path!==route){route=path;reset()}
  if($('#dock').style.display)$('#dock').style.display='';
  Profiles.begin(me,state.profiles!==false,schedule);
  const visible=Desk.rule(state),home=/^\/home\/?$/.test(path);
  for(const a of all(Site.postSelector)){
    try{
      const raw=Site.post(a);
      if(!raw){Profiles.remove(a);all('kears-tools,kears-article-tools,kears-bm-count,kears-view-count',a).filter(n=>n.closest(Site.postSelector)===a).forEach(n=>n.remove());reveal(a,'',false);Signals.draw(a,null,config());continue}
      const live=Pulse.stats(a,raw);
      const net=netMetrics.get(live.id);
      if(net){
        if(!Number.isFinite(live.views)&&Number.isFinite(net.views))live.views=net.views;
        if(!Number.isFinite(live.bookmarks)&&Number.isFinite(net.bookmarks))live.bookmarks=net.bookmarks;
        if(!Number.isFinite(live.likes)&&Number.isFinite(net.likes))live.likes=net.likes;
        if(!Number.isFinite(live.retweets)&&Number.isFinite(net.retweets))live.retweets=net.retweets;
        if(!Number.isFinite(live.replies)&&Number.isFinite(net.replies))live.replies=net.replies;
        if(!live.date&&net.date)live.date=net.date;
      }
      const prev=posts.get(live.id);
      const x=live.partial&&prev&&!prev.partial&&prev.user===live.user?{...live,text:prev.text,images:prev.images,articleBody:prev.articleBody,partial:false,quote:prev.quote}:live;
      const rated=Pulse.rate(x,config());
      Signals.draw(a,rated,config(),id=>{ranking='velocity';open('rank',id)});
      bookmarkBadge(a,x);
      viewBadge(a,x);
      posts.set(x.id,x);
      if(posts.size>400){const id=posts.keys().next().value;posts.delete(id);translations.delete(id)}
      reveal(a,x.id,home&&(!visible(x.user)||(config().only&&rated.stage===0))&&!shown.has(x.id));
      Profiles.draw(a,x,net,me,state);
      if(!a.parentElement?.closest(Site.postSelector)&&one('[data-testid="User-Name"]',a))tweetTools(a,x);
      else all('kears-tools,kears-article-tools',a).filter(n=>n.closest(Site.postSelector)===a).forEach(n=>n.remove());
    }catch{}
  }
  Stream.begin(me,state,schedule);
  const keepStars=new Set();
  for(const c of all(Site.cellSelector)){
    const p=Site.person(c,me);if(!p)continue;
    Stream.highlight(c,p,true);
    if(people.size<10000||people.has(p.user))people.set(p.user,{...p,fans:p.fans??people.get(p.user)?.fans,followsMe:p.followsMe??people.get(p.user)?.followsMe,inferred:p.followsMe==null?people.get(p.user)?.inferred:p.inferred});
    if(p.fans>0)counts.set(p.user,p.fans);
    addPerson(c,p.user);keepStars.add(profileStar(c,p.user));
  }
  for(const c of all(Site.profileSelector)){
    if(c.closest('article,[data-testid="UserCell"],[data-testid="SideNav_AccountSwitcher_Button"],[data-testid="attachments"]'))continue;
    const dlg=c.closest('[role="dialog"]');
    if(dlg&&one('[data-testid^="tweetTextarea_"]',dlg))continue;
    if(c.parentElement?.closest('[data-testid="HoverCard"],[role="tooltip"]'))continue;
    if(c.matches('[role="tooltip"]')&&!one('a[href]',c)&&!one('[data-testid="UserName"],[data-testid^="UserAvatar-Container-"],[data-testid="HoverCard"],a[href$="/followers"],[data-testid$="-follow"],[data-testid$="-unfollow"]',c))continue;
    const user=profileIdentity(c);if(user&&Desk.valid(user)){
      if(user!==me)addPerson(c,user);
      keepStars.add(profileStar(c,user));
      const info=Site.person(c,me);
      if(info)Stream.highlight(c,info,false);
      if(info?.fans>0&&counts.get(user)!==info.fans){counts.set(user,info.fans);schedule()}
      if(people.has(user)){
        const item=people.get(user),hover=Site.person(c,me);
        if(hover?.fans!=null)item.fans=hover.fans;
        if(hover?.followsMe){item.followsMe=true;item.inferred=false}
      }
    }
  }
  Stream.finish(e);
  for(const el of all('kears-star'))if(!keepStars.has(el))el.remove();
  if(state.composer){
    for(const editor of all('[contenteditable="true"][data-testid^="tweetTextarea_"]')){
      let parent=editor.parentElement,toolbar;
      for(let i=0;parent&&i<12;i++,parent=parent.parentElement){
        if(parent.querySelectorAll('[contenteditable=true][data-testid^=tweetTextarea_]').length>1)break;
        toolbar=one('[data-testid="toolBar"]',parent);if(toolbar)break;
      }
      if(toolbar&&!toolbar.closest('[data-testid="attachments"]')){
        const btn=action(toolbar,'format','排版',()=>{draft=editor.innerText;open('write')});
        const night=isDarkSurface(toolbar);
        btn.style.setProperty('--pick-button-bg','transparent');
        btn.style.setProperty('--pick-button-edge',night?'rgba(255,255,255,.18)':'rgba(15,20,25,.14)');
        btn.style.setProperty('--pick-button-ink',night?'#cfd9de':'#536471');
      }
    }
  }else all('kears-action[data-tool="format"]').forEach(n=>n.remove());
  Site.privacy(me,state.shade,state.quiet>Date.now());dock();if(view==='rank')refreshRank();
}
function schedule(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;safely(scan())});
}
const observer=new MutationObserver(schedule);
observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['href','aria-label','data-testid','datetime','src']});
window.addEventListener('popstate',schedule);
document.addEventListener('visibilitychange',schedule);
setInterval(()=>{if(!document.hidden&&chrome.runtime?.id)schedule()},30000);
schedule();
})();
