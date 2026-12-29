// 运行 node --test tests/yearbook.test.cjs。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const file of ['farm','life','homestead','friends','pasture','garden','stargaze','lake','ranch','terrace','wheat',
  'workshop','warehouse','haul','tiers','caravan','yearbook'])require('../'+file+'.js');
const {Farm:F,Yearbook:Y}=window;
const clone=s=>JSON.parse(JSON.stringify(s));
const make=()=>F.create('girl','小禾','六一');

test('120 条不同的日常建议，四年十六章。夏秋冬春的章节和谷里的钟一致',()=>{
  const s=make(),prompts=new Set();
  assert.equal(F.yearLength,30);assert.equal(Y.books.length,16);
  for(let day=1;day<=120;day++){
    s.day=day;
    const i=Y.current(s),q=Y.books[i];
    assert.equal(i%4,F.season(day));assert.equal(q.days.length,F.seasonLength(day));
    assert.equal(Y.first(i),day-F.dayOfSeason(day)+1);assert.ok(Y.opened(s,i));
    assert.equal(Y.opened(s,i+1),false);assert.equal(Y.tasks(s,i).length,4);
    const [title,action]=Y.today(s);
    assert.ok(title&&action&&Y.headline(s)===title&&!prompts.has(title));prompts.add(title);
  }
  assert.equal(prompts.size,120);s.day=121;assert.equal(Y.current(s),0);
  assert.ok(Y.opened(s,15));assert.equal(Y.today(s)[0],Y.books[0].days[0][0]);
});

test('从第一天开始任选三项，换季后补盖夏天的印章。只记日期，不拿钱和物资',()=>{
  const s=make();assert.ok(!Y.claim(s,0));assert.ok(!Y.claim(s,1));
  F.travel(s,'yard',500,670);assert.equal(F.tend(s,0),'harvest');F.travel(s,'wood',716,560);
  assert.equal(Y.done(s,0),2);assert.ok(!Y.claim(s,0));
  for(const q of Life.finds(s).slice(0,2))Life.gather(s,q.key);
  assert.equal(Y.done(s,0),3);assert.ok(Y.ready(s,0));
  F.advance(s,1440*119);
  const before=clone(s);assert.ok(Y.claim(s,0));assert.equal(s.yearbook.marks[0],120);
  assert.equal(Y.count(s),1);assert.equal(Y.waiting(s),0);
  assert.deepEqual({...s,yearbook:before.yearbook,diary:before.diary},before);
  assert.ok(!Y.claim(s,0));assert.deepEqual(F.validate(clone(s)),s);
  assert.ok(JSON.stringify(s.yearbook).length<120);
});

test('用已达标的历史记录逐章检查全部十六枚印章，跨到第五年仍保留',()=>{
  const s=make();
  Object.assign(s,{day:120,visited:F.places.slice(0,7),harvests:30,pet:30,picked:30,sold:420,meals:25,recipes:Life.dishIds.slice(),
    fishCount:40,released:8,casts:55,keepsakes:[1,8,16,23],buildings:Hearth.ids.slice(),yardPlots:6,cleared:4});
  for(const k of F.friends)s.bonds[k]=3;
  for(const k of F.fish)s.fishBest[k]=15;
  s.garden.planted=1;s.garden.first=12;s.garden.fruit=30;s.garden.opened=55;
  s.garden.hare=[1,8,16,23];s.garden.deer=[2,9,17,24];s.garden.quiet=7;
  s.lake.work=[{},{},{},{}];s.lake.nights=[1,8,16,23];
  for(const k of Ranch.ids)s.ranch.pens[k]=3;
  s.ranch.serial=10;s.ranch.slots=Ranch.buildings.slice();s.haul.level=5;s.warehouse.level=5;
  for(const k of Workshop.buildings)s.workshop.opened[k]=30;
  for(const k of Workshop.orderIds)s.workshop.delivered[k]=4;
  for(const k of Tiers.ids)s.tiers.extra[k]=3;
  for(const k of Terrace.ids)s.terrace.picked[k]=6;
  for(const r of s.wheat.plots){r.tilled=10;r.cuts=6}
  s.caravan.visits=[2,1,1,1];
  assert.equal(Y.waiting(s),16);
  for(let i=15;i>=0;i--)assert.ok(Y.claim(s,i));
  assert.equal(Y.count(s),16);assert.equal(Y.waiting(s),0);
  s.day=126;assert.deepEqual(Y.validate(clone(s.yearbook),s),s.yearbook);
});

test('禁止提前领章、未来记录和伪造进度。旧版玩家默认从空手帐继续',()=>{
  const s=make();
  for(const k of [-1,16,0.5,'1','constructor'])assert.ok(!Y.claim(s,k));
  for(const patch of [
    a=>a.marks[0]=1,a=>a.marks[1]=1,a=>a.marks[0]=2,a=>a.marks[2]=-1,a=>a.marks.pop(),a=>a.marks[0]='0'
  ]){
    const raw=Y.create();patch(raw);assert.throws(()=>Y.validate(raw,s));
  }
  const before=clone(s);before.v=3;delete before.yearbook;
  assert.deepEqual(F.validate(before).yearbook,Y.create());
});
