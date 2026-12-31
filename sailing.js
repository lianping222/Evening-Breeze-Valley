// 白帆出海。靠岸盖航印，自己撒网并把海鲜收进仓库才算一趟海捕。
(() => {
  'use strict';
  const F=window.Farm,{min,max,sin,cos,abs,PI}=Math;
  const stops=[
    {name:'燕尾礁',mark:'海燕',lane:.14,story:'礁石分成了两岔。两只海燕一前一后，钻过了石拱门。'},
    {name:'鲸背湾',mark:'鲸尾',lane:.87,story:'大鲸刚换过气，身后又冒出一小股水雾。'},
    {name:'晚灯岛',mark:'灯塔',lane:.35,story:'灯塔亮了。船头的那盏小铜灯也跟着亮了。'}
  ];
  const create=()=>({marks:0});
  function restore(raw){
    if(raw===undefined)return create();
    if(!Number.isInteger(raw?.marks)||raw.marks<0||raw.marks>stops.length)throw Error('航海纪念章不完整。');
    return {marks:raw.marks};
  }
  const count=s=>s.sailing?.marks||0;
  // 暂时去仓库腾地方或去看渔具，船仍在当前浮标。关掉面板就松缆，不写进存档。
  const tied=new WeakMap();
  const moored=s=>s?.place==='coast'&&tied.has(s);
  const leave=s=>tied.delete(s);
  const clamp=x=>min(1,max(0,x));
  function launch(i){
    if(!Number.isInteger(i)||!stops[i])throw Error('没有找到这条航线。');
    const y=stops[i-1]?.lane??.72;
    return {i,y,aim:y,v:0,way:0,speed:0,arrived:false};
  }
  // 舵只改变目标水道。帆船有惯性，错过浮标时减速等人，不会冲出航线。
  function steer(b,y){
    if(!b.arrived&&Number.isFinite(y))b.aim=clamp(y);
  }
  function sail(b,dt){
    if(b.arrived||!Number.isFinite(dt)||dt<=0)return false;
    // 低帧率时把较长的一帧切成小步，避免顺风航行时间随帧率拉长。
    if(dt>.08){
      const elapsed=min(dt,.5),parts=Math.ceil(elapsed/.06);
      for(let i=0;i<parts;i++)if(sail(b,elapsed/parts))return true;
      return false;
    }
    const q=stops[b.i];
    b.v+=((b.aim-b.y)*18-b.v*7)*dt;
    b.y=clamp(b.y+b.v*dt);
    b.speed+=(min(1,(1-b.way)*5)-b.speed)*min(1,dt*4.5);
    b.way=clamp(b.way+b.speed*dt*.235);
    if(b.way<.97||abs(b.y-q.lane)>.14)return false;
    b.arrived=true;b.way=1;b.v=b.speed=0;
    return true;
  }
  function stamp(s,b){
    if(!b.arrived||count(s)!==b.i||!stops[b.i])return false;
    const q=stops[b.i];
    s.sailing.marks++;
    F.note(s,'和'+s.dog+'乘白帆船到了'+q.name+'，盖下「'+q.mark+'」航印。'+q.story);
    return true;
  }

  const tau=2*PI;
  const ink='#412f31',flax='#ffefb6';
  function seed(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
  function fade(c,top,bottom,...colors){
    const g=c.createLinearGradient(0,top,0,bottom);
    colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));
    return g;
  }
  function dot(c,x,y,w,h,color){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
  }
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  const paths=new Map();
  function pen(c,d,fill,stroke,width=1){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const p=paths.get(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
  }
  function line(c,x,y,x1,y1,color,size=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineWidth=size;c.strokeStyle=color;c.stroke();
  }
  // 把水彩底色、积云和远山留在一张底图上，转动设备也不会重新抽取云的位置。
  function horizon(c,w,h,u){
    const r=seed(3209),Y=.435*h,X=w*.63,R=min(.071*w,.083*h);
    c.fillStyle=fade(c,0,Y,'#386e9c','#73b9cc','#ffe1ad','#ff9971');c.fillRect(0,0,w,Y+1);
    glow(c,X,Y*.88,h*.58,'#ffb75cbd');
    for(let a=0;a<30;a++){
      const x=w*r(),y=h*(.04+r()*.34),v=u*(.16+r()**2),l=94*v;
      dot(c,x,y,l,2*v,'#fff4ca66');
      const p=fade(c,y-46*v,y,'#fff9da','#ffc18f','#be828c');
      c.globalAlpha=.58;
      for(let i=0;i<30;i++){
        const k=r()*2-1,t=(1-abs(k))*(.6+r()*.9);
        dot(c,x+l*k*.83,y-v*13*t,4*v+l*.24*t,1+v*12*t,p);
      }
      c.globalAlpha=1;
      for(let i=0;i<11;i++)dot(c,x+(r()-.5)*l,y+v*8*r(),l*.6*r(),.5+v*.55,'#ffefbd95');
    }
    glow(c,X,Y*.77,R*3.6,'#ffe576df');
    dot(c,X,Y*.77,R,R,'#fffbcf');
    for(let i=0;i<55;i++){
      dot(c,w*r(),Y*(.72+r()*.29),w*r()*.072,r()*u*1.7,'#ffedc379');
    }
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(0,Y);
      for(let i=0;i<=680;i++){
        const x=i/680,a=clamp(abs(x-.63)*3.6-.3);
        const y=.1-j*.03+.021*sin(18*x+j*2)+.01*sin(55*x-j*2)+.004*sin(128*x+j)+r()*.005;
        c.lineTo(x*w,Y-h*y*a);
      }
      c.lineTo(w,Y);
      c.fillStyle=['#b88189','#906c82','#575873'][j];c.fill();
    }
    c.fillStyle=fade(c,Y,h,'#eba579','#53aab0','#2e8f9a','#246f82','#123d60');
    c.fillRect(0,Y,w,h-Y);
    for(let i=0;i<w*5;i++){
      const x=r()*w,v=r(),y=Y+(h-Y)*v;
      dot(c,x,y,(1+r()**2*26)*(v+.24)*u,.25+r()*(.3+v)*u,i%3?'#0d466226':'#fdf0ce45');
    }
    // 近处的亮色宽些，靠近地平线的波纹短而密。
    for(let i=0;i<1200;i++){
      const v=r()**2,x=X+(r()+r()-1)*(.05+v*.2)*w;
      c.globalAlpha=(1-v)*.78;
      dot(c,x,Y+v*(h-Y),u*(1+r()**2*28),.25+r()*u*(1.5+v),i%3?'#ffd483':'#fffbd4');
    }
    c.globalAlpha=1;
    for(let i=0;i<min(46000,w*h*.04);i++)dot(c,r()*w,r()*h,.4,.4,i%2?'#39285916':'#fffded31');
  }
  function island(c,x,y,d,i,t){
    c.save();c.translate(x,y);c.scale(d,d);
    dot(c,0,0,157,7,'#ffeeac9e');dot(c,0,2,144,5,'#25425573');
    if(i===0){
      pen(c,'M-146 0L-127 -15L-101 -23L-85 -65L-65 -74L-54 -90L-9 -99L12 -95L31 -107L61 -99L74 -59L88 -51L96 -20L123 -13L140 0L45 0C53 -29 16 -72 -20 -52Q-41 -41 -41 0Z','#5b4d68');
      pen(c,'M-146 0L-127 -15L-101 -23L-85 -65L-65 -74L-54 -90L-9 -99L12 -95L31 -107L40 -99L5 -77L-35 -68L-67 -13Z','#ae6f68');
      pen(c,'M-85 -65L-57 -92L-8 -102L9 -98L33 -111L59 -102L34 -94L19 -95L-43 -77Z','#6e7350');
      pen(c,'M-100 -23L-64 -42L-79 -21L-68 -24L-91 -8Z M61 -84L77 -48L68 -52L86 -17L58 -44Z','#e09263');
    }else{
      pen(c,'M-149 0L-119 -18L-71 -26L-31 -47L14 -48L67 -34L81 -27L114 -21L151 0Z','#564562');
      pen(c,'M-141 -2L-90 -28L-49 -34L-23 -49L41 -45L-5 -40L-28 -24L-77 -18Z','#c17d5d');
      pen(c,'M-96 -27Q-25 -70 96 -27L58 -22Q0 -40 -96 -27','#47593e');
      for(let j=0;j<8;j++){
        c.save();c.translate(42+j*8,-30+j);c.scale(1,.65+sin(j*2)*.22);
        pen(c,'M0 -70L-9 -39H-5L-15 -18L-9 -21L-21 3L19 4L8 -22L14 -18L5 -40L9 -36Z','#373e41');
        c.restore();
      }
      pen(c,'M-19 -45L-11 -153H15L23 -45Z','#ffdfa5',ink,2);
      pen(c,'M-13 -131H16L18 -106H-15Z M-16 -87H19L21 -63H-17Z','#cc5137');
      pen(c,'M1 -150L15 -151L24 -45L8 -46Z','#5e37576b');
      pen(c,'M-19 -151H23V-157H-19Z M-17 -179H20L3 -194Z M-13 -155V-180H16V-155Z M-4 -45V-54Q2 -61 7 -54V-45Z','#423243',ink,2);
      pen(c,'M-9 -176H11V-159H-9Z','#fffabe');
      glow(c,0,-166,34+9*sin(t*2),'#ffcd65df');
      pen(c,'M-71 -29V-59H-38V-30Z','#e0a875',ink,2);
      pen(c,'M-81 -56L-61 -78L-46 -75L-31 -56Z','#9f3e37',ink,2);
      dot(c,-60,-45,5,6,'#ffef98');
    }
    for(let j=0;j<20;j++){
      const x=90*sin(j*2)+cos(t+j)*6;
      line(c,x,j*1.85,x+42-j,j*1.85,j%3?'#60466269':'#ffebb17a',1+j*.07);
    }
    c.restore();
  }
  function whales(c,x,y,d,t){
    // 鳍叶扭动，鼓起的背脊在同一条水线下起伏。水雾由成束小水滴沿抛物线散开。
    c.save();c.translate(x,y);c.scale(d,d);
    for(let a=0;a<2;a++){
      const k=t+a*1.8,bob=8+sin(k*1.55)*10;
      c.save();c.translate(a?-93:24,a?45:0);c.scale(a?.51:1,a?.51:1);
      dot(c,0,3,122,9,'#1442626e');
      c.save();c.beginPath();c.rect(-200,-200,400,200);c.clip();
      c.translate(0,bob);
      c.save();c.translate(86,-5);c.rotate(sin(k*1.55)*.35);
      pen(c,'M-20 -6Q30 -15 36 -42Q19 -33 3 -64Q39 -58 46 -48Q64 -61 88 -57Q75 -38 50 -37L32 5Z','#214468','#234056',1.6);
      c.restore();
      pen(c,'M-116 -4C-128 -57 -51 -62 7 -48Q25 -49 41 -62L36 -41Q67 -20 109 -21L99 10C43 22 -51 45 -116 -4Z',
        fade(c,-58,16,'#629599','#274b6a','#153855'),'#203d5a',2.2);
      pen(c,'M-113 -18Q-99 -52 -37 -51Q-96 -46 -113 -18Z M-30 -49L17 -42L10 -46Z','#fbdda8');
      pen(c,'M-117 -11Q-73 16 -58 -9Q-55 2 -53 15L-106 16Z','#b7dfcf');
      dot(c,-70,-17,3,3,ink);dot(c,-71,-18,1.2,1.2,'#fff8ce');
      const phase=(k%4)/2.1;
      if(phase<1){
        const r=seed(135);
        for(let j=0;j<92;j++){
          const z=phase-r()*.32,vy=250+r()*101,vx=(r()-.5)*120;
          if(z<0)continue;
          const yy=-52-z*vy+z*z*315;
          if(yy<-44)dot(c,-39+vx*z,yy,1+r()*2,1+r()*3,'#fffadca1');
        }
      }
      c.restore();
      for(let j=0;j<10;j++)dot(c,cos(k+j)*99,j*1.3,14,1+j*.1,'#fffdd798');
      c.restore();
    }
    c.restore();
  }
  function vessel(c,s,x,y,d,t,b){
    const roll=.035*sin(2.27*t)+.018*cos(3.3*t)+b.v*.048;
    c.save();c.translate(x,y);c.scale(d,d);
    dot(c,0,0,102,10,'#16435681');
    for(let j=0;j<26;j++){
      const xx=sin(j*.83+t*2)*(4+j*.37),v=j*3;
      line(c,xx-73+j*2,v,xx+64-j*2,v,j<9?'#6f393774':'#ffc17c47',1.9);
    }
    c.save();c.rotate(roll);
    pen(c,'M-101 -33Q-21 -12 105 -39L69 -1L-82 -2Z','#623324',ink,2);
    pen(c,'M-7 -20L-3 -193H1L1 -23Z','#885335',ink,1.5);
    pen(c,'M-93 -34L-2 -187L98 -36M-67 -33L-53 -71M81 -36L57 -65',null,'#53352f',1.2);
    // 帆脚系在横桁上，帆腹随风鼓起，帆顶仍留在桅杆旁。
    c.save();c.translate(-6,-70);c.scale(1+.018*sin(t*3),1);c.translate(6,70);
    pen(c,'M-7 -181Q-83 -116 -80 -71L-8 -65Q-14 -117 -7 -181Z',
      fade(c,-165,-69,'#fffde3','#fff5c8','#f4bd73'),'#854d37',1.8);
    pen(c,'M-78 -88Q-53 -80 -9 -83L-9 -76Q-42 -74 -80 -82Z M-49 -138Q-34 -133 -9 -132L-9 -126Q-34 -125 -54 -133Z','#ca5440');
    pen(c,'M-15 -169Q-39 -124 -34 -75 M-28 -154Q-55 -112 -53 -84',null,'#a865484f',1.2);
    pen(c,'M-4 -64L-86 -71',null,'#664334',3);
    pen(c,'M5 -172Q69 -110 79 -72Q47 -77 6 -62Q32 -109 5 -172Z','#eb8a58','#914337',1.6);
    pen(c,'M12 -156Q61 -105 72 -79Q48 -85 18 -74Q34 -107 12 -156Z','#ffdc93');
    c.restore();
    c.save();c.translate(-2,-190);c.rotate(.12*sin(t*4));
    pen(c,'M0 0Q15 7 41 6L30 12L37 18Q12 14 0 15Z','#d84d36','#913932');
    c.restore();
    dot(c,-2,-194,3.5,3.5,'#f7c567');
    pen(c,'M-63 -36H-27V-23H-63Z','#79442e');
    window.Actors?.sit(c,s.role,-48,-34,51,1);
    window.Actors?.draw(c,'dog',44,-22,42,'idle',1,t);
    pen(c,'M-105 -36Q-8 -13 106 -40L81 -3Q-2 8 -89 -3Z',fade(c,-38,2,'#f5b353','#b45231','#672e29'),ink,2);
    pen(c,'M-104 -32Q-8 -10 104 -36L100 -30Q-5 -5 -101 -25Z','#fff0b0');
    pen(c,'M-95 -17Q-10 1 89 -17 M-91 -9Q-7 6 85 -11',null,'#5d2c2d',1.3);
    for(let i=-2;i<3;i++)dot(c,i*25,-11-i*i*.79,2.4,2.4,'#efbd60');
    pen(c,'M78 -33V-54H91V-37 M81 -53V-47H88V-53','#74412f',ink,2);
    c.fillStyle='#fff3ac';c.fillRect(80,-50,9,11);glow(c,84,-43,23,'#ffb537ec');
    c.restore();
    for(let j=0;j<46;j++){
      const z=(t*.7+j*.173)%1,k=sin(j)*cos(j*2);
      dot(c,83-z*(181+140*b.speed),6+k*z*19-z*12*sin(z*PI)*b.speed,
        1+z*11,1.3+abs(k)*1.5,'#eef9df97');
    }
    c.restore();
  }
  function castNet(c,x,y,d,w,h,a,net){
    const r=min(w*.175,h*.225),sx=x+80*d,sy=y-32*d;
    const reach=1-(1-net.throw)**2,haul=net.lift;
    const spread=(.1+.9*sin(net.throw*PI/2))*(1-.78*clamp(haul*1.7));
    const lift=haul*haul*(3-2*haul),flight=reach*(1-lift);
    const X=sx+(w*.71-sx)*flight,Y=sy+(h*.657-sy)*flight;
    const jump=r*(.87*sin(PI*net.throw)+.34*sin(PI*lift));
    const cx=X+sin(a*1.5)*flight*r*.025,cy=Y-jump+cos(a*2.6)*flight*r*.018;
    const radius=r*spread,depth=.33+.18*(1-reach),rise=r*(.13+.31*(1-reach)+.54*sin(PI*lift));
    const tide=clamp((net.throw-.7)/.3)*(1-lift);
    c.save();c.lineJoin=c.lineCap='round';
    dot(c,X,Y,radius,radius*.32,'#16384955');
    if(tide){
      for(let i=0;i<3;i++){
        const p=(a*.65+i/3)%1;
        c.globalAlpha=tide*(1-p);
        c.beginPath();c.ellipse(X,Y,r*(1+p*.41),r*(.33+p*.13),0,0,tau);
        c.strokeStyle='#dcffefac';c.lineWidth=1.7;c.stroke();
      }
    }
    c.globalAlpha=1;
    // 绳头跟着船艏起伏，收拢时先提网心，再把网坠和渔获往船边带。
    c.beginPath();c.moveTo(sx,sy);
    c.quadraticCurveTo((sx+cx)/2,(sy+cy-rise)/2+flight*r*.26,cx,cy-rise);
    c.strokeStyle='#69402c';c.lineWidth=3;c.stroke();c.strokeStyle=flax;c.lineWidth=1.5;c.stroke();
    const rings=5,knots=16;
    function point(j,i){
      const k=j/rings,b=(i+j*.5)*tau/knots;
      return [cx+cos(b)*radius*k,cy-rise*(1-k)+sin(b)*depth*radius*k];
    }
    c.beginPath();
    for(let i=0;i<knots;i++)c.lineTo(...point(rings,i));
    c.closePath();c.fillStyle='#42777569';c.fill();c.strokeStyle='#704023';c.lineWidth=3;c.stroke();
    c.strokeStyle='#ffce85';c.lineWidth=1.6;c.stroke();
    if(haul>0&&net.pack){
      const goods=Object.keys(net.pack).filter(k=>net.pack[k]);
      goods.forEach((k,i)=>Produce.draw(c,k,3,cx+radius*.64*(i-(goods.length-1)/2),cy-rise*(i%2?.55:.23),r*.4,r*.35,true));
    }
    c.beginPath();
    for(let i=0;i<knots;i++)for(let j=1;j<=rings;j++){
      c.moveTo(...point(j-1,i));c.lineTo(...point(j,i));c.lineTo(...point(j-1,i+1));
    }
    c.strokeStyle=haul?'#ffebaf75':'#ffebafae';c.lineWidth=min(1.4,max(.45,radius*.015));c.stroke();
    for(let i=0;i<knots;i++){
      const [x,y]=point(rings,i);
      dot(c,x,y,2.8,2.4,'#71432e');dot(c,x,y-.6,1.8,1.5,'#ffdb8a');
      const p=net.splash;
      if(p>0&&p<1)dot(c,x+(x-cx)*.25*p,y-r*(.36+.12*sin(i))*(p-p*p),1.7,2.4,'#f6fae6');
    }
    dot(c,cx,cy-rise,4.4,4.4,'#c45129');dot(c,cx,cy-rise-2,3.3,1.3,'#fff3bb');
    c.restore();
  }
  function open(s,{show,save,worldClock}){
    const control=(id,label)=>'<button data-sail="'+id+'">'+label+'</button>';
    const body='<div class="sail-window"><canvas aria-label="白帆船和金毛，远处是落日下的海岸"></canvas>'+
      '<div class="sail-head"><span></span><b></b><i></i><small></small></div>'+
      '<button data-sail="buoy"><svg viewBox="0 0 62 75" aria-hidden="true"><path d="M31 57V7" stroke="#613d2f" stroke-width="3"/>'+
      '<path fill="#de4937" d="M31 8Q47 6 58 16Q40 14 31 26Z" stroke="#973e35"/>'+
      '<path d="M18 61L24 39H38L44 61Q30 67 18 61" fill="#d34b2c" stroke="#803d35" stroke-width="2"/>'+
      '<path d="M22 47H40L41 52H21" fill="#fff8cd"/><circle cx="31" cy="6" r="3" fill="#ffdd89"/></svg></button>'+
      '<div class="sail-tools">'+control('quiet','看风景')+'</div>'+
      '<div class="sail-foot"><div aria-live="polite"></div><div class="sail-actions">'+
      control('cast','<canvas data-item="castNet" aria-hidden="true"></canvas>撒网')+control('haul','收网')+
      '<button data-act="warehouse">去仓库</button><button data-act="seaGear">渔具</button>'+
      '<button data-act="toMarket" data-id="sell">去赶集</button>'+
      control('next','继续扬帆')+'</div></div>'+
      control('resume','<span>返回航线</span>')+'</div>';
    show('sailing','白帆出海',body,'sail-page');
    const panel=document.querySelector('#panel'),root=panel.querySelector('.sail-window');
    const $=q=>root.querySelector(q),button=id=>$('[data-sail="'+id+'"]');
    const canvas=$('canvas'),paper=document.createElement('canvas'),c=canvas.getContext('2d');
    const sign=$('.sail-head'),buoy=button('buoy'),foot=$('.sail-foot div'),next=button('next');
    const cast=button('cast'),haul=button('haul'),store=$('[data-act="warehouse"]'),gear=$('[data-act="seaGear"]');
    const market=$('[data-act="toMarket"]');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const held=moored(s)?tied.get(s):null;
    leave(s);
    let b=held?.b||launch(count(s)%stops.length),t=0,quiet=false,frame=0,last=0,drawn=0,w,h,u,span,top;
    let day=held?.day??s.day,pending=held?.pending||false,phase='',since=0,warning='';
    function newDay(){
      if(day===s.day)return false;
      day=s.day;warning=pending?'新的一天到了。刚才那网没扣次数，可以重新撒网。':'';
      pending=false;phase='';return true;
    }
    const at=y=>top+y*span;
    function fit(){
      if(w===root.clientWidth&&h===root.clientHeight)return;
      w=root.clientWidth;h=root.clientHeight;
      if(!w||!h)return;
      const scale=min(2,devicePixelRatio||1,2100/max(w,h));
      canvas.width=paper.width=Math.round(w*scale);canvas.height=paper.height=Math.round(h*scale);
      u=min(w/690,h/565);
      top=.56*h;span=.22*h;
      const ctx=paper.getContext('2d');
      ctx.scale(scale,scale);horizon(ctx,w,h,u);
      c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
      paint();
    }
    function paint(){
      if(!w||!h)return;
      const q=stops[b.i],a=reduce.matches?0:t;
      c.drawImage(paper,0,0,w,h);
      const x=w*(.385-.16*(b.i?sin(PI*b.way):1-b.way)),y=at(b.y),bx=w*(.84-.19*b.way),by=at(q.lane);
      const current=b.i+b.way;
      for(let i=0;i<120;i++){
        const k=(i*.731)%1,X=(i*.618-current*(.23+.75*k)+6)%1*w;
        const Y=h*(.44+.57*k)+u*1.9*sin(a*1.5+i);
        line(c,X,Y,X+u*(4+32*k),Y+.7*sin(a*1.9+i),'#d5ffe86a',u*(.75+1.9*k));
      }
      for(let i=0;i<74;i++){
        const v=(i*.27)%1,X=w*(.63+.21*v*sin(i*11+a*.34)),Y=h*(.44+v*.46);
        c.globalAlpha=(.5+.47*sin(a*2.5+i*5))*(1-v);
        dot(c,X,Y,u*(6+5*cos(i*1.5)),u*1.4,'#ffffdb');
      }
      c.globalAlpha=1;
      const scene=(i,k)=>{
        const X=w*(.71+k*.93);
        if(i===1)whales(c,X,h*.48,u*(.77+.14*cos(k*2)),a);
        else island(c,X,h*.45,u*(.91+.15*cos(k*3)),i,a);
      };
      if(b.i>0)scene(b.i-1,-b.way*1.19);
      scene(b.i,(1-b.way)*.52);
      for(let i=0;i<8;i++){
        const v=(i*.263+.012*a)%1,X=v*w,Y=h*(.14+.17*abs(sin(i*4.1)))+4*sin(a+i);
        const bend=(4+7*sin(a*2.5+i))*u;
        c.beginPath();c.moveTo(X-14*u,Y-bend);c.quadraticCurveTo(X-6*u,Y-bend,X,Y);
        c.quadraticCurveTo(X+5*u,Y-bend,X+14*u,Y-bend);c.strokeStyle='#543c46';c.lineWidth=u*2;c.stroke();
      }
      const wave=u*(3.1*sin(2.27*a)+1.1*sin(a*3.3));
      if(!b.arrived&&!quiet){
        buoy.style.left=bx+'px';buoy.style.top=by+'px';
        const aligned=abs(b.aim-q.lane)<=.14;
        c.beginPath();c.ellipse(bx,by,42+u*10,7+u*3,0,0,tau);
        c.lineWidth=2;c.strokeStyle=aligned?'#bbffd7':flax;c.stroke();
        glow(c,bx,by-20,44,aligned?'#7bffc678':'#ffd68287');
        c.setLineDash([u*4,u*8]);
        line(c,x,y,bx,by,aligned?'#b6ffdf':'#fff3ba',max(2,2*u));
        c.setLineDash([]);
        const yy=at(b.aim);
        if(abs(yy-y)>7)dot(c,x,yy,12,4,'#fff1a2');
      }
      const scale=u*(.91+.23*b.y);
      vessel(c,s,x,y+wave,scale,a,b);
      if(!quiet&&(pending||phase==='lift'&&!reduce.matches)){
        const age=t-since;
        castNet(c,x,y+wave,scale,w,h,a,{
          throw:phase==='throw'&&!reduce.matches?clamp(age/.76):1,lift:phase==='lift'?clamp(age/.85):0,
          splash:phase==='throw'&&!reduce.matches?clamp((age-.63)/.32):0,pack:b.catchPack
        });
      }
      sign.style.setProperty('--sailed',100*b.way+'%');
    }
    function display(){
      const q=stops[b.i];
      sign.querySelector('span').textContent='白帆出海　·　航印 '+count(s)+' / 3';
      sign.querySelector('b').textContent=(b.arrived?'抵达':'驶向')+q.name;
      const left=Coast.left(s),size=Coast.size(s);
      sign.querySelector('small').textContent='剩 '+left+' 趟 · 一网 '+size+' 份';
      buoy.hidden=b.arrived;
      buoy.setAttribute('aria-label','驶向'+q.name+'的红色浮标');
      next.hidden=!b.arrived;
      next.disabled=!!phase;
      next.textContent=b.i===stops.length-1?'再航行一次':'继续扬帆';
      cast.hidden=!b.arrived||pending||b.fished||!left;
      haul.hidden=!pending&&phase!=='lift';haul.disabled=!!phase;
      haul.textContent=phase==='throw'?'撒网中…':phase==='lift'?'收网中…':'收网';
      store.hidden=!(pending&&warning&&Warehouse.free(s)<size);
      gear.hidden=!b.arrived||pending||!!phase||b.fished;
      market.hidden=!b.fished||!!phase;
      root.classList.toggle('at-stop',b.arrived);
      if(b.arrived){
        const goods=b.catchPack&&Object.entries(b.catchPack).filter(([,n])=>n).map(([id,n])=>F.data[id].name+' × '+n).join('、');
        foot.textContent=warning||(goods?'已入库 · '+goods:pending?'收网成功才算一趟。':
          !left?'今天的海捕次数用完了，仍可继续航行。':'「'+q.mark+'」'+q.story);
      }else{
        foot.textContent=abs(q.lane-b.aim)<=.14?'对准了，顺风前进…':'点红旗或水面掌舵，让船与浮标平齐';
      }
    }
    function step(now){
      frame=0;
      if(!root.isConnected||document.hidden)return;
      const changed=newDay();
      if(changed){display();drawn=0}
      if((!reduce.matches||!b.arrived&&!quiet||!drawn||phase)&&now-drawn>=32){
        const dt=last?min((now-last)/1000,.5):0;
        last=drawn=now;t+=dt;
        if(!quiet&&sail(b,dt)){
          if(stamp(s,b))save();
          window.Nature?.play('bell');display();
          if(document.activeElement===buoy||document.activeElement===document.body)(cast.hidden?next:cast).focus({preventScroll:true});
        }
        if(phase&&t-since>=(reduce.matches?.32:phase==='throw'?.95:.85)){
          phase='';display();
          if(!quiet)(pending?haul:next).focus({preventScroll:true});
        }
        paint();
      }
      frame=requestAnimationFrame(step);
    }
    function start(){
      cancelAnimationFrame(frame);last=drawn=0;
      if(!document.hidden&&root.isConnected)frame=requestAnimationFrame(step);
    }
    function rest(on){
      quiet=on;root.classList.toggle('sail-quiet',quiet);
      button('resume').hidden=!on;
      panel.querySelector('.close').hidden=on;
      button(on?'resume':'quiet').focus({preventScroll:true});start();
    }
    function rudder(y){
      if(b.arrived||quiet)return;
      const old=abs(b.aim-stops[b.i].lane)<=.14;
      steer(b,y);
      if(old!==(abs(b.aim-stops[b.i].lane)<=.14))display();
    }
    function touch(e){
      if(!e.isPrimary||!e.buttons&&e.type==='pointermove')return;
      rudder((e.clientY-canvas.getBoundingClientRect().top-top)/span);
    }
    function key(e){
      if(quiet&&e.key==='Escape'){e.preventDefault();e.stopPropagation();rest(false);return}
      if(quiet||b.arrived)return;
      if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(e.code)){
        e.preventDefault();rudder(b.aim+(['ArrowUp','KeyW'].includes(e.code)?-.16:.16));
      }
    }
    function click(e){
      const action=e.target.closest('button');
      if(!root.isConnected||!action||action.disabled||action.hidden)return;
      if(quiet&&action!==button('resume'))return;
      if(action===store||action===gear){
        if(b.arrived)tied.set(s,{b,day,pending});
        return;
      }
      switch(action.dataset.sail){
        case 'cast':
          if(!b.arrived||pending||b.fished||phase)return;
          worldClock?.();newDay();
          if(!Coast.left(s)){display();return}
          pending=true;phase='throw';since=t;warning='';
          window.Nature?.play('water');display();paint();start();
          break;
        case 'haul':{
          if(!b.arrived||!pending||b.fished||phase)return;
          worldClock?.();
          if(newDay()){display();paint();return}
          const result=Coast.land(s,b,day);
          if(result.ok){
            save();pending=false;b.catchPack=result.pack;warning='';
            phase='lift';since=t;
            window.Nature?.play('harvest');
          }else if(result.reason==='full'){
            warning='这一网要 '+Coast.size(s)+' 个空位，仓库还空 '+Warehouse.free(s)+' 个。先去腾位置，回来再收。';
          }else{
            pending=false;
            warning=result.reason==='day'?'已经过了午夜，请重新撒网。':result.reason==='limit'?'今天的海捕次数用完了。':'这网没收上来，可以继续航行。';
          }
          display();paint();start();
          if(!store.hidden)store.focus({preventScroll:true});
          else if(!phase)next.focus({preventScroll:true});
          break;
        }
        case 'next':
          if(!b.arrived||phase)return;
          pending=false;warning='';
          b=launch((b.i+1)%stops.length);display();start();window.Nature?.play('water');
          buoy.focus({preventScroll:true});break;
        case 'buoy':rudder(stops[b.i].lane);break;
        case 'quiet':rest(true);break;
        case 'resume':rest(false);break;
      }
    }
    const resize=new ResizeObserver(fit);
    const cleanup=new MutationObserver(()=>{
      if(root.isConnected)return;
      cancelAnimationFrame(frame);resize.disconnect();cleanup.disconnect();
      panel.removeEventListener('keydown',key);
      document.removeEventListener('visibilitychange',start);reduce.removeEventListener('change',start);
      paper.width=canvas.width=1;
    });
    canvas.addEventListener('pointerdown',touch);canvas.addEventListener('pointermove',touch);
    root.addEventListener('click',click);panel.addEventListener('keydown',key);
    document.addEventListener('visibilitychange',start);reduce.addEventListener('change',start);
    button('resume').hidden=true;
    newDay();display();fit();resize.observe(root);cleanup.observe(panel,{childList:true});start();
  }
  window.Sailing={create,restore,open,count,moored,leave,total:stops.length,launch,steer,sail,stamp,stops};
})();
