// 地点按 1600×900 的绘本坐标标注。画上可点的物体、脚下实际能走的路和地图入口相互独立。
(() => {
  'use strict';
  const F=window.Farm, {clamp}=Air;
  const places={
    coast:{title:'白帆渡口',desc:'潮池藏在右边的礁石后。到栈桥乘船，或去海景旅店看日落。',start:[786,698],icon:'boat'},
    works:{title:'山麓工场',desc:'沿河的采木场、采石场、砖窑和木工坊。点屋子收料、升级或安排赶工。',start:[762,679],icon:'lumberyard'},
    kingdom:{title:'国王城堡',desc:'从第一粒麦子到第一扇城门。',start:[761,634],icon:'palace'},
    throne:{title:'王座大厅',desc:'窗边有两把椅子，还给老朋友留了位子。',start:[811,672],icon:'crown'},
    lake:{title:'星镜湖',desc:'打开老船屋，陪邻居修渡口。白天也能翻星图。',start:[769,665],icon:'boat'},
    ranch:{title:'风车牧场',desc:'养大幼崽，修城堡，去工坊街逛逛。',start:[798,641],icon:'hall'},
    wheat:{title:'金穗麦坡',desc:'认一条田埂，慢慢开垦。麦子黄了，送去磨坊。',start:[796,628],icon:'wheat'},
    terrace:{title:'云上梯田',desc:'石墙边有六块地。先到朝阳坡种向日葵吧。',start:[589,608],icon:'sunflower'},
    cottage:{title:'窗边小屋',desc:'灶台、信箱和一床软被子。',start:[868,672],icon:'house'},
    yard:{title:'我的小院',desc:'去照看菜地，或到工具房拿洒水壶。',start:[471,626],icon:'veggies'},
    brook:{title:'白桦溪桥',desc:'钓台和桥下都能下竿。过桥是小镇。',start:[663,710],icon:'rod'},
    village:{title:'钟楼小镇',desc:'左边买卖食材和种子，右边添置家当。',start:[811,677],icon:'hamper'},
    wood:{title:'松影林',desc:'林间有野菇，左边的清潭里有鱼。',start:[850,557],icon:'mushroom'},
    meadow:{title:'屋后草甸',desc:'苹果树、菜畦和通往工场的小路。',start:[504,674],icon:'apple'},
    garden:{title:'山坡花园',desc:'门后的石墙挡住北风，能看见镇上的钟楼。',start:[733,657],icon:'blossom'}
  };
  const plots=[[781,519],[945,519],[1109,519],[759,678],[945,678],[1131,678],
    [640,522],[814,522],[631,679],[824,679]];
  // 桥面和钓台的落脚点，按远近改变角色比例。
  const bridge=[[1410,543],[1416,491],[1364,403],[1273,329],[1189,304],[1119,318]];
  const dock=[[164,603],[157,531],[246,491],[320,460]];
  const starts={
    coast:{village:[437,666]},
    lake:{brook:[506,688]},
    ranch:{meadow:[802,681],terrace:[1171,546]},
    terrace:{ranch:[580,606],garden:[1020,605]},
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
    coast:[
      ['travel','village','回钟楼小镇','hamper',106,622,165,650,[0,386,131,688]],
      ['balcony','','海景旅店','house',267,319,355,600,[143,215,493,520]],
      ['sailing','','帆船出海','boat',902,313,635,531,[525,231,1037,510]],
      ['tide','','礁石赶海','shell',1424,389,1420,670,[1331,372,1600,568]],
      ['beach','','听海','bench',1202,528,1085,675,[1090,448,1330,650]],
      ['rare','sea','海岸伙伴','cria',605,749,559,762,[474,741,774,900]]
    ],
    works:[
      ['travel','ranch','回到牧场','cow',227,718,232,731,[70,653,355,794]],
      ['travel','wood','去松影林','mushroom',1421,687,1417,696,[1278,635,1537,765]],
      ...['lumberyard','quarry','kiln','sawmill'].map((id,i)=>{
        const x=[208,595,1005,1392][i];
        return ['worksSite',id,['采木场','采石场','砖窑','木工坊'][i],id,x,[238,195,206,222][i],x,615,[x-176,223,x+176,545]];
      })
    ],
    kingdom:[
      ['travel','ranch','去牧场','windmill',310,374,365,585,[55,182,485,510]],
      ['travel','throne','进大厅','key',799,318,793,577,[673,316,914,573]],
      ['crown','','王城手记','crown',1320,346,1271,601,[1098,214,1493,527]]
    ],
    throne:[
      ['travel','kingdom','出门','palace',213,365,377,597,[5,267,294,581]],
      ['royalHall','','招待朋友','crown',821,279,802,581,[557,222,1092,496]],
      ['photo','','留张合影','camera',1420,318,1349,588,[1312,153,1571,523]]
    ],
    lake:[
      ['travel','brook','回溪桥','rod',180,706,191,719,[30,641,305,825]],
      ['lake','','老船屋','boat',310,284,359,611,[41,185,479,551]],
      ['stargaze','','观星','scope',749,345,747,579,[646,375,924,558]],
      ['sit','','坐到水边','bench',1356,325,1341,660,[1224,402,1525,638]],
      ['boatRide','','泛舟','paperBoat',1070,423,848,585,[927,328,1216,537]]
    ],
    ranch:[
      ['travel','meadow','回草甸','apple',140,472,110,526,[24,444,249,542]],
      ['travel','terrace','云上梯田','sunflower',1470,470,1450,523,[1361,431,1578,546]],
      ['travel','wheat','金穗麦坡','wheat',238,179,361,532,[25,92,311,330]],
      ['castle','','我的城堡','hall',718,145,752,497,[340,88,1033,373]],
      ['street','','工坊街','windmill',1136,184,984,507,[1056,100,1336,367]],
      ['travel','works','山麓工场','lumberyard',962,164,936,510,[881,80,1035,227]],
      ['ranch','','牧场','cow',680,475,752,570,[675,417,841,529]]
    ],
    wheat:[
      ['travel','ranch','回牧场','cow',249,214,756,384,[111,124,383,281]],
      ['wheat','','麦田手册','wheat',797,205,805,381,[681,95,937,302]],
      ['mill','','去磨坊','windmill',1357,236,855,381,[1241,109,1483,312]]
    ],
    terrace:[
      ['travel','ranch','风车牧场','cow',240,255,172,413,[35,175,387,351]],
      ['travel','garden','去花园','blossom',1357,258,1389,410,[1236,119,1598,345]],
      ['terrace','','梯田手册','sunflower',784,303,781,404,[645,197,918,374]]
    ],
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
      ['gear','','工具房','waterCan',1424,256,1287,552,[1311,182,1565,486]],
      ['sit','','','bench',320,382,376,513,[266,322,369,456]]
    ],
    brook:[
      ['travel','lake','星镜湖','boat',665,208,586,602,[459,136,894,352]],
      ['fish','dock','白桦钓台','float',240,390,164,603,[73,368,474,552]],
      ['fish','bridge','桥下回湾','rod',1011,450,985,597,[480,372,1216,559]],
      ['travel','village','过桥赶集','hamper',1328,247,1410,543,[1065,122,1570,511]],
      ['travel','wood','去松影林','mushroom',166,641,175,655,[0,577,137,779]],
      ['travel','yard','回小院','house',818,773,765,786,[695,769,885,900]]
    ],
    wood:[
      ['hunting','','林间狩猎','compass',586,211,609,471,[469,118,693,293]],
      ['fish','pool','松影潭','rod',354,385,442,559,[139,316,546,503]],
      ['travel','meadow','回草甸','apple',849,311,852,426,[704,165,1017,410]],
      ['sit','','歇脚','bench',1175,279,1149,464,[1067,298,1284,407]],
      ['travel','garden','山坡花园','blossom',708,785,718,754,[598,747,836,900]],
      ['travel','brook','去溪桥','float',1417,484,1392,589,[1407,438,1600,625]]
    ],
    garden:[
      ['travel','wood','回松影林','mushroom',285,277,291,493,[165,215,415,470]],
      ['garden','','苹果树','blossom',786,333,735,609,[695,235,902,537]],
      ['travel','terrace','云上梯田','sunflower',1274,155,1198,466,[1121,101,1483,252]]
    ],
    meadow:[
      ['travel','ranch','风车牧场','hall',402,227,409,452,[218,127,579,379]],
      ['travel','wood','去松影林','mushroom',842,296,860,444,[697,194,1010,430]],
      ['travel','works','山麓工场','lumberyard',1184,364,1104,576,[1003,229,1380,517]],
      ['travel','yard','回小院','house',412,749,449,774,[298,762,531,900]]
    ],
    village:[
      ['travel','coast','去看海','boat',1294,591,1380,656,[1264,549,1600,728]],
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
    if(window.Countryside)window.Countryside.signs(s,list);
    if(s.place==='garden'&&window.Garden){
      const G=window.Garden,q=list[1];
      q.icon=G.tree(s);q.label=s.garden.planted?'苹果树':'种一棵树';
      if(s.garden.planted)list.push({kind:'treeBook',arg:'',key:'treeBook-',icon:'sign',label:'',x:1391,y:320,fx:1366,fy:475,rect:[1280,279,1504,363]});
      q.y=G.age(s)<0?361:G.age(s)<3?365:G.age(s)<G.flowerAge?237:111;
      if(G.age(s)>=G.flowerAge)q.rect=[592,124,999,537];
      s.garden.layout.forEach((id,i)=>{
        if(!id)return;
        const [x,y]=G.slots[i],w=G.sizes[id];
        list.push({kind:'gardenItem',key:'gardenItem-'+id,arg:id,icon:id,label:'',x,y:y-w,fx:x,fy:y+54,
          rect:[x-w*.55,y-w*1.05,x+w*.55,y+11]});
      });
    }
    if(s.place==='village'&&window.Haul?.level(s)>2)
      list.push({kind:'haul',label:'',arg:'',key:'haul-',icon:window.Haul.icon(s),x:1278,y:564,fx:1102,fy:690,rect:[1124,564,1442,729]});
    if(s.place==='yard')list.push({kind:'travel',key:'travel-ranch',arg:'ranch',label:'去牧场',icon:'henHouse',x:1178,y:252,fx:1191,fy:448,rect:[1066,110,1296,393]});
    if(F.fieldCost(s)){
      const [x,y]=plots[s.place==='yard'?s.yardPlots:6+s.cleared];
      list.push({kind:'clear',label:'开荒',arg:'',icon:'axe',x,y:y-62,fx:x,fy:y+82,key:'clear-',rect:[x-78,y-70,x+78,y+53]});
    }
    for(const p of list){
      if(p.kind==='travel'){
        if(p.arg==='coast')p.label='去渡口撒网';
        if(p.arg==='ranch'&&window.Ranch?.eggCount(s))p.label='去牧场捡蛋';
        if(p.arg==='yard'&&s.plots.slice(0,s.yardPlots).some(F.ripe))p.label='去小院收菜';
        if(p.arg==='lake')p.label='去湖畔观星';
        if(p.arg==='works'&&window.Works?.ready(s))p.label='去工场领料';
      }
      if(p.kind==='worksSite'&&window.Works){
        const n=window.Works.ready(s,p.arg);
        if(n)p.label+=' · '+n;
      }
      if(p.kind==='mail'&&!Life.letters(s).some(m=>!s.lettersRead.includes(m.id)))p.label='';
      if(p.kind==='shop'&&p.arg==='sell'&&F.isFair(s))p.label='赶集日';
    }
    return list;
  }
  const plotRange=s=>s.place==='yard'?[0,s.yardPlots]:s.place==='meadow'?[6,6+s.cleared]:[0,0];
  const bounds={
    coast:[80,503,1520,813],works:[92,551,1504,792],
    kingdom:[92,543,1495,805],throne:[152,545,1418,798],
    wheat:[100,338,1501,821],lake:[125,562,1468,794],ranch:[94,439,1509,793],terrace:[96,392,1502,811],
    yard:[114,421,1481,791],cottage:[105,572,1490,789],wood:[255,405,1425,790],
    brook:[150,564,1484,796],village:[134,501,1462,790],meadow:[177,431,1426,788],garden:[125,462,1456,808]
  };
  function obstacles(s){
    const r=[];
    if(s.place==='coast')r.push([0,0,485,553],[670,0,839,563],[839,0,1087,587],[1087,0,1345,658],[1345,0,1600,603]);
    if(s.place==='lake'){
      r.push([1240,549,1487,628]);
      if(window.Lake?.stage(s)>=3)r.push([1144,531,1259,610]);
    }
    if(s.place==='ranch'&&!window.Countryside?.street)for(const x of [131,385,637,963,1215,1469])r.push([x-85,390,x+85,477]);
    if(s.place==='wheat')for(let i=0;i<6;i++){
      const x=i%2?1159:441,y=438+Math.floor(i/2)*156;
      r.push([x-276,y-52,x+276,y+48]);
    }
    if(s.place==='terrace'&&s.terrace?.open)for(let i=0;i<s.terrace.open;i++){
      const x=[340,800,1260][i%3],y=i<3?507:712;
      r.push([x-181,y-46,x+181,y+48]);
    }
    if(s.place==='yard'){
      r.push([0,0,390,509],[1290,0,1600,497],[688,479,1200,572],[658,633,1233,736]);
      if(s.buildings.includes('kennel'))r.push([393,423,519,505]);
      if(s.buildings.includes('well'))r.push([566,0,683,443]);
    }
    if(s.place==='meadow'){
      r.push([1070,0,1312,496]);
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
  window.Valley={places,signs,plots,plotRange,bridge,dock,arrival,buildings,ground,route,obstacles,crosses};
})();
