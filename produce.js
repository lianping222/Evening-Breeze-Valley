// 《晚风谷》菜圃和背包共用的手绘图集。
(() => {
  'use strict';

  // 每项为源图的 [左, 上, 宽, 高]。按实际笔触取框，各保留两像素透明边缘。
  // 四列从嫩芽、幼苗、成熟植株到收获物。单图标不区分生长阶段。
  const sprites = {
    tomato:     [[45, 113, 190, 123], [301, 48, 227, 213], [582, 14, 240, 260], [905, 72, 170, 183]],
    carrot:     [[78, 389, 124, 117], [310, 339, 223, 188], [570, 297, 259, 249], [876, 298, 229, 251]],
    cabbage:    [[33, 645, 206, 135], [287, 620, 241, 168], [559, 582, 282, 227], [886, 613, 205, 183]],
    strawberry: [[62, 895, 148, 129], [283, 850, 241, 191], [563, 837, 264, 221], [914, 867, 155, 181]],
    egg:        [[56, 1144, 161, 200]],
    seed:       [[291, 1113, 238, 249]],
    coin:       [[593, 1137, 203, 208]],
    basket:     [[851, 1097, 247, 274]]
  };

  const sheets=Object.create(null);
  const waiting=new WeakMap(),failed=new Set();
  const delays=[650,2600];
  // 注册切片时不建 Image。同页多个按钮和场景中的同类物品共用一次请求。
  function sheet(name,ids=[],frames=[]){
    const atlas={name,img:null,loading:false,icons:new Set(),tries:0,timer:0,cooldown:0};
    for(const [i,id] of ids.entries()){
      sheets[id]=atlas;
      if(frames[i])sprites[id]=[frames[i]];
    }
  }
  sheet('produce',Object.keys(sprites));
  sheet('pantry',['carp','trout','perch','sunfish','mushroom','berry','mint','truffle','milk','flour','pork','wood','honey','apple','daisies','shell'],[
    [31,72,271,189],[329,97,290,137],[640,75,285,175],[952,80,283,178],
    [38,362,253,235],[345,352,257,240],[653,358,261,235],[952,379,282,205],
    [95,653,140,267],[336,660,264,251],[642,684,281,205],[950,676,287,215],
    [43,987,242,224],[359,972,226,242],[663,961,234,261],[954,991,269,212]
  ]);
  sheet('tackle',['pike','common','catfish','minnow','crayfish','moonfish','letter','boot','worm','corn','fly','lure','float','reel','tackle','fishbook'],[
    [17,97,293,140],[329,67,284,196],[634,96,298,165],[958,101,280,129],
    [13,371,288,218],[326,348,289,241],[720,337,128,267],[987,329,219,274],
    [27,708,267,144],[364,697,215,170],[657,682,246,194],[953,719,285,124],
    [118,950,78,279],[334,971,267,239],[647,965,266,247],[976,966,235,256]
  ]);
  sheet('dishes',Life.dishIds.filter(id=>!['duckTart','saltEgg'].includes(id)),[
    [28,70,334,283],[373,105,345,229],[739,74,315,275],[1091,67,332,287],
    [81,382,228,317],[375,405,336,287],[722,400,342,293],[1077,398,349,294],
    [21,749,346,279],[402,723,299,304],[718,732,342,307],[1075,737,345,297]
  ]);
  sheet('kit',['atlas','backpack','compass','journal','pan','bed','hat','rod','coop','axe','mail','camera','house','alarm','cloud','veggies'],[
    [25,75,261,217],[341,41,262,264],[670,45,217,264],[967,56,253,262],
    [22,350,265,266],[336,355,269,255],[639,383,285,225],[972,348,241,263],
    [19,648,278,267],[336,649,247,269],[653,687,255,189],[957,671,279,211],
    [20,940,284,287],[373,965,206,265],[643,969,260,243],[952,963,286,264]
  ]);
  sheet('homestead',['creel','hamper','seedBag','sign','kennel','hive','well','greenhouse','roseGate','fence','wheelbarrow','lantern','pearTree','bench','picnic','tulips'],[
    [50,39,224,250],[336,40,267,243],[654,51,257,231],[965,12,264,286],
    [12,338,293,267],[338,330,268,282],[653,327,262,286],[960,318,282,291],
    [20,640,278,280],[326,695,285,183],[645,666,285,246],[1032,638,157,283],
    [21,952,275,279],[327,985,288,234],[631,978,301,247],[955,962,279,261]
  ]);
  sheet('granary',['maize','grain','trough'],[
    null,[548,575,405,386],[1038,627,480,317]
  ]);
  sprites.maize=[[66,126,359,322],[564,37,377,447],[1074,4,402,481],[65,550,393,430]];
  sheet('orchard',['sapling','youngTree','blossom','greenTree','redTree','snowTree'],[
    [185,203,157,209],[576,38,423,392],[990,20,538,416],
    [4,520,505,438],[515,519,497,438],[1028,517,499,442]
  ]);
  sheet('garden-kit',['border','springPool','feast','seat','easel','lamppost'],[
    [14,17,488,416],[531,175,459,247],[1001,76,527,354],
    [14,667,497,304],[600,485,326,508],[1124,482,274,511]
  ]);
  sheet('visitors',['hare','hareNibble','hareRun','deer','deerNibble','deerRun'],[
    [86,8,348,453],[536,189,439,261],[1027,72,489,312],
    [56,516,401,474],[533,611,431,380],[1054,525,468,469]
  ]);
  sheet('lake-kit',['boat','swan','cygnet','jar','scope','paperBoat'],[
    [18,160,511,225],[563,48,469,358],[1107,117,389,279],[127,482,268,507],[588,486,385,505],[1054,590,460,322]
  ]);
  sheet('castle',['hall','tower','windmill','inn','glass','chapel'],[
    [39,8,466,481],[668,9,207,486],[1095,12,361,480],[19,547,477,452],[540,531,469,466],[1151,510,240,499]
  ]);
  sheet('barn',['henHouse','pigHouse','sheepHouse','cowHouse','stone','tile'],[
    [9,20,488,470],[508,87,510,367],[1031,28,498,432],[12,515,497,485],[527,589,471,389],[1039,588,472,400]
  ]);
  sheet('companions',['duck','duckling','duckHouse','alpaca','cria','alpacaHouse'],[
    [32,11,432,448],[573,62,316,382],[1027,12,471,452],[46,462,430,549],[529,508,348,490],[933,513,603,471]
  ]);
  sheet('timber',['brick','beam','wool','calf','lamb','pennant'],[
    [52,53,420,429],[524,69,489,388],[1039,60,479,415],[29,532,476,456],[553,537,424,445],[1115,525,386,466]
  ]);
  sheet('plants',['sunflower','pumpkin','lavender','grape','rose','lotus'],[
    [8,3,484,501],[507,67,519,424],[1030,6,498,481],[8,505,503,499],[512,510,496,492],[1007,514,527,494]
  ]);
  sheet('street',['dairy','loom','bakery','pavilion','fountain','pergola'],[
    [8,7,490,480],[530,0,475,487],[1034,0,502,495],[20,502,470,503],[514,507,502,506],[1025,524,505,470]
  ]);
  sheet('products',['cheese','cloth','bun','jam','sachet','handmill'],[
    [36,62,436,406],[521,39,492,452],[1050,72,472,384],[42,539,431,444],[543,520,420,461],[1071,528,460,459]
  ]);
  sheet('river',['chub','tench','eel','salmon','koi','sturgeon'],[
    [13,142,487,235],[516,118,497,290],[1030,123,499,303],[5,633,501,240],[518,610,496,288],[1017,654,518,190]
  ]);
  sheet('harvest',['sprouts','greenWheat','goldenWheat','wheat','hay','wagon'],
    [[35,176,452,276],[525,48,462,405],[1009,23,495,431],[33,505,445,486],[514,553,473,406],[1027,529,495,460]]);
  sheet('storehouses',['storeBox','storeShed','storeHouse','storeGranary','storeVault','seal'],[
    [121,143,279,242],[528,45,439,402],[1032,14,481,443],[11,524,482,467],[514,486,501,513],[1059,519,447,487]
  ]);
  sheet('caravan',['largeCreel','handcart','oxcart','carriage'],[
    [138,9,445,491],[740,45,795,454],[6,600,720,378],[744,552,792,415]
  ]);
  sheet('regalia',['crown','shield','palace','hourglass','scroll','key'],[
    [12,7,491,454],[557,5,418,487],[1032,14,488,459],[107,520,303,478],[519,526,496,476],[1121,499,314,508]
  ]);
  sheet('cakes',['patisserie','shortcake','honeycake','spicecake','mousse','royalcake'],[
    [9,0,492,487],[511,4,509,481],[1031,19,505,457],[4,510,503,499],[510,499,511,496],[1033,485,503,533]
  ]);
  sheet('worksites',['lumberyard','quarry','kiln','sawmill'],[
    [40,23,712,466],[795,2,707,487],[55,511,644,507],[749,521,765,491]
  ]);
  sheet('duck-eggs',['duckEgg','saltEgg','duckTart','eggTray'],[
    [103,40,435,574],[624,91,603,502],[29,665,577,534],[620,653,614,554]
  ]);
  sheet('new-tools',['waterCan','sickle','accounts','windowBox','brassLamp','doorRoses'],[
    [10,6,500,448],[556,22,322,439],[973,42,541,402],[19,546,562,419],[626,463,274,546],[980,460,536,556]
  ]);
  sheet('craftspeople',['staffWood','staffStone','staffBrick','staffBeam'],[
    [38,11,382,867],[474,30,347,847],[919,9,344,870],[1346,0,406,878]
  ]);
  Pasture.sheet(sheet);
  const ready=Promise.resolve();

  function load(a){
    if(a.img||a.loading||a.timer||a.cooldown)return;
    a.loading=true;
    const img=new Image();
    function finish(ok){
      img.onload=img.onerror=null;a.loading=false;
      if(ok&&img.naturalWidth){
        a.img=img;failed.delete(a);
        for(const c of a.icons){
          const q=waiting.get(c);
          if(q?.atlas!==a)continue;
          waiting.delete(c);
          // 路牌在插入页面前传入图标名，工具栏则会在旅途中重复使用同一块画布。
          if(c.isConnected!==false&&c.dataset.item===q.item)picture(c,q.id);
        }
        a.icons.clear();
      }else{
        failed.add(a);
        if(a.tries<delays.length){
          a.timer=setTimeout(()=>{a.timer=0;load(a)},delays[a.tries++]);
        }else{
          // 不在场景逐帧绘制时无限重试，也不保留已经关闭的菜单。
          a.icons.clear();a.cooldown=Date.now()+30000;
        }
      }
    }
    img.onload=()=>finish(true);
    img.onerror=()=>finish(false);
    try{img.src=window.assetURL('assets/'+a.name+'.webp')}
    catch(_){finish(false)}
  }
  function retry(a){
    if(a.loading)return;
    clearTimeout(a.timer);a.timer=0;a.tries=0;
    if(a.cooldown){
      a.cooldown=0;
      for(const c of document.querySelectorAll('canvas'))if(waiting.get(c)?.atlas===a)a.icons.add(c);
    }
    load(a);
  }
  window.addEventListener?.('online',()=>{for(const a of failed)retry(a)});

  function placeholder(g,size){
    g.save();g.scale(size/32,size/32);
    g.fillStyle='#94642b26';g.beginPath();g.arc(16,16,14,0,Math.PI*2);g.fill();
    g.fillStyle='#64835b';g.beginPath();g.ellipse(19,13,7,3.8,-.84,0,Math.PI*2);g.fill();
    g.fillStyle='#9aab60';g.beginPath();g.ellipse(11,16,5.4,3,.68,0,Math.PI*2);g.fill();
    g.strokeStyle='#55754d';g.lineWidth=1.6;g.lineCap='round';
    g.beginPath();g.moveTo(15,24);g.quadraticCurveTo(14,18,19,13);g.stroke();
    g.restore();
  }

  // 海边的四件小物按需画一次。路牌、背篓和收获画面都用同一张透明底小图。
  const marine=new Map([['pomfret',[128,96]],['prawn',[128,104]],['blueCrab',[136,104]],['castNet',[120,116]]]);
  function seaside(id){
    const frame=marine.get(id);
    if(frame[2])return frame[2];
    const [w,h]=frame,c=document.createElement('canvas');
    c.width=w*2;c.height=h*2;
    const g=c.getContext('2d');
    g.scale(2,2);g.lineCap='round';g.lineJoin='round';
    function wash(y,b,...colors){
      const fill=g.createLinearGradient(0,y,0,b);
      colors.forEach((col,i)=>fill.addColorStop(i/(colors.length-1),col));
      return fill;
    }
    function paint(d,fill,edge='#633f2c',weight=2){
      const path=new Path2D(d);
      if(fill){g.fillStyle=fill;g.fill(path)}
      if(edge){g.strokeStyle=edge;g.lineWidth=weight;g.stroke(path)}
    }
    const ink=(d,color,n=1.4)=>paint(d,null,color,n);
    function spot(x,y,r,color,v=r){
      g.fillStyle=color;g.beginPath();g.ellipse(x,y,r,v,0,0,Math.PI*2);g.fill();
    }
    function eye(x,y,r){
      spot(x,y,r,'#433127');spot(x,y,r*.79,'#f9d990');spot(x,y,r*.59,'#20232e');
      spot(x-r*.2,y-r*.26,r*.2,'#fffdf1');
    }
    if(id==='pomfret'){
      const fin=wash(8,85,'#356587','#77a6ad','#e7be73','#926244');
      const fins='M86 44 Q99 48 108 31 Q114 21 125 18 Q111 42 114 47 Q115 58 126 71 Q114 69 105 60 Q99 54 87 54Z '+
        'M32 25 Q47 5 83 3 Q69 13 78 24 L98 44 L55 37Z M36 67 Q51 91 89 93 Q74 81 84 71 L100 53 L62 58Z';
      paint(fins,fin);g.save();g.clip(new Path2D(fins));
      for(let i=0;i<5;i++){
        ink('M'+(45+i*7)+' 28 l'+(12-i)+' -15 M'+(50+i*6)+' 68 l10 '+(12-i),'#f9de9b9e');
        ink('M102 49 L'+(121-Math.abs(i-2))+' '+(29+i*9),'#f4d498a6');
      }
      g.restore();
      paint('M4 47 Q22 18 47 15 C73 11 81 40 102 44 L102 53 C83 56 77 80 53 81 Q22 80 5 54 L9 51Z',
        wash(13,82,'#386185','#8db8c5','#f7f7db','#fff3cb','#bf845d'));
      for(let j=0;j<5;j++)for(let i=0;i<6-Math.abs(j-2);i++){
        const x=36+i*9+(j%2)*4,y=31+j*8;
        ink('M'+x+' '+y+' q6 3 0 7','#647e8a91',1.1);
        spot(x+2,y+2,2.3,'#fffbe898',1.2);
      }
      ink('M16 38 Q44 9 70 29 M9 54 Q19 61 24 60','#fff6dc',2.6);
      ink('M26 33 Q41 52 23 63 M6 52 L15 53 M39 43 Q64 48 97 48','#77543da6',1.7);
      paint('M33 53 Q55 50 70 62 Q51 70 33 53Z',wash(53,65,'#ffe6a3','#bd7242'),'#84512d',1.5);
      ink('M38 55 L61 61 M39 58 L54 63','#fff3b9');
      eye(19,44,6.6);
    }else if(id==='prawn'){
      const shell=wash(24,92,'#ffe2a3','#ed7049','#ffb079','#c44937');
      ink('M35 37 C2 36 -2 82 29 92 M37 35 C-9 8 43 -7 91 15 M32 32 Q7 20 3 8','#a94131',2.4);
      for(let i=0;i<5;i++)ink('M'+(40+i*6)+' 48 q-2 10 -12 14 l'+(2+i*2)+' '+(11-i),'#b34a32',2.2);
      paint('M78 78 Q54 65 48 75 Q53 86 64 85 Q47 90 48 100 Q64 103 79 87Z',shell);
      ink('M55 77 L69 82 M54 97 L69 87','#ffdc9b',2);
      paint('M47 30 C70 14 109 19 119 43 C132 73 104 92 73 88 L70 78 C89 75 98 65 89 55 Q81 43 57 55Z',shell);
      for(const d of ['M77 23 Q65 32 69 49','M96 27 Q81 35 80 49','M111 36 Q98 37 88 53','M120 51 Q102 47 92 59','M119 67 Q106 58 92 65','M106 81 Q102 70 88 71','M90 86 L82 75']){
        ink(d,'#ffd49a',5);ink(d,'#9a3f30',1.6);
      }
      paint('M8 22 L42 28 Q59 22 70 26 Q57 42 67 53 Q43 62 27 44 L19 45 L25 39Z',wash(23,57,'#ed6539','#ff985c','#ffdb97'));
      ink('M24 31 L46 34 Q55 32 61 29 M52 44 Q45 48 40 45 M64 24 Q89 16 109 35','#fff2c2',2.3);
      eye(34,38,5.8);
    }else if(id==='blueCrab'){
      const blue=wash(24,93,'#f7d08a','#76c0c3','#22688f','#80bcb1');
      for(const side of [1,-1]){
        g.save();g.translate(68,0);g.scale(side,1);
        for(let i=0;i<3;i++){
          const x=60-i*7,y=56+i*10;
          ink('M25 60 L'+x+' '+y+' l4 '+(10+i*3),'#563b2d',7);
          ink('M25 60 L'+x+' '+y+' l4 '+(10+i*3),i===2?'#3984a4':'#70b9c5',3.8);
        }
        paint('M15 71 Q42 70 37 92 Q28 105 22 98 Q20 89 27 85Z',blue);
        paint('M29 49 Q51 51 48 30 L60 28 Q68 52 38 61Z',blue);
        paint('M61 36 Q44 43 36 22 L35 10 L47 21 Q50 14 46 3 C69 11 69 26 61 36Z',
          wash(3,38,'#d94c27','#ffc779','#439bbb'));
        ink('M54 13 Q67 25 54 31','#fff6c4',3);
        eye(18,34,5);g.restore();
      }
      paint('M13 50 L24 47 L22 40 L33 41 L34 34 L47 38 Q68 29 89 38 L102 34 L103 41 L114 40 L112 47 L123 50 C107 57 111 81 68 84 C25 81 29 57 13 50Z',
        wash(33,85,'#a5c780','#398c88','#24608a','#f9da96'));
      ink('M31 49 Q68 31 105 49 M48 73 Q68 83 88 73','#ffdf9b',2.3);
      for(const [x,y,r] of [[39,53,4],[54,59,3],[68,50,5],[82,59,3],[97,53,4],[68,69,2]])spot(x,y,r,'#fff1bc',r*.76);
    }else{
      const rope='#94532d',gold='#ffd589';
      const net='M54 31 Q42 68 5 87 C23 119 96 119 115 87 Q77 66 66 31Z';
      paint(net,wash(32,108,'#457c80','#99c9ba','#d9e4bc','#81b4bb'),'#3d6064',2.6);
      g.save();g.clip(new Path2D(net));
      for(let i=-7;i<8;i++){
        const x=60+i*17;
        ink('M'+x+' 29 l-70 85 M'+x+' 29 l70 85','#395e62',2);
        ink('M'+(x+2)+' 29 l-70 85 M'+(x+2)+' 29 l70 85','#fff3b8',1);
      }
      g.restore();
      for(const d of ['M59 34 Q54 65 30 102 M61 34 Q66 65 90 102 M60 34 V108','M6 87 Q59 69 114 87','M7 88 C22 116 98 116 113 88','M61 28 C40 16 65 -5 73 9 C85 34 26 2 19 30 C16 48 33 45 31 35']){
        ink(d,rope,5);ink(d,gold,2.1);
      }
      for(let i=-3;i<=3;i++){
        const x=60+i*17,y=109-2*i*i;
        spot(x,y,5.5,'#553e35');spot(x,y-1,4,'#a16a48');spot(x-1,y-2,2,'#ffe7a1');
      }
      paint('M53 24 Q61 20 67 24 L70 39 Q60 43 50 39Z',wash(23,40,'#ffe199','#ed813c','#ba492c'));
      ink('M54 28 H66 M53 33 H67','#ffebaa',2.5);
    }
    frame[2]=c;return c;
  }

  // 菜畦按根部、其他界面可按中心对齐，全程不需要跨源读取像素。
  function draw(ctx, id, stage, cx, bottomY, width, height = width, center=false) {
    if(!(width>0&&height>0))return;
    if(marine.has(id)){
      const c=seaside(id),scale=Math.min(width/c.width,height/c.height),w=c.width*scale,h=c.height*scale;
      ctx.drawImage(c,cx-w/2,bottomY-(center?h/2:h),w,h);return;
    }
    const atlas=sheets[id],frames=sprites[id];
    if(!Array.isArray(frames)||!atlas)return;
    const frame=frames.length===1?frames[0]:frames[stage];
    if(!frame)return;
    const preview=window.Opening?.images[atlas.name];
    if(!atlas.img){load(atlas);if(!preview)return}
    const [sx,sy,sw,sh]=frame, scale=Math.min(width/sw,height/sh);
    const w=sw*scale,h=sh*scale;
    const img=atlas.img||preview.img;
    const dx=atlas.img?1:img.naturalWidth/preview.w,dy=atlas.img?1:img.naturalHeight/preview.h;
    ctx.drawImage(img,sx*dx,sy*dy,sw*dx,sh*dy,cx-w/2,bottomY-(center?h/2:h),w,h);
  }
  function picture(c,id=c.dataset.item){
    const previous=waiting.get(c);
    if(previous){previous.atlas.icons.delete(c);waiting.delete(c)}
    const size=Number(c.dataset.size)||128;c.width=c.height=size;
    const ctx=c.getContext('2d');
    if(!ctx)return;
    if(['dog','hen','pig','chick'].includes(id)){
      const h=(id==='dog'||id==='pig'?.69:.87)*size;
      Actors.draw(ctx,id,size/2,(size+h)/2,h,id==='dog'?'work':'idle',-1,2);
      return;
    }
    const a=sheets[id];
    if(a&&!a.img){
      if(window.Opening?.images[a.name])draw(ctx,id,3,size/2,size/2,size*.92,size*.92,true);
      else placeholder(ctx,size);
      waiting.set(c,{atlas:a,id,item:c.dataset.item});
      if(!a.cooldown){a.icons.add(c);load(a)}
      else if(Date.now()>=a.cooldown){a.icons.add(c);retry(a)}
    }else draw(ctx,id,3,size/2,size/2,size*.92,size*.92,true);
  }
  function creel(g,x,y,h,goods,tilt=0){
    g.save();g.translate(x,y);g.rotate(tilt);g.scale(h/250,h/250);
    draw(g,'creel',3,0,0,224,250);
    for(const [i,k] of goods.entries()){
      const left=goods.length===1?0:i===0?-37:i===1?39:0;
      g.save();g.translate(left,-180-(i===2?15:0));g.rotate((i%2?1:-1)*.24);
      draw(g,k,3,0,0,120,128);g.restore();
    }
    // 盖回编织的前沿，物品要装在篓里。
    if(goods.length){
      g.beginPath();g.moveTo(-112,-221);g.quadraticCurveTo(0,-151,112,-221);g.lineTo(112,0);g.lineTo(-112,0);g.closePath();g.clip();
      draw(g,'creel',3,0,0,224,250);
    }
    g.restore();
  }
  window.Produce={ready,draw,picture,creel};
})();
