// 山麓工场。记住上次结算时刻和做了一半的进度，日常绘图只读账，不按帧写库存。
(() => {
  'use strict';
  const F=window.Farm,M=window.Workshop;
  const plans={
    lumberyard:{
      name:'采木场',worker:'西蒙',daily:15,product:'wood',rates:[7,9,12,15],
      text:'把山坡上风折的树枝拖回来，去掉树皮，架在通风处慢慢阴干。',
      costs:[{},{coins:42,wood:8,stone:4},{coins:128,wood:16,stone:9,brick:6},
        {coins:285,wood:30,stone:19,brick:14,beam:6}],
      rush:[['送一篮午饭',{carrot:2,egg:1},2],['压稳拖木道',{stone:2,bun:1},4]]
    },
    quarry:{
      name:'采石场',worker:'洛塔',daily:19,product:'stone',rates:[5,7,9,12],
      text:'沿着石头天然的纹路打入木楔。第一批石料就从溪边这块旧石台开采。',
      costs:[{},{coins:52,wood:6,stone:5},{coins:145,wood:14,stone:12,brick:7},
        {coins:298,wood:25,stone:24,brick:16,beam:7}],
      rush:[['送番茄和玉米',{tomato:2,maize:1},2],['架一段滑道',{wood:3,cheese:1},4]]
    },
    kiln:{
      name:'砖窑',worker:'米娅',daily:24,product:'brick',rates:[4,6,9,12],
      text:'坡脚有一层红泥。泥坯在檐下晾透，再进窑烧成一块块结实的红砖。',
      costs:[{wood:4,stone:3},{coins:60,wood:9,stone:8,brick:4},{coins:156,wood:18,stone:14,brick:10,beam:4},
        {coins:330,wood:32,stone:25,brick:18,beam:9}],
      rush:[['给窑工送柴和菜',{wood:1,carrot:1},1],['加砌一层窑床',{stone:2,wood:2},3]]
    },
    sawmill:{
      name:'木工坊',worker:'诺亚',daily:29,product:'beam',rates:[3,5,7,9],
      text:'大锯沿着墨线慢慢往前走。直而长的好木头，正适合架在屋顶上。',
      costs:[{coins:30,wood:7,stone:5,brick:3},{coins:85,wood:13,stone:10,brick:7,beam:2},
        {coins:175,wood:23,stone:19,brick:13,beam:5},{coins:370,wood:34,stone:29,brick:24,beam:12}],
      rush:[['备好木头和鲜奶',{wood:2,milk:2},1],['铺好护木毡',{wood:3,cloth:1},2]]
    }
  };
  const ids=Object.keys(plans),limit=100000000,dayMinutes=1440,terms=[1,3,7];
  const valid=(n,cap)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const clock=s=>(s.day-1)*dayMinutes+s.minute;
  const here=s=>s.place==='works';
  function create(){
    return Object.fromEntries(ids.map(k=>[k,{level:k==='lumberyard'?1:0,at:k==='lumberyard'?390:0,stock:0,boost:0,contract:null}]));
  }
  // 旧档只从迁入工场的这一刻开工，不把之前的日子兑现成木料。
  function start(s){
    s.works=create();
    s.works.lumberyard.at=clock(s);
    return s.works;
  }
  const migrating=new WeakSet();
  function validate(raw,s,version=s.v){
    const a=create(),check=ok=>{if(!ok)throw Error('山麓工场的账本不完整。')};
    check(raw&&typeof raw==='object'&&!Array.isArray(raw));
    for(const id of ids){
      const q=raw[id];
      check(q&&valid(q.level,4)&&(id!=='lumberyard'||q.level));
      const cap=q.level?plans[id].rates[q.level-1]*3:0;
      check(Number.isFinite(q.at)&&q.at>=0&&q.at<=clock(s)&&Number.isFinite(q.stock)&&q.stock>=0&&q.stock<=cap&&
        valid(q.boost,Math.floor(q.at/dayMinutes)+1)&&(!q.boost||q.boost<=s.day));
      check(q.level||!q.at&&!q.stock&&!q.boost);
      a[id]={level:q.level,at:q.at,stock:q.stock,boost:q.boost,contract:null};
      if(q.contract!==undefined&&q.contract!==null){
        const {from,days,tier}=q.contract;
        check(valid(tier,q.level)&&tier>0&&terms.includes(days)&&Number.isFinite(from)&&from>=0&&from<=q.at);
        a[id].contract={from,days,tier};
        if(version>=7&&q.contract.paused!==undefined){
          const paused=q.contract.paused;
          check(Number.isFinite(paused)&&paused>0&&paused<=q.at-from);
          a[id].contract.paused=paused;
        }
      }
    }
    if(version<7){
      // 旧版按日历计费。先结清上次保存前的时间，第一次进谷补算离线时间后再结清一次。
      settleLegacy({...s,works:a});
      if(s.stamp)migrating.add(s);
    }
    return a;
  }
  const level=(s,id)=>ids.includes(id)?s.works?.[id]?.level||0:0;
  const rate=(s,id)=>level(s,id)?plans[id].rates[level(s,id)-1]:0;
  const capacity=(s,id)=>3*rate(s,id);
  const cost=(s,id)=>ids.includes(id)?plans[id].costs[level(s,id)]||null:null;
  const until=c=>c.from+c.days*dayMinutes+(c.paused||0);
  // q.at 是上一次领取、签约、扩建或赶工时刻。每段只为实际能双倍生产的时间计工。
  const fillMinutes=(s,id,stock)=>(capacity(s,id)-stock)*dayMinutes/(2*rate(s,id));
  const payFor=(id,tier,days)=>(plans[id].daily+3*(tier-1))*days;
  const wage=(s,id,days)=>level(s,id)&&terms.includes(days)?payFor(id,level(s,id),days):null;
  function timeLeft(s,id){
    const c=level(s,id)&&s.works[id].contract;
    if(!c)return 0;
    const q=s.works[id],spent=Math.min(clock(s)-q.at,fillMinutes(s,id,q.stock));
    return Math.max(0,Math.round((until(c)-q.at-spent)*1000000)/1000000);
  }
  const staffed=(s,id)=>timeLeft(s,id)>0;
  const output=(s,id)=>rate(s,id)*(staffed(s,id)?2:1);
  function amount(s,id){
    if(!level(s,id))return 0;
    const q=s.works[id],now=clock(s),elapsed=Math.max(0,now-q.at),c=q.contract;
    // 只给本次生产与合同重叠的时间加一份产量。即使离线跨过期满时刻，也不按整段翻倍。
    const extra=c?Math.max(0,Math.min(now,until(c))-Math.max(q.at,c.from)):0;
    const n=q.stock+(elapsed+extra)*rate(s,id)/dayMinutes;
    const snapped=Math.abs(n-Math.round(n))<1e-8?Math.round(n):n;
    return Math.min(capacity(s,id),snapped);
  }
  const ready=(s,id)=>id===undefined?ids.reduce((n,k)=>n+ready(s,k),0):Math.floor(amount(s,id));
  const full=(s,id)=>level(s,id)>0&&ready(s,id)===capacity(s,id);
  const paused=(s,id)=>staffed(s,id)&&full(s,id);
  // 按需计算，读面板和存读档不会重复延长雇期。只有真正腾出位置才记下本次停工时间。
  function resume(s,id){
    if(!paused(s,id))return;
    const q=s.works[id],wait=clock(s)-q.at-fillMinutes(s,id,q.stock);
    if(wait>0)q.contract.paused=(q.contract.paused||0)+wait;
  }
  function settleLegacy(s){
    for(const id of ids){
      const q=s.works[id];
      if(q.contract&&full(s,id)){q.stock=capacity(s,id);q.at=clock(s)}
    }
  }
  function migrated(s){
    if(migrating.delete(s))settleLegacy(s);
  }
  function remaining(s,id){
    if(!level(s,id)||full(s,id))return 0;
    const n=amount(s,id);
    const normal=(Math.floor(n)+1-n)*dayMinutes/rate(s,id);
    return Math.max(normal/2,normal-timeLeft(s,id));
  }
  function hire(s,id,days){
    const price=wage(s,id,days);
    if(!here(s)||!price||staffed(s,id)||full(s,id)||s.coins<price)return false;
    const q=s.works[id],now=clock(s);
    // 先按旧合同结清所有已做进度。工钱一次付清，扩建也不追补差价。
    q.stock=amount(s,id);q.at=now;s.coins-=price;
    q.contract={from:now,days,tier:q.level};
    window.Ledger?.wages?.(s,price);
    F.note(s,'请'+plans[id].worker+'来'+plans[id].name+'帮忙 '+days+' 个谷中日，付了 '+price+' 金币。');
    return true;
  }
  function headline(s){
    const n=ready(s);
    return n?'有 '+n+' 份建材可领':!level(s,'quarry')?'免费开采石场':'下一份还要 '+F.realTime(Math.min(...ids.filter(k=>level(s,k)).map(k=>remaining(s,k))));
  }
  const canBuild=(s,id)=>here(s)&&!!cost(s,id)&&M.afford(s,cost(s,id));
  function build(s,id){
    if(!canBuild(s,id))return false;
    const old=amount(s,id),q=s.works[id],bill=cost(s,id);
    if(Object.keys(bill).length&&!M.spend(s,bill))return false;
    // 先按原来的速度结算，余下的半份也保留。扩建不会把停工的旧时间再算一遍。
    resume(s,id);q.stock=old;q.at=clock(s);q.level++;
    F.note(s,plans[id].name+(q.level===1?'开工了。':'扩建到 '+q.level+' 级。')+'每天能出 '+rate(s,id)+' 份'+M.labels[plans[id].product]+'。');
    return true;
  }
  function boostInfo(s,id,option=0){
    if(!level(s,id)||!valid(option,1))return null;
    const [title,cost,base]=plans[id].rush[option],n=base+Number(level(s,id)>=3);
    const room=Math.floor(capacity(s,id)-amount(s,id));
    return {title,cost,n,room,spent:s.works[id].boost===s.day,enough:M.afford(s,cost)};
  }
  function boost(s,id,option=0){
    if(!here(s))return false;
    const a=boostInfo(s,id,option);
    if(!a||a.spent||!a.enough||a.room<a.n||!M.spend(s,a.cost))return false;
    const q=s.works[id];
    q.stock=amount(s,id)+a.n;q.at=clock(s);q.boost=s.day;
    return true;
  }
  function collect(s,id){
    if(!here(s)||id!==undefined&&!ids.includes(id))return false;
    const pack={},batch=[];
    for(const k of id===undefined?ids:[id]){
      const n=ready(s,k);
      if(!n)continue;
      const key=plans[k].product,box=key==='wood'?s.bag:s.ranch.stock;
      if(!valid(box[key]+n,limit))return false;
      // 按工场分开领，装不下的整批留在原处，不改变半份进度、停工时间或雇期。
      if(window.Warehouse&&!window.Warehouse.room(s,{...pack,[key]:n}))continue;
      batch.push({k,key,box,n,part:amount(s,k)-n});pack[key]=n;
    }
    if(!batch.length)return false;
    for(const {k,key,box,n,part} of batch){
      resume(s,k);box[key]+=n;s.works[k].stock=part;s.works[k].at=clock(s);
    }
    window.Warehouse?.received(s,pack);
    for(const {key,n} of batch)window.Ledger?.produce(s,key,n);
    return pack;
  }
  function book(ui,state){
    const {show,btn,item,controls,travel,flash,sync}=ui;
    const labels=M.labels;
    const page=(id,title,body)=>show(id,title,body,'wide-page works-page');
    const hereNow=fn=>here(state())?fn():travel('works',fn);
    const small=t=>'<small>'+t+'</small>';
    const note=t=>'<p class="works-note">'+t+'</p>';
    const market=()=>btn('materialShop','去镇上补货');
    const back=()=>btn('works','山麓工场','sub');
    const detail=id=>btn('worksSite','回'+plans[id].name,'sub',id);
    const earned=pack=>Object.entries(pack).map(([k,n])=>labels[k]+' × '+n).join('、');
    const need=(s,bill)=>'<div class="works-bill">'+Object.entries(bill).map(([k,n])=>{
      const have=M.amount(s,k),stock=s.warehouse?.stock?.[k]||0;
      return '<span class="'+(have<n?'short':'')+'">'+item(k==='coins'?'coin':k)+'<span>'+labels[k]+' '+have+' / '+n+
        small((have<n?'还缺 '+(n-have):'已备齐')+(stock?' · 另存 '+stock:''))+'</span></span>';
    }).join('')+'</div>';
    const banner=(id,text,extra='')=>'<div class="works-lead">'+item(id)+'<span><b>'+text+'</b>'+small(extra)+'</span></div>';
    const date=t=>'第 '+(1+Math.floor(t/dayMinutes))+' 天 '+F.hour(t%dayMinutes);
    const staffing=(s,id)=>'每个谷中日正常产 '+rate(s,id)+' 份，雇人时产 '+2*rate(s,id)+' 份。';
    const dutyText=(s,id)=>plans[id].worker+(paused(s,id)?' · 工时暂停':'帮工')+' · 还剩 '+F.realTime(timeLeft(s,id));
    const onDuty=(s,id)=>staffed(s,id)?'<small class="works-duty'+(paused(s,id)?' paused':'')+'" data-worker="'+id+'">'+dutyText(s,id)+'</small>':'';
    const lineup=s=>ids.map(k=>Number(staffed(s,k))).join('');
    const timeText=(s,id)=>full(s,id)?'已放满，领取后继续干活':'下一份 · 现实 '+F.realTime(remaining(s,id));
    const clockText=(s,id)=>'<small data-worktime="'+id+'">'+timeText(s,id)+'</small>';
    const fillTime=(s,id)=>F.realTime(fillMinutes(s,id,amount(s,id)));
    const savedTime=(s,id,days)=>F.realTime(Math.max(0,days*dayMinutes-fillMinutes(s,id,amount(s,id))));
    const track=(s,id)=>'<span class="works-bar"><i style="width:'+Math.min(100,100*amount(s,id)/capacity(s,id))+'%"></i></span>';
    // 菜单里时间照走。只更新倒计时，有新产物或换日时才重绘，换页后旧计时器自行停止。
    function watch(fn){
      const root=ui.$('#panel .works-timed'),s=state(),n=ready(s),d=s.day,crew=lineup(s);
      if(!root)return;
      function update(){
        if(!root.isConnected||state()!==s||!here(s))return;
        if(s.day!==d||n!==ready(s)||crew!==lineup(s)){fn();return}
        root.querySelectorAll('[data-worktime]').forEach(el=>el.textContent=timeText(s,el.dataset.worktime));
        root.querySelectorAll('[data-worker]').forEach(el=>{
          el.textContent=dutyText(s,el.dataset.worker);
        });
        root.querySelectorAll('[data-fill]').forEach(el=>el.textContent=fillTime(s,el.dataset.fill));
        root.querySelectorAll('[data-keep]').forEach(el=>el.textContent=savedTime(s,el.dataset.keep,+el.dataset.days));
        setTimeout(update,1000);
      }
      update();
    }
    function works(){
      const s=state();if(!here(s))return hereNow(works);
      const n=ready(s),built=ids.filter(k=>level(s,k)).length;
      const first=ids.find(k=>!level(s,k));
      const task=first?({quarry:'石台已经清好，采石场可以免费开工。',kiln:'攒下 4 份木料、3 份石料，就能砌一座砖窑。',
        sawmill:'木工坊需要木料、石料、红砖和 30 金币。'})[first]:'四处都开工了。收下材料，再给手头最忙的那处扩建。';
      const cards=ids.map(k=>{
        const q=plans[k],tier=level(s,k),count=ready(s,k);
        const title=q.name+(tier?' · '+tier+' 级':'');
        const line=tier?small(labels[q.product]+' '+count+' / '+capacity(s,k)+' 份')+track(s,k)+clockText(s,k)+onDuty(s,k):
          small(k==='quarry'?'免费开工':canBuild(s,k)?'材料齐了':'查看用料')+small('每天产 '+q.rates[0]+' 份'+labels[q.product]);
        return btn('worksSite',item(k)+'<span><b>'+title+'</b>'+line+'</span>',
          'works-card'+(count?' ready':!tier?' unbuilt':''),k);
      }).join('');
      page('works','山麓工场',banner('axe','已有 '+built+' / 4 处工场',task)+
        '<div class="works-grid works-timed">'+cards+'</div>'+
        controls(btn('worksCollect',n?'一起领 · '+n+' 份':'还没有成品','primary','all',!n),btn('close','去工场走走'))+
        note('每处能放三个谷中日的正常产量。工场放满就停，帮工的剩余工时留着，领走建材后接着做。')+
        controls(btn('warehouse','仓库'),market(),btn('tiers','建筑修缮册','sub')));
      watch(works);
    }
    function worksSite(id){
      const s=state();if(!ids.includes(id))return;
      if(!here(s))return hereNow(()=>worksSite(id));
      if(!level(s,id))return worksPlan(id);
      const q=plans[id],k=q.product,n=level(s,id),count=ready(s,id),spent=s.works[id].boost===s.day;
      const pace=staffing(s,id)+'每份现实'+F.realTime(dayMinutes/output(s,id))+'。';
      const status='<div class="works-timed works-stock">'+item(k)+'<div><b>'+labels[k]+' '+count+' / '+capacity(s,id)+' 份</b>'+
        track(s,id)+clockText(s,id)+onDuty(s,id)+'</div></div>';
      page('worksSite',q.name,banner(id,'第 '+n+' 级',pace)+note(q.text)+status+
        controls(btn('worksCollect',count?'领走 '+count+' 份':'等一等','primary',id,!count),
          btn('worksBoost',spent?'今天赶过工了':'赶工','soft',id,spent),
          btn('worksHire',staffed(s,id)?'查看工时':'请人帮忙','soft',id),
          btn('worksPlan',n<4?'扩建到 '+(n+1)+' 级':'看满级产量','soft',id))+
        note('可用'+labels[k]+' '+M.amount(s,k)+' 份。领到的材料直接入库，开工时就能用。')+
        controls(back(),btn('warehouse','仓库'),market()));
      watch(()=>worksSite(id));
    }
    function worksPlan(id){
      const s=state();if(!ids.includes(id))return;
      if(!here(s))return hereNow(()=>worksPlan(id));
      const q=plans[id],n=level(s,id),bill=cost(s,id),free=bill&&!Object.keys(bill).length;
      const ladder='<div class="works-ladder">'+q.rates.map((r,i)=>
        '<span class="'+(i+1===n?'now':i===n?'next':'')+'"><b>'+['Ⅰ','Ⅱ','Ⅲ','Ⅳ'][i]+' 级</b>'+small('日产 '+r+' 份')+small('能存 '+(3*r)+' 份')+'</span>').join('')+'</div>';
      const prompt=free?'旧石台和工具都能用。这次不用交钱，也不用备材料。':
        !bill?'已经扩到最高级。':n?'原来的成品和做到一半的进度都会留下，之后按新速度生产。':
        id==='kiln'?'先让采木场和采石场开工，两处都能自己攒够。':'先砌好砖窑。金币可以靠卖收成或给邻居送货攒。';
      page('worksPlan',n?'扩建'+q.name:'建'+q.name,banner(id,'出产'+labels[q.product],q.text)+ladder+note(prompt)+
        (bill&&!free?need(s,bill)+small('可用 / 所需。周转区的材料能直接用，保管区和留菜不动。'):'')+
        controls(n?detail(id):back(),bill?btn('worksBuild',free?'免费开工':n?'确认扩建':'用料开工','primary',id,!canBuild(s,id)):'')+
        (bill&&!free?controls(btn('warehouse','去仓库'),market(),back()):''));
    }
    function worksBuild(id){
      const s=state();if(!build(s,id)){flash('再看看手头的材料。');return}
      sync();Nature.play('chop');worksSite(id);flash(plans[id].name+'开始干活了。');
    }
    function worksBoost(id){
      const s=state();if(!here(s)||!level(s,id))return;
      const q=plans[id],k=q.product;
      const cards=q.rush.map(([name],i)=>{
        const b=boostInfo(s,id,i),space=b.room>=b.n,ok=!b.spent&&b.enough&&space;
        const text=b.spent?'今天已赶工':!space?'先收成品':!b.enough?'材料还不够':'投入材料 · 加 '+b.n+' 份';
        return '<div class="works-push"><b>'+name+' · '+labels[k]+' +'+b.n+'</b>'+need(s,b.cost)+
          btn('worksRush',text,'primary',id+':'+i,!ok)+'</div>';
      }).join('');
      page('worksBoost',q.name+' · 赶工',note('每处每天任选一次。投入后立刻多做一批，记得领走。正在做的那一份照常继续。')+
        '<div class="works-timed">'+cards+'</div>'+small('可用 / 所需。两种办法共用一次机会，不动保管区和留菜。')+
        controls(detail(id),btn('warehouse','去取料'),back()));
      watch(()=>worksBoost(id));
    }
    function worksRush(key){
      const [id,index]=key.split(':'),s=state(),info=boostInfo(s,id,+index);
      if(!info||!boost(s,id,+index)){flash('这次没赶工，材料都还在。');return}
      sync();Nature.play('chop');worksSite(id);flash('多做了 '+info.n+' 份'+labels[plans[id].product]+'。');
    }
    function worksHire(id){
      const s=state();if(!here(s)||!level(s,id))return;
      const q=plans[id],c=s.works[id].contract,active=staffed(s,id),rest=paused(s,id);
      const pick=btn('worksCollect','领走 '+ready(s,id)+' 份','primary',id);
      if(!active&&full(s,id)){
        page('worksHire',q.name+' · 雇工',banner(id,labels[q.product]+'已放满','先领走成品，腾出地方再请人帮忙。')+
          controls(detail(id),pick,btn('warehouse','仓库')));
        return;
      }
      const title=rest?'工场放满了，'+q.worker+'在歇脚':active?q.worker+'正在帮忙':'请'+q.worker+'帮忙';
      const work=active?'<div class="works-contract"><b>已付 '+payFor(id,c.tier,c.days)+' 金币 · 工时 '+c.days*8+' 小时</b>'+
        small(date(c.from)+' 开工'+(rest?'':' · 不停工时预计'+date(until(c))+' 做完'))+
        onDuty(s,id)+'</div>'+(rest?controls(pick,btn('warehouse','仓库')):''):
        (c?small('上次雇期已在'+date(until(c))+'结束。'):'')+
        '<div class="works-contracts">'+terms.map(n=>{
          const price=wage(s,id,n);
          return btn('worksTerm','<b>'+n+' 个谷中日</b>'+small('现实 '+8*n+' 小时')+'<span>'+price+' 金币</span>',
            'works-term',id+':'+n,s.coins<price);
        }).join('')+'</div>'+small('手上有 '+s.coins+' 金币。工钱按当前等级计算。');
      page('worksHire',q.name+' · 雇工',banner(id,title,staffing(s,id))+
        '<div class="works-timed">'+work+'</div>'+
        note(rest?'领走建材，帮工就按剩余工时继续。离开多久都不会扣掉这段工时。':'帮工期间产量翻倍。工场放满就暂停计时，领走建材后接着做，离线也一样。')+
        note('工钱一次付清，扩建不补差价。工时用完恢复正常产量，不会自动续约。')+
        controls(detail(id),back()));
      watch(()=>worksHire(id));
    }
    function worksTerm(key){
      const [id,n]=key.split(':'),days=+n,s=state(),price=wage(s,id,days);
      if(!here(s)||!price||staffed(s,id))return;
      if(full(s,id))return worksHire(id);
      // 按相同的日历时长比较中途不领的收成，单列装满后保留的工时。
      const q=plans[id],stock=ready(s,id),cap=capacity(s,id),more=rate(s,id)*days;
      const solo=Math.min(cap,stock+more),hired=Math.min(cap,stock+2*more);
      const filled=hired===cap?small('雇人后 <b data-fill="'+id+'">'+fillTime(s,id)+'</b> 放满，保留 <b data-keep="'+id+'" data-days="'+days+'">'+savedTime(s,id,days)+'</b> 工时。'):'';
      const advice='按现在的等级，这次帮工能多产 '+more+' 份'+labels[q.product]+'。'+(filled?'放满后暂停计时，领走再继续。':'');
      page('worksTerm','确认雇期',banner(id,q.worker+' · '+days+' 个谷中日',staffing(s,id))+
        '<div class="works-timed works-contract"><b>帮工 '+days*8+' 小时</b>'+
        small('中途不领，现实 '+days*8+' 小时后能收的'+labels[q.product]+(stock?'（含现有 '+stock+' 份）':''))+
        '<b>雇人 '+hired+' 份　·　不雇 '+solo+' 份</b>'+filled+'</div>'+
        note(advice)+
        note('现在付 '+price+' 金币，工时用完后不会自动续约。')+
        controls(btn('worksHire','再想想','soft',id),btn('worksSign','付 '+price+' 金币开工','primary',key,s.coins<price)));
      watch(()=>worksTerm(key));
    }
    function worksSign(key){
      const [id,n]=key.split(':'),s=state();
      if(full(s,id)){worksHire(id);flash('工场已放满，工钱没有扣。');return}
      if(!hire(s,id,+n)){flash('没能签下这份雇约。工钱没有扣。');return}
      sync();Nature.play('coins');worksHire(id);
    }
    function worksCollect(key){
      const s=state(),all=key==='all',pack=collect(s,all?undefined:key);
      if(!pack){flash(ready(s,all?undefined:key)?'仓库空位不够，建材还在工场。':'暂时没有做好的建材。');return}
      sync();Nature.play('harvest');
      if(!all){worksSite(key);flash(earned(pack)+'已入库。');return}
      const rows=Object.entries(pack).map(([k,n])=>'<span class="ok">'+item(k)+labels[k]+' × '+n+'</span>').join('');
      page('worksTaken','收好建材了','<div class="works-bill">'+rows+'</div>'+
        note(ready(s)?'这些建材已入库。放不下的还在工场，腾出空位再来领。':'建材已入库，开工时就能用。')+
        controls(back(),btn('castle','去城堡'),btn('warehouse','去仓库')));
    }
    return {works,worksSite,worksPlan,worksBuild,worksBoost,worksRush,worksCollect,worksHire,worksTerm,worksSign};
  }
  window.Works={plans,ids,create,start,validate,migrated,level,rate,capacity,cost,amount,ready,full,paused,remaining,headline,canBuild,book,
    build,boostInfo,boost,collect,terms,wage,timeLeft,staffed,output,hire};
})();
