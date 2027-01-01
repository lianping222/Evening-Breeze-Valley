// 风车牧场。圈舍合并后，原住动物和领养的小伙伴一起生活。原住鸡群保留逐日积蛋。
(() => {
  'use strict';
  const F=window.Farm,limit=100000000;
  // 幼崽单独加餐会早一天长大。鸡猪的公共食槽仍按天结算，绝不从留菜取粮。
  const animals={
    hen:{name:'母鸡',house:'鸡舍',baby:'小鸡',price:8,days:2,food:'maize',product:'egg',period:1,
      materials:{},gift:{coins:16,egg:2},names:['小米','豆花','糯米','栗子','绒球','芝麻'],
      costs:[{},{coins:32,wood:3,egg:4,brick:3},{coins:105,wood:8,brick:12,stone:6,wool:2}]},
    pig:{name:'小猪',house:'猪窝',baby:'小猪仔',price:19,days:4,food:'carrot',product:'mushroom',period:2,
      materials:{},gift:{coins:33,truffle:1},names:['圆圆','栗泥','布丁','小满','核桃','麦芽'],
      costs:[{coins:25,wood:3,carrot:2},{coins:75,wood:6,brick:6,stone:5},{coins:150,wood:10,brick:14,stone:12,beam:4}]},
    sheep:{name:'绵羊',house:'羊圈',baby:'羊羔',price:29,days:5,food:'carrot',product:'wool',period:3,
      materials:{},gift:{coins:46,wool:4},names:['棉花','云团','蒲公英','奶霜','白露','初雪'],
      costs:[{coins:41,wood:4,cabbage:2},{coins:92,wood:7,brick:8,wool:3},{coins:168,wood:11,stone:16,beam:7,wool:6}]},
    cow:{name:'奶牛',house:'牛棚',baby:'牛犊',price:43,days:6,food:'maize',product:'milk',period:1,
      materials:{},gift:{coins:68,milk:4},names:['黑豆','牧歌','奶糖','小溪','斑斑','铃兰'],
      costs:[{coins:58,wood:6,maize:3},{coins:116,wood:8,stone:9,beam:5},{coins:225,wood:14,brick:16,stone:14,beam:12,wool:6}]},
    // 鸭蛋单独装篮。羊驼绒与绵羊毛都可以送去织布。
    duck:{name:'白鸭',house:'鸭舍',baby:'小鸭',price:16,days:3,food:'maize',product:'duckEgg',period:2,
      materials:{},gift:{coins:27,duckEgg:2},names:['水花','船长','咸蛋','泡泡','白帆','青团'],
      costs:[{coins:22,wood:3,maize:1},{coins:65,wood:6,brick:6,stone:3},{coins:132,wood:9,brick:10,stone:9,beam:4}]},
    alpaca:{name:'羊驼',house:'羊驼舍',baby:'小羊驼',price:55,days:6,food:'carrot',product:'wool',period:3,
      materials:{},gift:{coins:88,wool:5},names:['卷云','苏打','绵绵','团子','白糖','毛线'],
      costs:[{coins:72,wood:6,brick:5,cabbage:2},{coins:128,wood:9,wool:4,stone:9,brick:8},{coins:238,wood:14,wool:8,beam:10,stone:18}]}
  };
  const ids=Object.keys(animals);
  // 扩建最后两档不改变原有三级的开拓册与王城条件。
  for(const [i,k] of ids.entries()){
    animals[k].costs.push(
      {coins:270+28*i,wood:18+i,brick:20+i,stone:17+i,beam:13+i,wool:4},
      {coins:510+50*i,wood:26+i*2,brick:32+i,stone:27+i,beam:20+i,wool:6});
    animals[k].names.push(...['杏子','山风','棉铃','青禾'].map(n=>n+'·'+animals[k].name));
  }
  const acceptsGrain=k=>['hen','pig','duck'].includes(k);
  const plans={
    hall:{name:'主楼',cost:{coins:460,wood:24,brick:42,stone:46,beam:28,wool:12},reward:{coins:19},
      about:'窗台够宽，能坐下一人一狗。镇上借用大厅开会，留下一小袋租金。'},
    tower:{name:'瞭望塔',cost:{coins:195,wood:12,brick:18,stone:30,beam:8},reward:{stone:2},
      about:'从塔顶能看见老采石场的路。运石车每天顺路捎来些石料。'},
    windmill:{name:'风车磨坊',cost:{coins:115,wood:9,brick:11,maize:5},reward:{flour:2,brick:1},
      about:'磨坊和砖窑共用这座小山坡。新磨的面粉放在窗台，烧好的砖摆在门边。'},
    inn:{name:'旅人客栈',cost:{coins:225,wood:14,brick:18,beam:12,wool:9,milk:5},reward:{coins:12,honey:1},
      about:'赶路的人在这里歇脚。房费压在茶壶底下，养蜂人还留了一罐蜂蜜。'},
    glass:{name:'花房',cost:{coins:145,wood:10,stone:12,beam:10,daisies:4},reward:{strawberry:2,mint:1},
      about:'玻璃顶下藏着一小片夏天。冬天也能摘到草莓和薄荷。'},
    chapel:{name:'钟楼',cost:{coins:340,wood:15,brick:30,stone:26,beam:18,wool:8},reward:{wood:2,beam:1},
      about:'大钟的绳子垂到小朋友也够得着的高度。木匠每次来上弦都带些好木头。'}
  };
  const buildings=Object.keys(plans),flags={dawn:'晨曦红',sky:'湖水蓝',wheat:'麦穗金'};
  const resources=['brick','stone','wool','beam'];
  const labels={...Object.fromEntries(F.ids.map(k=>[k,F.data[k].name])),
    coins:'金币',brick:'红砖',stone:'石料',wool:'羊毛',beam:'房梁'};
  const zero=list=>Object.fromEntries(list.map(k=>[k,0]));
  const valid=(n,cap=limit)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const here=s=>s.place==='ranch';
  function create(){
    return {residentNames:['阿黄','小花','团团','米糕','圆子','小栗'],pens:zero(ids),animals:[],serial:0,firstHen:false,stock:zero(resources),name:'晚风堡',flag:'dawn',
      slots:buildings.map(()=>''),claimed:zero(buildings),host:0};
  }
  const castle=s=>s.ranch.slots;
  const level=(s,k)=>ids.includes(k)?s.ranch.pens[k]:0;
  const capacity=(s,k)=>level(s,k)*2;
  const herd=(s,k)=>s.ranch.animals.filter(a=>a.kind===k);
  // 常住动物沿用旧档的成长日和食槽记录，负编号不占迁入前已解锁的栏位。
  function residents(s,k){
    const n=k==='hen'?s.hens+s.chicks.length:k==='pig'&&s.pig?1:0;
    return Array.from({length:n},(_,i)=>{
      const j=k==='hen'?i:5;
      return {id:-j-1,name:s.ranch.residentNames[j],kind:k,remaining:k==='hen'?s.chicks[i-s.hens]||0:Math.max(0,4-s.pig)};
    });
  }
  const family=(s,k)=>residents(s,k).concat(herd(s,k));
  const room=(s,k)=>capacity(s,k)+residents(s,k).length;
  const total=s=>s.hens+s.chicks.length+Number(!!s.pig)+s.ranch.animals.length;
  const penOpen=(s,k)=>level(s,k)>0||k==='hen'||k==='pig'&&s.sty;
  const hasPig=s=>!!s.pig||s.ranch.animals.some(a=>a.kind==='pig');
  const find=(s,id)=>id<0?residents(s,id===-6?'pig':'hen').find(a=>a.id===id):s.ranch.animals.find(a=>a.id===id);
  const complete=s=>castle(s).every(Boolean);
  const party=s=>here(s)&&s.ranch.host===s.day;
  const grown=(s,a)=>a.id<0?!a.remaining:s.day-a.born+a.bonus>=animals[a.kind].days;
  const individual=a=>a.id>0&&a.kind!=='hen'&&a.kind!=='pig';
  const due=a=>a.last?a.last+animals[a.kind].period-(a.progress||0):a.born+animals[a.kind].days-a.bonus;
  const until=(s,a)=>a.id<0?a.remaining:Math.max(0,due(a)-s.day);
  const rounds=(day,a)=>a.id<0||day<due(a)?0:Math.min(3,1+Math.floor((day-due(a))/animals[a.kind].period));
  function available(s,a){
    const n=rounds(s.day,a);
    return n?n+(a.meal?.extra||0):0;
  }
  // 已有收成时给最新一轮加餐，空着时留给下一轮。攒到三轮便不再往上叠加。
  function canTreat(s,a){
    if(!a||!individual(a)||!grown(s,a)||a.meal?.day===s.day)return false;
    return !a.meal?.extra||rounds(s.day,a)>Math.max(1,rounds(a.meal.day,a));
  }
  const count=(s,k)=>herd(s,k).reduce((n,a)=>n+available(s,a),0);
  const eggCount=s=>s.eggs+count(s,'hen');
  const pigCount=s=>Number(!!s.pig&&!s.dug)+s.granary.found+count(s,'pig');
  function picked(s,a){
    if(!a.first&&!a.last){
      a.first=s.day;
      const label=animals[a.kind].product;
      F.note(s,'第一次从「'+a.name+'」这里收到了'+labels[label]+'。');
      if(label==='duckEgg')F.record(s,'firstDuckEgg','掌心躺着一枚青壳鸭蛋，摸起来还有一点暖。');
    }
    if(individual(a)){
      // first 和 last 都是实际领货日。未满三轮时把已经过去的零头留给下一轮。
      const progress=rounds(s.day,a)<3?(s.day-due(a))%animals[a.kind].period:0;
      if(progress)a.progress=progress;
      else delete a.progress;
      if(a.meal?.day===s.day)a.meal.extra=0;
      else delete a.meal;
    }
    a.last=s.day;
  }
  function validate(raw,day){
    const r=create(),check=ok=>{if(!ok)throw Error('风车牧场的记录不完整。')};
    const clean=name=>typeof name==='string'&&!!name&&F.cleanName(name,'')===name;
    check(day>0&&valid(day)&&raw&&valid(raw.serial)&&clean(raw.name)&&valid(raw.host,day)&&
      typeof raw.flag==='string'&&Object.hasOwn(flags,raw.flag)&&raw.stock&&raw.pens&&raw.claimed);
    if(raw.residentNames!==undefined){
      check(Array.isArray(raw.residentNames)&&raw.residentNames.length===6&&raw.residentNames.every(clean));
      r.residentNames=raw.residentNames.slice();
    }
    check(Array.isArray(raw.slots)&&raw.slots.length===buildings.length);
    for(const [i,id] of raw.slots.entries()){
      check(id===''||buildings.includes(id)&&!r.slots.includes(id));
      r.slots[i]=id;
    }
    check(r.slots.every(Boolean)||!raw.host&&raw.flag==='dawn');
    for(const [keys,field,cap] of [[ids,'pens',5],[resources,'stock',limit],[buildings,'claimed',day]]){
      for(const k of keys){
        const n=raw[field][k];
        check(valid(n,cap)&&!(field==='claimed'&&n&&!r.slots.includes(k)));
        r[field][k]=n;
      }
    }
    check(Array.isArray(raw.animals)&&raw.animals.length<=ids.length*10);
    for(const a of raw.animals){
      check(a&&ids.includes(a.kind)&&clean(a.name)&&a.id>0&&valid(a.id,raw.serial)&&
        !r.animals.some(v=>v.id===a.id)&&r.animals.filter(v=>v.kind===a.kind).length<2*r.pens[a.kind]);
      const {id,kind,name,born,bonus,fed,last}=a,days=animals[kind].days;
      check(valid(born,day)&&born>0&&valid(bonus,days)&&valid(fed,day)&&valid(last,day));
      check(!bonus?!fed:fed>=born+bonus-1&&fed<=born+days-bonus);
      check(!last||last>=born+days-bonus);
      const first=a.first===undefined?0:a.first;
      check(valid(first,last)&&(!first||first>=born+days-bonus));
      const pet={id,kind,name,born,bonus,fed,last,first};
      if(a.progress!==undefined){
        check(individual(pet)&&valid(a.progress,animals[kind].period-1)&&a.progress>0&&last-a.progress>=born+days-bonus);
        pet.progress=a.progress;
      }
      if(a.meal!==undefined){
        check(individual(pet)&&a.meal&&valid(a.meal.day,day)&&a.meal.day>=born+days-bonus);
        const {day:ate,extra}=a.meal;
        check(valid(extra,Math.max(1,rounds(ate,pet)))&&(extra?ate>=last:ate===last));
        pet.meal={day:ate,extra};
      }
      r.animals.push(pet);
    }
    check(typeof raw.firstHen==='boolean'&&(raw.firstHen?r.pens.hen&&raw.serial:!r.animals.some(a=>a.kind==='hen')));
    return Object.assign(r,{serial:raw.serial,firstHen:raw.firstHen,name:raw.name,flag:raw.flag,host:raw.host});
  }

  function amount(s,k){
    if(k==='coins')return s.coins;
    if(resources.includes(k))return s.ranch.stock[k]+(k==='wool'?s.pasture.wool:0);
    return F.ids.includes(k)?F.available(s,k):0;
  }
  const afford=(s,cost)=>!!cost&&Object.entries(cost).every(([k,n])=>valid(n)&&amount(s,k)>=n);
  // 先用牧场的羊毛，差额才从草甸取。两处羊毛各自腾出仓位。
  function spendResource(s,k,n){
    if(!resources.includes(k)||!valid(n)||n>amount(s,k))return false;
    const part=Math.min(s.ranch.stock[k],n);
    if(part){s.ranch.stock[k]-=part;window.Warehouse?.consume(s,k,part)}
    if(n>part){s.pasture.wool-=n-part;window.Warehouse?.consume(s,'fleece',n-part)}
    return true;
  }
  // 先整笔核对，可用量包含周转区，不动保管区和预留食材。
  function pay(s,cost){
    if(!here(s)||!afford(s,cost))return false;
    for(const [k,n] of Object.entries(cost)){
      if(k==='coins')s.coins-=n;
      else if(resources.includes(k))spendResource(s,k,n);
      else F.take(s,k,n);
    }
    return true;
  }
  function receive(s,pack,store=false){
    const box=k=>k==='coins'?s:resources.includes(k)?s.ranch.stock:s.bag;
    if(Object.entries(pack).some(([k,n])=>!valid(box(k)[k]+n)))return false;
    // 城堡的租金不占仓位，给动物找新家收到的回礼仍按原来的方式交接。
    const {coins,...items}=pack;
    const stock=store&&window.Warehouse&&Object.keys(items).length;
    if(stock&&!window.Warehouse.room(s,items))return false;
    for(const [k,n] of Object.entries(pack))box(k)[k]+=n;
    if(stock)window.Warehouse.received(s,items);
    return {...pack};
  }
  const upgradeCost=(s,k)=>ids.includes(k)?animals[k].costs[level(s,k)]||null:null;
  function upgrade(s,k){
    const bill=upgradeCost(s,k);
    const local=bill?.wood&&s.ledger?.local?.wood>=bill.wood;
    if(!pay(s,bill))return false;
    const n=++s.ranch.pens[k],home=animals[k].house;
    if(k==='pig')s.sty=true;
    window.Ledger?.expansion(s,k,n,bill,local);
    F.note(s,(n===1?'搭好了':'扩建了')+home+'，能住下 '+room(s,k)+' 只了。');
    return true;
  }
  const adoptPrice=(s,k)=>k==='hen'&&!s.ranch.firstHen?0:ids.includes(k)?animals[k].price:null;
  function adopt(s,k,name=''){
    const r=s.ranch;
    if(!ids.includes(k)||r.serial>=limit||herd(s,k).length>=capacity(s,k)||!pay(s,{coins:adoptPrice(s,k)}))return false;
    const names=animals[k].names,used=herd(s,k).map(a=>a.name);
    const initial=names.find(v=>!used.includes(v))||names[0];
    const a={id:++r.serial,kind:k,name:F.cleanName(name,initial),born:s.day,bonus:0,fed:0,last:0,first:0};
    if(k==='hen')r.firstHen=true;
    r.animals.push(a);F.note(s,'带'+animals[k].baby+'「'+a.name+'」回了牧场。');
    return a;
  }
  function rename(s,id,value){
    const a=find(s,id),next=F.cleanName(value,'');
    if(!here(s)||!a||!next)return false;
    if(id<0)s.ranch.residentNames[-id-1]=next;
    else a.name=next;
    return true;
  }
  function takeSnack(s,a,food){
    if(food===undefined)return pay(s,{[animals[a.kind].food]:1});
    if(food!=='grain'||!acceptsGrain(a.kind)||!s.granary.stock)return false;
    s.granary.stock--;window.Warehouse?.consume(s,'grain',1);
    return true;
  }
  function feed(s,id,food){
    const a=find(s,id);
    if(!here(s)||!a||id<0||grown(s,a)||a.fed===s.day||!takeSnack(s,a,food))return false;
    a.fed=s.day;a.bonus++;
    if(grown(s,a))F.note(s,'今天摸摸「'+a.name+'」的头，已经不用弯那么低了。');
    window.Hearth?.enjoy(s,'ranchSnack',2);
    return true;
  }
  function treat(s,id,food){
    const a=find(s,id);
    if(!here(s)||!canTreat(s,a)||!takeSnack(s,a,food))return false;
    a.meal={day:s.day,extra:(a.meal?.extra||0)+1};
    window.Hearth?.enjoy(s,'ranchSnack',2);
    return true;
  }
  function harvest(s,list){
    if(!here(s)||!list.length)return false;
    const pack={},pickedUp=[];
    for(const a of list){
      const k=animals[a.kind].product,n=(pack[k]||0)+available(s,a);
      // 每只动物攒下的几轮一起收。放不下的留到下次，首次收获和下轮日期都不变。
      if(list.length>1&&window.Warehouse&&!window.Warehouse.room(s,{...pack,[k]:n}))continue;
      pack[k]=n;pickedUp.push(a);
    }
    if(!pickedUp.length||!receive(s,pack,true))return false;
    for(const a of pickedUp)picked(s,a);
    window.Ledger?.harvest(s,pack);
    return pack;
  }
  const collect=(s,id)=>harvest(s,s.ranch.animals.filter(a=>a.id===id&&!until(s,a)));
  const collectAll=(s,k)=>harvest(s,herd(s,k).filter(a=>!until(s,a)));
  function release(s,id){
    const a=find(s,id);
    if(!here(s)||!a||id<0||!grown(s,a))return false;
    const gift=receive(s,animals[a.kind].gift);
    if(!gift)return false;
    s.ranch.animals.splice(s.ranch.animals.indexOf(a),1);
    F.note(s,'送「'+a.name+'」去了河对岸的新家。新主人捎来一份回礼。');
    return gift;
  }

  function build(s,id,slot){
    if(!valid(slot,5)||castle(s)[slot]||castle(s).includes(id)||!buildings.includes(id)||!pay(s,plans[id].cost))return false;
    castle(s)[slot]=id;
    F.note(s,'在'+s.ranch.name+'建好了'+plans[id].name+'。'+(complete(s)?'站上城墙去，第一面旗已经升起来了。':''));
    return true;
  }
  function move(s,from,to){
    const a=castle(s);
    if(!here(s)||!valid(from,5)||!valid(to,5)||from===to||!a[from])return false;
    [a[from],a[to]]=[a[to],a[from]];return true;
  }
  function name(s,value){
    const next=F.cleanName(value,'');
    if(!here(s)||!next)return false;
    s.ranch.name=next;return true;
  }
  function flag(s,id){
    if(!here(s)||!complete(s)||typeof id!=='string'||!Object.hasOwn(flags,id))return false;
    s.ranch.flag=id;return true;
  }
  const ready=(s,id)=>buildings.includes(id)&&castle(s).includes(id)&&s.ranch.claimed[id]!==s.day;
  function gather(s,id){
    if(!here(s)||!ready(s,id))return false;
    const pack=receive(s,plans[id].reward,true);
    if(pack)s.ranch.claimed[id]=s.day;
    return pack;
  }
  function blocker(s){
    if(!complete(s))return '六座建筑落成后，就能请朋友们来赴宴。';
    if(s.guest)return '家里有朋友等着开饭。';
    if(s.festivalDay===s.day||window.Friends?.festival(s))return '朋友们正在溪桥看灯，清晨五点散场。';
    if(window.Garden?.party(s)||window.Lake?.party(s))return '朋友们已经在别处入席了。';
    if(window.Friends?.together(s))return '上午约了老乔钓鱼，过了中午再来吧。';
    if(window.Friends?.visitor(s))return '院门口有朋友带着回礼等你。';
    return '';
  }
  const canFeast=s=>here(s)&&!party(s)&&!blocker(s);
  function feast(s,on=true){
    if(on?!canFeast(s):!party(s))return false;
    s.ranch.host=on?s.day:0;
    if(on){
      F.record(s,'castleParty','第一次在'+s.ranch.name+'开宴，'+s.dog+'从桌子底下钻过去，挨个儿跟大家打招呼。');
      window.Hearth?.enjoy(s,'ranchFeast',8);
    }
    return true;
  }
  window.Ranch={create,validate,animals,ids,plans,buildings,flags,resources,labels,castle,level,capacity,herd,find,
    residents,family,room,total,penOpen,hasPig,available,eggCount,pigCount,picked,count,
    complete,party,grown,until,amount,afford,spendResource,upgradeCost,upgrade,adoptPrice,adopt,rename,acceptsGrain,feed,canTreat,treat,collect,collectAll,
    release,build,move,name,flag,ready,gather,blocker,canFeast,feast};
})();
