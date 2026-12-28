(() => {
'use strict';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const F=Farm, S=Scene, art=Produce, canvas=$('#yard'), panel=$('#panel'), modal=$('#modal');
const paths={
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
  ready=false,sound=true,timer,sleeping=false,saveTicks=0,storageGood=true,stale=false,screen='',prevWeather='',lastClock='',prevName='',prevDog='',time=0;
const pressed=new Set(), keys={x:0,y:0};
const html=x=>String(x).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const btn=(id,label,cls='soft',arg='',off=false)=>'<button data-act="'+id+'" data-id="'+arg+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>';
const item=k=>'<canvas data-item="'+k+'"></canvas>';
const controls=(...args)=>'<div class="controls">'+args.join('')+'</div>';
const row=(pic,title,info,end)=>'<div class="row">'+pic+'<div class="desc">'+title+'<small>'+info+'</small></div>'+end+'</div>';
function pictures(scope=document){
  scope.querySelectorAll('[data-item]').forEach(c=>{
    c.width=128;c.height=128;
    const id=c.dataset.item;
    if(id==='hen')Actors.draw(c.getContext('2d'),'hen',64,117,107,'idle',-1,2);
    else art.draw(c.getContext('2d'),id,3,64,122,117,117);
  });
  scope.querySelectorAll('[data-character]').forEach(c=>{
    c.width=165;c.height=372;
    Actors.draw(c.getContext('2d'),c.dataset.character,82,357,342,'idle',c.dataset.character==='boy'?1:-1,0);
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
  try{sound=localStorage.getItem(F.key+'.audio')!=='0';stored=localStorage.getItem(F.key)}
  catch(e){storageGood=false}
  Nature.set(sound);soundIcon();
  if(stored){
    try{s=F.validate(JSON.parse(stored))}
    catch(e){invalid=true}
  }
  titleText();
}
function titleText(){
  $('#enterText').textContent=invalid?'恢复存档':s?'回到小院':'走进山谷';
  $('#motto').textContent=s?s.name+'，'+s.dog+'在院子里等你。':'愿你在这里，过上自己喜欢的生活。';
}
function save(){
  if(!s||mode!=='play'||invalid||stale)return;
  try{
    if(stored!==localStorage.getItem(F.key)){
      stale=true;flash('另一个窗口更新了存档，请在手册中导出当前进度。',5500);return;
    }
    const text=JSON.stringify(s);
    localStorage.setItem(F.key,text);stored=text;storageGood=true;saveTicks=0;
  }catch(e){if(storageGood)flash('浏览器未能保存，请用手册导出存档。',4200);storageGood=false}
}
function show(id,title,body){
  screen=id;pressed.clear();modal.hidden=false;
  panel.innerHTML=btn('close',icon('close'),'close')+'<h2>'+html(title)+'</h2>'+body;
  panel.querySelector('.close').setAttribute('aria-label','关闭');
  panel.setAttribute('aria-label',title);panel.scrollTop=0;pictures(panel);
  panel.focus({preventScroll:true});
}
function close(){modal.hidden=true;modal.style.height='';screen='';panel.innerHTML='';updateHUD()}
function enter(){
  mode='play';screen='';viewing=false;selected=-1;
  $('#title').hidden=true;$('#world').hidden=false;
  S.setState(s);setView(false);S.draw();close();save();
  if(!storageGood)flash('这里无法自动存档，离开前请导出存档。',4500);
  else flash('欢迎回家，'+s.name+'。');
}
function home(){
  save();mode='title';close();$('#title').hidden=false;$('#world').hidden=true;
  $('.music').hidden=false;Nature.weather(false,0);titleText();
}
function form(isEdit){
  editing=isEdit;role=isEdit?s.role:'boy';
  prevName=isEdit?s.name:'';prevDog=isEdit?s.dog:'六一';
  show('profile',isEdit?'我和我的金毛':'谁要搬进小院？',
    '<div class="pieces">'+['boy','girl'].map(k=>btn('role','<canvas data-character="'+k+'"></canvas>'+(k==='boy'?'男孩':'女孩'),'choice'+(role===k?' on':''),k)).join('')+'</div>'+
    '<label class="field">你的名字<input id="yourName" maxlength="10" autocomplete="off" placeholder="小禾" value="'+html(prevName)+'"></label>'+
    '<label class="field"><span><img src="assets/liuyi.png" alt="" class="avatar">金毛的名字</span><input id="dogName" autocomplete="off" maxlength="10" placeholder="六一" value="'+html(prevDog)+'"></label>'+
    btn('confirm',isEdit?'保存更改':'带六一回家','primary wide'));
  $('#dogName').addEventListener('input',()=>{if(!editing)$('[data-act="confirm"]').textContent='带'+F.cleanName($('#dogName').value,'六一')+'回家'});
}
function finishProfile(){
  const name=F.cleanName($('#yourName').value,'小禾'),dog=F.cleanName($('#dogName').value,'六一');
  if(editing){Object.assign(s,{name,dog,role});save();close();flash('小院里有你，也有'+dog+'。')}
  else{s=F.create(role,name,dog);enter()}
}
function setView(v){
  viewing=v;S.quiet(v);$('#hud').hidden=v;$('.music').hidden=v;$('.back').hidden=!v;
  if(!v)S.fit();
}
function updateHUD(){
  if(mode!=='play')return;
  const stamp=F.clock(s),weather=s.weather==='rain'?'rain':F.night(s)>.52?'moon':'sun';
  if(prevWeather!==weather){$('#sun').innerHTML=icon(weather);prevWeather=weather}
  if(lastClock!==stamp||$('#clock').dataset.weather!==weather){
    $('#clock').textContent=stamp+' · '+({sun:'晴',rain:'小雨',moon:'夜晚'})[weather];
    $('#clock').dataset.weather=weather;lastClock=stamp;
  }
  const set=(q,x)=>{if($(q).textContent!==String(x))$(q).textContent=x};
  set('#today','初夏 · 第 '+s.day+' 天');set('#wallet',s.coins);
  set('#count',F.ids.reduce((n,k)=>n+s.bag[k],0)||'');
  const tip=(s.seen||s.harvests&&s.sold&&s.plots.every(Boolean))?'':!s.harvests?'点红番茄，摘下来':!s.sold?'去集市卖菜':'点空地，种下种子';
  set('#tip',tip);
}
function seedList(i=-1){
  selected=i;
  const body=F.crops.map(k=>row(item(k),F.data[k].name+' × '+s.seeds[k],
    '收获 2 份 · 每份 '+F.data[k].sale+' 金币',
    s.seeds[k]?btn('plant','播种','primary',k):btn('market','去买'))).join('');
  show('seeds',i===-1?'我的种子':'这块地种什么？',body+
    '<p>'+(i<0?'选好种子，自动种在第一块空地。':'浇水能让它长快些。忘了浇，也会有收获。')+'</p>'+btn('market','去集市补种子'));
}
function sellRows(){
  return F.ids.filter(k=>s.bag[k]).map(k=>row(item(k),F.data[k].name+' × '+s.bag[k],
    '每份 '+F.data[k].sale+' 金币',btn('sell','卖 '+s.bag[k]*F.data[k].sale+' 金币','soft',k))).join('')||
    '<p>篮子空空的。去摘些菜，或看看鸡舍吧。</p>';
}
const sellBtn=()=>btn('sell','全部卖出 · '+F.value(s)+' 金币','primary wide','all',!F.value(s));
function bag(){
  show('bag','我的菜篮',sellRows()+(F.value(s)?sellBtn():'')+
    controls(btn('market','逛集市'),btn('coop','去鸡舍')));
}
function market(tab='buy'){
  const tabs='<div class="tabs">'+[['buy','买种子'],['sell','卖收成'],['yard','小院添置']].map(([k,n])=>btn('tab',n,k===tab?'on':'',k)).join('')+'</div>';
  const dec=['栅栏边的花丛','彩旗','夜晚的灯串'];
  let content='';
  if(tab==='buy')content=F.crops.map(k=>row(item(k),F.data[k].name,
    '还有 '+s.seeds[k]+' 粒 · 收获可卖 '+F.data[k].sale*2+' 金币',
    btn('buy',F.data[k].price+' 金币买 1 粒','primary',k,s.coins<F.data[k].price))).join('');
  if(tab==='sell')content=sellRows()+sellBtn();
  if(tab==='yard')content=row(item('hen'),'母鸡','已有 '+s.hens+' 只 · 每天各下一个蛋',
    btn('hen',s.hens===5?'鸡舍已满':'28 金币','primary','',s.hens===5||s.coins<28))+
    dec.map((n,i)=>row('<i>'+icon(i===2?'moon':i===0?'sun':'home')+'</i>',n,
    s.decor>i?'已经布置好':s.decor===i?'买下就能在院子里看见':'先添置'+dec[i-1],btn('decor',s.decor>i?'已拥有':(12+i*16)+' 金币','soft',i,s.decor!==i||s.coins<12+i*16))).join('');
  show('market'+tab,'溪畔集市 · '+s.coins+' 金币',tabs+content);
}
function animalPage(){
  show('animals','院子里的伙伴',
    row('<img class="avatar" style="width:63px;height:63px" src="assets/liuyi.png" alt="金毛">',html(s.dog),'金毛寻回犬',btn('dog','陪它玩','primary'))+
    row(item('hen'),'母鸡 × '+s.hens,'鸡窝里有 '+s.eggs+' 枚蛋',btn('coop','去鸡舍','primary'))+
    controls(btn('change','换角色或改名')));
}
function pet(){
  show('dog',s.dog,'<img class="avatar" src="assets/liuyi.png" alt="金毛小像">'+
    '<p>'+html(s.dog)+'歪了歪脑袋，尾巴摇个不停。</p>'+
    controls(btn('pat','摸摸头','primary'),btn('ball','扔个球'),btn('call','到我身边'))+
    '<div class="sub">一起玩过 '+s.pet+' 次</div>');
}
function coop(){
  show('coop','小鸡舍',row(item('hen'),s.hens+' 只母鸡',s.fed?'今天吃得饱饱的。':'谷粒备好了，喂鸡能多收一轮蛋。',btn('feed',s.fed?'喂过了':'撒谷粒','soft','',s.fed))+
    row(item('egg'),'鸡蛋 × '+s.eggs,'每天清早会有新的鸡蛋。',btn('collect','捡鸡蛋','primary','',!s.eggs))+
    controls(btn('bag','我的菜篮'),btn('tab','再养一只','soft','yard')));
}
function weather(){
  show('weather','窗外的天气','<p>现在是第 '+s.day+' 天，'+F.clock(s)+'。</p><p>下雨时，雨水会浇透院子里的每一块菜地。</p>'+
    controls(btn('sky',icon('sun')+' 晴天',s.weather==='sun'?'primary':'soft','sun'),btn('sky',icon('rain')+' 小雨',s.weather==='rain'?'primary':'soft','rain'))+
    controls(btn('evening','等到傍晚'),btn('sleep','睡到明早')));
}
function house(){
  show('house',s.name+'的小屋','<p>今天是搬来的第 '+s.day+' 天。<br>已经收过 '+s.harvests+' 茬菜，和'+html(s.dog)+'玩了 '+s.pet+' 次。</p>'+
    '<div class="note"><p>睡一晚，菜就熟了。鸡舍里也会多几枚蛋。</p></div>'+
    controls(btn('sleep','睡到明早','primary'),btn('view','坐下看风景'))+controls(btn('change','换角色或改名'),btn('weather','看看天气')));
}
function menu(){
  save();
  const status=!storageGood||stale?'当前无法自动保存，请导出进度。':'进度自动保存在当前浏览器。换设备前请先导出。';
  show('menu','小院手册','<p>'+status+'</p><div class="menu-grid">'+
    btn('help','怎么玩')+btn('weather','天气与时间')+btn('change','角色与金毛')+btn('view','静静看风景')+
    btn('export','导出存档')+btn('file','导入存档')+btn('full',document.fullscreenElement?'退出全屏':'全屏')+btn('home','返回封面')+'</div>'+btn('close','继续散步','primary wide'));
}
function help(){
  show('help','在晚风谷的第一天',
    '<div class="note"><p>轻点草地就能散步。用两根手指或鼠标滚轮拉近看，拖动画面能环顾四周。</p>'+
    '<p>点空菜畦选种子，点小苗浇水，等它闪起金光就能摘了。摘下来的菜和捡到的蛋都可以去集市卖。</p>'+
    '<p>轻点金毛和鸡舍，或从下方的伙伴去找它们。小屋可以睡到明早，左上角可以换天气。</p>'+
    '<p>晚上十一点会进入新的一天。离开游戏时，小院的时光会停下来。</p></div>'+controls(btn('menu','返回手册'),btn('close','我去试试','primary')));
}
function bedAction(i,k){
  const [x,y]=S.plots[i],p=s.plots[i];
  if(!p&&!k){seedList(i);return}
  if(!k&&p.watered&&!F.ripe(p)){
    flash(F.data[p.id].name+'喝饱水了，还有约 '+Math.ceil((F.data[p.id].time-p.age)/2.2)+' 秒。');return;
  }
  const face=i%3===2?-1:i%3===0?1:s.x>x?-1:1;
  S.go(x-face*83,y+36,()=>{
    S.work();
    if(k){
      if(F.plant(s,i,k)){s.seen=1;S.text(x,y-42,'种下了'+F.data[k].name);Nature.play('seed')}
    }else{
      const result=F.tend(s,i);
      if(result==='harvest'){S.text(x,y-61,F.data[p.id].name+' +2');Nature.play('harvest')}
      if(result==='water'){S.splash(x,y);S.text(x,y-60,'浇好水了','#e5fcff');Nature.play('water')}
    }
    save();updateHUD();
  },face);
}
function sleep(){
  if(sleeping)return;
  close();S.stop();sleeping=true;Nature.play('sleep');$('#fade').classList.add('sleep');
  setTimeout(()=>{F.newDay(s);s.x=433;s.y=557;S.setState(s);S.update(0,keys);S.draw();save();updateHUD()},520);
  setTimeout(()=>{sleeping=false;$('#fade').classList.remove('sleep');flash(s.weather==='rain'?'清早下起了小雨，菜地已经浇好。':'早安，去看看今天的收成吧。')},1140);
}
function exportSave(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'})),a=document.createElement('a');
  a.download='晚风谷-第'+s.day+'天-'+Date.now()+'.json';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('#file').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    if(f.size>200000)throw Error();
    fileData=F.validate(JSON.parse(await f.text()));
    show('restore','回到这座小院？','<p>'+html(fileData.name)+'和'+html(fileData.dog)+' · 第 '+fileData.day+' 天 · '+fileData.coins+' 金币</p>'+
      '<p>读入后会替换当前进度。'+(s?'需要保留的话，可以先导出。':'')+'</p>'+
      controls(s?btn('export','先导出当前进度'):'',btn('restore','确认读入','primary')));
  }catch(_){flash('没有读到完整的晚风谷存档，原进度没有变化。',4000)}
});
const commands={
  close,menu,market:()=>market(),help,house,weather,animals:animalPage,coop,bag,dog:pet,change:()=>form(true),home,sleep,
  start(){
    Nature.start();
    if(!ready){flash('正在打开院门，请稍等片刻。');return}
    if(invalid){show('bad','存档暂时无法打开','<p>原存档已保留。可以从导出的文件恢复进度。</p>'+btn('file','选择存档文件'));return}
    s?enter():form(false);
  },
  sound(){
    sound=!sound;Nature.set(sound);Nature.start();soundIcon();
    try{localStorage.setItem(F.key+'.audio',sound?'1':'0')}catch(e){}
    flash(sound?'听听山谷的声音':'已静音',1200);
  },
  role(id){role=id;$$('.choice').forEach(el=>el.classList.toggle('on',el.dataset.id===id))},
  confirm:finishProfile,file(){Nature.start();$('#file').click()},export:exportSave,
  restore(){
    if(!fileData)return;
    s=fileData;fileData=null;invalid=false;stale=false;
    try{stored=localStorage.getItem(F.key)}catch(e){}
    enter();
  },
  prev(){S.shift(-1)},next(){S.shift(1)},
  view(){close();setView(true);flash('轻点画面，回到小院。',1500)},leaveView(){setView(false)},
  tab(id){market(id)},
  buy(id){if(F.buy(s,id)){Nature.play('coins');market('buy');flash('买到了'+F.data[id].name+'种子。',1100)}},
  sell(id){const v=F.sell(s,id);if(v){Nature.play('coins');if(screen==='bag')bag();else market('sell');flash('收到了 '+v+' 枚金币。')}},
  seeds(){seedList()},
  plant(id){
    let i=selected<0?s.plots.indexOf(null):selected;
    if(i<0){flash('菜畦都种满了，等下一次收获吧。');return}
    close();bedAction(i,id);
  },
  decor(id){
    const price=12+16*s.decor;
    if(Number(id)!==s.decor||s.decor>=3||s.coins<price)return;
    s.coins-=price;s.decor++;Nature.play('coins');close();flash('去看看栅栏边的新变化。');
  },
  hen(){if(s.coins>=28&&s.hens<5){s.coins-=28;s.hens++;Nature.play('coins');close();flash('新的小母鸡到家了。')}},
  feed(){if(F.feed(s)){coop();flash('小鸡们都跑来吃谷粒了。');Nature.play('seed')}},
  collect(){const n=F.collect(s);if(n){Nature.play('egg');close();flash('捡了 '+n+' 枚鸡蛋，放进了菜篮。')}},
  pat(){close();S.pat()},call(){close();S.call();flash(s.dog+'，到这儿来。')},ball(){close();S.fetchBall();Nature.play('seed')},
  sky(k){s.weather=k;close();flash(k==='rain'?'听，雨落在屋檐上。':'云散了，天放晴了。')},
  evening(){s.minute=Math.max(s.minute,18*60+50);close();flash('晚风吹过了院子。')},
  tutorial(){if(!s.harvests){const i=s.plots.findIndex(F.ripe);if(i>=0)bedAction(i);else help()}else if(!s.sold)market('sell');else seedList()},
  async full(){
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();close()}
    catch(e){flash('当前浏览器不支持全屏，可横握手机游玩。')}
  }
};
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-act]');
  if(!el||el.disabled||sleeping)return;
  const id=el.dataset.act;
  if(!modal.hidden&&!panel.contains(el))return;
  if(id!=='sound')Nature.play('click');
  commands[id]?.(el.dataset.id);
  if(mode==='play'){updateHUD();save()}
});
modal.addEventListener('click',e=>{if(e.target===modal)close()});
function tap(x,y){
  if(viewing){setView(false);return}
  const [where,i]=S.pick(x,y);
  if(where==='dog')pet();
  if(where==='home')house();
  if(where==='coop')coop();
  if(where==='market')market();
  if(where==='plot')bedAction(i);
  if(where==='walk')S.go(x,y);
}
const touch=new Map();let moved=false,pinch=0;
function span(){let [a,b]=touch.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
canvas.addEventListener('pointerdown',e=>{
  if(sleeping||!modal.hidden)return;
  canvas.setPointerCapture(e.pointerId);
  touch.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY});moved=touch.size>1;
  if(touch.size===2)pinch=S.zoom/span();
});
canvas.addEventListener('pointermove',e=>{
  const a=touch.get(e.pointerId);if(!a)return;
  const dx=e.clientX-a.x,dy=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;
  if(Math.hypot(a.x0-a.x,a.y0-a.y)>9)moved=true;
  if(touch.size===2){const [u,v]=touch.values();S.magnify(pinch*span(),(u.x+v.x)/2,(u.y+v.y)/2)}
  else if(moved)S.pan(dx,dy);
});
canvas.addEventListener('pointerup',e=>{
  if(!touch.has(e.pointerId))return;
  touch.delete(e.pointerId);
  if(!moved&&!sleeping&&modal.hidden)tap(...S.point(e.clientX,e.clientY));
});
canvas.addEventListener('pointercancel',e=>{touch.delete(e.pointerId);moved=true});
canvas.addEventListener('wheel',e=>{e.preventDefault();S.magnify(S.zoom*Math.exp(-e.deltaY*.001),e.clientX,e.clientY)},{passive:false});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!modal.hidden)close();else if(viewing)setView(false);else if(mode==='play')menu();return}
  if(!modal.hidden){if(e.key==='Enter'&&screen==='profile'&&e.target.matches('input'))finishProfile();return}
  if(mode!=='play'||sleeping)return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){e.preventDefault();pressed.add(e.code)}
});
document.addEventListener('keyup',e=>pressed.delete(e.code));
window.addEventListener('blur',()=>{pressed.clear();touch.clear();save()});
document.addEventListener('visibilitychange',()=>{time=0;if(document.hidden)save()});
window.addEventListener('pagehide',save);
if(window.visualViewport){
  const vv=window.visualViewport;
  vv.addEventListener('resize',()=>{modal.style.height=vv.height+'px';if(document.activeElement?.matches('input'))document.activeElement.scrollIntoView({block:'center'})});
}
function loop(now){
  if(mode==='play'&&!document.hidden&&ready){
    const dt=Math.min(.12,Math.max(0,(now-(time||now))/1000));
    if(dt>.03||!time){
      time=now;
      if(!sleeping&&modal.hidden){
        keys.x=Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft'));
        keys.y=Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-Number(pressed.has('KeyW')||pressed.has('ArrowUp'));
        if(F.tick(s,dt)){flash('新的一天，早安。');save()}
        S.update(dt,keys);updateHUD();
        saveTicks+=dt;if(saveTicks>4)save();
        Nature.weather(s.weather==='rain',F.night(s));S.draw();
      }
    }
  }else time=0;
  requestAnimationFrame(loop);
}
load();
Promise.all([art.ready,Actors.ready,S.ready]).then(()=>{
  ready=true;pictures();requestAnimationFrame(loop)
}).catch(()=>flash('没有读到全部素材，请保留完整的游戏文件夹。',15000));
})();