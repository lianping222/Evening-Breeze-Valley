// 码头上的旧星图。星的位置取自谷里的日常，随时可以翻回别的季节。
(() => {
  'use strict';
  const F=window.Farm;
  const seasons=['夏','秋','冬','春'];
  // 每一幅按一笔画的顺序点星。虚线、补笔和回环都交给画面，不用重复点同一颗星。
  const charts=[
    {id:'boat',name:'纸船',points:[[4,28],[26,51],[74,51],[96,28],[68,28],[50,3],[32,28]],joins:[[6,0],[6,4]],
      ink:'M50 3L50 28M26 51L50 28L74 51M7 54Q20 57 31 54M65 55Q82 58 94 54',
      story:s=>'纸船靠岸了。'+s.dog+'只顾凑过去闻，鼻尖把它又推远了一点。'},
    {id:'fish',name:'银鳞',points:[[6,27],[30,9],[58,14],[92,45],[92,8],[58,39],[29,46]],joins:[[6,0]],
      ink:'M31 10Q45 27 29 45M33 9L48 1L57 14M37 44L53 52L54 41M41 25Q48 21 56 24L45 32M17 23a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0',
      story:()=>'老乔说，夏天的鱼也看星星。难怪那一晚，谁的浮漂都没动。'},
    {id:'kite',name:'长尾风筝',points:[[7,17],[37,2],[54,26],[20,47],[44,52],[69,39],[92,46]],joins:[[3,0],[3,1],[0,2]],
      ink:'M40 51L38 45L49 54L52 48L39 54M70 39L64 33L77 44L77 35L66 44',
      story:()=>'风筝挂在树梢上，谁也够不着。入秋第一阵大风，把它还了回来。'},
    {id:'home',name:'窗灯',points:[[12,26],[48,2],[84,26],[84,53],[15,53]],joins:[[4,0],[0,2]],
      ink:'M51 53V33H67V53M24 33H39V46H24Z M24 40H39M31 33V46M63 12V4H74V19M43 17a5 5 0 1 0 10 0a5 5 0 1 0-10 0M48 12V22',
      story:s=>'隔着一湖水，还是一眼就认出了家。那盏灯下有个窝，刚好够'+s.dog+'翻身。'},
    {id:'fox',name:'雪狐',points:[[10,2],[36,16],[64,16],[90,2],[82,36],[50,55],[18,36]],joins:[[6,0]],
      ink:'M17 8L23 29L30 17M83 8L77 29L70 17M18 36Q39 31 50 53Q61 31 82 36M28 29L35 32M65 32L72 29M44 48H56L50 54Z',
      story:()=>'雪地里两行小脚印，绕了好大一圈，停在我们堆的雪人跟前。'},
    {id:'bell',name:'铜铃',points:[[13,43],[26,27],[32,9],[50,2],[68,9],[74,27],[87,43],[50,54]],joins:[[7,0],[6,0]],
      ink:'M25 31Q50 26 75 31M39 44Q50 62 61 44M16 16L10 11M15 24H4M84 16L90 11M85 24H96',
      story:()=>'草甸落满了雪。还没看见牛群，就听见铃铛一声一声地近了。'},
    {id:'bird',name:'归燕',points:[[4,22],[27,17],[68,2],[55,22],[96,16],[74,29],[86,49],[52,35],[25,54],[31,31]],joins:[[9,0]],
      ink:'M27 17Q39 24 55 22M31 31Q40 26 52 35M22 21a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
      story:()=>'去年的泥窝空了一个冬天。今天屋檐下，又多了两截新草茎。'},
    {id:'sprout',name:'发芽',points:[[8,12],[35,17],[50,36],[67,10],[92,3],[80,26],[50,54],[20,34]],joins:[[5,2],[2,6],[7,2],[7,0]],
      ink:'M8 12Q29 29 50 36Q75 23 92 3M22 54Q50 46 78 54',
      story:s=>s.dog+'的爪印里冒出两片小叶子。明天来浇水，记得带个小木牌。'}
  ];
  const chartById=id=>charts.find(q=>q.id===id);
  function restore(raw){
    const marks={};
    if(raw!==undefined&&(!raw?.marks||typeof raw.marks!=='object'||Array.isArray(raw.marks)||
      raw.page!==''&&!chartById(raw.page)))throw Error('没有找到这页星图。');
    for(const {id,points} of charts){
      const n=raw===undefined?0:raw.marks[id];
      if(!Number.isInteger(n)||n<0||n>points.length)throw Error('这页星图不完整。');
      marks[id]=n;
    }
    return {marks,page:raw?.page||''};
  }
  const progress=(s,id)=>chartById(id)?s.stars?.marks[id]||0:0;
  const count=s=>charts.filter(q=>progress(s,q.id)===q.points.length).length;
  function trace(s,id,i){
    const q=chartById(id);
    if(!q||i!==progress(s,id)||i>=q.points.length)return false;
    s.stars.page=id;
    s.stars.marks[id]++;
    if(i===q.points.length-1)F.note(s,'在星镜湖连起「'+q.name+'」。'+q.story(s));
    return true;
  }
  function firstPage(s){
    const q=chartById(s.stars.page);
    if(q&&progress(s,q.id)<q.points.length)return charts.indexOf(q);
    const start=F.season(s.day)*2;
    for(let i=0;i<charts.length;i++){
      const k=(start+i)%charts.length,next=charts[k];
      if(progress(s,next.id)<next.points.length)return k;
    }
    return q?charts.indexOf(q):start;
  }

  // 固定种子，旋转屏幕后山脊和窗灯仍在原处。静态画面单独缓存。
  function random(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  const pi=Math.PI,tau=pi*2;
  const {sin,cos,min,max,abs}=Math;
  const clamp=x=>min(1,max(0,x));
  const mix=(a,b,v)=>a+(b-a)*v;
  const palette=[
    ['#0a153a','#164078','#367da0','#b397a5','#ffd489','#432852','#75fbd7'],
    ['#19163f','#4c4279','#a76b8a','#ffae82','#ffe19e','#703655','#ffba83'],
    ['#0a193b','#174970','#4779a1','#a5bade','#fde2ce','#343676','#7cffbf'],
    ['#131744','#433e81','#927fbb','#f4a6af','#ffe6bb','#522866','#fcabd0']
  ];
  function fade(c,y,h,stops){
    const g=c.createLinearGradient(0,y,0,h);
    stops.forEach(([i,color])=>g.addColorStop(i,color));
    return g;
  }
  function line(c,pts,color,width=1){
    c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function poly(c,pts,color){
    c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function dot(c,x,y,r,color,ry=r){
    c.beginPath();c.ellipse(x,y,r,ry,0,0,tau);c.fillStyle=color;c.fill();
  }
  function halo(c,x,y,r,color,sy=1){
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.save();c.translate(x,y);c.scale(1,sy);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  function flare(c,x,y,r,color){
    poly(c,[[x,y-r],[x+r*.15,y-r*.17],[x+r*.76,y],[x+r*.15,y+r*.17],
      [x,y+r],[x-r*.15,y+r*.17],[x-r*.76,y],[x-r*.15,y-r*.17]],color);
  }
  // 多层平滑噪声为银河留出暗尘、云气与细微的纸纹。
  function nebula(c,w,h,r,season){
    const cloud=document.createElement('canvas'),ctx=cloud.getContext('2d');
    const cw=cloud.width=min(800,Math.ceil(w)),ch=cloud.height=min(600,Math.ceil(h));
    const noise=Array.from({length:65536},r),a=ctx.createImageData(cw,ch);
    const at=(x,y)=>noise[(x&255)+(y&255)*256];
    function n(x,y){
      const i=Math.floor(x),j=Math.floor(y);
      x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
      return mix(mix(at(i,j),at(i+1,j),x),mix(at(i,j+1),at(i+1,j+1),x),y);
    }
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
      const u=x/cw,v=y/ch,i=4*(x+y*cw),X=u*7,Y=v*6;
      let d=0;
      for(let k=1;k<=32;k*=2)d+=(n(X*k,Y*k)-.5)/k**.77;
      const axis=Math.abs(u-.12-.52*v+d*.15),dust=clamp(1-axis*3.6);
      const f=clamp(dust*(.33+d*1.2)+d*.21),mist=clamp((v-.48)*2)*clamp(d+.3);
      a.data[i]=165+d*108;a.data[i+1]=season===2?230:168-d*112;a.data[i+2]=249;
      a.data[i+3]=max(0,135*f*dust+mist*75+(r()-.5)*17);
    }
    ctx.putImageData(a,0,0);
    c.save();c.globalCompositeOperation='screen';c.drawImage(cloud,0,0,w,h);c.restore();
    cloud.width=cloud.height=1;
  }
  function nightSky(c,w,h,u,r,season,lights){
    const p=palette[season];
    c.fillStyle=fade(c,0,h,[[0,p[0]],[.52,p[1]],[.76,p[2]],[.93,p[3]],[1,p[4]]]);c.fillRect(0,0,w,h);
    halo(c,w*.62,h,w*.48,'#ffac7d8f',h/w*.62);
    nebula(c,w,h,r,season);
    if(season===2){
      for(let i=0;i<w;i+=1.5){
        const x=i/w,y=h*(.55+.12*sin(x*6)+.045*sin(x*12+2));
        c.fillStyle=fade(c,y-h*(.25+r()*.12),y+12,[[0,'#a7e4ff00'],[.79,'#4bffd533'],[.94,'#baffd839'],[1,'#7bffff00']]);
        c.fillRect(i,0,1.7,y+12);
      }
    }
    // 一条由大量暗星组成的薄纱，亮星再单独处理闪烁。
    for(let i=0;i<min(12500,w*h*.018+1800);i++){
      const v=r(),x=w*(i%3?r():(.12+.52*v+(r()+r()+r()-1.5)*.17));
      c.globalAlpha=(.05+r()**4*.68)*(1-.7*v);
      c.fillStyle=i%4?'#f3fcff':'#ffddab';c.fillRect(x,v*h,.3+r()*u,.3+r()*u);
    }
    c.globalAlpha=1;
    for(let i=0;i<w*h*.00019+41;i++){
      const x=w*r(),y=h*r()*.82,d=(.55+r()**3*1.25)*u;
      const color=i%4?'#f0fcff':'#ffe1ac';
      if(d>1.2*u)halo(c,x,y,d*5,color+'55');
      dot(c,x,y,d*.77,color);
      if(i%4===0)flare(c,x,y,d*3,color+'cf');
      if(i%2)lights.push([x,y,d,r()*7]);
    }
    const x=w*.823,y=h*(w<h*1.3?.213:.32),size=min(32*u,w*.046);
    halo(c,x,y,size*5,'#b2edff35');halo(c,x,y,size*2.5,'#fff2c04d');
    c.save();c.translate(x,y);c.rotate(2.49);
    c.beginPath();c.arc(0,0,size,-pi*.5,pi*.5);
    const edge=Math.atan2(1,.55);
    c.arc(-size*.55,0,size*Math.hypot(1,.55),edge,-edge,true);
    c.fillStyle='#ffefc0';c.fill();c.restore();
    for(let i=0;i<90;i++){
      const x=r()*w,y=h*(.71+r()*.22),a=r()*w*.13;
      dot(c,x,y,a,'#ffd8d014',.8+r()*h*.005);
    }
  }
  function pine(c,x,y,h,r,color,snow=false){
    const side=d=>{
      const shape=[[x,y-h]];
      for(let i=1;i<=8;i++){
        const a=i*h/8;
        shape.push([x+d*a*(.11+.09*r()),y-h+a*.94],[x+d*a*.077,y-h+a*.88]);
      }
      return shape;
    };
    const left=side(-1),right=side(1);
    poly(c,[...left,...right.slice().reverse()],color);
    c.fillStyle=color;c.fillRect(x-h*.018,y-.28*h,h*.036,h*.35);
    if(snow)for(let i=1;i<left.length;i+=2){
      for(const a of [left,right])line(c,[a[i-1],a[i]],'#addbf16b',h*.014);
    }
  }
  function hills(c,w,h,u,r,season,cabins){
    const winter=season===2;
    const tones=[['#62547e','#36436e','#263962','#172f51','#102645'],
      ['#924e68','#653f69','#45335c','#30274f','#192343'],
      ['#7076a3','#4d6290','#2c4672','#183257','#0e284e'],
      ['#98658c','#615481','#49396d','#302e5d','#182347']][season];
    for(let j=0;j<5;j++){
      const shape=[],step=max(.9,w/1180);
      for(let i=-3;i<=w+step;i+=step){
        const x=i/w,t=abs(x-.59);
        const peak=(t*1.7)**.8*(.16-.022*j);
        const wave=.043*sin(14*x+2*j)+.024*sin(31*x-j)+.015*cos(59*x+j)+.008*sin(127*x)+.003*sin(246*x);
        const y=h*(.835+.036*j-peak-wave*(1-j*.19)-.008*r());
        shape.push([i,y]);
      }
      const fill=fade(c,.6*h,h,[[0,tones[j]],[1,tones[j+1]||'#0a1931']]);
      poly(c,[...shape,[w,h+2],[0,h+2]],fill);
      if(j<2)for(let i=1;i<shape.length-25;i+=Math.floor(1+r()*3)){
        const [x,y]=shape[i],a=shape[i+1];
        if(y>h*(winter?.82:.74)||a[1]<y)continue;
        const down=winter?.047:.033;
        poly(c,[shape[i-1],a,[x+h*.012,y+h*down*r()]],winter?'#d5eeff5a':'#ffd6b43e');
      }
      if(j>1)for(let i=1;i<shape.length;i+=Math.floor(1+r()*3)){
        const [x,y]=shape[i];
        pine(c,x,y+3,h*(.006+.009*(j-1)*r())+2,r,tones[j]);
      }
      if(j<4)halo(c,w*.58,h*(.85+j*.031),w*.45,'#ffcfa45d',h/w*.13);
    }
    // 对岸有几户亮着灯的人家。小屋的位置同时作为水中倒影的起点。
    for(let i=0;i<10;i++){
      const x=w*(.38+r()*.45),y=h-2-h*r()*.015,d=u*(.4+r()*.5);
      c.fillStyle='#142137';c.fillRect(x-9*d,y-10*d,18*d,11*d);
      poly(c,[[x-13*d,y-9*d],[x-4*d,y-18*d],[x+6*d,y-16*d],[x+14*d,y-9*d]],'#0b192e');
      halo(c,x,y-6*d,18*d,'#fca94d62');
      c.fillStyle='#ffd17b';c.fillRect(x-6*d,y-8*d,3*d,4*d);c.fillRect(x+d,y-8*d,4*d,4*d);
      cabins.push([x,d]);
    }
    for(const d of [-1,1]){
      const span=w*(d<0?.29:.17),end=d<0?span:w-span;
      for(let i=0;i<span;i+=2*u){
        const t=i/span;
        pine(c,end+d*i,h,h*(.02+(.06+r()*.14)*t),r,'#0b2138',winter);
      }
      dot(c,end+d*span,h-1,span*1.12,'#0a213b',h*.016);
    }
  }
  function lake(c,w,h,H,u,r,scale,season,cabins){
    const p=palette[season],depth=H-h;
    c.fillStyle=fade(c,h,H,[[0,p[3]],[.35,p[2]],[1,p[1]]]);c.fillRect(0,h,w,depth);
    c.globalAlpha=.83;
    for(let i=0;i<depth;i+=1){
      const t=i/depth,y=max(0,h-(i+r()*3)*(1.26+t*.42)),dx=(r()-.5)*(2+t*22);
      c.drawImage(c.canvas,0,y*scale,w*scale,scale,dx,h+i,w,1.2);
    }
    c.globalAlpha=1;
    c.fillStyle=fade(c,h,H,[[0,'#3b9aae13'],[.33,'#1e659d19'],[1,'#091a3dc4']]);c.fillRect(0,h,w,depth);
    line(c,[[0,h],[w,h]],'#1d384d',1.6*u);
    for(let i=0;i<w*2.6;i++){
      const x=r()*w,t=r(),y=h+t*depth;
      c.fillStyle=i%3?'#091c382e':'#91d5ef34';
      c.fillRect(x,y,(1+20*r()**2)*(1+t)*u,.4+r()*.76*u);
    }
    for(const [x,d] of cabins){
      for(let i=0;i<38;i++){
        const t=r();
        c.globalAlpha=.73*(1-t);
        c.fillStyle='#ffca78';c.fillRect(x+(r()-.5)*(1+t)*8*d,h+t*depth*.28,1+r()*7*d,u);
      }
    }
    c.globalAlpha=1;
  }
  // 前景木栈桥。靠水的一端坐着一人一犬，轮廓用远岸的暖光勾边。
  function dock(c,w,H,{x,y,d},r,season){
    c.save();c.translate(x,y);c.scale(d,d);
    for(const side of [-1,1])for(let i=0;i<3;i++){
      c.fillStyle='#0b1829';c.fillRect(side*(80+i*46)-6,5+42*i,12,42+i*12);
    }
    poly(c,[[-92,-3],[92,-3],[512,403],[-512,403]],'#091020');
    for(let i=0;i<16;i++){
      const top=i*7+i*i*1.5,bottom=top+5+i*3;
      poly(c,[[-89-top,top],[89+top,top],[91+bottom,bottom],[-91-bottom,bottom]],i%2?'#27334a':'#353852');
      for(let a=0;a<15;a++){
        const x=(r()-.5)*(151+top*1.9),y=mix(top,bottom,r());
        line(c,[[x,y],[x+8+r()*22,y]],a%2?'#d59c7252':'#11192b81',.5+r());
      }
    }
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const x=side*(80+i*46),y=4+i*42;
      c.fillStyle='#10182b';c.fillRect(x-7,y-41,14,45);
      dot(c,x,y-41,7,'#715450',2.5);
      for(let j=0;j<3;j++)line(c,[[x-7,y-33+j*3],[x+7,y-31+j*3]],'#604f50',2);
      if(i<2){
        c.strokeStyle='#1c1c2c';c.lineWidth=3;c.beginPath();c.moveTo(x,y-30);
        c.quadraticCurveTo(x+21*side,y+17,x+46*side,y+12);c.stroke();
      }
    }
    const path=(s,color,edge)=>{
      const a=new Path2D(s);c.fillStyle=color;c.fill(a);
      if(edge){c.strokeStyle=edge;c.lineWidth=1.3;c.stroke(a)}
    };
    dot(c,0,15,59,'#0a1225ba',7);
    path('M-34 14Q-33 -32 -18 -35Q1 -40 4 -16L16 9Q12 15 6 9L-2 -3L2 15Q-15 23 -34 14Z','#14203b','#9b715d');
    path('M-27 -21Q-34 -15 -39 -2L-46 10Q-42 14 -37 12L-27 1','#17213a','#bc835c');
    dot(c,-16,-44,15,'#271e35',17);
    path('M-34 -30Q-24 -62 -6 -55L0 -29Q-12 -21 -34 -30Z','#211c32');
    path('M-39 -49Q-32 -51 -29 -60Q-28 -66 -15 -66Q-3 -66 -2 -57L0 -51Q15 -49 6 -46Q-19 -42 -39 -49Z','#573733','#e4a56a');
    line(c,[[-30,-55],[-21,-53],[-4,-53]],'#b37643',3);
    path('M16 14Q10 0 21 -11L36 -11Q42 -6 41 6Q52 16 60 3Q64 1 62 9Q57 21 38 15Q24 20 16 14Z','#7d4936','#dc9753');
    dot(c,28,-16,12,'#aa7044',11);
    path('M20 -25Q11 -24 14 -7Q18 -4 22 -9M35 -25Q44 -23 43 -9Q38 -4 34 -10','#61392f');
    line(c,[[20,-8],[28,-6],[37,-8]],'#bf5a41',2);
    const x0=-60;
    halo(c,x0,6,39,'#ffa14d65',.57);
    c.strokeStyle='#e9ad68';c.lineWidth=1.2;c.beginPath();c.arc(x0,-16,5,pi,tau);c.stroke();
    c.fillStyle='#ffc36b';c.fillRect(x0-6,-13,12,17);
    c.fillStyle='#4c2e28';c.fillRect(x0-8,-16,16,4);c.fillRect(x0-8,3,16,4);
    halo(c,x0,-6,29,'#ff96259c');halo(c,x0,-6,12,'#fff27ec8');dot(c,x0,-6,2.5,'#fff9cb',6);
    for(const k of [-1,1]){
      const offset=k>0?(w-x)/d:-x/d;
      dot(c,offset,116,89,'#071732',39);
      for(let i=0;i<100;i++){
        const tx=offset-k*r()*(w/d*.15),ty=H*.151/d;
        const L=r()*97+46,a=r()*48-24;
        c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(tx+a*.42,ty-L*.8,tx+a,ty-L);
        c.quadraticCurveTo(tx+a*.5,ty-L*.73,tx+6,ty);
        c.fillStyle=i%3?'#081a30':'#102741';c.fill();
        if(i%4===0)dot(c,tx+a,ty-L,2.5,season===1?'#76404d':'#19314a',9);
      }
    }
    c.restore();
  }
  function background(canvas,w,H,scale,season){
    const c=canvas.getContext('2d',{alpha:false}),r=random(551+season),lights=[],cabins=[];
    const h=H*.689,u=max(.65,min(1.8,Math.sqrt(w*H/900000)));
    c.setTransform(scale,0,0,scale,0,0);
    const mobile=w/H<1.25;
    const pier={d:min(u,H/670,w/470),x:w*(mobile?.46:.32),y:mobile?max(H*.752,min(H*.815,H-146)):H*.849};
    nightSky(c,w,h,u,r,season,lights);hills(c,w,h,u,r,season,cabins);
    lake(c,w,h,H,u,r,scale,season,cabins);dock(c,w,H,pier,r,season);
    for(const d of [-1,1]){
      const x=d===1?w*.984:w*.015;
      for(let i=0;i<3;i++)pine(c,x-d*(i-1)*w*.046,h*1.12,h*(.58-i*.13),r,'#081a30',season===2);
      const bank=[[x+d*.04*w,h*1.08]];
      for(let i=0;i<=46;i++)bank.push([x-d*w*(i/400),h*(1.08+i*.0017-.018*r())]);
      poly(c,[...bank,[x-d*.023*w,H*.85],[x+d*.04*w,H*.93]],'#081a30');
    }
    return {lights,cabins,w,h,H,u,season,pier};
  }
  function skyMotion(c,b,t,burst){
    const {lights,cabins,w,h,H,u,season,pier}=b;
    for(const [x,y,d,phase] of lights){
      c.globalAlpha=(.52+.48*cos(t*1.4+phase))**2*.85;
      flare(c,x,y,d*4,'#fffde5');
    }
    // 水纹到栈桥边缘就停，不盖过人物和灯笼。
    c.save();
    const edge=pier.d*103,top=pier.y-70*pier.d;
    c.beginPath();c.rect(0,0,w,H);
    c.rect(pier.x-edge,top,edge*2,H-top);c.clip('evenodd');
    for(const [x,d] of cabins){
      c.globalAlpha=.7+.25*sin(x+t);dot(c,x,h-6*d,1.6*d,'#fffed0');
      for(let j=1;j<8;j++){
        const y=h+(H-h)*j*.024,f=x+y*.43+t*2;
        c.globalAlpha=(1-j/8)*(.6+.25*sin(f));dot(c,x+5*sin(f),y,d*(4+2*sin(f)),'#ffd08a',.7*u);
      }
    }
    for(let i=0;i<77;i++){
      const a=i*6.5+t*.47,x=w*(.07+(i*.353%1)*.86),y=h+(H-h)*(.05+i*.128%1*.44);
      c.globalAlpha=(.5+.5*sin(a*3))**2*.41;
      dot(c,x+8*sin(a),y,u*(6+4*cos(a)),'#bfeafd',u*.65);
    }
    c.restore();c.globalAlpha=1;
    if(season!==2)for(let i=1;i<16;i++){
      const a=i*7.3+t*.6,x=(i*.729%1<.5?0:w)+cos(i*5.1)*w*.15+sin(a)*12,y=H*(.79+.12*cos(i*2.6))+cos(a)*12;
      c.globalAlpha=(.5+.5*sin(a*2.1))**2;
      halo(c,x,y,11*u,'#ffd25670');dot(c,x,y,u*1.5,'#fffec0');
    }
    else for(let i=0;i<55;i++){
      c.globalAlpha=.35;
      dot(c,(i*.729%1)*w+9*sin(t*.5+i),H*((i*.3337+t*.026)%1),u*(i%3?1.2:2),'#fff');
    }
    c.globalAlpha=1;
    const shooting=(f,i)=>{
      if(f<=0||f>=1)return;
      const x=w*(.86-(i*.261)% .67)-f*u*159,y=h*(.02+(i*.167)%.45)+f*u*106;
      const g=c.createLinearGradient(x,y,x+109*u,y-73*u);
      g.addColorStop(0,'#fff8d2');g.addColorStop(1,'#d2fcff00');
      c.globalAlpha=sin(pi*f);line(c,[[x,y],[x+109*u,y-73*u]],g,u*1.5);
      flare(c,x,y,u*4,'#fff');halo(c,x,y,9*u,'#fff8d294');c.globalAlpha=1;
    };
    if(burst>=0&&burst<3)for(let i=0;i<8;i++)shooting((burst-i*.24)/1.1,i);
    else shooting((t%11-4)/1.3,Math.floor(t/11));
  }

  function layout(w,H){
    const tall=w/H<1.25;
    const width=min(w*(tall?.79:.53),H*(tall?.63:.745),710);
    return {x:(w-width)/2,y:max(H*(tall?.36:.307)-width*.28,tall?105:63),k:width/100};
  }
  function drawChart(c,q,n,view,t,help,quiet,age){
    const {x,y,k}=view,d=max(.75,min(k/5,1.3)),done=n===q.points.length;
    const pos=i=>[x+q.points[i][0]*k,y+q.points[i][1]*k];
    if(done){
      c.save();c.translate(x,y);c.scale(k,k);
      c.strokeStyle='#ffedbed6';c.lineWidth=1.44*d/k;c.globalAlpha=clamp(age*1.6);
      c.stroke(new Path2D(q.ink));c.restore();
    }
    const edge=(a,b)=>{
      const j=max(a,b);
      if(j>=n)return;
      let to=pos(b);const from=pos(a);
      if(j===n-1)to=to.map((v,i)=>mix(from[i],v,clamp(age*5)));
      line(c,[from,to],'#ffd68b31',5*d);line(c,[from,to],done?'#ffe6a6':'#fff1c8',1.84*d);
    };
    for(let i=1;i<n;i++)edge(i-1,i);
    for(const [a,b] of q.joins)edge(a,b);
    if(n>0&&help&&!done&&!quiet){
      c.setLineDash([3,7]);line(c,[pos(n-1),pos(n)],'#ffe9aeac',1.66*d);c.setLineDash([]);
    }
    for(let i=0;i<q.points.length;i++){
      if(quiet&&i>=n)continue;
      const [x,y]=pos(i),lit=i<n,aim=i===n&&(!n||help),pulse=.5+.5*sin(t*2.6);
      const color=lit||aim?'#ffe198':'#b3efff';
      halo(c,x,y,(lit?35:26)*d,color+(lit?'81':'56'));
      if(aim||age<.58&&i===n-1){
        c.beginPath();c.arc(x,y,(aim?15+pulse*4:13+age*30)*d,0,tau);
        c.strokeStyle=aim?'#ffdf8c':'#ffdc9977';c.lineWidth=1.85*d;c.stroke();
      }
      flare(c,x,y,(lit?17:13)*d,color);
      dot(c,x,y,d*(lit?4.4:3.3),'#fffdf0');
    }
  }
  function diagram(q,n){
    const mini=(i,j)=>{
      const [x,y]=q.points[i],[a,b]=q.points[j];
      return '<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+(max(i,j)<n?'#ffe08f':'#acc6dc')+'"/>';
    };
    return '<svg viewBox="-3 -5 106 67" aria-hidden="true" fill="none" stroke-width="1.8">'+
      q.points.map((_,i)=>i?mini(i-1,i):'').join('')+q.joins.map(([a,b])=>mini(a,b)).join('')+
      q.points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===n?5:3)+'" fill="'+(i<=n?'#ffe08f':'#ddf2ff')+'"/>').join('')+'</svg>';
  }
  const body='<div class="sky-window">'+
    '<canvas class="sky-land" aria-hidden="true"></canvas><canvas class="sky-lights" aria-hidden="true"></canvas>'+
    '<div class="sky-hit"></div><div class="sky-heading"><div class="sky-guide"></div>'+
    '<div><b></b><span></span></div></div>'+
    '<div class="sky-tools"><button data-sky="quiet" aria-label="静静看星空"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 10V4H8M16 4H21V10M3 14V20H8M16 20H21V14M6 16L10 11L13 15L16 12L18 16M15 9H16"/></svg></button>'+
    '<button data-sky="book">星图册</button></div>'+
    '<div class="sky-note"><span role="status"></span><div>'+
    '<button data-sky="hint">帮我找星</button><button data-sky="again">再连一次</button>'+
    '<button data-sky="next">下一幅</button></div></div>'+
    '<button data-sky="resume" aria-label="轻点画面回到星图" hidden></button></div>'+
    '<div class="sky-shelf" hidden><div class="sky-pages"><div class="sky-label"></div><div class="sky-list"></div>'+
    '<button data-sky="back">回到湖边</button></div></div>';
  function open({s,show,save}){
    if(!s.stars)s.stars=restore();
    show('stargaze','星镜湖 · 四季星图',body,'star-page');
    const panel=document.querySelector('#panel'),$=q=>panel.querySelector(q);
    const root=$('.sky-window'),land=$('.sky-land'),lights=$('.sky-lights'),c=lights.getContext('2d');
    const book=$('.sky-shelf'),hit=$('.sky-hit'),status=$('.sky-note span');
    const cmd=k=>$('[data-sky="'+k+'"]'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let page=firstPage(s),q,n,scene,view,scale,last=0,now=0,changed=-5,burst=-5,frame=0;
    let quiet=false,help=false,replay=false,missed=false;
    const done=()=>n===q.points.length;
    const season=()=>Math.floor(page/2);
    function paint(){
      if(!scene)return;
      c.clearRect(0,0,scene.w,scene.H);
      const t=reduce.matches?0:now;
      skyMotion(c,scene,t,reduce.matches?-1:now-burst);
      drawChart(c,q,n,view,t,help||missed,quiet,reduce.matches?2:now-changed);
    }
    function loop(stamp){
      frame=0;
      if(document.hidden||reduce.matches||!book.hidden||!root.isConnected)return;
      if(stamp-last>40){
        now+=min((stamp-last)/1000,.1);last=stamp;paint();
      }
      frame=requestAnimationFrame(loop);
    }
    function start(){
      cancelAnimationFrame(frame);last=performance.now();
      if(book.hidden&&!document.hidden&&root.isConnected){paint();frame=requestAnimationFrame(loop)}
    }
    function fit(){
      const w=root.clientWidth,H=root.clientHeight;
      if(!w||!H)return;
      scale=min(window.devicePixelRatio||1,2,Math.sqrt(2160000/(w*H)));
      if(!scene||scene.w!==w||scene.H!==H||scene.season!==season()||land.width!==Math.ceil(w*scale)){
        for(const canvas of [land,lights]){
          canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(H*scale);
        }
        c.setTransform(scale,0,0,scale,0,0);
        scene=background(land,w,H,scale,season());
      }
      view=layout(w,H);
      for(let i=0;i<q.points.length;i++){
        const [x,y]=q.points[i],el=hit.children[i];
        el.style.left=(view.x+view.k*x)+'px';el.style.top=(view.y+view.k*y)+'px';
      }
      paint();
    }
    function display(){
      $('.sky-guide').innerHTML=diagram(q,n);
      $('.sky-heading b').textContent=seasons[season()]+' · '+q.name;
      $('.sky-heading span').textContent=n+' / '+q.points.length+' 颗';
      cmd('hint').hidden=done();cmd('again').hidden=!done();
      cmd('hint').textContent=help?'自己找':'帮我找星';
      cmd('hint').setAttribute('aria-pressed',String(help));
      cmd('next').classList.toggle('lit',done());
      status.textContent=done()?q.story(s):help||missed?'跟着金圈点亮下一颗。':
        n?'照着左上角的小图，找下一颗亮星。':'从金圈开始，照着小图依次点亮。';
      Array.from(hit.children).forEach((el,i)=>{
        el.tabIndex=i===n?0:-1;
        el.setAttribute('aria-label','第 '+(i+1)+' 颗星'+(i<n?'，已点亮':i===n?'，待点亮':''));
      });
      paint();
    }
    function turn(i,again=false){
      page=i;q=charts[i];missed=false;replay=again;
      n=again?0:progress(s,q.id);burst=changed=-5;
      if(s.stars.page!==q.id){s.stars.page=q.id;save()}
      hit.innerHTML=q.points.map((v,j)=>'<button data-star="'+j+'"></button>').join('');
      fit();display();start();
    }
    function light(i,keyboard){
      if(done()||quiet||!book.hidden)return;
      if(i!==n){missed=true;display();return}
      if(!replay){if(!trace(s,q.id,i))return;save()}
      n++;changed=now;missed=false;
      if(done())burst=now;
      window.Nature?.play(done()?'bell':'nibble');
      display();
      if(keyboard)(done()?cmd('next'):hit.children[n]).focus({preventScroll:true});
    }
    function showBook(on){
      book.hidden=!on;root.hidden=on;
      if(on){
        $('.sky-label').textContent='四季星图　·　'+count(s)+' / '+charts.length;
        $('.sky-list').innerHTML=charts.map((q,i)=>{
          const n=progress(s,q.id);
          return '<button data-page-id="'+i+'" aria-current="'+(i===page)+'">'+diagram(q,n)+
            '<span>'+seasons[Math.floor(i/2)]+' · '+q.name+'<small>'+(n===q.points.length?'已点亮':n+' / '+q.points.length+' 颗')+'</small></span></button>';
        }).join('');
        cmd('back').focus({preventScroll:true});
      }else{
        fit();cmd('book').focus({preventScroll:true});
      }
      start();
    }
    function rest(on){
      quiet=on;root.classList.toggle('hushed',on);
      cmd('resume').hidden=!on;$('.close').hidden=on;
      cmd(on?'resume':'quiet').focus({preventScroll:true});paint();
    }
    function key(e){
      if(e.key!=='Escape'||book.hidden&&!quiet)return;
      e.stopPropagation();e.preventDefault();
      if(quiet)rest(false);else showBook(false);
    }
    function click(e){
      const el=e.target.closest('button');
      if(!el||!panel.contains(el))return;
      if(el.dataset.star!==undefined){light(+el.dataset.star,e.detail===0);return}
      if(el.dataset.pageId!==undefined){showBook(false);turn(+el.dataset.pageId);return}
      switch(el.dataset.sky){
        case 'next':turn((page+1)%charts.length);break;
        case 'again':turn(page,true);hit.children[0].focus({preventScroll:true});break;
        case 'hint':help=!help;missed=false;display();break;
        case 'book':showBook(true);break;
        case 'back':showBook(false);break;
        case 'quiet':rest(true);break;
        case 'resume':rest(false);break;
      }
    }
    const resize=new ResizeObserver(fit);
    const cleanup=new MutationObserver(()=>{
      if(root.isConnected)return;
      cancelAnimationFrame(frame);resize.disconnect();cleanup.disconnect();
      panel.removeEventListener('click',click);panel.removeEventListener('keydown',key);
      document.removeEventListener('visibilitychange',start);reduce.removeEventListener('change',start);
      land.width=lights.width=1;
    });
    turn(page);
    resize.observe(root);cleanup.observe(panel,{childList:true});
    document.addEventListener('visibilitychange',start);reduce.addEventListener('change',start);
    panel.addEventListener('click',click);panel.addEventListener('keydown',key);
  }
  window.Stargaze={open,restore,charts,total:charts.length,count,progress,trace,firstPage};
})();
