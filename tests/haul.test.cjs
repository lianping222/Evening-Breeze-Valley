// 运行 node --test tests/haul.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace','wheat','workshop','warehouse','haul'])require('../'+file+'.js');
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
  const expect=6*11+6*5,seeds=clone(s.seeds);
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
  assert.equal(H.sell(s,'tomato',1),5);assert.equal(H.left(s),3);
  assert.equal(H.count(s),11);assert.equal(H.sell(s,'tomato'),55);assert.equal(H.left(s),2);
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

test('全谷五次成交共用，整车、一份、一种都各算一次。购物、拒绝、送订单不计数',()=>{
  let s=make();s.coins=500;
  visit(s);assert.ok(Pasture.buy(s,'sheep'));visit(s,'wheat');
  Wheat.clear(s,0);Wheat.till(s,0);Wheat.sow(s,0,'early');
  visit(s,'terrace');Terrace.sow(s,0,0,'sunflower');F.advance(s,3*1440);
  Terrace.harvest(s,0,0);assert.ok(Terrace.sell(s,'sunflower'));
  visit(s,'wheat');assert.ok(Wheat.reap(s,0));assert.ok(Wheat.sell(s,1));
  visit(s,'meadow');assert.equal(Pasture.collect(s,'sheep'),1);
  visit(s,'ranch');s.workshop.stock.bun=2;assert.ok(Workshop.sell(s,'bun',1));
  s.bag.egg=42;visit(s);assert.ok(Pasture.sell(s));assert.equal(H.left(s),1);
  assert.ok(H.sell(s,'egg',1));assert.equal(H.count(s),11);assert.equal(H.trips(s),5);
  assert.ok(!H.canSell(s));assert.equal(H.sell(s,'all'),0);
  assert.ok(F.buy(s,'flour'));assert.equal(H.left(s),0);
  for(const k of ['village','wood','village','brook','village'])visit(s,k);
  assert.equal(H.sell(s,'egg',1),0);s=reload(s);
  visit(s,'terrace');assert.equal(Terrace.sell(s,'sunflower'),0);assert.ok(Terrace.trade(s,'sunflower'));
  visit(s,'wheat');assert.equal(Wheat.sell(s,1),0);
  visit(s,'ranch');assert.equal(Workshop.sell(s,'bun',1),0);assert.ok(Workshop.deliver(s,'eggs'));
  assert.equal(H.trips(s),5);
  visit(s);s.minute=1400;F.advance(s,60);
  assert.equal(s.minute,20);assert.equal(H.left(s),5);
  assert.ok(H.sell(s,'all'));assert.equal(H.left(s),4);reload(s);
});

test('自动整理不动已装货，整批售出后不跨日补货。下一天卖剩余数量重新计数',()=>{
  const s=make();s.bag.tomato=60;s.bag.carrot=30;
  H.manual(s,true);H.set(s,'tomato',12);Box.setAuto(s,20);
  Box.tidy(s);assert.ok(F.available(s,'tomato')>=12);
  visit(s);H.auto(s);assert.equal(H.count(s),12);Box.tidy(s);
  assert.equal(H.sell(s,'tomato',1),5);
  F.advance(s,1440);assert.equal(H.trips(s),0);assert.equal(H.count(s),11);
  assert.ok(H.sell(s));assert.equal(H.trips(s),1);assert.equal(H.count(s),0);
  F.advance(s,1440*365);assert.ok(!H.count(s));assert.equal(H.left(s),5);reload(s);
});

test('五级运力逐级花费材料。升级不补货，牛车要磨坊，马车要完整城堡',()=>{
  let s=make();s.bag.wood=300;s.bag.milk=8;s.bag.maize=20;s.bag.daisies=20;s.bag.apple=500;
  for(const k of R.resources)s.ranch.stock[k]=500;
  s.coins=12000;visit(s);F.reserve(s,'wood',298);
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
    a=>a.plan.egg=2,a=>a.mode='fake',a=>a.plan.seed=1,a=>a.load.constructor=1
  ]){
    const raw=clone(s);change(raw.haul);assert.throws(()=>F.validate(raw));
  }
  const bad=clone(s);bad.place='yard';assert.throws(()=>F.validate(bad));
  const old=clone(s);old.v=3;delete old.haul;
  const migrated=F.validate(old);assert.equal(H.count(migrated),12);reload(migrated);
  s.coins=100000000;const full=clone(s);assert.equal(H.sell(s),0);assert.deepEqual(s,full);
});
