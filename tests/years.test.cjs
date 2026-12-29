// 从新档出发，几个年头后还能打开同一个小院。只使用正常的收支和存档接口。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window={};
for(const name of ['farm','life','homestead','friends','fishing'])require('../'+name+'.js');
const {Farm:F,Life:L,Hearth:H,Friends:R,Angling:A}=window;

test('120 个谷中日完整过四轮夏秋冬春。夏冬各七天，春秋各八天',()=>{
  const s=F.create('girl','小禾','六一');
  assert.equal(F.yearLength,30);
  for(let year=0;year<4;year++)for(let season=0;season<4;season++){
    const days=[7,8,7,8][season];
    for(let d=1;d<=days;d++){
      assert.equal(F.season(s.day),season);assert.equal(F.seasonLength(s.day),days);
      assert.equal(F.dayOfSeason(s.day),d);assert.ok(F.historicSeason(s.day,season));
      F.advance(s,1440);
    }
  }
  assert.equal(s.day,121);assert.equal(F.season(s.day),0);assert.equal(F.dayOfSeason(s.day),1);
});

test('四年里有忙有闲，不加钱或物品也能建好庄园。每天存档再读回，记录跨年保留',()=>{
  let s=F.create('girl','小禾','六一'),seed=12028;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const visit=place=>F.travel(s,place,784,605);
  const reload=()=>{
    const file=JSON.stringify(s),next=F.validate(JSON.parse(file));
    assert.deepEqual(next,s);assert.ok(Buffer.byteLength(file)<320000);s=next;
  };
  const fish=()=>{
    const c=new A.Cast(s,'dock','corn',780,438,random);
    for(let i=0;i<450&&!c.settled;i++){
      c.update(.1);
      if(c.phase==='bite')c.strike();
      if(c.phase==='fight'){
        if(c.stress>.62)c.held=false;
        if(c.stress<.29)c.held=true;
      }
      if(c.finish(s)&&s.casts%2===0)c.release(s);
    }
    assert.ok(c.settled);
  };
  for(let day=1;day<=120;day++){
    assert.equal(s.day,day);
    if(day%6){
      for(const m of L.letters(s))L.openLetter(s,m.id);
      visit('yard');F.collect(s);
      if(R.visitor(s))R.gift(s,R.visitor(s));
      for(const place of ['wood','brook','meadow']){
        visit(place);
        for(const item of L.finds(s))L.gather(s,item.key);
      }
      L.dogFind(s);
      visit('yard');F.clearField(s);visit('meadow');F.clearField(s);
      if(s.sty&&!s.pig)F.bringPig(s);
      if(s.pig)F.dig(s);
      H.collect(s,'hive');H.collect(s,'greenhouse');
      for(const [i,p] of s.plots.entries())if(F.ripe(p)){
        visit(i<6?'yard':'meadow');assert.equal(F.tend(s,i),'harvest');
      }
      visit('village');
      if(!s.flags.includes('timber'))R.timber(s);
      const friend=F.friends[(day-1)%4];
      const location=R.where(s,friend);
      if(location){visit(location);R.speak(s,friend);R.trade(s,friend);R.invite(s,friend)}
      visit('village');
      if(!s.recipes.includes('pie')&&!s.bag.flour)F.buy(s,'flour');
      visit('cottage');
      const dish=['pie',H.craving(s),...L.dishIds].find(k=>L.canCook(s,k));
      if(dish){
        assert.ok(L.cook(s,dish,L.edible.find(k=>s.bag[k])));
        H.taste(s,dish,random);R.dinner(s,dish);
      }
      visit('brook');F.advance(s,1060-s.minute);
      fish();fish();
      if(R.ready(s)&&!R.lit(s)&&!s.guest){
        assert.ok(!R.lightBridge(s));F.advance(s,1185-s.minute);assert.ok(R.lightBridge(s));
      }
      const reserve=Math.min(5,s.bag.wood);
      F.reserve(s,'wood',reserve);visit('village');F.sell(s,'all');
      assert.equal(s.bag.wood,reserve);F.reserve(s,'wood',0);
      for(const id of F.crops)if(s.seeds[id]<3)F.buy(s,id,3);
      if(s.hens+s.chicks.length<5)F.adopt(s,true);
      for(const id of H.ids)H.build(s,id);
      visit('meadow');if(!s.sty)F.build(s);
      for(let i=0;i<6+s.cleared;i++){
        visit(i<6?'yard':'meadow');F.plant(s,i,F.crops[(day+i)%F.crops.length]);
      }
      assert.ok(s.coins>=0&&F.ids.every(id=>F.available(s,id)>=0));
    }
    reload();visit('cottage');F.newDay(s);reload();
  }
  assert.equal(s.day,121);assert.equal(s.hens,5);
  assert.equal(s.cleared,4);assert.ok(s.pig&&s.sty);
  assert.deepEqual([...s.buildings].sort(),[...H.ids].sort());
  assert.ok(R.lit(s));assert.ok(s.harvests>850);
  assert.equal(s.diary.length,48);assert.equal(s.fishingBook.length,16);
  const previous=s.fishBest,eggs=s.eggs,buildings=s.buildings.slice();
  s.stamp=100;F.away(s,100+86400000*800);reload();
  assert.equal(s.day,121+365);assert.equal(s.eggs,eggs+365*s.hens);
  assert.deepEqual(s.fishBest,previous);assert.deepEqual(s.buildings,buildings);
  assert.ok(s.plots.every(p=>!p||F.ripe(p)));
});
