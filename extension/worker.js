// Serialize edits across tabs. The store is private to the extension and partitioned by handle.
importScripts('core.js','pulse.js','flow.js');
let queue = Promise.resolve();
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if (m?.channel!=='desk-edit' || sender.id!==chrome.runtime.id || !Desk.valid(m.owner)) return;
  const key='desk:'+m.owner;
  queue=queue.then(async()=>{
    const before=(await chrome.storage.local.get(key))[key] || Desk.fresh();
    const after=Desk.edit(before,m.op);
    await chrome.storage.local.set({[key]:after});
    reply({ok:true,data:after});
  }).catch(e=>reply({ok:false,error:e.message}));
  return true;
});

importScripts('profile-rules.js');
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m?.channel!=='pick-profiles'||sender.id!==chrome.runtime.id||!Desk.valid(m.owner))return;
  const key='profiles:'+m.owner, pref='desk:'+m.owner;
  queue=queue.then(async()=>{
    const saved=await chrome.storage.local.get([key,pref]);
    if(m.clear){
      if(saved[pref]?.profiles!==false)throw Error('请先关闭画像');
      await chrome.storage.local.remove(key);
    }else if(saved[pref]?.profiles!==false){
      const rows=ProfileRules.merge(saved[key]||{},m.items,Date.now());
      await chrome.storage.local.set({[key]:rows});
    }
    reply({ok:true});
  }).catch(()=>reply({ok:false}));
  return true;
});
importScripts('archive.js');
const pending=new Map();
function commit(owner,x,dest){
  const key=owner+'/'+x.id;
  if(!pending.has(key))pending.set(key,Library.save(owner,x,dest).finally(()=>pending.delete(key)));
  return pending.get(key);
}
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m?.channel!=='pick-archive'||sender.id!==chrome.runtime.id||!Desk.valid(m.owner))return;
  (async()=>{
    const u=m.owner,dest=await Library.folder(u),post=m.post;
    const libraryURL=chrome.runtime.getURL('library.html?u='+u);
    if(m.action==='done'){
      if(!sender.url?.startsWith(chrome.runtime.getURL('library.html?')))throw Error('请从素材库重试');
      const id='pending:'+u+':'+m.token;
      const x=(await chrome.storage.session.get(id))[id];
      if(!dest||!x)throw Error('本次任务已结束，请回到原帖再点一次');
      const result=await commit(u,x,dest);await chrome.storage.session.remove(id);return result;
    }
    if(m.action==='open'){await chrome.tabs.create({url:libraryURL});return {opened:true}}
    if(m.action!=='save'||!post||!Desk.valid(post.user)||!/^\d{1,24}$/.test(post.id))throw Error('无法识别帖子');
    if(!dest||await dest.handle.queryPermission({mode:'readwrite'})!=='granted'){
      const token=crypto.randomUUID();
      await chrome.storage.session.set({['pending:'+u+':'+token]:post});
      await chrome.tabs.create({url:libraryURL+'&pending='+token});
      return {opened:true};
    }
    return commit(u,post,dest);
  })().then(result=>reply({ok:true,result})).catch(err=>reply({ok:false,error:err.message||'保存失败，请检查文件夹权限'}));
  return true;
});

// The legacy settings page and scripts are in this extension, no companion install.
importScripts('monitor/background.js');
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||msg?.channel!=='pick-monitor-settings')return;
  chrome.tabs.create({url:chrome.runtime.getURL('monitor.html')}).then(()=>reply(true),()=>reply(false));
  return true;
});

importScripts('collection.js','fulltext.js');
