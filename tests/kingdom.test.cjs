// node --test tests/kingdom.test.cjs
// 从真正的新档经营到星穗庆典。只模拟流逝的现实时间，物品增减全部通过游戏规则。
const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['farm','life','homestead','friends','pasture','garden','fishing','air','world',
  'lake','ranch','terrace','wheat','workshop','works','gear','ledger','tiers','stargaze','haul','warehouse','rush','charter','hopes',
  'caravan','puzzle','trail','crown','requests','yearbook','homecoming','tide','sailing','coast','hunting','rare']){
  require('../'+name+'.js');
}
const {Farm:F,Life:L,Hearth:H,Friends:N,Garden:G,Angling:A,Valley:V,Lake:K,Ranch:R,Terrace:T,
  Wheat:B,Workshop:M,Works:X,Haul:U,Warehouse:W,Charter:C}=window;

// 只给测试中的现实钟提供时间，补算、作物成熟、限购和散场都走正常存档逻辑。
// 专注经营每天分早中晚三次打理。慢游每天现实时间只来一回，黄昏才开工，只卖一车，种长穗麦。
const DAY=86400000,minute=20000;
// 中间路线每个现实日回来两次，各在谷中傍晚待到晚宴，隔 8 小时、16 小时轮换。
for(const style of ['专注','早晚','慢游'])test((style==='慢游'?'现实每天约一小时慢游':style==='早晚'?'现实每天回来两次':'谷中每天早中晚专注经营')+' · 从三畦地经营到国王城堡和全谷修缮',t=>{
  const slow=style==='慢游',twice=style==='早晚',brief=slow||twice;
  const epoch=Date.UTC(2026,11,29),stride=slow?3:1;
  let s=F.create('girl','阿禾','六一'),seed=slow?27893:12721,now=epoch;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const first={},mark=k=>{first[k]??=s.day},checkpoints={};
  let sales=0,maxSales=0,maxFile=0,base=null,royal=null;
  const stock=k=>M.amount(s,k);
  const materials=['wood','stone','brick','beam'];
  const produced=Object.fromEntries(materials.map(k=>[k,0]));
  const inventory=()=>materials.map(stock);
  // 同一批常住鸡猪和后续领养的动物只收一次。羊毛是正常产物，四种土木材料不该混进来。
  function animalYield(action){
    const before=inventory(),result=action();
    assert.deepEqual(inventory(),before,'养殖不应再产木料、石料、红砖或房梁');
    return result;
  }
  const rejects=act=>{
    const before=JSON.stringify(s);
    assert.ok(!act());assert.equal(JSON.stringify(s),before);
  };
  assert.equal(s.yardPlots,3);assert.equal(s.coins,20);assert.equal(U.capacity(s),12);
  assert.equal(R.family(s,'hen').length,2);assert.equal(R.total(s),2);
  assert.equal(R.animals.duck.product,'duckEgg');assert.ok(F.ids.includes('duckEgg'));
  assert.equal(U.limit,5);assert.equal(W.capacity(s),60);
  assert.ok(Hopes.choose(s,'castle-hall'));
  F.away(s,now);
  assert.equal(Crown.elapsed(s),0);assert.equal(Crown.minimum,30*DAY);
  function advanceTo(next){
    assert.ok(next>=now);now=next;
    const before=Homecoming.before(s,now);
    F.away(s,now);
    Homecoming.after(s,before);
    assert.equal(Crown.elapsed(s),now-epoch);
    if(now<epoch+30*DAY)assert.ok(!Crown.found(s));
  }
  const time=(day,at)=>{
    advanceTo(epoch+((day-1)*1440+at-390)*minute);
    assert.equal(s.day,day);assert.ok(Math.abs(s.minute-at)<1e-6);
  };
  const visit=place=>{
    if(s.place===place)return;
    assert.ok(F.travel(s,place,...V.arrival(s.place,place)));
    T.discover(s);W.tidy(s);
  };
  function reload(){
    Hopes.observe(s);
    const page=Ledger.observe(s);
    assert.equal(page.balance,s.coins);assert.equal(page.day,s.day);
    assert.ok(s.ledger.pages.every(p=>!p.imports&&!p.wages&&p.open+p.income-p.spent===p.balance));
    const data=JSON.stringify(s),back=F.validate(JSON.parse(data));
    maxFile=Math.max(maxFile,Buffer.byteLength(data));
    assert.ok(maxFile<320000);assert.deepEqual(back,s);
    assert.ok(F.ids.every(k=>F.available(s,k)>=0));assert.ok(W.free(s)>=0);
    s=back;
  }
  // 仓位不够就整仓取出，留给晚饭的苹果重新放回保管区，再核对手头的材料没变。
  function space(n){
    if(W.free(s)>=n)return;
    const before=inventory(),apples=s.warehouse.stock.apple,free=s.bag.apple;
    assert.ok(W.bulk(s,'all','out'));
    if(apples)assert.equal(W.move(s,'apple','in',apples),apples);
    assert.equal(s.bag.apple,free);assert.equal(s.warehouse.stock.apple,apples);
    assert.deepEqual(inventory(),before);assert.ok(W.free(s)>=n);
  }
  function works(){
    visit('works');
    if(X.ready(s)){
      // 四处满仓的总和可能比小储物箱大，先收能放下的工场，再腾位置收余下的。
      while(X.ready(s)){
        space(Math.max(...X.ids.map(k=>X.ready(s,k))));
        const before=inventory(),n=X.ready(s),pack=X.collect(s);
        assert.ok(pack&&X.ready(s)<n);
        for(const [i,k] of materials.entries()){
          const qty=pack[k]||0;
          assert.equal(stock(k),before[i]+qty);
          produced[k]+=qty;
        }
      }
      assert.equal(X.ready(s),0);
      rejects(()=>X.collect(s));
    }
    // 开始就有采木场。先把四条生产线搭起来，再用领到的材料扩建；不买高价建材，也不赶工。
    for(const k of ['quarry','kiln','sawmill'])if(!X.level(s,k)&&X.canBuild(s,k))assert.ok(X.build(s,k));
    if(!X.ids.every(k=>X.level(s,k)))return;
    mark('四处工场开工');
    for(const k of ['lumberyard','kiln','quarry','sawmill']){
      if(X.canBuild(s,k)&&s.coins>=(X.cost(s,k).coins||0)+50)assert.ok(X.build(s,k));
    }
    if(X.ids.every(k=>X.level(s,k)===4))mark('四处工场满级');
  }

  // 先留好做饭、开工和造屋用的货，再按单价手写货单。每次按实装份数卖一车。
  function market(){
    const keep={wood:48,egg:5,carrot:4,cabbage:5,maize:10,tomato:1,berry:14,daisies:4,
      apple:4,shell:3,flour:12,milk:16,honey:2};
    // 鸭蛋另装。除了给早餐订单和面包坊的份额，还要给小屋、蛋糕坊的修缮留鸡蛋。
    if(base)Object.assign(keep,{mint:8,shell:10,tomato:16,carrot:12,maize:16,daisies:12,strawberry:8,flour:16,honey:12,egg:20,apple:12,wood:96});
    const spare=k=>Math.max(0,F.available(s,k)-(keep[k]||0));
    // 经营路线只跑前五趟加价货，慢游仍只卖一车。按当天实际装车的原价合计复核加成。
    let gross=0,paid=0;
    for(let i=0;i<(slow?1:U.limit);i++){
      if(s.place==='village')visit('brook');
      U.manual(s,true);
      let left=U.capacity(s);
      for(const k of F.ids.filter(spare).sort((a,b)=>F.price(s,b)-F.price(s,a))){
        const n=Math.min(left,spare(k));if(!n)break;
        assert.ok(U.set(s,k,n));left-=n;
      }
      visit('village');
      const n=U.count(s);assert.equal(n,U.capacity(s)-left);assert.ok(n<=U.capacity(s));
      if(!n)break;
      const expected=U.value(s),before=s.coins;
      gross+=Object.entries(U.list(s)).reduce((total,[k,qty])=>total+qty*F.price(s,k),0);
      assert.equal(U.sell(s,'all'),expected);
      assert.equal(s.coins-before,expected);assert.equal(U.count(s),0);
      paid+=s.coins-before;assert.equal(paid,gross+Math.ceil(gross/10));
      rejects(()=>U.sell(s,'all'));sales++;
      assert.equal(U.trips(s),i+1);
      if(!F.ids.some(spare))break;
    }
    maxSales=Math.max(maxSales,U.trips(s));assert.ok(U.trips(s)<=(slow?1:5));
    // 三条路线都只买种子、面粉和饲料。普通货物不通过其他接口出售。
    assert.equal(s.place,'village');
    const buy=(k,n)=>{
      assert.ok(F.crops.includes(k)||k==='flour'||k==='grain');
      if(s.coins>=F.priceIn(s,k)*n)assert.ok(F.buy(s,k,n));
    };
    for(const k of F.crops)if(s.seeds[k]<2)buy(k,3);
    if(!s.recipes.includes('pie')&&!s.bag.flour)buy('flour',1);
    if(s.coins>120&&stock('grain')<3)buy('grain',3);
    if(!s.flags.includes('timber')&&stock('wood')>=5)assert.ok(N.timber(s));
    if(s.coins>180)for(const k of H.ids){
      const q=H.items[k];
      if(!s.buildings.includes(k)&&s.coins>=q.price&&stock('wood')>=q.wood)assert.ok(H.build(s,k));
    }
    if(!s.recipes.includes('pie')&&L.canCook(s,'pie')){visit('cottage');assert.ok(L.cook(s,'pie'))}
  }
  function grow(){
    works();
    visit('ranch');
    const eggs=R.eggCount(s),basket=s.bag.egg;
    space(eggs);
    animalYield(()=>F.collect(s));
    assert.equal(s.bag.egg-basket,eggs);assert.equal(R.eggCount(s),0);
    const dug=R.pigCount(s);
    if(dug){
      space(dug);
      const fungi=s.bag.mushroom+s.bag.truffle;
      animalYield(()=>F.dig(s));
      assert.equal(s.bag.mushroom+s.bag.truffle-fungi,dug);assert.equal(R.pigCount(s),0);
    }
    for(const p of ['wood','brook','meadow']){
      visit(p);
      for(const item of L.finds(s)){space(item.n);assert.ok(L.gather(s,item.key))}
    }
    space(2);
    assert.ok(L.dogFind(s));
    for(const k of ['hive','greenhouse'])if(s.buildings.includes(k))assert.ok(H.collect(s,k));
    if(s.day===1)assert.equal(W.move(s,'apple','in',1),1);
    for(const [i,p] of s.plots.entries())if(F.ripe(p)){
      space(F.cropYield(s)+Number(s.full>0));
      visit(i<6?'yard':'meadow');assert.equal(F.tend(s,i),'harvest');
    }
    market();
    for(const place of ['yard','meadow']){
      visit(place);
      if(F.canClear(s))assert.ok(F.clearField(s));
      const [lo,hi]=V.plotRange(s);
      for(let i=lo;i<hi;i++)if(!s.plots[i]){
        const k=F.crops[(s.day+i)%F.crops.length],choice=s.seeds[k]?k:F.crops.find(id=>s.seeds[id]);
        if(choice)assert.ok(F.plant(s,i,choice));
      }
    }
    visit('garden');if(!s.garden.planted)assert.ok(G.plant(s,'山禾花园','下一年也来走走。'));
    if(G.age(s)>=3&&!s.garden.ribbon)assert.ok(G.tie(s,'sky'));
    if(G.age(s)>=G.flowerAge&&!s.garden.first)assert.ok(G.flower(s,false));
    if(G.age(s)>=G.fruitAge){space(2);assert.ok(G.apple(s,false))}
    if(G.age(s)>=G.year&&!s.garden.opened)assert.ok(G.open(s));
    visit('wheat');
    for(let i=0;i<B.rows.length;i++){
      if(B.stage(s,i)===3){space(B.yieldCount(s.wheat.plots[i].plant));assert.ok(B.reap(s,i))}
      if(B.canClear(s,i))assert.ok(B.clear(s,i));
      if(B.canTill(s,i))assert.ok(B.till(s,i));
      if(B.stage(s,i)===0)assert.ok(B.sow(s,i,slow?'late':'early'));
      const p=s.wheat.plots[i].plant;
      if(p&&!p[B.stage(s,i)===1?'weed':'tie'])assert.ok(B.tend(s,i));
    }
    visit('terrace');
    if(T.canOpen(s,s.terrace.open))assert.ok(T.unlock(s,s.terrace.open));
    for(let i=0;i<s.terrace.open;i++)for(let j=0;j<2;j++){
      if(T.stage(s,T.plantAt(s,i,j))===3){space(3);assert.ok(T.harvest(s,i,j))}
      if(T.plantAt(s,i,j))continue;
      // 前两块地优先种沿路发现的稀有种子，每一种收获都会保留下一茬种子。
      const id=i<2&&j===1&&s.terrace.seeds.lotus&&stock('lotus')<6?'lotus':T.ids[i];
      if(!s.terrace.seeds[id]&&s.coins>2*T.crops[id].price)assert.ok(T.buy(s,id));
      if(s.terrace.seeds[id]){
        assert.ok(T.sow(s,i,j,id));
        if(!T.plantAt(s,i,j).watered)assert.ok(T.water(s,i,j));
      }
    }
    for(const [k,n] of Object.entries({pumpkin:4,lavender:5,sunflower:9,grape:7,rose:8,lotus:6})){
      if(stock(k)>n)assert.ok(T.trade(s,k));
    }
  }
  function adopt(id){
    const goal=Math.min(royal?10:6,R.capacity(s,id));
    while(R.herd(s,id).length<goal&&(s.coins>R.adoptPrice(s,id)+25||!R.adoptPrice(s,id))){
      assert.ok(R.adopt(s,id));
      if(!royal||brief)break;
    }
  }
  function business(){
    visit('ranch');
    for(const id of M.stations)if(M.ready(s,id)){
      const jobs=s.workshop.jobs[id].slice(0,M.ready(s,id));
      space(jobs.flatMap(j=>Object.values(M.recipes[j.key].out)).reduce((a,n)=>a+n,0));
      assert.ok(M.take(s,id));assert.equal(M.ready(s,id),0);
    }
    for(const id of R.ids){
      if(!R.level(s,id)&&R.afford(s,R.upgradeCost(s,id)))assert.ok(R.upgrade(s,id));
      const qty=R.count(s,id);
      if(id!=='hen'&&id!=='pig'&&qty){
        const k=R.animals[id].product,before=stock(k);
        space(qty);
        assert.ok(animalYield(()=>R.collectAll(s,id)));
        assert.equal(stock(k)-before,qty);assert.equal(R.count(s,id),0);
      }
      adopt(id);
    }
    if(U.level(s)<3&&s.coins>80&&U.canUpgrade(s))assert.ok(U.upgrade(s));
    for(const k of ['windmill','tower','glass','inn','hall','chapel']){
      if(!R.castle(s).includes(k)&&R.afford(s,R.plans[k].cost))assert.ok(R.build(s,k,R.buildings.indexOf(k)));
      if(R.ready(s,k)){space(3);assert.ok(R.gather(s,k))}
    }
    for(const k of M.buildings)if(!M.built(s,k)&&M.afford(s,M.plans[k].cost))assert.ok(M.build(s,k));
    if(C.ready(s,s.charter.length))assert.ok(C.deliver(s,s.charter.length));
    if(s.coins>80)for(const k of ['pig','sheep','cow','hen','duck','alpaca']){
      if(R.level(s,k)<(royal?5:3)&&R.afford(s,R.upgradeCost(s,k))){
        assert.ok(R.upgrade(s,k));
        if(royal&&!brief)adopt(k);
      }
    }
    if(s.coins>120&&U.canUpgrade(s))assert.ok(U.upgrade(s));
    if(s.coins>180&&W.canUpgrade(s))assert.ok(W.upgrade(s));
    // 先做还没交过的订单，再做原料宽裕的常单，留出庆典用品。
    for(const k of M.orderIds){
      if(!M.possible(s,k))continue;
      if(!s.workshop.delivered[k]||k==='eggs'||k==='henFeed'||k==='basket'&&stock('bun')>=14||
         k==='boards'&&stock('wood')>28||k==='flowers'&&stock('daisies')>(base?12:5)){
        assert.ok(M.deliver(s,k));rejects(()=>M.deliver(s,k));
      }
    }
    const production=[
      ['wheatFlour','flour',12],['cheese','cheese',15],['cloth','cloth',16],
      ['sachet','sachet',10],['jam','jam',10],['bun','bun',15]
    ];
    for(const [key,id,want] of production){
      if(stock(id)>=want||id==='cloth'&&stock('wool')<5||id==='sachet'&&stock('cloth')<4)continue;
      const q=M.recipes[key];
      if(M.pending(s,q.site)<M.capacity(s,q.site)&&M.afford(s,q.cost))assert.ok(M.start(s,key));
    }
  }
  function evening(){
    time(s.day,brief?1125:1050);visit('brook');
    for(let i=0;!s.fishBest.sunfish&&i<5;i++){
      const c=new A.Cast(s,'dock','corn',780,480,random);
      for(let j=0;j<700&&!c.settled;j++){
        c.update(.1);if(c.phase==='bite')c.strike();
        if(c.phase==='fight'){
          if(c.stress>.62)c.held=false;
          if(c.stress<.29)c.held=true;
        }
        if(c.finish(s))c.release(s);
      }
      assert.ok(c.settled);
    }
    assert.equal(s.rodDay.dock,0,'全程放流，不应占用带走鱼的名额');
    rejects(()=>N.lightBridge(s));assert.equal(s.minute,brief?1125:1050);
    time(s.day,1186);
    if(N.ready(s)&&!N.lit(s)){
      assert.ok(N.lightBridge(s));assert.equal(s.minute,1186);mark('溪桥亮灯');
    }
    visit('lake');if(!s.lake.opened)assert.ok(K.open(s));
    for(const i of K.jobs.keys())if(K.ready(s,i,'memory'))assert.ok(K.finish(s,i,'memory',i%3));
    rejects(()=>K.gather(s));assert.equal(s.minute,1186);
    time(s.day,1231);
    if(K.stage(s)>=5&&!N.festival(s)){
      assert.ok(K.gather(s));assert.equal(s.minute,1231);mark('星光晚会');
    }
  }
  function complete(){
    const milestones={
      十畦菜地:s.yardPlots===6&&s.cleared===4,麦坡:B.open(s)===6,梯田:s.terrace.open===6,
      牧场三十六只:R.ids.every(k=>R.level(s,k)>=3&&R.herd(s,k).length>=6),
      城堡:R.complete(s),工坊街:M.buildings.every(k=>M.built(s,k)),
      马车:U.level(s)===5,粮仓:W.level(s)===5,星穗庆典:s.charter.length===6
    };
    for(const [k,v] of Object.entries(milestones))if(v)mark(k);
    return Object.values(milestones).every(Boolean)&&N.lit(s)&&K.stage(s)===6;
  }
  function stamps(){
    assert.ok(Yearbook.headline(s));
    for(const i of Yearbook.books.keys())if(Yearbook.ready(s,i)){
      assert.ok(Yearbook.claim(s,i));assert.equal(s.yearbook.marks[i],s.day);
      rejects(()=>Yearbook.claim(s,i));
    }
  }
  function restoreBuildings(){
    // 先修主楼和第一批房子，攒足开城门的石木。落成后再把剩余建筑逐座修满。
    const priority=['hall','tower','loom','well','wheelbarrow','coop','cottage','hive','kennel','sty','garden','picnic'];
    const targets=Crown.found(s)?Tiers.ids:priority;
    for(const id of targets)if(Tiers.canImprove(s,id))assert.ok(Tiers.improve(s,id));
    if(Tiers.ready(s))assert.ok(Tiers.collect(s));
    rejects(()=>Tiers.collect(s));
    if(royal)for(const id of Gear.ids){
      const cost=Gear.cost(s,id);
      if(cost&&M.afford(s,cost))assert.ok(Gear.upgrade(s,id));
    }
    if(royal)for(const id of Object.keys(A.spots)){
      const bill=A.cost(s,id);
      if(bill&&M.afford(s,bill))assert.ok(A.upgrade(s,id));
    }
  }
  function royalWork(){
    assert.equal(s.place,'ranch');
    while(!Crown.found(s)){
      const i=s.crown.parts.length,bill=Crown.cost(i);
      const canPay=M.afford(s,bill),met=Crown.goals(s,i).every(([,n,goal])=>n>=goal);
      const ready=now-epoch>=i*5*DAY&&canPay&&met;
      assert.equal(Crown.eligible(s,i),ready);
      if(!ready)break;
      const before=Object.fromEntries(Object.keys(bill).map(k=>[k,stock(k)]));
      assert.ok(i===6?Crown.foundCity(s):Crown.build(s,i));
      for(const [k,n] of Object.entries(bill))assert.equal(stock(k),before[k]-n);
      if(i<6){
        assert.equal(s.crown.parts[i],now-epoch);rejects(()=>Crown.build(s,i));
      }else{
        assert.equal(s.crown.royal,now-epoch);assert.ok(Crown.found(s));
        assert.ok(now-epoch>=30*DAY);assert.ok(Crown.medals(s)>=3);
        const honors=Crown.tracks(s).filter(([, ,v,n])=>v>=n).map(([title])=>title);
        royal={谷中日:s.day,现实日:(now-epoch)/DAY,满级建筑:Tiers.ids.filter(k=>Tiers.level(s,k)===4).length,专长:honors};
        rejects(()=>Crown.foundCity(s));
      }
      reload();
    }
  }
  function checkDeadline(){
    // 用同一条自然成长的存档卡住最后一毫秒。六段工程、建筑、纹章、库存等其余条件都要先满足。
    visit('ranch');advanceTo(epoch+30*DAY-1);reload();
    assert.equal(s.crown.parts.length,6);
    assert.deepEqual(Crown.goals(s,6).filter(([,n,goal])=>n<goal),[]);
    assert.ok(M.afford(s,Crown.cost(6)),JSON.stringify(Object.keys(Crown.cost(6)).map(k=>[k,stock(k)])));
    assert.equal(Crown.remain(s,6),1);assert.ok(!Crown.eligible(s));rejects(()=>Crown.foundCity(s));
    for(const place of ['kingdom','throne'])rejects(()=>F.travel(s,place,...V.places[place].start));
    // royalty.py 只在测试子进程中请求这份自然经营所得的存档，通过管道传给隔离浏览器。
    if(process.env.VALLEY_ROYAL_FIXTURE==='pipe'){
      process.stdout.write('VALLEY_ROYAL_SAVE='+Buffer.from(JSON.stringify(s)).toString('base64')+'\n');
    }
    advanceTo(epoch+30*DAY);assert.ok(Crown.eligible(s));royalWork();
    assert.equal(s.crown.royal,30*DAY);
    for(const place of ['kingdom','throne','ranch']){visit(place);reload()}
  }
  const fullPens=()=>R.ids.every(k=>R.level(s,k)===5&&R.capacity(s,k)===10&&R.herd(s,k).length===10);
  const toolsReady=()=>Gear.ids.every(k=>Gear.level(s,k)===4);
  const piersReady=()=>Object.keys(A.spots).every(k=>A.level(s,k)===4&&A.limit(s,k)===16);
  const fullyRestored=()=>Tiers.ids.every(id=>Tiers.level(s,id)===4)&&fullPens()&&X.ids.every(k=>X.level(s,k)===4)&&toolsReady()&&piersReady();
  function progress(){
    // 取每个观察时点之前已经拿到的实际进度，不额外登录领货。
    for(const n of [30,40])if(now-epoch<=n*DAY)checkpoints[n]={
      谷中日:s.day,王城工序:s.crown.parts.length,已开城:Crown.found(s),满级修缮:Tiers.ids.filter(k=>Tiers.level(s,k)===4).length,
      领养数:s.ranch.animals.length,开拓册:s.charter.length
    };
  }
  for(let day=1;day<=400*stride;day+=twice?(day%3===1?1:2):stride){
    if(!brief&&day===91){checkDeadline();progress()}
    time(day,brief?1050:390);
    assert.equal(s.day,day);assert.equal(U.trips(s),0);
    grow();time(day,brief?1080:720);business();
    if(base){royalWork();restoreBuildings();royalWork()}
    if(fullPens())mark('牧场六十只');
    if(toolsReady())mark('工具满级');
    if(piersReady())mark('钓位满级');
    reload();evening();stamps();reload();
    if(!base&&complete())base={day:s.day,orders:M.total(s),sales};
    progress();
    if(base&&royal&&fullyRestored())break;
  }
  t.diagnostic(JSON.stringify({基础目标:base,各项目完成日:first,各章交付日:s.charter,王城各段现实日:s.crown.parts.map(n=>+(n/DAY).toFixed(3)),
    王城落成:royal,全部满级日:s.day,现实日:(now-epoch)/DAY,
    现实日内进度:checkpoints,工场领取:produced,订单:M.total(s),出车成交:sales,单日最多成交:maxSales,手帐印章:Yearbook.count(s),存档最大字节:maxFile}));
  assert.ok(base&&complete(),JSON.stringify({待办:C.title(s),目标:C.goals(s,s.charter.length),建材:s.ranch.stock,
    成品:s.workshop.stock,梯田:s.terrace.stock,订单:s.workshop.delivered,钱:s.coins}));
  assert.equal(s.yearbook.marks.length,16);assert.ok(Yearbook.count(s)>0);
  assert.ok(s.hopes.done.some(n=>n.key==='castle-hall'));
  assert.equal(X.ids.length,4);assert.ok(X.ids.every(id=>X.level(s,id)===4));
  assert.equal(Gear.ids.length,3);assert.ok(toolsReady());
  assert.equal(Object.keys(A.spots).length,3);assert.ok(piersReady());
  assert.ok(materials.every(k=>produced[k]>0));assert.equal(R.ids.length,6);
  assert.ok(fullPens(),JSON.stringify(R.ids.map(k=>[k,R.level(s,k),R.herd(s,k).length,R.upgradeCost(s,k)])));
  assert.equal(Tiers.ids.length,26);
  assert.equal(R.total(s),62);assert.equal(R.family(s,'hen').length,12);
  assert.ok(s.album.includes('firstDuckEgg'));
  assert.equal(M.buildings.length,7);assert.ok(M.built(s,'patisserie'));
  const missing=Tiers.ids.filter(id=>Tiers.level(s,id)<4).map(id=>[id,Tiers.level(s,id),
    Object.entries(Tiers.cost(s,id)||{}).filter(([k,n])=>stock(k)<n).map(([k,n])=>[k,stock(k),n])]);
  assert.deepEqual(missing,[]);
  assert.ok(royal);assert.ok(Crown.found(s));assert.ok(s.album.includes('royalGate'));
  if(slow)assert.ok(s.crown.royal>30*DAY);
  for(const place of ['kingdom','throne','ranch']){visit(place);assert.equal(s.place,place);reload()}
  assert.equal(W.move(s,'apple','out',1),1);reload();
});
