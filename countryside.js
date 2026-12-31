// 湖岸、牧场和山坡都使用绘本坐标。可点的地物与实际绘制用同一组位置。
(() => {
'use strict';
const F=Farm,R=Ranch,L=Lake,T=Terrace,{oval,glow,ring}=Air;
const yards=[131,385,637,963,1215,1469],walls=[176,395,637,943,1198,1420];
const shops=['dairy','loom','bakery','patisserie','pavilion','fountain','pergola'];
const storefronts=[127,351,575,800,1025,1249,1473];
const shopY=[442,423,441,448,421,440,461],wallY=[268,283,254,265,291,277];
const swatches={dawn:'#dc6546',sky:'#5baacf',wheat:'#ffcc61'};
let roost=null,changeAt=-100,street=false,hits=[],sailing=null,festival=false;
const reset=()=>{roost=null;changeAt=-100;street=false;festival=false;hits=[];sailing=null};
const toggle=()=>{street=!street;hits=[]};
const draw=(g,k,x,y,w,h=w)=>Produce.draw(g,k,3,x,y,w,h);
const plot=(w,i)=>w?[i%2?1159:441,438+Math.floor(i/2)*156]:[[340,800,1260][i%3],i<3?507:712];
function signs(s,list){
  const add=(kind,arg,label,icon,x,y,fx,fy,rect)=>{
    list.push({kind,arg,key:kind+'-'+arg,label,icon,x,y,fx,fy,rect});
  };
  if(s.place==='kingdom'||s.place==='throne')return;
  if(s.place==='lake'){
    list.find(p=>p.kind==='lake').label=L.stage(s)?L.party(s)?'星光晚会':'船屋':'打开船屋';
    if(!s.lake.opened)list.pop();
  }
  if(s.place==='ranch'){
    if(!street){
      list.push({kind:'warehouse',arg:'',key:'warehouse-',label:'',icon:Warehouse.icon(s),x:806,y:235,fx:796,fy:498,rect:[720,182,882,358]});
    }
    if(street){
      const back=list[0];list.length=0;
      list.push(back);
      add('street','','回牧场','cow',747,149,786,532,[650,77,890,180]);
      add('workshop','','工坊订单','journal',1203,156,1202,542,[1090,80,1340,185]);
      add('mill','','磨饲料','handmill',405,166,442,566,[325,93,497,206]);
      shops.forEach((k,i)=>{
        const x=storefronts[i],q=Workshop.plans[k];
        add('shopfront',k,Workshop.built(s,k)?'':q.name,k,x,285+(i%2)*65,x,536,[x-98,247,x+98,452]);
      });
    }else{
      list.find(p=>p.kind==='castle').label=s.ranch.name;
      R.ids.forEach((k,i)=>{
        const x=yards[i],house=R.animals[k].house;
        add('pen',k,!i&&!R.level(s,k)?'鸡舍':'',k+'House',x,365,x,528,[x-95,328,x+95,499]);
      });
    }
  }
  if(s.place==='terrace'||s.place==='wheat'){
    const w=s.place==='wheat';
    for(let i=0;i<6;i++){
      const [x,y]=plot(w,i),d=w?273:183;
      const ripe=w?Wheat.stage(s,i)===3:s.terrace.rows[i].some(p=>p&&T.stage(s,p)===3);
      const next=w?Wheat.open(s):s.terrace.open;
      const label=ripe?'收获':i===next?(w?'开垦':'开地'):i===0&&!w&&!s.terrace.rows[0].some(Boolean)?'种点什么':'';
      add(w?'furrow':'field',String(i),label,w?'wheat':T.ids[i],x,y-71,w?i%2?850:747:x,y+(w?10:78),[x-d,y-84,x+d,y+51]);
    }
  }
}
function hit(s,x,y){
  if(s.place!=='ranch'&&s.place!=='works')return;
  const h=hits.find(a=>Math.abs(x-a.x)<a.w&&y>a.y-a.h&&y<a.y+9);
  return h&&[h.kind,h.id];
}
function stroke(g,x,y,u,v,color,width=2){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function pennant(g,x,y,w,h,c,t){
  g.save();g.translate(x,y);g.beginPath();g.moveTo(0,0);
  const a=4*Math.sin(t*2+x*.02);g.quadraticCurveTo(w*.4,3+a,w,a-3);
  g.lineTo(w*.75,h*.47+a);g.lineTo(w,h+a);g.quadraticCurveTo(w*.5,h+3+a,0,h);
  g.fillStyle=c;g.fill();g.strokeStyle='#53391d72';g.lineWidth=1;g.stroke();g.restore();
}
function toast(g,x,y,k){
  oval(g,x,y,21,21,'#ffefcafa');oval(g,x,y,19,19,'#fffbdf');
  draw(g,k,x,y+14,31,29);
}
function inset(g,k,x,y,size,opacity=.24){
  g.save();g.globalAlpha=opacity;g.translate(x,y+3);g.scale(1,-.32);draw(g,k,0,0,size);g.restore();
  ring(g,x,y,size*.5,.33,.088);draw(g,k,x,y,size);
}
const boatX=t=>876+222*Math.cos((t-(sailing??t))*.18);
function water(s,g,t,bench){
  g.save();
  g.beginPath();g.moveTo(516,292);g.lineTo(1389,292);g.lineTo(1362,496);g.lineTo(938,531);
  g.lineTo(922,406);g.lineTo(825,406);g.lineTo(683,512);g.lineTo(572,481);g.closePath();g.clip();
  Air.water(g,s,t,497,282,911,247,187);
  g.restore();
  const dx=Math.cos(t*.105),direction=dx>0?1:-1;
  const x=936-279*Math.sin(t*.105),y=370+13*Math.cos(t*.21);
  for(let i=3;i>=0;i--){
    const u=x+(i?direction*(40+32*i):0),v=y+(i?7*Math.sin(i+t*1.1):0);
    g.save();g.translate(u,v);g.scale(direction,1);
    for(let j=0;j<2;j++){
      const p=(t*.68+j*.5+i*.4)%1;ring(g,(i?27:54)*p,2,(i?14:36)+15*p,.36*(1-p),.14);
    }
    inset(g,i?'cygnet':'swan',0,0,i?26:76);g.restore();
  }
  if(bench!=='boat')sailing=null;
  if(!s.lake.opened)return;
  if(bench==='boat'&&sailing===null)sailing=t;
  const moving=bench==='boat',bx=moving?boatX(t):1072,by=(moving?397:512)+2.6*Math.sin(t*1.6);
  g.save();g.translate(bx,by);
  oval(g,0,1,110,9,'#163f5059');
  inset(g,'boat',0,0,245,.14);
  if(moving){
    g.save();g.beginPath();g.moveTo(-91,-250);g.lineTo(102,-250);
    g.lineTo(102,-67);g.quadraticCurveTo(0,-41,-91,-66);g.clip();
    Actors.sit(g,s.role,25,-76,122,-1,Actors.outfit(s));
    Actors.draw(g,'dog',-42,-50,76,'work',1,t);
    g.restore();
    ring(g,0,0,123+Math.sin(t)*7,.56,.11);
  }
  if(F.night(s)>.1)glow(g,-109,-34,47,'#ffb92fc3');
  g.restore();
}
function shore(s,list,g,t,shade){
  const n=L.stage(s);
  if(n>0){
    draw(g,'tulips',472,558,78);
    draw(g,'jar',226,434,39,60);
    draw(g,'sign',144,612,108);
  }
  if(n>=2){
    g.lineCap='round';
    for(const [x,y] of [[728,491],[783,452],[831,434]]){
      stroke(g,x,y,x,y-44,'#52331e',11);stroke(g,x,y,x,y-44,L.timber(s),7);
    }
    for(const [i,j] of [[728,783],[783,831]]){
      const a=i===728?448:409,b=j===783?409:390;
      stroke(g,i,a,j,b,'#604230',12);stroke(g,i,a-1,j,b-1,L.timber(s),8);stroke(g,i,a-4,j,b-4,'#fff1cc8c');
    }
  }
  if(n>=5){
    for(let j=0;j<2;j++){
      // 山坡开始施工后把彩旗挂高，给远处的钟塔和城门留出视线。
      const top=u=>s.crown?.parts?.length?
        [56+1510*u,-48+Math.sin(u*Math.PI)*83+j*8+4*Math.sin(u*12+t)]:
        [408+1085*u,158+Math.sin(u*Math.PI)*64+j*9+5*Math.sin(u*12+t)];
      const a=top(0);g.strokeStyle='#715538';g.lineWidth=2;g.beginPath();g.moveTo(...a);
      for(let i=1;i<=48;i++)g.lineTo(...top(i/48));g.stroke();
      if(!j)for(let i=1;i<=17;i++){
        const [x,y]=top(i/18),v=4*Math.sin(t*2+i);
        g.beginPath();g.moveTo(x-17,y);g.lineTo(x+17,y);g.lineTo(x+v,y+35+v);g.closePath();
        g.fillStyle=L.flags(s)[i%3];g.fill();g.strokeStyle='#654a2b7f';g.stroke();
      }
    }
  }
  list.push([605,()=>{shade(1350,606,119,15);draw(g,'seat',1350,609,212)}]);
  if(n>=3)list.push([613,()=>{
    shade(1171,609,98,21);draw(g,'feast',1171,620,183);draw(g,L.dish(s),1171,567,65);
  }]);
  shade(689,556,42,9);draw(g,'scope',685,557,126,146);
}
function shoreLight(s,g,t,bench){
  const n=L.stage(s),a=F.night(s);
  g.save();g.globalCompositeOperation='screen';
  const lamp=(x,y,r,c,w=3)=>{
    glow(g,x,y,r,c+'d6');oval(g,x,y,w,w*1.2,'#ffedaa');oval(g,x,y,w*.58,w*.74,'#fffbe3');
  };
  if(a>.01){
    g.globalAlpha=a;
    const f=Math.sin(t*.63),x=1259,y=197;
    const beam=g.createLinearGradient(x,y,x-355,y+80);
    beam.addColorStop(0,'#ffdf9399');beam.addColorStop(1,'#ffe4a000');
    g.beginPath();g.moveTo(x,y);g.lineTo(x-421,y+95*f-57);g.lineTo(x-421,y+95*f+53);g.fillStyle=beam;g.fill();
    lamp(x,y,51,'#ffe79c',6);
    for(let i=0;i<21;i++)oval(g,x+Math.sin(i+.52*t)*5,301+i*4.5,8+5*Math.cos(t+i),1.25,'#ffe79c94');
    if(n){lamp(319,285,99,'#ffa845',11);lamp(224,413,61,'#ffb128',6)}
    for(const [x,y] of [[865,217],[897,216],[742,238],[640,214],[1034,249]])lamp(x,y,14,'#ffb75e',2);
  }
  if(n>=4){
    g.globalAlpha=.15+.85*a;
    for(const [x,y] of [[727,449],[783,409],[831,390],[867,478],[1142,520],[1291,472],[394,369]])lamp(x,y,63,L.light(s),5);
    if(L.party(s))for(let i=0;i<14;i++){
      const x=532+(i*115+t*7)%799,y=317+Math.sin(i*5.7+t*.4)*13;
      g.globalCompositeOperation='source-over';draw(g,'paperBoat',x,y,34);
      g.globalCompositeOperation='screen';lamp(x,y-12,43,L.light(s));
    }
  }
  if(L.party(s))for(const x of [510,644,790,943,1090])glow(g,x,x===790?525:485,123,'#ffb15b73');
  g.restore();
}
function orchard(s,g,x,y,w){
  draw(g,['greenTree','redTree','snowTree','blossom'][F.season(s.day)],x,y,w);
}
// 草丛、石埂只在换季或地块变化时重画。种子固定在地面坐标上，缩放、转身都不会换位置。
let bank=null,bankKey='';
function landscape(s,g,key,paint){
  const season=F.season(s.day),tag=key+'-'+season+'-'+s.weather;
  if(!bank){bank=document.createElement('canvas');bank.width=1600;bank.height=660}
  if(bankKey!==tag){
    const c=bank.getContext('2d');
    c.clearRect(0,0,1600,660);c.save();c.translate(0,-180);c.lineCap='round';c.lineJoin='round';
    paint(c,season);c.restore();bankKey=tag;
  }
  g.drawImage(bank,0,180);
}
function flecks(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function patch(g,x,y,w,h,color,angle=0){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(w,h);
  const r=g.createRadialGradient(0,0,0,0,0,1);
  r.addColorStop(0,color);r.addColorStop(.54,color+'b0');r.addColorStop(1,color+'00');
  g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore();
}
function shadow(s,g,x,y,w,h){
  const wet=s.weather==='rain',night=F.night(s),sun=wet?0:(1-night)*Math.cos(s.minute*Math.PI/1440);
  const tone=F.season(s.day)===2?'#455875':'#43321e';
  g.save();g.globalAlpha*=wet?.26:.43;
  patch(g,x+sun*w*.44,y+2,w*1.35,h*1.53,tone,.21*sun);
  g.globalAlpha*=1.35;patch(g,x,y-1,w*.89,h*.64,tone);g.restore();
}
function beam(g,x,y,x2,y2,w){
  stroke(g,x,y,x2,y2,'#63462e',w+2);stroke(g,x,y,x2,y2,'#ac7850',w);
  stroke(g,x-1,y-w*.24,x2-1,y2-w*.24,'#efc693',w*.23);
}
function rail(g,x,y,n,dy=0){
  const count=Math.ceil(n/72);
  for(let j=0;j<=count;j++){
    const u=x+n*j/count,b=y+dy*j/count+Math.sin(j*2.5+x)*2;
    if(j)for(const a of [13,31])beam(g,u-n/count,b-a-dy/count,u,b-a,6);
    beam(g,u,b,u+Math.sin(u)*2,b-40,8);
    oval(g,u,b-41,4.8,2,'#f7d6a8');oval(g,u,b-30,1.4,1.4,'#644129');
  }
}
function stone(g,x,y,w,h,light){
  const r=flecks((x*719+y*81)|0);
  g.save();g.translate(x,y);g.rotate((r()-.5)*.28);
  g.beginPath();
  for(let i=0;i<9;i++){
    const a=i*.698+1.21,k=.83+r()*.25;
    g.lineTo(w*Math.cos(a)*k,h*Math.sin(a)*k);
  }
  g.closePath();g.lineWidth=1.2;g.strokeStyle='#6a523e';g.stroke();
  const fill=g.createLinearGradient(-w*.28,-h,w*.25,h);
  fill.addColorStop(0,light?'#eee0b9':'#d5c6a9');fill.addColorStop(.4,light?'#c8a57b':'#b39f81');
  fill.addColorStop(.5,light?'#ad8f6f':'#8a7d72');fill.addColorStop(1,'#625345');
  g.fillStyle=fill;g.fill();
  for(let i=0;i<7;i++)oval(g,(r()-.5)*w*1.37,(r()-.5)*h*1.4,w*r()*.2+.3,h*.12,i%3?'#5a452943':'#fff2bb73');
  g.restore();
}
const greens=[
  ['#4b6329','#647d34','#8f9e3b','#bac343','#e4d563'],
  ['#754424','#9a662e','#c17a31','#d99029','#f6bf43'],
  ['#544b4a','#6d7979','#88a09f','#c7d8df','#fffefa'],
  ['#466531','#5e893a','#91ab4a','#adc954','#cfe069']
];
function thicket(g,season,x,y,w,h,flowers=0){
  const rand=flecks((x*29+y*17)|0),colors=greens[season];
  g.save();g.globalAlpha=.43;patch(g,x,y,w*1.35,h*.39,season===2?'#53687b':'#4b501c');g.restore();
  // 小丘分几层点叶，亮叶面朝上，草根盖住每座房子的下沿。
  for(let j=0;j<7;j++){
    const a=(j-3)/3,b=x+a*w*.78,t=h*(.62+.38*rand())*(1-a*a*.48);
    oval(g,b,y-t*.41,w*.24,t*.55,colors[1]);
    for(let i=0;i<43;i++){
      const u=rand()*2-1,v=rand()*Math.sqrt(1-u*u),r=Math.min(w*.14,2+t*.19)*(.54+.46*rand());
      const xx=b+u*w*.25,yy=y-t*v;
      const k=Math.max(0,Math.min(4,Math.floor(v*3+rand()*2.3)));
      oval(g,xx,yy,r,r*.52,colors[k],(rand()-.5)*2.6);
      if(k>=3&&i%3===0)oval(g,xx,yy-1,r*.7,r*.16,'#fffcd675');
      if(season!==2&&flowers&&i%17===1&&v>.3){
        const tint=['','#fff6ce','#ef8460','#ab8ccf'][flowers];
        for(let f=0;f<5;f++)oval(g,xx+2*Math.cos(f*1.26),yy+2*Math.sin(f*1.26),1.9,1.8,tint);
        oval(g,xx,yy,1.5,1.5,'#f7b233');
      }
    }
  }
}
function verge(g,season,x,y,w,h,n){
  const rand=flecks((x*13+y*8)|0);
  for(let i=0;i<n;i++){
    const u=2*rand()-1,a=x+w*u,b=y+h*(rand()-.5)*Math.sqrt(1-u*u);
    if(i%9===5){
      stone(g,a,b,3+rand()*8,2+rand()*3,i%2);continue;
    }
    for(let j=-2;j<=2;j++){
      const k=rand()*11+3;
      stroke(g,a,b,a+j*(1+rand()*3),b-k,greens[season][i%2?2:1],1.5);
      if(i%5===0&&season!==2)oval(g,a+j*2,b-k,2.2,1.4,i%4?'#fff3ba':'#eda936');
    }
  }
}
function pool(g,x,y,w,h,ice){
  const rand=flecks(x+y);
  const water=g.createLinearGradient(0,y-h,0,y+h);
  water.addColorStop(0,ice?'#95b4c3':'#486233');water.addColorStop(.27,ice?'#b9d0d9':'#48888a');
  water.addColorStop(.72,ice?'#d8e5e4':'#79b2ad');water.addColorStop(1,ice?'#ebf4f4':'#b4b86c');
  const shore=[];
  g.save();g.beginPath();
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30,r=1+.038*Math.sin(a*5+x)+.025*Math.cos(a*3+y);
    const p=[x+Math.cos(a)*w*r,y+Math.sin(a)*h*r];shore.push(p);g.lineTo(...p);
  }
  g.closePath();g.strokeStyle=ice?'#f8f5ed':'#806538';g.lineWidth=9;g.stroke();g.fillStyle=water;g.fill();g.clip();
  for(let i=0;i<170;i++)oval(g,x+(rand()-.5)*w*2,y+(rand()-.5)*h*2,2+rand()*16,.3+rand(),i%3?'#f3ffe14d':'#23535549');
  g.restore();
  shore.forEach(([a,b],i)=>{
    if(i%4)stone(g,a,b,4+rand()*7,3+rand()*4,i%2);
    if(h>50&&(i%14<4||i<3))for(let j=0;j<6;j++){
      const q=a+rand()*21-10,v=b+3-26*rand(),u=q+rand()*12-6;
      stroke(g,q,b+4,u,v,ice?'#9e8c63':j%2?'#8ca13f':'#616129',2);
      if(!j)stroke(g,u,v,u+1,v-7,'#8c4929',3);
    }
  });
}
function mark(s,g,k,x,y,scale=1){
  shadow(s,g,x,y,37*scale,7);
  g.save();g.translate(x,y);g.scale(scale,scale);
  beam(g,0,0,0,-57,8);
  oval(g,0,-46,31,28,'#704828');oval(g,0,-48,29,26,'#c19755');oval(g,0,-48,26,23,'#ffebbd');
  draw(g,k,0,-29,41,36);g.restore();
}
function planted(g,k,x,y,w,h=w,flip=false){
  g.save();g.translate(x,y);if(flip)g.scale(-1,1);draw(g,k,0,0,w,h);g.restore();
}
function meadow(s,g){
  landscape(s,g,'ranch-'+street,(c,season)=>{
    const r=flecks(3731);
    for(const [x,y,w,h] of [[42,282,176,46],[339,294,142,33],[620,261,158,34],[999,285,157,44],[1234,282,181,33],[1493,251,195,48]]){
      rail(c,x-w*.66,y-8,w*1.23,9);thicket(c,season,x,y,w,h,x%3);
    }
    for(const x of [215,543,970,1329]){
      verge(c,season,x,315+r()*29,126,22,15);
      thicket(c,season,x,303+r()*63,52+r()*38,32,1);
    }
    if(street){
      for(let i=0;i<72;i++){
        const x=17+i*22;
        stone(c,x,455+7*Math.sin(x*.012),11+r()*3,4+r()*2,i%3);
      }
      for(const [x,y,w] of [[76,738,115],[1245,798,160],[1542,707,91],[316,771,120]]){
        verge(c,season,x,y,w*1.2,71,30);thicket(c,season,x,y,w,49,x%3+1);
      }
    }else{
      for(const [i,x] of yards.entries()){
        const y=houseY[i],a=i%2?1:-1;
        if(i!==4)rail(c,x-110,y-16,221,a*12);
        const u=x+a*89;
        thicket(c,season,u,y+6,50,47+i%3*7,i%4);verge(c,season,x,y+14,119,33,30);
      }
      pool(c,1220,638,116,68,season===2);
      for(const [x,y,w,n] of [[60,650,55,2],[280,753,45,1],[503,621,35,1],[632,795,86,3],
        [1080,760,58,1],[1112,695,24,3],[1301,580,31,1],[1546,712,61,2]]){
        verge(c,season,x,y,w*1.2,48,15);thicket(c,season,x,y,w,27,n);
      }
      rail(c,192,816,174,-13);rail(c,1267,803,117,11);
    }
  });
}
// 先排出每个牧栏内互不拥挤的落脚点。增加动物时不重新排列原来的伙伴。
const houseY=[479,443,471,459,451,481];
const grazing=yards.map((x,i)=>{
  const rand=flecks(114+197*i),spots=[];
  for(let j=0;j<15;j++){
    let best=-1,position;
    for(let n=0;n<46;n++){
      const u=x+(rand()-.5)*188+(i===2?-12:i===3?32:0),v=548+rand()*225;
      let gap=spots.length?Infinity:1-Math.hypot(u-x,(v-596)*.6)/200;
      for(const [a,b] of spots)gap=Math.min(gap,Math.max(Math.abs(a-u)*.78,Math.abs(b-v)));
      if(i===3&&u<974&&v>571&&v<702)continue;
      if(gap>best){best=gap;position=[u,v]}
    }
    spots.push(position);
  }
  return spots;
});
function flock(s,list,g,t,zen,id,i,night){
  const x=yards[i],herd=R.family(s,id),bird=id==='hen'||id==='duck';
  const base=[53,81,79,102,56,77][i],crowd=herd.length;
  herd.forEach((a,j)=>{
    const adult=R.grown(s,a),r=F.chance(i+19,a.id+45),r2=F.chance(35,a.id+400);
    const [px,py]=grazing[i][j],depth=.88+(py-540)*.00087;
    const w=base*(adult?1:.67)*depth*(1.01+r*.12)*Math.min(1.29,2.1/Math.sqrt(crowd));
    const cycle=12+r*9,phase=(t+r2*cycle)%cycle,step=phase/cycle*2,side=step<1?1:-1;
    const f=Air.clamp((step%1)*3),ease=f*f*(3-2*f);
    let d=side*(r>.5?1:-1),u=px+(ease-.5)*d*(crowd>6?12:28),b=py+Math.sin(f*Math.PI)*2;
    let alpha=1,walk=f<1;
    if(bird||id==='pig'){
      const progress=Air.clamp((t-changeAt-j*.35)/.95);
      const home=night?progress:1-progress;
      if(home>=1)return;
      if(home>0){
        d=(x>u?1:-1)*(night?1:-1);
        u+=(x-u)*home;b+=(houseY[i]-13-b)*home;walk=true;alpha=Air.clamp((1-home)*5);
      }
    }
    const onWater=id==='duck'&&F.season(s.day)!==2&&((u-1220)/113)**2+((b-638)/68)**2<.88;
    const h=w*(id==='pig'||id==='cow'?.76:id==='alpaca'?1.23:1);
    hits.push({kind:'herd',id:a.id,x:u,y:b,w:w*.5+6,h:h+5});
    list.push([b,()=>{
      g.save();g.globalAlpha=alpha;
      if(onWater)ring(g,u,b,w*.66,.78,.18);
      else shadow(s,g,u,b,w*.44,w*.092);
      if(id==='pig'||id==='hen'){
        const mood=walk?'walk':phase%5<2?'work':'idle';
        Actors.draw(g,id==='hen'&&!adult?'chick':id,u,b,h,mood,d,t+17*r2);
      }else{
        let k=adult?id:({duck:'duckling',alpaca:'cria',cow:'calf',sheep:'lamb'})[id];
        if(adult&&(id==='sheep'||id==='cow'))k+=night||phase>cycle*.87?'Rest':!walk&&phase<cycle*.46?'Eat':'';
        g.save();
        if(onWater){g.beginPath();g.rect(u-w,b-h*1.6,w*2,h*1.6);g.clip()}
        const y=b+(onWater?w*.18:0);
        planted(g,k,u,y,w,w*1.25*(1+.009*Math.sin(t*(1.8+r)+r*7)),d>0);
        if(k==='alpaca'&&a.id%3!==0){
          const x=u+d*w*.255,v=y-w*.8,col=['#427c82','#d35430','#9c587b','#ca962c'][a.id%4];
          stroke(g,x-w*.12,v-2,x+w*.12,v,col,w*.063);
          oval(g,x+d*w*.08,v+2,w*.045,w*.05,'#ffcf6d');
        }
        g.restore();
        if(onWater)oval(g,u,b,w*.34,1.5,'#e7f9e5cf');
      }
      if(!zen&&adult&&R.available(s,a)&&crowd<=3&&!walk)toast(g,u,b-h-11,R.animals[id].product);
      g.restore();
    }]);
  });
}
function estate(s,list,g,t,zen,shade){
  meadow(s,g);
  // 让出山谷中间的视线，树只栽在地界交接处。
  for(const [x,y,z] of [[17,305,203],[89,285,105],[413,299,132],[1116,277,109],[1521,312,178],[1612,313,240]]){
    shadow(s,g,x,y,z*.37,11);orchard(s,g,x,y,z);
  }
  for(let i=0;i<(street?shops.length:6);i++){
    const x=street?storefronts[i]:walls[i],k=street?shops[i]:R.castle(s)[i];
    const y=street?shopY[i]:wallY[i];
    if(k&&(!street||Workshop.built(s,k))){
      const h=street?[198,221,184,224,181,169,188][i]:k==='hall'?252:k==='tower'||k==='chapel'?225:186;
      shadow(s,g,x,y-4,h*.46,h*.085);
      const mill=k==='windmill'&&currentJob(s,k);
      if(mill&&!mill.hand)sails(g,x,y,h,reduced?.matches?0:t);
      else draw(g,k,x,y,h,h);
      const grade=Tiers.level(s,k);
      if(grade>=2&&i%3===1)draw(g,'windowBox',x-46,y+11,59,40);
      if(grade>=3&&i%2===0)draw(g,'brassLamp',x+48,y-43,26,43);
      if(grade>=4&&['hall','inn','patisserie'].includes(k))draw(g,'seal',x+19,y-h*.49,30,30);
      hits.push({kind:street?'shopfront':'castlePlan',id:k,x,y,w:h*.46,h});
      if(!zen&&(street?Workshop.ready(s,k):R.ready(s,k)))toast(g,x+57,y-112+3*Math.sin(t*2+i),street?'basket':'hamper');
      if(street&&k==='fountain')for(let j=0;j<18;j++){
        const q=(t+j*.18)%1;
        oval(g,x+Math.sin(17*j)*53*q,y-40-120*q*(1-q),2,3,'#ebfbffdc');
      }
    }else if(street)mark(s,g,k,x,y,.94);
    else if(i===1||i===4){shadow(s,g,x,y,45,9);draw(g,i===1?'hay':'wagon',x,y,i===1?88:143)}
    if(!street&&R.complete(s)&&k==='hall'){
      stroke(g,x-94,y,x-94,y-146,'#704421',4);
      pennant(g,x-94,y-145,48,32,swatches[s.ranch.flag],t);
    }
  }
  if(street){
    streetWork(s,list,g,t);
    for(const [x,y] of [[180,761],[1158,735]]){
      list.push([y,()=>{shadow(s,g,x,y,42,9);draw(g,'lamppost',x,y,86,180)}]);
    }
    list.push([683,()=>{shadow(s,g,1379,681,91,16);draw(g,'wagon',1379,683,167)}]);
    return;
  }
  const n=s.charter.length;
  if(n>=5)for(const x of [721,882])draw(g,'tower',x,318,89,171);
  shadow(s,g,800,334,Warehouse.level(s)===1?42:76,13);
  draw(g,Warehouse.icon(s),800,334,Warehouse.level(s)===1?74:145);
  if(n>=6)draw(g,'seal',800,266,43);
  if(n>=1)draw(g,'basket',877,377,57);
  if(n>=2)draw(g,'wagon',730,382,113);
  if(n>=3){stroke(g,727,345,727,181,'#624027',4);pennant(g,727,183,49,27,'#5c98b7',t)}
  if(n>=4)for(const x of [671,933])draw(g,'rose',x,367,75);
  const night=F.roosting(s);
  if(roost!==night){changeAt=roost===null?-100:t;roost=night}
  for(const [i,id] of R.ids.entries()){
    const x=yards[i],y=houseY[i],level=R.level(s,id);
    if(!R.penOpen(s,id)){
      if(id==='sheep')draw(g,'hay',x-50,y+4,64);
      if(id==='cow')draw(g,'trough',x+46,y+15,72);
      if(!zen)mark(s,g,id+'House',x,y+9,1.05);
      continue;
    }
    const size=124+level*16;
    shadow(s,g,x,y-5,size*.5,19);draw(g,id+'House',x,y,size,size);
    if(level>2&&i===0)draw(g,'hay',x+88,y+6,70);
    if(level>2&&i===2)draw(g,'basket',x-74,y+3,49);
    if(level>3&&i===3)draw(g,'milk',x+76,y+5,41);
    if(level>3&&i===5)draw(g,'windowBox',x+72,y+9,55);
    if(level>4&&(i===0||i===5)){
      stroke(g,x-76,y-75,x-76,y-175,'#63422d',4);
      pennant(g,x-76,y-175,44,28,swatches[s.ranch.flag],t);
    }
    const bowl=s.granary[id];
    if(bowl?.length||s.granary[id+'Meal']){
      const u=x+(i?-65:58);
      shadow(s,g,u,y+20,34,7);draw(g,'trough',u,y+20,66);
      draw(g,bowl?.[0]||s.granary[id+'Meal'],u,y+8,32,24);
    }
    flock(s,list,g,t,zen,id,i,night);
  }
  hits.sort((a,b)=>b.y-a.y);
  if(R.party(s))list.push([742,()=>{shade(804,739,152,25);draw(g,'feast',803,753,265)}]);
}
// 各畦保留原来的投影中心和左右两个种植位。石埂、松土、水池和葡萄架按实种作物生成。
function ledge(g,season,s,i){
  const [x,y]=plot(false,i),rand=flecks(680+i*93),row=s.terrace.rows[i],wet=s.weather==='rain'&&!F.snow(s)||row.some(p=>p?.watered);
  const rim=(u,f)=>y+f*(44+7*Math.cos(u*.016+i*3))+2*Math.sin(u*.1);
  if(!T.opened(s,i)){
    verge(g,season,x,y+1,173,76,52);
    for(let j=0;j<3;j++){
      const a=x+Math.sin(19*i+j*9)*144,b=y+rand()*42-24;
      thicket(g,season,a,b,28+rand()*29,14+rand()*21,(j+i)%4);
    }
    return;
  }
  shadow(s,g,x,y+40,166,24);
  g.save();g.beginPath();
  for(const side of [-1,1])for(let j=0;j<=36;j++){
    const a=(18-j)*9*side;
    g.lineTo(x+a*(side===1?1.1:.95),rim(a,side));
  }
  g.closePath();
  const soil=g.createLinearGradient(x,y-44,x,y+47);
  soil.addColorStop(0,wet?'#66422c':'#8e5c36');soil.addColorStop(1,wet?'#9b6541':'#be8650');
  g.fillStyle=soil;g.fill();g.strokeStyle='#6e5439';g.lineWidth=6;g.stroke();g.clip();
  for(let j=0;j<4;j++){
    const h=y+j*21-33;
    g.beginPath();g.moveTo(x-180,h);g.quadraticCurveTo(x+25,h+12*Math.cos(i+j),x+180,h+5);
    g.strokeStyle='#522c2359';g.lineWidth=7;g.stroke();
  }
  for(let j=0;j<820;j++){
    const a=x+rand()*369-185,b=y+rand()*100-50,r=1+rand()*4;
    oval(g,a,b,r,r*.44,j%3?'#5f30194f':'#ffcf8370',rand()-.5);
  }
  g.restore();
  for(const side of [-1,1]){
    for(let j=0;j<18;j++){
      const a=j*20-170,z=rim(a,side),u=x+a*(side===1?1:.89);
      if(side===1)stone(g,u,z+8,12+rand()*4,6+rand()*4,j%2);
      stone(g,u,z,10+rand()*4,5+rand()*4,j%3);
      if(season===2)oval(g,u,z-5,10+rand()*3,3.5,'#f8faf1');
    }
    for(let j=1;j<7;j++)stone(g,x+side*(150+j*4),y-46+j*13,9+rand()*3,8+rand()*3,j%3);
    verge(g,season,x+side*177,y+42,30,24,16);
    thicket(g,season,x+side*(113+rand()*52),y+54,24+rand()*20,13+rand()*16,(i+(side>0?1:0))%4);
  }
  const both=id=>row.every(p=>p?.id===id);
  if(both('lotus'))pool(g,x,y+1,151,35,false);
  for(let j=0;j<2;j++){
    const p=row[j],u=x+(j?81:-81);
    if(!p)continue;
    const k=T.stage(s,p);
    if(p.id==='lotus'&&!both('lotus'))pool(g,u,y,70,33,false);
    if(p.id==='grape'&&k>0){
      for(const a of [-69,69])beam(g,u+a,y+12,u+a,y-108,6);
      beam(g,u-79,y-100,u+79,y-100,6);
      if(k>=2)for(const a of [-58,52])thicket(g,0,u+a,y-88,36,23,0);
    }
    if(p.id==='rose'&&k>=2){
      const a=j?1:-1;
      g.beginPath();g.moveTo(u-63,y+5);g.bezierCurveTo(u-62,y-150,u+72,y-150-a*17,u+63,y+5);
      g.strokeStyle='#775036';g.lineWidth=5;g.stroke();
      thicket(g,0,u+54*a,y+21,43,44,1);
    }
    if(k===3&&p.id==='pumpkin'){
      for(let z=0;z<11;z++){
        const a=u+(j?1:-1)*(42+z*3),b=y+16+Math.sin(z*.5)*12;
        oval(g,a,b,9,5,z%2?'#83a243':'#697b33',z);
      }
    }
  }
}
function terrace(s,list,g,t,zen){
  const signature=s.terrace.rows.flat().map(p=>p?p.id+T.stage(s,p)+p.watered:'').join('/');
  landscape(s,g,'terrace-'+s.terrace.open+signature,(c,season)=>{
    for(let i=0;i<6;i++)ledge(c,season,s,i);
  });
  for(let i=0;i<6;i++){
    const [x,y]=plot(false,i),row=s.terrace.rows[i];
    if(!T.opened(s,i)){
      if(!zen)mark(s,g,T.ids[i],x,y+27,.83);
      continue;
    }
    for(let j=0;j<2;j++){
      const p=row[j],u=x+(j?81:-81);
      if(!p){
        if(!zen){oval(g,u,y,14,8,'#ffdda987');stroke(g,u-5,y,u+5,y,'#ffefba',2.2);stroke(g,u,y-4,u,y+4,'#ffefba',2.2)}
        continue;
      }
      const k=T.stage(s,p),same=row[0]?.id===row[1]?.id,lotus=p.id==='lotus',seed=i*91+j*43;
      const flow=Math.sin(t*1.26+u*.008),wide=['pumpkin','lavender'].includes(p.id);
      const w=[34,68,102,150][k]*(same&&j?.85:1),v=y+(j?9:23)+(lotus?-5:0);
      list.push([v,()=>{
        if(lotus)ring(g,u,v-4,44+9*flow,.38,.23);
        shadow(s,g,u,v-3,w*.42,w*.075);
        // 同种的两株错开前后，一株只画一丛，保留左右两个种植位。
        g.save();g.translate(u,v);g.rotate((.014*flow+.018*Math.sin(seed))*(wide?.5:1));
        planted(g,k===0?'seed':k===1?'sprouts':p.id,0,0,w,w,j!==i%2);
        g.restore();
        if(k===3&&lotus)glow(g,u,v-75,73,'#ffca5a48');
        if(k===3&&p.id==='lavender')for(let a=0;a<2;a++){
          const z=t*.88+a*3.1+j,h=u+Math.sin(z)*58,b=v-w*.8+Math.cos(z*3)*13;
          oval(g,h,b,3,2,'#694421');oval(g,h+1,b-2,2,1.6,'#fff6d1');
        }
      }]);
    }
  }
}
function fields(s,list,g,t,zen,shade,bed){
  if(s.place==='terrace'){terrace(s,list,g,t,zen);return}
  draw(g,'wagon',106,436,157);draw(g,'hay',1494,419,120);
  for(let i=0;i<6;i++){
    const [x,y]=plot(true,i),st=Wheat.stage(s,i),w=629;
    if(st<0){
      if(st===-1)g.drawImage(bed,x-w/2,y-65,w,138);
      else{
        for(let j=0;j<5;j++){
          const a=x+Math.sin(i+j*4)*w*.29,b=y+Math.sin(i+j)*26;
          if(F.season(s.day)!==2)draw(g,j%2?'daisies':'mint',a,b,35);
          if(j%2)draw(g,'stone',a+34,b+19,44);
        }
      }
      draw(g,'sign',x,y+28,80);draw(g,'wheat',x,y-11,39);
      continue;
    }
    g.drawImage(bed,x-w/2,y-69,w,145);
    if(st){
      // 每丛独立扎根。远处与近处的穗头依次迎风倾斜，保留田埂。
      for(let row=0;row<3;row++)for(let col=0;col<9;col++){
        const u=x+(col-4)*(58+row*3)+Math.sin(i+col*5)*5,b=y+row*32-24+Math.sin(col*2)*3;
        const z=76+row*13+Math.sin(i+col*1.7)*7,v=.042*Math.sin(t*1.8+u*.012+row*.78);
        g.save();g.translate(u,b);g.rotate(v);draw(g,['','sprouts','greenWheat','goldenWheat'][st],0,0,z);g.restore();
      }
    }
  }
}
function palace(s,list,g,t,shade){
  const color=Crown.colors[s.crown.trim];
  if(s.place==='kingdom'){
    for(const x of [347,1248]){
      stroke(g,x,561,x,324,'#77502a',6);
      stroke(g,x-1,561,x-1,324,'#d39b4b',2);
      oval(g,x,322,8,10,'#f5c561');
      pennant(g,x,328,80,48,color,t);
      draw(g,'rose',x,579,102);
    }
    for(const x of [176,1424])draw(g,'fountain',x,616,187);
    if(F.season(s.day)!==2)for(let j=0;j<24;j++)for(const x of [175,1424]){
      const q=(t+j*.172)%1;
      oval(g,x+Math.sin(17*j)*51*q,580-138*q*(1-q),1.8,3,'#e6faffda');
    }
  }else{
    for(const x of [421,1180]){
      g.fillStyle=color;g.beginPath();g.moveTo(x-35,155);g.lineTo(x+35,155);
      g.lineTo(x+35,274);g.lineTo(x,300);g.lineTo(x-35,274);g.closePath();g.fill();
      draw(g,'shield',x,255,60,65);
    }
    draw(g,'crown',799,380,54);
    if(Crown.party(s))list.push([772,()=>{
      shade(785,760,209,33);draw(g,'feast',793,788,349);
      const cake=s.album.includes('cake-royalcake')||s.workshop.stock.royalcake?'royalcake':'pie';
      for(const [i,k] of ['cheese',cake,'bun'].entries())draw(g,k,701+i*94,665,i===1?109:77);
    }]);
  }
}
// 工场的烟囱、工人和物料堆都跟随生产状态。旧院的鸡舍改作工具房。
const millX=[208,595,1005,1392];
function workGround(s,g){
  const levels=Works.ids.map(k=>Works.level(s,k));
  landscape(s,g,'works-'+levels.join(''),(c,season)=>{
    const rand=flecks(177);
    for(let i=0;i<4;i++){
      const x=millX[i],y=workY[i],n=levels[i];
      c.save();c.globalAlpha=.45;
      patch(c,x,y-18,193,70,season===2?'#9d9c97':['#b5904c','#998a72','#b16b3c','#c19b65'][i]);
      c.restore();
      // 作业地上的锯末、石屑、窑土和刨花分别留在原处，没开工时沿河放好备料。
      for(let j=0;j<140;j++){
        const a=x+(rand()-.5)*310,b=y+rand()*67-32;
        if(i===1)oval(c,a,b,2+rand()*4,2,j%3?'#9f8d73':'#ece6c9');
        else stroke(c,a,b,a+rand()*8,b+rand()*4-3,i===2?'#9b543b73':j%3?'#ecca7ed5':'#a36736a0',1+rand());
      }
      if(!n){
        if(i===1){
          for(let k=0;k<22;k++){
            const a=x-63+rand()*140,b=y-90+k*3;
            stone(c,a,b,21+rand()*23,13+rand()*18,k%3);
          }
          rail(c,x+75,y-4,77,-7);
        }
        if(i===2){
          for(let j=0;j<7;j++){
            const a=x-52+j*20,b=y-39;
            c.fillStyle=j%2?'#af5636':'#cb7143';c.fillRect(a,b,18,11);
            stroke(c,a,b,a+17,b,'#ffca89',3);
          }
          rail(c,x-144,y-8,104,-13);
        }
        if(i===3){
          for(const a of [x-68,x+37]){
            beam(c,a-13,y-26,a+1,y-76,9);beam(c,a+22,y-22,a+1,y-76,10);
          }
          for(let j=0;j<4;j++)beam(c,x-93,y-76-j*7,x+74-j*4,y-76-j*7,7);
        }
      }
      for(const side of [-1,1])verge(c,season,x+side*158,y+11,37,27,17);
    }
    for(const [x,y,w,h] of [[70,506,70,39],[409,474,77,42],[789,453,64,31],[1160,503,82,42],[1530,480,95,61],[1187,793,136,39]]){
      thicket(c,season,x,y,w,h,x%4);verge(c,season,x,y+13,w*1.3,42,28);
    }
    rail(c,1096,777,166,-14);
  });
}
// 图集里四位师傅原本各自扛着料。把头、衣料、下装分开取框，按实际握点重画双臂。
// 局部坐标高 200，双脚的中点为原点，朝右。原图向左的两人先把取景框镜像。
const crew=[
  ['staffWood', 1,-7,[138,159,151,193],[86,218,39,77],[143,303,135,93],'M-21 -201H15V-182H6L6 -177L2 -174L1 -157H-14L-14 -175L-18 -181H-21Z','M-22 -111Q-24 -90 -31 -75L-47 -30V1H25L21 -109Z'],
  ['staffStone',-1,1,[601,167,126,119],[566,201,40,60],[628,244,99,43],'M-23 -201H35V-164L16 -166L12 -157H-6L-6 -165H-20Z','M-40 -107H40V1H-40Z'],
  ['staffBrick',1,-1,[1032,151,141,98],[993,196,51,75],[1055,392,132,172],'M-34 -201H22V-165L6 -168L5 -155H-14L-14 -165H-34Z','M-43 -110H40V1H-43Z'],
  ['staffBeam',-1,0,[1481,142,155,185],[1421,216,44,97],[1505,248,95,86],'M-28 -201H25V-170L8 -167L10 -155H-12L-12 -168H-28Z','M-21 -111H21L23 -86L26 -17L36 1H-36V-21L-32 -46L-26 -84Z']
].map(([key,dir,mid,chest,sleeve,apron,head,legs])=>({key,dir,mid,chest,sleeve,apron,head,legs}));
const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
function daub(g,x,y,w,h,tint,angle=0){
  oval(g,x,y,w,h,'#56321ed9',angle);oval(g,x,y-.6,w-.9,h-.85,tint,angle);
}
function strokeWood(g,x,y,a,b,d){
  stroke(g,x,y,a,b,'#4d2b1b',d+2);stroke(g,x,y,a,b,'#ad6737',d);
  stroke(g,x-1,y-1,a-1,b-1,'#e9b874',d*.36);
}
function polygon(g,fill,...points){
  g.beginPath();
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle='#50301eac';g.lineWidth=1.25;g.stroke();
}
function bench(g,y,wide=86){
  for(const x of [19,wide+3])strokeWood(g,x,y,x-3,-5,7);
  strokeWood(g,17,y*.45,wide+1,y*.45,5);
  polygon(g,'#955028',5,y,wide+14,y,wide+14,y+10,5,y+10);
  polygon(g,'#e0aa69',5,y,16,y-7,wide+18,y-7,wide+14,y);
  for(let j=0;j<9;j++)stroke(g,14+j*5,y+1+j%6,31+j*5,y+3+j%6,j%3?'#532b1a99':'#e5a661',.8);
  for(const x of [16,wide+5])oval(g,x,y+5,1.6,1.6,'#472514');
}
function actionTime(t,period,reps,rest){
  // 歇手前先减速，重新握紧后再加速。组内的往复动作保持连续。
  const run=period*reps,phase=t%(run+rest);
  if(phase>=run)return 0;
  const ease=Math.min(phase,run-phase),u=Air.clamp(ease/.21);
  const at=ease*u*(2-u);
  return (phase<run/2?at:run-at)/period%1;
}
function workPose(kind,t){
  const chopping=kind==='wood',stone=kind==='stone';
  const period={wood:1.72,stone:.93,brick:3.25,beam:1.21,mill:1.74,flour:2.2,dairy:2.3,jam:1.9,cloth:1.48,sew:1.03,bun:1.82,cake:2.74}[kind];
  // 用连续的本地动作时钟微调轻重和快慢，换帧、暂停、截图时不用随机数。
  const breath=Math.sin(t*2.06),effort=.94+.06*Math.cos(t*1.37);
  const p=actionTime(t+.042*Math.sin(t*1.8)+.037*Math.sin(t*.77),period,stone?5:kind==='brick'?1:3,1.04);
  const wave=.5-.5*Math.cos(p*2*Math.PI),z=Math.sin(p*2*Math.PI);
  const rise=(a,b)=>{const n=Air.clamp((p-a)/(b-a));return n*n*(3-2*n)};
  const pulse=(a,b,c,d)=>rise(a,b)-rise(c,d);
  // 胯部先移重心，胸背再跟上。双手和工具仍以工作台为基准，不能一起被身体带离台面。
  let shift=2*wave,sink=2+3*wave,turn=.13+.095*wave,roll=-.04*z,reach=2*wave;
  let gaze=.32+.055*z,angle=0,hand,other;
  switch(kind){
    case 'wood':
    case 'stone':{
      const gather=pulse(0,.12,.13,.36),stretch=pulse(.1,.39,.43,.65);
      const strike=rise(.43,.65),load=pulse(.39,.685,.715,.985);
      const bounce=pulse(.65,.735,.75,.89),recover=pulse(.70,.855,.86,1);
      const lift=rise(.09,.42)*(1-strike**2)*effort;
      const hit=pulse(.48,.65,.68,.98);
      if(chopping){
        shift=-4*gather-6*stretch+7*load-2*recover;
        sink=2+5*gather-1.7*stretch+9*load-3*recover;
        turn=.125+.07*gather-.25*stretch+.30*load-.035*recover;
        roll=-.07*stretch+.09*load;reach=-3*stretch+4*load;
        gaze=.42+.12*stretch+.055*load-.035*bounce;
        angle=.265-1.52*lift+.29*hit-.08*bounce;
        hand=[23-3*lift+8*hit,-111-38*lift+3*hit-3*bounce];
        other=[hand[0]+17*Math.cos(angle),hand[1]+17*Math.sin(angle)];
      }else{
        shift=1-3*stretch+4*load;sink=6-2*stretch+4*load;
        turn=.24-.12*stretch+.11*load;roll=-.04*load;reach=3*hit;
        gaze=.39+.04*load-.06*bounce;
        angle=-.09-.84*lift+.28*hit-.19*bounce;
        hand=[12+11*lift-3*hit,-128-14*lift+2*hit-2*bounce];
        other=[52,-105];
      }
      break;
    }
    case 'beam':{
      const push=pulse(0,.44,.51,.975),drive=pulse(0,.35,.42,.95);
      shift=-6+13*drive;sink=4+5*drive;turn=.085+.22*push;roll=.075-.14*drive;
      reach=6*push-2;gaze=.33-.055*push;
      hand=[7+31*push,-107+7.09*push];other=[23,-84];break;
    }
    case 'brick':
      shift=-4+11*wave;sink=3+6*wave;turn=.09+.19*wave;roll=.055*z;
      hand=[6+19*wave,-100+4*wave];other=[hand[0]+27,hand[1]+1];break;
    case 'mill':
      shift=4*z;sink=3+4*wave;turn=.16+.14*z+.07*wave;roll=-.1*z;
      hand=[39+16*z,-119-11*wave];other=[54,-133];break;
    case 'flour':
      shift=5*wave;sink=4-2*z;turn=.18+.13*wave;hand=[16+25*wave,-119-11*z];other=[52,-103];break;
    case 'dairy':
    case 'jam':
      shift=3*z;turn=.15+.09*z;roll=-.065*z;hand=[33+16*z,-125-7*wave];other=[57,-106];break;
    case 'cloth':
      shift=6*wave-2;turn=.09+.14*wave;reach=4*wave;hand=[12+35*wave,-105-2*z];other=[52,-131+11*z];break;
    case 'sew':
      gaze=.44-.09*wave;turn=.26-.13*wave;hand=[22,-110-18*wave];other=[46,-108];break;
    case 'bun':{
      const press=pulse(.05,.28,.56,.73),push=pulse(.17,.56,.62,.97);
      shift=-3+11*pulse(.06,.48,.56,.93);sink=3+7*press;
      turn=.12+.115*press+.145*push;roll=-.09*push;reach=3.4*press;gaze=.37-.055*push;
      hand=[14+22*push,-104+9*press];other=[hand[0]+24,hand[1]];break;
    }
    case 'cake':
      turn=.22+.09*wave;gaze=.39-.06*wave;hand=[22+19*wave,-135-2*z];other=[35+19*wave,-114-2*z];break;
  }
  return {kind,hand,other,angle,p,wave,z,shift:shift*effort,sink:sink*effort,turn:turn+.012*breath,roll,reach,gaze:gaze-.018*breath};
}
// 原画的袖山、卷边中点和横向比例。衣料顺着上臂走，卷起的部分随肘窝收拢。
const fabric=[[117,183,87,308,.208],[593,183,570,279,.21],
  [1013,174,1005,286,.199],[1452,176,1423,332,.214]];
// 每只手跟随工具。以肩和腕为两端解出肘部，沿肌肉外沿画一条连续轮廓。
// 肘窝朝弯曲内侧收，外肘接圆弧。卷袖压在上臂末端，腕口与握拳处不画分界线。
function arm(g,shoulder,grip,img,shirt,far,person){
  const [x,y]=shoulder,[a,b]=grip,dx=a-x,dy=b-y,r=Math.max(.01,Math.hypot(dx,dy));
  const slack=31*31-r*r/4;
  const h=Math.sqrt((slack+Math.hypot(slack,56))*.5)*(far?-.24*Air.clamp((dy-7)/29):1);
  const u=(x+a)*.5-dy*h/r,v=(y+b)*.5+dx*h/r;
  const l=Math.max(.01,Math.hypot(u-x,v-y)),m=Math.max(.01,Math.hypot(a-u,b-v));
  const ex=(u-x)/l,ey=(v-y)/l,fx=(a-u)/m,fy=(b-v)/m;
  const flex=Air.clamp(1-ex*fx-ey*fy),w=far?4.8:5.45;
  const side=ex*fy-ey*fx;
  // 从上臂转到前臂时共用切线，弯到最紧也不把外肘画成直角。
  const norm=Math.max(.12,Math.hypot(ex+fx,ey+fy));
  const tx=(ex+fx)/norm,ty=(ey+fy)/norm;
  // 皮肤从卷袖内延伸到掌根。控制点分别沿上臂和前臂，不在转角处封口。
  g.save();
  const outline=new Path2D();
  for(const sign of [1,-1]){
    const p=sign*ey,q=-sign*ex,n=sign*fy,o=-sign*fx;
    const outside=Air.clamp(.5+sign*side*1.6);
    const curve=w*(.78+.45*outside),radius=curve/Math.max(1.25,norm);
    const sx=u-ex*13+p*5.2,sy=v-ey*13+q*5.2;
    const elbowX=u+(p+n)*radius,elbowY=v+(q+o)*radius;
    const handle=1.1+3.9*outside;
    const lowX=u+fx*m*.36+n*w,lowY=v+fy*m*.36+o*w;
    const wristX=a-2*fx+3.1*n,wristY=b-2*fy+3.1*o;
    if(sign===1){
      outline.moveTo(sx,sy);
      outline.bezierCurveTo(sx+ex*8,sy+ey*8,elbowX-tx*handle,elbowY-ty*handle,elbowX,elbowY);
      outline.bezierCurveTo(elbowX+tx*handle,elbowY+ty*handle,lowX-fx*5,lowY-fy*5,lowX,lowY);
      outline.bezierCurveTo(lowX+fx*m*.21,lowY+fy*m*.21,wristX-6*fx,wristY-6*fy,wristX,wristY);
    }else{
      outline.lineTo(wristX,wristY);
      outline.bezierCurveTo(wristX-6*fx,wristY-6*fy,lowX+fx*m*.21,lowY+fy*m*.21,lowX,lowY);
      outline.bezierCurveTo(lowX-fx*5,lowY-fy*5,elbowX+tx*handle,elbowY+ty*handle,elbowX,elbowY);
      outline.bezierCurveTo(elbowX-tx*handle,elbowY-ty*handle,sx+ex*8,sy+ey*8,sx,sy);
    }
  }
  g.fillStyle=far?'#bc8359':'#dea273';g.fill(outline);
  g.strokeStyle='#6d442c74';g.lineWidth=.65;g.stroke(outline);g.clip(outline);
  g.save();g.translate(u,v);g.rotate(Math.atan2(-fx,fy));
  g.drawImage(img,69,326,39,89,-7,-12,14,m+19);
  const light=g.createLinearGradient(-6,0,6,0);
  light.addColorStop(0,'#75422c88');light.addColorStop(.34,'#b7714920');
  light.addColorStop(.78,far?'#753a223a':'#ffd19760');light.addColorStop(1,'#ba725851');
  g.fillStyle=light;g.fillRect(-10,-18,20,m+26);
  stroke(g,2,5,1.6,m*.62,'#fff1c43d',1.1);
  g.restore();
  if(far){g.fillStyle='#743f2529';g.fill(outline)}
  g.restore();

  // 袖山顺着肩线长出来，露出背光一侧的折痕；袖口沿着肘弯倾斜并挤出衣褶。
  const length=l-5.7-flex*2.8,skew=side*2.3;
  g.save();g.translate(x,y);g.rotate(Math.atan2(-ex,ey));
  const sleeve=new Path2D();
  sleeve.moveTo(-7.5,length);
  sleeve.bezierCurveTo(-9,length-6,-9.8,6,-7.6,-1.8);
  sleeve.bezierCurveTo(-6.3,-8,-1,-10.1,4.3,-7.4);
  sleeve.bezierCurveTo(10.7,-3.8,9.2,7,8.3,length*.61);
  sleeve.quadraticCurveTo(7.1,length-3,7.7,length+skew);
  sleeve.bezierCurveTo(3,length+skew+4,0,length+1,-7.5,length);
  g.save();g.clip(sleeve);
  g.fillStyle=person?'#d1b18d':'#746441';g.fillRect(-12,-12,24,length+20);
  g.drawImage(img,...shirt,-10.1,-9,20.2,length+13);
  const [sx,sy,bx,by,stretch]=fabric[person];
  g.save();
  g.scale(stretch,(length+.5)/Math.hypot(bx-sx,by-sy));
  g.rotate(Math.atan2(bx-sx,by-sy));
  g.drawImage(img,sx-92,sy-52,166,236,-92,-52,166,236);
  g.restore();
  const fold=g.createLinearGradient(-9,0,9,0);
  fold.addColorStop(0,'#51351c62');fold.addColorStop(.26,'#fedb9f29');
  fold.addColorStop(.52,far?'#65341525':'#ffefc22b');fold.addColorStop(1,'#3d25155e');
  g.fillStyle=fold;g.fillRect(-11,-12,22,length+20);
  for(let i=0;i<2;i++){
    const v=length-1.7-i*(3.4+.6*flex);
    g.beginPath();g.moveTo(i?-5:-10,v-.65);
    g.bezierCurveTo(-3,v+2.8,2,v-1+skew,10-i*2,v+skew-1.4*i);
    g.strokeStyle='#5d392e54';g.lineWidth=i?1.1:.74;g.stroke();
    g.save();g.translate(0,-.82);g.strokeStyle='#fff0bc59';g.lineWidth=.65;g.stroke();g.restore();
  }
  g.restore();
  // 肩部由布纹与软阴影交接，避免画出硬质关节外圈。
  const edge=g.createLinearGradient(0,-7,0,length);
  edge.addColorStop(0,'#6e462012');edge.addColorStop(.61,'#6e462064');edge.addColorStop(1,'#75482cac');
  g.strokeStyle=edge;g.lineWidth=.65;g.stroke(sleeve);
  g.beginPath();g.moveTo(-7,length-1);g.quadraticCurveTo(0,length+3,7.7,length+skew);
  g.strokeStyle=person?'#dbbd9091':'#a89c6799';g.lineWidth=.97;g.stroke();
  g.restore();
  return Math.atan2(fy,fx);
}
// 靴底不参与骨架变换。原画的裤腿沿裤缝分开，以脚踝、膝盖、髋为支点转动。
// 裤口压住靴筒，膝上两段重叠；围裙较长的窑工由裙摆遮住膝盖。
const stance=[
  [[-21,-17,-9],[12,13,11]],
  [[-12,-13,-9],[21,19,11]],
  [[-18,-17,-9],[13,12,10]],
  [[-12,-10,-8],[21,17,10]]
];
function footing(g,person,pose,cut){
  const {shift,sink,roll}=pose;
  const lower=crew[person].bottom,skirt=person===2;
  function slice(left,right,top,bottom,knee){
    g.save();g.beginPath();
    if(knee===undefined)g.rect(left,top,right-left,bottom-top);
    else{
      const l=Math.max(left,knee-15),r=Math.min(right,knee+15);
      g.moveTo(l,top+12);g.quadraticCurveTo(l+1,top-2,knee,top);
      g.quadraticCurveTo(r-1,top,r,top+12);g.lineTo(r,bottom-9);
      g.lineTo(Math.min(right,knee+13),bottom-6);
      g.quadraticCurveTo(knee,bottom+4,Math.max(left,knee-14),bottom-3);
      g.lineTo(l,bottom-8);g.closePath();
    }
    g.clip();cut(lower);g.restore();
  }
  function bend(x,y,x1,y1,a,b,a1,b1,paint){
    const angle=Math.atan2(b1-b,a1-a)-Math.atan2(y1-y,x1-x);
    const scale=Math.hypot(a1-a,b1-b)/Math.hypot(x1-x,y1-y);
    g.save();g.translate(a,b);g.rotate(angle);g.scale(1,scale);g.translate(-x,-y);
    paint();g.restore();
  }
  slice(-60,60,skirt?-40:-30,4);
  if(skirt){
    bend(0,-36,0,-97,shift*.24,-36+sink*.15,shift,-97+sink,()=>slice(-60,60,-110,-32));
  }else{
    for(const [i,[foot,knee,hip]] of stance[person].entries()){
      const left=i?-1:-55,right=i?55:1;
      // 蹲下时膝盖向前，后脚多弯一点；还原时脚踝仍在原处。
      const a=hip+shift,b=-98+sink+hip*roll;
      const x=knee+shift*.43+sink*(i?.94:1.19),y=-61+sink*.53;
      bend(foot,-27,knee,-61,foot,-27,x,y,()=>slice(left,right,-66,-24));
      bend(knee,-61,hip,-98,x,y,a,b,()=>slice(left,right,-102,-55,knee));
    }
  }
  g.save();g.translate(shift,sink-100);g.rotate(roll);g.translate(0,100);
  g.beginPath();g.ellipse(0,-93,22,12,0,0,Math.PI*2);g.clip();cut(lower);
  g.restore();
}
function grip(g,x,y,axis,handle,far,kind,img){
  // 掌根跟前臂同向，四指和拇指分别绕过柄的两面。拇指根留在腕线内侧。
  const glove=kind==='brick',base=glove?'#af7840':far?'#c78860':'#dda075';
  const shade=glove?'#674129':'#9a5e45',light=glove?'#deb06a':'#ffd2a0';
  g.save();g.translate(x,y);g.rotate(axis);
  g.beginPath();g.moveTo(-7,-3.6);
  g.bezierCurveTo(-3,-3.1,-1,-5.2,2,-4.3);
  g.bezierCurveTo(7,-3.3,6,2.4,3,3.3);
  g.quadraticCurveTo(0,4.8,-6,3.5);
  g.fillStyle=base;g.fill();
  g.beginPath();g.moveTo(-7,3.3);g.quadraticCurveTo(-3,3.1,1,4.1);
  g.lineWidth=.75;g.strokeStyle=shade;g.stroke();
  g.rotate(handle-axis);
  const length=['bun','cloth','flour'].includes(kind)?5.8:4.35;
  g.beginPath();g.moveTo(-3,-3.6);
  g.bezierCurveTo(0,-5.3,length+1,-4.3,length+.6,-1.6);
  g.quadraticCurveTo(length+1.6,4.3,length-1.7,4.4);
  g.quadraticCurveTo(-.4,4.7,-3.3,2.6);
  g.fillStyle=base;g.fill();
  g.save();g.clip();
  if(glove)g.drawImage(img,1067,320,75,47,-4,-5,11,10);
  else{
    g.globalAlpha=far?.59:.85;
    g.drawImage(img,1394,439,44,52,-4,-5,11,10);
  }
  g.restore();g.lineWidth=.62;g.strokeStyle='#683a2373';g.stroke();
  for(let j=0;j<3;j++){
    const u=length-1-j*1.8;
    stroke(g,u,.35,u-.6,3.1,shade,.52);stroke(g,u+.4,-.8,u+.3,.5,light,.42);
  }
  g.beginPath();g.moveTo(-4.2,-2.1);g.quadraticCurveTo(-1.3,-4.5,2.6,-1.5);
  g.quadraticCurveTo(4,.5,1,1);g.lineTo(-2.2,-.3);
  g.fillStyle=base;g.fill();g.strokeStyle=shade;g.lineWidth=.57;g.stroke();
  stroke(g,-2.6,-2,1.6,-1.85,light,.68);g.restore();
}
function craft(g,person,pose,job){
  const q=crew[person],{hand,other,kind,shift,sink,turn,roll,gaze,reach}=pose;
  // 沿用 Produce 的原图加载、重试和帧选择。原画没到时整个人都不画，避免半身悬空。
  let frame;
  draw({drawImage(...args){frame=args}},q.key,0,0,120,200);
  if(!frame)return;
  const cut=clip=>{
    g.save();g.translate(-q.mid*q.dir,1.9);g.scale(q.dir,1);g.clip(clip);g.drawImage(...frame);g.restore();
  };
  const img=frame[0],wx=shift+12*Math.sin(roll),wy=-100+sink-12*Math.cos(roll);
  const shoulder=(x,h)=>[wx+x*Math.cos(turn)+h*Math.sin(turn),wy+x*Math.sin(turn)-h*Math.cos(turn)];
  g.lineJoin=g.lineCap='round';q.bottom??=new Path2D(q.legs);
  footing(g,person,pose,cut);
  const backArm=arm(g,shoulder(14-reach*.4,37),other,img,q.sleeve,true,person);
  // 先画胯上的衣褶，再把上衣压在腰带上。胸背转动围绕腰椎，眼睛仍看着干活的地方。
  g.save();g.translate(wx,wy);g.rotate(roll);
  g.beginPath();g.moveTo(-18,-12);g.lineTo(19,-13);g.quadraticCurveTo(21,1,19,12);
  g.bezierCurveTo(16,20,-13,19,-18,12);g.quadraticCurveTo(-22,-2,-18,-12);g.closePath();g.clip();
  g.fillStyle=['#60583a','#506383','#a4553a','#705033'][person];g.fillRect(-24,-14,48,35);
  g.scale(q.dir,1);g.drawImage(img,...q.apron,-24,-14,48,34);
  for(let i=-2;i<=2;i++){
    const u=i*8;
    stroke(g,u,5,u-2+shift*.25,14,'#4d301f45',1.7);
    stroke(g,u+1,6,u-.8+shift*.25,12,'#f7deb630',1);
  }
  g.restore();
  g.save();g.translate(wx,wy);g.rotate(turn);g.translate(0,112);
  // 衣领里的颈根随胸廓，头部另绕颈椎转动，抬眼和低头时仍盖住裁切边。
  g.save();g.beginPath();g.ellipse(0,-164,6,9,turn*.3,0,Math.PI*2);g.clip();
  const neck=[[187,116,31,39],[655,135,30,31],[1066,108,34,43],[1534,116,32,32]][person];
  g.drawImage(img,...neck,-8,-174,16,20);g.restore();
  g.save();g.translate(0,-163);g.rotate(gaze-turn);g.translate(0,163);
  cut(q.top??=new Path2D(q.head));
  if(kind==='cake'){
    for(let i=0;i<3;i++)daub(g,-12+11*i,-201-i%2*4,9,9,'#fff4d7');
    polygon(g,'#e8d1a9',-19,-200,15,-200,13,-194,-16,-194);
  }
  g.restore();
  g.save();g.scale(q.dir,1);
  g.beginPath();g.moveTo(-21,-108);g.quadraticCurveTo(-18,-126,-21,-145);
  g.quadraticCurveTo(-18,-161,-6,-162);g.lineTo(3,-157);g.lineTo(8,-161);
  g.bezierCurveTo(23,-157,18,-143,21,-131);g.quadraticCurveTo(22,-116,18,-108);
  g.bezierCurveTo(11,-106,-9,-104,-21,-108);
  g.strokeStyle='#693f25a6';g.stroke();g.clip();
  g.fillStyle=['#60583a','#506383','#a4553a','#705033'][person];g.fillRect(-24,-166,48,73);
  g.drawImage(img,...q.chest,-22,-163,45,56);
  for(let i=0;i<3;i++)stroke(g,-21,-114-i*4,-8,-114-i*6,'#42271342',1.5);
  g.restore();
  if(job)stroke(g,-7,-159,11,-155,kind==='dairy'?'#326877':'#a34e34',3);
  g.restore();
  g.save();g.translate(wx,wy);g.rotate(roll);
  if(person===3)for(const i of [0,1]){
    g.beginPath();g.moveTo(-20,1-i);g.quadraticCurveTo(2,5-i,21,1-i);
    g.lineWidth=i?.9:3.2;g.strokeStyle=i?'#ffe6c48f':'#563521ad';g.stroke();
  }
  g.restore();
  if(job)counter(g,pose,job);
  else cutting(g,pose);
  const frontArm=arm(g,shoulder(-13+reach,39),hand,img,q.sleeve,false,person);
  grip(g,...other,backArm,kind==='stone'?Math.PI/2:pose.angle,true,kind,img);
  grip(g,...hand,frontArm,pose.angle,false,kind,img);
}
function cutting(g,{kind,hand,other,angle,p,wave}){
  const [x,y]=hand,chop=kind==='wood',v=chop?-62:-74;
  if(chop||kind==='stone'){
    let atlas;
    draw({drawImage(img){atlas=img}},'lumberyard',0,0,120);
    if(chop){
      if(atlas){
        g.save();g.beginPath();g.moveTo(57,-2);g.quadraticCurveTo(65,-22,62,-52);
        g.quadraticCurveTo(81,-59,100,-52);g.quadraticCurveTo(98,-20,105,-3);
        g.quadraticCurveTo(82,3,57,-2);g.clip();
        g.drawImage(atlas,175,419,96,57,56,-57,50,60);g.restore();
      }else polygon(g,'#86532b',58,-4,63,-54,99,-55,106,-2);
      daub(g,81,-52,20,4.5,'#d6a26b');
      if(atlas){
        g.save();g.beginPath();g.moveTo(75,-67);g.lineTo(95,-66);g.quadraticCurveTo(103,-60,97,-54);
        g.lineTo(75,-53);g.bezierCurveTo(66,-54,68,-66,75,-67);g.clip();
        g.drawImage(atlas,521,255,84,39,69,-67,31,14);g.restore();
      }else daub(g,74,-59,6.5,8,'#e6b574');
    }else{
      polygon(g,'#8b8072',11,-3,15,-18,12,-32,20,-45,23,-57,37,-73,56,-76,65,-74,73,-59,84,-52,90,-36,89,-24,98,-5,72,-1,54,-3,29,0);
      if(atlas){
        g.save();g.clip();g.drawImage(atlas,820,261,155,135,8,-78,91,79);g.restore();
      }
      stroke(g,52,-116,52,-74,'#453c34',6);stroke(g,51,-114,51,-77,'#e5dbc1',2);
      stroke(g,47,-116,57,-116,'#76614c',4);
    }
    g.save();g.translate(x,y);g.rotate(angle);
    const l=chop?63:44;
    strokeWood(g,-9,0,l+2,0,5);
    if(chop){
      const steel=g.createLinearGradient(l,-6,l+6,10);
      steel.addColorStop(0,'#3b3a3a');steel.addColorStop(.5,'#606568');steel.addColorStop(1,'#8a938b');
      polygon(g,steel,l-7,-6,l+5,-6,l+14,10,l-11,10);
      stroke(g,l-10,9,l+13,9,'#e8debf',1.9);
    }else{
      polygon(g,'#665956',l-7,-12,l+6,-12,l+6,3,l-7,3);
      stroke(g,l-5,-10,l+4,-10,'#d4d7d1',2);
    }
    g.restore();
    const f=(p-.65)/.31;
    if(f>0&&f<1)for(let j=0;j<7;j++){
      const z=(chop?85:52)+(j-3)*f*14;
      oval(g,z,v-f*(1-f)*(66+13*j),2.8,1.5,chop?'#f3ce81':'#e5d9c3',j+f*6);
    }
  }else if(kind==='beam'){
    bench(g,-65,103);
    polygon(g,'#b2763e',23,-81,116,-81,116,-63,23,-63);
    stroke(g,24,-79,115,-79,'#ffdd8a',3);stroke(g,68,-81,68,-70,'#633e27',2);
    g.save();g.translate(x,y);g.rotate(.225);
    polygon(g,'#b5b8ae',4,-6,92,3,92,10,5,10);
    stroke(g,15,-3,87,4,'#fffadb',1.8);
    for(let j=4;j<22;j++)stroke(g,j*4,9,j*4+2,12,'#66574d',2);
    polygon(g,'#974f27',-5,-8,9,-9,14,9,-4,7);
    g.restore();
    if(p)for(let j=0;j<5;j++){
      const z=(p*3+.2*j)%1;
      oval(g,68+z*(j-2)*8,-65+z*61,1.7,1,'#ffcf78',j);
    }
  }else{
    strokeWood(g,x-8,y,x+79,y+3,5);
    stroke(g,x+61,y+1,x+100,y+2,'#3f3029',5);
    const u=x+68;
    polygon(g,'#bf4d26',u,y-13,u+28,y-13,u+28,y,u,y);
    stroke(g,u,y-12,u+27,y-12,'#ffb76b',2.5);
    if(wave>.43)glow(g,u+17,y-4,37,'#ff942192');
  }
}
function counter(g,pose,job){
  const {kind,hand,other,p,wave,z}=pose,[x,y]=hand;
  const product=Object.keys(Workshop.recipes[job.key].out)[0];
  const dish=kind==='jam'||kind==='dairy';
  bench(g,kind==='mill'?-49:kind==='cake'?-73:-86,kind==='mill'?64:86);
  if(kind==='mill'){
    // 截去原画静止的曲柄，只保留料斗与石磨。转轴到木柄的投影是一条椭圆。
    g.save();g.beginPath();g.rect(0,-146,61,32);g.rect(0,-114,38,10);g.rect(0,-104,87,54);g.clip();
    draw(g,'handmill',49,-50,84);g.restore();
    stroke(g,40,-108,x,y+12,'#543d28',5);stroke(g,x,y+12,x,y,'#866041',5);
    strokeWood(g,x-5,y,x+6,y,5);
  }else if(kind==='flour'){
    daub(g,47,-95,22,12,'#bd8c59');daub(g,47,-103,21,5,'#ffda8f');
    strokeWood(g,x,y,x+14,y+6,4);daub(g,x+15,y+3,10,5,'#ab7955');
    if(wave>.48)for(let j=0;j<9;j++){
      const a=(p*6+j*.23)%1;
      oval(g,x+12+j%5,y+5+(-109-y)*a,1.4,1.1,'#fff3c1');
    }
  }else if(dish){
    polygon(g,'#ad6234',14,-104,65,-104,58,-86,21,-86);
    daub(g,39,-104,26,7,kind==='jam'?'#a03550':'#fff1c7');
    strokeWood(g,x-5,y-8,41+z*13,-103,3);
    oval(g,41+z*13,-102,5,2,'#ffeeac98');
    for(let j=0;j<3;j++){
      const a=(p*2+j/3)%1;
      if(p)oval(g,35+9*j+z*3,-111-a*26,2+a*4,3+a*3,'#fffde982');
    }
  }else if(kind==='cloth'){
    for(const u of [11,65])strokeWood(g,u,-87,u,-147,5);
    strokeWood(g,9,-146,66,-146,4);strokeWood(g,8,-88,67,-88,4);
    for(let j=0;j<13;j++)stroke(g,16+j*3.6,-145,16+j*3.6,-89,'#ffeeca',1.6);
    g.fillStyle='#5e8d92';g.fillRect(16,-103,44,24);
    for(const a of [-97,-94,-83])stroke(g,16,a,60,a,'#edd69c',1.6);
    strokeWood(g,16,other[1],61,other[1],3);
    daub(g,x+6,y,12,3.8,'#b35236');
  }else if(kind==='sew'){
    draw(g,product,43,-88,32);
    stroke(g,x,y,x+14,-109,'#fbf4d3',1.4);stroke(g,35,-106,42,-116,'#51342f',1.4);
    draw(g,job.key==='roseBag'?'rose':'lavender',79,-89,37);
  }else if(kind==='bun'){
    daub(g,40,-92,23+3*wave,9-2*wave,'#f7d493');
    strokeWood(g,x-8,y,x+32,y,4);stroke(g,x+5,y,x+19,y,'#d09047',11);
    draw(g,'bun',84,-89,32);
  }else{
    draw(g,product,47,-77,39,33);
    polygon(g,'#fff2d3',x-7,y-6,x+4,y-13,x+20,y+34);
    for(let j=0;j<1+wave*6;j++)oval(g,41+j*3,-101-z*2,2.3,2.8,'#fffde9');
    draw(g,'strawberry',82,-83,22);
  }
  if(dish||kind==='cloth')draw(g,product,84,-88,31);
}
function sails(g,x,y,w,t){
  g.save();g.translate(x,y);g.scale(w/200,w/200);
  // 塔身沿瓦檐裁切。四扇帆共用一个轴，不把原有静帆叠在转动的帆后面。
  polygon(g,'#dec090',-43,-51,-34,-114,34,-114,43,-51);
  for(let i=0;i<6;i++)stroke(g,-34,-104+8*i,34,-104+8*i,'#ae7b4980',1.2);
  g.save();g.beginPath();g.rect(-62,-61,124,62);
  g.moveTo(-40,-60);g.lineTo(-28,-82);g.lineTo(-8,-108);g.lineTo(9,-108);g.lineTo(29,-82);g.lineTo(40,-60);g.closePath();g.clip();
  draw(g,'windmill',0,0,200);g.restore();
  polygon(g,'#be5c32',-45,-111,0,-165,45,-111);
  for(let i=0;i<5;i++)stroke(g,-38+6*i,-116-7*i,38-6*i,-116-7*i,'#76351691',1.5);
  g.translate(0,-129);g.rotate(t*.73+.53);
  for(let j=0;j<4;j++){
    g.rotate(Math.PI/2);strokeWood(g,0,0,90,0,2.7);
    polygon(g,'#fff3cf',17,1,89,1,89,19,17,12);
    for(let i=0;i<6;i++)stroke(g,25+i*11,1,25+i*11,12+i,'#9c6e43b0',1.4);
  }
  daub(g,0,0,7,7,'#b67a3a');oval(g,0,0,3,3,'#ffda82');
  g.restore();
}
function currentJob(s,id){
  const time=Workshop.stamp(s);
  return s.workshop.jobs[id]?.find(j=>j.start<=time&&time<j.end);
}
function artisan(s,list,g,t,id,x,y,dir,person,kind,job){
  const scale=job?.79:.94;
  const running=job||!Works.full(s,id);
  const pose=workPose(kind,reduced?.matches?0:t+person*.49);
  hits.unshift({kind:job?'shopfront':'worksSite',id,x:x+dir*scale*36,y,w:scale*77,h:scale*199});
  list.push([y,()=>{
    shadow(s,g,x,y-2,43,8);
    if(!running){draw(g,crew[person].key,x,y,111,188);return}
    shadow(s,g,x+dir*scale*60,y,scale*58,7);
    g.save();g.translate(x,y);g.scale(dir*scale,scale);
    craft(g,person,pose,job);
    g.restore();
  }]);
}
function streetWork(s,list,g,t){
  const mill=currentJob(s,'windmill'),built=Workshop.built(s,'windmill');
  if(mill?.hand){
    artisan(s,list,g,t,'windmill',284,699,1,0,'mill',mill);
  }else if(built){
    list.push([688,()=>{
      shadow(s,g,306,687,74,10);
      if(mill)sails(g,306,688,176,reduced?.matches?0:t);
      else draw(g,'windmill',306,688,176);
    }]);
    hits.unshift({kind:'shopfront',id:'windmill',x:306,y:688,w:75,h:174});
    if(mill)artisan(s,list,g,t,'windmill',426,711,-1,0,'flour',mill);
  }else{
    list.push([634,()=>{shadow(s,g,330,634,67,14);draw(g,'handmill',330,635,121)}]);
    hits.push({kind:'shopfront',id:'windmill',x:330,y:636,w:66,h:119});
  }
  for(const [i,id] of shops.slice(0,4).entries()){
    const job=currentJob(s,id);
    if(!job)continue;
    const kind=['dairy',job.key==='cloth'?'cloth':'sew',job.key==='jam'?'jam':'bun','cake'][i];
    artisan(s,list,g,t,id,[84,303,526,886][i],[538,510,548,536][i],i===3?-1:1,[2,1,3,2][i],kind,job);
  }
}
const workY=[504,484,528,501];
function works(s,list,g,t,zen){
  g.save();g.lineCap='round';
  for(let i=0;i<69;i++){
    const u=(t*(1.5+i%5*.15)+i*.223)%1;
    const x=1180-97*u+Math.cos(i*11)*19,y=93+u*225;
    stroke(g,x,y,x-3,y+14,'rgba(233,252,255,'+(.22+.15*Math.cos(i))+')',1+i%3);
  }
  for(let i=0;i<12;i++)ring(g,1031+i*12,341+Math.sin(i*23)*4,11+((i+t*37)%27),.49,.18);
  g.restore();
  workGround(s,g);
  for(let i=0;i<4;i++){
    const id=Works.ids[i],k=Works.plans[id].product,x=millX[i],y=workY[i];
    const n=Works.level(s,id),size=[206,197,213,214][i]+n*31,have=Works.ready(s,id);
    if(!n){
      if(i===1)draw(g,'stone',x-75,y+4,82);
      if(i===2){orchard(s,g,x+108,y-56,142);draw(g,'brick',x-73,y+3,79)}
      if(i===3)draw(g,'axe',x+77,y,77);
      if(!zen)mark(s,g,k,x,y+19,.95);
      continue;
    }
    shadow(s,g,x,y-7,size*.44,size*.087);
    draw(g,id,x,y,size);
    if(n>1){
      const u=x+[72,-89,117,-87][i];
      if(i===0)draw(g,'windowBox',x-42,y+6,64);
      else if(i===3)draw(g,'wagon',x+54,y+14,90);
      else if(i===1)draw(g,'axe',x-98,y+9,65);
      else draw(g,'jar',u,y+3,46);
    }
    if(n>2){
      if(i===0||i===3)draw(g,'brassLamp',x+(i?84:-62),y-size*.32,39,58);
      if(i===1||i===2)rail(g,x+80,y+9,80,-6);
    }
    if(n===4&&(i===1||i===3)){
      const u=x-122,v=y-size*.71;
      stroke(g,u,y-38,u,v,'#714d2d',4);pennant(g,u,v,54,29,i===1?'#b65336':'#387d84',t);
    }
    const active=Works.staffed(s,id);
    if(active){
      const u=x+[-114,122,-128,109][i],b=y+[51,62,40,58][i];
      artisan(s,list,g,t,id,u,b,i%2?-1:1,i,['wood','stone','brick','beam'][i]);
    }
    if(have){
      const ratio=have/Works.capacity(s,id),u=x+[72,-67,96,-101][i],b=y+[41,61,33,48][i];
      list.push([b,()=>{
        const w=65+ratio*68;
        shadow(s,g,u,b-2,w*.5,12);
        draw(g,k,u,b,w,w*.81);
        if(!zen&&Works.full(s,id))toast(g,x+117,y-191,'hamper');
      }]);
    }
    if(!Works.full(s,id)&&(id==='kiln'||id==='lumberyard')){
      const u=x+size*(i?.238:.21),v=y-size*(i?.74:.63);
      for(let j=0;j<10;j++){
        const r=(t*(active?.43:.26)+j*.1)%1;
        oval(g,u+36*r*r+Math.sin(t+j)*5,v-r*99,8+14*r,6+12*r,'rgba(250,248,227,'+(.3*(1-r))+')');
      }
    }
  }
  list.push([782,()=>{shadow(s,g,978,780,84,17);draw(g,'handcart',982,782,186)}]);
}
function piers(s,g,t){
  const posts=s.place==='brook'?[['dock',163,552],['bridge',1046,552]]:[['pool',462,525]];
  for(const [k,x,y] of posts){
    const n=Angling.level(s,k);
    if(n>=2)draw(g,'tackle',x,y,77);
    if(n>=3){stroke(g,x-65,y-5,x-65,y-161,'#714222',7);
      stroke(g,x-65,y-144,x-20,y-144,'#684223',6);
      draw(g,'brassLamp',x-26,y-72,52,74);
    }
    if(n>=4){
      pennant(g,x-65,y-163,61,31,'#378487',t);
      draw(g,'windowBox',x-68,y+17,90,65);
    }
  }
}
function details(s,g,t){
  const n=Tiers.level(s,'cottage');
  if(s.place==='yard'){
    draw(g,'storeShed',1422,440,236);
    draw(g,'waterCan',1487,460,78);
    draw(g,'sickle',1363,448,70);
    if(n>=2){
      draw(g,'windowBox',68,431,106);
      draw(g,'windowBox',335,395,77);
    }
    if(n>=3)draw(g,'doorRoses',206,454,239,254);
    if(n>=4){
      draw(g,'brassLamp',302,340,60,87);
      draw(g,'brassLamp',120,338,60,87);
      draw(g,'seal',214,201,60);
    }
  }
  if(s.place==='cottage'){
    if(n>=2)draw(g,'windowBox',1010,373,154,112);
    if(n>=3){draw(g,'brassLamp',470,194,75,118);draw(g,'brassLamp',1128,194,75,118)}
    if(n>=4){
      draw(g,'seal',1222,292,108);
      draw(g,'accounts',1395,548,102);
    }
  }
}
function buildingLight(s,g,t){
  g.save();g.globalCompositeOperation='screen';const a=F.night(s);
  if(s.place==='works'){
    for(const [i,id] of Works.ids.entries()){
      const n=Works.level(s,id);if(!n)continue;
      if(a>.12){
        g.globalAlpha=a;
        const u=millX[i]+[0,-35,82,55][i],y=workY[i]-[90,59,100,113][i];
        glow(g,u,y,86,'#ffaf4379');
        if(n>2&&(i===0||i===3))glow(g,millX[i]+(i?84:-62),workY[i]-123,34,'#ffe197a3');
      }
      if(id==='kiln'&&!Works.full(s,id)){
        g.globalAlpha=.66+.2*Math.cos(t*6);
        glow(g,millX[i]-32,473,70,'#ff7105bb');
      }
    }
  }else if(s.place==='cottage'||s.place==='yard'){
    const n=Tiers.level(s,'cottage');g.globalAlpha=.25+.75*a;
    if(s.place==='cottage'&&n>=3)for(const x of [470,1128])glow(g,x,138,120,'#ffc54cc7');
    if(s.place==='yard'&&n>=4)for(const x of [120,302])glow(g,x,301,98,'#ffbe42e6');
  }
  g.restore();
}
function paint(s,list,g,t,zen,shade,bed){
  hits=[];g.save();
  if(!zen)festival=false;
  if(s.place==='works')works(s,list,g,t,zen,shade);
  if(s.place==='brook'||s.place==='wood')piers(s,g,t);
  if(s.place==='cottage'||s.place==='yard')details(s,g,t);
  if(s.place==='kingdom'||s.place==='throne')palace(s,list,g,t,shade);
  if(s.place==='lake')shore(s,list,g,t,shade);
  if(s.place==='village'&&Haul.level(s)>2){
    const w=Haul.level(s)===3?237:430;
    list.push([718,()=>{shade(1310,711,w*.41,16);draw(g,Haul.icon(s),1310,718,w)}]);
  }
  if(s.place==='ranch')estate(s,list,g,t,zen,shade);
  if(s.place==='wheat'||s.place==='terrace')fields(s,list,g,t,zen,shade,bed);
  g.restore();
}
function light(s,g,t,bench){
  if(s.place==='ranch'||s.place==='terrace'||s.place==='works'){
    // 在场景原有的日落和雨雪光线之上，只补一层来自草地或雪面的弱反光。
    const winter=F.season(s.day)===2,rain=s.weather==='rain',dark=F.night(s);
    const reflected=g.createLinearGradient(0,220,0,845);
    reflected.addColorStop(0,'#fff8d800');
    reflected.addColorStop(.56,winter?'#c1d5eb12':rain?'#c4e0cc0a':'#f4be530c');
    reflected.addColorStop(1,winter?'#def1ff19':'#d5cd7314');
    g.save();g.globalAlpha=1-dark*.45;g.fillStyle=reflected;g.fillRect(0,220,1600,680);g.restore();
  }
  if(['works','cottage','yard'].includes(s.place))buildingLight(s,g,t);
  if(s.place==='lake')shoreLight(s,g,t,bench);
  if(s.place==='kingdom'||s.place==='throne'){
    g.save();g.globalCompositeOperation='screen';
    if(s.place==='throne'){
      glow(g,116,435,151+11*Math.sin(t*2.4),'#ff831696');
      for(const x of [235,801,1360])glow(g,x,100,120,'#ffc95e7a');
      if(Crown.party(s))glow(g,800,577,338,'#ffbe5b6b');
    }else{
      g.globalAlpha=F.night(s);
      for(const x of [643,950])glow(g,x,395,94,'#ffb232fe');
      for(const x of [375,425,481,531,588,643,949,1012,1066,1120,1180,1240])glow(g,x,303,44,'#ffc95ec1');
    }
    g.restore();
  }
  if(s.place!=='ranch'||F.night(s)<.01)return;
  g.save();g.globalAlpha=F.night(s);g.globalCompositeOperation='screen';
  for(let i=0;i<(street?shops.length:6);i++){
    const x=street?storefronts[i]:walls[i];
    const k=street?shops[i]:R.castle(s)[i];
    if(k&&(!street||Workshop.built(s,k))){
      const y=street?shopY[i]:wallY[i];
      if(k!=='fountain'&&k!=='pergola'){
        const v=y-(k==='glass'?76:k==='tower'?84:51);
        glow(g,x,v,71,'#ffad4557');glow(g,x,v,21,'#ffb84949');
      }
      if(Tiers.level(s,k)>=3&&i%2===0){
        glow(g,x+48,y-62,43,'#ffb447ca');glow(g,x+48,y-62,13,'#fff4aaca');
      }
    }
    if(!street&&R.penOpen(s,R.ids[i]))glow(g,yards[i],houseY[i]-49,64,'#ffbd506f');
  }
  if(street)for(const [x,y] of [[180,761],[1158,735]]){
    for(const side of [-30,30])glow(g,x+side,y-112,51,'#ffd671af');
  }
  if(R.party(s)){
    glow(g,800,595,280,'#ffbb5828');
    glow(g,800,655,117,'#ffdb9147');
  }
  if(festival){
    const quiet=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for(let i=0;i<5;i++){
      const q=quiet?.55:(t*.37+i*.39)%1,x=390+205*i,y=95+60*(i%2);
      const c=['#ffd783','#ffa987','#abf0ff','#ffd088','#f5a3d1'][i];
      for(let j=0;j<49;j++){
        const u=j*2.39996,r=(75+70*Math.sin(j*12.78)**2)*(1-(1-q)**3);
        const a=x+Math.cos(u)*r,b=y+Math.sin(u)*r*.82+116*q*q;
        g.globalAlpha=(1-q)*.94;stroke(g,a,b,a-6*Math.cos(u),b-5*Math.sin(u)-q*10,c,2.4);
        oval(g,a,b,2.8,2.8,c);
      }
    }
  }
  g.restore();
}
window.Countryside={reset,celebrate(){festival=true},signs,toggle,hit,water,boatX,paint,light,get street(){return street}};
})();
