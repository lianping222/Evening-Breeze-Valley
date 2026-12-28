// 山谷的手绘菜单。只在打开页面或执行动作时生成，不在画面循环里创建按钮。
(() => {
'use strict';
const F=Farm,W=Valley,L=Life,H=Hearth,R=Friends,A=Angling,S=Scene;
function create(ui){
  const {$,icon,html,item,row,btn,controls,show,close,flash,save,travel,way,rest,view,bedAction,sleep,sync,
    beginFishing,tableScene,photo,waitUntil,help,menu}=ui;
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
  const tile=(act,k,pic,label,muted='',cls='')=>btn(act,item(pic)+'<span>'+label+(muted?small(muted):'')+'</span>','tile '+cls,k);
  const nextAt=(place,act)=>{if(s.place===place)act();else travel(place,act)};
  const avatar=(id)=>'<canvas class="neighbor" data-character="'+R.kind(s,id)+'"></canvas>';
  const guest=id=>html(F.friend(s,id));
  const moveIn=(id,tab)=>nextAt(id,()=>market(tab));
  const near=()=>S.people.length?'<div class="tiny-friends">'+S.people.map(o=>btn('approach',guest(o.id),'soft',o.id)).join('')+'</div>':'';

  function map(){
    const coords={yard:[21,79],meadow:[18,36],wood:[47,36],garden:[29,14],village:[82,49],brook:[55,76]};
    const pins=Object.entries(coords).map(([id,[x,y]])=>{
      const isHere=s.place===id;
      return '<div class="pin" style="left:'+x+'%;top:'+y+'%">'+btn('travel',(isHere?'<i></i>':'')+title(id),'map-label '+(isHere?'here':''),id)+'</div>';
    }).join('');
    const line='<div class="map-foot">'+go('cottage',item('house')+' 回小屋')+
      '<span>现在在'+title(s.place)+'　·　'+F.clock(s)+'</span>'+btn('places',item('compass')+' 附近')+'</div>';
    const addresses=F.places.map(k=>tile('travel',k,W.places[k].icon,title(k),k===s.place?'你在这里':'')).join('');
    show('map','晚风谷','<div class="county">'+pins+'</div>'+line+'<div class="map-list">'+addresses+'</div>','atlas-page');
  }
  function places(){
    let body='<div class="tiles">'+W.signs(s).map(q=>tile('way',q.key,q.icon,q.label||({sit:'坐一会儿',mail:'读信',clock:'钟楼',treeBook:'园名木牌'})[q.kind]||Garden.paths[q.arg]?.gift||'看看')).join('');
    if(s.place==='garden')body+=tile('wild','','hare','林间访客');
    if(s.place==='meadow')body+=tile('pasture','','cow','牧场伙伴');
    if(s.place==='yard'||s.place==='meadow')body+=tile('seeds','','seedBag','播种');
    body+=s.buildings.filter(k=>H.ids.includes(k)&&H.items[k].place===s.place).map(k=>tile('visitBuilt',k,k,html(H.buildingName(s,k)))).join('');
    if(s.place==='brook')body+=tile('story','','lantern','点亮溪桥');
    body+='</div>';
    if(S.finds.length)body+='<h3>路旁的发现</h3><div class="tiles smallTiles">'+S.finds.map(o=>tile('find',o.key,o.id,name(o.id))).join('')+'</div>';
    show('places',title(s.place),text(W.places[s.place].desc)+body+near()+controls(btn('map','展开地图'),btn('close','随便走走','primary')),'wide-page');
  }
  function weather(){
    const dishes=H.craving(s);
    const timeOptions=[[720,'中午'],[1050,'傍晚'],[1245,'星夜']].filter(([m])=>s.minute<m);
    const forecast=Array.from({length:4},(_,i)=>{
      const day=s.day+i,sky=i===0?F.skyName(s):F.skyFor(day);
      return '<div class="day-tag">'+small(i===0?'今天':i===1?'明天':'第 '+day+' 天')+'<i>'+icon(sky.includes('雪')?'snow':sky.includes('雨')?'rain':sky==='星夜'?'moon':'sun')+'</i><b>'+sky+'</b>'+small(F.isFair({day})?'赶集日':F.seasonName(day))+'</div>';
    }).join('');
    show('weather',F.seasonName(s.day)+' · 第 '+s.day+' 天',text(F.clock(s)+'　'+title(s.place)+'　·　这一季的第 '+F.dayOfSeason(s.day)+' / 12 天')+
      '<div class="forecast">'+forecast+'</div>'+
      strip(dishes,H.moodName(s)+'的一天','想吃'+L.dishes[dishes].name+'。'+(s.full?'接下来 '+s.full+' 次收菜，每次多一份。':'做顿饭，收菜时还有点余力。'))+
      controls(...timeOptions.map(([m,n])=>btn('waitUntil','等到'+n,'soft',m)),btn('bed','去休息','primary'))+
      '<h3>山谷里的时间</h3>'+tabs('pace',[['0.5','悠悠'],['1','平常'],['2','轻快']],String(s.pace))+
      text('游玩时，现实 1 秒走 '+s.pace+' 分钟。菜单打开时暂停。')+
      btn('flow',s.flow?'离开后按现实时间走　✓':'离开后暂停时间','soft wide')+
      '<details><summary>今天想换个天气</summary>'+controls(btn('sky',icon('sun')+' 放晴','soft','sun'),btn('sky',icon(F.season(s.day)===2?'snow':'rain')+(F.season(s.day)===2?' 小雪':' 小雨'),'soft','rain'))+
      text('只改今天，明天仍按预报。')+'</details>','wide-page');
  }
  function bed(){
    show('bed','睡个好觉',strip('bed','明天 '+F.skyFor(s.day+1)+' · 06:30 起床',F.isFair({day:s.day+1})?'明天镇上赶集。':'庄稼过夜就会成熟，鸡窝里会有新蛋。')+
      (s.guest?text(guest(s.guest)+'还在等你吃饭。今天没吃上，下回还可以再约。'):'')+
      (s.outing===s.day+1?text('明早和老乔约在白桦钓台。'):'')+
      controls(btn('weather','看预报'),btn('sleep','睡到明早','primary'))+controls(btn('close','再逛一会儿','sub')));
  }
  function postcard(url){
    const caption=F.seasonName(s.day)+' · 第 '+s.day+' 天　'+F.clock(s)+'　'+title(s.place);
    show('photo','给今天留张照片','<figure><img class="postcard" alt="山谷留影" src="'+url+'"><figcaption>'+caption+'</figcaption></figure>'+
      '<a class="primary download" href="'+url+'" download="晚风谷-'+s.day+'-'+s.place+'.jpg">保存照片</a>'+text('也可以长按照片保存。只保存在自己的设备上。'),'wide-page');
  }

  function seeds(index=-1){
    const [lo,hi]=W.plotRange(s);plot=Number(index);
    const open=s.plots.slice(lo,hi).some(p=>!p);
    const body=F.crops.map(k=>row(item(k),name(k)+' × '+s.seeds[k],
      '约 '+F.data[k].time+' 分钟成熟 · 今日每份 '+F.price(s,k)+' 金币'+(k==='maize'?small('剥下来喂鸡，也能给小猪吃。'):''),
      s.seeds[k]?btn('plant','播种','primary',k,!open):btn('toMarket','去补种','soft','buy'))).join('');
    show('seeds',plot<0?'种子袋':'这一畦，种点什么？',body+
      text(open?'雨雪会浇好菜地。不浇水也会成熟。':'这里暂时没有空地。')+
      controls(btn('toMarket','买种子','soft','buy'),s.place==='meadow'&&s.cleared<4?btn('clear','再开一畦'):go('meadow','看看屋后')));
  }
  const trend=(k,shop=false)=>{
    const now=F.quote(s.day,k,shop),was=F.quote(Math.max(1,s.day-1),k,shop),n=now-was;
    return '<span class="priceChange '+(n>0?'up':n<0?'down':'')+'">'+(!n?'持平':n>0?'↑ '+n:'↓ '+(-n))+'</span>';
  };
  const quote=(k,buy=false)=>F.quote(s.day,k,buy)+' 金币 '+trend(k,buy);
  function quotes(){
    const list=[...new Set(['pork','grain',...F.crops,'egg',...F.fish,...F.ids])];
    show('quotes','钟楼下的行情',text('第 '+s.day+' 天 · '+(F.isFair(s)?'赶集日，农产和渔获已加价':'箭头表示比昨天贵或便宜多少'))+
      '<div class="quote-grid">'+list.map(k=>{
        const buying=k==='grain'||F.supplies.includes(k);
        return '<div class="quote-card">'+item(k)+'<div><b>'+name(k)+'</b>'+small((buying?'买入 ':'卖出 ')+quote(k,buying))+'</div></div>';
      }).join('')+'</div><div class="sticky-foot">'+btn('toMarket',s.place==='village'?'去摊位':'去镇上逛逛','primary','sell')+'</div>','wide-page');
  }
  function bag(){
    const ids=F.ids.filter(k=>s.bag[k]>0),total=ids.reduce((n,k)=>n+F.available(s,k),0);
    let body=strip('creel','背篓里有 '+total+' 份，今日值 '+F.value(s)+' 金币','留在家的菜可以做饭，卖菜、交换和喂动物都不会动它。');
    body+=ids.map(k=>{
      const held=s.kept[k];
      return row(item(k),name(k)+' × '+s.bag[k],'卖价 '+quote(k)+small('带走 '+F.available(s,k)+'，留在家 '+held),
        '<div class="counts">'+btn('unkeep','−','qty',k,!held)+btn('keep','留一份','hold',k,!F.available(s,k))+'</div>');
    }).join('')||text('篮子还是空的。去院子摘菜，或沿着小溪走走。');
    body+='<div class="sticky-foot">'+controls(btn('carry',s.carry?'放下背篓':'背起竹篓'),btn('toMarket',s.place==='village'?'卖收成':'去赶集','primary','sell'))+'</div>'+
      text('种子袋　'+F.crops.map(k=>name(k)+' '+s.seeds[k]).join('　'))+
      strip('grain','家里的混合饲料 × '+s.granary.stock,'食槽里还备了 '+s.granary.hen.length+' 天鸡粮'+(s.pig?'、'+s.granary.pig.length+' 天猪粮':'')+'。整篓卖出也会留下口粮。');
    show('bag','我的背篓',body,'wide-page');
  }
  function sellRows(){
    return F.ids.filter(k=>s.bag[k]).map(k=>{
      const held=s.kept[k],n=F.available(s,k);
      return row(item(k),name(k)+' × '+n,'每份 '+quote(k)+(held?small('另有 '+held+' 份留在家'):''),
        n?'<div class="counts">'+btn('sellOne','卖 1','soft',k)+btn('sell','卖 '+n+' 份','primary',k,n===1)+'</div>':btn('bag','留在家'));
    }).join('')||text('背篓还空着。可以去隔壁买种子，或逛逛木匠铺。');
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
    if(tab==='sell')body=sellRows()+'<div class="sticky-foot">'+controls(btn('bag','留点做饭'),btn('sellCheck','整篓卖出 · '+F.value(s)+' 金币','primary','',!F.value(s)))+'</div>';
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
    if(tab==='livestock'){
      const n=s.hens+s.chicks.length;
      body=row(item('chick'),'小鸡 · 14 金币','跟着母鸡觅食，过三个清晨长大。',btn('adopt',n>=5?'已满':'带回家','primary','baby',n>=5||s.coins<14))+
        row(item('hen'),'母鸡 · 28 金币','每天一枚蛋。鸡舍 '+n+' / 5。',btn('adopt',n>=5?'已满':'带回家','primary','hen',n>=5||s.coins<28))+
        row(item('pig'),'小猪 · 22 金币','小猪会在屋后找菌子，住熟了会找松露。',s.sty?btn('bringPig',s.pig?'已入住':'带回家','primary','',!!s.pig||s.coins<22):btn('seePig','去搭窝'))+
        row(item('grain'),'混合饲料 · '+F.priceIn(s,'grain')+' 金币','鸡群爱甜玉米，小猪爱胡萝卜。忙时也能直接买饲料。',btn('tab','去杂货摊','soft','store'))+
        row(item('cow'),'奶牛、绵羊和橘猫','接回家，或带来羊毛换些金币。',btn('pasture','去看看'))+
        text('小动物会自己觅食，出门几天也不会挨饿。猪排由镇上的杂货摊供应。');
    }
    if(tab==='build'){
      body=strip('axe','带着 '+F.available(s,'wood')+' 份木料','林子里的木料可以捡，杂货摊上也有。')+
        H.ids.map(k=>{
          const a=H.items[k],own=s.buildings.includes(k);
          return row(item(k),html(H.buildingName(s,k))+' · '+title(a.place),a.text+small(own?'已经建好':a.price+' 金币'+(a.wood?' · 木料 '+a.wood+' 份':'')),
            own?go(a.place,'看看'):btn('build','添置','primary',k,s.coins<a.price||F.available(s,'wood')<a.wood));
        }).join('')+
        decor.map((n,i)=>row(item(['daisies','roseGate','lantern'][i]),n,s.decor>i?'已经装点好':s.decor===i?'沿着篱笆布置':'先添置'+decor[i-1],
          btn('decor',s.decor>i?'已拥有':(12+i*16)+' 金币','soft',i,s.decor!==i||s.coins<12+i*16))).join('')+
        controls(btn('story','溪桥灯会'),btn('seePig','屋后的猪窝'));
    }
    show('market-'+tab,'钟楼集市 · '+s.coins+' 金币',nav+text(line,'marketInfo')+body+
      controls(btn('quotes','看行情','sub'),btn('map','离开集市','sub')),'wide-page market-page');
  }
  function sell(k,n){
    if(s.place!=='village')return;
    const value=F.sell(s,k,n);
    if(value){Nature.play('coins');market('sell');flash('收到了 '+value+' 枚金币。',1450);sync()}
  }
  function sellCheck(){
    show('sellCheck','把整篓卖掉吗？',strip('hamper','共 '+F.value(s)+' 金币','包括带着的木料、鱼和买来的食材。留在家的东西都还在。')+
      controls(btn('bag','再留几份'),btn('sell','确认卖出','primary','all')));
  }

  function manor(){
    show('manor','屋后的小庄园',strip('house','小院 6 畦 · 屋后 '+s.cleared+' / 4 畦','木料 '+F.available(s,'wood')+' 份 · 已添置 '+s.buildings.length+' 件家当')+
      '<div class="tiles">'+tile('seePig','','pig',s.sty?'看看猪窝':'搭个猪窝')+tile('toMarket','build','axe','去木匠铺')+
      tile('clear','','seed',s.cleared===4?'菜地开好了':'开一块地')+tile('seeds','','seedBag','种菜')+
      s.buildings.filter(k=>H.ids.includes(k)).map(k=>tile('visitBuilt',k,k,html(H.buildingName(s,k)),title(H.items[k].place))).join('')+
      '</div>'+controls(btn('map','看看地图'),btn('places','在附近走走','primary')),'wide-page');
  }
  function clear(){
    if(s.place!=='meadow'){nextAt('meadow',clear);return}
    if(s.cleared===4){seeds();return}
    show('clear','给春天留块地',strip('axe','屋后的第 '+(s.cleared+1)+' 畦菜地','翻开草皮，捡走石头。自己的地，什么时候想开就开。')+
      controls(btn('close','先歇歇'),btn('hoe','动手翻地','primary')));
  }
  // 只在玩家明确选择时从背篓拿菜。每个食槽一格对应明早起的一天。
  function feedPanel(who){
    const hens=who==='hen',meal=s.granary[who+'Meal'],q=s.granary[who];
    const today=meal?'今天添了'+name(meal)+'。':hens?'一份够整群吃一天。':'胡萝卜是它的最爱。';
    const now=meal?strip(meal,today,hens?'鸡蛋留在窝里，随时来捡。':'它把多找的菌子留在窝边。'):
      F.foods[who].map(id=>{
        const count=F.foodCount(s,id),grain=id==='grain';
        const result=hens?(s.hens+Number(id==='maize'))+' 枚额外的蛋':(id==='carrot'?2:1)+' 朵额外的牛肝菌';
        const label=F.roosting(s)?'添一份':grain&&hens?'撒谷粒':'喂一份';
        const action=count?btn(grain&&hens?'feed':'offer',label,'soft',id):
          grain?btn('toMarket','去买粮','soft','store'):
          s.kept[id]?btn('bag','看预留','soft'):btn('seeds','去播种');
        return row(item(id),name(id)+' × '+count,result,action);
      }).join('');
    return (meal?'':text(today+'不喂也会自己觅食。'))+now+
      controls(btn('trough','备好口粮 · '+q.length+' / '+F.troughSize,'soft',who));
  }
  function trough(who){
    if(!atBarn(who))return;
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
      controls(btn('seeds','自己种','sub'),btn('toMarket','去镇上买粮','sub','store')));
  }
  function atBarn(who){
    return who==='hen'?s.place==='yard':who==='pig'&&s.place==='meadow'&&s.pig>0;
  }
  function offer(id){
    const who=s.place==='yard'?'hen':'pig';
    if(!atBarn(who)||!F.feed(s,who,id))return;
    const quiet=F.roosting(s);
    H.enjoy(s,'feed-'+who,2);
    if(who==='hen'){
      coop();
      if(!quiet)Nature.play('cluck');
      flash(quiet?'悄悄往食槽里添了一把粮。':id==='maize'?'玉米粒撒在脚边，鸡群围了过来。':'母鸡低头啄起了谷粒。');
    }else{
      pig();
      if(!quiet)Nature.play('snuffle');
      flash(quiet?'在小猪的食槽里放好了'+name(id)+'。':'小猪哼哼着凑到了食槽边。');
    }
    S.lookAt(who==='hen'?1365:1160);sync();
  }
  function pig(){
    const price=F.available(s,'wood'),extra=s.granary.found,done=s.dug&&!extra;
    let body=!s.sty?strip('wood','准备 25 金币和 3 份木料','手头有 '+s.coins+' 金币、'+price+' 份木料。多出来的木料别忘了留下。')+
      controls(go('wood','捡木料'),btn('toMarket','逛杂货摊','soft','store'),btn('sty','搭猪窝','primary','',price<3||s.coins<25)):
      !s.pig?strip('pig','草铺好了，就等小猪。','镇上 22 枚金币能接一只。')+controls(btn('toMarket','去禽畜集','primary','livestock')):
      strip('pig',s.pig===1?'小猪刚安家':s.pig>=4?'猪鼻子越来越灵了':'小猪住熟了',F.roosting(s)?(s.dug?'稻草堆里传来小小的呼噜声。':'小猪睡着了，看看它白天拱过的土吧。'):s.dug?'小猪已经找过一回了。':'土里埋着什么呢？')+
      (extra?text('窝边还放着 '+extra+' 朵多找的牛肝菌，没拿走的会一直留着。'):'')+
      controls(btn('dig',done?'明天再来':s.dug?'收起牛肝菌':F.roosting(s)?'翻翻松土':'跟着它找找','primary','',done))+feedPanel('pig');
    show('pig',s.sty?'屋后的猪窝':'搭一间猪窝',body+controls(btn('manor','看看庄园')));
  }
  function building(k){
    if(!H.ids.includes(k)||!s.buildings.includes(k))return;
    const b=H.items[k];
    if(s.place!==b.place){travel(b.place,()=>building(k));return}
    const labels={hive:'取蜂蜜',greenhouse:'收种子',well:'浇遍菜地'};
    show('building',H.buildingName(s,k),strip(k,title(b.place),b.text)+controls(
      k==='kennel'?btn('dog','陪它玩','primary'):k==='picnic'?btn('sit','野餐垫上坐一会儿','primary','picnic'):
      labels[k]?btn('useBuilt',labels[k],'primary',k):btn('view','静静看看','primary'),btn('manor','我的庄园')));
  }
  function pet(){
    const outside=['wood','meadow','brook'].includes(s.place);
    show('dog',s.dog,'<img class="avatar" src="assets/liuyi.webp" alt="金毛小像">'+
      text(html(s.dog)+'摇了摇尾巴，拿鼻尖碰了碰你的手。')+
      controls(btn('pat','摸摸头','primary'),btn('call','叫过来'),btn('ball','扔球'))+
      (outside?controls(btn('sniff',s.dogFound?'今天已经找到了':'闻闻草丛里藏着什么','soft','',s.dogFound)):text('去溪边、草甸或松影林，它能帮你找到些小东西。'))+
      controls(btn('seasons','我们的四季','soft'),btn('change','改名字','sub'),btn('friends','看伙伴','sub')));
  }
  function coop(){
    if(s.x>1110)S.lookAt(1365);
    const child=s.chicks.length,quiet=F.roosting(s);
    const title=quiet?'轻轻推开鸡舍的门':F.dawn(s)?'鸡舍里的早晨':F.dusk(s)?'夕阳下的鸡舍':'院子里的鸡舍';
    const note=quiet?(child?'小鸡钻到母鸡翅膀底下睡了。':'母鸡在窝里打盹，捡蛋时轻一点。'):'每个新日子，都有新鲜的蛋。';
    show('coop',title,row(item('egg'),'鸡蛋 × '+s.eggs,note,btn('collect','捡鸡蛋','primary','',!s.eggs))+
      text(s.hens+' 只母鸡，每天各下一枚蛋。')+
      (child?strip('chick',child+' 只小鸡','还有 '+Math.min(...s.chicks)+' 天，就有小鸡长大了。'):'')+
      feedPanel('hen')+controls(btn('bag','看看背篓'),btn('toMarket','再养一只','soft','livestock')));
  }
  function friends(){
    const pets=row(item('dog'),html(s.dog),'和你玩了 '+s.pet+' 回。',btn('dog','陪它玩','primary'))+
      row(item('hen'),'母鸡 × '+s.hens+' · 小鸡 × '+s.chicks.length,'鸡窝里有 '+s.eggs+' 枚蛋。',btn('seeCoop','去鸡舍'))+
      (s.sty?row(item('pig'),'屋后的猪窝',s.pig?'草堆里沙沙地响。':'软软的干草铺好了。',btn('seePig','去看看')):'')+
      row(item('cat'),'奶牛、绵羊和橘猫','挤奶、剪羊毛，或挠挠猫下巴。',btn('pasture','去看看'))+
      row(item('hare'),'林间访客','到山坡花园画下野兔和小鹿。',btn('wild','去找找'));
    const people=F.friends.map(id=>{
      const place=R.where(s,id),info=place?title(place):'回家休息了';
      return row(avatar(id),guest(id)+' '+pill(R.status(s,id)),info+(s.guest===id?' · 在等你吃饭':'')+(s.shared[id]?' · 同桌 '+s.shared[id]+' 次':''),
        btn('friend','见一见','soft',id));
    }).join('');
    show('friends','伙伴和邻居',pets+'<h3>住在山谷的人</h3>'+people+controls(btn('mail','读信'),btn('story','一起点亮溪桥')),'wide-page');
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
    show('cook','窗边的小厨房',text((s.guest?'今晚和'+guest(s.guest)+'一起吃。':'今天想吃'+L.dishes[H.craving(s)].name+'。')+'　做过 '+cooked+' / 12 道菜')+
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
  function journal(){
    const unread=L.letters(s).filter(m=>!s.lettersRead.includes(m.id)).length;
    const fish=F.fish.filter(k=>s.fishBest[k]).length;
    const pictures=s.keepsakes.filter(Boolean).length,fresh=s.keepsakes.some((v,i)=>H.unread(s,i));
    const events=s.diary.slice(0,48).map(e=>'<div class="memory">'+small('第 '+e.day+' 天 · '+F.hour(e.minute)+'　'+title(e.place))+text(html(e.text))+'</div>').join('');
    show('journal',s.name+'的山谷手记',
      btn('garden',item(Garden.tree(s))+'<span><b>等一树花开</b>'+small(html(Garden.title(s))+(Garden.ids.some(id=>Garden.ready(s,id))?' · 有新信':''))+'</span>'+icon('arrow'),'garden-ribbon')+
      '<div class="tiles">'+tile('mail','','mail','来信',unread?unread+' 封没拆':'信箱')+tile('story','','lantern','点亮溪桥',R.lit(s)?'桥上有灯了':'朋友们的心愿')+
      tile('fishBook','','fishbook','鱼册',fish+' / '+F.fish.length+' 种')+tile('album','','camera','拾光簿','山谷里的第一次')+
      tile('seasons','','dog','我们的四季',fresh?'有新的画':pictures?pictures+' 张画':'和'+html(s.dog)+'去散步')+tile('photo','','camera','留影','收好此刻的风景')+
      '</div><h3>想记住的事</h3><div class="memories">'+(events||text('去摘下第一颗番茄，或在路旁捡一束花吧。'))+'</div>','wide-page');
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
    const hint=which===0&&s.minute<1110?'等到 18:30，去看萤火虫':m.action;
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
        if(s.minute<1110)waitUntil(1110);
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
      goal('sunfish','让老乔看看晚霞鱼的模样',fish,'16:30 后试试甜玉米。放流也会在鱼册里留下记录。',btn('sunset','去溪边'));
    show('story','点亮溪桥',text(message)+(lit?'':goals)+
      (R.ready(s)?(R.festival(s)?controls(btn('close','一起看灯','primary')):controls(near?
        btn('party',s.minute<1185?'等到 19:45，点灯':'请朋友们来点灯','primary'):go('brook','去溪桥点灯','primary'))):text('不必一次做完。已经准备好的东西会留下来。'))+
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
    show('fishBook-'+tab,'溪流鱼册 · '+count+' / 10',text('抛竿 '+s.casts+' 次　钓获 '+s.fishCount+' 尾　放流 '+s.released+' 尾')+
      tabs('fishTab',[['fish','溪鱼图鉴'],['records','近 16 次钓获']],tab)+
      (tab==='fish'?'<div class="speciesGrid">'+F.fish.map(bookRow).join('')+'</div>':log||text('下次来时，希望这里有你和溪水的故事。'))+
      (s.flags.includes('bottle')?strip('letter','捡到的漂流瓶',A.catches.letter.text):'')+
      controls(btn('fishHelp','怎样看漂'),btn('close',Fishing.active()?'继续钓鱼':'合上鱼册','primary')),'wide-page');
  }
  function fishHelp(){
    show('fishHelp','老乔教你钓鱼',
      strip('tackle','先选饵，再选落点','点水面抛竿。靠近对岸水深，脚边水浅。时间、季节、天气、钓点和鱼饵都会影响鱼情。')+
      strip('float','轻点是试饵，别着急','漂忽然没进水里、横着跑，或一下顶高时，按下水面或提竿键。太早太晚都有可能空手。')+
      strip('reel','按住收线，松开放线','鱼往外冲，拉力快到红色就松手。力道小了继续按。一直绷着会断，松得太久也会跑鱼。电脑可用空格。')+
      text('有时饵会被偷吃，也可能钩上意想不到的东西。打开鱼册或帮助，水上的时间会停下来。')+
      '<h3>等鱼咬钩时</h3>'+tabs('floatMode',[['guide','提醒我提竿'],['watch','自己看漂']],s.flags.includes('watchFloat')?'watch':'guide')+
      text('自己看漂时，碰饵和咬钩只看水面。提竿后仍会显示线的松紧。')+
      controls(btn('fishBook','看看鱼册'),btn('close','知道了','primary')),'wide-page');
  }
  function chooseSpot(){
    const body=Object.entries(A.spots).map(([k,p])=>row(item(k==='dock'?'float':k==='bridge'?'lure':'fly'),p.name,p.hint,btn('fish',p.place===s.place?'下竿':'去钓','primary',k))).join('');
    show('spots','今天在哪儿钓？',body+controls(btn('fishHelp','怎样看漂'),btn('fishBook','翻翻鱼册')));
  }
  function startRecipe(id){
    if(!L.dishIds.includes(id))return;
    recipe=id;fish='';step=0;showRecipe();
  }
  const gardenBook=GardenBook.create(ui,()=>s,()=>actions);
  const actions={
    ...gardenBook,...Pasture.book(ui,()=>s),spots:chooseSpot,
    places,map,weather,bed,bag,quotes,manor,pig,clear,dog:pet,coop,friends,friend,table,mail,openMail,journal,story,album,party,seasons,keepsake,seasonWalk,
    flow(){s.flow=!s.flow;weather()},pace(v){if(['0.5','1','2'].includes(v))s.pace=Number(v);weather()},
    sky(k){if(k!=='rain'&&k!=='sun')return;s.weather=k;F.tick(s,.001);close();sync();flash(k==='rain'?'窗外飘起了'+F.skyName(s)+'。':'天放晴了。')},
    waitUntil:m=>waitUntil(+m),travel:id=>travel(id),sit:rest,
    context(){
      ({yard:()=>seeds(),cottage:mealList,meadow:manor,village:()=>market(),wood:chooseSpot,brook:chooseSpot,garden:gardenBook.garden})[s.place]();
    },
    find:id=>way('find',id),approach:id=>way('talk',id),
    seeds:()=>seeds(),plant(id){
      const [lo,hi]=W.plotRange(s),i=plot<0?s.plots.findIndex((p,k)=>k>=lo&&k<hi&&!p):plot;
      if(i<lo||i>=hi||s.plots[i])return;
      close();bedAction(i,id);
    },
    carry(){s.carry=!s.carry;close();sync();flash(s.carry?(s.place==='cottage'?'出门时会背上竹篓。':'把背篓背好了。'):'放下背篓，东西还在。')},
    keep(k){if(F.reserve(s,k,s.kept[k]+1)){bag();sync()}},
    unkeep(k){if(F.reserve(s,k,s.kept[k]-1)){bag();sync()}},
    tab:market,toMarket:k=>market(k||'sell'),qty(n){marketQty=+n;market(stockTab)},
    sell:k=>sell(k),sellOne:k=>sell(k,1),sellCheck,
    buy(k){
      if(s.place!=='village'||!F.buy(s,k,marketQty))return;
      Nature.play('coins');market(stockTab);sync();flash('买到了 '+marketQty+' 份'+name(k)+(F.crops.includes(k)?'种子':'')+'。',1300);
    },
    adopt(k){
      if(s.place==='village'&&F.adopt(s,k==='baby')){Nature.play('cluck');market('livestock');flash('新伙伴已经到家啦。');sync()}
    },
    bringPig(){
      if(s.place==='village'&&F.bringPig(s)){Nature.play('coins');market('livestock');flash('小猪住进了屋后的猪窝。');sync()}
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
      if(!x){flash(k==='well'?'没有需要浇水的菜。':'今天已经收过啦。');return}
      close();sync();Nature.play(k==='well'?'water':'harvest');
      flash(k==='well'?'浇好了 '+x+' 块地。':k==='hive'?'收下一罐带花香的蜂蜜。':'收到两粒'+name(x)+'种子。');
    },
    hoe(){
      if(s.place!=='meadow'||s.cleared>=4)return;
      const [x,y]=S.plots[6+s.cleared];close();S.go(x-28,y+80,()=>{
        if(F.clearField(s)){S.work();Nature.play('chop');S.text(x,y-66,'新菜畦');sync()}
      },1);
    },
    seePig:()=>nextAt('meadow',pig),seeCoop:()=>nextAt('yard',coop),
    sty(){if(s.place==='meadow'&&F.build(s)){close();Nature.play('chop');sync();flash('窝搭好了。去镇上接头小猪吧。')}},
    dig(){
      if(s.place!=='meadow')return;
      const extra=s.granary.found,base=!s.dug,k=F.dig(s);if(!k)return;
      close();sync();Nature.play('harvest');
      const n=extra+Number(base&&k==='mushroom');
      const found=[k==='truffle'?'黑松露':'',n?n+' 朵牛肝菌':''].filter(Boolean).join('和');
      flash((F.roosting(s)||!base?'在窝边收到了':'小猪拱出了')+found+'。');
    },
    offer,feed:()=>offer('grain'),trough,
    saveMeal(id){
      const who=s.place==='yard'?'hen':'pig';
      if(atBarn(who)&&F.setAside(s,who,id)){trough(who);sync();Nature.play('seed')}
    },
    backMeal(who){if(atBarn(who)&&F.takeBack(s,who)){trough(who);sync()}},
    collect(){
      if(s.place!=='yard')return;const n=F.collect(s);if(n){close();Nature.play('egg');sync();flash('捡到 '+n+' 枚鸡蛋。')}
    },
    pat(){close();S.pat()},call(){close();S.call();flash(s.dog+'，过来。')},ball(){close();S.fetchBall();Nature.play('seed')},
    sniff(){close();S.sniff(()=>sync())},
    meet(id){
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
    sunset(){nextAt('brook',()=>{if(s.minute<990)waitUntil(1050);chooseSpot()})},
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
  return {bind,actions,seeds,pet,market,weather,talk,building,postcard,fishBook,fishHelp};
}
window.Panels={create};
})();
