// node --test tests/gear.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','life','homestead','friends','pasture','garden','fishing','air','world','ranch',
  'terrace','wheat','workshop','warehouse','haul','gear'])require('../'+id+'.js');
const F=Farm,G=Gear;
const clone=x=>JSON.parse(JSON.stringify(x));
const make=()=>{
  const s=F.create('boy','田七','麦芽');
  s.coins=10000;s.bag.wood=200;
  for(const k of Ranch.resources)s.ranch.stock[k]=200;
  return s;
};
const fill=(s,ripe=false)=>{
  F.travel(s,'yard',781,519);s.yardPlots=6;s.cleared=4;
  s.plots=s.plots.map((_,i)=>{
    const id=F.crops[i%5];return {id,watered:false,age:ripe?F.data[id].time:0};
  });
};

test('三件工具的四级成本递增。预留和仓库都不能抵费用，重复确认不重复扣料',()=>{
  const s=make();s.bag.wood=10;F.reserve(s,'wood',2);Warehouse.move(s,'wood','in',7);
  const before=clone(s);
  assert.ok(!G.upgrade(s,'can'));assert.deepEqual(s,before);
  assert.ok(!G.upgrade(s,'__proto__'));
  s.bag.wood=200;
  for(const k of G.ids){
    let spent=0;
    for(let n=1;n<4;n++){
      const bill=G.cost(s,k),coins=s.coins;
      assert.ok(bill.coins>spent);spent=bill.coins;
      assert.ok(G.upgrade(s,k,n));assert.ok(!G.upgrade(s,k,n));
      assert.equal(G.level(s,k),n+1);assert.equal(coins-s.coins,bill.coins);
    }
    assert.ok(!G.cost(s,k));assert.ok(!G.upgrade(s,k));
  }
  assert.deepEqual(F.validate(clone(s)).gear,{can:4,sickle:4,rod:4});
  assert.equal(s.kept.wood,2);assert.equal(s.warehouse.stock.wood,7);
  for(const v of [undefined,0,5,1.5,'4',false]){
    assert.throws(()=>G.validate({...G.create(),rod:v}));
  }
  assert.deepEqual(G.validate(undefined),G.create());
});

test('每次按 1、3、6、10 畦照料，选点后优先邻近，跳过空地和已浇区域，只做这里不会跨到另一片',()=>{
  const s=make();
  for(const n of [1,3,6,10]){
    fill(s);assert.equal(G.capacity(s,'can'),n);
    const chosen=G.plan(s,'can');
    assert.equal(chosen.length,n);assert.equal(chosen[0],0);
    assert.equal(G.plan(s,'can',7)[0],7);
    assert.equal(G.plan(s,'can',7,false).length,Math.min(6,n));
    assert.deepEqual(G.use(s,'can').done,chosen);
    assert.equal(s.plots.filter(p=>p.watered).length,n);
    assert.deepEqual(G.plan(s,'sickle'),[]);
    if(n<10)assert.ok(G.upgrade(s,'can'));
  }
  fill(s);s.plots[1]=null;s.plots[2].watered=true;s.plots[3].age=F.data[s.plots[3].id].time;
  assert.equal(G.use(s,'can',4).done.length,7);assert.equal(s.harvests,0);
  assert.ok(s.plots[3]&&!s.plots[3].watered);
  fill(s);F.travel(s,'meadow',811,520);
  assert.deepEqual(G.plan(s,'can',7,false).sort(),[6,7,8,9]);
  F.travel(s,'terrace',609,600);assert.equal(G.use(s,'can').done.length,0);
});

test('批量收菜按熟练度和饱腹逐畦入库，溢出的留在原地，梯田、麦坡、保管区和留菜不变',()=>{
  const s=make();fill(s,true);
  assert.ok(Warehouse.upgrade(s));
  s.bag.egg=12;s.bag.carrot=7;F.reserve(s,'carrot',5);
  Warehouse.move(s,'egg','in',8);
  for(let i=0;i<3;i++)assert.ok(G.upgrade(s,'sickle'));
  const before=clone(s);
  s.full=3;
  const result=G.use(s,'sickle');
  assert.equal(result.done.length,10);assert.equal(s.harvests,10);assert.equal(s.full,0);
  assert.equal(Object.values(result.goods).reduce((n,q)=>n+q,0),4*2+4*4+2*6+3);
  for(const k of F.crops)assert.equal(s.bag[k]-before.bag[k],result.goods[k]);
  assert.deepEqual(s.warehouse.stock,before.warehouse.stock);
  assert.equal(Warehouse.fresh(s),39);
  for(const key of ['kept','wheat','terrace'])assert.deepEqual(s[key],before[key]);
  assert.deepEqual(G.use(s,'sickle').done,[]);
  fill(s,true);s.bag.tomato=99999999;
  const partial=G.use(s,'sickle');
  assert.equal(partial.blocked,2);assert.equal(partial.done.length,8);
  assert.ok(F.ripe(s.plots[0])&&F.ripe(s.plots[5]));
});

test('升级鱼竿只降低按住收线时的张力增长。提早收竿和硬拉断线都不占带鱼名额',()=>{
  const s=make(),stress=[];
  for(let i=0;i<4;i++){
    const c=new Angling.Cast(s,'bridge','lure',800,350,()=>.68);
    c.update(c.wait+.9);assert.ok(c.strike());c.update(.45);stress.push(c.stress-.26);
    assert.ok(Math.abs(stress[i]/stress[0]-(1-G.ease(s)/100))<1e-6);
    c.update(30);assert.equal(c.reason,'broken');assert.ok(c.finish(s));
    if(i<3)assert.ok(G.upgrade(s,'rod'));
  }
  const c=new Angling.Cast(s,'bridge','lure',800,350,()=>.68);
  c.update(.86);c.strike();assert.equal(c.reason,'early');
  assert.equal(Angling.left(s,'bridge'),5);assert.equal(Angling.level(s,'bridge'),1);
  assert.ok(new Angling.Cast(s,'bridge','lure',800,350));
  assert.equal(s.fishCount,0);
});
