// 草甸的奶与羊毛共用周转仓位。运行 node --test tests/pasture-stock.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace',
  'wheat','workshop','haul','warehouse','works','ledger'])require('../'+id+'.js');
const {Farm:F,Pasture:P,Warehouse:Box}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
function meadow(){
  const s=F.create('girl','小禾','六一');
  s.coins=100;s.bag.maize=1;s.bag.carrot=1;
  assert.ok(F.travel(s,'village',700,600));assert.ok(P.buy(s,'cow'));assert.ok(P.buy(s,'sheep'));
  assert.ok(F.travel(s,'meadow',700,600));Ledger.start(s);
  return s;
}

test('草甸的鲜奶和羊毛按实收数量记账，先挤后喂也只记三瓶',()=>{
  for(const first of [true,false]){
    const s=meadow();
    assert.ok(P.treat(s,'sheep'));F.advance(s,4320);
    if(first)assert.ok(P.treat(s,'cow'));
    const today=s.ledger.pages[0].gathered;
    assert.deepEqual(today,{});
    assert.equal(P.collect(s,'cow'),first?3:2);
    assert.equal(today.milk,first?3:2);
    if(!first)assert.ok(P.treat(s,'cow'));
    assert.equal(P.collect(s,'sheep'),2);
    assert.equal(P.collect(s,'cow'),0);assert.equal(P.collect(s,'sheep'),0);
    assert.ok(!P.treat(s,'cow'));
    assert.deepEqual(today,{milk:3,wool:2});
    assert.equal(Box.fresh(s,'milk'),3);assert.equal(Box.fresh(s,'fleece'),2);
    F.advance(s,4320);
    assert.equal(P.collect(s,'cow'),2);assert.equal(P.collect(s,'sheep'),1);
    assert.deepEqual(s.ledger.pages[0].gathered,{milk:2,wool:1});
    assert.deepEqual(F.validate(clone(s)),s);
  }
});

test('仓满后只用周转区的玉米换一瓶奶，散货和预留不能腾位，失败不扣粮不记账',()=>{
  for(const source of ['fresh','loose','kept']){
    const s=meadow();assert.equal(P.collect(s,'cow'),2);
    if(source!=='loose')assert.ok(Box.received(s,{maize:1}));
    if(source==='kept')assert.ok(F.reserve(s,'maize',1));
    const n=Box.free(s);s.bag.apple=n;
    assert.equal(Box.move(s,'apple','in',n),n);assert.equal(Box.free(s),0);
    const before=clone(s);
    if(source==='fresh'){
      assert.ok(P.treat(s,'cow'));assert.equal(s.bag.maize,0);
      assert.equal(Box.fresh(s,'maize'),0);assert.equal(Box.fresh(s,'milk'),3);
      assert.equal(s.ledger.pages[0].gathered.milk,3);
      assert.ok(!P.treat(s,'cow'));
    }else{
      assert.ok(!P.treat(s,'cow'));assert.deepEqual(s,before);
    }
    assert.equal(Box.free(s),0);assert.deepEqual(F.validate(clone(s)),s);
  }
});
