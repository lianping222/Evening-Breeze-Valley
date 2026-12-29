// node --test tests/puzzle.test.cjs。逐格检查题图和水道，不直接写入关卡结果。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
require('../farm.js');require('../puzzle.js');
const P=Puzzle;
const make=()=>({...Farm.create('boy','秋天','栗子'),puzzle:P.create()});
const copy=x=>JSON.parse(JSON.stringify(x));
function repair(l,p,update=()=>{}){
  let count=0;
  while(!P.water(l,p).done){
    const q=P.hint(l,p);
    assert.ok(q&&q.n>=1&&q.n<=3);
    assert.ok(P.turn(l,p,q.i));update();
    assert.ok(++count<l.ids.length*4,'提示必须能逐步指向解法');
  }
  assert.equal(P.hint(l,p),null);
  return p;
}
test('十二张图逐一按提示旋转，同号齿轮反转，所有出口有水且没有一个断口',()=>{
  assert.equal(P.total,12);
  const layouts=new Set(),steps=[];
  for(const l of P.levels){
    const p=P.fresh(l);assert.equal(P.water(l,p).done,false);
    assert.ok(l.ends.length>=3&&l.ids.includes(l.source));
    assert.ok(!P.turn(l,p,l.source));
    assert.ok(!P.turn(l,p,-1));assert.ok(!P.turn(l,p,0.1));
    assert.equal(l.gear.filter(Boolean).length,l.pairs*2);
    for(let i=0;i<l.path.length;i++)if(l.mate[i]>=0){
      const j=l.mate[i],play=P.fresh(l);assert.equal(l.mate[j],i);
      assert.ok(P.turn(l,play,i));assert.equal(play.turns[j],(p.turns[j]+3)%4);
      assert.ok(P.turn(l,play,i,true));assert.deepEqual(play,p);
    }
    repair(l,p);
    const f=P.water(l,p);
    assert.equal(f.lit,l.ends.length);assert.equal(f.order.length,l.ids.length);
    assert.ok(!f.leaks.some(Boolean));steps.push(p.moves);
    layouts.add(l.path.join(','));
  }
  assert.equal(layouts.size,12);
  assert.deepEqual(steps,[3,6,10,13,17,20,24,28,32,37,45,54]);
});

test('先修完一处再去下一处，保存每一步，重玩不会冲掉原图，也不会乱扣玩家的钱和物资',()=>{
  let s=make();
  const before=copy(s.bag),money=s.coins;
  assert.ok(!P.commit(s,2,P.fresh(P.levels[2])));
  for(const [k,l] of P.levels.entries()){
    const p=P.fresh(l);
    repair(l,p,()=>{
      assert.ok(P.commit(s,k,p));
      s.puzzle=P.validate(copy(s.puzzle),s);
      assert.deepEqual(s.puzzle.sites[k],p);
    });
    assert.equal(P.count(s),k+1);
    assert.ok(!P.commit(s,k,P.fresh(l)));
    assert.ok(!P.commit(s,k,p));
    assert.equal(P.count(s),k+1);
    const restored=Farm.validate(copy(s));
    assert.deepEqual(restored.puzzle,s.puzzle);
  }
  assert.equal(s.coins,money);assert.deepEqual(s.bag,before);
  assert.equal(s.diary.length,P.total);
});

test('修复记录拒绝越关、动过的固定砖、不可能的步数、坏角度和被拆开的联动齿轮',()=>{
  const l=P.levels[0],p=P.fresh(l);
  assert.deepEqual(P.validate(undefined),P.create());
  assert.throws(()=>P.validate({sites:[p,P.fresh(P.levels[1])]}));
  for(const alter of [a=>a.turns.pop(),a=>a.moves=1,a=>a.tips=-1,a=>a.turns[l.source]=2,
    a=>a.turns[1]=1.2,a=>a.turns[1]=4]){
    const bad=copy(p);alter(bad);assert.throws(()=>P.validate({sites:[bad]}));
  }
  const sites=P.levels.slice(0,6).map(q=>repair(q,P.fresh(q)));
  const level=P.levels[6],gear=P.fresh(level),i=level.mate.findIndex(n=>n>=0);
  gear.turns[i]=(gear.turns[i]+1)%4;gear.moves++;
  assert.throws(()=>P.validate({sites:[...sites,gear]}));
});
