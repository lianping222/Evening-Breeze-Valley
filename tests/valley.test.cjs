const test=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const name of ['farm','fishing','life','homestead'])require('../'+name+'.js');
const {Farm:F,Angling:A,Life:L,Hearth:H}=window;
const make=()=>F.create('boy','稻穗','六一');
const generator=n=>()=>((n=n*16807%2147483647)/2147483647);

test('本地鱼讯、点灯和晚会时段按八小时重复，跨午夜仍显示当前这一场',()=>{
  const s=make(),now=new Date(2026,6,3,20,0).getTime();
  assert.equal(F.localWindow(s,'dusk',now),'今天 23:20 至 明天 00:35');
  assert.equal(F.localWindow(s,'dusk',now,2),'明天 15:20 至 16:35');
  assert.equal(F.localWindow(s,'bridge',now),'明天 00:25 至 03:30');
  assert.equal(F.localWindow(s,'lake',now),'明天 00:40 至 03:30');
  F.advance(s,600);
  assert.ok(F.dusk(s));assert.equal(F.localWindow(s,'dusk',now+600*F.minuteMs),'现在 至 明天 00:35');
  assert.equal(F.localWindow(s,'dusk',now+600*F.minuteMs,1),'明天 07:20 至 08:35');
  F.advance(s,224);
  assert.equal(F.localWindow(s,'dusk',now+824*F.minuteMs),'现在，剩下不到 1 分钟');
  F.advance(s,1);
  assert.ok(!F.dusk(s));assert.equal(F.localWindow(s,'dusk',now+825*F.minuteMs),'今天 07:20 至 08:35');
  F.advance(s,225);
  assert.equal(F.localWindow(s,'bridge',now+1050*F.minuteMs,1),'今天 08:25 至 11:30');
  for(const id of ['bridge','lake']){
    assert.ok(F.inHours(s,id));assert.equal(F.localWindow(s,id,now+1050*F.minuteMs),'现在 至 03:30');
    assert.ok(!F.inHours({minute:300},id));
  }
});

test('时钟会越过午夜，在线与离线现实八小时一天，回拨不重复补算',()=>{
  const s=make(),now=Date.UTC(2026,4,20);
  assert.equal(F.away(s,now).elapsed,0);
  s.minute=1438;F.plant(s,1,'carrot');
  F.tick(s,20);assert.equal(F.clock(s),'23:59');
  assert.equal(F.away(s,now+40000).days,1);
  assert.equal(s.day,2);assert.equal(s.weather,'rain');assert.equal(F.clock(s),'00:01');
  assert.ok(!F.ripe(s.plots[1]));assert.equal(s.plots[1].age,4.2);assert.equal(s.eggs,5);
  F.away(s,now);assert.equal(s.day,2);
  F.away(s,now+40000);assert.equal(F.clock(s),'00:01');
  const other=make();F.away(other,now);F.away(other,now+8*3600000);
  assert.equal(other.day,2);assert.equal(other.minute,390);
  F.newDay(s);assert.equal(F.clock(s),'06:30');assert.equal(s.weather,'sun');
  assert.deepEqual([1,8,16,23,31].map(F.season),[0,1,2,3,0]);
});
test('三天的小鸡长成母鸡，逐天和一次推进结果相同，鸡窝不会溢出',()=>{
  const a=make();a.coins=800;
  for(let i=0;i<3;++i)assert.ok(F.adopt(a,true));
  assert.ok(!F.adopt(a,true));const b=F.validate(a);
  for(let i=0;i<3;++i)F.newDay(a);
  assert.equal(a.hens,5);assert.equal(a.eggs,9);
  F.newDay(a);assert.equal(a.eggs,14);
  F.advance(b,1440*4);assert.deepEqual(a,b);
});
test('每日买卖价格可复现，预留食材不卖，物资不能低买高卖原地刷钱',()=>{
  const s=make();
  for(const id of F.ids){
    const vals=new Set();
    for(let day=1;day<=96;day++){
      const q=F.quote(day,id);vals.add(q);
      assert.ok(Number.isInteger(q)&&q>0);
      if(F.supplies.includes(id))assert.ok(q<F.quote(day,id,true),id);
    }
    assert.ok(vals.size>=2,id);
  }
  assert.equal(F.quote(2,'pork',true),16);
  s.bag.tomato=6;s.bag.egg=3;
  assert.ok(F.reserve(s,'tomato',2));assert.ok(!F.reserve(s,'egg',4));
  assert.equal(F.sell(s,'tomato',5),0);
  assert.equal(F.sell(s,'tomato',2),10);
  assert.equal(F.sell(s,'all'),25);
  assert.equal(s.bag.tomato,2);assert.equal(F.value(s),0);
  assert.equal(H.basket(s).length,0);
  s.bag.egg++;assert.ok(L.cook(s,'scrambled'));
  assert.equal(s.kept.tomato,1);assert.equal(s.full,3);
  assert.equal(F.tend(s,0),'harvest');assert.equal(s.full,2);
  assert.equal(s.bag.tomato,4);assert.deepEqual(F.validate(s),s);
});
test('开荒、建造、野外拾物、金毛找东西和食谱有独立的结算边界',()=>{
  const s=make();s.coins=500;
  assert.ok(!F.plant(s,6,'cabbage'));
  s.place='meadow';assert.equal(F.clearField(s),false);
  s.coins=900;s.harvests=36;s.bag.wood=17;
  for(let i=0;i<4;++i)assert.ok(F.clearField(s));
  assert.ok(!F.clearField(s));assert.ok(F.plant(s,9,'cabbage'));
  s.place='wood';const found=L.finds(s)[0];assert.equal(found.id,'mushroom');
  assert.ok(L.gather(s,found.key));assert.ok(!L.gather(s,found.key));assert.ok(L.dogFind(s));assert.ok(!L.dogFind(s));
  s.bag.wood=40;assert.ok(F.reserve(s,'wood',39));assert.ok(!F.build(s));
  F.reserve(s,'wood',0);assert.ok(F.build(s));assert.ok(!F.build(s));
  assert.ok(F.bringPig(s));assert.equal(F.dig(s),'mushroom');assert.ok(!F.dig(s));
  for(const k of H.ids){assert.ok(H.build(s,k),k);assert.ok(!H.build(s,k))}
  assert.equal(H.collect(s,'hive'),'honey');assert.ok(!H.collect(s,'hive'));
  assert.ok(H.collect(s,'greenhouse'));assert.ok(!H.collect(s,'greenhouse'));
  assert.ok(H.collect(s,'well'));assert.ok(!H.collect(s,'well'));
  F.newDay(s);assert.equal(F.dig(s),'truffle');assert.ok(H.collect(s,'hive'));assert.ok(H.collect(s,'greenhouse'));
  assert.ok(L.dogFind(s));assert.ok(L.gather(s,found.key));
  s.bag.moonfish=1;assert.ok(!L.cook(s,'braised','moonfish'));
  s.bag.carp=2;assert.ok(!L.cook(s,'braised'));assert.ok(L.cook(s,'braised','carp'));assert.equal(s.bag.carp,1);
  assert.equal(s.bag.moonfish,1);
  for(const id of F.ids)s.bag[id]=10;
  for(const id of L.dishIds)assert.ok(L.cook(s,id,'trout'));
  assert.equal(s.recipes.length,14);assert.ok(s.full<=6);
  assert.deepEqual(F.validate(s),s);
});
test('信件、邻里交换和每日心情惊喜不会重复派发',()=>{
  const s=make();
  assert.ok(L.openLetter(s,'welcome'));assert.ok(!L.openLetter(s,'welcome'));assert.ok(!L.openLetter(s,'rain'));
  s.bag.egg=3;assert.ok(!L.exchange(s,'vera'));
  L.chat(s,'vera');L.chat(s,'vera');assert.equal(s.bonds.vera,1);
  assert.ok(L.exchange(s,'vera'));assert.ok(!L.exchange(s,'vera'));
  assert.ok(H.enjoy(s,'pet',3));assert.ok(!H.enjoy(s,'pet',3));
  assert.ok(H.taste(s,'scrambled',()=>0).surprise);
  assert.ok(!H.taste(s,'stew',()=>0).surprise);assert.equal(s.delights.length,1);
  for(let i=0;i<12;++i)H.taste(s,'stew',()=>0);
  assert.ok(s.mood<75);assert.ok(s.mood>=42);assert.equal(s.menu.length,8);
  F.newDay(s);assert.ok(!s.hiddenGift);assert.equal(s.menu.length,0);
  assert.deepEqual(F.validate(s),s);
});
test('轻点试饵、抢提、迟提、断线、脱钩和无口都不会生成鱼',()=>{
  const s=make();
  for(const reason of ['early','tease','late','slack','broken','stolen']){
    if(!A.left(s,'bridge'))F.newDay(s);
    const c=new A.Cast(s,'bridge','lure',800,350,()=>reason==='stolen'?.04:.68);
    c.update(.81);
    if(reason==='tease'){c.update(c.ticks[0][0]+.1);c.strike()}
    else if(reason==='early')c.strike();
    else if(reason==='stolen'||reason==='late')c.update(20);
    else{c.update(c.wait+.12);assert.ok(c.strike());c.held=reason==='broken';c.update(30)}
    assert.equal(c.phase,'miss',reason);assert.equal(c.reason,reason);
    assert.ok(c.finish(s));assert.ok(!c.finish(s));assert.ok(!c.release(s));
  }
  assert.equal(s.casts,6);assert.equal(s.fishCount,0);assert.equal(F.value(s),0);
});
test('多钓点真实概率分布，随机个体、意外、时令、收放线、放流和鱼册',()=>{
  const s=make(),r=generator(61123), kinds=new Set(),odd=new Set(),messages=new Set();
  let blank=0;
  for(let i=0;i<1600;i++){
    if(i)F.newDay(s);
    s.weather=i%7===0?'rain':'sun';s.minute=[395,723,1090,1360][i%4];
    const c=new A.Cast(s,Object.keys(A.spots)[i%3],Object.keys(A.baits)[Math.floor(i/3)%4],760,330+440*r(),r);
    messages.add(c.signal);c.update(.84+c.wait);
    if(!c.catch){blank++;assert.equal(c.reason,'stolen');continue}
    assert.ok(c.strike());let loops=0;
    while(c.phase==='fight'&&++loops<300){
      if(c.stress>.69)c.held=false;else if(c.stress<.22)c.held=true;
      c.update(.085);
    }
    assert.equal(c.phase,'land');assert.ok(c.finish(s));assert.ok(!c.finish(s));
    const k=c.catch.id;
    if(c.catch.odd){odd.add(k);continue}
    kinds.add(k);if(k==='moonfish')assert.ok(s.weather!=='rain'&&F.night(s)>.5);
    if(k==='sunfish')assert.ok(F.dusk(s));
    assert.ok(c.catch.cm>0&&c.catch.g>0);
    if(i%2===0){const n=s.bag[k];assert.ok(c.release(s));assert.equal(s.bag[k],n-1);assert.ok(!c.release(s))}
  }
  assert.equal(kinds.size,F.fish.length);assert.equal(odd.size,3);assert.equal(messages.size,3);
  assert.ok(blank>85&&blank<300);assert.equal(s.fishingBook.length,16);
  assert.equal(s.fishCount-s.released,F.fish.reduce((t,k)=>t+s.bag[k],0));
  assert.deepEqual(F.validate(s),s);
});
