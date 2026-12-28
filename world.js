// 地点按 1600×900 的绘本坐标标注。画上可点的物体、脚下实际能走的路和地图入口相互独立。
(() => {
  'use strict';
  const F=window.Farm, {clamp}=Air;
  const places={
    cottage:{title:'窗边小屋',desc:'灶台、信箱和一床软被子。',start:[868,672],icon:'house'},
    yard:{title:'我的小院',desc:'去照看菜地，或到鸡舍捡蛋。',start:[471,626],icon:'veggies'},
    brook:{title:'白桦溪桥',desc:'钓台和桥下都能下竿。过桥是小镇。',start:[663,710],icon:'rod'},
    village:{title:'钟楼小镇',desc:'左边买卖食材和种子，右边添置家当。',start:[811,677],icon:'hamper'},
    wood:{title:'松影林',desc:'林间有野菇，左边的清潭里有鱼。',start:[850,557],icon:'mushroom'},
    meadow:{title:'屋后草甸',desc:'苹果树、菜畦和草坡上的小动物。',start:[504,674],icon:'apple'},
    garden:{title:'山坡花园',desc:'门后的石墙挡住北风，能看见镇上的钟楼。',start:[733,657],icon:'blossom'}
  };
  const plots=[[781,519],[945,519],[1109,519],[759,678],[945,678],[1131,678],
    [640,522],[814,522],[631,679],[824,679]];
  // 桥面和钓台的落脚点，按远近改变角色比例。
  const bridge=[[1410,543],[1416,491],[1364,403],[1273,329],[1189,304],[1119,318]];
  const dock=[[164,603],[157,531],[246,491],[320,460]];
  const starts={
    cottage:{yard:[1412,634]},
    yard:{cottage:[342,537],brook:[862,422],meadow:[572,455]},
    brook:{village:[1410,555],yard:[659,683],wood:[284,630]},
    village:{brook:[807,678]},
    wood:{meadow:[873,423],brook:[1297,552],garden:[729,756]},
    garden:{wood:[315,526]},
    meadow:{wood:[854,437],yard:[486,708]}
  };
  const arrival=(from,to)=>starts[to]?.[from]||places[to].start;
  const options={
    cottage:[
      ['cook','','厨房','pan',181,294,351,599,[0,140,420,557]],
      ['table','','餐桌','scrambled',773,353,793,598,[576,354,995,563]],
      ['bed','','休息','bed',1259,318,1179,579,[1050,303,1485,547]],
      ['travel','yard','出门','veggies',1491,417,1476,586,[1486,114,1600,577]],
      ['mail','','来信','mail',507,267,557,588,[425,191,566,365]]
    ],
    yard:[
      ['travel','cottage','进屋','house',202,216,313,537,[0,105,390,460]],
      ['travel','meadow','去屋后','apple',544,315,555,448,[420,156,671,419]],
      ['travel','brook','去溪桥','rod',872,270,873,419,[703,146,1050,420]],
      ['coop','','鸡舍','egg',1424,256,1211,600,[1311,182,1565,486]],
      ['sit','','','bench',320,382,376,513,[266,322,369,456]]
    ],
    brook:[
      ['fish','dock','白桦钓台','float',240,390,164,603,[73,368,474,552]],
      ['fish','bridge','桥下回湾','rod',1011,450,985,597,[480,372,1216,559]],
      ['travel','village','过桥赶集','hamper',1328,247,1410,543,[1065,122,1570,511]],
      ['travel','wood','去松影林','mushroom',166,641,175,655,[0,577,137,779]],
      ['travel','yard','回小院','house',818,773,765,786,[695,769,885,900]]
    ],
    wood:[
      ['fish','pool','松影潭','rod',354,385,442,559,[139,316,546,503]],
      ['travel','meadow','回草甸','apple',849,311,852,426,[704,165,1017,410]],
      ['sit','','歇脚','bench',1175,279,1149,464,[1067,298,1284,407]],
      ['travel','garden','山坡花园','blossom',708,785,718,754,[598,747,836,900]],
      ['travel','brook','去溪桥','float',1417,484,1392,589,[1407,438,1600,625]]
    ],
    garden:[
      ['travel','wood','回松影林','mushroom',285,277,291,493,[165,215,415,470]],
      ['garden','','苹果树','blossom',786,333,735,609,[695,235,902,537]]
    ],
    meadow:[
      ['travel','wood','去松影林','mushroom',842,296,860,444,[697,194,1010,430]],
      ['pig','','猪窝','pig',1184,364,1104,640,[1003,329,1380,622]],
      ['travel','yard','回小院','house',412,749,449,774,[298,762,531,900]]
    ],
    village:[
      ['shop','sell','果蔬食铺','veggies',327,253,351,633,[48,196,678,518]],
      ['shop','build','木匠铺','axe',1284,257,1170,617,[1068,191,1570,514]],
      ['shop','livestock','禽畜集','chick',764,377,740,563,[690,289,887,465]],
      ['travel','brook','回溪桥','rod',499,744,538,785,[313,747,657,900]],
      ['clock','','','alarm',987,245,965,545,[898,128,1061,441]]
    ]
  };
  const buildings={
    kennel:[456,512,151],wheelbarrow:[1208,429,133],lantern:[1005,409,103],well:[624,430,143],roseGate:[873,407,217],
    hive:[349,487,124],picnic:[355,686,196],greenhouse:[508,429,218]
  };
  function signs(s){
    const list=options[s.place].map(([kind,arg,label,icon,x,y,fx,fy,rect])=>({kind,arg,label,icon,x,y,fx,fy,rect,key:kind+'-'+arg}));
    if(s.place==='garden'&&window.Garden){
      const G=window.Garden,q=list[1];
      q.icon=G.tree(s);q.label=s.garden.planted?'苹果树':'种一棵树';
      if(s.garden.planted)list.push({kind:'treeBook',arg:'',key:'treeBook-',icon:'sign',label:'',x:1391,y:320,fx:1366,fy:475,rect:[1280,279,1504,363]});
      q.y=G.age(s)<0?361:G.age(s)<3?365:G.age(s)<12?237:111;
      if(G.age(s)>=12)q.rect=[592,124,999,537];
      s.garden.layout.forEach((id,i)=>{
        if(!id)return;
        const [x,y]=G.slots[i],w=G.sizes[id];
        list.push({kind:'gardenItem',key:'gardenItem-'+id,arg:id,icon:id,label:'',x,y:y-w,fx:x,fy:y+54,
          rect:[x-w*.55,y-w*1.05,x+w*.55,y+11]});
      });
    }
    if(s.place==='meadow'&&s.cleared<4){
      const [x,y]=plots[6+s.cleared];
      list.push({kind:'clear',label:'开荒',arg:'',icon:'axe',x,y:y-62,fx:x,fy:y+82,key:'clear-',rect:[x-78,y-70,x+78,y+53]});
    }
    for(const p of list){
      if(p.kind==='coop'&&s.eggs)p.label+=' · '+s.eggs;
      if(p.kind==='pig')p.label=!s.sty?'搭猪窝':!s.pig?'接小猪':'小猪';
      if(p.kind==='mail'&&!Life.letters(s).some(m=>!s.lettersRead.includes(m.id)))p.label='';
      if(p.kind==='shop'&&p.arg==='sell'&&F.isFair(s))p.label='赶集日';
    }
    return list;
  }
  const plotRange=s=>s.place==='yard'?[0,6]:s.place==='meadow'?[6,6+s.cleared]:[0,0];
  const bounds={
    yard:[114,421,1481,791],cottage:[105,572,1490,789],wood:[255,405,1425,790],
    brook:[150,564,1484,796],village:[134,501,1462,790],meadow:[177,431,1426,788],garden:[125,462,1456,808]
  };
  function obstacles(s){
    const r=[];
    if(s.place==='yard'){
      r.push([0,0,390,509],[1290,0,1600,497],[688,479,1200,572],[658,633,1233,736]);
      if(s.buildings.includes('kennel'))r.push([393,423,519,505]);
      if(s.buildings.includes('well'))r.push([566,0,683,443]);
    }
    if(s.place==='meadow'){
      if(s.sty)r.push([1026,0,1366,621]);
      if(s.cleared)r.push([550,480,s.cleared>1?906:730,574]);
      if(s.cleared>2)r.push([528,637,s.cleared>3?925:726,736]);
      if(s.buildings.includes('hive'))r.push([284,0,399,471]);
    }
    if(s.place==='garden'){
      r.push([755,425,833,539]);
      if(window.Garden)s.garden.layout.forEach((id,i)=>{
        if(!id)return;
        const [x,y]=window.Garden.slots[i],w=window.Garden.sizes[id]*(id==='lamppost'?.12:.46);
        r.push([x-w,y-49,x+w,y+5]);
      });
    }
    if(s.place==='village')r.push([0,0,647,535],[1081,0,1600,537]);
    if(s.place==='wood')r.push([0,0,552,524],[0,0,310,628],[1260,0,1600,505]);
    if(s.place==='brook')r.push([279,0,1082,576],[0,744,269,900]);
    return r;
  }
  const inside=([x,y],[a,b,c,d])=>x>a&&x<c&&y>b&&y<d;
  const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
  function ground(s,x,y,ob=obstacles(s)){
    const [u,v,r,f]=bounds[s.place];
    let p=[clamp(x,u,r),clamp(y,v,f)];
    for(let pass=0;pass<3;pass++){
      const o=ob.find(b=>inside(p,b));
      if(!o)return p;
      const [a,b,c,d]=o;
      const choices=[[a-1,p[1]],[c+1,p[1]],[p[0],b-1],[p[0],d+1]]
        .filter(([x,y])=>x>=u&&x<=r&&y>=v&&y<=f)
        .sort((a,b)=>dist(a,p)-dist(b,p));
      p=choices.find(q=>ob.every(box=>!inside(q,box)))||choices[0]||places[s.place].start;
    }
    return p;
  }
  // 线段与矩形内区的区间交集。菜畦四角作为绕行候选点。
  function crosses(from,to,box){
    let low=0,high=1;
    for(let i=0;i<2;i++){
      const delta=to[i]-from[i];
      if(Math.abs(delta)<1e-5){if(from[i]<=box[i]||from[i]>=box[i+2])return false;continue}
      const a=(box[i]-from[i])/delta,b=(box[i+2]-from[i])/delta;
      low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));
      if(high<=low)return false;
    }
    return true;
  }
  function route(s,from,dest){
    const ob=obstacles(s), goal=ground(s,...dest,ob),start=ground(s,...from,ob);
    const clear=(a,b)=>!ob.some(o=>crosses(a,b,o));
    if(clear(start,goal))return [goal];
    const points=[start,goal];
    const [u,v,r,f]=bounds[s.place];
    for(const [a,b,c,d] of ob)for(const x of [a-2,c+2])for(const y of [b-2,d+2]){
      if(x<u||x>r||y<v||y>f||ob.some(o=>inside([x,y],o)))continue;
      points.push([x,y]);
    }
    const cost=points.map(()=>Infinity),via=[],done=new Set();
    cost[0]=0;
    for(;;){
      let best=-1;
      cost.forEach((n,i)=>{if(!done.has(i)&&Number.isFinite(n)&&(best<0||n<cost[best]))best=i});
      if(best===1||best<0)break;
      done.add(best);
      points.forEach((p,i)=>{
        if(done.has(i))return;
        const n=cost[best]+dist(points[best],p);
        if(n<cost[i]&&clear(points[best],p)){via[i]=best;cost[i]=n}
      });
    }
    const result=[];
    if(!Number.isFinite(cost[1]))return [start];
    for(let i=1;i>0;i=via[i])result.unshift(points[i]);
    return result;
  }
  // 木板下端和鸡舍门槛。让每只鸡走完自己的路，再让下一只踩上窄窄的坡板。
  const door=[1418,400],ramp=[1371,445],slope=dist(door,ramp);
  class Flock{
    constructor(s){
      this.age=0;this.reset(s);
    }
    reset(s){
      this.hens=s.hens;this.fed=s.fed;this.feast=0;
      const inside=F.roosting(s);
      this.birds=Array.from({length:s.hens+s.chicks.length},(_,i)=>{
        const small=i>=s.hens,j=small?i-s.hens:i,n=j%s.hens;
        const cx=1298+n%2*146+(small?57:0),cy=509+Math.floor(n/2)*110+n%2*36+(small?42+Math.floor(j/s.hens)*59:0);
        const len=slope+dist(ramp,[cx,cy]);
        return {small,n,cx,cy,x:inside?door[0]:cx,y:inside?door[1]:cy,dir:n%2?-1:1,
          size:small?27+(3-s.chicks[j])*5:0,alpha:inside?0:1,at:inside?0:len,len,mode:'idle'};
      });
    }
    update(s,dt){
      if(s.hens!==this.hens||s.hens+s.chicks.length!==this.birds.length)this.reset(s);
      const inside=F.roosting(s);
      this.age+=dt;
      if(s.fed&&!this.fed&&!inside)this.feast=5;
      this.fed=s.fed;
      this.feast=inside?0:Math.max(0,this.feast-dt);
      let first;
      for(const b of this.birds){
        if(inside?b.at===0:b.at===b.len)continue;
        if(!first||(inside?b.at<first.at:b.len>first.len))first=b;
      }
      for(const b of this.birds){
        const prev=b.x;
        if(b===first&&b.at===b.len)b.start=[b.x,b.y];
        if(b===first)b.at=clamp(b.at+(inside?-1:1)*dt*(b.small?147:124),0,b.len);
        if(b.at===0){b.alpha=0;b.start=null;continue}
        b.alpha=Math.min(1,b.at/22);
        if(b.at<b.len){
          const up=b.at<slope,a=up?door:ramp,to=up?ramp:b.start||[b.cx,b.cy];
          const f=up?b.at/slope:(b.at-slope)/(b.len-slope);
          b.x=a[0]+(to[0]-a[0])*f;b.y=a[1]+(to[1]-a[1])*f;
          b.mode='walk';
        }else{
          // 雏鸡与母鸡同一条觅食路线，慢半步。每一家的活动区都留出空隙。
          const phase=Math.max(0,this.age-b.n*1.12-(b.small?.47:0));
          const f=Math.min(1,phase/2),dx=20*Math.sin(phase*.57)*f,dy=9*Math.sin(phase*.82)*f;
          const x=b.cx+dx,y=b.cy+dy;
          b.x+=clamp(x-b.x,-dt*49,dt*49);b.y+=clamp(y-b.y,-dt*49,dt*49);
          b.mode=this.feast?'work':Math.abs(b.x-prev)>dt*6?'walk':'idle';
        }
        if(Math.abs(prev-b.x)>dt*1.6)b.dir=prev<b.x?1:-1;
      }
    }
    hit(x,y){
      return this.birds.some(b=>b.alpha>.25&&Math.abs(b.x-x)<(b.small?30:44)&&Math.abs(b.y-y-(b.small?14:24))<(b.small?29:39));
    }
  }
  window.Valley={Flock,places,signs,plots,plotRange,bridge,dock,arrival,buildings,ground,route,obstacles,crosses};
})();
