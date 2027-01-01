// 一次抛投从生成水下遭遇，到观漂、提竿和收放线。场景只读取漂和线的状态。
(() => {
  'use strict';
  const F=window.Farm;
  const baits={
    worm:{name:'蚯蚓',hint:'水底慢慢等，适合鲫鱼和鲶鱼。'},
    corn:{name:'甜玉米',hint:'香味散得慢，野鲤和银鲫喜欢。'},
    fly:{name:'毛钩',hint:'找近岸的浅水，清晨试试虹鳟。'},
    lure:{name:'亮片',hint:'远水闪过一道光，大鱼会追过来。'}
  };
  const spots={
    dock:{name:'白桦钓台',hint:'浅滩边的小鱼很多，木桩外面水深。',place:'brook'},
    bridge:{name:'桥下回湾',hint:'水流拐了个弯，阴影里藏着大家伙。',place:'brook'},
    pool:{name:'松影潭',hint:'潭水清凉。天色暗下来，水里偶尔会亮一下。',place:'wood'}
  };
  const quota=5,limits=[quota,8,12,16],numerals=['Ⅰ','Ⅱ','Ⅲ','Ⅳ'];
  const valuable=[1,1.2,1.4,1.7],scarce=[1,1.65,2.5,3.8];
  const prices=[
    {coins:60,wood:4,stone:2},
    {coins:180,wood:9,stone:5,brick:6,beam:3},
    {coins:520,wood:24,stone:13,brick:12,beam:8,wool:5}
  ];
  const level=(s,k)=>Object.hasOwn(spots,k)?s.piers?.[k]||1:0;
  const limit=(s,k)=>limits[level(s,k)-1]||0;
  const left=(s,k)=>Object.hasOwn(spots,k)?Math.max(0,limit(s,k)-s.rodDay[k]):0;
  const price=(k,to)=>Object.hasOwn(spots,k)&&[2,3,4].includes(to)?{...prices[to-2]}:null;
  const cost=(s,k)=>price(k,level(s,k)+1);
  function upgrade(s,k,expected=level(s,k)){
    const bill=cost(s,k);
    if(!s.piers||!bill||expected!==level(s,k)||!window.Workshop?.spend(s,bill))return false;
    s.piers[k]++;
    F.note(s,spots[k].name+'修到了 '+numerals[expected]+' 级。一天能带走 '+limit(s,k)+' 条鱼了。');
    return true;
  }
  const rare=id=>id==='koi'||id==='sturgeon';
  const awardText=s=>s.album.includes('goldenHook')?'✦ 金钩徽章　十六种溪鱼都见过了。老乔送的 180 金币已放进钱袋。':
    '集齐十六种溪鱼，老乔送一枚金钩徽章和 180 金币。放流也算。';
  function report(s,spot){
    const dark=F.night(s)>.5,rain=s.weather==='rain';
    if(spot==='dock'){
      if(F.dawn(s)||F.dusk(s))return '浅水里闪过一道红影。把甜玉米抛到近处，试试锦鲤。';
      if(rain)return '水草底下传来细小的响动。绿丁鱥爱吃甜玉米。';
      return '靠岸的浅水有小鱼追虫，试试毛钩。清早和傍晚，锦鲤偶尔也来。';
    }
    if(spot==='pool'){
      if(dark&&!rain)return '今夜潭水清亮。毛钩可能引来月光鱼，远处的亮片能引来金背鲟。';
      if(F.dawn(s)||F.season(s.day)===1)return '水凉了。朝远岸抛一枚亮片，看看红鲑来了没有。';
      return '毛钩适合这里的虹鳟。到了清早，红鲑也会追着小鱼游过来。';
    }
    if(dark||rain)return '往远岸抛亮片，偶尔能遇见金背鲟。挂蚯蚓还有机会钓到银鳗。';
    return '亮片往对岸抛，狗鱼喜欢潜在深处。下雨或入夜后再来找金背鲟。';
  }
  // 长度、体型、力量、各处的相对丰度、各饵偏好。珍稀鱼只在合适时机出现。
  const species={
    carp:    [13,36,.018,.33,[9,4,2],  [1.6,1.75,.6,.22],'白桦钓台的浅滩，蚯蚓或甜玉米。'],
    trout:   [20,54,.011,.61,[1,2,9],  [.8,.18,2.6,1.3],'寒凉的松影潭，天刚亮时试试毛钩。'],
    perch:   [17,44,.015,.47,[5,7,3],  [1,.4,1.1,2.4],'桥边常追着闪光的亮片跑。'],
    sunfish: [19,52,.013,.56,[.8,.6,.6],[.9,1.4,1.25,.8],'金色晚霞照到水面时，鱼鳍也会泛金。'],
    pike:    [38,95,.006,.91,[.2,3,1.5],[.33,.025,.4,2.8],'桥下的深水，有时会猛咬一口。'],
    common:  [24,86,.018,.78,[3,4,.8],[.7,2.7,.04,.08],'雨后的桥湾和钓台外，试试甜玉米。'],
    catfish: [32,98,.009,.84,[.55,3,1],[2.3,.19,.04,.6],'桥下，夜里与雨天比晴天活跃。'],
    minnow:  [7,17,.009,.21,[7,3,4], [1.3,.55,1.5,.15],'清浅的地方，在浮漂旁追小飞虫。'],
    crayfish:[7,16,.026,.24,[3,1,2],[1.8,.65,.06,.02],'水草多的浅滩，慢吞吞地拖着饵走。'],
    moonfish:[15,37,.012,.66,[.11,.15,.58],[1,.15,1.4,.48],'只在晴朗的夜里出现。去松影潭试试毛钩。'],
    chub:    [10,27,.011,.36,[4,2,2],  [.85,.42,2.3,.22],'白桦钓台的浅水里，常追着毛钩跑。'],
    tench:   [18,51,.016,.51,[2,1,.6], [1.2,2.1,.12,.08],'下雨时常来钓台附近翻水草，喜欢甜玉米。'],
    eel:     [36,99,.002,.81,[.2,1,.6],[2.6,.08,.1,.6],'夜里或下雨时，试试桥下深水里的蚯蚓。'],
    salmon:  [34,86,.012,.89,[0,.28,1.2],[.4,.04,.88,1.65],'松影潭。清晨或秋天到远水下亮片。'],
    koi:     [32,83,.018,.88,[.59,.16,0],[.68,2.8,.12,.06],'珍稀 · 清晨或傍晚，把甜玉米抛到白桦钓台附近的浅水。'],
    sturgeon:[63,148,.007,1, [0,.29,.18],[.52,0,.13,3.3],'珍稀 · 雨雪天或夜里，往桥下回湾或松影潭的远水抛亮片。']
  };
  const weights=(s,spot,bait,depth)=>{
    const lake=Object.keys(spots).indexOf(spot),food=Object.keys(baits).indexOf(bait);
    const grade=level(s,spot)-1;
    const night=F.night(s)>.5,wet=s.weather==='rain';
    return F.fish.map(id=>{
      const t=species[id];
      let wt=t[4][lake]*t[5][food];
      if(id==='sunfish')wt*=F.dusk(s)?4:0;
      if(id==='moonfish')wt*=night&&!wet?5:0;
      if(id==='trout')wt*=F.dawn(s)?1.9:night?.32:1;
      if(id==='catfish')wt*=night?2.8:wet?1.5:.22;
      if(id==='common'&&wet)wt*=1.6;
      if(id==='chub')wt*=depth<.4?1.56:.14;
      if(id==='tench')wt*=wet?1.7:.74;
      if(id==='eel')wt*=night||wet?depth>.57?1.6:.36:0;
      if(id==='salmon')wt*=F.dawn(s)||F.season(s.day)===1?depth>.58?1.3:.28:.09;
      if(id==='koi')wt*=depth<.41&&(F.dawn(s)||F.dusk(s))?1:0;
      if(id==='sturgeon')wt*=depth>.67&&(night||wet)?1:0;
      if(id==='minnow'||id==='crayfish')wt*=depth<.38?2:.28;
      if(['pike','common','catfish'].includes(id))wt*=depth>.61?1.9:.38;
      if(F.season(s.day)===2)wt*=id==='trout'?1.6:id==='crayfish'?.23:.87;
      // 只加权原本在这片水里的鱼。时令或水深不对时仍然没有鱼讯，空竿概率不变。
      return wt*(rare(id)?scarce[grade]:F.data[id].sale>=20?valuable[grade]:1);
    });
  };
  // 鱼单只选钓位、挂饵和落点。时辰、天气、可带走的名额仍按这片水的实际情况判断。
  const routes={
    carp:['dock','corn',.35],perch:['bridge','lure',.5],minnow:['dock','fly',.32],tench:['dock','corn',.35],
    common:['bridge','corn',.75],chub:['dock','fly',.34],trout:['pool','fly',.5],crayfish:['dock','worm',.32],
    pike:['bridge','lure',.8],catfish:['bridge','worm',.78],salmon:['pool','lure',.78],eel:['bridge','worm',.78],
    sunfish:['pool','corn',.5],moonfish:['pool','fly',.5],koi:['dock','corn',.39],sturgeon:['bridge','lure',.8]
  };
  const water=depth=>depth<.41?'浅水':depth>.61?'深水':'水中央';
  function route(s,id,watch,here){
    const [first,bait,depth]=routes[id],index=F.fish.indexOf(id);
    const live=k=>weights(s,k,bait,depth)[index]>0;
    // 交货单优先找还带得走的钓位。观察单即使自动放流也能完成。
    const spot=here||(!watch&&!left(s,first)&&Object.keys(spots).find(k=>left(s,k)&&live(k)))||first;
    const layer=water(depth);
    const reason=!live(spot)?'现在没有这种鱼讯':!watch&&!left(s,spot)?'带鱼名额已满':
      !watch&&window.Warehouse&&!Warehouse.room(s,{[id]:1})?'仓库已满':'';
    return {spot,bait,depth,layer,reason};
  }
  function weighted(list,random){
    let cursor=random()*list.reduce((a,b)=>a+b,0);
    for(let i=0;i<list.length;i++)if((cursor-=list[i])<0)return i;
    return list.findIndex(w=>w>0);
  }
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const rand=(fn,min,max)=>min+(max-min)*fn();
  const weightLabel=g=>g>=1000?(g/1000).toFixed(2)+' 千克':g+' 克';
  const catches={
    boot:{title:'一只旧雨靴',text:'靴筒里还挺热闹。两只小虾蹦了出来，跳回了水里。'},
    shell:{title:'珍珠贝',text:'线绕在水草上，里面居然藏着一枚亮闪闪的贝壳。'},
    letter:{title:'漂流瓶',text:'“小镇的钟敲过八点以后，去松影潭看看。晴天的晚上，有月亮在水底游。”'}
  };
  const idleRate=(s,bait)=>.10+(s.weather==='rain'?-.026:0)+(F.night(s)>.65?.045:0)+(bait==='lure'?.032:0);
  function encounter(s,spot,bait,depth,random,target){
    const idle=idleRate(s,bait);
    const n=random();
    if(!target&&n<idle)return null;
    if(!target&&n<idle+.082)return {id:['shell','boot','letter'][Math.floor(random()*3)],odd:true,power:.19};
    const id=target||F.fish[weighted(weights(s,spot,bait,depth),random)], [lo,hi,factor,power]=species[id];
    const size=clamp(random()**1.45+(depth-.5)*.16+rand(random,-.065,.065),0,1);
    const cm=Math.round(lo+(hi-lo)*size);
    const g=Math.round(cm**3*factor*rand(random,.87,1.12));
    return {id,cm,g:Math.max(6,g),power:clamp(power+size*.19-.085,.14,1),spot};
  }
  function byOrder(s,spot,bait,depth,random,order,plan){
    // 只补足目标鱼本来的概率与 18% 之间的差额。空竿、杂物和其他鱼仍通过原抽选产生。
    const w=weights(s,spot,bait,depth),n=w[F.fish.indexOf(plan.id)];
    if(!n)return encounter(s,spot,bait,depth,random);
    const base=(1-idleRate(s,bait)-.082)*n/w.reduce((a,b)=>a+b,0);
    const direct=order.misses>=7||base<.18&&random()<(.18-base)/(1-base);
    const fish=encounter(s,spot,bait,depth,random,direct?plan.id:null);
    order.misses=fish?.id===plan.id?0:(order.misses||0)+1;
    return fish;
  }
  // 未落袋前不改背包。抬手、离开、失手后都不能重复结算。
  class Cast {
    constructor(s,spot,bait,x,y,random=Math.random,order=null){
      if(!Object.hasOwn(spots,spot)||!Object.hasOwn(baits,bait))throw Error('钓点或钓饵不可用');
      this.spot=spot;this.bait=bait;
      // 鱼竿只缓和收线时的张力增长，鱼种与带走上限由钓位决定。
      this.relief=window.Gear?.ease(s)||0;
      this.phase='flight';this.age=0;this.time=0;this.x=x;this.y=y;
      this.depth=clamp((805-y)/470,0,1);
      this.random=random;
      // 只帮忙找当天还缺的鱼，咬口后的提竿和收线照旧。
      const plan=order&&window.Requests?.trip(s,order);
      const guide=plan&&!plan.have&&!plan.reason&&plan.spot===spot&&plan.bait===bait&&plan.layer===water(this.depth);
      this.catch=guide?byOrder(s,spot,bait,this.depth,random,order,plan):encounter(s,spot,bait,this.depth,random);
      this.signal=this.catch?.id==='carp'&&random()<.28?'lift':(random()<.18?'run':'sink');
      const t=rand(random,3.6,10.2)+(bait==='corn'?1.2:0);
      this.wait=t;
      this.window=rand(random,1.85,3.55)-(this.catch?.power||0)*.43;
      if(rare(this.catch?.id))this.window*=.78;
      this.ticks=[];
      if(random()<.84)this.ticks.push([t*rand(random,.2,.47),rand(random,.32,.64),rand(random,.18,.46)]);
      if(random()<.73)this.ticks.push([t*rand(random,.58,.80),rand(random,.30,.55),rand(random,.24,.58)]);
      this.seed=random()*10;this.dip=0;this.drift=0;this.stress=0;this.far=1;
      this.warning=0;this.loose=0;this.held=false;this.settled=false;
      this.decision=false;this.notice='';this.reason='';this.events=0;
      // 抛竿只记经历。是否还有带走的名额，以鱼上岸的那天为准。
      s.casts++;if(!plan)s.bait=bait;
    }
    change(phase){this.phase=phase;this.time=0;this.events++}
    miss(reason){this.reason=reason;this.held=false;this.change('miss')}
    // 快钓只代看漂与收放线。抛竿时已抽好这一竿的遭遇，上岸后仍由 finish 结算一次。
    quick(){
      if(this.phase!=='flight'||this.settled)return false;
      this.update(this.wait+.87-this.time);
      if(this.strike()){
        while(this.phase==='fight'){
          if(this.stress>.65)this.held=false;
          else if(this.stress<.25)this.held=true;
          this.update(.1);
        }
      }
      return true;
    }
    strike(){
      if(this.phase==='drift'){
        this.miss(this.dip>.075?'tease':'early');return false;
      }
      if(this.phase!=='bite')return false;
      this.change('fight');
      this.stress=.26;this.far=.92;this.loose=0;this.warning=0;
      this.pull=0;this.held=true;return true;
    }
    // fight 的计算细分到 60 Hz，避免高刷新率屏幕和手机产生不同判定。
    update(duration){
      let left=duration;
      while(left>0.000001&&this.phase!=='land'&&this.phase!=='miss'){
        const dt=Math.min(1/60,left);left-=dt;
        this.age+=dt;this.time+=dt;
        switch(this.phase){
          case 'flight':
            if(this.time>=.79)this.change('drift');
            break;
          case 'drift':
            this.drift=9*Math.sin(this.time*.43)+this.time*.9;
            this.dip=0;
            for(const [at,len,depth] of this.ticks){
              const f=(this.time-at)/len;
              if(f>=0&&f<1)this.dip=depth*Math.sin(f*Math.PI)**1.4;
            }
            if(this.time>=this.wait){
              if(this.catch)this.change('bite');else this.miss('stolen');
            }
            break;
          case 'bite':{
            const f=Math.min(1,this.time*4.8);
            this.dip=this.signal==='lift'?-.51*f:this.signal==='run'?.84*f:1.15*f;
            this.drift+=(this.signal==='run'?92:14)*dt;
            if(this.time>this.window)this.miss('late');
            break;
          }
          case 'fight':this.struggle(dt);break;
        }
      }
    }
    struggle(dt){
      const t=this.time,power=this.catch.power, tired=Math.max(.48,1-t*.035);
      const burst=Math.max(0,Math.sin(t*2.45+this.seed))**2;
      this.pull=power*tired*(.44+burst*.76+.13*Math.sin(t*5.1));
      this.stress=clamp(this.stress+dt*(this.held?(.11+this.pull*.88)*(1-this.relief/100):-.86+this.pull*.22),0,1);
      this.warning=this.stress>=.96?this.warning+dt:Math.max(0,this.warning-2*dt);
      this.loose=this.stress<.025&&!this.held?this.loose+dt:0;
      if(this.warning>.62){this.miss('broken');return}
      if(this.loose>2.7){this.miss('slack');return}
      const rate=(.59-.36*power)*(1-.25*this.pull)/(1+.29*this.depth);
      this.far=clamp(this.far+dt*(this.held?-rate:.018+this.pull*.067),0,1.18);
      if(this.far<=0){
        this.held=false;this.change('land');
      }
    }
    finish(s){
      if(this.settled||!['miss','land'].includes(this.phase))return false;
      this.settled=true;
      if(this.phase==='miss'){
        if(['broken','late','slack'].includes(this.reason))s.escapes++;
        return true;
      }
      const c=this.catch;
      if(c.odd){
        if(c.id==='shell'){
          if(s.bag.shell>=100000000||window.Warehouse&&!Warehouse.room(s,{shell:1}))this.reason='basket';
          else{s.bag.shell++;window.Warehouse?.received(s,{shell:1})}
        }
        if(c.id==='letter')F.addOnce(s.flags,'bottle');
        F.record(s,c.id,'在'+spots[this.spot].name+'钓到了'+catches[c.id].title+'。');
        return true;
      }
      c.record=c.cm>s.fishBest[c.id];
      s.fishBest[c.id]=Math.max(c.cm,s.fishBest[c.id]);
      s.fishCount++;s.fishToday++;
      // 上岸后立即装篓并存档，退出时也不会弄丢。没位置就当场放流，图鉴和放流记录仍然保留。
      this.reason=!left(s,this.spot)?'limit':s.bag[c.id]>=100000000||window.Warehouse&&!Warehouse.room(s,{[c.id]:1})?'basket':'';
      const kept=!this.reason;
      if(kept){s.bag[c.id]++;s.rodDay[this.spot]++;window.Warehouse?.received(s,{[c.id]:1})}
      else{s.released++;this.decision=true}
      this.entry={id:c.id,day:s.day,g:c.g,cm:c.cm,spot:this.spot,kept};
      s.fishingBook.unshift(this.entry);
      if(s.fishingBook.length>16){
        const old=s.fishingBook.pop();
        window.Requests?.remember?.(s,old);
      }
      if(c.record)F.note(s,'在'+spots[this.spot].name+'钓到一尾 '+c.cm+' 厘米的'+F.data[c.id].name+'。');
      F.addOnce(s.album,'fish-'+c.id);
      if(F.fish.every(k=>s.fishBest[k]>0)&&F.record(s,'goldenHook','集齐十六种溪鱼，老乔把一枚金钩徽章别在了鱼册上。')){
        s.coins=Math.min(100000000,s.coins+180);c.award=true;
      }
      return true;
    }
    release(s){
      if(!this.settled||this.phase!=='land'||this.catch.odd||this.decision)return false;
      const f=s.fishingBook[0];
      if(!f||f!==this.entry||!f.kept||F.available(s,f.id)<1||!F.take(s,f.id))return false;
      // 昨晚的结算卡可以留到今天看。此时放流不能返还今天另一次收获的名额。
      if(f.day===s.day&&s.rodDay[f.spot]>0)s.rodDay[f.spot]--;
      this.decision=true;f.kept=false;s.released++;return true;
    }
  }
  function piers(ui,state){
    const {show,item,btn,controls,save,flash}=ui;
    const rates=i=>'<b>'+numerals[i]+' 级</b><strong>'+limits[i]+' 条</strong>'+
      '<small>高价鱼 × '+valuable[i]+'</small><small>珍稀鱼 × '+scarce[i]+'</small>';
    function pier(k){
      if(!Object.hasOwn(spots,k))return;
      const s=state(),n=level(s,k),bill=cost(s,k),active=!!window.Fishing?.active();
      const list=bill?Object.entries(bill).map(([id,count])=>{
        const have=Workshop.amount(s,id);
        return '<div class="row">'+item(id==='coins'?'coin':id)+'<div class="desc">'+Workshop.labels[id]+' · '+have+' / '+count+
          '<small>'+(have>=count?'够用了':'差 '+(count-have))+'</small></div></div>';
      }).join(''):'';
      const deck='<div class="pier-view" style="--water:url(assets/fishing-'+k+'.webp)">'+
        '<b>今天已带走 '+s.rodDay[k]+' / '+limit(s,k)+' 条</b><small>随时能抛竿。放流不占名额，满额后自动放流。</small></div>';
      show('pier',spots[k].name+' · 修整钓位',deck+
        '<div class="pier-grade">'+limits.map((_,i)=>'<div class="'+(i===n-1?'now':'')+'">'+rates(i)+'</div>').join('')+'</div>'+
        '<p>高价鱼按平常收购价 20 金币起算。锦鲤和金背鲟只用珍稀鱼的倍率。这是遇鱼权重，天气、时辰、饵和落点仍然重要。</p>'+
        (bill?'<h3>从 '+numerals[n-1]+' 级升到 '+numerals[n]+' 级</h3><div class="pier-cost">'+list+'</div>'+
          '<p>仅升级这里，今天带走的数量照旧。只用手头可支配的材料。</p>'+
          controls(btn('pierImprove','确认升级','primary',k+'-'+n,!Workshop.afford(s,bill)),
            !active?btn('works','去山麓工场'):''):'<p>这里已是最高级。谷里过了午夜，每处都能重新带鱼回家。</p>')+
        controls(active?btn('close','回水边'):btn('spots','看其他钓位'),!active?btn('fish','去这里钓','primary',k):''),
        'wide-page pier-page');
    }
    function pierImprove(value){
      const [k,n]=String(value).split('-'),s=state();
      if(!upgrade(s,k,+n)){pier(k);flash('再看看钓位等级和材料。');return}
      save();Nature.play('chop');pier(k);
      flash('水边修好了，今天还能带走 '+left(s,k)+' 条。');
    }
    return {pier,pierImprove};
  }
  window.Angling={baits,spots,species,weights,route,weightLabel,catches,quota,left,level,limit,price,cost,upgrade,piers,numerals,
    rare,awardText,report,Cast};
})();
