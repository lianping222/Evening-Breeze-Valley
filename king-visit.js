// 国王的家是一套临时绘图数据。参观时沿用主场景的人物、镜头和寻路，不把它交给玩家的背篓、存档或联机模块。
(() => {
  'use strict';
  const F=window.Farm;
  const places=['cottage','yard','meadow','wheat','terrace','ranch','street','works','garden','wood','brook','lake','coast','village','kingdom','throne'];
  const seasons=['夏','秋','冬','春'],days=[184,191,199,206],hours=[['晨光',420],['午后',930],['落日',1095],['星夜',1275]];
  const title=k=>k==='street'?'工坊街':Valley.places[k].title;
  const name=k=>k==='street'?'ranch':k;
  const minuteOf=m=>Math.max(0,Math.min(1439,Number.isFinite(m)?Math.floor(m):930));
  const isSeason=k=>Number.isInteger(k)&&k>=0&&k<4;
  function lights(s,street){
    const dusk=s.minute>=1080||s.minute<300;
    s.festivalDay=s.place==='brook'?s.day:0;
    s.crown.feast=s.place==='throne'?s.day:0;
    s.garden.host=s.place==='garden'&&dusk?s.day:0;
    s.ranch.host=s.place==='ranch'&&!street&&dusk?s.day:0;
    s.lake.host=s.place==='lake'&&Lake.evening(s)?s.day:0;
  }
  function sample(place='yard',season=0,minute=930){
    if(!places.includes(place)||!isSeason(season))throw Error('没有这幅参观画面。');
    const s=F.create('girl','艾拉','六月'),site=name(place);
    // 只借用字段形状。特意用存档校验拒绝的版本，王城计时和城门解锁标志仍保持新档初值。
    Object.assign(s,{v:0,demo:true,place:site,day:days[season],minute:minuteOf(minute),weather:'sun',
      yardPlots:6,cleared:4,decor:3,hens:4,chicks:[2],sty:true,pig:4,eggs:15,carry:true,wandering:true,
      piers:{dock:4,bridge:4,pool:4},
      flags:['timber','bridgeLights'],buildings:Hearth.ids.slice(),keepsakes:[1,8,16,23],delights:['wreath']});
    [s.x,s.y]=Valley.places[site].start;
    s.plots=['tomato','carrot','strawberry','cabbage','maize','tomato','maize','strawberry','carrot','cabbage']
      .map(id=>({id,age:F.data[id].time,watered:true}));
    Object.assign(s.pasture,{cat:2,cow:3,sheep:4});
    Object.assign(s.granary,{hen:['maize','grain'],pig:['carrot','grain'],stock:12});
    s.terrace.open=6;
    s.terrace.rows=Terrace.ids.map(id=>[0,1].map(()=>({id,day:1,minute:390,watered:true})));
    s.wheat.plots=Wheat.rows.map((f,i)=>({start:0,tilled:1440,cuts:4,
      plant:{id:i%2?'early':'late',at:2880,weed:true,tie:true}}));
    s.wheat.grain=36;s.wheat.brought=200;
    Object.assign(s.garden,{name:'晚风花园',planted:1,first:10,bloom:s.day,fruit:23,opened:45,ribbon:'rose',
      layout:['seat','border','lamppost','easel','feast','springPool'],hare:[2,9,17,24],deer:[3,10,18,25]});
    for(const k of Garden.ids)s.garden.pages[k]=3;
    Object.assign(s.lake,{opened:1,work:Lake.jobs.map((q,i)=>({day:i+2,method:'walk',choice:[0,1,2,0][i]})),nights:[6,8,16,23]});
    s.coast.stay=1;s.sailing.marks=3;
    if(window.Rare)for(const k of Rare.ids)s.rare[k].since=1;
    Object.assign(s.tide,{marks:[15,15,15],bell:1});
    for(const q of Stargaze.charts)s.stars.marks[q.id]=q.points.length;
    s.warehouse.level=Warehouse.tiers.length;s.haul.level=Haul.tiers.length;
    for(const k of Gear.ids)s.gear[k]=4;
    for(const k of Tiers.ids)s.tiers.extra[k]=3;
    for(const k of Workshop.buildings)s.workshop.opened[k]=2;
    for(const k of Workshop.orderIds)s.workshop.delivered[k]=5;
    s.workshop.stock.royalcake=1;
    Object.assign(s.ranch,{name:'晴风堡',flag:'wheat',slots:['windmill','inn','tower','hall','glass','chapel'],firstHen:true});
    for(const kind of Ranch.ids){
      s.ranch.pens[kind]=5;
      for(let i=0;i<Ranch.capacity(s,kind);i++){
        const id=++s.ranch.serial;
        s.ranch.animals.push({id,kind,name:Ranch.animals[kind].names[i],born:i<8?2:s.day,bonus:0,fed:0,first:0,last:0});
      }
    }
    const yesterday=(s.day-2)*1440+s.minute;
    for(const k of Works.ids)Object.assign(s.works[k],{level:4,at:yesterday,stock:0,contract:{from:yesterday,days:7,tier:4}});
    s.crown.trim='gold';
    lights(s,place==='street');
    return s;
  }

  let tour=null;
  const active=()=>!!tour;
  function pose(){
    if(!tour)return null;
    const {place,season,minute,demo,loading}=tour;
    return {place,street:place==='street',season,minute,x:demo?.x,y:demo?.y,zoom:Scene.zoom,loading};
  }
  const modal=()=>!document.querySelector('#modal').hidden;
  function clearInput(t){
    t.keys.clear();t.pointers.clear();t.last=0;t.drag=false;
  }
  function updateClock(t){
    t.node.querySelector('[data-tour="sky"]').textContent=seasons[t.season]+' · '+F.hour(t.minute);
    t.node.querySelector('input').value=t.minute;
    t.node.querySelectorAll('[data-tour="season"]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.id===t.season)));
    t.node.querySelectorAll('[data-tour="time"]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.id===t.minute)));
  }
  function moment(t,m){
    if(!t.demo||t.loading)return;
    const s=t.demo;
    t.minute=s.minute=minuteOf(m);lights(s,t.place==='street');
    Scene.refresh();updateClock(t);Scene.draw();
  }
  async function go(place,season=tour?.season,minute=tour?.minute){
    const t=tour;
    if(!t||!places.includes(place)||!isSeason(season))return false;
    const token=++t.pending,keep=t.demo&&t.place===place;
    clearInput(t);t.loading=true;t.node.classList.add('loading');
    if(modal())t.g.close();
    const model=sample(place,season,minute);
    let ok=false;
    try{ok=await Air.prepare(model)}catch{}
    if(t!==tour||t.pending!==token)return false;
    t.loading=false;t.node.classList.remove('loading');
    if(!ok){
      if(!t.demo)exit();
      t.g.flash('这一页还没画好，稍后再进来看看。');
      return false;
    }
    const old=keep?Scene.position:null,zoom=Scene.zoom;
    if(keep){model.x=t.demo.x;model.y=t.demo.y}
    t.place=place;t.demo=model;t.season=season;t.minute=model.minute;
    Scene.setState(model);
    if(place==='street'){Countryside.toggle();Scene.refresh()}
    Scene.quiet(true);
    if(place==='ranch')Countryside.celebrate();
    if(keep)restoreView(t,old,zoom);
    Scene.update(0,{x:0,y:0});Scene.draw();
    t.node.querySelector('.tour-location').textContent=title(place);
    t.node.querySelector('[data-tour="street"]').hidden=!['ranch','street'].includes(place);
    t.node.querySelector('[data-tour="street"]').textContent=place==='street'?'到牧场':'逛工坊';
    updateClock(t);
    return true;
  }
  function restoreView(t,view,zoom){
    const w=t.canvas.clientWidth,h=t.canvas.clientHeight;
    if(!w||!h)return;
    if(zoom>1)Scene.magnify(zoom,w/2,h/2);
    const [x,y,width,height]=Scene.position;
    Scene.pan((x-view[0])*w/width,(y-view[1])*h/height);
  }
  function exit(){
    const t=tour;if(!t)return;
    tour=null;cancelAnimationFrame(t.frame);clearInput(t);
    for(const remove of t.clean)remove();
    t.node.remove();t.world.classList.remove('touring');
    const player=t.g.s,x=player.x,y=player.y;
    // 场景恢复到原来的玩家对象，不进行旅行、解锁、领取或进度合并。
    Scene.setState(player);
    if(t.oldStreet&&player.place==='ranch'){Countryside.toggle();Scene.refresh()}
    player.x=x;player.y=y;
    restoreView(t,t.oldView,t.oldZoom);
    Scene.draw();t.g.finishTour();
  }
  function animate(t,now){
    if(t!==tour)return;
    if(document.hidden||modal()||t.loading||!t.demo)t.last=0;
    else if(!t.last||now-t.last>=30){
      const dt=Math.min(.12,(now-(t.last||now))/1000),keys=t.keys;t.last=now;
      const down=(a,b)=>Number(keys.has(a)||keys.has(b));
      Scene.update(dt,{x:down('ArrowRight','KeyD')-down('ArrowLeft','KeyA'),y:down('ArrowDown','KeyS')-down('ArrowUp','KeyW')});
      Scene.draw();
    }
    t.frame=requestAnimationFrame(next=>animate(t,next));
  }
  function tap(t,x,y){
    if(!t.options.hidden){t.options.hidden=true;return}
    const [u,v]=Scene.point(x,y),[kind,arg]=Scene.pick(u,v);
    if(kind==='travel'&&places.includes(arg)){go(arg);return}
    if(kind==='street'){go(t.place==='street'?'ranch':'street');return}
    let key=window.KingGuide?.key(t.demo.place,kind,arg,t.place==='street',t.demo);
    if(!key&&t.place==='village'&&Math.abs(u-1310)<208&&v>435&&v<722)key='haul';
    if(!key&&t.place==='kingdom'&&v<515)key='crown';
    if(!key&&t.place==='throne'&&v<565)key='throne';
    if(key){clearInput(t);t.g.compare(key);return}
    if(kind==='dog'){Scene.call();return}
    Scene.go(u,v);
  }
  function inputs(t){
    const {canvas,node}=t,points=t.pointers;
    const on=(target,kind,fn)=>{
      const options={capture:true,passive:false};
      target.addEventListener(kind,fn,options);
      t.clean.push(()=>target.removeEventListener(kind,fn,options));
    };
    const stop=e=>{e.stopImmediatePropagation();e.preventDefault()};
    const gap=()=>{const [a,b]=points.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
    on(canvas,'touchstart',stop);
    on(canvas,'pointerdown',e=>{
      stop(e);if(t.loading||modal())return;
      canvas.setPointerCapture(e.pointerId);
      points.set(e.pointerId,{x:e.clientX,y:e.clientY,u:e.clientX,v:e.clientY});
      t.drag=points.size>1;
      if(points.size===2)t.scale=Scene.zoom/gap();
    });
    on(canvas,'pointermove',e=>{
      const p=points.get(e.pointerId);if(!p)return;
      stop(e);const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
      if(Math.hypot(p.x-p.u,p.y-p.v)>7)t.drag=true;
      if(points.size===2){
        const [a,b]=points.values();Scene.magnify(t.scale*gap(),(a.x+b.x)/2,(a.y+b.y)/2);
      }else if(t.drag)Scene.pan(dx,dy);
    });
    on(canvas,'pointerup',e=>{
      stop(e);if(!points.delete(e.pointerId))return;
      if(!t.drag&&!t.loading&&!modal())tap(t,e.clientX,e.clientY);
    });
    on(canvas,'pointercancel',e=>{points.delete(e.pointerId);t.drag=true});
    on(canvas,'wheel',e=>{stop(e);if(!t.loading&&!modal())Scene.magnify(Scene.zoom*Math.exp(-e.deltaY*.001),e.clientX,e.clientY)});
    on(window,'blur',()=>clearInput(t));
    on(document,'visibilitychange',()=>clearInput(t));
    on(document,'keydown',e=>{
      if(modal())return;
      if(e.key==='Escape'){
        stop(e);if(!t.options.hidden)t.options.hidden=true;else exit();return;
      }
      if(e.target.matches('input'))return;
      if(['KeyA','KeyS','KeyW','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
        t.keys.add(e.code);stop(e);
      }else if(e.code==='KeyM'){stop(e);if(!e.repeat)t.g.kingsHome()}
    });
    on(document,'keyup',e=>t.keys.delete(e.code));
    on(node,'input',e=>{if(e.target.matches('input'))moment(t,+e.target.value)});
    on(node,'click',e=>{
      e.stopPropagation();
      const b=e.target.closest('button[data-tour]');if(!b)return;
      e.preventDefault();clearInput(t);
      const action=b.dataset.tour,id=+b.dataset.id;
      if(action==='exit'){exit();return}
      if(action==='map'){t.g.kingsHome();return}
      if(t.loading)return;
      const i=places.indexOf(t.place);
      if(action==='sky'){t.options.hidden=!t.options.hidden;return}
      if(action==='season'){go(t.place,id);return}
      if(action==='time'){moment(t,id);return}
      t.options.hidden=true;
      if(action==='list')t.g.tourList(t.place);
      if(action==='prev'||action==='next')go(places[(i+places.length+(action==='next'?1:-1))%places.length]);
      if(action==='street')go(t.place==='ranch'?'street':'ranch');
      if(action==='fit')Scene.fit();
      if(action==='closer'||action==='farther')Scene.magnify(Scene.zoom*(action==='closer'?1.28:.78),canvas.clientWidth/2,canvas.clientHeight/2);
    });
  }
  function open(g,place='yard'){
    if(!places.includes(place))return false;
    if(tour)return go(place);
    const world=document.querySelector('#world'),canvas=document.querySelector('#yard');
    const t=tour={world,canvas,node:document.createElement('section'),g,keys:new Set(),pointers:new Map(),clean:[],
      place,season:0,minute:930,oldView:Scene.position,oldZoom:Scene.zoom,oldStreet:Countryside.street,pending:0};
    const b=(key,label,id='',alt='')=>'<button type="button" data-tour="'+key+'" data-id="'+id+'"'+
      (alt?' aria-label="'+alt+'"':'')+'>'+label+'</button>';
    t.node.id='kingTour';t.node.setAttribute('aria-label','参观国王的家');
    t.node.innerHTML='<div class="tour-top"><span class="tour-place"><small>国王的家 · 参观中</small><b class="tour-location">'+title(place)+'</b></span>'+
      '<div>'+b('sky','夏 · 15:30')+b('map','总图')+b('exit','离开')+'</div></div>'+
      '<div class="tour-options" hidden><div>'+seasons.map((v,i)=>b('season',v,i)).join('')+'</div>'+
      '<input aria-label="参观时刻" type="range" min="0" max="1439" value="930">'+
      '<div>'+hours.map(([v,m])=>b('time',v,m)).join('')+'</div><small>只改变参观画面，谷里的钟照常走。</small></div>'+
      '<div class="tour-bottom"><div>'+b('prev','‹','','上一处')+b('next','›','','下一处')+'</div>'+
      '<div class="tour-zoom">'+b('farther','−','','拉远')+b('fit','复位')+b('closer','＋','','拉近')+'</div>'+
      '<div>'+b('street','逛工坊')+b('list','本区对照')+'</div></div>';
    t.options=t.node.querySelector('.tour-options');
    world.classList.add('touring');world.append(t.node);
    t.node.querySelector('[data-tour="street"]').hidden=true;
    inputs(t);
    t.frame=requestAnimationFrame(now=>animate(t,now));
    return go(place);
  }
  window.KingVisit={sample,open,active,exit,go,pose,places};
})();
