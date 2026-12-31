// node --test tests/scene.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
// 只替代绘图和路牌，使用实际的行走、绕路、农活和动画时钟。
const g=new Proxy({},{get:(obj,k)=>obj[k]||(()=>{})});
const node=()=>({dataset:{},getContext:()=>g,append(){},setAttribute(){},replaceChildren(){}});
global.document={querySelector:node,getElementById:node,createElement:node,createTextNode:node};
global.Countryside={reset(){},signs(){}};
global.Produce={picture(){}};
for(const name of ['farm','life','friends','homestead','air','world','scene'])require('../'+name+'.js');
const S=Scene,F=Farm;
function field(place='yard'){
  const s=F.create('girl','小禾','六一'),done=[];
  F.travel(s,place,...Valley.places[place].start);
  s.yardPlots=6;s.cleared=4;
  s.plots=s.plots.map((_,i)=>({id:'tomato',age:i%2?0:F.data.tomato.time,watered:false}));
  S.setState(s);
  function tap(i){
    return S.queuePlot(i,()=>{
      const [x,y]=S.plots[i];
      assert.equal(Math.abs(s.x-x),48);assert.equal(s.y,y+79);
      S.work();done.push([i,F.tend(s,i)]);
    });
  }
  return {s,tap,done};
}
function frames(count=400){
  for(let i=0;i<count;i++)S.update(.05,{x:0,y:0});
}

test('按点选顺序走到地边收菜和浇水，重复点击只算一次，不跨场景或改动种子',()=>{
  const {s,tap,done}=field(),seeds={...s.seeds};
  s.full=1;
  assert.ok(tap(2));frames(2);assert.ok(!tap(2));
  assert.ok(tap(5));assert.ok(tap(0));assert.ok(!tap(5));assert.ok(!tap(6));
  assert.deepEqual(done,[]);frames();
  assert.deepEqual(done,[[2,'harvest'],[5,'water'],[0,'harvest']]);
  assert.equal(s.bag.tomato,5);assert.equal(s.harvests,2);assert.equal(s.full,0);
  assert.ok(!tap(0));assert.ok(!tap(5));assert.ok(F.ripe(s.plots[4]));
  assert.deepEqual(s.seeds,seeds);
});

test('点空地、手动移动、取消、换场和过午夜都能终止未完成的农活',()=>{
  for(const cancel of [()=>S.go(435,600),()=>S.update(.05,{x:1,y:0}),()=>S.cancelPlots(),
    ()=>S.stop(),s=>S.setState(s),s=>s.day++,s=>F.travel(s,'meadow',504,674)]){
    const {s,tap,done}=field();
    tap(2);tap(1);frames(2);cancel(s);frames();
    assert.deepEqual(done,[]);assert.equal(s.harvests,0);assert.ok(!s.plots[1].watered);
  }
  const {tap,done}=field();
  tap(0);tap(3);frames(16);S.cancelPlots();frames();
  assert.deepEqual(done,[[0,'harvest']]);
});

test('途中作物成熟、已经浇水或换苗时跳过旧操作，剩余的屋后菜地照常处理',()=>{
  const {s,tap,done}=field('meadow');
  tap(9);tap(7);tap(8);tap(6);frames(2);
  s.plots[9].age=F.data.tomato.time;s.plots[7].watered=true;s.plots[8]={...s.plots[8]};
  frames();assert.deepEqual(done,[[6,'harvest']]);assert.equal(s.harvests,1);
  assert.ok(F.ripe(s.plots[9]));assert.ok(F.ripe(s.plots[8]));
});
