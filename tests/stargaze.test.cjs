// 运行 node --test tests/stargaze.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['farm','stargaze'])require('../'+name+'.js');
const {Farm:F,Stargaze:S}=window;
const make=()=>({...F.create('girl','小荷','六一'),stars:S.restore()});

test('星图从当季开始，没点完的星星过季后还在。误点和重复点都不扣进度',()=>{
  const s=make();
  for(let i=0;i<4;i++){
    s.day=[1,8,16,23][i];
    assert.equal(F.seasonLength(s.day),[7,8,7,8][i]);
    assert.equal(S.firstPage(s),i*2);
  }
  const {id}=S.charts[4];
  assert.equal(S.trace(s,id,2),false);
  assert.equal(S.trace(s,id,0),true);
  assert.equal(S.trace(s,id,0),false);
  assert.equal(S.trace(s,id,'1'),false);
  assert.equal(S.trace(s,'constructor',0),false);
  s.stars=S.restore(JSON.parse(JSON.stringify(s.stars)));
  F.advance(s,1440*F.yearLength);
  assert.equal(s.day,53);
  assert.equal(S.firstPage(s),4);
  assert.equal(S.progress(s,id),1);assert.equal(S.count(s),0);
  assert.equal(s.diary.length,0);
});

test('八幅图逐一连完，每幅只记一次。图案、落点和补线有效',()=>{
  const s=make();
  assert.equal(new Set(S.charts.map(q=>q.id)).size,8);
  for(const [i,q] of S.charts.entries()){
    for(const pair of q.joins)for(const j of pair)assert.ok(q.points[j]);
    for(const [j,[x,y]] of q.points.entries()){
      assert.ok(x>=0&&x<=100&&y>=0&&y<=56);
      assert.ok(q.points.slice(0,j).every(([a,b])=>Math.hypot(x-a,y-b)>13));
      assert.ok(S.trace(s,q.id,j));
      assert.equal(S.progress(s,q.id),j+1);
      assert.equal(S.count(s),i+Number(j===q.points.length-1));
      s.stars=S.restore(JSON.parse(JSON.stringify(s.stars)));
    }
    assert.ok(!S.trace(s,q.id,q.points.length));
    assert.equal(s.diary.length,i+1);assert.ok(s.diary[0].text.includes(q.name));
  }
  assert.equal(S.total,8);assert.equal(S.count(s),8);assert.equal(S.firstPage(s),7);
});

test('星图存档只保留合法已知字段，越界、缺项和假页码均不能读入',()=>{
  const saved=S.restore(),id=S.charts[0].id;
  const copy=S.restore(Object.assign({extra:5},saved));
  assert.deepEqual(copy,saved);assert.notEqual(copy.marks,saved.marks);
  for(const val of [-1,1.5,'0',Infinity,8,undefined]){
    assert.throws(()=>S.restore({...saved,marks:{...saved.marks,[id]:val}}));
  }
  for(const raw of [{},null,{marks:[]},{...saved,page:'constructor'}])assert.throws(()=>S.restore(raw));
});
