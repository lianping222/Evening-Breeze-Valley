// 《晚风谷》相连的生活场景。所有实体共享脚底深度、寻路和光照。
(() => {
'use strict';
const canvas=document.querySelector('#yard'),g=canvas.getContext('2d',{alpha:false});
const F=window.Farm,W=window.Valley,H=window.Hearth;
const {clamp,glow,oval}=Air,{plots}=W, pi=Math.PI,rnd=Math.random;
const ready=Promise.resolve();
let zen=false,focus=null,lastPortrait=false,s,t=0,zoom=1,camX=800,camY=450,view=[0,0,1600,900],
  lock=0,walking=false,dir=1,target=null,dog,fx=[],ball=null,people=[],gatherables=[],key='',bench=false,tableGuest='',sweep=false;
let prints=[],foot=[null,null];
const plotJobs=[];
const cropNote=document.getElementById('cropNote');
let labelAt=null;
let goods=[], bagKey='',unread=false,signs=[],labels=[],post=document.getElementById('signs'),lastBounds='';
let seed=17;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const dots=n=>Array.from({length:n},()=>[rand(),rand(),rand(),rand()]);
const grass=dots(568),leaves=dots(62),wind=dots(6),steam=dots(16),birds=dots(5);
const bed=document.createElement('canvas');bed.width=450;bed.height=242;
const b=bed.getContext('2d');
function shape(c,pts,fill,stroke,w){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function line(c,x,y,a,b,color,size){c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function prepareBed(){
  b.scale(2,2);b.lineJoin='round';
  oval(b,109,75,107,40,'#5540125e');oval(b,113,73,95,37,'#705126ac');
  shape(b,[[34,17],[190,17],[208,93],[202,108],[20,108],[16,92]],'#935434','#693f23',2);
  shape(b,[[33,14],[189,14],[208,91],[16,91]],'#dbad6d','#664122',2);
  shape(b,[[38,19],[184,19],[198,86],[25,86]],'#885738','#b27842',2);
  b.save();b.clip();
  for(let i=0;i<1300;i++){
    let x=rand()*200+15,y=rand()*74+16;
    oval(b,x,y,rand()*3.6+.2,rand()*1.6+.2,['#6f452dc4','#bd85588d','#c5996d69','#5931216b'][i%4],rand()-.5);
  }
  for(let i=0;i<4;i++){
    let y=30+i*16;
    b.strokeStyle='#623b2580';b.lineWidth=2.5;b.beginPath();b.moveTo(20,y);b.quadraticCurveTo(105,y+rand()*8-4,205,y);b.stroke();
  }
  b.restore();
  shape(b,[[17,91],[207,91],[204,105],[20,105]],'#b87f4e','#6c452d',1.8);
  for(let i=0;i<70;i++){
    const x=rand()*145+22, y=rand()*11+92;
    line(b,x,y,x+rand()*36,y+rand()*2-1,i%2?'#d69d60aa':'#76421f78',rand()*1.2+.3);
  }
  for(const x of [22,192]){
    b.fillStyle='#c98c54';b.strokeStyle='#795032';b.lineWidth=1.6;b.fillRect(x,87,10,23);b.strokeRect(x,87,10,23);
    b.fillStyle='#ffdd9e';b.fillRect(x,87,10,3);oval(b,x+5,98,1.8,1.8,'#5d4639');
  }
}
prepareBed();
// 湿土只画一次，和干燥菜畦使用同一张底图。沿泥面内边界裁切，不把木边一起染黑。
let wetBed;
function dampSoil(){
  if(wetBed)return wetBed;
  wetBed=document.createElement('canvas');wetBed.width=bed.width;wetBed.height=bed.height;
  const c=wetBed.getContext('2d');c.scale(2,2);
  shape(c,[[38,19],[184,19],[198,86],[25,86]]);c.clip();
  const stain=c.createLinearGradient(0,19,0,86);
  stain.addColorStop(0,'#211919a6');stain.addColorStop(.6,'#30231f94');stain.addColorStop(1,'#40261685');
  c.fillStyle=stain;c.fillRect(24,18,176,70);c.lineCap='round';
  for(let j=0;j<4;j++){
    const y=30+j*16;
    c.strokeStyle='#29171847';c.lineWidth=5;c.beginPath();
    c.moveTo(20,y);c.quadraticCurveTo(110,y+Math.sin(j*2)*3,205,y);c.stroke();
    for(let i=0;i<17;i++){
      const [u,v,r,a]=grass[17*j+i],x=30+u*164,h=y+v*6-2;
      oval(c,x,h,r*6+1,1.2+a,'#3e322d61',.09-v*.15);
      line(c,x-1,h,x+r*6,h-.34,a>.76?'#d9e4dd88':'#b7c7c54c',.5+a);
    }
  }
  return wetBed;
}
function resize(){
  if(!s)return;
  let w=canvas.clientWidth,h=canvas.clientHeight;if(w===0||h===0)return;
  let r=Math.min(window.devicePixelRatio||1,2,2140/w,1370/h);
  if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
  }
  const ratio=w/h;
  let vw=clamp(900*ratio,370,1600)/zoom,vh=clamp(1600/ratio,806,900)/zoom;
  if((ratio<=1)!==lastPortrait){lastPortrait=ratio<=1;camX=bench==='table'?785:lastPortrait?s.x+56:800;focus=null}
  if(zoom===1)camY=ratio>1.99?465:450;
  camX=clamp(camX,vw/2,1600-vw/2);camY=clamp(camY,vh/2,900-vh/2);
  view=[camX-vw/2,camY-vh/2,vw,vh];
  g.setTransform(canvas.width/vw,0,0,canvas.height/vh,-view[0]*canvas.width/vw,-view[1]*canvas.height/vh);
}
function point(x,y){
  const r=canvas.getBoundingClientRect();
  return [view[0]+(x-r.left)*view[2]/r.width,view[1]+(y-r.top)*view[3]/r.height];
}
function magnify(v,x,y){
  sweep=false;
  const [px,py]=point(x,y), oldZoom=zoom;
  zoom=clamp(v,1,2.15);
  camX=px+(camX-px)*oldZoom/zoom;
  camY=py+(camY-py)*oldZoom/zoom;
  if(zoom===1){camX=canvas.clientWidth<canvas.clientHeight?s.x:800;camY=450}
  resize();
}
function shift(side){focus=clamp(camX+side*view[2]*.71,view[2]/2,1600-view[2]/2)}
function pan(x,y){focus=null;sweep=false;camX-=x*view[2]/canvas.clientWidth;camY-=y*view[3]/canvas.clientHeight;resize()}
function fit(){zoom=1;focus=null;camX=canvas.clientWidth<=canvas.clientHeight?s.x+56:800;camY=450;resize()}
function move(a,x,y,speed,dt){
  const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy);
  if(Math.abs(dx)>3)a.dir=dx>0?1:-1;
  if(d<=speed*dt){a.x=x;a.y=y;return true}
  a.x+=dx/d*speed*dt;a.y+=dy/d*speed*dt;return false;
}

function setState(state,from=''){
  hideCrop();
  plotJobs.length=0;
  Countryside.reset();s=state;zen=false;t=0;lock=0;walking=false;target=null;dir=s.x>1000?-1:1;fx=[];ball=null;
  bench=false;tableGuest='';sweep=false;lanternAt=-50;bloomAt=-60;prints=[];foot=[null,null];key='';people=[];bagKey='';focus=null;
  [s.x,s.y]=W.ground(s,s.x,s.y);
  const indoors=s.place==='cottage',greet=from==='cottage'&&s.place==='yard';
  refresh(true);
  const [dx,dy]=greet?[651,625]:indoors?[1027,710]:dogSpot(s.x+(s.x>965?-125:129),Math.min(704,s.y+25));
  dog={x:dx,y:dy,dir:dx>s.x?-1:1,mode:indoors?'rest':'work',since:indoors?-3:0,wait:indoors?9:4};
  if(greet){
    runDog(s.x+99,s.y+30,349,'work',5);
    Nature.play('welcome');text(s.x+99,s.y-81,'♥','#ff826b',34,.65);
  }
  updateBasket();fit();resize();
}
function refresh(force=false){
  const next=[s.day,s.place,s.harvests,s.eggs,s.cleared,s.sty,s.pig,s.finds.length,s.lettersRead.length,s.weather,s.wandering,s.hens,s.chicks.length,Math.floor(s.minute),s.role,s.buildings.length,s.bonds.neighbor,s.casts,s.guest,s.outing,s.festivalDay,s.visits.vera,s.visits.angler,s.visits.otto,s.visits.neighbor].join('|');
  if(!force&&key===next)return;
  key=next;
  const before=people;
  people=Friends.schedule(tableGuest?{...s,guest:tableGuest}:s).map((p,i)=>{
    const old=before.find(a=>a.id===p.id&&a.home===p.x&&a.y===p.y);
    const scale=s.place==='village'?41:20;
    return {...p,home:p.x,shift:scale,index:i,dir:old?.dir||p.dir,x:old?.x||p.x};
  });
  gatherables=Life.finds(s);
  unread=Life.letters(s).some(k=>!s.lettersRead.includes(k.id));
  signs=W.signs(s);
  const stamp=signs.map(o=>o.key+o.label+o.icon+o.y).join(';');
  if(post.dataset.stamp!==stamp||force){
    post.dataset.stamp=stamp;
    post.replaceChildren();labels=[];
    for(const q of signs.filter(o=>o.label)){
      const b=document.createElement('button');
      b.className='pointer-label'+(q.kind==='travel'?' road':'');
      b.dataset.act='way';b.dataset.id=q.key;
      const c=document.createElement('canvas');c.setAttribute('aria-hidden','true');
      Produce.picture(c,q.icon);
      b.append(c,document.createTextNode(q.label));
      post.append(b);labels.push({q,b});
    }
    lastBounds='';
  }
  updateBasket();
}
function updateBasket(){
  const k=Hearth.basket(s),id=k.join();
  if(id!==bagKey||!id)goods=k;bagKey=id;
}
function positionLabels(){
  const [l,u,vw,vh]=view,w=canvas.clientWidth,h=canvas.clientHeight;
  const hash=[l,u,vw,vh,w,h,s.wandering,zen,walking,bench,Math.floor(s.x/16),Math.floor(s.y/12)].join(':');
  if(hash===lastBounds)return;
  lastBounds=hash;
  post.hidden=zen||s.wandering||bench;
  if(post.hidden)return;
  const assigned=[];
  const topLimit=w<=h?document.getElementById("where").getBoundingClientRect().bottom+8:0;
  for(const {q,b} of labels){
    const x=(q.x-l)*w/vw,y=(q.y-u)*h/vh;
    b.hidden=x<4||x>w-4||y<12||y>h-18;
    if(b.hidden)continue;
    const bw=b.offsetWidth/2,bh=b.offsetHeight;
    const dx=clamp(x,bw+6,w-bw-6);
    let dy=clamp(y,w<=h?topLimit+bh/2:bh+44,h-bh-5);
    const px=(s.x-l)*w/vw,py=(s.y-personHeight(s.y)-u)*h/vh;
    if(Math.abs(dx-px)<bw+35*w/vw&&dy>py-bh*.65&&dy<py+personHeight(s.y)*h/vh*.56){
      dy=Math.max(w<=h?topLimit+bh/2:bh+38,py-bh*.65-9);
    }
    for(const a of assigned)if(Math.abs(dx-a[0])<bw+a[2]+6&&Math.abs(dy-a[1])<bh+8)dy=a[1]+bh+10;
    if(w<=h)dy=Math.min(dy,h-160);
    else if(dy>h-85&&Math.abs(dx-w/2)<Math.min(245,w*.45))dy=h-(h<500?82:102);
    assigned.push([dx,dy,bw]);
    b.style.left=dx+'px';b.style.top=dy+'px';
  }
}
function stop(){
  hideCrop();
  if(target?.pathOnly)[s.x,s.y]=W.ground(s,s.x,s.y);
  if(plotJobs.length){plotJobs.length=0;focus=null}
  target=null;walking=false;lock=0;bench=false;tableGuest='';sweep=false;
}
function go(x,y,action,face){
  stop();walkTo(x,y,action,face);
}
function walkTo(x,y,action,face){
  const points=W.route(s,[s.x,s.y],[x,y]);
  target={points,action,face};
  if(view[2]<1350)focus=points[0][0]+(face||0)*40;
}
// 只记住手点的菜畦。走到地边才做原来的单畦操作，播种和工具不排队。
function queuePlot(i,action){
  const [start,end]=W.plotRange(s),p=s.plots[i];
  if(!Number.isInteger(i)||i<start||i>=end||!p||plotJobs.some(job=>job.i===i))return false;
  const ripe=F.ripe(p);
  if(!ripe&&p.watered)return false;
  if(!plotJobs.length)stop();
  plotJobs.push({i,p,ripe,action,day:s.day,place:s.place});
  if(ripe)previewCrop(i);
  return true;
}
function cancelPlots(){hideCrop();if(plotJobs.length)stop()}
function hideCrop(){
  if(!labelAt)return;
  labelAt=null;cropNote.hidden=true;
}
function cropLabel(i,kind,caption,sub,seconds){
  if(zen||!cropNote||!canvas.clientWidth)return;
  cropNote.dataset.kind=kind;
  cropNote.querySelector('b').textContent=caption;
  cropNote.querySelector('small').textContent=sub;
  cropNote.hidden=false;
  labelAt={i,until:t+seconds,width:cropNote.offsetWidth,height:cropNote.offsetHeight};
  placeLabel();
}
function previewCrop(i){
  const prior=[];
  for(const job of plotJobs){
    if(job.i===i)break;
    if(job.ripe&&s.plots[job.i]===job.p&&job.day===s.day&&job.place===s.place)prior.push(job.i);
  }
  const q=F.harvestPlan(s,i,prior);
  if(!q)return;
  const name=F.data[s.plots[i].id].name;
  cropLabel(i,q.fits?'ready':'short',name+' · '+q.n+' 份',
    q.short?'仓库还差 '+q.short+' 格':!q.fits?'暂时收不下':'收后空 '+(q.free-q.n)+' 格',8);
}
function placeLabel(){
  if(!labelAt)return;
  if(zen||t>labelAt.until){hideCrop();return}
  const [l,u,vw,vh]=view,[x,y]=plots[labelAt.i],sw=canvas.clientWidth,sh=canvas.clientHeight;
  const rx=sw/vw,ry=sh/vh,X=(x-l)*rx,Y=(y-u)*ry,{width:w,height:h}=labelAt;
  if(X<-90*rx||X>sw+90*rx||Y<0||Y>sh+80*ry){cropNote.hidden=true;return}
  cropNote.hidden=false;
  // 标签贴着地边，优先避开两张脸。只在有提示时计算，不随游戏画面缩小字号。
  const bodies=[s,dog].map((a,j)=>{
    const h=personHeight(a.y)*(j?.5:1)*ry;
    return [(a.x-l)*rx,(a.y-u)*ry,h,h*(j?.76:.32)];
  });
  const minY=sw<=sh?111:55,maxY=sh-h-(sh<500?65:85);
  let best=Infinity,bx=0,by=0;
  for(const [a,b] of [[0,-117],[104,-63],[-104,-63],[0,64],[0,-193],[151,-109],[-151,-109]]){
    const left=clamp(X+a*rx-w/2,7,sw-w-7),top=clamp(Y+b*ry-(b<0?h:0),minY,maxY);
    let score=Math.abs(left+w/2-X)+Math.abs(top+h/2-Y);
    for(const [cx,foot,tall,wide] of bodies){
      if(left<cx+wide&&left+w>cx-wide&&top<foot&&top+h>foot-tall)score+=700;
    }
    if(score<best){best=score;bx=left;by=top}
  }
  cropNote.style.transform='translate('+Math.round(bx)+'px,'+Math.round(by)+'px)';
}
function followPlots(){
  const {i,p,ripe,action,day,place}=plotJobs[0];
  if(s.place!==place||s.day!==day){stop();return}
  // 路上浇过水、换过苗或刚好成熟，都不能把原先的浇水变成收菜。
  if(s.plots[i]!==p||F.ripe(p)!==ripe||!ripe&&p.watered){
    target=null;focus=null;plotJobs.shift();return;
  }
  if(target||t<lock)return;
  const [x,y]=plots[i],face=s.x>x?-1:1;
  walkTo(x-face*48,y+79,()=>{plotJobs.shift();action()},face);
}
function trail(path,action){
  stop();
  target={points:path.slice(),action,pathOnly:true};
  const follow=path.slice(0,-1);
  dogMode('walk',0);
  dog.path=follow;dog.speed=307;dog.after='work';dog.secs=5;
}
function work(){lock=t+.83}
function text(x,y,str,col='#ffefaf',size=30,delay=0){
  fx.push({x,y,str,col,size,start:t+delay});
}
function splash(x,y){
  for(let i=0;i<13;i++)fx.push({x:x+rnd()*55-30,y:y-90-rnd()*42,start:t+i*.027,water:true});
}
function dogMode(mode,secs){
  dog.mode=mode;dog.since=t;dog.wait=t+secs;dog.path=null;dog.callback=null;
}
function dogSpot(x,y){
  // 屋后刚开出的菜畦也要给菜留地方，别让趴在荒地上的狗睡进新菜床。
  const [start,end]=s.place==='meadow'?[6,10]:W.plotRange(s),obstacles=W.obstacles(s);
  const free=(a,b)=>{
    if(Math.hypot(a-s.x,b-s.y)<77)return false;
    if(s.place==='meadow'&&b>585&&(s.pasture.cow&&Math.abs(a-1120)<170||s.pasture.sheep&&Math.abs(a-1340)<151))return false;
    if(people.some(p=>Math.abs(p.x-a)<92&&b-p.y<170&&b-p.y>-32))return false;
    if(s.place==='ranch'&&!Countryside.street&&Math.abs(a-800)<50&&b<520)return false;
    if(s.place==='garden'&&Garden.visitors(s).some(id=>Math.abs(a-wildPose(id).x)<135&&Math.abs(b-wildPose(id).y)<118))return false;
    for(let i=start;i<end;i++){
      const [px,py]=plots[i];
      if(Math.abs(a-px)<139&&b-py>-49&&b-py<135)return false;
    }
    return true;
  };
  const p=W.ground(s,x,Math.min(716,y),obstacles);
  if(free(...p))return p;
  const options=[];
  for(const r of [112,178,254])for(const [u,v] of [[-1,0],[1,0],[-.72,-.6],[.72,-.6],[0,-1],[.5,.8],[-.5,.8]]){
    const a=W.ground(s,x+u*r,Math.min(716,y+v*r),obstacles);
    if(free(...a))options.push(a);
  }
  if(!options.length&&end){
    for(const u of [475,361,1001,1263,1354])for(const v of [449,573,693]){
      const a=W.ground(s,u,v,obstacles);if(free(...a))options.push(a);
    }
  }
  const distance=([a,b])=>Math.hypot(a-x,b-y)+.57*Math.hypot(a-s.x,b-s.y);
  return options.sort((a,b)=>distance(a)-distance(b))[0]||p;
}
function runDog(x,y,speed,mode,secs,callback){
  const [dx,dy]=bench?W.ground(s,x,y):dogSpot(x,y);
  if(ball&&!ball.back){ball.x=dx;ball.y=dy}
  dogMode('walk',0);dog.path=W.route(s,[dog.x,dog.y],[dx,dy]);dog.speed=speed;
  dog.after=mode;dog.secs=secs;dog.callback=callback;
}
function pat(){
  ball=null;
  const d=dog.x<240?-1:dog.x>1350?1:dog.x>s.x?1:-1;
  dogMode('work',10);dog.dir=-d;
  go(dog.x-d*90,dog.y-4,()=>{
    dogMode('work',5);dog.dir=-d;lock=t+1.45;
    text(dog.x,dog.y-100,'♥','#ff8472',46);
    s.pet++;H.enjoy(s,'pet',3);F.record(s,'pet',s.dog+'把脑袋搁在我手上，很久都没挪开。');Nature.play('pet');
  },d);
}
function call(){
  ball=null;
  const side=s.x>780?-1:1;
  runDog(s.x+side*106,s.y+18,358,'work',5);
}
function welcome(){
  if(bench||zen||ball||target||walking||dog.path?.length)return;
  // 休息后回到原来的地点，狗狗走近坐下。不会替玩家触发摸头、捡东西或奖励。
  const side=s.x>1230?-1:s.x<365?1:dog.x>=s.x?1:-1;
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
    dogMode('work',5);dog.dir=-side;return;
  }
  runDog(s.x+side*96,s.y+14,202,'work',6);
}
function fetchBall(){
  const x=s.x<680?Math.min(1383,s.x+view[2]*.45):Math.max(210,s.x-view[2]*.45),y=693;
  ball={x0:s.x,y0:s.y-95,x,y,start:t,back:false};
  runDog(x,y,416,'work',2);dir=x>s.x?1:-1;
}
function sniff(callback){
  ball=null;
  const x=s.x>750?s.x-252:s.x+264;
  const y=s.place==='brook'?708:s.y>661?551:723;
  const state=s;
  runDog(x,y,316,'work',4,()=>{
    if(s!==state)return;
    const k=Life.dogFind(s);
    if(k){text(dog.x,dog.y-84,F.data[k].name+' +1');H.enjoy(s,'found',3);Nature.play('welcome');callback(k)}
  });
}
function dogUpdate(dt){
  const far=Math.hypot(s.x-dog.x,s.y-dog.y)>355;
  // 在外面走远了，它会自己追上来。室内和坐下来休息的时候可以放心打盹。
  const follow=far&&walking&&!bench&&s.place!=='cottage'&&t-dog.since>1.1;
  if(dog.path?.length){
    const dest=dog.path[0];
    if(move(dog,...dest,dog.speed,dt)){
      dog.path.shift();
      if(dog.path.length)return;
      if(ball&&!ball.back){
        ball.back=true;runDog(s.x+(s.x>800?-95:95),s.y,405,'work',5);
      }else{
        const done=dog.callback;
        dogMode(dog.after,dog.secs);dog.dir=dog.x>s.x?-1:1;
        if(ball){
          s.pet++;ball=null;text(dog.x,dog.y-99,'♥','#ff9972',36);Nature.play('pet');
          H.enjoy(s,'ball',3);
          if(H.remember(s,'ball'))text(dog.x,dog.y-128,'手记里多了一张画','#fffbce',26,.5);
        }
        if(done)done();
      }
    }
  }else if((t>dog.wait||follow)&&!target?.pathOnly){
    if(far||rnd()<.49){
      const side=far?(dog.x>s.x?1:-1):(s.x>690?-1:1);
      const x=s.x+side*(109+rnd()*(far?36:100));
      runDog(x,s.y+34*rnd(),far?332:212+rnd()*66,'work',4+rnd()*4);
    }else if(s.place==='yard'&&s.buildings.includes('kennel')&&rnd()<.64){
      runDog(457,549,166,'rest',11);
    }else if(rnd()<.65)dogMode('rest',9+rnd()*3);
    else runDog(s.x+370*rnd()-195,s.y+rnd()*134-44,177,'idle',3);
  }
}
// 积雪里的脚印隔一段距离落一次，厚雪会把旧脚印慢慢填上。
function leavePrint(who,index){
  const {x,y}=who,prev=foot[index];
  if(!prev){foot[index]={x,y,side:1};return}
  if(Math.hypot(x-prev.x,y-prev.y)<(index?23:37))return;
  const a=Math.atan2(y-prev.y,x-prev.x),side=-prev.side;
  foot[index]={x,y,side};
  if(s.place==='brook'&&y<565)return;
  prints.push({x:x-Math.sin(a)*side*9,y:y+Math.cos(a)*side*5,t,a,paw:!!index});
  if(prints.length>70)prints.shift();
}
function snowTracks(){
  if(F.season(s.day)!==2||s.place==='cottage')return;
  for(const q of prints){
    const life=clamp(1-(t-q.t)/(F.snow(s)?14:32));
    if(!life)continue;
    g.save();g.globalAlpha=life*.77;g.translate(q.x,q.y);g.scale(1,.56);
    g.rotate(q.a);
    if(q.paw){
      oval(g,-2,1,5,6,'#ffffffa6');oval(g,-2,0,5,5,'#67769dab');
      for(let j=-1.5;j<2;j++){
        oval(g,6-j*j*1.5,j*3.65,2.35,1.77,'#616e96c2',j*.23);
      }
    }else{
      oval(g,3,1,10,5.5,'#ffffffbe');
      oval(g,3,0,9,5,'#65739e99');oval(g,-9,0,3,4.2,'#616f9888');
    }
    g.restore();
  }
}
function update(dt,keys){
  t+=dt;refresh();
  if(sweep&&zen&&view[2]<1200){
    // 竖屏先跟着一盏盏亮起的桥灯向右看，再慢慢回到大家身旁。拖动可随时接管。
    const age=t-lanternAt;
    const smooth=n=>clamp(n)**2*(3-2*clamp(n));
    if(sweep==='guests'){
      const u=t-guestAt;
      camX=800-155*smooth((u-1)/2.5)+312*smooth((u-4)/4.7)-157*smooth((u-9.3)/2.5);
      if(u>=11.8)sweep=false;
    }else{
      camX=1085+230*smooth(age/4.3)-127*smooth((age-5.2)/4.4);
      if(age>=9.6)sweep=false;
    }
  }
  if(focus!==null){camX+=(focus-camX)*Math.min(1,dt*6.8);if(Math.abs(focus-camX)<2)focus=null}
  if(plotJobs.length&&!keys.x&&!keys.y)followPlots();
  if(keys.x||keys.y){
    stop();
    const f=273*dt/Math.hypot(keys.x,keys.y);
    [s.x,s.y]=W.ground(s,s.x+keys.x*f,s.y+keys.y*f);
    if(keys.x)dir=keys.x;walking=true;
  }else if(target){
    const a=target,tmp={x:s.x,y:s.y,dir};
    const arrived=move(tmp,...a.points[0],a.pathOnly?268:366,dt);
    s.x=tmp.x;s.y=tmp.y;dir=tmp.dir;walking=true;
    if(arrived){
      a.points.shift();
      if(!a.points.length){
        target=null;walking=false;if(a.face)dir=a.face;
        if(a.action)a.action();
      }
    }
  }else walking=false;
  if((walking||keys.x||keys.y)&&(zoom>1||view[2]<1350)){
    focus=null;camX+=(s.x-camX)*Math.min(1,dt*4.9);camY+=(s.y-72-camY)*Math.min(1,dt*3.5);
  }
  dogUpdate(dt);
  if(F.season(s.day)===2&&s.place!=='cottage'){
    if(walking)leavePrint(s,0);
    if(dog.mode==='walk')leavePrint(dog,1);
  }
  if(bench==='porch'&&dog.mode==='rest')H.remember(s,'porch');
  for(const p of people){
    if(p.sit||p.fishing||p.guest||p.party)continue;
    const u=t+p.index*3.28,dx=p.shift*Math.sin(.42*u);
    p.walk=Math.abs(Math.cos(.42*u))>.39&&Math.abs(p.x-s.x)>105;
    if(p.walk){p.dir=p.home+dx>p.x?1:-1;p.x+=clamp(p.home+dx-p.x,-dt*28,dt*28)}
    else p.dir=s.x>p.x?1:-1;
  }
  fx=fx.filter(f=>t-f.start<1.55);
}
function drawPlot(i){
  const p=s.plots[i],[x,y]=plots[i],k=y<600?.91:1.05;
  g.save();g.translate(x,y);g.scale(k,k);
  g.drawImage(bed,-96,-47,192,104);
  const winter=F.season(s.day)===2;
  if(!winter&&(s.weather==='rain'||p?.watered&&!F.ripe(p))){
    g.save();g.globalAlpha=s.weather==='rain'?1:.66;
    g.drawImage(dampSoil(),-96,-47,192,104);g.restore();
  }
  if(winter){
    g.save();g.lineCap='round';g.lineJoin='round';
    g.beginPath();g.moveTo(-81,30);g.lineTo(-67,-35);g.lineTo(65,-35);g.lineTo(80,30);
    g.lineWidth=5;g.strokeStyle='#eff5fff2';g.stroke();
    line(g,-81,31,79,31,'#deecfe',6);
    for(let j=0;j<22;j++){
      const x=-79+j*7.5;
      oval(g,x,29+Math.sin(j)*.65,5+2*Math.sin(i+j),2.4+Math.cos(i*j),'#fffdf5');
    }
    if(!p)shape(g,[[-71,24],[-61,-28],[59,-28],[70,24]],'#c1d5f56b');
    g.restore();
  }
  if(!p){
    if(zen){g.restore();return}
    oval(g,0,-1,15,15,'#fff5c655');line(g,0,-9,0,7,'#ffefc5da',3.6);line(g,-8,-1,8,-1,'#ffefc5da',3.6);
  }else{
    const a=Farm.stage(p);
    if(winter&&p.watered&&a<2)oval(g,1,1,70,24,'#3b282445');
    if(!zen&&plotJobs.length){
      const job=plotJobs.find(q=>q.i===i);
      if(job){
        g.lineJoin='round';
        shape(g,[[-68,-35],[66,-35],[82,31],[79,43],[-79,43],[-82,31]],
          job.ripe?'#ffe78133':'#acf0ff33',job.ripe?'#ffef97':'#a8efff',job===plotJobs[0]?5:3);
      }
    }
    const size=[36,61,94][a];
    const plants=a===2&&p.id==='maize'?[[0,22,1.48]]:a===2&&p.id==='tomato'?[[0,18,1.25]]:[[-32,5,.93],[30,8,.94],[1,26,.98]];
    for(const [px,py,f] of plants){
      oval(g,px-3,py-2,size*f*.36,6,'#30271065');Produce.draw(g,p.id,a,px,py,size*f,size*f);
    }
    if(a===2&&!zen){
      const q=9+Math.sin(t*3+i)*2;
      star(52,-75,q,'#fff5af');star(65,-63,5,'#fffef4');
    }else if(a!==2&&p.watered&&!zen){
      oval(g,58,-23,7,8,'#dffaff');oval(g,58,-23,5,6,'#66add1');
    }
  }
  g.restore();
}
function star(x,y,r,color){
  shape(g,[[x,y-r],[x+r*.29,y-r*.23],[x+r,y],[x+r*.23,y+r*.27],[x,y+r],[x-r*.23,y+r*.25],[x-r,y],[x-r*.26,y-r*.23]],color);
}
function shade(x,y,w,h){
  oval(g,x-10,y,w,h,'#3c321948',-.12);oval(g,x,y,w*.62,h*.7,'#39301c30');
}
function renderActor(kind,a,mode,h,tm,carry=null){
  const w=kind==='dog'?h*.65:kind==='pig'?h*.62:['hen','chick'].includes(kind)?h*.45:h*.21;
  shade(a.x,a.y-2,w,w*.22);
  Actors.draw(g,kind,a.x,a.y,h,mode,a.dir,tm,carry,Actors.outfit(s));
}
// 只按姿势更新小幅剪影，脚底锚点与人物原画共用。镜像仅改变轮廓，影子的方向始终跟着光。
const shadows=new WeakMap();
function project(a,kind,mode,tm,h,facing,carry,reach){
  const {x,y}=a;
  if(x+80<view[0]||x-h*1.35>view[0]+view[2]||y+90<view[1]||y-15>view[1]+view[3])return;
  if(s.place==='brook'&&y<564)return;
  const animal=kind==='dog',unit=animal?59:100,suit=Actors.outfit(s);
  let mask=shadows.get(a);
  if(!mask){
    const sheet=document.createElement('canvas');sheet.width=128;sheet.height=116;
    const c=sheet.getContext('2d'),ink=c.createLinearGradient(0,108-unit,0,108);
    ink.addColorStop(0,'#37273f73');ink.addColorStop(.55,'#342638b0');ink.addColorStop(1,'#302536ef');
    mask={sheet,c,ink};shadows.set(a,mask);
  }
  const tick=Math.floor(tm*(mode==='walk'?(animal?9:6.5):mode==='rest'?8:2));
  if(mask.mode!==mode||mask.tick!==tick||mask.kind!==kind||mask.suit!==suit||mask.carry!==carry){
    const c=mask.c;
    c.clearRect(0,0,128,116);
    Actors.draw(c,kind,64,108,unit,mode,1,tm,carry,suit);
    c.save();c.globalCompositeOperation='source-in';c.fillStyle=mask.ink;c.fillRect(0,0,128,116);c.restore();
    Object.assign(mask,{mode,tick,kind,suit,carry});
  }
  const k=h/unit;
  g.save();g.translate(x,y-1);
  g.transform(facing<0?-.8:.8,0,.13+.74*reach,-.12-.17*reach,0,0);
  g.drawImage(mask.sheet,-64*k,-108*k,128*k,116*k);
  g.restore();
}
function sundown(mode,carry){
  if(s.weather!=='sun'||s.place==='cottage'||s.place==='throne'||s.minute<=795||s.minute>=1231)return;
  const a=clamp((s.minute-795)/325),reach=a*a*(3-2*a);
  const strength=reach*(1-F.night(s))*(s.place==='wood'?.21:.38);
  if(strength<.01)return;
  g.save();g.globalAlpha=strength;
  if(s.place==='yard'){
    // 门廊与石阶已经画在背景里，不能让草地上的影子爬到门窗上。
    shape(g,[[0,513],[350,489],[410,427],[1600,420],[1600,900],[0,900]]);g.clip();
  }
  if(!bench&&!target?.pathOnly)project(s,s.role,mode,t,personHeight(s.y),dir,carry,reach);
  if(bench!=='boat'&&bench!=='porch')project(dog,'dog',dog.mode,t-dog.since,personHeight(dog.y)*.475,dog.dir,null,reach);
  for(const p of people)if(!p.sit&&!p.fishing){
    project(p,p.kind,p.walk?'walk':'idle',t*.67+p.index,personHeight(p.y)*(p.party?.92:.98),p.dir,null,reach);
  }
  g.restore();
}
function distant(){
  const season=F.season(s.day),station=s.place;
  if(station==='cottage'||station==='throne')return;
  if(station!=='wood'){
    for(const [a,b,c,d] of wind){
      const x=((a*1880+t*(3+5*d))%1880)-115,y=18+b*52;
      if(x<502||x>1350||station==='village'&&x>895)continue;
      for(let j=0;j<4;j++)oval(g,x+j*23,y-Math.sin(j*.8)*9,42,8+c*15,'#fff8ee20');
    }
    if(s.weather==='sun'&&F.night(s)<.48)for(let i=0;i<4;i++){
      const x=475+(t*16+i*42+131)%972,y=74+i%3*10+Math.sin(t*.9+i)*4;
      if(station==='village'&&(x<737||x>903))continue;
      const f=Math.sin(t*4.7+i)*4;
      line(g,x-5,y-f,x,y,'#5251439f',1.4);line(g,x,y,x+5,y-f,'#5251439f',1.4);
    }
  }
  if(station==='yard'){
    g.save();g.translate(734,266);g.transform(1,.105,0,1,0,0);
    Air.water(g,s,t,0,0,567,16,61);g.restore();
  }
  if(station==='coast'){Coast.surf(s,g,t);return}
  if(station==='yard'&&Tide.chime(s))Coast.chime(g,t);
  if(station==='lake')Countryside.water(s,g,t,bench);
  if(station==='brook'){
    Air.water(g,s,t,412,389,650,138,92);
    Air.water(g,s,t,103,350,269,76,23);
    for(let i=0;i<4;i++){const k=(t*.48+i*.26)%1;Air.ring(g,470+126*i,437+23*Math.sin(3*i),k*45,(1-k)*.42)}
  }
  if(station==='works')Air.water(g,s,t,25,363,1515,32,160);
  if(station==='wood')Air.water(g,s,t,227,443,194,42,37);
  if(season!==2&&station!=='village'){
    for(const [a,b,c,d] of grass){
      const x=a*1600,y=425+b*465;
      if(station==='lake'&&y<584)continue;
      if(station==='brook'&&(y<590||Math.abs(x-(1416-(y-559)*2.15))<100))continue;
      if(station==='wood'&&(y<533||x>1150&&y<679||x<350&&y<650))continue;
      if(station==='yard'&&((x<390&&y<520)||(x>1360&&y<458)||Math.abs(x-(80+Math.abs(y-668)*1.57))<65))continue;
      const dx=(Math.sin(t*2+x*.015+y*.01)+1.9)*c*3.7;
      line(g,x,y,x+dx,y-(4+7*c),d>.6?'#ffffac56':season===1?'#a6652761':'#42681f51',.8+c*1.7);
    }
    for(const [a,b,c,d] of leaves){
      const x=a*342,y=b*(76-.16*x);
      oval(g,x+2*Math.cos(t+x),y+3*Math.sin(t*1.8+x),4+c*6,2+c*2,
        season===1?(d<.4?'#d7952799':'#ad3c17b9'):d<.4?'#c8cc5599':'#5c7b34b9',.7+Math.sin(t*1.8+x)*.26);
    }
  }
  if(station==='yard')garden();
  if(station==='village')clock();
}
function garden(){
  if(s.decor>=1){
    for(let i=0;i<52;i++){
      const [a,b,c,d]=grass[i],x=445+a*195,y=406+c*18,q=x+3*Math.sin(t+i*.9);
      const top=y-15-b*35, r=2+2*d;
      line(g,x,y,q,top,'#526c2d',1.7);
      oval(g,x-4,top+12,6,2,'#798729',.5);
      oval(g,x+4,top+8,5,2,'#658043',-.52);
      for(let j=0;j<5;j++){
        const an=1.2566*j+b;
        oval(g,q+r*Math.cos(an),top+r*.79*Math.sin(an),r*.83,r*.55,['#e77663','#fff6d5','#ffbb60'][i%3],an);
      }
      oval(g,q,top,1.8,1.6,'#b36822');
    }
  }
  if(s.decor>=2){
    for(let i=0;i<11;i++){
      const x=940+i*35,y=340+Math.sin(pi*i/10)*20;
      if(i)line(g,x-35,340+Math.sin(pi*(i-1)/10)*20,x,y,'#543e27',2);
      if(i%2)shape(g,[[x-14,y],[x+11,y],[x,y+28]],i%3?'#bd604b':'#9acbc6');
    }
  }
}

function clock(){
  const x=986,y=248;
  oval(g,x,y,15.5,15.5,'#ffefd4');
  for(let h=0;h<12;h++){
    const a=h*pi/6;line(g,x+Math.cos(a)*13,y+Math.sin(a)*13,x+Math.cos(a)*15,y+Math.sin(a)*15,'#7a5738',1);
  }
  for(const [m,len,w] of [[720,9,2.8],[60,13,1.7]]){
    const a=2*pi*s.minute/m;line(g,x,y,x+Math.sin(a)*len,y-Math.cos(a)*len,'#623e26',w);
  }
  oval(g,x,y,2,2,'#513920');
}
function hearth(){
  if(s.place!=='cottage')return;
  if(unread)Produce.draw(g,'mail',3,349,389,62,46);
  if(s.delights.includes('flowers'))Produce.draw(g,'tulips',3,479,379,91,96);
  if(s.favoriteDish&&s.menu.length&&Life.dishIds.includes(s.favoriteDish)){
    const plate=(id,x,y)=>{
      g.save();g.translate(x,y);g.scale(1,.58);
      oval(g,0,8,34,20,'#66331345');
      Produce.draw(g,id,3,0,29,74,63);g.restore();
    };
    plate(s.favoriteDish,755,419);
    if(s.meals>=2&&s.menu.length>1)plate(s.menu.at(-2),837,418);
  }
  for(const [a,b,c,d] of steam){
    const f=(b+t*.45)%1;
    oval(g,147+c*35+Math.sin(f*5+a*4)*12,342-100*f,5+f*6,4+f*9,'rgba(255,250,232,'+(.274-f*.27)+')');
  }
  Air.glow(g,163,477,89+6*Math.sin(t*4),'#ff842852');
}
const lamps={
  cottage:[[165,475,169],[1461,356,148],[796,421,143]],
  yard:[[72,341,82],[196,338,107],[291,302,46],[352,347,42],[235,451,130]],
  brook:[[283,309,36],[1525,174,27],[895,261,25]],
  village:[[131,259,83],[278,342,136],[383,342,91],[1271,345,121],[1490,318,75],[985,244,45]],
    meadow:[[1225,201,31]],wood:[],garden:[[1338,193,23],[1268,212,15],[1393,218,17]]
};
function porchFirefly(){
  if(bench!=='porch'||dog.mode!=='rest'||F.season(s.day)!==0||s.weather!=='sun'||s.minute<1110)return;
  const elapsed=t-dog.since;
  const f=clamp(elapsed/3);
  const hover=clamp(Math.sin(Math.max(0,elapsed-4)*.64));
  const x=dog.x+67+193*(1-f)**2+14*Math.sin(t*1.7)+hover*33;
  const y=dog.y-49-102*(1-f)+Math.sin(t*2.1)*11-hover*27;
  const pulse=.78+Math.sin(4*t)*.22;
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=pulse;
  glow(g,x,y,42,'#fff666e6');glow(g,x,y,13,'#fffba7');
  oval(g,x,y,3.5,3.5,'#fffde8');
  oval(g,x+3,y-4,3.2,1.5,'#fffceac7',-.8+.4*Math.sin(t*28));
  g.restore();
}
function windows(){
  const dark=F.night(s);
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=clamp(.05+.93*dark+(s.weather==='rain'?.14:0));
  if(s.place==='yard'){
    g.fillStyle='#ffb34199';for(const x of [44,64,84])for(const y of [309,337,365])g.fillRect(x,y,16,21);
    g.fillStyle='#ffc552a1';g.fillRect(170,287,42,88);g.fillRect(284,289,9,20);g.fillRect(339,322,14,40);
    if(F.roosting(s))glow(g,1489,370,54,'#ffb548b3');
    if(s.buildings.includes('lantern'))Air.glow(g,1040,313,110,'#ffbb5ae1');
    if(s.decor===3||s.delights.includes('lanterns'))for(let i=0;i<8;i++){
      const x=459+i*37,y=340+Math.sin(pi*i/7)*17;
      Air.glow(g,x,y,39,'#ffbf37');oval(g,x,y,5,6,'#fff49e');
    }
  }
  g.restore();
}
let lanternAt=-50;
function lightOnWater(){
  if(!Friends.lit(s)||s.place!=='brook')return;
  const dark=F.night(s);
  g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<13;i++){
    const k=clamp((t-lanternAt-i*.28)*3.8)*dark;
    if(!k)continue;
    g.globalAlpha=k;
    // 只把倒影落在拱洞前的水面上，避开草岸和过桥的人。
    const rx=1030+i*13,ry=407+i*4+7*Math.sin(i*1.18);
    for(let j=0;j<11;j++){
      const yy=ry+j*4.9;
      oval(g,rx+6*Math.sin(t*1.9+ry+j),yy,5+5*Math.sin(j+t),1.4,'rgba(255,196,84,'+(.8-j*.07)+')');
    }
  }
  g.restore();
  if(!Friends.festival(s))return;
  const age=t-lanternAt;
  for(let i=0;i<9;i++){
    const light=clamp((age-i*.31-1)*1.37);
    if(!light)continue;
    const x=421+((i*134+t*(6+i%3))%592),y=386+i%3*42+7*Math.sin(i*1.4)+1.45*Math.sin(t*1.4+i);
    g.save();g.globalAlpha=light;
    Air.ring(g,x,y+4,17+Math.sin(i+t)*2,.42);
    shape(g,[[x-12,y-2],[x+12,y-2],[x+6,y+4],[x-6,y+4]],i%2?'#bc5030':'#f19042');
    g.fillStyle='#ffdb7e';g.fillRect(x-5,y-12,10,11);
    oval(g,x,y-14,1.7,3,'#fff5b0',.28*Math.sin(i+t*6));
    g.globalCompositeOperation='screen';
    glow(g,x,y-6,33,'#ffab42ef');
    for(let a=0;a<6;a++)oval(g,x+3*Math.cos(t*1.9+i+a),y+7+a*3,5+4*Math.sin(t+a*.8),1.12,
      'rgba(255,193,84,'+(.83-a*.14)+')');
    g.restore();
  }
}
function bridgeLights(){
  if(!Friends.lit(s)||s.place!=='brook')return;
  const dark=F.night(s);
  const points=[[1080,296],[1155,282],[1247,285],[1334,316],[1415,335],[1488,387],[1537,434]];
  for(let i=0;i<points.length-1;i++){
    const [x,y]=points[i],[u,v]=points[i+1];
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+u)*.5,(y+v)*.5+34,u,v);g.strokeStyle='#422c1e';g.lineWidth=2.4;g.stroke();
  }
  for(let i=0;i<13;i++){
    const a=points[Math.floor(i/2)],b=points[Math.ceil(i/2)];
    const x=(a[0]+b[0])*.5,y=(a[1]+b[1])*.5+(i%2?16:0);
    const k=clamp((t-lanternAt-i*.28)*3.8)*clamp(dark+.25);
    const u=x+2.6*Math.sin(t*1.9+i);
    line(g,x,y,u,y+10,'#453027',2);
    oval(g,u,y+17,8,11,k>.25?(i%2?'#ffbf52':'#fc7651'):'#b84f30');
    if(k){
      g.save();g.globalAlpha=k;g.globalCompositeOperation='screen';
      Air.glow(g,u,y+17,42+i,'#ffb422f5');oval(g,u,y+17,5,8,'#fff59e');
      g.restore();
    }
  }
  if(Friends.festival(s)){
    g.save();g.globalCompositeOperation='screen';g.globalAlpha=clamp((t-lanternAt)*.55)*.67;
    for(const [x,y] of [...people.map(p=>[p.x,p.y]),[s.x,s.y],[dog.x,dog.y]]){
      glow(g,x,y-(x===dog.x?48:132),161,'#ff9d464e');
    }
    g.restore();
  }
}
function farmProps(list){
  for(const name of s.buildings)if(H.ids.includes(name)&&H.items[name].place===s.place){
    const [x,y,w]=W.buildings[name];
    list.push([y,()=>{
      shade(x,y-5,w*.42,w*.08);
      Produce.draw(g,name,3,x,y,w,w*1.6);
      if(name==='hive'&&F.season(s.day)!==2&&F.night(s)<.35)for(let i=0;i<3;i++){
        const u=x+66*Math.cos(t*1.63+i*5),v=y-79+23*Math.sin(t*2.1+i);
        oval(g,u,v,5,3,'#55371e');oval(g,u-1,v,2,3,'#f7be30');oval(g,u+1,v-4,4,2,'#fffbe1cc',Math.sin(t*21));
      }
    }]);
  }
  if(s.place==='meadow'){
    list.push([486,()=>{shade(1184,482,112,17);Produce.draw(g,'wagon',3,1184,484,209,147)}]);
  }
  if(F.fieldCost(s)){
    const [start,end]=s.place==='yard'?[s.yardPlots,6]:[6+s.cleared,10];
    for(let i=start;i<end;i++){
      const [x,y]=plots[i];
      list.push([y,()=>{
        oval(g,x,y,76,31,'#81522935');
        if(F.season(s.day)!==2)for(let j=0;j<19;j++){
          const [a,b,c]=grass[j+55*i];const u=x+126*(a-.5),v=y+(b-.5)*47;
          line(g,u,v,u-6+Math.sin(t*1.1+j)*5,v-12-12*c,'#77752a',2.7);
          oval(g,u-8,v-12,7,4,'#809330',.6);
        }
        if(i===start)Produce.draw(g,'axe',3,x,y+14,60,64);
      }]);
    }
  }
  if(zen&&Friends.festival(s))return;
  for(const a of gatherables){
    list.push([a.y,()=>{
      const size=a.id==='wood'?73:a.id==='mint'?56:55;
      shade(a.x,a.y-2,size*.42,7);
      Produce.draw(g,a.id,3,a.x,a.y,size,size);
      if(!zen){
        star(a.x+25,a.y-size*.88,6+Math.sin(t*3+a.x)*2,'#ffffc0');
        star(a.x+34,a.y-size*.68,4,'#fffef4');
      }
    }]);
  }
}
function personHeight(y){
  if(s.place==='brook'&&y<540)return y<420?78+(y-303)*.53:145+(y-420)*.37;
  if(s.place==='cottage')return 256+(y-560)*.29;
  return 185+(y-500)*.245;
}
function neighbors(list){
  for(const a of people)list.push([a.y,()=>{
    if(a.sit)Actors.sit(g,a.kind,a.x,469,218,-1);
    else if(a.fishing){
      Actors.sit(g,'anglerRod',a.x,472,128,1,Actors.outfit(s));
      line(g,370,446,507,349,'#6e4523',3.7);line(g,507,349,599,471,'#e2f0eda3',1.5);
      Produce.draw(g,'float',3,599,478+3*Math.sin(t*2),16,27);
    }else renderActor(a.kind,a,a.walk?'walk':'idle',personHeight(a.y)*(a.party?.92:.98),t*.67+a.index);
    if(!zen&&!a.party&&!a.sit&&(a.guest||!s.chatted.includes(a.id))){
      const x=a.x+(a.dir>0?1:-1)*68,y=a.y-personHeight(a.y)*.96+3*Math.sin(t*2+a.index);
      oval(g,x,y,24,17,'#fffae6f2');
      shape(g,[[x-13,y+10],[x-3,y+13],[x-16,y+23]],'#fffae6');
      for(let j=-1;j<=1;j++)oval(g,x+9*j,y,2.9,2.9,'#845838');
    }
  }]);
}
// 山坡花园。果树和摆设与人共享脚底深度，落花与灯光放在日夜光照的上层。
let bloomAt=-60,guestAt=0;
function nameBoard(a){
  // 背面还留着旧刻痕。正面给玩家自己写名字，周年添金毛的爪印。
  const title=a.badge?Garden.paths[a.badge].honor:'',x=1391,y=319;
  const h=title?70:48;
  g.save();g.translate(x,y);g.rotate(-.023);g.lineJoin='round';
  g.fillStyle='#754825';g.fillRect(-9,0,18,132);
  g.fillStyle='#ab7842';g.fillRect(-5,0,10,131);
  const wood=g.createLinearGradient(0,-h/2,0,h/2);
  wood.addColorStop(0,'#ffe1a1');wood.addColorStop(.48,'#ecba71');wood.addColorStop(1,'#c18442');
  const pts=[[-107,-h/2],[74,-h/2+2],[107,-h/2-1],[103,2],[108,h/2-2],[68,h/2-2],[-104,h/2+1]];
  shape(g,pts,wood,'#85512c',3);
  for(let i=1;i<10;i++){
    const u=-h/2+i*h/10;
    line(g,-100,u,97,u+1.7*Math.cos(i),'#8e5e2925',.8);
  }
  for(const d of [-1,1]){
    oval(g,95*d,-h/2+11,3,3,'#815433');oval(g,95*d,-h/2+10,1.8,1,'#feeaba');
  }
  g.fillStyle='#5c371f';g.textAlign='center';g.textBaseline='middle';
  g.font='bold 24px KaiTi, STKaiti, serif';g.fillText(a.name,a.opened?-11:0,title?-12:0,a.opened?143:172);
  if(title){g.font='bold 16px KaiTi, STKaiti, serif';g.fillText(title,0,17,173)}
  if(a.opened){
    g.translate(76,title?-10:2);g.rotate(.33);
    oval(g,0,3,8,6,'#784124');
    for(let i=0;i<4;i++)oval(g,-9+i*6,i===0||i===3?-3:-7,2.5,3.3,'#784124');
  }
  g.restore();
}
function shadeTree(w){
  g.save();g.translate(786,531);g.rotate(-.08);g.scale(1,.224);
  const r=w*.55,gradient=g.createRadialGradient(0,0,5,0,0,r);
  gradient.addColorStop(0,'#3e281d77');gradient.addColorStop(.62,'#483a2236');gradient.addColorStop(1,'#49511a00');
  g.fillStyle=gradient;g.fillRect(-r,-r,r*2,r*2);
  g.restore();
  if(w>210)for(const [a,b,c] of leaves.slice(0,29)){
    const u=w*(a-.5);
    oval(g,794+u,538+w*(b-.5)*.12-u*.09,14+c*25,3+c*5,'#4333260e',-.1);
  }
}
function treeKnot(a,color){
  // 结扣贴住不同树龄的树干。两条布尾各自飘动。
  const x=a<Garden.flowerAge?788-(171+17*(a-3))*.13:803,y=a<Garden.flowerAge?494:462;
  g.save();g.translate(x,y);g.lineJoin='round';g.lineCap='round';
  for(let i=0;i<2;i++){
    const h=9+12*i+5*Math.sin(t*2+i*.84),w=i?27:42;
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(10,-6,w*.45,h+4,w,h-4);
    g.strokeStyle='#64371e91';g.lineWidth=7;g.stroke();
    g.strokeStyle=color;g.lineWidth=5;g.stroke();
    const d=i?1:-1;
    g.beginPath();g.moveTo(0,1);g.quadraticCurveTo(d*20,-17,d*15,-1);g.quadraticCurveTo(d*15,8,0,1);
    g.fillStyle=color;g.fill();g.lineWidth=1.3;g.strokeStyle='#65392299';g.stroke();
    line(g,d*4,-2,d*10,-4,'#fff4beac',1.5);
  }
  oval(g,0,0,4.4,4,color);oval(g,-1,-1,2,1.5,'#ffefe1bd');g.restore();
}
function wildPose(id){
  const rabbit=id==='hare',cycle=rabbit?15:19,u=(t+(rabbit?2:6))%cycle,f=clamp((u-7)/1.42);
  const moving=u>7&&u<8.42;
  const x=(rabbit?615:980)+29*Math.cos(2*pi*(f*.5+(u>12?(u-12)/(2*(cycle-12)):0)));
  const dir=u>=10?-1:1,hop=moving&&rabbit?Math.abs(Math.sin(f*2*pi)):0;
  const grazing=!moving&&u>2.8&&u<6.7;
  const size=rabbit?(moving?90:grazing?76:69):grazing?131:139;
  return {x,y:rabbit?696:677,dir,hop,size,key:id+(moving?'Run':grazing?'Nibble':'')};
}
function hillside(list){
  const a=Garden.age(s),gdn=s.garden,kind=Garden.tree(s);
  const w=a<0?110:a<3?82+a*17:a<Garden.flowerAge?171+17*(a-3):494;
  if(gdn.planted)list.push([438,()=>nameBoard(gdn)]);
  list.push([535,()=>{
    if(a<0){
      shade(790,534,73,16);Produce.draw(g,'sign',3,787,531,120,122);
      Produce.draw(g,'sapling',3,827,535,70,72);
      if(!zen)star(838,453,6+Math.sin(t*3)*2,'#fffce7');
      return;
    }
    shadeTree(w);
    if(a<3)oval(g,790,527,57,15,'#956841a5');
    Produce.draw(g,kind,3,789,532,w,w);
    if(gdn.ribbon){
      const color={sun:'#eeac32',rose:'#d54e3c',sky:'#4e89bd'}[gdn.ribbon];
      treeKnot(a,color);
    }
    if(gdn.first&&a>=Garden.fruitAge&&gdn.lastApple!==s.day){
      Produce.draw(g,'hamper',3,869,542,85,59);
      for(const x of [858,881])Produce.draw(g,'apple',3,x,513,33,32);
    }
  }]);
  gdn.layout.forEach((id,i)=>{
    if(!id)return;
    const [x,y]=Garden.slots[i],size=Garden.sizes[id];
    list.push([y,()=>{
      shade(x,y-4,id==='lamppost'?37:size*.47,13);
      Produce.draw(g,id,3,x,y,size,size);
      if(id==='springPool')for(let j=0;j<3;j++){
        const f=(t*.63+j*.334)%1;
        Air.ring(g,x-6,y-56,f*35,.72*(1-f));
        oval(g,x-6+11*Math.sin(4*j),y-60-21*Math.sin(f*pi),1.8,2.8,'#e0faffd4');
      }
      if(id==='feast')for(let j=0;j<3;j++){
        const f=(t*.35+j*.33)%1;
        oval(g,x-16+5*Math.sin(t+j),y-92-25*f,2,5,'rgba(255,253,227,'+(.45*(1-f))+')');
      }
      if(id==='border'&&gdn.pages.border>1&&F.season(s.day)!==2&&F.night(s)<.4){
        const x0=x+31*Math.sin(t*.84),y0=y-122+11*Math.cos(t*2);
        for(const d of [-1,1])oval(g,x0+d*4,y0,6,3,'#ffffc0',d*Math.sin(t*10));
      }
    }]);
  });
  for(const id of Garden.visitors(s)){
    const b=wildPose(id);
    list.push([b.y,()=>{
      shade(b.x,b.y-2,id==='hare'?24:50,7);
      g.save();g.translate(b.x,b.y-19*b.hop);g.scale(b.dir,1);
      Produce.draw(g,b.key,3,0,0,b.size,b.size);g.restore();
    }]);
  }
}
function gardenGlow(){
  const a=s.garden,night=F.night(s),lamp=a.layout.indexOf('lamppost'),seat=a.layout.indexOf('seat');
  g.save();
  if(Garden.blooming(s)){
    const burst=t-bloomAt;
    for(const [i,[r,u,v,z]] of grass.slice(0,burst>=0&&burst<9?124:35).entries()){
      const f=i<35?(r+t*(.085+.056*z))%1:clamp((burst-z*1.7)/(4+u*3));
      if(!f||f===1)continue;
      const x=596+360*u+f*(210*v-58)+34*Math.sin(f*7+u*18),y=164+109*v+427*f;
      g.globalAlpha=Math.sin(pi*f)*(.88-.26*night);
      oval(g,x,y,3.9+1.8*u,2.8,i%3?'#fff0ec':'#ffa2ab',t*1.93+z*24);
    }
  }
  g.globalAlpha=1;
  if(night>.05){
    g.globalCompositeOperation='screen';g.globalAlpha=night;
    if(lamp>=0){
      const [x,y]=Garden.slots[lamp];
      glow(g,x,y-96,154,'#e59a4433');
      for(const d of [-1,1]){
        glow(g,x+d*36,y-128,46,'#ffc556aa');
        oval(g,x+d*36,y-128,5,8,'#fff2ae');
      }
    }
    if(a.opened||lamp>=0&&a.pages.lamppost>=2&&Garden.age(s)>=Garden.flowerAge){
      for(let j=0;j<=18;j++){
        const x=588+22*j,y=292+41*Math.sin((j%9)*pi/9);
        if(j!==0)line(g,x-22,292+41*Math.sin(((j-1)%9)*pi/9),x,y,'#ffc57377',1.6);
        glow(g,x,y+6,17,'#fba82fbd');oval(g,x,y+5,3.5,5,j%3?'#ffdb78':'#ff8a51');
      }
    }
    if(a.opened){
      glow(g,801,381,247,'#f3b86138');
      for(let j=0;j<7;j++){
        const x=624+56*j,y=216+37*Math.sin(j*pi/6),h=17+(j%2)*13;
        if(j)line(g,x-56,216+37*Math.sin((j-1)*pi/6),x,y,'#ffde9988',1.4);
        line(g,x,y,x,y+h,'#ffdd99b7',1.35);
        g.globalAlpha=night*(.83+.16*Math.sin(j*1.9+t*2.2));
        glow(g,x,y+h,26,'#f9ae42a8');
        star(x,y+h,9+2*Math.sin(j+t),'#fff4b8');
      }
      g.globalAlpha=night;
    }
    if(seat>=0&&a.pages.seat>=2){
      const [x,y]=Garden.slots[seat];
      glow(g,x,y-69,167,'#f9be574f');
      for(const [r,u,v] of leaves.slice(0,19)){
        const px=x-113+225*u+9*Math.sin(t+r*24),py=y-132+102*v+14*Math.sin(r*46+t*.8);
        g.globalAlpha=night*(.5+.5*Math.sin(1.64*t+13*r));glow(g,px,py,13,'#ffe775');oval(g,px,py,2.4,2,'#fff88d');
      }
    }
  }
  g.restore();
}
function gardenMoment(what){
  if(s.place!=='garden')return;
  stop();ball=null;
  if(what==='layout'){
    [s.x,s.y]=W.ground(s,s.x,s.y);
    [dog.x,dog.y]=dogSpot(dog.x,dog.y);dogMode('work',4);
  }else{
    s.x=743;s.y=676;dir=1;dogMode('work',13);dog.x=864;dog.y=702;dog.dir=-1;
    if(what==='plant')work();
    if(what==='bloom')bloomAt=t;
    if(Garden.party(s)&&view[2]<670&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      guestAt=t;sweep='guests';
    }
  }
  refresh(true);fit();
}
function draw(){
  if(!s)return;
  resize();refresh();positionLabels();placeLabel();
  const bg=Air.imageFor(s);
  if(bg.naturalWidth)g.drawImage(bg,0,0,1600,900);
  else{g.fillStyle='#839775';g.fillRect(0,0,1600,900)}
  distant();window.Skyline?.view(g,s,t);hearth();lightOnWater();snowTracks();
  Air.groundRain(g,s,t,view);
  const list=[],[first,end]=W.plotRange(s);
  for(let i=first;i<end;i++)list.push([plots[i][1],()=>drawPlot(i)]);
  if(target?.points.length&&!target.pathOnly&&!zen)oval(g,...target.points.at(-1),15,6,'#fff5ce9a');
  farmProps(list);Pasture.paint(s,list,g,t,shade);Rare.paint(s,list,g,t,shade);neighbors(list);
  if(s.place==='garden')hillside(list);
  Reunion.pose({dir,pose:bench?'sit':walking?'walk':lock>t?'work':'idle'});
  Reunion.paint(s,list,g,t,zen);Visiting.paint(s,list,g,t,zen);
  Countryside.paint(s,list,g,t,zen,shade,bed);
  const mode=walking?'walk':lock>t?'work':'idle';
  const carry=s.carry&&Haul.level(s)<=2&&s.place!=='cottage'&&!(zen&&(Friends.festival(s)||['lake','ranch','garden'].includes(s.place)))?goods:null;
  sundown(mode,carry);
  if(bench!=='boat')list.push([dog.y,()=>{
    const h=personHeight(dog.y)*.475;
    renderActor('dog',dog,dog.mode,h,t-dog.since);
    if((s.delights.includes('wreath')||s.keepsakes[3]&&F.season(s.day)===3)&&(dog.mode==='idle'||dog.mode==='work')){
      const x=dog.x+dog.dir*h*(dog.mode==='work'?.016:.295),y=dog.y-h*.88;
      for(let i=0;i<5;i++)oval(g,x+5*Math.cos(i*1.256),y+5*Math.sin(i*1.256),4,3,'#fffef0');
      oval(g,x,y,3,3,'#ffbf3e');
    }
  }]);
  if(bench==='boat'){
    if(zen&&view[2]<1400)focus=Countryside.boatX(t);
  }else if(bench){
    const seat=bench==='garden'&&Garden.slots[s.garden.layout.indexOf('seat')];
    const pos=bench==='beach'?[1154,604,151,-1]:bench==='lake'?[1345,553,168,-1]:seat?[seat[0]-23,seat[1]-50,159,1]:bench==='table'?[649,466,217,1]:bench==='forest'?[1174,348,129,-1]:bench==='porch'?[308,387,158,1]:[366,664,159,1];
    list.push([pos[1]+76,()=>Actors.sit(g,s.role,...pos,Actors.outfit(s))]);
  }else{
    list.push([s.y,()=>renderActor(s.role,{x:s.x,y:s.y,dir},mode,personHeight(s.y),t,carry)]);
  }
  list.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());
  if(ball){
    const f=clamp((t-ball.start)/.78,0,1),x=ball.back?dog.x+dog.dir*54:ball.x0+(ball.x-ball.x0)*f;
    const y=ball.back?dog.y-72:ball.y0+(ball.y-ball.y0)*f-158*Math.sin(f*pi);
    oval(g,x,y,13,13,'#ad402b');oval(g,x-3,y-3,9,9,'#f4824c');oval(g,x-5,y-6,3,3,'#fff6bb');
  }

  Air.light(g,s,t,lamps[s.place]);window.Skyline?.view(g,s,t,true);windows();bridgeLights();Air.weather(g,s,t);porchFirefly();
  if(s.place==='coast')Coast.lights(s,g,t);
  if(s.place==='garden')gardenGlow();
  Countryside.light(s,g,t,bench);Reunion.light(s,g,t);
  for(const f of fx){
    const a=t-f.start;if(a<0)continue;
    g.globalAlpha=clamp((1.4-a)*2.6,0,1);
    if(f.water){if(a<.46)oval(g,f.x,f.y+430*a*a,3,7,'#95e6ff',.23)}
    else{
      g.textAlign='center';g.font='bold '+f.size+'px sans-serif';g.lineWidth=5;g.strokeStyle='#4c2d1f87';
      g.strokeText(f.str,f.x,f.y-61*a);g.fillStyle=f.col;g.fillText(f.str,f.x,f.y-61*a);
    }
    g.globalAlpha=1;
  }
}

function pick(x,y){
  const hit=([a,b,c,d])=>x>=a&&x<=c&&y>=b&&y<=d;
  if(Math.abs(x-dog.x)<72&&Math.abs(y-dog.y+44)<55)return ['dog'];
  const companion=Rare.hit(s,x,y);
  if(companion)return ['rareCare',companion];
  const gath=gatherables.find(k=>Math.abs(k.x-x)<51&&Math.abs(k.y-y-19)<48);
  if(gath)return ['find',gath.key];
  const who=people.find(p=>Math.abs(p.x-x)<65&&y>p.y-personHeight(p.y)-9&&y<p.y+21);
  if(who)return ['talk',who.id];
  if(s.place==='yard'&&Tide.chime(s)&&Math.abs(x-396)<45&&Math.abs(y-321)<76)return ['chime'];
  const at=Countryside.hit(s,x,y);if(at)return at;
  const animal=Pasture.hit(s,x,y);if(animal)return ['pasture',animal];
  if(s.place==='garden')for(const id of Garden.visitors(s)){
    const b=wildPose(id);
    if(Math.abs(b.x-x)<b.size*.57&&y>b.y-b.size-9&&y<b.y+8)return ['wild',id];
  }
  const [start,end]=W.plotRange(s);
  for(let i=start;i<end;i++){
    const [px,py]=plots[i];
    const tall=s.plots[i]?.id==='maize'&&F.ripe(s.plots[i]);
    if(Math.abs(x-px)<(py<600?80:91)&&y>py-(tall?120:92)&&y<=py+58)return ['plot',i];
  }
  for(const name of s.buildings)if(H.ids.includes(name)&&H.items[name].place===s.place){
    const [u,v,w]=W.buildings[name];
    if(Math.abs(x-u)<w*.5&&y>=v-w&&y<=v+15&&name!=='roseGate')return ['building',name];
  }
  if(F.fieldCost(s)){
    for(let i=end;i<(s.place==='yard'?6:10);i++)if(Math.abs(plots[i][0]-x)<88&&Math.abs(plots[i][1]-y)<61)return ['clear'];
  }
  const p=signs.slice().reverse().find(q=>hit(q.rect));
  if(p)return [p.kind,p.arg];
  return ['walk'];
}
function rest(where){
  stop();bench=where;focus=where==='table'?785:where==='forest'?1147:338;
  if(zoom>1)zoom=1;
  if(where==='table'){
    tableGuest=s.guest;
    camX=785;focus=null;
  }
  H.enjoy(s,'rest',3);
  if(where==='boat'){ball=null;focus=Countryside.boatX(t);return}
  if(where==='beach'){focus=1098;ball=null;runDog(1040,674,280,'rest',60);return}
  if(where==='lake'){focus=1306;ball=null;runDog(1215,712,280,'rest',60);return}
  if(where==='garden'){
    const [u,v]=Garden.slots[s.garden.layout.indexOf('seat')];
    focus=u+46;ball=null;runDog(u+108,Math.min(799,v+48),290,'rest',36);return;
  }
  const [x,y]=where==='table'?[564,604]:where==='forest'?[1060,469]:where==='porch'?[222,523]:[501,714];
  runDog(x,y,270,'rest',17);
}
function showLights(){
  lanternAt=t;ball=null;
  [s.x,s.y]=[1094,666];dir=1;
  dogMode('work',14);dog.x=1203;dog.y=685;dog.dir=-1;
  refresh(true);fit();
  sweep=true;
  if(view[2]<1200)camX=1085;
}
function resolveSign(k){return signs.find(p=>p.key===k)}
function snapshot(copy=false){
  const old=zen;zen=true;draw();zen=old;
  if(copy)return canvas;
  try{return canvas.toDataURL('image/jpeg',.94)}catch(_){return null}
}
window.Scene={ready,setState,update,draw,pick,point,stop,go,queuePlot,cancelPlots,work,rest,pat,call,fetchBall,sniff,text,splash,trail,plots,
  previewCrop,cropLabel,hideCrop,welcome,
  shift,fit,magnify,pan,showLights,gardenMoment,resolveSign,snapshot,
  lookAt(x){if(view[2]<1350)focus=clamp(x,view[2]/2,1600-view[2]/2)},
  get zoom(){return zoom},get restAt(){return bench},get pathOnly(){return !!target?.pathOnly},
  get position(){return view.slice()},get people(){return people},get finds(){return gatherables},
  refresh(){
    if(s.place==='terrace'||s.place==='ranch'){
      [s.x,s.y]=W.ground(s,s.x,s.y);
      [dog.x,dog.y]=W.ground(s,dog.x,dog.y);
    }
    refresh(true);updateBasket()
  },
  quiet(v){zen=v;if(!v){bench=false;tableGuest='';sweep=false}}
};
})();
