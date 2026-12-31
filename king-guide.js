// 参观时只读自己的存档。图鉴、路牌和场景中的可点物件都用同一组条目。
(() => {
  'use strict';
  const F=window.Farm,H=window.Hearth,U=window.Tiers,R=window.Ranch,M=window.Workshop,
    X=window.Works,G=window.Garden,B=window.Wheat,T=window.Terrace,P=window.Hopes;
  const sections={
    cottage:'窗边小屋',yard:'我的小院',meadow:'屋后草甸',wheat:'金穗麦坡',terrace:'云上梯田',
    ranch:'风车牧场',street:'工坊街',works:'山麓工场',garden:'山坡花园',wood:'松影林',
    brook:'白桦溪桥',lake:'星镜湖',coast:'白帆渡口',village:'钟楼小镇',kingdom:'国王城堡',throne:'王座大厅'
  };
  const groups=['全部','田地','房屋','牧场','工坊','工具','花园','王城'];
  const own=(a,k)=>Object.prototype.hasOwnProperty.call(a,k);
  const unit=(k,n)=>M.labels[k]+' × '+n;
  const pack=a=>Object.entries(a).map(([k,n])=>unit(k,n)).join('，');
  const itemKey=id=>R.buildings.includes(id)?'castle-'+id:M.buildings.includes(id)?'shop-'+id:'home-'+id;
  const home={cottage:'cottage',coop:'ranch',sty:'ranch',boathouse:'lake',garden:'garden'};
  function site(id){
    if(R.buildings.includes(id))return 'ranch';
    if(M.buildings.includes(id))return 'street';
    return H.items[id]?.place||home[id];
  }
  function key(place,kind,arg,street=false,sample){
    const i=Number(arg);
    switch(kind){
      case 'plot':return Number.isInteger(i)&&i>=0&&i<10?(i<6?'yard-'+(i+1):'meadow-'+(i-5)):'';
      case 'field':return T.fields[i]?'terrace-'+i:'';
      case 'furrow':return B.rows[i]?'wheat-'+i:'';
      case 'building':case 'castlePlan':case 'shopfront':case 'improve':
        return U.ids.includes(arg)?itemKey(arg):'';
      case 'herd':{
        const who=sample&&R.find(sample,i);
        return who?'pen-'+who.kind:'';
      }
      case 'pen':return R.ids.includes(arg)?'pen-'+arg:'';
      case 'pasture':return ['cow','sheep','cat'].includes(arg)?'pasture-'+arg:'';
      case 'worksSite':case 'worksPlan':return X.ids.includes(arg)?'works-'+arg:'';
      case 'gardenItem':return G.ids.includes(arg)?'gift-'+arg:'';
      case 'gear':case 'gearPlan':return 'gear-'+(Gear.ids.includes(arg)?arg:'can');
      case 'fish':case 'pier':return own(Angling.spots,arg)?'pier-'+arg:'';
      case 'shop':return arg==='livestock'?'pen-hen':arg==='build'?'home-kennel':'haul';
      case 'sit':return place==='lake'?'home-boathouse':place==='wood'?'gear-rod':'home-cottage';
      case 'ranch':return street?'shop-bakery':'pen-cow';
      case 'find':return place==='wood'?'gear-rod':'store';
      case 'talk':return place==='throne'?'throne':place==='lake'?'shore':'';
      case 'photo':return place==='throne'?'throne':'';
      default:{
        const aliases={
        garden:'garden-tree',treeBook:'garden-tree',wild:'gift-easel',lake:'home-boathouse',boatRide:'shore',
        sailing:'sea-sail',tide:'sea-pool',balcony:'sea-inn',beach:'sea-inn',rare:'sea-pals',rareCare:'sea-pals',hunting:'tracks',
        stargaze:'stars',crown:'crown',royalHall:'throne',castle:'castle-hall',street:'shop-bakery',
        mill:'castle-windmill',workshop:'shop-bakery',works:'works-lumberyard',warehouse:'store',haul:'haul',
        bed:'home-cottage',table:'home-cottage',mail:'home-cottage',cook:'home-cottage',
        coop:'pen-hen',pig:'pen-pig',clock:'haul',
        terrace:'terrace-0',wheat:'wheat-0',story:'bridge'
        };
        return own(aliases,kind)?aliases[kind]:'';
      }
    }
  }
  // 图鉴中的每个计划指向整件目标。报价与回家入口则取第一步未完成的工程。
  function items(s){
    const all=[];
    function add(key,place,category,icon,title,level,max,mine,king,go,plan='',extra={}){
      const complete=level>=max;
      const q={key,place,icon,title,category,level,max,complete,mine,king,go,
        plan:complete?'':plan,next:'',cost:{},needs:[],description:'',...extra};
      if(q.plan&&P.catalog[q.plan]){
        const path=P.total(s,[{key:q.plan}]).steps;
        if(path.length){
          q.next=path[0];
          const first=P.progress(s,q.next);
          q.cost=Object.fromEntries(first.items.map(a=>[a.id,a.n]));
          q.needs=first.req.filter(a=>a.have<a.need).map(a=>a.detail||a.what+' '+a.have+' / '+a.need);
          q.go=first.q.go;
        }
      }
      all.push(q);
    }
    for(let i=0;i<10;i++){
      const yard=i<6,place=yard?'yard':'meadow',n=yard?i+1:i-5,id=place+'-'+n,p=s.plots[i];
      const opened=n<=(yard?s.yardPlots:s.cleared);
      const mine=!opened?'还没翻土':!p?'空着，可以播种':F.data[p.id].name+(F.ripe(p)?'熟了':p.watered?' · 已浇水':' · 正在长');
      add(id,place,1,p?.id||F.crops[i%F.crops.length],(yard?'小院':'草甸')+'第 '+n+' 畦',+opened,1,
        mine+(opened?' · 每畦通常收 '+F.cropYield(s)+' 份':''),'累计收满 12 畦后，每畦收 10 份。吃饱后多 1 份。',['travel',place],id,
        {description:yard?'院里从三畦起步，可以开到六畦。':'草甸能再开四畦，和小院分开开荒。'});
    }
    T.fields.forEach((f,i)=>{
      const id='terrace-'+i,opened=T.opened(s,i),crop=T.crops[T.ids[i]];
      const beds=s.terrace.rows[i].map(p=>p?T.crops[p.id].name+(T.stage(s,p)===3?'已熟':''):'空地');
      add(id,'terrace',1,T.ids[i],f.name,+opened,1,opened?beds.join('、'):'还未开垦',
        '两处种植位。每株收 2 份，浇水后收 3 份。',['field',i],id,
        {description:'这里能买到'+crop.name+'种子。种下 '+crop.days+' 个谷中日成熟，收获后留种。'});
    });
    B.rows.forEach((f,i)=>{
      const id='wheat-'+i,n=B.stage(s,i),p=s.wheat.plots[i].plant;
      const word=n<0?n===-2?'还没清草':'正在歇土 · '+F.realTime(B.remaining(s,i)):
        n===0?'等你撒麦种':B.types[p.id].name+(n===3?'可以收割了':' · 还要'+F.realTime(B.remaining(s,i)));
      add(id,'wheat',1,'wheat',f.name,+(n>=0),1,word,
        '早熟麦 2 天收 5 份，长穗麦 5 天收 13 份。',['furrow',i],id,
        {description:'拔草和扶穗各多收 1 份。每茬收好后，麦种留在这一垄。'});
    });
    for(const id of U.ids){
      const q=U.plans[id],level=U.level(s,id),station=M.stations.includes(id);
      const title=id==='sty'?'牧场猪窝':id==='coop'?'牧场鸡舍':q.name;
      const describe=(n,royal=false)=>{
        if(!n)return id==='windmill'?'还在用手磨':'还未建造';
        const result=U.bonus(id,n);
        if(R.buildings.includes(id))for(const [k,v] of Object.entries(R.plans[id].reward))result[k]=(result[k]||0)+v;
        const gift=pack(result);
        const shop=station?(royal?'最高可排 9 批':'可排 '+M.capacity(s,id)+' 批')+'，修缮缩短工时 '+(n-1)*10+'%。':'';
        return n+' 级。'+shop+(gift?'每天可领'+gift+'。':'下一次修缮会有新礼物。');
      };
      add(itemKey(id),site(id),M.buildings.includes(id)?4:2,q.icon,title,level,4,describe(level),describe(4,true),
        ['improve',id],'tier-'+id+'-4',{description:q.text+(station?' 订单印章还会影响排队位置和新批次工时。':'')});
    }
    for(const id of R.ids){
      const a=R.animals[id],n=R.level(s,id),extra=R.herd(s,id),resident=R.residents(s,id).length;
      const grown=extra.filter(b=>R.grown(s,b)).length;
      const cadence=a.period===1?'每天':'每 '+a.period+' 天';
      add('pen-'+id,'ranch',3,id+'House',a.house+' · 领养位',n,5,
        n?'已领养 '+extra.length+' / '+R.capacity(s,id)+' 只，长大 '+grown+' 只。':'还没加盖领养位。',
        '可领养 10 只。全部长大后，'+cadence+'可收 10 份'+M.labels[a.product]+'。',
        ['pen',id],'pen-'+id+'-5',{description:(resident?'你家还有 '+resident+' 只常住伙伴，不占领养位。':'')+
          a.baby+'过 '+a.days+' 个清晨长大。加餐能提早一天，收成最多存三轮。'});
    }
    for(const [id,name,icon,place,price,benefit] of [
      ['cat','窗边橘猫','cat','cottage',0,'窝在拼布被上等你回来。'],
      ['sheep','草甸绵羊','sheep','meadow',36,'每三个清晨剪一次羊毛。'],
      ['cow','草甸奶牛','cow','meadow',52,'每天挤两瓶奶，加餐后多一瓶。']
    ]){
      const has=!!s.pasture[id];
      add('pasture-'+id,place,3,icon,name,+has,1,has?'已接回家':'还没接回来',benefit,['pasture',id],'',
        {cost:!has&&price?{coins:price}:{},description:'在钟楼小镇的禽畜集接回家。'});
    }
    for(const id of X.ids){
      const n=X.level(s,id),q=X.plans[id],product=M.labels[q.product],rate=q.rates.at(-1);
      add('works-'+id,'works',4,id,q.name,n,q.rates.length,
        !n?'还没开工':n+' 级。每天 '+X.output(s,id)+' 份'+product+'，可领 '+X.ready(s,id)+' / '+X.capacity(s,id)+' 份。',
        '常规日产 '+rate+' 份'+product+'，雇工时 '+2*rate+' 份，能存 '+3*rate+' 份。',
        ['worksSite',id],'works-'+id+'-'+q.rates.length,{description:q.text+' 工场放满时，帮工计时暂停。领走建材后按剩余工时继续。'});
    }
    for(const k of Gear.ids){
      const n=Gear.level(s,k),q=Gear.tools[k],high={...s,gear:{...s.gear,[k]:4}};
      const detail=a=>k==='rod'?'鱼线张力增长减慢 '+Gear.ease(a)+'%。':'一次'+q.verb+' '+Gear.capacity(a,k)+' 畦。';
      add('gear-'+k,k==='rod'?'wood':'yard',5,q.icon,q.name,n,4,detail(s),detail(high),['gear',k],'gear-'+k+'-4',
        {description:k==='rod'?'鱼往外冲的时候，记得松线。抛竿不限次数，只有带走的鱼才占名额。':'可以一起照料小院和草甸的普通菜地。'});
    }
    for(const [id,spot] of Object.entries(Angling.spots)){
      const n=Angling.level(s,id),max=Angling.limit({piers:{[id]:4}},id);
      add('pier-'+id,spot.place,5,{dock:'float',bridge:'lure',pool:'fly'}[id],spot.name,n,4,
        '每天可带走 '+Angling.limit(s,id)+' 条，今天还剩 '+Angling.left(s,id)+' 条。',
        '每天能带走 '+max+' 条鱼，珍稀鱼也更常出现。',['pier',id],'pier-'+id+'-4',
        {description:'随时能抛竿。放流不占带走的名额，钓位升级会保留今天已经带走的数量。'});
    }
    for(const [id,place,system,action,title,verb] of [
      ['store','ranch',Warehouse,'warehouse','仓库','能存'],['haul','village',Haul,'haul','赶集运具','一趟装']
    ]){
      const last=system.tiers.at(-1);
      add(id,place,5,last.icon,title,system.level(s),system.tiers.length,
        system.title(s)+' · '+verb+' '+system.capacity(s)+' 份。',last.name+' · '+verb+' '+last.size+' 份。',
        [action],id+'-'+system.tiers.length,{description:id==='store'?'周转区的物资可直接卖或开工用。保管区里的要先取出。':'全谷每天前五笔合计多得 10%，之后仍可照常卖。整车一起卖算一笔。'});
    }
    const age=G.age(s),tree=s.garden;
    const events=[tree.planted,tree.ribbon,tree.first,tree.fruit,tree.opened];
    const nextTree=['给树苗挑个地方','满 3 天可以系布带','满 '+G.flowerAge+' 天看花','满 '+G.fruitAge+' 天摘苹果','满 '+G.year+' 天读信'][events.findIndex(v=>!v)];
    add('garden-tree','garden',6,'blossom','苹果树的年轮',events.filter(Boolean).length,5,
      (age<0?'': '树龄 '+age+' 天。')+(nextTree||'读过树下的信了。'),'每天摘两颗苹果，树下亮着一串小灯。',['garden'],
      !tree.planted?'home-garden':'',{description:'第一场花会等你。晚些来，也能把信拆开。'});
    for(const id of G.ids){
      const a=G.paths[id],n=tree.pages[id],goals=G.milestones(s,id)[n]||[];
      add('gift-'+id,'garden',6,id,a.gift,n,3,'已读 '+n+' / 3 封信。'+(n?a.use:''),a.extra+' 称呼「'+a.honor+'」。',
        ['wish',id],'',{description:a.title,needs:goals.length?[goals.map(o=>o.label+' '+o.n+' / '+o.target).join(' 或 ')]:[]});
    }
    add('bridge','brook',2,'lantern','白桦桥灯',+Friends.lit(s),1,Friends.lit(s)?'桥灯已经亮过':'桥灯还没点亮',
      '每天入夜后都有灯光照路。',['story'],'',{description:'交木料，做过苹果派，钓过晚霞鱼。谷里 19:45 到次日 05:00 可邀约点灯。',
        cost:s.flags.includes('timber')?{}:{wood:5}});
    const stage=Lake.stage(s);
    add('shore','lake',6,'boat','湖岸与星光晚会',stage,6,Lake.title(s),'木栏、长桌、灯和彩旗都已备好。',['lake'],'',
      {description:'邻居的四张纸条各有几种完成方式。每天 20:30 至次日 05:00 能请朋友来坐。'});
    add('stars','lake',6,'scope','四季星图',Stargaze.count(s),Stargaze.total,'连好 '+Stargaze.count(s)+' 幅星图。','四季的星星都收进了画册。',['stargaze'],'',
      {description:'白天也能翻看。跟着金圈，从一颗星连到下一颗。'});
    const tide=Tide.count(s),marks=Sailing.count(s),pals=Rare.count(s),pictures=Hunting.count(s);
    add('sea-sail','coast',6,'boat','白帆航印',marks,3,'已收集 '+marks+' 枚航印。','从燕尾礁一直航行到晚灯岛。',['sailing'],'',
      {description:'点水面或红旗掌舵。到鲸背湾，停一会儿看鲸鱼。'});
    add('sea-pool','coast',6,'shell','潮池图鉴',tide,12,'画下了 '+tide+' 种。','三片潮池都找过了。',['tide'],'',
      {description:'点水泡和闪光处。每个潮池都有一种可以带走的空壳。'});
    add('sea-inn','coast',6,'house','海景旅店',+!!s.coast.stay,1,s.coast.stay?'已看过晚霞。':'还没住过。','阳台上有一张看海的桌子。',['balcony']);
    add('sea-pals','coast',3,'cria','稀有伙伴',pals,6,'认识了 '+pals+' 位。','六位伙伴都安了家。',['rare','sea'],'',
      {description:'陆地从第一回收菜开始，海边从第一张潮池小画开始。'});
    add('tracks','wood',6,'compass','林间相册',pictures,12,'拍到了 '+pictures+' 张。','收齐三种动物的四季照片。',['hunting'],'',
      {description:'看足迹，选好位置。相机可以一直用。'});
    const built=Crown.found(s),i=s.crown.parts.length,n=built?7:i,days=i*5;
    const req=built?[]:Crown.goals(s,i).filter(([,v,need])=>v<need).map(([name,v,need])=>name+' '+v+' / '+need);
    if(!built&&Crown.remain(s,i)>0)req.push('需要住满 '+days+' 个现实日。还要'+F.realTime(Crown.remain(s,i)/F.minuteMs)+'。');
    add('crown','kingdom',7,'palace','国王城堡',n,7,built?'城门已经打开。':'下一步 · '+Crown.plans[i][0],
      '完成六道工程，打开最后一道门。',['crown',Math.min(i,6)],'',
      {description:'从自己的王城手记开始计时。至少住满 30 个现实日，备齐条件和材料才能落成。',needs:req,cost:built?{}:Crown.cost(i)});
    add('throne','throne',7,'crown','王座大厅',+built,1,built?'已开放':'随王城一起开放','给窗边换色，请四位朋友赴宴。',
      built?['royalHall']:['crown'],'',{description:'在国王的家参观，不会改变自己庄园的工期。'});
    return all;
  }
  const meter=q=>'<span class="kg-meter">'+Array.from({length:q.max},(_,i)=>'<i'+(i<q.level?' class="on"':'')+'></i>').join('')+'</span>';
  const count=q=>q.max===1?q.complete?'已有':'尚未开放':q.level+' / '+q.max;
  const p=t=>'<p>'+t+'</p>';
  const small=t=>'<small>'+t+'</small>';
  function controls(g){
    const handlers=[];
    function button(act,label,fn,cls='soft',id=''){
      const i=handlers.push(fn)-1;
      return '<button class="'+cls+'" type="button" data-kg="'+act+'" data-kg-key="'+id+'" data-kg-no="'+i+'">'+label+'</button>';
    }
    function show(page,title,body){
      g.show(page,title,'<div class="kg-root">'+body+'</div>','wide-page king-guide-page');
      const panel=g.$('#panel'),root=panel.querySelector('.kg-root');
      panel.scrollTop=0;
      // 仅委托给本页显式注册的按钮。不会把参观时的点击送进实景种植、支付或领取流程。
      root.addEventListener('click',e=>{
        const el=e.target.closest('button[data-kg-no]');
        if(!el||!root.contains(el)||el.disabled)return;
        e.preventDefault();e.stopPropagation();
        const run=handlers[+el.dataset.kgNo];if(run)return run();
      });
    }
    return {button,show};
  }
  function leave(g,then){
    const result=g.leaveTour();
    if(result?.then)return result.then(then);
    return then();
  }
  function goHome(g,route){
    return leave(g,()=>g.action(route[0],route[1]??''));
  }
  const view=(g,b,place)=>b('visit',g.item('atlas')+'去看实景',()=>g.visit(place),'soft',place);
  function list(g,place='all',group=0,unfinished=false){
    const {button:b,show}=controls(g),{item,html}=g;
    if(!own(sections,place))place='all';
    if(!Number.isInteger(group)||!groups[group])group=0;
    const all=items(g.s),local=all.filter(q=>place==='all'||q.place===place);
    const selected=local.filter(q=>(!group||q.category===group)&&(!unfinished||!q.complete));
    const done=local.filter(q=>q.complete).length;
    const intro='<div class="kg-overview">'+item(place==='all'?'palace':local[0]?.icon||'atlas')+'<div><b>'+
      (place==='all'?'我的庄园和国王的家':sections[place])+'</b>'+small('已达到展示进度 '+done+' / '+local.length+' 项。点一项看下一步。')+'</div></div>';
    const browse=place==='all'?b('map','回总图',()=>g.kingsHome(),'sub'):
      b('list','对照所有',()=>list(g),'sub')+view(g,b,place);
    const nav=groups.map((title,i)=>{
      const n=local.filter(q=>!i||q.category===i).length;
      if(!n)return '';
      return b('filter',title,()=>list(g,place,i,unfinished),'kg-tab'+(group===i?' on':''),i);
    }).join('');
    const body=Object.entries(sections).map(([id,title])=>{
      const rows=selected.filter(q=>q.place===id);
      if(!rows.length)return '';
      const heading='<div class="kg-area"><b>'+title+'</b>'+b('visit','去参观 ›',()=>g.visit(id),'sub',id)+'</div>';
      const cards=rows.map(q=>{
        const progress='<span class="kg-dot">'+count(q)+'</span>';
        return b('open',item(q.icon)+'<span><b>'+html(q.title)+'</b>'+meter(q)+small(progress)+'</span>',()=>{
          const scroll=g.$('#panel').scrollTop;
          open(g,q.key,()=>{list(g,place,group,unfinished);g.$('#panel').scrollTop=scroll});
        },'kg-card'+(q.complete?' done':''),q.key);
      }).join('');
      return heading+'<div class="kg-grid">'+cards+'</div>';
    }).join('');
    show('kingList','庄园对照册',intro+'<div class="kg-tabs">'+nav+'</div><div class="kg-tools">'+
      b('pending',unfinished?'显示全部':'只看没完成的',()=>list(g,place,group,!unfinished),'soft')+
      browse+'</div>'+(body||p('这一页都做到了。翻翻别的地方吧。'))+
      '<div class="controls">'+b('map','回到总图',()=>g.kingsHome())+'</div>');
  }
  function routeFor(s,id){
    const depots={wood:'lumberyard',stone:'quarry',brick:'kiln',beam:'sawmill'};
    const sources={
      coins:['交订单','orderBoard'],wheat:['收小麦','wheat'],egg:['鸡舍','pen','hen'],duckEgg:['鸭舍','pen','duck'],
      wool:['羊圈','pen','sheep'],milk:['牛棚','pen','cow'],honey:['蜂箱','travel','meadow'],
      shell:['溪桥','travel','brook'],daisies:['草甸','travel','meadow'],apple:['摘苹果','travel','meadow'],
      berry:['松影林','travel','wood'],mint:['松影林','travel','wood'],flour:['磨面','mill'],grain:['磨饲料','mill']
    };
    if(depots[id])return [X.plans[depots[id]].name,'worksSite',depots[id]];
    if(T.ids.includes(id))return ['去梯田','terrace'];
    if(M.products.includes(id)){
      const site=Object.values(M.recipes).find(q=>q.out[id])?.site;
      if(site)return [M.plans[site]?.name||'去工坊','shopfront',site];
    }
    return sources[id]||['去小院','travel','yard'];
  }
  function requirements(g,b,q){
    const s=g.s;
    const rows=Object.entries(q.cost).filter(([,n])=>n>0).map(([k,n])=>{
      const have=M.amount(s,k),stock=(s.warehouse.stock[k]||0)+(k==='wool'?s.warehouse.stock.fleece:0);
      const gap=Math.max(0,n-have-stock),take=Math.min(stock,Math.max(0,n-have));
      const [title,act,arg]=routeFor(s,k);
      const link=gap?b('source',title,()=>goHome(g,[act,arg]),'soft',k):
        take?b('source','去取料',()=>goHome(g,['warehouse']),'soft',k):'<em>齐了</em>';
      return '<div class="kg-row">'+g.item(k==='coins'?'coin':k)+'<span><b>'+unit(k,n)+'</b>'+
        small('可用 '+have+(stock?' · 保管区 '+stock:'')+(gap?' · 还需准备 '+gap:''))+'</span>'+link+'</div>';
    }).join('');
    const conditions=q.needs.map(t=>'<li>'+g.html(t)+'</li>').join('');
    const next=q.next?P.catalog[q.next].title:'回家后可以做的事';
    if(q.complete)return '<div class="kg-achieved">这一项，你的庄园也做到了。</div>';
    return '<div class="kg-step"><b>下一步 · '+g.html(next)+'</b>'+
      (conditions?'<ul>'+conditions+'</ul>':'')+rows+
      (rows?small('只列下一步用量。可用量已含周转区，不含留菜。保管区的物资需先取出。'):'')+'</div>';
  }
  function confirmPlan(g,q,returnTo,replace=''){
    const {button:b,show}=controls(g),{controls:bar,html,item}=g;
    const list=P.entries(g.s),plan=P.catalog[q.plan];
    const previous=list.find(e=>e.key===replace);
    const back=()=>b('cancel','再想想',returnTo);
    const title='<div class="kg-plan">'+item(q.icon)+'<b>'+html(plan.title)+'</b></div>';
    if(list.length>=P.limit&&!previous){
      const choices=list.map(e=>b('replace',item(P.catalog[e.key].pic)+html(P.catalog[e.key].title),
        ()=>confirmPlan(g,q,returnTo,e.key),'kg-replace',e.key)).join('');
      show('kingPlan','替换哪一件？',title+p('五件计划已经写满。先挑一件，确认后再替换。')+choices+bar(back()));return;
    }
    const text=previous?'用这件事替换「'+html(P.catalog[previous.key].title)+'」。':'把它放在自己计划的第 '+(list.length+1)+' 位。';
    let busy=false;
    function confirm(){
      if(busy)return;busy=true;
      return leave(g,()=>{
        const current=items(g.s).find(entry=>entry.key===q.key);
        if(!current||current.plan!==q.plan||!P.addPlan(g.s,q.plan,replace)){
          g.action('hopes');g.flash('计划已经变化，回来再选一次吧。');return;
        }
        g.sync();g.action('hopeShow',q.plan);
      });
    }
    show('kingPlan','写进我的计划？',title+p(text)+p('确认后结束参观，回到自己的庄园。这里只记下心愿，不花钱、不扣材料。')+
      bar(back(),b('confirm',previous?'确认替换':'确认加入',confirm,'primary',q.plan)));
  }
  function open(g,id,previous){
    const q=items(g.s).find(entry=>entry.key===id);
    if(!q)return list(g);
    const {button:b,show}=controls(g),{item,html,controls:bar}=g;
    const top='<div class="kg-title">'+item(q.icon)+'<div><b>'+sections[q.place]+' · '+groups[q.category]+'</b>'+
      small('我的进度　'+count(q))+meter(q)+'</div></div>';
    const comparison='<div class="kg-compare"><div><b>我的庄园</b>'+p(html(q.mine))+'</div>'+
      '<div><b>国王的家</b>'+p(html(q.king))+'</div></div>';
    const back=previous||(()=>list(g,q.place));
    const planned=P.entries(g.s).some(e=>e.key===q.plan);
    const plan=!q.plan?'':planned?b('homePlan','回家看这项计划',()=>goHome(g,['hopeShow',q.plan])):
      b('plan','加入我的计划',()=>confirmPlan(g,q,()=>open(g,id,previous)),'primary',q.plan);
    const home=b('home',q.complete?'回家看看':'回家看下一步',()=>goHome(g,q.go),plan?'soft':'primary',q.key);
    show('kingGuide',q.title,top+comparison+(q.description?p(html(q.description)):'')+bar(plan,home)+
      requirements(g,b,q)+bar(view(g,b,q.place),b('list',previous?'返回清单':'本地清单',back,'sub'),b('map','回总图',()=>g.kingsHome(),'sub'))+
      small('参观不会带走物资。点材料去找来源时，会先回到自己的庄园。'));
  }
  window.KingGuide={items,key,sections,groups,open,list};
})();
