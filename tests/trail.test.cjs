// 运行 node --test tests/trail.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','life','homestead','friends','pasture','garden','trail'])require('../'+id+'.js');
const {Farm:F,Trail:T}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const make=()=>F.create('girl','小禾','六一');
const items=s=>F.ids.reduce((n,k)=>n+s.bag[k],0);
const reload=s=>{
  const next=F.validate(clone(s));assert.deepEqual(next,s);
  assert.deepEqual(T.puzzle(next),T.puzzle(s));return next;
};
function solve(s){
  while(s.trail.active.step<7){
    const i=s.trail.active.step;
    assert.ok(T.choose(s,i,T.puzzle(s).answer));
  }
  return T.finish(s);
}

test('九宫格组合生成的双线索只有一个答案。600 张图中每个藏点都能被使用',()=>{
  const positions=new Set(),maps=new Set(),orders=new Set();
  for(let j=1;j<=600;j++){
    const s=make();T.start(s,'logic',()=>j/601);
    const q=T.puzzle(s);
    assert.equal(new Set(q.scenes).size,3);assert.ok(q.scenes.includes(q.where));
    assert.equal(new Set(q.board).size,9);assert.equal(new Set(q.find).size,3);
    assert.deepEqual([...q.find].sort(),[...q.order].sort());
    q.hints.forEach((pair,i)=>{
      const target=q.find[i];positions.add(target);
      assert.deepEqual(T.candidates(pair),[target]);
      for(const clue of pair)assert.ok(T.candidates([clue]).length>=2);
    });
    maps.add(q.board.join(','));orders.add(q.pattern);
  }
  assert.equal(positions.size,9);assert.ok(maps.size>550);assert.equal(orders.size,3);
});

test('两种模式随时可玩，提示、误点、重复点和关掉重开都不会扣东西或换题',()=>{
  for(const mode of ['easy','logic']){
    let s=make();const before=clone(s.bag);
    assert.ok(!T.start(s,'constructor'));assert.ok(T.start(s,mode));assert.ok(!T.start(s,mode));
    assert.ok(!T.finish(s));const puzzle=T.puzzle(s);
    for(let i=0;i<7;i++){
      assert.ok(T.help(s));s=reload(s);
      const answer=T.puzzle(s).answer;
      assert.ok(!T.choose(s,i,(answer+1)%9));assert.ok(T.choose(s,i,answer));
      assert.ok(!T.choose(s,i,answer));assert.equal(s.trail.active.hint,false);
      F.advance(s,1440*30);s=reload(s);assert.deepEqual(T.puzzle(s).board,puzzle.board);
      assert.deepEqual(s.bag,before);
    }
    assert.ok(!T.help(s));assert.ok(T.finish(s));assert.ok(!T.finish(s));reload(s);
  }
});

test('24 轮收齐全部贴纸，随后可以一直玩。当天只发一份食材，跨日后重新计算',()=>{
  let s=make();
  for(let n=0;n<90;n++){
    assert.ok(T.start(s,n%2?'easy':'logic',()=>.4142));
    const prize=solve(s);assert.equal(prize.first,n<24);
    assert.equal(!!prize.gift,n===0);assert.equal(items(s),1);
    assert.equal(T.count(s),n+1);assert.equal(T.got(s),Math.min(n+1,24));
  }
  s=reload(s);assert.equal(s.trail.hard,45);assert.equal(s.coins,20);
  F.advance(s,1440);T.start(s,'easy');assert.ok(solve(s).gift);
  T.start(s,'logic');assert.equal(solve(s).gift,'');assert.equal(items(s),2);
  assert.equal(s.coins,20);reload(s);
});

test('背篓到上限时仍然能收故事，不因容量问题卡住。坏档不能凭空增加贴纸、轮数或提前领物',()=>{
  const s=make();
  for(const id of F.ids)s.bag[id]=100000000;
  T.start(s,'easy');const o=solve(s);
  assert.ok(o.first);assert.equal(o.gift,'');assert.equal(T.got(s),1);reload(s);
  T.start(s,'logic');
  for(const patch of [
    a=>a.rounds=-1,a=>a.giftDay=2,a=>a.hard=2,a=>a.book.pop(),a=>a.book[a.last]=0,
    a=>a.active.prize=a.last,a=>a.active.seed=-1,a=>a.active.mode='fake',a=>a.active.step=8
  ]){
    const raw=clone(s.trail);patch(raw);assert.throws(()=>T.validate(raw,s));
  }
});
