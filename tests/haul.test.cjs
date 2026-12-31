// 运行 node --test tests/haul.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace','wheat',
  'workshop','warehouse','haul','ledger','tide','sailing','rare','outlook'])require('../'+file+'.js');
const {Farm:F,Haul:H,Ranch:R,Warehouse:Box}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const make=()=>F.create('boy','阿禾','六一');
const visit=(s,k='village')=>assert.ok(F.travel(s,k,705,636));
function reload(s){
  const next=F.validate(clone(s));assert.deepEqual(next,s);return next;
}

test('小背篓按单价装 12 份。整车多种货只算一笔，原地不重新装，种子和留菜都在',()=>{
  let s=make();s.bag.tomato=60;s.bag.strawberry=8;s.bag.carrot=45;
  F.reserve(s,'strawberry',2);assert.equal(H.count(s),12);
  assert.deepEqual(H.preview(s),{strawberry:6,tomato:6});
  const expect=6*11+6*5+10,seeds=clone(s.seeds);
  assert.equal(H.value(s),expect);assert.equal(H.sell(s),0);
  visit(s);s=reload(s);
  for(const [k,n] of [['all',1],['strawberry',7],['tomato',-1],['carrot',1],['egg',1],['wood',0],['constructor',1]]){
    const before=clone(s);assert.equal(H.sell(s,k,n),0);assert.deepEqual(s,before);
  }
  assert.equal(H.sell(s,'all'),expect);assert.equal(H.trips(s),1);assert.equal(s.sold,expect);
  assert.equal(s.bag.strawberry,2);assert.equal(s.kept.strawberry,2);assert.deepEqual(s.seeds,seeds);
  assert.equal(H.value(s),0);visit(s);assert.equal(H.count(s),0);
  assert.ok(!H.sell(s));assert.equal(H.left(s),4);
  s=reload(s);const m=s.minute;
  visit(s,'yard');visit(s);assert.equal(s.minute,m);assert.equal(H.trips(s),1);assert.equal(H.count(s),12);
  assert.equal(H.sell(s,'tomato',1),6);assert.equal(H.left(s),3);
  assert.equal(H.count(s),11);assert.equal(H.sell(s,'tomato'),60);assert.equal(H.left(s),2);
  assert.equal(s.bag.tomato,42);reload(s);
});

test('手写货单只在出发时生效。库存减少会卸货，后来买的和刚出库的不会补上车',()=>{
  let s=make();s.bag.carrot=42;s.bag.tomato=30;s.bag.milk=4;
  H.manual(s,true);assert.ok(H.set(s,'milk',4));assert.ok(H.set(s,'carrot',8));
  assert.ok(!H.set(s,'tomato',1));assert.ok(!H.set(s,'carrot',13));
  assert.ok(!H.set(s,'constructor',2));assert.ok(!H.set(s,'carrot',1.5));
  visit(s);assert.equal(H.count(s),12);
  assert.ok(F.reserve(s,'milk',2));assert.equal(H.list(s).milk,2);
  assert.ok(F.reserve(s,'milk',0));assert.equal(H.list(s).milk,2);
  assert.ok(F.buy(s,'milk'));assert.equal(H.list(s).milk,2);
  assert.equal(Box.move(s,'carrot','in',38),38);assert.equal(H.list(s).carrot,4);
  assert.ok(Box.move(s,'carrot','out',20));assert.equal(H.list(s).carrot,4);
  s=reload(s);H.manual(s,true);H.set(s,'tomato',12);
  assert.equal(H.list(s).tomato,0);visit(s,'yard');visit(s);assert.equal(H.list(s).tomato,12);
  assert.equal(H.count(s),12);H.auto(s);assert.equal(H.list(s).tomato,12);
  assert.equal(H.trips(s),0);reload(s);
});

test('全谷共享前五笔加成，麦粒、成品、梯田之后按原价继续卖。购物、拒绝、送订单不计数',()=>{
  let s=make();s.coins=500;
  visit(s);assert.ok(Pasture.buy(s,'sheep'));visit(s,'wheat');
  Wheat.clear(s,0);Wheat.till(s,0);Wheat.sow(s,0,'early');
  visit(s,'terrace');Terrace.sow(s,0,0,'sunflower');assert.ok(Terrace.water(s,0,0));F.advance(s,3*1440);
  const base=Terrace.quote(s,'sunflower')+Wheat.quote(s)+Workshop.goods.bun.sale+Pasture.quote(s)+F.price(s,'egg');
  Terrace.harvest(s,0,0);assert.ok(Terrace.sell(s,'sunflower'));
  visit(s,'wheat');assert.ok(Wheat.reap(s,0));assert.ok(Wheat.sell(s,1));
  visit(s,'meadow');assert.equal(Pasture.collect(s,'sheep'),1);
  visit(s,'ranch');s.workshop.stock.bun=2;assert.ok(Workshop.sell(s,'bun',1));
  s.bag.egg=42;visit(s);assert.ok(Pasture.sell(s));assert.equal(H.left(s),1);
  assert.ok(H.sell(s,'egg',1));assert.equal(H.count(s),11);assert.equal(H.trips(s),5);
  assert.equal(s.sold,base+Math.ceil(base/10));assert.equal(s.ledger.pages[0].sales,s.sold);
  assert.ok(H.canSell(s));assert.equal(H.left(s),0);assert.equal(H.sell(s,'all'),11*F.price(s,'egg'));
  assert.ok(F.buy(s,'flour'));assert.equal(H.left(s),0);
  for(const k of ['village','wood','village','brook','village'])visit(s,k);
  assert.equal(H.sell(s,'egg',1),F.price(s,'egg'));s=reload(s);
  visit(s,'terrace');assert.equal(Terrace.sell(s,'sunflower'),Terrace.quote(s,'sunflower'));assert.ok(Terrace.trade(s,'sunflower'));
  visit(s,'wheat');assert.equal(Wheat.sell(s,1),Wheat.quote(s));
  visit(s,'ranch');assert.equal(Workshop.sell(s,'bun',1),Workshop.goods.bun.sale);assert.ok(Workshop.deliver(s,'eggs'));
  assert.equal(H.trips(s),10);assert.equal(H.left(s),0);assert.equal(s.ledger.pages[0].sales,s.sold);
  visit(s);s.minute=1400;F.advance(s,60);
  assert.equal(s.minute,20);assert.equal(H.left(s),5);
  assert.ok(H.sell(s,'all'));assert.equal(H.left(s),4);reload(s);
});

test('自动整理不动已装货，整批售出后不跨日补货。下一天卖剩余数量重新计数',()=>{
  const s=make();s.bag.tomato=60;s.bag.carrot=30;
  H.manual(s,true);H.set(s,'tomato',12);Box.setAuto(s,20);
  Box.tidy(s);assert.ok(F.available(s,'tomato')>=12);
  visit(s);H.auto(s);assert.equal(H.count(s),12);Box.tidy(s);
  assert.equal(H.sell(s,'tomato',1),6);
  F.advance(s,1440);assert.equal(H.trips(s),0);assert.equal(H.count(s),11);
  assert.ok(H.sell(s));assert.equal(H.trips(s),1);assert.equal(H.count(s),0);
  F.advance(s,1440*365);assert.ok(!H.count(s));assert.equal(H.left(s),5);reload(s);
});

test('在镇上整理散货时，本趟已装的货和下一趟手写挑好的货都要保留',()=>{
  let s=make();s.bag.egg=20;s.bag.tomato=12;
  H.manual(s,true);assert.ok(H.set(s,'egg',12));visit(s);
  H.manual(s,true);assert.ok(H.set(s,'tomato',12));
  Box.setAuto(s,20);Box.tidy(s);s=reload(s);
  assert.deepEqual(s.haul.load,{egg:12});assert.deepEqual(H.preview(s),{tomato:12});
  assert.equal(H.sell(s),66);visit(s,'yard');visit(s);assert.equal(H.count(s),12);
  assert.deepEqual(s.haul.load,{tomato:12});reload(s);
});

test('手写两趟装同样的货，整理时同时为两趟留足数量',()=>{
  const s=make();s.bag.egg=24;
  H.manual(s,true);assert.ok(H.set(s,'egg',12));visit(s);
  Box.setAuto(s,20);Box.tidy(s);
  assert.equal(H.count(s),12);assert.ok(H.sell(s));visit(s,'yard');visit(s);
  assert.equal(H.count(s),12);assert.ok(H.sell(s));assert.equal(s.bag.egg,0);
});

test('大背篓同时看费用和经历。收满 12 畦或卖到 240 金币都能换，差一点也不扣钱',()=>{
  for(const [harvests,sold] of [[12,0],[0,240]]){
    let s=make();s.coins=68;s.bag.wood=6;s.harvests=11;s.sold=239;
    const before=clone(s);assert.ok(!H.canUpgrade(s));assert.ok(!H.upgrade(s));assert.deepEqual(s,before);
    Object.assign(s,{harvests,sold,coins:67});assert.ok(!H.upgrade(s));
    s.coins=68;F.reserve(s,'wood',1);assert.ok(!H.upgrade(s));
    F.reserve(s,'wood',0);assert.equal(Box.move(s,'wood','in',1),1);assert.ok(!H.upgrade(s));
    assert.equal(Box.move(s,'wood','out',1),1);Box.received(s,{wood:6});
    s=reload(s);assert.ok(H.canUpgrade(s));assert.ok(H.upgrade(s));
    assert.equal(s.coins,0);assert.equal(s.bag.wood,0);assert.equal(Box.used(s),0);
    assert.equal(s.harvests,harvests);assert.equal(s.sold,sold);assert.equal(H.capacity(s),30);reload(s);
  }
});

test('旧存档已买的大背篓和 30 份手写货单照旧可用，不倒查购买门槛',()=>{
  let s=make();s.haul.level=2;s.bag.tomato=150;
  H.manual(s,true);assert.ok(H.set(s,'tomato',30));visit(s);
  s.v=6;delete s.fleet;delete s.warehouse.fresh;
  for(const k of F.seafood)for(const box of [s.bag,s.kept,s.warehouse.stock,s.warehouse.carry])delete box[k];
  s=F.validate(clone(s));
  assert.equal(H.level(s),2);assert.equal(H.count(s),30);assert.deepEqual(s.haul.plan,{tomato:30});
  s.coins=108;s.bag.wood=8;s.ranch.stock.brick=6;s.ranch.stock.stone=4;
  Box.received(s,{brick:6,stone:4});
  assert.ok(H.upgrade(s));assert.equal(H.count(s),30);assert.equal(H.capacity(s),60);
  assert.equal(Box.used(s),0);assert.equal(H.trips(s),0);reload(s);
});

test('大背篓五趟卖完 150 份普通货，周转区不重复装，预留和保管的物资不卖',()=>{
  let s=make();s.coins=68;s.harvests=12;s.bag.wood=6;assert.ok(H.upgrade(s));
  s.bag.tomato=155;assert.equal(Box.move(s,'tomato','in',3),3);
  F.reserve(s,'tomato',2);Box.received(s,{tomato:50});
  for(let i=0;i<5;i++){
    visit(s,'yard');assert.equal(H.total(s),152-30*i);assert.equal(H.count(s),30);
    visit(s);assert.equal(H.sell(s),165);assert.equal(H.left(s),4-i);s=reload(s);
  }
  assert.equal(H.total(s),2);assert.equal(H.held(s),2);assert.equal(H.count(s),0);
  assert.equal(Box.fresh(s,'tomato'),0);assert.equal(s.warehouse.stock.tomato,3);
  assert.equal(s.sold,825);assert.equal(H.left(s),0);assert.ok(H.canSell(s));
});

test('五级运力逐级花费材料。升级不补货，牛车要磨坊，马车要完整城堡',()=>{
  let s=make();s.bag.wood=300;s.bag.milk=8;s.bag.maize=20;s.bag.daisies=20;s.bag.apple=500;
  for(const k of R.resources)s.ranch.stock[k]=500;
  s.coins=12000;s.harvests=12;visit(s);F.reserve(s,'wood',298);
  const original=clone(s);assert.ok(!H.upgrade(s));assert.deepEqual(s,original);
  F.reserve(s,'wood',1);assert.ok(H.upgrade(s));assert.equal(H.capacity(s),30);assert.equal(H.count(s),12);
  visit(s,'yard');visit(s);assert.equal(H.count(s),30);
  assert.ok(H.upgrade(s));assert.equal(H.capacity(s),60);assert.ok(!H.upgrade(s));
  visit(s,'ranch');assert.ok(R.build(s,'windmill',0));assert.ok(H.upgrade(s));
  assert.equal(H.capacity(s),150);assert.ok(!H.upgrade(s));s=reload(s);
  for(const [i,k] of R.buildings.filter(k=>k!=='windmill').entries())assert.ok(R.build(s,k,i+1));
  assert.ok(H.upgrade(s));assert.equal(H.capacity(s),360);
  assert.equal(H.icon(s),'carriage');assert.ok(!H.upgrade(s));visit(s);
  assert.equal(H.count(s),360);assert.equal(H.left(s),5);reload(s);
});

test('读回前校验货单、超载、私自提高档位和成交次数。旧档进镇也能按原货物装一趟',()=>{
  const s=make();s.bag.egg=16;visit(s);
  for(const change of [
    a=>a.load.egg=13,a=>a.load.milk=1,a=>a.trip=-1,a=>a.trip=6,a=>a.level=4,
    a=>a.remainder=1,a=>{a.trip=5;a.remainder=4},a=>{a.trip=1;a.remainder=10},a=>{a.trip=2;a.remainder=.1},
    a=>a.plan.egg=2,a=>a.mode='fake',a=>a.plan.seed=1,a=>a.load.constructor=1
  ]){
    const raw=clone(s);change(raw.haul);assert.throws(()=>F.validate(raw));
  }
  const bad=clone(s);bad.place='yard';assert.throws(()=>F.validate(bad));
  const old=clone(s);old.v=3;delete old.haul;
  const migrated=F.validate(old);assert.equal(H.count(migrated),12);reload(migrated);
  s.coins=100000000;const full=clone(s);assert.equal(H.sell(s),0);assert.deepEqual(s,full);
});

test('分五次卖 1 金币的面粉只多得 1 金币，重载不重发。第六笔继续卖，次日重新计算',()=>{
  let s=make();s.bag.flour=10;visit(s);
  for(const [i,expected] of [2,1,1,1,1,1].entries()){
    assert.equal(H.proceeds(s,1),expected);
    assert.equal(H.sell(s,'flour',1),expected);
    assert.equal(H.trips(s),i+1);assert.equal(H.left(s),Math.max(0,4-i));
    s=reload(s);
  }
  assert.equal(s.coins,27);assert.equal(s.sold,7);
  const p=s.ledger.pages[0];assert.equal(p.income,7);assert.equal(p.sales,7);assert.deepEqual(p.sold,{flour:6});
  assert.equal(s.haul.remainder,undefined);assert.equal(H.value(s),4);
  F.advance(s,1440);assert.equal(H.trips(s),0);
  const price=F.price(s,'flour');
  assert.equal(H.sell(s,'flour',1),price+Math.ceil(price/10));
  assert.equal(s.haul.remainder,price%10);F.advance(s,1440);
  assert.equal(s.haul.remainder,undefined);assert.equal(H.left(s),5);reload(s);
});

test('同一车混装货只按总价取整一次，明日打算不消耗加成，计划金额与实际余额、账本相符',()=>{
  let s=make();s.bag.pomfret=1;s.bag.egg=1;
  const before=clone(s),q=Outlook.load(s,'cash');
  assert.equal(q.today,11);assert.equal(q.todayBonus,1);assert.equal(H.baseValue(s),10);
  const tomorrow=F.quote(2,'egg')+F.quote(2,'pomfret');
  assert.equal(q.tomorrow,tomorrow+Math.ceil(tomorrow/10));
  assert.deepEqual(s,before);assert.ok(Outlook.apply(s,'cash'));visit(s);
  assert.equal(H.value(s),q.today);assert.equal(H.sell(s),q.today);assert.equal(s.coins,31);
  assert.equal(H.trips(s),1);assert.equal(H.sell(s),0);assert.equal(H.trips(s),1);
  const p=s.ledger.pages[0];assert.equal(p.sales,11);assert.equal(p.income,11);
  assert.deepEqual(p.sold,{pomfret:1,egg:1});
  s=reload(s);assert.equal(s.ledger.pages[0].sales,11);
});

test('旧 .6 当天卖过的五笔不补发，剩余实物可按原价卖，后续手写货单继续生效',()=>{
  const old=make();old.v=6;delete old.fleet;delete old.warehouse.fresh;
  old.sold=75;old.haul.trip=5;old.bag.carrot=20;
  const s=F.validate(clone(old));assert.equal(s.sold,75);assert.equal(s.coins,20);
  const q=Outlook.load(s,'cash');assert.equal(q.today,36);assert.equal(q.todayBonus,0);
  assert.ok(Outlook.apply(s,'cash'));visit(s);assert.equal(H.sell(s),36);
  assert.equal(s.sold,111);assert.equal(H.trips(s),6);assert.equal(H.left(s),0);reload(s);
});

test('加成超出金币上限时拒绝整笔交易，货单、尾数、仓位与账本都不变',()=>{
  const s=make();s.bag.tomato=2;Box.received(s,{tomato:2});visit(s);
  s.coins=100000000-10;Ledger.observe(s);
  const before=clone(s);assert.equal(H.value(s),11);assert.equal(H.sell(s),0);
  assert.deepEqual(s,before);assert.equal(H.left(s),5);
});

test('在集市卖五笔后还能按原价卖羊毛和伙伴产物，不占次日加成',()=>{
  let s=make();s.coins=500;visit(s);assert.ok(Pasture.buy(s,'sheep'));
  visit(s,'yard');assert.equal(F.tend(s,0),'harvest');
  assert.ok(Rare.adopt(s,'rabbit','雪球'));assert.ok(Rare.feed(s,'rabbit',1,true));
  F.advance(s,3*1440);visit(s,'meadow');assert.equal(Pasture.collect(s,'sheep'),1);
  visit(s,'ranch');assert.ok(F.collect(s)>=5);
  visit(s);for(let i=0;i<5;i++)assert.ok(H.sell(s,'egg',1));
  assert.equal(H.left(s),0);s=reload(s);
  assert.equal(Pasture.sell(s),Pasture.quote(s));assert.equal(Rare.sell(s,'rabbit'),10);
  assert.equal(H.trips(s),7);assert.equal(s.ledger.pages[0].sold.fluff,1);
  assert.equal(s.ledger.pages[0].sold.wool,1);
  assert.equal(s.sold,s.ledger.pages[0].sales);
  F.advance(s,1440);assert.equal(H.left(s),5);reload(s);
});

test('赶集明细区分预留、未装和保管，周转区不重复算，种子、成品、麦粒不混入',()=>{
  const s=make();s.bag.tomato=17;s.bag.carrot=2;s.bag.egg=2;
  Box.received(s,{tomato:9});Box.move(s,'tomato','in',3);Box.move(s,'egg','in',2);
  F.reserve(s,'tomato',2);s.workshop.stock.bun=5;Box.move(s,'bun','in',4);
  s.wheat.grain=4;s.wheat.brought=4;Box.move(s,'wheat','in',1);
  const before=clone(s),info=H.manifest(s);
  assert.equal(info.take,12);assert.equal(info.stay,9);
  assert.deepEqual([info.kept,info.spare,info.safe],[2,2,5]);
  assert.deepEqual(info.rows.map(q=>q.id),['tomato','carrot','egg']);
  assert.deepEqual(info.rows[0],{id:'tomato',take:12,stay:5,kept:2,spare:0,safe:3});
  assert.equal(H.reasons(info),'预留 2 · 未装 2 · 保管 5');
  assert.match(H.stays(info),/留下 9 份/);
  assert.ok(H.breakdown(info,()=>'', '带走').includes('鸡蛋'));
  for(const row of info.rows){
    assert.equal(row.take+row.stay,s.bag[row.id]+s.warehouse.stock[row.id]);
    assert.equal(row.stay,row.kept+row.spare+row.safe);
  }
  assert.deepEqual(s,before);
});

test('留菜反馈按实际装载变化，区分家里自动补位、余货优先预留和镇上不补车',()=>{
  const s=make();s.bag.tomato=13;s.bag.carrot=6;
  function keep(n){
    const before=H.list(s);assert.ok(F.reserve(s,'tomato',n));
    return H.reserveNote(s,'tomato',before);
  }
  assert.match(keep(1),/仍带 12 份/);
  assert.match(keep(2),/这趟带 11 份，补上了胡萝卜/);
  visit(s);assert.equal(H.count(s),12);
  assert.match(keep(3),/这趟带 10 份/);
  assert.match(keep(0),/已取消预留，.*仍带 10 份，回家可重装/);
  assert.equal(H.count(s),11);
  assert.equal(H.manifest(s).take,11);assert.equal(H.manifest(s,H.preview(s)).take,12);
  assert.equal(H.sell(s,'tomato',2),11);
  const before=clone(s),info=H.manifest(s);
  assert.equal(info.take,9);assert.equal(info.stay,8);
  assert.equal(info.rows[0].take,8);assert.equal(info.rows[0].spare,3);
  assert.deepEqual(s,before);
});

test('手写缺货显示实装量，已售、预留或留在保管区的货不会列为本次出售',()=>{
  const s=make();s.bag.tomato=12;s.bag.egg=5;
  H.manual(s,true);H.set(s,'tomato',12);F.reserve(s,'tomato',4);
  const pages={},ui={btn:()=>'',item:()=>'',controls:()=>'',show:(key,title,body)=>{pages[key]=body}};
  const book=H.book(ui,()=>s);
  const before=clone(s);
  book.haul();book.haulEdit();
  assert.match(pages.haul,/带 8 \/ 12 份/);assert.match(pages.haul,/手写货单缺 4 份/);
  assert.match(pages.haulEdit,/实装 8，缺 4/);assert.deepEqual(s,before);
  visit(s);H.auto(s);book.haul();
  assert.match(pages.haul,/现在回家重装可带 12 份/);
  assert.equal(H.count(s),8);assert.equal(H.sell(s),44);
  F.reserve(s,'tomato',0);assert.equal(Box.move(s,'tomato','in',4),4);
  const info=H.manifest(s);assert.equal(info.take,0);assert.equal(info.safe,4);
  assert.equal(info.spare,5);assert.equal(info.kept,0);
  book.haulReturn();assert.match(pages.haulReturn,/带 5 \/ 12 份/);
  F.reserve(s,'egg',5);assert.equal(H.manifest(s,H.preview(s)).take,0);
  assert.equal(H.manifest(s).stay,9);reload(s);
});
