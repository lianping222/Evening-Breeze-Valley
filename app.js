function saleHint(s){
  const n=Haul.left(s);
  return '<p>'+(n?'今天还剩 '+n+' 笔加成，前五笔合计多得 10%。':'今天的加成已用完，可以继续按正常价卖。')+'</p>';
}
(() => {
'use strict';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const F=Farm, S=Scene, art=Produce, canvas=$('#yard'), panel=$('#panel'), modal=$('#modal');
const paths={
  snow:'<path d="M2 12h20M7 3l10 18M7 21 17 3M4 9l3 3-3 3M20 9l-3 3 3 3M6 6l3 1 2-4M18 6l-3 1-2-4M6 18l3-1 2 4M18 18l-3-1-2 4" stroke="#497d93"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  arrow:'<path d="M3 12h17M13 5l7 7-7 7"/>',
  back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="#a8b680"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  quiet:'<path d="M3 9h4l5-5v16l-5-5H3z"/><path d="M16 9l6 6m0-6-6 6"/>',
  view:'<path d="M2 10V4h7m6 0h7v6M2 15v5h7m6 0h7v-5M5 16l5-6 4 5 2-2 3 3z"/><circle cx="16" cy="8" r="1.4" fill="currentColor"/>',
  sun:'<circle cx="12" cy="12" r="6.3" fill="#fac24b"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5 20 20m0-16-1.5 1.5M5.5 18.5 4 20"/>',
  rain:'<path d="M5 15Q0 14 2 10Q3 7 6 7C8 0 17 1 18 8Q23 8 22 12Q22 15 18 15Z" fill="#b7d0d5" stroke="#52788b"/><path d="M6 18l-1 2m6-2-2 4m8-4-1 2" stroke="#387e9c"/>',
  moon:'<path d="M11 2a10 10 0 1 0 11 12A9 9 0 0 1 11 2" fill="#ffce68"/><path d="M18 3v5m-2.5-2.5h5"/>',
  market:'<g stroke="#754928" stroke-width="1.1"><path d="M4 8v13h16V8" fill="#e8b267"/><path d="M8 12h8v5H8z" fill="#91a371"/><path d="M2 8l3-5h14l3 5v2H2z" fill="#cc7153"/><path d="M8 3 6 8v2h4V8l1-5m3 0 .4 5v2h4V8l-2-5" fill="#fff1ce"/><path d="M3 16h18v2H3z" fill="#fce3a3"/></g>',
  paw:'<g stroke="#784929" stroke-width="1.1" fill="#c5844c"><ellipse cx="4" cy="10" rx="2.2" ry="3" transform="rotate(-20 4 10)"/><ellipse cx="9" cy="6" rx="2.2" ry="3.2"/><ellipse cx="15" cy="6" rx="2.2" ry="3.2"/><ellipse cx="20" cy="10" rx="2.2" ry="3" transform="rotate(20 20 10)"/><path d="M5 16Q12 5 19 16Q22 22 15 21Q12 20 9 21Q2 22 5 16Z"/></g>',
  home:'<g stroke="#6b472c" stroke-width="1.1"><path d="M4 10v11h16V10L12 4Z" fill="#f3c580"/><path d="M15 7V3h3v5" fill="#a67b4c"/><path d="M1 10 12 2l11 8-1 2-10-7-10 7z" fill="#b55735"/><path d="M9 21v-6a3 3 0 0 1 6 0v6Z" fill="#79956a"/><circle cx="12" cy="9" r="1.2" fill="#fff"/></g>'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>';
$$('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
for(let i=0;i<35;i++){
  const b=document.createElement('b'),r=Math.random()*3+1;
  b.style.cssText='left:'+Math.random()*96+'%;top:'+(10+Math.random()*90)+'%;width:'+r+'px;height:'+r+'px;animation-delay:-'+10*Math.random()+'s';
  $('.flecks').append(b);
}
let s=null,mode='title',role='boy',editing=false,viewing=false,selected=-1,stored=null,invalid=false,fileData=null,
  fileLegacy=false,ready=false,sound=true,timer,sleeping=false,saveTicks=0,storageGood=true,stale=false,screen='',prevWeather='',lastClock='',prevName='',prevDog='',time=0;
const pressed=new Set(), keys={x:0,y:0};
const html=x=>String(x).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const btn=(id,label,cls='soft',arg='',off=false)=>'<button data-act="'+id+'" data-id="'+arg+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>';
const item=k=>'<canvas data-item="'+k+'"></canvas>';
const controls=(...args)=>'<div class="controls">'+args.join('')+'</div>';
const row=(pic,title,info,end)=>'<div class="row">'+pic+'<div class="desc">'+title+'<small>'+info+'</small></div>'+end+'</div>';
let lastStop=null;
const W=Valley, P=Panels.create({$,icon,html,item,row,btn,controls,show,close,flash,save,travel,way,rest,view,bedAction,previousStop:()=>lastStop,
  sync,beginFishing,tableScene,photo,help,menu,finishTour,prepareTour,worldClock,profile:()=>form(true),getScreen:()=>screen});
let statusAt=0,focusBefore=null,suspended=false,lastPlace='',legacy=false,restGuest=null,bookmark=null;
function pictures(scope=document){
  scope.querySelectorAll('[data-item]').forEach(c=>art.picture(c));
  scope.querySelectorAll('[data-character]').forEach(c=>{
    c.width=190;c.height=380;
    Actors.draw(c.getContext('2d'),c.dataset.character,95,367,350,'idle',c.dataset.character==='girl'?-1:1,0);
  });
}
function flash(msg,length=2200){
  const n=$('#notice');clearTimeout(timer);n.textContent=msg;n.hidden=false;
  timer=setTimeout(()=>n.hidden=true,length);
}
function soundIcon(){
  const e=$('.music');e.innerHTML=icon(sound?'sound':'quiet');e.setAttribute('aria-label',sound?'关闭声音':'开启声音');
}

function load(){
  let old;
  try{
    sound=(localStorage.getItem(F.key+'.audio')??localStorage.getItem(F.coastKey+'.audio')??localStorage.getItem(F.millKey+'.audio')??localStorage.getItem(F.lakeKey+'.audio')??localStorage.getItem(F.gardenKey+'.audio')??localStorage.getItem(F.previousKey+'.audio')??localStorage.getItem(F.legacyKey+'.audio'))!=='0';
    stored=localStorage.getItem(F.key);
    // 只在没有新档时读旧档。新档损坏应进入恢复页，不能用更早的小院覆盖。
    if(stored===null)old=localStorage.getItem(F.coastKey)??localStorage.getItem(F.millKey)??localStorage.getItem(F.lakeKey)??localStorage.getItem(F.gardenKey)??localStorage.getItem(F.previousKey)??localStorage.getItem(F.legacyKey);
  }catch(e){storageGood=false}
  Nature.set(sound);soundIcon();
  if(stored!=null||old!=null){
    try{const raw=JSON.parse(stored??old);s=F.validate(raw);legacy=old?raw.v:0}
    catch(e){invalid=true}
  }
  titleText();
}
function titleText(){
  if(ready)$('#enterText').textContent=invalid?'恢复存档':s?'回到山谷':'走进山谷';
  if(ready)$('#motto').textContent=s?s.name+'，'+s.dog+'在等你。':'愿你在这里，过上自己喜欢的生活。';
}
function save(){
  if(!s||mode!=='play'||invalid||stale)return;
  try{
    if(stored!==localStorage.getItem(F.key)){
      stale=true;flash('另一个窗口更新了存档，请在手册中导出当前进度。',5200);return;
    }
    window.Hopes?.observe(s);Ledger.observe(s);
    const json=JSON.stringify(s);
    localStorage.setItem(F.key,json);stored=json;storageGood=true;saveTicks=0;
  }catch(e){if(storageGood)flash('浏览器未能保存，请用手册导出存档。',4200);storageGood=false}
}
function show(id,title,body,layout=''){
  S.cancelPlots();
  const same=screen===id,top=same?panel.scrollTop:0;
  if(!same&&!stale&&storageGood){clearTimeout(timer);$('#notice').hidden=true}
  if(modal.hidden)focusBefore=document.activeElement;
  screen=id;pressed.clear();modal.hidden=false;
  panel.className=layout;panel.dataset.page=id;
  panel.innerHTML=btn('close',icon('close'),'close')+'<h2>'+html(title)+'</h2>'+body;
  const exit=panel.querySelector('.close');
  exit.setAttribute('aria-label','关闭');
  if(id==='journal')panel.querySelector('.book-jumps').append(exit);
  panel.setAttribute('aria-label',title);pictures(panel);panel.scrollTop=top;
  if(!same)panel.focus({preventScroll:true});
  // 用刚才按下的卡片定位。旋转手机或信件行数变化时，原来的滚动距离未必合适。
  if(id==='journal'&&bookmark){
    const card=$$('#panel [data-act]').find(b=>b.dataset.act===bookmark.act&&b.dataset.id===bookmark.id);
    if(card){
      const header=panel.querySelector('.book-jumps').offsetHeight;
      const offset=Math.min(Math.max(header,bookmark.offset),Math.max(header,panel.clientHeight-card.offsetHeight-10));
      panel.scrollTop+=card.getBoundingClientRect().top-panel.getBoundingClientRect().top-offset;
      card.focus({preventScroll:true});
    }
    bookmark=null;
  }
}
function close(){
  window.Sailing?.leave?.(s);
  if(screen==='dishEnd'&&restGuest)endDinner();
  modal.hidden=true;modal.style.height='';screen='';bookmark=null;panel.replaceChildren();
  if(focusBefore?.isConnected&&focusBefore.matches('button'))focusBefore.focus({preventScroll:true});
  focusBefore=null;time=0;updateHUD();
}
function prepareTour(){
  if(!s||mode!=='play'||sleeping||Fishing.active())return false;
  if(Reunion.active()||Visiting.active()){
    flash('先在伙伴里和朋友道别，再来参观国王的家。',2900);return false;
  }
  if(viewing)setView(false);
  S.stop();pressed.clear();touch.clear();save();
  return true;
}
function finishTour(){
  time=0;pressed.clear();touch.clear();
  worldClock();sync();
}
function sync(){
  if(!s||mode!=='play'||KingVisit.active())return;
  if(!Fishing.active())window.Warehouse?.tidy(s);
  S.refresh();updateHUD();save();if(!Fishing.active())S.draw();
}
async function enter(imported=null){
  const next=imported||s;
  if(sleeping||!next)return;
  sleeping=true;
  const before=Homecoming.before(next);
  const {days,elapsed}=F.away(next);
  if(imported?fileLegacy:legacy&&legacy<5){Works.start(next);if(window.Ledger)Ledger.start(next)}
  Homecoming.after(next,before);
  const begin=$('.begin');
  begin.disabled=true;$('#enterText').textContent='正在回到山谷…';
  const prepared=await Air.prepare(next);
  begin.disabled=false;titleText();
  if(!prepared){
    sleeping=false;
    flash('这幅画面没能打开。'+(imported?'现有进度没有变化。':'请检查网络后重试。'),4300);return;
  }
  // 先确认新地点能画出来，再替换存档。旧进度和导入预览在此之前都可用。
  if(imported){
    Reunion.leave();Visiting.leave();s=imported;fileData=null;fileLegacy=false;invalid=false;stale=false;legacy=false;
    try{stored=localStorage.getItem(F.key)}catch(e){}
  }
  mode='play';screen='';viewing=false;selected=-1;lastPlace='';lastStop=null;
  $('#title').hidden=true;$('#world').hidden=false;
  pictures($('#hud'));P.bind(s);S.setState(s);setView(false);S.update(0,{x:0,y:0});S.draw();close();
  sleeping=false;sync();Reunion.refresh();
  const migrated=legacy;legacy=false;
  if(location.hash.startsWith('#rush=')){P.actions.rush();return}
  if(location.hash.startsWith('#trip=')){P.actions.guestCard();return}
  if(!storageGood)flash('这里无法自动存档，离开前请导出存档。',4500);
  else if(migrated)flash('欢迎回来，'+s.name+'。原来的存档还在。',2700);
  else if(days||elapsed*F.minuteMs>=120000)welcomeBack();
  else if(s.place==='cottage'&&F.dawn(s)){
    Nature.play('morning');flash('早安，'+s.name+'。'+(s.weather==='rain'?'今天不用浇水了。':'窗外传来鸡鸣声。'),2500);
  }else flash('欢迎回来，'+s.name+'。');
}
function welcomeBack(){
  if(viewing||!modal.hidden||Fishing.active()||sleeping||stale||!storageGood)return;
  S.welcome();
  if(!s.wandering)flash(Homecoming.greeting(s),2650);
}
function home(){
  Reunion.leave();Visiting.leave();Homecoming.clear();save();mode='title';close();$('#title').hidden=false;$('#world').hidden=true;
  $('.music').hidden=false;Nature.weather(false,0);titleText();
}
function form(isEdit){
  editing=isEdit;role=isEdit?s.role:'boy';
  prevName=isEdit?s.name:'';prevDog=isEdit?s.dog:'六一';
  show('profile',isEdit?'我和我的金毛':'谁要搬进小院？',
    '<div class="pieces">'+['boy','girl'].map(k=>btn('role','<canvas data-character="'+k+'"></canvas>'+(k==='boy'?'男孩':'女孩'),'choice'+(role===k?' on':''),k)).join('')+'</div>'+
    '<label class="field">你的名字<input id="yourName" maxlength="10" autocomplete="off" placeholder="小禾" value="'+html(prevName)+'"></label>'+
    '<label class="field"><span><img src="'+Opening.images.liuyi.img.src+'" alt="" class="avatar">金毛的名字</span><input id="dogName" autocomplete="off" maxlength="10" placeholder="六一" value="'+html(prevDog)+'"></label>'+
    btn('confirm',isEdit?'保存更改':'带六一回家','primary wide'));
  $('#dogName').addEventListener('input',()=>{if(!editing)$('[data-act="confirm"]').textContent='带'+F.cleanName($('#dogName').value,'六一')+'回家'});
}
function finishProfile(){
  const name=F.cleanName($('#yourName').value,'小禾'),dog=F.cleanName($('#dogName').value,'六一');
  if(editing){Object.assign(s,{name,dog,role});sync();close();flash('小院里有你，也有'+dog+'。')}
  else{s=F.create(role,name,dog);enter()}
}

function setView(v){
  if(v)S.cancelPlots();
  if(viewing&&!v&&S.restAt==='porch'&&Hearth.unread(s,0))flash('把今晚画在了手记里。',2300);
  viewing=v;S.quiet(v);$('#hud').hidden=v;$('.music').hidden=v;$('.back').hidden=!v;$('.take-photo').hidden=!v;
  if(!v){S.fit();updateHUD()}
}
function view(){close();setView(true);flash('轻点画面，就能回到日常。',1550)}
function rest(id){
  close();S.rest(id);Garden.rest(s);setView(true);save();flash('坐一会儿。轻点画面就能起身。',2100);
}
function endDinner(){
  restGuest=null;S.stop();S.fit();S.refresh();S.draw();
}
function tableScene(guest){
  clearTimeout(timer);$('#notice').hidden=true;
  restGuest=guest||'alone';
  S.rest('table');S.refresh();S.draw();
}
function photo(){
  Postcard.open(P.guide());
}
const defaults={
  yard:['seedBag','种子'],cottage:['pan','做饭'],meadow:['axe','庄园'],brook:['rod','钓鱼'],wood:['rod','钓鱼'],village:['hamper','赶集'],
  coast:['boat','海边'],works:['sawmill','工场'],garden:['blossom','花园'],lake:['boat','船屋'],ranch:['cow','牧场'],terrace:['sunflower','梯田'],wheat:['wheat','麦田'],kingdom:['crown','王城'],throne:['feast','宴会']
};
function updateHUD(){
  if(mode!=='play')return;
  const weather=F.snow(s)?'snow':s.weather==='rain'?'rain':F.night(s)>.52?'moon':'sun';
  if(prevWeather!==weather){$('#sun').innerHTML=icon(weather);prevWeather=weather}
  const set=(q,x)=>{const el=$(q);if(el.textContent!==String(x))el.textContent=x};
  set('#clock',F.clock(s)+' · '+F.skyName(s));set('#today',F.seasonName(s.day)+' · 第 '+s.day+' 天');set('#wallet',s.coins);
  $('#hud').classList.toggle('many',s.day>9||s.coins>999);
  $('#hud').classList.toggle('wealthy',s.coins>99999);
  const count=window.Haul?Haul.count(s):F.ids.reduce((n,k)=>n+F.available(s,k),0);
  const tool=$('.dock [data-act="bag"] canvas');
  if(tool.dataset.item!==Haul.icon(s)){
    tool.dataset.item=Haul.icon(s);art.picture(tool);
    tool.parentElement.childNodes[1].textContent=Haul.level(s)<=2?'背篓':Haul.title(s);
  }
  set('#count',count>99?'99+':count||'');
  const onStreet=s.place==='ranch'&&Countryside.street,shortcut=$('#quickWorkshop canvas');
  const pic=onStreet?'mail':'windmill';
  if(shortcut.dataset.item!==pic){shortcut.dataset.item=pic;art.picture(shortcut)}
  set('#quickWorkshop b',onStreet?'订单':'工坊');
  set('#batchCount',onStreet?'':Workshop.ready(s)||'');
  const news=P.journalNews();
  set('#mailCount',news.story?'有新信或新画':news.harvest?'有新收获':'');
  $('#mailCount').classList.toggle('harvest',!!news.harvest&&!news.story);
  if(s.place!==lastPlace){
    const [k,n]=defaults[s.place];
    const c=$('#context canvas');c.dataset.item=k;art.picture(c);set('#context b',n);
    $('#where').textContent=W.places[s.place].title;
    $('#world').setAttribute('aria-label',W.places[s.place].title);
    lastPlace=s.place;
  }
  if(s.place==='ranch'){
    set('#context b',Countryside.street?'工坊':'牧场');set('#where',Countryside.street?'工坊街':W.places.ranch.title);
  }
  const tip=s.place==='yard'&&Friends.visitor(s)?'有人来啦':s.place==='brook'&&Friends.ready(s)&&!Friends.lit(s)?'点亮溪桥':
    s.place==='cottage'&&!s.visited.includes('yard')?'和'+s.dog+'出门':
    s.place==='yard'&&!s.harvests&&s.plots.slice(0,6).some(F.ripe)?'摘下红番茄':
    s.place==='village'&&!s.sold&&count?'去卖收成':
    s.place==='wood'&&s.picked===0?'找一找野菇':'';
  set('#tip',s.wandering?'':tip);
  $('#rushQuick').hidden=s.wandering||!(s.place==='village'||s.place==='cottage'&&s.day<=3||s.place==='yard'&&!s.harvests);
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function travel(to,after,byFoot=false){
  if(sleeping||!F.places.includes(to))return;
  if((to==='kingdom'||to==='throne')&&!Crown.found(s)){P.actions.crown();return}
  const from=s.place,firstVisit=!s.visited.includes(to),street=from==='ranch'&&Countryside.street;
  close();S.stop();pressed.clear();setView(false);
  if(to===from&&!byFoot){after?.();return}
  sleeping=true;
  const fade=$('#fade');
  fade.classList.add('crossing');Nature.play(from==='cottage'||to==='cottage'?'door':'seed');
  const [ok]=await Promise.all([Air.prepare(s,to),delay(195)]);
  if(!ok){fade.classList.remove('crossing');sleeping=false;flash('画面还没准备好，稍后可以再来。');return}
  const [x,y]=W.arrival(from,to);
  F.travel(s,to,x,y);
  if(from!==to)lastStop={place:from,street};
  const found=from!==to&&Terrace.discover(s);
  S.setState(s,from);S.update(0,{x:0,y:0});S.draw();
  if(firstVisit&&to==='yard'&&!after&&!s.wandering)S.lookAt(W.plots[0][0]);
  sync();fade.classList.remove('crossing');
  sleeping=false;time=0;
  if(byFoot&&from==='village'&&to==='brook'){
    [s.x,s.y]=W.bridge.at(-1);
    S.trail(W.bridge.slice().reverse(),after);
  }else if(after)after();
  else if(found)flash('路边捡到一包'+Terrace.crops[found].name+'种子，收进梯田手册了。',3100);
  else if(to==='coast'&&firstVisit&&!s.wandering)flash('到了白帆渡口。点「海边」去逛逛。',2400);
  else if(to==='village'&&F.isFair(s))flash('今天赶集，农产和溪鲜每份多卖 2 枚金币。',2800);
  else if(to==='yard'&&Friends.visitor(s))flash(F.friend(s,Friends.visitor(s))+'在门口等你。');
  else if(to==='brook'&&Friends.together(s))flash('老乔给你留了一个钓位。');
}
function bedAction(i,k){
  const [a,b]=W.plotRange(s);if(!Number.isInteger(i)||i<a||i>=b)return;
  const [x,y]=S.plots[i],p=s.plots[i];
  if(!p&&!k){P.seeds(i);return}
  if(!k&&p.watered&&!F.ripe(p)){
    flash(F.data[p.id].name+'喝饱水了，现实中再过'+F.realTime((F.data[p.id].time-p.age)/2.2)+'就熟。');return;
  }
  function act(){
    S.work();
    if(k){
      if(F.plant(s,i,k)){S.text(x,y-42,'种下了'+F.data[k].name);Nature.play('seed')}
    }else{
      const n=s.bag[p.id],result=F.tend(s,i);
      if(result==='harvest'){
        S.cropLabel(i,'done',F.data[p.id].name+' +'+(s.bag[p.id]-n),'已入库 · 空 '+Warehouse.free(s)+' 格',1.6);
        Nature.play('harvest');
        Hearth.enjoy(s,'harvest',2);
      }
      if(result==='full'){
        const q=F.harvestPlan(s,i);
        S.cropLabel(i,'short',q.short?'仓库还差 '+q.short+' 格':'暂时收不下',F.data[p.id].name+'留在地里',2.8);
      }
      if(result==='water'){S.splash(x,y);S.text(x,y-60,'浇好水了','#e5fcff');Nature.play('water')}
    }
    sync();
  }
  if(k){
    const face=s.x>x?-1:1;
    S.go(x-face*48,y+79,act,face);
  }else if(!S.queuePlot(i,act)&&F.ripe(p))S.previewCrop(i);
}
async function beginFishing(id,order=null){
  if(!Angling.spots[id]||sleeping)return;
  const place=Angling.spots[id].place;
  if(s.place!==place){await travel(place,()=>beginFishing(id,order));return}
  close();S.stop();pressed.clear();sleeping=true;
  $('#fade').classList.add('crossing');
  const [ok]=await Promise.all([Air.prepare(s,'fishing-'+id),delay(190)]);
  if(ok){
    $('#world').hidden=true;$('.music').hidden=true;
    Fishing.open(s,id,{order,
      save,book:P.fishBook,help:P.fishHelp,spots:P.actions.spots,pier:P.actions.pier,playing:()=>modal.hidden&&!sleeping,
      exit(){
        $('#world').hidden=false;$('.music').hidden=false;
        [s.x,s.y]=W.ground(s,s.x,s.y);
        S.setState(s);S.update(0,{x:0,y:0});sync();time=0;
      }
    });
  }else flash('没读到水面，稍后再来试试。');
  $('#fade').classList.remove('crossing');sleeping=false;time=0;
  if(ok&&Friends.together(s)&&s.guest!=='angler'&&id==='dock'){
    if(F.addOnce(s.flags,'fishedTogether')){
      s.bonds.angler+=2;F.note(s,'和老乔并肩坐在白桦钓台。');
    }
    flash('老乔说，今天我们慢慢等。',1950);save();
  }
}
function way(kind,arg){
  if(sleeping||!s)return;
  if(kind!=='plot')S.cancelPlots();
  close();
  if(kind==='rareCare'){P.actions.rareCare(arg);return}
  if(kind==='chime'){Nature.play('bell');S.text(396,346,'叮铃','#fff9ce');return}
  if(kind==='plot'){bedAction(+arg);return}
  if(kind==='dog'){P.pet();return}
  if(kind==='photo'){photo();return}
  if(kind==='herd'||kind==='castlePlan'||kind==='shopfront'||kind==='pasture'||kind==='wild'){P.actions[kind](arg);return}
  if(kind==='find'){
    const a=S.finds.find(f=>f.key===arg);
    if(!a)return;
    const face=s.x>a.x?-1:1;
    S.go(a.x-52*face,a.y+19,()=>{
      const o=Life.gather(s,a.key);if(!o){if(Warehouse.free(s)<a.n)flash('仓库放不下，先留在这里。');return}
      if(Hearth.remember(s,o.id)){S.call();flash('手记里多了一张和'+s.dog+'的画。',2700)}
      S.work();Nature.play('harvest');S.text(o.x,o.y-72,F.data[o.id].name+' +'+o.n);sync();
    },face);
    return;
  }
  if(kind==='building'){P.building(arg);return}
  if(kind==='talk'){
    const who=S.people.find(p=>p.id===arg);
    if(!who){flash('朋友已经出门了，翻翻通讯录找找吧。');return}
    const d=s.x>who.x?-1:1;
    S.go(who.x-d*125,who.y+48,()=>P.talk(arg),d);return;
  }
  const q=S.resolveSign(kind+'-'+(arg||''));
  if(!q)return;
  if(kind==='fish')Air.prepare(s,'fishing-'+arg);
  if(kind==='travel')Air.prepare(s,arg);
  S.go(q.fx,q.fy,()=>{
    if(kind==='travel'){
      if(s.place==='brook'&&arg==='village')S.trail(W.bridge,()=>travel('village',null,true));
      else travel(arg,null,true);
    }else if(kind==='fish'){
      if(arg==='dock')S.trail(W.dock,()=>beginFishing(arg));
      else beginFishing(arg);
    }else if(kind==='sit')rest(s.place==='wood'?'forest':s.place==='lake'?'lake':'porch');
    else if(kind==='shop')P.market(arg);
    else if(kind==='clock')P.weather();
    else P.actions[kind]?.(arg);
  },q.x>q.fx?1:-1);
}
function checkOffline(worker,repair){
  return new Promise(resolve=>{
    const {port1,port2}=new MessageChannel();
    const end=ok=>{clearTimeout(fallback);port1.close();resolve(ok)};
    const fallback=setTimeout(()=>end(false),repair?120000:8000);
    port1.onmessage=e=>end(e.data==='busy'?'busy':e.data===true);
    try{worker.postMessage(repair?'valley-repair':'valley-check',[port2])}
    catch{end(false)}
  });
}
async function offlineNote(note,repair=false){
  if(!note?.isConnected)return;
  const say=(key,label)=>{
    if(note.isConnected){note.dataset.ready=key;note.innerHTML=label}
  };
  if(repair)say('busy','正在补齐离线版，请先保持联网。');
  try{
    const mgr=navigator.serviceWorker;
    let reg=await mgr.getRegistration();
    if(reg?.scope!==new URL('./',location.href).href)reg=null;
    if(repair){
      if(!reg){
        reg=await mgr.register('./sw.js');
        mgr.ready.then(next=>{
          if(next.scope===reg.scope)next.active?.postMessage('valley-prepare');
        }).catch(()=>{});
      }
      else if(!reg.installing&&!reg.waiting)await reg.update();
    }
    if(reg?.installing||reg?.active?.state==='activating'||!reg&&performance.now()<2300){
      say('busy','正在下载离线版，请先保持联网。');
      setTimeout(()=>offlineNote(note),850);
      return;
    }
    if(reg?.waiting)return say('next','新版已备好，关掉所有山谷页面再打开就能玩。');
    if(reg?.active){
      const ready=await checkOffline(reg.active,repair);
      if(ready===true)return say('yes','离线版已备好，断网也能玩。');
      if(ready==='busy'){
        say('busy','正在补齐离线画面，可以继续玩。');
        setTimeout(()=>offlineNote(note),1200);return;
      }
    }
  }catch{}
  say('no','离线版还没备好。'+btn('repairCache','联网重试','sub'));
}
function menu(){
  save();
  const status=!storageGood||stale?'当前无法自动保存，请导出进度。':'进度保存在当前浏览器。换设备前，先导出存档。';
  const support=location.protocol.startsWith('http')&&window.isSecureContext&&'serviceWorker' in navigator;
  const note=support?'<br><small id="cacheNote" role="status">正在检查离线版…</small>':'';
  show('menu','山谷手册','<p>'+status+note+'</p><div class="menu-grid">'+
    btn('help','玩法与操作')+btn('weather','时间与天气')+btn('change','我和金毛')+btn('signs',s.wandering?'显示路牌':'隐藏路牌')+
    btn('rush','赶集挑战')+btn('charter','星穗开拓册')+btn('ways','选一种过法')+btn('guestCard','交换旅行卡')+btn('meet','和好友相聚')+btn('travelAlbum','旅途相册')+btn('photo','制作明信片')+btn('view','静静看风景')+btn('export','导出存档')+btn('file','读入存档')+
    btn('full',document.fullscreenElement?'退出全屏':'全屏')+btn('home','返回封面')+'</div>'+btn('close','继续散步','primary wide'));
  if(support)offlineNote($('#cacheNote'));
}
function help(){
  show('help','刚搬来的一天',
    '<div class="note"><p>点地面散步，点人和物品互动。拖动画面看四周，双指或滚轮缩放。电脑也能用方向键、WASD 或空格收线。</p>'+
    '<p>按住成熟的菜能先看收成和空位，松手收菜，划开取消。点空地选种子，浇水会长得快些。换季也不会毁掉收成。</p>'+
    '<p>鸡群和小猪的食槽能备三天粮。去风车牧场点「巡牧」，幼崽加餐会早一天长大，成年牛、羊、白鸭和羊驼加餐能多收一份。</p>'+
    '<p>底栏的「工坊」能直接到工坊街，数字是待领批次。订单和配方里，点缺少的材料可以查看来源。</p>'+
    '<p>收成自动入库，周转区的东西能直接用。点背篓留菜，或去仓库把不想卖的收成转到保管区。点上方地名就能换地方。</p>'+
    '<p>从白帆渡口乘船，点红旗驶向浮标。到站后可以撒网、收网。船越大，每天能捕的趟数越多，网越大，每趟带回的海鲜越多。看风景不限次数。</p>'+
    '<p>点上方地名，能看到附近所有去处。打开手记，翻到「等一树花开」，在山坡种树、画小鹿，或看看邻居寄来的礼物。伙伴里能领养橘猫。</p>'+
    '<p>在手记里进牧场领第一只小鸡，到云上梯田种向日葵。手磨能做饲料，攒够建材还能开工坊、盖城堡。种子、订单和成熟的花都可以等你。</p>'+
    '<p>手记里的「国王的家」可以看满级庄园。点「经营账本」看收支，去山麓工场做建材。选好钓位，随时能下竿，每天带走几条由钓位等级决定。</p>'+
    '<p>从溪桥去星镜湖，可以划船、看星图。去「伙伴」找好友，用同一家庭网络相聚，或交换旅行卡。</p>'+
    '<p>按右下角的小窗藏起菜单，再点画面就能回来。点左上角看预报，谷里的一天相当于现实 8 小时。</p></div>'+
    controls(btn('menu','返回手册'),btn('map','打开地图','primary')));
}
function exportSave(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'})),a=document.createElement('a');
  a.download='晚风谷-第'+s.day+'天-'+Date.now()+'.json';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('#file').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;fileData=null;
  try{
    if(f.size>320000)throw Error();
    const raw=JSON.parse(await f.text());fileData=F.validate(raw);fileLegacy=raw.v<5;
    show('restore','回到这座小院？','<p>'+html(fileData.name)+'和'+html(fileData.dog)+' · 第 '+fileData.day+' 天 · '+fileData.coins+' 金币</p>'+
      '<p>读入后会替换当前进度。'+(s?'需要保留的话，可以先导出。':'')+'</p>'+
      controls(s?btn('export','先导出当前进度'):'',btn('restore','确认读入','primary')));
  }catch(_){flash('没有读到完整的晚风谷存档，原进度没有变化。',4000)}
});

const commands={
  ...P.actions,close,menu,help,repairCache:()=>offlineNote($('#cacheNote'),true),change:()=>form(true),home,photo,
  start(){
    Nature.start();
    if(!ready){flash('正在打开院门，请稍等片刻。');return}
    if(invalid){show('bad','存档暂时无法打开','<p>原存档已保留。可以从导出的文件恢复进度。</p>'+btn('file','选择存档文件'));return}
    s?enter():form(false);
  },
  sound(){
    sound=!sound;Nature.set(sound);Nature.start();soundIcon();
    try{localStorage.setItem(F.key+'.audio',sound?'1':'0')}catch(e){}
    flash(sound?'听听山谷的声音':'已静音',1250);
  },
  role(id){role=id;$$('.choice').forEach(el=>el.classList.toggle('on',el.dataset.id===id))},
  confirm:finishProfile,file(){Nature.start();$('#file').click()},export:exportSave,
  restore(){
    if(fileData)enter(fileData);
  },
  prev(){S.shift(-1)},next(){S.shift(1)},view,leaveView(){setView(false)},
  quickWorkshop(){
    if(s.place==='ranch'&&Countryside.street)P.actions.orderBoard();
    else P.actions.route('shop');
  },
  way(key){const q=S.resolveSign(key);if(q)way(q.kind,q.arg)},
  signs(){s.wandering=!s.wandering;close();sync();flash(s.wandering?'路牌藏起来了。点上方地名也能找路。':'路牌放回来了。')},
  tutorial(){
    if(s.place==='cottage')way('travel','yard');
    else if(s.place==='yard'){
      if(Friends.visitor(s))way('talk',Friends.visitor(s));
      else{const i=s.plots.slice(0,6).findIndex(F.ripe);if(i>=0)bedAction(i)}
    }else if(s.place==='village')way('shop','sell');
    else if(s.place==='brook')P.actions.story();
    else if(s.place==='wood'&&S.finds.length)way('find',S.finds[0].key);
  },
  async full(){
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();close()}
    catch(e){flash('当前浏览器不支持全屏，可横握手机游玩。')}
  }
};
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-act]');
  if(!el||el.disabled||sleeping||KingVisit.active()&&el.dataset.act!=='close')return;
  const id=el.dataset.act;
  if(!modal.hidden&&!panel.contains(el))return;
  worldClock();if(!el.isConnected)return;
  if(screen==='journal'&&id!=='bookJump'&&id!=='close'){
    bookmark={act:id,id:el.dataset.id,offset:el.getBoundingClientRect().top-panel.getBoundingClientRect().top};
  }
  if(id!=='sound')Nature.play('click');
  if(Object.hasOwn(commands,id))commands[id](el.dataset.id);
  if(mode==='play'&&id!=='restore'){updateHUD();save()}
});
modal.addEventListener('click',e=>{if(!sleeping&&e.target===modal)close()});
function tap(x,y){
  if(viewing){setView(false);return}
  const [kind,id]=S.pick(x,y);
  if(kind==='walk')S.go(x,y);
  else way(kind,id);
}
const touch=new Map();let moved=false,pinch=0;
function span(){let [a,b]=touch.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
// iOS WebKit 会在手指抬起后把合成的点击交给刚弹出的面板。画布只用 Pointer Events。
canvas.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
canvas.addEventListener('pointerdown',e=>{
  if(sleeping||!modal.hidden||KingVisit.active())return;
  canvas.setPointerCapture(e.pointerId);
  touch.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY});moved=touch.size>1;
  if(moved)S.hideCrop();
  else if(!viewing&&mode==='play'&&['yard','meadow'].includes(s.place)){
    const [kind,i]=S.pick(...S.point(e.clientX,e.clientY));
    if(kind==='plot'&&F.ripe(s.plots[i])){
      // 手指按住时镜头可能还在移动。松开只处理按下的原畦，不误种已经收空的地。
      Object.assign(touch.get(e.pointerId),{i,plant:s.plots[i]});S.previewCrop(i);
    }
  }
  if(touch.size===2)pinch=S.zoom/span();
});
canvas.addEventListener('pointermove',e=>{
  const a=touch.get(e.pointerId);if(!a)return;
  const dx=e.clientX-a.x,dy=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;
  if(Math.hypot(a.x0-a.x,a.y0-a.y)>9){moved=true;S.hideCrop()}
  if(touch.size===2){const [u,v]=touch.values();S.magnify(pinch*span(),(u.x+v.x)/2,(u.y+v.y)/2)}
  else if(moved)S.pan(dx,dy);
});
canvas.addEventListener('pointerup',e=>{
  const a=touch.get(e.pointerId);if(!a)return;
  touch.delete(e.pointerId);
  if(moved||sleeping||!modal.hidden||Math.hypot(a.x0-e.clientX,a.y0-e.clientY)>9){S.hideCrop();return}
  if(a.plant){
    if(s.plots[a.i]===a.plant&&F.ripe(a.plant)&&!viewing)way('plot',a.i);
  }else tap(...S.point(e.clientX,e.clientY));
});
canvas.addEventListener('pointercancel',e=>{touch.delete(e.pointerId);moved=true;S.hideCrop()});
canvas.addEventListener('wheel',e=>{if(KingVisit.active())return;e.preventDefault();S.magnify(S.zoom*Math.exp(-e.deltaY*.001),e.clientX,e.clientY)},{passive:false});

document.addEventListener('keydown',e=>{
  if(sleeping||KingVisit.active()&&modal.hidden)return;
  if(Fishing.active()&&modal.hidden){Fishing.key(e);return}
  if(e.key==='Escape'){if(!modal.hidden)close();else if(viewing)setView(false);else if(mode==='play')menu();return}
  if(!modal.hidden){
    if(e.key==='Enter'&&screen==='profile'&&e.target.matches('input'))finishProfile();
    if(e.key==='Tab'){
      const nodes=[...panel.querySelectorAll('button:not(:disabled),a,input,summary')].filter(n=>n.getClientRects().length);
      if(!nodes.length)return;
      if(e.shiftKey&&[panel,nodes[0]].includes(document.activeElement)){e.preventDefault();nodes.at(-1).focus()}
      else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus()}
    }
    return;
  }
  if(mode!=='play')return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){
    e.preventDefault();if(viewing)setView(false);pressed.add(e.code);
  }
  if(!e.repeat&&!viewing&&e.code==='KeyM')P.actions.map();
  if(!e.repeat&&!viewing&&e.code==='KeyB')P.actions.bag();
});
document.addEventListener('keyup',e=>pressed.delete(e.code));
window.addEventListener('blur',()=>{pressed.clear();touch.clear();save()});
function hide(){
  if(!suspended){save();suspended=true}
  S.cancelPlots();
  time=0;pressed.clear();touch.clear();
}
function resume(){
  if(!suspended||document.hidden)return;suspended=false;time=0;
  if(mode!=='play'||!s||KingVisit.active())return;
  const before=Homecoming.before(s);
  worldClock(true);Homecoming.after(s,before);
  if(screen==='journal')P.actions.journal();
  sync();
  if(before)welcomeBack();
}
document.addEventListener('visibilitychange',()=>document.hidden?hide():resume());
window.addEventListener('pagehide',hide);window.addEventListener('pageshow',resume);
if(window.visualViewport){
  const vv=window.visualViewport;
  vv.addEventListener('resize',()=>{
    if(modal.hidden)return;
    modal.style.height=vv.height+'px';
    if(document.activeElement?.matches('input'))document.activeElement.scrollIntoView({block:'center'});
  });
}
// 山谷时钟按实际毫秒推进。动画只取短帧；阅读、钓鱼、切后台都不能重置或拨快日期。
function worldClock(resuming=false){
  if(mode!=='play'||!s||suspended||KingVisit.active())return;
  const before=Math.floor(s.minute),hour=Math.floor(s.minute/60),second=Math.floor(s.minute*F.minuteMs/1000);
  const {days}=F.away(s);
  if((screen==='rare'||screen==='rareCare')&&second!==Math.floor(s.minute*F.minuteMs/1000)){
    const next=panel.querySelector('[data-next-meal]');
    if(next)next.textContent=F.realTime(1440-s.minute);
  }
  if(days||before!==Math.floor(s.minute)){
    const note=$('#worldClock');
    if(note)note.textContent=F.clock(s)+'　离午夜还有 '+F.realTime(1440-s.minute);
    if(screen==='story'&&(days||F.inHours({minute:before},'bridge')!==F.inHours(s,'bridge')))P.actions.story();
    if(screen==='lake'&&(days||F.inHours({minute:before},'lake')!==F.inHours(s,'lake')))P.actions.lake();
    if(!modal.hidden)for(const el of panel.querySelectorAll('[data-hours]')){
      el.textContent=F.localWindow(s,el.dataset.hours,Date.now(),Number(el.dataset.round||0));
    }
    if(days){
      // 过午夜旧货价和确认数量可能失效，回到场景后再选，保留输入中的信件和小游戏。
      if(screen==='journal')P.actions.journal();
      if(!modal.hidden&&screen==='rare')P.actions.rare();
      if(!modal.hidden&&screen==='rareCare'&&!$('#rareName'))P.actions.rareCare(panel.querySelector('[data-rare-id]')?.dataset.rareId);
      // 跨日后重新按当前动物生成动作。改名、领养等输入页不重画。
      if(!modal.hidden){
        if(['ranch','ranchRound','pasture','friends','workshop','orderBoard'].includes(screen))P.actions[screen]();
        else if(screen==='pen')P.actions.pen(panel.querySelector('[data-pen-kind]')?.dataset.penKind);
        else if(screen==='herd')P.actions.herd(panel.querySelector('[data-herd-id]')?.dataset.herdId);
        else if(/^pasture-(cow|sheep|cat)$/.test(screen))P.actions.pasture(screen.slice(8));
        else if(screen==='orderList')P.actions.orderList(panel.querySelector('[data-customer]')?.dataset.customer);
      }
      if(!modal.hidden&&/^(market-|daily|orderPreview|sellCheck|pasture-market|quotes|terraceCrop|shopStore|wheatStore|weather|haul|bag|recipe|coop|warehouse|outlook|tomorrowField|packLook)/.test(screen))close();
      if(screen==='seaGear'||screen==='coast')P.actions[screen]();
      S.stop();S.refresh();updateHUD();
      if(!resuming&&!viewing&&!s.wandering&&modal.hidden&&!Fishing.active())flash('山谷到了第 '+s.day+' 天，卖货加成和捕鱼名额都恢复了。',3000);
    }else if(s.place==='village'&&hour!==Math.floor(s.minute/60)&&!Fishing.active())Nature.play('bell');
    save();
  }
}
const gentle=window.matchMedia('(prefers-reduced-motion: reduce)');
function crewActive(){
  if(gentle.matches||sleeping||!modal.hidden)return false;
  if(s.place==='works')return Works.ids.some(id=>Works.staffed(s,id)&&!Works.full(s,id));
  if(s.place!=='ranch'||!Countryside.street)return false;
  const now=Workshop.stamp(s);
  return Workshop.stations.some(id=>s.workshop.jobs[id].some(q=>q.start<=now&&now<q.end));
}
function loop(now){
  if(mode==='play'&&!document.hidden&&ready&&!KingVisit.active()){
    const dt=Math.min(.18,Math.max(0,(now-(time||now))/1000));
    if(dt>((Fishing.active()||crewActive())?.014:.029)||!time){
      time=now;
      worldClock();
      if(!sleeping&&modal.hidden){
        keys.x=Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft'));
        keys.y=Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-Number(pressed.has('KeyW')||pressed.has('ArrowUp'));
        if(Fishing.active())Fishing.frame(dt);
        else{
          // 抚摸、叼球和门廊的萤火虫要到动作结束时才记入手记。
          // 当场存好，别让玩家刚看到这份回忆就关掉页面时还得等下一次自动存档。
          const season=F.season(s.day),before=s.keepsakes[season],pets=s.pet;
          S.update(dt,keys);
          if(s.pet!==pets||s.keepsakes[season]!==before)save();
          if(statusAt<now){statusAt=now+260;updateHUD()}
          if(!Fishing.active())S.draw();
        }
        saveTicks+=dt;if(saveTicks>4)save();
        Nature.weather(s.weather==='rain'&&!F.snow(s),F.night(s),Fishing.active()?'water':s.place);
      }
    }
  }else time=0;
  requestAnimationFrame(loop);
}
load();
Promise.all([Opening.ready,art.ready,Actors.ready,S.ready]).then(()=>{
  if(openingError||!Opening.ready){retryEntry();return}
  ready=true;Opening.finish(true);titleText();$('.begin').disabled=false;
  requestAnimationFrame(loop);
}).catch(retryEntry);
})();
