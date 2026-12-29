// 运行 node --test tests/workshop.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace','workshop'])require('../'+file+'.js');
const {Farm:F,Ranch:R,Workshop:W,Terrace:T}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const make=()=>{
  const s=F.create('girl','小禾','六一');F.travel(s,'ranch',666,555);
  return s;
};
const abundant=()=>{
  const s=make();F.advance(s,1440*13);s.coins=5000;s.granary.stock=50;
  for(const id of F.ids)s.bag[id]=200;
  for(const id of R.resources)s.ranch.stock[id]=150;
  for(const id of T.ids){
    s.terrace.picked[id]=25;s.terrace.first[id]=s.day;
    s.terrace.stock[id]=50;
  }
  return s;
};
function reload(s){
  const next=F.validate(clone(s));assert.deepEqual(next,s);return next;
}

test('手磨开局能用，做出的饲料可以喂小院鸡群和牧场鸡猪，不动预留晚饭和食槽',()=>{
  let s=make();
  F.travel(s,'yard',845,611);assert.ok(F.plant(s,1,'maize'));
  F.newDay(s);assert.equal(F.tend(s,1),'harvest');assert.equal(F.tend(s,2),'harvest');
  F.travel(s,'ranch',745,613);F.reserve(s,'carrot',s.bag.carrot);
  const start=clone(s);
  assert.ok(!W.start(s,'grain'));assert.ok(!W.start(s,'cheese'));
  assert.deepEqual(s,start);F.reserve(s,'carrot',1);
  assert.equal(W.minutes(s,'grain'),90);assert.ok(W.start(s,'grain'));
  assert.ok(!W.start(s,'grain'));assert.equal(W.pending(s),1);assert.equal(W.ready(s),0);
  assert.equal(s.bag.carrot,1);assert.equal(s.kept.carrot,1);
  F.advance(s,89);s=reload(s);
  assert.ok(!W.take(s,'windmill'));F.advance(s,1);
  assert.deepEqual(W.take(s,'windmill'),{grain:3});assert.ok(!W.take(s,'windmill'));
  assert.equal(s.granary.stock,5);assert.ok(F.feed(s,'hen'));
  assert.ok(R.upgrade(s,'hen'));const hen=R.adopt(s,'hen');
  assert.ok(R.feed(s,hen.id,'grain'));assert.ok(!R.feed(s,hen.id,'grain'));
  s.coins=300;s.bag.wood=13;s.bag.carrot=5;s.bag.cabbage=2;
  for(const k of ['pig','sheep']){
    assert.ok(R.upgrade(s,k));const a=R.adopt(s,k);
    assert.equal(R.feed(s,a.id,'grain'),k==='pig');
  }
  assert.equal(s.granary.stock,2);reload(s);
});

test('排队串行生产，半路修风车不改旧批次，分批领取，离线跨年后不会丢',()=>{
  let s=abundant();
  s.minute=1408.37163;
  assert.ok(W.start(s,'grain'));assert.ok(R.build(s,'windmill',0));
  assert.equal(W.minutes(s,'grain'),30);
  for(const key of ['flour','grain','pumpkinFeed'])assert.ok(W.start(s,key));
  assert.ok(!W.start(s,'flour'));assert.equal(W.pending(s,'windmill'),4);
  F.advance(s,89);assert.equal(W.ready(s),0);
  F.advance(s,1);assert.deepEqual(W.take(s,'windmill'),{grain:3});s=reload(s);
  F.advance(s,39);assert.equal(W.ready(s),0);F.advance(s,1);assert.equal(W.ready(s),1);
  s.stamp=1;F.away(s,1+365*86400000);s=reload(s);
  assert.equal(W.ready(s),3);assert.deepEqual(W.take(s,'windmill'),{flour:3,grain:8});reload(s);
});

test('三座工坊各自开工，做面包、果酱和香囊。卖整篓不动成品，建好景观可休息',()=>{
  let s=abundant();assert.ok(!W.rest(s,'pergola'));assert.ok(!W.start(s,'jam'));
  for(const k of ['dairy','loom','bakery']){
    assert.ok(W.build(s,k));assert.ok(!W.build(s,k));
  }
  assert.ok(W.start(s,'cloth'));assert.ok(W.start(s,'cheese'));assert.ok(W.start(s,'bun'));
  assert.ok(W.start(s,'jam'));assert.equal(W.pending(s),4);
  F.advance(s,300);assert.equal(W.ready(s),4);s=reload(s);
  assert.deepEqual(W.take(s,'loom'),{cloth:2});assert.deepEqual(W.take(s,'dairy'),{cheese:2});
  assert.deepEqual(W.take(s,'bakery'),{bun:2,jam:3});
  assert.ok(W.start(s,'sachet'));assert.ok(W.start(s,'roseBag'));assert.ok(W.start(s,'cheeseBun'));
  assert.ok(W.start(s,'honeyCheese'));
  for(let i=0;i<2;i++)assert.ok(W.start(s,'cloth'));
  F.advance(s,1440);
  assert.deepEqual(W.take(s,'loom'),{sachet:8,cloth:4});
  assert.deepEqual(W.take(s,'bakery'),{bun:4});assert.deepEqual(W.take(s,'dairy'),{cheese:4});
  for(let i=0;i<2;i++)assert.ok(W.start(s,'cloth'));
  F.advance(s,600);assert.deepEqual(W.take(s,'loom'),{cloth:4});
  for(const k of ['pavilion','fountain','pergola']){
    assert.ok(W.build(s,k));assert.ok(W.rest(s,k));assert.ok(!W.rest(s,k));
  }
  F.sell(s,'all');assert.equal(s.workshop.stock.sachet,8);
  assert.equal(W.sell(s,'sachet',9),0);assert.equal(W.sell(s,'sachet',8),W.goods.sachet.sale*8);reload(s);
});

test('同张订单每天只交一回，跨季仍可交，累计 64 单解锁所有印章，加速只算新批次',()=>{
  let s=abundant();
  for(const k of W.products)s.workshop.stock[k]=100;
  assert.ok(W.start(s,'grain'));
  assert.equal(W.orderIds.length,16);const d=s.day;
  for(let i=0;i<4;i++){
    for(const key of W.orderIds){
      assert.ok(W.possible(s,key));assert.ok(W.deliver(s,key));
      const paid=clone(s);assert.ok(!W.deliver(s,key));assert.deepEqual(paid,s);
    }
    s=reload(s);
    if(!i){
      assert.equal(s.workshop.jobs.windmill[0].end,W.stamp(s)+90);
      assert.equal(W.minutes(s,'grain'),81);
    }
    F.advance(s,13*1440);
  }
  assert.equal(s.day,d+52);assert.equal(W.grade(s),5);assert.equal(W.total(s),64);
  assert.equal(W.capacity(s,'windmill'),3);assert.equal(W.minutes(s,'grain'),72);
  assert.deepEqual(s.bonds,{vera:16,otto:16,neighbor:16,angler:16});reload(s);
});

test('缺料、背篓放不下、错误地点和不存在的配方都不改变订单与库存',()=>{
  const s=abundant();F.reserve(s,'egg',s.bag.egg);
  const a=clone(s);
  assert.ok(!W.deliver(s,'eggs'));assert.ok(!W.deliver(s,'constructor'));
  assert.ok(!W.build(s,'constructor'));assert.ok(!W.start(s,'constructor'));assert.deepEqual(s,a);
  s.coins=100000000;assert.ok(!W.deliver(s,'boards'));
  F.travel(s,'yard',552,435);
  const b=clone(s);assert.ok(!W.build(s,'bakery'));assert.ok(!W.start(s,'grain'));assert.deepEqual(s,b);
  F.travel(s,'ranch',721,579);s.granary.stock=99999998;
  W.start(s,'grain');F.advance(s,400);assert.ok(!W.take(s,'windmill'));assert.equal(W.ready(s),1);
  assert.ok(F.feed(s,'hen'));assert.deepEqual(W.take(s,'windmill'),{grain:3});reload(s);
});

test('存档拒绝异常排队时间、超额任务、未建工坊开工、冒领订单和重复印章',()=>{
  const s=abundant();W.start(s,'grain');
  for(const patch of [
    a=>a.jobs.windmill[0].start++,a=>a.jobs.windmill[0].end++,a=>a.jobs.windmill[0].key='jam',
    a=>a.jobs.windmill[0].grade=2,a=>a.jobs.windmill.push(a.jobs.windmill[0]),
    a=>a.jobs.windmill[0].hand=false,a=>a.jobs.dairy=a.jobs.windmill,
    a=>a.stock.jam=-1,a=>a.delivered.eggs=2,a=>a.rest.fountain=s.day,a=>a.opened.dairy=s.day+1
  ]){
    const raw=clone(s);patch(raw.workshop);assert.throws(()=>F.validate(raw));
  }
  const extra=clone(s);extra.workshop.jobs.windmill[0].extra=true;
  assert.deepEqual(F.validate(extra),s);
});
