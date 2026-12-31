// node --test tests/homecoming.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace','wheat',
  'workshop','warehouse','haul','tiers','caravan','homecoming'])require('../'+id+'.js');
const {Farm:F,Homecoming:H,Caravan:C}=window;
const make=()=>({...F.create('girl','花枝','六一'),stamp:1500000000000});
const visit=(s,k)=>F.travel(s,k,689,665);
const record=(list,key)=>list.find(v=>v.key===key);
const keys=rows=>rows.map(v=>v.key);
test('回来只给一句问候，短暂切后台不会把未看的收获清单清掉',()=>{
  const s=make();s.plots[2].age=119;
  returnAfter(s,120000);
  const before=JSON.stringify(s),rows=H.recent(s);
  assert.match(H.greeting(s),/胡萝卜熟了/);
  assert.doesNotMatch(H.greeting(s),/件新鲜事|手记|清单|任务/);
  assert.equal(JSON.stringify(s),before);
  H.after(s,null);assert.equal(H.recent(s),rows);assert.ok(H.headline(s));
  s.weather='rain';assert.match(H.greeting(s),/屋檐/);
  s.place='coast';assert.match(H.greeting(s),/六一/);
});
function returnAfter(s,elapsed){
  const now=s.stamp+elapsed;
  const image=JSON.stringify(s),snap=H.before(s,now);
  assert.equal(JSON.stringify(s),image);
  F.away(s,now);
  const ready=JSON.stringify(s),rows=H.after(s,snap);
  assert.equal(JSON.stringify(s),ready);
  return rows;
}
test('离开满两分钟才提示。以前就熟的番茄和已经放着的鸡蛋不会记作新收成',()=>{
  const s=make();
  assert.deepEqual(keys(H.current(s)),['plot-0','eggs']);
  assert.equal(H.headline(s),'');assert.deepEqual(returnAfter(s,120000),[]);
  assert.equal(H.headline(s),'');
  s.plots[2].age=119;
  assert.deepEqual(returnAfter(s,119999),[]);assert.equal(H.headline(s),'');
  assert.ok(F.ripe(s.plots[2]));
  s.plots[2].age=114;
  assert.deepEqual(keys(returnAfter(s,120000)),['plot-2']);
  assert.ok(H.headline(s));assert.equal(H.headline({...s}),'');
  visit(s,'yard');F.tend(s,2);
  assert.ok(!record(H.current(s),'plot-2'));
  assert.ok(record(H.recent(s),'plot-2'));
  H.clear();assert.equal(H.headline(s),'');assert.deepEqual(H.recent(s),[]);
});
test('看真实的鸡蛋增量。小鸡、牧场幼崽、草甸牛羊各自成长，一次回归不叠加多天奶和羊毛',()=>{
  const s=make();s.coins=150;
  visit(s,'village');Pasture.buy(s,'cow');Pasture.buy(s,'sheep');
  visit(s,'meadow');assert.equal(Pasture.collect(s,'cow'),2);
  // 旧档的一只常住雏鸡和新领养的一只幼崽同时长大。
  s.chicks=[3];
  visit(s,'ranch');Ranch.upgrade(s,'hen');const young=Ranch.adopt(s,'hen');
  const before=s.eggs,rows=returnAfter(s,12*F.dayMs);
  assert.equal(record(rows,'eggs').n,s.eggs-before);
  assert.equal(record(rows,'chicks').n,1);
  assert.equal(record(rows,'milk').n,2);assert.equal(record(rows,'wool').n,1);
  assert.equal(Ranch.available(s,young),3);
  assert.equal(record(rows,'pen-hen').n,3);assert.match(record(rows,'pen-hen').detail,/长大/);
  assert.equal(record(rows,'eggs').n+record(rows,'pen-hen').n,Ranch.eggCount(s)-before);
  assert.deepEqual(keys(returnAfter(s,F.dayMs)),['eggs']);
  const bag=s.bag.egg,n=Ranch.eggCount(s);
  visit(s,'ranch');assert.equal(F.collect(s),n);assert.equal(F.collect(s),0);
  assert.equal(s.bag.egg,bag+n);assert.equal(record(H.current(s),'eggs'),undefined);
  assert.equal(record(H.current(s),'pen-hen'),undefined);
});
test('梯田、麦田、工坊和花园分开算。没看过花不报可收苹果，没拆信不会自动开信',()=>{
  const s=make();
  visit(s,'wheat');Wheat.clear(s,0);Wheat.till(s,0);Wheat.sow(s,0,'early');
  visit(s,'terrace');Terrace.sow(s,0,0,'sunflower');
  visit(s,'ranch');s.bag.maize=s.bag.carrot=1;Workshop.start(s,'grain');
  visit(s,'garden');Garden.plant(s,'石墙','寄给自己的话');
  const rows=returnAfter(s,30*F.dayMs);
  for(const k of ['wheat-0','terrace-0-0','work-windmill','bloom','letter']){
    assert.ok(record(rows,k),k);
  }
  assert.equal(record(rows,'apple'),undefined);assert.equal(s.garden.opened,0);
  assert.ok(!JSON.stringify(rows).includes('寄给自己的话'));
  Garden.flower(s,false);assert.equal(record(H.current(s),'apple').n,2);
  Garden.apple(s,false);assert.ok(!record(H.current(s),'apple'));
  assert.equal(record(returnAfter(s,F.dayMs),'apple').n,2);
});
test('商队只报告到达的阶段，路口和中转站不当作收到奖励。交货后不重复提示',()=>{
  const s=make();visit(s,'yard');F.tend(s,0);visit(s,'ranch');F.collect(s);
  assert.ok(C.start(s,'ford',0,'dog',()=>0));
  const hop=()=>returnAfter(s,C.left(s)*F.minuteMs);
  assert.ok(record(hop(),'caravan-fork'));assert.equal(H.headline(s),'');
  C.fork(s,0);assert.ok(record(hop(),'caravan-camp'));
  const i=[0,1,2].find(k=>C.size(s.caravan.active,k)===1);
  C.arrange(s,i);C.send(s);
  assert.ok(record(hop(),'caravan-arrived'));
  assert.equal(C.trips(s),0);assert.ok(C.finish(s));
  assert.ok(!record(H.current(s),'caravan-arrived'));
});
