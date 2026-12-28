// 运行 node --test tests/pasture.test.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const name of ['farm','life','homestead','friends','pasture'])require('../'+name+'.js');
const {Farm:F,Pasture:P}=window;
const fresh=()=>F.create('girl','阿暖','六一');
const reload=s=>F.validate(JSON.parse(JSON.stringify(s)));
function home(id){
  const s=fresh();s.place='village';s.coins=100;
  assert.ok(P.buy(s,id));
  s.place=id==='cat'?'cottage':'meadow';
  return s;
}

test('牛羊在集市各接一只，猫免费。零钱不够、重复领养和跨地点操作都不扣钱',()=>{
  const s=fresh();
  assert.equal(P.buy(s,'cat'),false);
  s.place='village';
  for(const id of ['sheep','cow','rabbit','toString','__proto__'])assert.equal(P.buy(s,id),false);
  assert.equal(s.coins,20);
  s.coins=88;
  for(const id of ['sheep','cow','cat']){
    assert.ok(P.buy(s,id));assert.equal(P.buy(s,id),false);
    assert.equal(P.collect(s,id),0);assert.equal(P.treat(s,id),false);
    assert.equal(s.pasture[id],1);
  }
  assert.equal(P.pat(s),false);assert.equal(s.coins,0);
  assert.deepEqual(reload(s),s);
  const old=fresh();old.v=2;delete old.garden;delete old.pasture;
  assert.deepEqual(reload(old).pasture,P.create());
});

test('奶牛每日可挤两瓶。先喂后挤、先挤后喂都得三瓶，预留甜玉米不动',()=>{
  for(const feedFirst of [true,false]){
    let s=home('cow');s.bag.maize=2;
    F.reserve(s,'maize',2);assert.equal(P.treat(s,'cow'),false);
    F.reserve(s,'maize',1);
    if(feedFirst)assert.ok(P.treat(s,'cow'));
    s=reload(s);
    assert.equal(P.collect(s,'cow'),feedFirst?3:2);
    if(!feedFirst)assert.ok(P.treat(s,'cow'));
    assert.equal(P.collect(s,'cow'),0);
    assert.equal(s.bag.milk,3);assert.equal(s.kept.maize,1);assert.equal(s.bag.maize,1);
    s.bag.maize++;assert.equal(P.treat(s,'cow'),false);
    F.newDay(s);assert.equal(P.collect(s,'cow'),2);assert.equal(s.bag.milk,5);
    assert.deepEqual(reload(s),s);
  }
});

test('等三个清晨再剪毛。跨年后加餐仍算数，羊毛单独卖并按当天报价入账',()=>{
  let s=home('sheep');s.bag.carrot=3;F.reserve(s,'carrot',1);
  assert.ok(P.treat(s,'sheep'));assert.equal(P.treat(s,'sheep'),false);
  for(let i=0;i<3;i++){
    assert.equal(P.collect(s,'sheep'),0);assert.equal(P.treat(s,'sheep'),false);F.newDay(s);
  }
  assert.equal(s.day,4);assert.equal(P.collect(s,'sheep'),2);assert.equal(P.collect(s,'sheep'),0);
  assert.equal(P.treat(s,'sheep'),false);assert.equal(P.sell(s),0);
  F.newDay(s);
  assert.ok(P.treat(s,'sheep'));assert.equal(s.bag.carrot,1);assert.equal(s.kept.carrot,1);
  s.stamp=1000;
  F.away(s,1000+365*86400000);s=reload(s);
  assert.equal(P.collect(s,'sheep'),2);assert.equal(P.treat(s,'sheep'),false);
  F.advance(s,3*1440);assert.equal(P.treat(s,'sheep'),false);
  assert.equal(P.collect(s,'sheep'),1);
  s.place='village';F.sell(s,'all');assert.equal(s.pasture.wool,5);
  s=reload(s);
  const before=s.coins,value=P.quote(s)*5;
  assert.equal(P.sell(s),value);assert.equal(s.coins,before+value);assert.equal(s.sold,value);
  assert.equal(s.pasture.wool,0);assert.equal(P.sell(s),0);assert.deepEqual(reload(s),s);
  const prices=Array.from({length:12},(_,i)=>P.quote({day:i+1}));
  assert.ok(new Set(prices).size>2);assert.ok(prices.every((n,i)=>n>=6&&n<=13&&((i+1)%4!==0||n>=8)));
});

test('猫在小屋里，牛羊在草甸，各有三种姿势。反复挠下巴同一天只加一次心情',()=>{
  const s=home('cat');
  for(let i=0;i<4;i++)assert.ok(P.pat(s));
  assert.equal(s.mood,63);assert.deepEqual(s.dayJoy,['pasture-cat']);
  F.newDay(s);const before=s.mood;assert.ok(P.pat(s));assert.equal(s.mood,before+3);
  let ids,frames;
  P.sheet((name,names,rects)=>{assert.equal(name,'pasture');ids=names;frames=rects});
  assert.equal(new Set(ids).size,9);
  for(const [x,y,w,h] of frames)assert.ok(x>=0&&y>=0&&x+w<=1536&&y+h<=1024);
  const g={save(){},restore(){},translate(){},scale(){}};
  const shown=new Set();
  window.Produce={draw(g,id){assert.ok(ids.includes(id));shown.add(id)}};
  const animate=n=>{
    for(let t=0;t<=23;t++){
      const list=[];P.paint(s,list,g,t,()=>{});
      assert.equal(list.length,n);list.forEach(([,draw])=>draw());
    }
  };
  assert.equal(P.hit(s,1187,385),'cat');animate(1);
  s.place='meadow';assert.equal(P.hit(s,1187,385),'');assert.equal(P.hit(s,1120,682),'');
  s.place='village';P.buy(s,'cow');P.buy(s,'sheep');s.place='meadow';
  assert.equal(P.hit(s,1120,682),'cow');assert.equal(P.hit(s,1340,685),'sheep');
  assert.equal(P.hit(s,1120,601),'');assert.equal(P.hit(s,894,690),'');
  animate(2);assert.equal(shown.size,9);
});

test('牧场存档拒绝未来日、缺失字段、未领养的加餐、提前剪毛和异常数量',()=>{
  const s=fresh();s.day=9;
  for(const patch of [
    {cow:-1},{cow:10},{cow:1.1},{sheep:true},{cat:'1'},{wool:1},{milk:0,milked:1},
    {sheep:3,sheepTreat:2},{cow:8,cowTreat:7},{cow:5,milked:2},{sheep:5,sheared:7},
    {sheep:5,sheared:8,wool:3},{cowTreat:undefined}
  ])assert.throws(()=>reload({...s,pasture:{...s.pasture,...patch}}));
  assert.throws(()=>reload({...s,pasture:[]}));
  assert.throws(()=>reload({...s,pasture:null}));
  assert.deepEqual(reload({...s,pasture:{...s.pasture,extra:999}}).pasture,P.create());
});
