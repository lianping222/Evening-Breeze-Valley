// 运行 node --test tests/tiers.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace',
  'wheat','workshop','warehouse','haul','tiers'])require('../'+file+'.js');
const {Farm:F,Tiers:T,Ranch:R,Workshop:M}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const visit=(s,place)=>F.travel(s,place,791,658);
const make=()=>F.create('girl','小禾','六一');
const reload=s=>{
  const next=F.validate(clone(s));assert.deepEqual(next,s);return next;
};
function loaded(){
  const s=make();
  s.coins=500000;
  for(const k of F.ids)s.bag[k]=9000;
  for(const k of R.resources)s.ranch.stock[k]=2000;
  for(const k of M.products)s.workshop.stock[k]=200;
  // 十二轮早熟麦占满初始 60 格，给后面城堡的产物和五处工坊的批次预留仓位。
  assert.ok(Warehouse.upgrade(s));assert.equal(Warehouse.capacity(s),240);
  visit(s,'wheat');Wheat.clear(s,0);Wheat.till(s,0);
  for(let i=0;i<12;i++){
    assert.ok(Wheat.sow(s,0,'early'));F.advance(s,2880);assert.equal(Wheat.reap(s,0),5);
  }
  assert.equal(Warehouse.fresh(s,'wheat'),60);
  for(const k of Terrace.ids){
    s.terrace.picked[k]=50;s.terrace.first[k]=s.day;s.terrace.stock[k]=100;
  }
  return s;
}
function settle(s){
  visit(s,'yard');assert.ok(F.build(s));
  visit(s,'village');for(const k of Hearth.ids)assert.ok(Hearth.build(s,k));
  visit(s,'garden');assert.ok(Garden.plant(s,'云上',''));
  visit(s,'lake');assert.ok(Lake.open(s));
  visit(s,'ranch');
  R.buildings.forEach((id,i)=>assert.ok(R.build(s,id,i)));
  M.buildings.forEach(id=>assert.ok(M.build(s,id)));
}

test('26 处建筑只能逐级修缮，越往上越费材料。最高级、未建成和未知建筑不动钱',()=>{
  let s=loaded();
  assert.equal(T.ids.length,26);
  for(const id of T.ids){
    const n=['cottage','coop'].includes(id)?1:0;
    assert.equal(T.level(s,id),n);
    if(!n)assert.ok(!T.improve(s,id));
  }
  assert.ok(!T.improve(s,'constructor'));assert.ok(!T.improve(s,'toString'));
  settle(s);s=reload(s);
  for(const id of T.ids){
    assert.equal(T.level(s,id),1);
    for(let n=2;n<=4;n++){
      const cost=T.price(id,n),before=Object.fromEntries(Object.keys(cost).map(k=>[k,T.amount(s,k)]));
      assert.deepEqual(T.cost(s,id),cost);
      if(n>2)for(const [k,v] of Object.entries(T.price(id,n-1)))assert.ok(cost[k]>v);
      assert.ok(T.improve(s,id));assert.equal(T.level(s,id),n);
      for(const [k,v] of Object.entries(cost))assert.equal(T.amount(s,k),before[k]-v);
      s=reload(s);
    }
    const end=clone(s);assert.ok(!T.improve(s,id));assert.deepEqual(s,end);
    assert.ok(Object.keys(T.bonus(id,4)).length);
  }
  assert.equal(T.ready(s),26);
  const gift=T.basket(s);assert.deepEqual(T.collect(s),gift);assert.equal(T.ready(s),0);
  assert.ok(!T.collect(s));reload(s);
});

test('预留晚餐和保管区的木料都不扣，缺一项不动工。当天升级两次只有一份礼物',()=>{
  let s=loaded();s.bag.wood=4;s.bag.egg=3;
  assert.equal(Warehouse.move(s,'wood','in',1),1);F.reserve(s,'egg',2);
  const old=clone(s);
  assert.ok(!T.improve(s,'cottage'));assert.deepEqual(s,old);
  assert.equal(Warehouse.move(s,'wood','out',1),1);assert.ok(!T.improve(s,'cottage'));
  F.reserve(s,'egg',1);assert.ok(T.improve(s,'cottage'));assert.equal(s.bag.egg,1);assert.equal(s.kept.egg,1);
  assert.deepEqual(T.collect(s,'cottage'),{flour:1,milk:1});s=reload(s);
  s.bag.wood=15;s.bag.egg=8;
  assert.ok(T.improve(s,'cottage'));assert.equal(T.ready(s),0);assert.ok(!T.collect(s));
  F.advance(s,145*1440);assert.equal(T.ready(s),1);assert.deepEqual(T.collect(s),{flour:2,milk:2});
  assert.ok(!T.collect(s));reload(s);
});

test('城堡和工坊原有收成照旧。搬动建筑、切地点、读档不能重复领奖，库存上限不吞礼',()=>{
  let s=loaded();settle(s);T.improve(s,'windmill');T.improve(s,'dairy');
  assert.ok(R.gather(s,'windmill'));assert.deepEqual(T.collect(s,'windmill'),{grain:2});
  assert.ok(R.move(s,R.castle(s).indexOf('windmill'),R.castle(s).indexOf('inn')));
  visit(s,'yard');s=reload(s);assert.ok(!T.collect(s,'windmill'));
  const n=s.workshop.stock.cheese;s.workshop.stock.cheese=100000000;
  assert.ok(!T.collect(s));assert.ok(T.due(s,'dairy'));s.workshop.stock.cheese=n;
  assert.deepEqual(T.collect(s),{cheese:1});assert.equal(s.workshop.stock.cheese,n+1);
  reload(s);
});

test('生产五站各升一级加一格，工时按新批次缩短。中途建风车、修缮、重载都保留排队顺序',()=>{
  let s=loaded();visit(s,'ranch');M.start(s,'grain');
  const hand=clone(s.workshop.jobs.windmill[0]);assert.equal(hand.tier,0);
  settle(s);
  for(const [id,key] of Object.entries({windmill:'grain',dairy:'cheese',loom:'cloth',bakery:'bun',patisserie:'shortcake'})){
    const base=M.recipes[key].minutes;
    for(let n=1;n<=4;n++){
      if(n>1)assert.ok(T.improve(s,id));
      assert.equal(M.capacity(s,id),3+n);
      assert.equal(M.minutes(s,key),Math.ceil(base*(11-n)/10));
      assert.ok(M.start(s,key));s=reload(s);
    }
    while(M.pending(s,id)<M.capacity(s,id))assert.ok(M.start(s,key));
    assert.ok(!M.start(s,key));s=reload(s);
  }
  assert.deepEqual(s.workshop.jobs.windmill[0],hand);
  assert.equal(M.pending(s),35);F.advance(s,1440*3);assert.equal(M.ready(s),35);
  for(const id of M.stations)assert.ok(M.take(s,id));
  assert.equal(M.pending(s),0);reload(s);
});

test('坏档不能绕过实物、工时与领取日期检查',()=>{
  const s=loaded();visit(s,'ranch');M.build(s,'dairy');T.improve(s,'dairy');M.start(s,'cheese');
  for(const patch of [
    a=>a.tiers.extra.hall=1,a=>a.tiers.extra.cottage=4,a=>a.tiers.taken.dairy=a.day+1,
    a=>a.tiers.taken.dairy=1,a=>a.tiers.taken.coop=a.day,a=>a.tiers.extra.dairy=0,
    a=>a.workshop.jobs.dairy[0].tier=4,a=>a.workshop.jobs.dairy[0].end--
  ]){
    const f=clone(s);patch(f);assert.throws(()=>F.validate(f));
  }
  const more=clone(s);more.tiers.extra.private=5;assert.deepEqual(F.validate(more),s);
});
