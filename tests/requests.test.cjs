const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const n of ['farm','life','homestead','friends','garden','pasture','fishing','wheat','ranch','terrace','workshop','tiers','haul','warehouse','requests'])require('../'+n+'.js');
function fresh(){
  const s=Farm.create('girl','小满','六一');Farm.travel(s,'ranch',800,627);
  for(const k of Farm.ids)s.bag[k]=90;
  s.coins=1200;s.ranch.stock.brick=120;return s;
}
const reload=s=>Farm.validate(JSON.parse(JSON.stringify(s)));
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
