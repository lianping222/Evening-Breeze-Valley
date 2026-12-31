// 湖对岸的王城。手记、院门和湖畔共用一座建筑，只画已经完成的工序。
(() => {
'use strict';
const F=window.Farm,pi=Math.PI;
const views={yard:[911,200,.394],lake:[820,247,.51]};
const still=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
const stage=s=>s.crown?.parts?.length||0;
const seasonColors=[['#47694e','#89a451','#bbbf65'],['#825333','#b77c3d','#e7b851'],
  ['#526b76','#8498a6','#e0e8e8'],['#486f58','#81ae6b','#d2ce8b']];
const names=['山坡还空着','立好测绘木桩','引水渠通了','玫瑰城墙合拢','面包长廊落成','钟楼报时','金穗大殿封顶'];
let cache=null;
function build(n,season,opened,trim){
  const sheet=document.createElement('canvas');
  sheet.width=1600;sheet.height=700;
  const g=sheet.getContext('2d'),lights=[],flags=[];
  g.scale(2,2);g.lineJoin='round';g.lineCap='round';
  const [pine,leaf,grass]=seasonColors[season],snow=season===2;
  const ink='#674941',gold='#e6af4b',tile='#194c5b',sun='#ffecb6';
  let seed=52647;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  function color(x,y,u,v,...shades){
    const a=g.createLinearGradient(x,y,u,v);
    shades.forEach((s,i)=>a.addColorStop(i/(shades.length-1),s));return a;
  }
  function paint(fill,stroke,w=1){
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
  }
  function path(points,fill,stroke,w){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);
    if(fill)g.closePath();paint(fill,stroke,w);
  }
  function dot(x,y,r,h,fill,line,w){
    g.beginPath();g.ellipse(x,y,r,h,0,0,2*pi);paint(fill,line,w);
  }
  function arch(x,y,r,h,fill,edge,w){
    g.beginPath();g.moveTo(x-r,y);g.arc(x,y-h+r,r,pi,2*pi);g.lineTo(x+r,y);
    paint(fill,edge,w);
  }
  function windowAt(x,y,r,h){
    arch(x,y,r+1.8,h+3,'#e0ab73',sun,1.3);
    arch(x,y,r,h,color(x,y-h,x,y,'#183444','#54738a'),ink);
    rect(x-.55,y-h,1.1,h,'#d2b380');rect(x-r,y-h*.62,r*2,1,'#c09a66');
    rect(x-r-2,y,r*2+4,2,'#ffe9b1');lights.push([x,y-h*.46,r,h]);
  }
  function stone(x,y,w,h,round=false){
    const tint=round?color(x,y,x+w,y,'#956851','#edb67f','#ffe4ac','#ffefc8','#ba805d'):
      color(x,y,x,y+h,'#b57956','#f3c388','#ffe8b9','#d89d6c');
    rect(x,y,w,h,tint);
    for(let j=6;j<h;j+=7)for(let i=(j%2?-6:0);i<w-1;i+=12){
      const a=Math.max(0,i),l=Math.min(w,i+11.5)-a;
      rect(x+a,y+j-5,l,5,rnd()<.55?'#fff4cf33':'#9f65451a');
      rect(x+a,y+j,l,.7,'#895e4738');
    }
    rect(x,y,1.5,h,ink);rect(x+w-1,y,1,h,'#906148');
    rect(x-2,y,w+4,5,'#9e684d');rect(x-3,y-1,w+6,3,sun);
    rect(x,y+h-4,w,3,'#926244');
  }
  function roof(x,y,w,h,tip){
    const left=x-w/2,right=x+w/2,top=y-h,k=tip?1:w*.32;
    const face=color(left,y,right,top,tile,'#346270','#589896','#246071','#133846');
    const shape=[left-3,y,x-k,top,x+k,top,right+3,y];
    path(shape,face,ink,1.65);
    g.save();g.clip();
    for(let j=0;j<h;j+=5)for(let i=left-(j%2)*3;i<right;i+=8){
      rect(i,y-j-5,7.5,4.4,rnd()>.42?'#05283830':'#cee3c434');
      rect(i,y-j,7.2,.6,'#a9d8cb69');
    }
    path([x+k,top,right+4,y,x+w*.22,y], '#0f304655');g.restore();
    path([left-3,y,x-k,top,x+k,top,right+3,y],null,snow?'#fffef2':'#e4c680',snow?3.7:1.4);
    rect(left-4,y-1,w+8,3,ink);rect(left-4,y-2,w+8,1.7,gold);
    if(tip){
      rect(x-1,top-9,2,11,ink);dot(x,top-4,3.5,4.4,gold,ink);
      dot(x+.9,top-5,1.3,1.7,sun);
    }
  }
  function flag(x,y,w,c){
    rect(x-1.2,y-w*.72,2.4,w*.9,ink);
    dot(x,y-w*.72,2.6,3.3,gold,ink);
    flags.push([x,y-w*.72+3,w,c]);
  }
  function turret(x,y,w,h,spire,cloth){
    stone(x-w/2,y,w,h,true);
    for(let a=y+24;a<y+h-4;a+=26){
      windowAt(x,a,w*.09,14);
      if(w>34)for(const dir of [-1,1])windowAt(x+dir*w*.31,a,2.3,11);
    }
    stone(x-w*.57,y-9,w*1.14,15,true);
    for(let j=0;j<6;j++)rect(x-w*.47+j*w*.18,y-3,2,4,'#80543b');
    roof(x,y-9,w+10,spire,true);
    if(cloth)flag(x,y-spire-11,Math.min(35,w),cloth);
  }
  function tree(x,y,h){
    rect(x-1.6,y-h*.5,3.2,h*.5,'#64422e');
    for(let i=0;i<8;i++){
      const a=y-h*(.17+i*.105),r=h*(.13-i*.012);
      dot(x,a,r,h*.155,pine);
      dot(x+r*.25,a-h*.042,r*.76,h*.12,i>5?grass:leaf);
      if(snow)dot(x,a-h*.084,r*.8,h*.054,grass);
    }
  }
  function hedge(x,y,r,rose=false){
    dot(x,y,r,r*.44,pine);
    for(let i=0;i<36;i++){
      const a=rnd()*pi,d=rnd();
      const u=x+Math.cos(a)*r*d,v=y-Math.sin(a)*r*.53*d;
      dot(u,v,2+r*.16,1+r*.12,i%3===0?pine:i%3===1?leaf:grass);
      if(rose&&i%4===0)dot(u,v,2.3,2,season===2?'#fff8df':i%8?'#ae3743':'#f99476','#fff2ce',.6);
    }
  }
  // 顺着地势堆起石基，前沿由灌木、河道和山坡遮住。
  const slope=g.createRadialGradient(400,282,0,400,282,411);
  slope.addColorStop(0,pine);slope.addColorStop(.7,pine);slope.addColorStop(1,pine+'00');
  g.save();g.translate(400,282);g.scale(1,.145);g.translate(-400,-282);
  rect(-11,-130,822,822,slope);g.restore();
  dot(400,290,358,35,color(0,248,0,318,grass,leaf,pine));
  for(let j=0;j<48;j++)hedge(96+j*13,277+13*Math.cos(j*.13),10+20*rnd());
  for(const i of [100,122,137,171,635,659,700,718])tree(i,280,32+rnd()*47);
  path([153,278,242,230,541,227,659,278,505,302,284,301],color(0,230,0,301,'#a37952','#ecd6a2'),ink);
  for(let i=0;i<140;i++)rect(218+rnd()*340,253+rnd()*29,3+rnd()*13,1,'#74543033');
  if(n<3){
    for(const x of [197,293,408,517,608]){
      rect(x,216,5,64,'#6c4730');rect(x+2,218,2,61,'#f7d997');
      flag(x+2,218,23,'#bd4a31');
    }
    path([198,235,245,246,294,235,352,246,409,235,465,246,520,235,569,246,610,235],null,ink,1.9);
    path([367,255,408,191,479,195,518,255],'#fcd797',ink,2);
    path([367,255,408,191,432,255],'#c78857',ink,1.5);
    path([391,255,407,207,418,255],'#61413b',ink);
    for(let i=0;i<4;i++)path([420+i*17,195,448+i*17,255],null,'#ffedbd',3);
    for(let i=0;i<4;i++)rect(246+i*2,252+i*6,79,5,i%2?'#ae6540':'#814422');
  }
  if(n>=2){
    // 左侧高架水渠把山泉引入城门旁的蓄水池。
    for(let i=0;i<5;i++){
      const x=107+36*i;
      arch(x,281,18,63,color(0,218,0,281,pine,'#b0c989'),'#7d503d',6);
      arch(x,282,16,59,null,'#f6d49e',3);
      rect(x-20,240,6,40,'#d8aa71');
    }
    stone(84,207,193,13);rect(85,206,192,4,'#78c4bc');
    path([264,208,272,208,292,281,321,291,299,298,265,278],'#72b9bf','#caebd7',2);
    dot(295,284,60,10,'#87c6bc','#edebc8',3);
    path([271,281,312,282,393,312,452,337,398,334,356,312],'#64999c');
    for(const [x,y] of [[250,283],[300,286],[310,291],[340,302],[383,318]])rect(x,y,24,1.9,'#fff3c9');
    turret(84,207,20,74,25);
  }
  if(n>=6){
    // 后殿、中央坡屋顶和两侧的尖塔。
    for(const [x,y] of [[340,129],[535,133],[584,155]])turret(x,y,35,129,58);
    stone(340,119,179,148);roof(430,118,196,52,false);
    for(let j=0;j<3;j++)for(let i=0;i<6;i++)windowAt(364+26*i,151+34*j,7,22);
    for(let i=0;i<3;i++){
      const x=388+42*i;
      stone(x-10,94,20,22);windowAt(x,112,5,14);roof(x,93,24,13,true);
    }
    turret(346,145,44,116,78,trim);turret(517,145,44,116,78,trim);
    flag(430,68,51,opened?trim:'#b23e35');
    dot(430,177,27,26,'#86614d',sun,3);dot(430,177,23,22,'#295970',gold,3);
    path([413,169,423,177,430,163,437,177,447,169,442,187,418,187],gold,sun,1.4);
  }
  if(n>=4){
    for(const [x,w] of [[195,140],[521,109]]){
      stone(x,196,w,69);roof(x+w/2,196,w+8,32,false);
      for(let i=x+16;i<x+w-6;i+=25){
        windowAt(i,219,5,14);
        arch(i,261,9,34,'#603f35','#ffdb99',3);
        rect(i-6,239,12,13,'#cb643b');
      }
      for(let i=x+30;i<x+w-10;i+=39)rect(i,151,8,25,'#eac08b');
    }
    for(let j=0;j<5;j++){
      const x=354+j*31;
      arch(x,260,15,47,'#875444',sun,5);
      rect(x-11,228,22,8,'#e57544');rect(x-3,228,6,8,'#fff2c8');
    }
    stone(329,199,197,15);roof(427,199,200,17,false);
  }
  if(n>=5){
    const x=272;
    stone(x-24,119,48,131);
    for(let i=0;i<3;i++)windowAt(x-15+i*15,195,4.8,30);
    stone(x-29,91,58,70);
    for(let i=0;i<4;i++)windowAt(x-19.5+i*13,107,3.8,11);
    dot(x,133,21,21,'#214554','#98642f',3);dot(x,133,17,17,sun,gold,2);
    for(let i=0;i<12;i++)dot(x+13*Math.cos(i*pi/6),133+13*Math.sin(i*pi/6),1.1,1.1,ink);
    path([x-8,125,x,133,x+10,128],null,ink,2.5);
    roof(x,90,67,50,true);flag(x,39,36,trim);
  }
  if(n>=3){
    for(const [x,w] of [[165,209],[480,184]]){
      stone(x,249,w,43);
      for(let i=x;i<x+w-4;i+=14)stone(i,241,9,11);
      for(let i=x+22;i<x+w-17;i+=32)windowAt(i,277,3,14);
    }
    for(const x of [172,658])turret(x,213,37,79,44,'#cf5138');
    if(n>=6){
      stone(372,222,112,74);
      path([370,223,428,198,487,223],'#f8ce8a',ink,2);
      arch(428,296,30,66,opened?'#efbd68':'#633d32',sun,5);
      if(!opened)for(let i=-3;i<=3;i++)rect(427+i*7,242,2,53,'#b67b48');
      else{
        arch(428,295,24,58,'#ffeec3',gold,2);
        for(const x of [386,470])flag(x,217,31,trim);
      }
    }else{
      arch(428,293,53,57,'#684431',sun,7);
      for(let j=-4;j<=4;j++)rect(426+j*10,263,3,30,'#b88c5c');
    }
    turret(369,242,25,53,30);turret(486,242,25,53,30);
    path([404,293,450,293,489,325,383,324],'#dbbd88',sun,2);
    for(let i=0;i<4;i++)rect(404-i*5,295+i*6,46+12*i,2,'#a27a5e');
  }
  for(let i=0;i<34;i++){
    const x=83+i*19;
    if(Math.abs(x-433)>49)hedge(x,298+4*Math.sin(i*1.7),11+9*rnd(),n>=3&&x>145&&x<685);
  }
  for(let i=0;i<95;i++){
    const x=32+rnd()*736;
    if(Math.abs(x-435)>55)hedge(x,306+9*Math.sin(x*.03)+rnd()*9,5+8*rnd(),n>=3&&i%5===1);
  }
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<7500;i++){
    const x=60+680*rnd(),y=20+306*rnd();
    rect(x,y,.8+rnd()*2,rnd()*2,rnd()<.5?'#ffd98736':'#432e2924');
  }
  return {sheet,lights,flags};
}
function render(g,s,t,alpha=1,night=0){
  const n=stage(s),season=F.season(s.day),opened=Crown.found(s),trim=Crown.colors[s.crown.trim];
  const key=[n,season,opened,trim].join();
  if(!cache||cache.key!==key)cache={key,...build(n,season,opened,trim)};
  g.save();g.globalAlpha=alpha;
  g.drawImage(cache.sheet,0,0,800,350);
  for(const [x,y,w,c] of cache.flags){
    g.beginPath();
    for(let i=0;i<=16;i++){
      const j=i<=8?i:16-i,u=j/8;
      const wave=4*Math.sin(t*2.9-u*6+x)*u;
      g.lineTo(x+w*u,y+wave+(i>8?w*.36:0));
    }
    g.closePath();g.fillStyle=c;g.fill();g.strokeStyle='#995636';g.lineWidth=1;g.stroke();
  }
  if(n>=2)for(let i=0;i<8;i++){
    const k=(t*.84+i*.125)%1;g.fillStyle='#fffce2c2';g.fillRect(266+13*k,212+61*k,3,6);
  }
  if(night)windows(g,night);
  g.restore();
}
function windows(g,dark){
  if(!cache)return;
  g.save();g.globalAlpha=dark*.86;g.fillStyle='#ffd47a';
  for(const [x,y,r,h] of cache.lights)if(Math.floor(x+y)%4)g.fillRect(x-r*.78,y-h*.34,r*1.5,h*.66);
  g.restore();
}
function view(g,s,t,light=false){
  const place=views[s.place];
  if(!place||!stage(s))return;
  const [x,y,k]=place;
  g.save();g.translate(x-400*k,y-300*k);g.scale(k,k);
  if(light)windows(g,F.night(s));
  else{
    if(still?.matches)t=0;
    render(g,s,t,s.weather==='rain'?.72:s.place==='yard'?.83:.93);
    if(s.place==='lake'){
      // 水中只留波纹切开的倒影，越远越轻。
      for(let i=0;i<49;i++){
        g.globalAlpha=.18*(1-i/49);
        g.drawImage(cache.sheet,0,595-i*11,1600,10,6*Math.sin(.95*i+t*2),369+i*3,800,2.6);
      }
    }
  }
  g.restore();
}
function plate(c,s){
  if(!c)return;
  c.width=1440;c.height=588;
  const g=c.getContext('2d');g.scale(1.5,1.5);
  const sky=g.createLinearGradient(0,0,0,392);
  ['#4e87ab','#8ec8d1','#f8e1aa','#edb97f'].forEach((v,i)=>sky.addColorStop(i/3,v));
  g.fillStyle=sky;g.fillRect(0,0,960,392);
  g.fillStyle='#fff0bb';g.beginPath();g.arc(721,111,46,0,2*pi);g.fill();
  let seed=347;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<10;i++){
    const x=rand()*1010,y=16+rand()*100;
    for(let j=0;j<18;j++){
      const v=rand()-.5;
      g.fillStyle='rgba(255,237,198,.19)';g.beginPath();
      g.ellipse(x+v*130,y-Math.sin((v+.5)*pi)*rand()*13,12+rand()*31,2+rand()*6,0,0,2*pi);g.fill();
    }
  }
  for(let j=0;j<4;j++){
    g.beginPath();g.moveTo(0,380);
    let last=0;
    for(let i=0;i<=960;i+=2){
      last=last*.87+rand()*8-4;
      g.lineTo(i,145+j*50+32*Math.sin(.012*i+j*5)+13*Math.cos(i*.04+2*j)+last+(j>1?rand()*10:0));
    }
    g.lineTo(960,380);g.fillStyle=['#8198a5','#6d9191','#618166','#536a48'][j];g.fill();
  }
  g.fillStyle='#699997';g.fillRect(0,326,960,66);
  for(let i=0;i<180;i++){
    g.fillStyle=i%2?'#fff1b845':'#4e788779';g.fillRect((i*479.1)%960,327+(i*13.1)%64,7+i%29,2);
  }
  if(stage(s)){
    g.save();g.translate(80,28);render(g,s,1,1);g.restore();
  }
  for(const side of [-1,1])for(let j=0;j<12;j++){
    const x=(side<0?155:805)+side*j*15,y=382-7*j,h=28+rand()*95+j*4;
    g.fillStyle=j%2?'#2d5645':'#314f42';g.fillRect(x-2,y-h,5,h);
    for(let i=0;i<8;i++){
      const r=h*(.08+i*.021),v=y-h+i*h*.115;
      g.beginPath();g.moveTo(x,v-12);g.lineTo(x+r,v+17);g.lineTo(x-r,v+17);g.fill();
    }
  }
  for(let i=0;i<15;i++){
    const x=710+Math.sin(i*13)*121,y=40+Math.cos(i*27)*21;
    g.beginPath();g.moveTo(x-7,y);g.quadraticCurveTo(x-4,y-3,x,y+2);g.quadraticCurveTo(x+5,y-4,x+8,y);
    g.strokeStyle='#3e5d64';g.lineWidth=1.6;g.stroke();
  }
}
window.Skyline={view,plate,stage,names};
})();
