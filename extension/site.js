// The adapter only reads rendered elements. No authenticated API traffic or page-world injection.
const Site=(()=>{
  const one=(s,root=document)=>root.querySelector(s);
  const all=(s,root=document)=>Array.from(root.querySelectorAll(s));
  const text=e=>e?.textContent?.trim()||'';
  const actor=()=>one('[data-testid="SideNav_AccountSwitcher_Button"]');
  function handle(root){
    if(!root)return '';
    const badge=one('[data-testid^="UserAvatar-Container-"]',root);
    let id=badge?.getAttribute('data-testid').slice(21).toLowerCase();
    if(!Desk.valid(id))id=all('a[href]',root).map(a=>a.pathname?.match(/^\/([A-Za-z0-9_]{1,15})\/?$/)?.[1]?.toLowerCase())
      .find(u=>u&&!['home','i','search','compose','notifications','explore','settings','messages'].includes(u));
    return id||text(root).match(/@([a-zA-Z0-9_]{1,15})\b/)?.[1]?.toLowerCase()||'';
  }
  const owner=()=>handle(actor()) || one('[data-testid="AppTabBar_Profile_Link"]')?.pathname?.match(/^\/(\w{1,15})\/?$/)?.[1].toLowerCase() || '';
  const postSelector='article[data-testid="tweet"]';
  const cellSelector='[data-testid="primaryColumn"] [data-testid="UserCell"]';
  const profileSelector='[data-testid="HoverCard"],[role="tooltip"],[data-testid="UserName"]';
  function status(a){
    const own=s=>all(s,a).find(el=>el.closest(postSelector)===a);
    const link=own('time')?.closest('a[href*="/status/"]') || own('a[href*="/status/"][href*="/analytics"]:not([data-kears-views])') || own('a[href*="/status/"]');
    const m=link?.pathname.match(/^\/(\w{1,15})\/status\/(\d+)/);
    if(!m){
      const page=location.pathname.match(/^\/(\w{1,15})\/status\/(\d+)\/?$/);
      if(page&&own('[data-testid="twitterArticleReadView"],[data-testid="twitterArticleRichTextView"]')&&handle(own('[data-testid="User-Name"]'))===page[1].toLowerCase())return {id:page[2],user:page[1].toLowerCase()};
      return;
    }
    return {id:m[2],user:m[1].toLowerCase()};
  }
  function body(el){
    if(!el)return '';
    // Recover explicit line breaks, emoji alt text, and actual links from X's text runs.
    const walk=n=>{
      if(n.nodeType===3)return n.textContent;
      if(n.nodeName==='BR')return '\n';
      if(n.nodeName==='IMG')return n.alt||'';
      const value=Array.from(n.childNodes,walk).join('');
      if(n.nodeName==='A'&&/^https?:\/\//.test(n.href)&&!value.startsWith('#')&&!value.startsWith('@')){
        const url=/^https?:\/\//.test(n.title)?n.title:n.href;
        if(value!==url)return value+' ('+url+')';
      }
      return value;
    };
    return walk(el).trim();
  }
  // X Articles use semantic elements as well as Draft-style data-block containers.
  function readBlocks(container){
    if(!container)return '';
    const lines=[];
    function visit(n){
      if(n.nodeType===3){if(n.textContent.trim())lines.push(n.textContent.trim());return}
      if(n.nodeType!==1||n.matches('button,script,style,svg,video,[aria-hidden=true],[data-testid="twitterArticleTitle"],[data-testid="articleTitle"]'))return;
      if(n.matches('h1,h2,h3,h4,h5,h6,blockquote,pre,li,p,[role=heading],[data-block=true]')||
        !n.querySelector('div,section,p,h1,h2,h3,h4,h5,h6,blockquote,pre,li,[data-block=true],[role=heading]')){
        const val=body(n);if(!val)return;
        const heading=n.matches('h1,h2,h3,h4,h5,h6,[role=heading]');
        const level=Number(n.tagName[1]||n.getAttribute('aria-level'))||2;
        const item=n.tagName==='LI'?(n.parentElement.tagName==='OL'?(Array.from(n.parentElement.children).indexOf(n)+1)+'. ':'- '):'';
        if(heading)lines.push('#'.repeat(Math.min(6,Math.max(2,level)))+' '+val);
        else if(n.tagName==='PRE')lines.push('    '+val.replace(/\n/g,'\n    '));
        else if(n.tagName==='BLOCKQUOTE')lines.push('> '+val.replace(/\n/g,'\n> '));
        else lines.push(item+val);
        return;
      }
      for(const child of n.childNodes)visit(child);
    }
    visit(container);
    return lines.join('\n\n').trim();
  }
  function post(a){
    const key=status(a);if(!key)return;
    const labels=all('[data-testid="User-Name"]',a);
    const texts=all('[data-testid="tweetText"]',a);
    const article=one('[data-testid="twitterArticleReadView"],[data-testid="twitterArticleRichTextView"]',a);
    const preview=one('a[href*="/i/article/"],[data-testid="twitterArticlePreview"],[data-testid="twitterArticlePreviewView"]',a);
    const title=text(one('[data-testid="twitterArticleTitle"],[data-testid="articleTitle"]',a))||text(one('h1',article||a))||(!article?text(preview):'');
    const photo=all('[data-testid="tweetPhoto"] img, video[poster]',a).map(el=>el.currentSrc||el.src||el.poster).find(v=>/^https:\/\/pbs\.twimg\.com\//.test(v||''));
    const images=[...new Set(all('[data-testid="tweetPhoto"] img, a[href*="/photo/"] img, [data-testid="twitterArticleReadView"] img, [data-testid="twitterArticleRichTextView"] img',a)
      .map(i=>i.currentSrc||i.src).filter(u=>/^https:\/\/pbs\.twimg\.com\/media\//.test(u)))];
    const rich=one('[data-testid="twitterArticleRichTextView"]',a)||article;
    const blocks=rich?all('[data-testid="longformRichTextComponent"]',rich):[];
    const articleBody=blocks.length?blocks.filter(b=>!b.parentElement.closest('[data-testid="longformRichTextComponent"]')).map(readBlocks).filter(Boolean).join('\n\n'):readBlocks(rich);
    const longArticle=articleBody&&articleBody!==title&&articleBody!=='## '+title?articleBody:'';
    const own=s=>all(s,a).find(el=>el.closest(postSelector)===a);
    const view=own('a[href*="/analytics"]:not([data-kears-views]),[data-testid="viewCount"]');
    const views=Desk.number(text(view)||view?.getAttribute('aria-label'));
    const partial=!!one('[data-testid="tweet-text-show-more-link"],[data-testid="showMore"]',a)||!!((title||article||preview)&&!longArticle)||!!one('[aria-busy="true"][data-testid*="Article"]',a);
    const types=[];
    if(title||article||preview)types.push('article');
    if(one('[data-testid="videoPlayer"],video',a)||(!types.includes('article')&&one('[data-testid="tweetPhoto"]',a)))types.push('media');
    if(labels.length>1||texts.length>1||one('[data-testid="quoteTweet"]',a))types.push('quote');
    if(!types.length)types.push('text');
    const like=own('[data-testid="like"],[data-testid="unlike"]');
    return {...key,name:text(one('a span',labels[0]||a))||key.user,articleBody:!!longArticle,text:[title&&longArticle&&!longArticle.startsWith('## '+title+'\n')?'# '+title:!longArticle?title:'',longArticle||body(texts[0])].filter(Boolean).join('\n\n'),
      quote:body(texts[1]),photo,images,partial,views,video:!!one('video,[data-testid=videoPlayer]',a),types,date:Date.parse(own('time')?.dateTime||one('time',a)?.dateTime)||0,
      likes:Desk.number(text(like)||like?.getAttribute('aria-label'))??(like?0:null)};
  }
  function person(c,me){
    const user=handle(c);if(!user||user===me)return;
    const path=location.pathname.toLowerCase().split('/');
    const own=path[1]===me&&c.matches(cellSelector);
    const followsMe=!!one('[data-testid="userFollowIndicator"]',c)||(own&&['followers','verified_followers'].includes(path[2]));
    const following=!!one('[data-testid$="-unfollow"]',c)||(own&&path[2]==='following');
    const fan=one('a[href$="/followers"],a[href$="/verified_followers"]',c);
    return {user,name:text(one('a span',c))||user,verified:!!one('[data-testid="icon-verified"],[aria-label="Verified account"],[aria-label="认证账号"]',c),
      fans:Desk.number(one('[title]',fan||document.createElement('div'))?.title||text(fan)),following:following?true:one('[data-testid$="-follow"]',c)?false:null,followsMe:followsMe?true:null};
  }
  function privacy(me,shade,quiet){
    const next=new Set();
    if(shade){
      const safe=el=>el&&!el.closest('[data-testid="attachments"]')&&!one('[data-testid="attachments"],[data-testid^="tweetTextarea_"]',el);
      if(safe(actor()))next.add(actor());
      for(const x of all('[data-testid^="UserAvatar-Container-"]'))if(x.getAttribute('data-testid').toLowerCase()==='useravatar-container-'+me&&safe(x))next.add(x);
      for(const x of all('[data-testid="UserName"],[data-testid="User-Name"],[data-testid="UserCell"]'))if(handle(x)===me&&safe(x))next.add(x);
      if(location.pathname.toLowerCase().split('/')[1]===me)for(const x of all('a[href$="/header_photo"],a[href$="/photo"],[data-testid="UserProfileHeader_Items"]'))if(safe(x))next.add(x);
    }
    for(const el of all('[data-kd-mask]'))if(!next.has(el))el.removeAttribute('data-kd-mask');
    next.forEach(el=>el.setAttribute('data-kd-mask',''));
    document.documentElement.toggleAttribute('data-kd-quiet',quiet);
    if(quiet){
      const t=document.title.replace(/^\(\d+\+?\)\s*/,'');
      if(t!==document.title){oldTitle=[document.title,t];document.title=t}
    }else if(oldTitle){if(document.title===oldTitle[1])document.title=oldTitle[0];oldTitle=null}
  }
  let oldTitle=null;
  function shortcut(n){
    const id=location.pathname.match(/\/status\/(\d+)/)?.[1];
    const a=id&&all(postSelector).find(t=>status(t)?.id===id);
    if(!a)return;
    const sel=['','reply','retweet','like','bookmark'][n];
    const b=one('[data-testid="'+sel+'"]',a);
    if(!b)return '按钮不可用，或操作已完成';
    if(n==='1'||n==='2')b.click();
    else if(confirm(n==='3'?'确认给当前帖子点赞？':'确认加入 X 原生书签？'))b.click();
    return n==='2'?'请在 X 菜单里选择“引用”':'';
  }
  return {all,one,owner,handle,status,post,person,privacy,shortcut,postSelector,cellSelector,profileSelector};
})();
