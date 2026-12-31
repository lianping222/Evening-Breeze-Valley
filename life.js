// 《晚风谷》灶台、林间拾物和邻居的来往。所有日常选择都可跳过。
(() => {
  'use strict';
  const F=window.Farm;
  const dish=(name,items,steps,text)=>({name,items,steps,text});
  const dishes={
    scrambled:dish('西红柿炒鸡蛋',{tomato:1,egg:1},['打散鸡蛋','翻炒番茄','把鸡蛋倒回锅里'],'番茄的酸甜汁水都裹在蛋上。最后一口，得拿面包把盘子擦干净。'),
    braised:dish('红烧鱼',{fish:1},['擦干鱼身','把两面煎黄','淋上酱汁收浓'],'汤汁在锅边咕嘟咕嘟。推开窗，能听见远处的水车还在转。'),
    creamy:dish('奶油蘑菇汤',{mushroom:2,milk:1},['切片','煸出菌香','倒进牛奶慢煮'],'汤勺碰着碗沿。热气里是雨后松林的味道。'),
    tart:dish('草莓小挞',{strawberry:2,flour:1,egg:1},['和面','烤出酥皮','铺满鲜草莓'],'掰开酥皮，碎屑落了一桌。最红的那颗留到了最后。'),
    cordial:dish('黑莓薄荷饮',{berry:1,mint:1},['捣出果汁','加一勺清水','揉两片薄荷叶'],'杯子外面凝了一层小水珠。薄荷叶转了一圈，才慢慢停下来。'),
    stew:dish('田园蔬菜锅',{carrot:1,tomato:1,cabbage:1},['把菜切块','煸香胡萝卜','加盖慢炖'],'几畦地里的颜色都在这一锅。窗台的麻雀也探进头来看。'),
    chop:dish('苹果煎猪排',{apple:1,pork:1},['给猪排抹盐','煎至金黄','铺上熟苹果'],'苹果边上焦焦的，咬一口，里面却像温热的果酱。'),
    toast:dish('松露煎蛋吐司',{truffle:1,egg:1,flour:1},['烤香面包','煎一只鸡蛋','刨上薄薄的松露'],'留了一块最脆的面包角，蘸掉盘里最后一点蛋黄。'),
    rolls:dish('翡翠菜卷',{cabbage:1,carrot:1},['汆烫菜叶','切胡萝卜丝','卷好上锅蒸'],'翠绿的菜叶透着光，一口一个，快得没来得及数。'),
    honeyMilk:dish('蜂蜜热牛奶',{honey:1,milk:1},['温一只杯子','热好牛奶','拌进一匙蜂蜜'],'双手捧着杯子，连指尖都暖起来了。'),
    pie:dish('乡间苹果派',{apple:2,flour:1},['揉好面团','苹果切成薄片','盖上格子酥皮烤香'],'等不及它凉，先在边上切了一小角。果汁顺着酥皮流了下来。'),
    saltEgg:dish('咸鸭蛋拌饭',{duckEgg:1,maize:1},['剥开青壳','碾碎蛋黄','拌进甜玉米饭'],'一颗金黄的蛋黄渗出一点油，刚好拌匀这一碗。'),
    duckTart:dish('牧场小蛋挞',{duckEgg:1,milk:1,flour:1},['揉好酥皮','调鸭蛋奶液','烤到表面焦黄'],'切开酥皮，蛋奶还在微微颤。给窗边的人留了一半。'),
    chowder:dish('番茄鲜鱼汤',{tomato:1,fish:1,mint:1},['切番茄','放入鲜鱼','点两片薄荷叶'],'酸甜的热汤里浮着一小片绿。是从水边带回来的那片。')
  };
  const dishIds=Object.keys(dishes);
  const edible=F.fish.filter(k=>!['moonfish','sunfish','crayfish','koi','sturgeon'].includes(k));
  // 不自动消耗特别的鱼。鱼类食谱要求玩家亲自选一尾。
  function ingredients(id,fish){
    if(!dishIds.includes(id))return [];
    return Object.entries(dishes[id].items).map(([k,n])=>[k==='fish'&&edible.includes(fish)?fish:k,n]);
  }
  function canCook(s,id,fish){
    const items=ingredients(id,fish);
    return items.length>0&&items.every(([k,n])=>k==='fish'?edible.some(f=>s.bag[f]>=n):s.bag[k]>=n);
  }
  function cook(s,id,fish){
    if(!canCook(s,id,fish)||dishes[id].items.fish&&!edible.includes(fish))return false;
    for(const [k,n] of ingredients(id,fish))F.take(s,k,n);
    F.addOnce(s.recipes,id);s.meals++;
    s.full=Math.min(6,s.full+3);s.favoriteDish=id;
    F.note(s,'在窗边吃了'+dishes[id].name+'。'+(s.weather==='rain'?'外头的'+(F.snow(s)?'雪':'雨')+'还在下。':''));
    return true;
  }
  // 拾物位置以小路、果树和蘑菇丛为参照，第二天在附近长出新的。
  const beds={
    wood:[
      ['mushroom',651,522],['mushroom',1317,678],['berry',982,691],['mint',331,607],
      ['wood',1044,501],['wood',534,664],['berry',1390,460],['daisies',788,671]
    ],
    brook:[['mint',490,650],['shell',892,582],['wood',1170,730],['daisies',215,759]],
    meadow:[['apple',197,556],['apple',216,704],['daisies',953,728],['wood',1448,572]]
  };
  function finds(s,place=s.place){
    const out=[],list=beds[place]||[];
    list.forEach(([id,x,y],i)=>{
      const key=place+'-'+i;
      if(s.finds.includes(key))return;
      // 林中第 7、8 处每日不同，雨后的菌子尤其多。
      if(place==='wood'&&i>=6){
        if(s.weather==='rain'||F.season(s.day)===1)id='mushroom';
        else if(F.chance(s.day,i+130)>.57)return;
      }
      if(id==='shell'&&F.chance(s.day,25)>.44)return;
      const dx=Math.round(54*F.chance(s.day,i+31))-27;
      const dy=Math.round(21*F.chance(s.day,i+77))-10;
      out.push({id,key,x:x+dx,y:y+dy,n:id==='wood'&&i===4&&F.chance(s.day,14)>.44?2:1});
    });
    return out;
  }
  function gather(s,key){
    const a=finds(s).find(o=>o.key===key);
    if(!a||window.Warehouse&&!Warehouse.room(s,{[a.id]:a.n}))return false;
    s.bag[a.id]+=a.n;s.picked+=a.n;s.finds.push(key);
    window.Warehouse?.received(s,{[a.id]:a.n});
    F.record(s,'pick-'+a.id,({wood:'林间小路',brook:'溪桥边',meadow:'屋后草甸'})[s.place]+'，捡回了'+F.data[a.id].name+'。');
    return a;
  }
  function dogFind(s){
    if(s.dogFound||!['wood','meadow','brook'].includes(s.place))return false;
    const id=({wood:['truffle','wood','mushroom','berry'],meadow:['apple','daisies','wood'],brook:['shell','mint','wood']})[s.place];
    const k=id[Math.floor(F.chance(s.day,61)*id.length)];
    if(window.Warehouse&&!Warehouse.room(s,{[k]:1}))return false;
    s.bag[k]++;s.picked++;s.dogFound=true;s.pet++;
    window.Warehouse?.received(s,{[k]:1});
    F.note(s,s.dog+'朝我打了个响鼻。原来草里藏着'+F.data[k].name+'。');
    return k;
  }
  // 人物会换地方。摊主不在时仍可在自助篮买卖。
  function schedule(s){
    const t=s.minute, rain=s.weather==='rain';
    const a=[];
    const visit=(id,place,x,y,dir=1)=>{if(place===s.place)a.push({id,kind:id==='neighbor'?(s.role==='boy'?'girl':'boy'):id,x,y,dir})};
    if(t>=345&&t<1160)visit('vera','village',444,543,1);
    if(F.trading(s))visit('otto','village',1233,548,-1);
    else if(t>=1110&&t<1190&&!rain)visit('otto','brook',1092,631,-1);
    if(t>=300&&t<660)visit('angler','brook',336,581,-1);
    else if(t>=660&&t<965)visit('angler','village',706,502,1);
    else if(t>=965&&t<1335)visit('angler',rain?'brook':'wood',rain?1207:521,rain?615:504,-1);
    if(t>=385&&t<1240){
      if(rain||F.isFair(s)||t>=710&&t<915)visit('neighbor','village',918,621,-1);
      else if(t<710)visit('neighbor','meadow',468,550,-1);
      else if(t<1030)visit('neighbor','wood',1178,481,-1);
      else visit('neighbor','brook',807,678,1);
    }
    return a;
  }
  const voices={
    vera:[
      '烤箱刚熄火。我喜欢这会儿开着门，听路过的人说，好香啊。',
      '黑莓捣开，揉两片薄荷放进去。上次我喝得太急，鼻尖都染紫了。',
      '别把番茄都卖了。回家配一颗蛋，热乎乎的，连盘子都能擦干净。',
      '我把最小的苹果也藏进派里了。酸一点，吃到那口才有意思。'
    ],
    otto:[
      '我小时候喜欢在桥上趴着，数水里倒着走的云。一数就是一个下午。',
      '木料可以去山麓的采木场领。再带两根胡萝卜，到牧场看看怎么搭猪窝。',
      '小猪记得松树根底下的味道。等它住惯了，跟着它去找黑松露吧。',
      '今天把椅子挪到西边窗下。太阳一落山，木头就变得跟蜂蜜一样。'
    ],
    angler:[
      '小口碰饵，漂只点点头。等它没进水里、横着跑，或者一下顶高，再提竿。',
      '大鱼往外冲，别跟它较劲。手松一松，等那股力过去，再慢慢摇轮。',
      '夏天我总带把甜玉米，去桥下往远处抛。有一回，竿子差点被拽跑了。',
      '松影潭天一黑，我就不太舍得走。月亮在天上，水里有时还会多出一个。',
      '天刚亮，潭边的飞虫先醒。毛钩落在近处，虹鳟会追过来。',
      '上回捞到一只旧雨靴。左脚的。你要是见着右脚那只，可得告诉我。'
    ],
    neighbor:[
      '你家那只金毛先认得我。我才走到路口，它已经把球送过来了。',
      '我想把这条路慢慢走熟。这样等到下雪，也知道哪块石头底下有野薄荷。',
      '黄昏时溪里有种像晚霞的鱼。它游过的地方，水都是金色的。',
      '赶集那天我会在钟楼下。要是你也来，咱们就一起听钟。'
    ]
  };
  const trades={
    vera:[['egg','flour'],['apple','milk'],['berry','honey']],
    otto:[['carrot','wood'],['mushroom','wood'],['cabbage','wood']],
    angler:[['mint','shell'],['tomato','mushroom'],['apple','honey']],
    neighbor:[['daisies','apple'],['shell','berry'],['strawberry','milk']]
  };
  const talked=(s,id)=>s.chatted.includes(id);
  function chat(s,id){
    if(!F.friends.includes(id))return false;
    if(F.addOnce(s.chatted,id))s.bonds[id]++;
    const list=voices[id];
    let line=list[Math.max(0,s.bonds[id]-1)%list.length];
    if(s.bonds[id]>1&&s.weather==='rain'&&!F.snow(s)&&s.day%2===0)line=({
      vera:'我给炉子添了柴。等雨小一点再走，面包的香气会跟着你回家。',
      otto:'桥栏上全是水珠。挑一颗大的看，整座钟楼都装在里面。',
      angler:'桥底下的鲶鱼喜欢这样的天。甩一条蚯蚓，往水深的地方送。',
      neighbor:'我没带伞。能不能在这里多待一会儿，陪我听雨？'
    })[id];
    return line;
  }
  const offer=(s,id)=>F.friends.includes(id)?trades[id][(s.day-1)%3]:null;
  function exchange(s,id){
    if(!talked(s,id)||!F.friends.includes(id)||s.favors.includes(id))return false;
    const [want,gift]=offer(s,id);
    if(!F.available(s,want)||!F.take(s,want))return false;
    s.bag[gift]++;s.favors.push(id);s.giving++;s.bonds[id]++;
    F.record(s,'gift-'+id,'和'+F.friend(s,id)+'换了点东西。带回家一份'+F.data[gift].name+'。');
    return true;
  }
  const mail=[
    {id:'welcome',from:'neighbor',subject:'有空就来逛逛',show:()=>true,
      body:s=>'我把一张地图放在门边了。院子往外走是小溪，过桥就能闻到面包香。屋后小路通到树林，记得带上'+s.dog+'。我早上常去摘苹果，下雨就躲去钟楼底下。',gift:'milk'},
    {id:'oldgate',from:'otto',subject:'林子后面那扇门',show:s=>s.day>=2||s.visited.includes('wood')||s.visited.includes('garden'),
      body:s=>(s.flags.includes('bridgeLights')?'桥灯亮起来那天，我才看清山坡上那道矮墙。':'昨天修篱笆，在松影林尽头找到一扇旧门。')+'门背后有几道量身高的刻痕。最上面那道是我踮着脚刻的。别告诉大家。门没锁，你和'+s.dog+'有空就去看看。',gift:'apple'},
    {id:'rain',from:'vera',subject:'今天不用浇水啦',show:s=>s.day>=2,body:()=>'头一场雨来得正好。菌子一冒头，我就想起妈妈熬的热汤。两颗牛肝菌、半杯牛奶，能让整间小屋都香起来。',gift:'milk'},
    {id:'hammer',from:'otto',subject:'掉在林子里的小树枝',show:s=>s.cleared>0,body:()=>'看见你把草甸翻成了菜畦。我多锯了一段木料，留给你盖小猪窝。等它住进来，你就明白松林里为什么老有小土坑了。',gift:'wood'},
    {id:'river',from:'angler',subject:'你也爱看漂啊',show:s=>s.casts>=3,body:()=>'我有一整本钓鱼笔记，第一页是空白的。那天坐到太阳下山，鱼一条没钓上。可我至今记得那天的云。',gift:'shell'},
    {id:'fair',from:'vera',subject:'钟楼下的集市',show:s=>s.day>=3,body:()=>'每逢山谷的第四天，大家就出来赶集。菜、鸡蛋、鱼和林子里捡的小东西都更值钱。要是忙不过来，下一回再见也一样。',gift:'flour'},
    {id:'friend',from:'neighbor',subject:'夹在书里的雏菊',show:s=>s.bonds.neighbor>=3,body:s=>'走过草甸的时候，'+s.dog+'非要在同一丛花边等我。原来是你上一次站过的地方。我挑了一朵，压在书里寄给你。',gift:'daisies'},
    {id:'thankyou',from:'vera',subject:'我留了一瓶春蜜',show:s=>s.bonds.vera>=3,body:()=>'隔壁蜂农带来的，说是第一批。加进热牛奶里最香。今晚早些熄灯，做个好梦。',gift:'honey'},
    {id:'basket',from:'otto',subject:'一把刨花',show:s=>s.bonds.otto>=3,body:()=>'早起修了把靠背椅，刨花落了一地。木头的香味让人想去森林里散步。我从林边带回了这个。',gift:'mushroom'},
    {id:'dusk',from:'angler',subject:'太阳掉进溪里了',show:s=>s.bonds.angler>=3,body:()=>'下午四点半以后，等云染上红色，挂几粒甜玉米，往木桩的外头抛。要是鱼鳍也染红了，就算你见过晚霞鱼了。',gift:'apple'}
  ];
  const letters=s=>mail.filter(v=>v.show(s));
  function openLetter(s,id){
    const m=letters(s).find(k=>k.id===id);
    if(!m||!F.addOnce(s.lettersRead,id))return false;
    s.bag[m.gift]++;return m.gift;
  }
  window.Life={dishes,dishIds,edible,ingredients,canCook,cook,finds,gather,dogFind,schedule,chat,offer,exchange,letters,openLetter};
})();
