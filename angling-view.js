// 第一人称水边。判定和背包交给 Angling.Cast，这里只处理视角、声音和触摸。
(() => {
  'use strict';
  const A=window.Angling,F=window.Farm,art=window.Produce;
  const {clamp,ring,oval}=Air;
  const el=document.getElementById('fishing');
  const $=q=>el.querySelector(q);
  const pic=k=>'<canvas data-item="'+k+'"></canvas>';
  const redraw=(root=el)=>root.querySelectorAll('[data-item]').forEach(c=>art.picture(c));
  el.innerHTML=`
    <canvas id="pond" aria-label="在水面上轻点抛竿，咬钩时按下提竿，松手放线。"></canvas>
    <div class="fish-top">
      <button data-fish="exit" class="fish-back" aria-label="收竿离开"><svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg>岸上</button>
      <div class="fish-title"><b id="waterName"></b><small id="riverTime"></small></div>
      <button data-fish="book" class="fish-book">${pic('fishbook')}鱼册</button>
      <button data-fish="help" class="fish-help" aria-label="钓鱼方法">?</button>
    </div>
    <button id="rodBudget" data-fish="pier" aria-live="polite"></button>
    <div id="fishOrder" role="status" hidden></div>
    <div id="fight" hidden>
      <div class="tension-label"><b id="strength">线的松紧</b><span id="length"></span></div>
      <div class="tension"><i></i></div>
      <div class="retrieve"><i></i></div>
    </div>
    <div id="floatHint" role="status"></div>
    <div id="castTools">
      <button id="quickCast" data-fish="quick" aria-label="快钓一竿，自动提竿收线">快钓一竿</button>
      <button data-fish="bait" id="bait">${pic('worm')}<span>蚯蚓</span><small>换饵</small></button>
      <button id="strike" aria-label="抛竿"><canvas data-item="reel"></canvas><strong>抛竿</strong></button>
    </div>
    <div id="baitBox" hidden></div>
    <div id="fishResult" role="status" hidden></div>
  `;
  const cv=$('#pond'),g=cv.getContext('2d',{alpha:false});
  const out=$('#fishResult'),hint=$('#floatHint'),strike=$('#strike'),box=$('#baitBox');
  let s,spot,hooks,c=null,time=0,lastPhase='',nibble=false,reelAt=0,hold=null,castId=0;
  let lens=[0,0,1600,900],origin=[758,535],resultAt=0,lip=0,budgetDay=0,budgetLevel=0;
  let order=null,orderMinute=-1,fast=false;
  const misses={
    early:['收得早了','饵还好好地挂在钩上。等漂有大动作再提竿。'],
    tease:['只是试了试饵','刚才那几下是小鱼轻啄。等它把漂拖走。'],
    stolen:['水面又静了','提上来一看，饵已经没了。换个落点试试。'],
    late:['鱼吐钩了','漂都回正了。下回看到急沉、横移或送漂就提。'],
    broken:['线绷断了','鱼往外冲时松松手，等拉力小了再收。'],
    slack:['鱼甩掉了钩','线松得太久，鱼跑了。下次记得接着收。']
  };
  const active=()=>!el.hidden;
  const independent=()=>s.flags.includes('watchFloat');
  const withJoe=()=>spot==='dock'&&Friends.together(s)&&s.guest!=='angler';
  function resize(){
    const w=cv.clientWidth,h=cv.clientHeight;
    if(!w||!h)return;
    const r=Math.min(devicePixelRatio||1,2,2200/w,1560/h);
    if(cv.width!==Math.round(w*r)||cv.height!==Math.round(h*r)){
      cv.width=Math.round(w*r);cv.height=Math.round(h*r);
    }
    const vw=Math.min(1600,900*w/h),vh=Math.min(900,1600*h/w);
    const cx=c?clamp(c.x,vw/2,1600-vw/2):800;
    const left=cx-vw/2,top=(900-vh)*.49;
    lens=[left,top,vw,vh];
    g.setTransform(cv.width/vw,0,0,cv.height/vh,-left*cv.width/vw,-top*cv.height/vh);
  }
  function open(state,id,callbacks){
    if(!A.spots[id])return;
    s=state;spot=id;hooks=callbacks;
    order=hooks.order||null;orderMinute=-1;
    time=0;el.hidden=false;c=null;castId=0;lastPhase='';origin=[760,517];
    $('#waterName').textContent=A.spots[id].name;
    redraw();idle();frame(0);
  }
  function leave(){
    if(!active())return;
    if(c&&!c.settled&&['miss','land'].includes(c.phase))c.finish(s);
    drop();c=null;order=null;el.hidden=true;out.hidden=true;box.hidden=true;
    hooks.save();hooks.exit();
  }
  const current=()=>order&&Requests.trip(s,order,spot);
  function bait(){
    const btn=$('#bait'),a=current(),k=a&&!a.have?a.bait:s.bait;
    btn.innerHTML=pic(k)+'<span>'+A.baits[k].name+'</span><small>'+(a?'回鱼单':'换饵')+'</small>';redraw(btn);
    orderMinute=Math.floor(s.minute);
    const flag=$('#fishOrder');
    flag.hidden=!a;
    if(a)flag.textContent=F.data[a.id].name+' · '+(a.have?'已经可以交单':a.reason||
      a.layer+' · 最多 '+(8-order.misses)+' 竿有鱼讯');
  }
  function remaining(){
    budgetDay=s.day;budgetLevel=A.level(s,spot);
    const n=A.left(s,spot),budget=$('#rodBudget');
    const rod=window.Gear?.level(s,'rod')||1;
    const upgrade=budgetLevel<4?'升级':'详情';
    budget.innerHTML='<b>可带走 '+n+' / '+A.limit(s,spot)+' 条</b><span>钓位 '+A.numerals[budgetLevel-1]+' · '+upgrade+' ›</span>'+
      (rod>1?'<small>'+Gear.names[rod]+' 级竿 −'+Gear.ease(s)+'%</small>':'');
    budget.disabled=!!c&&!c.settled;
    budget.classList.toggle('full',!n);
    budget.setAttribute('aria-label',A.spots[spot].name+'今天还可带走 '+n+' 条，钓位'+upgrade);
    if(!c&&!n)say('今天已带够了。可以继续钓，鱼会自动放流。');
    if(c?.settled){
      out.querySelector('[data-fish="change"]').hidden=!!n;
      out.querySelector('.fish-rest').hidden=!!n||c.reason==='limit';
    }
  }
  function idle(){
    c=null;hold=null;lastPhase='';out.hidden=true;fast=false;
    el.dataset.phase='ready';el.classList.remove('fish-on');
    box.hidden=true;$('#castTools').hidden=false;$('#fight').hidden=true;
    $('#bait').disabled=false;$('#quickCast').hidden=false;strike.classList.remove('holding');bait();button('抛竿');
    say(order&&!current()?.have?'按「抛竿」或「快钓一竿」用推荐落点':withJoe()?'老乔用的是蓝漂，红漂是你的。':independent()?'':'轻点水面选落点，或按「抛竿」');
    remaining();
    resize();
  }
  function selectBait(){
    if(c&&!c.settled)return;
    idle();
    box.innerHTML='<div class="bait-head"><b>今天挂什么饵？</b><button data-fish="hideBait" aria-label="关闭鱼饵盒">×</button></div>'+
      '<small>'+A.report(s,spot)+'</small>'+
      Object.entries(A.baits).map(([k,b])=>'<button class="bait-type '+(k===s.bait?'selected':'')+'" data-fish="use" data-bait="'+k+'">'+pic(k)+'<span><b>'+b.name+'</b><small>'+b.hint+'</small></span></button>').join('')+
      '<small>不限竿数。每处能带走的鱼有上限，谷中午夜恢复。</small>';
    box.hidden=false;redraw(box);
  }
  function button(label){
    if(strike.lastElementChild.textContent!==label){
      strike.lastElementChild.textContent=label;strike.setAttribute('aria-label',label);
    }
  }
  function say(label){
    if(hint.textContent!==label)hint.textContent=label;
    hint.hidden=!label;
  }
  function cast(x,y,quick=false){
    strike.classList.remove('holding');
    const [l,t,w,h]=lens,a=current(),guided=a&&!a.have;
    const tx=clamp(x??origin[0],l+w*(withJoe()?.265:.145),l+w*.785);
    const ty=guided&&y===undefined?805-a.depth*470:clamp(y??origin[1],Math.max(325,t+h*.35),Math.min(741,t+h*.744));
    origin=[tx,ty];castId++;
    fast=quick;
    c=new A.Cast(s,spot,guided?a.bait:s.bait,tx,ty,Math.random,order);
    out.hidden=true;box.hidden=true;nibble=false;lip=0;
    $('#quickCast').hidden=true;$('#fishOrder').hidden=true;
    $('#castTools').hidden=false;$('#bait').disabled=true;
    hooks.save();remaining();Nature.play('cast');phase();
  }
  function take(pointer,x,y){
    if(!active()||!hooks.playing()||hold!==null)return;
    if(!box.hidden){box.hidden=true;return}
    if(!c){cast(x,y);return}
    if(c.phase==='fight'){hold=pointer;c.held=true;phase();return}
    if(c.phase==='drift'||c.phase==='bite'){
      if(c.strike()){hold=pointer;reelAt=time;Nature.play('land')}
      phase();
    }
  }
  function drop(pointer){
    if(pointer!==undefined&&hold!==pointer)return;
    hold=null;
    if(c)c.held=false;
  }
  for(const target of [cv,strike]){
    target.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button>0)return;
      e.preventDefault();target.setPointerCapture?.(e.pointerId);
      if(target===cv){
        const r=cv.getBoundingClientRect();
        const x=lens[0]+(e.clientX-r.left)*lens[2]/r.width;
        const y=lens[1]+(e.clientY-r.top)*lens[3]/r.height;
        take(e.pointerId,x,y);
      }else take(e.pointerId);
    });
    for(const k of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(k,e=>drop(e.pointerId));
    target.addEventListener('contextmenu',e=>e.preventDefault());
  }
  strike.addEventListener('click',e=>{if(!e.detail&&hold===null){take('assist');drop('assist')}});
  window.addEventListener('blur',()=>drop());
  document.addEventListener('visibilitychange',()=>drop());
  window.addEventListener('keyup',e=>{if(e.code==='Space')drop('space')});
  function key(e){
    if(e.code==='Escape'){
      if(!box.hidden)box.hidden=true;
      else if(!out.hidden)idle();
      else leave();
      return;
    }
    if(e.code==='Space'){
      e.preventDefault();
      if(!e.repeat){
        if(!out.hidden){idle();cast()}
        else take('space');
      }
    }
  }
  el.addEventListener('click',e=>{
    const control=e.target.closest('[data-fish]');if(!control||!active()||!hooks.playing())return;
    const cmd=control.dataset.fish;
    if(cmd==='exit'){leave();return}
    if(cmd==='quick'){if(!c&&box.hidden)cast(undefined,undefined,true);return}
    if(cmd==='order'||cmd==='bait'&&order){
      if(c&&(!c.settled||time-resultAt<.26))return;
      const back=order?.back;
      if(back){leave();back()}
      return;
    }
    if(cmd==='pier'){
      if(!c||c.settled){box.hidden=true;hooks.pier?.(spot)}
      return;
    }
    if(cmd==='change'){
      if(c&&!c.settled)return;
      leave();hooks.spots?.();return;
    }
    if(cmd==='help'||cmd==='book'){drop();hooks[cmd]();return}
    if(cmd==='bait'){selectBait();return}
    if(cmd==='hideBait'){box.hidden=true;return}
    if(cmd==='use'){
      const b=control.dataset.bait;
      if(Object.hasOwn(A.baits,b)){s.bait=b;hooks.save();idle();say(A.baits[b].hint)}
      return;
    }
    if(time-resultAt<.26||!c?.settled)return;
    if(cmd==='again'){idle();cast()}
    if(cmd==='quickAgain'){idle();cast(undefined,undefined,true)}
    if(cmd==='spot')idle();
    if(cmd==='release'){
      if(c.release(s)){
        Nature.play('plop');Hearth.enjoy(s,'release',3);
        const a=current(),match=a&&a.id===c.catch.id;
        idle();
        say(match&&a.watch?'已记下今天的观察，放流也能交单。':match&&!a.have?'放回水里了。交货时要留一条鱼。':'它甩了一下尾巴，游回了深水。放流不占带走的名额。');hooks.save();
      }
    }
  });
  function finish(){
    if(!c.finish(s))return;
    drop();resultAt=time;$('#fight').hidden=true;
    const miss=c.phase==='miss';
    el.classList.remove('fish-on');$('#castTools').hidden=true;
    let title,text,icon='',extra='',small='',record=false,value='',rare=false;
    if(miss){
      [title,text]=misses[c.reason];
      Nature.play(c.reason==='broken'?'snap':'plop');
    }else{
      const v=c.catch;
      Nature.play('land');icon='<canvas data-item="'+v.id+'" data-size="440"></canvas>';
      if(v.odd){
        title=A.catches[v.id].title;text=A.catches[v.id].text;
        small=v.id==='shell'?(c.reason==='basket'?'仓库已满，珍珠贝留在水里':'已入库'):'记进手记';
      }else{
        title=F.data[v.id].name;record=v.record;rare=A.rare(v.id);
        text=v.cm+' 厘米　·　'+A.weightLabel(v.g);
        small=c.entry.kept?'已入库。放回水里不占名额。':(c.reason==='limit'?'上岸时名额已满':'仓库放不下了')+'，已自动放流，鱼册照常记录。';
        value='<b class="fish-value">'+(rare?'珍稀　·　':'')+'上岸时收购价 '+F.price(s,v.id)+' 金币</b>'+
          (v.award?'<b class="hook-award">十六种集齐了！老乔送来金钩徽章和 180 金币。</b>':'');
        if(v.record)Hearth.enjoy(s,'record',5);
        if(c.entry.kept)extra='<button data-fish="release" class="soft">放回水里</button>';
        else Hearth.enjoy(s,'release',3);
      }
    }
    if(withJoe()){
      const advice=miss?({
        early:'别着急，留点工夫看水。',tease:'它刚才只尝了一口。',stolen:'我这边也没动静。换个地方试试？',
        late:'不要紧，下回再遇见它。',slack:'它回头了，你也得跟着收一点。',broken:'手腕放松些，等它游累了。'
      })[c.reason]:c.catch.odd?'哈哈，钓鱼的人永远猜不到下一竿。':record?'真漂亮。我替你记下今天的水色。':'小心手，鱼鳍扎人。';
      small='老乔说，“'+advice+'”'+(!miss&&!c.catch.odd?'　'+small:'');
    }
    say('');
    const a=current();
    const progress=a?(a.have?(a.watch?'观察已记好，放流也算。':'留一条'+F.data[a.id].name+'交单。'):
      a.reason||'鱼单 · '+F.data[a.id].name+'，再按单抛最多 '+(8-order.misses)+' 竿。'):'';
    if(a)extra+='<button data-fish="order" class="'+(a.have?'primary':'soft')+'">'+(a.have?'去交单':'回鱼单')+'</button>';
    out.className=miss?'emptyCast':rare?'landed rare-catch':'landed';
    out.innerHTML=(icon?'<div class="catchPic">'+icon+'</div>':'')+
      '<div class="catchText"><h3>'+title+(record?'<em>个人纪录</em>':'')+'</h3><p>'+text+'</p>'+
      value+(small?'<small>'+small+'</small>':'')+
      (progress?'<small class="fish-progress">'+progress+'</small>':'')+
      '<small class="fish-rest">这里今天带鱼的名额已满，下一尾会自动放流。</small>'+
      '<div class="catchButtons">'+extra+'<button data-fish="spot" class="soft">换落点</button><button data-fish="again" class="'+(fast?'soft':'primary')+'">再来一竿</button>'+
      '<button data-fish="quickAgain" class="'+(fast?'primary':'soft')+'">'+(fast?'再快钓一竿':'快钓一竿')+'</button>'+
      '<button data-fish="change" class="soft">换钓位</button></div></div>';
    remaining();out.hidden=false;out.scrollTop=0;redraw(out);hooks.save();
  }
  function phase(){
    if(!c)return;
    const stage=c.phase;
    if(stage!==lastPhase){
      lastPhase=stage;el.dataset.phase=stage;
      if(stage==='flight'){say('');button('抛出')}
      if(stage==='drift'){Nature.play('plop');button('提竿');say('')}
      if(stage==='bite'){
        if(!independent())Nature.play('bite');
      }
      if(stage==='fight'){
        el.classList.remove('fish-on');$('#fight').hidden=false;
      }
      if(stage==='land'||stage==='miss')finish();
    }
    if(stage==='bite'){
      const guide=!independent();
      button(guide?'快提竿':'提竿');el.classList.toggle('fish-on',guide);
      say(guide?({sink:'黑漂了',run:'漂在横走',lift:'送漂了'})[c.signal]+'，现在提竿！':'');
    }
    if(stage==='drift'){
      if(independent()){say('');return}
      if(c.dip>.15&&!nibble){nibble=true;Nature.play('nibble');lip=time+.91}
      if(c.dip<.04)nibble=false;
      say(lip>time?'有鱼碰饵，别急……':c.time>2.3&&castId>1?'':'看漂，轻轻点头时再等等');
    }
    if(stage!=='fight')return;
    if(c.held&&reelAt<time){Nature.play('reel');reelAt=time+.11+c.stress*.048}
    const warning=c.stress>.725,loose=c.loose>.32;
    $('#strength').textContent=warning?'线快绷紧了':loose?'线太松了':c.relief?'张力增长 −'+c.relief+'%':'鱼线张力';
    $('#fight').className=warning?'tight':loose?'loose':'';
    $('#length').textContent='离岸 '+Math.max(.1,c.far*(3.6+c.depth*4.5)).toFixed(1)+' 米';
    $('.tension i').style.left=c.stress*100+'%';
    $('.retrieve i').style.width=clamp(1-c.far)*100+'%';
    strike.classList.toggle('holding',c.held);
    button(warning?'松手':c.held?'收线中':'按住收线');
    say(warning?'松一松，让它游一会儿':loose?'赶快把线收紧':'按住收线，快到红色就松手');
  }

  // 竿尖和鱼漂始终以同一个水面交点为锚。竿身是连续变细、受力弯曲的竹节。
  const rodColors=[
    ['#402919','#b97838','#f2c777','#f9e5ad','#3f2921','#e4b85d'],
    ['#372318','#90512e','#ce9250','#ffdc94','#234c42','#e8b44d'],
    ['#153833','#377365','#8ac3a8','#f0f3c1','#303832','#e5d6a2'],
    ['#18243b','#34476a','#7988a0','#fff4d4','#5c3a1c','#ffcf5e']
  ];
  function rod(x,y,fight,flight,body){
    const [l,t,w,h]=lens,shoulder=l+w*.89,base=t+h*1.16;
    const stress=fight?c.stress:0,jolt=fight?Math.sin(c.time*19)*c.pull*8:0;
    const start=fight?Math.exp(-c.time*8):0;
    const toss=flight?Math.sin(Math.PI*(1-body))*.8:0;
    const raise=135*start+170*toss+(fight?100:0);
    const tx=clamp(l+w*.716+(x-(l+w*.5))*.135+6*Math.sin(time*.85)+jolt+54*toss,l+w*.57,l+w*.90);
    const ty=t+h*.378+Math.sin(time*.99)*5-raise+stress*106+jolt;
    const cx=shoulder-w*.051+30*toss,cy=(ty+base)*.5-stress*177-48;
    const at=q=>[(1-q)**2*shoulder+2*q*(1-q)*cx+q*q*tx,(1-q)**2*base+2*q*(1-q)*cy+q*q*ty];
    g.save();g.lineCap='round';g.lineJoin='round';
    const thin=Math.min(1,w/980)*.34+.78;
    // 收线时绷直，松手时自然垂下来。
    if(c&&!c.settled){
      for(const [color,size] of [['#233c4490',3.4],['#fffce2e0',1.65]]){
        g.lineWidth=size;g.strokeStyle=color;g.beginPath();g.moveTo(tx,ty);
        g.quadraticCurveTo((tx+x)/2+(fight?5:18),(ty+y)/2+(fight?12*(1-stress):54+7*Math.sin(time*2)),x,y);g.stroke();
      }
    }
    const tier=window.Gear?.level(s,'rod')||1,palette=rodColors[tier-1];
    for(const [color,scale,offset] of [[palette[0],1.07,0],[palette[1],.87,0],[palette[2],.34,-.17],[palette[3],.105,-.35]]){
      let [u,v]=at(0);
      g.strokeStyle=color;
      for(let i=1;i<=55;i++){
        const q=i/55,[a,b]=at(q),width=(34-29*q)*thin;
        g.lineWidth=width*scale;g.beginPath();g.moveTo(u+width*offset,v);g.lineTo(a+width*offset,b);g.stroke();
        u=a;v=b;
      }
    }
    for(const q of [.12,.16,.29,.49,.66,.805,.916,.996]){
      const [a,b]=at(q),[u,v]=at(q-.012),ww=(34-29*q)*thin;
      g.save();g.translate(a,b);g.rotate(Math.atan2(v-b,u-a)-Math.PI*.5);
      g.lineWidth=1;g.fillStyle=palette[4];g.fillRect(-ww*.62,-3,ww*1.24,Math.max(7,ww*.48));
      g.fillStyle=palette[5];g.fillRect(-ww*.62,.5,ww*1.24,1.65);
      if(tier===4)g.fillRect(-ww*.53,-6,ww*1.06,1.7);
      g.strokeStyle='#50341d';g.lineWidth=2.8;g.beginPath();g.ellipse(-ww*.51-3,0,4.5,7.5,.1,0,Math.PI*2);g.stroke();
      g.restore();
    }
    g.restore();
  }
  function float(x,y,dip,flight,f){
    const h=(lens[2]<700?102:94)*clamp(1+(y-525)*.00049,.8,1.11);
    const dy=dip*h+Math.sin(time*2.24)*2;
    const tilt=flight?.6-f*1.5:c?.signal==='run'&&c.phase==='bite'?.61:Math.sin(time*1.86)*.068+dip*.15;
    if(!flight){
      g.save();g.globalAlpha=.22*(1-clamp(dip));g.translate(x,y);g.scale(1,-.48);
      art.draw(g,'float',3,0,13,h,h);g.restore();
      g.save();g.beginPath();g.rect(x-2*h,y-2*h,4*h,2*h);g.clip();
    }else g.save();
    g.translate(x,y+dy+9);g.rotate(tilt);
    if(F.night(s)>.28)Air.glow(g,0,-h*.83,h*.26,'#ffec8ebe');
    art.draw(g,'float',3,0,0,h,h);
    if(F.night(s)>.28)oval(g,0,-h*.94,3.6,7,'#ffffaf');
    g.restore();
    if(!flight){
      const t=c.time,r=c.phase==='bite'?1:c.dip;
      ring(g,x,y,18+Math.sin(t*2)*2,.88,.24);
      if(c.phase==='drift'&&t<1.3)for(let j=0;j<2;j++)ring(g,x,y,(t-j*.2)*96,1-t/1.3);
      if(r||c.phase==='bite')for(let j=0;j<2;j++){
        const a=(t*1.74+j*.5)%1;ring(g,x,y,18+a*(c.phase==='bite'?88:48),1-a);
      }
    }
  }
  function spray(x,y,q,amp){
    for(let i=0;i<21;i++){
      const life=(q*.95+i*.39)%1;
      const u=x+Math.sin(i*48.7)*(22+life*83)*amp;
      const v=y-(life-life*life)*amp*(60+i*8);
      g.globalAlpha=.9*(1-life);
      oval(g,u,v,1+i%4,2+i%6,'#e9fdff',i*.19);
    }
    g.globalAlpha=1;
  }
  function companion(){
    // 老乔的青色小漂始终在左侧远水。鱼线从画外来，轻摆时不发玩家的咬口声。
    if(!withJoe())return;
    const [l,t,w,h]=lens;
    const x=l+w*.16+6*Math.sin(time*.66),y=t+h*.435+2*Math.cos(time*1.8);
    const scale=clamp(w/1250,.82,1.25);
    g.save();
    g.lineCap='round';g.lineWidth=1.4;g.strokeStyle='#fff8dcb0';
    g.beginPath();g.moveTo(l-w*.03,t+h*.29);g.quadraticCurveTo(l+.08*w,y-20,x,y);g.stroke();
    g.translate(x,y);g.scale(scale,scale);
    ring(g,0,0,14+Math.sin(time*2),.62);
    g.globalAlpha=.22;oval(g,0,10,5,12,'#1d6674');g.globalAlpha=1;
    const drift=(time+2.8)%11.7;
    const dip=drift<.86?Math.pow(Math.sin(drift*Math.PI/.86),2)*12:0;
    if(dip)ring(g,0,0,17+drift*41,1-drift);
    g.beginPath();g.rect(-40,-75,80,75);g.clip();
    g.translate(0,dip);g.rotate(.09*Math.sin(time*1.7));
    g.fillStyle='#274c51';g.fillRect(-1,-51,2,52);
    oval(g,0,-14,6.8,14,'#18424c');oval(g,0,-15,5.8,12.8,'#338eb6');
    oval(g,-2,-18,1.5,5.5,'#a7ecf3');oval(g,0,-13,6,2.7,'#fff8d5');
    oval(g,0,-49,2.6,5,'#1a638b');g.restore();
  }
  function draw(){
    resize();
    const bg=Air.imageFor(s,'fishing-'+spot);
    if(bg.naturalWidth)g.drawImage(bg,0,0,1600,900);
    else{g.fillStyle='#458d85';g.fillRect(0,0,1600,900)}
    Air.water(g,s,time,0,spot==='pool'?342:288,1600,557,210);
    companion();
    Air.light(g,s,time,spot==='dock'?[[336,114,67]]:[],true);
    Air.weather(g,s,time,true);
    const [l,t,w,h]=lens;
    if(!c||c.settled){rod(l+w*.51,t+h*.6,false,false,1);return}
    let x=c.x+c.drift,y=c.y;
    const f=clamp(c.time/.79),flight=c.phase==='flight',fight=c.phase==='fight';
    if(flight){
      x=(l+w*.81)*(1-f)+c.x*f;y=(t+h*.54)*(1-f)+c.y*f-300*Math.sin(f*Math.PI);
    }
    if(fight){
      const k=clamp(c.far);
      const shift=(.07+.067*c.pull)*Math.sin(c.time*2.15)*k;
      x=l+w*(.5+shift)+k*(c.x-l-.5*w);
      y=clamp(t+h*.81+k*(c.y-t-h*.81)+35*c.pull*Math.sin(c.time*5),325,t+h*.85);
      const q=c.time*2.25;
      g.save();g.translate(x,y+18);g.rotate(Math.sin(q)*.38);
      g.globalAlpha=.16+.07*Math.sin(q*.45);
      if(!c.catch.odd){
        const size=38+c.catch.power*65;
        oval(g,0,0,size*.56,size*.156,'#0c4440');
        const tail=12*Math.sin(q*4);
        g.fillStyle='#0c4440';g.beginPath();g.moveTo(-size*.44,0);g.lineTo(-size*.74,-17+tail);g.lineTo(-size*.74,17+tail);g.closePath();g.fill();
      }
      g.restore();
      for(let i=0;i<4;i++){const a=(q+i*.25)%1;ring(g,x,y,18+a*96,1-a)}
      spray(x,y,c.time*2.2,.46+c.pull*.91);
    }
    rod(x,y,fight,flight,f);
    if(!fight){
      float(x,y,c.dip,flight,f);
      if(c.phase==='drift'&&c.time<.46)spray(x,y,c.time*2,.88*(1-c.time/.46));
      if(c.phase==='bite'&&c.time<.36)spray(x,y,c.time*2,.74);
    }
  }
  function frame(dt){
    if(!active())return;
    time+=dt;
    if(budgetDay!==s.day||budgetLevel!==A.level(s,spot)){
      const midnight=budgetDay!==s.day;
      if(midnight&&order){
        order=null;origin=[760,517];bait();
        out.querySelector('[data-fish="order"]')?.remove();
        const line=out.querySelector('.fish-progress');
        if(line)line.textContent='午夜换单了，回岸后可以看看今天的鱼单。';
      }
      remaining();
      if(!c)say((midnight?'新的一天。':'钓位修好了。')+'今天这里还可带走 '+A.left(s,spot)+' 条鱼。');
    }
    if(order&&!c&&orderMinute!==Math.floor(s.minute))bait();
    if(c&&!c.settled){
      if(fast&&c.age>=.52)c.quick();
      else c.update(dt);
      phase();
    }
    const label='第 '+s.day+' 天　'+F.clock(s)+' · '+F.skyName(s);
    if($('#riverTime').textContent!==label)$('#riverTime').textContent=label;
    draw();
  }
  window.Fishing={open,leave,active,frame,key,drop};
})();
