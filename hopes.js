// 一页记五件想做的事。第一件显示在手记，后面的也能先做完。材料只估算，不代扣。
(() => {
  'use strict';
  const F=window.Farm,R=window.Ranch,T=window.Terrace,M=window.Workshop,W=window.Wheat;
  const Box=window.Warehouse,H=window.Haul,U=window.Tiers,X=window.Works,G=window.Gear,limit=5;
  const groups={
    pens:['养一群小动物','henHouse'],store:['多存一点，运得更远','handcart'],
    fields:['开一块新地','wheat'],castle:['建自己的城堡','hall'],
    street:['装点工坊街','pavilion'],walk:['今天想慢一点','rod'],
    home:['把小院装扮起来','house']
  };
  const catalog=Object.create(null),keys=[];
  const add=(key,group,title,pic,check,go,cost={},requirements=()=>[],optional={})=>{
    catalog[key]={key,group,title,pic,check,go,cost,requirements,...optional};keys.push(key);
  };
  const step=(what,have,need,go)=>({what,have,need,go});
  const materialSites={wood:'lumberyard',stone:'quarry',brick:'kiln',beam:'sawmill'};
  if(X){
    groups.works=['开办山麓工场','lumberyard'];
    for(const id of X.ids){
      const plan=X.plans[id];
      for(const [i,cost] of plan.costs.entries()){
        const n=i+1,go=['worksPlan',id];
        add('works-'+id+'-'+n,'works',(i?plan.name+' · '+n+' 级':'开办'+plan.name),id,
          s=>X.level(s,id)>=n,go,cost,s=>i?[step(plan.name+'的等级',X.level(s,id),i,go)]:[],
          {detail:'每天产 '+plan.rates[i]+' 份'+M.labels[plan.product]+'。',show:s=>X.level(s,id)===i});
      }
    }
  }
  if(G){
    groups.gear=['升级随身工具','sickle'];
    for(const id of G.ids){
      const tool=G.tools[id],go=['gearPlan',id];
      for(const [i,cost] of tool.cost.entries()){
        const n=i+2;
        add('gear-'+id+'-'+n,'gear',tool.name+' · '+n+' 级',tool.icon,
          s=>G.level(s,id)>=n,go,cost,s=>n>2?[step(tool.name+'的等级',G.level(s,id),n-1,go)]:[],
          {show:s=>G.level(s,id)===n-1});
      }
    }
  }
  const A=window.Angling;
  if(A?.level){
    groups.piers=['修整三处钓位','float'];
    for(const [id,spot] of Object.entries(A.spots)){
      const icon={dock:'float',bridge:'lure',pool:'fly'}[id],go=['pier',id];
      for(let n=2;n<=4;n++){
        const bill=A.price(id,n);
        add('pier-'+id+'-'+n,'piers',spot.name+' · '+n+' 级',icon,
          s=>A.level(s,id)>=n,go,bill,s=>n>2?[step(spot.name+'的等级',A.level(s,id),n-1,go)]:[],
          {detail:'每天可带走 '+A.limit({piers:{[id]:n}},id)+' 条鱼，放流不占名额。',show:s=>A.level(s,id)===n-1});
      }
    }
  }
  for(const k of R.ids){
    const a=R.animals[k];
    a.costs.forEach((cost,i)=>{
      const n=i+1;
      const name=(i||k==='hen'?'扩建':'搭好')+a.house+' · '+(2*n)+' 个领养位';
      add('pen-'+k+'-'+n,'pens',name,k+'House',
        s=>R.level(s,k)>=n||k==='pig'&&n===1&&s.sty,['pen',k],cost,
        s=>i?[step(a.house+'的等级',R.level(s,k),i,['pen',k])]:[],{show:s=>R.level(s,k)===i});
    });
  }
  Box.tiers.forEach(({name,icon,cost},i)=>{
    if(!i)return;
    add('store-'+(i+1),'store','扩建'+name,icon,s=>Box.level(s)>i,['warehousePlan'],cost,
      s=>i===4?[step('城堡主楼',+R.castle(s).includes('hall'),1,['castlePlan','hall'])]:[],{show:s=>Box.level(s)===i});
  });
  H.tiers.forEach(({name,icon,cost},i)=>{
    if(!i)return;
    add('haul-'+(i+1),'store','置办'+name,icon,s=>H.level(s)>i,['haulGear'],cost,s=>{
      const req=i>1?[step('换上'+H.tiers[i-1].name,H.level(s),i,['haulGear'])]:[];
      if(i===1){
        const goal=H.basket(s);
        req.push({...step('收菜或卖货，任选一项',+goal.ready,1,['haulGear']),detail:goal.text});
      }
      if(i===3)req.push(step('风车磨坊',+R.castle(s).includes('windmill'),1,['castlePlan','windmill']));
      if(i===4)req.push(step('六座城堡建筑',R.castle(s).filter(Boolean).length,6,['castle']));
      return req;
    });
  });
  const price=f=>f.cost?{coins:f.cost,wood:f.wood}:{};
  for(const where of ['yard','meadow']){
    const yard=where==='yard',size=s=>yard?s.yardPlots??6:s.cleared;
    for(let n=yard?4:1;n<=(yard?6:4);n++){
      const cost=s=>F.fieldCost({...s,[yard?'yardPlots':'cleared']:n-1},where)||{};
      add(where+'-'+n,'fields',(yard?'小院':'屋后')+'第 '+n+' 畦',yard?'veggies':'axe',
        s=>size(s)>=n,['clear',where],s=>({coins:cost(s).coins||0,wood:cost(s).wood||0}),
        s=>cost(s).harvests?[step('收菜次数',s.harvests,cost(s).harvests,['travel','yard'])]:[],
        {show:s=>size(s)===n-1&&!!F.fieldCost?.(s,where)});
    }
  }
  W.rows.forEach((q,i)=>{
    add('wheat-'+i,'fields','开垦'+q.name,'wheat',s=>W.stage(s,i)>=0,['furrow',i],price(q),s=>{
      const req=[];
      if(i)req.push(step('前面的麦垄',W.open(s),i,['furrow',Math.min(i,W.open(s))]),
        step('割麦茬数',W.cuts(s),q.cuts,['wheat']));
      req.push(step('拔草清垄',+(W.stage(s,i)>-2),1,['furrow',i]));
      if(q.hours)req.push({...step('歇土',+(W.stage(s,i)>=-1&&!W.remaining(s,i)),1,['furrow',i]),
        remaining:W.stage(s,i)===-1?W.remaining(s,i):0});
      return req;
    });
  });
  T.fields.forEach((q,i)=>{
    if(!i)return;
    add('terrace-'+i,'fields','开垦'+q.name,T.ids[i],s=>T.opened(s,i),['field',i],price(q),
      s=>[step('前面的梯田',s.terrace.open,i,['field',Math.min(i,s.terrace.open)]),
        step('采收茬数',T.harvests(s),q.harvests,['terrace']),step('收过的品种',T.kinds(s),q.kinds,['terraceSeeds'])]);
  });
  for(const k of R.buildings){
    const p=R.plans[k];
    add('castle-'+k,'castle','建好'+p.name,k,s=>R.castle(s).includes(k),['castlePlan',k],p.cost);
  }
  for(const k of M.buildings){
    const p=M.plans[k];
    add('shop-'+k,'street','建好'+p.name,k,s=>M.built(s,k),['shopfront',k],p.cost);
  }
  for(const k of window.Hearth.ids){
    const p=window.Hearth.items[k];
    add('home-'+k,'home','添置'+(k==='kennel'?'金毛的小窝':p.name),k,s=>s.buildings.includes(k),['toMarket','build'],{coins:p.price,wood:p.wood});
  }
  add('home-boathouse','home','打开老船屋','boat',s=>!!s.lake.opened,['lake']);
  add('home-garden','home','在山坡种下苹果树','sapling',s=>!!s.garden.planted,['garden']);
  // 每个等级只列本级费用。合计时沿前置关系回溯，多个心愿共用的楼、田或修缮只算一次。
  if(U){
    groups.improve=['小院和山谷修缮','axe'];
    groups.battlement=['城堡修缮','tower'];
    groups.shopwork=['工坊街修缮','windmill'];
    for(const id of U.ids){
      const p=U.plans[id],castle=R.buildings.includes(id),shop=M.buildings.includes(id);
      const group=castle?'battlement':shop?'shopwork':'improve';
      const base=id==='sty'?'pen-pig-1':(castle?'castle-':shop?'shop-':'home-')+id;
      const name=id==='sty'?'牧场猪窝':id==='coop'?'牧场鸡舍':p.name;
      for(let n=2;n<=4;n++){
        const before=n>2?'tier-'+id+'-'+(n-1):catalog[base]?base:'';
        add('tier-'+id+'-'+n,group,name+' · '+n+' 级',p.icon,
          s=>U.level(s,id)>=n,['improve',id],()=>U.price(id,n),s=>[
            step(name+'的等级',U.level(s,id),n-1,U.level(s,id)?['improve',id]:id==='sty'?['pen','pig']:p.go)
          ],{before,building:id,level:n});
      }
    }
  }
  // 轻松的小事从选择那一刻起算。以前已经钓过鱼也可以再许一次愿。
  const slow=(key,title,pic,measure,go,detail,show=()=>true)=>
    add(key,'walk',title,pic,(s,base)=>measure(s)>base,go,{},()=>[],{measure,detail,show});
  slow('fish','钓上一尾鱼','rod',s=>s.fishCount,['travel','brook'],'从钓台、回湾或松影潭下竿，放流也算。');
  slow('rest','找个地方坐坐','bench',s=>s.garden.quiet,['hopeSit'],'坐在湖边听听水声。今天在别处歇脚也算。',s=>s.garden.lastRest!==s.day);
  slow('play','陪金毛玩一次','dog',s=>s.pet,['dog'],'摸摸它，或是扔个球，等它把球叼回来。');
  slow('star','连一幅新星图','scope',s=>Stargaze.count(s),['stargaze'],'找一张还没点亮的星图，从金圈开始。',s=>Stargaze.count(s)<Stargaze.total);
  slow('picnic','去山坡花园走走','blossom',s=>+(s.place==='garden'),['travel','garden'],'穿过松影林，去山坡上看看远处的钟楼。',s=>s.place!=='garden');
  const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const known=k=>typeof k==='string'&&Object.hasOwn(catalog,k);
  const blank=()=>({key:'',since:0,base:0});
  const create=()=>({...blank(),later:[],done:[]});
  const entries=s=>{
    const {key,since,base,later=[]}=s.hopes;
    return key?[{key,since,base},...later]:[];
  };
  function set(s,list){
    Object.assign(s.hopes,list[0]||blank(),{later:list.slice(1)});
    return true;
  }
  const today=s=>s.hopes.done.filter(e=>e.day===s.day);
  // 两处旧猪窝并入一个圈舍。只有新旧两种名字指向同一项时才折叠，不接受真正的重复目标。
  function mergePens(raw){
    if(!raw||!Array.isArray(raw.done)||raw.later!==undefined&&!Array.isArray(raw.later))return raw;
    const merge=list=>{
      const names=new Set(),out=[];
      for(const e of list){
        if(!e||!['home-sty','pen-pig-1'].includes(e.key)){out.push(e);continue}
        if(names.has(e.key))throw Error('猪窝的心愿记了两次。');
        names.add(e.key);
        if(names.size===1)out.push({...e,key:'pen-pig-1'});
      }
      return out;
    };
    const done=merge(raw.done),list=merge(raw.key?[raw,...raw.later||[]]:[]);
    if(!raw.key)return {...raw,done};
    const prior=done.some(e=>e?.key==='pen-pig-1');
    const pending=prior&&[raw,...raw.later||[],...raw.done].some(e=>e?.key==='home-sty')?
      list.filter(e=>e?.key!=='pen-pig-1'):list;
    return {...(pending[0]||blank()),later:pending.slice(1),done};
  }
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('心愿手记里少了一页。')};
    if(raw===undefined)return create();
    raw=mergePens(raw);
    check(raw&&valid(raw.since,s.day)&&valid(raw.base,100000000)&&Array.isArray(raw.done)&&raw.done.length<=keys.length+48);
    const a=create();
    for(const entry of raw.done){
      check(entry&&known(entry.key)&&entry.day>0&&valid(entry.day,a.done.at(-1)?.day||s.day)&&
        !a.done.some(e=>e.key===entry.key&&e.day===entry.day));
      const target=catalog[entry.key];
      check(target.measure||target.check(s));
      const item={key:entry.key,day:entry.day};
      if(entry.first!==undefined||entry.times!==undefined){
        check(target.measure&&valid(entry.first,entry.day)&&entry.first>0&&valid(entry.times,entry.day-entry.first+1)&&entry.times>=2);
        item.first=entry.first;item.times=entry.times;
      }
      a.done.push(item);
    }
    const later=raw.later===undefined?[]:raw.later;
    check(Array.isArray(later)&&later.length<limit);
    if(raw.key==='')check(!raw.since&&!raw.base&&!later.length);
    else{
      const seen=new Set();
      for(const e of [raw,...later]){
        check(e&&known(e.key)&&!seen.has(e.key)&&valid(e.since,s.day)&&e.since>0&&valid(e.base,100000000));
        const goal=catalog[e.key];
        check(!a.done.some(v=>v.key===e.key&&(!goal.measure||v.day>=e.since)));
        check(goal.measure?e.base<=goal.measure(s):e.base===0);
        const item={key:e.key,since:e.since,base:e.base};
        if(!seen.size)Object.assign(a,item);else a.later.push(item);
        seen.add(e.key);
      }
    }
    return a;
  }
  function selectable(s,key){
    const q=catalog[key];
    return !!(known(key)&&(!q.show||q.show(s))&&(q.measure||!q.check(s))&&!today(s).some(e=>e.key===key));
  }
  function choose(s,key){
    if(!selectable(s,key)||entries(s).some(q=>q.key===key))return false;
    Object.assign(s.hopes,{key,since:s.day,base:catalog[key].measure?.(s)||0});return true;
  }
  function addPlan(s,key,replace=''){
    const list=entries(s),at=replace?list.findIndex(e=>e.key===replace):list.length;
    if(at<0||at>=limit||!known(key)||list.some(e=>e.key===key))return false;
    const q=catalog[key];
    if(q.measure?!selectable(s,key):q.check(s))return false;
    list[at]={key,since:s.day,base:q.measure?.(s)||0};
    return set(s,list);
  }
  function move(s,key,to){
    const list=entries(s),i=list.findIndex(e=>e.key===key);
    if(i<0||i===to||!valid(to,list.length-1))return false;
    list.splice(to,0,list.splice(i,1)[0]);
    return set(s,list);
  }
  function cancel(s,key=s.hopes.key){
    const list=entries(s),i=list.findIndex(q=>q.key===key);
    if(i<0)return false;
    list.splice(i,1);return set(s,list);
  }
  function observe(s){
    const a=s?.hopes;
    if(!a?.key)return false;
    const list=entries(s),remaining=[];
    for(const e of list){
      const key=e.key,q=catalog[key];
      if(!q.check(s,e.base)){remaining.push(e);continue}
      const prior=a.done.findIndex(d=>d.key===key);
      const stamp={key,day:s.day};
      if(q.measure&&prior>=0){
        const last=a.done.splice(prior,1)[0];
        stamp.first=last.first||last.day;stamp.times=(last.times||1)+1;
      }
      a.done.unshift(stamp);
      F.note(s,'心愿手记 · '+q.title+'。');
    }
    return remaining.length!==list.length&&set(s,remaining);
  }
  const sources={
    coins:['交订单','orderBoard'],wood:['采木场','worksSite','lumberyard'],stone:['采石场','worksSite','quarry'],
    brick:['砖窑','worksSite','kiln'],beam:['木工坊','worksSite','sawmill'],wool:['去羊圈','pen','sheep'],
    flour:['去磨面','mill'],cloth:['去织布','shopfront','loom'],daisies:['去草甸','travel','meadow'],
    shell:['去溪桥','travel','brook'],milk:['杂货摊','toMarket','store'],egg:['去鸡舍','seeCoop'],
    rose:['种玫瑰','terrace'],wheat:['去麦坡','wheat'],pumpkin:['种南瓜','terrace'],
    lavender:['种薰衣草','terrace'],sunflower:['种向日葵','terrace'],grape:['种葡萄','terrace'],
    cheese:['做奶酪','shopfront','dairy'],sachet:['做香囊','shopfront','loom'],
    bun:['烤面包','shopfront','bakery'],jam:['做果酱','shopfront','bakery'],
    mint:['采薄荷','travel','wood'],berry:['采黑莓','travel','wood'],apple:['摘苹果','travel','meadow'],
    honey:['取蜂蜜','travel','meadow']
  };
  const boxes=k=>k==='wool'?['wool','fleece']:[k];
  // 周转区已经包含在可用量里。只有保管区的物资才需另行取出。
  const stored=(s,k)=>Math.min(Box.maximum(s,k,'out'),s.warehouse.stock[k]||0);
  const costOf=(s,q)=>typeof q.cost==='function'?q.cost(s):q.cost;
  function suppliesFor(s,cost){
    return Object.entries(cost).filter(([,n])=>n>0).map(([id,n])=>{
      const have=M.amount(s,id),missing=Math.max(0,n-have);
      const stock=id==='coins'?0:boxes(id).reduce((sum,k)=>sum+stored(s,k),0);
      return {id,n,have,missing,stock,source:sources[id]||['去小院','travel','yard']};
    });
  }
  const supplies=(s,key)=>known(key)?suppliesFor(s,costOf(s,catalog[key])):[];
  function before(key){
    const q=catalog[key];
    if(q.before)return [q.before];
    const n=Number(key.split('-').at(-1)),prev=key.slice(0,key.lastIndexOf('-')+1)+(n-1);
    const steps=known(prev)?[prev]:[];
    if(key==='store-5')steps.push('castle-hall');
    if(key==='haul-4')steps.push('castle-windmill');
    if(key==='haul-5')steps.push(...R.buildings.map(id=>'castle-'+id));
    return steps;
  }
  function total(s,targets=entries(s)){
    const seen=new Set(),cost={},shares={};
    function visit(key){
      if(!known(key)||seen.has(key))return;
      const q=catalog[key];
      if(q.measure||q.check(s))return;
      for(const prior of before(key))visit(prior);
      seen.add(key);
      for(const [id,n] of Object.entries(costOf(s,q)))if(n)cost[id]=(cost[id]||0)+n;
    }
    for(const {key} of targets){
      const used={...cost};visit(key);
      shares[key]=suppliesFor(s,cost).flatMap(({id,have,stock,n})=>{
        const prior=used[id]||0;
        if(prior===n)return [];
        const due=n-prior,hand=Math.min(due,Math.max(0,have-prior));
        const take=Math.min(due-hand,Math.max(0,stock-Math.max(0,prior-have)));
        return [{id,due,hand,take,gap:due-hand-take}];
      });
    }
    const items=suppliesFor(s,cost).map(a=>({...a,gap:Math.max(0,a.missing-a.stock)}));
    return {cost,items,steps:[...seen],shares,take:items.reduce((n,a)=>n+Math.min(a.stock,a.missing),0)};
  }
  // 正常还要做的谷中分钟数为 n，雇期内走双倍进度，到期后余量按正常速度生产。
  const workTime=(n,contract)=>Math.max(n/2,n-contract);
  const longest=rows=>rows.reduce((n,q)=>Math.max(n,q.minutes),0);
  function production(s,a){
    const site=materialSites[a.id],built=X.level(s,site)>0,rate=X.rate(s,site);
    const amount=X.amount(s,site),ready=Math.floor(amount),take=Math.min(ready,a.gap);
    const missing=a.gap-take,capacity=X.capacity(s,site),full=X.full(s,site);
    const normal=missing&&built?Math.max(0,a.gap-amount)*1440/rate:0;
    const staffed=X.staffed(s,site),left=X.timeLeft(s,site);
    const minutes=!missing?0:built?workTime(normal,left):null;
    const offers=!staffed&&normal?X.terms.map(days=>({
      days,price:X.wage(s,site,days),minutes:workTime(normal,days*1440)
    })):[];
    return {...a,site,built,ready,take,missing,capacity,full,staffed,paused:full&&staffed,left,minutes,offers,
      batches:built?Math.ceil(a.gap/capacity):0,perDay:X.output(s,site),
      price:missing*(window.Ledger?.prices[a.id]||0)};
  }
  // 四处并行。对完成时间相同的组合只选最短的雇期，先给工程本身留足金币。
  function staffing(rows,budget){
    const normal=longest(rows);
    const times=new Set(rows.flatMap(q=>[q.minutes,...q.offers.map(o=>o.minutes)]));
    let fallback=null;
    for(const target of [...times].sort((a,b)=>a-b)){
      if(target>=normal)break;
      const hires=[];
      for(const q of rows)if(q.minutes>target){
        const offer=q.offers.find(o=>o.minutes<=target);
        if(!offer)break;
        hires.push({...offer,site:q.site});
      }
      if(!hires.length||hires.length!==rows.filter(q=>q.minutes>target).length)continue;
      const price=hires.reduce((v,q)=>v+q.price,0);
      const option={hires,price,minutes:target,saved:normal-target};
      if(price<=budget)return option;
      // 暂时雇不起时也能看到需攒的最少工钱。
      if(!fallback||fallback.price>price)fallback=option;
    }
    return fallback;
  }
  function estimate(s,targets=entries(s)){
    const list=typeof targets==='string'?[{key:targets}]:targets;
    const info=total(s,list),coins=info.cost.coins||0,budget=s.coins-coins;
    const rows=X?info.items.filter(a=>materialSites[a.id]).map(a=>production(s,a)):[];
    const other=info.items.filter(a=>a.gap&&a.id!=='coins'&&!materialSites[a.id]);
    const unbuilt=rows.filter(q=>!q.built&&q.missing);
    const minutes=unbuilt.length?null:longest(rows);
    const buy=rows.reduce((v,q)=>v+q.price,0);
    const hire=staffing(rows.filter(q=>q.built),budget);
    const pre=info.steps.filter(k=>!list.some(q=>q.key===k));
    const req=info.steps.flatMap(k=>catalog[k].requirements(s)).filter(r=>r.have<r.need);
    return {info,rows,other,unbuilt,minutes,coins,budget,buy,hire,pre,req};
  }
  function localTime(minutes,now=Date.now()){
    const target=new Date(Math.ceil((now+minutes*F.minuteMs)/60000)*60000),today=new Date(now);
    const prefix=target.toDateString()===today.toDateString()?'今天':target.getMonth()+1+' 月 '+target.getDate()+' 日';
    return prefix+' '+String(target.getHours()).padStart(2,'0')+':'+String(target.getMinutes()).padStart(2,'0');
  }
  function progress(s,key=s.hopes.key){
    if(!known(key))return null;
    const q=catalog[key],req=q.requirements(s),items=supplies(s,key);
    const need=items.length+req.length,n=items.filter(a=>!a.missing).length+req.filter(a=>a.have>=a.need).length;
    const take=items.reduce((sum,a)=>sum+Math.min(a.missing,a.stock),0);
    return {q,req,items,n,need,take,ready:n===need};
  }
  // 在仓库里按当前缺口取出。用同一套出库接口，自动整理不会把刚取出的东西收回去。
  function withdraw(s,key=s.hopes.key){
    let count=0;
    if(key!=='all'&&!entries(s).some(e=>e.key===key))return 0;
    for(const {id,missing} of key==='all'?total(s).items:supplies(s,key)){
      let left=missing;
      if(!left||id==='coins')continue;
      for(const k of boxes(id)){
        const n=Math.min(left,stored(s,k));
        if(n>0){const taken=Box.move(s,k,'out',n);left-=taken;count+=taken}
      }
    }
    return count;
  }
  function headline(s){
    if(!s.hopes?.key)return s.hopes&&today(s).length?'今天完成了 '+today(s).length+' 个心愿':'挑一件想做的事';
    const {q,n,need,ready}=progress(s);
    if(s.hopes.later.length)return q.title+' · 另有 '+s.hopes.later.length+' 个计划';
    if(q.measure)return q.title;
    const first=total(s).steps[0];
    if(first&&first!==q.key)return q.title+' · 先做「'+catalog[first].title+'」';
    return q.title+(ready?' · 可以动工':' · '+n+'/'+need+' 项');
  }
  function options(s,group){
    return keys.filter(k=>(!group||catalog[k].group===group)&&selectable(s,k));
  }
  function suggest(s){
    const choices=options(s).filter(k=>k!==s.hopes.key);
    const order=k=>{
      const d=progress(s,k);
      return d.q.measure?4:d.ready?0:d.take?1:d.need?2-d.n/d.need:3;
    };
    return choices.sort((a,b)=>order(a)-order(b))[0]||'';
  }
  // 不改变山谷时钟。倒计时统一按谷里一分钟等于现实二十秒换算。
  function upcoming(s){
    const out=[];
    const add=(label,icon,minutes,act,arg,detail='')=>out.push({label,icon,minutes:Math.max(0,minutes),act,arg,detail});
    for(const [i,p] of s.plots.entries())if(p){
      const d=F.data[p.id],wet=p.watered||s.weather==='rain';
      let left=(d.time-p.age)/(wet?2.2:1);
      const midnight=F.until(s,0)||1440;
      if(!wet&&left>midnight&&F.forecast(s.day+1)==='rain')left=midnight+(left-midnight)/2.2;
      add(d.name,p.id,left,'travel',i<6?'yard':'meadow',i<6?'小院':'屋后草甸');
    }
    for(const [i,row] of s.terrace.rows.entries())for(const [j,p] of row.entries())if(p)
      add(T.crops[p.id].name,p.id,T.left(s,p),'field',i,T.fields[i].name+' · '+(j?'右边':'左边'));
    for(const [i,q] of s.wheat.plots.entries()){
      if(W.stage(s,i)===-1)add(W.rows[i].name+'歇土','wheat',W.remaining(s,i),'furrow',i,'金穗麦坡');
      if(q.plant)add(W.types[q.plant.id].name,'wheat',W.remaining(s,i),'furrow',i,W.rows[i].name);
    }
    for(const id of M.stations)for(const job of s.workshop.jobs[id]){
      const product=Object.keys(M.recipes[job.key].out)[0];
      add(M.labels[product],product,job.end-M.stamp(s),'shopfront',id,id==='windmill'?job.hand?'手摇石磨':'风车磨坊':M.plans[id].name);
    }
    if(X)for(const id of X.ids)if(X.level(s,id)){
      const ready=X.ready(s,id),q=X.plans[id],where=X.full(s,id)?'已满，先领料':ready?'可领 '+ready+' 份':'下一份';
      add(q.name,q.product,ready?0:X.remaining(s,id),'worksSite',id,where);
    }
    for(const a of s.ranch.animals){
      const d=R.until(s,a),minutes=d?d*1440-s.minute:0;
      add(a.name+' · '+(R.grown(s,a)?M.labels[R.animals[a.kind].product]:'长大'),a.kind,minutes,'hopeAnimal',a.id,R.animals[a.kind].house);
    }
    return out.sort((a,b)=>a.minutes-b.minutes);
  }
  function book(ui,state,actions){
    const {show,controls,item,btn,sync,html,travel,rest,flash}=ui;
    const page=(id,title,body)=>show(id,title,body,'wide-page hope-page');
    const note=t=>'<p class="hope-note">'+t+'</p>';
    const small=t=>'<small>'+t+'</small>';
    const back=()=>btn('hopes','回心愿手记','sub');
    const clock=()=>btn('hopeTimes',item('alarm')+'还要多久');
    const go=(pair,text,cls='soft')=>btn(pair[0],text,cls,pair[1]??'');
    const header=(icon,title,detail)=>'<div class="hope-top">'+item(icon)+'<div><b>'+title+'</b>'+small(detail)+'</div></div>';
    let editing='';
    const choices=(s,group)=>keys.filter(k=>catalog[k].group===group&&
      (catalog[k].measure?selectable(s,k):!catalog[k].check(s)));
    const card=(act,k,pic,title,detail,cls='')=>btn(act,item(pic)+'<span><b>'+title+'</b>'+small(detail)+'</span>','hope-card '+cls,k);
    function picker(s){
      return '<div class="hope-groups">'+Object.entries(groups).map(([group,[title,id]])=>{
        const n=choices(s,group).length;
        return card('hopeGroup',group,id,title,n?n+' 件事可以挑':'先去别处逛逛');
      }).join('')+'</div>';
    }
    function recently(s){
      const list=today(s);
      return list.length?'<div class="hope-heading">今天做到了</div><div class="hope-stamps">'+
        list.map(e=>'<span>'+item(catalog[e.key].pic)+catalog[e.key].title+'</span>').join('')+'</div>':'';
    }
    const selected=(s,key)=>entries(s).some(e=>e.key===key);
    const bookDate=e=>'第 '+e.since+' 天写下';
    const keyBtn=(key,title,cls='soft')=>btn('hopeShow',title,cls,key);
    const tally=(s,key,info)=>{
      const q=catalog[key],share=info.shares[key],due=share.filter(a=>a.gap);
      if(q.measure)return q.detail;
      if(due.length)return '还缺 '+due.length+' 种 · '+M.labels[due[0].id]+'差 '+due[0].gap;
      if(!share.length&&supplies(s,key).length)return '材料已并入前面的计划';
      if(share.some(a=>a.take))return '保管区有余量，记得先领料';
      const path=total(s,[{key}]).steps;
      return path.length>1?'先做「'+catalog[path[0]].title+'」':
        progress(s,key).ready?'现在可以动手':'材料够了，还要做点准备';
    };
    function rows(s){
      const list=entries(s),info=total(s);
      return list.map((e,i)=>{
        const q=catalog[e.key],name=keyBtn(e.key,item(q.pic)+'<span><b>'+q.title+'</b>'+
          small(tally(s,e.key,info))+'</span>','hope-open');
        const arrow=(id,glyph,word)=>'<button data-act="'+id+'" data-id="'+e.key+'" class="hope-arrow" aria-label="'+word+q.title+'">'+glyph+'</button>';
        return (i===1?'<div class="hope-heading">往后的打算</div>':'')+
          '<div class="hope-line'+(i?'':' first')+'"><span class="hope-num">'+(i?i+1:'先')+'</span>'+name+
          (i?arrow('hopeUp','↑','上移'):'')+(i<list.length-1?arrow('hopeDown','↓','下移'):'')+'</div>';
      }).join('');
    }
    function costRows(items){
      return items.map(({id,n,have,missing,stock,source})=>{
        const gap=Math.max(0,missing-stock),detail='可用 '+have+(stock?' · 保管区 '+stock:'');
        const word=!missing?'已备齐':gap?'差 '+gap:'可出库';
        return '<div class="hope-row'+(gap?'':' met')+'">'+item(id==='coins'?'coin':id)+
          '<div><b>'+M.labels[id]+' × '+n+'</b>'+small(detail+(gap?' · '+word:''))+'</div>'+
          (gap?btn(source[1],source[0],'soft',source[2]||''):'<span>'+word+'</span>')+'</div>';
      }).join('');
    }
    // 明细页看这件事连同前置，总清单看合并后的缺口。估算不会领取、采购或签雇约。
    function forecast(s,key){
      const {info,rows,other,unbuilt,minutes,coins,budget,buy,hire,pre,req}=estimate(s,key||entries(s));
      if(!info.items.length)return '';
      const eta=n=>F.realTime(n)+'（本地时间 '+localTime(n,now)+'）';
      const balance=extra=>budget<extra?'还差 '+(extra-budget)+' 金币':'余 '+(budget-extra)+' 金币';
      const now=Date.now(),pending=rows.filter(a=>a.gap);
      const word=!rows.length?'费用估算':unbuilt.length?'先建工场，再估齐料时间':minutes?'建材预计还要 '+eta(minutes):
        pending.length||rows.some(a=>a.missing||a.stock&&a.have<a.n)?'建材凑齐了，记得先领料':'建材已经备齐';
      const lines=pending.map(a=>{
        const q=X.plans[a.site],details='需 '+a.n+' · 可用 '+a.have+' · 保管区 '+a.stock+' · 工场可领 '+a.ready;
        const issue=!a.built?'还没有'+q.name:a.full?'仓满已停工，先领走':a.batches>1?'要分 '+a.batches+' 趟领':'';
        let timing=!a.missing?'领走 '+a.take+' 份就够了':!a.built?'还有 '+a.missing+' 份没有来源':
          '再产 '+a.missing+' 份要'+F.realTime(a.minutes)+'，'+localTime(a.minutes,now);
        if(a.staffed)timing+='。'+q.worker+(a.paused?'的工时已暂停，领料后还能帮忙':'还帮忙')+F.realTime(a.left)+'，到期恢复单倍';
        const label=a.built?a.ready?'去领料':'去工场':'去建造';
        return '<div class="estimate-row"><div><b>'+M.labels[a.id]+' · '+(a.missing?'差 '+a.missing+' 份':'可领齐')+'</b>'+
          small(details)+small((issue?issue+'。':'')+timing)+'</div>'+btn('worksSite',label,'soft',a.site)+'</div>';
      }).join('');
      const extras=[];
      if(pre.length||req.length)extras.push('还有前置条件，先做「'+(pre.length?catalog[pre[0]].title:req[0].what)+'」。');
      if(other.length)extras.push('另缺'+other.map(a=>M.labels[a.id]+' × '+a.gap).join('、')+'。');
      if(rows.some(a=>a.batches>1||a.full))extras.push('按及时领料估算。工场放满时，生产和帮工计时一起暂停，领料后继续。');
      if(minutes||pending.length)extras.push('按当前等级同时生产，只估建材，不含凑钱、其他物资和动工时间。');
      const links=[];
      if(buy){
        const prices=pending.filter(a=>a.missing).map(a=>M.labels[a.id]+' '+a.missing+' 份 '+a.price).join('、');
        links.push('<div class="estimate-buy"><span><b>直接补齐要 '+buy+' 金币</b>'+small(prices+'。连同工程费用，'+balance(buy)+'。')+
          '</span>'+btn('materialShop','去看报价','soft')+'</div>');
      }
      if(hire){
        const choice=hire.hires.map(h=>'<div class="estimate-row"><div><b>'+X.plans[h.site].name+' · '+X.plans[h.site].worker+'</b>'+
          small(h.days+' 个谷中日 · '+h.price+' 金币')+'</div>'+btn('worksSite','去工场','soft',h.site)+'</div>').join('');
        links.push('<div class="estimate-work"><b>请人帮忙 · 可省'+F.realTime(hire.saved)+'</b>'+
          small('工钱 '+hire.price+' 金币，算上工程费用，'+balance(hire.price)+'。'+(unbuilt.length?'只算现有工场，':'')+
            '预计还要'+eta(hire.minutes)+'。'+(hire.hires.some(h=>h.days>1)?'从空仓开始，帮工连续工作 12 小时会装满。放满后保留剩余工时。':''))+choice+'</div>');
      }else if(minutes&&rows.some(a=>a.staffed))extras.push('已把剩余雇期算在内，不能重复雇人。');
      return '<div class="estimate-lead"><b>'+word+'</b>'+
        small((key?'本项和前置':'全部计划')+'要 '+coins+' 金币 · 手头 '+s.coins+' · '+balance(0))+'</div>'+
        lines+(extras.length?note(extras.join('')):'')+links.join('')+
        (links.length?small('这里只算账。取料、购买和雇工都要自己确认。'):'');
    }
    function budgetBox(s,key=''){
      const content=forecast(s,key);
      return content?'<section class="hope-estimate">'+content+'</section>':'';
    }
    function watchEstimate(key=''){
      const box=document.querySelector('#panel .hope-estimate');
      if(!box)return;
      let last=box.innerHTML;
      function refresh(){
        if(!box.isConnected)return;
        const next=forecast(state(),key);
        if(last!==next&&!box.contains(document.activeElement)){
          box.innerHTML=next;last=next;
        }
        setTimeout(refresh,1000);
      }
      setTimeout(refresh,1000);
    }
    function hopeShow(key){
      const s=state(),list=entries(s),index=list.findIndex(e=>e.key===key);
      if(index<0){hopes();return}
      const {q,req,items,n,need,ready,take}=progress(s,key),steps=req.map(r=>{
        const ok=r.have>=r.need;
        const text=r.detail||(r.remaining?'现实还要 '+F.realTime(r.remaining):Math.min(r.have,r.need)+' / '+r.need);
        return '<div class="hope-row'+(ok?' met':'')+'"><div><b>'+r.what+'</b>'+small(text)+'</div>'+
          (ok?'<span>已完成</span>':go(r.go,'去看看','sub'))+'</div>';
      }).join('');
      const path=total(s,[{key}]).steps.slice(0,-1),prior=path.map(k=>catalog[k]);
      const hint=prior.length?note('这一步之前，还要完成 '+prior.length+' 件事。')+
        '<div class="hope-stamps">'+prior.map(p=>go(p.go,item(p.pic)+p.title,'sub')).join('')+'</div>':'';
      const first=prior[0],cta=first?go(first.go,'先做这一步','primary'):
        go(q.go,q.measure?'现在出发':ready?'去完成心愿':'去看看','primary');
      const title=index?'计划清单 · 第 '+(index+1)+' 件':'我的下一个心愿';
      const text=(q.detail||'')+(q.building?U.plans[q.building].text:'');
      page('hopeShow',title,header(q.pic,q.title,bookDate(list[index])+(text?' · '+text:''))+
        controls(cta,index?btn('hopeFirst','设为下一个','soft',key):'',back())+hint+
        (q.measure?'':need?'<div class="hope-rail"><i style="width:'+n*100/need+'%"></i></div>'+small('这一步已备齐 '+n+' / '+need+' 项'):'')+
        steps+(q.measure?'':budgetBox(s,key))+costRows(items)+(items.length?note('上面的估算含前置。这里列的是本级费用，其他计划另算。'):'')+
        (take?controls(btn('hopeTake','取出这一步缺的 '+take+' 份材料','primary',key)):'')+
        controls(btn('hopeMaterials','材料总清单'),btn('hopePick','换一个','soft',key),btn('hopeClear','从计划移除','sub',key)));
      watchEstimate(key);
    }
    function hopes(){
      const s=state();if(observe(s))sync();
      editing='';
      const active=!!s.hopes.key,suggested=!active?suggest(s):'';
      const suggestion=suggested?'<div class="hope-heading">下一件想做的事</div>'+
        card('hopeChoose',suggested,catalog[suggested].pic,catalog[suggested].title,
          progress(s,suggested).ready?'现在就能开始':'看看还缺什么','hope-suggestion'):'';
      const intro=active?'<div class="hope-heading">我的下一个心愿</div>'+rows(s)+
        note('点开看要求或改计划。第一件会显示在手记里，后面的也能先做。')+
        controls(entries(s).length<limit?btn('hopePick','再记一件','primary'):'',btn('hopeMaterials','材料总清单')):
        header('journal','想在山谷里做些什么？','可以写下五件事。哪天想做就去，不用每天来。')+suggestion+picker(s);
      page('hopes','我的计划 · '+entries(s).length+' / '+limit,intro+recently(s)+
        controls(clock(),btn('hopeHistory','已完成 · '+s.hopes.done.length),btn('journal','山谷手记','sub')));
    }
    function hopeHistory(){
      const s=state(),list=s.hopes.done.map(e=>'<div class="hope-row met">'+item(catalog[e.key].pic)+
        '<div><b>'+catalog[e.key].title+'</b>'+small(e.times?'最早在第 '+e.first+' 天 · 最近在第 '+e.day+' 天':'第 '+e.day+' 天')+
        '</div><span>'+(e.times?e.times+' 次':'已完成')+'</span></div>').join('');
      page('hopeHistory','在谷里做过的事',controls(back())+(list||note('愿望完成后，这里会记下那一天。')));
    }
    function hopeMaterials(){
      const s=state(),info=total(s),list=entries(s);
      const shortage=info.items.filter(a=>a.gap).length;
      const detail=list.map((e,i)=>{
        const share=info.shares[e.key];
        return '<details><summary>'+ (i+1)+' · '+catalog[e.key].title+'</summary>'+
          (share.map(a=>small(M.labels[a.id]+' × '+a.due+'　可用 '+a.hand+' · 保管区 '+a.take+' · 差 '+a.gap)).join('')||
            small(catalog[e.key].measure?'这一件不用准备材料。':'这件事的材料已经计入前面的计划。'))+
          keyBtn(e.key,'去看这件事','sub')+'</details>';
      }).join('');
      page('hopeMaterials','材料总清单',header('creel',shortage?'还要攒 '+shortage+' 种材料':info.items.length?'计划里的材料都够了':'轻装出发吧',
        '含必要的前几级工程。共用的建筑只算一次，留作晚饭的不计入。')+
        controls(info.take?btn('hopeTake','按总缺口取出 '+info.take+' 份','primary','all'):'',btn('warehouse','去仓库'),back())+
        budgetBox(s)+costRows(info.items)+'<div class="hope-heading">按计划顺序分配</div>'+
        note('可用量已含周转区，缺的部分再从保管区找。这里只是估一估，物品仍然随你用。')+detail+controls(back()));
      watchEstimate();
    }
    function hopePick(key=''){
      editing=selected(state(),key)?key:'';
      page('hopePick',editing?'换一件想做的事':'还有什么想做的？',
        note(editing?'选好后替换「'+catalog[editing].title+'」，材料和已完成的记录都会保留。':'先记下来，不用马上备齐材料。')+
        picker(state())+controls(back()));
    }
    function hopeGroup(group){
      const s=state();
      if(!Object.hasOwn(groups,group))return;
      const picks=choices(s,group),buildings=[...new Set(picks.map(k=>catalog[k].building).filter(Boolean))];
      const cards=buildings.length?buildings.map(id=>{
        const p=U.plans[id],n=U.level(s,id),name=id==='sty'?'牧场猪窝':id==='coop'?'牧场鸡舍':p.name;
        return '<div class="hope-row hope-tiers">'+item(p.icon)+'<div><b>'+name+'</b>'+small(n?'现有 '+n+' 级':'先建好，再修缮')+'</div>'+
          picks.filter(k=>catalog[k].building===id).map(k=>btn('hopeChoose',catalog[k].level+' 级',selected(s,k)?'primary':'soft',k)).join('')+'</div>';
      }).join(''):picks.map(k=>{
        const q=catalog[k],planned=selected(s,k),prior=total(s,[{key:k}]).steps.length-1;
        const sub=planned?'已在计划里':q.measure?q.detail:prior>0?'先完成 '+prior+' 个步骤':progress(s,k).ready?'已备齐 · 可以动工':'看看还缺什么';
        return card('hopeChoose',k,q.pic,q.title,sub,planned?'now':'');
      }).join('');
      page('hopeGroup',groups[group][0],note(editing?'换掉「'+catalog[editing].title+'」':'选一件写进计划。材料不会被扣走。')+
        (cards?buildings.length?cards:'<div class="hope-groups">'+cards+'</div>':note('这一页都做到了，去别处逛逛吧。'))+
        controls(btn('hopePick','换一页','sub',editing),back()));
    }
    function hopeChoose(k){
      const s=state();
      if(selected(s,k)){hopeShow(k);return}
      if(!addPlan(s,k,editing)){hopes();flash('最多记五件。点开计划可以替换。');return}
      editing='';sync();Nature.play('seed');hopeShow(k);
    }
    function hopeClear(key){
      if(cancel(state(),key))sync();
      hopes();
    }
    function order(key,delta){
      const s=state(),i=entries(s).findIndex(e=>e.key===key);
      if(move(s,key,delta?i+delta:0))sync();
      hopes();
    }
    function hopeTake(key){
      const n=withdraw(state(),key);
      sync();if(key==='all')hopeMaterials();else hopeShow(key);
      if(n)flash('取出了 '+n+' 份材料。');
    }
    function hopeAnimal(id){
      const open=()=>actions().herd(String(id));
      if(state().place==='ranch')open();else travel('ranch',open);
    }
    function hopeSit(){
      if(state().place==='lake')rest('lake');
      else travel('lake',()=>rest('lake'));
    }
    function hopeTimes(group){
      const s=state();
      const tabs=[['land','田地'],['shop','工坊'],['works','工场'],['animals','动物']];
      if(!tabs.some(([k])=>k===group))group='land';
      const jobs=upcoming(s).filter(q=>(q.act==='shopfront'?'shop':q.act==='worksSite'?'works':q.act==='hopeAnimal'?'animals':'land')===group);
      const menu=controls(...tabs.map(([id,title])=>btn('hopeTimes',title,group===id?'primary':'soft',id)));
      const list=jobs.map(q=>'<div class="hope-row">'+item(q.icon)+'<div><b>'+html(q.label)+'</b>'+
        small(q.detail+' · <span data-wait></span>')+'</div>'+btn(q.act,'去看看','sub',q.arg)+'</div>').join('');
      const empty='还没开始。'+(group==='land'?'去院里播一粒种子吧。':group==='shop'?'去磨坊看看吧。':group==='works'?'去山麓看看吧。':'到牧场挑一只喜欢的幼崽吧。');
      page('hopeTimes','还要多久',header('alarm','谷里的一天，现实里八小时','<span data-new-day></span>')+
        menu+(list||note(empty))+note('按现在的进度估算现实时间。浇水、加餐和天气都会影响等候时间。')+
        controls(back(),btn('wheat','麦坡','sub'),btn('terrace','梯田','sub'),btn('workshop','工坊','sub'),btn('ranch','牧场','sub')));
      const day=document.querySelector('#panel [data-new-day]'),waits=document.querySelectorAll('#panel [data-wait]');
      const start=M.stamp(s);
      // 读正在走的游戏时钟，切换面板后即停止。不会跳过等待，也不触发领取。
      function update(){
        if(!day.isConnected)return;
        const elapsed=M.stamp(s)-start;
        day.textContent='第 '+s.day+' 天 · 距下一天 '+F.realTime(F.until(s,0)||1440);
        waits.forEach((span,i)=>{
          const left=jobs[i].minutes-elapsed;
          span.textContent=left>0?F.realTime(left):'已经好了';
        });
        setTimeout(update,1000);
      }
      update();
    }
    return {hopes,hopePick,hopeGroup,hopeChoose,hopeClear,hopeTake,hopeTimes,hopeAnimal,hopeSit,
      hopeHistory,hopeMaterials,hopeShow,hopeUp:k=>order(k,-1),hopeDown:k=>order(k,1),hopeFirst:k=>order(k,0)};
  }
  window.Hopes={create,validate,observe,headline,book,groups,catalog,keys,selectable,choose,cancel,today,options,
    progress,supplies,withdraw,upcoming,suggest,entries,limit,addPlan,move,total,estimate,localTime};
})();
