'use strict';
const Desk=(()=>{
  const valid=v=>typeof v==='string' && /^[a-z0-9_]{1,15}$/.test(v);
  const fresh=()=>({threshold:{fans:5000,views:10000,ratio:10},groups:[],stars:[],pause:false,quiet:0,shade:false,keys:false,badges:true,layout:'grid',theme:'auto',composer:true,people:[]});
  function edit(s,o){
    const g=s.groups.find(g=>g.id===o.id);
    const who=valid(o.user)?o.user:null;
    switch(o.kind){
      case 'group': {
        const name=o.name.trim().slice(0,32);
        if(!name||s.groups.some(x=>x.name===name&&x!==g))throw Error('请输入不重复的分组名');
        if(g)g.name=name;
        else s.groups.push({name,id:crypto.randomUUID(),members:who?[who]:[],mode:'normal'});
        break;
      }
      case 'remove':s.groups=s.groups.filter(x=>x!==g);break;
      case 'mode':if(g&&['only','hide','normal'].includes(o.value)){g.mode=o.value;s.pause=false}break;
      case 'member':
        if(!g||!who)throw Error('请重新选择分组和作者');
        if(o.on)g.members=[...new Set([...g.members,who])];
        else g.members=g.members.filter(x=>x!==who);
        break;
      case 'bulk':
        if(!g)throw Error('请先建立一个分组');
        g.members=[...new Set([...g.members,...o.users.filter(valid)])];break;
      case 'star':
        if(!who)throw Error('未识别作者');
        if(o.on&&!s.stars.includes(who)){
          if(s.stars.length>=25)throw Error('特别关注最多 25 人');
          s.stars.push(who);
          if(typeof o.face==='string'&&o.face.length<512&&/^https:\/\/pbs\.twimg\.com\/profile_images\//.test(o.face)){
            s.starFaces={...s.starFaces,[who]:o.face};
          }
        } else if(!o.on){s.stars=s.stars.filter(x=>x!==who);if(s.starFaces)delete s.starFaces[who]}
        break;
      case 'move':{
        const from=s.stars.indexOf(who),to=from+o.by;
        if(from>=0&&to>=0&&to<s.stars.length){s.stars.splice(from,1);s.stars.splice(to,0,who)}
        break;
      }
      case 'people':{
        const index=new Map(s.people.map(p=>[p.user,p]));
        for(const p of o.rows)if(valid(p.user)){
          const prev=index.get(p.user)||{};
          const next={...prev,user:p.user,name:p.name||prev.name||p.user,verified:p.verified??prev.verified,fans:p.fans??prev.fans,seen:Date.now()};
          for(const rel of ['following','followsMe'])if(typeof p[rel]==='boolean')next[rel]=p[rel];
          if(typeof p.followsMe==='boolean')next.inferred=!!p.inferred&&!p.followsMe;
          index.set(p.user,next);
        }
        s.people=[...index.values()];break;
      }
      case 'resetPeople':s.people=[];break;
      case 'pulse': {
        const next=Pulse.options({...s.pulse,...o.config});
        next.limit=[5,10,20,50].includes(next.limit)?next.limit:10;
        s.pulse=next;break;
      }
      case 'threshold':
        s.threshold={};
        for(const key of ['fans','views','ratio']){
          const n=Number(o[key]);
          if(!Number.isFinite(n)||n<=0||n>1e10)throw Error('请输入有效的正数');
          s.threshold[key]=n;
        }
        break;
      case 'palette':s.palette=Flow.colors(o.colors);break;
      case 'option':
        if(['pause','shade','keys','badges','composer','profiles'].includes(o.key))s[o.key]=!!o.value;
        else if(o.key==='quiet')s.quiet=o.value?Date.now()+3600000:0;
        else if(o.key==='theme'&&['light','dark','auto'].includes(o.value))s.theme=o.value;
        else if(o.key==='layout')s.layout=o.value==='arc'?'arc':'grid';
        break;
      default:throw Error('未知设置');
    }
    return s;
  }
  function rule(s){
    const only=new Set(),hide=new Set();
    if(!s.pause)for(const g of s.groups)if(g.mode!=='normal')for(const u of g.members)(g.mode==='only'?only:hide).add(u);
    return user=>!user || (only.size?only.has(user):!hide.has(user));
  }
  function number(t){
    const m=String(t||'').replace(/[,，\u00a0\u202f]|(?<=\d) (?=\d{3}\b)/g,'').match(/([\d]+(?:\.\d+)?)\s*([kmb](?![a-z])|[万亿萬億千])?/i);
    return m?Math.round(+m[1]*({k:1e3,m:1e6,b:1e9,'万':1e4,'萬':1e4,'千':1e3,'亿':1e8,'億':1e8}[m[2]?.toLowerCase()]||1)):null;
  }
  function metrics(x,fans,threshold){
    const t=threshold||fresh().threshold;
    const ratio=fans>0&&Number.isFinite(x.views)?x.views/fans:null;
    return {...x,fans,ratio,hit:ratio!==null&&fans<=t.fans&&x.views>=t.views&&ratio>=t.ratio};
  }
  function read(items,{term='',type='',sort='',members=null,marks=null}={}){
    const q=term.toLowerCase().trim();
    const rows=items.filter(x=>(!members||members.includes(x.user))&&(!marks||marks.has(x.id))&&(!type||x.types.includes(type))&&
      (!q||[x.name,'@'+x.user,x.text,x.quote].join(' ').toLowerCase().includes(q)));
    if(sort)rows.sort((a,b)=>(b[sort]??-1)-(a[sort]??-1));
    return rows;
  }
  function format(s,mode){
    if(mode==='clean')return s.replace(/^ {0,3}#{1,6}\s+/gm,'').replace(/(\*\*|__)(.+?)\1/g,'$2')
      .split('\n').filter(l=>!/^\s*\|?\s*:?-{3,}:?\s*\|[\s|:-]*$/.test(l)).map(l=>/^\s*\|.*\|\s*$/.test(l)?l.trim().slice(1,-1).split('|').map(v=>v.trim()).join('  '):l).join('\n');
    return s.replace(/(?:https?:\/\/|www\.)[^\s，。！？；]+|[\w.+-]+@[\w.-]+|\b[\w-]+(?:\.[\w-]+)+(?:\/[^\s，。！？；]*)?|\d+(?:[.,]\d+)+|[，。！？；,!?;.]+[ \t]*(?=[^\s，。！？；,!?;.])/gi,
      v=>/^[，。！？；,!?;.]/.test(v)?v.trimEnd()+'\n':v);
  }
  return {valid,fresh,edit,rule,number,read,format,metrics};
})();
if(typeof module!=='undefined')module.exports=Desk;
