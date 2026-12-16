async function send(go){
  if(go==='classic'){await chrome.tabs.create({url:chrome.runtime.getURL('monitor.html')});window.close();return}
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    const r=await chrome.tabs.sendMessage(tab.id,{desk:go});
    if(!r)throw Error();
    document.querySelector('#hint').textContent=r.text;
    if(go!=='status'&&r.ok)window.close();
  }catch{document.querySelector('#hint').textContent='请打开已登录的 X 标签页并刷新一次。'}
}
document.querySelectorAll('button').forEach(b=>b.onclick=()=>send(b.dataset.go));
send('status');
