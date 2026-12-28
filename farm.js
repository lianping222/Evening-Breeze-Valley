// 《晚风谷》山谷时钟、农事与存档。不依赖浏览器的画面、音效和本地时区。
(() => {
  'use strict';

  const key='evening-breeze.valley.save.3',previousKey='evening-breeze.valley.save.2',legacyKey='evening-breeze.valley.save.1';
  const places=['yard','cottage','brook','village','wood','meadow','garden'];
  const firstCrops=['tomato','carrot','cabbage','strawberry'];
  const crops=[...firstCrops,'maize'];
  const foods={hen:['maize','grain'],pig:['carrot','maize','grain']};
  const troughSize=3;
  const fish=['carp','trout','perch','sunfish','pike','common','catfish','minnow','crayfish','moonfish'];
  const supplies=['milk','flour','pork','wood','honey'];
  const data={
    tomato:     {name:'番茄',price:4,sale:5,time:72},
    carrot:     {name:'胡萝卜',price:2,sale:3,time:42},
    cabbage:    {name:'卷心菜',price:5,sale:7,time:100},
    strawberry: {name:'草莓',price:8,sale:11,time:135},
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
    wood:       {name:'木料',price:6,sale:3},
    honey:      {name:'蜂蜜',price:6,sale:3},
    apple:      {name:'苹果',sale:5},
    daisies:    {name:'雏菊',sale:3},
    shell:      {name:'珍珠贝',sale:6},
    maize:      {name:'甜玉米',price:3,sale:4,time:84}
  };
  const ids=Object.keys(data);
  const friends=['vera','otto','neighbor','angler'];
  const guestNames={vera:'薇拉',otto:'奥托',angler:'老乔'};
  const seasonNames=['夏','秋','冬','春'];
  const seasonLength=12;
  const dayOfSeason=day=>(day-1)%seasonLength+1;
  const season=day=>Math.floor((day-1)/seasonLength)%4;
  const seasonName=day=>['初','仲','暮'][Math.floor((dayOfSeason(day)-1)/4)]+seasonNames[season(day)];
  const fresh=(id,age=0)=>({id,age,watered:false});
  const zero=list=>Object.fromEntries(list.map(k=>[k,0]));
  const ripe=p=>!!p&&p.age>=data[p.id].time;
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
  const dusk=s=>s.minute>=990&&s.minute<1215;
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
  const value=s=>ids.reduce((n,id)=>n+available(s,id)*price(s,id),0);
  function reserve(s,id,n){
    if(!ids.includes(id)||!integer(n)||n>s.bag[id])return false;
    s.kept[id]=n;return true;
  }
  function take(s,id,n=1){
    if(!ids.includes(id)||!integer(n)||s.bag[id]<n)return false;
    s.bag[id]-=n;s.kept[id]=Math.min(s.kept[id],s.bag[id]);return true;
  }
  const cleanName=(str,def)=>Array.from(String(str||'').replace(/[<>\u0000-\u001f\u007f-\u009f]/g,'').trim()).slice(0,10).join('')||def;
  const neighbor=s=>s.role==='boy'?'露西':'艾文';
  const friend=(s,id)=>id==='neighbor'?neighbor(s):guestNames[id];
  function create(role,name,dog){
    return {
      v:3,role,name:cleanName(name,'小禾'),dog:cleanName(dog,'六一'),
      garden:window.Garden?.create()||{},pasture:window.Pasture?.create()||{},
      day:1,minute:390,weather:'sun',pace:1,flow:true,stamp:0,
      coins:20,seeds:{tomato:3,carrot:3,cabbage:2,strawberry:1,maize:2},bag:zero(ids),
      granary:{stock:2,hen:[],pig:[],henMeal:'',pigMeal:'',found:0},
      plots:[fresh('tomato',72),null,fresh('carrot',22),null,fresh('cabbage',18),null,null,null,null,null],
      eggs:3,hens:2,chicks:[],fed:false,pet:0,seen:0,harvests:0,sold:0,decor:0,
      place:'cottage',x:868,y:672,visited:['cottage'],
      // 田垄、畜舍和林中拾物。
      cleared:0,sty:false,pig:0,dug:false,finds:[],fishCount:0,fishToday:0,fishBest:zero(fish),
      casts:0,escapes:0,released:0,fishingBook:[],kept:zero(ids),bait:'worm',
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
    requireValid(raw&&[1,2,3].includes(raw.v)&&['boy','girl'].includes(raw.role));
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
    const items=previous?ids.filter(k=>k!=='maize'):ids;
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
      requireValid(s.pig||!box.pigMeal&&!box.pig.length&&!box.found);
    }
    requireValid(Array.isArray(raw.plots)&&raw.plots.length===(old?6:10));
    for(const [i,p] of raw.plots.entries()){
      if(p===null){s.plots[i]=null;continue}
      requireValid(p&&(previous?firstCrops:crops).includes(p.id)&&Number.isFinite(p.age)&&p.age>=0&&typeof p.watered==='boolean'&&i<6+s.cleared);
      s.plots[i]={id:p.id,age:Math.min(p.age,data[p.id].time),watered:p.watered};
    }
    if(old){
      s.place='yard';s.visited=['yard'];s.flags.push('v1');
      return s;
    }
    requireValid(places.includes(raw.place)&&[.5,1,2].includes(raw.pace));
    s.place=raw.place;s.pace=raw.pace;
    requireValid(Number.isSafeInteger(raw.stamp)&&raw.stamp>=0);s.stamp=raw.stamp;
    s.visited=arr(raw.visited,k=>places.includes(k),places.length);
    requireValid(new Set(s.visited).size===s.visited.length);
    s.chicks=arr(raw.chicks,n=>[1,2,3].includes(n),5-s.hens);
    s.fishBest=numbers(fish,raw.fishBest,1000);
    Object.assign(s.kept,numbers(items,raw.kept));
    requireValid(ids.every(id=>s.kept[id]<=s.bag[id]));
    requireValid(['worm','corn','fly','lure'].includes(raw.bait));s.bait=raw.bait;
    s.fishingBook=arr(raw.fishingBook,r=>r&&fish.includes(r.id)&&integer(r.day)&&r.day>=1&&r.day<=s.day&&integer(r.cm)&&r.cm>0&&r.cm<=s.fishBest[r.id]&&
      ['dock','pool','bridge'].includes(r.spot)&&typeof r.kept==='boolean'&&integer(r.g)&&r.g>0,16)
      .map(({id,day,cm,spot,kept,g})=>({id,day,cm,spot,kept,g}));
    if(raw.v===3||raw.keepsakes!==undefined){
      s.keepsakes=arr(raw.keepsakes,(day,i)=>integer(day)&&(!day||day<=s.day&&season(day)===i),4);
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
    if(raw.v===3){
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
    if(s.place==='garden'&&place!=='garden'&&s.garden.host)s.garden.host=0;
    s.place=place;s.x=x;s.y=y;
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
    s.eggs+=s.hens*n;
    for(const days of s.chicks)if(days<=n){
      s.hens++;s.eggs+=n-days;
    }
    s.chicks=s.chicks.map(d=>d-n).filter(d=>d>0);
    s.day+=n;s.weather=forecast(s.day);
    s.yesterday=n===1?s.menu.slice(-8):[];s.menu=[];
    s.mood=Math.round(60+(s.mood-60)*.56**n);
    s.guest='';s.hiddenGift=false;s.seedParcel=false;s.pickedHoney=false;s.dayJoy=[];
    s.dug=false;s.fishToday=0;s.dogFound=false;
    if(s.pig)s.pig=Math.min(4,s.pig+n);
    for(const k of ['finds','chatted','favors'])s[k]=[];
    for(const p of s.plots)if(p)p.age=data[p.id].time;
  }
  function newDay(s){
    rollDay(s);s.minute=390;
  }
  function advance(s,minutes){
    if(!(minutes>0)||!Number.isFinite(minutes))return 0;
    const total=s.minute+minutes,count=Math.floor(total/1440);
    s.minute=total%1440;
    if(count)rollDay(s,count);
    else grow(s,minutes);
    return count;
  }
  function tick(s,dt){return advance(s,dt*s.pace)}
  // 游玩中默认 1 秒过 1 分钟。离开后按现实钟表走，不会几小时就跳过一个季节。
  function away(s,now=Date.now()){
    const elapsed=s.stamp&&s.flow?Math.max(0,Math.min(525600,(now-s.stamp)/60000)):0;
    s.stamp=now;
    const days=advance(s,elapsed);
    return {elapsed,days};
  }
  function plant(s,i,id){
    if(!Number.isInteger(i)||i<0||i>=6+s.cleared||!crops.includes(id)||s.seeds[id]<1||s.plots[i]!==null)return false;
    s.plots[i]=fresh(id);s.seeds[id]--;s.seen=1;
    if(s.weather==='rain')s.plots[i].watered=true;
    record(s,'plant','把第一粒种子埋进了土里。');
    return true;
  }
  function tend(s,i){
    const p=s.plots[i];
    if(!p||!Number.isInteger(i))return;
    if(ripe(p)){
      const bonus=s.full>0?1:0;
      s.bag[p.id]+=2+bonus;s.full-=bonus;s.harvests++;s.plots[i]=null;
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
    s.coins-=cost;(crops.includes(id)?s.seeds:s.bag)[id]+=count;
    if(crops.includes(id))s.seedParcel=true;
    return true;
  }
  function sell(s,id,count){
    const list=id==='all'?ids:ids.includes(id)?[id]:[];
    if(count!==undefined&&(!integer(count)||count===0||count>available(s,id)||id==='all'))return 0;
    let v=0;
    for(const k of list){
      const n=count??available(s,k);
      v+=price(s,k)*n;s.bag[k]-=n;
    }
    s.coins+=v;s.sold+=v;
    if(v)record(s,'trade','把家里的收成带去卖，换回了 '+v+' 枚金币。');
    return v;
  }
  function collect(s){const n=s.eggs;s.bag.egg+=n;s.eggs=0;return n}
  const foodCount=(s,id)=>id==='grain'?s.granary.stock:ids.includes(id)?available(s,id):0;
  const accepts=(s,who,id)=> (who==='hen'||who==='pig'&&s.pig>0)&&foods[who].includes(id);
  // 喂食只用粮袋和可带走的收成。留给厨房的菜、钱和种子都不能动。
  function takeFood(s,who,id){
    if(!accepts(s,who,id)||!foodCount(s,id))return false;
    if(id==='grain')s.granary.stock--;
    else take(s,id);
    return true;
  }
  function rewardMeal(s,who,id,hens){
    if(who==='hen')s.eggs+=hens+Number(id==='maize');
    else s.granary.found+=id==='carrot'?2:1;
  }
  function feed(s,who='hen',id='grain'){
    const key=who+'Meal';
    if(s.granary[key]||!takeFood(s,who,id))return false;
    s.granary[key]=id;
    if(who==='hen')s.fed=true;
    rewardMeal(s,who,id,s.hens);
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
      const eaten=box[who].splice(0,days);
      box[who+'Meal']=eaten[days-1]||'';
      eaten.forEach((id,i)=>rewardMeal(s,who,id,s.hens+s.chicks.filter(left=>left<=i+1).length));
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
  function clearField(s){
    if(s.cleared>=4)return false;
    // 自己慢慢翻土，不用花钱或等到指定日期。
    s.cleared++;
    record(s,'field','把屋后的荒地翻成了第一块小菜畦。');
    return true;
  }
  function build(s){
    if(s.sty||s.coins<25||available(s,'wood')<3)return false;
    s.coins-=25;take(s,'wood',3);s.sty=true;
    record(s,'sty','在屋后的草坡搭起了一个小猪窝。');return true;
  }
  function bringPig(s){
    if(!s.sty||s.pig||s.coins<22)return false;
    s.coins-=22;s.pig=1;
    record(s,'pig','给小猪铺好了干草。它把耳朵贴在草堆上，听见了什么呢？');return true;
  }
  function dig(s){
    const extra=s.granary.found;
    if(!s.pig||s.dug&&!extra)return false;
    const k=s.dug||s.pig===1?'mushroom':'truffle';
    if(!s.dug)s.bag[k]++;
    s.dug=true;s.bag.mushroom+=extra;s.granary.found=0;
    record(s,'dig','小猪用鼻尖拱开松土，下面藏着一颗'+data[k].name+'。');
    return k;
  }
  window.Farm={key,previousKey,legacyKey,places,data,ids,crops,fish,supplies,friends,friend,neighbor,addOnce,note,record,
    season,seasonLength,dayOfSeason,seasonName,skyFor,skyName,snow,dawn,dusk,forecast,trading,isFair,marketSpecial,chance,
    create,validate,cleanName,ripe,stage,hour,clock,night,roosting,tick,advance,newDay,away,travel,plant,buy,tend,sell,quote,price,priceIn,value,available,take,reserve,
    foods,troughSize,foodCount,feed,setAside,takeBack,collect,adopt,clearField,build,bringPig,dig};
})();
