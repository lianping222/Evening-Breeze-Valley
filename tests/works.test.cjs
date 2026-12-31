// 运行 node --test tests/works.test.cjs。所有时间均通过谷中时钟推进。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace',
  'wheat','workshop','warehouse','haul','works','ledger'])require('../'+name+'.js');
const {Farm:F,Works:W,Workshop:M}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const visit=(s,k)=>assert.ok(F.travel(s,k,766,551));
const make=()=>{
  const s=F.create('boy','小禾','六一');visit(s,'works');return s;
};
const rich=()=>{
  const s=make();s.coins=20000;
  for(const k of F.ids)s.bag[k]=9999;
  for(const k of Ranch.resources)s.ranch.stock[k]=999;
  for(const k of Workshop.products)s.workshop.stock[k]=90;
  return s;
};
function reload(s){
  const next=F.validate(clone(s));assert.deepEqual(next,s);return next;
}

test('第一篮番茄换工钱，不买任何建材，也能按木料、石料、红砖、房梁的顺序开好四处',()=>{
  let s=make();assert.equal(W.level(s,'lumberyard'),1);
  assert.equal(W.ready(s),0);assert.equal(W.level(s,'quarry'),0);
  assert.ok(!W.build(s,'sawmill'));assert.ok(!W.build(s,'kiln'));
  assert.ok(W.build(s,'quarry'));assert.equal(s.coins,20);
  visit(s,'yard');assert.equal(F.tend(s,0),'harvest');
  visit(s,'village');assert.equal(Haul.sell(s,'all'),11);
  visit(s,'works');F.advance(s,1440);
  assert.deepEqual(W.collect(s),{wood:7,stone:5});assert.ok(W.build(s,'kiln'));
  assert.ok(!W.build(s,'sawmill'));s=reload(s);F.advance(s,1440);
  assert.deepEqual(W.collect(s),{wood:7,stone:5,brick:4});
  assert.ok(W.build(s,'sawmill'));assert.equal(s.coins,1);
  F.advance(s,1440);assert.equal(W.ready(s),19);
  assert.deepEqual(W.collect(s),{wood:7,stone:5,brick:4,beam:3});
  assert.equal(W.collect(s),false);reload(s);
});

test('第七分之一天交付第一份木料。产量、半份进度与赶工消耗在重开时不变',()=>{
  let s=make();
  F.advance(s,1440/7-.01);assert.equal(W.ready(s,'lumberyard'),0);
  F.tick(s,.2);assert.equal(W.ready(s,'lumberyard'),1);
  F.advance(s,720-1440/7);assert.equal(W.amount(s,'lumberyard'),3.5);
  assert.deepEqual(W.collect(s,'lumberyard'),{wood:3});
  assert.equal(W.amount(s,'lumberyard'),.5);s=reload(s);
  s.bag.carrot=2;s.bag.egg=1;F.reserve(s,'egg',1);
  const before=clone(s);assert.ok(!W.boost(s,'lumberyard'));assert.deepEqual(before,s);
  F.reserve(s,'egg',0);assert.ok(W.boost(s,'lumberyard'));
  assert.equal(W.amount(s,'lumberyard'),2.5);assert.equal(s.bag.carrot,0);
  assert.deepEqual(W.collect(s),{wood:2});assert.ok(!W.boost(s,'lumberyard'));
  F.advance(s,720);assert.deepEqual(W.collect(s),{wood:4});reload(s);
});

test('所有设施每级成本递增。修缮前的半份仍保留，旧时间不能按新产量倒算',()=>{
  let s=rich();
  F.advance(s,720);assert.equal(W.amount(s,'lumberyard'),3.5);
  F.reserve(s,'wood',s.bag.wood-7);
  const original=clone(s);assert.ok(!W.build(s,'lumberyard'));assert.deepEqual(s,original);
  F.reserve(s,'wood',0);assert.ok(W.build(s,'lumberyard'));
  assert.equal(W.amount(s,'lumberyard'),3.5);assert.equal(W.rate(s,'lumberyard'),9);
  F.advance(s,80);assert.equal(W.amount(s,'lumberyard'),4);W.collect(s);
  for(const id of W.ids){
    for(let i=W.level(s,id);i<4;i++){
      const bill=W.cost(s,id),old=W.plans[id].costs[i-1]||{};
      for(const [k,v] of Object.entries(old))assert.ok(bill[k]>v);
      const have=Object.fromEntries(Object.keys(bill).map(k=>[k,M.amount(s,k)]));
      assert.ok(W.build(s,id));assert.equal(W.level(s,id),i+1);
      for(const [k,v] of Object.entries(bill))assert.equal(M.amount(s,k),have[k]-v);
      s=reload(s);
    }
    assert.equal(W.cost(s,id),null);assert.ok(!W.build(s,id));
  }
  F.advance(s,1440);assert.deepEqual(W.collect(s),{wood:15,stone:12,brick:12,beam:9});
  assert.equal(W.ready(s),0);reload(s);
});

test('离线一年只装到三天的仓容。满仓停工时不再消耗材料，扩容也不会追补过去的等待',()=>{
  let s=rich();s.stamp=1;F.away(s,1+F.dayMs*365);
  assert.equal(W.ready(s),21);assert.ok(W.full(s,'lumberyard'));
  const old=clone(s);assert.ok(!W.boost(s,'lumberyard'));assert.deepEqual(old,s);
  assert.ok(W.build(s,'lumberyard'));assert.equal(W.ready(s),21);
  s=reload(s);assert.deepEqual(W.collect(s),{wood:21});assert.equal(W.ready(s),0);
  assert.equal(W.remaining(s,'lumberyard'),160);
  F.advance(s,159);assert.ok(!W.collect(s));F.advance(s,1);
  assert.deepEqual(W.collect(s),{wood:1});reload(s);
});

test('每天每处只能赶一次工。两种办法共用一次机会，跨日独立重置，做好的材料仍需收取',()=>{
  let s=rich();
  for(const id of W.ids.slice(1))W.build(s,id);
  for(const id of W.ids){
    assert.ok(W.boost(s,id,0));
    const old=clone(s);
    assert.ok(!W.boost(s,id,1));assert.deepEqual(s,old);
  }
  assert.deepEqual(W.collect(s),{wood:2,stone:2,brick:1,beam:1});
  s=reload(s);F.advance(s,1440);
  for(const id of W.ids){
    assert.ok(W.boost(s,id,1));assert.ok(!W.boost(s,id,0));
  }
  assert.deepEqual(W.collect(s),{wood:11,stone:9,brick:7,beam:5});reload(s);
});

test('账本只记实际领取的数量，单领、全领、失败、重复和背篓上限都不重记',()=>{
  const s=rich();for(const id of W.ids.slice(1))W.build(s,id);
  F.advance(s,1440);const log=[],ledger=window.Ledger;
  global.Ledger={produce:(state,id,n)=>{assert.equal(s,state);log.push([id,n])}};
  try{
    s.bag.wood=100000000;const old=clone(s);assert.ok(!W.collect(s));assert.deepEqual(s,old);
    assert.deepEqual(log,[]);assert.ok(!W.collect(s,'wood'));
    s.bag.wood=0;assert.deepEqual(W.collect(s,'quarry'),{stone:5});
    assert.deepEqual(W.collect(s),{wood:7,brick:4,beam:3});assert.ok(!W.collect(s));
    assert.deepEqual(log,[['stone',5],['wood',7],['brick',4],['beam',3]]);
  }finally{global.Ledger=ledger}
});

test('前四版旧档补上采木场时从迁入这一刻开始，不追发之前的木料。未建、未来时刻和超仓数据不可写回',()=>{
  const s=make();F.advance(s,155*1440+722);
  for(const v of [1,2,3,4]){
    const raw=clone(s);delete raw.works;raw.v=v;raw.place='yard';raw.visited=['yard'];
    if(v===1)raw.plots=raw.plots.slice(0,6);
    const migrated=F.validate(raw);
    assert.equal(W.level(migrated,'lumberyard'),1);assert.equal(W.ready(migrated),0);reload(migrated);
    F.advance(migrated,1440);assert.equal(W.ready(migrated),7);
  }
  visit(s,'village');const before=clone(s);
  assert.ok(!W.collect(s));assert.ok(!W.build(s,'quarry'));assert.ok(!W.boost(s,'lumberyard'));
  assert.deepEqual(s,before);
  for(const change of [
    a=>a.lumberyard.level=0,a=>a.lumberyard.level=5,a=>a.lumberyard.at=1e9,a=>a.lumberyard.at=-1,
    a=>a.quarry.stock=1,a=>a.lumberyard.boost=3,a=>a.lumberyard.stock=22,a=>a.kiln.boost=1
  ]){
    const file=clone(s.works);change(file);assert.throws(()=>W.validate(file,s));
  }
});

test('1、3、7 个完整谷中日都从签约时刻算，不按跨过几次午夜算。工钱只付一次，不能叠加',()=>{
  for(const id of W.ids)for(const days of [1,3,7]){
    let s=rich();s.minute=1387.375;
    assert.ok(Warehouse.upgrade(s));
    if(!W.level(s,id))W.build(s,id);
    const normal=W.rate(s,id),wage=W.wage(s,id,days),coins=s.coins;
    assert.ok(wage>=15*days&&wage<=40*days);assert.ok(W.hire(s,id,days));
    assert.equal(s.coins,coins-wage);assert.equal(W.timeLeft(s,id),1440*days);
    assert.equal(W.output(s,id),2*normal);assert.equal(W.capacity(s,id),normal*3);
    const signed=clone(s);assert.ok(!W.hire(s,id,1));assert.deepEqual(s,signed);
    for(let i=1;i<days;i++){
      F.advance(s,1440);assert.ok(W.collect(s,id));assert.equal(W.timeLeft(s,id),1440*(days-i));
    }
    F.advance(s,1440-.01);s=reload(s);
    assert.ok(W.staffed(s,id));assert.equal(W.timeLeft(s,id),.01);
    F.tick(s,.2);assert.ok(!W.staffed(s,id));assert.equal(W.timeLeft(s,id),0);
    assert.equal(W.output(s,id),normal);assert.equal(s.coins,coins-wage);
    F.advance(s,1440);assert.equal(W.output(s,id),normal);assert.equal(s.coins,coins-wage);reload(s);
  }
});

test('同样长的日历时间里，确认页列出无人领料的产量和保留工时，含半份进度和各档雇期',()=>{
  const s=rich(),id='lumberyard';
  let body='';
  const book=W.book({$:()=>null,show:(id,title,page)=>body=page,item:()=>'',btn:(id,t)=>t,controls:(...a)=>a.join('')},()=>s);
  for(const minutes of [0,720,1440,1440]){
    F.advance(s,minutes);
    for(const days of W.terms){
      const solo=clone(s),hired=clone(s);
      book.worksTerm(id+':'+days);assert.deepEqual(s,solo);
      assert.ok(W.hire(hired,id,days));
      for(const farm of [solo,hired])F.advance(farm,1440*days);
      const a=W.ready(hired,id),b=W.ready(solo,id);
      assert.match(body,new RegExp('雇人 '+a+' 份.*不雇 '+b+' 份'));
      assert.doesNotMatch(body,/工钱可以省下|雇期照走/);
      assert.match(body,new RegExp('能多产 '+7*days+' 份木料'));
      if(W.paused(hired,id))assert.ok(body.includes('>'+F.realTime(W.timeLeft(hired,id))+'</b> 工时'));
      if(minutes===0&&days===3)assert.match(body,/data-fill="lumberyard">约 12 小时/);
    }
  }
});

test('雇期确认时刚好放满，先引导领取，点旧按钮也不扣工钱，领走后能重新签约',()=>{
  const s=rich(),id='lumberyard';
  let body='';
  const book=W.book({$:()=>null,show:(id,title,page)=>body=page,item:()=>'',btn:id=>id,controls:(...a)=>a.join(''),flash:()=>{}},()=>s);
  F.advance(s,4319);book.worksTerm(id+':3');assert.match(body,/worksSign/);
  F.advance(s,1);const before=clone(s);
  book.worksSign(id+':3');assert.match(body,/worksCollect/);assert.doesNotMatch(body,/worksSign|worksTerm/);
  assert.ok(!W.hire(s,id,3));assert.deepEqual(s,before);
  assert.deepEqual(W.collect(s,id),{wood:21});assert.ok(W.hire(s,id,3));
  assert.equal(s.coins,before.coins-45);assert.equal(s.ledger.pages[0].wages,45);reload(s);
});

test('离线跨雇期分段计算，签约前未收的半份不翻倍，到期后的时间只算一份',()=>{
  let s=rich();F.advance(s,720);const id='lumberyard';
  assert.equal(W.amount(s,id),3.5);W.hire(s,id,1);s=reload(s);
  const split=clone(s);F.advance(split,1440);F.advance(split,360);
  s.stamp=500;F.away(s,500+1800*F.minuteMs);s=reload(s);
  assert.equal(W.amount(s,id),3.5+14+1.75);
  assert.equal(W.amount(s,id),W.amount(split,id));assert.ok(!W.staffed(s,id));
  assert.deepEqual(W.collect(s,id),{wood:19});assert.equal(W.amount(s,id),.25);
  assert.equal(W.wage(s,id,1),15);assert.ok(W.hire(s,id,1));
  F.advance(s,1440);assert.equal(W.amount(s,id),14.25);reload(s);
});

test('下一份产物需要跨过雇期截止，倒计时先算双倍，再恢复正常速度',()=>{
  const s=rich(),id='lumberyard';F.advance(s,72);W.hire(s,id,1);
  F.advance(s,1435);
  const left=W.remaining(s,id);
  assert.ok(left>5);assert.equal(W.timeLeft(s,id),5);
  F.advance(s,5);assert.ok(!W.staffed(s,id));assert.ok(Math.abs(W.remaining(s,id)-(left-5))<1e-6);
  F.advance(s,left-5-.02);assert.equal(W.ready(s,id),14);
  F.advance(s,.02);assert.equal(W.ready(s,id),15);reload(s);
});

test('扩建和赶工不补差价。七天雇期分四次放满，领走后按剩余工时做完，才恢复单倍',()=>{
  let s=rich();const id='lumberyard',before=s.coins;
  W.hire(s,id,7);const receipt=clone(s.works[id].contract);
  F.advance(s,720);assert.equal(W.amount(s,id),7);
  W.build(s,id);assert.equal(W.output(s,id),18);assert.equal(s.coins,before-105-42);
  F.advance(s,720);assert.equal(W.amount(s,id),16);
  assert.ok(W.boost(s,id));assert.deepEqual(W.collect(s,id),{wood:18});
  assert.equal(Warehouse.move(s,'wood','out',18),18);
  assert.deepEqual(s.works[id].contract,receipt);s=reload(s);
  for(const [days,left] of [[4,6480],[3,4320],[2,2160],[1.5,0]]){
    F.advance(s,1440*days);assert.ok(W.full(s,id));assert.equal(W.timeLeft(s,id),left);
    assert.equal(W.paused(s,id),!!left);assert.equal(W.staffed(s,id),!!left);s=reload(s);
    assert.deepEqual(W.collect(s,id),{wood:27});assert.equal(W.ready(s,id),0);
    assert.equal(W.timeLeft(s,id),left);assert.ok(!W.paused(s,id));
    assert.equal(Warehouse.move(s,'wood','out',27),27);s=reload(s);
  }
  F.advance(s,1440);assert.equal(W.ready(s,id),9);assert.equal(s.coins,before-105-42);
  reload(s);
});

test('工场离线放满，只扣实际生产的十二小时。仓库不够、重读和回拨都不能吞工时或重复收钱',()=>{
  let s=rich();const id='lumberyard',start=1700000000000,before=s.coins;
  s.stamp=start;assert.ok(W.hire(s,id,3));assert.equal(Warehouse.move(s,'apple','in',40),40);
  F.away(s,start+2*F.dayMs);assert.equal(W.timeLeft(s,id),2160);assert.ok(W.paused(s,id));
  const frozen=clone(s);assert.ok(!W.collect(s,id));assert.ok(!W.hire(s,id,1));assert.deepEqual(s,frozen);
  const notice=W.book({$:()=>null,show:(id,title,body)=>assert.match(body,/工时暂停.*约 12 小时/),
    item:()=>'',btn:(id,t)=>t,controls:(...a)=>a.join('')},()=>s);
  notice.worksHire(id);s=reload(s);
  F.away(s,start+12*F.dayMs);assert.equal(s.day,13);assert.equal(W.timeLeft(s,id),2160);
  F.away(s,start+F.dayMs);F.away(s,start+12*F.dayMs);s=reload(s);
  assert.equal(Warehouse.move(s,'apple','out',40),40);assert.deepEqual(W.collect(s,id),{wood:21});
  assert.equal(W.timeLeft(s,id),2160);assert.equal(s.works[id].contract.paused,10.5*1440);
  assert.equal(s.ledger.pages.reduce((n,p)=>n+p.wages,0),45);s=reload(s);
  F.away(s,start+13.5*F.dayMs);assert.equal(W.timeLeft(s,id),0);
  assert.deepEqual(W.collect(s,id),{wood:21});assert.equal(s.coins,before-45);
  assert.equal(Warehouse.fresh(s,'wood'),42);reload(s);
});

test('两处工场一起领时，只有成功入库的那处恢复计时，另一处保留全部剩余工时',()=>{
  let s=rich();assert.ok(W.build(s,'quarry'));
  for(const id of ['lumberyard','quarry'])assert.ok(W.hire(s,id,3));
  assert.equal(Warehouse.move(s,'apple','in',45),45);
  F.advance(s,1440*3);assert.deepEqual(W.collect(s),{stone:15});
  assert.ok(W.paused(s,'lumberyard'));assert.ok(!W.paused(s,'quarry'));
  F.advance(s,720);s=reload(s);
  assert.equal(W.timeLeft(s,'lumberyard'),2160);assert.equal(W.ready(s,'lumberyard'),21);
  assert.equal(W.timeLeft(s,'quarry'),1440);assert.equal(W.ready(s,'quarry'),5);
  assert.equal(Warehouse.move(s,'apple','out',26),26);
  assert.deepEqual(W.collect(s),{wood:21,stone:5});assert.ok(!W.paused(s,'lumberyard'));
  F.advance(s,720);assert.equal(W.ready(s,'lumberyard'),7);assert.equal(W.ready(s,'quarry'),5);reload(s);
});

test('半份材料带进扩建后的工场。赶工提前放满只扣到装满那一刻，扩容后不追算停工时间',()=>{
  let s=rich();const id='lumberyard';F.advance(s,720);
  assert.equal(W.amount(s,id),3.5);assert.ok(W.hire(s,id,3));assert.ok(W.build(s,id));
  assert.equal(W.amount(s,id),3.5);assert.ok(W.boost(s,id));assert.equal(W.amount(s,id),5.5);
  F.advance(s,1720);assert.equal(W.amount(s,id),27);assert.equal(W.timeLeft(s,id),2600);
  F.advance(s,14400);s=reload(s);assert.equal(W.timeLeft(s,id),2600);
  assert.ok(W.build(s,id));assert.equal(W.ready(s,id),27);assert.equal(W.timeLeft(s,id),2600);
  F.advance(s,30);assert.equal(W.amount(s,id),27.5);assert.equal(W.timeLeft(s,id),2570);
  assert.deepEqual(W.collect(s,id),{wood:27});assert.equal(W.amount(s,id),.5);reload(s);
});

test('旧雇约到首次进新版为止沿用原到期时间，保存前已满、离线过期不补送工时，剩余部分才按新规则暂停',()=>{
  const id='lumberyard',epoch=1700000000000;
  for(const [before,offline,left] of [[4,1,0],[1,2,0],[2,2,0],[1,1,1440],[2,.5,720]]){
    const old=rich();assert.ok(W.hire(old,id,3));F.advance(old,before*1440);old.stamp=epoch;
    old.v=6;delete old.fleet;delete old.warehouse.fresh;
    for(const k of F.seafood)for(const box of [old.bag,old.kept,old.warehouse.stock,old.warehouse.carry])delete box[k];
    const raw=clone(old);let s=F.validate(old);assert.deepEqual(raw,old);
    assert.equal(W.timeLeft(s,id),Math.max(0,(3-before)*1440));
    F.away(s,epoch+offline*F.dayMs);assert.equal(W.timeLeft(s,id),left);assert.equal(W.ready(s,id),21);
    s=reload(s);F.away(s,epoch+(offline+10)*F.dayMs);
    assert.equal(W.timeLeft(s,id),left);assert.equal(s.coins,old.coins);
    assert.deepEqual(W.collect(s,id),{wood:21});F.advance(s,720);
    assert.equal(W.amount(s,id),left?7:3.5);reload(s);
  }
});

test('没建好、余额不足、错误雇期和错误地点不扣钱；伪造合同拒绝读档',()=>{
  const s=make(),id='lumberyard';s.coins=14;
  const before=clone(s);
  assert.ok(!W.hire(s,id,1));assert.ok(!W.hire(s,'quarry',1));assert.deepEqual(s,before);
  s.coins=500;
  for(const d of [0,2,4,5,6,8,-1,1.5,'3',null])assert.ok(!W.hire(s,id,d));
  visit(s,'village');assert.ok(!W.hire(s,id,1));visit(s,'works');assert.equal(s.coins,500);
  assert.ok(W.hire(s,id,1));
  for(const patch of [c=>c.days=2,c=>c.tier=3,c=>c.from=-1,c=>c.from++,c=>c.days='7',
    c=>c.paused=1,c=>c.paused=-1,c=>c.paused='1',c=>c.paused=Infinity]){
    const a=clone(s.works);patch(a[id].contract);assert.throws(()=>W.validate(a,s));
  }
  const old=clone(s.works);delete old[id].contract;
  assert.equal(W.validate(old,s)[id].contract,null);
});

test('实账只在签约时记一笔工钱，在领取时登记实际数量。反复保存、跨日和到期不重复扣钱',()=>{
  let s=make();const id='lumberyard';
  assert.ok(W.hire(s,id,1));assert.equal(s.coins,5);assert.ok(!W.hire(s,id,1));
  for(let i=0;i<3;i++){Ledger.observe(s);s=reload(s)}
  assert.equal(s.ledger.pages[0].spent,15);assert.equal(s.ledger.pages[0].wages,15);
  F.advance(s,1440);assert.equal(s.ledger.pages[0].wages,0);assert.equal(s.ledger.pages[0].spent,0);
  assert.equal(s.ledger.pages[0].made.wood,0);assert.deepEqual(W.collect(s),{wood:14});
  assert.equal(s.ledger.pages[0].made.wood,14);assert.equal(s.ledger.local.wood,14);
  assert.ok(!W.collect(s,id));assert.equal(s.ledger.pages[1].wages,15);
  assert.equal(s.coins,5);reload(s);
});
