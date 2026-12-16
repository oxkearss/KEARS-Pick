'use strict';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search),user=params.get('u');
if(!Desk.valid(user))throw Error('请从 X 页面进入素材库');
let token=params.get('pending'),dest,clips=[];
$('account').textContent='@'+user;
async function copyFile(r,button){
  if(!dest||r.uid!==dest.uid)return;
  try{
    if(await dest.handle.requestPermission({mode:'read'})!=='granted')throw Error('请先允许读取素材文件夹');
    let dir=dest.handle;
    for(const folder of r.parts)dir=await dir.getDirectoryHandle(folder);
    const file=await (await dir.getFileHandle('post.md')).getFile();
    const text=await file.text();
    await navigator.clipboard.writeText(text);
    button.textContent='已复制';setTimeout(()=>button.textContent='复制 Markdown',1800);
  }catch(e){$('status').textContent=e.name==='NotFoundError'?'文件已移动，请核对保存路径。':'未能复制，请检查文件夹和剪贴板权限。'}
}
function render(){
  const q=$('query').value.toLowerCase().trim();
  $('items').replaceChildren();
  const matches=clips.filter(r=>['@'+r.user,r.name,r.excerpt,r.id].join(' ').toLowerCase().includes(q));
  if(!matches.length)$('items').textContent=q?'没有匹配的素材':'在 X 帖子旁点「存素材」，保存记录会出现在这里。';
  for(const r of matches){
    const item=document.createElement('article');
    const add=(tag,t,cl='')=>{const el=document.createElement(tag);el.textContent=t;el.className=cl;item.append(el);return el};
    const a=add('a','@'+r.user+' ↗');a.href='https://x.com/'+r.user+'/status/'+r.id;a.target='_blank';a.rel='noopener';
    add('p',r.excerpt||'媒体帖子');
    add('p',[new Date(r.date).toLocaleString('zh-CN'),r.files.length-1+' 张配图',r.failed?r.failed+' 张未下载':'',r.partial?'仅保存已显示内容':'',r.video?'视频见原帖':''].filter(Boolean).join(' · '),'sub');
    add('p',[r.folder,...r.parts,'post.md'].join('/') ,'path');
    if(dest&&r.uid===dest.uid){const copy=add('button','复制 Markdown');copy.onclick=()=>copyFile(r,copy)}
    $('items').append(item);
  }
}
async function refresh(){
  dest=await Library.folder(user);
  $('folder').textContent=dest?dest.handle.name:'指定一个素材文件夹';
  $('choose').textContent=dest?'更换文件夹':token?'选择文件夹并保存':'选择文件夹';
  $('choose').className=dest?'':'primary';
  $('grant').hidden=!dest||(!token&&await dest.handle.queryPermission({mode:'readwrite'})==='granted');
  $('grant').textContent=token?'授权并保存':'允许写入';
  $('location').textContent='保存在所选目录的 KEARS/@'+user+'/年-月/ 下。更换目录不会移动旧文件。';
  clips=(await Library.clips(user)).sort((a,b)=>b.date-a.date);render();
}
async function write(){
  if(!token)return;
  $('status').textContent='正在保存正文和图片…';
  const r=await chrome.runtime.sendMessage({channel:'pick-archive',action:'done',owner:user,token});
  if(!r?.ok)throw Error(r?.error||'未保存，请重试');
  const x=r.result;
  $('status').textContent=(x.duplicate?'已在本地':x.partial?'已保存可见部分':'已保存')+' · '+(x.files.length-1)+' 张图片'+(x.failed?'，另有 '+x.failed+' 张下载失败，请返回帖子重试':'');
  token=null;history.replaceState(null,'','?u='+user);$('preview').textContent='';
}
async function choose(reuse){
  $('choose').disabled=$('grant').disabled=true;
  try{
    const h=reuse?dest.handle:await window.showDirectoryPicker({id:'kears-pick',mode:'readwrite'});
    if(await h.requestPermission({mode:'readwrite'})!=='granted')throw Error('未获得写入权限');
    await Library.assign(user,h);$('status').textContent='写入位置已更新';await write();
  }catch(e){$('status').textContent=e.name==='AbortError'?'已取消，未写入':e.message}
  finally{await refresh();$('choose').disabled=$('grant').disabled=false}
}
$('choose').onclick=()=>choose(false);$('grant').onclick=()=>choose(true);$('query').oninput=render;
(async()=>{
  if(token){
    const key='pending:'+user+':'+token,x=(await chrome.storage.session.get(key))[key];
    if(x)$('preview').textContent='待保存 · @'+x.user+'\n'+x.text.slice(0,200);
    else{token=null;$('status').textContent='任务已完成或已过期，请从原帖重新开始。'}
  }
  await refresh();
})().catch(err=>$('status').textContent=err.message);
