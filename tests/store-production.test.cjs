// 运行 node --test tests/store-production.test.cjs。逐次核对各处收成、仓位和读档结果。
const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace',
  'wheat','workshop','haul','warehouse','works','ledger'])require('../'+id+'.js');
const {Farm:F,Ranch:R,Pasture:P,Workshop:M,Warehouse:Box}=window;
const visit=(s,place)=>assert.ok(F.travel(s,place,776,562));
const clone=s=>JSON.parse(JSON.stringify(s));
function make(place){
  const s=F.create('girl','小禾','六一');
  s.coins=3000;s.bag.wood=50;s.bag.maize=24;s.bag.carrot=12;
  for(const k of R.resources)s.ranch.stock[k]=50;
  Ledger.start(s);visit(s,place);return s;
}
function reload(s){
  const next=F.validate(clone(s));assert.deepEqual(next,s);return next;
}
// 用主动保管的苹果占位。取出后没有增加任何新收成。
function leave(s,n){
  const count=Box.free(s)-n;
  if(count>0)s.bag.apple+=count;
  assert.equal(Box.move(s,'apple',count>0?'in':'out',Math.abs(count)),Math.abs(count));
  assert.equal(Box.free(s),n);
}

test('巡牧按整只入库。空位不够不改第一次收获和下一轮日期，取出后能继续领',()=>{
  let s=make('ranch');assert.ok(R.upgrade(s,'cow'));
  const a=R.adopt(s,'cow'),b=R.adopt(s,'cow');F.advance(s,1440*9);
  assert.equal(R.count(s,'cow'),6);leave(s,2);
  const before=clone(s);assert.ok(!R.collectAll(s,'cow'));assert.deepEqual(s,before);
  leave(s,3);assert.deepEqual(R.collectAll(s,'cow'),{milk:3});
  assert.equal(a.first,s.day);assert.equal(b.first,0);assert.equal(b.last,0);
  assert.equal(R.count(s,'cow'),3);assert.equal(Box.free(s),0);s=reload(s);
  assert.ok(!R.collect(s,b.id));leave(s,3);assert.deepEqual(R.collect(s,b.id),{milk:3});
  assert.equal(Box.fresh(s,'milk'),6);assert.equal(s.ledger.pages[0].gathered.milk,6);
  assert.equal(s.bag.milk,6);assert.ok(!R.collectAll(s,'cow'));reload(s);
});

test('常住和领养鸡猪一起收，积蛋、加餐和松露不重复入库，满仓剩余下次接着收',()=>{
  let s=make('ranch');
  for(const k of ['hen','pig']){assert.ok(R.upgrade(s,k));assert.ok(R.adopt(s,k))}
  assert.ok(F.bringPig(s));F.advance(s,1440*9);assert.ok(F.feed(s,'pig','carrot'));
  const eggs=R.eggCount(s),fungi=R.pigCount(s);
  assert.ok(eggs>4&&fungi>3);leave(s,4);
  assert.equal(F.collect(s),4);assert.equal(R.eggCount(s),eggs-4);
  assert.equal(Box.fresh(s,'egg'),4);assert.equal(Box.free(s),0);
  const full=clone(s);assert.equal(F.collect(s),0);assert.ok(!F.dig(s));assert.deepEqual(s,full);
  leave(s,1);assert.ok(F.dig(s));assert.equal(R.pigCount(s),fungi-1);assert.equal(Box.free(s),0);
  s=reload(s);leave(s,eggs-4+fungi-1);assert.equal(F.collect(s),eggs-4);assert.ok(F.dig(s));
  assert.equal(R.pigCount(s)+R.eggCount(s),0);assert.equal(Box.free(s),0);
  assert.equal(Box.fresh(s,'egg'),eggs);assert.equal(Box.fresh(s,'truffle')+Box.fresh(s,'mushroom'),fungi);
  const log=s.ledger.pages[0].gathered;
  assert.equal(log.egg,eggs);assert.equal(log.mushroom+log.truffle,fungi);reload(s);
});

test('草甸先挤奶后加餐，满仓不扣玉米。草甸和牧场的羊毛按实际用量分别腾出仓位',()=>{
  let s=make('village');assert.ok(P.buy(s,'cow'));assert.ok(P.buy(s,'sheep'));
  visit(s,'meadow');assert.ok(P.treat(s,'sheep'));F.advance(s,4320);
  leave(s,1);const before=clone(s);assert.equal(P.collect(s,'cow'),0);assert.deepEqual(s,before);
  leave(s,2);assert.equal(P.collect(s,'cow'),2);
  const full=clone(s);assert.ok(!P.treat(s,'cow'));assert.equal(P.collect(s,'sheep'),0);assert.deepEqual(s,full);
  leave(s,1);assert.ok(P.treat(s,'cow'));assert.equal(s.bag.maize,full.bag.maize-1);
  assert.equal(Box.fresh(s,'milk'),3);assert.ok(!P.treat(s,'cow'));s=reload(s);
  s.ranch.stock.wool=0;s.bag.cabbage=2;visit(s,'ranch');assert.ok(R.upgrade(s,'sheep'));R.adopt(s,'sheep');
  F.advance(s,7200);leave(s,3);assert.deepEqual(R.collectAll(s,'sheep'),{wool:1});
  visit(s,'meadow');assert.equal(P.collect(s,'sheep'),2);assert.equal(Box.free(s),0);
  assert.ok(M.spend(s,{wool:2}));assert.equal(Box.fresh(s,'wool'),0);assert.equal(Box.fresh(s,'fleece'),1);
  assert.equal(Box.free(s),2);visit(s,'village');assert.ok(P.sell(s));assert.equal(Box.free(s),3);reload(s);
});

test('工场按整处入库。装不下的一处保留半份进度，取料、使用和重开只记一次',()=>{
  let s=make('works');assert.ok(Works.build(s,'quarry'));F.advance(s,2160);
  leave(s,7);const first=clone(s.works.lumberyard);
  assert.deepEqual(Works.collect(s),{stone:7});assert.deepEqual(s.works.lumberyard,first);
  assert.equal(Works.amount(s,'quarry'),.5);assert.equal(Box.fresh(s,'stone'),7);
  const full=clone(s);assert.ok(!Works.collect(s));assert.deepEqual(s,full);s=reload(s);
  assert.ok(R.spendResource(s,'stone',2));assert.equal(Box.free(s),2);leave(s,10);
  assert.deepEqual(Works.collect(s,'lumberyard'),{wood:10});assert.equal(Works.amount(s,'lumberyard'),.5);
  assert.deepEqual(s.ledger.pages[0].made,{wood:10,stone:7,brick:0,beam:0});
  assert.equal(Box.free(s),0);assert.ok(M.spend(s,{wood:2}));assert.equal(Box.free(s),2);reload(s);
});

test('磨坊按开工顺序收整批，剩下的批次不重排。饲料喂幼崽、面粉做点心都释放仓位',()=>{
  let s=make('ranch');assert.ok(R.build(s,'windmill',0));assert.ok(R.upgrade(s,'hen'));
  const a=R.adopt(s,'hen');
  for(const id of ['grain','flour','grain'])assert.ok(M.start(s,id));
  F.advance(s,180);leave(s,5);
  const rest=clone(s.workshop.jobs.windmill.slice(1));
  assert.deepEqual(M.take(s,'windmill'),{grain:3});assert.deepEqual(s.workshop.jobs.windmill,rest);
  const before=clone(s);assert.ok(!M.take(s,'windmill'));assert.deepEqual(s,before);s=reload(s);
  assert.ok(R.feed(s,a.id,'grain'));assert.equal(Box.free(s),3);
  assert.deepEqual(M.take(s,'windmill'),{flour:3});assert.equal(M.ready(s,'windmill'),1);
  assert.ok(M.spend(s,{flour:3}));assert.equal(Box.free(s),3);
  assert.deepEqual(M.take(s,'windmill'),{grain:3});assert.equal(Box.fresh(s,'grain'),5);
  assert.ok(!M.take(s,'windmill'));assert.deepEqual(s.ledger.pages[0].gathered,{grain:6,flour:3});reload(s);
});

test('成品卖出或接着加工都释放仓位。城堡租金不占位，带蜂蜜的回礼放不下时整份留在原处',()=>{
  let s=make('ranch');s.bag.milk=12;s.bag.wood=100;s.ranch.stock.stone=100;s.ranch.stock.brick=100;
  assert.ok(M.build(s,'dairy'));assert.ok(M.start(s,'cheese'));F.advance(s,240);
  assert.ok(R.build(s,'hall',0));assert.ok(R.build(s,'inn',1));
  leave(s,2);assert.deepEqual(M.take(s,'dairy'),{cheese:2});assert.equal(Box.free(s),0);
  assert.deepEqual(R.gather(s,'hall'),{coins:19});
  const full=clone(s);assert.ok(!R.gather(s,'inn'));assert.deepEqual(s,full);
  assert.ok(M.sell(s,'cheese'));assert.equal(Box.free(s),1);
  assert.deepEqual(R.gather(s,'inn'),{coins:12,honey:1});assert.equal(Box.free(s),0);
  assert.ok(!R.gather(s,'inn'));assert.ok(M.spend(s,{cheese:1}));assert.equal(Box.fresh(s,'cheese'),0);
  assert.equal(Box.fresh(s,'honey'),1);assert.equal(Box.free(s),1);reload(s);
});

test('工坊扣麦粒和梯田作物只释放实际份数，缺货不扣，留种不占仓位',()=>{
  let s=make('terrace');assert.ok(Terrace.sow(s,0,0,'sunflower'));assert.ok(Terrace.water(s,0,0));
  visit(s,'wheat');assert.ok(Wheat.clear(s,0));assert.ok(Wheat.till(s,0));assert.ok(Wheat.sow(s,0,'early'));
  F.advance(s,2880);assert.equal(Wheat.reap(s,0),5);
  visit(s,'terrace');assert.equal(Terrace.harvest(s,0,0).n,3);
  assert.equal(Box.used(s),8);assert.equal(s.wheat.seed,1);assert.equal(s.terrace.seeds.sunflower,2);s=reload(s);
  visit(s,'ranch');const before=clone(s);
  assert.ok(!M.spend(s,{wheat:2,sunflower:4}));assert.deepEqual(s,before);
  assert.ok(M.start(s,'wheatFlour'));assert.equal(Box.fresh(s,'wheat'),3);
  assert.ok(M.spend(s,{sunflower:1}));assert.equal(Box.fresh(s,'sunflower'),2);
  assert.equal(Box.used(s),5);reload(s);
});
