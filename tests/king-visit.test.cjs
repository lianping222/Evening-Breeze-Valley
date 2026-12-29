// 无需真实存档。只构造不能写回的绘图状态和一份独立新档。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const k of ['farm','life','homestead','friends','pasture','garden','fishing','air','world','lake','ranch','terrace',
  'wheat','workshop','works','gear','ledger','stargaze','haul','warehouse','tiers','crown','countryside','king-visit'])require('../'+k+'.js');
const {KingVisit:K,Farm:F}=window;

test('十五个地点和工坊街四季都能构造。样板不可导入，不能替自己的庄园解锁王城',()=>{
  const s=F.create('boy','禾','阿九'),before=JSON.stringify(s);
  assert.deepEqual(K.places.filter(k=>k!=='street').sort(),F.places.slice().sort());
  assert.equal(K.places.length,16);
  for(const place of K.places)for(let i=0;i<4;i++){
    const a=K.sample(place,i,435);
    assert.equal(a.place,place==='street'?'ranch':place);assert.equal(a.minute,435);
    assert.equal(F.season(a.day),i);assert.equal(a.demo,true);assert.ok(!Crown.found(a));
    assert.throws(()=>F.validate(JSON.parse(JSON.stringify(a))));
    assert.ok(Valley.signs(a).length>0);
    assert.ok(Gear.ids.every(k=>Gear.level(a,k)===4));
    assert.deepEqual(a.piers,{dock:4,bridge:4,pool:4});
  }
  assert.equal(JSON.stringify(s),before);assert.ok(!F.travel(s,'kingdom',789,618));
  assert.throws(()=>K.sample('constructor'));assert.throws(()=>K.sample('yard',7));
});

test('满级院落、作物、圈舍、工具与工场在每份样板中独立存在，不复用上一处的数据',()=>{
  const s=K.sample('ranch');
  assert.equal(Ranch.total(s),66);assert.equal(s.ranch.animals.length,60);
  assert.ok(Ranch.ids.every(k=>Ranch.herd(s,k).length===10&&Ranch.level(s,k)===5));
  assert.ok(s.plots.every(F.ripe));assert.equal(s.yardPlots,6);assert.equal(s.cleared,4);
  assert.equal(Terrace.ripe(s),12);assert.equal(Wheat.golden(s),6);
  assert.equal(Haul.level(s),5);assert.equal(Warehouse.level(s),5);
  assert.ok(Tiers.ids.every(k=>Tiers.level(s,k)===4));
  assert.ok(Works.ids.every(k=>Works.level(s,k)===4&&Works.ready(s,k)>0&&Works.staffed(s,k)));
  assert.ok(Workshop.buildings.every(k=>Workshop.built(s,k)));
  assert.ok(Workshop.stations.every(k=>Workshop.capacity(s,k)===9));
  assert.equal(Stargaze.count(s),8);assert.equal(Lake.stage(s),6);
  s.garden.layout[0]='';s.ranch.animals[0].name='改名';s.plots[0]=null;s.gear.can=1;
  const b=K.sample('ranch');assert.ok(b.garden.layout.every(Boolean));assert.equal(b.gear.can,4);
  assert.notEqual(b.ranch.animals[0].name,'改名');assert.ok(b.plots[0]);
});

test('灯会、船屋聚餐和王座大厅使用原有的场景判定，白天保留林间访客',()=>{
  const garden=K.sample('garden',3,720);assert.equal(Garden.tree(garden),'blossom');
  assert.deepEqual(Garden.visitors(garden),['hare','deer']);
  assert.ok(Friends.festival(K.sample('brook',1,1250)));
  assert.ok(!Lake.party(K.sample('lake',0,1010)));assert.ok(Lake.party(K.sample('lake',0,1275)));
  assert.ok(Ranch.party(K.sample('ranch',2,1260)));assert.ok(!Ranch.party(K.sample('street',2,1260)));
  assert.equal(Friends.schedule(K.sample('throne',0,930)).length,4);
});
