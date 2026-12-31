// node --test tests/warehouse.test.cjs。所有检查都用内存里的临时山谷。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['farm','life','homestead','friends','garden','pasture','fishing','stargaze','lake','ranch','wheat','terrace','workshop','haul','warehouse'])require('../'+name+'.js');
const {Farm:F,Warehouse:W,Workshop:M,Wheat:B,Ranch:R,Terrace:T}=window;
const make=()=>F.create('girl','田禾','六一');
const clone=s=>JSON.parse(JSON.stringify(s));
function load(s){
  const result=F.validate(clone(s));
  assert.deepEqual(result,s);
  return result;
}
function rich(){
  const s=make();
  s.coins=20000;s.bag.wood=1000;
  for(const k of R.resources)s.ranch.stock[k]=500;
  return s;
}

test('一畦带加成的番茄要三格。差一格、满仓和旧按钮重按都不增发或扣加成',()=>{
  let s=make();s.full=1;s.bag.wood=60;W.move(s,'wood','in',60);
  for(const space of [0,1,2]){
    assert.equal(W.free(s),space);const before=clone(s);
    assert.equal(F.tend(s,0),'full');assert.deepEqual(s,before);s=load(s);
    assert.equal(W.move(s,'wood','out',1),1);
  }
  assert.equal(F.tend(s,0),'harvest');assert.equal(s.full,0);assert.equal(W.stored(s,'tomato'),3);
  assert.equal(W.used(s),60);assert.equal(W.received(s,{tomato:3}),false);
  assert.equal(F.tend(s,0),undefined);assert.equal(s.bag.tomato,3);
  assert.ok(F.reserve(s,'tomato',1));assert.equal(W.maximum(s,'tomato','in'),2);
  assert.equal(W.move(s,'tomato','in',2),2);assert.equal(W.used(s),60);assert.equal(W.fresh(s),1);
  assert.ok(F.take(s,'tomato',1));assert.equal(W.free(s),1);load(s);
});

test('周转标记不能当成另一份库存，也不能挤占种子袋和保管区',()=>{
  const s=make();F.tend(s,0);s.bag.wood=59;
  assert.ok(!W.received(s,{wood:59}));assert.ok(!W.received(s,{tomato:1}));
  assert.ok(!W.received(s,{'seed-tomato':1}));assert.equal(W.used(s),2);
  for(const bad of [{tomato:3},{foo:1},{'seed-tomato':1},{tomato:2,wood:59}]){
    const raw=clone(s);raw.warehouse.fresh=bad;assert.throws(()=>F.validate(raw));
  }
});

test('收前能看见整畦产量和所差的空位，连点会考虑增产、饱腹和排队顺序',()=>{
  for(const harvested of [0,3,7,11,12]){
    for(const space of [1,3,5,10,17,24,60]){
      const s=make();
      s.harvests=harvested;s.full=1;
      s.plots[1]={...s.plots[0]};s.plots[2]={...s.plots[0]};
      s.bag.wood=60-space;W.move(s,'wood','in',s.bag.wood);
      const before=clone(s);
      const estimates=[F.harvestPlan(s,0),F.harvestPlan(s,1,[0]),F.harvestPlan(s,2,[0,0,1])];
      assert.deepEqual(s,before);
      for(const [i,q] of estimates.entries()){
        assert.equal(q.free,W.free(s));
        const n=s.bag.tomato,full=s.full;
        const result=F.tend(s,i);
        if(q.fits){
          assert.equal(result,'harvest');assert.equal(s.bag.tomato-n,q.n);assert.equal(full-s.full,q.bonus);
        }else{
          assert.equal(result,'full');assert.equal(q.short,q.n-q.free);assert.equal(s.full,full);assert.ok(F.ripe(s.plots[i]));
        }
      }
      load(s);
    }
  }
});

test('免费木箱起步，按份数、整类、整仓存取。晚饭、食槽、整篓卖出都不能扣仓库',()=>{
  let s=make();
  assert.equal(W.level(s),1);assert.equal(W.free(s),60);assert.equal(W.used(s),0);
  s.bag.tomato=5;s.bag.carrot=3;s.bag.maize=4;s.bag.common=3;
  assert.ok(F.reserve(s,'tomato',2));assert.ok(F.setAside(s,'hen','maize'));
  assert.equal(W.move(s,'tomato','in',5),0);assert.equal(W.move(s,'tomato','in',2),2);
  assert.equal(W.bulk(s,'bag','in'),7);assert.equal(s.bag.tomato,2);
  assert.equal(W.bulk(s,'fish','in'),3);assert.equal(W.used(s),12);
  assert.deepEqual(s.granary.hen,['maize']);assert.equal(F.sell(s,'all'),0);
  assert.ok(!F.feed(s,'hen','maize'));assert.ok(!Life.canCook(s,'braised','common'));
  assert.equal(W.bulk(s,'fish','out'),3);assert.ok(F.sell(s,'all')>0);
  assert.equal(W.bulk(s,'bag','out'),9);assert.equal(W.used(s),0);assert.equal(s.kept.tomato,2);
  s=load(s);assert.equal(s.bag.tomato,5);assert.equal(s.bag.maize,3);
});

test('五级逐步扩建。缺一件材料、库内材料、晚饭留菜不能抵扣，最后要有主楼',()=>{
  const s=rich();F.reserve(s,'wood',997);const before=clone(s);
  assert.ok(!W.upgrade(s));assert.deepEqual(before,s);F.reserve(s,'wood',0);
  W.move(s,'wood','in',60);assert.equal(W.free(s),0);
  for(const size of [240,900,3600]){
    assert.ok(W.upgrade(s));assert.equal(W.capacity(s),size);assert.equal(W.used(s),60);load(s);
  }
  assert.ok(W.needsHall(s));assert.ok(!W.upgrade(s));
  F.travel(s,'ranch',800,643);assert.ok(R.build(s,'hall',2));
  W.bulk(s,'materials','in');assert.ok(!W.upgrade(s));
  W.bulk(s,'materials','out');assert.ok(W.upgrade(s));assert.equal(W.capacity(s),12000);
  assert.ok(!W.upgrade(s));load(s);
});

test('普通和珍稀种子、梯田、麦粒、粮袋、工坊成品、建材、两处羊毛各归原位',()=>{
  let s=rich();W.upgrade(s);W.upgrade(s);
  s.bag.wood=2;for(const k of R.resources)s.ranch.stock[k]=2;
  F.travel(s,'terrace',800,500);
  s.terrace.seeds.lotus=2;assert.ok(T.sow(s,0,0,'lotus'));assert.ok(T.water(s,0,0));
  F.travel(s,'wheat',800,650);assert.ok(B.clear(s,0));assert.ok(B.till(s,0));assert.ok(B.sow(s,0,'early'));
  F.travel(s,'village',800,600);assert.ok(Pasture.buy(s,'sheep'));F.advance(s,1440*12);
  F.travel(s,'meadow',610,610);assert.equal(Pasture.collect(s,'sheep'),1);
  F.travel(s,'wheat',800,650);assert.equal(B.reap(s,0),5);
  F.travel(s,'terrace',800,500);assert.ok(T.harvest(s,0,0));
  F.travel(s,'ranch',800,643);s.workshop.stock.cloth=6;
  const values=s=>W.ids.map(id=>W.available(s,id)),first=values(s);
  const n=W.bulk(s,'all','in');
  assert.equal(n,first.reduce((a,b)=>a+b,0));assert.equal(W.used(s),n);assert.ok(values(s).every(v=>!v));
  assert.equal(s.warehouse.stock.lotus,3);assert.equal(s.warehouse.stock['seed-lotus'],2);
  assert.equal(s.warehouse.stock['seed-maize'],2);assert.equal(s.warehouse.stock.grain,2);
  assert.equal(s.warehouse.stock.wheat,5);assert.equal(s.wheat.seed,1);
  assert.equal(s.warehouse.stock.wool,2);assert.equal(s.warehouse.stock.fleece,1);
  assert.ok(!M.start(s,'wheatFlour'));assert.ok(!M.deliver(s,'curtains'));assert.equal(M.sell(s,'cloth'),0);
  assert.ok(!R.upgrade(s,'pig'));assert.equal(R.amount(s,'wool'),0);
  s=load(s);assert.equal(W.bulk(s,'all','out'),n);assert.deepEqual(values(s),first);load(s);
});

test('自动整理只收超出的普通收成，手取物品经重开仍保留，用掉后再收新货，仓满不丢',()=>{
  let s=make();s.bag.tomato=22;s.kept.tomato=2;s.bag.carp=55;
  assert.equal(W.tidy(s),0);assert.equal(W.used(s),0);
  assert.ok(W.setAuto(s,50));assert.equal(W.tidy(s),25);
  assert.equal(W.carried(s),50);assert.equal(s.bag.tomato>=2,true);assert.equal(s.kept.tomato,2);
  assert.equal(W.move(s,'tomato','out',3),3);assert.equal(W.tidy(s),0);
  s=load(s);assert.equal(W.tidy(s),0);assert.equal(W.carried(s),53);
  s.bag.egg=6;assert.equal(W.tidy(s),6);assert.equal(s.bag.tomato,5);assert.equal(s.warehouse.stock.egg,6);
  F.take(s,'tomato',3);W.tidy(s);s.bag.apple=88;assert.equal(W.tidy(s),32);
  assert.equal(W.free(s),0);assert.equal(s.bag.apple,56);assert.equal(W.tidy(s),0);
  assert.equal(s.bag.apple+s.warehouse.stock.apple,88);assert.equal(s.seeds.maize,2);assert.equal(s.granary.stock,2);
  assert.ok(W.setAuto(s,0));assert.equal(W.tidy(s),0);assert.equal(W.bulk(s,'all','out')>0,true);
  assert.equal(s.bag.apple,88);assert.equal(s.bag.egg,6);assert.equal(s.bag.tomato,19);load(s);
});

test('仓库不能把赶集已经装好的货和手选货单悄悄拿走，预留菜不占背篓份数',()=>{
  for(const village of [true,false]){
    const s=make();s.bag.tomato=16;s.bag.egg=35;s.bag.maize=23;s.kept.maize=23;
    if(village)F.travel(s,'village',800,650);
    else{Haul.manual(s,true);assert.ok(Haul.set(s,'tomato',12))}
    W.setAuto(s,20);assert.equal(W.tidy(s),31);
    assert.equal(s.bag.egg,8);assert.equal(s.bag.tomato,12);assert.equal(s.bag.maize,23);
    assert.equal(W.used(s),31);assert.equal(W.carried(s),20);load(s);
    assert.equal(W.move(s,'tomato','in',10),10);
    assert.equal(Haul.count(s),2);load(s);
    assert.equal(W.move(s,'tomato','out',10),10);
    assert.equal(Haul.count(s),village?2:12);load(s);
  }
});

test('数量、仓容和来源都要核对，未知物品、越界、坏档、额外字段不会污染原状态',()=>{
  const s=make();s.bag.tomato=400;
  const original=clone(s);
  for(const n of [0,1.1,-10,61,1e20,NaN,'2'])assert.equal(W.move(s,'tomato','in',n),0);
  for(const id of ['coins','constructor','__proto__','seed-wheat','notAnItem'])assert.equal(W.move(s,id,'in',1),0);
  for(const n of [10,21,'50',Infinity,1.1])assert.ok(!W.setAuto(s,n));
  assert.deepEqual(s,original);W.move(s,'tomato','in',5);s.bag.tomato=100000000;
  assert.equal(W.move(s,'tomato','out',1),0);assert.equal(W.bulk(s,'all','out'),0);load(s);
  for(const corrupt of [
    a=>a.level=0,a=>a.level=5,a=>a.stock.tomato=61,a=>a.stock.maize=-1,a=>a.stock.egg='4',
    a=>a.stock.wheat=1,a=>a.stock.lotus=1,a=>a.stock.fleece=1,a=>a.auto=3,a=>a.carry.egg=1,
    a=>delete a.stock.mint,a=>a.stock=null
  ]){
    const bad=clone(s);corrupt(bad.warehouse);assert.throws(()=>F.validate(bad));
  }
  const dirty=clone(s);dirty.warehouse.stock.strange=3;dirty.warehouse.extra={};
  assert.deepEqual(F.validate(dirty),s);
});
