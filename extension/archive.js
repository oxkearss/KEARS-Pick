'use strict';
// Extension-origin storage holds handles and a searchable index, never the only copy.
const Library=(()=>{
  let db;
  function open(){
    return db ||= new Promise((resolve,reject)=>{
      const r=indexedDB.open('pick-library',1);
      r.onupgradeneeded=()=>{for(const n of ['folders','clips'])r.result.createObjectStore(n)};
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    });
  }
  async function query(store,method,...args){
    const conn=await open();
    return new Promise((resolve,reject)=>{
      const tx=conn.transaction(store,method==='put'?'readwrite':'readonly');
      const req=tx.objectStore(store)[method](...args);
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error||new Error('本机索引不可用'));
    });
  }
  const folder=u=>query('folders','get',u);
  async function assign(u,handle){
    const prev=await folder(u);
    if(prev&&await prev.handle.isSameEntry(handle))return prev;
    const dest={handle,uid:crypto.randomUUID()};
    await query('folders','put',dest,u);return dest;
  }
  const clips=u=>query('clips','getAll',IDBKeyRange.bound(u+'/',u+'/\uffff'));
  const exists=async(dir,name,isDir=false)=>{
    try{return await (isDir?dir.getDirectoryHandle(name):dir.getFileHandle(name))}
    catch(e){if(e.name!=='NotFoundError')throw e;return null}
  };
  const validURL=s=>{
    try{const url=new URL(s);return url.origin==='https://pbs.twimg.com'&&!url.username&&!url.password&&/^\/media\/[a-z0-9_-]+(?:\.[a-z]{3,4})?$/i.test(url.pathname)}catch{return false}
  };
  async function photo(src){
    if(!validURL(src))throw Error('非帖子配图');
    const original=new URL(src);original.searchParams.set('name','orig');
    for(const url of new Set([original.href,src])){
      try{
        const r=await fetch(url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(14000)});
        if(!r.ok||+r.headers.get('content-length')>24000000)continue;
        const blob=await r.blob(),ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'}[blob.type];
        if(ext&&blob.size>0&&blob.size<=24000000)return {blob,ext};
      }catch{}
    }
    throw Error('图片暂时无法下载');
  }
  async function put(dir,name,data){
    if(await exists(dir,name))throw Error('文件已存在，请重试');
    const f=await dir.getFileHandle(name,{create:true});
    const stream=await f.createWritable();
    try{await stream.write(data);await stream.close()}catch(e){await stream.abort().catch(()=>{});throw e}
  }
  // Neutralize raw HTML, external image embeds and wikilink transclusions in copied text.
  const plain=v=>String(v||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/(!?)(\[)/g,'$1\\[').replace(/\r\n?/g,'\n');
  function markdown(x,time,pictures){
    const post='https://x.com/'+x.user+'/status/'+x.id;
    const lines=['---','source: '+post,'author: "@'+x.user+'"','post_id: "'+x.id+'"','saved: '+time];
    if(x.date)lines.push('published: '+new Date(x.date).toISOString());
    for(const key of ['likes','views','fans'])if(Number.isFinite(x[key]))lines.push(key+': '+x[key]);
    lines.push('---','','# '+plain(x.name).replace(/\n/g,' ')+' · @'+x.user,'','[打开 X 原帖]('+post+')','',plain(x.text).replace(/^&gt; /gm,'> '));
    if(x.quote)lines.push('','## 引用','',plain(x.quote).split('\n').map(l=>'> '+l).join('\n'));
    if(x.partial)lines.push('','> 本页只显示部分正文。请打开原帖核对。');
    if(x.video)lines.push('','> 视频请在原帖播放。');
    if(pictures.length)lines.push('','## 配图','');
    pictures.forEach((p,i)=>lines.push(p.file?'![配图 '+(i+1)+'](./'+p.file+')':'[配图 '+(i+1)+' 未下载，查看原图]('+p.src+')',''));
    return lines.join('\n')+'\n';
  }
  async function save(owner,x,dirInfo,loader=photo){
    if(!Desk.valid(owner)||!Desk.valid(x.user)||!/^\d{1,24}$/.test(x.id))throw Error('未识别帖子，请打开原帖再试');
    const {handle,uid}=dirInfo, key=owner+'/'+uid+'/'+x.id;
    const srcs=[...new Set((x.images||[]).filter(validURL))];
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([x.text,x.quote,srcs.map(s=>new URL(s).pathname),!!x.partial]))))).join('.');
    const prev=await query('clips','get',key);
    if(prev&&prev.hash===hash&&!prev.failed){
      try{
        let dir=handle;
        for(const n of prev.parts)dir=await dir.getDirectoryHandle(n);
        const files=await Promise.all(prev.files.map(f=>dir.getFileHandle(f).then(h=>h.getFile())));
        if(files.every(f=>f.size>0))return {...prev,duplicate:true};
      }catch(e){if(e.name!=='NotFoundError')throw e}
    }
    const now=new Date(),date=new Date(x.date||now.getTime()).toISOString().slice(0,10);
    const base=date+'_'+x.user+'_'+x.id;
    let dir=handle;
    const parts=['KEARS','@'+owner,date.slice(0,7)];
    for(const n of parts)dir=await dir.getDirectoryHandle(n,{create:true});
    let name=base,num=1;
    while(await exists(dir,name,true))name=base+'_'+(++num);
    parts.push(name);dir=await dir.getDirectoryHandle(name,{create:true});
    const pics=[];
    for(const src of srcs){
      let data;
      try{data=await loader(src)}catch{pics.push({src});continue}
      const file='image-'+String(pics.length+1).padStart(2,'0')+'.'+data.ext;
      await put(dir,file,data.blob);pics.push({file});
    }
    const md='post.md';await put(dir,md,markdown(x,now.toISOString(),pics));
    const rec={id:x.id,user:x.user,name:x.name,excerpt:x.text.slice(0,300),date:now.getTime(),parts,hash,
      folder:handle.name,uid,files:[md,...pics.filter(p=>p.file).map(p=>p.file)],partial:!!x.partial,
      failed:pics.filter(p=>!p.file).length,video:!!x.video};
    await query('clips','put',rec,key);return rec;
  }
  return {folder,assign,clips,save,validURL,markdown};
})();
