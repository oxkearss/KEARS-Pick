document.getElementById('save').onclick=async()=>{
 const result=document.getElementById('result');
 try{
   if(!globalThis.chrome?.storage?.sync||chrome.runtime.getManifest().version!=='1.18.17')throw Error('请在原扩展 X Monitor 1.18.17 的扩展页面打开此工具。');
   await Transfer.download(chrome.storage.sync);
   result.textContent='已请求下载。请在 Pick 的「经典 X Monitor」中导入文件。';
 }catch(e){result.textContent=e.message}
};
