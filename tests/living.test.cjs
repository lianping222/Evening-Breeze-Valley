// 同一存档中的时钟、额度、开荒和转场。所有资源都按普通游戏接口持有。
const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','fishing','air','world','stargaze','lake',
  'ranch','wheat','terrace','workshop','haul','warehouse','rush','tiers','hopes','charter','visiting'])require('../'+file+'.js');
const F=Farm,fresh=()=>F.create('girl','星禾','六一');
const reload=s=>F.validate(JSON.parse(JSON.stringify(s)));
const visit=(s,k)=>F.travel(s,k,...Valley.arrival(s.place,k));

test('3 畦起步，院里和屋后可分开翻地，收菜数保留，保护留菜和已播种的地',()=>{
  let s=fresh();
  visit(s,'yard');assert.deepEqual(Valley.plotRange(s),[0,3]);
  assert.equal(F.plant(s,3,'tomato'),false);assert.equal(F.clearField(s),false);
  assert.equal(F.tend(s,0),'harvest');assert.ok(F.clearField(s));
  assert.equal(s.coins,20);assert.equal(s.harvests,1);
  assert.ok(F.plant(s,3,'maize'));assert.ok(!F.clearField(s));
  s.bag.wood=2;s.harvests=4;F.reserve(s,'wood',1);assert.ok(!F.canClear(s));
  F.reserve(s,'wood',0);assert.ok(F.clearField(s));s=reload(s);
  assert.deepEqual([s.yardPlots,s.bag.wood,s.coins,s.plots[3].id],[5,0,8,'maize']);
  visit(s,'meadow');assert.ok(F.clearField(s));assert.equal(s.cleared,1);
  assert.throws(()=>reload({...s,yardPlots:3}));
});

test('钟楼、麦坡、梯田、成品柜和羊毛共享前 5 笔加成，之后按原价卖，进镇不刷新',()=>{
  let s=fresh();s.bag.tomato=30;s.wheat.brought=5;s.wheat.grain=4;
  s.day=9;s.wheat.seed=1;s.wheat.plots[0]={start:400,tilled:400,plant:null,cuts:1};
  s.terrace.picked.sunflower=1;s.terrace.first.sunflower=2;s.terrace.stock.sunflower=3;
  s.pasture.sheep=1;s.pasture.sheared=4;s.pasture.wool=1;s.workshop.stock.jam=1;
  visit(s,'village');assert.equal(Haul.count(s),12);assert.equal(Haul.sell(s,'tomato',13),0);
  assert.equal(Haul.trips(s),0);assert.ok(Haul.sell(s,'all'));assert.equal(s.bag.tomato,18);
  visit(s,'terrace');assert.ok(Terrace.sell(s,'sunflower'));visit(s,'wheat');assert.ok(Wheat.sell(s));
  visit(s,'ranch');assert.ok(Workshop.sell(s,'jam'));visit(s,'village');assert.ok(Pasture.sell(s));
  s=reload(s);assert.equal(Haul.left(s),0);assert.ok(F.buy(s,'milk'));
  visit(s,'yard');visit(s,'village');assert.equal(Haul.sell(s,'all'),12*F.price(s,'tomato'));assert.equal(s.bag.tomato,6);
  visit(s,'wheat');assert.equal(Wheat.sell(s),Wheat.quote(s));visit(s,'terrace');
  assert.equal(Terrace.sell(s,'sunflower'),Terrace.quote(s,'sunflower'));
  assert.equal(Haul.trips(s),8);assert.equal(Haul.left(s),0);
  F.advance(s,1440-s.minute);assert.ok(Terrace.sell(s,'sunflower'));assert.equal(Haul.left(s),4);reload(s);
});

test('时间只按设备时差推进，停留菜单同样走。一次跨越一整年与逐日一致',()=>{
  const a=fresh(),b=fresh(),start=1890000000000;
  for(const s of [a,b]){F.away(s,start);s.rodDay.pool=5;s.haul.trip=5}
  for(let d=1;d<=30;d++)F.away(a,start+d*28800000);
  F.away(b,start+30*28800000);assert.deepEqual(a,b);
  assert.deepEqual([b.day,b.minute,b.haul.trip,b.rodDay.pool],[31,390,0,0]);
  const c=reload({...b,pace:2,flow:false});assert.equal(c.pace,.05);assert.ok(c.flow);
  F.away(c,b.stamp-10000);F.away(c,b.stamp+20000);assert.equal(c.minute,391);
});

test('旧档不缩地，不让就绪的作物退回幼苗，不重置工坊或额度，坏档被拒绝',()=>{
  const old=fresh();old.v=3;old.pace=1;old.plots[0].age=72;old.plots[2].age=21;
  old.plots[5]={id:'strawberry',age:135,watered:true};old.cleared=4;old.coins=218;
  for(const k of ['yardPlots','stars','lake','hopes','tiers','rush','wheat','terrace','ranch','warehouse','haul','workshop','rodDay','charter'])delete old[k];
  const s=reload(old);assert.equal(s.yardPlots,6);assert.equal(s.cleared,4);assert.ok(F.ripe(s.plots[5]));
  assert.ok(F.ripe(s.plots[0]));assert.equal(s.plots[2].age,60);assert.equal(s.coins,218);
  for(const patch of [{yardPlots:7},{warehouse:null},{rodDay:{dock:6,pool:0,bridge:0}},{haul:{...s.haul,trip:6}},{tiers:null},{stars:null},{charter:[10]}]){
    assert.throws(()=>reload({...s,...patch}));
  }
  assert.deepEqual(reload(s),s);
});

test('旅行卡只携带公开的六个字段，恶意标记及损坏、超长、未知路线均不读入',()=>{
  const a=['桃子','girl','path','wheat','来看看麦浪。','一起走过六个地方'];
  const bits=Visiting.pack(a);assert.deepEqual(Object.values(Visiting.unpack(bits)),a);
  assert.deepEqual(Object.values(Visiting.unpack('https://localhost/#trip='+encodeURIComponent(bits))),a);
  for(const [i,v] of [[0,'<b>'],[2,'__proto__'],[3,'constructor'],[4,'晚风'.repeat(28)],[6,'多余字段']]){
    const b=a.slice();b[i]=v;assert.throws(()=>Visiting.unpack(Visiting.pack(b)));
  }
  for(const bad of ['晚风谷·x','x'.repeat(1200),'%FF'])assert.throws(()=>Visiting.unpack(bad));
});

test('极端余额或满筐不能卖坏存档，不能丢掉买价、田里的菜或窝里的鸡蛋',()=>{
  const s=fresh();s.coins=99999999;s.bag.egg=100000000;s.bag.tomato=99999999;s.bag.milk=100000000;
  const before=structuredClone(s);
  assert.equal(F.sell(s,'all'),0);assert.equal(F.collect(s),0);
  assert.equal(F.tend(s,0),'full');assert.equal(F.buy(s,'milk'),false);
  assert.deepEqual(s,before);assert.deepEqual(reload(s),s);
});
