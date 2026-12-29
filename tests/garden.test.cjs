// 运行 node --test tests/garden.test.cjs。载入和网页相同的规则、存档校验与寻路代码。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['farm','life','homestead','friends','pasture','garden','fishing','air','world'])require('../'+name+'.js');
const {Farm:F,Life:L,Hearth:H,Friends:R,Pasture:P,Garden:G,Angling:A,Valley:W}=window;
const make=()=>F.create('boy','山禾','六一');
const visit=(s,to)=>assert.ok(F.travel(s,to,...W.arrival(s.place,to)));
const save=s=>F.validate(JSON.parse(JSON.stringify(s)));
function reload(s){
  const next=save(s);
  assert.deepEqual(next,s);
  return next;
}

test('只散步也能等到一树花开。按种树日算满 30 天，存档重开和重复点击都不跳过纪念日',()=>{
  let s=make();
  assert.equal(G.year,30);assert.equal(G.age(s),-1);assert.equal(G.tree(s),'sign');
  assert.ok(!G.plant(s,'',''));assert.ok(!L.openLetter(s,'oldgate'));
  visit(s,'wood');assert.equal(L.openLetter(s,'oldgate'),'apple');
  assert.ok(!L.openLetter(s,'oldgate'));assert.equal(s.bag.apple,1);
  G.rest(s);assert.ok(G.read(s,'seat'));assert.ok(!G.read(s,'seat'));
  visit(s,'garden');
  assert.ok(G.plant(s,'  <小满>  ','  还记得种树这天吗？ '));
  assert.ok(!G.plant(s,'另一个名字','改写信件'));
  assert.equal(s.garden.name,'小满');assert.equal(s.garden.letter,'还记得种树这天吗？');
  for(let t=0;t<=30;t++){
    assert.equal(G.age(s),t);
    G.rest(s);G.rest(s);assert.equal(s.garden.quiet,t+1);
    if(t<3){assert.equal(G.tree(s),'sapling');assert.ok(!G.tie(s,'sky'))}
    if(t===3||t===13)assert.ok(!G.read(s,'seat'));
    if(t===4||t===14)assert.ok(G.read(s,'seat'));
    if(t===3){assert.ok(!G.tie(s,'yellow'));assert.ok(G.tie(s,'sky'))}
    if(t>=3&&t<8)assert.equal(G.tree(s),'youngTree');
    if(t<8)assert.ok(!G.flower(s,false));
    if(t===8){
      assert.ok(G.flower(s,false));assert.equal(G.tree(s),'blossom');assert.ok(!G.party(s));
      const mood=s.mood;G.flower(s,false);assert.equal(s.mood,mood);
    }
    if(t===9)assert.equal(G.tree(s),'redTree');
    if(t<15)assert.ok(!G.apple(s,true));
    if(t===15){
      assert.equal(G.tree(s),'snowTree');
      assert.ok(G.apple(s,true));assert.ok(!G.apple(s,false));assert.equal(s.bag.apple,2);
      assert.equal(s.bonds.vera,1);
    }
    if(t===16){assert.ok(G.apple(s,false));assert.equal(s.bag.apple,4)}
    if(t===22)assert.equal(G.tree(s),'blossom');
    if(t<30)assert.ok(!G.open(s));
    else{
      assert.equal(G.tree(s),'greenTree');
      assert.ok(G.open(s));assert.ok(!G.open(s));
    }
    s=reload(s);
    if(t<30)F.newDay(s);
  }
  const g=s.garden;
  assert.deepEqual([g.planted,g.first,g.fruit,g.opened],[1,9,16,31]);
  assert.equal(g.letter,'还记得种树这天吗？');assert.equal(g.ribbon,'sky');
  assert.equal(s.harvests+s.sold+s.casts+s.meals,0);
  assert.equal(s.coins,20);assert.ok(!R.lit(s));
  for(const mark of ['oldTree','treeBow','firstBlossom','gardenFruit','treeLetter']){
    assert.equal(s.album.filter(k=>k===mark).length,1);
  }
  assert.ok(!G.read(s,'seat'));assert.equal(s.garden.badge,'seat');reload(s);
});

test('旧日历下 48 天的果树和八张写生原样保留。旧信不再重发，也不会覆盖旧画',()=>{
  const old=make();visit(old,'garden');G.plant(old,'老园子','慢慢看。');
  old.v=3;old.day=49;
  Object.assign(old.garden,{first:13,bloom:13,fruit:25,lastApple:25,opened:49,
    hare:[1,13,25,37],deer:[2,14,26,38],ribbon:'sky'});
  old.keepsakes=[1,13,25,37];
  const migrated=save(old);assert.deepEqual(migrated.garden,old.garden);
  assert.deepEqual(migrated.keepsakes,old.keepsakes);assert.ok(!G.open(migrated));
  for(let i=0;i<F.yearLength;i++){
    migrated.minute=540;assert.ok(!G.sketch(migrated,'hare'));
    migrated.minute=1070;assert.ok(!G.sketch(migrated,'deer'));F.newDay(migrated);
  }
  reload(migrated);assert.deepEqual(migrated.garden.hare,old.garden.hare);
});

test('中途才种树。离开很久回来，花、苹果和给自己的信都能补看，不自动代拆',()=>{
  const s=make(),now=Date.UTC(2026,11,28),day=8*3600000;
  F.advance(s,63*1440);visit(s,'garden');assert.ok(G.plant(s,'',''));
  const {name,letter}=s.garden;
  assert.ok(name&&letter);F.away(s,now);
  F.away(s,now+day);assert.equal(G.age(s),1);
  F.away(s,now+day*29);assert.equal(G.age(s),29);assert.ok(!G.open(s));
  F.away(s,now+day*900);assert.equal(G.age(s),29+365);
  const home=reload(s);
  assert.equal(home.garden.first+home.garden.fruit+home.garden.opened,0);
  assert.equal(home.bag.apple,0);assert.ok(!G.apple(home,true));
  assert.ok(G.open(home));assert.equal(home.garden.letter,letter);
  assert.ok(G.flower(home,false));assert.ok(G.apple(home,false));assert.equal(home.bag.apple,2);
  const back=reload(home);assert.ok(!G.open(back));assert.ok(!G.apple(back,true));
});

test('从新小院过一年，靠实际播种、放流、共餐、卖菜、歇脚和写生收到六条路的十八封信',()=>{
  let s=make(),seed=611;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  function fish(){
    const c=new A.Cast(s,'dock','corn',770,450,random);
    c.update(.84+c.wait);
    if(c.catch)assert.ok(c.strike());
    for(let i=0;i<450&&c.phase==='fight';i++){
      if(c.stress>.62)c.held=false;
      if(c.stress<.29)c.held=true;
      c.update(.1);
    }
    assert.ok(c.finish(s));if(c.catch&&!c.catch.odd)assert.ok(c.release(s));
  }
  for(let day=1;day<=30;day++){
    visit(s,'yard');F.collect(s);
    if(R.visitor(s))assert.ok(R.gift(s,R.visitor(s)));
    for(const [i,p] of s.plots.entries())if(F.ripe(p))assert.equal(F.tend(s,i),'harvest');
    if(day<=15){
      visit(s,'village');R.speak(s,'vera');
      if(day===1)assert.ok(R.trade(s,'vera'));
      assert.ok(R.invite(s,'vera'));
      visit(s,'cottage');assert.ok(L.cook(s,'scrambled'));assert.ok(R.dinner(s,'scrambled'));
    }
    visit(s,'wood');for(const a of L.finds(s))if(a.id==='wood')L.gather(s,a.key);
    visit(s,'village');F.reserve(s,'wood',s.bag.wood);F.sell(s,'all');F.reserve(s,'wood',0);
    const missing=s.plots.slice(0,6).filter(p=>!p).length-s.seeds.tomato;
    if(missing>0)assert.ok(F.buy(s,'tomato',missing));
    visit(s,'yard');F.clearField(s);for(let i=0;i<s.yardPlots;i++)if(!s.plots[i])assert.ok(F.plant(s,i,'tomato'));
    visit(s,'brook');if(s.released<40){fish();fish()}
    visit(s,'wood');G.rest(s);
    visit(s,'garden');if(day===1)assert.ok(G.plant(s,'山禾的花园','明年见。'));
    if(F.dayOfSeason(day)===1){
      assert.ok(G.sketch(s,'hare'));F.advance(s,975-s.minute);assert.ok(G.sketch(s,'deer'));
    }
    for(const id of G.ids){
      if(G.ready(s,id))assert.ok(G.read(s,id));
      assert.equal(s.garden.layout.filter(k=>k===id).length,Number(!!s.garden.pages[id]));
    }
    s=reload(s);F.newDay(s);
  }
  assert.equal(s.day,31);assert.ok(G.open(s));
  assert.ok(s.harvests>=120&&s.sold>=1600&&s.released>=40);
  assert.equal(s.fishCount,s.released);assert.ok(Object.values(s.fishBest).includes(0));
  assert.equal(s.shared.vera,15);assert.deepEqual(s.recipes,['scrambled']);
  assert.equal(s.buildings.length,0);assert.equal(s.pet,0);
  assert.deepEqual(s.garden.hare,[1,8,16,23]);assert.deepEqual(s.garden.deer,s.garden.hare);
  assert.equal(G.ids.length,6);
  for(const id of G.ids){
    assert.equal(s.garden.pages[id],3,id);assert.ok(!G.ready(s,id));assert.ok(!G.read(s,id));
  }
  assert.deepEqual([...s.garden.layout].sort(),[...G.ids].sort());reload(s);
});

// 一份有四季画片、全鱼册、全食谱和八件家当的旧档。没有草图、放流和共餐记录。
function veteran(){
  const old=make();old.v=2;delete old.garden;delete old.pasture;
  old.plots[4]={id:'cabbage',age:18,watered:false};old.plots[0].age=72;old.plots[2].age=22;
  Object.assign(old,{day:49,pet:1,keepsakes:[1,13,25,37],harvests:120,casts:10,fishCount:10,
    buildings:H.ids.slice(),meals:12,recipes:L.dishIds.slice(),flags:['timber','bridgeLights']});
  for(const k of F.fish)old.fishBest[k]=A.species[k][0];
  const before=JSON.stringify(old),s=F.validate(old);
  assert.equal(JSON.stringify(old),before);
  assert.deepEqual(s.garden,G.create());assert.deepEqual(s.pasture,P.create());
  visit(s,'garden');
  for(const id of G.ids)if(id!=='easel'){
    for(let i=1;i<=3;i++){assert.ok(G.read(s,id),id);assert.equal(s.garden.pages[id],i)}
    assert.ok(!G.read(s,id));
  }
  assert.ok(!G.read(s,'easel'));assert.ok(G.sketch(s,'hare'));assert.ok(G.read(s,'easel'));
  return reload(s);
}

test('旧进度算数。礼物互换、收起、放到已有位置，重新读档还能把两件都摆回来',()=>{
  let s=veteran();
  const original=s.garden.layout.slice(),[left,right]=original;
  assert.equal(original.length,6);assert.equal(new Set(original).size,6);
  assert.ok(G.arrange(s,left,1));assert.deepEqual(s.garden.layout.slice(0,2),[right,left]);
  assert.ok(G.arrange(s,left,-1));assert.ok(!G.arrange(s,left,-1));
  s=reload(s);assert.ok(G.arrange(s,left,0));assert.ok(!s.garden.layout.includes(right));
  s=reload(s);assert.ok(G.arrange(s,right,1));assert.deepEqual(s.garden.layout,original);
  for(const i of [-2,0,.5,6,NaN])assert.ok(!G.arrange(s,left,i));
  assert.ok(!G.arrange(s,'__proto__',0));
  visit(s,'wood');assert.ok(!G.arrange(s,left,2));assert.deepEqual(s.garden.layout,original);
  assert.ok(!G.collect(s,'border'));assert.ok(!G.collect(s,'springPool'));reload(s);
});

test('花束、菜籽、薄荷、茶桌蜂蜜每天各一次，收起再摆和重复开席不重发',()=>{
  const s=veteran();
  for(let i=0;i<4;i++){
    const k=F.crops[F.season(s.day)],before=s.seeds[k];
    assert.ok(G.collect(s,'border'));assert.equal(s.seeds[k],before+1);
    const at=s.garden.layout.indexOf('border');
    assert.ok(G.arrange(s,'border',-1));assert.ok(G.arrange(s,'border',at));
    assert.ok(!G.collect(s,'border'));assert.equal(s.bag.daisies,i+1);
    assert.deepEqual(G.collect(s,'springPool'),{fresh:true,n:i?0:2});
    assert.deepEqual(G.collect(s,'springPool'),{fresh:false,n:0});
    assert.equal(s.bag.mint,i+1);
    assert.ok(G.gather(s,true));assert.ok(G.gather(s,false));assert.ok(G.gather(s,true));
    assert.equal(s.bag.honey,i+1);reload(s);
    visit(s,'wood');assert.ok(!G.party(s));visit(s,'garden');
    assert.ok(G.gather(s,true));assert.equal(s.bag.honey,i+1);
    F.advance(s,F.seasonLength(s.day)*1440);assert.ok(!G.party(s));
  }
  reload(s);
});

test('访客时段精确到分钟，聚会时让出草坪。同一季各画一次，来年不会覆盖',()=>{
  const s=make();assert.deepEqual(G.visitors(s),[]);assert.ok(!G.sketch(s,'hare'));
  visit(s,'garden');G.plant(s,'','');
  for(const [m,list] of [[299,[]],[300,['hare']],[974,['hare']],[975,['deer']],[1229,['deer']],[1230,[]]]){
    s.minute=m;assert.deepEqual(G.visitors(s),list);
    if(m===300){
      assert.ok(!G.sketch(s,'deer'));assert.ok(G.sketch(s,'hare'));assert.ok(!G.sketch(s,'hare'));
      assert.ok(G.read(s,'easel'));assert.ok(!G.read(s,'easel'));
    }
    if(m===975)assert.ok(G.sketch(s,'deer'));
  }
  assert.ok(G.read(s,'easel'));assert.ok(!G.read(s,'easel'));assert.deepEqual(G.visitors(s),[]);
  F.advance(s,7*1440);F.newDay(s);assert.deepEqual(G.visitors(s),['hare','deer']);
  assert.ok(G.flower(s,true));assert.deepEqual(G.visitors(s),[]);assert.ok(!G.sketch(s,'hare'));
  assert.ok(G.gather(s,false));assert.ok(G.sketch(s,'deer'));
  F.advance(s,30*1440);assert.ok(!G.sketch(s,'deer'));assert.deepEqual(s.garden.deer,[1,9,0,0]);
  reload(s);
});

test('聚会、邀饭、回礼、约钓与溪桥灯会不会把同一个朋友放在两个地方',()=>{
  const s=veteran();
  const together=place=>{
    assert.deepEqual(F.places.flatMap(p=>R.schedule({...s,place:p})).map(p=>p.id).sort(),[...F.friends].sort());
    for(const id of F.friends)assert.equal(R.where(s,id),place);
  };
  // 第 58 天薇拉想用面粉换鸡蛋，正好用院里捡来的那一枚。
  G.plant(s,'','');F.advance(s,9*1440);assert.equal(L.offer(s,'vera')[0],'egg');
  assert.ok(G.gather(s,true));together('garden');
  R.speak(s,'angler');assert.ok(R.arrange(s));
  R.speak(s,'vera');visit(s,'yard');F.collect(s);visit(s,'village');
  assert.ok(R.trade(s,'vera'));visit(s,'garden');assert.ok(G.gather(s,true));
  assert.ok(R.invite(s,'vera'));assert.ok(!G.party(s));assert.ok(!G.gather(s,true));assert.ok(!G.flower(s,true));
  assert.equal(R.where(s,'vera'),'cottage');
  F.newDay(s);assert.ok(R.together(s));assert.equal(R.visitor(s),'vera');
  assert.ok(!G.gather(s,true));visit(s,'yard');assert.ok(R.gift(s,'vera'));
  visit(s,'garden');assert.ok(!G.gather(s,true));assert.ok(!G.flower(s,true));assert.equal(R.where(s,'angler'),'brook');
  F.advance(s,720-s.minute);assert.ok(G.gather(s,true));together('garden');
  visit(s,'brook');assert.ok(!G.party(s));assert.ok(!R.lightBridge(s));
  F.advance(s,1185-s.minute);assert.ok(R.lightBridge(s));
  visit(s,'garden');assert.ok(!G.gather(s,true));assert.ok(!G.flower(s,true));together('brook');
  assert.equal(s.garden.first,0);assert.ok(G.flower(s,false));together('brook');
  F.newDay(s);assert.ok(G.flower(s,true));together('garden');reload(s);
});

test('坏档不进入花园，拒绝越期纪念日、伪造荣誉、错季画片与无主或重复的摆件',()=>{
  const s=make();visit(s,'garden');G.plant(s,'小满','明天见');
  F.advance(s,30*1440);G.flower(s,false);G.apple(s,true);G.open(s);G.rest(s);G.read(s,'seat');
  const g=reload(s).garden;
  for(const patch of [
    {name:'<小满>'},{name:'小'.repeat(11)},{letter:'  '},{letter:'好'.repeat(61)},
    {planted:0},{planted:1.5},{first:8},{bloom:0},{fruit:15},{lastApple:32},{opened:30},
    {host:32},{ribbon:'blue'},{quiet:32},{lastRest:0},{badge:'seat'},
    {pages:null},{pages:{...g.pages,seat:4}},{pages:{...g.pages,border:-1}},
    {layout:[]},{layout:['seat','seat','','','','']},{layout:['lamp','','','','','']},
    {layout:['border','','','','','']},{deer:[1,8,16]},{hare:[1,8,24,23]},{hare:[97,0,0,0]}
  ])assert.throws(()=>save({...s,garden:{...g,...patch}}),JSON.stringify(patch));
  const next=save({...s,garden:{...g,extra:'去掉',pages:{...g.pages,extra:2}}});
  assert.deepEqual(next.garden,g);
});

test('天亮前喝茶，朋友不在院门和河边同时出现。散席后约钓和回礼仍在',()=>{
  const s=veteran();
  s.visits.vera=s.day;s.outing=s.day;s.minute=250;
  assert.ok(G.gather(s,true));F.advance(s,160);
  assert.ok(!R.visitor(s));assert.ok(!R.together(s));
  assert.equal(R.where(s,'vera'),'garden');assert.equal(R.where(s,'angler'),'garden');
  for(const extra of [{place:'village'},{guest:'otto'},{festivalDay:s.day}])assert.throws(()=>save({...s,...extra}));
  const changed=save(s);changed.garden.pages.easel=3;assert.throws(()=>save(changed));
  visit(s,'yard');assert.equal(R.visitor(s),'vera');assert.ok(R.together(s));reload(s);
});

test('满园摆件轮换六次，木门、苹果树、每个摆件和四位朋友都能绕过去',()=>{
  const s=veteran();G.plant(s,'','');F.advance(s,8*1440);assert.ok(G.flower(s,true));
  const order=s.garden.layout.slice();
  for(let i=0;i<order.length;i++){
    for(const [j,id] of order.entries())if(s.garden.layout[j]!==id)assert.ok(G.arrange(s,id,j));
    const signs=W.signs(s),obstacles=W.obstacles(s);
    assert.equal(signs.filter(p=>p.kind==='gardenItem').length,6);
    const points=[W.arrival('wood','garden'),W.places.garden.start,...signs.map(p=>[p.fx,p.fy]),...R.schedule(s).map(p=>[p.x,p.y])];
    for(const from of points)for(const to of points){
      let previous=from;
      for(const next of W.route(s,from,to)){
        assert.ok(!obstacles.some(o=>W.crosses(previous,next,o)),JSON.stringify([order,previous,next]));
        previous=next;
      }
      assert.deepEqual(previous,to);
    }
    order.push(order.shift());
  }
  reload(s);
});
