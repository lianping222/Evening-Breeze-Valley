// 在项目根目录运行 node --test tests/farm.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
require('../farm.js');
const f=window.Farm;
const make=()=>f.create('girl','禾','六一');

test('每种作物只要播种就能收获，过夜不丢失',()=>{
 for(const id of f.crops){
  const s=make();
  assert.ok(f.plant(s,1,id));
  assert.equal(f.plant(s,1,id),false);
  f.advance(s,f.data[id].time);
  assert.equal(f.stage(s.plots[1]),2);
  f.newDay(s);f.newDay(s);
  assert.equal(f.tend(s,1),'harvest');assert.equal(s.bag[id],2);
  assert.equal(f.tend(s,1),undefined);
  const price=f.price(s,id)*2;
  assert.equal(f.sell(s,id),price);assert.equal(f.sell(s,id),0);
  assert.ok(f.buy(s,id));assert.equal(s.coins,20+price-f.priceIn(s,id));
 }
});
test('浇水和雨天可以提早成熟，不能重复收获',()=>{
 for(const wet of [true,false]){
  const s=make(); f.plant(s,1,'tomato');
  if(wet)s.weather='rain';
  else {assert.equal(f.tend(s,1),'water');assert.equal(f.tend(s,1),'growing')}
  f.advance(s,109);assert.ok(!f.ripe(s.plots[1]));f.advance(s,1);assert.equal(f.tend(s,1),'harvest');assert.equal(s.bag.tomato,2);
 }
});
test('鸡窝超过30枚、反复喂食和过夜时不扣减原有的蛋',()=>{
 const s=make();s.eggs=30;s.hens=5;
 assert.ok(f.feed(s));assert.equal(f.feed(s),false);assert.equal(s.eggs,35);
 f.newDay(s);assert.equal(s.eggs,40);
 assert.equal(f.collect(s),40);assert.equal(f.collect(s),0);
 assert.equal(f.sell(s,'all'),200);assert.equal(f.value(s),0);
});
test('花光钱仍可从鸡窝起步，种子和金币不会透支',()=>{
 const s=make();s.coins=0;s.seeds.carrot=0;s.eggs=2;
 assert.equal(f.buy(s,'carrot'),false);assert.equal(f.plant(s,1,'carrot'),false);
 f.collect(s);f.sell(s,'egg');assert.ok(f.buy(s,'carrot'));assert.ok(f.plant(s,1,'carrot'));
 assert.equal(s.coins,8);assert.equal(s.seeds.carrot,0);
});
test('角色、六一、农田存档正确，坏档不会被当成新档',()=>{
 const s=make();f.plant(s,1,'strawberry');f.advance(s,30);
 assert.deepEqual(f.validate(JSON.parse(JSON.stringify(s))),s);
 for(const bad of [{plots:[]},{role:'foo'},{coins:-1},{x:Infinity},{hens:7},{v:99},{day:0},{seeds:{}}]){
  assert.throws(()=>f.validate({...s,...bad}));
 }
});

test('第一口粮来自家里、菜地或当天的杂货摊。整篓卖出、留给厨房和再喂一次都不能扣错',()=>{
 const s=make(),box=s.granary;
 assert.equal(s.seeds.maize,2);assert.equal(box.stock,2);
 assert.ok(f.plant(s,1,'maize'));f.advance(s,299);assert.ok(!f.ripe(s.plots[1]));f.advance(s,1);assert.equal(f.tend(s,1),'harvest');
 assert.equal(s.bag.maize,2);
 assert.ok(f.reserve(s,'maize',1));
 assert.equal(f.feed(s,'pig','maize'),false);
 assert.ok(f.feed(s,'hen','maize'));assert.equal(s.eggs,6);
 assert.equal(f.feed(s,'hen','grain'),false);assert.equal(box.stock,2);
 assert.equal(s.bag.maize,1);assert.equal(s.kept.maize,1);
 assert.equal(f.setAside(s,'hen','maize'),false);
 assert.equal(f.setAside(s,'hen','carrot'),false);
 assert.equal(f.setAside(s,'pig','grain'),false);
 assert.equal(f.buy(s,'grain',0),false);
 assert.equal(f.buy(s,'grain',100),false);
 assert.equal(f.buy(s,'grain',-1),false);
 assert.ok(f.buy(s,'grain',3));assert.equal(s.coins,8);
 assert.equal(box.stock,5);assert.equal(f.sell(s,'all'),0);
 assert.equal(box.stock,5);assert.equal(s.bag.maize,1);
 assert.ok(f.setAside(s,'hen','grain'));assert.equal(box.stock,4);
 assert.ok(f.reserve(s,'maize',0));assert.ok(f.setAside(s,'hen','maize'));
 assert.equal(f.takeBack(s,'hen'),'maize');assert.equal(s.bag.maize,1);
 assert.equal(f.takeBack(s,'hen'),'grain');assert.equal(box.stock,5);
 assert.equal(f.takeBack(s,'hen'),false);
 const p=f.priceIn(s,'grain');f.newDay(s);assert.notEqual(p,f.priceIn(s,'grain'));
 assert.deepEqual(f.validate(JSON.parse(JSON.stringify(s))),s);
});

test('小猪先吃或先拱地都不会少拿，也不能重复收取。没额外准备口粮照样有收成',()=>{
 for(const first of [true,false]){
  const s=make();s.sty=true;s.pig=3;s.bag.carrot=2;
  assert.ok(f.reserve(s,'carrot',1));
  if(first)assert.equal(f.dig(s),'truffle');
  assert.ok(f.feed(s,'pig','carrot'));
  assert.equal(f.feed(s,'pig','carrot'),false);
  assert.equal(s.granary.found,2);
  assert.equal(f.dig(s),first?'mushroom':'truffle');
  assert.equal(f.dig(s),false);
  assert.deepEqual([s.bag.mushroom,s.bag.truffle,s.bag.carrot,s.kept.carrot],[2,1,1,1]);
  const coins=s.coins,eggs=s.eggs;
  s.granary.stock=0;f.newDay(s);
  assert.equal(f.feed(s,'pig','carrot'),false);
  assert.equal(f.feed(s,'hen','grain'),false);
  assert.equal(f.dig(s),'truffle');
  assert.equal(s.eggs,eggs+s.hens);assert.equal(s.coins,coins);
 }
});

test('两个食槽各能留三顿，先放先吃。雏鸡长大、跨季和离开后回来与逐日过夜一致',()=>{
 const s=make();s.day=11;s.sty=true;s.pig=1;s.chicks=[1,2];s.bag.maize=4;s.bag.carrot=3;s.granary.stock=7;
 for(const id of ['maize','grain','grain'])assert.ok(f.setAside(s,'hen',id));
 for(const id of ['carrot','grain','maize'])assert.ok(f.setAside(s,'pig',id));
 const snapshot=JSON.stringify(s);
 assert.ok(!f.setAside(s,'pig','carrot'));assert.ok(!f.setAside(s,'hen','grain'));
 assert.equal(JSON.stringify(s),snapshot);
 const old=JSON.parse(snapshot);
 for(const days of [1,2,3,4,15,365]){
  const normal=f.validate(old),jump=f.validate(old);
  for(let i=0;i<days;i++)f.newDay(normal);
  jump.stamp=17;f.away(jump,17+f.dayMs*days);jump.stamp=normal.stamp;
  assert.deepEqual(jump,normal);
  assert.equal(jump.fed,days<=3);
  assert.equal(jump.granary.found,Math.min(4,days+1));
  assert.deepEqual([jump.coins,jump.bag.carrot,jump.bag.maize,jump.granary.stock],[20,2,2,4]);
  if(days===1)assert.equal(jump.eggs,3+2+3+1);
  if(days===2)assert.equal(jump.eggs,3+2+3+1+3+4);
  assert.deepEqual(f.validate(JSON.parse(JSON.stringify(jump))),jump);
 }
});

test('早期的「溪桥来信」存档补齐玉米种子和粮袋，保留喂过鸡的状态。损坏的食槽拒绝导入',()=>{
 const old=make();old.v=2;old.fed=true;delete old.garden;delete old.pasture;delete old.granary;
 for(const k of ['bag','seeds','kept'])delete old[k].maize;
 const s=f.validate(old);
 assert.deepEqual([s.seeds.maize,s.bag.maize,s.kept.maize,s.granary.stock,s.granary.henMeal],[2,0,0,2,'grain']);
 assert.equal(f.feed(s),false);
 for(const patch of [{stock:-1},{hen:['grain','grain','grain','grain']},{henMeal:'carrot'},{henMeal:''},
                      {pig:['carrot']},{pigMeal:'grain'},{found:1},{hen:['maize','wood']}]){
  assert.throws(()=>f.validate({...s,granary:{...s.granary,...patch}}));
 }
 assert.throws(()=>f.validate({...s,granary:undefined}));
 assert.throws(()=>f.validate({...s,seeds:old.seeds}));
});
