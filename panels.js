// 山谷的手绘菜单。只在打开页面或执行动作时生成，不在画面循环里创建按钮。
(() => {
'use strict';
const F=Farm,W=Valley,L=Life,H=Hearth,R=Friends,A=Angling,S=Scene;
function create(ui){
  const {$,icon,html,item,row,btn,controls,show,close,flash,save,travel,way,rest,view,bedAction,sync,
    beginFishing,tableScene,photo,help,menu}=ui;
  let s,plot=-1,recipe='',fish='',step=0,stockTab='sell',result=null,marketQty=1;
  const bind=value=>{s=value;plot=-1;recipe='';fish='';step=0;result=null;stockTab='sell';marketQty=1};
  const tabs=(id,list,key)=>'<div class="tabs">'+list.map(([k,label])=>btn(id,label,k===key?'on':'',k)).join('')+'</div>';
  const name=k=>k==='grain'?'混合饲料':F.data[k]?.name||'鲜鱼';
  const title=k=>W.places[k].title;
  const pill=text=>'<span class="pill">'+text+'</span>';
  const text=(t,cls='')=>'<p class="'+cls+'">'+t+'</p>';
  const go=(place,label='去看看',cls='soft')=>btn('travel',label,cls,place);
  const small=(label)=>'<small>'+label+'</small>';
  const strip=(pic,title,body)=>'<div class="strip">'+item(pic)+'<div><b>'+title+'</b>'+small(body)+'</div></div>';
  const note=body=>'<div class="note">'+body+'</div>';
  const localWindow=(key,round=0)=>'<span data-hours="'+key+'" data-round="'+round+'">'+F.localWindow(s,key,Date.now(),round)+'</span>';
  const tile=(act,k,pic,label,muted='',cls='')=>btn(act,item(pic)+'<span>'+label+(muted?small(muted):'')+'</span>','tile '+cls,k);
  const nextAt=(place,act)=>{if(s.place===place)act();else travel(place,act)};
  const avatar=(id)=>'<canvas class="neighbor" data-character="'+R.kind(s,id)+'"></canvas>';
  const guest=id=>html(F.friend(s,id));
  const moveIn=(id,tab)=>nextAt(id,()=>market(tab));
  const near=()=>S.people.length?'<div class="tiny-friends">'+S.people.map(o=>btn('approach',guest(o.id),'soft',o.id)).join('')+'</div>':'';

  function map(){
    const coords={yard:[18,80],meadow:[18,53],wood:[47,45],garden:[43,17],village:[81,51],brook:[57,84],
      works:[62,57],lake:[78,21],ranch:[15,22],terrace:[80,80],wheat:[39,67]};
    const pins=Object.entries(coords).map(([id,[x,y]])=>{
      const isHere=s.place===id;
      return '<div class="pin" style="left:'+x+'%;top:'+y+'%">'+btn('travel',(isHere?'<i></i>':'')+title(id),'map-label '+(isHere?'here':''),id)+'</div>';
    }).join('');
    const line='<div class="map-foot">'+go('coast',item('boat')+' 白帆渡口','primary coast-way')+go('cottage',item('house')+' 回小屋')+btn('crown',item('crown')+' 王城')+btn('kingsHome','国王的家','soft home-map-link')+
      '<span>现在在'+title(s.place)+'　·　'+F.clock(s)+'</span>'+btn('places',item('compass')+' 附近')+'</div>';
    const addresses=F.places.filter(k=>Crown.found(s)||!['kingdom','throne'].includes(k)).map(k=>tile('travel',k,W.places[k].icon,title(k),k===s.place?'你在这里':'')).join('');
    show('map','晚风谷','<div class="county">'+pins+'</div>'+line+'<div class="map-list">'+addresses+'</div>','atlas-page');
  }
  // 上方地名按想做的事指路。只走已有地点和动作，不自动收取、出售或花钱。
  const stops={
    garden:['花园赏花','blossom','山坡花园'],yard:['照看菜地','tomato','我的小院'],ranch:['去鸡舍','egg','风车牧场'],
    market:['卖收成','hamper','钟楼小镇'],sea:['乘船撒网','castNet','白帆渡口'],cook:['做顿饭','pan','窗边小屋'],
    stars:['看星星','scope','星镜湖'],fish:['去钓鱼','rod','白桦溪桥'],works:['收建材','lumberyard','山麓工场'],
    shop:['去加工','windmill','工坊街'],wheat:['种麦子','wheat','金穗麦坡'],terrace:['种花果','grape','云上梯田'],
    wood:['采野菇','mushroom','松影林'],meadow:['看牛羊','cow','屋后草甸'],beach:['赶海','shell','白帆渡口']
  };
  const routes={
    cottage:['yard','ranch','market','sea','fish','stars'],yard:['market','ranch','cook','sea','meadow','works'],
    meadow:['yard','market','ranch','works','wood','cook'],ranch:['shop','market','yard','wheat','terrace','works'],
    works:['ranch','shop','market','yard','wood','meadow'],village:['yard','sea','ranch','cook','fish','works'],
    coast:['market','sea','beach','stars','fish','yard'],lake:['stars','fish','sea','garden','cook','yard'],
    brook:['fish','market','stars','wood','sea','yard'],wood:['garden','fish','meadow','works','stars','yard'],
    garden:['terrace','wood','stars','cook','yard','sea'],wheat:['shop','ranch','market','cook','terrace','yard'],
    terrace:['shop','garden','market','wheat','ranch','yard']
  };
  function route(key){
    if(key==='back'){
      const old=ui.previousStop();
      if(old)travel(old.place,()=>{if(old.street&&!Countryside.street)actions.street()});
      return;
    }
    if(!Object.hasOwn(stops,key))return;
    switch(key){
      case 'yard':case 'meadow':{
        travel(key,()=>{
          const [a,b]=W.plotRange(s),i=s.plots.findIndex((p,i)=>i>=a&&i<b&&F.ripe(p));
          S.lookAt(W.plots[i<0?a:i][0]);
        });return;
      }
      case 'market':market('sell');return;
      case 'sea':actions.sailing();return;
      case 'beach':actions.tide();return;
      case 'cook':nextAt('cottage',mealList);return;
      case 'stars':nextAt('lake',actions.stargaze);return;
      case 'fish':nextAt('brook',chooseSpot);return;
      case 'ranch':nextAt('ranch',()=>{if(Countryside.street)actions.street();actions.pen('hen')});return;
      case 'shop':nextAt('ranch',()=>{if(!Countryside.street)actions.street();actions.workshop()});return;
      case 'works':nextAt('works',actions.works);return;
      default:travel(key);
    }
  }
  function directions(){
    const prev=ui.previousStop(),street=s.place==='ranch'&&Countryside.street;
    const back=prev?btn('route',icon('back')+' 回'+(prev.street?'工坊街':title(prev.place)),'sub','back'):'';
    const ids=street?['ranch','market','wheat','cook','works','yard']:routes[s.place]||routes.ranch;
    const grid=keys=>'<div class="route-grid">'+keys.map(k=>{
      const [label,pic,place]=stops[k];
      const act=k==='ranch'&&Ranch.eggCount(s)?'去捡蛋':k==='yard'&&s.plots.slice(0,s.yardPlots).some(F.ripe)?'去收菜':label;
      return btn('route',item(pic)+'<span>'+act+small(place)+'</span>','route-stop',k);
    }).join('')+'</div>';
    return '<div class="route-strip"><b>想去哪儿？</b>'+back+'</div>'+grid(ids)+
      '<details class="route-more"><summary>更多去处</summary>'+grid(Object.keys(stops).filter(k=>!ids.includes(k)))+'</details>';
  }
  function places(){
    let body='<div class="tiles">'+W.signs(s).map(q=>tile('way',q.key,q.icon,q.label||({haul:'赶集货单',warehouse:'仓库',pen:Ranch.animals[q.arg]?.house,field:Terrace.fields[q.arg]?.name,furrow:Wheat.rows[q.arg]?.name,shopfront:Workshop.plans[q.arg]?.name})[q.kind]||({sit:'坐一会儿',mail:'读信',clock:'钟楼',treeBook:'园名木牌'})[q.kind]||Garden.paths[q.arg]?.gift||'看看')).join('');
    if(s.place==='village')body+=tile('puzzle','','well','旧镇修复师')+tile('caravan','','carriage','商队远行');
    if(s.place==='cottage')body+=tile('improve','cottage','house','修缮小屋')+tile('hopes','','journal','我的计划',html(Hopes.headline(s)));
    if(['meadow','yard','brook','wood'].includes(s.place))body+=tile('gear','','sickle','我的工具');
    if(s.place==='ranch')body+=tile('rare','land','hare','陆地伙伴');
    if(s.place==='ranch')body+=tile('crown','','palace','国王城堡')+tile('caravan','','carriage','商队远行');
    if(s.place==='lake'&&s.lake.opened)body+=tile('improve','boathouse','boat','修缮船屋');
    if(s.place==='garden'&&s.garden.planted)body+=tile('improve','garden','blossom','修缮花园');
    if(s.place==='garden')body+=tile('wild','','hare','林间访客');
    if(s.place==='meadow')body+=tile('pasture','','cow','牧场伙伴');
    if(s.place==='yard'||s.place==='meadow')body+=tile('seeds','','seedBag','播种');
    body+=s.buildings.filter(k=>H.ids.includes(k)&&H.items[k].place===s.place).map(k=>tile('visitBuilt',k,k,html(H.buildingName(s,k)))).join('');
    if(s.place==='brook')body+=tile('story','','lantern','点亮溪桥');
    body+='</div>';
    if(S.finds.length)body+='<h3>路旁的发现</h3><div class="tiles smallTiles">'+S.finds.map(o=>tile('find',o.key,o.id,name(o.id))).join('')+'</div>';
    const street=s.place==='ranch'&&Countryside.street,here=street?'工坊街':title(s.place);
    show('places',here,directions()+'<h3>就在这里</h3>'+text(street?'沿街是石磨、面包坊和蛋糕坊，路口可以回牧场。':W.places[s.place].desc)+body+near()+controls(btn('map','展开地图'),btn('close','随便走走','primary')),'wide-page');
  }
  function weather(){
    const dishes=H.craving(s);
    const forecast=Array.from({length:4},(_,i)=>{
      const day=s.day+i,sky=i===0?F.skyName(s):F.skyFor(day);
      return '<div class="day-tag">'+small(i===0?'今天':i===1?'明天':'第 '+day+' 天')+'<i>'+icon(sky.includes('雪')?'snow':sky.includes('雨')?'rain':sky==='星夜'?'moon':'sun')+'</i><b>'+sky+'</b>'+small(F.isFair({day})?'赶集日':F.seasonName(day))+'</div>';
    }).join('');
    const hours=round=>[['dusk','晚霞鱼'],['bridge','溪桥点灯'],['lake','星光晚会']].map(([key,label])=>
      '<div><span>'+label+'</span>'+localWindow(key,round)+'</div>').join('');
    show('weather',F.seasonName(s.day)+' · 第 '+s.day+' 天',text(title(s.place)+' · 本季第 '+F.dayOfSeason(s.day)+' / '+F.seasonLength(s.day)+' 天')+
      '<div class="forecast">'+forecast+'</div>'+
      '<div class="local-hours"><b>按你的本地时间</b>'+small('每隔 8 小时就能再赶上一次。')+hours(0)+
      '<details><summary>再看后两个时段</summary><section>'+hours(1)+'</section><section>'+hours(2)+'</section></details></div>'+
      strip(dishes,H.moodName(s)+'的一天','想吃'+L.dishes[dishes].name+'。'+(s.full?'接下来 '+s.full+' 次收菜，每次多一份。':'做顿饭，收菜时还有点余力。'))+
      '<h3>谷里的一天</h3>'+
      text('现实 8 小时过一天，20 秒过一分钟。翻手记和离开时也照常走。第 '+(Math.floor((s.day-1)/F.yearLength)+1)+' 年，春秋各 8 天，夏冬各 7 天。')+
      '<div class="note"><p id="worldClock">'+F.clock(s)+'　离午夜还有 '+F.realTime(1440-s.minute)+'</p>'+
      text('今天卖货还剩 '+Haul.left(s)+' 笔加成。用完照常卖，买东西和交委托不占加成。')+'</div>'+
      controls(btn('homecoming','收获清单'),btn('hopes','下一个心愿'),btn('bed','回屋歇一歇'))+
      '<details><summary>今天想换个天气</summary>'+controls(btn('sky',icon('sun')+' 放晴','soft','sun'),btn('sky',icon(F.season(s.day)===2?'snow':'rain')+(F.season(s.day)===2?' 小雪':' 小雨'),'soft','rain'))+
      text('只改今天，明天仍按预报。')+'</details>','wide-page');
  }
  function bed(){
    show('bed','窗边歇一会儿',strip('bed','明天'+F.skyFor(s.day+1),F.isFair({day:s.day+1})?'明天镇上赶集。':'新的一天，鸡窝里会有新蛋。')+
      text('休息时，谷里的钟照常走。离午夜还有 '+F.realTime(1440-s.minute)+'。')+
      (s.guest?text(guest(s.guest)+'还在等你吃饭。'):'')+
      (s.outing===s.day+1?text('明早和老乔约在白桦钓台。'):'')+
      controls(btn('hopes','看计划'),btn('weather','看预报'),btn('quietHome','听听窗外','primary')));
  }
  function seeds(index=-1){
    const [lo,hi]=W.plotRange(s);plot=Number(index);
    const open=s.plots.slice(lo,hi).some(p=>!p);
    const body=F.crops.map(k=>row(item(k),name(k)+' × '+s.seeds[k],
      '现实中'+F.realTime(F.data[k].time)+'成熟 · 今日每份 '+F.price(s,k)+' 金币'+(k==='maize'?small('剥下来喂鸡，也能给小猪吃。'):''),
      s.seeds[k]?btn('plant','播种','primary',k,!open):btn('toMarket','去补种','soft','buy'))).join('');
    show('seeds',plot<0?'种子袋':'这一畦，种点什么？',text('每畦收 '+F.cropYield(s)+' 份'+(s.full?'，吃饱再多 1 份':'')+' · 仓库空 '+Warehouse.free(s)+' 格。'+
      (s.harvests<12?'累计收满 4、8、12 畦后，每畦增至 4、6、10 份。':''))+body+
      text(open?'雨雪会浇好菜地。不浇水也会成熟。':'这里暂时没有空地。')+
      controls(btn('gear','用工具'),btn('toMarket','买种子','soft','buy'),F.fieldCost(s)?btn('clear','再开一畦','soft',s.place):go('meadow','看看屋后')));
  }
  const trend=(k,shop=false)=>{
    const now=F.quote(s.day,k,shop),was=F.quote(Math.max(1,s.day-1),k,shop),n=now-was;
    return '<span class="priceChange '+(n>0?'up':n<0?'down':'')+'">'+(!n?'持平':n>0?'↑ '+n:'↓ '+(-n))+'</span>';
  };
  const quote=(k,buy=false)=>F.quote(s.day,k,buy)+' 金币 '+trend(k,buy);
  function quotes(){
    const list=[...new Set(['pork','grain',...F.crops,'egg',...F.fish,...F.ids])];
    show('quotes','钟楼下的行情',text('第 '+s.day+' 天 · '+(F.isFair(s)?'赶集日，农产和渔获已加价':'箭头表示比昨天贵或便宜多少')+'。卖价是今日单价，前 5 笔的 10% 加成另算。')+
      '<div class="quote-grid">'+list.map(k=>{
        const buying=k==='grain'||F.supplies.includes(k);
        return '<div class="quote-card">'+item(k)+'<div><b>'+name(k)+'</b>'+small((buying?'买入 ':'卖出 ')+quote(k,buying))+'</div></div>';
      }).join('')+'</div><div class="sticky-foot">'+btn('toMarket',s.place==='village'?'去摊位':'去镇上逛逛','primary','sell')+'</div>','wide-page');
  }
  function bag(){
    const info=Haul.manifest(s),tool=Haul.title(s),inTown=s.place==='village';
    const mode=inTown?'镇上只减货，回家再补装。':s.haul.mode==='auto'?'按单价自动补位。':'按手写货单装，缺货就留空。';
    let body=strip(Haul.icon(s),(inTown?'本趟还剩 ':'这趟带 ')+info.take+' / '+Haul.capacity(s)+' 份',
      '一起卖得 '+Haul.value(s)+' 金币。'+mode)+Haul.stays(info)+
      controls(btn('haul','赶集货单'),btn('warehouse','仓库 '+Warehouse.used(s)+'/'+Warehouse.capacity(s)),btn('haulGear','升级运具'),btn('outlook','明日打算'));
    body+=info.rows.map(q=>{
      const k=q.id,fresh=Warehouse.fresh(s,k);
      const quantity='<b>'+name(k)+'</b><span>带 '+q.take+' · 留 '+q.stay+'</span>';
      const detail=Haul.reasons(q),price='单价 '+quote(k)+(fresh?' · 周转区 '+fresh+' 份':'');
      const buttons=s.bag[k]?'<div class="counts">'+btn('unkeep','−','qty',k,!q.kept)+btn('keep','留一份','hold',k,!F.available(s,k))+'</div>':'';
      return '<div class="row haul-bag-row" data-cargo="'+k+'">'+item(k)+
        '<div class="desc">'+quantity+'</div>'+buttons+'<small>'+(detail?detail+'　':'')+price+'</small></div>';
    }).join('')||text('没有能赶集的货。去院子摘菜，或沿着小溪走走。');
    body+='<div class="sticky-foot">'+controls(btn('carry',s.carry?'放下'+tool:'带上'+tool),btn('toMarket',s.place==='village'?'卖收成':'去赶集','primary','sell'))+'</div>'+
      text('种子袋　'+F.crops.map(k=>name(k)+' '+s.seeds[k]).join('　'))+
      strip('grain','家里的混合饲料 × '+s.granary.stock,'食槽里还备了 '+s.granary.hen.length+' 天鸡粮'+(Ranch.hasPig(s)?'、'+s.granary.pig.length+' 天猪粮':'')+'。整篓卖出也会留下口粮。');
    show('bag','我的'+tool,body,'wide-page haul-bag');
  }
  function reserveItem(k,delta){
    const before=Haul.list(s);
    if(!F.reserve(s,k,s.kept[k]+delta))return;
    sync();bag();flash(Haul.reserveNote(s,k,before),1900);
  }
  function sellRows(){
    const pack=Haul.list(s),ok=Haul.canSell(s);
    return F.ids.filter(k=>pack[k]).map(k=>{
      const n=pack[k],single=F.price(s,k);
      return '<div class="haul-sale">'+item(k)+'<span><b>'+name(k)+' × '+n+'</b>'+small('每份底价 '+single+' 金币')+'</span>'+
        btn('sellOne','卖 1 份 · '+Haul.proceeds(s,single)+' 金币','soft',k,!ok)+(n>1?btn('sell','卖 '+n+' 份 · '+Haul.proceeds(s,n*single)+' 金币','primary',k,!ok):'')+'</div>';
    }).join('')||text('这趟没带别的货。可以再运一趟，也可以去隔壁买种子。');
  }
  const decor=['栅栏花丛','彩旗','门前灯串'];
  function market(tab='sell'){
    if(s.place!=='village'){moveIn('village',tab);return}
    const depts=[['sell','卖收成'],['buy','种子'],['store','杂货'],['livestock','禽畜'],['build','木匠铺']];
    stockTab=tab;
    const nav=tabs('tab',depts,tab);
    const special=F.marketSpecial(s);
    let line=F.isFair(s)?'今天赶集，农产和渔获每份多卖 2 金币。':F.data[special]?'今天高价收'+name(special)+'。':'今天的番茄和鸡蛋都很新鲜。';
    if(!(tab==='build'||tab==='livestock'?F.trading(s):s.minute>=345&&s.minute<1160))line='摊主歇着呢。东西放进自助篮，照常买卖。';
    let body='';
    if(tab==='sell'){
      const ok=Haul.canSell(s),v=Haul.value(s),pack=Haul.list(s);
      const seafood=F.seafood.reduce((n,k)=>n+pack[k],0);
      if(seafood)line='本趟装了 '+seafood+' 份海鲜，整车一起卖只算一笔。';
      else if(ui.previousStop()?.place==='coast'&&F.seafood.some(k=>F.available(s,k)))line='海鲜还在家，下一趟可以在货单里选。';
      body=strip(Haul.icon(s),Haul.title(s)+' · 本趟 '+Haul.count(s)+' / '+Haul.capacity(s)+' 份 · '+v+' 金币',
        '今天已卖 '+Haul.trips(s)+' 笔。'+(Haul.left(s)?'前 5 笔合计多得 10%，还剩 '+Haul.left(s)+' 笔加成。按钮显示实收。':'加成已用完，按今天的原价继续卖。'))+
        controls(btn('haul','看货单'),btn('haulReturn','回家装货','soft','',!Haul.canReturn(s)))+
        sellRows()+'<div class="sticky-foot">'+controls(btn('bag',seafood?'留几份':'留点做饭'),btn('sellCheck','全卖 · '+v+' 金币','primary','',!ok||!v))+'</div>';
    }
    if(tab==='buy'||tab==='store'){
      const seed=tab==='buy';
      body=tabs('qty',[['1','买一份'],['3','买三份'],['5','买五份']],String(marketQty))+
        (seed?F.crops:['grain',...F.supplies]).map(k=>{
          const cost=F.priceIn(s,k)*marketQty;
          return row(item(seed?'seedBag':k),name(k)+(seed?'种子':'')+' · '+(seed?s.seeds[k]:k==='grain'?s.granary.stock:s.bag[k])+' 份',
            '单价 '+quote(k,true)+(seed?small('收成每份值 '+F.price(s,k)+' 金币'):k==='grain'?small('一份喂一群鸡或一只猪。买好放在家里。'):''),
            btn('buy',cost+' 金币','primary',k,s.coins<cost));
        }).join('');
    }
    if(tab==='store')body=controls(btn('works','工场自制'),btn('materialShop','建材铺 · 高价补货'))+body;
    if(tab==='livestock'){
      body=row(item('hen'),'风车牧场的鸡舍','母鸡、雏鸡住在一起。点鸡舍加盖新窝。',btn('seeCoop','去看看'))+
        row(item('pig'),'风车牧场的猪窝','搭好猪窝，可以接小猪仔回家。',btn('seePig','去看看'))+
        row(item('duck'),'白鸭、奶牛、绵羊和羊驼','每种最多接 10 只，在牧场选一座小窝。',btn('ranch','去牧场'))+
        row(item('grain'),'混合饲料 · '+F.priceIn(s,'grain')+' 金币','鸡群爱甜玉米，小猪爱胡萝卜。忙时也能直接买饲料。',btn('tab','去杂货摊','soft','store'))+
        row(item('cow'),'奶牛、绵羊和橘猫','接回家，或带来羊毛换些金币。',btn('pasture','去看看'))+
        text('小动物会自己觅食，出门几天也不会挨饿。猪排由镇上的杂货摊供应。');
    }
    if(tab==='build'){
      body=controls(btn('works','工场自制'),btn('materialShop','建材铺 · 高价补货'))+strip('axe','带着 '+F.available(s,'wood')+' 份木料','林子里的木料可以捡，杂货摊上也有。')+
        H.ids.map(k=>{
          const a=H.items[k],own=s.buildings.includes(k);
          return row(item(k),html(H.buildingName(s,k))+' · '+title(a.place),a.text+small(own?'已经建好':a.price+' 金币'+(a.wood?' · 木料 '+a.wood+' 份':'')),
            own?go(a.place,'看看'):btn('build','添置','primary',k,s.coins<a.price||F.available(s,'wood')<a.wood));
        }).join('')+
        decor.map((n,i)=>row(item(['daisies','roseGate','lantern'][i]),n,s.decor>i?'已经装点好':s.decor===i?'沿着篱笆布置':'先添置'+decor[i-1],
          btn('decor',s.decor>i?'已拥有':(12+i*16)+' 金币','soft',i,s.decor!==i||s.coins<12+i*16))).join('')+
        controls(btn('story','溪桥灯会'),btn('seePig','牧场的猪窝'));
    }
    const last=ui.previousStop();
    show('market-'+tab,'钟楼集市 · '+s.coins+' 金币',nav+text(line,'marketInfo')+body+
      controls(btn('quotes','看行情','sub'),last?btn('route','回'+(last.street?'工坊街':title(last.place)),'soft','back'):'',
        btn('places','去哪儿','sub'),btn('map','地图','sub')),'wide-page market-page');
  }
  function sell(k,n){
    if(s.place!=='village')return;
    const value=Haul.sell(s,k,n);
    if(value){Nature.play('coins');market('sell');flash('收到 '+value+' 金币。'+(Haul.left(s)?'今天还剩 '+Haul.left(s)+' 笔加成。':'还能按原价继续卖。'),1850);sync()}
    else flash('这笔没能卖出，货和加成都还在。');
  }
  function sellCheck(){
    if(s.place!=='village'||!Haul.canSell(s)||!Haul.value(s))return;
    const info=Haul.manifest(s),base=Haul.baseValue(s),extra=Haul.bonus(s,base);
    show('sellCheck','卖掉这趟带来的货？',strip(Haul.icon(s),info.take+' 份 · 共 '+Haul.value(s)+' 金币',
      '货值 '+base+' 金币。'+(Haul.left(s)?'这笔加成 '+extra+' 金币，卖后还剩 '+(Haul.left(s)-1)+' 笔加成。':'加成已用完，按原价成交。')+
      '留菜、种子和保管区都不动。')+
      Haul.stays(info)+Haul.breakdown(info,item,'这次卖')+
      '<div class="sticky-foot">'+controls(btn('bag','再留几份'),btn('sell','确认卖出','primary','all'))+'</div>');
  }

  function manor(){
    show('manor','屋后的小庄园',strip('house','小院 '+s.yardPlots+' / 6 畦 · 屋后 '+s.cleared+' / 4 畦','木料 '+F.available(s,'wood')+' 份 · 已添置 '+s.buildings.length+' 件家当')+
      '<div class="tiles">'+tile('seePig','','pig',s.sty?'看看猪窝':'搭个猪窝')+tile('toMarket','build','axe','去木匠铺')+
      tile('clear','','seed',s.cleared===4?'菜地开好了':'开一块地')+tile('seeds','','seedBag','种菜')+
      s.buildings.filter(k=>H.ids.includes(k)).map(k=>tile('visitBuilt',k,k,html(H.buildingName(s,k)),title(H.items[k].place))).join('')+
      '</div>'+controls(btn('map','看看地图'),btn('places','在附近走走','primary')),'wide-page');
  }
  function clear(where){
    const place=['yard','meadow'].includes(where)?where:s.place==='yard'?'yard':'meadow';
    if(s.place!==place){nextAt(place,()=>clear(place));return}
    const c=F.fieldCost(s),yard=place==='yard';
    if(!c){seeds();return}
    const n=yard?s.yardPlots:s.cleared;
    show('clear','再开一畦地',strip('axe',(yard?'小院':'屋后')+'的第 '+(n+1)+' 畦','收菜 '+s.harvests+' / '+c.harvests+' 次 · 收获记录会一直保留')+
      text(c.coins?'花费 '+c.coins+' 金币和 '+c.wood+' 份木料。手上有 '+s.coins+' 金币和 '+F.available(s,'wood')+' 份能用的木料。':'第一块自己来翻，不花钱。')+
      controls(btn('hoe','动手翻地','primary','',!F.canClear(s)),go('wood','捡木料'),btn('close','再逛逛','sub')));
  }
  // 只在玩家明确选择时从背篓拿菜。每个食槽一格对应明早起的一天。
  function feedPanel(who){
    const hens=who==='hen',meal=s.granary[who+'Meal'],q=s.granary[who];
    const today=meal?'今天添了'+name(meal)+'。':hens?'一份够整群吃一天。':'胡萝卜是它的最爱。';
    const now=meal?strip(meal,today,hens?'鸡蛋留在窝里，随时来捡。':'它把多找的菌子留在窝边。'):
      F.foods[who].map(id=>{
        const count=F.foodCount(s,id),grain=id==='grain';
        const result=hens?(F.laying(s)+Number(id==='maize'))+' 枚额外的蛋':(id==='carrot'?2:1)+' 朵额外的牛肝菌';
        const label=F.roosting(s)?'添一份':grain&&hens?'撒谷粒':'喂一份';
        const action=count?btn(grain&&hens?'feed':'offer',label,'soft',id):
          grain?btn('toMarket','去买粮','soft','store'):
          s.kept[id]?btn('bag','看预留','soft'):go('yard','去播种');
        return row(item(id),name(id)+' × '+count,result,action);
      }).join('');
    return (meal?'':text(today+'不喂也会自己觅食。'))+now+
      controls(btn('trough','备好口粮 · '+q.length+' / '+F.troughSize,'soft',who));
  }
  function trough(who){
    if(!atBarn(who))return;
    feeding=who;
    const q=s.granary[who],full=q.length>=F.troughSize;
    const plan=q.map((id,i)=>['明天','后天','大后天'][i]+' · '+name(id)).join('<br>');
    const rows=F.foods[who].map(id=>{
      const count=F.foodCount(s,id);
      return row(item(id),name(id)+' × '+count,id==='grain'?'从粮袋里拿。':s.kept[id]?'另有 '+s.kept[id]+' 份留给了厨房。':'从背篓里拿。',
        btn('saveMeal',full?'放满了':'放一份','soft',id,full||!count));
    }).join('');
    show('trough',who==='hen'?'鸡舍的食槽':'小猪的食槽',
      strip('trough','备了 '+q.length+' 天的口粮',plan||'食槽是空的。想起来再添就好。')+rows+
      text('明天起，按顺序每天吃一份。吃完就自己觅食，不扣钱，也不拿背篓里的菜。')+
      controls(btn('backMeal','拿回最后一份','soft',who,!q.length),btn(who==='hen'?'coop':'seePig','放好了','primary'))+
      controls(go('yard','自己种','sub'),btn('toMarket','去镇上买粮','sub','store')));
  }
  let feeding='hen';
  const atBarn=who=>s.place==='ranch'&&(who==='hen'||who==='pig'&&Ranch.hasPig(s));
  function feedBarn(who){
    if(!atBarn(who))return;
    feeding=who;
    show('feedBarn',who==='hen'?'给鸡群加餐':'给猪群加餐',feedPanel(who)+
      controls(btn('pen','回'+Ranch.animals[who].house,'primary',who),btn('mill','去磨饲料')));
  }
  function offer(id){
    const who=feeding;
    if(!atBarn(who)||!F.feed(s,who,id))return;
    H.enjoy(s,'feed-'+who,2);feedBarn(who);
    Nature.play(who==='hen'?'cluck':'snuffle');
    S.lookAt(who==='hen'?192:388);sync();
    flash(who==='hen'?'鸡群围过来吃粮，窝里多了几枚蛋。':'小猪哼哼着凑到了食槽边。');
  }
  function pig(){actions.pen('pig')}
  function building(k){
    if(!H.ids.includes(k)||!s.buildings.includes(k))return;
    const b=H.items[k];
    if(s.place!==b.place){travel(b.place,()=>building(k));return}
    const labels={hive:'取蜂蜜',greenhouse:'收种子',well:'浇遍菜地'};
    show('building',H.buildingName(s,k),strip(k,title(b.place),b.text)+controls(
      k==='kennel'?btn('dog','陪它玩','primary'):k==='picnic'?btn('sit','野餐垫上坐一会儿','primary','picnic'):
      labels[k]?btn('useBuilt',labels[k],'primary',k):btn('view','静静看看','primary'),btn('improve','修缮','soft',k),btn('manor','我的庄园')));
  }
  function pet(){
    const outside=['wood','meadow','brook'].includes(s.place);
    show('dog',s.dog,'<img class="avatar" src="assets/liuyi.webp" alt="金毛小像">'+
      text(html(s.dog)+'摇了摇尾巴，拿鼻尖碰了碰你的手。')+
      controls(btn('pat','摸摸头','primary'),btn('call','叫过来'),btn('ball','扔球'))+
      (outside?controls(btn('sniff',s.dogFound?'今天已经找到了':'闻闻草丛里藏着什么','soft','',s.dogFound)):text('去溪边、草甸或松影林，它能帮你找到些小东西。'))+
      controls(btn('seasons','我们的四季','soft'),btn('change','改名字','sub'),btn('friends','看伙伴','sub')));
  }
  function coop(){actions.pen('hen')}
  function friends(){
    const hens=Ranch.family(s,'hen'),grown=hens.filter(a=>Ranch.grown(s,a)).length;
    const pets=row(item('dog'),html(s.dog),'和你玩了 '+s.pet+' 回。',btn('dog','陪它玩','primary'))+
      row(item('hen'),'母鸡 × '+grown+' · 小鸡 × '+(hens.length-grown),'牧场鸡窝里有 '+Ranch.eggCount(s)+' 枚蛋。',btn('seeCoop','去鸡舍'))+
      (s.sty?row(item('pig'),'牧场的猪窝',Ranch.hasPig(s)?'草堆里沙沙地响。':'软软的干草铺好了。',btn('seePig','去看看')):'')+
      row(item('cat'),'奶牛、绵羊和橘猫','挤奶、剪羊毛，或挠挠猫下巴。',btn('pasture','去看看'))+
      row(item('hare'),'林间访客','到山坡花园画下野兔和小鹿。',btn('wild','去找找'));
    const people=F.friends.map(id=>{
      const place=R.where(s,id),info=place?title(place):'回家休息了';
      return row(avatar(id),guest(id)+' '+pill(R.status(s,id)),info+(s.guest===id?' · 在等你吃饭':'')+(s.shared[id]?' · 同桌 '+s.shared[id]+' 次':''),
        btn('friend','见一见','soft',id));
    }).join('');
    show('friends','伙伴和邻居',controls(btn('meet','和好友相聚','primary'),btn('guestCard','交换旅行卡'),btn('kingsHome','国王的家'))+
      row(item('hare'),'稀有伙伴 · '+Rare.count(s)+' / 6','林地和海岸的伙伴，查看食槽和产物。',btn('rare','去照料','primary'))+
      row(item('cria'),'风车牧场 · '+Ranch.total(s)+' 只','六种幼崽，给它们盖一座小窝。',btn('ranch','去牧场'))+pets+'<h3>住在山谷的人</h3>'+people+controls(btn('mail','读信'),btn('story','一起点亮溪桥')),'wide-page');
  }
  function friend(id){
    if(!F.friends.includes(id))return;
    const place=R.where(s,id);
    const time={
      neighbor:'晴天早上在果林，傍晚会去溪边。下雨和赶集时在镇上。',
      vera:'清晨五点四十五就来镇上开炉了，晚上七点多回家。',
      otto:'白天在木匠铺，傍晚天晴时去桥边走走。',
      angler:'清晨在钓台，中午在镇上，傍晚常在林子里。'
    }[id];
    show('friend',F.friend(s,id),'<div class="chat">'+avatar(id)+'<div><b>'+R.status(s,id)+'</b>'+text(time)+'</div></div>'+
      text(place?'现在在'+title(place)+'。':'这会儿回家休息了。')+
      controls(btn('meet',place===s.place?'打招呼':'去找'+guest(id),'primary',id,!place),btn('friends','其他伙伴'))+
      (s.bonds[id]>=2?controls(inviteBtn(id)):'')+(id==='angler'&&s.bonds.angler?controls(outingBtn()):''));
  }
  function inviteBtn(id){
    return btn('invite',s.guest===id?'等你开饭':s.guest?'家里已有客人':'请到家里吃饭','soft',id,!!s.guest||R.festival(s));
  }
  const outingBtn=()=>btn('outing',s.outing>s.day?'明早见':'约明早钓鱼','soft','',s.outing>s.day);
  function talk(id){
    if(!F.friends.includes(id))return;
    if(R.where(s,id)!==s.place){friend(id);return}
    const line=R.speak(s,id),[want,gift]=L.offer(s,id);
    const atDoor=R.visitor(s)===id&&s.place==='yard';
    const greeting='<div class="chat">'+avatar(id)+'<div>'+pill(R.status(s,id))+text('“'+html(line)+'”')+'</div></div>';
    const exchange=atDoor?controls(btn('gift','收下回礼','primary',id)):
      s.guest===id?controls(btn('cook','一起做饭','primary')):s.favors.includes(id)?text('今天已经互相换过东西了。'):
      row(item(gift),'用 1 份'+name(want)+'，换 1 份'+name(gift),'背篓里有 '+F.available(s,want)+' 份'+name(want)+'。',
        btn('exchange','换一份','primary',id,!F.available(s,want)));
    show('chat',F.friend(s,id),greeting+exchange+
      controls(s.bonds[id]>=2?inviteBtn(id):'',id==='angler'?outingBtn():'',id==='otto'?btn('story','聊灯会'):'')+
      controls(btn('close','回头见','sub'),btn('friends','看伙伴','sub')));
    save();
  }
  function mealList(){
    if(s.place!=='cottage'){nextAt('cottage',mealList);return}
    const list=L.dishIds.slice().sort((a,b)=>Number(L.canCook(s,b))-Number(L.canCook(s,a)));
    const cooked=Object.keys(L.dishes).filter(k=>s.recipes.includes(k)).length;
    const body='<div class="recipe-grid">'+list.map(k=>{
      const d=L.dishes[k],can=L.canCook(s,k),wanted=H.craving(s)===k;
      return btn('recipe',item(k)+'<b>'+d.name+'</b>'+small(wanted?'今天想吃':can?'食材齐了':s.recipes.includes(k)?'做过了':'看看食材'),'dish '+(can?'possible':'')+(wanted?' wanted':''),k);
    }).join('')+'</div>';
    show('cook','窗边的小厨房',text((s.guest?'今晚和'+guest(s.guest)+'一起吃。':'今天想吃'+L.dishes[H.craving(s)].name+'。')+'　做过 '+cooked+' / '+L.dishIds.length+' 道菜')+
      body+controls(btn('toMarket','去买食材','soft','store'),btn('friends','请朋友来吃饭')),'wide-page cook-page');
  }
  function table(){
    const noteBody=s.guest?guest(s.guest)+'在等你开饭。':'椅子晒得暖暖的。';
    show('table','靠窗的老木桌',strip(s.favoriteDish&&L.dishIds.includes(s.favoriteDish)?s.favoriteDish:'pan',H.moodName(s),noteBody)+
      controls(btn('cook','去厨房','primary'),btn('sit','坐下歇会','soft','table'))+controls(btn('friends','请朋友来吃饭'),btn('mail','读信')));
  }
  const ingredients=k=>L.ingredients(k,fish).map(([id,n])=>{
    const have=id==='fish'?L.edible.reduce((n,k)=>n+s.bag[k],0):s.bag[id];
    return '<div class="ing '+(have<n?'short':'')+'">'+item(id==='fish'?'carp':id)+'<span>'+name(id)+small(have+' / '+n)+'</span></div>';
  }).join('');
  function showRecipe(){
    const d=L.dishes[recipe];
    const choose=d.items.fish&&!step;
    const can=L.canCook(s,recipe,fish)&&(!d.items.fish||!!fish);
    const available=L.edible.filter(k=>s.bag[k]);
    const chooseFish=choose?(available.length?text('想用哪一尾？')+
      '<div class="fish-pick">'+available.map(k=>btn('useFish',item(k)+name(k)+' × '+s.bag[k],'soft '+(fish===k?'on':''),k)).join('')+'</div>':
      text('先去河边钓尾鱼。晚霞鱼、月光鱼和小龙虾不能入这口锅。')):'';
    const guide='<div class="cookSteps">'+d.steps.map((n,i)=>'<span class="'+(i<step?'done':i===step?'now':'')+'">'+(i<step?'✓ ':i+1+' ')+n+'</span>').join('')+'</div>';
    show('recipe',d.name,'<div class="plate '+(step?'cooking':'')+'">'+item(step?'pan':recipe)+
      (step?'<i></i><i></i><i></i>':'')+'</div><div class="ingredients">'+ingredients(recipe)+'</div>'+chooseFish+guide+
      (!can&&!step?text(choose&&available.length?'选中一尾再下锅。':'食材还没齐。没有火候倒计时，关上食谱不会扣食材。'):'')+
      controls(btn('cook',step?'先放着':'换道菜'),btn('cookStep',d.steps[step],'primary','',!can))+
      (!can?controls(btn('toMarket','买食材','sub','store'),go('wood','进林子','sub'),go('brook','去钓鱼','sub')):''),
      'wide-page dish-page');
  }
  function cookStep(){
    const d=L.dishes[recipe];
    if(!d||!L.canCook(s,recipe,fish)||d.items.fish&&!fish)return;
    if(step<2){step++;Nature.play(step===1?'chop':'cook');showRecipe();return}
    if(!L.cook(s,recipe,fish))return;
    Nature.play('cook');
    const experience=H.taste(s,recipe);
    const guestId=s.guest;
    tableScene(guestId);
    const companion=R.dinner(s,recipe);
    result={recipe,experience,companion};recipe='';step=0;fish='';save();
    const extra=experience.surprise;
    const story=companion?guest(companion.guest)+'说，“'+html(companion.text)+'”':d.text;
    const reward=extra?'<div class="secret">'+strip(extra.seed?'seedBag':extra.item,extra.title,html(extra.text(s)))+'</div>':'';
    show('dishEnd',d.name,'<div class="meal">'+item(result.recipe)+'<div>'+text(story)+small(H.moodName(s)+' · '+experience.reason)+'</div></div>'+
      reward+controls(btn('close','吃好了','primary'),btn('moreFood','再来一道')),'meal-page');
  }

  function mail(){
    const rows=L.letters(s).map(m=>row(item('mail'),m.subject,'来自'+guest(m.from),btn('openMail',s.lettersRead.includes(m.id)?'重读':'拆开',s.lettersRead.includes(m.id)?'soft':'primary',m.id))).join('');
    show('mail','山谷来信',rows+controls(btn('journal','回到手记')));
  }
  function openMail(id){
    const m=L.letters(s).find(k=>k.id===id);if(!m)return;
    const gift=L.openLetter(s,id);
    if(gift){Nature.play('harvest');sync()}
    show('openMail',m.subject,'<div class="letter-paper">'+text(html(s.name)+'，')+text(html(m.body(s)))+
      '<address>写信人　'+guest(m.from)+'</address></div>'+
      (gift?strip(gift,'随信收到了'+name(gift),'已经放进背篓。'):'')+controls(btn('mail','其他信'),id==='oldgate'?btn('garden','去看旧花园','primary'):btn('close','收好','primary')));
  }
  function journalNews(){
    const unread=L.letters(s).filter(m=>!s.lettersRead.includes(m.id)).length;
    const lake=Lake.unread(s),fresh=s.keepsakes.some((v,i)=>H.unread(s,i));
    const garden=Garden.ids.some(id=>Garden.ready(s,id));
    return {unread,lake,fresh,garden,story:!!(unread||lake||fresh||garden),harvest:Homecoming.headline(s)};
  }
  function journal(){
    const news=journalNews(),{unread,lake,fresh,harvest}=news;
    const fish=F.fish.filter(k=>s.fishBest[k]).length;
    const pictures=s.keepsakes.filter(Boolean).length;
    const mark=(on,kind='')=>on?'<i class="book-dot '+kind+'" aria-hidden="true"></i>':'';
    const events=s.diary.slice(0,48).map(e=>'<div class="memory">'+small('第 '+e.day+' 天 · '+F.hour(e.minute)+'　'+title(e.place))+text(html(e.text))+'</div>').join('');
    const heading=(id,label)=>'<h3 class="book-mark" id="book-'+id+'">'+label+'</h3>';
    const page=(...parts)=>'<div class="tiles new-pages">'+parts.join('')+'</div>';
    show('journal',s.name+'的山谷手记',
      '<div class="book-jumps">'+[['day','今天'+mark(harvest,'harvest')],['play','挑战'],['home','经营'],['city','王城'],['story','回忆'+mark(news.story)]].map(([k,t])=>btn('bookJump',t,'sub',k)).join('')+'</div>'+
      '<div id="book-day" class="book-mark"></div>'+
      btn('coast',item('boat')+'<span><b>去看海吧</b>'+small('白帆渡口 · 潮池 '+Tide.count(s)+' / 12 · 航印 '+Sailing.count(s)+' / 3')+'</span>'+icon('arrow'),'garden-ribbon coast-link')+
      btn('hopes',item('journal')+'<span><b>我的计划</b>'+small(html(Hopes.headline(s)))+'</span>'+icon('arrow'),'garden-ribbon plan-link')+
      controls(btn('outlook','明日打算'),btn('ways','选一种过法','primary'),btn('guestCard','寄张旅行卡'))+
      btn('kingsHome',item('palace')+'<span><b>国王的家</b>'+small('逛逛满级庄园 · 和自己家比一比')+'</span>'+icon('arrow'),'garden-ribbon king-ribbon')+
      page(tile('homecoming','','hamper','收获清单'+mark(harvest,'harvest'),harvest||'看看现在能收什么'),
        tile('hopeTimes','','alarm','还要多久','查看收获和完工时间'),
        tile('daily','','shortcake','今日委托','今天的鱼和蛋糕'),
        tile('yearbook','','seal','四年节气手帐',Yearbook.count(s)+' / 16 枚纪念章'))+
      btn('yearDays','<b>今天去哪里</b><span>'+html(Yearbook.headline(s))+'</span>'+icon('arrow'),'book-advice',Yearbook.current(s))+
      heading('play','闲时来一局')+
      page(tile('hunting','','compass','林间狩猎','追踪或拍照 · '+Hunting.count(s)+' / 12 张'),
        tile('rare','','cria','稀有伙伴',Rare.headline(s)),
        tile('rush','','basket','赶集挑战',Rush.cleared(s)+' / 6 关 · '+Rush.stars(s)+' 颗星'),
        tile('trail','','dog',html(s.dog)+'寻宝',Trail.headline(s)),
        tile('puzzle','','well','旧镇修复师',Puzzle.count(s)+' / '+Puzzle.total+' 关'),
        tile('caravan','','carriage','商队远行',Caravan.count(s)+' / 4 条路线'),
        tile('stargaze','','scope','湖畔观星',Stargaze.count(s)+' / 8 幅星图'),
        tile('fishBook','','fishbook','鱼册',fish+' / '+F.fish.length+' 种'))+
      heading('home','田间与工坊街')+
      page(tile('ledger','','accounts','经营账本','收支和产量'),tile('materialShop','','brick','建材铺','高价补货，不占卖货加成'),
        tile('works','','lumberyard','山麓工场',Works.headline(s)),tile('gear','','waterCan','我的工具','洒水壶、镰刀和钓竿'),
        tile('ranch','','calf','风车牧场',Ranch.total(s)+' 只动物'),
        tile('terrace','','sunflower','云上梯田','已开 '+s.terrace.open+' 块 · 待收 '+Terrace.ripe(s)+' 株'),
        tile('wheat','','wheat','金穗麦坡','已开 '+Wheat.open(s)+' 垄 · 待收 '+Wheat.golden(s)+' 垄'),
        tile('workshop','','windmill','工坊与订单','已送出 '+Workshop.total(s)+' 单'),
        tile('shopfront','patisserie','patisserie','花冠蛋糕坊','烤一份小惊喜'),
        tile('orderBoard','','mail','邻居的订单','看看大家缺什么'),
        tile('warehouse','',Warehouse.icon(s),Warehouse.title(s),Warehouse.used(s)+' / '+Warehouse.capacity(s)+' 份'),
        tile('haul','',Haul.icon(s),Haul.title(s),Haul.left(s)?'今日还剩 '+Haul.left(s)+' 笔加成':'今天按原价继续卖'))+
      heading('city','从第一块砖到国王城堡')+
      btn('crown',item('crown')+'<span><b>国王城堡</b>'+small(Crown.found(s)?'城门已经打开':s.crown.parts.length+' / 6 道工序 · 已住满 '+Math.floor(Crown.elapsed(s)/Crown.day)+' 个现实日')+'</span>'+icon('arrow'),'garden-ribbon royal-link')+
      page(tile('castle','','hall',html(s.ranch.name),Ranch.castle(s).filter(Boolean).length+' / 6 座建筑'),
        tile('tiers','','storeVault','修缮册',Tiers.ready(s)?'可领 '+Tiers.ready(s)+' 份回礼':'查看升级收益'),
        tile('honors','','shield','我的纹章',Crown.medals(s)+' / 9 枚'),
        tile('charter','','pennant','星穗开拓册',Charter.title(s)))+
      heading('story','想记住的日子')+
      btn('lake',item('boat')+'<span><b>湖上有星光'+mark(lake)+'</b>'+small(Lake.title(s)+(lake?' · 有新信':''))+'</span>'+icon('arrow'),'garden-ribbon lake-link')+
      btn('garden',item(Garden.tree(s))+'<span><b>等一树花开'+mark(news.garden)+'</b>'+small(html(Garden.title(s))+(news.garden?' · 有新信':''))+'</span>'+icon('arrow'),'garden-ribbon')+
      page(tile('mail','','mail','来信'+mark(unread),unread?unread+' 封没拆':'信箱'),tile('story','','lantern','点亮溪桥',R.lit(s)?'桥上有灯了':'朋友们的心愿'),
        tile('travelAlbum','','camera','旅途相册','翻看明信片'),tile('album','','camera','拾光簿','山谷里的第一次'),
        tile('seasons','','dog','我们的四季'+mark(fresh),fresh?'有新的画':pictures?pictures+' 张画':'和'+html(s.dog)+'去散步'),tile('photo','','camera','留影','收好此刻的风景'))+
      '<h3>想记住的事</h3><div class="memories">'+(events||text('去摘下第一颗番茄，或在路旁捡一束花吧。'))+'</div>','wide-page');
  }
  const cardPath=i=>'assets/keepsake-'+H.seasons[i].id+'.webp';
  function seasons(){
    const which=F.season(s.day),m=H.seasons[which],waiting=!s.keepsakes[which];
    const gallery=H.seasons.map((a,i)=>{
      const day=s.keepsakes[i],hint=day?'第 '+day+' 天'+(H.unread(s,i)?' · 新画':''):a.hint;
      const cover=day?'<img src="'+cardPath(i)+'" alt="'+a.name+'">':'<i>'+item(a.item)+'</i>';
      return btn('keepsake',cover+'<span><b>'+a.season+' · '+a.name+'</b>'+small(hint)+'</span>','leaflet '+(day?'filled':'empty'),i,!day);
    }).join('');
    const ready=which!==0||s.weather==='sun';
    const hint=which===0&&s.minute<1110?'萤火虫还要等'+F.realTime(1110-s.minute):m.action;
    const walk=waiting?(ready?btn('seasonWalk',hint,'primary'):btn('weather','看看哪天放晴','primary')):'';
    const intro=s.keepsakes.every(Boolean)?'翻到最后一页才发现，四张画里，它都离我那么近。':
      '和'+html(s.dog)+'一起过的日子，慢慢就攒成了一本画册。错过的季节，明年还会来。';
    show('seasons','我和'+s.dog+'的四季',text(intro)+controls(walk,btn('journal','回到手记'))+
      '<div class="leaflets">'+gallery+'</div>','wide-page');
  }
  function keepsake(id){
    const i=Number(id),m=H.seasons[i],day=s.keepsakes[i];
    if(!day||!m)return;
    F.addOnce(s.lettersRead,'keepsake-'+i);
    const local=location.protocol==='file:';
    const link=local?' target="_blank" rel="noopener"':' download="晚风谷-'+m.season+'-'+m.name+'.webp"';
    show('keepsake',m.name,'<figure><img class="postcard" src="'+cardPath(i)+'" alt="'+m.name+'">'+
      '<figcaption>'+F.seasonName(day)+' · 第 '+day+' 天</figcaption></figure>'+
      text(html(m.words(s.dog)))+
      controls(btn('seasons','翻翻画册'),'<a class="primary download" href="'+cardPath(i)+'"'+link+'>'+(local?'打开原画':'保存画片')+'</a>')+
      small(local?'打开原画后，可以右键另存。':'也可以长按画片保存。'),'wide-page');
    save();
  }
  function seasonWalk(){
    const i=F.season(s.day),m=H.seasons[i];
    if(i===0&&s.weather!=='sun'){weather();return}
    nextAt(m.place,()=>{
      close();
      if(i===0){
        if(s.minute<1110){flash('萤火虫傍晚六点半才来。离那时还有'+F.realTime(1110-s.minute)+'。');return}
        rest('porch');return;
      }
      if(i===2){S.fetchBall();Nature.play('seed');return}
      const a=S.finds.find(f=>f.id===m.key);
      if(a)way('find',a.key);
      else flash('今天路边的'+name(m.key)+'已经摘完了，明天再来看看。');
    });
  }
  function album(){
    const memories=[
      ['firstHarvest','tomato','第一篮菜'],['plant','seed','种下希望'],['chick','chick','毛茸茸的新邻居'],['handFed','maize','分你一口'],['pet','dog',html(s.dog)+'的信任'],
      ['trade','coin','第一笔收入'],['field','axe','自己的田'],['sty','wood','屋后有了新家'],['dig','truffle','鼻尖的秘密'],
      ['firstMilk','cow','还温热的牛奶'],['firstFleece','sheep','第一捆羊毛'],['catNap','cat','窗边的午觉'],
      ['oldTree','sapling','门后的苹果树'],['treeBow','youngTree','风的颜色'],['firstBlossom','blossom','一树花开'],
      ['gardenFruit','redTree','第一对苹果'],['treeLetter','mail','一年后的信'],
      ...Requests.cakes.map(k=>['cake-'+k,k,Workshop.labels[k]]),
      ['firstDuckEgg','duckEgg','第一枚青壳鸭蛋'],['localPen','henHouse','用了自家木料'],['worksPride','sawmill','四样自己造'],
      ['royalGate','crown','打开王城大门'],['royalSupper','palace','第一场王城晚宴'],
      ['lakeDoor','boat','老船屋开门'],['starParty','paperBoat','湖上有星光'],['lakeYear','jar','四季船票'],
      ['castleParty','hall','城堡的第一场宴会'],['goldenHook','lure','老乔的金钩'],['boatTrip','swan','和天鹅同行'],
      ['letter','letter','水里的来信'],['boot','boot','另一只在哪儿'],['lanternNight','lantern','点亮溪桥'],
      ...F.friends.map(id=>['supper-'+id,'pan','和'+guest(id)+'一起吃饭'])
    ];
    const tags=memories.map(([id,pic,caption])=>'<div class="keepsake '+(s.album.includes(id)?'':'unknown')+'">'+item(pic)+small(caption)+'</div>').join('');
    show('album','拾光簿',text('村里的日子不用赶。以后再来看，纸上会多出一些颜色。')+
      '<div class="keepsakes">'+tags+'</div>'+controls(btn('journal','回到手记'),btn('photo','给今天拍照','primary')),'wide-page');
  }
  function story(){
    const goal=(k,title,ok,desc,action)=>row(item(k),title+(ok?' '+pill('准备好了'):''),desc,ok?'':action);
    const wood=s.flags.includes('timber'),pie=s.recipes.includes('pie'),fish=s.fishBest.sunfish>0;
    const lit=R.lit(s),near=s.place==='brook';
    const message=lit?'每到黄昏，桥上的灯都会亮。还可以再约一次大家。':
      '大家想在溪桥办一场小小的灯会。你愿意一起来吗？什么时候准备好都行。';
    const goals=goal('wood','给灯架备好木料',wood,wood?'奥托正拿木尺比划。':'木匠铺要 5 份，背篓里有 '+F.available(s,'wood')+' 份。',
        s.place==='village'?btn('timber','交木料','primary','',F.available(s,'wood')<5):go('village','去镇上'))+
      goal('pie','为灯会试烤一次苹果派',pie,'薇拉的方子用两颗苹果和一份面粉。',btn('tryPie','看食谱'))+
      goal('sunfish','让老乔看看晚霞鱼的模样',fish,fish?'鱼册里已经画下来了。':
        '谷里 16:30 至 20:15，用甜玉米试试，放流也算。<br>本地时间 · '+localWindow('dusk'),btn('sunset','去溪边'));
    show('story','点亮溪桥',text(message)+(lit?'':goals)+
      (R.ready(s)?(R.festival(s)?controls(btn('close','一起看灯','primary')):text('点灯时间（本地） · '+localWindow('bridge'))+controls(near?
        btn('party',!R.bridgeTime(s)?'谷里 19:45 开始点灯':s.guest?'朋友还在家里等你':'请朋友们来点灯','primary','',!R.canLight(s)):go('brook','去溪桥点灯','primary'))):text('不必一次做完。已经准备好的东西会留下来。'))+
      controls(btn('journal','回到手记','sub'),btn('friends','见见邻居','sub')),'wide-page');
  }
  function party(){
    if(!R.lightBridge(s))return;
    close();S.stop();S.showLights();sync();Nature.play('bell');setTimeout(()=>Nature.play('welcome'),780);
    view();flash('晚风吹过溪面，朋友们一盏盏点亮了灯。',3200);
  }
  function bookRow(id){
    const len=s.fishBest[id],caption=len?'最长 '+len+' 厘米':'尚未遇见';
    return '<div class="species '+(len?'':'unseen')+'">'+item(id)+'<div><b>'+name(id)+'</b> '+small(caption)+text(A.species[id][6])+'</div></div>';
  }
  function fishBook(tab='fish'){
    const count=F.fish.filter(k=>s.fishBest[k]).length;
    const log=s.fishingBook.map(o=>row(item(o.id),name(o.id)+' · '+o.cm+' 厘米 · '+A.weightLabel(o.g),
      '第 '+o.day+' 天　'+A.spots[o.spot].name,pill(o.kept?'带回':'放流'))).join('');
    show('fishBook-'+tab,'溪流鱼册 · '+count+' / '+F.fish.length,text(A.awardText(s))+text('抛竿 '+s.casts+' 次　钓获 '+s.fishCount+' 尾　放流 '+s.released+' 尾')+
      (Fishing.active()?'':controls(btn('daily','今日鱼单')))+tabs('fishTab',[['fish','溪鱼图鉴'],['records','近 16 次钓获']],tab)+
      (tab==='fish'?'<div class="speciesGrid">'+F.fish.map(bookRow).join('')+'</div>':log||text('下次来时，希望这里有你和溪水的故事。'))+
      (s.flags.includes('bottle')?strip('letter','捡到的漂流瓶',A.catches.letter.text):'')+
      controls(btn('fishHelp','怎样看漂'),btn('close',Fishing.active()?'继续钓鱼':'合上鱼册','primary')),'wide-page');
  }
  function fishHelp(){
    show('fishHelp','老乔教你钓鱼',
      text('抛竿不限次数。每处每天能带走 5、8、12 或 16 条鱼，放流不占名额。集齐 16 种，老乔送一枚金钩徽章和 180 金币。')+
      strip('tackle','先选饵，再选落点','点水面抛竿。靠近对岸水深，脚边水浅。时间、季节、天气、钓点和鱼饵都会影响鱼情。')+
      strip('float','轻点是试饵，别着急','漂忽然没进水里、横着跑，或一下顶高时，按下水面或提竿键。太早太晚都有可能空手。')+
      strip('reel','按住收线，松开放线','鱼往外冲，拉力快到红色就松手。力道小了继续按。一直绷着会断，松得太久也会跑鱼。电脑可用空格。')+
      text('有时饵会被偷吃，也可能钩上意想不到的东西。打开鱼册或帮助会暂停收线，谷里的钟照常走。')+
      '<h3>等鱼咬钩时</h3>'+tabs('floatMode',[['guide','提醒我提竿'],['watch','自己看漂']],s.flags.includes('watchFloat')?'watch':'guide')+
      text('自己看漂时，碰饵和咬钩只看水面。提竿后仍会显示线的松紧。')+
      controls(btn('fishBook','看看鱼册'),btn('close','知道了','primary')),'wide-page');
  }
  function chooseSpot(){
    const body=Object.entries(A.spots).map(([k,p])=>row(item(k==='dock'?'float':k==='bridge'?'lure':'fly'),p.name,p.hint+'　今天还能带走 '+A.left(s,k)+' / '+A.limit(s,k)+' 条',controls(btn('pier','升级钓位','soft',k),btn('fish',!A.left(s,k)?'钓了放流':p.place===s.place?'下竿':'去钓','primary',k)))).join('');
    show('spots','今天在哪儿钓？',body+controls(btn('daily','今日鱼单'),btn('fishHelp','怎样看漂'),btn('fishBook','翻翻鱼册')));
  }
  function startRecipe(id){
    if(!L.dishIds.includes(id))return;
    recipe=id;fish='';step=0;showRecipe();
  }
  const gardenBook=GardenBook.create(ui,()=>s,()=>actions);
  const guide=()=>({...ui,s,journal,kingsHome,visit:kingVisit,leaveTour:()=>KingVisit.exit(),
    action:(k,v)=>actions[k]?.(v),tourList:place=>KingGuide.list(guide(),place),compare:key=>KingGuide.open(guide(),key)});
  function kingVisit(place){
    if(!KingVisit.active()&&!ui.prepareTour())return;
    KingVisit.open(guide(),place);
  }
  function kingsHome(){
    if(KingVisit.active())KingVisit.exit();
    const q=KingGuide.items(s),ready=q.filter(v=>v.complete).length;
    const pins=Object.entries(KingGuide.sections).map(([id,label])=>{
      const group=q.filter(v=>v.place===id),built=group.filter(v=>v.complete).length;
      const k=id==='street'?'patisserie':Valley.places[id].icon;
      return btn('kingVisit',item(k)+'<span>'+label+small(group.length?'已达成 '+built+' / '+group.length:'去走走')+'</span>','king-destination',id);
    }).join('');
    const order=['kingdom','throne','garden','yard','cottage','meadow','ranch','works','street','terrace','wheat','wood','brook','village','lake'];
    const hot=order.map(k=>'<button aria-label="参观'+KingGuide.sections[k]+'" data-act="visitPicture" data-id="'+k+'"></button>').join('');
    show('kingsHome','国王的家','<div class="king-wall"><img alt="满级庄园十五景，点任意一幅去参观" src="assets/kings-home.webp"><div>'+hot+'</div></div>'+
      controls(btn('kingVisit','从城门出发 '+icon('arrow'),'primary','kingdom'),'<a href="assets/kings-home.webp" target="_blank" rel="noopener" class="soft king-large">看大图</a>')+
      '<div class="king-index"><span>我的家园 · 已达成 '+ready+' / '+q.length+' 项</span>'+btn('kingList','对照全部','soft')+'</div>'+
      '<div class="king-destinations">'+pins+'</div>'+
      '<p>点实景里的房子、菜地和动物，看看自己家还差什么。参观不带走物品，也不会改变自己的季节、时钟和建造进度。</p>','royal-map');
  }
  const reunion=Reunion.create(ui,()=>s);
  const actions={
    kingsHome,kingVisit,visitPicture:kingVisit,kingList:()=>KingGuide.list(guide(),'all'),
    ...Coast.actions(ui,()=>s),...Rare.actions(ui,()=>s),
    ...LakeBook.create(ui,()=>s,()=>actions),...RanchBook.create(ui,()=>s,()=>actions),
    ...WheatBook.create(ui,()=>s,()=>actions),
    ...TerraceBook.create(ui,()=>s,()=>actions),...WorkshopBook.create(ui,()=>s,()=>actions),
    ...Angling.piers(ui,()=>s,()=>actions),...TiersBook.create(ui,()=>s,()=>actions),
    ...Yearbook.book(ui,()=>s,()=>actions),...Homecoming.book(ui,()=>s),
    bookJump(id){document.getElementById('book-'+id)?.scrollIntoView({block:'start'})},
    ...Trail.book(ui,()=>s,()=>actions),
    ...Requests.book(ui,()=>s),...Crown.book(ui,()=>s),...Caravan.book(ui,()=>s),puzzle:()=>Puzzle.open(guide()),
    ...Outlook.book(ui,()=>s,()=>actions),...Ledger.book(ui,()=>s,()=>actions),...Works.book(ui,()=>s,()=>actions),...Gear.book(ui,()=>s,()=>actions),
    ...Hopes.book(ui,()=>s,()=>actions),
    ...WarehouseBook.create(ui,()=>s,()=>actions),
    ...Visiting.create(ui,()=>s,()=>actions),...Charter.create(ui,()=>s,()=>actions),
    rush:()=>Rush.open(guide()),
    stargaze:()=>Stargaze.open(guide()),travelAlbum:()=>Postcard.album(guide()),
    street:()=>nextAt('ranch',()=>{close();Countryside.toggle();S.refresh(true);sync();flash(Countryside.street?'工坊街 · 点房子进门':'回到风车牧场')}),
    boatRide(){
      if(!s.lake.opened){actions.lake();return}
      F.record(s,'boatTrip','和'+s.dog+'坐上木船，跟着一只小天鹅绕了半圈。');
      rest('boat');
    },
    ...gardenBook,...Pasture.book(ui,()=>s),spots:chooseSpot,
    places,route,map,weather,bed,bag,quotes,manor,pig,clear,dog:pet,coop,friends,friend,table,mail,openMail,journal,story,album,party,seasons,keepsake,seasonWalk,
    quietHome:()=>nextAt('cottage',view),
    sky(k){if(k!=='rain'&&k!=='sun')return;s.weather=k;if(k==='rain')for(const p of s.plots)if(p&&!F.ripe(p))p.watered=true;close();sync();flash(k==='rain'?'窗外飘起了'+F.skyName(s)+'。':'天放晴了。')},
    travel:id=>travel(id),sit:rest,
    context(){
      ({coast:actions.coast,yard:()=>seeds(),cottage:mealList,meadow:manor,village:()=>market(),wood:chooseSpot,brook:chooseSpot,garden:gardenBook.garden,lake:actions.lake,ranch:Countryside.street?actions.workshop:actions.ranch,terrace:actions.terrace,wheat:actions.wheat,kingdom:actions.crown,throne:actions.royalHall,works:actions.works})[s.place]();
    },
    find:id=>way('find',id),approach:id=>way('talk',id),
    seeds:()=>seeds(),plant(id){
      const [lo,hi]=W.plotRange(s),i=plot<0?s.plots.findIndex((p,k)=>k>=lo&&k<hi&&!p):plot;
      if(i<lo||i>=hi||s.plots[i])return;
      close();bedAction(i,id);
    },
    ...Haul.book(ui,()=>s,()=>actions),
    carry(){s.carry=!s.carry;close();sync();flash(s.carry?'带上'+Haul.title(s)+'，出发。':'把'+Haul.title(s)+'放下，货单还在。')},
    keep:k=>reserveItem(k,1),unkeep:k=>reserveItem(k,-1),
    tab:market,toMarket:k=>market(k||'sell'),qty(n){marketQty=+n;market(stockTab)},
    sell:k=>sell(k),sellOne:k=>sell(k,1),sellCheck,
    buy(k){
      if(s.place!=='village'||!F.buy(s,k,marketQty))return;
      Nature.play('coins');market(stockTab);sync();flash('买到了 '+marketQty+' 份'+name(k)+(F.crops.includes(k)?'种子':'')+'。',1300);
    },
    build(k){
      if(s.place==='village'&&H.build(s,k)){
        Nature.play('chop');market('build');sync();flash(H.buildingName(s,k)+'已经送到'+title(H.items[k].place)+'。');
      }
    },
    decor(k){
      const price=12+16*s.decor;
      if(s.place!=='village'||s.decor!==+k||s.decor>=3||s.coins<price)return;
      s.coins-=price;s.decor++;Nature.play('coins');market('build');sync();flash('回到院里就能看见。');
    },
    visitBuilt:building,useBuilt(k){
      const x=H.collect(s,k);
      if(!x){flash(k==='well'?'没有需要浇水的菜。':k==='hive'&&!s.pickedHoney&&!Warehouse.free(s)?'仓库满了，蜂蜜还在蜂箱里。':'今天已经收过啦。');return}
      close();sync();Nature.play(k==='well'?'water':'harvest');
      flash(k==='well'?'浇好了 '+x+' 块地。':k==='hive'?'收下一罐带花香的蜂蜜。':'收到两粒'+name(x)+'种子。');
    },
    hoe(){
      if(!F.canClear(s))return;
      const [x,y]=S.plots[s.place==='yard'?s.yardPlots:6+s.cleared];close();S.go(x-28,y+80,()=>{
        if(F.clearField(s)){S.work();Nature.play('chop');S.text(x,y-66,'新菜畦');sync()}
      },1);
    },
    seePig:pig,seeCoop:coop,feedBarn,
    dig(){
      if(s.place!=='ranch')return;
      const a=s.bag.mushroom,b=s.bag.truffle;
      if(!F.dig(s)){flash('仓库空间不够，菌子还在猪窝旁。');return}
      const n=s.bag.mushroom-a,k=s.bag.truffle-b;
      close();sync();Nature.play('harvest');
      flash('小猪找到了'+[n?n+' 朵牛肝菌':'',k?k+' 颗黑松露':''].filter(Boolean).join('和')+'。');
    },
    offer,feed:()=>offer('grain'),trough,
    saveMeal(id){
      if(atBarn(feeding)&&F.setAside(s,feeding,id)){trough(feeding);sync();Nature.play('seed')}
    },
    backMeal(who){if(atBarn(who)&&F.takeBack(s,who)){trough(who);sync()}},
    collect(){
      if(s.place!=='ranch')return;
      const n=F.collect(s);
      if(n){close();sync();Nature.play('egg');flash('鸡蛋入库 '+n+' 枚。'+(Ranch.eggCount(s)?'剩下的还在鸡舍。':''))}
      else if(!Warehouse.free(s))flash('仓库满了，鸡蛋还在鸡舍。');
    },
    pat(){close();S.pat()},call(){close();S.call();flash(s.dog+'，过来。')},ball(){close();S.fetchBall();Nature.play('seed')},
    sniff(){close();S.sniff(()=>sync())},
    meet(id){
      if(!id)return reunion.meet();
      const place=R.where(s,id);if(place)nextAt(place,()=>way('talk',id));
    },
    exchange(id){
      if(R.trade(s,id)){Nature.play('harvest');talk(id);sync();flash('收下了'+guest(id)+'送来的'+name(L.offer(s,id)[1])+'。')}
    },
    gift(id){
      const a=R.gift(s,id);if(!a)return;Nature.play('harvest');close();sync();
      flash('收到'+Object.entries(a).map(([k,n])=>name(k)+' × '+n).join('、')+'。');
    },
    invite(id){
      if(R.invite(s,id)){
        sync();show('invited','多摆一双碗筷',text(guest(id)+'会在家里等你，今天记得一起吃饭。')+controls(btn('close','再逛一会儿'),btn('cook','一起回家','primary')));
      }
    },
    outing(){if(R.arrange(s)){close();sync();flash('明早去白桦钓台，老乔会等到中午。',2800)}},
    cook:mealList,recipe:startRecipe,useFish(k){if(L.edible.includes(k)&&s.bag[k]){fish=k;showRecipe()}},
    cookStep,moreFood(){close();mealList()},
    timber(){if(R.timber(s)){Nature.play('chop');story();sync()}},
    tryPie:()=>nextAt('cottage',()=>startRecipe('pie')),
    sunset(){nextAt('brook',chooseSpot)},
    floatMode(mode){
      if(mode==='watch')F.addOnce(s.flags,'watchFloat');
      else s.flags=s.flags.filter(f=>f!=='watchFloat');
      save();fishHelp();
    },
    fishBook:()=>fishBook(),fishTab:fishBook,fishHelp,fish(id){
      if(!A.spots[id])return;
      nextAt(A.spots[id].place,()=>way('fish',id));
    }
  };
  return {bind,guide,actions,seeds,pet,market,weather,talk,building,fishBook,fishHelp,journalNews};
}
window.Panels={create};
})();
