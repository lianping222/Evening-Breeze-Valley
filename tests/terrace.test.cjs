// 运行 node --test tests/terrace.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace'])require('../'+file+'.js');
const {Farm:F,Terrace:T,Life:L}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const make=()=>{
  const s=F.create('girl','小禾','六一');F.travel(s,'terrace',668,540);
  return s;
};
function reload(s){
  const next=F.validate(clone(s));assert.deepEqual(next,s);return next;
}

test('六种作物按播种时刻精确成熟，稀有作物跨季后才能摘，浇水只增产',()=>{
  for(const id of T.ids){
    let s=make();s.terrace.seeds[id]=1;s.minute=1338.5;
    assert.ok(T.sow(s,0,1,id));assert.ok(!T.sow(s,0,1,id));assert.ok(!T.sow(s,1,0,id));
    assert.ok(!T.sow(s,0,2,id));assert.ok(!T.sow(s,0,0,'constructor'));
    assert.ok(T.water(s,0,1));assert.ok(!T.water(s,0,1));
    F.newDay(s);s=reload(s);assert.ok(!T.harvest(s,0,1));
    F.advance(s,(T.crops[id].days-1)*1440+948);
    assert.equal(T.left(s,T.plantAt(s,0,1)),.5);assert.ok(!T.harvest(s,0,1));
    F.advance(s,.5);s=reload(s);
    assert.equal(T.ripe(s),1);assert.equal(T.stage(s,T.plantAt(s,0,1)),3);
    assert.ok(!T.water(s,0,1));assert.deepEqual(T.harvest(s,0,1),{id,n:3});
    assert.ok(!T.harvest(s,0,1));assert.equal(s.terrace.seeds[id],1);
    assert.equal(s.terrace.stock[id],3);reload(s);
  }
});

test('雨天播种自带水分，离开一年回来仍能采收。货郎只收梯田作物，换建材或出售都不动种子',()=>{
  let s=make();F.newDay(s);s.terrace.seeds.lotus=1;
  assert.ok(T.sow(s,0,0,'lotus'));assert.ok(T.plantAt(s,0,0).watered);
  s.stamp=1;F.away(s,1+365*86400000);s=reload(s);
  assert.equal(T.harvest(s,0,0).n,3);assert.equal(F.sell(s,'all'),0);
  assert.ok(T.trade(s,'lotus'));assert.deepEqual(s.ranch.stock,T.crops.lotus.trade);
  const before=clone(s);
  for(const n of [0,-1,.5,3,'1'])assert.equal(T.sell(s,'lotus',n),0);
  assert.deepEqual(s,before);
  const coins=T.quote(s,'lotus')*2;
  assert.equal(T.sell(s,'lotus',2),coins);assert.equal(s.sold,coins);
  assert.equal(s.terrace.seeds.lotus,1);assert.equal(s.terrace.picked.lotus,1);reload(s);
});

test('沿途捡种子每天至多一次，未开垦地块不能买的种子也能先种',()=>{
  const s=make();assert.ok(!T.discover(s));assert.ok(!T.buy(s,'pumpkin'));
  F.travel(s,'wood',825,570);
  let rare='';
  for(let i=0;i<72;i++){
    const id=T.discover(s);
    if(!(s.day%3))assert.ok(id);
    if(id){assert.equal(T.discover(s),'');if(id!=='sunflower')rare=id}
    F.newDay(s);
  }
  assert.ok(rare);assert.ok(!T.sow(s,0,0,rare));
  F.travel(s,'terrace',610,585);assert.ok(T.sow(s,0,0,rare));reload(s);
});

test('不开后门，只靠免费的种子、卖收成和捡木料也能开齐六块地。留用的木料不扣',()=>{
  let s=make();s.coins=0;
  for(let step=0;step<100&&s.terrace.open<6;step++){
    F.travel(s,'wood',787,661);
    for(const p of L.finds(s))if(p.id==='wood')L.gather(s,p.key);
    F.travel(s,'terrace',665,681);
    for(let i=0;i<s.terrace.open;i++)for(let j=0;j<2;j++)T.harvest(s,i,j);
    for(const id of T.ids)if(s.terrace.stock[id])T.sell(s,id,s.terrace.stock[id]);
    const next=s.terrace.open;
    assert.ok(!T.unlock(s,next+1));
    if(T.canOpen(s,next)){
      F.reserve(s,'wood',s.bag.wood);
      const before=clone(s);assert.ok(!T.unlock(s,next));assert.deepEqual(s,before);
      F.reserve(s,'wood',0);assert.ok(T.unlock(s,next));
    }
    for(let i=0;i<s.terrace.open;i++)for(let j=0;j<2;j++){
      const id=T.ids.find(k=>s.terrace.seeds[k]);
      if(id)T.sow(s,i,j,id);
    }
    F.newDay(s);s=reload(s);
  }
  assert.equal(s.terrace.open,6);assert.ok(T.kinds(s)>=5);
  assert.ok(!T.unlock(s,6));assert.ok(T.available(s,'lotus'));
});

test('拒绝梯田坏档，不留未知键，也不能伪造未来的播种记录',()=>{
  const s=make();T.sow(s,0,0,'sunflower');
  for(const patch of [a=>a.open=2,a=>a.stock.rose=1,a=>a.rows[0][0].day=2,
    a=>a.rows[0][0].minute=999,a=>a.rows[0][0].id='constructor',a=>a.rows[3][1]=a.rows[0][0],
    a=>a.found=100,a=>a.seeds.rose=-1,a=>a.rows[0].pop()]){
    const bad=clone(s.terrace);patch(bad);
    assert.throws(()=>T.validate(bad,s.day,s.minute));
  }
  assert.deepEqual(T.validate({...s.terrace,extra:true},s.day,s.minute),s.terrace);
});
