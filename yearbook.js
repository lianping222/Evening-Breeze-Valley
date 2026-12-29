// 四年的节气手帐。每季四件小事任选三件，开放后永久留在册里。只存纪念章的领取日。
(() => {
  'use strict';
  const F=window.Farm,years=4,begin=[1,8,16,23],seasons=['夏','秋','冬','春'];
  const create=()=>({marks:Array(16).fill(0)});
  const count=s=>s.yearbook?.marks.filter(Boolean).length||0;
  const books=[];
  const chapter=(name,stamp,pic,view,story,goals,days)=>books.push({name,stamp,pic,view,story,goals,days});
  // 统计只取不会因为交易、搬家或物品消耗而减少的记录。
  const seen=a=>a.filter(Boolean).length;
  const sums=a=>Object.values(a).reduce((n,v)=>n+v,0);
  const stats={
    harvest:['收菜',s=>s.harvests,'travel','yard'],
    dog:['陪金毛玩',s=>s.pet,'dog'],
    pick:['沿途采集',s=>s.picked,'travel','wood'],
    places:['走过的地方',s=>s.visited.length,'map'],
    land:['开出的菜畦',s=>s.yardPlots+s.cleared,'manor'],
    wheat:['开垦麦垄',s=>Wheat.open(s),'wheat'],
    terrace:['梯田收获',s=>Terrace.harvests(s),'terrace'],
    sales:['卖货收入',s=>s.sold,'haul'],
    meals:['在家吃饭',s=>s.meals,'cook'],
    dishes:['做过的菜',s=>s.recipes.length,'cook'],
    pals:['认识的邻居',s=>seen(Object.values(s.bonds)),'friends'],
    letters:['读过的来信',s=>s.lettersRead.length,'mail'],
    plant:['种下苹果树',s=>+!!s.garden.planted,'garden'],
    ribbon:['在树上系布带',s=>+!!s.garden.ribbon,'garden'],
    rest:['停下来歇脚的日子',s=>s.garden.quiet,'travel','wood'],
    keeps:['和金毛的四季画片',s=>seen(s.keepsakes),'seasons'],
    lake:['修好的船屋物件',s=>s.lake.work.length,'lake'],
    catch:['钓过的鱼',s=>s.fishCount,'spots'],
    stars:['连好的星图',s=>Stargaze.count(s),'stargaze'],
    pens:['建好的圈舍',s=>Ranch.ids.filter(k=>Ranch.level(s,k)).length,'ranch'],
    animals:['接回牧场的幼崽',s=>s.ranch.serial,'ranch'],
    haul:['运具等级',s=>Haul.level(s),'haulGear'],
    store:['仓库等级',s=>Warehouse.level(s),'warehousePlan'],
    shops:['工坊街的建筑',s=>Workshop.buildings.filter(k=>Workshop.built(s,k)).length,'workshop'],
    orders:['送出的订单',s=>Workshop.total(s),'orderBoard'],
    orderTypes:['送过的订单种类',s=>seen(Object.values(s.workshop.delivered)),'orderBoard'],
    repairs:['修缮过的地方',s=>Tiers.ids.filter(k=>Tiers.level(s,k)>1).length,'tiers'],
    flowers:['看过第一树花',s=>+!!s.garden.first,'garden'],
    wild:['野兔和小鹿写生',s=>seen(s.garden.hare)+seen(s.garden.deer),'visitWild'],
    wishes:['拆过的心愿信',s=>sums(s.garden.pages),'wishes'],
    fish:['鱼册里的种类',s=>seen(Object.values(s.fishBest)),'fishBook'],
    release:['放回水里的鱼',s=>s.released,'spots'],
    casts:['抛竿次数',s=>s.casts,'spots'],
    trips:['商队平安抵达',s=>Caravan.trips(s),'caravan'],
    cut:['收割麦子',s=>Wheat.cuts(s),'wheat'],
    castle:['建好的城堡建筑',s=>Ranch.castle(s).filter(Boolean).length,'castle'],
    home:['小院和草甸的家当',s=>s.buildings.length,'toMarket','build'],
    kinds:['收过的梯田品种',s=>Terrace.kinds(s),'terraceSeeds'],
    apple:['摘过花园里的苹果',s=>+!!s.garden.fruit,'garden'],
    nights:['四季船票',s=>seen(s.lake.nights),'lakeMail'],
    routes:['走过的商路',s=>Caravan.count(s),'caravan'],
    bigPens:['扩建过的圈舍',s=>Ranch.ids.filter(k=>Ranch.level(s,k)>=2).length,'ranch'],
    max:['修到最高级的建筑',s=>Tiers.ids.filter(k=>Tiers.level(s,k)===4).length,'tiers'],
    year:['读到旧日的信',s=>+!!s.garden.opened,'garden']
  };
  chapter('第一篮夏天','番茄印','tomato','yard',
    '第一只番茄落进竹篓，咚的一声。金毛跟着探头看了半天。你给它闻了闻，它打了个喷嚏，跑去菜畦旁等第二只。',
    {harvest:1,dog:1,pick:2,places:3},[
      ['出门摘下最红的那只番茄。','travel','yard'],
      ['把球扔远一点，看金毛从哪边绕回来。','dog'],
      ['到松影林捡两样晚饭能用的东西。','travel','wood'],
      ['今天先留一枚蛋，再看镇上的行情。','bag'],
      ['去鸡舍听听，母鸡给你留了几枚蛋。','seeCoop'],
      ['沿着溪桥走到尽头，认认对岸的钟楼。','travel','brook'],
      ['翻一页地图，挑一处还没去过的地方。','map']
    ]);
  chapter('麦芒小集','麦束印','wheat','wheat-autumn',
    '赶集的人在帽檐上别了一支麦穗。等到收摊，大家的帽子上只剩光秃秃的秆。麻雀们可过了个好节。',
    {land:4,wheat:1,terrace:1,sales:20},[
      ['给菜园再添一畦地，留给下回买的种子。','clear','yard'],
      ['上金穗麦坡，把晨光垄的野草拔干净。','furrow','0'],
      ['沿着梯田石墙，给向日葵挑块朝阳地。','field','0'],
      ['去麦仓看看，有多少麦粒能带去磨面。','wheatStore'],
      ['把货单改成手写，试试只带最好的那一篮。','haul'],
      ['秋天的第一锅热汤，试着放点林间的菌子。','cook'],
      ['看看哪一排麦子到了可以扶穗的时候。','wheat'],
      ['去山顶小摊，给收成找个好价钱。','terrace']
    ]);
  chapter('窗里的橘灯','炉火印','pan','cottage-winter',
    '有人在窗上呵了一口气，画了一只耳朵很大的狗。屋里的金毛正靠着炉子睡觉，两只耳朵都摊在地上。',
    {meals:2,dishes:2,pals:2,letters:1},[
      ['趁牛奶还热，拌进一小匙蜂蜜。','cook'],
      ['有封信压在窗台下，拆开看看。','mail'],
      ['和木匠聊聊，问问他最近在哪里忙。','friends'],
      ['给家里留两颗番茄，下回做炒蛋。','bag'],
      ['去面包摊打听，橘猫有没有找到家。','pasture'],
      ['看看邻居的口味，挑位熟人来吃饭。','friends'],
      ['冬夜里合上手记，看看窗外的光。','quietHome']
    ]);
  chapter('石墙边的约定','嫩芽印','sapling','garden-spring',
    '旧石墙的缝里长出了小草。你挪开一块松动的石头，发现去年藏起来的一颗橡子，也在悄悄往外钻。',
    {plant:1,ribbon:1,rest:2,keeps:1},[
      ['去松影林找那扇旧门，想一个花园名字。','garden'],
      ['给一年后的自己留一句只有你明白的话。','treeBook'],
      ['坐到小屋门廊，看看金毛歇在哪儿。','travel','yard'],
      ['给树枝上的布带挑一种春天的颜色。','garden'],
      ['到草甸捡一枝雏菊，顺路摸摸小动物。','travel','meadow'],
      ['看看金毛还差哪一季的画片。','seasons'],
      ['去花园量量小树，猜猜哪天能看花。','treeBook'],
      ['从长椅往山下望一眼，给今年留张照片。','travel','garden']
    ]);
  chapter('渡口晚风','船桨印','boat','lake',
    '最后一班船泊在码头，船夫早就睡着了。岸上的小灯被水推开，又被水送回来，一盏变成了好几盏。',
    {lake:1,catch:2,stars:1,places:7},[
      ['沿湖边的小路走一走，看看旧船屋的门。','lake'],
      ['帮奥托找一块合用的旧木板。','lake'],
      ['找一处浅水试竿，别急着抢第一次鱼讯。','spots'],
      ['拿出一张夏夜星图，从纸船的船头连起。','stargaze'],
      ['尝尝薄荷和黑莓调在一起的味道。','cook'],
      ['看看船票夹里，有谁写信给你。','lakeMail'],
      ['到星镜湖边坐一坐，听水拍木板。','travel','lake']
    ]);
  chapter('牛铃长街','铜铃印','calf','ranch-autumn',
    '镇上的孩子闭着眼睛猜铃铛的主人。轮到那头最小的牛时，谁都没猜中。它把铃铛藏进了草堆里。',
    {pens:2,animals:3,haul:2,store:2},[
      ['去牧场挑一间朝阳的小窝。','ranch'],
      ['给新来的幼崽起个顺口的小名。','ranchRound'],
      ['在牛棚边看看，小牛今天吃过玉米没有。','pen','cow'],
      ['把家里暂时不用的木料收进仓库。','warehouse'],
      ['估一估下次赶集要不要换只大背篓。','haulGear'],
      ['问问牧羊人，哪一群羊快到剪毛的日子。','pen','sheep'],
      ['沿鸭舍的水盆走一圈，认认几只小鸭。','pen','duck'],
      ['给牧场列一张清单，慢慢补齐各家缺的东西。','ranchRound']
    ]);
  chapter('烤炉初雪','面包印','bun','village-winter',
    '第一盘面包扣在了灶台上。薇拉掀开布巾时，面粉沾在两个人的鼻尖上。屋里也下了一场小雪。',
    {shops:1,orders:5,orderTypes:3,repairs:1},[
      ['清点粮袋，看看手磨今天能磨几份饲料。','mill'],
      ['问薇拉要一张早餐单，给第一炉松饼送鸡蛋。','orderList','vera'],
      ['去工坊街找个能安下烤炉的地方。','shopfront','bakery'],
      ['把两样原料放到队里，看看哪份会先好。','workshop'],
      ['看看乳酪坊，给下一盘面包添点奶香。','shopfront','dairy'],
      ['翻修缮册，给常用的家当选一处加固。','tiers'],
      ['把这一季攒的订单印章排在桌上。','shopBadges']
    ]);
  chapter('春风写生会','鹿蹄印','deer','wood-spring',
    '写生本合上的时候，一片花瓣还夹在里面。多年后再翻到这页，小鹿的鼻尖上依然有一抹淡淡的粉色。',
    {flowers:1,wild:2,wishes:3,rest:4},[
      ['早一点去山坡，看看草里有没有动静。','visitWild'],
      ['给野兔留一张单独的小画。','visitWild'],
      ['翻翻邻居的手写信，看看最近多了哪一封。','wishes'],
      ['把长椅挪一挪，试试从另一边看树。','layout'],
      ['看看花苞，想好开花那天要请谁来。','garden'],
      ['把树边的小路留给傍晚会来的小鹿。','visitWild'],
      ['坐到溪边翻一翻刚画好的几页。','travel','brook'],
      ['给最喜欢的一角花园拍张明信片。','travel','garden']
    ]);
  chapter('桥下的鱼灯','银鳞印','float','fishing-bridge',
    '起初是水面上亮起一粒金豆子。后来整条溪里都有了灯影。老乔提起空空的鱼篓，说他今晚钓到一条银河。',
    {fish:6,release:2,casts:12,lake:3},[
      ['在桥下挂一只亮片饵，试试水深的地方。','spots'],
      ['给刚上钩的小鱼一次游回去的机会。','fishBook'],
      ['数一数水面上的鱼讯，别把星光认成浮漂。','travel','brook'],
      ['老乔送的线索里，哪条藏在旧雨靴里？','lake'],
      ['清早去碰碰运气，试试钓台浅水里的锦鲤。','spots'],
      ['查查鱼册，找一种还没见过的鱼。','fishBook'],
      ['去溪桥看看，点灯还差哪一件事。','story']
    ]);
  chapter('长风邮路','车辙印','handcart','meadow-autumn',
    '车轮绕过土坡，卷起一蓬蒲公英。商队捎回的邮袋里也藏着一粒。把它种在院门边，明年就有一小群白伞替你送信。',
    {trips:2,haul:3,orders:12,cut:8},[
      ['把背篓放在车旁比一比，下一趟想多带什么？','haulGear'],
      ['去邮册里找一枚还没有的渡口邮戳。','caravanAlbum'],
      ['按路程长短，给商队挑一位同行的伙伴。','caravan'],
      ['给赶路的人备面包，给磨坊备一袋麦粒。','mill'],
      ['如果路口的信到了，看看近道上有没有雾。','caravan'],
      ['为下一次送货，挑一张工坊街的订单。','orderBoard'],
      ['经过中转站时算算，哪两件托付能一起捎上。','caravan'],
      ['回麦田走一圈，留下最好的一袋麦种。','wheat']
    ]);
  chapter('屋檐落雪日','木榫印','axe','ranch-winter',
    '奥托说这是今年最后一趟活儿。说完又从工具箱里摸出一小块木头，顺手替院门装了个矮把手。小孩子也能推开了。',
    {castle:3,repairs:4,store:3,home:4},[
      ['把常用的木料放在仓门最近的格子里。','warehouse'],
      ['找找老房子的漏风处，先修一间常去的。','tiers'],
      ['看看主楼前有没有合适的空地留给钟楼。','castle'],
      ['沿着工坊街走到尽头，看看雪落在哪块屋顶。','workshop'],
      ['给小院添盏路灯，回家就能认得门。','toMarket','build'],
      ['看看石砌仓的图纸，数一数还缺几块红砖。','warehousePlan'],
      ['到修缮册里看看，哪一户给你留了礼物。','tiers']
    ]);
  chapter('花冠茶会','苹果花印','blossom','garden-spring',
    '苹果花开得太多，落进茶杯里一片。朋友们轮流给它吹风，像在小小的池塘里推一只小小的船。',
    {kinds:4,apple:1,keeps:3,wishes:7},[
      ['去树下摸摸苹果，给邻居挑一颗。','garden'],
      ['把收过的梯田种子按颜色排成一排。','terraceSeeds'],
      ['给花园长桌寻一处树荫，约朋友来坐坐。','layout'],
      ['沿着山路找月白玫瑰，先看哪里有种子。','terraceSeeds'],
      ['翻翻写给不同生活的心愿信，挑一个新方向。','wishes'],
      ['留一束薰衣草，给织布坊做香囊。','shopfront','loom'],
      ['选一张春天的画片，看看那时的金毛。','seasons'],
      ['今天不急着收果子，在石墙边多待一会儿。','travel','garden']
    ]);
  chapter('银河落在湖里','流星印','scope','lake',
    '那天夜里，岸边谁也没有说话。流星从山脊上划过去的时候，金毛忽然抬起头，仿佛听见有人在远处叫它。',
    {nights:2,stars:5,fish:10,wild:4},[
      ['把湖边的灯换个颜色，再看一次水里的倒影。','lakeDecor'],
      ['从星图册翻到冬天，看雪狐的两只耳朵。','stargaze'],
      ['挑个晴夜再去松影潭，或许能碰见月光鱼。','spots'],
      ['找齐船屋缺的几样东西，和朋友约一场晚会。','lake'],
      ['把野兔和小鹿的写生放在一起看。','visitWild'],
      ['到码头看看，船票背后那条线连到哪里。','lakeMail'],
      ['把星图上的按钮收起来，等下一颗流星。','stargaze']
    ]);
  chapter('金穗万里集','风轮印','windmill','wheat-autumn',
    '今天的麦子装满了最后一辆车。磨坊门口的黑板上，有人用面粉画了一条很长的路，一直画到了黑板外面。',
    {routes:3,cut:20,store:4,orders:28},[
      ['挑一条商队还没去过的路，查查能装多少货。','caravan'],
      ['试试长穗麦，把山坡上最暖和的一垄留给它。','wheat'],
      ['给风车换一块更结实的帆布，看看能省多少工时。','castlePlan','windmill'],
      ['看看还有谁在等货，先去送最近的一家。','orderBoard'],
      ['把粮袋里多出来的饲料分给牧场的幼崽。','ranchRound'],
      ['去琥珀谷仓的那页邮册里找蜂蜡印。','caravanAlbum','2'],
      ['检查自动入库留在手里的数量，给下次赶集留足货。','warehouseAuto'],
      ['在金穗麦坡留一垄不割，看看风从哪边吹。','travel','wheat']
    ]);
  chapter('围炉长街','暖窗印','inn','village-winter',
    '雪停以后，炉火还没灭。大家把小板凳挪得更近了一些，听赶车人讲雪线上的灯塔。讲到一半，面包烤好了。',
    {max:3,castle:6,bigPens:4,shops:5},[
      ['在工坊街留个能挡雪的地方，看看圆顶凉亭。','shopfront','pavilion'],
      ['回到牧场，数数哪几间小窝住满了。','ranch'],
      ['替旅人客栈添一张床，给远来的朋友留宿。','castlePlan','inn'],
      ['给雪线灯塔配一箱能带上山的干粮。','caravanOffer','beacon'],
      ['挑一处最喜欢的家当，看看最高等级的图纸。','tiers','yard'],
      ['从城门口望进去，替那面旗子挑个暖色。','castle'],
      ['去炉边看看，今天的晚饭有没有想尝的新菜。','cook']
    ]);
  chapter('风从家门来','归巢印','roseGate','yard-spring',
    '第四年的第一只燕子认得这间屋。它衔着草茎，在旧巢边上又筑了一只小巢。你把手帐摊在窗边，翻到了最初的那只番茄。',
    {year:1,kinds:6,dishes:10,max:6},[
      ['读一读种树那天写给自己的话。','treeBook'],
      ['从山脚一路走到云顶，找还没收过的那朵花。','terraceSeeds'],
      ['按自己喜欢的顺序，把城堡里的几座房子重新摆一摆。','castle'],
      ['找出那道一直没学会的菜，先把食材留在家。','cook'],
      ['回到工坊看看，最早开张的铺子如今是什么样。','tiers','street'],
      ['把这些年最喜欢的一张明信片找出来。','travelAlbum'],
      ['在小院门口停一停，陪那个一直跟着你的家伙。','dog'],
      ['给下一年挑一个愿望，小一点也好。','hopes']
    ]);

  const first=i=>Math.floor(i/4)*F.yearLength+begin[i%4];
  const valid=i=>Number.isInteger(i)&&i>=0&&i<books.length;
  const opened=(s,i)=>valid(i)&&first(i)<=s.day;
  const current=s=>Math.floor((s.day-1)/F.yearLength)%years*4+F.season(s.day);
  const today=s=>books[current(s)].days[F.dayOfSeason(s.day)-1];
  const headline=s=>today(s)[0];
  function tasks(s,i){
    if(!valid(i))return [];
    return Object.entries(books[i].goals).map(([k,n])=>{
      const [name,read,action,arg]=stats[k],value=read(s);
      return {name,value,n,action,arg,ok:value>=n};
    });
  }
  const done=(s,i)=>tasks(s,i).filter(t=>t.ok).length;
  const ready=(s,i)=>opened(s,i)&&!s.yearbook.marks[i]&&done(s,i)>=3;
  const waiting=s=>books.filter((q,i)=>ready(s,i)).length;
  function claim(s,i){
    if(!ready(s,i))return false;
    s.yearbook.marks[i]=s.day;
    F.note(s,'在节气手帐里盖上了「'+books[i].stamp+'」。');
    return true;
  }
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('节气手帐里有一页记错了。')};
    check(Array.isArray(raw?.marks)&&raw.marks.length===books.length);
    const a=create();
    for(const [i,d] of raw.marks.entries()){
      check(Number.isInteger(d)&&d>=0&&d<=s.day&&(!d||d>=first(i)&&done(s,i)>=3));
      a.marks[i]=d;
    }
    return a;
  }

  const title=i=>'第 '+(Math.floor(i/4)+1)+' 年 · '+seasons[i%4];
  const small=t=>'<small>'+t+'</small>';
  const p=t=>'<p>'+t+'</p>';
  const view=q=>'style="--festival:url(assets/'+q.view+'.webp)"';
  function book(ui,state,actions){
    const {show,btn,item,controls,travel,sync,flash}=ui;
    const page=(id,title,body)=>show(id,title,body,'wide-page year-page');
    const archive=i=>btn('yearArchive','四年印章册','soft',Math.floor(i/4));
    const back=()=>btn('yearbook','回到今天','sub');
    function seal(i,stamped){
      const q=books[i];
      return '<span class="yb-seal season-'+i%4+(stamped?'':' blank')+'">'+item(q.pic)+'<b>'+q.stamp+'</b></span>';
    }
    function yearbook(){yearChapter(current(state()))}
    function yearChapter(k){
      const i=Number(k),s=state(),q=books[i],now=i===current(s);
      if(!opened(s,i))return;
      const d=s.yearbook.marks[i],n=done(s,i);
      const hero='<div class="yb-hero" '+view(q)+'><div>'+small(title(i)+' · '+(d?'第 '+d+' 天收到纪念章':n+' / 4 项'))+'<b>'+
        q.name+'</b></div>'+seal(i,d)+'</div>';
      const daily=now?btn('yearTip','<span><b>第 '+s.day+' 天 · 今天可以</b>'+small(headline(s))+'</span><i>›</i>',
        'yb-suggestion',i+':'+(F.dayOfSeason(s.day)-1)):'';
      const goals=tasks(s,i).map((t,j)=>btn('yearGo',item(['seed','mail','journal','compass'][j])+
        '<span><b>'+t.name+'</b>'+small((t.ok?'已完成 · ':'')+Math.min(t.value,t.n)+' / '+t.n)+'</span>',
        'yb-goal'+(t.ok?' done':''),i+':'+j)).join('');
      const story=d?'<div class="yb-story">'+q.story+'</div>':
        p('任选三件事就能盖章。往日的成绩也算，过了这一季随时能回来补上。');
      const collect=ready(s,i)?controls(btn('yearStamp','盖上'+q.stamp,'primary',i)):'';
      page('yearChapter','四年节气手帐',hero+daily+story+'<div class="yb-grid">'+goals+'</div>'+collect+
        controls(archive(i),btn('yearDays','这一季的小事','soft',i),now?btn('journal','手记','sub'):back()));
    }
    function yearArchive(k){
      const s=state(),y=k!==''?Number(k):Math.floor(current(s)/4);
      if(!Number.isInteger(y)||y<0||y>=years)return;
      const tabs=[0,1,2,3].map(j=>btn('yearArchive','第 '+(j+1)+' 年',j===y?'primary':'soft',j));
      const cards=seasons.map((v,j)=>{
        const i=y*4+j,q=books[i],d=s.yearbook.marks[i],open=opened(s,i);
        const label=d?'第 '+d+' 天收到':open?ready(s,i)?'可以盖章':done(s,i)+' / 4 项':'第 '+first(i)+' 天开放';
        return btn('yearChapter','<span class="yb-mini" '+view(q)+'>'+seal(i,d)+'</span><b>'+v+' · '+q.name+'</b>'+small(label),
          'yb-card'+(ready(s,i)?' ripe':''),i,!open);
      }).join('');
      page('yearArchive','纪念章 · '+count(s)+' / 16','<div class="yb-years">'+controls(...tabs)+'</div><div class="yb-grid">'+cards+'</div>'+
        p('一季一页，夏天起笔。过完四年，建议会从头轮换，盖过的章一直都在。')+controls(back(),btn('journal','山谷手记','sub')));
    }
    function yearStamp(k){
      const s=state(),i=Number(k);
      if(!claim(s,i))return;
      sync();Nature.play('bell');yearChapter(i);flash('收好了'+books[i].stamp+'。');
    }
    function yearDays(k){
      const s=state(),i=Number(k);
      if(!opened(s,i))return;
      const lines=books[i].days.map(([text],j)=>{
        const now=current(s)===i&&F.dayOfSeason(s.day)===j+1;
        return btn('yearTip','<b>'+seasons[i%4]+' '+(j+1)+'</b><span>'+text+'</span><i>›</i>','yb-line'+(now?' today':''),i+':'+j);
      }).join('');
      page('yearDays',books[i].name,small('这些事哪天想做都行。点一句，就能去看看。')+lines+
        controls(btn('yearChapter','回到节庆','sub',i),archive(i)));
    }
    function follow(action,arg=''){
      const open=()=>actions()[action]?.(arg);
      const to=({wheatStore:'wheat',orderList:'ranch',layout:'garden',ranchRound:'ranch'})[action];
      if(to&&state().place!==to)travel(to,open);else open();
    }
    function yearTip(k){
      const [i,j]=k.split(':').map(Number);
      const entry=opened(state(),i)&&books[i].days[j];
      if(entry)follow(entry[1],entry[2]);
    }
    function yearGo(k){
      const [i,j]=k.split(':').map(Number);
      const task=opened(state(),i)&&tasks(state(),i)[j];
      if(task)follow(task.action,task.arg);
    }
    return {yearbook,yearChapter,yearArchive,yearStamp,yearDays,yearTip,yearGo};
  }
  window.Yearbook={books,create,validate,first,opened,current,today,headline,count,tasks,done,ready,waiting,claim,book};
})();
