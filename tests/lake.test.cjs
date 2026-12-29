// node --test tests/lake.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['farm','life','homestead','friends','pasture','garden','fishing','air','world','stargaze','lake'])require('../'+name+'.js');
const {Farm:F,Friends:R,Lake:L,Valley:W}=window;
const make=()=>F.create('boy','山禾','六一');
const visit=(s,place)=>assert.ok(F.travel(s,place,...W.arrival(s.place,place)));
function reload(s){
  const a=F.validate(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(a,s);
  return a;
}
function built(){
  const s=make();
  visit(s,'lake');assert.ok(L.open(s));
  for(const [i,job] of L.jobs.entries()){
    s.bonds[job.who]=2;
    assert.ok(L.finish(s,i,'memory',1));
  }
  return s;
}

test('从小屋出发，靠散步和八条线索重开老船屋。寻路中断、选错或重复操作不会跳步或扣东西',()=>{
  let s=make();
  assert.equal(L.stage(s),0);assert.ok(!L.open(s));visit(s,'lake');
  assert.ok(L.open(s));assert.ok(!L.open(s));
  const before=structuredClone(s);
  for(const [i,job] of L.jobs.entries()){
    assert.equal(L.stage(s),i+1);
    for(const [j,[place,x,y,,,items,answer]] of job.steps.entries()){
      assert.ok(!L.finish(s,i,'walk',1));assert.ok(!L.trace(s,i,j,answer));
      visit(s,place);
      const route=W.route(s,[s.x,s.y],[x,y]);
      [s.x,s.y]=route.at(-1);
      assert.ok(!L.trace(s,i,j,items.find(item=>item!==answer)));
      assert.ok(L.trace(s,i,j,answer));assert.ok(!L.trace(s,i,j,answer));
      s=reload(s);
    }
    assert.ok(L.ready(s,i,'walk'));assert.ok(!L.finish(s,i,'walk',0));visit(s,'lake');
    assert.ok(L.finish(s,i,'walk',i%3));assert.ok(!L.finish(s,i,'walk',i%3));
    assert.equal(s.bonds[job.who],2);assert.equal(s.lake.trail,0);
    assert.equal(L.unread(s),i+1);
  }
  assert.deepEqual(s.bag,before.bag);assert.equal(s.coins,before.coins);assert.equal(s.day,1);
  assert.deepEqual(s.kept,before.kept);assert.deepEqual(s.garden,before.garden);
  assert.equal(L.stage(s),5);assert.ok(!L.gather(s));assert.equal(s.minute,390);
  F.advance(s,1230-s.minute);assert.ok(L.gather(s));assert.ok(!L.gather(s));
  assert.equal(L.stage(s),6);assert.ok(L.party(s));assert.equal(s.minute,1230);
  assert.equal(R.schedule(s).length,4);
  for(const id of F.friends)assert.ok(L.speak(s,id));
  s=reload(s);visit(s,'yard');assert.ok(!L.party(s));visit(s,'lake');assert.ok(!L.party(s));
  assert.equal(s.lake.host,0);assert.ok(L.gather(s));assert.ok(L.end(s));assert.ok(!L.end(s));
  assert.equal(L.unread(s),5);assert.equal(s.album.filter(k=>k==='starParty').length,1);
  reload(s);
});

test('先算预留，再整份扣料。同一天可以选择换颜色与菜式，不会重新获得好感或消耗物资',()=>{
  const s=make();visit(s,'lake');assert.ok(L.open(s));
  for(const [i,job] of L.jobs.entries()){
    const items=Object.entries(job.bring),last=items.at(-1)[0];
    for(const [k,n] of items){s.bag[k]=n+1;F.reserve(s,k,1)}
    F.reserve(s,last,2);
    const before=structuredClone(s);
    assert.ok(!L.finish(s,i,'bring',0));assert.deepEqual(s,before);
    F.reserve(s,last,1);
    assert.ok(!L.finish(s,i,'bring',3));assert.ok(!L.finish(s,i,'gift',0));
    assert.ok(L.finish(s,i,'bring',0));
    for(const [k] of items)assert.equal(s.bag[k],s.kept[k]);
    assert.ok(L.change(s,i,2));assert.ok(!L.change(s,i,8));assert.equal(s.bonds[job.who],2);
    assert.equal([L.timber,L.dish,L.light,L.flags][i](s),[L.woods,L.dishes,L.lights,L.pennants][i][2]);
  }
  reload(s);
});

test('旧日子和星图可以直接帮上忙。晚会避开串门、晚饭、钓鱼约定和桥灯会，临近午夜也不改时钟',()=>{
  const s=make();visit(s,'lake');L.open(s);
  s.buildings.push('well');s.meals=1;s.casts=1;s.fishCount=1;
  const chart=Stargaze.charts[0];
  chart.points.forEach((p,i)=>assert.ok(Stargaze.trace(s,chart.id,i)));
  for(let i=0;i<4;i++)assert.ok(L.finish(s,i,'memory',0));
  s.guest='vera';assert.ok(!L.gather(s));s.guest='';
  s.visits.otto=1;assert.ok(!L.gather(s));s.visits.otto=0;
  s.outing=s.day;assert.ok(!L.gather(s));s.outing=0;
  s.minute=1229.99;assert.ok(!L.gather(s));assert.equal(s.minute,1229.99);
  s.festivalDay=s.day;assert.ok(!L.gather(s));s.minute=1230;assert.ok(!L.gather(s));s.festivalDay=0;
  s.guest='vera';assert.ok(!L.gather(s));assert.equal(s.guest,'vera');s.guest='';
  s.minute=1439;assert.ok(L.gather(s));
  assert.equal(s.day,1);assert.equal(s.minute,1439);assert.ok(L.party(s));
  F.advance(s,210);assert.equal(s.day,2);assert.equal(s.minute,209);assert.ok(L.party(s));reload(s);
  F.advance(s,91);assert.ok(!L.party(s));assert.equal(s.lake.host,0);reload(s);
  F.advance(s,930);assert.ok(!L.party(s));assert.ok(L.gather(s));reload(s);
});

test('跨季夜里保留开席当晚的船票。凌晨可新开晚会，到五点散场，离线越过白天不自动复活',()=>{
  const s=built();
  F.advance(s,6*1440+1439-s.minute);assert.ok(L.gather(s));
  F.advance(s,1);assert.equal(s.day,8);assert.equal(s.minute,0);assert.ok(L.party(s));
  assert.deepEqual(s.lake.nights,[7,0,0,0]);reload(s);
  assert.ok(L.end(s));assert.ok(L.gather(s));assert.deepEqual(s.lake.nights,[7,8,0,0]);reload(s);
  F.advance(s,1440);assert.ok(!L.party(s));assert.equal(s.lake.host,0);reload(s);
  F.advance(s,299);assert.ok(L.gather(s));assert.equal(s.minute,299);
  F.advance(s,1);assert.ok(!L.gather(s));assert.ok(!L.party(s));reload(s);
});

test('每季一张船票，跨年不抹掉旧票，四封回信和四张船票可重读',()=>{
  let s=built();F.advance(s,1230-s.minute);
  for(let i=0;i<8;i++){
    assert.ok(L.gather(s));s=reload(s);
    assert.equal(L.date(s,4+i%4),[1,8,16,23][i%4]);
    F.advance(s,F.seasonLength(s.day)*1440);
  }
  assert.deepEqual(s.lake.nights,[1,8,16,23]);assert.equal(L.unread(s),8);
  assert.equal(s.album.filter(k=>k==='lakeYear').length,1);
  for(let i=0;i<8;i++){assert.ok(L.read(s,i));assert.ok(!L.read(s,i))}
  assert.equal(L.unread(s),0);reload(s);
});

test('旧日历的船票和正在进行的晚会能按原日期读回',()=>{
  const s=built();F.advance(s,36*1440+1250-s.minute);
  s.lake.nights=[1,13,25,37];s.lake.host=37;
  assert.ok(L.party(reload(s)));assert.ok(L.end(s));assert.ok(L.gather(s));
  assert.deepEqual(reload(s).lake.nights,[1,13,25,37]);
});

test('损坏与伪造的阶段、颜色、日期、晚会和信件不接受，额外键不随读档带入',()=>{
  const s=built();F.advance(s,1230-s.minute);assert.ok(L.gather(s));
  for(const edit of [
    a=>a.opened=0,a=>a.work[2].choice='0',a=>a.work[0].method='constructor',a=>a.work[3].day=2,
    a=>a.work.length=3,a=>a.nights[1]=1,a=>a.nights.length=1,a=>a.host=2,a=>a.trail=1,
    a=>a.read=[0,0],a=>a.read=[7],a=>a.read=['0'],a=>a.work[0]=null
  ]){
    const a=structuredClone(s.lake);edit(a);assert.throws(()=>L.restore(a,s.day));
  }
  const dirty=structuredClone(s.lake);dirty.unrelated=5;dirty.work[0].untrusted='<div>';
  assert.deepEqual(L.restore(dirty,s.day),s.lake);
  assert.throws(()=>F.validate({...s,place:'yard'}));assert.throws(()=>F.validate({...s,guest:'vera'}));
  assert.throws(()=>F.validate({...s,minute:390}));assert.throws(()=>F.validate({...s,festivalDay:s.day}));
});
