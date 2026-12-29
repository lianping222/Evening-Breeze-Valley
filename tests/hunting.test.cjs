// 运行 node --test tests/hunting.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','life','homestead','friends','hunting'])require('../'+id+'.js');
const {Farm:F,Hunting:H}=window;
const make=()=>F.create('girl','小禾','六一');
const clone=s=>JSON.parse(JSON.stringify(s));
const load=s=>F.validate(clone(s));
function waitFor(s,id=0,mode='bow'){
  const q=H.start(id);
  assert.ok(H.follow(q,q.tracks.indexOf(id)));
  assert.ok(H.follow(q,q.wind));
  assert.ok(H.begin(s,q,mode));return q;
}
function take(s,id,mode){
  const q=waitFor(s,id,mode);
  const t=H.animals[id].time/2;
  assert.ok(H.position(q,t).ready);
  const done=H.finish(s,q,t);
  assert.equal(H.finish(s,q,t),false);
  return done;
}

test('三种脚印各出现一次，跟错两次惊走动物，未靠近不能直接结算',()=>{
  const s=make(),before=clone(s);
  for(let id=0;id<3;id++){
    for(const seed of [.01,.3,.6,.9]){
      const q=H.start(id,()=>seed),index=q.tracks.indexOf(id);
      assert.deepEqual([...q.tracks].sort(),[0,1,2]);
      assert.ok(!H.follow(q,-1));assert.ok(!H.follow(q,(index+1)%3));
      assert.equal(q.noise,1);assert.ok(H.follow(q,index));
      assert.ok(!H.follow(q,1-q.wind));assert.equal(q.stage,'fled');
      assert.ok(!H.begin(s,q,'bow'));assert.ok(!H.finish(s,q,2550));
    }
  }
  assert.equal(H.start(3),null);assert.deepEqual(s,before);
});

test('白点经过画框三趟，前后方向交替。过早和超时均空手，不能连续出手',()=>{
  const s=make(),before=clone(s);
  for(const mode of ['camera','bow'])for(let id=0;id<3;id++){
    const q=waitFor(s,id,mode),duration=H.animals[id].time;
    for(let pass=0;pass<3;pass++){
      assert.equal(H.position(q,pass*duration).ready,false);
      assert.equal(H.position(q,(pass+.5)*duration).ready,true);
      assert.notEqual(H.position(q,pass*duration).right,H.position(q,(pass+1)*duration).right);
    }
    assert.equal(H.finish(s,q,NaN),false);
    assert.deepEqual(H.finish(s,q,0),{result:'miss',late:false});
    assert.equal(H.finish(s,q,duration/2),false);
    assert.deepEqual(H.finish(s,waitFor(s,id,mode),duration*3),{result:'miss',late:true});
  }
  assert.deepEqual(s,before);
});

test('每日两只，结算时再次查限额。营地留肉，野炊只加两次收菜，吃饱后不浪费',()=>{
  let s=make();
  const waiting=waitFor(s),original=clone(s);
  assert.equal(take(s,0).result,'catch');assert.equal(take(s,2).result,'catch');
  assert.equal(H.finish(s,waiting,2550).result,'limit');
  assert.deepEqual(s.hunting.pack,[1,0,1]);assert.deepEqual(s.bag,original.bag);
  assert.equal(s.dog,original.dog);assert.deepEqual(s.pasture,original.pasture);
  assert.deepEqual(s.ranch,original.ranch);assert.equal(s.coins,original.coins);
  s=load(s);assert.equal(H.left(s),0);
  const q=H.start(1);H.follow(q,q.tracks.indexOf(1));H.follow(q,q.wind);
  assert.equal(H.begin(s,q,'bow'),false);assert.ok(H.begin(s,q,'camera'));
  assert.equal(H.finish(s,q,1950).result,'photo');
  assert.ok(!H.cook(s,1));assert.ok(H.cook(s,0));assert.ok(!H.cook(s,0));
  assert.equal(s.full,2);assert.equal(F.tend(s,0),'harvest');assert.equal(s.bag.tomato,3);assert.equal(s.full,1);
  F.advance(s,1440);s=load(s);assert.equal(H.left(s),2);
  take(s,1);take(s,1);
  assert.ok(H.cook(s,1));assert.ok(H.cook(s,1));assert.equal(s.full,5);
  assert.ok(!H.cook(s,2));assert.equal(s.hunting.pack[2],1);
  assert.deepEqual(load(s),s);
});

test('三种动物的四季照片可集齐，重复拍摄保留第一张，不占用狩猎名额',()=>{
  let s=make();
  for(const day of [1,8,16,23]){
    F.advance(s,1440*(day-s.day));
    for(let id=0;id<3;id++){
      assert.equal(take(s,id,'camera').first,true);
      const before=clone(s);
      assert.equal(take(s,id,'camera').first,false);
      assert.deepEqual(s,before);s=load(s);
    }
  }
  assert.equal(H.count(s),12);assert.equal(s.hunting.taken,0);
  assert.equal(s.diary.length>=12,true);assert.equal(H.left(s),2);
});

test('旧档补上空相册，拒绝未来日期、超额狩猎、伪造库存和错季照片',()=>{
  const old=make();old.v=5;delete old.hunting;
  assert.deepEqual(load(old).hunting,H.create());
  const s=make();take(s,0);take(s,0,'camera');
  assert.deepEqual(load(s),s);
  const edits=[h=>h.day++,h=>h.today=3,h=>h.today=0,h=>h.taken++,h=>h.cooked++,h=>h.pack[1]++,
    h=>h.pack.pop(),h=>h.pack[0]=-1,h=>h.photos[0].day++,h=>h.photos[0].x=71,h=>h.photos[0].right=2,
    h=>h.photos[1]=h.photos[0],h=>h.photos.pop()];
  for(const edit of edits){
    const raw=clone(s);edit(raw.hunting);
    assert.throws(()=>load(raw),/松影林/);
  }
  assert.throws(()=>H.restore(null),/松影林/);
});
