// 运行 node --test tests/sailing.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','sailing'])require('../'+id+'.js');
const {Sailing:S,Farm:F}=window;
const make=()=>({...F.create('girl','小荷','六一'),sailing:S.create()});
function coast(b,n=600){
  let arrives=0;
  for(let i=0;i<n;i++){
    if(S.sail(b,1/60))arrives++;
    assert.ok(b.way>=0&&b.way<=1&&b.y>=0&&b.y<=1);
  }
  return arrives;
}

test('海上掌舵有惯性，错过浮标时自动等候，调回正确水道仍能靠岸',()=>{
  const b=S.launch(0),y=b.y;
  S.steer(b,-1);assert.equal(b.aim,0);
  S.steer(b,7);assert.equal(b.aim,1);
  S.steer(b,NaN);assert.equal(b.aim,1);
  S.sail(b,.032);assert.ok(b.y>y&&b.y<1);
  assert.equal(coast(b),0);assert.ok(b.way>.97);
  S.steer(b,.15);
  assert.equal(coast(b),1);assert.equal(b.way,1);
  const end={...b};S.steer(b,.7);coast(b);assert.deepEqual(b,end);
});
test('低帧率也按实际航行时间掌舵，单次切回不能跨越整段航程',()=>{
  const b=S.launch(2);S.steer(b,S.stops[2].lane);
  assert.ok(!S.sail(b,30));assert.ok(b.way<.15);
  for(let i=0;i<24;i++)S.sail(b,.25);
  assert.ok(b.arrived);
});
test('三段航程依次盖章，每一站都能保存重读，重游不重复写日记',()=>{
  const s=make();
  for(let lap=0;lap<2;lap++)for(const [i,q] of S.stops.entries()){
    const b=S.launch(i);
    assert.equal(S.stamp(s,b),false);
    S.steer(b,q.lane);
    assert.equal(coast(b),1);
    assert.equal(S.stamp(s,b),lap===0);
    assert.equal(S.stamp(s,b),false);
    s.sailing=S.restore(JSON.parse(JSON.stringify(s.sailing)));
    assert.equal(S.count(s),lap?3:i+1);
    assert.equal(s.diary.length,S.count(s));
    if(!lap)assert.ok(s.diary[0].text.includes(q.name));
  }
  assert.equal(S.total,3);
});
test('空白旧档从零起航，畸形航印不进档，不能越站盖章',()=>{
  const s=make();
  assert.deepEqual(S.restore(),S.create());
  assert.deepEqual(S.restore({marks:2,extra:true}),{marks:2});
  for(const val of [null,{},-1,.5,4,'2',NaN,Infinity,[]])assert.throws(()=>S.restore({marks:val}));
  for(const val of [null,{},[]])assert.throws(()=>S.restore(val));
  for(const i of [0.5,-1,3,'1'])assert.throws(()=>S.launch(i));
  const b=S.launch(2);
  for(const dt of [-1,NaN,Infinity,0])assert.equal(S.sail(b,dt),false);
  assert.equal(b.way,0);
  S.steer(b,S.stops[2].lane);coast(b);
  assert.equal(S.stamp(s,b),false);assert.equal(S.count(s),0);
});
