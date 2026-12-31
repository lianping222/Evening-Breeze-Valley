// node --test tests/king-guide.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','fishing','air','world',
  'lake','ranch','terrace','wheat','workshop','stargaze','haul','warehouse','rush','tiers','works',
  'gear','ledger','hopes','caravan','puzzle','trail','crown','charter','requests','yearbook',
  'homecoming','coast','hunting','rare','tide','sailing','king-guide','king-visit'])require('../'+file+'.js');
const K=KingGuide,F=Farm,make=()=>F.create('boy','阿禾','六一');
const entry=(s,k)=>K.items(s).find(q=>q.key===k);
const clone=s=>JSON.parse(JSON.stringify(s));

test('王家图鉴逐块覆盖所有菜畦、麦垄、梯田、修缮、圈舍、工场、工具、钓位和仓运',()=>{
  const s=make(),before=clone(s),list=K.items(s),keys=new Set(list.map(q=>q.key));
  assert.equal(list.length,keys.size);
  assert.deepEqual(new Set(list.map(q=>q.place)),new Set([...F.places,'street']));
  for(const [kind,num,start] of [['yard',6,1],['meadow',4,1],['terrace',6,0],['wheat',6,0]]){
    for(let i=start;i<start+num;i++)assert.ok(keys.has(kind+'-'+i));
  }
  for(const id of Tiers.ids)assert.ok(keys.has(K.key('yard','improve',id)),id);
  for(const id of Ranch.ids)assert.ok(keys.has('pen-'+id));
  for(const id of Works.ids)assert.ok(keys.has('works-'+id));
  for(const id of Gear.ids)assert.ok(keys.has('gear-'+id));
  for(const id of Object.keys(Angling.spots))assert.ok(keys.has('pier-'+id));
  for(const id of ['store','haul','garden-tree','crown','throne','shop-patisserie','bridge','shore','stars'])assert.ok(keys.has(id));
  for(const q of list){
    assert.ok(q.title&&q.icon&&q.mine&&q.king&&q.go[0],q.key);
    assert.ok(q.max>0&&q.level>=0&&q.level<=q.max,q.key);
    assert.equal(q.complete,q.max===q.level);
    if(q.plan)assert.ok(Hopes.catalog[q.plan],q.plan);
    for(const [k,n] of Object.entries(q.cost))assert.ok(Workshop.labels[k]&&n>0,q.key+' '+k);
    assert.doesNotMatch(JSON.stringify(q),/NaN|undefined/);
  }
  assert.deepEqual(s,before);
});

test('点图对照时，常住鸡、牧场幼崽、工坊街和三个钓点都找对项目。样板不进入真存档',()=>{
  const demo=KingVisit.sample('ranch'),real=make(),copy=clone(real);
  assert.equal(K.key('yard','plot',5),'yard-6');
  assert.equal(K.key('meadow','plot',6),'meadow-1');
  assert.equal(K.key('meadow','plot',9),'meadow-4');
  assert.equal(K.key('wheat','furrow','4'),'wheat-4');
  assert.equal(K.key('terrace','field','0'),'terrace-0');
  assert.equal(K.key('ranch','herd',-1,false,demo),'pen-hen');
  assert.equal(K.key('ranch','herd',Ranch.herd(demo,'alpaca').at(-1).id,false,demo),'pen-alpaca');
  assert.equal(K.key('ranch','shopfront','patisserie',true,demo),'shop-patisserie');
  assert.equal(K.key('ranch','castlePlan','windmill',false,demo),'castle-windmill');
  assert.equal(K.key('garden','gardenItem','easel'),'gift-easel');
  assert.equal(K.key('lake','boatRide',''),'shore');
  assert.equal(K.key('yard','constructor',''), '');assert.equal(K.key('yard','plot',-1),'');
  for(const id of Object.keys(Angling.spots)){
    assert.equal(K.key(Angling.spots[id].place,'fish',id),'pier-'+id);
    assert.equal(entry(demo,'pier-'+id).level,4);
  }
  assert.equal(entry(demo,'pen-pig').level,5);assert.equal(entry(real,'pen-pig').level,0);
  assert.deepEqual(real,copy);assert.throws(()=>F.validate(demo));
});

test('个人差距取真实物资与下一段工程，远期建筑先列建造，升级后显示当前修缮费用',()=>{
  const s=make();
  assert.equal(entry(s,'yard-6').next,'yard-4');
  assert.equal(entry(s,'wheat-5').next,'wheat-0');
  assert.equal(entry(s,'terrace-5').next,'terrace-1');
  assert.equal(entry(s,'home-sty').next,'pen-pig-1');
  assert.equal(entry(s,'store').next,'store-2');
  assert.equal(entry(s,'haul').next,'haul-2');
  assert.deepEqual(entry(s,'haul').cost,{coins:68,wood:6});
  assert.match(entry(s,'haul').needs[0],/收菜 0 \/ 12 畦，或卖货收入 0 \/ 240 金币/);
  s.harvests=12;
  assert.deepEqual(entry(s,'haul').needs,[]);
  assert.match(entry(s,'yard-1').mine,/每畦通常收 10 份/);
  assert.deepEqual(entry(s,'castle-hall').cost,Ranch.plans.hall.cost);
  assert.deepEqual(entry(s,'works-kiln').cost,Works.cost(s,'kiln'));
  s.coins=10000;s.bag.wood=1000;
  for(const k of Ranch.resources)s.ranch.stock[k]=1000;
  F.travel(s,'ranch',700,650);assert.ok(Ranch.build(s,'hall',0));
  assert.deepEqual(entry(s,'castle-hall').cost,Tiers.price('hall',2));
  assert.equal(entry(s,'castle-hall').next,'tier-hall-2');
  assert.ok(Tiers.improve(s,'hall'));
  assert.deepEqual(entry(s,'castle-hall').cost,Tiers.price('hall',3));
  assert.ok(!Crown.found(s));assert.deepEqual(entry(s,'crown').cost,Crown.cost(0));
  assert.deepEqual(entry(s,'throne').go,['crown']);
});

test('钓位 Ⅰ 到 Ⅳ 的计划引用实际价目，合计只计一遍；升满不增加当天已带走的记录',()=>{
  const s=make();
  s.coins=9000;s.bag.wood=800;
  for(const k of Ranch.resources)s.ranch.stock[k]=200;
  for(const id of Object.keys(Angling.spots)){
    assert.ok(Hopes.addPlan(s,'pier-'+id+'-4'));
    const bill={},quota=[5,8,12,16];
    for(let to=2;to<=4;to++)for(const [k,n] of Object.entries(Angling.price(id,to)))bill[k]=(bill[k]||0)+n;
    assert.deepEqual(Hopes.total(s).cost,bill);
    for(let n=1;n<=4;n++){
      const row=entry(s,'pier-'+id);
      assert.equal(row.level,n);assert.equal(Angling.limit(s,id),quota[n-1]);
      if(n<4){
        assert.equal(row.next,'pier-'+id+'-'+(n+1));assert.deepEqual(row.cost,Angling.price(id,n+1));
        assert.deepEqual(row.go,['pier',id]);assert.ok(Angling.upgrade(s,id));
      }else{
        assert.equal(row.plan,'');assert.ok(row.complete);assert.ok(Hopes.observe(s));
      }
      assert.equal(s.rodDay[id],0);
    }
  }
  assert.deepEqual(F.validate(clone(s)),s);
});

// 不依赖 DOM 的按钮回调检查。真实页面的事件委托也只能使用本页登记的序号。
function guide(s){
  const log=[];
  const root={addEventListener(name,fn){if(name==='click')this.click=fn},contains:()=>true};
  const panel={querySelector:()=>root};
  return {
    s,log,$:()=>panel,item:k=>'<canvas data-item="'+k+'"></canvas>',html:String,controls:(...a)=>a.join(''),
    show(id,title,body){this.id=id;this.body=body},
    leaveTour(){log.push('leave')},action(a,k){log.push([a,k])},sync(){log.push('sync')},
    visit(id){log.push(['visit',id])},kingsHome(){log.push('home')},flash(){log.push('flash')},
    tap(id,key=''){
      const all=[...this.body.matchAll(/data-kg="([^"]+)" data-kg-key="([^"]*)" data-kg-no="(\d+)"/g)];
      const button=all.find(q=>q[1]===id&&(!key||q[2]===key));
      assert.ok(button,id+' '+key);
      return root.click({target:{closest:()=>({dataset:{kgNo:button[3]}})},preventDefault(){},stopPropagation(){}});
    }
  };
}
test('大背篓图纸不重复计算周转木料。保管区能补齐时可回家取料，不自动出库',()=>{
  const s=make(),g=guide(s);
  s.bag.wood=6;assert.equal(Warehouse.move(s,'wood','in',2),2);
  Warehouse.received(s,{wood:4});
  const before=clone(s);
  K.open(g,'haul');assert.match(g.body,/可用 4 · 保管区 2/);assert.match(g.body,/去取料/);
  g.tap('source','wood');assert.deepEqual(g.log,['leave',['warehouse','']]);
  assert.deepEqual(s,before);
});

test('翻阅全部详情不改真实档。取消、回总图和看实景均不落计划，确认后才离开参观并写入',()=>{
  const s=make(),g=guide(s),before=clone(s);
  K.list(g,'all');assert.equal(g.id,'kingList');
  for(const q of K.items(s)){
    K.open(g,q.key);assert.equal(g.id,'kingGuide');
    assert.doesNotMatch(g.body,/undefined|NaN|data-act=/);
  }
  K.open(g,'works-kiln');g.tap('visit');g.tap('map');
  assert.deepEqual(g.log,[['visit','works'],'home']);
  K.open(g,'gear-can');g.tap('plan');assert.equal(g.id,'kingPlan');g.tap('cancel');
  assert.deepEqual(s,before);
  g.tap('plan');g.tap('confirm');
  assert.equal(s.hopes.key,'gear-can-4');
  assert.deepEqual(g.log.slice(-3),['leave','sync',['hopeShow','gear-can-4']]);
  assert.deepEqual({...s,hopes:before.hopes},before);
});
test('五个目标满时明确选择和确认替换。只去看用料时先回真实世界，绝不购买',()=>{
  const s=make(),g=guide(s);
  for(const k of ['gear-rod-4','castle-hall','pen-hen-5','shop-bakery','works-quarry-4'])assert.ok(Hopes.addPlan(s,k));
  const before=clone(s);
  K.open(g,'works-kiln');g.tap('source','stone');assert.deepEqual(g.log,['leave',['worksSite','quarry']]);
  K.open(g,'works-kiln');g.tap('plan');g.tap('replace','castle-hall');
  assert.deepEqual(s,before);g.tap('confirm');
  assert.equal(Hopes.entries(s)[1].key,'works-kiln-4');
  assert.equal(Hopes.entries(s).length,5);assert.deepEqual({...s,hopes:before.hopes},before);
});
