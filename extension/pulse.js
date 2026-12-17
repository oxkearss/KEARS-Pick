'use strict';
// KEARS Pick's page-only monitor. The velocity and score match the MIT X Viral Monitor 1.18.17 build.
const Pulse=(()=>{
  const defaults={show:true,trending:1000,viral:10000,inline:false,limit:10,only:false};
  function options(s={}){
    const v={...defaults,...s};
    if(!Number.isFinite(v.trending)||v.trending<1||!Number.isFinite(v.viral)||v.viral<=v.trending)throw Error('火焰门槛必须大于火箭门槛，且都为正数');
    return v;
  }
  function rate(x,config=defaults,now=Date.now()){
    if(!Number.isFinite(x.views)||x.views<0||!x.date||!Number.isFinite(x.date)||x.date>now+60000)return {...x,velocity:null,score:null,stage:null};
    const velocity=x.views/Math.max(.1,(now-x.date)/3600000);
    const {likes:l,retweets:r,replies:p,bookmarks:b}=x;
    const complete=[l,r,p,b].every(Number.isFinite);
    const part=(v,max,points)=>Math.min(v/max,1)*points;
    const score=complete?Math.round(part(velocity,50000,40)+part(x.views?(l+r+p)/x.views:0,.1,25)+part(l?r/l:0,.5,20)+part(l?b/l:0,.3,15)):null;
    const stage=velocity>=config.viral?2:velocity>=config.trending?1:0;
    // Keep the three filter stages independent from the five visual tiers.
    const tier=velocity>=config.viral*10?4:velocity>=config.viral*5?3:stage;
    return {...x,velocity,score,stage,tier,trending:config.trending,viral:config.viral};
  }
  const fmt=n=>n==null?'—':n>=1e6?(n/1e6).toFixed(1)+'M':n>=1000?(n/1000).toFixed(1)+'k':String(Math.round(n));
  const labels=['🌱 冒芽','🚀 起飞','🔥 热浪','⚡ 超载','☄️ 炸场'];
  const badge=x=>x.stage===null?'':labels[x.tier??x.stage]+' '+fmt(x.velocity)+'/h';
  const stat=n=>n==null?'—':n.toLocaleString('zh-CN');
  function count(el,empty=false){
    if(!el)return null;
    const label=el.getAttribute('aria-label')||'';
    const raw=Array.from(el.childNodes).filter(n=>n.nodeName!=='KEARS-BM-COUNT').map(n=>{
      if(n.nodeType===3)return n.textContent;
      if(n.nodeType!==1)return '';
      const clone=n.cloneNode(true);
      clone.querySelectorAll?.('kears-bm-count').forEach(k=>k.remove());
      return clone.textContent;
    }).join('').trim();
    return Desk.number(label)??Desk.number(raw)??(empty&&label?0:null);
  }
  function stats(a,x){
    const find=selector=>Array.from(a.querySelectorAll(selector)).find(el=>el.closest('article[data-testid="tweet"]')===a&&!el.closest?.('kears-view-count'));
    const bar=Array.from(a.querySelectorAll('[role="group"]')).find(g=>g.closest('article[data-testid="tweet"]')===a&&g.querySelector('[data-testid="reply"],[data-testid="like"],[data-testid="unlike"],[data-testid="bookmark"],[data-testid="removeBookmark"],a[href*="/analytics"]:not([data-kears-views])'));
    const label=(bar?.getAttribute('aria-label')||find('[role="group"][aria-label]')?.getAttribute('aria-label')||'');
    function value(selector,terms,empty=true){
      const el=(bar?.querySelectorAll?Array.from(bar.querySelectorAll(selector)).find(n=>!n.closest?.('kears-view-count')):bar?.querySelector?.(selector))||find(selector);
      const num='([0-9][0-9.,\\u00a0\\u202f]*\\s*[kmb万亿萬億千]?)';
      const raw=label.match(new RegExp(num+'\\s*(?:次|条|條|个|個|則|件の)?\\s*(?:'+terms+')','i'))?.[1]
        || label.match(new RegExp('(?:'+terms+')\\s*[:：]?\\s*'+num,'i'))?.[1];
      return Desk.number(raw)??count(el,empty);
    }
    return {...x,
      views:value('a[href*="/analytics"]:not([data-kears-views]),[data-testid="viewCount"],[aria-label*="观看"]:not([data-kears-views]),[aria-label*="查看"]:not([data-kears-views]),[aria-label*="浏览"]:not([data-kears-views]),[aria-label*="views"]:not([data-kears-views]),[aria-label*="view"]:not([data-kears-views])','views?|浏览|观看|查看|觀看|表示|インプレッション',false)??x.views,
      likes:value('[data-testid="like"],[data-testid="unlike"]','likes?|点赞|喜欢|喜歡|讚|いいね')??x.likes,
      replies:value('[data-testid="reply"]','repl(?:y|ies)|回复|回覆|返信'),
      retweets:value('[data-testid="retweet"],[data-testid="unretweet"]','reposts?|retweets?|转帖|转发|轉發|轉貼|リポスト'),
      bookmarks:value('[data-testid="bookmark"],[data-testid="removeBookmark"]','bookmarks?|bookmarked|书签|書籤|收藏|ブックマーク',false)
    };
  }
  function describe(x){
    const pairs=[['浏览',x.views],['点赞',x.likes],['转发',x.retweets],['回复',x.replies],['书签',x.bookmarks]];
    const t=x.trending??defaults.trending,v=x.viral??defaults.viral;
    const hours=Math.max(0,(Date.now()-x.date)/3600000);
    return [badge(x)+'  ·  发布后平均流速',
    '每小时约 '+stat(Math.round(x.velocity))+' 次  ·  已发布 '+(hours<1?Math.floor(hours*60)+' 分钟':hours.toFixed(1)+' 小时'),
    '🌱 <'+stat(t)+'   🚀 ≥'+stat(t)+'   🔥 ≥'+stat(v),
    '⚡ ≥'+stat(v*5)+'   ☄️ ≥'+stat(v*10)+'  次/小时',
    '浏览量 ÷ 发布小时数（不足 6 分钟按 6 分钟）',
    pairs.slice(0,2).map(([k,n])=>k+' '+stat(n)).join('     '),pairs.slice(2).map(([k,n])=>k+' '+stat(n)).join('   '),
    x.score==null?'互动数据不全，暂不评分':'爆帖评分 '+x.score+' / 100',new Date(x.date).toLocaleString('zh-CN')].join('\n');
  }
  return {defaults,options,rate,fmt,badge,stats,describe};
})();
if(typeof module!=='undefined')module.exports=Pulse;
