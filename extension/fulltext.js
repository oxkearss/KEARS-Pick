'use strict';
// Only a user-initiated copy/save can request a public X status page. Never read another account's page.
const fetchingPosts=new Map();
async function readFull(owner,user,id,senderTab){
  const url='https://x.com/'+user+'/status/'+id;
  const tab=await chrome.tabs.create({url,active:false,windowId:senderTab.windowId});
  let touched=false;
  const onActivate=info=>{if(info.tabId===tab.id)touched=true};
  chrome.tabs.onActivated.addListener(onActivate);
  try{
    let previous='',seen=0,expires=Date.now()+15500;
    while(Date.now()<expires){
      await new Promise(resolve=>setTimeout(resolve,400));
      const current=await chrome.tabs.get(tab.id);
      if(current.active)touched=true;
      if(current.url&&current.url!=='about:blank'&&current.url.split(/[?#]/)[0].replace(/\/$/,'').toLowerCase()!==url)break;
      const reply=await chrome.tabs.sendMessage(tab.id,{channel:'pick-read-article',owner,user,id},{frameId:0}).catch(()=>null);
      if(reply?.wrongAccount)throw Error('X 账号不一致，已停止读取');
      const x=reply?.post;
      if(!x||x.id!==id||x.user!==user||x.partial||!x.text?.trim()){previous='';continue}
      const signature=JSON.stringify([x.text,x.quote,x.images]);
      if(signature!==previous){seen=Date.now();previous=signature;continue}
      if(Date.now()-seen>=750)return x;
    }
    throw Error('未读取到完整正文');
  }finally{
    chrome.tabs.onActivated.removeListener(onActivate);
    // Clean up only the untouched, temporary status page we created.
    const current=await chrome.tabs.get(tab.id).catch(()=>null);
    if(current&&!touched&&!current.active&&!current.pinned&&[current.url,current.pendingUrl].filter(Boolean).every(u=>u.split(/[?#]/)[0].replace(/\/$/,'').toLowerCase()===url))
      await chrome.tabs.remove(tab.id).catch(()=>{});
  }
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(m?.channel!=='pick-fulltext'||s.id!==chrome.runtime.id||!s.tab||s.frameId!==0||!/^https:\/\/(x|twitter)\.com\//.test(s.url||''))return;
  if(!Desk.valid(m.owner)||!Desk.valid(m.user)||!/^\d{1,24}$/.test(m.id))return;
  const key=m.owner+'/'+m.user+'/'+m.id;
  if(!fetchingPosts.has(key))fetchingPosts.set(key,readFull(m.owner,m.user,m.id,s.tab).finally(()=>fetchingPosts.delete(key)));
  fetchingPosts.get(key).then(post=>reply({ok:true,post}),e=>reply({ok:false,error:e.message}));
  return true;
});
