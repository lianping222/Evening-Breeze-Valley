// 异地旅行卡只传玩家确认过的几个公开字段。客人是本机的同行角色，不写入存档。
(() => {
'use strict';
const F=Farm;
const roads={
  path:{title:'山谷漫游者',place:'brook',icon:'bench',line:'看见喜欢的风景，就停一停。',
    memory:s=>s.visited.length+' 处足迹 · 和金毛玩过 '+s.pet+' 回',
    stops:[['travel','lake','去湖边坐一会儿'],['seasons','','和金毛收好四季'],['garden','','种树，写一年后的信']]},
  nature:{title:'山林博物学家',place:'wood',icon:'hare',line:'山上的脚印，溪里的银光，都是线索。',
    memory:s=>Object.values(s.fishBest).filter(Boolean).length+' 种鱼 · '+[...s.garden.hare,...s.garden.deer].filter(Boolean).length+' 幅写生',
    stops:[['wild','','找野兔和鹿'],['spots','','选一处水边垂钓'],['fishBook','','翻开鱼册']]},
  artisan:{title:'小镇手艺人',place:'village',icon:'bun',line:'把一捧麦粒做成刚出炉的面包。',
    memory:s=>s.recipes.length+' 道家常菜 · '+Workshop.total(s)+' 份订单',
    stops:[['wheat','','从种一垄麦开始'],['mill','','磨些面粉和饲料'],['workshop','','开店，给邻居送货']]},
  sky:{title:'追星的画家',place:'lake',icon:'scope',line:'让一颗星带你找到下一颗。',
    memory:s=>Stargaze.count(s)+' 幅星图 · '+s.lake.nights.filter(Boolean).length+' 张晚会船票',
    stops:[['stargaze','','跟着星星画画'],['lake','','和朋友们点亮湖岸'],['travelAlbum','','翻开旅途相册']]},
  grower:{title:'云端园丁',place:'terrace',icon:'rose',line:'在云上养一片可以走进去的花海。',
    memory:s=>s.terrace.open+' 块梯田 · '+Object.values(s.terrace.picked).filter(Boolean).length+' 种收成',
    stops:[['terrace','','上山播种'],['wheat','','等风吹过麦浪'],['garden','','布置山坡花园']]},
  builder:{title:'城堡的主人',place:'ranch',icon:'hall',line:'从第一块木板，到塔尖的旗。',
    memory:s=>(Crown.found(s)?'国王城堡 · ':s.charter.length===6?'星穗之城 · ':'')+Ranch.castle(s).filter(Boolean).length+' 座城堡建筑 · '+Ranch.total(s)+' 只牧场伙伴',
    stops:[['ranch','','先给幼崽盖个窝'],['castle','','亲手排布六座楼'],['workshop','','给工坊街添一座凉亭']]}
};
let guest=null,position=null,road='path';
const clean=(v,n)=>Array.from(String(v||'').replace(/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('').trim();
function pack(a){
  const bytes=new TextEncoder().encode(JSON.stringify(a));
  return '晚风谷·'+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function unpack(text){
  const u=String(text).trim().split('#trip=').at(-1);
  if(u.length>900)throw Error();
  const bits=decodeURIComponent(u);
  if(!/^晚风谷·[A-Za-z0-9_-]{4,852}$/.test(bits))throw Error();
  const bin=atob(bits.slice(4).replaceAll('-','+').replaceAll('_','/'));
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bin,c=>c.charCodeAt(0))));
  if(!Array.isArray(data)||data.length!==6||data.some(x=>typeof x!=='string'))throw Error();
  const [name,role,id,place,note,memory]=data;
  if(!name||!['boy','girl'].includes(role)||!Object.hasOwn(roads,id)||!F.places.includes(place)||
    name!==clean(name,10)||note!==clean(note,42)||memory!==clean(memory,48))throw Error();
  return {name,role,id,place,note,memory};
}
function leave(){guest=null;position=null}
function create(ui,get,all){
  const {show,item,btn,controls,html,save,close,sync,flash,travel}=ui;
  const view=(place,body,tag='div',attr='')=>'<'+tag+' class="country-card" style="--view:url(assets/'+place+'.webp)" '+attr+'>'+body+'</'+tag+'>';
  const field=(id,label,n,value)=>'<label class="field">'+label+'<input autocomplete="off" maxlength="'+n+'" id="'+id+'" value="'+html(value)+'"></label>';
  const card=(a)=>view(a.place,'<b>'+html(a.name)+' · '+roads[a.id].title+'</b><small>'+html(a.memory)+'</small><small>'+html(a.note)+'</small>');
  const allRoads=()=>btn('ways','换一种过法','sub');
  function ways(){
    const s=get();
    show('ways','你想在谷里过怎样的日子？',
      '<p>哪条路都能走。今天想换个心情，随时回来看看。</p><div class="life-grid">'+
      Object.entries(roads).map(([id,r])=>view(r.place,'<b>'+r.title+'</b><small>'+r.line+'</small>','button','data-act="lifePath" data-id="'+id+'"')).join('')+
      '</div>'+controls(btn('guestCard','交换旅行卡'),btn('meet','和好友相聚','primary')),'wide-page');
  }
  function lifePath(id){
    if(!Object.hasOwn(roads,id))return;
    road=id;const r=roads[id];
    show('lifePath',r.title,view(r.place,'<b>'+r.line+'</b><small>'+r.memory(get())+'</small>')+
      r.stops.map(([act,arg,label])=>btn(act,label,'soft wide',arg)).join('')+
      controls(allRoads(),btn('guestCard','寄张旅行卡','primary')),'wide-page');
  }
  function guestCard(id){
    if(Object.hasOwn(roads,id))road=id;
    const s=get(),r=roads[road];
    const alias=document.querySelector('#tripName')?.value??s.name;
    const note=document.querySelector('#tripNote')?.value??'下次来，一起走走吧。';
    const hash=location.hash.startsWith('#trip=')?location.hash.slice(6,906):'';
    show('guestCard','把此刻的风景寄给朋友',
      (guest?card(guest)+controls(btn('photo','和来客合影'),btn('endVisit','挥手道别','sub')):'')+
      '<p>收到旅行卡？粘贴到这里，先看一眼。</p><textarea id="tripImport" class="trip-code" maxlength="910" aria-label="收到的旅行卡">'+html(hash)+'</textarea>'+
      controls(btn('readTrip','拆开旅行卡','primary'))+'<h3>从'+Valley.places[s.place].title+'寄出</h3>'+
      '<div class="trip-role">'+Object.entries(roads).map(([k,v])=>btn('guestCard',v.title,'soft'+(road===k?' active':''),k)).join('')+'</div>'+
      field('tripName','寄件昵称',10,alias)+field('tripNote','想说的话',42,note)+
      '<p>'+r.memory(s)+'。只带上这行足迹、路线、角色、地点、昵称和留言。卡片未加密，请别写私密内容。</p>'+
      controls(allRoads(),btn('writeTrip','预览并生成','primary')),'wide-page');
  }
  function writeTrip(){
    const s=get(),r=roads[road],bits=pack([clean(document.querySelector('#tripName').value,10)||'过路人',s.role,road,s.place,
      clean(document.querySelector('#tripNote').value,42),r.memory(s)]);
    const address=location.protocol==='https:'?new URL('./',location.href).href+'#trip='+encodeURIComponent(bits):bits;
    show('writeTrip','寄给远方的朋友',card(unpack(bits))+'<p>寄自'+Valley.places[s.place].title+'。请把下面整段发给同版本的朋友。对方能在「伙伴 → 交换旅行卡」里邀请你的角色同行。</p>'+
      '<textarea class="trip-code" id="tripOutput" readonly aria-label="旅行卡内容">'+html(address)+'</textarea>'+
      controls(btn('guestCard','回到旅行卡'),btn('copyTrip','复制旅行卡','primary')),'wide-page');
  }
  let waiting=null;
  function readTrip(){
    try{waiting=unpack(document.querySelector('#tripImport').value)}
    catch{waiting=null;flash('没有读到旅行卡。请复制完整的那一段文字。');return}
    show('readTrip','远方来客',card(waiting)+'<p>一起去'+Valley.places[waiting.place].title+'。你会看到朋友留下的角色，它会跟着你散步，直到道别或关掉游戏。朋友本人不需要在线。</p>'+
      controls(btn('guestCard','先收起来'),btn('visitTrip','邀请同行','primary')),'wide-page');
  }
  return {ways,lifePath,guestCard,writeTrip,readTrip,
    async copyTrip(){
      const field=document.querySelector('#tripOutput');field.focus();field.select();field.setSelectionRange(0,field.value.length);
      try{
        if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(field.value);
        else if(!document.execCommand('copy'))throw Error();
        flash('旅行卡已复制。');
      }catch{flash('文字已经选好，请手动复制。')}
    },
    visitTrip(){
      const visitor=waiting;if(!visitor)return;
      const locked=['kingdom','throne'].includes(visitor.place)&&!Crown.found(get());
      travel(locked?'ranch':visitor.place,()=>{
        guest=visitor;position=null;waiting=null;sync();
        flash(locked?'王城还没建好。'+visitor.name+'先来牧场陪你了。':visitor.name+'来陪你散步了。点手册里的「制作明信片」可以合影。',3500);
      });
    },
    endVisit(){leave();close();sync();flash('挥了挥手。下回见。')}
  };
}
function paint(s,list,g,t,zen){
  if(!guest)return;
  const [x,y]=Valley.ground(s,s.x+(s.x>850?-1:1)*(s.place==='cottage'?132:124),s.y-29);
  if(!position||position.place!==s.place)position={x,y,place:s.place,at:t};
  const p=position,dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy),f=Math.min(1,345*Math.max(0,t-p.at)/(d||1));
  p.at=t;
  [p.x,p.y]=Valley.ground(s,p.x+dx*f,p.y+dy*f);
  const h=s.place==='cottage'?244:174+(p.y-500)*.19;
  list.push([p.y,()=>{
    Air.oval(g,p.x,p.y,43,8,'#39210952');Actors.draw(g,guest.role,p.x,p.y,h,d>4?'walk':'idle',d>4?Math.sign(dx)||1:p.x<s.x?1:-1,t,null,Actors.outfit(s));
    if(zen)return;
    g.save();g.font='bold 21px sans-serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle='#284538cd';g.fillStyle='#fffde9';
    g.strokeText(guest.name,p.x,p.y-h-12,143);g.fillText(guest.name,p.x,p.y-h-12,143);g.restore();
  }]);
}
window.Visiting={create,paint,leave,pack,unpack,active:()=>!!guest};
})();
