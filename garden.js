// 一棵树的时间由种下它的日子决定。六条支线读已有的生活记录，不要求接任务或打卡。
(() => {
  'use strict';
  const F=window.Farm,H=window.Hearth;
  const year=F.yearLength,flowerAge=8,fruitAge=15;
  const paths={
    seat:{title:'和你慢慢走',gift:'橡木长椅',honor:'风的老朋友',where:'dog',go:'去陪小狗',who:'奥托',
      text:['把木头仔细磨过了。下边留了空，正好够一只金毛趴着。','椅子腿边有几道浅浅的白线。前两天我来修门，看见它趴在这儿做梦，爪子跑得飞快。','我在椅背上刻了两行脚印。走到一半，小的那行绕了好大一个圈，又追上大的那行。'],
      use:'坐在树下，等它在脚边睡着。',extra:'看星星时，会有萤火虫在长椅旁发光。'},
    border:{title:'花开到篱边',gift:'一畦蜀葵',honor:'花田的主人',where:'yard',go:'回小院种菜',who:'邻居',
      text:['我把花籽放在了菜籽袋的夹层里。还以为你早就发现了呢。','有一枝花弯到了墙的另一边，路过的人都能闻到香味。摘花时看看根边，还能捡到种子。','集市上有人问我，这里卖不卖你种的花。我说你得去山上看，最好挑一个起风的下午。'],
      use:'每天能从花丛里采一束雏菊。',extra:'摘花时多得一包随季节变化的菜籽。'},
    springPool:{title:'溪流的十种颜色',gift:'石砌清泉',honor:'溪流守望人',where:'spots',go:'选个钓位',who:'老乔',
      text:['第一回带我来这儿的人说，把耳朵贴在石头上能听见水。我也想让你听听。','我问过山下的孩子，都说没见过鱼在水里睡觉。咱俩看见过就好。','旧鱼册该添一张你的画了。我留了两页空白。第一页画那条最难钓的鱼，第二页画你放它走的水面。'],
      use:'泉边能翻鱼册，还能挑水浇好所有菜畦。',extra:'每天第一次打水，石缝里有一片薄荷。'},
    feast:{title:'树下多一双碗筷',gift:'格子布长桌',honor:'山谷的掌勺人',where:'cook',go:'回家下厨',who:'薇拉',
      text:['桌布有块补丁，给花瓶压住就好。今天试试把晚饭搬到外面去吧。','我烤面包的钟快了五分钟。听见它响就动身，刚好赶上第一锅出炉。','今天轮到我洗碗。你再坐一会儿吧。趁大家还没走，数数又有多少人在偷偷掰面包。'],
      use:'可以约邻居们到花园喝茶，随时散席。',extra:'摆茶时每天能带一罐蜂蜜回家。'},
    easel:{title:'草叶后的耳朵',gift:'山坡画架',honor:'林间画师',where:'wild',go:'看林间访客',who:'邻居',
      text:['我也瞧见了。它躲在树后，耳朵还留在外面。画架借给你，画的时候别出声。','野兔趴在画架下，小鹿在啃叶子。我第一次把它们画在同一张纸上。','四张画拼起来，刚好能看见日子是怎么过的。空白的那一角，我打算留给你的金毛。'],
      use:'可以在画架旁留影，翻看每一季的访客。',extra:'天亮到傍晚，野兔和小鹿会结伴出现。'},
    lamppost:{title:'从第一篮到庄园',gift:'藤蔓双灯',honor:'钟楼集市的老熟人',where:'quotes',go:'看今日行情',who:'奥托',
      text:['你第一次背着篓子来，我听见里头的东西滚了一路。以后晚归，就看这盏灯。','山下那段路我也挂了灯。你从园子往回走，能看见它们一盏接一盏地亮。','那天我问摊主们手艺是跟谁学的。好几个人都指了指你家的方向。'],
      use:'晚上灯会自己亮，灯下可以看行情、去赶集。',extra:'在园里点灯，树上也会亮起一串暖灯。'}
  };
  const ids=Object.keys(paths);
  const wild=['hare','deer'];
  const slots=[[473,497],[1101,497],[1344,565],[214,675],[485,750],[1225,750]];
  const slotNames=['左墙边','右墙边','白桦下','门前草地','左前坡','右前坡'];
  const sizes={seat:179,border:151,feast:196,easel:137,lamppost:194,springPool:171};
  const zero=()=>Object.fromEntries(ids.map(id=>[id,0]));
  const count=list=>list.filter(Boolean).length;
  const create=()=>({
    name:'',planted:0,ribbon:'',first:0,bloom:0,fruit:0,lastApple:0,letter:'',opened:0,
    host:0,quiet:0,lastRest:0,badge:'',pages:zero(),layout:slots.map(()=>''),hare:[0,0,0,0],deer:[0,0,0,0]
  });
  const clean=(str,n)=>Array.from(String(str??'').trim().replace(/[<>\u0000-\u001f\u007f-\u009f]/g,'')).slice(0,n).join('').trim();
  function validate(a,day){
    const g=create();
    const check=ok=>{if(!ok)throw Error('花园里的这一页没有保存完整。')};
    const date=d=>Number.isInteger(d)&&d>=0&&d<=day;
    check(a&&typeof a.name==='string'&&clean(a.name,10)===a.name&&typeof a.letter==='string'&&clean(a.letter,60)===a.letter);
    for(const k of ['planted','first','bloom','fruit','lastApple','opened','host','lastRest','quiet']){
      check(date(a[k]));g[k]=a[k];
    }
    check(!!a.name===!!g.planted&&!!a.letter===!!g.planted&&!!g.lastRest===!!g.quiet&&g.quiet<=g.lastRest);
    check(['','sun','sky','rose'].includes(a.ribbon)&&(!a.ribbon||g.planted&&day-g.planted>=3));
    check(!g.first||g.planted&&g.first-g.planted>=flowerAge);
    check(g.first?g.bloom>=g.first:!g.bloom);
    check(!g.fruit||g.first&&g.fruit>=g.first&&g.fruit-g.planted>=fruitAge);
    check(g.fruit?g.lastApple>=g.fruit:!g.lastApple);
    check(!g.opened||g.planted&&g.opened-g.planted>=year);
    check(a.pages&&Array.isArray(a.layout)&&a.layout.length===slots.length);
    for(const id of ids){
      const n=a.pages[id];
      check(Number.isInteger(n)&&n>=0&&n<=3);g.pages[id]=n;
    }
    check(a.badge===''||ids.includes(a.badge)&&g.pages[a.badge]===3);
    const items=a.layout.filter(k=>k!=='');
    check(items.every(k=>ids.includes(k)&&g.pages[k])&&new Set(items).size===items.length);
    check(!g.host||g.first&&g.host>=g.first||g.pages.feast);
    for(const id of wild){
      check(Array.isArray(a[id])&&a[id].length===4&&a[id].every((d,i)=>date(d)&&(!d||F.historicSeason(d,i))));
      g[id]=a[id].slice();
    }
    return {...g,name:a.name,letter:a.letter,ribbon:a.ribbon,badge:a.badge,layout:a.layout.slice()};
  }
  const age=s=>s.garden.planted?s.day-s.garden.planted:-1;
  const party=s=>s.garden.host===s.day;
  const guestsFree=s=>!s.guest&&!window.Friends.festival(s)&&!window.Friends.together(s)&&!window.Friends.visitor(s);
  const blooming=s=>s.garden.bloom===s.day||s.garden.first&&F.season(s.day)===3;
  function tree(s){
    if(age(s)<0)return 'sign';
    if(age(s)<3)return 'sapling';
    if(age(s)<flowerAge)return 'youngTree';
    if(blooming(s))return 'blossom';
    if(!s.garden.first)return F.season(s.day)===2?'snowTree':'greenTree';
    return ['greenTree','redTree','snowTree','blossom'][F.season(s.day)];
  }
  function title(s){
    const g=s.garden;
    if(!g.planted)return '松林尽头的旧门';
    if(age(s)>=year&&!g.opened)return '寄给自己的信到了';
    if(!g.first&&age(s)>=flowerAge)return '花苞在等你';
    if(!g.fruit&&age(s)>=fruitAge)return '枝头第一颗苹果';
    if(!g.ribbon&&age(s)>=3)return '风里的小布条';
    return g.name+' · '+(age(s)+1)+' 天';
  }
  function plant(s,name,letter){
    if(s.place!=='garden'||s.garden.planted)return false;
    const g=s.garden;
    g.planted=s.day;
    g.name=clean(name,10)||'晚风花园';
    g.letter=clean(letter,60)||'一年后的我，还记得今天把树种在这里的心情吗？';
    F.record(s,'oldTree','和'+s.dog+'在'+g.name+'种下一棵苹果树，把信藏进了石墙里。');
    return true;
  }
  function tie(s,color){
    if(s.place!=='garden'||age(s)<3||!['sun','sky','rose'].includes(color))return false;
    s.garden.ribbon=color;
    F.record(s,'treeBow','把布条系在树上。风有了颜色。');return true;
  }
  function gather(s,on){
    if(s.place!=='garden'||on&&(!guestsFree(s)||!s.garden.first&&!s.garden.layout.includes('feast')))return false;
    if(on&&!party(s)){
      F.note(s,'老乔抱来一只茶壶，大家在树下坐了好久。');
      if(s.garden.pages.feast>=2&&s.garden.layout.includes('feast')&&(!window.Warehouse||Warehouse.room(s,{honey:1}))&&F.addOnce(s.finds,'gardenHoney')){
        s.bag.honey++;window.Warehouse?.received(s,{honey:1});
      }
    }
    s.garden.host=on?s.day:0;
    return true;
  }
  function flower(s,withFriends){
    const g=s.garden;
    if(s.place!=='garden'||age(s)<flowerAge||withFriends&&!guestsFree(s))return false;
    if(!g.first){
      g.first=s.day;
      F.record(s,'firstBlossom','在'+g.name+'等到了第一树花。'+s.dog+'打了个喷嚏，鼻尖沾了片花瓣。');
    }
    g.bloom=s.day;gather(s,withFriends);
    H.enjoy(s,'firstBloom',8);return true;
  }
  function apple(s,share){
    if(s.place!=='garden'||!s.garden.first||age(s)<fruitAge||s.garden.lastApple===s.day)return false;
    const pack={apple:share?1:2};
    if(window.Warehouse&&!Warehouse.room(s,pack))return false;
    const g=s.garden;
    if(!g.fruit)g.fruit=s.day;
    g.lastApple=s.day;
    s.bag.apple+=pack.apple;window.Warehouse?.received(s,pack);
    if(share){
      const id=F.friends[(s.day-g.fruit)%4];
      s.bonds[id]++;
      F.note(s,'把一颗熟苹果留给'+F.friend(s,id)+'，另一颗收进仓库。');
    }
    F.record(s,'gardenFruit','小时候只有一掌高的树，结出了第一对苹果。');
    return true;
  }
  function open(s){
    if(s.place!=='garden'||age(s)<year||s.garden.opened)return false;
    s.garden.opened=s.day;
    F.record(s,'treeLetter','拆开种树那天的信。门背后多了一道我的刻痕，底下是'+s.dog+'的爪印。');
    return true;
  }
  function rest(s){
    const g=s.garden;
    if(g.lastRest!==s.day){g.lastRest=s.day;g.quiet++}
  }
  function visitors(s){
    if(s.place!=='garden'||party(s)||s.minute<300||s.minute>=1230)return [];
    if(s.garden.pages.easel>=2)return wild;
    return [s.minute<975?'hare':'deer'];
  }
  function sketch(s,id){
    if(!visitors(s).includes(id))return false;
    const i=F.season(s.day);
    if(s.garden[id][i])return false;
    s.garden[id][i]=s.day;
    F.note(s,'画下了'+F.seasonName(s.day)+'的'+(id==='hare'?'野兔。它的耳朵比画纸还长。':'小鹿。它抬头看了我一眼。'));
    H.enjoy(s,'sketch',3);return true;
  }
  // 每条路三封信。门槛取累计且不会倒退的数据，放流、旧版已完成的记录都算。
  const goal=(label,n,target)=>({label,n,target,done:n>=target});
  function milestones(s,id){
    const g=s.garden,steps=(label,n,values)=>values.map(v=>[goal(label,n,v)]);
    switch(id){
      case 'seat':return [
        [goal('陪小狗玩',s.pet,1),goal('歇脚的日子',g.quiet,1)],
        [goal('和小狗的四季画片',count(s.keepsakes),2),goal('歇脚的日子',g.quiet,5)],
        [goal('和小狗的四季画片',count(s.keepsakes),4),goal('歇脚的日子',g.quiet,15)]];
      case 'border':return steps('收成的菜畦',s.harvests,[3,30,120]);
      case 'springPool':return [
        [goal('抛竿',s.casts,3)],
        [goal('鱼册里的种类',count(Object.values(s.fishBest)),5),goal('放流',s.released,12)],
        [goal('鱼册里的种类',count(Object.values(s.fishBest)),10),goal('放流',s.released,40)]];
      case 'feast':return [1,5,12].map((n,i)=>[goal('试过的食谱',s.recipes.length,n),goal('和朋友一起吃饭',Object.values(s.shared).reduce((a,b)=>a+b),[1,4,15][i])]);
      case 'easel':return steps('不同季节的访客画',count(g.hare)+count(g.deer),[1,2,8]);
      case 'lamppost':return [1,4,8].map((n,i)=>[goal('添置的家当',s.buildings.length,n),goal('累计卖出金币',s.sold,[25,350,1600][i])]);
      default:return [];
    }
  }
  const ready=(s,id)=>ids.includes(id)&&!!milestones(s,id)[s.garden.pages[id]]?.some(k=>k.done);
  function read(s,id){
    if(!ready(s,id))return false;
    const g=s.garden,p=paths[id],n=++g.pages[id];
    if(n===1){
      const spot=g.layout.indexOf('');
      if(spot>=0)g.layout[spot]=id;
    }
    if(n===3)g.badge=id;
    F.note(s,n===3?'从今天起，朋友们叫我「'+p.honor+'」。':n===1?'收到了'+p.who+'送来的'+p.gift+'。':p.who+'又来信了。'+p.extra);
    return true;
  }
  function arrange(s,id,index){
    const g=s.garden;
    if(s.place!=='garden'||!ids.includes(id)||!g.pages[id]||!Number.isInteger(index)||index< -1||index>=slots.length)return false;
    const old=g.layout.indexOf(id);
    if(old===index)return false;
    if(old>=0)g.layout[old]=index<0?'':g.layout[index];
    if(index>=0)g.layout[index]=id;
    return true;
  }
  function collect(s,id){
    if(s.place!=='garden'||!s.garden.layout.includes(id))return false;
    const extra=s.garden.pages[id]>1;
    if(id==='border'){
      if(window.Warehouse&&!Warehouse.room(s,{daisies:1}))return false;
      if(!F.addOnce(s.finds,'gardenFlower'))return false;
      s.bag.daisies++;window.Warehouse?.received(s,{daisies:1});
      if(extra)s.seeds[F.crops[F.season(s.day)]]++;
      return true;
    }
    if(id==='springPool'){
      const fresh=extra&&(!window.Warehouse||Warehouse.room(s,{mint:1}))&&F.addOnce(s.finds,'gardenMint');
      if(fresh){s.bag.mint++;window.Warehouse?.received(s,{mint:1})}
      let n=0;
      for(const p of s.plots)if(p&&!p.watered&&!F.ripe(p)){p.watered=true;n++}
      return {fresh,n};
    }
    return false;
  }
  window.Garden={paths,ids,slots,slotNames,sizes,wild,year,flowerAge,fruitAge,create,validate,age,party,guestsFree,blooming,tree,title,plant,tie,gather,flower,
    apple,open,rest,visitors,sketch,milestones,ready,read,arrange,collect};
})();
