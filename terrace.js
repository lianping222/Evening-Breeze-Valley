// 云上梯田。计时只看播种时刻和谷里的钟，跨季、离线或睡到清晨都不会把一天当成一季。
(() => {
  'use strict';
  const F=window.Farm,limit=100000000;
  const crops={
    sunflower:{name:'向日葵',days:1,rarity:'常见',price:4,sale:6,trade:{brick:1},
      text:'早上从窗边望过去，坡上一排小脸都朝着太阳。'},
    pumpkin:{name:'蜜糖南瓜',days:2,rarity:'常见',price:10,sale:13,trade:{stone:2},
      text:'有一只圆滚滚的南瓜长到篱笆外面，摘的时候，得从另一边接住它。'},
    lavender:{name:'薰衣草',days:3,rarity:'少见',price:18,sale:21,trade:{wool:1},
      text:'在枕套里缝上一个小布袋。到了冬天，还能闻见山坡上的风。'},
    grape:{name:'紫葡萄',days:5,rarity:'少见',price:38,sale:40,trade:{beam:4},
      text:'葡萄架下有一小片阴凉，正好够一只金毛伸个懒腰。'},
    rose:{name:'月白玫瑰',days:8,rarity:'珍稀',price:72,sale:72,trade:{brick:5,stone:5,wool:2},
      text:'月光照到花瓣上，连走夜路的人都停下脚步，凑近闻了闻。'},
    lotus:{name:'金莲花',days:12,rarity:'珍稀',price:130,sale:120,trade:{brick:8,stone:8,wool:3,beam:5},
      text:'守过整整一季，山尖上开了第一朵金莲花。花心里还兜着一颗露珠。'}
  };
  const ids=Object.keys(crops);
  // 地块依山路次第开放。经验只看收过几茬，卖掉果实、拿去换建材都不影响开荒。
  const fields=[
    {name:'朝阳坡',cost:0,wood:0,harvests:0,kinds:0},
    {name:'橡树坳',cost:35,wood:2,harvests:1,kinds:1},
    {name:'紫雾台',cost:85,wood:5,harvests:4,kinds:2},
    {name:'燕归岭',cost:165,wood:9,harvests:8,kinds:3},
    {name:'月光坪',cost:310,wood:14,harvests:15,kinds:4},
    {name:'云顶',cost:520,wood:20,harvests:24,kinds:5}
  ];
  const wild=['wood','meadow','brook','garden'];
  const zero=()=>Object.fromEntries(ids.map(id=>[id,0]));
  const valid=(n,cap=limit)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const here=s=>s.place==='terrace';
  const stamp=(d,m)=>(d-1)*1440+m;
  const opened=(s,i)=>valid(i,5)&&i<s.terrace.open;
  const plantAt=(s,i,j)=>opened(s,i)&&valid(j,1)?s.terrace.rows[i][j]:null;
  const elapsed=(s,p)=>Math.round((stamp(s.day,s.minute)-stamp(p.day,p.minute))*1000000)/1000000;
  const left=(s,p)=>Math.max(0,1440*crops[p.id].days-elapsed(s,p));
  const progress=(s,p)=>Math.min(1,Math.max(0,elapsed(s,p)/(1440*crops[p.id].days)));
  function stage(s,p){
    if(!p)return 0;
    const t=progress(s,p);
    return t>=1?3:t>=.6?2:t>=.18?1:0;
  }
  const harvests=s=>ids.reduce((n,id)=>n+s.terrace.picked[id],0);
  const kinds=s=>ids.filter(id=>s.terrace.picked[id]).length;
  const ripe=s=>s.terrace.rows.flat().filter(p=>p&&stage(s,p)===3).length;
  const available=(s,id)=>ids.includes(id)&&ids.indexOf(id)<s.terrace.open;
  function create(){
    return {open:1,seeds:{...zero(),sunflower:2},stock:zero(),picked:zero(),first:zero(),found:0,
      rows:fields.map(()=>[null,null])};
  }
  function validate(raw,day,minute=1440){
    const a=create(),check=v=>{if(!v)throw Error('云上梯田的记录不完整。')};
    check(valid(day)&&day>0&&Number.isFinite(minute)&&minute>=0&&minute<=1440&&raw&&valid(raw.open,6)&&
      raw.open>0&&valid(raw.found,day)&&raw.seeds&&raw.stock&&raw.picked&&raw.first);
    a.open=raw.open;a.found=raw.found;
    for(const id of ids){
      for(const k of ['seeds','stock','picked','first']){
        const n=raw[k][id];check(valid(n,k==='first'?day:limit));a[k][id]=n;
      }
      check(a.stock[id]<=3*a.picked[id]&&!!a.first[id]===!!a.picked[id]);
      if(a.first[id])check(a.first[id]>crops[id].days);
    }
    const requirement=fields[a.open-1];
    check(harvests({terrace:a})>=requirement.harvests&&kinds({terrace:a})>=requirement.kinds);
    check(Array.isArray(raw.rows)&&raw.rows.length===fields.length);
    for(const [i,row] of raw.rows.entries()){
      check(Array.isArray(row)&&row.length===2);
      for(const [j,p] of row.entries()){
        if(p===null)continue;
        check(i<a.open&&p&&ids.includes(p.id)&&valid(p.day,day)&&p.day>0&&
          Number.isFinite(p.minute)&&p.minute>=0&&p.minute<1440&&
          stamp(p.day,p.minute)<=stamp(day,minute)&&typeof p.watered==='boolean');
        a.rows[i][j]={id:p.id,day:p.day,minute:p.minute,watered:p.watered};
      }
    }
    return a;
  }
  // 只在抵达旧景点时尝试。每三天有一次必得，稀有种子也能靠开地获得，不受随机数限制。
  function discover(s){
    const a=s.terrace,i=wild.indexOf(s.place);
    if(!a||i<0||a.found===s.day||s.day%3&&F.chance(s.day,310+i)>.47)return '';
    const n=F.chance(s.day,319+i),id=ids[[.31,.55,.74,.88,.96,1].findIndex(p=>n<p)];
    if(!valid(a.seeds[id]+1))return '';
    a.found=s.day;a.seeds[id]++;
    return id;
  }
  function canOpen(s,i){
    if(i!==s.terrace.open||!valid(i,5))return false;
    const f=fields[i];
    return harvests(s)>=f.harvests&&kinds(s)>=f.kinds&&s.coins>=f.cost&&F.available(s,'wood')>=f.wood;
  }
  function unlock(s,i){
    if(!here(s)||!canOpen(s,i)||!valid(s.terrace.seeds[ids[i]]+1))return false;
    const f=fields[i];
    F.take(s,'wood',f.wood);s.coins-=f.cost;s.terrace.open++;s.terrace.seeds[ids[i]]++;
    F.note(s,'修好了通往'+f.name+'的石阶，口袋里多了一包'+crops[ids[i]].name+'种子。');
    return true;
  }
  function buy(s,id){
    if(!here(s)||!available(s,id)||s.coins<crops[id].price||!valid(s.terrace.seeds[id]+1))return false;
    s.terrace.seeds[id]++;s.coins-=crops[id].price;return true;
  }
  function sow(s,i,j,id){
    if(!here(s)||!opened(s,i)||!valid(j,1)||plantAt(s,i,j)||!ids.includes(id)||!s.terrace.seeds[id])return false;
    s.terrace.seeds[id]--;
    s.terrace.rows[i][j]={id,day:s.day,minute:s.minute,watered:s.weather==='rain'};
    return true;
  }
  function water(s,i,j){
    const p=plantAt(s,i,j);
    if(!here(s)||!p||p.watered||!left(s,p))return false;
    p.watered=true;return true;
  }
  function harvest(s,i,j){
    const p=plantAt(s,i,j),a=s.terrace;
    if(!here(s)||!p||left(s,p))return false;
    const id=p.id,n=p.watered?3:2;
    if(!valid(a.stock[id]+n)||!valid(a.seeds[id]+1)||!valid(a.picked[id]+1)||window.Warehouse&&!Warehouse.room(s,{[id]:n}))return false;
    a.stock[id]+=n;a.picked[id]++;a.seeds[id]++;a.rows[i][j]=null;
    window.Warehouse?.received(s,{[id]:n});
    if(!a.first[id]){
      a.first[id]=s.day;
      F.note(s,'收下第一茬'+crops[id].name+'。'+crops[id].text);
      window.Hearth?.enjoy(s,'first-'+id,3);
    }
    return {id,n};
  }
  // 货郎只收山上的作物。收成和种子分开保管，镇上卖整篓时不会误卖。
  const quote=(s,id)=>ids.includes(id)?Math.round(crops[id].sale*(.86+.28*F.chance(s.day,412+ids.indexOf(id))))+(F.isFair(s)?2:0):0;
  function sell(s,id,n=1){
    if(!here(s)||!ids.includes(id)||!n||!valid(n,s.terrace.stock[id]))return 0;
    return F.settleSale(s,quote(s,id)*n,{[id]:n},()=>{
      window.Warehouse?.consume(s,id,n);s.terrace.stock[id]-=n;
    });
  }
  function trade(s,id){
    if(!here(s)||!ids.includes(id)||!s.terrace.stock[id]||!s.ranch?.stock)return false;
    const pay=crops[id].trade,box=s.ranch.stock;
    if(Object.entries(pay).some(([k,n])=>!valid(box[k]+n)))return false;
    for(const [k,n] of Object.entries(pay))box[k]+=n;
    window.Warehouse?.consume(s,id,1);s.terrace.stock[id]--;
    return true;
  }
  window.Terrace={crops,ids,fields,create,validate,opened,plantAt,progress,stage,left,ripe,harvests,kinds,
    discover,canOpen,unlock,available,buy,sow,water,harvest,quote,sell,trade};
})();
