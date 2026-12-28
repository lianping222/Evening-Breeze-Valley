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
  f.tick(s,f.data[id].time);
  assert.equal(f.stage(s.plots[1]),2);
  f.newDay(s);f.newDay(s);
  assert.equal(f.tend(s,1),'harvest');assert.equal(s.bag[id],2);
  assert.equal(f.tend(s,1),undefined);
  const price=f.data[id].sale*2;
  assert.equal(f.sell(s,id),price);assert.equal(f.sell(s,id),0);
  assert.ok(f.buy(s,id));assert.equal(s.coins,20+price-f.data[id].price);
 }
});
test('浇水和雨天可以提早成熟，不能重复收获',()=>{
 for(const wet of [true,false]){
  const s=make(); f.plant(s,3,'tomato');
  if(wet)s.weather='rain';
  else {assert.equal(f.tend(s,3),'water');assert.equal(f.tend(s,3),'growing')}
  f.tick(s,36);assert.equal(f.tend(s,3),'harvest');assert.equal(s.bag.tomato,2);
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
 const s=make();s.coins=0;s.seeds.carrot=0;
 assert.equal(f.buy(s,'carrot'),false);assert.equal(f.plant(s,3,'carrot'),false);
 f.collect(s);f.sell(s,'egg');assert.ok(f.buy(s,'carrot'));assert.ok(f.plant(s,3,'carrot'));
 assert.equal(s.coins,8);assert.equal(s.seeds.carrot,0);
});
test('角色、六一、农田存档正确，坏档不会被当成新档',()=>{
 const s=make();f.plant(s,1,'strawberry');f.tick(s,30);
 assert.deepEqual(f.validate(JSON.parse(JSON.stringify(s))),s);
 for(const bad of [{plots:[]},{role:'foo'},{coins:-1},{x:Infinity},{hens:7},{v:99},{day:0},{seeds:{}}]){
  assert.throws(()=>f.validate({...s,...bad}));
 }
});
