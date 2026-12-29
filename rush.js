// 钟楼下的早市。六张订单只用关号排布商品，重玩和朋友拿到的是同一场。
(() => {
'use strict';
const F=window.Farm;
const levels=[
  ['面包房的早晨',30,['tomato'],80,8],
  ['一罐果酱',33,['apple','strawberry'],126,12],
  ['农夫的午餐',36,['egg','maize'],166,18],
  ['溪边野餐',39,['carrot','milk','apple'],217,24],
  ['林子里的晚饭',42,['mushroom','berry','honey'],268,32],
  ['钟楼下的长桌',45,['tomato','egg','cabbage'],320,50]
].map(([name,time,wanted,goal,bonus],i)=>{
  const good=12+i*3,max=good*16-10;
  return {name,time,wanted,goal,bonus,good,max,marks:[goal,Math.ceil((goal+max*.89)*.5),Math.ceil(max*.89)]};
});
const wares=['apple','tomato','egg','cabbage','strawberry','honey','berry','maize','milk','carrot','mushroom'];
const create=()=>({best:levels.map(()=>0)});
const rank=(i,score)=>levels[i].marks.filter(n=>score>=n).length;
const stars=s=>s.rush.best.reduce((n,v,i)=>n+rank(i,v),0);
const cleared=s=>s.rush.best.filter((score,i)=>rank(i,score)>0).length;
function validate(raw){
  const best=raw?.best;
  for(const [i,level] of levels.entries()){
    if(!Array.isArray(best)||best.length!==levels.length||!Number.isSafeInteger(best[i])||best[i]<0||
      best[i]>level.max||(i>0&&best[i]&&!rank(i-1,best[i-1])))throw Error('赶集成绩不完整。');
  }
  return {best:best.slice()};
}
const code=(i,score)=>'谷赛-'+(i+1)+'-'+score;
function decode(text){
  const m=/^谷赛-([1-6])-(0|[1-9][0-9]{0,2})$/.exec(String(text).trim());
  return m&&+m[2]<=levels[m[1]-1].max?{index:m[1]-1,score:+m[2]}:null;
}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function plan(i){
  const {time,wanted,good}=levels[i],other=wares.filter(id=>!wanted.includes(id));
  const n=17+6*i,lanes=i<2?4:i<4?5:6,fall=2.85-.21*i;
  let seed=7724+371*i,last=-1;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const pick=list=>list[Math.floor(random()*list.length)];
  const row=Array.from({length:n},(_,j)=>j<good);
  // 第一件永远在正中，收尾也留一次追回连击的机会。
  [row[1],row[n-1]]=[row[n-1],row[1]];
  for(let j=n-2;j>1;j--){
    const k=1+Math.floor(random()*j);
    [row[j],row[k]]=[row[k],row[j]];
  }
  const drops=[];
  for(let j=0;j<n;j++){
    const at=fall+j*(time-fall-.42)/(n-1);
    let lane=Math.floor(random()*lanes);
    if(lane===last)lane=(lane+1+Math.floor(random()*(lanes-1)))%lanes;
    const x=j?(lane+.5)/lanes:.5;
    const add=(id,x)=>drops.push({id,x,at,fall,drift:j?random()*.092-.046:0,tilt:random()-.5});
    add(pick(row[j]?wanted:other),x);
    if(i>=2&&row[j]&&j>0&&j%(8-i)===0)add(pick(other),((lane+Math.ceil(lanes/2))%lanes+.5)/lanes);
    last=lane;
  }
  return drops;
}
class Round {
  constructor(index,target=null){
    if(!Number.isInteger(index)||!levels[index])throw Error('没有这张订单');
    this.index=index;this.level=levels[index];this.target=target;this.drops=plan(index);
    this.x=this.aim=.5;this.time=this.score=this.combo=this.longest=this.hits=this.wrong=this.next=0;
    this.finished=false;this.saved=false;
  }
  move(x){if(Number.isFinite(x))this.aim=clamp(x,.065,.935)}
  tick(dt,direction=0){
    const events=[];
    if(this.finished||!Number.isFinite(dt)||dt<=0)return events;
    const to=Math.min(this.level.time,this.time+dt);
    const until=at=>{
      const distance=(at-this.time)*1.46;
      if(direction)this.aim=clamp(this.x+Math.sign(direction)*distance,.065,.935);
      this.x+=clamp(this.aim-this.x,-distance,distance);
      this.time=at;
    };
    while(this.next<this.drops.length&&this.drops[this.next].at<=to){
      const d=this.drops[this.next++];until(d.at);
      const dx=Math.abs(this.x-d.x),need=this.level.wanted.includes(d.id);
      const caught=dx<=.118-this.index*.005;
      if(caught&&need){
        this.hits++;this.combo++;this.longest=Math.max(this.longest,this.combo);
        const n=10+Math.min(4,this.combo-1)+(dx<.047?2:0);
        this.score+=n;events.push({x:d.x,good:true,label:'+'+n});
      }else if(caught||need){
        this.combo=0;
        const n=Math.min(5,this.score);
        if(caught){this.wrong++;this.score-=n}
        events.push({x:d.x,good:false,label:caught?(n?'−'+n:'不用接'):'漏了'});
      }
    }
    until(to);this.finished=to>=this.level.time;
    return events;
  }
  finish(s){
    if(!this.finished||this.saved)return null;
    this.saved=true;
    const i=this.index,score=this.score,old=s.rush.best[i],grade=rank(i,score);
    const practice=this.target!==null||i>cleared(s);
    const bonus=!practice&&grade&&!rank(i,old)?this.level.bonus:0;
    if(!practice)s.rush.best[i]=Math.max(old,score);
    if(bonus){
      s.coins=Math.min(100000000,s.coins+bonus);
      F.note(s,'在钟楼下送完了「'+this.level.name+'」的订单，得了 '+bonus+' 枚金币。');
    }
    return {grade,practice,bonus,record:!practice&&score>old};
  }
}

const img=k=>'<canvas data-item="'+k+'"></canvas>';
const btn=(key,text,cls='soft')=>'<button data-rush="'+key+'" class="'+cls+'">'+text+'</button>';
const starLine=n=>'<span class="rush-stars" aria-label="'+n+' 星">'+'★'.repeat(n)+'<i>'+'★'.repeat(3-n)+'</i></span>';
function open({s,show,save,sync},challenge){
  show('rush','赶集挑战','<div class="rush-game"><div class="rush-awning"></div><div class="rush-head"></div>'+
    '<div class="rush-court"><canvas id="rushCanvas" aria-label="左右移动篮子。拖动、轻点，或按方向键。"></canvas></div>'+
    '<div class="rush-paper"></div></div>','rush-page');
  const panel=document.querySelector('#panel'),$=q=>panel.querySelector(q);
  const root=$('.rush-game'),paper=$('.rush-paper'),head=$('.rush-head'),canvas=$('#rushCanvas');
  const context=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const held=new Set();
  let round=null,frame=0,prev=0,bits=[],pointer=null,stage='',lastHit=-1,w=0,h=0;
  function stageTo(next){
    stage=next;root.dataset.stage=next;held.clear();pointer=null;prev=0;
    panel.focus({preventScroll:true});
    cancelAnimationFrame(frame);
    paper.hidden=stage==='run';paper.scrollTop=0;
    if(!paper.hidden)paper.innerHTML='';
  }
  function pictures(scope){
    scope.querySelectorAll('canvas[data-item]').forEach(c=>Produce.picture(c));
  }
  function menu(){
    stageTo('menu');round=null;
    head.innerHTML='<strong>钟楼集市</strong><span>★ '+stars(s)+' / 18</span>';
    paper.innerHTML='<div class="rush-heading">'+img('basket')+'<div><h3>赶集挑战</h3><p>左右移动篮子，只接订单上画的东西。</p></div></div>'+
      '<div class="rush-levels">'+levels.map((v,i)=>{
        const locked=i>cleared(s),best=s.rush.best[i];
        return '<button data-rush="level-'+i+'" '+(locked?'disabled':'')+'><span>第 '+(i+1)+' 关 · '+v.time+' 秒</span><b>'+v.name+'</b>'+
          '<div>'+v.wanted.map(img).join('')+'</div>'+(locked?'<small>先过上一关</small>':best?
          starLine(rank(i,best))+'<small>最高 '+best+' 分</small>':'<small>'+v.goal+' 分过关 · 首过 +'+v.bonus+'</small>')+'</button>';
      }).join('')+'</div><p>这里的货由摊主准备，不会拿走你的收成。</p>'+
      '<div class="rush-controls">'+btn('code','输入挑战码')+btn('start','开始第 '+Math.min(6,cleared(s)+1)+' 关','primary')+'</div>';
    pictures(paper);
  }
  function codePage(){
    stageTo('code');
    paper.innerHTML='<h3>和朋友比一场</h3><p>输入朋友的挑战码，就能用同一张订单、同样的落点练习。这里没有奖励，也不会改自己的成绩。</p>'+
      '<input class="rush-code" id="rushEntry" aria-label="挑战码" maxlength="24" autocomplete="off" placeholder="谷赛-2-99">'+
      '<div role="status"></div><div class="rush-controls">'+btn('menu','返回')+btn('compare','去练习','primary')+'</div>';
  }
  function board(){
    const v=round.level;
    head.innerHTML='<div class="rush-score"><b></b><small></small></div>'+
      '<div class="rush-order"><small>只接</small>'+v.wanted.map(img).join('')+'</div>'+
      '<div class="rush-clock"></div>'+btn('pause','暂停','rush-pause');
    pictures(head);
    head.querySelector('.rush-order').setAttribute('aria-label','只接'+v.wanted.map(k=>F.data[k].name).join('、'));
    stats();
  }
  function stats(){
    const label=(q,t)=>{const el=head.querySelector(q);if(el.textContent!==t)el.textContent=t};
    label('b',round.score+' / '+round.level.goal);
    label('small',round.target!==null?'练习 · 对方 '+round.target+' 分':round.combo>1?round.combo+' 连击':'第 '+(round.index+1)+' 关');
    label('.rush-clock',Math.ceil(round.level.time-round.time)+'s');
  }
  function start(i,opponent=null){
    if(opponent===null&&i>cleared(s))return;
    round=new Round(i,opponent);bits=[];lastHit=-1;
    board();
    if(opponent!==null){
      stageTo('challenge');draw();
      paper.innerHTML='<h3>第 '+(i+1)+' 关 · '+round.level.name+'</h3><p>朋友得了 '+opponent+' 分。拖动篮子只接'+
        round.level.wanted.map(k=>F.data[k].name).join('、')+'。</p><p>这一局是练习。不会解锁关卡、修改最高分或领取奖励。</p>'+
        '<div class="rush-controls">'+btn('menu','返回')+btn('resume','开始比试','primary')+'</div>';
    }else resume();
  }
  function resume(){
    stageTo('run');round.aim=round.x;
    draw();frame=requestAnimationFrame(loop);
  }
  function pause(){
    if(stage!=='run')return;
    stageTo('pause');
    paper.innerHTML='<h3>先歇一会儿</h3><p>接'+round.level.wanted.map(k=>F.data[k].name).join('、')+'。接在篮子正中，多得 2 分。连着接对，每件最多再加 4 分。</p>'+
      '<p>接错最多扣 5 分。漏接只断连击。可以点按、拖动，或按左右方向键和 A、D。按空格暂停。</p>'+
      '<div class="rush-controls">'+btn('menu','选关')+btn('retry','重新来')+btn('resume','继续接单','primary')+'</div>';
  }
  function end(){
    stageTo('result');
    const result=round.finish(s),v=round.level;
    if(!result.practice){if(sync)sync();else save()}
    Nature.play(result.grade?'bell':'click');
    const heading=result.practice?(round.score>round.target?'超过朋友了':round.score===round.target?'打成平手了':'下次再比'):result.grade?'订单送到了':'再试一次吧';
    const news=result.practice?'朋友 '+round.target+' 分 · 练习成绩不入榜':result.bonus?'首过奖励，收到 '+result.bonus+' 枚金币':
      !result.grade?'还差 '+(v.goal-round.score)+' 分，接在正中能多拿几分。':result.record?'刷新了自己的纪录！':'这一关的奖励已经领过了。';
    paper.innerHTML='<h3>'+heading+'</h3>'+starLine(result.grade)+'<strong class="rush-total">'+round.score+' 分</strong>'+
      '<p>接对 '+round.hits+' 件 · 接错 '+round.wrong+' 件 · 最高 '+round.longest+' 连击</p><p>'+news+'</p>'+
      '<div class="rush-controls"><input class="rush-code" aria-label="这一局的挑战码" id="rushShare" readonly value="'+code(round.index,round.score)+'">'+btn('copy','复制挑战码')+'</div>'+
      '<small role="status">只含关号和分数。朋友可在「赶集挑战」里输入。</small>'+
      '<div class="rush-controls">'+btn('menu','选关')+btn('retry','再来一局','primary')+
      (result.grade&&!result.practice&&round.index<5?btn('next','下一关'):'')+'</div>';
  }
  function fit(){
    w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2,1800/w,1350/h);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);context.setTransform(ratio,0,0,ratio,0,0);
    draw();
  }
  function draw(){
    if(!w||!h)return;
    const g=context;g.clearRect(0,0,w,h);
    if(!round)return;
    const t=round.time,x=round.x*w,size=clamp(Math.min(w*.123,h*.16),31,70);
    const width=w*(.236-round.index*.01),base=h-Math.max(9,h*.06);
    const basketH=Math.min(width*.75,h*.175),lip=base-basketH*.59;
    const sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#17353123');sky.addColorStop(1,'#162c3233');g.fillStyle=sky;g.fillRect(0,0,w,h);
    g.save();g.translate(x,lip);g.lineCap='round';
    g.fillStyle='#fceeb72b';g.fillRect(-width/2,-lip,width,lip);
    g.strokeStyle='#fff0bcce';g.lineWidth=2;g.setLineDash([4,8]);
    g.beginPath();g.moveTo(0,-7);g.lineTo(0,-lip);g.stroke();g.setLineDash([]);
    g.restore();
    for(let i=round.next;i<round.drops.length;i++){
      const d=round.drops[i],progress=1-(d.at-t)/d.fall;
      if(progress<0)break;
      const u=w*(d.x+d.drift*Math.sin(Math.PI*progress)),v=-size*.52+(lip+size*.52)*(.76*progress+.24*progress*progress);
      const wanted=round.level.wanted.includes(d.id);
      g.save();g.translate(u,v);g.rotate(reduce?0:d.tilt*.54*Math.sin(t*3+i));
      g.shadowBlur=7;g.shadowColor='#39230ed6';g.shadowOffsetY=3;
      Air.oval(g,0,0,size*.56,size*.56,wanted?'#fff8dced':'#f3dfc9ea');
      g.shadowBlur=g.shadowOffsetY=0;g.lineWidth=2;g.strokeStyle=wanted?'#edb24d':'#ab7754';g.stroke();
      Produce.draw(g,d.id,3,0,0,size*.85,size*.85,true);
      if(!wanted&&round.index===0){
        Air.oval(g,size*.36,-size*.38,9,9,'#974831');
        g.font='bold 15px sans-serif';g.fillStyle='#fffbee';g.textAlign='center';g.fillText('×',size*.36,-size*.38+5);
      }
      g.restore();
    }
    const pulse=reduce?0:Math.max(0,1-(t-lastHit)*4);
    Air.oval(g,x,base-2,width*.52,basketH*.092,'#3826088a');
    g.save();g.translate(x,base-pulse*6);
    const woven=g.createLinearGradient(0,-basketH*.66,0,0);
    woven.addColorStop(0,'#d99842');woven.addColorStop(.6,'#ac5f28');woven.addColorStop(1,'#7c4124');
    g.fillStyle=woven;g.strokeStyle='#623c20';g.lineWidth=2;g.lineJoin='round';g.beginPath();
    g.moveTo(-width*.49,-basketH*.61);g.lineTo(width*.49,-basketH*.61);g.lineTo(width*.4,-3);
    g.quadraticCurveTo(0,3,-width*.4,-3);g.closePath();g.fill();g.stroke();
    g.save();g.clip();
    for(let row=0;row<5;row++)for(let k=-6;k<6;k++){
      g.fillStyle=(row+k)%2?'#f7bd644f':'#733d285e';
      g.fillRect(k*width/11+1,-basketH*.58+row*basketH*.11,width/11-2,basketH*.08);
    }
    g.restore();
    g.lineCap='round';
    for(const [weight,color] of [[10,'#704323'],[7,'#efb567'],[2,'#ffde8b']]){
      g.lineWidth=weight;g.strokeStyle=color;g.beginPath();g.moveTo(-width/2,-basketH*.62);g.lineTo(width/2,-basketH*.62);g.stroke();
    }
    g.fillStyle='#526c41';g.fillRect(-width*.095,-basketH*.6,width*.19,basketH*.58);
    g.font='bold '+Math.min(22,basketH*.37)+'px serif';g.textAlign='center';g.fillStyle='#fff0b7';g.fillText('✦',0,-basketH*.19);
    g.restore();
    for(const b of bits){
      const age=t-b.time;
      g.save();g.translate(b.x*w,lip-size*.58-(reduce?0:age*86));g.globalAlpha=clamp(1-age*1.3,0,1);
      g.font='bold '+clamp(size*.55,17,28)+'px sans-serif';g.textAlign='center';g.lineWidth=5;g.lineJoin='round';
      g.strokeStyle=b.good?'#385535':'#743627';g.fillStyle=b.good?'#fff3ac':'#ffedda';
      g.strokeText(b.label,0,0);g.fillText(b.label,0,0);
      if(b.good&&!reduce)for(let j=0;j<7;j++)Air.oval(g,Math.sin(j*2.7)*age*95,Math.cos(j*2.7)*age*75,3,2,'#ffef91',j);
      g.restore();
    }
    if(t<2.35){
      g.save();g.font='bold '+clamp(w*.035,14,20)+'px sans-serif';g.textAlign='center';g.lineWidth=5;g.lineJoin='round';
      g.strokeStyle='#234738';g.fillStyle='#fff5c7';
      const prompt='左右拖动篮子，只接上面的货';
      g.strokeText(prompt,w*.5,h*.47);g.fillText(prompt,w*.5,h*.47);g.restore();
    }
  }
  function loop(at){
    if(stage!=='run'||!root.isConnected)return;
    const dt=prev?Math.min(.13,(at-prev)*.001):0;prev=at;
    const dir=Number(held.has('ArrowRight')||held.has('KeyD'))-Number(held.has('ArrowLeft')||held.has('KeyA'));
    for(const e of round.tick(dt,dir)){
      bits.push({...e,time:round.time});
      if(e.good){lastHit=round.time;Nature.play('harvest')}else Nature.play('nibble');
    }
    bits=bits.filter(e=>round.time-e.time<.83);
    stats();draw();
    if(round.finished){end();return}
    frame=requestAnimationFrame(loop);
  }
  function point(e){
    const r=canvas.getBoundingClientRect();round.move((e.clientX-r.left)/r.width);
  }
  canvas.onpointerdown=e=>{
    if(stage!=='run'||e.button>0||pointer!==null)return;
    e.preventDefault();panel.focus({preventScroll:true});
    pointer=e.pointerId;canvas.setPointerCapture(pointer);point(e);
  };
  canvas.onpointermove=e=>{if(stage==='run'&&e.pointerId===pointer)point(e)};
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(e.pointerId===pointer)pointer=null};
  async function share(){
    const field=$('#rushShare'),status=paper.querySelector('[role=status]');
    field.select();field.setSelectionRange(0,field.value.length);
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(field.value);
      else if(!document.execCommand('copy'))throw Error();
      status.textContent='已复制。把这串字发给朋友就行。';
    }catch{status.textContent='长按选中的挑战码就能复制。'}
  }
  root.onclick=e=>{
    const b=e.target.closest('[data-rush]');if(!b||b.disabled)return;
    const k=b.dataset.rush;Nature.play('click');
    if(k.startsWith('level-'))start(Number(k.slice(6)));
    if(k==='start')start(Math.min(5,cleared(s)));
    if(k==='pause')pause();
    if(k==='resume'&&(stage==='pause'||stage==='challenge'))resume();
    if(k==='retry')start(round.index,round.target);
    if(k==='next')start(round.index+1);
    if(k==='menu')menu();
    if(k==='copy')share();
    if(k==='code')codePage();
    if(k==='compare'){
      const c=decode($('#rushEntry').value);
      if(c)start(c.index,c.score);
      else paper.querySelector('[role=status]').textContent='没读到完整的挑战码。请检查关号和分数。';
    }
  };
  function key(e){
    if(stage==='code'&&e.key==='Enter'){e.preventDefault();$('[data-rush=compare]').click();return}
    if(stage!=='run'&&stage!=='pause')return;
    if(e.code==='Escape'||e.code==='Space'&&!e.target.closest('button')){
      e.stopPropagation();e.preventDefault();
      if(!e.repeat)stage==='run'?pause():resume();
    }else if(stage==='run'&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault();held.add(e.code);
    }
  }
  const release=e=>held.delete(e.code);
  const hide=()=>{if(document.hidden)pause()};
  const resize=new ResizeObserver(fit);
  const cleanup=new MutationObserver(()=>{
    if(root.isConnected)return;
    cancelAnimationFrame(frame);resize.disconnect();cleanup.disconnect();
    panel.removeEventListener('keydown',key);window.removeEventListener('keyup',release);
    window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hide);
    canvas.width=canvas.height=1;
  });
  resize.observe(canvas);cleanup.observe(panel,{childList:true});
  panel.addEventListener('keydown',key);window.addEventListener('keyup',release);
  window.addEventListener('blur',pause);document.addEventListener('visibilitychange',hide);
  let friend=decode(challenge);
  if(!friend&&location.hash.startsWith('#rush=')){
    try{friend=decode(decodeURIComponent(location.hash.slice(6,86)))}catch{}
    try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
  }
  fit();menu();if(friend)start(friend.index,friend.score);
}
window.Rush={create,validate,cleared,stars,open,decode,code,levels,plan,Round,rank};
})();
