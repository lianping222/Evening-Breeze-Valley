// 《晚风谷》装进背篓的收成、庄园添置、餐桌上的好心情。
(() => {
  'use strict';
  const F=window.Farm;
  const items={
    kennel:{name:'六一的小窝',price:16,wood:1,place:'yard',text:'把软垫放在门旁。玩累了，它会跑回来打盹。'},
    wheelbarrow:{name:'向日葵花车',price:18,wood:0,place:'yard',text:'给菜地旁边添一车阳光。'},
    hive:{name:'蜂箱',price:32,wood:2,place:'meadow',text:'放在苹果树下，每天能取一罐蜂蜜。'},
    lantern:{name:'门边的路灯',price:26,wood:1,place:'yard',text:'入夜自动点亮，晚归时远远就能看见。'},
    well:{name:'石砌水井',price:39,wood:3,place:'yard',text:'打一次水，就能浇好小院和屋后的菜。'},
    roseGate:{name:'蔷薇花门',price:46,wood:3,place:'yard',text:'出门时多走两步，从垂下来的花枝底下穿过去。'},
    picnic:{name:'野餐垫',price:24,wood:0,place:'meadow',text:'摊在草坡。带上小狗，在果树下歇一会儿。'},
    greenhouse:{name:'玻璃暖房',price:68,wood:4,place:'meadow',text:'清晨窗边结出一袋新种子，记得来收。'}
  };
  const ids=Object.keys(items);
  const buildingName=(s,k)=>k==='kennel'?s.dog+'的小窝':items[k]?.name;
  function build(s,id){
    if(!ids.includes(id)||s.buildings.includes(id))return false;
    const b=items[id];
    // 预留的物品留在家里，买东西或交换时不动它们。
    if(s.coins<b.price||F.available(s,'wood')<b.wood)return false;
    s.coins-=b.price;
    if(b.wood)F.take(s,'wood',b.wood);
    s.buildings.push(id);
    F.note(s,'给自己的庄园添了'+buildingName(s,id)+'。');
    return true;
  }
  function collect(s,id){
    if(!s.buildings.includes(id))return false;
    if(id==='hive'&&!s.pickedHoney){
      if(window.Warehouse&&!Warehouse.room(s,{honey:1}))return false;
      s.pickedHoney=true;s.bag.honey++;
      window.Warehouse?.received(s,{honey:1});
      F.record(s,'hive','刚取的蜂蜜还带着苹果花的香味。');return 'honey';
    }
    if(id==='greenhouse'&&!s.finds.includes('greenhouse')){
      s.finds.push('greenhouse');
      const k=F.crops[Math.floor(F.chance(s.day,303)*F.crops.length)];s.seeds[k]+=2;s.seedParcel=true;
      return k;
    }
    if(id==='well'){
      let n=0;
      for(const p of s.plots)if(p&&!p.watered&&!F.ripe(p)){p.watered=true;n++}
      return n;
    }
    return false;
  }
  function basket(s){
    const pack=window.Haul?.list(s),n=id=>pack?pack[id]:F.available(s,id);
    const ids=F.ids.filter(id=>n(id)>0);
    const goods=[];
    if(s.seedParcel&&F.crops.some(id=>s.seeds[id]>0))goods.push('seedBag');
    if(ids.includes('wood'))goods.push('wood');
    const other=ids.filter(id=>id!=='wood');
    other.sort((a,b)=>n(b)-n(a));
    for(const id of other)goods.push(id);
    if(!goods.length)return goods;
    const count=ids.reduce((sum,k)=>sum+n(k),0)+Number(goods[0]==='seedBag');
    return Array.from({length:Math.min(3,count)},(_,i)=>goods[i%goods.length]);
  }
  // 心情围绕平常值 60 缓和变化。小动作每天只算一次，无打卡或饥饿惩罚。
  const moodName=s=>s.mood>=91?'心花怒放':s.mood>=78?'喜滋滋':s.mood>=66?'舒心':s.mood>=52?'自在':'有点倦';
  function enjoy(s,key,amount){
    if(!F.addOnce(s.dayJoy,key))return false;
    s.mood=Math.min(100,s.mood+amount);return true;
  }
  function craving(s){
    if(s.day===1)return 'scrambled';
    if(s.weather==='rain')return F.snow(s)?'honeyMilk':'creamy';
    return ['stew','pie','tart','rolls','braised','chowder','cordial','toast','chop'][(s.day-1)%9];
  }
  const treats=[
    {id:'wreath',title:'一朵花落在耳朵上',text:s=>s.dog+'挨着你的脚打了个滚。再抬起头，耳朵上多了一朵白雏菊。',item:'daisies'},
    {id:'lanterns',title:'跟着亮光回家',text:()=> '打开窗，几只萤火虫晃晃悠悠，落在了小院的篱笆边。它们似乎很喜欢这里。',item:'honey'},
    {id:'flowers',title:'一束没署名的花',text:()=> '开门时碰倒了一把旧水壶。里面插着粉色郁金香，旁边还放着一瓶牛奶。',item:'milk'},
    {id:'lucky',title:'餐巾里藏着一粒种子',text:()=> '打开餐巾，小小的种子滚到手心。正好，还空着一块地。',item:'strawberry',seed:true}
  ];
  function taste(s,id,random=Math.random){
    const again=s.menu.filter(d=>d===id).length;
    const want=id===craving(s);
    const combo=s.menu.length>0&&!again;
    const familiar=!again&&s.yesterday.includes(id);
    const light=['cordial','honeyMilk'].includes(id);
    const warm=s.weather==='rain'&&['stew','chowder','creamy','honeyMilk'].includes(id);
    const n=again>=2?-3:again===1?1:(light?4:8)+(want?9:0)+(combo?5:0)+(warm?4:0)-(familiar?3:0);
    const reason=again>=2?'连吃几回，有点想换换口味了。':again?'还是熟悉的味道。':
      want?'正好是今天最想吃的。':combo?'换个口味，也很合胃口。':warm?'天气凉，吃点热乎的很舒服。':
      familiar?'昨天还在惦记这一口。':light?'喝下去，心也静下来了。':'吃了一顿家常饭。';
    s.menu.push(id);if(s.menu.length>8)s.menu.shift();
    s.mood=Math.max(42,Math.min(100,s.mood+n));
    let surprise=null;
    if(!s.hiddenGift&&s.mood>=74&&!again){
      s.luck=Math.min(50,s.luck+1);
      if(s.luck>=3||random()<.22+(s.mood-74)/65){
        s.luck=0;s.hiddenGift=true;
        const fresh=treats.filter(k=>!s.delights.includes(k.id));
        surprise=fresh.length?fresh[Math.floor(random()*fresh.length)]:treats[3];
        F.addOnce(s.delights,surprise.id);
        if(surprise.seed)s.seeds[surprise.item]+=2;
        else s.bag[surprise.item]++;
        F.note(s,surprise.title+'。'+surprise.text(s));
      }
    }
    return {reason,surprise,n};
  }
  // 平常的动作就能留下一张画，错过这一季可以等来年。日期跟着各自的存档走。
  const seasons=[
    {id:'summer',season:'夏',key:'porch',name:'第一盏小灯',place:'yard',item:'lantern',
      hint:'晴朗夏夜，和它靠着门廊看一会儿萤火虫。',action:'去门廊坐坐',
      words:dog=>'我把油灯往里挪了挪。'+dog+'把下巴搁在爪子上。草丛里有一盏更小的灯，一直飞到它鼻尖。'},
    {id:'autumn',season:'秋',key:'apple',name:'滚远的苹果',place:'meadow',item:'apple',
      hint:'秋日的草甸有落果，和它去捡一颗苹果。',action:'一起捡苹果',
      words:dog=>'捡起一颗苹果，另一颗又滚走了。'+dog+'压低身子，等着它也跳起来。'},
    {id:'winter',season:'冬',key:'ball',name:'雪里的脚印',place:'yard',item:'dog',
      hint:'冬天到屋外扔个球，等它从雪地里跑回来。',action:'去院里扔球',
      words:dog=>'球掉进雪里，连我都找不到了。'+dog+'一头扎进去。回来时，鼻尖上顶着一小堆雪。'},
    {id:'spring',season:'春',key:'daisies',name:'送你一朵花',place:'meadow',item:'daisies',
      hint:'苹果树开花的时候，去草甸采一束雏菊。',action:'一起找雏菊',
      words:dog=>'本来想把花插在窗台。'+dog+'正好抬起头，我就挑了一朵，轻轻别在它耳边。'}
  ];
  const unread=(s,i)=>s.keepsakes[i]>0&&!s.lettersRead.includes('keepsake-'+i);
  function remember(s,what){
    const i=F.season(s.day),m=seasons[i];
    if(s.keepsakes[i]||m.key!==what)return false;
    if(i===2?s.place==='cottage':s.place!==m.place)return false;
    if(i===0&&(s.minute<1110||s.weather!=='sun'))return false;
    s.keepsakes[i]=s.day;
    F.note(s,m.words(s.dog));
    enjoy(s,'keepsake',4);
    return true;
  }
  window.Hearth={seasons,unread,remember,items,ids,buildingName,build,collect,basket,moodName,enjoy,craving,taste};
})();
