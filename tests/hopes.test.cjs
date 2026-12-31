// 运行 node --test tests/hopes.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','fishing','stargaze','lake','ranch','terrace',
  'wheat','workshop','warehouse','haul','works','gear','ledger','hopes'])require('../'+file+'.js');
const {Farm:F,Hopes:H,Warehouse:Box,Ranch:R}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const make=()=>{
  const s=F.create('girl','小禾','六一');
  s.hopes=H.create();return s;
};
const visit=(s,place)=>F.travel(s,place,700,600);
const verify=s=>assert.deepEqual(H.validate(clone(s.hopes),s),s.hopes);

test('圈舍、仓库、运具可以随时改选。挑选、放下和做完心愿都不花钱也不发钱',()=>{
  const s=make(),start=clone(s);
  assert.equal(H.headline(s),'挑一件想做的事');
  assert.ok(H.options(s,'pens').includes('pen-pig-1'));
  assert.ok(H.choose(s,'pen-pig-1'));assert.ok(!H.choose(s,'pen-pig-2'));
  assert.ok(H.choose(s,'store-2'));assert.ok(!H.choose(s,'store-3'));
  assert.ok(H.choose(s,'haul-3'));assert.ok(H.progress(s).req.some(x=>x.have<x.need));
  assert.ok(H.cancel(s));assert.deepEqual(s,start);
  assert.ok(H.choose(s,'pen-hen-1'));visit(s,'ranch');
  assert.ok(R.upgrade(s,'hen'));assert.ok(H.observe(s));assert.ok(!H.observe(s));
  assert.ok(!H.selectable(s,'pen-hen-1'));assert.ok(H.selectable(s,'pen-hen-2'));
  assert.equal(H.today(s).length,1);assert.equal(s.coins,start.coins);verify(s);
  assert.ok(H.choose(s,'shop-fountain'));F.advance(s,145*1440);
  assert.equal(s.hopes.key,'shop-fountain');assert.equal(H.today(s).length,0);verify(s);
});

test('大背篓只要求一项经历，计划只领保管区缺口，周转木料已经算在可用量里',()=>{
  for(const [harvests,sold] of [[12,0],[0,240]]){
    const s=make();s.coins=68;s.bag.wood=6;
    assert.equal(Box.move(s,'wood','in',2),2);Box.received(s,{wood:4});
    assert.ok(H.choose(s,'haul-2'));
    const plan=H.progress(s);
    assert.equal(plan.req.length,1);assert.equal(plan.take,2);assert.equal(plan.ready,false);
    assert.equal(H.total(s).items.find(q=>q.id==='wood').stock,2);
    assert.equal(H.withdraw(s),2);assert.equal(Box.fresh(s,'wood'),4);assert.equal(H.withdraw(s),0);
    assert.equal(H.progress(s).ready,false);
    Object.assign(s,{harvests,sold});
    assert.equal(H.progress(s).ready,true);assert.ok(Haul.upgrade(s));assert.ok(H.observe(s));verify(s);
  }
});

test('只领当前缺口，仓库有余量、预留有晚饭，自动整理不会把刚领到的材料送回去',()=>{
  const s=make();s.coins=30;s.bag.wood=9;s.bag.carrot=6;
  F.reserve(s,'wood',2);F.reserve(s,'carrot',1);Box.setAuto(s,20);
  Box.move(s,'wood','in',6);Box.move(s,'carrot','in',5);
  assert.ok(H.choose(s,'pen-pig-1'));
  const p=H.progress(s);assert.equal(p.n,1);assert.equal(p.take,4);
  assert.equal(H.withdraw(s),4);assert.equal(H.withdraw(s),0);
  Box.tidy(s);assert.equal(H.progress(s).ready,true);
  assert.equal(s.warehouse.stock.wood,4);assert.equal(s.warehouse.stock.carrot,3);
  visit(s,'ranch');assert.ok(R.upgrade(s,'pig'));assert.ok(H.observe(s));
  assert.equal(s.bag.wood,2);assert.equal(s.bag.carrot,1);assert.equal(s.coins,5);verify(s);
});

test('羊毛分牧场和草甸两处领。高级运具和城堡粮仓列出前置建筑',()=>{
  const s=make();s.coins=100;
  visit(s,'village');Pasture.buy(s,'sheep');F.advance(s,4320);visit(s,'meadow');Pasture.collect(s,'sheep');
  s.ranch.stock.wool=1;Box.move(s,'fleece','in',1);Box.move(s,'wool','in',1);
  H.choose(s,'shop-loom');assert.equal(H.progress(s).take,2);assert.equal(H.withdraw(s),2);
  assert.equal(s.pasture.wool,1);assert.equal(s.ranch.stock.wool,1);
  H.choose(s,'haul-4');assert.equal(H.progress(s).req[1].go[1],'windmill');
  H.choose(s,'haul-5');assert.equal(H.progress(s).req[1].need,6);
  s.warehouse.level=4;H.choose(s,'store-5');assert.equal(H.progress(s).req[0].go[1],'hall');verify(s);
});

test('开地与收获记录同步，首块小院、屋后麦地、梯田和自选建筑各有前置',()=>{
  const s=make();visit(s,'yard');
  assert.ok(H.choose(s,'yard-4'));assert.ok(!H.progress(s).ready);
  assert.equal(F.tend(s,0),'harvest');assert.ok(H.progress(s).ready);
  assert.ok(F.clearField(s));assert.ok(H.observe(s));assert.ok(H.choose(s,'meadow-1'));
  visit(s,'meadow');assert.ok(F.clearField(s));assert.ok(H.observe(s));
  H.choose(s,'wheat-0');visit(s,'wheat');assert.ok(Wheat.clear(s,0));
  assert.ok(H.progress(s).ready);assert.ok(Wheat.till(s,0));assert.ok(H.observe(s));
  assert.ok(H.choose(s,'terrace-5'));assert.equal(H.progress(s).req[2].need,5);
  assert.ok(H.choose(s,'castle-windmill'));assert.ok(H.progress(s).items.some(v=>v.id==='maize'));
  assert.equal(H.today(s).length,3);verify(s);
});

test('钓鱼、写生、看星星和歇脚都从选择时开始计算，同一天不重复记',()=>{
  const s=make();s.fishCount=7;s.casts=7;
  assert.ok(H.choose(s,'fish'));assert.ok(!H.observe(s));s.fishCount++;s.casts++;
  assert.ok(H.observe(s));assert.ok(!H.choose(s,'fish'));
  H.choose(s,'picnic');visit(s,'garden');assert.ok(H.observe(s));visit(s,'lake');
  H.choose(s,'rest');Garden.rest(s);assert.ok(H.observe(s));
  H.choose(s,'star');const q=Stargaze.charts[0];q.points.forEach((_,i)=>Stargaze.trace(s,q.id,i));
  assert.ok(H.observe(s));assert.equal(H.today(s).length,4);verify(s);
  F.advance(s,1440);assert.ok(H.choose(s,'fish'));assert.equal(s.hopes.base,8);
});

test('倒计时跟着普通作物、麦子、梯田、动物和工坊走，20 秒走 1 分钟，谷中一天现实 8 小时',()=>{
  const s=make();visit(s,'ranch');R.upgrade(s,'hen');R.adopt(s,'hen','<云朵>');
  s.bag.maize=s.bag.carrot=1;Workshop.start(s,'grain');
  visit(s,'terrace');Terrace.sow(s,0,0,'sunflower');
  visit(s,'wheat');Wheat.clear(s,0);Wheat.till(s,0);Wheat.sow(s,0,'late');
  const left=icon=>H.upcoming(s).find(q=>q.icon===icon).minutes;
  assert.equal(left('wheat'),7200);assert.equal(left('sunflower'),1440);
  assert.equal(left('hen'),2880-s.minute);assert.equal(left('grain'),90);
  F.tick(s,20);assert.equal(left('grain'),89);assert.equal(left('sunflower'),1439);
  assert.equal(F.realTime(left('sunflower')+1),'约 8 小时');
  F.advance(s,89);assert.equal(left('grain'),0);
  s.day=1;s.minute=1400;s.weather='sun';s.plots[0]={id:'strawberry',age:0,watered:false};
  assert.ok(Math.abs(left('strawberry')-(40+680/2.2))<1e-6);
});

test('心愿存档不接受未知目标、未来日期、重复纪念和未建成的建筑',()=>{
  const s=make();
  for(const patch of [
    a=>a.key='constructor',a=>a.since=2,a=>a.base=1,a=>a.done=[{key:'fish',day:2}],
    a=>a.done=[{key:'store-2',day:1}],a=>a.done=[{key:'fish',day:1},{key:'fish',day:1}]
  ]){
    const a=H.create();patch(a);assert.throws(()=>H.validate(a,s));
  }
  assert.deepEqual(H.validate({...s.hopes,extra:true},s),s.hopes);
});

test('木石砖梁引导到山麓工场，雇工倒计时与工具升级接上已有计划',()=>{
  const s=make();s.coins=1200;
  const list=H.supplies(s,'castle-hall').filter(a=>['wood','stone','brick','beam'].includes(a.id));
  assert.deepEqual(list.map(a=>a.source.slice(1)),[
    ['worksSite','lumberyard'],['worksSite','kiln'],['worksSite','quarry'],['worksSite','sawmill']]);
  assert.ok(H.addPlan(s,'works-quarry-1'));assert.ok(H.addPlan(s,'gear-can-2'));
  assert.equal(H.upcoming(s).find(q=>q.arg==='lumberyard').minutes,1440/7);
  visit(s,'works');assert.ok(Works.build(s,'quarry'));assert.ok(H.observe(s));
  assert.equal(s.hopes.key,'gear-can-2');
  assert.ok(Works.hire(s,'lumberyard',1));
  assert.equal(H.upcoming(s).find(q=>q.arg==='lumberyard').minutes,720/7);
  F.advance(s,300);assert.ok(Works.collect(s,'lumberyard'));
  assert.ok(Gear.upgrade(s,'can'));assert.ok(H.observe(s));verify(s);
  assert.deepEqual(H.today(s).map(e=>e.key),['gear-can-2','works-quarry-1']);
});
