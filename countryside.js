// 湖岸、牧场和山坡都使用绘本坐标。可点的地物与实际绘制用同一组位置。
(() => {
'use strict';
const F=Farm,R=Ranch,L=Lake,T=Terrace,{oval,glow,ring}=Air;
const yards=[131,385,637,963,1215,1469],walls=[176,395,637,943,1198,1420];
const shops=['dairy','loom','bakery','patisserie','pavilion','fountain','pergola'];
const storefronts=[127,351,575,800,1025,1249,1473];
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
      const top=u=>[408+1085*u,158+Math.sin(u*Math.PI)*64+j*9+5*Math.sin(u*12+t)];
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
function estate(s,list,g,t,zen,shade){
  for(let j=0;j<12;j++)orchard(s,g,j*149-34,288+12*Math.cos(j),138+25*Math.sin(j*3));
  for(let j=0;j<9;j++)draw(g,'fence',j*188+58,326,196,57);
  for(let i=0;i<(street?shops.length:6);i++){
    const x=street?storefronts[i]:walls[i],k=street?shops[i]:R.castle(s)[i],y=street?454:308+14*Math.sin(i);
    if(k&&(!street||Workshop.built(s,k))){
      const h=street?212:k==='hall'?277:k==='tower'||k==='chapel'?247:193;
      shade(x,y-3,92,13);draw(g,k,x,y,h,h);
      const grade=Tiers.level(s,k);
      if(grade>=2)draw(g,'windowBox',x-46,y+11,59,40);
      if(grade>=3)draw(g,'brassLamp',x+48,y-43,33,49);
      if(grade>=4)draw(g,'seal',x,y-h*.51,39,39);
      hits.push({kind:street?'shopfront':'castlePlan',id:k,x,y,w:96,h});
      if(!zen&&(street?Workshop.ready(s,k):R.ready(s,k)))toast(g,x+57,y-112+3*Math.sin(t*2+i),street?'basket':'hamper');
      if(street&&k==='fountain')for(let j=0;j<18;j++){
        const q=(t+j*.18)%1;
        oval(g,x+Math.sin(17*j)*65*q,y-44-115*q*(1-q),2,3,'#ebfbffdc');
      }
    }else{
      if(street){shade(x,450,87,10);draw(g,'sign',x,451,108);draw(g,k,x,402,49)}
      else if(i%3===1)draw(g,'hay',x,319,96);
      else orchard(s,g,x,310,140);
    }
    if(!street&&R.complete(s)){
      stroke(g,x-94,y,x-94,y-146,'#704421',4);
      pennant(g,x-94,y-145,48,32,swatches[s.ranch.flag],t);
    }
  }
  if(!street){
    const n=s.charter.length;
    if(n>=5)for(const x of [721,882])draw(g,'tower',x,318,89,171);
    draw(g,Warehouse.icon(s),800,334,Warehouse.level(s)===1?74:160);
    if(n>=6)draw(g,'seal',800,266,55);
    if(n>=1)draw(g,'basket',877,377,57);
    if(n>=2)draw(g,'wagon',730,382,113);
    if(n>=3){stroke(g,727,345,727,181,'#624027',4);pennant(g,727,183,49,27,'#5c98b7',t)}
    if(n>=4)for(const x of [671,933])draw(g,'rose',x,367,75);
  }
  if(street){
    shade(330,634,91,14);draw(g,'handmill',330,635,121);
    hits.push({kind:'shopfront',id:'windmill',x:330,y:636,w:66,h:119});
    for(let i=0;i<9;i++){
      const x=i*194+30;
      draw(g,i%2?'tulips':'lavender',x,775+21*Math.sin(i),105);
      if(i%2===0)draw(g,'lamppost',x+63,767,86,180);
    }
    draw(g,'wagon',1379,668,167);return;
  }
  const night=F.roosting(s);
  if(roost!==night){
    changeAt=roost===null?-100:t;roost=night;
  }
  for(const [i,id] of R.ids.entries()){
    const x=yards[i],y=470,level=R.level(s,id);
    if(!R.penOpen(s,id)){
      draw(g,'fence',x,463,179,83);draw(g,'sign',x,488,94);draw(g,id+'House',x,447,45);
      draw(g,i%2?'tulips':'daisies',x-66,485,55);continue;
    }
    const size=124+level*18;
    shade(x,y,95,17);draw(g,id+'House',x,y,size,size);
    if(level>1)draw(g,'fence',x-79,y+22,92,40);
    if(level>2){draw(g,'tulips',x-82,y+38,56);draw(g,'jar',x+36,y-61,29)}
    if(level>3){draw(g,'fence',x+78,493,85,34);draw(g,'windowBox',x+75,499,55)}
    if(level>4){stroke(g,x-76,384,x-76,279,'#63422d',4);pennant(g,x-76,280,44,28,swatches[s.ranch.flag],t)}
    const bowl=s.granary[id];
    if(level>1||bowl?.length||s.granary[id+'Meal']){
      draw(g,'trough',x+68,y+30,66);
      const feed=bowl?.[0]||s.granary[id+'Meal'];
      if(feed)draw(g,feed,x+68,487,32,24);
    }
    const herd=R.family(s,id),cols=herd.length>8?3:2,rows=Math.ceil(herd.length/cols);
    herd.forEach((a,j)=>{
      const adult=R.grown(s,a),v=t*.6+a.id*4.3,bird=id==='hen'||id==='duck';
      const base=({cow:99,sheep:74,hen:55,pig:80,duck:55,alpaca:78})[id];
      const w=base*(adult?1:.65)*(herd.length<=2?1.25:cols===3?.74:.94);
      const r=Math.floor(j/cols);
      let u=x+(j%cols-(cols-1)/2)*(cols===2?108:74)+8*Math.sin(v);
      let b=545+(rows===1?0:r*Math.min(102,204/(rows-1)))+(j%cols)*17+3*Math.sin(v*1.6);
      let d=Math.cos(v*.42)>0?1:-1,alpha=1,walk=false;
      if(bird||id==='pig'){
        const progress=Air.clamp((t-changeAt-j*.35)/.95);
        const home=night?progress:1-progress;
        if(home>=1)return;
        if(home>0){
          d=(x>u?1:-1)*(night?1:-1);
          u+=(x-u)*home;b+=(y-13-b)*home;walk=true;alpha=Air.clamp((1-home)*5);
        }
      }
      hits.unshift({kind:'herd',id:a.id,x:u,y:b,w:w*.51+10,h:w+8});
      list.push([b,()=>{
        g.save();g.globalAlpha=alpha;
        shade(u,b,w*.42,w*.07);
        if(['pig','hen'].includes(id)){
          Actors.draw(g,id==='hen'&&!adult?'chick':id,u,b,w*(id==='pig'?.76:1),walk?'walk':Math.sin(v)>.16?'work':'walk',d,t+a.id);
        }else{
          let k=adult?id:({duck:'duckling',alpaca:'cria',cow:'calf',sheep:'lamb'})[id];
          if(adult&&['sheep','cow'].includes(k))k+=night?'Rest':Math.sin(v)>.05?'Eat':'';
          g.save();g.translate(u,b);g.scale(-d,1);draw(g,k,0,0,w,w*1.25);g.restore();
        }
        if(!zen&&adult&&R.available(s,a)&&herd.length<=3&&!walk)toast(g,u,b-w-11,R.animals[id].product);
        g.restore();
      }]);
    });
  }
  if(R.party(s))list.push([742,()=>{shade(804,739,152,25);draw(g,'feast',803,753,265)}]);
}
function fields(s,list,g,t,zen,shade,bed){
  const wheat=s.place==='wheat';
  if(wheat){draw(g,'wagon',106,436,157);draw(g,'hay',1494,419,120)}
  for(let i=0;i<6;i++){
    const [x,y]=plot(wheat,i),st=wheat?Wheat.stage(s,i):T.opened(s,i)?0:-2;
    const w=wheat?629:424;
    if(st<0){
      const q=st===-1;
      if(q)g.drawImage(bed,x-w/2,y-65,w,138);
      else{
        for(let j=0;j<5;j++){
          const a=x+Math.sin(i+j*4)*w*.29,b=y+Math.sin(i+j)*26;
          if(F.season(s.day)!==2)draw(g,j%2?'daisies':'mint',a,b,35);
          if(j%2)draw(g,'stone',a+34,b+19,44);
        }
      }
      draw(g,'sign',x,y+28,80);draw(g,wheat?'wheat':T.ids[i],x,y-11,39);
      continue;
    }
    g.drawImage(bed,x-w/2,y-69,w,145);
    if(wheat&&st){
      // 每丛独立扎根。远处与近处的穗头依次迎风倾斜，保留田埂。
      for(let row=0;row<3;row++)for(let col=0;col<9;col++){
        const u=x+(col-4)*(58+row*3)+Math.sin(i+col*5)*5,b=y+row*32-24+Math.sin(col*2)*3;
        const z=76+row*13+Math.sin(i+col*1.7)*7,v=.042*Math.sin(t*1.8+u*.012+row*.78);
        g.save();g.translate(u,b);g.rotate(v);draw(g,['','sprouts','greenWheat','goldenWheat'][st],0,0,z);g.restore();
      }
    }
    if(!wheat)for(let j=0;j<2;j++){
      const p=T.plantAt(s,i,j),u=x+(j?81:-81);
      if(!p){if(!zen)oval(g,u,y,12,6,'#fff2a690');continue}
      const k=T.stage(s,p),w=[37,74,109,151][k];
      list.push([y+18,()=>{
        if(p.watered)oval(g,u,y+8,63,26,'#3d201f6a');
        if(p.id==='lotus'){oval(g,u,y+9,77,34,'#3f8794dd');ring(g,u,y+7,67,.42)}
        shade(u,y+20,w*.39,9);
        draw(g,k===0?'seed':k===1?'sprouts':p.id,u,y+21,w,w);
        if(k===3&&p.id==='lotus')glow(g,u,y-55,91,'#ffca5a70');
      }]);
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
function works(s,list,g,t,zen,shade){
  const winter=F.season(s.day)===2;
  g.save();g.lineCap='round';
  for(let i=0;i<69;i++){
    const u=(t*(1.5+i%5*.15)+i*.223)%1;
    const x=1180-97*u+Math.cos(i*11)*19,y=93+u*225;
    stroke(g,x,y,x-3,y+14,'rgba(233,252,255,'+(.22+.15*Math.cos(i))+')',1+i%3);
  }
  for(let i=0;i<12;i++)ring(g,1031+i*12,341+Math.sin(i*23)*4,11+((i+t*37)%27),.49,.18);
  g.restore();
  for(let i=0;i<4;i++){
    const id=Works.ids[i],k=Works.plans[id].product,x=millX[i],y=520+Math.sin(i*4)*17;
    const n=Works.level(s,id),size=237+32*n,have=Works.ready(s,id);
    shade(x,y-12,167,36);
    if(!n){
      for(let a=-1;a<=1;a+=2)draw(g,'fence',x+a*87,y-15,160,88);
      draw(g,'sign',x,y,99);draw(g,k,x,y-54,51);
      draw(g,winter?'snowTree':i===1?'greenTree':'redTree',x+114,y-23,142);
      draw(g,'axe',x-82,y+12,73);
      continue;
    }
    draw(g,id,x,y,size);
    if(n>1){draw(g,'windowBox',x-122,y+18,85);draw(g,'brassLamp',x+97,y-101,51,65)}
    if(n>2){draw(g,'fence',x+114,y+13,119,58);draw(g,'lavender',x+84,y+29,58)}
    if(n===4){stroke(g,x-112,y-124,x-112,y-267,'#714d2d',4);pennant(g,x-112,y-266,61,33,'#b74c38',t)}
    const active=Works.staffed(s,id);
    if(active){
      const u=x+(i%2?116:-116);
      list.push([y+44,()=>{
        shade(u,y+42,45,8);
        draw(g,['staffWood','staffStone','staffBrick','staffBeam'][i],u,y+45,106,202);
      }]);
    }
    if(have){
      const batches=Math.min(4,Math.ceil(have/Math.max(1,Works.capacity(s,id)/4)));
      for(let j=0;j<batches;j++)draw(g,k,x+(i%2?-1:1)*(65+Math.sin(j*2)*31),y+43-j*14,86,66);
      if(!zen&&Works.full(s,id))toast(g,x+117,y-191,'hamper');
    }
    if(!Works.full(s,id)&&(id==='kiln'||id==='lumberyard')){
      const chimney=id==='kiln'?.139:.135;
      const u=x+size*chimney,v=y-size*(id==='kiln'?.77:.64);
      for(let j=0;j<10;j++){
        const r=(t*(active?.43:.26)+j*.1)%1;
        oval(g,u+36*r*r+Math.sin(t+j)*5,v-r*99,8+14*r,6+12*r,'rgba(250,248,227,'+(.3*(1-r))+')');
      }
    }
  }
  for(let i=0;i<5;i++){
    draw(g,winter?'snowTree':i%2?'tulips':'daisies',1078+i*71,791+15*Math.sin(i),winter?81:54);
  }
  draw(g,'handcart',982,782,186);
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
      if(a>.12){g.globalAlpha=a;glow(g,millX[i],438,106,'#ffaf43bc')}
      if(id==='kiln'&&!Works.full(s,id)){
        g.globalAlpha=.66+.2*Math.cos(t*6);
        glow(g,millX[i]-60,451,100,'#ff7105e4');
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
    if(street?Workshop.built(s,shops[i]):R.castle(s)[i])glow(g,x,street?385:254,96,'#ffad45c8');
    if(!street&&R.level(s,R.ids[i]))glow(g,yards[i],427,75,'#ffbd5088');
  }
  if(street)for(let i=0;i<9;i+=2)glow(g,i*194+93,616,106,'#ffb746cb');
  if(R.party(s)){
    glow(g,800,555,390,'#ffbb5859');
    for(const x of [525,674,809,950,1100])glow(g,x,452,114,'#ffdb9196');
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
