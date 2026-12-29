// 取出前，仓库中的物品既不参加交易，也不算作厨房、工坊和工地的可用材料。
(() => {
  'use strict';
  const F=window.Farm,R=window.Ranch,T=window.Terrace,W=window.Workshop,limit=100000000;
  const tiers=[
    {name:'小储物箱',icon:'storeBox',size:60,cost:{},text:'门边一只旧木箱，盖子上有个浅浅的爪印。'},
    {name:'木棚仓',icon:'storeShed',size:240,cost:{coins:28,wood:4},text:'搭起斜屋顶，雨天也能在檐下挑种子。'},
    {name:'石砌仓',icon:'storeHouse',size:900,cost:{coins:105,wood:8,brick:8,stone:6},text:'石墙里侧钉了一排小木抽屉，给不同的花籽安家。'},
    {name:'风车粮仓',icon:'storeGranary',size:3600,cost:{coins:240,wood:12,brick:16,stone:15,beam:8},text:'上层通风，下面阴凉。推开窗，麦香能飘到风车那边。'},
    {name:'城堡粮仓',icon:'storeVault',size:12000,cost:{coins:580,wood:24,brick:32,stone:28,beam:18,wool:10},text:'从主楼廊下穿过去，就是自家的大粮仓。门口的铜牌上刻着城堡的名字。'}
  ];
  const groups={
    bag:{name:'果蔬与食材',icon:'basket',where:'背篓',ids:[]},
    fish:{name:'溪鲜',icon:'carp',where:'背篓',ids:[]},
    seeds:{name:'菜籽与花种',icon:'seedBag',where:'种子袋',ids:[]},
    terrace:{name:'梯田收成',icon:'grape',where:'梯田小屋',ids:[]},
    goods:{name:'工坊成品',icon:'bun',where:'成品柜',ids:[]},
    grain:{name:'麦粒与饲料',icon:'wheat',where:'麦仓和粮袋',ids:[]},
    materials:{name:'木料与建材',icon:'beam',where:'背篓、草甸和牧场',ids:[]}
  };
  const catalog=Object.create(null);
  function register(id,group,box,key=id,name=W.labels[id],icon=id){
    catalog[id]={id,group,box,key,name,icon};
    groups[group].ids.push(id);
  }
  const bag=s=>s.bag;
  for(const k of F.ids)register(k,k==='wood'?'materials':F.fish.includes(k)?'fish':'bag',bag);
  for(const k of F.crops)register('seed-'+k,'seeds',s=>s.seeds,k,F.data[k].name+'种子',k);
  for(const k of T.ids){
    register('seed-'+k,'seeds',s=>s.terrace.seeds,k,T.crops[k].name+'种子',k);
    register(k,'terrace',s=>s.terrace.stock);
  }
  for(const k of W.products)register(k,'goods',s=>s.workshop.stock);
  for(const k of R.resources)register(k,'materials',s=>s.ranch.stock,k,k==='wool'?'牧场羊毛':W.labels[k]);
  register('fleece','materials',s=>s.pasture,'wool','草甸羊毛','wool');
  register('grain','grain',s=>s.granary,'stock');
  register('wheat','grain',s=>s.wheat,'grain');
  const ids=Object.keys(catalog),options=[0,20,50,100];
  const zero=keys=>Object.fromEntries(keys.map(k=>[k,0]));
  const create=()=>({level:1,auto:0,stock:zero(ids),carry:zero(F.ids)});
  const level=s=>s.warehouse?.level||1;
  const tier=s=>tiers[level(s)-1],capacity=s=>tier(s).size,icon=s=>tier(s).icon,title=s=>tier(s).name;
  const used=s=>ids.reduce((n,k)=>n+s.warehouse.stock[k],0);
  const free=s=>capacity(s)-used(s);
  const valid=(n,max=limit)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const kept=(s,id)=>catalog[id]?.box===bag?s.kept[id]:0;
  function available(s,id){
    const q=catalog[id];
    return q?q.box(s)[q.key]-kept(s,id):0;
  }
  const carried=s=>F.ids.reduce((n,k)=>n+F.available(s,k),0);
  const hasHall=s=>R.castle(s).includes('hall');
  const needsHall=s=>level(s)===tiers.length-1&&!hasHall(s);
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('仓库账本不完整。')};
    const a=create();
    if(raw===undefined)return a;
    check(raw&&!Array.isArray(raw)&&valid(raw.level,tiers.length)&&raw.level>0&&options.includes(raw.auto));
    check(raw.level<tiers.length||hasHall(s));
    a.level=raw.level;a.auto=raw.auto;
    for(const key of ['stock','carry']){
      check(raw[key]&&typeof raw[key]==='object'&&!Array.isArray(raw[key]));
      for(const k of Object.keys(a[key])){
        const n=raw[key][k];
        check(valid(n)&&(!n||key!=='carry'||a.auto));
        a[key][k]=n;
      }
    }
    check(used({warehouse:a})<=tiers[a.level-1].size);
    // 取出时要能放回原处，不能把过去的收成重复记账。
    check(a.stock.wheat+s.wheat.grain<=s.wheat.brought);
    const p=s.pasture;
    check(!a.stock.fleece||p.sheared&&a.stock.fleece+p.wool<=2*Math.floor((p.sheared-p.sheep)/3));
    for(const k of T.ids)check(a.stock[k]+s.terrace.stock[k]<=3*s.terrace.picked[k]);
    return a;
  }
  // 刚拿出的一篮东西可以一直带去赶集。只有当它被用掉，保护的份额才跟着减小。
  function remember(s){
    if(s.warehouse.auto)for(const k of F.ids)s.warehouse.carry[k]=F.available(s,k);
  }
  function maximum(s,key,way){
    const q=catalog[key];
    if(!q)return 0;
    if(way==='in')return Math.min(free(s),available(s,key));
    if(way==='out')return Math.min(s.warehouse.stock[key],limit-q.box(s)[q.key]);
    return 0;
  }
  function move(s,id,way,n){
    if(!ids.includes(id)||!n||!valid(n,maximum(s,id,way)))return 0;
    const q=catalog[id],delta=way==='in'?n:-n,a=s.warehouse;
    q.box(s)[q.key]-=delta;a.stock[id]+=delta;
    if(q.box===bag)window.Haul?.reconcile(s);
    if(way==='out')remember(s);
    else if(q.box===bag)a.carry[id]=Math.min(a.carry[id],F.available(s,id));
    return n;
  }
  const list=group=>group==='all'?ids:Object.hasOwn(groups,group)?groups[group].ids:[];
  function bulk(s,group,way){
    let n=0;
    for(const id of list(group)){
      const count=maximum(s,id,way);
      if(count)n+=move(s,id,way,count);
      if(way==='in'&&!free(s))break;
    }
    return n;
  }
  function setAuto(s,n){
    if(!options.includes(n)||s.warehouse.auto===n)return false;
    s.warehouse.auto=n;s.warehouse.carry=zero(F.ids);
    return true;
  }
  // 只处理普通背篓。优先收本次新添的东西，不挪走留饭的那份、袋里的种子或食槽里的粮。
  // 记录的是上次留在手里的数量，存满时没能收进来的那部分，扩容后还可以接着收。
  function tidy(s){
    const a=s.warehouse;
    if(!a?.auto)return 0;
    let held=0,total=0;
    for(const k of F.ids){
      const n=F.available(s,k);
      const cargo=(s.place==='village'?s.haul?.load:s.haul?.mode==='manual'?s.haul.plan:null)?.[k]||0;
      a.carry[k]=Math.min(n,Math.max(a.carry[k],cargo));
      total+=n;held+=a.carry[k];
    }
    let left=Math.max(0,a.auto-held);
    let n=Math.min(free(s),Math.max(0,total-held-left));
    const moved=n;
    for(const k of F.ids){
      const fresh=F.available(s,k)-a.carry[k];
      if(!fresh)continue;
      const take=Math.min(n,fresh);
      if(take){s.bag[k]-=take;a.stock[k]+=take;n-=take}
      const keep=Math.min(left,fresh-take);
      a.carry[k]+=keep;left-=keep;
    }
    if(moved)window.Haul?.reconcile(s);
    return moved;
  }
  const next=s=>tiers[level(s)]||null;
  const canUpgrade=s=>!!next(s)&&!needsHall(s)&&R.afford(s,next(s).cost);
  function upgrade(s){
    if(!canUpgrade(s))return false;
    for(const [k,n] of Object.entries(next(s).cost)){
      if(k==='coins')s.coins-=n;
      else if(k==='wood')F.take(s,k,n);
      else{
        const a=s.ranch.stock,part=Math.min(a[k],n);
        a[k]-=part;
        if(k==='wool')s.pasture.wool-=n-part;
      }
    }
    s.warehouse.level++;
    F.note(s,'仓库扩成了'+title(s)+'。现在能存下 '+capacity(s)+' 份东西。');
    return true;
  }
  window.Warehouse={tiers,groups,catalog,ids,options,create,validate,level,tier,capacity,used,free,icon,title,kept,
    available,carried,needsHall,maximum,move,list,bulk,setAuto,tidy,next,canUpgrade,upgrade};
})();
