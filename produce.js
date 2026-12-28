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

  const sheets={};
  const pending=[];
  function sheet(name,ids=[],frames=[]){
    const atlas=new Image();
    pending.push(new Promise((resolve,reject)=>{
      atlas.onload=resolve;
      atlas.onerror=()=>reject(Error('无法加载图集 '+name));
      atlas.src=window.assetURL('assets/'+name+'.webp');
    }));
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
  sheet('dishes',Life.dishIds,[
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
  Pasture.sheet(sheet);
  const ready=Promise.all(pending);

  // 菜畦按根部、其他界面可按中心对齐，全程不需要跨源读取像素。
  function draw(ctx, id, stage, cx, bottomY, width, height = width, center=false) {
    const atlas=sheets[id],frames=sprites[id];
    if(!Array.isArray(frames)||!atlas?.naturalWidth||!(width>0&&height>0))return;
    const frame=frames.length===1?frames[0]:frames[stage];
    if(!frame)return;
    const [sx,sy,sw,sh]=frame, scale=Math.min(width/sw,height/sh);
    const w=sw*scale,h=sh*scale;
    ctx.drawImage(atlas,sx,sy,sw,sh,cx-w/2,bottomY-(center?h/2:h),w,h);
  }
  function picture(c,id=c.dataset.item){
    const size=Number(c.dataset.size)||128;c.width=c.height=size;
    const ctx=c.getContext('2d');
    if(['dog','hen','pig','chick'].includes(id)){
      const h=(id==='dog'||id==='pig'?.69:.87)*size;
      Actors.draw(ctx,id,size/2,(size+h)/2,h,id==='dog'?'work':'idle',-1,2);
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
