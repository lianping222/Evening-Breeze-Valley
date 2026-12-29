// 运行 node --test tests/wheat.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace','wheat','workshop'])require('../'+file+'.js');
const {Farm:F,Wheat:W,Life:L,Workshop:B}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const make=()=>{
  const s=F.create('girl','小禾','六一');
  s.coins=0;F.travel(s,'wheat',786,553);return s;
};
const reload=s=>{
  const next=F.validate(clone(s));assert.deepEqual(next,s);return next;
};

test('第一垄免费分两步开荒，早熟麦满两天才熟。拔草、扶穗各能多收一份',()=>{
  let s=make();s.minute=1374.25;
  assert.equal(W.stage(s,0),-2);assert.ok(!W.till(s,0));assert.ok(!W.clear(s,1));
  assert.ok(W.clear(s,0));assert.equal(W.stage(s,0),-1);s=reload(s);
  assert.ok(W.till(s,0));assert.equal(W.stage(s,0),0);
  assert.ok(!W.sow(s,0,'constructor'));assert.ok(W.sow(s,0,'early'));
  assert.equal(s.wheat.seed,0);assert.ok(!W.sow(s,0,'late'));
  assert.equal(W.stage(s,0),1);assert.ok(W.tend(s,0));assert.ok(!W.tend(s,0));
  F.advance(s,1439);assert.equal(W.stage(s,0),1);assert.equal(W.reap(s,0),0);
  F.advance(s,1);assert.equal(W.stage(s,0),2);
  assert.ok(W.tend(s,0));assert.ok(!W.tend(s,0));s=reload(s);
  F.advance(s,1439);assert.equal(W.remaining(s,0),1);
  F.advance(s,1);assert.equal(W.stage(s,0),3);assert.equal(W.golden(s),1);
  assert.ok(!W.tend(s,0));assert.equal(W.reap(s,0),7);assert.equal(W.reap(s,0),0);
  assert.equal(s.wheat.seed,1);assert.equal(s.wheat.grain,7);assert.equal(W.cuts(s),1);
  assert.ok(!W.sell(s,8));assert.equal(W.sell(s,7),7*W.quote(s));
  assert.equal(s.wheat.grain,0);assert.ok(W.sow(s,0,'late'));reload(s);
});

test('长穗麦满五天熟，错过不减产，忘收一年再回来仍能留下麦种',()=>{
  let s=make();W.clear(s,0);W.till(s,0);W.sow(s,0,'late');
  F.advance(s,5*1440-1);assert.equal(W.stage(s,0),2);
  F.advance(s,1);assert.equal(W.stage(s,0),3);s.stamp=1;
  F.away(s,365*86400000+1);s=reload(s);
  assert.equal(W.reap(s,0),13);assert.equal(s.wheat.seed,1);reload(s);
});

test('小数时刻播种，分两次推进 24 小时，不能因为舍入晚一帧成熟',()=>{
  for(let i=1;i<=120;i++){
    const s=make();s.minute=500+i/89;
    W.clear(s,0);W.till(s,0);W.sow(s,0,'early');
    F.advance(s,1440);assert.equal(W.stage(s,0),2);W.tend(s,0);
    F.advance(s,1440);assert.equal(W.stage(s,0),3);assert.equal(W.remaining(s,0),0);
    assert.equal(W.reap(s,0),6);reload(s);
  }
});

test('开下一垄先要割过麦，再让新土歇够时辰。木料不够不扣工钱，留用的不动',()=>{
  let s=make();W.clear(s,0);W.till(s,0);
  assert.ok(!W.clear(s,1));W.sow(s,0,'early');
  F.advance(s,2880);W.reap(s,0);W.sell(s,5);
  assert.ok(W.clear(s,1));assert.ok(!W.clear(s,1));
  s.bag.wood=1;F.advance(s,359);assert.ok(!W.till(s,1));
  F.advance(s,1);F.reserve(s,'wood',1);
  const before=clone(s);
  assert.ok(!W.till(s,1));assert.deepEqual(s,before);s=reload(s);
  F.reserve(s,'wood',0);assert.ok(W.till(s,1));assert.equal(s.coins,before.coins-20);
  assert.equal(s.wheat.seed,2);assert.equal(W.open(s),2);reload(s);
});

test('逐垄开到六块，只有卖麦和进林子捡木料的收入，六块地可一起留金黄',()=>{
  let s=make();
  for(let day=0;day<96&&W.open(s)<6;day++){
    F.travel(s,'wood',728,606);
    for(const p of L.finds(s))if(p.id==='wood')L.gather(s,p.key);
    F.travel(s,'wheat',717,567);
    for(let i=0;i<6;i++){
      W.reap(s,i);
      if(s.wheat.grain)W.sell(s,s.wheat.grain);
      W.clear(s,i);W.till(s,i);
      if(W.stage(s,i)===0)W.sow(s,i,'early');
    }
    F.newDay(s);s=reload(s);
  }
  assert.equal(W.open(s),6);assert.equal(s.wheat.seed,0);
  F.advance(s,2880);assert.equal(W.golden(s),6);
  assert.equal(s.wheat.grain,0);reload(s);
});

test('麦粒送去手磨变成面粉和混合饲料，保住麦种和预留食材，半途读档继续',()=>{
  let s=make();W.clear(s,0);W.till(s,0);W.sow(s,0,'early');
  F.advance(s,2880);assert.equal(W.reap(s,0),5);
  F.travel(s,'ranch',789,564);
  assert.ok(B.start(s,'wheatFlour'));assert.equal(s.wheat.grain,3);s=reload(s);
  F.advance(s,90);assert.deepEqual(B.take(s,'windmill'),{flour:4});
  s.bag.maize=1;F.reserve(s,'maize',1);assert.ok(!B.start(s,'wheatFeed'));
  assert.equal(s.wheat.grain,3);F.reserve(s,'maize',0);assert.ok(B.start(s,'wheatFeed'));
  F.advance(s,105);assert.deepEqual(B.take(s,'windmill'),{grain:4});
  assert.equal(s.wheat.seed,1);assert.equal(s.wheat.grain,2);assert.ok(!W.sell(s,1));reload(s);
});

test('逐项验证麦坡存档，拒绝未开先种、未来收成和抢先扶穗',()=>{
  const s=make();W.clear(s,0);W.till(s,0);W.sow(s,0,'early');
  for(const patch of [
    a=>a.seed=1,a=>a.grain=1,a=>a.brought=1,a=>a.plots.pop(),a=>a.plots[0].cuts=1,
    a=>a.plots[0].start=null,a=>a.plots[0].plant.at++,a=>a.plots[1].start=100,
    a=>a.plots[0].plant.tie=true,a=>a.plots[0].plant.id='constructor'
  ]){
    const file=clone(s);patch(file.wheat);assert.throws(()=>F.validate(file));
  }
  const extra=clone(s);extra.wheat.unused=true;
  assert.deepEqual(F.validate(extra),s);
});
