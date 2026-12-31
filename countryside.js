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
  if(s.place!=='ranch')return;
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
      shadow(s,g,x,y-4,h*.46,h*.085);draw(g,k,x,y,h,h);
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
    list.push([634,()=>{shadow(s,g,330,634,67,14);draw(g,'handmill',330,635,121)}]);
    hits.push({kind:'shopfront',id:'windmill',x:330,y:636,w:66,h:119});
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
  const [x,y]=plot(false,i),rand=flecks(680+i*93),row=s.terrace.rows[i],wet=row.some(p=>p?.watered);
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
      list.push([b,()=>{
        shadow(s,g,u,b-2,44,8);
        const h=188+Math.sin(t*1.62+i*3)*1.45;
        draw(g,['staffWood','staffStone','staffBrick','staffBeam'][i],u,b,111,h);
      }]);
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
