// 运行 node --test tests/tide.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['farm','tide'])require('../'+name+'.js');
const {Farm:F,Tide:T}=window;
const make=()=>F.create('girl','小禾','六一');
function full(){
  const s=make();
  for(let i=0;i<12;i++){s.tide.pool=i>>2;assert.ok(T.find(s,i))}
  return s;
}

test('旧档进谷时拿到空白潮池手册，新档损坏时保留恢复入口',()=>{
  const saved=make();
  delete saved.tide;
  assert.throws(()=>F.validate(saved));
  saved.v=5;
  const migrated=F.validate(saved);
  assert.deepEqual(migrated.tide,T.create());assert.equal(T.count(migrated),0);
  assert.equal(T.chime(migrated),false);
  assert.equal(migrated.dog,saved.dog);
});

test('三处潮池独立，捡空壳与放归各记一次，不动原物资。未走完一圈跨季仍然保留',()=>{
  const s=make(),first=structuredClone(s);
  assert.deepEqual(s.tide,T.create());
  assert.equal(T.count(s),0);assert.equal(T.deal(s),null);
  for(const bad of [-1,'0',4,11,0.5,NaN,undefined])assert.equal(T.find(s,bad),false);
  assert.ok(T.find(s,1));assert.equal(T.find(s,1),false);
  assert.ok(T.find(s,0));assert.equal(T.again(s),false);
  assert.equal(T.count(s),2);assert.equal(s.diary.length,0);
  s.tide.pool=2;assert.ok(T.find(s,9));
  assert.deepEqual(s.tide.marks,[3,0,2]);
  assert.deepEqual({...s,tide:null},{...first,tide:null});
  const saved=JSON.parse(JSON.stringify(s));F.advance(s,F.yearLength*1440);
  assert.deepEqual(s.tide,saved.tide);
  assert.deepEqual(F.validate(saved).tide,saved.tide);
});

test('各捡一枚不同的空壳串风铃，反复摘挂、再赶海和读档不会重新领材料',()=>{
  const s=make();
  assert.equal(T.chime(s),false);
  for(const p of [1,0,2]){
    s.tide.pool=p;
    assert.equal(T.hang(s),false);
    assert.ok(T.find(s,p*4));
  }
  assert.equal(T.count(s),3);
  assert.ok(T.hang(s));assert.ok(T.chime(s));
  assert.equal(s.diary.length,1);assert.match(s.diary[0].text,/贝壳/);
  assert.ok(T.hang(s));assert.ok(!T.chime(s));assert.ok(T.hang(s));
  for(let j=9;j<12;j++)assert.ok(T.find(s,j));
  assert.ok(T.again(s));assert.equal(T.again(s),false);
  const copy=F.validate(JSON.parse(JSON.stringify(s)));
  assert.ok(T.chime(copy));assert.equal(T.count(copy),6);
  assert.ok(T.find(copy,8));assert.equal(T.count(copy),6);
  assert.equal(s.diary.length,1);
});

test('十二幅全部收齐才开放翻牌。牌不同可以再猜，配对后不能反复计数，只记个人最好成绩',()=>{
  const s=full();
  assert.equal(T.count(s),12);assert.equal(s.diary.length,1);
  for(let i=0;i<4;i++){
    const g=T.deal(s);
    assert.equal(new Set(g.deck).size,6);
    const pairs=[...new Set(g.deck)].map(a=>[g.deck.indexOf(a),g.deck.lastIndexOf(a)]);
    for(const bad of [-1,'1',undefined,12,.2])assert.equal(T.flip(s,g,bad),false);
    if(i!==2){
      assert.ok(T.flip(s,g,pairs[0][0]));assert.ok(!T.flip(s,g,pairs[0][0]));
      assert.ok(T.flip(s,g,pairs[1][1]));
      assert.equal(g.pair.length,2);assert.equal(g.matched.length,0);
    }
    for(const [a,b] of pairs){
      assert.ok(T.flip(s,g,a));assert.ok(T.flip(s,g,b));
      assert.ok(!T.flip(s,g,a));assert.ok(!T.flip(s,g,b));
    }
    assert.equal(g.matched.length,12);assert.equal(g.turns,i===2?6:7);
    assert.equal(s.tide.best,i<2?7:6);
    assert.ok(T.again(s));
    for(let j=8;j<12;j++)assert.ok(T.find(s,j));
    assert.equal(T.count(s),12);assert.equal(s.diary.length,1);
  }
  assert.equal(F.validate(JSON.parse(JSON.stringify(s))).tide.best,6);
});

test('潮池存档只保留已知字段，拒绝越界位、缺项、未集齐的风铃和伪造的成绩',()=>{
  const s=make(),t=s.tide;
  assert.deepEqual(T.restore(),T.create());
  for(const raw of [null,{},[]])assert.throws(()=>T.restore(raw));
  for(const patch of [{pool:-1},{pool:3},{rounds:[0,0]},{marks:[0,,0]},
    {rounds:[0,1.1,0]},{marks:[0,16,0]},{marks:[1,'0',2]},{bell:1},{bell:2},{bell:'0'},
    {best:6},{best:5,marks:[15,15,15]}]){
    assert.throws(()=>T.restore({...t,...patch}));
  }
  const next=T.restore({...t,extra:2});
  assert.deepEqual(next,t);assert.notEqual(next.marks,t.marks);assert.notEqual(next.rounds,t.rounds);
});
