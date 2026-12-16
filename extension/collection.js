'use strict';
// Keep the library's directory handles independent of the local favorites database.
const Collection=(()=>{
  let db;
  const open=()=>db||=new Promise((resolve,reject)=>{
    const req=indexedDB.open('pick-favorites',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('posts');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>{db=null;reject(req.error)};
  });
  async function request(owner,op,post){
    const write=['add','drop'].includes(op);
    if(!Desk.valid(owner)||(!write&&!['list','ids'].includes(op)))throw Error('无法识别收藏操作');
    const prefix=owner+'/',range=IDBKeyRange.bound(prefix,prefix+'\uffff');
    if(write&&(!post||!Desk.valid(post.user)||!/^\d{1,24}$/.test(post.id)))throw Error('请打开原帖再试');
    const conn=await open();
    const result=await new Promise((resolve,reject)=>{
      const tx=conn.transaction('posts',write?'readwrite':'readonly'),store=tx.objectStore('posts');
      const cmd=op==='add'?store.put({...post,collectedAt:Date.now()},prefix+post.id):
        op==='drop'?store.delete(prefix+post.id):op==='ids'?store.getAllKeys(range):store.getAll(range);
      tx.oncomplete=()=>resolve(cmd.result);tx.onabort=()=>reject(tx.error||Error('本地收藏未写入'));
    });
    if(write){await chrome.storage.local.set({['pick-saved:'+owner]:crypto.randomUUID()});return true}
    return op==='ids'?result.map(id=>id.slice(prefix.length)):result.sort((a,b)=>b.collectedAt-a.collectedAt);
  }
  return {request};
})();
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||m?.channel!=='pick-saved')return;
  Collection.request(m.owner,m.op,m.post).then(data=>reply({ok:true,data}),err=>reply({ok:false,error:err.message}));return true;
});
