// 每个谷中日换一组鱼市和甜点委托。两种鱼单各有自己的收件人，珍稀鱼只登记观察，不收走鱼。
(() => {
  'use strict';
  const F=window.Farm,W=window.Workshop;
  const regular=['carp','perch','minnow','tench','common','chub','trout','crayfish'];
  const special=['pike','catfish','salmon','eel','sunfish','moonfish','koi','sturgeon'];
  const cakes=['shortcake','honeycake','spicecake','mousse','royalcake'];
  const stories=[
    ['窗前的生日会','今天小女儿七岁。她在窗台边摆了七只小勺，谁来都能分一口。'],
    ['借住一晚的养蜂人','帽檐上跟了一只小蜜蜂。帮我把这块带蜂蜜的蛋糕送到客栈吧。'],
    ['给看守麦仓的人','收麦时那股肉桂香，他隔着田埂也闻得见。给他留块带南瓜的。'],
    ['紫色的野餐布','我们约在葡萄架下，铺一张紫色格子布。你也来吃一块吧。'],
    ['麦穗上的小皇冠','记得第一年那张歪歪扭扭的小桌子吗？今晚想把最漂亮的蛋糕摆在上面。']
  ];
  const frost=['桥下的小摊','晚归的船员','湖边的画师','老乔的鱼讯'];
  const create=()=>({last:[0,0,0,0],counts:[0,0,0,0]});
  function validate(raw,s){
    const a=create();
    if(!raw||!Array.isArray(raw.counts)||raw.counts.length!==4||!Array.isArray(raw.last)||raw.last.length!==4)
      throw Error('今日委托的回执不完整。');
    for(let i=0;i<4;i++){
      const n=raw.counts[i],d=raw.last[i];
      if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||n<0||n>d||d>s.day||!!n!==!!d)throw Error('委托日期有误。');
      a.last[i]=d;a.counts[i]=n;
    }
    return a;
  }
  const total=s=>s.requests.counts.reduce((a,b)=>a+b,0);
  const cakeReward=[{wood:6,brick:3},{stone:5,wood:4},{brick:8,flour:3},{beam:6,wool:3},{beam:10,stone:16,brick:14}];
  const observations=['moonfish','koi','sturgeon'];
  function specialFish(s){
    const id=special[(s.day-1)%8];
    // 按自然预报选鱼，手动换天气不换单。
    return id==='moonfish'&&F.forecast(s.day)==='rain'?'sturgeon':id;
  }
  function remember(s,f){
    // 包括旧档在内，只有当天的观察鱼翻出最近 16 条时才补记，午夜随当日发现一起清空。
    if(f.day===s.day&&observations.includes(f.id)&&f.id===specialFish(s))F.addOnce(s.finds,'watch-'+f.id);
  }
  function order(s,i){
    if(!Number.isInteger(i)||i<0||i>3)return;
    const d=s.day-1;
    if(i>=2){
      const j=i===2?d%2:2+d%3;
      return {i,id:cakes[j],who:'vera',title:stories[j][0],note:stories[j][1],gift:cakeReward[j]};
    }
    const id=i?specialFish(s):regular[d%8],watch=observations.includes(id);
    const title=watch?'老乔的观察簿':frost[d%frost.length];
    return {i,id,watch,title,who:i?'angler':'neighbor',
      note:(watch?'今天钓到就行，放流也算，不用交鱼。':'收一尾'+W.labels[id]+'。')+Angling.species[id][6],
      gift:i?watch?{beam:5,wool:3}:{stone:4,brick:3}:{wood:2,flour:1}};
  }
  const seen=(s,id)=>s.finds.includes('watch-'+id)||s.fishingBook.some(f=>f.id===id&&f.day===s.day);
  const available=(s,q)=>q.watch?seen(s,q.id):W.amount(s,q.id)>0;
  function trip(s,ref,spot){
    if(!ref||ref.day!==s.day||![0,1].includes(ref.i)||s.requests.last[ref.i]===s.day)return;
    const q=order(s,ref.i);
    if(q.id!==ref.id)return;
    return {...Angling.route(s,q.id,q.watch,spot),id:q.id,watch:q.watch,have:available(s,q)};
  }
  function deliver(s,i,id,date){
    const q=order(s,i);
    if(!q||q.id!==id||s.day!==date||s.requests.last[i]===s.day||!available(s,q))return false;
    const target=k=>Ranch.resources.includes(k)?s.ranch.stock:s.bag;
    for(const [k,n] of Object.entries(q.gift))if(target(k)[k]+n>100000000)return false;
    if(!q.watch&&!W.spend(s,{[q.id]:1}))return false;
    s.requests.last[i]=s.day;s.requests.counts[i]++;
    for(const [k,n] of Object.entries(q.gift))target(k)[k]+=n;
    s.bonds[q.who]=Math.min(100000000,s.bonds[q.who]+1);
    F.note(s,q.title+' · '+(q.watch?'把'+W.labels[id]+'的样子画给老乔看。':'把'+W.labels[id]+'送到了。'));
    if(i>=2)F.addOnce(s.album,'cake-'+q.id);
    return q;
  }
  function book(ui,state){
    const {show,btn,controls,item,flash,sync,html}=ui;
    // 转身回去看单再下竿，仍接着算。计数只留在当前页面，不写入玩家存档。
    const trips=new WeakMap();
    const fmt=pack=>Object.entries(pack).map(([k,n])=>W.labels[k]+' × '+n).join('、');
    const hint=(s,q)=>q.id==='moonfish'&&s.weather==='rain'&&!seen(s,q.id)?
      q.note+'点左上角的天气，在「今天想换个天气」里选「放晴」。':q.note;
    function stock(s,q){
      if(q.watch)return '';
      const held=s.kept[q.id]||0,safe=s.warehouse?.stock[q.id]||0;
      if(!held&&!safe)return '';
      return '<p>'+W.labels[q.id]+(held?'已预留 '+held+' 份，去背篓点「−」可解除预留。':'')+
        (safe?'保管区有 '+safe+' 份，取出后就能交。':'')+'</p>'+
        controls(held?btn('bag','看预留'):'',safe?btn('warehousePick','去保管区取出','soft',(q.i<2?'fish:':'goods:')+q.id):'');
    }
    function directions(s,q,code){
      const a=Angling.route(s,q.id,q.watch);
      const name=Angling.spots[a.spot].name+' · '+Angling.baits[a.bait].name+' · '+a.layer;
      const hours={sunfish:'谷里 16:30 到 20:15。',koi:'谷里 05:30 到 08:30，或 16:30 到 20:15。'};
      const line=a.reason?a.reason+'。':'已选好饵和落点。趁鱼讯还在，按单最多 8 竿遇到它。上岸后记得回来交单。';
      return '<p><b>'+name+'</b><br>'+(hours[q.id]||'')+line+'</p>'+
        controls(btn('fishDaily','按鱼单去钓','primary',code,!!a.reason),
          a.reason&&['moonfish','eel','sturgeon'].includes(q.id)?btn('weather','看天气'):'',
          !q.watch&&window.Warehouse&&!Warehouse.free(s)?btn('warehouse','去腾仓位'):'');
    }
    function daily(){
      const s=state();
      const ticket=i=>{
        const q=order(s,i),ok=available(s,q),done=s.requests.last[i]===s.day;
        const body='<div class="shop-line">'+item(q.id)+'<span><b>'+q.title+'</b><small>'+html(F.friend(s,q.who))+' · '+W.labels[q.id]+'</small></span>'+
          btn('orderPreview',done?'已送达':ok?'去交单':q.watch?'看鱼讯':'看委托',ok?'primary':'soft',i,done)+'</div>';
        return '<div class="shop-request'+(done?' sent':'')+'">'+body+'<small>'+hint(s,q)+'</small><small>回礼　'+fmt(q.gift)+'</small></div>';
      };
      show('daily','第 '+s.day+' 天 · 今日委托','<p>已送达 '+total(s)+' 单。午夜换一组，喜欢哪一张就做哪一张。回礼是物品，不占卖货加成。</p>'+
        '<h3>水边的捎话</h3>'+ticket(0)+ticket(1)+'<h3>蛋糕坊的预订</h3>'+ticket(2)+ticket(3)+
        '<h3>薇拉的青壳蛋篮</h3><div class="strip">'+item('eggTray')+'<div>鸭蛋 '+F.available(s,'duckEgg')+' / 3 枚<small>送三枚鸭蛋，换两份面粉和两瓶鲜奶，每天一次。</small></div></div>'+
        controls(btn('pen','去鸭舍','soft','duck'),btn('duckOrder',s.ledger.pages[0].duckOrder?'今天已送':'送出三枚','primary','',s.ledger.pages[0].duckOrder||F.available(s,'duckEgg')<3))+
        controls(btn('spots','去钓鱼'),btn('shopfront','去蛋糕坊','primary','patisserie'),btn('orderBoard','常年订单','sub')),'wide-page workshop-page');
    }
    function orderPreview(num){
      const s=state(),q=order(s,+num);
      if(!q||s.requests.last[q.i]===s.day)return daily();
      const have=available(s,q),name=W.labels[q.id],code=[s.day,q.i,q.id].join('-');
      const need=q.watch?(have?'今天已经见过它了。':'今天还没见过它。'):'需要 '+name+' × 1，可用 '+W.amount(s,q.id)+' 份。';
      show('orderPreview',q.title,'<div class="strip">'+item(q.id)+'<div><b>'+name+'</b><small>'+hint(s,q)+'</small></div></div>'+
        '<p>'+need+'<br>收下 '+fmt(q.gift)+'。'+(q.watch?'只分享见闻，不用交鱼。':'保管区的物品和预留的食材都不动。')+'</p>'+
        (have?'':stock(s,q)+(q.i<2?directions(s,q,code):controls(btn('shopRecipe','去做'+name,'soft',q.id))))+
        controls(btn('daily','回去看看'),q.i<2?btn('spots','去水边'):btn('shopfront','去蛋糕坊','soft','patisserie'),
          btn('deliverDaily',q.watch?'分享观察':'送一份','primary',code,!have)));
    }
    function fishDaily(code){
      const [day,i,id]=code.split('-'),s=state(),ref={day:+day,i:+i,id};
      const a=trip(s,ref);
      if(!a)return daily();
      if(a.have||a.reason)return orderPreview(ref.i);
      if(!trips.has(s))trips.set(s,[]);
      const visits=trips.get(s);
      if(visits[i]?.day!==s.day)visits[i]={...ref,misses:0,back:()=>s.day===ref.day?orderPreview(ref.i):daily()};
      ui.beginFishing(a.spot,visits[i]);
    }
    return {daily,orderPreview,fishDaily,duckOrder(){if(Ledger.order(state())){sync();daily();flash('收到了两份面粉和两瓶鲜奶。')}},deliverDaily(code){
      const [day,i,id]=code.split('-'),q=deliver(state(),+i,id,+day);
      if(q){sync();Nature.play('harvest')}
      daily();flash(q?'回礼收好了，'+fmt(q.gift)+'。':'委托或库存变了，东西还在。',2900);
    }};
  }
  window.Requests={cakes,create,validate,total,order,remember,available,deliver,trip,book};
})();
