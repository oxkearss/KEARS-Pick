// Shared by the settings samples, timeline, grid and local ranking.
const PickSkins=(()=>{
const choices=[['original','原版五档'],['gem','精简徽章'],['mini','极简宝石'],['royal','神话流光'],['ink','手绘标记'],['signal','信号格'],['boost','加速条'],['pixel','像素核']];
const normalize=id=>choices.some(([k])=>k===id)?id:'original';
const names=['普通','稀有','史诗','传说','神话']
const colors=[['#f9fcff','#a4b4c5','#526678','#33475b'],['#ecffff','#52deff','#1282e6','#083888'],['#fff4ff','#e3a5ff','#9957ff','#4512a2'],['#fffbd0','#ffcf42','#ff740b','#892300'],['#fffbd5','#ffc6ed','#ec51fe','#470ac7']]
function medal(i){
 const [a,b,c,d]=colors[i],n=[4,6,6,8,8][i]
 const pt=(j,r)=>[18+Math.sin(j*Math.PI*2/n)*r,18-Math.cos(j*Math.PI*2/n)*r].join(',')
 const poly=(points,color)=>'<polygon points="'+points+'" fill="'+color+'"/>'
 let s=''
 if(i>=2)for(const f of [1,-1])s+='<g transform="translate(18 18) scale('+f+' 1)">'+poly('6,-7 18,-12 15,-4 8,3',a)+poly('6,-5 17,-10 13,-3 8,3',b)+poly('7,2 16,-2 12,5 5,9',c)+poly('7,3 15,0 9,6',a)+'</g>'
 if(i>=3)s+=poly('8,11 5,1 14,6 18,0 22,6 31,1 28,12','#ffbd35')+poly('10,10 8,5 15,8 18,3 21,8 28,5 26,10','#fffbac')
 for(let j=0;j<n;j++){
 const r=i===0?12:14
 s+=poly('18,18 '+pt(j,r)+' '+pt(j+1,r),[a,b,c,d,d,c,b,a][Math.floor(j*8/n)])
 s+=poly(pt(j,r)+' '+pt(j+1,r)+' '+pt(j+.5,8),[b,c,d,a][j%4])
 }
 s+=poly('18,8 26,18 18,28 10,18',d)+poly('18,10 23,18 18,25 13,18',c)+poly('18,9 20,16 25,18 20,19 18,26 16,19 11,18 16,16',a)
 return '<svg viewBox="0 0 36 36">'+s+'</svg>'
}
const jewels=names.map((_,i)=>medal(i));
const classic=['🌱 冒芽','🚀 起飞','🔥 热浪','⚡ 超载','☄️ 炸场'];
const tech=['平稳','加速','高热','超载','爆发'];
const gem=id=>['gem','mini','royal'].includes(id);
function glyph(id,i){
  if(gem(id))return jewels[i];
  if(id==='ink'||id==='original')return '';
  const rect=(x,y,w,h,on)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx=".45" opacity="'+(on?1:.18)+'"/>';
  let g='';
  if(id==='pixel'){
    [4,1,4,2,0,2,3,1,3].forEach((k,j)=>g+=rect(1+j%3*6,1+Math.floor(j/3)*6,4.6,4.6,k<=i));
  }else for(let j=0;j<5;j++)g+=id==='signal'?rect(1+j*3.5,14-j*2.75,2.45,3+j*2.75,j<=i):rect(4+j*3,3,2.1,12,j<=i);
  return '<svg viewBox="0 0 18 18" fill="currentColor"><g transform="'+(id==='boost'?'translate(1 0) skewX(-16)':'')+'">'+g+'</g></svg>';
}
function title(id,i){return (gem(id)?names:id==='original'?classic:tech)[i]}
function render(id,i,v,flat=false){
  id=normalize(id);
  if(!Number.isInteger(i)||i<0||i>4||!/^\d[\d.,]*[kKmMbB]?$/.test(v))return '';
  const label=id==='mini'?'':id==='ink'?(i===4?'爆了':''):title(id,i);
  return '<span class="kp-chip '+id+' t'+i+(flat?' bare':'')+'">'+glyph(id,i)+label+' '+v+'/h</span>';
}
const css=`
.kp-chip{box-sizing:border-box;position:relative;isolation:isolate;display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;gap:3px;height:18px;padding:0 5px 0 3px;white-space:nowrap;font:650 11px/16px -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:0;font-variant-numeric:tabular-nums;border-radius:5px;color:var(--fg);background:var(--bg);border:1px solid var(--line,transparent)}
.kp-chip svg{display:block;width:16px;height:16px;flex:none}
.kp-chip.t0{--fg:#4f6275;--bg:#edf1f6;--line:#dce2eb}
.kp-chip.t1{--fg:#07549b;--bg:#def3ff;--line:#acdefd}
.kp-chip.t2{--fg:#6124a2;--bg:#efe5ff;--line:#dbc3fa}
.kp-chip.t3{--fg:#843407;--bg:#ffedbd;--line:#ffda84}
.kp-chip.t4{--fg:#fff;--bg:#41136e;--line:#bb97fa}
.kp-chip.royal{height:22px;font-size:12px;padding-left:0}
.kp-chip.royal svg{width:23px;height:23px}
.kp-chip.mini{padding:0 3px;gap:2px;font-size:12px}
.kp-chip:is(.mini,.gem,.royal).t4:not(.bare){background:linear-gradient(115deg,#351151 22%,#6434a8 40%,#a965bf 46%,#321451 54%,#241344 80%) 100% center/320% 100%;border-color:#dc9aff;box-shadow:0 0 4px #a758ff70}
.kp-chip.mini.t4:not(.bare){background:linear-gradient(115deg,#eee6ff,#fff,#eadcff) 100% center/250% 100%;color:#51198e}
@media(prefers-reduced-motion:no-preference){
.kp-chip:is(.mini,.gem,.royal).t4:not(.bare){animation:kpSweep 3.6s ease-in-out infinite}
.kp-chip.royal.t4:not(.bare)::after{content:"✦";position:absolute;top:-6px;right:1px;font-size:10px;color:#ffdf81;text-shadow:-21px 17px #ba90ff,-58px -1px #55eaff;animation:kpGlint 1.8s ease-in-out infinite alternate}}
@keyframes kpSweep{0%,22%{background-position:100% center}78%,100%{background-position:0 center}}
@keyframes kpGlint{from{opacity:.15;transform:translateY(2px)}to{opacity:1;transform:translateY(-2px)}}
.kp-chip.signal{--fg:#004ca9;--bg:#e5f1ff;--line:transparent}
.kp-chip.boost{--fg:#00615e;--bg:#def6f4;--line:transparent}
.kp-chip.pixel{--fg:#694600;--bg:#fbefd0;--line:transparent}
.kp-chip.signal.t4{--fg:white;--bg:#0057ff}
.kp-chip.boost.t4{--fg:#75fff3;--bg:#093d52}
.kp-chip.pixel.t4{--fg:#ffde89;--bg:#201f1e}
.kp-chip.ink,.kp-chip.bare,.kp-chip.mini:not(.t4){background:none;border-color:transparent}
.kp-chip.ink{color:#394958}
.kp-chip.ink.t1{text-decoration:underline 2px #0057ff;text-underline-offset:3px}
.kp-chip.ink:is(.t2,.t3,.t4){background:linear-gradient(176deg,transparent 26%,#ffe470 27% 81%,transparent 82%);color:#172135}
.kp-chip.ink.t2{background:linear-gradient(176deg,transparent 26%,#99ddff 27% 81%,transparent 82%)}
.kp-chip.ink.t4{border:2px solid #ed422a;border-radius:55% 44% 56% 41%}
.kp-chip.bare.t4{color:#7231b8}
.kp-chip.ink.bare:is(.t2,.t3,.t4){background:transparent;color:inherit;border-color:transparent}
:host([data-dark]) .kp-chip:is(.bare,.mini:not(.t4),.ink.t0,.ink.t1),.dark .kp-chip:is(.bare,.mini:not(.t4),.ink.t0,.ink.t1),:host([dark]) .kp-chip:is(.bare,.mini:not(.t4),.ink.t0,.ink.t1){color:#e1eaff}
.kp-chip.original{padding:0 6px;border-radius:99px}
.kp-chip.original.t1{background:#0057ff;color:white}
.kp-chip.original.t2{background:#c32125;color:white}
.kp-chip.original.t3{background:#6124bb;color:white}
.kp-chip.original.t4{background:linear-gradient(110deg,#003dc2,#6020c9,#bd005b)}
`;
const pickerCSS=`
.kp-samples{gap:8px;padding:8px 0}.kp-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,218px),1fr));gap:6px}
.kp-list label.kp-choice{display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;padding:8px;border-radius:10px;border:1px solid #8996aa50;cursor:pointer}
.kp-choice:has(:checked){outline:2px solid #4887fa;outline-offset:-2px;background:#408aff11}
.kp-choice input{accent-color:#0057ff;margin:0 4px 0 0}
.kp-choice>span:first-child{display:flex;align-items:center;font-size:12px}
`;
function samples(id){
  return ['620','5.2k','24k','67k','153k'].map((v,i)=>render(id,i,v)).join('');
}
function picker(c){
  return '<strong>流速徽章样式</strong><div class="kp-list">'+choices.map(([id,name])=>
    '<label class="kp-choice"><span><input type="radio" name="skin" value="'+id+'" '+(normalize(c.skin)===id?'checked':'')+'>'+name+'</span>'+render(id,4,'153k')+'</label>').join('')+'</div><small>五档预览 · 默认门槛示例</small><div class="row wrap kp-samples">'+samples(c.skin)+'</div><small>保存后只对当前账号生效，流速和评分不变。</small>';
}
return {normalize,render,css,pickerCSS,picker,title,samples};
})();
