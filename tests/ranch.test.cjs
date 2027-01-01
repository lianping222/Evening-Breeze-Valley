// 运行 node --test tests/ranch.test.cjs。最后一条从空牧场出发，所有建材由谷中正常玩法取得。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace',
  'wheat','workshop','warehouse','haul','works'])require('../'+file+'.js');
const {Farm:F,Ranch:R,Life:L,Pasture:P}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const make=()=>{
  const s=F.create('boy','小禾','六一');assert.ok(F.travel(s,'ranch',798,641));return s;
};
const rich=()=>{
  const s=make();
  s.coins=50000;
  for(const k of F.ids)s.bag[k]=999;
  for(const k of R.resources)s.ranch.stock[k]=999;
  return s;
};
const verify=s=>assert.deepEqual(R.validate(clone(s.ranch),s.day),s.ranch);

test('零金币可建鸡舍和领第一只小鸡，保留晚餐的玉米不喂，一天只加餐一次',()=>{
  const s=make();s.coins=0;
  assert.equal(R.adopt(s,'hen'),false);
  assert.ok(R.upgrade(s,'hen'));assert.equal(R.level(s,'hen'),1);
  const a=R.adopt(s,'hen');assert.equal(a.name,'小米');
  assert.equal(s.coins,0);assert.equal(R.adopt(s,'hen'),false);
  assert.equal(R.until(s,a),2);assert.equal(R.release(s,a.id),false);
  assert.equal(R.collectAll(s,'hen'),false);
  s.bag.maize=2;F.reserve(s,'maize',2);
  assert.equal(R.feed(s,a.id),false);
  F.reserve(s,'maize',1);
  assert.ok(R.feed(s,a.id));assert.equal(R.until(s,a),1);
  s.bag.maize++;assert.ok(!R.feed(s,a.id));assert.equal(s.bag.maize,2);
  assert.ok(R.rename(s,a.id,'<棉>花糖'));assert.equal(a.name,'棉花糖');
  verify(s);F.newDay(s);assert.ok(R.grown(s,a));
  assert.deepEqual(R.collect(s,a.id),{egg:1});
  assert.equal(R.collectAll(s,'hen'),false);assert.equal(R.feed(s,a.id),false);
  assert.equal(s.bag.egg,1);assert.equal(s.ranch.stock.brick,0);assert.equal(a.first,s.day);verify(s);
  assert.deepEqual(R.release(s,a.id),R.animals.hen.gift);
  const next=R.adopt(s,'hen');assert.ok(next.id>a.id);
  assert.equal(s.coins,R.animals.hen.gift.coins-R.animals.hen.price);
  assert.ok(!R.release(s,a.id));assert.ok(!R.rename(s,a.id,'新名字'));verify(s);
});

test('鸭蛋与鸡蛋分开，羊驼绒和羊毛共用仓库。加餐每天一次，送新家不再回赠建材',()=>{
  const s=rich();
  assert.ok(R.upgrade(s,'duck'));assert.ok(R.upgrade(s,'alpaca'));
  const duck=R.adopt(s,'duck'),cria=R.adopt(s,'alpaca');
  const {stock}=s.granary;
  assert.ok(!R.feed(s,cria.id,'grain'));assert.equal(s.granary.stock,stock);
  assert.ok(R.feed(s,duck.id,'grain'));assert.equal(s.granary.stock,stock-1);
  assert.ok(!R.feed(s,duck.id));assert.ok(!R.release(s,duck.id));
  assert.ok(R.feed(s,cria.id));assert.ok(!R.feed(s,cria.id,'grain'));verify(s);
  F.newDay(s);assert.ok(R.feed(s,duck.id));
  assert.ok(R.grown(s,duck));assert.ok(!R.feed(s,duck.id,'grain'));
  const egg=s.bag.egg,duckEgg=s.bag.duckEgg,wood=s.bag.wood;
  const materials=clone(s.ranch.stock);
  F.reserve(s,'egg',egg);F.reserve(s,'wood',wood);
  assert.deepEqual(R.collect(s,duck.id),{duckEgg:1});
  assert.equal(F.available(s,'duckEgg'),duckEgg+1);assert.equal(F.available(s,'egg'),0);assert.equal(F.available(s,'wood'),0);
  assert.equal(s.kept.egg,egg);assert.equal(s.kept.wood,wood);assert.equal(R.until(s,duck),2);
  F.advance(s,4*1440);const wool=R.amount(s,'wool');
  assert.deepEqual(R.collect(s,cria.id),{wool:1});
  assert.equal(R.amount(s,'wool'),wool+1);assert.equal(s.pasture.wool,0);
  assert.equal(R.until(s,cria),3);verify(s);
  for(const a of [duck,cria]){
    assert.deepEqual(R.release(s,a.id),R.animals[a.kind].gift);
    assert.ok(!R.release(s,a.id));verify(s);
  }
  assert.equal(s.bag.wood,wood);
  for(const k of ['brick','stone','beam'])assert.equal(s.ranch.stock[k],materials[k]);
});

test('牛羊、白鸭与羊驼长大后每轮可加一份。按原食谱扣粮，不动预留和保管区，鸭子可选饲料',()=>{
  for(const kind of ['cow','sheep','duck','alpaca']){
    const s=rich(),{days,period,product,food}=R.animals[kind];
    assert.ok(R.upgrade(s,kind));
    const a=R.adopt(s,kind),b=R.adopt(s,kind);
    assert.ok(!R.treat(s,a.id));
    F.advance(s,1440*days);
    const grain=s.granary.stock,stock=s.bag[food];
    assert.equal(Warehouse.move(s,food,'in',1),1);F.reserve(s,food,stock-1);
    assert.ok(!R.treat(s,a.id));assert.ok(!R.treat(s,a.id,'wood'));
    if(kind!=='duck')assert.ok(!R.treat(s,a.id,'grain'));
    assert.equal(s.granary.stock,grain);
    F.reserve(s,food,stock-2);
    assert.ok(Warehouse.received(s,{[food]:1}));
    assert.ok(R.treat(s,a.id));assert.ok(!R.treat(s,a.id));
    assert.equal(s.bag[food],stock-2);assert.equal(s.kept[food],stock-2);
    assert.equal(Warehouse.fresh(s,food),0);assert.equal(s.warehouse.stock[food],1);
    assert.ok(!R.treat(s,a.id,'grain'));assert.equal(R.available(s,a),2);
    assert.equal(R.available(s,b),1);
    assert.deepEqual(R.collectAll(s,kind),{[product]:3});
    assert.ok(!R.treat(s,a.id));assert.equal(R.until(s,a),period);
    F.reserve(s,food,0);
    if(kind==='duck'){
      assert.ok(Warehouse.received(s,{grain:1}));assert.ok(R.treat(s,b.id,'grain'));
      assert.equal(Warehouse.fresh(s,'grain'),0);assert.equal(s.granary.stock,grain-1);
    }else assert.ok(R.treat(s,b.id));
    assert.equal(R.available(s,b),0);verify(s);
    F.advance(s,1440*period);assert.equal(R.available(s,b),2);
    assert.ok(!R.treat(s,b.id));assert.deepEqual(R.collect(s,b.id),{[product]:2});
    verify(s);
  }
  const s=rich();
  for(const kind of ['pig','hen']){
    R.upgrade(s,kind);const a=R.adopt(s,kind);
    F.advance(s,6*1440);assert.ok(!R.treat(s,a.id));assert.ok(!R.treat(s,a.id,'grain'));
  }
  assert.ok(!R.treat(s,-1));assert.ok(!R.treat(s,999));
});

test('多轮只给加过餐的轮次增产，攒满不再扣粮，仓位不够留住奖励和首次收获',()=>{
  let s=rich();R.upgrade(s,'sheep');
  let a=R.adopt(s,'sheep'),b=R.adopt(s,'sheep');
  F.advance(s,5*1440);
  for(let i=0;i<3;i++){
    if(i)F.advance(s,3*1440);
    assert.ok(R.treat(s,b.id));assert.equal(R.available(s,b),2*(i+1));
  }
  F.advance(s,12*1440);
  assert.ok(R.treat(s,a.id));assert.equal(R.available(s,a),4);
  assert.equal(R.count(s,'sheep'),10);
  F.newDay(s);assert.ok(!R.treat(s,a.id));assert.ok(!R.treat(s,b.id));
  assert.equal(Warehouse.move(s,'apple','in',57),57);
  const before=clone(s);
  assert.ok(!R.collectAll(s,'sheep'));assert.deepEqual(s,before);
  s=F.validate(clone(s));[a,b]=s.ranch.animals;
  assert.equal(Warehouse.move(s,'apple','out',1),1);
  assert.deepEqual(R.collectAll(s,'sheep'),{wool:4});
  assert.equal(a.first,s.day);assert.equal(a.last,s.day);assert.equal(R.until(s,a),3);
  assert.equal(b.first,0);assert.equal(b.last,0);assert.equal(R.available(s,b),6);
  assert.equal(Warehouse.move(s,'apple','out',6),6);
  assert.deepEqual(R.collect(s,b.id),{wool:6});assert.equal(Warehouse.fresh(s,'wool'),10);
  assert.ok(!R.collectAll(s,'sheep'));verify(s);
});

test('迟收一两轮保留剩余进度，攒满三轮后重新计时。旧档不补写额外字段',()=>{
  let s=rich();R.upgrade(s,'sheep');
  const a=R.adopt(s,'sheep');
  assert.deepEqual(F.validate(clone(s)),s);
  F.advance(s,7*1440);
  assert.deepEqual(R.collect(s,a.id),{wool:1});assert.equal(a.first,8);assert.equal(a.last,8);
  assert.equal(R.until(s,a),1);assert.ok(R.treat(s,a.id));
  s=F.validate(clone(s));const b=R.find(s,a.id);
  F.newDay(s);assert.equal(R.available(s,b),2);assert.ok(!R.treat(s,b.id));
  F.advance(s,4*1440);assert.equal(R.available(s,b),3);
  assert.deepEqual(R.collect(s,b.id),{wool:3});assert.equal(b.last,13);assert.equal(b.first,8);
  assert.equal(R.until(s,b),2);verify(s);
  F.advance(s,9*1440);assert.deepEqual(R.collect(s,b.id),{wool:3});
  assert.equal(R.until(s,b),3);assert.equal(b.first,8);verify(s);
  for(const span of [2,3,4]){
    const copy=clone(s);let n=0;
    for(let d=0;d<60;d+=span){F.advance(copy,span*1440);n+=R.collectAll(copy,'sheep').wool||0}
    assert.equal(n,20);verify(copy);
  }
});

test('拒绝伪造的加餐和生长进度。每种圈舍后两级羊毛分别为 4、6 捆',()=>{
  const s=rich();
  for(const k of R.ids)assert.deepEqual(R.animals[k].costs.slice(3).map(t=>t.wool),[4,6]);
  R.upgrade(s,'duck');const a=R.adopt(s,'duck');
  F.advance(s,4*1440);R.collect(s,a.id);R.treat(s,a.id);verify(s);
  for(const patch of [
    b=>b.progress=-1,b=>b.progress=2,b=>b.progress=.5,b=>b.meal=null,
    b=>b.meal.day++,b=>b.meal.day--,b=>b.meal.extra=2,b=>b.meal.extra=-1,
    b=>b.meal.extra=true,b=>b.last=4
  ]){
    const bad=clone(s.ranch);patch(bad.animals[0]);assert.throws(()=>R.validate(bad,s.day));
  }
});

test('每窝五级可领养十只，额外保留常住动物。离开一年存三轮，收取后重新按生产间隔计算',()=>{
  const s=rich();
  // 六窝一起收 180 份，再接次日的奶和蛋。
  assert.ok(Warehouse.upgrade(s));assert.equal(Warehouse.capacity(s),240);
  for(const k of [...R.ids].reverse()){
    for(let n=1;n<=5;n++){
      assert.ok(R.upgrade(s,k));assert.equal(R.capacity(s,k),2*n);
      for(let j=0;j<2;j++){
        if(k==='hen'&&j===0&&n===1)assert.equal(R.adoptPrice(s,k),0);
        assert.ok(R.adopt(s,k));
      }
      assert.ok(!R.adopt(s,k));assert.equal(R.herd(s,k).length,n*2);
      assert.equal(R.family(s,k).length,R.room(s,k));
    }
    assert.ok(!R.upgrade(s,k));assert.equal(R.upgradeCost(s,k),null);
  }
  verify(s);assert.equal(s.ranch.animals.length,60);assert.equal(R.total(s),62);
  assert.deepEqual(F.validate(clone(s)),s);
  for(let i=0;i<3;i++){
    for(const a of s.ranch.animals)if(!R.grown(s,a))assert.ok(R.feed(s,a.id));
    verify(s);F.newDay(s);
  }
  assert.ok(s.ranch.animals.every(a=>R.grown(s,a)));
  F.advance(s,F.yearLength*1440);
  for(const k of R.ids){
    const {product,period}=R.animals[k];
    assert.ok(R.herd(s,k).every(a=>R.available(s,a)===3));
    assert.deepEqual(R.collectAll(s,k),{[product]:30});
    for(const a of R.herd(s,k)){
      assert.equal(R.until(s,a),period);assert.equal(a.first,s.day);assert.equal(R.available(s,a),0);
    }
    assert.ok(!R.collectAll(s,k));
  }
  verify(s);F.newDay(s);
  for(const k of R.ids)assert.equal(!!R.collectAll(s,k),R.animals[k].period===1);
  assert.ok(s.ranch.animals.every(a=>a.first===s.day-1));
  verify(s);
});

test('材料缺一项就不动账，回礼和产出溢出不送走动物，也不消耗当天次数',()=>{
  const s=rich();s.bag.carrot=2;F.reserve(s,'carrot',1);
  const original=clone(s);
  assert.ok(!R.upgrade(s,'pig'));assert.ok(!R.upgrade(s,'constructor'));
  assert.deepEqual(s,original);F.reserve(s,'carrot',0);
  assert.ok(R.upgrade(s,'pig'));
  const a=R.adopt(s,'pig');F.advance(s,1440*4);
  s.bag.mushroom=s.bag.truffle=100000000;
  const full=clone(s);
  assert.ok(!R.collect(s,a.id));assert.ok(!R.release(s,a.id));
  assert.deepEqual(s,full);s.bag.mushroom=s.bag.truffle=0;
  assert.ok(R.collect(s,a.id));assert.ok(R.release(s,a.id));verify(s);
});

test('造客栈先用牧场的羊毛，差额可用旧草甸的，建筑调换和跨日都不重复发放',()=>{
  const s=rich();s.place='village';
  assert.ok(P.buy(s,'sheep'));F.advance(s,3*1440);s.place='meadow';
  assert.equal(P.collect(s,'sheep'),1);
  s.ranch.stock.wool=R.plans.inn.cost.wool-1;
  assert.equal(R.amount(s,'wool'),R.plans.inn.cost.wool);
  assert.ok(!R.build(s,'inn',0));s.place='ranch';
  assert.ok(R.build(s,'inn',3));assert.equal(R.amount(s,'wool'),0);
  assert.deepEqual(P.validate(clone(s.pasture),s.day),s.pasture);
  assert.ok(!R.build(s,'inn',5));assert.ok(!R.build(s,'tower',3));
  assert.ok(!R.move(s,3,6));assert.ok(!R.move(s,2,3));
  assert.ok(R.move(s,3,0));assert.equal(R.castle(s)[0],'inn');
  assert.deepEqual(R.gather(s,'inn'),R.plans.inn.reward);
  assert.ok(R.build(s,'windmill',1));assert.ok(R.move(s,0,1));assert.ok(!R.gather(s,'inn'));
  F.newDay(s);assert.ok(R.gather(s,'inn'));assert.ok(!R.feast(s));
  assert.ok(!R.flag(s,'sky'));verify(s);
});

test('城堡自由排列和改名，宴会不打乱来客、钓鱼与溪桥的约定，次日散场',()=>{
  const s=rich();
  for(const [i,k] of R.buildings.entries())assert.ok(R.build(s,k,5-i));
  assert.deepEqual(R.castle(s),R.buildings.slice().reverse());assert.ok(R.complete(s));
  assert.ok(R.name(s,' 风车城 '));assert.equal(s.ranch.name,'风车城');
  assert.ok(!R.flag(s,'constructor'));assert.ok(R.flag(s,'wheat'));
  for(const conflict of [{guest:'vera'},{outing:s.day},{festivalDay:s.day},{visits:{...s.visits,otto:s.day}}]){
    const copy=Object.assign(clone(s),conflict);
    assert.ok(R.blocker(copy));assert.ok(!R.feast(copy));
  }
  assert.ok(R.feast(s));assert.ok(R.party(s));assert.ok(!R.feast(s));
  assert.ok(R.feast(s,false));assert.ok(!R.party(s));
  assert.ok(R.feast(s));verify(s);F.newDay(s);assert.ok(!R.party(s));verify(s);
});

test('牧场只重建允许字段，重号、冒领、异常年龄、超额容量、假宴会和重复地块均拒绝',()=>{
  const s=rich();
  R.upgrade(s,'cow');R.adopt(s,'cow');R.adopt(s,'cow');
  const file=clone(s.ranch);file.extra='ignored';file.animals[0].extra=true;
  assert.deepEqual(R.validate(file,s.day),s.ranch);
  for(const patch of [
    r=>r.pens.cow=0,r=>r.pens.cow=6,r=>r.stock.wool=-1,r=>r.firstHen='',
    r=>r.animals[0].first=1,r=>r.residentNames[0]='<伪造>',
    r=>r.animals[0].id=r.animals[1].id,r=>r.animals[0].last=1,
    r=>r.animals[0].bonus=1,r=>r.animals[0].born=2,r=>r.animals[1].name='<img>',
    r=>r.claimed.chapel=1,r=>r.host=1,r=>r.slots[0]=r.slots[1]='inn',r=>r.flag='constructor'
  ]){
    const bad=clone(file);patch(bad);assert.throws(()=>R.validate(bad,s.day));
  }
});

for(const target of [2,6,10])test('从头养到每窝 '+target+' 只，工场供料、不送走动物，扩到五级并建好城堡，跨季重载',()=>{
  let s=make();
  const visit=k=>assert.ok(F.travel(s,k,798,641));
  assert.ok(R.upgrade(s,'hen'));assert.ok(R.adopt(s,'hen'));
  const produced={wood:0,stone:0,brick:0,beam:0};
  for(let i=0;i<180;i++){
    // 把上一批收成取出来准备赶集，按实际成本逐步扩仓。
    if(Warehouse.free(s)<60)Warehouse.bulk(s,'all','out');
    visit('ranch');F.collect(s);F.dig(s);
    visit('yard');
    for(const [j,p] of s.plots.entries())if(F.ripe(p))F.tend(s,j);
    for(const k of ['wood','brook','meadow']){
      visit(k);
      for(const item of L.finds(s))L.gather(s,item.key);
    }
    visit('works');
    if(Warehouse.free(s)<30)Warehouse.bulk(s,'all','out');
    const batch=Works.collect(s);
    if(batch)for(const [k,n] of Object.entries(batch))produced[k]+=n;
    for(const id of Works.ids)if(!Works.level(s,id))Works.build(s,id);
    if(Works.ids.every(k=>Works.level(s,k)))for(const id of Works.ids){
      if(Works.level(s,id)<2)Works.build(s,id);
    }
    // 用真实货单装车，给下一轮投产、扩建和种菜留下余量。
    if(Warehouse.level(s)<3)Warehouse.upgrade(s);
    if(Haul.level(s)<3)Haul.upgrade(s);
    Haul.manual(s,true);
    let space=Haul.capacity(s);
    for(const k of [...F.ids].sort((a,b)=>F.price(s,b)-F.price(s,a))){
      const surplus=F.available(s,k)-({egg:4,wood:60,milk:5,daisies:4,maize:8,carrot:2,cabbage:2}[k]||0);
      const n=Math.min(space,surplus);
      if(n>0){assert.ok(Haul.set(s,k,n));space-=n}
    }
    visit('village');Haul.sell(s,'all');
    for(const k of F.crops)if(!s.seeds[k])F.buy(s,k,3);
    visit('yard');
    if(F.canClear(s,'yard'))assert.ok(F.clearField(s,'yard'));
    for(let j=0;j<s.yardPlots;j++)F.plant(s,j,F.crops[(i+j)%F.crops.length]);
    visit('ranch');
    for(const k of R.ids){
      if(!R.level(s,k))R.upgrade(s,k);
      if(R.level(s,k)&&R.herd(s,k).length<target)R.adopt(s,k);
      if(k!=='hen'&&k!=='pig')R.collectAll(s,k);
    }
    for(const [j,k] of R.buildings.entries()){
      R.build(s,k,j);R.gather(s,k);
    }
    for(const k of R.ids)R.upgrade(s,k);
    verify(s);
    if(F.dayOfSeason(s.day)===F.seasonLength(s.day))s=F.validate(clone(s));
    if(R.complete(s)&&R.ids.every(k=>R.level(s,k)===5&&R.herd(s,k).length===target))break;
    F.newDay(s);
  }
  assert.ok(Object.values(produced).every(n=>n>0));
  assert.equal(s.yardPlots,6);assert.ok(R.complete(s));assert.ok(R.ids.every(k=>R.level(s,k)===5));
  assert.equal(s.ranch.serial,target*R.ids.length);assert.equal(s.ranch.animals.length,target*R.ids.length);
  assert.ok(R.feast(s));verify(s);
  assert.deepEqual(F.validate(clone(s)),s);
});
