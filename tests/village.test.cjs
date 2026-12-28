// 运行 node --test tests/*.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
global.window={};
global.Air={clamp:(x,min,max)=>Math.min(max,Math.max(min,x))};
for(const name of ['farm','life','homestead','friends','world'])require('../'+name+'.js');
const {Farm:F,Life:L,Hearth:H,Friends:R,Valley:W}=window;
global.Life=L;
const make=()=>F.create('girl','暖暖','六一');
const migrate=s=>F.validate(JSON.parse(JSON.stringify(s)));

test('收到的 1.0 存档保留作物、金币、装饰和宠物，原对象不改动',()=>{
  const original={v:1,role:'boy',name:'阿禾',dog:'星星',day:22,minute:988.25,weather:'rain',coins:749,
    seeds:{tomato:3,carrot:2,cabbage:1,strawberry:0},bag:{tomato:4,carrot:5,cabbage:6,strawberry:2,egg:33},
    plots:[{id:'tomato',age:72,watered:false},{id:'strawberry',age:31,watered:true},null,null,null,null],
    eggs:9,hens:4,fed:true,pet:13,seen:1,harvests:102,sold:250,decor:3,x:744,y:620};
  const before=JSON.stringify(original),s=F.validate(original);
  assert.equal(before,JSON.stringify(original));assert.equal(s.v,3);assert.equal(s.place,'yard');
  for(const k of ['name','dog','coins','fed','eggs','pet','role','sold','day','minute','weather','decor','x','y'])assert.equal(s[k],original[k]);
  assert.deepEqual(s.plots.slice(0,6),original.plots);assert.equal(s.plots.length,10);
  for(const k of Object.keys(original.bag))assert.equal(s.bag[k],original.bag[k]);
  assert.deepEqual(migrate(s),s);
});

test('1.1 档迁入花园，旧日记、预留、食槽、朋友和四季画片都在，第七处地点可以重读',()=>{
  const old=make();old.v=2;delete old.garden;delete old.pasture;
  Object.assign(old,{day:53,place:'wood',visited:['cottage','yard','brook','village','meadow','wood'],
    keepsakes:[7,15,30,42],buildings:['well'],guest:'vera',flags:['timber','bridgeLights'],album:['lanternNight']});
  old.bag.carrot=9;old.kept.carrot=4;old.bonds.vera=8;old.shared.vera=2;
  old.granary.hen=['maize','grain'];F.note(old,'沿着林间小路，捡了一捧野菇。');
  const before=JSON.stringify(old),s=F.validate(old);
  assert.equal(JSON.stringify(old),before);assert.equal(s.v,3);
  assert.ok(s.garden&&s.pasture);
  for(const k of Object.keys(old))if(k!=='v')assert.deepEqual(s[k],old[k],k);
  assert.ok(F.travel(s,'garden',...W.places.garden.start));
  F.note(s,'进了花园。');
  assert.equal(s.visited.length,7);assert.deepEqual(migrate(s),s);
  assert.throws(()=>migrate({...s,garden:undefined}));
});

test('破损存档与无效的餐桌、日期、预留数、鱼册条目会被拒绝',()=>{
  const s=make();
  for(const patch of [
    {guest:'nobody'},{kept:{...s.kept,egg:1}},{chatted:['nobody']},{buildings:['future']},
    {menu:['carp']},{delights:['__proto__']},{favoriteDish:'nonDish'},{menu:Array(9).fill('pie')},
    {pig:4},{visits:{...s.visits,angler:30}},{fishCount:31},{casts:1,escapes:2},
    {keepsakes:[0,2,0,0]},{keepsakes:[1,13]},{visited:['yard','yard']},{bonds:{...s.bonds,otto:-1}},
    {fishingBook:[{id:'carp',cm:13,g:40,day:1,spot:'dock',kept:true}]}
  ])assert.throws(()=>migrate({...s,...patch}),JSON.stringify(patch));
  const older={...s,v:2};delete older.garden;delete older.pasture;delete older.keepsakes;assert.deepEqual(migrate(older),s);
  const values=migrate({...s,extra:'不会进入存档',bag:{...s.bag,unknown:1},dog:'<名字>'});
  assert.ok(!Object.hasOwn(values,'extra'));assert.ok(!Object.hasOwn(values.bag,'unknown'));assert.equal(values.dog,'名字');
});

test('每位朋友只在一地，错过来访不用补偿，同桌与回礼均只结算一次',()=>{
  const s=make();
  for(const id of F.friends){
    const [want,gift]=L.offer(s,id);
    s.bag[want]++;s.place=R.where(s,id)||'village';
    R.speak(s,id);R.speak(s,id);assert.equal(s.bonds[id],1);
    const before=s.bag[gift];assert.ok(R.trade(s,id));assert.equal(s.bag[gift],before+1);
    assert.equal(R.trade(s,id),false);assert.equal(s.visits[id],2);
  }
  const unique=()=>{
    const list=F.places.flatMap(place=>R.schedule({...s,place})).map(p=>p.id);
    assert.equal(new Set(list).size,list.length);
  };
  assert.ok(R.arrange(s));assert.ok(!R.arrange(s));F.newDay(s);s.place='yard';unique();
  for(const id of ['vera','otto','neighbor']){
    assert.equal(R.visitor(s),id);assert.ok(R.gift(s,id));assert.ok(!R.gift(s,id));
  }
  assert.ok(!R.visitor(s));assert.equal(R.where(s,'angler'),'brook');
  F.newDay(s);F.newDay(s);
  assert.equal(R.visitor(s),'angler');assert.ok(R.gift(s,'angler'));
  assert.ok(R.invite(s,'angler'));assert.equal(R.where(s,'angler'),'cottage');
  assert.ok(!R.invite(s,'vera'));assert.ok(!R.dinner(s,'pie'));
  s.place='cottage';assert.ok(R.dinner(s,'pie'));assert.ok(!R.dinner(s,'pie'));assert.equal(s.shared.angler,1);
  for(const sky of ['sun','rain'])for(let i=0;i<1440;i+=10){s.weather=sky;s.minute=i;unique()}
  assert.deepEqual(migrate(s),s);
});

test('点灯需要齐备材料、苹果派和晚霞鱼的记录，重逢不重复奖励',()=>{
  const s=make();s.bag.wood=5;s.place='village';
  F.reserve(s,'wood',1);assert.ok(!R.timber(s));F.reserve(s,'wood',0);
  assert.ok(R.timber(s));assert.ok(!R.timber(s));s.place='brook';
  assert.ok(!R.lightBridge(s));s.fishBest.sunfish=26;assert.ok(!R.lightBridge(s));
  s.bag.apple=2;s.bag.flour=1;L.cook(s,'pie');assert.ok(R.ready(s));
  assert.ok(R.lightBridge(s));assert.equal(s.minute,1185);
  assert.ok(R.festival(s));assert.equal(R.schedule(s).length,4);
  assert.equal(s.mood,100);assert.ok(!R.lightBridge(s));
  F.newDay(s);assert.ok(!R.festival(s));assert.ok(R.lit(s));
  assert.ok(R.lightBridge(s));assert.equal(s.bonds.otto,2);
  assert.deepEqual(migrate(s),s);
});

test('四季画片只在对应的季节和地点留下，日期会跨年',()=>{
  const s=make();
  for(const m of H.seasons){
    assert.equal(H.remember(s,m.key),false);
    s.place=m.place;s.weather='sun';s.minute=1130;
    assert.ok(H.remember(s,m.key));assert.ok(!H.remember(s,m.key));
    assert.ok(H.unread(s,F.season(s.day)));assert.deepEqual(migrate(s),s);
    F.advance(s,12*1440);s.place='cottage';
  }
  assert.deepEqual(s.keepsakes,[1,13,25,37]);
  assert.equal(s.day,49);
  assert.deepEqual(migrate(s),s);
});

test('往返每个入口、摊位、采集点和田垄都能走到，不从建筑或菜地中间穿过',()=>{
  const s=make();
  for(const place of F.places)for(let count=0;count<5;count++){
    s.place=place;s.cleared=count;s.sty=count>=2;s.buildings=count%2||count===4?H.ids.slice():[];
    const obst=W.obstacles(s);
    const all=[W.places[place].start,...F.places.map(from=>W.arrival(from,place)),
      ...W.signs(s).map(p=>[p.fx,p.fy]),...L.finds(s).map(p=>[p.x,p.y]),...R.schedule(s).map(p=>[p.x,p.y])];
    const [lo,hi]=W.plotRange(s);
    for(const [x,y] of W.plots.slice(lo,hi))all.push([x-48,y+79],[x+48,y+79]);
    for(const a of all)for(const b of all){
      let previous=W.ground(s,...a);
      const dest=W.ground(s,...b),path=W.route(s,previous,b);
      assert.deepEqual(path.at(-1),dest,JSON.stringify([place,count,a,b,path]));
      for(const next of path){
        assert.ok(!obst.some(o=>W.crosses(previous,next,o)),JSON.stringify([place,count,previous,next]));
        previous=next;
      }
    }
  }
});

test('鸡舍随天色作息，雨雪和冬季早些回窝。母鸡和雏鸡不叠在一起，夜里也能捡蛋',()=>{
  const s=make();s.minute=1115;
  assert.equal(F.roosting(s),false);
  s.day=25;assert.equal(F.roosting(s),true);
  s.minute=1080;assert.equal(F.roosting(s),false);
  s.weather='rain';assert.equal(F.roosting(s),true);
  assert.ok(F.feed(s));assert.equal(F.collect(s),5);
  for(let n=1;n<=5;n++){
    s.hens=n;s.chicks=Array(5-n).fill(1);s.minute=390;s.fed=false;
    const f=new W.Flock(s);
    const visible=()=>f.birds.filter(b=>b.alpha>.1);
    const size=b=>b.size||51+(b.y-460)*.068;
    assert.equal(visible().length,5);
    for(let i=0;i<1600;i++){
      if(i===70)s.fed=true;
      if(i===430)s.minute=1245;
      if(i===1100)s.minute=360;
      f.update(s,1/30);
      if(i===96)assert.ok(f.feast>0&&f.birds.every(b=>b.mode==='work'));
      if(i===451)assert.ok(f.birds.some(b=>b.at>0&&b.at<b.len));
      if(i===1099)assert.equal(visible().length,0);
      const out=visible();
      for(const a of out){
        if(a.alpha>.25)assert.ok(f.hit(a.x,a.y-size(a)*.46));
        for(const b of out)if(a!==b){
          assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>(size(a)+size(b))*.49,'两只鸡挤在一起');
        }
      }
    }
    assert.equal(visible().length,5);
    s.minute=1200;assert.ok(new W.Flock(s).birds.every(b=>!b.alpha));
    F.newDay(s);f.update(s,1/30);
    assert.equal(f.birds.filter(b=>b.small).length,0);
    assert.equal(f.birds.length,5);
  }
});
