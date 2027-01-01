const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const n of ['farm','life','homestead','friends','garden','pasture','fishing','wheat','ranch','terrace','workshop','tiers','haul','warehouse','requests'])require('../'+n+'.js');
function fresh(){
  const s=Farm.create('girl','小满','六一');Farm.travel(s,'ranch',800,627);
  for(const k of Farm.ids)s.bag[k]=90;
  s.coins=1200;s.ranch.stock.brick=120;return s;
}
const reload=s=>Farm.validate(JSON.parse(JSON.stringify(s)));

function fishOrder(day,minute,i=1){
  const s=Farm.create('girl','小满','六一');
  Farm.advance(s,(day-1)*1440);s.minute=minute;
  const q=Requests.order(s,i),order={day,i,id:q.id,misses:0};
  const a=Requests.trip(s,order);
  const cast=(seq=[],spot=a.spot,bait=a.bait,depth=a.depth)=>
    new Angling.Cast(s,spot,bait,780,805-depth*470,()=>seq.shift()??.5,order);
  return {s,q,a,order,cast};
}
test('八天十六种鱼都有推荐落点，没遇见的第八竿有鱼讯，上岸后须自己交单',()=>{
  const times=[390,1320,390,1320,1020,1320,390,1320];
  for(let day=1;day<=8;day++)for(let i=0;i<2;i++){
    const {s,q,a,order,cast}=fishOrder(day,times[day-1],i);
    assert.equal(a.reason,'');assert.equal(a.have,false);assert.equal(a.id,q.id);
    assert.ok(Angling.weights(s,a.spot,a.bait,a.depth)[Farm.fish.indexOf(a.id)]>0);
    order.misses=7;
    const c=cast();assert.equal(c.catch.id,q.id);assert.equal(order.misses,0);
    assert.ok(!Requests.available(s,q));assert.ok(c.quick());assert.ok(c.finish(s));
    if(q.watch)assert.ok(c.release(s));
    assert.ok(Requests.trip(s,order).have);assert.equal(s.requests.last[i],0);
    assert.equal(s.bait,'worm');assert.ok(Requests.deliver(s,i,q.id,day));
    assert.ok(!Requests.trip(s,order));assert.ok(!Requests.deliver(s,i,q.id,day));
    assert.equal(reload(s).requests.counts[i],1);
  }
});
test('金背鲟按单补到每竿 18%，正确钓位、鱼饵、水层和时段才累计，交过或隔天不生效',()=>{
  const {s,a,order,cast}=fishOrder(8,1320);
  assert.equal(a.id,'sturgeon');
  const w=Angling.weights(s,a.spot,a.bait,a.depth);
  const base=(1-.10-.045-.032-.082)*w[Farm.fish.indexOf(a.id)]/w.reduce((n,v)=>n+v,0);
  const p=(.18-base)/(1-base);
  assert.equal(cast([p-.0001,0]).catch.id,'sturgeon');
  assert.equal(cast([p+.0001,0]).catch,null);assert.equal(order.misses,1);
  for(let i=0;i<6;i++)assert.equal(cast([.8,0]).catch,null);
  assert.equal(order.misses,7);
  assert.equal(cast([0],'dock').catch,null);
  assert.equal(cast([0],'bridge','corn').catch,null);
  assert.equal(cast([0],'bridge','lure',.5).catch,null);
  assert.equal(cast([0],'bridge','lure',.64).catch,null);
  s.minute=720;assert.equal(cast([0]).catch,null);assert.equal(order.misses,7);
  s.minute=1320;
  const c=cast([0]);assert.equal(c.catch.id,a.id);assert.equal(order.misses,0);
  c.quick();c.finish(s);assert.ok(c.release(s));order.misses=7;
  assert.equal(cast([0]).catch,null);assert.ok(Requests.deliver(s,1,a.id,8));
  assert.equal(cast([0]).catch,null);
  Farm.advance(s,8*1440);assert.equal(cast([0]).catch,null);
  assert.equal(order.misses,7);
});
test('推荐钓位让开用光的带鱼名额，满仓不误导交货，观察单照常记录',()=>{
  const {s,a,order}=fishOrder(1,390,0);
  assert.equal(a.spot,'dock');s.rodDay.dock=5;
  assert.notEqual(Requests.trip(s,order).spot,'dock');
  s.rodDay.bridge=5;s.rodDay.pool=5;assert.match(Requests.trip(s,order).reason,/名额/);
  s.rodDay.dock=0;s.warehouse.stock.tomato=60;assert.match(Requests.trip(s,order).reason,/仓库/);
  const next=fishOrder(7,390);next.s.warehouse.stock.tomato=60;next.order.misses=7;
  const c=next.cast();assert.equal(c.catch.id,'koi');c.quick();c.finish(next.s);
  assert.equal(c.reason,'basket');assert.ok(Requests.available(next.s,next.q));
});
test('缺鱼的预留和保管各自能找到入口，按单进水边不扣库存，蛋糕有对应配方',()=>{
  const {s}=fishOrder(1,390,0);s.bag.carp=1;s.kept.carp=1;s.warehouse.stock.carp=2;
  let body='',route;
  const ui={show:(key,title,content)=>body=content,btn:(key,label,style,id)=>key+'='+id+':'+label,
    item:()=>'',controls:(...list)=>list.join(' '),beginFishing:(spot,order)=>route={spot,order}};
  const book=Requests.book(ui,()=>s),before=JSON.stringify(s);
  book.orderPreview(0);assert.match(body,/预留 1 份/);assert.match(body,/保管区有 2 份/);
  assert.match(body,/warehousePick=fish:carp/);assert.match(body,/按鱼单去钓/);
  book.fishDaily('1-0-carp');assert.equal(route.spot,'dock');assert.equal(JSON.stringify(s),before);
  route.order.misses=6;book.fishDaily('1-0-carp');assert.equal(route.order.misses,6);
  book.orderPreview(2);assert.match(body,/shopRecipe=shortcake/);assert.match(body,/shopfront=patisserie/);
});
test('花冠蛋糕坊五种蛋糕，排队、收取、存入和给邻居送货各自只扣一次',()=>{
  let s=fresh(),w=Workshop;
  assert.ok(!w.start(s,'shortcake'));assert.ok(w.build(s,'patisserie'));
  Farm.reserve(s,'milk',89);assert.ok(!w.start(s,'shortcake'));Farm.reserve(s,'milk',0);
  s.day=25;
  for(const id of Terrace.ids){
    s.terrace.stock[id]=8;s.terrace.picked[id]=4;s.terrace.first[id]=16;
  }
  s.workshop.stock.cheese=6;s.workshop.stock.jam=1;
  for(const id of Requests.cakes.slice(0,4))assert.ok(w.start(s,id));
  assert.ok(!w.take(s,'patisserie'));s=reload(s);
  Farm.advance(s,720);assert.equal(w.ready(s,'patisserie'),4);
  assert.deepEqual(w.take(s,'patisserie'),{shortcake:1,honeycake:1,spicecake:1,mousse:1});
  assert.ok(w.start(s,'royalcake'));Farm.advance(s,420);
  assert.deepEqual(w.take(s,'patisserie'),{royalcake:1});assert.ok(!w.take(s,'patisserie'));
  assert.ok(Warehouse.move(s,'royalcake','in',1));s=reload(s);
  Farm.advance(s,1440-s.minute);assert.equal(s.day,27);
  assert.equal(Requests.order(s,3).id,'royalcake');assert.ok(!Requests.deliver(s,3,'royalcake',s.day));
  assert.ok(Warehouse.move(s,'royalcake','out',1));s=reload(s);
  assert.equal(s.workshop.stock.royalcake,1);
  assert.ok(Requests.deliver(s,3,'royalcake',s.day));assert.equal(s.workshop.stock.royalcake,0);
  assert.ok(!Requests.deliver(s,3,'royalcake',s.day));reload(s);
});
test('四张委托每日更新。鱼单保护留菜、跨日旧单不扣、观察稀有鱼不用交鱼',()=>{
  let s=fresh();s.haul.trip=5;Farm.reserve(s,'carp',90);
  assert.ok(!Requests.deliver(s,0,'carp',s.day));Farm.reserve(s,'carp',89);
  assert.ok(Requests.deliver(s,0,'carp',s.day));assert.equal(s.bag.carp,89);
  assert.ok(!Requests.deliver(s,0,'carp',s.day));assert.equal(Haul.left(s),0);
  s=reload(s);Farm.advance(s,6*1440);
  assert.equal(s.day,7);const q=Requests.order(s,1);assert.equal(q.id,'koi');assert.ok(q.watch);
  assert.ok(!Requests.deliver(s,0,'carp',1));assert.ok(!Requests.deliver(s,1,'koi',7));
  s.casts=s.fishCount=s.released=1;s.fishBest.koi=57;
  s.fishingBook.push({spot:'dock',id:'koi',day:7,cm:57,g:1600,kept:false});
  assert.ok(Requests.deliver(s,1,'koi',7));assert.equal(s.bag.koi,90);
  const kinds=new Set();
  for(let i=0;i<8;i++){
    for(let j=0;j<4;j++)kinds.add(Requests.order(s,j).id);
    Farm.advance(s,1440);
  }
  assert.deepEqual([...kinds].sort(),[...Farm.fish,...Requests.cakes].sort());assert.deepEqual(reload(s),s);
  assert.throws(()=>reload({...s,requests:{last:[0,1,1,1],counts:[1,1,1,1]}}));
});
test('晴天保留月光鱼，雨雪天改看金背鲟，全天同一张观察单、同样的回礼',()=>{
  for(const [day,weather,id] of [[6,'晴天','moonfish'],[54,'小雨','sturgeon'],[78,'小雪','sturgeon']]){
    const s=fresh();Farm.advance(s,(day-1)*1440);
    assert.equal(Farm.skyFor(day),weather);
    const q=Requests.order(s,1);
    assert.equal(q.id,id);assert.ok(q.watch);assert.deepEqual(q.gift,{beam:5,wool:3});
    for(const minute of [0,720,1439]){
      s.minute=minute;
      assert.deepEqual(Requests.order(reload(s),1),q);
      const weight=Angling.weights(s,'bridge','lure',.8);
      if(id==='sturgeon'){
        assert.equal(weight[Farm.fish.indexOf('moonfish')],0);
        assert.ok(weight[Farm.fish.indexOf(id)]>0);
      }else if(minute!==720)assert.ok(weight[Farm.fish.indexOf(id)]>0);
    }
    s.weather=s.weather==='rain'?'sun':'rain';
    assert.deepEqual(Requests.order(reload(s),1),q);
  }
});
// 只跳过抛竿和收线，沿用上岸、自动放流和主动放流的结算。
function land(s,id){
  const c=new Angling.Cast(s,'dock','corn',780,667,()=>.5);
  c.catch={id,cm:id==='koi'?57:25,g:800};
  c.change('land');assert.ok(c.finish(s));return c;
}
test('当天放流的锦鲤被挤出 16 条鱼册，存读档后仍能交一次，隔日不再算',()=>{
  for(const full of [false,true]){
    let s=fresh();Farm.advance(s,6*1440);
    if(full)for(let i=0;i<5;i++)land(s,'carp');
    const koi=land(s,'koi');
    if(full)assert.equal(koi.reason,'limit');
    else assert.ok(koi.release(s));
    assert.equal(s.bag.koi,90);
    // 旧 .6 档只有当天鱼册，没有额外标记。
    s.finds=['gardenFlower'];s=reload(s);
    assert.ok(Requests.available(s,Requests.order(s,1)));
    for(let i=0;i<16;i++)land(s,'carp');
    s=reload(s);
    assert.equal(s.fishingBook.length,16);
    assert.ok(s.fishingBook.every(f=>f.id==='carp'));
    assert.deepEqual(s.finds,['gardenFlower','watch-koi']);
    assert.ok(Requests.deliver(s,1,'koi',7));assert.equal(s.bag.koi,90);
    s=reload(s);assert.ok(!Requests.deliver(s,1,'koi',7));
    assert.equal(s.requests.counts[1],1);
    Farm.advance(s,8*1440);s=reload(s);
    assert.equal(Requests.order(s,1).id,'koi');
    assert.ok(!Requests.deliver(s,1,'koi',7));assert.ok(!Requests.deliver(s,1,'koi',15));
  }
});
test('昨天的锦鲤今天才翻出鱼册，不算今天见到',()=>{
  let s=fresh();Farm.advance(s,5*1440);
  assert.ok(land(s,'koi').release(s));
  Farm.advance(s,1440);
  for(let i=0;i<16;i++)land(s,'carp');
  s=reload(s);assert.ok(!Requests.deliver(s,1,'koi',7));
});
test('手动改雨天能看到放晴提示，钓到月光鱼后再改天气仍能交单',()=>{
  let s=fresh(),body='';
  Farm.advance(s,5*1440);s.minute=1320;
  const ui={show:(key,title,content)=>{body=content},btn:()=>'',controls:()=>'',item:()=>''};
  const preview=Requests.book(ui,()=>s).orderPreview;
  s.weather='rain';preview(1);assert.match(body,/放晴/);assert.match(body,/放流也算/);
  s.weather='sun';preview(1);assert.doesNotMatch(body,/放晴/);
  assert.ok(land(s,'moonfish').release(s));
  s.weather='rain';
  for(let i=0;i<16;i++)land(s,'carp');
  s=reload(s);preview(1);
  assert.doesNotMatch(body,/放晴/);assert.match(body,/今天已经见过/);
  assert.ok(Requests.deliver(s,1,'moonfish',6));assert.equal(s.bag.moonfish,90);
  s.weather='sun';assert.ok(!Requests.deliver(s,1,'moonfish',6));
});
