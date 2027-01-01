// 《晚风谷》山谷时钟、农事与存档。不依赖浏览器的画面、音效和本地时区。
(() => {
  'use strict';

  const key='evening-breeze.valley.save.7',coastKey='evening-breeze.valley.save.6',millKey='evening-breeze.valley.save.5',
    lakeKey='evening-breeze.valley.save.4',gardenKey='evening-breeze.valley.save.3',
    previousKey='evening-breeze.valley.save.2',legacyKey='evening-breeze.valley.save.1';
  const places=['yard','cottage','brook','village','wood','meadow','garden','lake','ranch','terrace','wheat','kingdom','throne','works','coast'];
  const firstCrops=['tomato','carrot','cabbage','strawberry'];
  const crops=[...firstCrops,'maize'];
  const foods={hen:['maize','grain'],pig:['carrot','maize','grain']};
  const troughSize=3;
  const newFish=['chub','tench','eel','salmon','koi','sturgeon'];
  const seafood=['pomfret','prawn','blueCrab'];
  const fish=['carp','trout','perch','sunfish','pike','common','catfish','minnow','crayfish','moonfish',...newFish];
  const supplies=['milk','flour','pork','wood','honey'];
  const oldTime={tomato:72,carrot:42,cabbage:100,strawberry:135,maize:84};
  const data={
    tomato:     {name:'番茄',price:4,sale:5,time:240},
    carrot:     {name:'胡萝卜',price:2,sale:3,time:120},
    cabbage:    {name:'卷心菜',price:5,sale:7,time:360},
    strawberry: {name:'草莓',price:8,sale:11,time:720},
    egg:        {name:'鸡蛋',sale:5},
    carp:       {name:'银鲫鱼',sale:7},
    trout:      {name:'虹鳟',sale:12},
    perch:      {name:'河鲈',sale:10},
    sunfish:    {name:'晚霞鱼',sale:21},
    pike:       {name:'白斑狗鱼',sale:17},
    common:     {name:'野鲤',sale:14},
    catfish:    {name:'大口鲶',sale:15},
    minnow:     {name:'银条鱼',sale:4},
    crayfish:   {name:'小龙虾',sale:8},
    moonfish:   {name:'月光鱼',sale:32},
    mushroom:   {name:'牛肝菌',sale:5},
    berry:      {name:'黑莓',sale:4},
    mint:       {name:'薄荷',sale:3},
    truffle:    {name:'黑松露',sale:19},
    milk:       {name:'鲜奶',price:4,sale:2},
    flour:      {name:'面粉',price:3,sale:1},
    pork:       {name:'猪排',price:12,sale:6},
    wood:       {name:'木料',price:24,sale:3},
    honey:      {name:'蜂蜜',price:6,sale:3},
    apple:      {name:'苹果',sale:5},
    daisies:    {name:'雏菊',sale:3},
    shell:      {name:'珍珠贝',sale:6},
    maize:      {name:'甜玉米',price:3,sale:4,time:300},
    chub:       {name:'溪哥鱼',sale:9},
    tench:      {name:'绿丁鱥',sale:13},
    eel:        {name:'银鳗',sale:24},
    salmon:     {name:'红鲑',sale:34},
    koi:        {name:'锦鲤',sale:88},
    sturgeon:   {name:'金背鲟',sale:168},
    duckEgg:    {name:'鸭蛋',sale:9},
    pomfret:    {name:'鲳鱼',sale:5},
    prawn:      {name:'海虾',sale:7},
    blueCrab:   {name:'梭子蟹',sale:9}
  };
  const ids=Object.keys(data);
  const friends=['vera','otto','neighbor','angler'];
  const guestNames={vera:'薇拉',otto:'奥托',angler:'老乔'};
  const seasonNames=['夏','秋','冬','春'];
  // 保持原来的季节编号和初夏开局。七天夏、八天秋、七天冬、八天春。
  const yearLength=30,starts=[0,7,15,22],lengths=[7,8,7,8];
  const season=day=>{const n=(day-1)%yearLength;return n<7?0:n<15?1:n<22?2:3};
  const seasonLength=day=>lengths[season(day)];
  const dayOfSeason=day=>(day-1)%yearLength+1-starts[season(day)];
  const seasonName=day=>['初','仲','暮'][Math.floor((dayOfSeason(day)-1)*3/seasonLength(day))]+seasonNames[season(day)];
  // 老照片、写生仍按当时的季节归册。当天的天气和新记录使用新日历。
  const historicSeason=(day,i)=>season(day)===i||Math.floor((day-1)/12)%4===i;
  const fresh=(id,age=0)=>({id,age,watered:false});
  const zero=list=>Object.fromEntries(list.map(k=>[k,0]));
  const ripe=p=>!!p&&p.age+1e-8>=data[p.id].time;
  const cropYield=s=>s.harvests>=12?10:s.harvests>=8?6:s.harvests>=4?4:2;
  // 预览只假设前面仍有效的整畦能放下。没收成的那一畦不占仓位，也不消耗加成。
  function harvestPlan(s,i,earlier=[]){
    if(!ripe(s.plots[i]))return null;
    let free=window.Warehouse?.free(s)??Infinity,harvests=s.harvests,full=s.full;
    const added={},seen=new Set();
    for(const index of [...earlier,i]){
      const p=s.plots[index];
      if(!ripe(p)||seen.has(index))continue;
      seen.add(index);
      const bonus=Number(full>0),n=cropYield({harvests})+bonus;
      const fits=n<=free&&integer(s.bag[p.id]+(added[p.id]||0)+n)&&integer(harvests+1);
      if(index===i)return {n,bonus,free,short:Math.max(0,n-free),fits};
      if(fits){
        harvests++;full-=bonus;free-=n;
        added[p.id]=(added[p.id]||0)+n;
      }
    }
  }
  const stage=p=>ripe(p)?2:p.age>=data[p.id].time*.38?1:0;
  const snow=s=>s.weather==='rain'&&season(s.day)===2;
  const skyName=s=>snow(s)?'小雪':s.weather==='rain'?'小雨':night(s)>.55?'星夜':'晴';
  // 预报和行情可以重现，重新打开存档仍是同一天。每一竿的渔获另算。
  function chance(day,seed=0){
    const n=Math.sin(day*137.11+seed*93.31+2)*21031.121;
    return n-Math.floor(n);
  }
  function forecast(day){
    if(day===1||day===3)return 'sun';
    if(day===2)return 'rain';
    if(day%6===4)return 'sun';
    return chance(day,23)<[.30,.23,.45,.39][season(day)]?'rain':'sun';
  }
  function skyFor(day){
    return forecast(day)==='sun'?'晴天':season(day)===2?'小雪':'小雨';
  }
  function night(s){
    if(s.minute<400)return Math.max(0,Math.min(1,(400-s.minute)/95));
    return Math.max(0,Math.min(1,(s.minute-1085)/146));
  }
  const hour=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');
  const clock=s=>hour(s.minute);
  const dawn=s=>s.minute>=330&&s.minute<510;
  // 鱼讯、点灯和晚会共用同一份时段，换算本地时间时也以这里为准。
  const visitingHours={dusk:[990,1215],bridge:[1185,300],lake:[1230,300]};
  function inHours(s,key){
    const [start,end]=visitingHours[key];
    return start<end?s.minute>=start&&s.minute<end:s.minute>=start||s.minute<end;
  }
  const dusk=s=>inHours(s,'dusk');
  // 到了傍晚，家禽会早一点回到屋檐下避雨雪。收蛋和添粮不受时辰限制。
  const roosting=s=>s.minute<360||s.minute>=[1150,1120,1090,1130][season(s.day)]-(s.weather==='rain'?12:0);
  const trading=s=>s.minute>=420&&s.minute<1110;
  const isFair=s=>s.day%4===0;
  const marketSpecial=s=>['token','mushroom','egg','tomato','perch','strawberry','berry','cabbage','trout','apple','carrot','carp'][(s.day-1)%12];
  // 同一天所有摊位共用行情。品类、节令和昨日天气决定每件货的价格。
  function quote(day,id,buying=false){
    // 混合饲料放进家里的粮袋，不会被整篓卖掉。
    if(id==='grain')return buying?[4,3,5,3,2,4][(day-1)%6]:0;
    if(!ids.includes(id))return 0;
    const item=data[id],base=buying?item.price:item.sale;
    if(buying&&id==='wood')return 24;
    if(!base||day<=1)return base||0;
    if(buying&&id==='pork')return [12,16,9,13,10,15][(day-1)%6];
    const local=chance(day,ids.indexOf(id)+51);
    const summer=season(day)===0, winter=season(day)===2;
    const shift=buying?0:(id==='mushroom'&&forecast(day-1)==='rain'?-.15:
      id==='apple'&&season(day)===1?-.13:id==='berry'&&summer?-.08:winter&&crops.includes(id)?.18:0);
    const spread=buying?.22:.31;
    let n=Math.max(1,base+Math.round((local*2-1)*Math.max(1.1,base*spread)+base*shift));
    if(buying)return Math.max(n,supplies.includes(id)?item.sale+1:1);
    if(supplies.includes(id))return Math.min(n,quote(day,id,true)-1);
    if(marketSpecial({day})===id)n+=Math.ceil(base*.6);
    if(isFair({day}))n+=2;
    return n;
  }
  const price=(s,id)=>quote(s.day,id);
  const priceIn=(s,id)=>quote(s.day,id,true);
  const available=(s,id)=>s.bag[id]-s.kept[id];
  function value(s){
    const base=ids.reduce((n,id)=>n+available(s,id)*price(s,id),0);
    return window.Haul?.proceeds(s,base)??base;
  }
  function reserve(s,id,n){
    if(!ids.includes(id)||!integer(n)||n>s.bag[id])return false;
    s.kept[id]=n;window.Haul?.reconcile(s);return true;
  }
  function take(s,id,n=1){
    if(!ids.includes(id)||!integer(n)||s.bag[id]<n)return false;
    window.Warehouse?.consume(s,id,n);
    s.bag[id]-=n;s.kept[id]=Math.min(s.kept[id],s.bag[id]);window.Haul?.reconcile(s);return true;
  }
  const cleanName=(str,def)=>Array.from(String(str||'').replace(/[<>\u0000-\u001f\u007f-\u009f]/g,'').trim()).slice(0,10).join('')||def;
  const neighbor=s=>s.role==='boy'?'露西':'艾文';
  const friend=(s,id)=>id==='neighbor'?neighbor(s):guestNames[id];
  function create(role,name,dog){
    return {
      v:7,role,name:cleanName(name,'小禾'),dog:cleanName(dog,'六一'),
      fleet:{boat:1,net:1,trips:0},
      garden:window.Garden?.create()||{},pasture:window.Pasture?.create()||{},
      lake:window.Lake?.restore()||{},stars:window.Stargaze?.restore()||{},
      rare:window.Rare?.create()||{},
      coast:window.Coast?.create()||{},tide:window.Tide?.create()||{},
      sailing:window.Sailing?.create()||{},hunting:window.Hunting?.create()||{},
      works:window.Works?.create()||{},gear:window.Gear?.create()||{},ledger:window.Ledger?.create()||{},
      trail:window.Trail?.create()||{},yearbook:window.Yearbook?.create()||{},requests:window.Requests?.create()||{},
      caravan:window.Caravan?.create()||{},puzzle:window.Puzzle?.create()||{},crown:window.Crown?.create()||{},
      hopes:window.Hopes?.create()||{},tiers:window.Tiers?.create()||{},
      rush:window.Rush?.create()||{},charter:[],warehouse:window.Warehouse?.create()||{},haul:window.Haul?.create()||{},
      wheat:window.Wheat?.create()||{},
      ranch:window.Ranch?.create()||{},terrace:window.Terrace?.create()||{},workshop:window.Workshop?.create()||{},
      day:1,minute:390,weather:'sun',pace:.05,flow:true,stamp:0,
      coins:20,seeds:{tomato:3,carrot:3,cabbage:2,strawberry:1,maize:2},bag:zero(ids),
      granary:{stock:2,hen:[],pig:[],henMeal:'',pigMeal:'',found:0},
      yardPlots:3,plots:[fresh('tomato',data.tomato.time),null,fresh('carrot',75),null,null,null,null,null,null,null],
      eggs:3,hens:2,chicks:[],fed:false,pet:0,seen:0,harvests:0,sold:0,decor:0,
      place:'cottage',x:868,y:672,visited:['cottage'],
      // 田垄、畜舍和林中拾物。
      cleared:0,sty:false,pig:0,dug:false,finds:[],fishCount:0,fishToday:0,fishBest:zero(fish),
      piers:{dock:1,bridge:1,pool:1},rodDay:{dock:0,bridge:0,pool:0},casts:0,escapes:0,released:0,fishingBook:[],kept:zero(ids),bait:'worm',
      recipes:[],meals:0,full:0,diary:[],album:[],keepsakes:[0,0,0,0],
      chatted:[],bonds:zero(friends),favors:[],dogFound:false,
      picked:0,lettersRead:[],flags:[],favoriteDish:'',giving:0,
      carry:true,buildings:[],mood:60,menu:[],yesterday:[],delights:[],luck:0,hiddenGift:false,
      seedParcel:false,pickedHoney:false,dayJoy:[],wandering:false,
      visits:zero(friends),guest:'',outing:0,festivalDay:0,shared:zero(friends)
    };
  }
  const integer=v=>Number.isSafeInteger(v)&&v>=0&&v<=100000000;
  const requireValid=ok=>{if(!ok)throw Error('这份小院存档不完整。')};
  function numbers(list,obj,cap=100000000){
    requireValid(obj&&typeof obj==='object'&&list.every(k=>integer(obj[k])&&obj[k]<=cap));
    return Object.fromEntries(list.map(k=>[k,obj[k]]));
  }
  function arr(v,test,len){
    requireValid(Array.isArray(v)&&v.length<=len&&v.every(test));
    return v.slice();
  }
  const mark=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,50}$/.test(v)&&!Object.hasOwn(Object.prototype,v);
  // 全量重建对象以排除导入文件的额外键。兼容原始 v1 的 6 格菜地与 5 类物品。
  function validate(raw){
    requireValid(raw&&[1,2,3,4,5,6,7].includes(raw.v)&&['boy','girl'].includes(raw.role));
    requireValid(typeof raw.name==='string'&&typeof raw.dog==='string');
    const old=raw.v===1,s=create(raw.role,raw.name,raw.dog);
    const scalar=['day','coins','eggs','hens','pet','seen','harvests','sold','decor'];
    if(!old)scalar.push('cleared','pig','fishCount','fishToday','meals','picked','full','giving','casts','escapes','released','mood','luck','outing','festivalDay');
    Object.assign(s,numbers(scalar,raw));
    requireValid(s.day>=1&&s.hens>=1&&s.hens<=5&&s.decor<=3&&s.cleared<=4&&s.pig<=4&&s.full<=6&&s.mood<=100&&s.luck<=50);
    const binary=old?['fed']:['fed','flow','sty','dug','dogFound','carry','hiddenGift','seedParcel','pickedHoney','wandering'];
    for(const k of binary){requireValid(typeof raw[k]==='boolean');s[k]=raw[k]}
    requireValid(['sun','rain'].includes(raw.weather));
    s.weather=raw.weather;
    for(const [k,limit] of [['minute',1440],['x',1600],['y',900]]){
      requireValid(Number.isFinite(raw[k])&&raw[k]>=0&&raw[k]<limit);
      s[k]=raw[k];
    }
    // 旧试玩档没有玉米和食槽。只给完整旧结构补初始种子和口粮，避免把新档缺项当成赠送。
    const previous=old||raw.v===2&&raw.granary===undefined&&raw.seeds?.maize===undefined&&raw.bag?.maize===undefined&&raw.kept?.maize===undefined;
    const items=ids.filter(k=>(raw.v>=7||!seafood.includes(k))&&(raw.v>=5||k!=='duckEgg')&&(!previous||k!=='maize')&&(raw.v>=4||!newFish.includes(k)));
    if(raw.v>=7){
      const {boat,net,trips}=numbers(['boat','net','trips'],raw.fleet,5);
      requireValid(boat>=1&&boat<=4&&net>=1&&net<=4&&trips<=boat+1);
      s.fleet={boat,net,trips};
    }
    Object.assign(s.seeds,numbers(previous?firstCrops:crops,raw.seeds));
    Object.assign(s.bag,numbers(old?[...firstCrops,'egg']:items,raw.bag));
    if(previous)s.granary.henMeal=s.fed?'grain':'';
    else{
      const box=raw.granary;
      Object.assign(s.granary,numbers(['stock','found'],box));
      for(const who of ['hen','pig']){
        const key=who+'Meal';
        s.granary[who]=arr(box[who],id=>foods[who].includes(id),troughSize);
        requireValid(box[key]===''||foods[who].includes(box[key]));
        s.granary[key]=box[key];
      }
      requireValid(!!box.henMeal===s.fed);
      requireValid(s.pig||raw.v>=5&&s.sty||!box.pigMeal&&!box.pig.length&&!box.found);
    }
    s.yardPlots=raw.v<4?6:raw.yardPlots;
    requireValid(integer(s.yardPlots)&&s.yardPlots>=3&&s.yardPlots<=6);
    requireValid(Array.isArray(raw.plots)&&raw.plots.length===(old?6:10));
    for(const [i,p] of raw.plots.entries()){
      if(p===null){s.plots[i]=null;continue}
      requireValid(p&&(previous?firstCrops:crops).includes(p.id)&&Number.isFinite(p.age)&&p.age>=0&&typeof p.watered==='boolean'&&(i<s.yardPlots||i>=6&&i<6+s.cleared));
      // 按原来的成熟比例迁移。已经能收的菜不能倒退回幼苗。
      const maturity=data[p.id].time;
      s.plots[i]={id:p.id,age:Math.min(maturity,raw.v<4?p.age/oldTime[p.id]*maturity:p.age),watered:p.watered};
    }
    if(old){
      s.place='yard';s.visited=['yard'];s.flags.push('v1');
      window.Works?.start(s);window.Ledger?.start(s);
      return s;
    }
    requireValid(places.includes(raw.place)&&[.05,.5,1,2].includes(raw.pace));
    if(raw.v<4)requireValid(![raw.place,...(Array.isArray(raw.visited)?raw.visited:[])].some(k=>k==='kingdom'||k==='throne'));
    s.place=raw.place;s.pace=.05;s.flow=true;
    requireValid(Number.isSafeInteger(raw.stamp)&&raw.stamp>=0);s.stamp=raw.v<4&&!raw.flow?0:raw.stamp;
    s.visited=arr(raw.visited,k=>places.includes(k),places.length);
    requireValid(new Set(s.visited).size===s.visited.length);
    if(s.place==='lake')addOnce(s.visited,s.place);
    s.chicks=arr(raw.chicks,n=>[1,2,3].includes(n),5-s.hens);
    Object.assign(s.fishBest,numbers(raw.v<4?fish.filter(k=>!newFish.includes(k)):fish,raw.fishBest,1000));
    if(raw.v>=5){
      const spots=['dock','bridge','pool'];
      s.piers=numbers(spots,raw.piers,4);
      s.rodDay=numbers(spots,raw.rodDay,16);
      for(const k of spots)requireValid(s.piers[k]>=1&&s.rodDay[k]<=[5,8,12,16][s.piers[k]-1]);
    }
    Object.assign(s.kept,numbers(items,raw.kept));
    requireValid(ids.every(id=>s.kept[id]<=s.bag[id]));
    requireValid(['worm','corn','fly','lure'].includes(raw.bait));s.bait=raw.bait;
    s.fishingBook=arr(raw.fishingBook,r=>r&&fish.includes(r.id)&&integer(r.day)&&r.day>=1&&r.day<=s.day&&integer(r.cm)&&r.cm>0&&r.cm<=s.fishBest[r.id]&&
      ['dock','pool','bridge'].includes(r.spot)&&typeof r.kept==='boolean'&&integer(r.g)&&r.g>0,16)
      .map(({id,day,cm,spot,kept,g})=>({id,day,cm,spot,kept,g}));
    // 1.3 旧记录按抛竿次数计。迁入时只从当天保留的渔获中恢复额度。
    if(raw.v===4)for(const f of s.fishingBook)if(f.kept&&f.day===s.day)
      s.rodDay[f.spot]=Math.min(5,s.rodDay[f.spot]+1);
    if(raw.v>=3||raw.keepsakes!==undefined){
      s.keepsakes=arr(raw.keepsakes,(day,i)=>integer(day)&&(!day||day<=s.day&&historicSeason(day,i)),4);
      requireValid(s.keepsakes.length===4);
    }
    s.bonds=numbers(friends,raw.bonds);
    s.visits=numbers(friends,raw.visits);s.shared=numbers(friends,raw.shared);
    requireValid(raw.guest===''||friends.includes(raw.guest));s.guest=raw.guest;
    for(const k of ['finds','album','recipes','chatted','favors','lettersRead','flags','buildings','menu','yesterday','delights','dayJoy'])s[k]=arr(raw[k],mark,160);
    requireValid(s.fishToday<=s.fishCount&&s.released<=s.fishCount&&s.fishingBook.length<=s.fishCount&&s.fishCount+s.escapes<=s.casts);
    requireValid(s.outing<=s.day+1&&s.festivalDay<=s.day&&friends.every(k=>s.visits[k]<=s.day+1));
    requireValid(!s.pig||s.sty);
    for(const k of ['chatted','favors'])requireValid(s[k].every(id=>friends.includes(id)));
    for(const k of ['finds','album','recipes','chatted','favors','lettersRead','flags','buildings','delights','dayJoy'])
      requireValid(s[k].length===new Set(s[k]).size);
    if(window.Hearth)requireValid(s.buildings.every(id=>window.Hearth.ids.includes(id)));
    requireValid(s.menu.length<=8&&s.yesterday.length<=8);
    if(window.Life){
      for(const list of [s.recipes,s.menu,s.yesterday])requireValid(list.every(id=>window.Life.dishIds.includes(id)));
      requireValid(!raw.favoriteDish||window.Life.dishIds.includes(raw.favoriteDish));
    }
    requireValid(raw.favoriteDish===''||mark(raw.favoriteDish));
    s.favoriteDish=raw.favoriteDish;
    s.diary=arr(raw.diary,r=>r&&integer(r.day)&&r.day>=1&&r.day<=s.day&&Number.isFinite(r.minute)&&r.minute>=0&&r.minute<1440&&
      places.includes(r.place)&&typeof r.text==='string'&&r.text.length<=160,48)
      .map(({day,minute,place,text})=>({day,minute,place,text}));
    if(raw.v>=3){
      requireValid(raw.garden&&raw.pasture);
      if(window.Garden){
        s.garden=window.Garden.validate(raw.garden,s.day);
        requireValid(!window.Garden.party(s)||s.place==='garden'&&!s.guest&&s.festivalDay!==s.day);
        for(const id of window.Garden.ids){
          const pages=window.Garden.milestones(s,id).slice(0,s.garden.pages[id]);
          requireValid(pages.every(choice=>choice.some(goal=>goal.done)));
        }
      }
      else requireValid(!Object.keys(raw.garden).length);
      if(window.Pasture)s.pasture=window.Pasture.validate(raw.pasture,s.day);
      else requireValid(!Object.keys(raw.pasture).length);
    }
    if(raw.v>=4){
      requireValid(raw.lake&&raw.stars&&raw.ranch&&raw.terrace&&raw.workshop&&raw.wheat);
      if(window.Stargaze)s.stars=window.Stargaze.restore(raw.stars);
      if(window.Lake){
        s.lake=window.Lake.restore(raw.lake,s.day);
        requireValid(window.Lake.consistent(s));
      }
      if(window.Ranch){
        s.ranch=window.Ranch.validate(raw.ranch,s.day);
        requireValid(s.ranch.host!==s.day||s.place==='ranch'&&!s.guest&&s.festivalDay!==s.day);
      }
      if(window.Terrace)s.terrace=window.Terrace.validate(raw.terrace,s.day,s.minute);
      if(window.Wheat)s.wheat=window.Wheat.validate(raw.wheat,s);
      if(window.Workshop)s.workshop=window.Workshop.validate(raw.workshop,s);
      if(window.Tiers)s.tiers=window.Tiers.validate(raw.tiers,s);
      if(window.Rush)s.rush=window.Rush.validate(raw.rush);
      if(window.Charter)s.charter=window.Charter.validate(raw.charter,s);
      if(window.Haul)s.haul=window.Haul.validate(raw.haul,s);
      if(raw.v>=6&&window.Rare)s.rare=window.Rare.restore(raw.rare,s.day);
      if(window.Warehouse)requireValid(raw.warehouse);
      if(window.Warehouse){
        const box=raw.warehouse;
        requireValid(box.stock&&box.carry);
        const missing=zero(raw.v===4?[...seafood,'duckEgg']:seafood);
        if(raw.v>=7)requireValid(box.fresh);
        s.warehouse=window.Warehouse.validate(raw.v<7?{...box,stock:{...box.stock,...missing},carry:{...box.carry,...missing}}:box,s);
      }
      if(raw.v>=5){
        if(window.Works)s.works=window.Works.validate(raw.works,s,raw.v);
        if(window.Gear)s.gear=window.Gear.validate(raw.gear,s);
        if(window.Ledger)s.ledger=window.Ledger.validate(raw.ledger,s);
      }
      if(raw.v>=6){
        requireValid(raw.rare&&raw.coast&&raw.tide&&raw.sailing&&raw.hunting);
        if(window.Coast)s.coast=window.Coast.restore(raw.coast,s.day);
        if(window.Tide)s.tide=window.Tide.restore(raw.tide);
        if(window.Sailing)s.sailing=window.Sailing.restore(raw.sailing);
        if(window.Hunting)s.hunting=window.Hunting.restore(raw.hunting,s.day);
        if(window.Rare)for(const k of Rare.ids)requireValid(!s.rare[k].since||Rare.ready(s,k));
      }
      if(window.Hopes)s.hopes=window.Hopes.validate(raw.hopes,s);
      if(window.Caravan)s.caravan=window.Caravan.validate(raw.caravan,s);
      if(window.Puzzle)s.puzzle=window.Puzzle.validate(raw.puzzle,s);
      if(window.Crown)s.crown=window.Crown.validate(raw.crown,s);
      if(window.Requests)s.requests=window.Requests.validate(raw.requests,s);
      if(window.Trail)s.trail=window.Trail.validate(raw.trail,s);
      if(window.Yearbook)s.yearbook=window.Yearbook.validate(raw.yearbook,s);
    }
    if(raw.v<5){
      window.Works?.start(s);window.Ledger?.start(s);
      if(s.ranch?.pens){
        if(s.sty&&!s.ranch.pens.pig)s.ranch.pens.pig=1;
        if(s.ranch.pens.pig)s.sty=true;
      }
    }
    if(raw.v<4&&window.Haul&&s.place==='village')window.Haul.depart(s,'',s.place);
    return s;
  }
  function note(s,text){
    if(!text||s.diary[0]?.text===text&&s.diary[0].day===s.day)return;
    s.diary.unshift({day:s.day,minute:s.minute,place:s.place,text});
    if(s.diary.length>48)s.diary.length=48;
  }
  const addOnce=(arr,id)=>{if(arr.includes(id))return false;arr.push(id);return true};
  function record(s,id,text){
    if(addOnce(s.album,id)){note(s,text);return true}
    return false;
  }
  function travel(s,place,x,y){
    if(!places.includes(place))return false;
    if((place==='kingdom'||place==='throne')&&!window.Crown?.found(s))return false;
    if(s.place==='throne'&&place!=='throne'&&s.crown.feast)s.crown.feast=0;
    if(s.place==='garden'&&place!=='garden'&&s.garden.host)s.garden.host=0;
    if(s.place==='lake'&&place!=='lake'&&s.lake.host)s.lake.host=0;
    if(s.place==='ranch'&&place!=='ranch'&&s.ranch.host)s.ranch.host=0;
    const from=s.place;
    s.place=place;s.x=x;s.y=y;window.Haul?.depart(s,from,place);
    addOnce(s.visited,place);
    return true;
  }
  function grow(s,seconds){
    for(const p of s.plots)if(p&&!ripe(p)){
      if(s.weather==='rain')p.watered=true;
      p.age=Math.min(data[p.id].time,p.age+seconds*(p.watered?2.2:1));
    }
  }
  function rollDay(s,n=1){
    // 雏鸡在第三个清晨长大，次日开始下蛋。关掉页面很久也无需逐日循环。
    morningMeals(s,n);
    const rareHarvests=window.Rare?.morning(s,n);
    s.eggs+=s.hens*n;
    for(const days of s.chicks)if(days<=n){
      s.hens++;s.eggs+=n-days;
    }
    s.eggs=Math.min(s.eggs,100000000);
    s.chicks=s.chicks.map(d=>d-n).filter(d=>d>0);
    window.Ledger?.turnDay(s,n,rareHarvests);
    s.day+=n;s.weather=forecast(s.day);window.Haul?.morning(s);
    s.yesterday=n===1?s.menu.slice(-8):[];s.menu=[];
    s.mood=Math.round(60+(s.mood-60)*.56**n);
    s.guest='';s.hiddenGift=false;s.seedParcel=false;s.pickedHoney=false;s.dayJoy=[];
    s.rodDay={dock:0,bridge:0,pool:0};
    s.fleet.trips=0;
    s.dug=false;s.fishToday=0;s.dogFound=false;
    if(s.pig)s.pig=Math.min(4,s.pig+n);
    for(const k of ['finds','chatted','favors'])s[k]=[];
  }
  function newDay(s){
    advance(s,1440-s.minute+390);
  }
  function advance(s,minutes){
    if(!(minutes>0)||!Number.isFinite(minutes))return 0;
    const total=s.minute+minutes,count=Math.floor(total/1440);
    s.minute=total%1440;
    if(count){
      // 午夜前播的菜只长实际经过的几分钟。跨过整天时普通作物都已成熟。
      grow(s,minutes-s.minute);
      rollDay(s,count);
      grow(s,s.minute);
    }
    else grow(s,minutes);
    window.Friends?.closeAtDawn(s,minutes);
    return count;
  }
  // 一个谷中日固定为现实八小时。移动、动画和小游戏使用各自的帧时间。
  const minuteMs=20000,dayMs=minuteMs*1440;
  function tick(s,dt){return advance(s,dt*1000/minuteMs)}
  const until=(s,m)=>(m-s.minute+1440)%1440;
  function localWindow(s,key,now=Date.now(),round=0){
    const [start,end]=visitingHours[key],open=inHours(s,key),active=open&&!round;
    // 正赶上的那一场也算在内。从开场时间推后两轮，避免玩家自己跨午夜换算。
    const wait=active?0:round*1440+(open?-((s.minute-start+1440)%1440):until(s,start));
    const finish=active?until(s,end):wait+(end-start+1440)%1440;
    const today=new Date(now).toDateString();
    const time=minutes=>{
      const date=new Date(Math.round((now+minutes*minuteMs)/60000)*60000);
      return {day:date.toDateString(),clock:hour(date.getHours()*60+date.getMinutes())};
    };
    const a=time(wait),b=time(finish);
    if(active&&finish*minuteMs<60000)return '现在，剩下不到 1 分钟';
    const from=active?'现在':(a.day===today?'今天 ':'明天 ')+a.clock;
    return from+' 至 '+(b.day===(active?today:a.day)?'':'明天 ')+b.clock;
  }
  function realTime(minutes){
    const seconds=Math.max(0,Math.ceil(minutes*minuteMs/1000));
    if(seconds<60)return seconds+' 秒';
    const n=Math.ceil(seconds/60),d=Math.floor(n/1440),h=Math.floor(n%1440/60),m=n%60;
    return '约 '+[d?d+' 天':'',h?h+' 小时':'',m?m+' 分':''].filter(Boolean).join(' ');
  }
  // 菜单、后台和关闭再打开都使用同一时间差。系统钟回拨时不重复补算。
  function away(s,now=Date.now()){
    window.Crown?.clock(s,now);
    const elapsed=s.stamp?Math.max(0,Math.min(525600,(now-s.stamp)/minuteMs)):0;
    s.stamp=Math.max(now,s.stamp);
    const days=advance(s,elapsed);
    window.Works?.migrated(s);
    return {elapsed,days};
  }
  function plant(s,i,id){
    if(!Number.isInteger(i)||i<0||i>=s.yardPlots&&i<6||i>=6+s.cleared||!crops.includes(id)||s.seeds[id]<1||s.plots[i]!==null)return false;
    s.plots[i]=fresh(id);s.seeds[id]--;s.seen=1;
    if(s.weather==='rain')s.plots[i].watered=true;
    record(s,'plant','把第一粒种子埋进了土里。');
    return true;
  }
  function tend(s,i){
    const p=s.plots[i];
    if(!p||!Number.isInteger(i))return;
    if(ripe(p)){
      const {bonus,n,fits}=harvestPlan(s,i),pack={[p.id]:n};
      if(!fits)return 'full';
      s.bag[p.id]+=n;s.full-=bonus;s.harvests++;s.plots[i]=null;
      window.Warehouse?.received(s,pack);
      window.Ledger?.harvest(s,pack);
      record(s,'firstHarvest','收下了第一篮'+data[p.id].name+'。');
      return 'harvest';
    }
    if(!p.watered){p.watered=true;return 'water'}
    return 'growing';
  }
  function buy(s,id,count=1){
    if(id!=='grain'&&!crops.includes(id)&&!supplies.includes(id))return false;
    const cost=priceIn(s,id)*count;
    if(!integer(count)||!count||s.coins<cost)return false;
    if(id==='grain'){
      if(!integer(s.granary.stock+count))return false;
      s.coins-=cost;s.granary.stock+=count;return true;
    }
    if(id==='wood'&&window.Ledger&&s.place==='village'&&[1,5,10].includes(count))return window.Ledger.buy(s,id,count);
    const box=crops.includes(id)?s.seeds:s.bag;
    if(!integer(box[id]+count))return false;
    s.coins-=cost;box[id]+=count;
    if(id==='wood'&&window.Ledger)window.Ledger.observe(s).imports+=cost;
    if(crops.includes(id))s.seedParcel=true;
    return true;
  }
  // 各摊位先核对库存。整单只结算一次，加成、金币上限和成交笔数在扣货前一起核实。
  function settleSale(s,base,goods,remove){
    if(!integer(base)||!base)return 0;
    const v=window.Haul?.proceeds(s,base)??base;
    if(!integer(s.coins+v)||!integer(s.sold+v)||window.Haul&&!window.Haul.sold(s,base))return 0;
    window.Ledger?.observe(s);
    remove();s.coins+=v;s.sold+=v;
    // 每种货分别记数量，整笔收入只在第一行记一次。
    Object.entries(goods).forEach(([k,n],i)=>window.Ledger?.sale(s,k,n,i?0:v));
    return v;
  }
  function sellPack(s,pack){
    const rows=Object.entries(pack);
    if(!rows.length||rows.some(([k,n])=>!ids.includes(k)||!integer(n)||!n||n>available(s,k)))return 0;
    const base=rows.reduce((total,[k,n])=>total+price(s,k)*n,0);
    const v=settleSale(s,base,pack,()=>{
      for(const [k,n] of rows){
        window.Warehouse?.consume(s,k,n);s.bag[k]-=n;
      }
      window.Haul?.reconcile(s);
    });
    if(v)record(s,'trade','把家里的收成带去卖，换回了 '+v+' 枚金币。');
    return v;
  }
  function sell(s,id,count){
    if(id==='all')return count===undefined?sellPack(s,Object.fromEntries(ids.filter(k=>available(s,k)).map(k=>[k,available(s,k)]))):0;
    return ids.includes(id)?sellPack(s,{[id]:count===undefined?available(s,id):count}):0;
  }
  function collect(s){
    const family=window.Ranch&&s.place==='ranch'?window.Ranch.collectAll(s,'hen'):null;
    const n=Math.min(100000000-s.bag.egg,s.eggs,window.Warehouse?.free(s)??Infinity);
    s.bag.egg+=n;s.eggs-=n;
    if(n){window.Warehouse?.received(s,{egg:n});window.Ledger?.harvest(s,{egg:n})}
    return n+(family?.egg||0);
  }
  const hasPig=s=>!!s.pig||!!window.Ranch?.hasPig(s);
  const laying=(s,days=0)=>s.hens+s.chicks.filter(left=>left<=days).length+
    (window.Ranch?.herd(s,'hen').filter(a=>s.day+days-a.born+a.bonus>=window.Ranch.animals.hen.days).length||0);
  const foodCount=(s,id)=>id==='grain'?s.granary.stock:ids.includes(id)?available(s,id):0;
  const accepts=(s,who,id)=> (who==='hen'||who==='pig'&&hasPig(s))&&foods[who].includes(id);
  // 喂食只用粮袋和可带走的收成。留给厨房的菜、钱和种子都不能动。
  function takeFood(s,who,id){
    if(!accepts(s,who,id)||!foodCount(s,id))return false;
    if(id==='grain'){window.Warehouse?.consume(s,'grain',1);s.granary.stock--}
    else take(s,id);
    return true;
  }
  function rewardMeal(s,who,id,hens){
    if(who==='hen')s.eggs=Math.min(100000000,s.eggs+hens+Number(id==='maize'));
    else s.granary.found=Math.min(100000000,s.granary.found+(id==='carrot'?2:1));
  }
  function feed(s,who='hen',id='grain'){
    const key=who+'Meal';
    if(s.granary[key]||!takeFood(s,who,id))return false;
    s.granary[key]=id;
    if(who==='hen')s.fed=true;
    rewardMeal(s,who,id,laying(s));
    if(id!=='grain')record(s,'handFed','把自己种的'+data[id].name+'分给了'+(who==='hen'?'鸡群。':'小猪。'));
    return true;
  }
  function setAside(s,who,id){
    if(!accepts(s,who,id)||s.granary[who].length>=troughSize||!takeFood(s,who,id))return false;
    s.granary[who].push(id);return true;
  }
  function takeBack(s,who){
    if(who!=='hen'&&who!=='pig')return false;
    const id=s.granary[who].pop();
    if(!id)return false;
    if(id==='grain')s.granary.stock++;
    else s.bag[id]++;
    return id;
  }
  function morningMeals(s,days){
    // 只消耗玩家提前放进食槽的几份。逐顿计算当时已长大的母鸡数，离线跨日结果相同。
    const box=s.granary;
    for(const who of ['hen','pig']){
      if(who==='pig'&&!hasPig(s)){box.pigMeal='';continue}
      const eaten=box[who].splice(0,days);
      box[who+'Meal']=eaten[days-1]||'';
      eaten.forEach((id,i)=>rewardMeal(s,who,id,laying(s,i+1)));
    }
    s.fed=!!box.henMeal;
  }
  function adopt(s,baby){
    const cost=baby?14:28;
    if(s.coins<cost||s.hens+s.chicks.length>=5)return false;
    s.coins-=cost;if(baby)s.chicks.push(3);else s.hens++;
    if(baby)record(s,'chick','一只毛茸茸的小鸡跟着母鸡回家了。');
    return true;
  }
  // 先翻小院或先去屋后都可以。熟练度累计计算，不扣掉已经收过的菜。
  const land={
    yard:[[1,0,0],[4,12,2],[9,35,3]],
    meadow:[[1,0,0],[8,35,3],[18,78,5],[36,145,9]]
  };
  function fieldCost(s,place=s.place){
    const spec=place==='yard'?land.yard[s.yardPlots-3]:place==='meadow'?land.meadow[s.cleared]:null;
    if(!spec)return null;
    const [harvests,coins,wood]=spec;
    return {harvests,coins,wood};
  }
  function canClear(s,place=s.place){
    const need=fieldCost(s,place);
    return !!need&&s.harvests>=need.harvests&&s.coins>=need.coins&&available(s,'wood')>=need.wood;
  }
  function clearField(s,place=s.place){
    if(s.place!==place||!canClear(s,place))return false;
    const {coins,wood}=fieldCost(s,place);
    if(wood&&!take(s,'wood',wood))return false;
    s.coins-=coins;
    if(place==='yard')s.yardPlots++;else s.cleared++;
    record(s,'field','第一次亲手翻好了一畦新地。');
    note(s,(place==='yard'?'院里':'屋后')+'又开了一畦地。现在有 '+(s.yardPlots+s.cleared)+' 畦了。');
    return true;
  }
  function build(s){
    if(s.sty||s.coins<25||available(s,'wood')<3)return false;
    s.coins-=25;take(s,'wood',3);s.sty=true;
    if(s.ranch.pens)s.ranch.pens.pig=Math.max(s.ranch.pens.pig,1);
    record(s,'sty','在牧场搭起了一个小猪窝。');return true;
  }
  function bringPig(s){
    if(!s.sty||s.pig||s.coins<22)return false;
    s.coins-=22;s.pig=1;
    record(s,'pig','给小猪铺好了干草。它把耳朵贴在草堆上，听见了什么呢？');return true;
  }
  function dig(s){
    const herd=window.Ranch&&s.place==='ranch'?window.Ranch.herd(s,'pig'):[];
    let left=window.Warehouse?.free(s)??Infinity;
    if(!left)return false;
    const base=!!s.pig&&!s.dug;
    if(base)left--;
    const extra=Math.min(s.granary.found,left),ripe=[];
    left-=extra;
    let mushrooms=extra+Number(base&&s.pig===1),truffles=Number(base&&s.pig>1);
    for(const a of herd){
      const n=window.Ranch.available(s,a);
      if(!n||n>left)continue;
      left-=n;ripe.push(a);
      const lucky=s.day-a.born>=7&&chance(s.day,a.id+177)<.25;
      mushrooms+=n-Number(lucky);truffles+=Number(lucky);
    }
    if(!(mushrooms+truffles)||!integer(s.bag.truffle+truffles)||!integer(s.bag.mushroom+mushrooms))return false;
    for(const a of ripe)window.Ranch.picked(s,a);
    s.bag.truffle+=truffles;s.bag.mushroom+=mushrooms;
    window.Warehouse?.received(s,{mushroom:mushrooms,truffle:truffles});
    window.Ledger?.harvest(s,{mushroom:mushrooms,truffle:truffles});
    if(base)s.dug=true;
    s.granary.found-=extra;
    const k=truffles?'truffle':'mushroom';
    record(s,'dig','小猪用鼻尖拱开松土，下面藏着一颗'+data[k].name+'。');
    return k;
  }
  window.Farm={key,coastKey,millKey,lakeKey,gardenKey,laying,hasPig,previousKey,legacyKey,places,data,ids,crops,cropYield,fish,seafood,supplies,friends,friend,neighbor,addOnce,note,record,
    minuteMs,dayMs,realTime,until,inHours,localWindow,season,historicSeason,yearLength,seasonLength,dayOfSeason,seasonName,skyFor,skyName,snow,dawn,dusk,forecast,trading,isFair,marketSpecial,chance,
    create,validate,cleanName,ripe,harvestPlan,stage,hour,clock,night,roosting,tick,advance,newDay,away,travel,plant,buy,tend,sell,sellPack,settleSale,quote,price,priceIn,value,available,take,reserve,
    foods,troughSize,foodCount,feed,setAside,takeBack,collect,adopt,fieldCost,canClear,clearField,build,bringPig,dig};
})();
