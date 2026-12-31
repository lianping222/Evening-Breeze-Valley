// 运行 node --test tests/fleet.test.cjs。每一网都从实际掌舵到达的浮标收取。
const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace',
  'wheat','workshop','haul','warehouse','works','ledger','fishing','tide','sailing','hunting','coast','rare'])require('../'+id+'.js');
const {Farm:F,Coast:C,Sailing:S,Warehouse:Box,Haul:H,Angling:A}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const visit=(s,place)=>assert.ok(F.travel(s,place,790,670));
const sum=pack=>Object.values(pack).reduce((n,v)=>n+v,0);
const sizes=[6,10,15,20],trips=[2,3,4,5];
function make(){
  const s=F.create('girl','小禾','六一');visit(s,'coast');return s;
}
function outfitted(){
  const s=make();s.coins=1200;s.bag.wood=30;s.ranch.stock.beam=9;
  s.ranch.stock.wool=6;s.workshop.stock.cloth=2;Ledger.start(s);return s;
}
function reload(s){
  Ledger.observe(s);const next=F.validate(clone(s));assert.deepEqual(next,s);return next;
}
function arrive(s,i=S.count(s)%S.total){
  const boat=S.launch(i),first=S.count(s)===i;
  assert.ok(!S.stamp(s,boat));S.steer(boat,S.stops[i].lane);
  let reached=0;
  for(let t=0;t<600;t++)if(S.sail(boat,1/60))reached++;
  assert.equal(reached,1);assert.equal(boat.way,1);
  assert.equal(S.stamp(s,boat),first);assert.ok(!S.stamp(s,boat));
  return boat;
}
function rejected(s,boat,reason,day=s.day){
  const before=clone(s),voyage=clone(boat);
  assert.deepEqual(C.land(s,boat,day),{ok:false,reason});
  assert.deepEqual(s,before);assert.deepEqual(boat,voyage);
}
function land(s,boat){
  const free=Box.free(s),count=C.left(s),before=clone(s.bag),n=C.size(s);
  const result=C.land(s,boat,s.day);
  assert.ok(result.ok);assert.equal(result.n,n);assert.equal(sum(result.pack),n);
  assert.ok(result.pack[F.seafood[boat.i]]>=Math.ceil(n/2));
  assert.equal(Box.free(s),free-n);assert.equal(C.left(s),count-1);
  for(const [k,qty] of Object.entries(result.pack)){
    assert.ok(F.seafood.includes(k)&&Number.isSafeInteger(qty)&&qty>0);
    assert.equal(s.bag[k]-before[k],qty);
  }
  rejected(s,boat,'used');
  return result.pack;
}

test('四级船每天 2、3、4、5 趟，每网 6、10、15、20 份。重复收网和看海不占次数，账本只记实收',()=>{
  let s=outfitted();assert.ok(Box.upgrade(s));
  assert.deepEqual(F.seafood,['pomfret','prawn','blueCrab']);
  for(let grade=0;grade<4;grade++){
    if(grade){
      F.advance(s,1440);assert.ok(C.improve(s,'boat',grade));assert.ok(C.improve(s,'net',grade));
    }
    assert.equal(C.trips(s),trips[grade]);assert.equal(C.size(s),sizes[grade]);
    assert.equal(C.left(s),trips[grade]);const today={};
    for(let i=0;i<trips[grade];i++){
      const boat=arrive(s,(S.count(s)<3?S.count(s):i%3)),pack=land(s,boat);
      for(const [k,n] of Object.entries(pack))today[k]=(today[k]||0)+n;
      assert.deepEqual(s.ledger.pages[0].gathered,today);
      assert.equal(s.fleet.trips,i+1);assert.equal(H.trips(s),0);
      s=reload(s);rejected(s,boat,'used');
    }
    assert.equal(C.left(s),0);assert.equal(sum(today),trips[grade]*sizes[grade]);
    rejected(s,arrive(s),'limit');assert.equal(S.count(s),3);
    assert.equal(s.album.filter(k=>k==='firstNet').length,1);
    assert.equal(s.ledger.pages[0].sales,0);
  }
  assert.equal(Box.used(s),202);assert.equal(H.total(s),202);
  for(const k of F.seafood)assert.equal(Box.fresh(s,k),s.bag[k]);
  assert.equal(s.coins,1200-28-65-160-330-48-116-235);
  assert.equal(s.bag.wood+s.ranch.stock.beam+s.ranch.stock.wool+s.workshop.stock.cloth,0);
  const end=clone(s);for(const id of ['boat','net'])assert.ok(!C.improve(s,id,4));
  assert.deepEqual(s,end);reload(s);
});

test('升级核对所在地、等级、金币、保管区和预留材料。当天加船只增加差额，换网不改已收趟数',()=>{
  const s=make();land(s,arrive(s));land(s,arrive(s));assert.equal(C.left(s),0);
  const denied=(id,n)=>{const before=clone(s);assert.ok(!C.improve(s,id,n));assert.deepEqual(s,before)};
  s.bag.wood=6;Box.received(s,{wood:6});denied('boat',1);
  s.coins=150;visit(s,'yard');denied('boat',1);visit(s,'coast');
  denied('unknown',1);denied('boat',2);denied('net','1');
  F.reserve(s,'wood',3);denied('boat',1);F.reserve(s,'wood',0);
  assert.equal(Box.move(s,'wood','in',3),3);denied('boat',1);
  assert.equal(Box.move(s,'wood','out',3),3);assert.ok(C.improve(s,'boat',1));
  assert.equal(Box.fresh(s,'wood'),0);assert.equal(C.left(s),1);denied('boat',1);
  assert.ok(C.improve(s,'net',1));denied('net',1);assert.equal(s.coins,150-65-48);
  assert.equal(C.left(s),1);assert.equal(sum(land(s,arrive(s))),10);
  assert.equal(C.left(s),0);assert.equal(s.fleet.trips,3);assert.equal(Box.used(s),22);reload(s);
});

test('途中退出、只盖航印和离开渡口不结算。午夜作废旧网，重新收网后再离线数日不补发',()=>{
  let s=make();const b=S.launch(0);
  S.steer(b,S.stops[0].lane);S.sail(b,.4);assert.ok(!b.arrived);
  rejected(s,b,'invalid');assert.ok(!S.stamp(s,b));s=reload(s);
  assert.equal(S.count(s),0);arrive(s);s=reload(s);
  assert.equal(S.count(s),1);assert.equal(Box.used(s),0);assert.equal(C.left(s),2);
  land(s,arrive(s));const pending=arrive(s),day=s.day;
  visit(s,'cottage');rejected(s,pending,'invalid');visit(s,'coast');
  F.advance(s,1439-s.minute);assert.equal(C.left(s),1);F.tick(s,20);
  assert.equal(C.left(s),2);assert.equal(s.day,day+1);rejected(s,pending,'day',day);
  assert.equal(Box.used(s),6);assert.deepEqual(s.ledger.pages[0].gathered,{});
  land(s,pending);assert.equal(Box.used(s),12);assert.equal(C.left(s),1);
  s.stamp=1700000000000;const later=s.stamp+F.dayMs*12;
  assert.equal(F.away(s,later).days,12);assert.equal(C.left(s),2);
  F.away(s,later-F.dayMs);F.away(s,later);assert.equal(Box.used(s),12);reload(s);
});

test('四种网各差一格都整网留下。腾出一格原地重试，仅入库一次，单品数量溢出也不扣次数',()=>{
  for(let grade=0;grade<4;grade++){
    const s=outfitted();
    for(let i=1;i<=grade;i++)assert.ok(C.improve(s,'net',i));
    const count=Box.capacity(s)-sizes[grade]+1;s.bag.apple=count;
    assert.equal(Box.move(s,'apple','in',count),count);assert.equal(Box.free(s),sizes[grade]-1);
    const boat=arrive(s);rejected(s,boat,'full');assert.ok(!s.album.includes('firstNet'));
    assert.equal(Box.move(s,'apple','out',1),1);const pack=land(s,boat);
    assert.equal(Box.free(s),0);assert.deepEqual(s.ledger.pages[0].gathered,pack);reload(s);
  }
  const s=make();s.bag.pomfret=100000000;rejected(s,arrive(s),'full');reload(s);
});

test('同一网海鲜分成留菜、保管和赶集。整车只算一笔，含加成入账，已售部分释放仓位',()=>{
  let s=make();const pack=land(s,arrive(s));
  assert.ok(F.reserve(s,'pomfret',1));assert.equal(Box.move(s,'pomfret','in',1),1);
  assert.equal(Box.used(s),6);assert.equal(H.count(s),4);
  const sold={...pack,pomfret:pack.pomfret-2};
  const base=Object.entries(sold).reduce((n,[id,qty])=>n+qty*F.price(s,id),0);
  const expected=base+Math.ceil(base/10);
  visit(s,'village');s=reload(s);assert.equal(H.value(s),expected);
  assert.equal(H.sell(s,'all'),expected);assert.equal(H.trips(s),1);assert.equal(C.left(s),1);
  assert.equal(H.sell(s,'all'),0);assert.equal(s.coins,20+expected);assert.equal(s.sold,expected);
  const page=s.ledger.pages[0];assert.deepEqual(page.gathered,pack);assert.deepEqual(page.sold,sold);
  assert.equal(page.sales,expected);assert.equal(page.income,expected);assert.equal(Box.used(s),2);
  assert.equal(s.bag.pomfret,1);assert.equal(s.kept.pomfret,1);assert.equal(s.warehouse.stock.pomfret,1);
  assert.equal(Box.move(s,'pomfret','out',1),1);assert.equal(H.count(s),0);
  visit(s,'coast');visit(s,'village');assert.equal(H.count(s),1);reload(s);
});

test('海鲜进入鱼类仓位，不占内陆图鉴和鱼竿名额。真实钓上银鲫鱼再放流只退还这一尾',()=>{
  const s=make();const before=clone(s);
  land(s,arrive(s));land(s,arrive(s));
  for(const id of F.seafood){
    assert.ok(Box.list('fish').includes(id));assert.ok(!F.fish.includes(id));
    assert.ok(!Object.hasOwn(A.species,id));assert.ok(!Object.hasOwn(s.fishBest,id));
  }
  for(const k of ['fishBest','fishingBook','rodDay','casts','released','fishToday','fishCount'])assert.deepEqual(s[k],before[k]);
  visit(s,'brook');const sea=clone(s.warehouse.fresh);
  const weights=A.weights(s,'dock','corn',(805-600)/470);
  assert.equal(F.fish[0],'carp');const rolls=[.81,.5*weights[0]/sum(weights),.84,.51,.6];
  const rod=new A.Cast(s,'dock','corn',780,600,()=>rolls.shift()??.5);
  assert.equal(rod.catch.id,'carp');rod.update(rod.wait+.87);assert.ok(rod.strike());
  for(let i=0;i<500&&rod.phase==='fight';i++){
    if(rod.stress>.65)rod.held=false;
    else if(rod.stress<.25)rod.held=true;
    rod.update(.1);
  }
  assert.equal(rod.phase,'land');assert.ok(rod.finish(s));assert.equal(Box.used(s),13);
  assert.equal(s.rodDay.dock,1);assert.ok(rod.release(s));assert.ok(!rod.release(s));
  assert.equal(s.rodDay.dock,0);assert.equal(s.released,1);assert.equal(C.left(s),0);
  assert.deepEqual(s.warehouse.fresh,sea);assert.equal(s.fishingBook.length,1);reload(s);
});

test('第六版旧档保留航印、收入与保管物资，迁入第七版补齐一级船网，不追发海鲜',()=>{
  const old=make();arrive(old);arrive(old);C.stay(old);old.bag.egg=6;
  assert.equal(Box.move(old,'egg','in',2),2);assert.ok(F.reserve(old,'egg',1));
  visit(old,'village');assert.ok(H.sell(old,'egg',1)>0);visit(old,'coast');
  old.v=6;delete old.fleet;delete old.warehouse.fresh;
  for(const k of F.seafood)for(const box of [old.bag,old.kept,old.warehouse.stock,old.warehouse.carry])delete box[k];
  for(const k of Rare.ids)delete old.warehouse.stock[Rare.animals[k].key];
  const before=clone(old),s=F.validate(old);assert.deepEqual(old,before);
  assert.equal(F.key,'evening-breeze.valley.save.7');assert.equal(F.coastKey,'evening-breeze.valley.save.6');
  assert.equal(s.v,7);assert.deepEqual(s.fleet,{boat:1,net:1,trips:0});
  assert.equal(S.count(s),2);assert.equal(s.coast.stay,old.coast.stay);assert.equal(s.coins,old.coins);
  assert.deepEqual(s.ledger,old.ledger);assert.equal(s.kept.egg,1);assert.equal(H.trips(s),1);
  assert.equal(s.warehouse.stock.egg,2);assert.equal(Box.used(s),2);
  for(const k of F.seafood)assert.equal(s.bag[k]+s.kept[k]+Box.stored(s,k)+s.warehouse.carry[k],0);
  land(s,arrive(s));assert.equal(S.count(s),3);assert.equal(Box.used(s),8);reload(s);
});

test('新档缺字段、非法船网、超捕、假仓位和假鱼册均不能读入',()=>{
  const s=make();land(s,arrive(s));
  for(const edit of [
    a=>delete a.fleet,a=>a.fleet.boat=0,a=>a.fleet.boat=5,a=>a.fleet.net='1',a=>a.fleet.net=5,
    a=>a.fleet.net=1.5,a=>a.fleet.trips=-1,a=>a.fleet.trips=3,a=>a.fleet.trips=.5,
    a=>delete a.bag.blueCrab,a=>a.kept.pomfret=a.bag.pomfret+1,a=>delete a.warehouse.fresh,
    a=>a.warehouse.fresh.pomfret=a.bag.pomfret+1,a=>delete a.warehouse.stock.prawn,
    a=>a.fishingBook.push({day:1,spot:'dock',cm:12,g:50,kept:true,id:'pomfret'})
  ]){
    const raw=clone(s);edit(raw);assert.throws(()=>F.validate(raw),String(edit));
  }
  reload(s);
});
