// 运行 node --test tests/rare.test.cjs。通过收菜、潮池、出海和谷中时钟分别走完两条领养路线。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const id of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace',
  'wheat','workshop','warehouse','haul','works','ledger','tide','sailing','hunting','coast','rare'])require('../'+id+'.js');
const {Farm:F,Rare:R,Haul:H}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const make=()=>F.create('girl','小禾','六一');
function reload(s){
  const next=F.validate(clone(s));assert.deepEqual(next,s);return next;
}
function readyFarm(){
  const s=make();s.coins=900;Ledger.start(s);
  assert.ok(F.buy(s,'carrot',20));Ledger.observe(s);
  assert.equal(F.tend(s,0),'harvest');return s;
}
function harvest(s,n){
  while(s.harvests<n){
    if(Warehouse.free(s)<F.cropYield(s))assert.ok(Warehouse.bulk(s,'bag','out'));
    assert.ok(F.plant(s,0,'carrot'));F.advance(s,F.data.carrot.time);
    assert.equal(F.tend(s,0),'harvest');
  }
}
function chart(s,n){
  for(let i=Tide.count(s);i<n;i++){
    s.tide.pool=i>>2;assert.ok(Tide.find(s,i));
  }
}
function sail(s,n){
  for(let i=Sailing.count(s);i<n;i++){
    const boat=Sailing.launch(i);Sailing.steer(boat,Sailing.stops[i].lane);
    for(let t=0;t<600&&!boat.arrived;t++)Sailing.sail(boat,1/60);
    assert.ok(Sailing.stamp(s,boat));
  }
}
function family(){
  const s=readyFarm();harvest(s,20);chart(s,8);sail(s,3);
  Warehouse.bulk(s,'bag','out');
  for(const [a,b,n] of [['rabbit','puffin',3],['quail','otter',7],['peacock','seal',1]]){
    for(const k of [a,b]){
      assert.ok(R.adopt(s,k));assert.ok(R.feed(s,k,n,true));
    }
    F.advance(s,n*1440);
  }
  assert.equal(R.count(s),6);return reload(s);
}

test('陆地伙伴按收菜次数和实际吃饱天数解锁，三位都能免费领养，重复领养不重置',()=>{
  let s=readyFarm();
  const coins=s.coins;
  assert.ok(R.adopt(s,'rabbit','  <团子>  '));assert.equal(s.rare.rabbit.name,'团子');
  assert.equal(s.coins,coins);assert.ok(R.feed(s,'rabbit',3,true));
  F.advance(s,2880);assert.ok(!R.ready(s,'quail'));
  F.advance(s,1440);assert.equal(s.rare.rabbit.days,3);assert.ok(!R.adopt(s,'quail'));
  harvest(s,4);assert.ok(!R.ready(s,'quail'));harvest(s,5);s=reload(s);
  assert.ok(R.adopt(s,'quail',''));assert.equal(s.rare.quail.name,'小麦');
  assert.ok(R.feed(s,'quail',7,true));F.advance(s,6*1440);
  assert.ok(!R.ready(s,'peacock'));F.advance(s,1440);harvest(s,19);
  assert.ok(!R.adopt(s,'peacock'));harvest(s,20);
  const balance=s.coins;
  assert.ok(R.adopt(s,'peacock'));assert.equal(s.coins,balance);
  assert.equal(R.count(s,'land'),3);assert.equal(R.count(s,'sea'),0);
  const before=clone(s);
  for(const k of ['rabbit','quail','peacock'])assert.ok(!R.adopt(s,k,'换名字'));
  assert.deepEqual(s,before);reload(s);
});

test('海岸伙伴依次需要图鉴、喂养和航印。第八页和第三枚航印缺一不可',()=>{
  let s=make();s.coins=250;Ledger.start(s);
  assert.ok(!R.adopt(s,'puffin'));chart(s,1);assert.ok(R.adopt(s,'puffin'));
  assert.ok(R.feed(s,'puffin',3,true));F.advance(s,4320);
  assert.ok(!R.adopt(s,'otter'));sail(s,1);assert.ok(R.adopt(s,'otter'));
  assert.ok(R.feed(s,'otter',7,true));chart(s,7);sail(s,2);F.advance(s,6*1440);
  const stillYoung=clone(s);chart(stillYoung,8);sail(stillYoung,3);
  assert.ok(!R.ready(stillYoung,'seal'));F.advance(s,1440);s=reload(s);
  const short=clone(s);chart(short,8);assert.ok(!R.ready(short,'seal'));
  sail(s,3);assert.ok(!R.adopt(s,'seal'));chart(s,8);
  const coins=s.coins;assert.ok(R.adopt(s,'seal','雪堆'));assert.equal(s.coins,coins);
  assert.equal(R.count(s,'land'),0);assert.equal(R.count(s,'sea'),3);
  s.tide.pool=0;assert.ok(Tide.again(s));assert.equal(Tide.count(s),8);
  assert.ok(R.ready(s,'seal'));reload(s);
});

test('午夜才吃一份，空槽保留库存和天数，补喂从下一次午夜开始，不追扣空缺的日粮',()=>{
  let s=readyFarm();assert.ok(R.adopt(s,'rabbit'));
  s.bag.carrot=4;assert.ok(R.feed(s,'rabbit',2));assert.equal(s.bag.carrot,2);
  const state=()=>{const {food,days,stock}=s.rare.rabbit;return [food,days,stock]};
  F.advance(s,1439.5-s.minute);assert.deepEqual(state(),[2,0,0]);
  s=reload(s);F.advance(s,.5);assert.deepEqual(state(),[1,1,1]);
  F.advance(s,1440);assert.deepEqual(state(),[0,2,2]);
  F.advance(s,1440*15+1439);s=reload(s);assert.deepEqual(state(),[0,2,2]);
  assert.ok(!R.ready(s,'quail'));assert.ok(R.feed(s,'rabbit',1));assert.deepEqual(state(),[1,2,2]);
  F.advance(s,1);assert.deepEqual(state(),[0,3,3]);assert.equal(s.bag.carrot,1);
  F.advance(s,4320);assert.deepEqual(state(),[0,3,3]);reload(s);
});

test('照料和伙伴册都按餐数显示，午夜前添一餐，现实 20 秒后产出一份，没粮可安心休息',()=>{
  const s=readyFarm();s.bag.carrot=8;assert.ok(R.adopt(s,'rabbit'));F.advance(s,1439-s.minute);
  assert.ok(R.feed(s,'rabbit',1));
  let body='';
  const book=R.actions({show:(id,title,page)=>body=page,html:t=>t,btn:(id,t)=>t,controls:(...a)=>a.join('')},()=>s);
  for(const open of [()=>book.rare('land'),()=>book.rareCare('rabbit')]){
    open();assert.match(body,/还剩 1 餐/);assert.match(body,/data-next-meal>20 秒/);
    assert.doesNotMatch(body,/天粮|够吃 1 天/);
  }
  assert.match(body,/data-rare-id="rabbit"/);
  F.tick(s,20);book.rareCare('rabbit');
  assert.match(body,/食槽空了/);assert.match(body,/雪绒毛 × 1/);assert.match(body,/data-next-meal>约 8 小时/);
  assert.ok(R.feed(s,'rabbit',7));book.rareCare('rabbit');
  assert.match(body,/还剩 7 餐/);assert.doesNotMatch(body,/买 1 餐|放 1 餐/);
  book.rare('land');assert.match(body,/1 \/ 3 餐/);reload(s);
});

test('两条路线同时备满七天，长期离线和逐日推进结果相同，回拨时钟不重复发放',()=>{
  let s=family();
  const before=clone(s.rare),bag=clone(s.bag),cost=R.ids.reduce((n,k)=>n+R.animals[k].cost*7,0);
  s.coins=cost;Ledger.start(s);
  for(const k of R.ids){
    assert.ok(R.feed(s,k,7,true));assert.ok(!R.feed(s,k,1,true));
  }
  assert.equal(s.coins,0);assert.equal(s.ledger.pages[0].spent,cost);
  assert.deepEqual(s.bag,bag);assert.equal(H.left(s),5);
  const start=1700000000000,end=start+F.dayMs*500;s.stamp=start;s=reload(s);
  const split=clone(s);for(let n=0;n<365;n++)F.advance(split,1440);
  assert.equal(F.away(s,end).days,365);assert.deepEqual(s.rare,split.rare);
  for(const k of R.ids){
    assert.equal(s.rare[k].food,0);assert.equal(s.rare[k].stock,before[k].stock+7);
    assert.equal(s.rare[k].days,before[k].days+7);
  }
  assert.ok(!R.feed(s,'seal',1,true));
  F.away(s,start);F.away(s,end);assert.deepEqual(s.rare,split.rare);reload(s);
});

test('每餐用两份的伙伴，照料按钮标出实际用量，切换日期后伙伴册停在原页签',()=>{
  const s=family();s.bag.trout=15;assert.ok(F.reserve(s,'trout',2));
  let body='';
  const book=R.actions({show:(id,title,page)=>body=page,html:t=>t,btn:(id,t)=>t,controls:(...a)=>a.join('')},()=>s);
  book.rareCare('seal');assert.match(body,/放 6 餐 · 12 份/);
  assert.ok(R.feed(s,'seal',6));F.advance(s,1440);book.rare();
  assert.match(body,/小白海豹/);assert.match(body,/还剩 5 餐/);
  assert.equal(s.bag.trout,3);assert.equal(s.kept.trout,2);reload(s);
});

test('按每次午夜实际吃到的餐数记伙伴收获，满仓保留产物，离线与逐日账页一致',()=>{
  const start=family(),day=start.day;
  const n=Warehouse.free(start);start.bag.apple=n;
  assert.equal(Warehouse.move(start,'apple','in',n),n);
  start.coins=1000;Ledger.start(start);
  const meals=[1,2,3,4,5,7];
  R.ids.forEach((k,i)=>assert.ok(R.feed(start,k,meals[i],true)));
  start.stamp=1700000000000;
  for(const count of [1,7,9,15,20,365]){
    const s=reload(start),split=clone(start);
    F.away(s,start.stamp+count*F.dayMs);
    for(let i=1;i<=count;i++)F.away(split,start.stamp+i*F.dayMs);
    assert.deepEqual(s.ledger,split.ledger);assert.deepEqual(s.rare,split.rare);
    assert.equal(s.ledger.pages.length,Math.min(count+1,14));
    for(const page of s.ledger.pages){
      const elapsed=page.day-day,expected={};
      R.ids.forEach((k,i)=>{
        if(elapsed>0&&elapsed<=meals[i])expected[R.animals[k].key]=1;
      });
      assert.deepEqual(page.gathered,expected);
    }
    R.ids.forEach((k,i)=>assert.equal(s.rare[k].stock-start.rare[k].stock,Math.min(count,meals[i])));
    assert.deepEqual(s.warehouse,start.warehouse);
    const entries=clone(s.ledger.pages[0].gathered);
    assert.ok(R.sell(s,'rabbit'));assert.deepEqual(s.ledger.pages[0].gathered,entries);
    reload(s);
  }
});

test('保管区的粮和产物单独显示，取出才可用，转存和取出不重复记收获',()=>{
  const s=readyFarm();assert.ok(R.adopt(s,'rabbit'));
  s.bag.carrot=2;assert.ok(R.feed(s,'rabbit',1));F.advance(s,1440);
  assert.equal(Warehouse.move(s,'carrot','in',1),1);
  assert.equal(Warehouse.move(s,'fluff','in',1),1);
  let body='';
  const book=R.actions({show:(id,title,page)=>body=page,html:t=>t,btn:(id,t,cls,arg)=>t+'-'+arg,controls:(...a)=>a.join('')},()=>s);
  book.rare('land');assert.match(body,/保管区另有 1 份/);
  book.rareCare('rabbit');assert.match(body,/保管区另有胡萝卜 1 份/);assert.match(body,/去仓库取粮-bag/);
  assert.match(body,/保管区另有 1 份/);assert.doesNotMatch(body,/全卖/);
  assert.ok(!R.feed(s,'rabbit',1));assert.equal(R.sell(s,'rabbit'),0);
  assert.equal(Warehouse.move(s,'carrot','out',1),1);
  assert.equal(Warehouse.move(s,'fluff','out',1),1);
  book.rareCare('rabbit');assert.doesNotMatch(body,/保管区另有/);
  assert.ok(R.feed(s,'rabbit',1));assert.ok(R.sell(s,'rabbit'));
  assert.deepEqual(s.ledger.pages[0].gathered,{fluff:1});reload(s);
});

test('预留的菜和鱼不进食槽。多份日粮整批扣除，手写货单同步减少，旧档保留原预留',()=>{
  const old=readyFarm();old.bag.carrot=8;assert.ok(F.reserve(old,'carrot',5));
  old.v=5;for(const k of ['rare','tide','sailing','coast','hunting'])delete old[k];
  const s=F.validate(clone(old));assert.deepEqual(s.rare,R.create());
  assert.deepEqual(s.kept,old.kept);assert.deepEqual(s.bag,old.bag);assert.equal(s.coins,old.coins);
  assert.ok(R.adopt(s,'rabbit'));H.manual(s,true);assert.ok(H.set(s,'carrot',3));
  assert.ok(F.travel(s,'village',700,600));assert.equal(H.list(s).carrot,3);
  assert.ok(!R.feed(s,'rabbit',4));assert.ok(R.feed(s,'rabbit',2));assert.equal(H.list(s).carrot,1);
  assert.equal(s.kept.carrot,5);assert.equal(s.bag.carrot,6);reload(s);
  const all=family();
  for(const k of R.ids){
    const a=R.animals[k];all.bag[a.food]=3*a.qty+1;assert.ok(F.reserve(all,a.food,1));
    const before=clone(all);
    assert.ok(!R.feed(all,k,4));assert.deepEqual(all,before);
    assert.ok(R.feed(all,k,3));assert.equal(all.rare[k].food,3);
    assert.equal(all.bag[a.food],1);assert.equal(all.kept[a.food],1);
  }
  reload(all);
});

test('六种产物按整批入账，和普通赶集共用前五笔加成，余下照常卖',()=>{
  let s=family();s.bag.tomato=2;assert.ok(F.travel(s,'village',700,600));
  const balance=s.coins,ordinary=H.sell(s,'tomato',1);assert.ok(ordinary);
  let sum=ordinary,qualified=F.price(s,'tomato');
  const batches=[['rabbit','fluff',3,10],['puffin','seaGlass',3,13],['quail','speckle',7,14],
    ['otter','seaPearl',7,22],['peacock','plume',1,28],['seal','iceBloom',1,36]];
  for(const [k,key,n,price] of batches){
    const left=H.left(s),page=s.ledger.pages[0],sales=page.sales;
    const base=n*price,before=Math.ceil(qualified/10);
    if(left)qualified+=base;
    const paid=base+Math.ceil(qualified/10)-before;
    assert.equal(R.sell(s,k),paid);sum+=paid;assert.equal(R.sell(s,k),0);
    assert.equal(page.sold[key],n);assert.equal(page.sales,sales+paid);
    assert.equal(H.left(s),Math.max(0,left-1));assert.equal(s.rare[k].stock,0);
    assert.equal(s.rare[k].days,n);assert.equal(s.sold,sum);assert.equal(s.coins,balance+sum);
    s=reload(s);
  }
  assert.equal(H.trips(s),7);F.newDay(s);assert.equal(H.left(s),5);
});

test('非法投喂、未领养、余额不足和收入溢出均不扣钱、不吞库存、不用销售次数',()=>{
  const s=make(),first=clone(s);
  for(const k of [...R.ids,'constructor','unknown']){
    assert.ok(!R.feed(s,k,1,true));assert.ok(!R.adopt(s,k));assert.equal(R.sell(s,k),0);
  }
  assert.deepEqual(s,first);F.tend(s,0);R.adopt(s,'rabbit');s.bag.carrot=22;
  const before=clone(s);
  for(const n of [0,-1,.2,8,'1',NaN,Infinity])for(const buy of [true,false])assert.ok(!R.feed(s,'rabbit',n,buy));
  assert.ok(!R.feed(s,'rabbit',4,true));assert.deepEqual(s,before);
  assert.ok(R.feed(s,'rabbit',7));assert.ok(!R.feed(s,'rabbit',1,true));F.newDay(s);
  for(const key of ['coins','sold']){
    const over=clone(s);over[key]=99999991;
    const prior=clone(over);assert.equal(R.sell(over,'rabbit'),0);assert.deepEqual(over,prior);
  }
});

test('名字去掉控制符、尖括号和首尾空白，截断后仍可读档',()=>{
  for(const [input,want] of [[' <> ','雪球'],['  <小\n白>  ','小白'],['123456789 abc','123456789'],['一二三四五六七八九十叁','一二三四五六七八九十']]){
    const s=readyFarm();assert.ok(R.adopt(s,'rabbit',input));
    assert.equal(s.rare.rabbit.name,want);reload(s);
  }
});

test('新档缺伙伴、食槽越界、喂养天数或产物不实、无效名字都不能读入',()=>{
  const s=family();
  for(const edit of [a=>delete a.rare,a=>delete a.rare.rabbit,a=>a.rare.seal.since=a.day+1,
    a=>a.rare.rabbit.since=0,a=>a.rare.puffin.stock=4,a=>a.rare.seal.days=2,
    a=>a.rare.seal.days=-1,a=>a.rare.seal.food=1.2,a=>a.rare.seal.food=8,
    a=>a.rare.otter.name='',a=>a.rare.quail.name='<名字>',a=>a.rare.quail.name=22]){
    const broken=clone(s);edit(broken);assert.throws(()=>F.validate(broken));
  }
  const blank=make();blank.rare.rabbit.food=1;assert.throws(()=>F.validate(blank));
});

test('不能导入绕过领养条件或把后续伙伴领养时间提前的记录',()=>{
  for(const k of R.ids){
    const a=make();a.rare[k].since=1;a.rare[k].name='雪球';assert.throws(()=>F.validate(a));
  }
  const s=family();
  for(const [first,next] of [['rabbit','quail'],['quail','peacock'],['puffin','otter'],['otter','seal']]){
    const broken=clone(s);broken.rare[next].since=broken.rare[first].since;
    assert.throws(()=>F.validate(broken));
  }
});
