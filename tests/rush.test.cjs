// node --test tests/rush.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
require('../farm.js');require('../rush.js');
const R=window.Rush,F=window.Farm;
const make=()=>({...F.create('girl','小荷','点点'),rush:R.create()});
function play(i,aim=true,friend=null,dt=.04){
  const r=new R.Round(i,friend);
  while(!r.finished){
    const d=r.drops[r.next];
    if(aim&&d){
      if(r.level.wanted.includes(d.id))r.move(d.x);
      else if(Math.abs(d.x-r.x)<.14)r.move(d.x+(d.x>.5?-.18:.18));
    }
    r.tick(dt);
  }
  return r;
}
test('同关同布局，六关都能靠接正和闪避拿满分，放着不动无法过关',()=>{
  assert.equal(R.levels.length,6);
  for(const [i,v] of R.levels.entries()){
    assert.ok(v.time>=30&&v.time<=60);
    assert.deepEqual(R.plan(i),R.plan(i));
    assert.ok(R.plan(i).every(p=>p.at>0&&p.at<v.time&&F.data[p.id]));
    assert.ok(v.marks[0]<v.marks[1]&&v.marks[1]<v.marks[2]&&v.marks[2]<=v.max);
    for(const dt of [.016,.045,.12]){
      const r=play(i,true,null,dt);
      assert.equal(r.hits,v.good);assert.equal(r.wrong,0);
      assert.equal(r.score,v.max);assert.equal(R.rank(i,r.score),3);
      assert.ok(play(i,false,null,dt).score<v.goal);
    }
  }
});

test('六关逐次解锁，首过金币只发一次。再玩、漏接和中途退出都不消耗实际农产',()=>{
  let s=make();s.bag.tomato=s.kept.tomato=6;
  const inventory=JSON.stringify(s.bag),coins=s.coins;
  for(const [i,v] of R.levels.entries()){
    const before=JSON.stringify(s),partial=new R.Round(i);
    partial.tick(3);assert.equal(partial.finish(s),null);assert.equal(JSON.stringify(s),before);
    const run=play(i);
    assert.equal(run.finish(s).bonus,v.bonus);assert.equal(run.finish(s),null);
    assert.equal(R.cleared(s),i+1);assert.equal(R.stars(s),3*(i+1));
    const balance=s.coins;
    assert.equal(play(i).finish(s).bonus,0);
    assert.equal(play(i,false).finish(s).bonus,0);
    assert.equal(s.coins,balance);assert.equal(s.rush.best[i],v.max);
    s=F.validate(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(s.rush,R.validate(s.rush));
  }
  assert.equal(s.coins,coins+144);assert.equal(JSON.stringify(s.bag),inventory);
  assert.equal(s.kept.tomato,6);
});

test('挑战码只有关号和成绩，好友练习和越级练习均不能改纪录、领金币或解锁',()=>{
  const s=make(),before=JSON.stringify(s);
  assert.deepEqual(R.decode(' 谷赛-2-99 '),{index:1,score:99});
  for(const code of ['谷赛-1-999','谷赛-7-99','谷赛-0-2','谷赛-2-1.2','谷赛-3--2','谷赛-2-1-姓名','<b>']){
    assert.equal(R.decode(code),null);
  }
  for(const [i,v] of R.levels.entries()){
    assert.deepEqual(R.decode(R.code(i,v.max)),{index:i,score:v.max});
    assert.ok(play(i,true,0).finish(s).practice);
    if(i>0)assert.ok(play(i).finish(s).practice);
  }
  assert.equal(JSON.stringify(s),before);
});

test('记录拒绝超分、跳关和不完整数据。键盘移动停在画面内',()=>{
  const r=new R.Round(0);r.tick(.9,1);assert.ok(r.x<=1&&r.x>.87);r.tick(.8,-1);assert.ok(r.x>=0&&r.x<.12);
  for(const best of [[],[183,0,0,0,0,0],[1,1,0,0,0,0],[80,2.3,0,0,0,0],['2',0,0,0,0,0],[-1,0,0,0,0,0]]){
    assert.throws(()=>R.validate({best}));
  }
  assert.throws(()=>R.validate(null));assert.throws(()=>new R.Round(6));
});
