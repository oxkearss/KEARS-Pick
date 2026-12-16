'use strict';
const Flow=(()=>{
  const defaults={accent:'#c59741',yes:'#f2cc75',no:'#f49b97'};
  const colors=x=>Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,/^#[0-9a-f]{6}$/i.test(x?.[k])?x[k]:v]));
  function ink(hex){
    const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b>.18?'#141416':'#ffffff';
  }
  function queries(group){
    let term='';const parts=[];
    for(const u of new Set(group.members.filter(Desk.valid))){
      const token='from:'+u;
      if(term&&term.length+token.length+4>450){parts.push(term);term=''}
      term+=(term?' OR ':'')+token;
    }
    if(term)parts.push(term);
    return parts;
  }
  function search(term){
    const url=new URL('/search','https://x.com');
    url.searchParams.set('q',term);url.searchParams.set('src','typed_query');url.searchParams.set('f','live');
    return url.href;
  }
  // Pure concentric radial fan around the live '+' center for Special Follow avatars only.
  function fan(count,cx,cy,w,h,obstacle){
    const slots=[];
    const belowRoom=h-cy,aboveRoom=cy;
    const side=belowRoom>=72||belowRoom>=aboveRoom?1:-1;
    const room=side>0?belowRoom:aboveRoom;
    const toolY=side*Math.min(room-24,56);
    const toolX=Math.max(8,Math.min(cx-110,w-248));
    const point=(angle,r)=>[Math.cos(angle*Math.PI/180)*r,Math.sin(angle*Math.PI/180)*r];
    const minGap=44;
    const fits=([x,y])=>{
      const X=cx+x,Y=cy+y;
      return X>=24&&X<=w-24&&Y>=24&&Y<=h-24&&
        (!obstacle||Math.hypot(X-obstacle.x,Y-obstacle.y)>44)&&
        !(x<-10&&Math.abs(y)<38)&&
        slots.every(o=>Math.hypot(x-o.x,y-o.y)>=minGap);
    };
    const symAngles=(limit,step)=>{
      const out=[0];
      for(let a=step;a<=limit;a+=step){out.push(-a,a)}
      return out;
    };
    const twoRing=count>10;
    const inner=twoRing?Math.min(10,Math.max(7,Math.round(count*.38))):count;
    const r0=twoRing?78:count<=4?72:count<=7?80:86;
    const r1=132;
    const radii=[r0,r1];
    for(let band=0;band<(twoRing?2:1);band++){
      const n=band?count-inner:inner,r=radii[band],target=band?count:inner;
      const minDeg=2*Math.asin(Math.min(.95,(minGap+3)/(2*r)))*180/Math.PI;
      const step=Math.max(band?21.5:34,minDeg);
      const half=Math.min(band?146:140,Math.max(0,(n-1)*step/2));
      const ideal=Array.from({length:n},(_,i)=>point(n===1?0:-half+2*half*i/(n-1),r));
      if(ideal.every(fits)){
        for(const [x,y] of ideal)slots.push({x,y,band});
      }else{
        const candidates=[];
        for(const a of symAngles(158,2)){
          const xy=point(a,r);
          if(fits(xy))candidates.push({a,xy});
        }
        const picked=[];
        for(const item of candidates){
          if(picked.length===n)break;
          if(picked.every(o=>Math.hypot(item.xy[0]-o.xy[0],item.xy[1]-o.xy[1])>=minGap))picked.push(item);
        }
        picked.sort((a,b)=>a.a-b.a);
        for(const {xy:[x,y]} of picked){
          if(slots.length===target)break;
          slots.push({x,y,band});
        }
      }
    }
    for(let r=74;slots.length<count&&r<Math.hypot(w,h);r+=24){
      for(const a of symAngles(162,3)){
        if(slots.length>=count)break;
        const xy=point(a,r);
        if(fits(xy))slots.push({x:xy[0],y:xy[1],band:slots.length<inner?0:1});
      }
    }
    if(slots.length<count){
      for(let y=24;y<=h-24&&slots.length<count;y+=5)
        for(let x=24;x<=w-24&&slots.length<count;x+=5)
          if(fits([x-cx,y-cy]))slots.push({x:x-cx,y:y-cy,band:slots.length<inner?0:1});
    }
    return {slots,toolX:toolX-cx,toolY};
  }
  return {colors,defaults,ink,queries,search,fan};
})();
if(typeof module!=='undefined')module.exports=Flow;
