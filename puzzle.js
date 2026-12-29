// 旧镇修复师。每张施工图先铺一条能走遍所有地块的水路，再从完好的图纸旋转打乱。
(() => {
'use strict';
const drawings=[
  ['井边的小花圃','花匠说，院墙边的花坛已经好久没浇过水了。','yard-spring','flower',['S..','...','...'],14,0,0],
  ['巷尾的水车','木轮子还好好的。只要把泉水接回来，它就会转。','meadow','wheel',['.S..','....','..#.','....'],136,0,0],
  ['石桥的第一盏灯','修好桥边的旧水道，给挑灯回家的人照条路。','brook-autumn','lamp',['#...','..!.','.S..','...#'],82,0,0],
  ['暖房里的春天','搭着铜扣的老石板不能动，试着顺它的方向接下去。','garden-spring','flower',['..#..','.!...','...!.','..#..','S....'],87,0,0],
  ['面粉铺开门了','两股水在磨坊后头汇合。绕一个圈也能走到水车那儿。','wheat','wheel',['...S.','.#.!.','.....','.!.#.','.....'],91,2,0],
  ['钟楼下的雪夜','雪堵住了长街中央的水道。绕开石头，试一条小路。','village-winter','lamp',['.S...','..!..','..#..','.!...','....!'],82,3,0],
  ['两扇花窗','木匠把两块石板的齿轮连到了一起。转一块，另一块就会向反方向转。','terrace-spring','flower',['...!.','..#..','S....','...#.','.!...'],99,1,1],
  ['苹果酒作坊','秋天的苹果都到了。先找同号的齿轮，再把压榨机的水轮接上。','ranch-autumn','wheel',['..#...','...!..','.#....','...#..','.!....','....S.'],96,2,1],
  ['渡口守夜人','天黑前，船夫会回到码头。他认得岸边那一排橘色的灯。','lake','lamp',['#...S.','..#...','.!..!.','....#.','..#...','.....#'],103,3,2],
  ['玫瑰回廊','要让墙根的玫瑰都开花，别忘了绕到拱门背后看一看。','garden','flower',['...#..','.!....','...#.!','......','.#..#.','S.....'],124,4,2],
  ['山谷大磨坊','山上的旧水渠拐了许多弯。沿着沟边，一座一座把磨坊接起来吧。','wheat-autumn','wheel',['...#...','.#...!.','...#...','!...!.S','.#...#.','...!...','..#...#'],86,4,3],
  ['万家灯火','钟声越过屋顶的时候，街巷、花园和渡口，终于又连在了一起。','village','town',['...S...','.!...!.','...#...','.#...#.','...#...','.!...!.','.......'],121,6,3]
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dirs=[1,2,4,8],inverse=[4,8,1,2],dx=[0,1,0,-1],dy=[-1,0,1,0];
const rotate=(m,q)=>((m<<q)|(m>>>(4-q)))&15;
const single=m=>m>0&&(m&(m-1))===0;
function random(seed){
  return ()=>((seed=seed*16807%2147483647)/2147483647);
}
function sketch([name,line,place,theme,rows,seed,loops,pairs],index){
  const n=rows.length,grid=rows.join(''),source=grid.indexOf('S'),size=n*n,r=random(seed);
  const ids=Array.from({length:size},(_,i)=>i).filter(i=>grid[i]!=='#');
  const path=Array(size).fill(0),root=Array.from({length:size},(_,i)=>i);
  const find=i=>i===root[i]?i:root[i]=find(root[i]);
  const neighbors=root.map(i=>dirs.map((_,k)=>{
    const x=i%n+dx[k],y=Math.floor(i/n)+dy[k],j=y*n+x;
    return x<0||x>=n||y<0||y>=n||grid[j]==='#'?-1:j;
  }));
  const edges=[];
  for(const i of ids)for(const k of [1,2]){
    const j=neighbors[i][k];
    if(j>=0)edges.push({i,j,k,weight:r()});
  }
  const link=({i,j,k})=>{path[i]|=dirs[k];path[j]|=inverse[k]};
  const extra=[];
  for(const e of edges.sort((a,b)=>a.weight-b.weight)){
    const a=find(e.i),b=find(e.j);
    if(a===b)extra.push(e);else{root[a]=b;link(e)}
  }
  extra.slice(0,loops).forEach(link);
  const fixed=path.map((m,i)=>!m||m===15||grid[i]==='!'||i===source);
  const ends=ids.filter(i=>i!==source&&single(path[i]));
  const drawing=Array(size).fill(''),mate=Array(size).fill(-1),gear=Array(size).fill(0),start=Array(size).fill(0);
  ends.forEach((i,k)=>drawing[i]=theme==='town'?['lamp','flower','wheel'][k%3]:theme);
  const candidates=ids.filter(i=>!fixed[i]&&!single(path[i])&&path[i]!==5&&path[i]!==10);
  for(let k=1;k<=pairs;k++){
    const a=candidates.shift(),b=candidates.pop();
    if(a===undefined||b===undefined)throw Error('齿轮位置不足');
    mate[a]=b;mate[b]=a;gear[a]=gear[b]=k;
  }
  for(const i of ids){
    if(fixed[i])continue;
    if(mate[i]>=0&&mate[i]<i){start[i]=(4-start[mate[i]])%4;continue}
    if(mate[i]>=0||r()<.36+index*.041)start[i]=1+Math.floor(r()*3);
  }
  if(!index){
    start.fill(0);
    for(const i of [1,4,7])if(!fixed[i])start[i]=3;
  }
  return {index,name,line,place,theme,n,ids,source,path,neighbors,fixed,ends,drawing,mate,gear,start,loops,pairs};
}
const levels=drawings.map(sketch),total=levels.length;
const create=()=>({sites:[]});
const fresh=level=>({turns:level.start.slice(),moves:0,tips:0});
function water(level,page){
  const {source,ids,neighbors,path,ends}=level;
  const masks=path.map((m,i)=>rotate(m,page.turns[i]));
  const leaks=path.map(()=>0),distance=path.map(()=>-1),order=[source];
  distance[source]=0;
  for(let p=0;p<order.length;p++){
    const i=order[p];
    for(let k=0;k<4;k++){
      if(!(masks[i]&dirs[k]))continue;
      const j=neighbors[i][k];
      if(j<0||!(masks[j]&inverse[k])){leaks[i]|=dirs[k];continue}
      if(distance[j]<0){distance[j]=distance[i]+1;order.push(j)}
    }
  }
  const lit=ends.filter(i=>distance[i]>=0).length;
  return {masks,leaks,distance,order,lit,done:order.length===ids.length&&!leaks.some(Boolean)};
}
function turn(level,page,i,back=false){
  if(!Number.isInteger(i)||i<0||i>=level.path.length||level.fixed[i]||back&&!page.moves)return false;
  const j=level.mate[i],q=back?3:1;
  page.turns[i]=(page.turns[i]+q)%4;
  if(j>=0)page.turns[j]=(page.turns[j]+4-q)%4;
  page.moves+=back?-1:1;
  return true;
}
// 从泉眼沿供水顺序找第一块与施工图不同的砖。成对的齿轮只需要拧其中一块。
function hint(level,page){
  const flow=water(level,page);
  if(flow.done)return null;
  for(const i of [...flow.order,...level.ids]){
    if(flow.masks[i]===level.path[i])continue;
    const j=level.mate[i];
    if(j>=0&&page.turns[i]===1)return {i:j,n:1};
    for(let n=1;n<=3;n++)if(rotate(flow.masks[i],n)===level.path[i])return {i,n};
  }
  return null;
}
function count(s){
  const list=s.puzzle?.sites||[],n=list.length;
  return n&&!water(levels[n-1],list[n-1]).done?n-1:n;
}
const integer=(n,max=100000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
function validate(raw){
  if(raw===undefined)return create();
  const check=b=>{if(!b)throw Error('旧镇的施工图不完整。')};
  check(raw&&Array.isArray(raw.sites)&&raw.sites.length<=total);
  const result=create();
  for(const [k,p] of raw.sites.entries()){
    const level=levels[k];
    check(p&&integer(p.moves)&&integer(p.tips)&&Array.isArray(p.turns)&&p.turns.length===level.path.length);
    let minimum=0;
    for(const [i,n] of p.turns.entries()){
      check(integer(n,3)&&(!level.fixed[i]||n===0));
      const j=level.mate[i],delta=(n-level.start[i]+4)%4;
      if(j>=0){
        check((n+p.turns[j])%4===0);
        if(j>i)minimum+=Math.min(delta,4-delta);
      }else minimum+=delta;
    }
    check(p.moves>=minimum&&(p.moves-minimum)%(level.pairs?2:4)===0);
    check(k===raw.sites.length-1||water(level,p).done);
    result.sites.push({turns:p.turns.slice(),moves:p.moves,tips:p.tips});
  }
  return result;
}
function commit(s,k,page){
  if(!integer(k,total-1)||k>count(s))return false;
  const prev=s.puzzle.sites[k],level=levels[k],solved=water(level,page).done;
  const done=prev&&water(level,prev).done;
  if(done&&(!solved||prev.moves<=page.moves))return false;
  s.puzzle.sites[k]={turns:page.turns.slice(),moves:page.moves,tips:page.tips};
  if(solved&&!done)window.Farm.note(s,'修好了「'+level.name+'」的水道，清泉流遍了每一道沟渠。');
  return true;
}
// 每块石板都在一百格的局部坐标里画。砂岩、花叶和水道画在底图，水光和水轮单独刷新。
const pi=Math.PI;
const oval=(c,x,y,w,h,color,tilt=0)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,tilt,0,2*pi);c.fill();
};
function line(c,x,y,u,v,ink,width){
  c.lineWidth=width;c.strokeStyle=ink;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function box(c,x,y,w,h,r,fill,stroke,size=1){
  c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=size;c.stroke()}
}
function ring(c,x,y,r,ink,w){
  c.lineWidth=w;c.strokeStyle=ink;c.beginPath();c.arc(x,y,r,0,2*pi);c.stroke();
}
function glow(c,x,y,r,color){
  const a=c.createRadialGradient(x,y,0,x,y,r);
  a.addColorStop(0,color);a.addColorStop(1,'#ffdf6e00');
  c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2);
}
function tile(g,l,f,i){
  const wet=f.distance[i]>=0,r=random(173+l.index*56+i*17),mask=f.masks[i],fixed=l.fixed[i];
  g.lineCap='round';g.lineJoin='round';
  const wash=g.createLinearGradient(-49,-49,38,54);
  wash.addColorStop(0,fixed?'#e1bb82':'#ffe6b4');wash.addColorStop(.47,fixed?'#c7a575':'#ebc38d');
  wash.addColorStop(1,fixed?'#b98e66':'#d4a76e');
  box(g,-49,-47,98,96,8,'#8a5b3b');
  box(g,-49,-49,98,94,8,mask?wash:'#87734b','#724326',1.6);
  box(g,-46,-47,92,89,6,null,'#ffedbb98',1.1);
  for(let a=0;a<50;a++){
    const x=r()*89-44,y=r()*84-43;
    oval(g,x,y,.5+r()*3.3,.3+r(),a%3?'#74411e21':'#ffffe84b',r()*2-1);
  }
  for(let a=0;a<(mask?2:25);a++){
    const x=mask?(r()>.5?-36:36):r()*68-34,y=mask?(r()>.5?-35:35):r()*69-35;
    oval(g,x,y,8,4,'#55411d45');
    for(let j=-1;j<2;j++)oval(g,x+4*j,y-2,2.7,5.4,['#6b8144','#86a252','#749444'][j+1],.8*j);
    if(a%4===0)oval(g,x,y-2,2.8,2.8,'#fff3b7');
  }
  if(!mask)return;
  for(const [width,color] of [[36,'#ffedb483'],[33,'#8a5e36'],[29,'#64422c'],[24,wet?'#155e78':'#9c764c'],[19,wet?'#279eb0':'#b69466'],[13,wet?'#53cbd2':'#c7a474']]){
    g.lineWidth=width;g.strokeStyle=color;g.beginPath();
    for(const [k,bit] of dirs.entries())if(mask&bit){g.moveTo(0,0);g.lineTo(dx[k]*53,dy[k]*53)}
    g.stroke();
  }
  for(const [k,b] of dirs.entries())if(f.leaks[i]&b){
    g.save();g.rotate(k*pi/2);
    line(g,-10,-45,10,-45,'#8c3423',9);line(g,-9,-46,9,-46,'#fa8252',5);g.restore();
  }
  if(fixed&&i!==l.source)for(const x of [-36,36])for(const y of [-35,33]){
    oval(g,x,y,5.5,5.5,'#704120');oval(g,x,y-1,4,4,'#ebb761');line(g,x-2,y,x+2,y-2,'#83582f',1.5);
  }
  if(l.gear[i]){
    const color=['','#96513a','#594f83','#346759'][l.gear[i]];
    g.save();g.translate(31,-32);
    for(let j=0;j<8;j++){g.rotate(pi/4);line(g,0,-12,0,-15,color,5)}
    oval(g,0,0,14,14,color);ring(g,0,0,12,'#fff0b4',1.6);g.fillStyle='#fffce2';
    g.font='bold 19px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText(String(l.gear[i]),0,-.3);g.restore();
  }
  if(i===l.source){
    oval(g,0,0,29,29,'#704327');oval(g,0,-2,27,27,'#f3cd80');
    ring(g,0,-2,24,'#a87a47',2);oval(g,0,-2,21,21,'#12647c');oval(g,1,1,19,17,'#1c9eb3');
    g.fillStyle='#f1fff0';g.beginPath();g.moveTo(0,-19);g.bezierCurveTo(2,-11,12,-5,11,1);
    g.bezierCurveTo(10,16,-12,16,-11,1);g.quadraticCurveTo(-10,-7,0,-19);g.fill();
    oval(g,-5,2,2,4,'#83dce3',-.3);
  }
}
function endPiece(g,kind,wet,t){
  g.lineCap='round';g.lineJoin='round';
  if(!kind)return;
  oval(g,0,10,23,15,'#4d351c48');
  if(kind==='wheel'){
    g.rotate(wet?t*.85:0);
    ring(g,0,0,20,'#67402a',8);ring(g,0,0,20,wet?'#e89b42':'#946034',4);
    for(let a=0;a<8;a++){
      g.rotate(pi/4);
      line(g,0,-5,0,-18,'#5a3821',5);line(g,.7,-5,.7,-18,wet?'#f3bc64':'#a98055',2.6);
      box(g,-6,-29,13,8,1.8,wet?'#dd9a4c':'#b4865b','#724b32',1.6);
    }
    oval(g,0,0,8,8,'#784528');oval(g,0,-1,5,5,'#ffdd81');
  }
  if(kind==='lamp'){
    if(wet)glow(g,0,2,50,'#ffeb67ee');
    ring(g,0,-23,6,'#68402a',3);
    box(g,-16,-15,32,36,6,wet?'#ffce4c':'#846e5d','#623f2e',3);
    for(const x of [-11,11])line(g,x,-14,x,19,'#7f4f2e',3);
    box(g,-20,-20,40,8,3,'#b66539','#613923',2);
    box(g,-19,17,38,7,3,'#93462b','#613923',2);
    if(wet){glow(g,0,2,22,'#fffad3');oval(g,0,4,5,11+Math.sin(t*4),'#fffdeb',.07)}
  }
  if(kind==='flower'){
    for(let j=0;j<5;j++){
      g.rotate(2*pi/5);oval(g,0,-15,9,14,'#426035',.39);oval(g,-1,-17,6,12,'#729845',.35);
    }
    if(wet){
      const n=1+.03*Math.sin(t*2.7);g.scale(n,n);
      for(let j=0;j<7;j++){g.rotate(2*pi/7);oval(g,0,-12,7,11,'#ba493e');oval(g,-1,-13,6,10,'#ff9182');oval(g,-2,-16,2,5,'#ffd2aa')}
      oval(g,0,0,9,9,'#bf7125');oval(g,0,-1,7.5,7,'#ffdf5f');oval(g,-2,-3,3,2,'#fff7b2');
    }else{oval(g,0,0,9,12,'#9f5548',.5);oval(g,3,-2,5,9,'#d58a68',.57)}
  }
}
function sparkle(g,l,f,i,t){
  const d=f.distance[i];
  if(d>=0){
    for(const [k,b] of dirs.entries())if(f.masks[i]&b){
      const j=l.neighbors[i][k];
      g.save();g.rotate(k*pi/2);
      const dir=f.distance[j]<d?-1:1;
      for(let n=0;n<2;n++){
        const u=((t*.78+n*.5+i*.39)%1);
        const x=n?3.5:-4,y=-5-39*(dir>0?u:1-u);
        line(g,x,y,x,y-5,'#e9fff5bb',2.2);oval(g,x-1,y+3,1,1.6,'#eafffff0');
      }
      g.restore();
    }
    if(i===l.source){
      g.globalAlpha=.65*(1-t%1);ring(g,0,-1,25+t%1*16,'#ffffbb',2.2);
    }
  }
  endPiece(g,l.drawing[i],d>=0,t+i);
}
const names={lamp:'街灯',flower:'花圃',wheel:'水车',town:'旧镇'};
const icons={lamp:'lantern',flower:'tulips',wheel:'windmill',town:'chapel'};
const btn=(key,text,cls='soft')=>'<button class="'+cls+'" data-water="'+key+'">'+text+'</button>';
function open({s,show,save,sync,item}){
  show('puzzle','旧镇修复师','<div class="aqueduct"><div class="aq-stage">'+
    '<div class="aq-board"><canvas class="aq-stone"></canvas><canvas class="aq-water"></canvas><div class="aq-buttons"></div></div>'+
    '<div class="aq-desk"></div></div><div class="aq-atlas" hidden></div></div>','aqueduct-page');
  const panel=document.querySelector('#panel'),$=q=>panel.querySelector(q);
  const root=$('.aqueduct'),desk=$('.aq-desk'),map=$('.aq-atlas'),stage=$('.aq-stage'),tiles=$('.aq-buttons');
  const land=$('.aq-stone'),lights=$('.aq-water'),g=lights.getContext('2d'),rock=land.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let l,p,f,stack=[],index,tip=null,frame=0,last=0,size=0,replay=false,reset=false,flashAt=0;
  function stamp(c,i,fn){
    c.save();c.translate((i%l.n+.5)*100,(Math.floor(i/l.n)+.5)*100);fn();c.restore();
  }
  function base(){
    const full=l.n*100;
    rock.fillStyle='#78512d';rock.fillRect(0,0,full,full);
    l.path.forEach((_,i)=>stamp(rock,i,()=>{
      rock.beginPath();rock.rect(-50,-50,100,100);rock.clip();tile(rock,l,f,i);
    }));
  }
  function draw(at){
    const full=l.n*100,t=reduce.matches?0:at*.001;
    g.clearRect(0,0,full,full);
    for(const i of l.ids)stamp(g,i,()=>sparkle(g,l,f,i,t));
    const age=at-flashAt;
    if(f.done&&!reduce.matches&&age<2100){
      g.globalAlpha=clamp(1-age/2100,0,1);
      for(let j=0;j<48;j++){
        const x=(j*237.3+age*.03)%full,y=(full+j*131.4-age*.09)%full;
        glow(g,x,y,10,'#fffa87');oval(g,x,y,2.6,3.5,'#fff4a1',j);
      }
      g.globalAlpha=1;
    }
  }
  function loop(at){
    if(!root.isConnected||document.hidden||!map.hidden||reduce.matches)return;
    if(at-last>=41){draw(at);last=at}
    frame=requestAnimationFrame(loop);
  }
  function animate(){
    cancelAnimationFrame(frame);
    if(map.hidden&&root.isConnected&&!document.hidden){draw(performance.now());frame=requestAnimationFrame(loop)}
  }
  function fit(){
    if(!l)return;
    const w=tiles.clientWidth;if(!w)return;
    const n=Math.max(1,Math.round(w*Math.min(devicePixelRatio||1,2)/l.n))*l.n;
    if(size!==n){
      size=n;
      for(const cv of [land,lights]){
        cv.width=cv.height=n;
        const r=n/(l.n*100);cv.getContext('2d').scale(r,r);
      }
    }
    base();animate();
  }
  function paintBoard(){
    const names=['上','右','下','左'];
    for(const cell of tiles.children){
      const i=+cell.dataset.pipe,x=i%l.n+1,y=Math.floor(i/l.n)+1;
      const end=l.drawing[i],on=f.distance[i]>=0;
      const ways=names.filter((_,k)=>f.masks[i]&dirs[k]).join('、');
      cell.disabled=l.fixed[i]||f.done;
      cell.classList.toggle('guided',i===tip?.i);
      cell.classList.toggle('paired',tip!==null&&i===l.mate[tip.i]);
      cell.setAttribute('aria-label','第 '+y+' 行第 '+x+' 列 · '+(!l.path[i]?'石墙':
        (i===l.source?'泉眼':end?'出水口':'水渠')+'向'+ways+(on?' · 已通水':' · 还缺水')+
          (l.gear[i]?' · '+l.gear[i]+' 号齿轮':'')+(l.fixed[i]?' · 固定':'')));
    }
    base();animate();
  }
  function info(){
    const done=f.done,lost=f.leaks.filter(Boolean).length;
    const mode=tip?'按亮起的金框。第 '+(Math.floor(tip.i/l.n)+1)+' 行，左起第 '+(tip.i%l.n+1)+' 块，向右转 '+tip.n+' 次。':
      done?(index+1===total?'旧镇的灯又亮了。随时可以翻开图册，重走这十二条水路。':'清泉已经流遍这一片街区。') :
        reset?'重来会从这关最开始的样子重新修。':l.pairs?'同号齿轮反向联动。点石板右转，让水流遍全图，消掉红色断口。':
          '点石板向右转，让每道沟渠都变蓝，不留红色断口。铜钉固定的石板不能转。';
    const heading=done?'修复完成':replay?'旧地重游':'旧镇修复师';
    const detail=done?'用了 '+p.moves+' 步 · 最少 '+s.puzzle.sites[index].moves+' 步':l.line;
    desk.innerHTML='<div class="aq-title"><span>'+heading+'　'+(index+1)+' / '+total+'</span><b>'+l.name+'</b></div>'+
      '<p class="aq-story">'+detail+'</p><div class="aq-meter"><div><b>通水 '+f.order.length+' / '+l.ids.length+'</b><span>'+
      (done?'全部点亮':names[l.theme]+' '+f.lit+' / '+l.ends.length)+'</span></div>'+
      '<div class="aq-rail"><i style="width:'+100*f.order.length/l.ids.length+'%"></i></div>'+
      '<small>'+p.moves+' 步　·　'+(lost?lost+' 块有断口':'已接好的水渠没有漏水')+'</small></div>'+
      '<p class="aq-advice" aria-live="polite">'+mode+'</p><div class="aq-tools">'+
      (done?(index+1<total?btn('next','下一处','primary'):'')+btn('replay','再修一次'):
        reset?btn('reset','确认重来','primary')+btn('back','不重来'):
        btn('hint','提示','primary')+btn('undo','撤销')+btn('again','重来'))+btn('atlas','图册')+'</div>';
    const undo=$('[data-water=undo]');if(undo)undo.disabled=!stack.length;
    root.classList.toggle('restored',done);
  }
  function change(k,again=false){
    if(!integer(k,total-1)||k>count(s))return;
    index=k;l=levels[k];tip=null;reset=false;stack=[];flashAt=-9999;
    const record=s.puzzle.sites[k];
    replay=again&&k<count(s);
    p=record&&!again?{...record,turns:record.turns.slice()}:fresh(l);
    f=water(l,p);
    root.style.setProperty('--aq-scene','url(assets/'+l.place+'.webp)');
    map.hidden=true;stage.hidden=false;size=0;
    tiles.style.setProperty('--aq-size',l.n);
    tiles.innerHTML=l.path.map((_,i)=>'<button data-pipe="'+i+'"></button>').join('');
    info();fit();paintBoard();panel.focus({preventScroll:true});
  }
  function persist(){
    if(commit(s,index,p)){
      if(f.done&&sync)sync();else save();
    }
  }
  function rotateCell(i,back=false){
    if(f.done||!turn(l,p,i,back))return;
    if(!back){stack.push(i);if(stack.length>120)stack.shift()}
    const prior=f;f=water(l,p);reset=false;
    if(tip&&tip.i===i&&!back&&tip.n>1)tip.n--;else tip=null;
    if(f.done)flashAt=performance.now();
    persist();paintBoard();info();
    Nature.play(f.done?'bell':f.order.length>prior.order.length?'water':'click');
  }
  function atlas(){
    const n=count(s);
    map.hidden=false;stage.hidden=true;cancelAnimationFrame(frame);
    map.innerHTML='<div class="aq-pages"><div class="aq-title"><span>修好 '+n+' / '+total+' 处</span><b>旧镇水路图册</b></div>'+
      '<p>水渠会保留上次的样子。修好的地方也能回去看看。</p><div class="aq-stops">'+
      levels.map((q,i)=>{
        const rec=s.puzzle.sites[i],caption=i<n?'已修复 · '+rec.moves+' 步':i===n?(rec?'接着修':'从这里开始'):'先修好上一处';
        return '<button data-water="site-'+i+'" '+(i>n?'disabled':'')+' class="'+(i===n?'current':'')+'">'+
          item(icons[q.theme])+'<span><b>'+(i+1)+'　'+q.name+'</b><small>'+caption+'</small></span></button>';
      }).join('')+'</div>'+btn('return','回到水渠','primary')+'</div>';
    map.querySelectorAll('canvas[data-item]').forEach(cv=>Produce.picture(cv));map.scrollTop=0;
  }
  function resume(){
    stage.hidden=false;map.hidden=true;fit();panel.focus({preventScroll:true});
  }
  root.onclick=e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.pipe!==undefined){rotateCell(+b.dataset.pipe);return}
    const cmd=b.dataset.water;
    if(cmd.startsWith('site-')){change(Number(cmd.slice(5)));return}
    if(cmd==='next'){change(index+1);return}
    if(cmd==='atlas'){atlas();return}
    if(cmd==='return'){resume();return}
    if(cmd==='undo'&&stack.length){rotateCell(stack.pop(),true);return}
    if(cmd==='replay'){change(index,true);return}
    if(cmd==='reset'&&reset){change(index,true);persist();return}
    reset=cmd==='again';
    tip=cmd==='hint'?hint(l,p):null;
    if(tip){p.tips=Math.min(100000000,p.tips+1);persist()}
    info();paintBoard();
  };
  function key(e){
    if(e.key==='Escape'&&!map.hidden){e.stopPropagation();resume();return}
    if(!map.hidden||f.done)return;
    if(e.code==='KeyZ'&&stack.length){e.preventDefault();rotateCell(stack.pop(),true);return}
    const k=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.code);
    if(k<0)return;
    e.preventDefault();let i=Number(e.target.dataset.pipe);
    if(!integer(i,l.path.length-1)){tiles.querySelector('button:enabled')?.focus();return}
    for(let j=1;j<=l.n;j++){
      const x=(i%l.n+l.n+j*dx[k])%l.n,y=(Math.floor(i/l.n)+l.n+j*dy[k])%l.n;
      const cell=tiles.children[x+y*l.n];if(!cell.disabled){cell.focus();return}
    }
  }
  const observer=new ResizeObserver(fit),cleanup=new MutationObserver(()=>{
    if(root.isConnected)return;
    observer.disconnect();cleanup.disconnect();cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange',animate);
    panel.removeEventListener('keydown',key);reduce.removeEventListener('change',animate);
    land.width=lights.width=1;
  });
  observer.observe(tiles);cleanup.observe(panel,{childList:true});
  panel.addEventListener('keydown',key);document.addEventListener('visibilitychange',animate);
  reduce.addEventListener('change',animate);
  change(Math.min(total-1,count(s)));
}
window.Puzzle={create,validate,count,total,levels,fresh,water,turn,hint,commit,open};
})();
