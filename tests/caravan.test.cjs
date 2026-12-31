// 运行 node --test tests/caravan.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace','wheat',
  'workshop','warehouse','haul','tiers','caravan'])require('../'+id+'.js');
const {Farm:F,Caravan:C,Haul:H,Ranch:R}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const make=()=>{
  const s=F.create('girl','小禾','六一');
  F.travel(s,'yard',577,671);F.tend(s,0);F.collect(s);
  return s;
};
function reload(s){
  const next=F.validate(clone(s));assert.deepEqual(next,s);return next;
}
const nextStop=s=>F.advance(s,C.left(s));
const parcel=(a,n)=>[0,1,2].find(i=>C.size(a,i)===n);
function equip(){
  const s=make();
  s.coins=30000;s.sold=240;for(const id of F.ids)s.bag[id]=200;
  s.granary.stock=50;
  for(const id of R.resources)s.ranch.stock[id]=500;
  for(const id of Workshop.products)s.workshop.stock[id]=150;
  F.travel(s,'wheat',789,481);Wheat.clear(s,0);Wheat.till(s,0);
  for(let i=0;i<6;i++){
    Wheat.sow(s,0,'early');F.advance(s,2880);Wheat.reap(s,0);
  }
  for(const id of ['sunflower','rose']){
    s.terrace.first[id]=s.day;s.terrace.picked[id]=24;s.terrace.stock[id]=50;
  }
  F.travel(s,'ranch',677,618);
  R.buildings.forEach((id,i)=>assert.ok(R.build(s,id,i)));
  for(let i=1;i<5;i++)assert.ok(H.upgrade(s));
  return reload(s);
}

test('初到小院能备好第一趟，预留晚餐和库里那份都不能拿，重复出发不扣两遍',()=>{
  const s=make();assert.equal(C.phase(s),'home');assert.equal(C.count(s),0);
  assert.ok(!C.start(s,'grove',0,'dog'));
  F.reserve(s,'egg',2);assert.ok(!C.start(s,'ford',0,'dog'));
  F.reserve(s,'egg',1);Warehouse.move(s,'tomato','in',2);
  assert.ok(!C.start(s,'ford',0,'dog'));Warehouse.move(s,'tomato','out',1);
  assert.ok(C.start(s,'ford',0,'dog',()=>.01879));
  assert.equal(s.bag.egg,1);assert.equal(s.kept.egg,1);assert.equal(s.bag.tomato,0);
  assert.equal(s.warehouse.stock.tomato,1);assert.equal(C.left(s),30);
  const before=clone(s);assert.ok(!C.fork(s,1));assert.ok(!C.finish(s));assert.ok(!C.start(s,'ford',0,'dog'));
  assert.deepEqual(s,before);reload(s);
});

test('路口和中转站会等你。途中离线一年也不会自动选路、发奖或错过',()=>{
  let s=make();C.start(s,'ford',0,'dog',()=>0);
  F.advance(s,29.95);assert.equal(C.phase(s),'road');
  F.tick(s,1);assert.equal(C.phase(s),'fork');
  s.stamp=1;F.away(s,1+365*F.dayMs);s=reload(s);
  assert.equal(C.phase(s),'fork');assert.equal(C.trips(s),0);
  assert.ok(C.challenge(s.caravan.active));assert.ok(C.fork(s,0));
  assert.ok(!C.fork(s,1));assert.equal(C.capacity(s.caravan.active),1);
  nextStop(s);s=reload(s);assert.equal(C.phase(s),'camp');assert.ok(!C.send(s));
  const i=parcel(s.caravan.active,1);assert.ok(!C.arrange(s,parcel(s.caravan.active,2)));
  assert.ok(C.arrange(s,i));assert.ok(C.arrange(s,i));assert.ok(!C.send(s));
  F.advance(s,5000);assert.equal(C.phase(s),'camp');
  assert.ok(C.arrange(s,i));s=reload(s);assert.ok(C.send(s));assert.ok(!C.arrange(s,i));
  nextStop(s);assert.equal(C.phase(s),'arrived');s=reload(s);
  const expected=C.reward(s.caravan.active);assert.deepEqual(C.finish(s),expected);
  assert.equal(H.left(s),5);assert.equal(C.trips(s),1);assert.equal(C.stamps(s),1);
  const after=clone(s);assert.ok(!C.finish(s));assert.deepEqual(s,after);reload(s);
});

test('四条线路两类货物各走一趟。马车与驮羊搭配能装六格，集齐十二枚邮戳',()=>{
  let s=equip();
  for(const [j,id] of C.ids.entries()){
    for(const cargo of [0,1]){
      assert.ok(C.start(s,id,cargo,'alpaca',()=>.00661));
      nextStop(s);C.fork(s,1);nextStop(s);s=reload(s);
      const a=s.caravan.active;assert.equal(C.capacity(a),6);
      for(const n of cargo?[1]:[4,2])assert.ok(C.arrange(s,parcel(a,n)));
      if(!cargo)assert.ok(!C.arrange(s,parcel(a,1)));
      assert.ok(C.send(s));nextStop(s);
      const expected=C.reward(a),before=Object.fromEntries(Object.keys(expected).map(k=>[k,Workshop.amount(s,k)]));
      assert.deepEqual(C.finish(s),expected);s=reload(s);
      for(const [k,n] of Object.entries(expected))assert.equal(Workshop.amount(s,k),before[k]+n);
      assert.equal(C.count(s),j+1);assert.equal(C.trips(s),j*2+cargo+1);
    }
    assert.equal(C.stamps(s),(j+1)*3);
  }
});

test('随机风况的结果随出发记录保存。所有伙伴和档位即使走最颠簸的路，也至少能接一份委托',()=>{
  for(const id of C.ids)for(const ally of C.friends)for(const path of [0,1])for(const seed of [0,199,244,3829,999999]){
    const a={id,ally,path,seed,mask:0,level:C.routes[id].level};
    const picks=[0,1,2].map(i=>C.size(a,i));
    assert.deepEqual(picks.sort(),[1,2,4]);assert.ok(C.capacity(a)>=1);
    const minutes=2*C.duration(a)+C.duration(a,path);
    if(id==='ford')assert.ok(minutes>=60&&minutes<=120);
    if(id==='beacon')assert.ok(minutes>2*1440);
  }
  const s=make();C.start(s,'ford',0,'duck',()=>.000198);
  assert.ok(!C.challenge(s.caravan.active));assert.equal(C.left(s),26);
  assert.equal(C.challenge(reload(s).caravan.active),false);
});

test('满仓失败保留整份回礼，清出空位后只能领取一次',()=>{
  const s=make();C.start(s,'ford',0,'alpaca');
  nextStop(s);C.fork(s,1);nextStop(s);C.arrange(s,0);C.send(s);nextStop(s);
  s.bag.wood=100000000;const before=clone(s);
  assert.equal(C.finish(s),false);assert.deepEqual(s,before);
  s.bag.wood=0;assert.ok(C.finish(s));assert.equal(C.trips(s),1);reload(s);
});

test('坏档不能伪造行程、时间、货位、无效伙伴或邮戳',()=>{
  const s=make();assert.ok(C.start(s,'ford',0,'dog',()=>0));
  for(const patch of [
    a=>a.active.id='constructor',a=>a.active.ally='other',a=>a.active.start++,a=>a.active.level=4,
    a=>a.active.seed=-1,a=>a.active.cargo=2,a=>a.active.fork=0,a=>a.active.sent=0,a=>a.marks[0][0]=1,
    a=>a.visits[0]=3,a=>a.active.mask=1
  ]){
    const bad=clone(s.caravan);patch(bad);assert.throws(()=>C.validate(bad,s));
  }
  nextStop(s);C.fork(s,0);nextStop(s);
  const bad=clone(s.caravan);bad.active.mask=7;assert.throws(()=>C.validate(bad,s));
});
