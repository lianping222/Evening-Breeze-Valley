// 同一家庭 Wi-Fi 上的相聚。邀请地址只携带临时房号，个人凭据只存在这一页的内存中。
(() => {
'use strict';
const {clamp,oval,glow}=Air;
const moods={hi:'你好呀',heart:'送颗心',star:'送颗星',come:'来这儿',cheer:'太好啦',lamp:'放纸船灯'};
const sayings={hi:'你好呀',heart:'♥',star:'✦',come:'在这儿',cheer:'太好啦',lamp:'✧'};
const colors={hi:'#346153',heart:'#bb4b4c',star:'#a86916',come:'#365774',cheer:'#b95029',lamp:'#956124'};
const $=q=>document.querySelector(q),now=()=>performance.now();
const short=s=>String(s).replace(/[\u202a-\u202e\u2066-\u2069\ud800-\udfff]/gu,'');
const code=text=>/^#meet=([a-f0-9]{32})$/.exec(text)?.[1]||'';
const local=location.protocol==='http:'&&['/','/index.html'].includes(location.pathname)&&
  /^(?:localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|192\.168\.\d+\.\d+)$/.test(location.hostname);
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const connectionError='没能连上房间。请确认电脑上的试玩窗口还开着，大家连着同一个 Wi-Fi。';
let ui,state,live=null,pending=null,message='',hint='',pose={dir:1,pose:'idle'},labels=[];
const invite=()=>hint||code(location.hash);
const intro=()=>local?'同一个 Wi-Fi 下，最多六个人。':'和朋友连到同一个 Wi-Fi。';
const button=(id,title,cls='soft')=>'<button class="'+cls+'" data-join="'+id+'">'+title+'</button>';
const root=()=>$('#panel .meet-box');
function refresh(){
  const q=$('#meetQuick');if(!q)return;
  const party=live?.players||[],shower=live&&live.until>now();
  const text=live?(live.misses?'重连中':shower&&state()?.place==='lake'?'流星雨':'相聚 '+party.length):
    pending?'连接中':message?'已离场':local&&invite()?'有邀请':'';
  q.hidden=!text;
  if(q.textContent!==text)q.textContent=text;
  q.classList.toggle('meet-stars',!!shower);
  q.setAttribute('aria-label',text+'，打开同网相聚');
}
function resetHash(){
  if(code(location.hash)){
    try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
  }
}
function forget(conn){
  if(!conn?.token)return;
  const body=JSON.stringify({op:'leave',room:conn.room,token:conn.token});
  fetch('/meet',{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'origin',
    headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});
}
function leave(notify=true){
  const old=live;
  if(old)clearTimeout(old.timer);
  pending=live=null;message=hint='';labels=[];
  refresh();if(notify)forget(old);
}
function disconnected(text){
  const room=live?.room||'';
  leave(false);message=text;hint=room;refresh();
  if(root())meet();
  else if(!document.hidden)ui.flash(text,4100);
}
function capture(alias,mood='',seq=0){
  const s=state();
  return {name:alias,role:s.role,place:s.place,x:Math.round(s.x),y:Math.round(s.y),
    dir:pose.dir===-1?-1:1,pose:pose.pose,mood,seq};
}
async function send(body){
  const control=new AbortController(),timer=setTimeout(()=>control.abort(),3400);
  try{
    const response=await fetch('/meet',{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'origin',
      cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:control.signal});
    const reply=await response.json();
    if(!response.ok)throw Object.assign(Error(reply.error||connectionError),{status:response.status});
    if(!/^[a-f0-9]{32}$/.test(reply.room)||!/^[a-f0-9]{32}$/.test(reply.token)||
      !Array.isArray(reply.players)||!reply.players.some(p=>p.id===reply.id))throw Error(connectionError);
    return reply;
  }finally{clearTimeout(timer)}
}
function locationAt(track,at){
  const f=clamp((at-track.time)/245);
  return [track.x+(track.to.x-track.x)*f,track.y+(track.to.y-track.y)*f];
}
function update(c,data){
  const at=now(),tracks=new Map();
  for(const p of data.players){
    if(p.id===c.id)continue;
    const old=c.tracks.get(p.id);
    const near=old&&p.place===old.to.place&&Math.hypot(p.x-old.to.x,p.y-old.to.y)<225;
    const [x,y]=near?locationAt(old,at):[p.x,p.y];
    tracks.set(p.id,{x,y,to:p,time:at});
    if(old&&old.to.seq!==p.seq&&p.mood==='come'&&p.place!==state().place&&!root()){
      ui.flash(p.name+'在'+Valley.places[p.place].title+'等你。',2300);
    }
  }
  const show=data.shower>0&&c.until<at-500;
  c.tracks=tracks;c.players=data.players;c.received=at;c.until=at+data.shower;c.lights=data.lanterns;
  c.misses=0;c.away=false;
  if(show&&state().place==='lake'&&!root())ui.flash('湖上有流星，抬头看！',1800);
  refresh();roster();
}
function schedule(c,delay){
  clearTimeout(c.timer);
  if(!document.hidden&&live===c)c.timer=setTimeout(()=>poll(c),delay);
}
async function poll(c){
  if(live!==c||document.hidden||c.busy)return;
  c.busy=true;
  const at=now(),mood=at<c.sayUntil?c.mood:'';
  try{
    const reply=await send({op:'step',room:c.room,token:c.token,player:capture(c.alias,mood,c.seq)});
    if(live!==c)return;
    update(c,reply);
  }catch(e){
    if(live!==c)return;
    if(e.status===401||e.status===404||now()-c.received>=13500){
      disconnected(e.status===401||e.status===404?e.message:'和房间断开了。需要时可以重新加入。');return;
    }
    c.misses++;refresh();roster();
  }finally{c.busy=false}
  schedule(c,c.misses?Math.min(2500,500*c.misses):Math.max(30,250-(now()-at)));
}
async function start(op){
  const box=root();if(!local||!box||pending||live)return;
  const alias=Farm.cleanName(short($('#meetName').value),'山谷旅人');
  const room=op==='join'?invite():'';
  if(op==='join'&&!room)return;
  const request={op,player:capture(alias)};
  if(room)request.room=room;
  pending=request;message='';refresh();
  box.querySelectorAll('button').forEach(b=>b.disabled=true);
  box.querySelector('[role=status]').textContent='正在敲门…';
  try{
    const data=await send(request);
    if(pending!==request){forget(data);return}
    pending=null;hint='';resetHash();
    const c={room:data.room,token:data.token,id:data.id,alias,seq:0,tracks:new Map(),players:[],
      received:now(),mood:'',sayUntil:0,until:-1000,lights:[],timer:0,misses:0,busy:false};
    live=c;update(c,data);schedule(c,250);
    if(root())meet();
    else ui.flash('已经进来了。点「相聚」看看朋友们。');
  }catch(e){
    if(pending!==request)return;
    pending=null;message=e.status?e.message:connectionError;refresh();
    if(root())meet();else ui.flash(message,3900);
  }
}
function roster(){
  const box=root(),c=live;if(!c||!box?.querySelector('.meet-roster'))return;
  const people=c.players.map(p=>{
    const own=p.id===c.id,here=p.place===state().place;
    return '<div class="meet-person"><b>'+ui.html(p.name)+(own?' · 我':'')+'</b><small>'+
      Valley.places[p.place].title+(p.mood?' · '+moods[p.mood]:'')+'</small>'+
      (here||own?'':button('follow-'+p.id,'去找','sub'))+'</div>';
  }).join('');
  const list=box.querySelector('.meet-roster');
  if(list.dataset.last!==people){list.innerHTML=people;list.dataset.last=people}
  const note=box.querySelector('[role=status]');
  const lake=state().place==='lake';
  note.textContent=c.away?'刚离开了一会儿，正在重新碰面…':c.misses?'联系不上房间，正在重试…':
    c.until>now()?'流星雨正掠过星镜湖。':c.lights.length?'纸船灯亮了。再来一位朋友一起放灯吧。':
    lake?'两个人在半分钟内各放一盏灯，就能一起看流星。':'请朋友到星镜湖，一人一盏纸船灯。';
}
function meet(){
  const card=ui.btn('guestCard','给远方的朋友寄张旅行卡','sub');
  const front='<div class="meet-hero">'+ui.item('paperBoat')+'<div><b>在星镜湖碰个面吧</b><small>'+intro()+'</small></div></div>';
  let html='';
  if(!local){
    html=front+'<p>请在电脑上打开游戏文件夹里的「手机试玩.cmd」。电脑和手机都用窗口显示的地址进入，再到「伙伴」里相聚。</p>'+
      '<p>这个入口可以继续独自散步。切换网址前请先在山谷手册导出存档。</p>'+card;
  }else if(!live){
    const room=invite(),loop=location.hostname==='127.0.0.1'||location.hostname==='localhost';
    html=front+'<p class="meet-info">只在可信的家庭网络里使用。点下方按钮后，房间里的人能看到你的昵称、角色、所在地点、位置和动作，也能拍合照。进度各自保留。局域网传输未加密，请勿转发邀请给陌生人。</p>'+
      (loop?'<p>当前地址只能在本机打开。要和手机一起玩，先用「手机试玩.cmd」启动。</p>':'')+
      '<label class="field">这次的昵称<input id="meetName" maxlength="10" autocomplete="off" value="'+ui.html(state().name)+'"></label>'+
      '<p role="status">'+ui.html(message|| (room?'收到了邀请。加入后，朋友就能看见你。':'朋友发来了邀请？用这个浏览器打开邀请链接。'))+'</p>'+
      '<div class="controls">'+(room?button('join','加入朋友的房间','primary'):'')+button('create','新建房间',room?'soft':'primary')+'</div>'+
      '<details><summary>在这里粘贴邀请</summary><div class="meet-link"><input id="meetInvite" placeholder="朋友发来的同网邀请链接" aria-label="粘贴邀请链接" autocomplete="off">'+
      button('paste','读入邀请')+'</div></details>'+card;
  }else{
    const lake=state().place==='lake';
    html='<div class="meet-link"><input id="meetLink" aria-label="邀请链接" readonly value="'+ui.html(location.origin+'/#meet='+live.room)+'">'+
      button('copy','复制邀请')+'</div><small>只发给同网的朋友，进游戏后点「有邀请」。切到后台约 15 秒会离场，空房随即关闭。</small>'+
      '<div class="meet-roster"></div><div class="meet-moods">'+Object.keys(moods).filter(k=>k!=='lamp').map(k=>
        button('say-'+k,'<i>'+({hi:'☀',heart:'♥',star:'✦',come:'⚑',cheer:'✿'})[k]+'</i>'+moods[k],'meet-mood '+k)).join('')+'</div>'+
      '<p role="status"></p><div class="controls">'+button(lake?'say-lamp':'lake',ui.item('paperBoat')+(lake?'放纸船灯':'去星镜湖'),'primary')+
      ui.btn('photo',ui.item('camera')+'合影')+'</div><div class="meet-foot">'+ui.btn('close','继续散步','sub')+button('leave','离开房间','sub')+'</div>';
  }
  ui.show('meet','同网相聚','<div class="meet-box">'+html+'</div>','meet-page');
  const box=root();
  if(pending){box.querySelectorAll('button').forEach(b=>b.disabled=true);box.querySelector('[role=status]').textContent='正在敲门…'}
  if(live)$('#meetLink').onclick=e=>e.target.select();
  box.onclick=e=>{
    const b=e.target.closest('[data-join]');if(!b||b.disabled)return;
    const k=b.dataset.join;
    if(k==='create'||k==='join'){start(k);return}
    if(k==='paste'){
      const note=box.querySelector('[role=status]');
      try{
        const link=new URL($('#meetInvite').value.trim());
        if(link.origin!==location.origin||!code(link.hash)){
          note.textContent='请检查邀请链接，大家需要从同一台电脑的试玩地址进入。';return;
        }
        hint=code(link.hash);message='';refresh();meet();
      }catch{note.textContent='请粘贴完整的同网邀请链接。'}
      return;
    }
    if(!live)return;
    if(k==='copy'){copyLink();return}
    if(k==='leave'){leave();ui.close();ui.flash('已经离开房间，回到自己的散步时间。');return}
    if(k==='lake'||k.startsWith('follow-')){
      const p=live.players.find(a=>a.id===k.slice(7));
      const place=k==='lake'?'lake':p?.place;
      if(place)ui.travel(place,()=>{ui.flash(place==='lake'?'点「相聚」，一起放纸船灯吧。':'到啦。点「相聚」和朋友打招呼。')});
    }else if(k.startsWith('say-')){
      const mood=k.slice(4);
      if(!Object.hasOwn(moods,mood)||mood==='lamp'&&state().place!=='lake')return;
      live.seq++;live.mood=mood;live.sayUntil=now()+4600;
      ui.close();poll(live);
      if(mood==='lamp')Nature.play('water');else Nature.play('click');
    }
  };
  roster();
}
async function copyLink(){
  const input=$('#meetLink');
  try{
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(input.value);
    else{
      input.focus();input.select();input.setSelectionRange(0,input.value.length);
      if(!document.execCommand('copy'))throw Error();
    }
    ui.flash('邀请已复制。只发给这次一起玩的朋友。');
  }catch{input.focus();input.select();ui.flash('请长按选中的地址，复制邀请。')}
}

// 两人从同一扇门进来时错开脚步。只挪本地画面，朋友的走动和自己的存档都不受影响。
function paint(s,list,g,t,zen){
  labels=[];
  const c=live;if(!c)return;
  const at=now(),occupied=[[s.x,s.y]];
  if(!zen&&c.sayUntil>at)labels.push({x:s.x,y:s.y-height(s.place,s.y)-28,mood:c.mood});
  for(const track of c.tracks.values()){
    const p=track.to;if(p.place!==s.place)continue;
    let [x,y]=locationAt(track,at);
    if(occupied.some(([u,v])=>Math.abs(x-u)<67&&Math.abs(y-v)<91)){
      for(const offset of [106,-106,212,-212,318,-318]){
        if(x+offset<66||x+offset>1534||occupied.some(([u,v])=>Math.abs(x+offset-u)<75&&Math.abs(y-v)<91))continue;
        x+=offset;break;
      }
    }
    occupied.push([x,y]);
    const h=height(p.place,y);
    list.push([y,()=>{
      oval(g,x-6,y,h*.21,h*.05,'#3b271c4c',-.09);
      if(p.pose==='sit')Actors.sit(g,p.role,x,y-h*.21,h*.83,p.dir,Actors.outfit(s));
      else Actors.draw(g,p.role,x,y,h,p.pose,p.dir,t,null,Actors.outfit(s));
    }]);
    if(!zen)labels.push({x,y:y-h-26,name:p.name,mood:p.mood});
  }
}
function height(place,y){
  if(place==='brook'&&y<540)return y<420?78+(y-303)*.53:145+(y-420)*.37;
  return place==='cottage'?256+(y-560)*.29:185+(y-500)*.245;
}
function label(g,p,t){
  const active=!!p.mood,txt=active?sayings[p.mood]:p.name;
  g.save();g.textAlign='center';g.textBaseline='middle';
  g.font='bold '+(active?26:20)+'px "PingFang SC","Microsoft YaHei",sans-serif';
  const size=Math.min(78,g.measureText(txt).width)+22,h=active?39:31;
  const x=clamp(p.x,size/2+4,1596-size/2),y=p.y-(active&&!reduced.matches?5*Math.sin(t*3):0);
  g.lineWidth=h;g.lineCap='round';g.strokeStyle=active?'#fff7db':'#183d39ce';
  g.beginPath();g.moveTo(x-(size-h)/2,y);g.lineTo(x+(size-h)/2,y);g.stroke();
  g.fillStyle=active?colors[p.mood]:'#fff9dd';g.fillText(txt,x,y+1,78);
  g.restore();
}
function light(s,g,t){
  const c=live;if(!c)return;
  const at=now();
  if(s.place==='lake'){
    g.save();
    const moving=!reduced.matches;
    for(const [i,boat] of c.lights.entries()){
      const age=(boat.age+at-c.received)/1000;
      if(age>=30)continue;
      const col=[0,95,-230,222,-129,306][i];
      const x=clamp(852+(boat.x-790)*.155+col+(moving?age+6*Math.sin(age*.55):0),540,1290);
      // 天鹅一家从近水穿过，纸船放在远一点的水面，合影时给它们留条路。
      const y=338-i%3*6-(moving?Math.min(age,25)*.27+2*Math.sin(t*2+i):0);
      g.globalAlpha=clamp((30-age)/3);
      glow(g,x,y-17,49,'#ffbb42b3');
      for(let j=0;j<5;j++)oval(g,x+3*Math.cos(j+t),y+3+j*4,14-2*j,1.4,'#ffe280ad');
      Produce.draw(g,'paperBoat',3,x,y,58,41);
      glow(g,x,y-23,14,'#fff6b5cf');
    }
    const remaining=(c.until-at)/1000;
    if(remaining>0){
      g.globalAlpha=clamp(Math.min(remaining,15-remaining)*3,.1,1);
      const blue=g.createLinearGradient(0,0,0,300);
      blue.addColorStop(0,'#102348bd');blue.addColorStop(1,'#34558200');
      g.fillStyle=blue;g.fillRect(0,0,1600,300);
      g.lineCap='round';g.lineWidth=2.5;
      for(let i=0;i<14;i++){
        const u=moving?((15-remaining)*.50+i*.391)%1:(i*.391)%1;
        const x=385+(i*319)%1010-u*195,y=-10+u*216;
        const tail=g.createLinearGradient(x,y,x+124,y-72);
        tail.addColorStop(0,'#fffed9');tail.addColorStop(1,'#fef8bd00');
        g.globalAlpha=Math.min(1,remaining*2)*Math.sin(Math.PI*u);
        g.strokeStyle=tail;g.beginPath();g.moveTo(x,y);g.lineTo(x+124,y-72);g.stroke();
        glow(g,x,y,14,'#fff5a5ed');oval(g,x,y,2.8,2.8,'#ffffed');
      }
    }
    g.restore();
  }
  for(const p of labels)label(g,p,t);
}
function create(context,getState){
  ui=context;state=getState;
  refresh();
  window.addEventListener('hashchange',()=>{hint='';refresh();if(root()&&!live&&!pending)meet()});
  window.addEventListener('pagehide',leave);
  document.addEventListener('visibilitychange',()=>{
    const c=live;if(!c)return;
    if(document.hidden){
      clearTimeout(c.timer);c.away=true;
    }else if(now()-c.received>=15000){
      disconnected('在后台停了一会儿，已离场。可以重新加入还开着的房间。');
    }else{
      ui.flash('回来了，正在重新碰面。',1500);schedule(c,0);
    }
  });
  return {meet};
}
window.Reunion={create,paint,light,refresh,leave,active:()=>!!(live||pending),pose:value=>{pose=value}};
})();
