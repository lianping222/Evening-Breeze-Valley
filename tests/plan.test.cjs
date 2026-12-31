// node --test tests/plan.test.cjs。和游戏用同一套材料、开地与升级规则。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['farm','life','homestead','friends','pasture','garden','fishing','stargaze','lake',
  'ranch','terrace','wheat','workshop','warehouse','haul','tiers','works','gear','ledger','hopes'])require('../'+name+'.js');
const {Farm:F,Hopes:P,Tiers:U,Warehouse:Box}=window;
const make=()=>F.create('girl','豆芽','小熊');
const copy=s=>F.validate(JSON.parse(JSON.stringify(s)));
const names=s=>P.entries(s).map(e=>e.key);

test('五个计划独立起算。远期心愿可以先完成，调序、替换、放下均保留其他目标和完成记录',()=>{
  let s=make();s.pet=7;s.fishCount=s.casts=3;
  for(const key of ['fish','play','castle-hall','haul-4','shop-loom'])assert.ok(P.addPlan(s,key));
  assert.ok(!P.addPlan(s,'shop-loom'));assert.ok(!P.addPlan(s,'picnic'));
  assert.ok(P.move(s,'castle-hall',0));assert.equal(s.hopes.key,'castle-hall');
  assert.match(P.headline(s),/主楼/);
  assert.deepEqual(names(s),['castle-hall','fish','play','haul-4','shop-loom']);
  s=copy(s);F.advance(s,6*1440);
  assert.equal(P.entries(s)[1].base,3);assert.equal(P.entries(s)[2].base,7);
  s.casts++;s.fishCount++;s.pet++;
  assert.ok(P.observe(s));assert.ok(!P.observe(s));assert.equal(P.today(s).length,2);
  assert.ok(!P.addPlan(s,'play'));assert.ok(P.addPlan(s,'shop-bakery','haul-4'));
  assert.ok(P.cancel(s,'castle-hall'));
  assert.deepEqual(names(s),['shop-bakery','shop-loom']);assert.equal(s.hopes.since,7);
  F.newDay(s);assert.ok(P.addPlan(s,'play'));s.pet++;assert.ok(P.observe(s));
  s=copy(s);assert.equal(s.hopes.done[0].times,2);assert.equal(s.hopes.done[0].first,7);
  assert.deepEqual(names(s),['shop-bakery','shop-loom']);
});

test('一份木材只分配一次。调整顺序改变分配，不动库存。按合计领料不会拿走预留',()=>{
  const s=make();s.coins=60;s.bag.wood=7;F.reserve(s,'wood',2);
  Box.move(s,'wood','in',4);
  assert.ok(P.addPlan(s,'pen-pig-1'));assert.ok(P.addPlan(s,'store-2'));
  const start=JSON.stringify([s.bag,s.warehouse,s.coins]);
  const money=P.total(s).items.find(e=>e.id==='coins');
  assert.equal(money.n,53);assert.equal(money.have,60);assert.equal(money.gap,0);
  const mat=P.total(s).items.find(e=>e.id==='wood');
  assert.deepEqual([mat.n,mat.have,mat.stock,mat.gap],[7,1,4,2]);
  const gap=k=>P.total(s).shares[k].find(e=>e.id==='wood').gap;
  assert.equal(gap('pen-pig-1'),0);assert.equal(gap('store-2'),2);
  assert.ok(P.move(s,'store-2',0));assert.equal(gap('pen-pig-1'),2);assert.equal(gap('store-2'),0);
  assert.equal(JSON.stringify([s.bag,s.warehouse,s.coins]),start);
  assert.equal(P.withdraw(s,'all'),4);assert.equal(P.withdraw(s,'all'),0);
  assert.equal(s.bag.wood,7);assert.equal(s.kept.wood,2);assert.equal(gap('pen-pig-1'),2);
  assert.deepEqual(copy(s),s);
});

test('所有建筑从未建到四级都能规划，共用的房子、前置等级和运具只结算一次',()=>{
  const s=make();
  for(const id of U.ids){
    for(const level of [2,3,4]){
      const key='tier-'+id+'-'+level;
      assert.ok(P.addPlan(s,key),key);
      const summary=P.total(s);
      assert.equal(summary.steps.filter(k=>k.startsWith('tier-')).length,level-1);
      assert.ok(summary.items.every(a=>a.n>0&&Number.isFinite(a.gap)&&Workshop.labels[a.id]));
      assert.ok(P.cancel(s,key));
    }
  }
  for(const k of ['tier-windmill-4','tier-windmill-2','castle-windmill','haul-4','haul-3'])P.addPlan(s,k);
  const all=P.total(s);
  assert.equal(all.steps.length,7);
  assert.equal(all.cost.coins,115+125+375+915+68+108+295);
  assert.equal(all.cost.wood,9+4+9+18+6+8+16);
  assert.equal(all.cost.wheat,12);
  assert.deepEqual(P.total(copy(s)),all);
});

test('远期目标分级算开地和升级费用，实际完成后总缺口下降，手记自动接续下一件',()=>{
  const s=make();
  P.addPlan(s,'yard-6');P.addPlan(s,'yard-4');P.addPlan(s,'tier-cottage-2');
  assert.deepEqual(P.total(s).cost,{coins:12+35+38,wood:2+3+4,egg:2});
  F.travel(s,'yard',450,550);F.tend(s,0);assert.ok(F.clearField(s));assert.ok(P.observe(s));
  assert.deepEqual(names(s),['yard-6','tier-cottage-2']);
  P.move(s,'tier-cottage-2',0);s.coins=100;s.bag.wood=4;s.bag.egg=2;
  assert.ok(U.improve(s,'cottage'));assert.ok(P.observe(s));assert.deepEqual(names(s),['yard-6']);
  assert.deepEqual(P.total(s).cost,{coins:47,wood:5});assert.equal(copy(s).hopes.done.length,2);
});

test('兼容单心愿旧档，拒绝重复、未知、越期和超过五个的计划',()=>{
  const s=make();P.addPlan(s,'fish');
  const old={...s.hopes};delete old.later;assert.deepEqual(P.validate(old,s),s.hopes);
  const valid={key:'play',since:1,base:0};
  for(const later of [null,[null],[{...valid,key:'fish'}],[{...valid,key:'bad'}],[valid,valid],
    [{...valid,since:2}],Array(5).fill(valid)]){
    assert.throws(()=>P.validate({...old,later},s));
  }
});

test('四处工场、三件工具和五级圈舍逐级累计。选择最高级，前几级和并列计划的共同花费只计一次',()=>{
  const s=make();
  for(const id of Works.ids){
    const target='works-'+id+'-4',level=Works.level(s,id);
    assert.ok(P.addPlan(s,target));assert.ok(P.addPlan(s,'works-'+id+'-3'));
    const estimate=P.estimate(s);
    assert.equal(estimate.info.steps.length,4-level);
    const cost={};
    for(const bill of Works.plans[id].costs.slice(level)){
      for(const [k,n] of Object.entries(bill))cost[k]=(cost[k]||0)+n;
    }
    assert.deepEqual(estimate.info.cost,cost);
    assert.equal(estimate.info.steps[0],'works-'+id+'-'+(level+1));
    assert.ok(P.cancel(s));assert.ok(P.cancel(s));
  }
  for(const id of Gear.ids){
    const target='gear-'+id+'-4';assert.ok(P.addPlan(s,target));assert.ok(P.addPlan(s,'gear-'+id+'-2'));
    assert.deepEqual(P.total(s).steps,[2,3,4].map(n=>'gear-'+id+'-'+n));assert.ok(P.cancel(s));assert.ok(P.cancel(s));
  }
  for(const id of Ranch.ids){
    assert.ok(P.addPlan(s,'pen-'+id+'-5'));assert.equal(P.total(s).steps.length,5);P.cancel(s);
  }
  P.addPlan(s,'tier-sty-4');P.addPlan(s,'pen-pig-1');
  assert.equal(P.total(s).steps.filter(k=>k==='pen-pig-1').length,1);
  assert.equal(P.total(s).cost.carrot,Ranch.animals.pig.costs[0].carrot+3*(1+2+4));
  assert.deepEqual(copy(s),s);
});

test('混合新旧猪窝目标时归入风车牧场，旧完成日和其他在办计划不丢',()=>{
  const s=make(),old={...P.create(),key:'home-sty',since:1};
  const pending={key:'pen-pig-1',since:1,base:0},other={key:'play',since:1,base:0};
  const merged=P.validate({...old,later:[pending,other]},s);
  assert.equal(merged.key,'pen-pig-1');assert.deepEqual(merged.later,[other]);
  assert.equal(P.validate(old,s).key,'pen-pig-1');assert.ok(!P.keys.includes('home-sty'));
  assert.deepEqual(P.catalog['pen-pig-1'].go,['pen','pig']);
  assert.ok(!P.validate({...P.create(),done:[]},s).key);
  s.sty=true;
  const history=P.validate({...old,later:[other],done:[{key:'pen-pig-1',day:1}]},s);
  assert.equal(history.key,'play');assert.deepEqual(history.done,[{key:'pen-pig-1',day:1}]);
  assert.deepEqual(P.validate({...P.create(),done:[{key:'home-sty',day:1}]},s).done,history.done);
});

test('估算只算缺口。留菜、仓库、工场整数和半成品都按原数量核对，不付工钱不扣料',()=>{
  const s=make();s.coins=100;s.bag.wood=5;F.reserve(s,'wood',2);
  assert.equal(Box.move(s,'wood','in',2),2);
  assert.ok(P.addPlan(s,'store-2'));
  F.advance(s,720/7);
  const before=JSON.stringify(s),a=P.estimate(s,'store-2'),r=a.rows[0];
  assert.deepEqual([r.have,r.stock,r.ready,r.missing],[1,2,0,1]);
  assert.ok(Math.abs(a.minutes-720/7)<1e-7);assert.equal(a.buy,24);assert.equal(a.budget,72);
  assert.deepEqual(a.hire.hires.map(q=>q.days),[1]);assert.equal(a.hire.price,Works.wage(s,'lumberyard',1));
  assert.ok(Math.abs(a.hire.saved-a.minutes/2)<1e-7);
  assert.equal(JSON.stringify(s),before);
  F.advance(s,a.minutes);assert.equal(P.estimate(s).minutes,0);assert.equal(P.estimate(s).buy,0);
  assert.equal(P.estimate(s).rows[0].take,1);assert.equal(Works.ready(s,'lumberyard'),1);
  assert.deepEqual(copy(s),s);
});

test('四处并行取最晚时刻。未建不承诺时间，预算不足时只建议付得起且能缩短总工期的工人',()=>{
  const s=make();F.travel(s,'works',700,640);P.addPlan(s,'works-kiln-1');
  const missing=P.estimate(s);assert.equal(missing.minutes,null);
  assert.equal(missing.unbuilt[0].site,'quarry');
  assert.equal(missing.buy,4*24+3*30);assert.equal(missing.info.cost.coins,undefined);
  assert.ok(Works.build(s,'quarry'));const a=P.estimate(s);
  assert.equal(a.minutes,864);assert.equal(a.hire.hires.length,1);assert.equal(a.hire.hires[0].site,'quarry');
  assert.ok(Math.abs(a.hire.minutes-4*1440/7)<.00001);
  s.coins=50;const b=P.estimate(s);
  assert.equal(b.hire.hires.length,2);assert.equal(b.hire.minutes,432);assert.equal(b.hire.saved,432);
  assert.equal(b.hire.price,Works.wage(s,'lumberyard',1)+Works.wage(s,'quarry',1));
  assert.equal(s.coins,50);assert.equal(Works.staffed(s,'quarry'),false);
  assert.equal(P.localTime(6,new Date(2026,11,29,23,59,0).getTime()),'12 月 30 日 00:01');
});

test('雇期结束恢复单倍。用真实生产复核预测时刻，仓满停工，分次领料后才能继续',()=>{
  const s=make();s.coins=6000;F.travel(s,'works',700,640);
  for(const k of ['stone','brick','beam'])s.ranch.stock[k]=200;
  assert.ok(P.addPlan(s,'tier-cottage-4'));assert.ok(P.addPlan(s,'tier-coop-4'));
  assert.equal(P.estimate(s,'tier-cottage-4').hire.hires[0].days,3);
  assert.equal(P.estimate(s).hire.hires[0].days,7);
  assert.ok(Works.hire(s,'lumberyard',1));F.advance(s,1320);
  const a=P.estimate(s,'tier-cottage-4'),q=a.rows.find(r=>r.site==='lumberyard');
  assert.equal(q.left,120);assert.equal(q.perDay,14);assert.equal(q.batches,2);
  assert.equal(a.hire,null);assert.equal(q.ready,12);
  const expected=(31-Works.amount(s,'lumberyard'))*1440/7-120;
  assert.ok(Math.abs(a.minutes-expected)<.00001);
  F.advance(s,120);assert.equal(Works.output(s,'lumberyard'),7);
  assert.ok(Math.abs(P.estimate(s,'tier-cottage-4').minutes-(expected-120))<.00001);
  F.advance(s,1440);const full=P.estimate(s,'tier-cottage-4');
  assert.equal(full.rows[0].full,true);assert.equal(full.buy,10*24);assert.equal(Works.ready(s,'lumberyard'),21);
  assert.ok(Works.collect(s,'lumberyard'));F.advance(s,full.minutes);
  assert.equal(Works.ready(s,'lumberyard'),10);assert.equal(P.estimate(s,'tier-cottage-4').minutes,0);
  assert.deepEqual(copy(s),s);
});

test('满仓暂停后计划保留双倍工时，按现在领料估算，暂停时间不计入完成所需的生产时间',()=>{
  let s=make();s.coins=6000;F.travel(s,'works',700,640);
  for(const k of ['stone','brick','beam'])s.ranch.stock[k]=200;
  assert.ok(P.addPlan(s,'tier-cottage-4'));assert.ok(Works.hire(s,'lumberyard',3));
  F.advance(s,2160);const first=P.estimate(s);
  assert.equal(first.minutes,10*1440/14);assert.equal(first.rows[0].left,2160);
  assert.ok(first.rows[0].paused);assert.equal(first.hire,null);
  F.advance(s,1440*9);s=copy(s);
  const delayed=P.estimate(s);
  assert.equal(delayed.minutes,first.minutes);assert.equal(delayed.rows[0].left,2160);
  assert.deepEqual(Works.collect(s,'lumberyard'),{wood:21});assert.ok(!P.estimate(s).rows[0].paused);
  F.advance(s,delayed.minutes);assert.equal(Works.ready(s,'lumberyard'),10);
  assert.equal(P.estimate(s).minutes,0);assert.equal(s.coins,5955);assert.deepEqual(copy(s),s);
});
