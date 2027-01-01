// node --test tests/fishing.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['farm','life','homestead','pasture','ranch','terrace','workshop','fishing'])require('../'+name+'.js');
const {Farm:F,Angling:A}=window;
const make=()=>F.create('girl','桃子','麦芽');
const reload=s=>F.validate(JSON.parse(JSON.stringify(s)));

test('三个钓位快钓只收这一竿，鱼、空钩、杂物和满额放流都走原结算',()=>{
  for(const spot of Object.keys(A.spots)){
    const s=make(),manual=make();
    const start=(state,roll=.8)=>{const input=[roll,.5,.93,.65,.45];return new A.Cast(state,spot,'fly',821,499,()=>input.shift()??.5)};
    const m=start(manual),c=start(s);
    assert.deepEqual(c.catch,m.catch);assert.equal(c.depth,m.depth);
    c.update(.58);assert.ok(c.quick());assert.equal(c.phase,'land');assert.ok(!c.quick());
    assert.equal(s.casts,1);assert.equal(s.fishCount,0);
    assert.ok(c.finish(s));assert.ok(!c.finish(s));assert.equal(s.rodDay[spot],1);
    m.update(m.wait+.87);assert.ok(m.strike());land(manual,m);
    assert.deepEqual(s,manual);
    assert.ok(c.release(s));assert.ok(!c.release(s));assert.equal(s.rodDay[spot],0);
    const blank=start(s,.04);assert.ok(blank.quick());assert.equal(blank.reason,'stolen');assert.ok(blank.finish(s));
    const odd=start(s,.15);assert.ok(odd.quick());assert.ok(odd.catch.odd);assert.ok(odd.finish(s));
    assert.equal(s.fishCount,1);assert.equal(s.rodDay[spot],0);
    for(let i=0;i<6;i++){
      const next=start(s);next.quick();assert.ok(next.finish(s));
      assert.equal(next.reason,i===5?'limit':'');
    }
    assert.equal(s.casts,9);assert.equal(reload(s).released,2);assert.equal(A.left(s,spot),0);
  }
});

function hook(s,spot,bait,y,id){
  const weights=A.weights(s,spot,bait,(805-y)/470);
  const index=F.fish.indexOf(id),sum=nums=>nums.reduce((a,b)=>a+b,0);
  assert.ok(weights[index]>0,id);
  const roll=(sum(weights.slice(0,index))+.5*weights[index])/sum(weights);
  const input=[.81,roll,.84,.51,.6];
  const c=new A.Cast(s,spot,bait,780,y,()=>input.shift()??.5);
  assert.equal(c.catch.id,id);
  c.update(c.wait+.87);
  assert.ok(c.strike());
  return c;
}

function land(s,c){
  for(let i=0;i<500&&c.phase==='fight';i++){
    if(c.stress>.65)c.held=false;
    else if(c.stress<.25)c.held=true;
    c.update(.1);
  }
  assert.equal(c.phase,'land');
  assert.ok(c.finish(s));
  assert.ok(!c.finish(s));
}

test('三个钓位独立算带走量。空竿、飞行中离开和放流不占名额，满额后可以继续钓',()=>{
  let s=make();
  for(const spot of Object.keys(A.spots)){
    assert.equal(A.left(s,spot),5);
    assert.throws(()=>new A.Cast(s,spot,'bad',730,480));
    for(let i=0;i<9;i++){
      const c=new A.Cast(s,spot,'worm',731,455,()=>.02);
      if(i%2){c.update(30);assert.equal(c.reason,'stolen');c.finish(s)}
      s=reload(s);
      assert.equal(A.left(s,spot),5);
    }
    const release=hook(s,spot,'corn',600,'carp');land(s,release);
    assert.equal(A.left(s,spot),4);assert.ok(release.release(s));
    assert.ok(!release.release(s));assert.equal(A.left(s,spot),5);
    for(let i=0;i<5;i++){
      const fish=hook(s,spot,'corn',600,'carp');land(s,fish);
      assert.equal(A.left(s,spot),4-i);
      s=reload(s);
      assert.ok(!fish.release(s),'上一页的结算不能动重开的鱼篓');
    }
    const count=s.bag.perch,released=s.released;
    const fish=hook(s,spot,'lure',441,'perch');land(s,fish);
    assert.equal(fish.reason,'limit');assert.equal(A.left(s,spot),0);
    assert.equal(s.bag.perch,count);assert.ok(!fish.release(s));
    assert.equal(s.released,released+1);assert.equal(s.fishingBook[0].kept,false);
    assert.ok(s.fishBest.perch>0&&s.album.includes('fish-perch'));
  }
  assert.equal(s.casts,48);assert.equal(s.fishCount,21);assert.equal(s.released,6);
  assert.equal(s.bag.carp,15);assert.equal(s.fishingBook.length,16);
  assert.deepEqual(reload(s).rodDay,{dock:5,bridge:5,pool:5});
  for(const n of [-1,6,.1,'5'])assert.throws(()=>F.validate({...s,rodDay:{...s.rodDay,dock:n}}));
  F.advance(s,4*1440);
  assert.deepEqual(reload(s).rodDay,{dock:0,bridge:0,pool:0});
});

test('第 30 天午夜前抛竿，新一年的初夏上岸按收获日计数，再放流会退回当日名额',()=>{
  const s=make();s.day=30;s.minute=1439;
  assert.equal(F.season(s.day),3);assert.equal(F.dayOfSeason(s.day),8);
  const c=hook(s,'pool','fly',450,'moonfish');
  assert.equal(A.left(s,'pool'),5);
  F.advance(s,2);land(s,c);
  assert.equal(A.left(s,'pool'),4);
  assert.ok(c.release(s));assert.ok(!c.release(s));
  assert.equal(A.left(s,'pool'),5);
  assert.equal(s.fishingBook[0].day,31);assert.equal(s.fishToday,1);
  assert.equal(F.season(s.day),0);assert.equal(F.dayOfSeason(s.day),1);
  assert.deepEqual(reload(s),s);
});

test('跨夜再放昨晚的鱼不会扣掉今天的名额。背篓装不下时自动放流，留菜不动',()=>{
  const s=make();s.minute=1439;
  const fish=hook(s,'bridge','corn',660,'carp');
  land(s,fish);assert.equal(s.rodDay.bridge,1);
  F.advance(s,2);assert.equal(s.rodDay.bridge,0);
  assert.ok(fish.release(s));assert.equal(s.rodDay.bridge,0);
  s.bag.carp=100000000;F.reserve(s,'carp',s.bag.carp);
  const full=hook(s,'bridge','worm',660,'carp');land(s,full);
  assert.equal(full.reason,'basket');assert.equal(s.rodDay.bridge,0);
  assert.equal(s.bag.carp,s.kept.carp);assert.equal(s.released,2);assert.ok(!full.release(s));
});

test('钓位升级按级付费，已带走的数量不重置。昂贵和珍稀鱼权重分别提高，仍可能空竿',()=>{
  const s=make();
  assert.equal(A.cost(s,'missing'),null);assert.equal(A.price('dock',1),null);
  assert.ok(!A.upgrade(s,'dock'));
  s.coins=3000;s.ranch.stock={brick:70,stone:70,beam:70,wool:70};s.bag.wood=50;
  F.reserve(s,'wood',49);assert.ok(!A.upgrade(s,'dock'));F.reserve(s,'wood',1);
  s.minute=1360;
  const index=k=>F.fish.indexOf(k);
  const rates=()=>A.weights(s,'bridge','lure',.8);
  const base=rates();
  for(let i=0;i<5;i++)land(s,hook(s,'bridge','worm',505,'carp'));
  for(const [i,cap] of [8,12,16].entries()){
    const bill=A.price('bridge',i+2),coins=s.coins;
    assert.ok(A.upgrade(s,'bridge',i+1));assert.ok(!A.upgrade(s,'bridge',i+1));
    assert.equal(s.coins,coins-bill.coins);assert.equal(A.limit(s,'bridge'),cap);
    assert.equal(A.left(s,'bridge'),cap-5);assert.equal(A.limit(s,'dock'),5);
    assert.ok(rates()[index('sturgeon')]>base[index('sturgeon')]);
    assert.ok(rates()[index('eel')]>base[index('eel')]);
    assert.equal(rates()[index('carp')],base[index('carp')]);
    assert.equal(rates()[index('koi')],0);
    assert.equal(new A.Cast(s,'bridge','lure',750,420,()=>.005).catch,null);
  }
  assert.ok(!A.upgrade(s,'bridge'));assert.equal(s.kept.wood,1);
  for(let i=0;i<11;i++)land(s,hook(s,'bridge','lure',371,'sturgeon'));
  assert.equal(s.rodDay.bridge,16);assert.deepEqual(reload(s),s);
  F.newDay(s);assert.equal(A.left(s,'bridge'),16);assert.equal(A.left(s,'dock'),5);
});

test('第 4 版沿用旧鱼册当天的带回记录，忽略旧抛竿次数、已放流和前一天的记录',()=>{
  const old=make();old.v=4;old.day=3;delete old.piers;delete old.bag.duckEgg;delete old.kept.duckEgg;
  old.casts=15;old.fishCount=4;old.fishToday=3;old.released=1;old.fishBest.carp=19;
  old.rodDay={dock:5,bridge:5,pool:5};
  old.fishingBook=[['dock',3,true],['bridge',3,true],['bridge',3,false],['pool',2,true]]
    .map(([spot,day,kept])=>({spot,day,kept,id:'carp',cm:19,g:120}));
  const s=reload(old);
  assert.deepEqual(s.rodDay,{dock:1,bridge:1,pool:0});assert.deepEqual(s.piers,{dock:1,bridge:1,pool:1});
  assert.deepEqual(s.fishingBook,old.fishingBook);assert.equal(s.casts,15);
  for(const n of [0,5,2.5,'1'])assert.throws(()=>F.validate({...s,piers:{...s.piers,bridge:n}}));
});

test('清晨浅水锦鲤、雨夜深水金背鲟，挂上稀有鱼后硬拉也会断线',()=>{
  const s=make(),weight=(spot,id,d)=>A.weights(s,spot,'lure',d)[F.fish.indexOf(id)];
  s.minute=390;
  assert.ok(weight('dock','koi',.24)>0);
  assert.equal(weight('dock','koi',.95),0);
  assert.equal(weight('bridge','sturgeon',.73),0);
  const koi=hook(s,'dock','corn',667,'koi');land(s,koi);
  assert.ok(F.price(s,'koi')>F.price(s,'moonfish'));
  s.weather='rain';assert.ok(weight('bridge','sturgeon',.73)>0);
  assert.equal(weight('bridge','sturgeon',.48),0);
  const tough=hook(s,'bridge','lure',383,'sturgeon');
  tough.update(30);assert.equal(tough.reason,'broken');tough.finish(s);
  assert.equal(s.bag.sturgeon,0);assert.equal(s.escapes,1);
  s.minute=1320;s.weather='sun';
  const fish=hook(s,'bridge','lure',383,'sturgeon');land(s,fish);
  assert.equal(s.bag.sturgeon,1);assert.ok(F.price(s,'sturgeon')>F.price(s,'koi'));
  assert.ok(!Life.edible.includes('sturgeon')&&!Life.edible.includes('koi'));
  assert.deepEqual(reload(s),s);
});

test('旧档的十种鱼和预留都在。补齐六种新鱼只发一次金钩和金币，放流照样保留',()=>{
  const old=make();old.v=3;delete old.rodDay;
  old.casts=old.fishCount=10;
  for(const id of F.fish.slice(0,10))old.fishBest[id]=A.species[id][0];
  for(const id of F.fish.slice(10)){
    delete old.bag[id];delete old.kept[id];delete old.fishBest[id];
  }
  old.kept.carp=old.bag.carp=1;
  let s=reload(old);
  assert.equal(Object.values(s.fishBest).filter(Boolean).length,10);
  assert.equal(s.kept.carp,1);assert.equal(A.left(s,'bridge'),5);
  const money=s.coins;
  for(const [id,spot,bait,y] of [['chub','dock','fly',647],['tench','dock','corn',551],
    ['salmon','pool','lure',412],['koi','dock','corn',662],['eel','bridge','worm',402],['sturgeon','bridge','lure',389]]){
    if(id==='eel')s.weather='rain';
    const c=hook(s,spot,bait,y,id);land(s,c);assert.ok(c.release(s));
    s=reload(s);
    assert.equal(s.coins,money+(id==='sturgeon'?180:0));
  }
  assert.match(A.awardText(s),/金钩徽章/);
  const again=hook(s,'bridge','lure',381,'sturgeon');land(s,again);
  assert.equal(s.album.filter(k=>k==='goldenHook').length,1);
  assert.equal(reload(s).coins,money+180);
});
