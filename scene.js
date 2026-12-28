// 在同一座院子上分层画光线、天气、菜畦和可以自由走动的小伙伴。
(() => {
'use strict';
const canvas=document.querySelector('#yard'), g=canvas.getContext('2d',{alpha:false});
const yard=new Image();
const ready=new Promise((ok,err)=>{yard.onload=ok;yard.onerror=err;yard.src=assetURL('assets/yard.png')});
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), pi=Math.PI, rnd=Math.random;
const plots=[[781,519],[945,519],[1109,519],[759,678],[945,678],[1131,678]];
let zen=false,focus=null,lastPortrait=false,s,t=0,zoom=1,camX=800,camY=450,view=[0,0,1600,900],lock=0,walking=false,dir=1,target=null,dog,hens=[],fx=[],ball=null;
let seed=17;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const dots=(n)=>Array.from({length:n},()=>[rand(),rand(),rand(),rand()]);
const grass=dots(1100), stars=dots(85), rain=dots(365), ripple=dots(37), leaves=dots(70), light=dots(45),wind=dots(7);
const bed=document.createElement('canvas');bed.width=450;bed.height=242;
const b=bed.getContext('2d');
function shape(c,pts,fill,stroke,w){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function oval(c,x,y,a,b,color,angle=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,2*pi);c.fill()}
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
function resize(){
  let w=canvas.clientWidth,h=canvas.clientHeight;if(w===0||h===0)return;
  let r=Math.min(window.devicePixelRatio||1,2,2140/w,1370/h);
  if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
  }
  const ratio=w/h;
  let vw=clamp(900*ratio,368,1600)/zoom,vh=clamp(1600/ratio,801,900)/zoom;
  if((ratio<=1)!==lastPortrait){lastPortrait=ratio<=1;camX=lastPortrait?s.x+56:800;focus=null}
  if(zoom===1)camY=ratio>1.99?468:450;
  camX=clamp(camX,vw/2,1600-vw/2);camY=clamp(camY,vh/2,900-vh/2);
  view=[camX-vw/2,camY-vh/2,vw,vh];
  g.setTransform(canvas.width/vw,0,0,canvas.height/vh,-view[0]*canvas.width/vw,-view[1]*canvas.height/vh);
}
function point(x,y){
  const r=canvas.getBoundingClientRect();
  return [view[0]+(x-r.left)*view[2]/r.width,view[1]+(y-r.top)*view[3]/r.height];
}
function magnify(v,x,y){
  const [px,py]=point(x,y), oldZoom=zoom;
  zoom=clamp(v,1,2.15);
  camX=px+(camX-px)*oldZoom/zoom;
  camY=py+(camY-py)*oldZoom/zoom;
  if(zoom===1){camX=800;camY=450}
  resize();
}
function shift(side){focus=clamp(camX+side*view[2]*.71,view[2]/2,1600-view[2]/2)}
function pan(x,y){focus=null;camX-=x*view[2]/canvas.clientWidth;camY-=y*view[3]/canvas.clientHeight;resize()}
function fit(){zoom=1;focus=null;camX=canvas.clientWidth<=canvas.clientHeight?s.x+56:800;camY=450;resize()}
function move(a,x,y,speed,dt){
  const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy);
  if(Math.abs(dx)>3)a.dir=dx>0?1:-1;
  if(d<=speed*dt){a.x=x;a.y=y;return true}
  a.x+=dx/d*speed*dt;a.y+=dy/d*speed*dt;return false;
}
function setState(state){
  s=state;zen=false;t=0;lock=0;walking=false;target=null;dir=1;fx=[];ball=null;hens=[];
  dog={x:432,y:665,dir:1,mode:'work',since:0,wait:4};
  fit();resize();
}
function stop(){target=null;walking=false;lock=0}
function go(x,y,action,face){
  if(view[2]<1350)focus=x+(face||0)*57;
  lock=0;target={x:clamp(x,110,1500),y:clamp(y,430,792),action,face};
  if(target.x<380)target.y=Math.max(target.y,510);
  if(target.x>1340)target.y=Math.max(target.y,505);
}
function work(){lock=t+.77}
function text(x,y,str,col='#ffefaf',size=30){
  fx.push({x,y,str,col,size,start:t});
}
function splash(x,y){
  for(let i=0;i<13;i++)fx.push({x:x+Math.random()*55-30,y:y-90-Math.random()*42,start:t+i*.027,water:true});
}
function dogMode(mode,secs){
  dog.mode=mode;dog.since=t;dog.wait=t+secs;dog.tx=null;
}
function runDog(x,y,speed,mode,secs){
  if (x>614 && x<1254) {
    if(y<570)y=439;else if(y<676)y=611;else y=767;
  }
  if(ball&&!ball.back){ball.x=x;ball.y=y}
  dogMode('walk',0);dog.tx=x;dog.ty=y;dog.speed=speed;dog.after=mode;dog.secs=secs;
}
function pat(){
  ball=null;
  if(dog.tx!=null)dogMode('idle',3);
  const d=dog.x<240?-1:dog.x>1350?1:dog.x>s.x?1:-1;
  const x=clamp(dog.x-d*89,150,1430);
  let y=Math.max(dog.y-2,x<380||x>1340?510:430);
  if(x>645&&x<1230)y=y<530?433:y<680?605:765;
  dogMode('work',9);dog.dir=-d;
  go(x,y,()=>{
    dogMode('work',4);dog.dir=-d;lock=t+1.45;
    text(dog.x,dog.y-100,'♥','#ff8472',46);
    s.pet++;Nature.play('pet');
  },d);
}
function call(){
  ball=null;
  const side=s.x>780?-1:1;
  runDog(clamp(s.x+side*103,170,1400),Math.max(s.y+12,511),358,'work',5);
}
function fetchBall(){
  const x=s.x<635?Math.min(1320,s.x+view[2]*.62):Math.max(204,s.x-view[2]*.62), y=710;
  ball={x0:s.x,y0:s.y-95,x,y,start:t,back:false};
  runDog(x,y,376,'work',2);dir=x>s.x?1:-1;
}
function update(dt,keys){
  t+=dt;
  if(focus!==null){camX+=(focus-camX)*Math.min(1,dt*6.8);if(Math.abs(focus-camX)<2)focus=null}
  if(keys.x||keys.y){
    stop();
    const f=267*dt/Math.hypot(keys.x,keys.y);
    s.x=clamp(s.x+keys.x*f,125,1475);s.y=clamp(s.y+keys.y*f,s.x<380||s.x>1340?510:434,795);
    if(keys.x)dir=keys.x;walking=true;
    if(zoom>1||view[2]<1350){focus=null;camX+=(s.x-camX)*dt*3;camY+=(s.y-75-camY)*dt*3}
  }else if(target){
    const a=target;
    const tmp={x:s.x,y:s.y,dir};
    const done=move(tmp,a.x,a.y,338,dt);
    s.x=tmp.x;s.y=tmp.y;dir=tmp.dir;walking=!done;
    if(done){target=null;if(a.face)dir=a.face;if(a.action)a.action()}
  }else walking=false;
  if(dog.tx!=null){
    if(move(dog,dog.tx,dog.ty,dog.speed,dt)){
      if(ball&&!ball.back){ball.back=true;runDog(s.x+(s.x>800?-95:95),Math.max(s.y,510),377,'work',5)}
      else{
        dogMode(dog.after,dog.secs);dog.dir=dog.x>s.x?-1:1;
        if(ball){s.pet++;ball=null;text(dog.x,dog.y-99,'♥','#ff9972',36);Nature.play('pet')}
      }
    }
  }else if(t>dog.wait){
    const far=Math.abs(s.x-dog.x)>380;
    if(far||rnd()<.43){
      const x=clamp(s.x+(s.x>690?-1:1)*(100+rnd()*172),176,1340);
      runDog(x>690&&x<1210?565:x,clamp(s.y+90*rnd(),540,755),197+rnd()*63,'work',4+rnd()*5);
    }else if(rnd()<.62)dogMode('rest',9+rnd()*2);
    else runDog(240+rnd()*335,535+rnd()*210,185,'idle',3);
  }
  // 把觅食范围错开，避免鸡冠和另一只鸡的尾羽叠在一起。
  while(hens.length<s.hens){
    const n=hens.length,cx=1275+n%2*139,cy=495+Math.floor(n/2)*108+n%2*25;
    hens.push({x:cx,y:cy,cx,cy,dir:n%2?-1:1,wait:t+2+n});
  }
  for(const h of hens){
    if(h.tx!=null){
      if(move(h,h.tx,h.ty,48,dt)){h.tx=null;h.wait=t+rnd()*7+2}
    }else if(t>h.wait){h.tx=h.cx-29+58*rnd();h.ty=h.cy-19+38*rnd()}
  }
  fx=fx.filter(f=>t-f.start<1.4);
}
function drawPlot(i){
  const p=s.plots[i],[x,y]=plots[i],k=i<3?.91:1.05;
  g.save();g.translate(x,y);g.scale(k,k);
  g.drawImage(bed,-96,-47,192,104);
  if(!p){
    if(zen){g.restore();return}
    oval(g,0,-1,15,15,'#fff5c655');line(g,0,-9,0,7,'#ffefc5da',3.6);line(g,-8,-1,8,-1,'#ffefc5da',3.6);
  }else{
    const a=Farm.stage(p);
    if(p.watered&&a<2)oval(g,1,1,70,24,'#3b282445');
    const size=[36,61,94][a];
    const plants=a===2&&p.id==='tomato'?[[0,18,1.25]]:[[-32,5,.93],[30,8,.94],[1,26,.98]];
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
function renderActor(kind,a,mode,h,tm){
  const u=kind==='dog'?h*.65:kind==='hen'?h*.45:h*.21;
  shade(a.x,a.y-2,u,u*.22);
  Actors.draw(g,kind,a.x,a.y,h,mode,a.dir,tm);
}
function landscape(){
  // 笔触层随风摆动，溪流从远处到近处分段反光。
  for(const [a,b,c,d] of wind){
    let x=((a*1910+t*(3+5*d))%1910)-155;
    let y=24+b*56;
    for(let j=0;j<5;j++)oval(g,x+j*23,y-Math.sin(j*.8)*9,42,8+c*15,'#fff8ee24');
  }
  for(const [a,b,c,d] of stars){
    const x=731+a*575,y=267+(x-731)*.107+(b-.56)*(7+12*a)+Math.sin(t*2+d*40)*1.6;
    line(g,x,y,x+1+c*19,y+.1,'rgba(255,245,198,'+Math.max(0,Math.sin(t*2.6+c*32)*.8)+')',.6+d*1.5);
  }
  for(let i=0;i<5;i++){
    const x=418+(t*15+621+i*43)%1060,y=72+i%3*12+Math.sin(t*.9+i)*4;
    const f=Math.sin(t*4.5+i)*4;
    line(g,x-5,y-f,x,y,'#52514398',1.4);line(g,x,y,x+5,y-f,'#52514398',1.4);
  }
  for(const [a,b,c,d] of grass){
    const x=a*1600,y=407+b*484;
    if((x<390&&y<515)||(x>1360&&y<458)||Math.abs(x-(80+Math.abs(y-668)*1.57))<65)continue;
    const dx=(Math.sin(t*2+x*.015+y*.01)+1.9)*c*3;
    line(g,x,y,x+dx,y-(4+8*c),d>.6?'#ffffa056':'#41621f4a',.6+c*1.7);
  }
  for(const [a,b,c,d] of leaves){
    const x=a<.74?a*576:1400+b*200,y=a<.74?b*59:25*c;
    oval(g,x+2*Math.cos(t+x),y+3*Math.sin(t*1.8+x),4+c*6,2+c*2,d<.4?'#c8cc5599':'#5c7b34b9',.7+Math.sin(t*1.8+x)*.26);
  }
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
function glow(x,y,r,color){
  const a=g.createRadialGradient(x,y,0,x,y,r);
  a.addColorStop(0,color);a.addColorStop(1,'rgba(255,202,73,0)');g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2);
}
function lighting(){
  const dark=Farm.night(s),gold=Math.max(0,1-Math.abs(s.minute-1098)/110),wet=s.weather==='rain';
  if(gold){g.fillStyle='rgba(255,144,39,'+gold*.16+')';g.fillRect(0,0,1600,900)}
  if(wet){g.fillStyle='#2b547849';g.fillRect(0,0,1600,900)}
  if(dark){
    g.fillStyle='rgba(12,29,66,'+dark*.71+')';g.fillRect(0,0,1600,900);
    const sky=g.createLinearGradient(0,0,0,334);
    sky.addColorStop(0,'rgba(12,24,59,'+dark*.8+')');sky.addColorStop(1,'rgba(13,26,67,0)');
    g.fillStyle=sky;g.fillRect(0,0,1600,334);
    if(!wet)for(const [a,b,c,d] of stars){
      if(a<.31||a>.88)continue;
      oval(g,a*1600,b*112,c*1.5,c*1.5,'rgba(255,247,202,'+dark*(.58+.41*Math.sin(t*1.9+d*12))+')');
    }
  }
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=Math.min(1,.06+.93*dark+(wet?.2:0)+gold*.35);
  for(const [x,y,r] of [[72,341,71],[195,338,109],[289,301,46],[348,347,44],[235,451,130]]){
    glow(x,y,r,'#ffa3208e');glow(x,y,r*.51,'#ffce6346');
  }
  g.fillStyle='#ffb34199';
  for(const x of [44,64,84])for(const y of [309,337,365])g.fillRect(x,y,16,21);
  g.fillStyle='#ffc552a1';g.fillRect(170,287,42,88);g.fillRect(284,289,9,20);g.fillRect(339,322,14,40);
  if(s.decor===3)for(let i=0;i<8;i++){
    const x=471+i*43,y=346+Math.sin(pi*i/7)*19;
    glow(x,y,45,'#ffbf37');oval(g,x,y,5,6,'#fff49e');
  }
  g.restore();
  if(wet){
    g.lineWidth=1.5;g.strokeStyle='#edf7ff78';g.beginPath();
    for(const [a,b,c,d] of rain){
      const y=(t*(485+c*336)+b*990)%990-45,x=a*1760-y*.15;
      g.moveTo(x,y);g.lineTo(x-2-d,y+9+10*c);
    }
    g.stroke();
    for(let i=0;i<10;i++){
      let y=((t*1.6+i*.43)%1)**2*234+250;
      line(g,24+i*39,y,24+i*39,y+8,'#e3f6ffb0',2.3);
    }
    for(const [a,b,c] of ripple){
      const f=(c+t)%1;
      g.strokeStyle='rgba(204,246,255,'+(.75-f*.73)+')';g.beginPath();
      g.ellipse(50+a*1500,516+b*310,f*16,f*5,0,0,pi*2);g.stroke();
    }
  }else for(const [a,b,c,d] of light){
    const x=a*1530+30*Math.sin(t*.28+c*9),y=b*510+270+15*Math.cos(t*.6+d*18);
    g.globalAlpha=(.45+.4*Math.sin(t*1.6+c*20))*(.38+.62*dark);
    if(dark>.05)glow(x,y,8,'#fcfa73');oval(g,x,y,c*2+1,c*2+1,'#ffffb1');g.globalAlpha=1;
  }
}
function draw(){
  if(!s||!yard.naturalWidth)return;
  resize();g.drawImage(yard,0,0,1600,900);
  landscape();
  const drawables=plots.map((a,i)=>[a[1],()=>drawPlot(i)]);
  if(target)oval(g,target.x,target.y,15,6,'#fff5ce90');
  for(const [i,h] of hens.entries()){
    drawables.push([h.y,()=>renderActor('hen',h,h.tx!=null?'walk':'idle',51+(h.y-460)*.08,t+i*1.7)]);
  }
  drawables.push([dog.y,()=>renderActor('dog',dog,dog.mode,94+(dog.y-502)*.087,t-dog.since)]);
  drawables.push([s.y,()=>renderActor(s.role,{x:s.x,y:s.y,dir},walking?'walk':lock>t?'work':'idle',197+(s.y-500)*.24,t)]);
  drawables.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());
  if(ball){
    const f=clamp((t-ball.start)/.78,0,1),x=ball.back?dog.x+dog.dir*54:ball.x0+(ball.x-ball.x0)*f;
    const y=ball.back?dog.y-72:ball.y0+(ball.y-ball.y0)*f-158*Math.sin(f*pi);
    oval(g,x,y,13,13,'#ad402b');oval(g,x-3,y-3,9,9,'#f4824c');oval(g,x-5,y-6,3,3,'#fff6bb');
  }
  lighting();
  if(s.eggs>0&&!zen){
    let y=314+Math.sin(t*2)*3;
    oval(g,1418,y,29,29,'#76592f60');oval(g,1418,y-3,28,28,'#fff9df');
    shape(g,[[1409,y+21],[1427,y+21],[1418,y+34]],'#fff9df');
    Produce.draw(g,'egg',3,1418,y+14,37,37);
  }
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
  if(x>1310&&y<454&&y>206)return ['coop'];
  if(x<375&&y<459&&y>160)return ['home'];
  if(y<408&&x>722&&x<1020)return ['market'];
  if(hens.some(h=>Math.abs(h.x-x)<52&&Math.abs(h.y-y-26)<48))return ['coop'];
  if(Math.abs(x-dog.x)<77&&Math.abs(y-dog.y+44)<63)return ['dog'];
  let i=plots.findIndex(([px,py])=>Math.abs(x-px)<(py<600?80:93)&&y>py-96&&y<=py+61);
  if(i>=0)return ['plot',i];
  return ['walk'];
}
window.Scene={shift,quiet(v){zen=v},ready,point,fit,magnify,pan,get zoom(){return zoom},setState,draw,update,pick,go,stop,work,pat,call,fetchBall,text,splash,plots};
})();