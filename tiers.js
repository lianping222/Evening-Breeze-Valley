// 修缮册。只记录额外的修缮和领取日，房子是否存在仍由各自原来的建造记录决定。
(() => {
  'use strict';
  const F=window.Farm,H=window.Hearth,R=window.Ranch,M=window.Workshop;
  const groups={home:'家和老朋友',yard:'院里与草甸',castle:'城堡',street:'工坊街'};
  const plans=Object.create(null),limit=100000000;
  const numeral=['未建','Ⅰ','Ⅱ','Ⅲ','Ⅳ'];
  function add(id,group,name,icon,go,text,coins,local,finish,gift){
    plans[id]={name,icon,group,go,text,coins,local,finish,gift};
  }
  add('cottage','home','窗边小屋','house',['travel','cottage'],'把灶台砌宽一点，窗下添一只放早餐的柜子。',38,{egg:2},{cloth:4,bun:3},{flour:1,milk:1});
  add('coop','home','牧场鸡舍','coop',['seeCoop'],'换掉松动的窝板，让刚下的蛋沿着软草滚进小篮。',32,{maize:2},{wheat:5,cloth:3},{egg:1});
  add('sty','home','牧场猪窝','pigHouse',['seePig'],'栅栏往林边挪几步，猪鼻子总能拱出几朵菌子。',56,{carrot:3},{pumpkin:3,wool:4},{mushroom:1});
  add('boathouse','home','星镜湖老船屋','boat',['lake'],'修好漏雨的木屋顶，湖边的渔夫会把早上的收成放在檐下。',115,{shell:1},{cloth:6,cheese:4},{carp:1});
  add('garden','home','山坡花园','blossom',['garden'],'把石墙边的空地留给树根，让枝条向有阳光的地方伸。',96,{daisies:3},{lavender:3,honey:6},{apple:2});

  const yard=(id,text,coins,local,finish,gift)=>add(id,'yard',id==='kennel'?'金毛的小窝':H.items[id].name,id,['toMarket','build'],text,coins,local,finish,gift);
  yard('kennel','门边添一个小格，刚好能放下金毛从林子里叼回来的细树枝。',35,{carrot:1},{cloth:3,wool:4},{wood:1});
  yard('wheelbarrow','把车底松动的木板钉牢。雏菊开得再满，也能稳稳地推回来。',45,{daisies:2},{sunflower:4,sachet:3},{daisies:2});
  yard('hive','把蜂箱架高，留条窄缝，方便清早来取蜜。',71,{apple:3},{lavender:4,sunflower:5},{honey:2});
  yard('lantern','擦亮路灯的玻璃。晚归的邻居会在灯下留一束新鲜薄荷。',44,{mint:2},{sachet:4,cloth:2},{mint:2});
  yard('well','水井接出一根细水管，浇透井边刚种下的一小排胡萝卜。',63,{carrot:3},{wheat:6,wool:5},{carrot:2});
  yard('roseGate','把花架往上搭，让枝条越过拱门，给蜜蜂多留一点地方。',72,{daisies:3},{rose:2,sachet:3},{honey:1,daisies:1});
  yard('picnic','垫子加一层防潮衬里，再缝一只装野果的口袋。',38,{berry:2},{cloth:4,jam:3},{berry:2});
  yard('greenhouse','补上南边那块玻璃。冬天也能给草莓留一个暖和的角落。',93,{strawberry:2},{grape:3,rose:2},{strawberry:1});

  const castle=(id,text,coins,local,finish,gift)=>add(id,'castle',R.plans[id].name,id,['castlePlan',id],text,coins,local,finish,gift);
  castle('hall','新添一张长桌。开会或办舞会时，镇上愿意多付一笔租金。',230,{wool:4},{cloth:12,cheese:6},{coins:28});
  castle('tower','塔上安一架滑轮，采石场的车夫卸起石头来轻松多了。',151,{stone:5},{wool:6,cloth:6},{stone:3});
  castle('windmill','给风叶换上结实的帆布，磨完面粉还能顺手磨些饲料。',125,{maize:4},{wheat:12,cloth:7},{grain:2});
  castle('inn','修好阁楼的两扇窗，再添一张小床。旅人出门前会把房钱交给掌柜。',168,{milk:4},{bun:8,jam:5},{coins:18});
  castle('glass','沿窗台接一排小花盆，番茄会顺着垂下来的绳子爬。',118,{tomato:4},{rose:3,grape:5},{tomato:2});
  castle('chapel','给钟楼装上更牢的檐梁。木匠会把多备的梁木送到牧场。',210,{brick:6},{cloth:8,sachet:6},{beam:2});

  const shop=(id,text,coins,local,finish,gift)=>add(id,'street',M.plans[id].name,id,['shopfront',id],text,coins,local,finish,gift);
  shop('dairy','地窖新添一排木架，最靠里的那层专门留给慢慢熟成的奶酪。',105,{milk:4},{cheese:8,honey:4},{cheese:1});
  shop('loom','把旧织机的梭子磨得光滑。省下的好布卷起来，放进成品柜。',123,{wool:3},{cloth:7,sachet:5},{cloth:1});
  shop('bakery','新炉膛的角落还能放下一小盘面包。',114,{flour:4},{bun:9,jam:4},{bun:1});
  shop('pavilion','添一套喝茶的石桌凳。来纳凉的人常会从家里带些牛奶来。',98,{daisies:3},{cloth:5,lavender:4},{milk:2});
  shop('fountain','清理池底的石槽，水流过的地方有闪闪发亮的小贝壳。',137,{shell:2},{rose:3,sachet:4},{shell:1});
  shop('pergola','把花枝编进木格。每次修剪，留下的花瓣都能缝进香囊。',158,{honey:3},{rose:4,cloth:6},{sachet:1});

  shop('patisserie','开一扇能看见山坡的窗，蛋糕放在窗边等凉，每一层都留一勺奶油。',132,{egg:3},{honey:5,flour:6},{flour:2,milk:1});

  const ids=Object.keys(plans),zero=()=>Object.fromEntries(ids.map(k=>[k,0]));
  const create=()=>({extra:zero(),taken:zero()});
  const known=k=>typeof k==='string'&&Object.hasOwn(plans,k);
  const valid=(n,cap)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  function owned(s,id){
    if(!known(id))return false;
    if(id==='cottage'||id==='coop')return true;
    if(id==='sty')return s.sty;
    if(id==='boathouse')return !!s.lake.opened;
    if(id==='garden')return !!s.garden.planted;
    if(plans[id].group==='yard')return s.buildings.includes(id);
    if(plans[id].group==='castle')return R.castle(s).includes(id);
    return M.built(s,id);
  }
  const level=(s,id)=>owned(s,id)?1+(s.tiers?.extra?.[id]||0):0;
  function validate(raw,s){
    const a=create(),check=ok=>{if(!ok)throw Error('修缮册里的记录不完整。')};
    check(raw&&raw.extra&&raw.taken);
    for(const id of ids){
      const n=raw.extra[id],day=raw.taken[id];
      check(valid(n,3)&&valid(day,s.day)&&(!n||owned(s,id))&&(!day||n>0));
      if(day){
        if(plans[id].group==='street')check(day>=s.workshop.opened[id]);
        if(id==='boathouse')check(day>=s.lake.opened);
        if(id==='garden')check(day>=s.garden.planted);
      }
      a.extra[id]=n;a.taken[id]=day;
    }
    const copy={...s,tiers:a};
    for(const id of M.stations){
      const current=level(copy,id);
      check(M.pending(copy,id)<=M.capacity(copy,id)&&s.workshop.jobs[id].every(j=>j.tier<=current));
    }
    return a;
  }
  // 每档都要更多金币和木料。第二步加砌砖石，最后一步还要用工坊或山坡的出产。
  function price(id,to){
    if(!known(id)||![2,3,4].includes(to))return null;
    const q=plans[id],i=to-2,n=[1,2,4][i];
    const cost={coins:q.coins*[1,3,7][i]+(i===2?40:0),wood:[4,9,18][i]};
    const merge=(items,times=1)=>{
      for(const [k,v] of Object.entries(items))cost[k]=(cost[k]||0)+v*times;
    };
    merge(q.local,n);
    if(i===1)merge({brick:6,stone:5});
    if(i===2){merge({brick:17,stone:14,beam:9});merge(q.finish)}
    return cost;
  }
  const cost=(s,id)=>price(id,level(s,id)+1);
  const amount=M.amount;
  const canImprove=(s,id)=>!!cost(s,id)&&M.afford(s,cost(s,id));
  function improve(s,id){
    const bill=cost(s,id);
    if(!bill||!M.spend(s,bill))return false;
    s.tiers.extra[id]++;
    F.note(s,'修缮册 · '+plans[id].name+'升到 '+numeral[level(s,id)]+' 级。'+plans[id].text);
    return true;
  }
  const bonus=(id,n)=>!known(id)||![2,3,4].includes(n)?{}:
    Object.fromEntries(Object.entries(plans[id].gift).map(([k,v])=>[k,v*(n-1)]));
  const due=(s,id)=>level(s,id)>1&&s.tiers.taken[id]!==s.day;
  const ready=s=>ids.filter(id=>due(s,id)).length;
  const parcel=(s,id)=>due(s,id)?bonus(id,level(s,id)):{};
  function basket(s,id){
    const pack={};
    for(const k of id===undefined?ids:[id]){
      for(const [key,n] of Object.entries(parcel(s,k)))pack[key]=(pack[key]||0)+n;
    }
    return pack;
  }
  function location(s,k){
    if(k==='grain')return [s.granary,'stock'];
    return [k==='coins'?s:R.resources.includes(k)?s.ranch.stock:M.products.includes(k)?s.workshop.stock:s.bag,k];
  }
  // 原建筑已有的收获保持原样。这里仅领额外的礼物，按建筑记日，改名、搬家和当天再升级都不能重复拿。
  function collect(s,id){
    const pack=basket(s,id),entries=Object.entries(pack);
    if(!entries.length||entries.some(([k,n])=>{
      const [box,key]=location(s,k);return !valid(box[key]+n,limit);
    }))return false;
    for(const [k,n] of entries){
      const [box,key]=location(s,k);box[key]+=n;
    }
    for(const k of id===undefined?ids:[id])if(due(s,k))s.tiers.taken[k]=s.day;
    return pack;
  }
  window.Tiers={plans,groups,ids,numeral,create,validate,owned,level,price,cost,amount,canImprove,
    improve,bonus,due,ready,parcel,basket,collect};
})();
