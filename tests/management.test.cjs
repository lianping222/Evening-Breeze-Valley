// 跨模块只在真实手头数量上做交易，预估不占用货物。
const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','life','homestead','friends','garden','pasture','fishing','air','world','lake','ranch','terrace','wheat',
  'workshop','haul','warehouse','gear','tiers','works','ledger','hopes','outlook','requests'])require('../'+id+'.js');
const F=Farm,H=Haul,X=Works;
const make=()=>F.create('girl','青青','六月');
const visit=(s,k)=>F.travel(s,k,...Valley.places[k].start);
const reload=s=>F.validate(JSON.parse(JSON.stringify(s)));
const firstSale=base=>base+Math.ceil(base/10);
test('新档用起始种子免费开到 5 畦，换大背篓后一天收三轮 150 份，分五笔卖完',()=>{
  let s=make();
  const plots=[0,1,2,3,6],field=i=>visit(s,i<6?'yard':'meadow');
  function sell(){
    visit(s,'yard');visit(s,'village');
    assert.equal(H.count(s),H.capacity(s));assert.ok(H.sell(s));s=reload(s);
  }
  field(0);assert.equal(F.tend(s,0),'harvest');assert.ok(F.clearField(s));
  field(6);assert.ok(F.clearField(s));
  // 起始的胡萝卜已经长了一半。浇水后每隔现实一小时收一轮，不买木料或额外种子。
  for(const batch of [plots,plots,[0]]){
    for(const i of batch){
      field(i);
      if(!s.plots[i])assert.ok(F.plant(s,i,['carrot','tomato','cabbage','maize'].find(k=>s.seeds[k])));
      assert.equal(F.tend(s,i),'water');
    }
    F.advance(s,180);
    for(const i of batch){field(i);assert.equal(F.tend(s,i),'harvest')}
    while(H.total(s)>=H.capacity(s))sell();
  }
  assert.equal(s.harvests,12);assert.equal(H.left(s),1);assert.equal(H.total(s),0);
  for(const place of ['wood','brook','meadow']){
    visit(s,place);
    for(const item of Life.finds(s))if(item.id==='wood')assert.ok(Life.gather(s,item.key));
  }
  visit(s,'works');assert.deepEqual(X.collect(s,'lumberyard'),{wood:2});
  assert.equal(s.bag.wood,6);assert.ok(H.upgrade(s));
  visit(s,'village');for(let i=0;i<3;i++)assert.ok(F.buy(s,'carrot',5));
  F.advance(s,1440-s.minute+390);s=reload(s);
  assert.equal(s.day,2);assert.equal(Warehouse.capacity(s),60);assert.equal(H.left(s),5);
  for(let r=0;r<3;r++){
    for(const i of plots){field(i);assert.ok(F.plant(s,i,'carrot'))}
    F.advance(s,120);
    for(const i of plots){
      if(Warehouse.free(s)<10)sell();
      field(i);assert.equal(F.tend(s,i),'harvest');
    }
    while(H.total(s)>=H.capacity(s))sell();
    assert.equal(H.trips(s),[1,3,5][r]);assert.equal(Warehouse.used(s),[20,10,0][r]);
  }
  assert.equal(s.day,2);assert.equal(s.ledger.pages[0].gathered.carrot,150);
  assert.equal(s.ledger.pages[0].sold.carrot,150);assert.equal(H.left(s),0);
  assert.equal(H.total(s),0);assert.equal(Warehouse.used(s),0);
});

test('自动按价格装、给计划留料、等大集，三种试算不改变背篓，只有确认才换单',()=>{
  const s=make();s.day=3;s.bag.tomato=6;s.bag.wood=8;s.bag.egg=6;
  F.reserve(s,'tomato',4);assert.ok(Hopes.addPlan(s,'haul-2'));
  const before=structuredClone(s);
  const a=Outlook.load(s,'cash'),b=Outlook.load(s,'plan'),c=Outlook.load(s,'wait');
  assert.equal(a.qty,12);assert.equal(b.reserved.wood,6);assert.ok((b.pack.wood||0)<=2);
  assert.ok((b.pack.tomato||0)<=2);
  for(const k of Object.keys(c.pack))assert.ok(F.price(s,k)>=F.quote(4,k));
  assert.equal(b.tomorrow,firstSale(Object.entries(b.pack).reduce((v,[k,n])=>v+n*F.quote(4,k),0)));
  assert.deepEqual(s,before);assert.ok(Outlook.apply(s,'plan'));assert.deepEqual(H.preview(s),b.pack);
  visit(s,'village');assert.ok(!Outlook.apply(s,'cash'));assert.equal(H.sell(s,'all'),b.today);
  assert.equal(H.left(s),4);assert.equal(s.ledger.pages[0].sales,b.today);
  assert.equal(s.bag.wood,6);assert.equal(s.bag.tomato,4);
  assert.deepEqual(reload(s),s);
});
test('试装时周转物资算一次，保管的木料抵计划需求，优先留出差额',()=>{
  const s=make();s.bag.wood=10;
  assert.equal(Warehouse.move(s,'wood','in',2),2);
  Warehouse.received(s,{wood:5});F.reserve(s,'wood',1);
  assert.ok(Hopes.addPlan(s,'haul-2'));
  const before=structuredClone(s);
  const plan=Outlook.load(s,'plan'),cash=Outlook.load(s,'cash');
  assert.equal(plan.reserved.wood,4);assert.deepEqual(plan.pack,{wood:3});
  assert.deepEqual(cash.pack,{wood:7});assert.deepEqual(s,before);
});
test('每畦估价按当前收菜熟练度计算，不预支饱腹加成或下一档增产',()=>{
  const s=make();s.full=3;
  for(const [harvests,n] of [[0,2],[3,2],[4,4],[7,4],[8,6],[11,6],[12,10],[18,10]]){
    s.harvests=harvests;
    const f=Outlook.fields(s,true);assert.equal(f.yieldPerPlot,n);
    for(const q of f.candidates){
      assert.equal(q.net,firstSale(n*F.quote(q.day,q.k))-F.priceIn(s,q.k));
      assert.equal(q.value,firstSale(n*F.quote(s.day+1,q.k))-F.priceIn(s,q.k));
    }
  }
  let body='';
  const ui={show:(key,title,content)=>{body=content},btn:()=>'',controls:()=>'',item:()=>''};
  Outlook.book(ui,()=>s).tomorrowField('wet');
  assert.match(body,/每畦通常收 10 份/);assert.match(body,/5 畦 × 3 轮 × 10 份 = 150 份/);
  assert.equal(s.full,3);
});
test('今日剩一笔、明日涨价时能比较同车价差，作物成熟时刻和天气一致',()=>{
  const s=make();s.minute=1320;s.day=3;s.haul.trip=4;s.bag.tomato=5;
  const q=Outlook.load(s,'cash');assert.equal(q.qty,5);assert.equal(q.today,firstSale(5*F.price(s,'tomato')));
  assert.equal(q.tomorrow,firstSale(5*F.quote(4,'tomato')));
  const carrot=Outlook.fields(s,true).candidates.find(a=>a.k==='carrot');
  assert.equal(carrot.day,3);assert.equal(carrot.hour,'22:54');assert.equal(carrot.value,firstSale(2*F.quote(4,'carrot'))-F.priceIn(s,'carrot'));
  const late=Outlook.fields(s,false).candidates.find(a=>a.k==='carrot');
  assert.equal(late.day,4);assert.equal(late.hour,'00:00');
  s.haul.trip=5;assert.ok(Outlook.apply(s,'cash'));
  assert.equal(Outlook.load(s,'cash').today,5*F.price(s,'tomato'));
});
test('四种补料只能在镇上买，费用、成交次数和工资三者独立。领料折价不算现金',()=>{
  const s=make();s.coins=4000;Ledger.start(s);s.haul.trip=5;
  assert.ok(!Ledger.buy(s,'wood',1));visit(s,'village');
  const costs=Ledger.prices;
  for(const k of Object.keys(costs))assert.ok(Ledger.buy(s,k,5));
  assert.ok(!Ledger.buy(s,'brick',3));assert.ok(!Ledger.buy(s,'__proto__',1));
  assert.equal(H.left(s),0);
  assert.equal(s.ledger.pages[0].imports,5*(24+30+36+48));
  const money=s.coins;visit(s,'works');assert.ok(X.hire(s,'lumberyard',1));F.advance(s,800);
  assert.equal(X.collect(s).wood,7);assert.equal(s.coins,money-15);
  assert.equal(s.ledger.pages[0].made.wood,7);assert.equal(s.ledger.pages[0].wages,15);assert.equal(s.ledger.pages[0].income,0);
  assert.deepEqual(reload(s),s);F.advance(s,1440*17);assert.equal(s.ledger.pages.length,14);
  assert.equal(s.ledger.pages[0].day,s.day);assert.ok(s.ledger.pages.every(p=>p.balance===s.coins));
});
test('三枚鸭蛋换烘焙材料，留菜、再次交付与今日账本。做饭用的是鸭蛋',()=>{
  const s=make();s.bag.duckEgg=4;
  F.reserve(s,'duckEgg',2);assert.ok(!Ledger.order(s));
  F.reserve(s,'duckEgg',1);assert.ok(Ledger.order(s));assert.ok(!Ledger.order(s));
  assert.equal(s.bag.egg,0);assert.equal(s.bag.duckEgg,1);assert.equal(s.kept.duckEgg,1);
  assert.ok(Life.cook(s,'duckTart'));assert.equal(s.bag.duckEgg,0);assert.equal(s.bag.flour,1);
  F.advance(s,1440);assert.equal(s.ledger.pages[1].duckOrder,true);
  assert.deepEqual(reload(s),s);
});
test('三种高级工具与自家材料有独立的账，单畦和整片收成一样记一份',()=>{
  const s=make();visit(s,'yard');assert.equal(Gear.use(s,'sickle').goods.tomato,2);
  assert.deepEqual(s.ledger.pages[0].gathered,{tomato:2});
  assert.equal(F.tend(s,0),undefined);assert.equal(s.ledger.pages[0].gathered.tomato,2);
  s.bag.egg=4;visit(s,'works');Works.build(s,'quarry');F.advance(s,1440);
  const pack=Works.collect(s);assert.equal(pack.wood,7);assert.equal(pack.stone,5);
  assert.ok(Works.build(s,'kiln'));F.advance(s,1440);Works.collect(s);
  visit(s,'ranch');s.coins=50;Ledger.observe(s);
  assert.ok(Ranch.upgrade(s,'hen'));assert.ok(Ranch.upgrade(s,'hen'));
  assert.equal(s.ledger.pages[0].expanded,32);assert.ok(s.album.includes('localPen'));assert.deepEqual(reload(s),s);
});
