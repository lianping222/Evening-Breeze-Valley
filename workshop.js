// 工坊街。开工时扣料，完工后自己领，不交付的货一直等在台面上。
(() => {
  'use strict';
  const F=window.Farm,R=window.Ranch,T=window.Terrace,limit=100000000;
  const plans={
    dairy:{name:'乳酪坊',cost:{coins:55,wood:4,brick:4},text:'把鲜奶装进白瓷盆，等乳酪慢慢凝成一整块。'},
    loom:{name:'织布坊',cost:{coins:85,wood:7,stone:4,wool:2},text:'剪下的羊毛纺成线，织块好布，或缝个带花香的小口袋。'},
    bakery:{name:'面包坊',cost:{coins:98,wood:8,brick:10,flour:3},text:'和面、醒发，炉子腾出来时还可以熬一锅果酱。'},
    patisserie:{name:'花冠蛋糕坊',cost:{coins:145,wood:8,brick:9,flour:3},text:'临街开一扇粉色小窗。巧的是，刚好够路过的孩子踮起脚看蛋糕。'},
    pavilion:{name:'圆顶凉亭',cost:{coins:135,wood:9,brick:8,cloth:3},text:'木匠在栏杆边留出一排窄凳，手边正好能放下茶杯。',
      rest:'坐在长凳上听风。每逢一阵风过，屋顶便落下三两片松针。'},
    fountain:{name:'许愿喷泉',cost:{coins:220,stone:18,beam:6,shell:3},text:'小镇的老水管通到了这里，几枚珍珠贝嵌在池沿上。',
      rest:'伸手去接落下来的水。闭上眼睛，想一件明天起床就能做的小事。'},
    pergola:{name:'花廊',cost:{coins:286,wood:12,beam:10,rose:2,cloth:4},text:'在木架边栽一排月白玫瑰。等月亮出来，花廊就亮了。',
      rest:'走到花廊尽头，回头一看，一串湿漉漉的爪印也跟了过来。'}
  };
  const buildings=Object.keys(plans),stations=['windmill','dairy','loom','bakery','patisserie'];
  const goods={
    cheese:{name:'奶酪',sale:11},cloth:{name:'花呢布',sale:19},bun:{name:'奶香面包',sale:10},
    jam:{name:'葡萄果酱',sale:24},sachet:{name:'香囊',sale:23},
    shortcake:{name:'草莓奶油蛋糕',sale:59},honeycake:{name:'蜂蜜芝士蛋糕',sale:55},
    spicecake:{name:'南瓜香料蛋糕',sale:64},mousse:{name:'葡萄慕斯',sale:115},royalcake:{name:'双层花冠蛋糕',sale:310}
  };
  const products=Object.keys(goods);
  const labels={...R.labels,fluff:'雪绒毛',speckle:'鹌鹑蛋',plume:'孔雀翎',seaGlass:'海玻璃',seaPearl:'月光珠',iceBloom:'冰晶花',
    grain:'混合饲料',wheat:'麦粒',
    ...Object.fromEntries(T.ids.map(k=>[k,T.crops[k].name])),...Object.fromEntries(products.map(k=>[k,goods[k].name]))};
  // 磨坊时间按风车计算。开工时用的手磨即使中途建好风车，原批次也保留原来的时刻。
  const recipes={
    grain:{site:'windmill',minutes:30,cost:{maize:1,carrot:1},out:{grain:3}},
    wheatFlour:{site:'windmill',minutes:30,cost:{wheat:2},out:{flour:4}},
    wheatFeed:{site:'windmill',minutes:35,cost:{wheat:1,maize:1},out:{grain:4}},
    pumpkinFeed:{site:'windmill',minutes:45,cost:{pumpkin:1},out:{grain:5}},
    flour:{site:'windmill',minutes:40,cost:{maize:2},out:{flour:3}},
    cheese:{site:'dairy',minutes:240,cost:{milk:3},out:{cheese:2}},
    honeyCheese:{site:'dairy',minutes:300,cost:{milk:4,honey:1},out:{cheese:4}},
    cloth:{site:'loom',minutes:300,cost:{wool:2},out:{cloth:2}},
    sachet:{site:'loom',minutes:120,cost:{cloth:1,lavender:1},out:{sachet:3}},
    roseBag:{site:'loom',minutes:150,cost:{cloth:1,rose:1},out:{sachet:5}},
    bun:{site:'bakery',minutes:120,cost:{flour:1,milk:1,egg:1},out:{bun:2}},
    cheeseBun:{site:'bakery',minutes:180,cost:{flour:2,cheese:1,egg:1},out:{bun:4}},
    shortcake:{site:'patisserie',minutes:120,cost:{flour:1,egg:2,milk:2,strawberry:2},out:{shortcake:1}},
    honeycake:{site:'patisserie',minutes:160,cost:{flour:1,egg:1,cheese:2,honey:2},out:{honeycake:1}},
    spicecake:{site:'patisserie',minutes:180,cost:{flour:2,egg:1,milk:1,pumpkin:2,honey:1},out:{spicecake:1}},
    mousse:{site:'patisserie',minutes:240,cost:{milk:2,cheese:2,grape:1,jam:1},out:{mousse:1}},
    royalcake:{site:'patisserie',minutes:420,cost:{shortcake:1,honeycake:1,rose:2,honey:3},out:{royalcake:1}},
    jam:{site:'bakery',minutes:150,cost:{grape:1,berry:2},out:{jam:3}}
  };
  // 四个人各有四张常年的订单。随时送，哪怕隔了几季，也不会过期。
  const orders={
    eggs:{who:'vera',title:'清早的松饼',text:'早市刚开，第一炉想多做几块，留给赶车的人。',cost:{egg:3},reward:{coins:18,flour:1}},
    scones:{who:'vera',title:'野餐篮',text:'草坡上约了人喝茶，面包和果酱想装在同一个篮里。',cost:{bun:3,jam:1},reward:{coins:65,brick:4}},
    platter:{who:'vera',title:'拼一盘秋天',text:'奶酪切成小方块，一颗紫葡萄配一块，味道正好。',cost:{cheese:2,grape:1},reward:{coins:73,wool:2}},
    supper:{who:'vera',title:'一桌长席',text:'晚餐桌加长了两张，能再送些南瓜和面包来吗？',cost:{pumpkin:2,cheese:3,bun:5},reward:{coins:126,stone:7}},
    boards:{who:'otto',title:'给鸟做扇门',text:'林子里捡来的旧木板就成。来年春天，檐下也能住上邻居。',cost:{wood:3},reward:{coins:15,brick:2}},
    curtains:{who:'otto',title:'挡风的门帘',text:'锯木屑老往屋里飞。一幅厚门帘准能挡住。',cost:{cloth:2},reward:{coins:46,beam:3}},
    roof:{who:'otto',title:'修屋顶',text:'明早带徒弟爬上屋顶。给他留一块刚出炉的面包。',cost:{brick:5,bun:2},reward:{coins:52,beam:4}},
    loomSeat:{who:'otto',title:'给织工的软凳',text:'用一小撮香草填进坐垫，坐久了也舒服。',cost:{cloth:3,sachet:2,wood:3},reward:{coins:137,stone:8}},
    flowers:{who:'neighbor',title:'窗台小花束',text:'我把空奶瓶洗干净啦，就差几枝雏菊。',cost:{daisies:2},reward:{coins:10,milk:1}},
    pillow:{who:'neighbor',title:'枕边的草香',text:'把香囊藏在枕边。睡到半夜翻个身，像躺在田埂上。',cost:{sachet:1},reward:{coins:29,wool:1}},
    ribbon:{who:'neighbor',title:'花车的缎带',text:'绕着花车缝一圈布，四个车轮各别上一朵向日葵。',cost:{sunflower:4,cloth:2},reward:{coins:80,brick:6}},
    lantern:{who:'neighbor',title:'迎冬的灯',text:'想把这盏花灯留在窗台，让最晚回家的人看见。',cost:{lotus:1,rose:1,sachet:2},reward:{coins:266,beam:9}},
    henFeed:{who:'angler',title:'替我喂鸡',text:'明天要去上游。给家里的鸡群备好口粮，我就能放心出门。',cost:{grain:3},reward:{coins:16,wood:2}},
    basket:{who:'angler',title:'船上的午饭',text:'今天有点风，甩竿时得腾出一只手。面包就很好。',cost:{bun:2,apple:1},reward:{coins:31,stone:3}},
    dock:{who:'angler',title:'一罐果酱',text:'钓台边的孩子都在等，猜猜谁会先把果酱抹到鼻子上？',cost:{jam:2},reward:{coins:57,wood:5}},
    winter:{who:'angler',title:'雪夜守船人',text:'夜里得看船。备好厚布，再带点耐放的干粮。',cost:{cloth:2,bun:4,cheese:2},reward:{coins:117,wool:3}}
  };
  const orderIds=Object.keys(orders);
  const badges=[
    [1,'第一张回执','第一份订单送到，邻居在回执上画了朵小花。'],
    [6,'熟手','每座工坊都多出一个排队位置。'],
    [16,'好手艺','新开的每一批都能少用一成时间。'],
    [32,'街坊的老朋友','每座工坊再多一个排队位置。'],
    [64,'山谷工匠','新开的每一批都能少用两成时间。']
  ];
  // 谷里的时钟有小数分钟。只舍入到千分之一分钟，不能把整批生产推迟到下个整分。
  const round=n=>Math.round(n*1000)/1000;
  const stamp=s=>round((s.day-1)*1440+s.minute);
  const time=n=>Number.isFinite(n)&&n>=0&&n<=limit*1440&&round(n)===n;
  const zero=keys=>Object.fromEntries(keys.map(k=>[k,0]));
  const valid=(n,cap=limit)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const here=s=>s.place==='ranch';
  function create(){
    return {opened:zero(buildings),stock:zero(products),jobs:Object.fromEntries(stations.map(k=>[k,[]])),
      delivered:zero(orderIds),last:zero(orderIds),rest:zero(buildings.filter(id=>plans[id].rest))};
  }
  const built=(s,id)=>id==='windmill'?R.castle(s).includes(id):buildings.includes(id)&&!!s.workshop.opened[id];
  const total=s=>orderIds.reduce((n,k)=>n+s.workshop.delivered[k],0);
  const grade=s=>badges.filter(([n])=>total(s)>=n).length;
  const ready=(s,id)=>stations.includes(id)?s.workshop.jobs[id].filter(j=>j.end<=stamp(s)).length:
    id===undefined?stations.reduce((n,k)=>n+ready(s,k),0):0;
  const pending=(s,id)=>stations.includes(id)?s.workshop.jobs[id].length:
    id===undefined?stations.reduce((n,k)=>n+pending(s,k),0):0;
  const baseCapacity=(s,id)=>stations.includes(id)&&(id==='windmill'||built(s,id))?
    (built(s,id)?4:1)+Number(total(s)>=6)+Number(total(s)>=32):0;
  const tier=(s,id)=>window.Tiers?.level(s,id)??(built(s,id)?1:0);
  const capacity=(s,id)=>baseCapacity(s,id)+(stations.includes(id)?Math.max(0,tier(s,id)-1):0);
  // 修缮只作用于新排的批次，旧订单的工期与工价不回写。印章优惠和建筑升级分别生效。
  const duration=(recipe,hand,stars,level)=>Math.ceil(recipes[recipe].minutes*(hand?3:1)*
    (stars>=5?8:stars>=3?9:10)*(10-Math.max(0,level-1))/100);
  const minutes=(s,key)=>duration(key,recipes[key].site==='windmill'&&!built(s,'windmill'),grade(s),tier(s,recipes[key].site));
  function validate(raw,s){
    const a=create(),check=ok=>{if(!ok)throw Error('工坊街的记录不完整。')};
    check(raw&&raw.jobs);
    for(const key of ['opened','stock','delivered','last','rest']){
      check(raw[key]&&typeof raw[key]==='object'&&!Array.isArray(raw[key]));
      for(const k of Object.keys(a[key])){
        const v=raw[key][k];
        check(valid(v,key==='stock'?limit:s.day));
        a[key][k]=v;
      }
    }
    for(const k of orderIds)check(a.delivered[k]<=a.last[k]&&!!a.last[k]===!!a.delivered[k]);
    for(const id of Object.keys(a.rest))check(!a.rest[id]||a.opened[id]&&a.rest[id]>=a.opened[id]);
    const copy={...s,workshop:a};
    for(const id of stations){
      const list=raw.jobs[id],wind=id==='windmill';
      // 先按批次中写下的等级检查，再由修缮册与实际建筑交叉核对。
      check(Array.isArray(list)&&list.length<=baseCapacity(copy,id)+(window.Tiers?3:0));
      let prev=0,prevGrade=0,previousHand=true,prevTier=0;
      for(const j of list){
        const level=j?.tier===undefined?(j?.hand?0:1):j.tier;
        check(j&&typeof j.key==='string'&&Object.hasOwn(recipes,j.key)&&recipes[j.key].site===id&&
          typeof j.hand==='boolean'&&(!j.hand||wind&&previousHand)&&(j.hand||built(copy,id))&&
          valid(level,window.Tiers?4:1)&&level>=prevTier&&(!level===j.hand)&&
          valid(j.grade,grade(copy))&&j.grade>=prevGrade&&time(j.start)&&time(j.end)&&
          j.start>=prev&&(j.start===prev||j.start<=stamp(s))&&round(j.end-j.start)===duration(j.key,j.hand,j.grade,level));
        check(wind||j.start>=(a.opened[id]-1)*1440);
        a.jobs[id].push({key:j.key,start:j.start,end:j.end,hand:j.hand,grade:j.grade,tier:level});
        prev=j.end;prevGrade=j.grade;previousHand=j.hand;prevTier=level;
      }
      check(list.length<=baseCapacity(copy,id)+Math.max(0,prevTier-1));
    }
    return a;
  }
  const amount=(s,k)=>k==='grain'?s.granary.stock:k==='wheat'?s.wheat?.grain||0:products.includes(k)?s.workshop.stock[k]:
    T.ids.includes(k)?s.terrace.stock[k]:R.amount(s,k);
  const afford=(s,cost)=>Object.entries(cost).every(([k,n])=>amount(s,k)>=n);
  const pay=(s,cost)=>here(s)&&spend(s,cost);
  function spend(s,cost){
    if(!cost||!Object.entries(cost).every(([k,n])=>Object.hasOwn(labels,k)&&valid(n)&&n>0)||!afford(s,cost))return false;
    for(const [k,n] of Object.entries(cost)){
      if(k==='coins')s.coins-=n;
      else if(R.resources.includes(k))R.spendResource(s,k,n);
      else if(F.ids.includes(k))F.take(s,k,n);
      else{
        if(k==='grain')s.granary.stock-=n;
        else if(k==='wheat')s.wheat.grain-=n;
        else if(products.includes(k))s.workshop.stock[k]-=n;
        else if(T.ids.includes(k))s.terrace.stock[k]-=n;
        window.Warehouse?.consume(s,k,n);
      }
    }
    return true;
  }
  function dest(s,k){
    if(k==='grain')return [s.granary,'stock'];
    return [k==='coins'?s:R.resources.includes(k)?s.ranch.stock:products.includes(k)?s.workshop.stock:s.bag,k];
  }
  const fits=(s,pack)=>Object.entries(pack).every(([k,n])=>{const [box,key]=dest(s,k);return valid(box[key]+n)});
  function add(s,pack){
    for(const [k,n] of Object.entries(pack)){const [box,key]=dest(s,k);box[key]+=n}
  }
  function build(s,id){
    if(!buildings.includes(id)||built(s,id)||!pay(s,plans[id].cost))return false;
    s.workshop.opened[id]=s.day;
    F.note(s,'工坊街添了'+plans[id].name+'。'+plans[id].text);
    return true;
  }
  function rest(s,id){
    if(!here(s)||!buildings.includes(id)||!built(s,id)||!plans[id].rest||s.workshop.rest[id]===s.day)return false;
    s.workshop.rest[id]=s.day;
    F.note(s,plans[id].rest);window.Hearth?.enjoy(s,'visit-'+id,4);
    return true;
  }
  function start(s,key){
    if(!Object.hasOwn(recipes,key)||typeof key!=='string')return false;
    const recipe=recipes[key],id=recipe.site,list=s.workshop.jobs[id];
    if(list.length>=capacity(s,id))return false;
    const start=Math.max(stamp(s),list.at(-1)?.end||0),end=round(start+minutes(s,key));
    if(!time(end)||!pay(s,recipe.cost))return false;
    list.push({key,start,end,hand:!built(s,id),grade:grade(s),tier:tier(s,id)});
    return true;
  }
  function take(s,id){
    if(!here(s)||!stations.includes(id))return false;
    const list=s.workshop.jobs[id];
    let n=0,pack={};
    // 按开工顺序领完整批次。下一批放不下，留在台面上，不改工期也不重复扣料。
    for(const j of list.slice(0,ready(s,id))){
      const next={...pack};
      for(const [k,v] of Object.entries(recipes[j.key].out))next[k]=(next[k]||0)+v;
      if(window.Warehouse&&!window.Warehouse.room(s,next))break;
      pack=next;n++;
    }
    if(!n||!fits(s,pack))return false;
    add(s,pack);window.Warehouse?.received(s,pack);
    list.splice(0,n);window.Ledger?.harvest(s,pack);return pack;
  }
  function sell(s,id,n=1){
    if(!here(s)||!products.includes(id)||!n||!valid(n,s.workshop.stock[id]))return 0;
    return F.settleSale(s,n*goods[id].sale,{[id]:n},()=>{
      s.workshop.stock[id]-=n;window.Warehouse?.consume(s,id,n);
    });
  }
  const possible=(s,key)=>orderIds.includes(key)&&s.workshop.last[key]!==s.day&&
    afford(s,orders[key].cost)&&fits(s,orders[key].reward);
  function deliver(s,key){
    if(!here(s)||!possible(s,key))return false;
    const o=orders[key],w=s.workshop;
    if(!pay(s,o.cost))return false;
    add(s,o.reward);w.last[key]=s.day;w.delivered[key]++;
    s.bonds[o.who]=Math.min(limit,s.bonds[o.who]+1);
    const badge=badges.find(b=>b[0]===total(s));
    if(badge)F.note(s,'工坊街 · '+badge[1]+'。'+badge[2]);
    else F.note(s,'把「'+o.title+'」送到'+F.friend(s,o.who)+'手里。');
    window.Hearth?.enjoy(s,'order-'+o.who,2);return true;
  }
  window.Workshop={plans,buildings,stations,goods,products,labels,recipes,orders,orderIds,badges,stamp,create,validate,
    built,total,grade,ready,pending,capacity,minutes,amount,afford,pay,spend,build,rest,start,take,sell,possible,deliver};
})();
