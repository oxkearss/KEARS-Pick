'use strict';
const $=id=>document.getElementById(id);
let enabled=false;
const ids=CLASSIC_SCRIPTS.map(entry=>entry.id);
async function inspect(){
  const scripts=await chrome.scripting.getRegisteredContentScripts({ids});
  enabled=scripts.length>0;
  $('state').textContent=enabled?'已注册经典模式':'轻量模式';
  $('mode').textContent=enabled?'切回轻量模式':'开启经典模式';
  $('mode').disabled=false;
}
$('mode').onclick=async()=>{
  $('mode').disabled=true;
  try{
    if(enabled)await chrome.scripting.unregisterContentScripts({ids:(await chrome.scripting.getRegisteredContentScripts({ids})).map(x=>x.id)});
    else await chrome.scripting.registerContentScripts(CLASSIC_SCRIPTS);
    $('notice').textContent='已切换。请刷新所有打开的 X 标签页。';
  }catch(e){$('notice').textContent=e.message}
  finally{await inspect()}
};
inspect().catch(e=>$('notice').textContent=e.message);
for(const pattern of chrome.runtime.getManifest().optional_host_permissions)$('origin').add(new Option(new URL(pattern).hostname,pattern));
$('allow').onclick=async()=>{
  try{
    const ok=await chrome.permissions.request({origins:[$('origin').value]});
    $('auth').textContent=ok?'已允许所选服务。':'未授权。';
  }catch(e){$('auth').textContent=e.message}
};
$('export').onclick=()=>Transfer.download(chrome.storage.local);
$('import').onclick=()=>$('source').click();
$('source').onchange=async ev=>{
  try{
    const file=ev.target.files[0];if(!file)return;
    if(file.size>32768)throw Error('请使用 X Monitor 显示偏好 JSON');
    const clean=Transfer.parse(JSON.parse(await file.text()));
    if(!confirm('使用文件中的显示偏好更新经典设置？不会覆盖 Pick 的分组或素材。'))return;
    await chrome.storage.local.set(clean);
    $('panel').src='monitor/popup.html';
    $('migration').textContent='已导入经典设置。刷新 X 后生效。';
  }catch(e){$('migration').textContent=e.message}finally{ev.target.value=''}
};
