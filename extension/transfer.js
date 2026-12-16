'use strict';
const Transfer=(()=>{
  const flags=['featureVelocityLeaderboard','featureCopyAsMarkdown','featureStarChart','showBookmarkCount','leaderboardEdgeHideEnabled'];
  const keys=['trending','viral','badgeStyle','leaderboardCount','leaderboardColumns',...flags];
  const integer=(v,fallback,min=1,max=1e9)=>Number.isSafeInteger(v)&&v>=min&&v<=max?v:fallback;
  function parse(doc){
    if(doc?.format!=='kears-display-1'||!doc.display)throw Error('不是兼容的显示偏好文件');
    const d=doc.display,o={trending:integer(d.trending,1000),viral:integer(d.viral,10000),badgeStyle:d.badgeStyle==='inline-classic'?'inline-classic':'pill-solid',leaderboardCount:integer(d.leaderboardCount,10,1,100)};
    if(o.trending>=o.viral)throw Error('火箭和火焰门槛不正确');
    for(const k of flags)if(typeof d[k]==='boolean')o[k]=d[k];
    const allowed=new Set(['rank','icon','handle','preview','views','velocity']);
    if(Array.isArray(d.leaderboardColumns)){
      const cols=d.leaderboardColumns.filter(c=>allowed.delete(c?.id)).map(c=>({id:c.id,visible:!!c.visible}));
      if(!allowed.size)o.leaderboardColumns=cols;
    }
    const rate=doc.filters;
    if(rate){
      const cfg={enabled:false,__scopeMigratedV2:true};
      for(const k of ['shortRateThreshold','longRateThreshold','shortAbsoluteThreshold','longAbsoluteThreshold'])cfg[k]=integer(rate[k],k.includes('Absolute')?10000:1000,0);
      for(const k of ['scopeHome','scopeList','scopeProfile','scopeStatus'])cfg[k]=!!rate[k];
      o.xvm_rate_filter_v1=cfg;
    }
    return o;
  }
  async function download(store){
    const format='kears-display-1';
    const display=await store.get(keys);
    const filters=(await chrome.storage.local.get('xvm_rate_filter_v1')).xvm_rate_filter_v1;
    const clean=parse({format,display,filters});
    const {xvm_rate_filter_v1,...opts}=clean;
    const a=document.createElement('a');a.download='KEARS-Monitor-settings.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify({format,display:opts,filters:xvm_rate_filter_v1},null,2)],{type:'application/json'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  return {parse,download};
})();
