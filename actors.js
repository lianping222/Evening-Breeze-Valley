// 《晚风谷》角色逐帧动画。所有动作按脚底定位，转身时绕相同锚点镜像。
(() => {
  'use strict';
  const people='actors-people',animals='actors-animals',locals='locals',farmyard='farmyard',seated='seated';
  const sheets=new Map(),pending=new WeakMap();
  const ready=Promise.resolve();
  // 开局人物随封面到达。原图按实际出场加载，断网时仍可看到人物和金毛。
  function load(image,file){
    return new Promise(resolve=>{
      image.onload=()=>resolve(true);image.onerror=()=>resolve(false);
      image.src=window.assetURL(file);
    });
  }
  function picture(id){
    let q=sheets.get(id);
    if(!q){
      const img=new Image();
      q={img,ready:load(img,'assets/'+id+'.webp'),retry:0};
      sheets.set(id,q);
      q.ready.then(ok=>{if(!ok)q.retry=Date.now()+30000});
    }else if(q.retry&&Date.now()>=q.retry){sheets.delete(id);return picture(id)}
    return q;
  }
  function redraw(ctx,id,q,params){
    const c=ctx.canvas;
    if(!c.dataset||!('character' in c.dataset||'item' in c.dataset)||pending.get(c)?.id===id)return;
    const token={id,item:c.dataset.item,who:c.dataset.character};
    pending.set(c,token);
    q.ready.then(ok=>{
      if(pending.get(c)!==token)return;
      pending.delete(c);
      if(!ok||!c.isConnected||c.dataset.item!==token.item||c.dataset.character!==token.who)return;
      ctx.clearRect(0,0,c.width,c.height);draw(...params);
    });
  }

  // 源图像素 [左, 上, 右, 下, 锚点X, 地面Y, 等效站立高度]。
  // 锚点跟随重心，避免按外框居中导致跑步和蹲下时人物来回漂移。
  const frames = {
    // 站立、迈步、换重心、反向迈步、换重心、蹲下
    boy: [
      [  40,  10,  196, 490,  116, 481, 463],
      [ 232,  20,  512, 481,  367, 471, 453],
      [ 535,  16,  712, 485,  617, 476, 453],
      [ 726,  24, 1032, 485,  873, 475, 453],
      [1050,  23, 1223, 481, 1127, 472, 448],
      [1261, 167, 1527, 484, 1345, 473, 463]
    ],
    girl: [
      [  48, 515,  190, 1005,  116, 995, 470],
      [ 225, 525,  512, 1001,  366, 991, 466],
      [ 535, 521,  712, 1002,  617, 992, 465],
      [ 723, 529, 1032, 1001,  870, 991, 464],
      [1043, 528, 1222, 1001, 1127, 991, 461],
      [1261, 676, 1521, 1002, 1343, 992, 470]
    ],
    // 站立、四帧跑动、坐下、趴下、打哈欠、睡觉。腾空时四足离地。
    dog: [
      [   9,   6,  394, 307,  196, 297, 282],
      [ 397,  38,  842, 279,  625, 287, 282],
      [ 845,  18, 1239, 305, 1040, 296, 277],
      [   5, 347,  401, 591,  208, 593, 282],
      [ 407, 327,  835, 609,  621, 600, 276],
      [ 873, 305, 1197, 621, 1055, 615, 300],
      [   5, 619,  415, 865,  204, 854, 288],
      [ 417, 619,  836, 865,  622, 854, 288],
      [ 843, 676, 1247, 864, 1044, 853, 288]
    ],
    // 站立、抬脚、啄食
    hen: [
      [  33, 893,  370, 1239,  200, 1229, 326],
      [ 437, 893,  791, 1237,  605, 1227, 326],
      [ 870, 895, 1208, 1230, 1028, 1220, 326]
    ]
  };

  // 新居民的站姿与四张步态、畜舍小动物的站立/迈步/低头。
  const localsFrames={
    vera:[[36,10,164,403],[258,10,228,402],[531,10,160,402],[737,11,257,400],[1037,24,167,388]],
    otto:[[47,423,148,410],[245,425,248,408],[537,428,131,403],[721,426,281,406],[1036,440,156,391]],
    angler:[[47,845,128,407],[245,845,239,406],[530,845,146,407],[721,845,274,407],[1047,857,144,397]]
  };
  for(const [key,list] of Object.entries(localsFrames)){
    frames[key]=list.map(([x,y,w,h])=>[x,y,x+w,y+h,x+w*.5,y+h-4,h-8]);
  }
  frames.pig=[
    [40,67,391,361,200,358,291],[417,77,796,357,592,363,291],[862,116,1207,361,1012,358,292]
  ];
  frames.chick=[
    [98,476,324,736,205,732,255],[490,481,727,736,599,732,254],[908,527,1154,735,1011,732,255]
  ];

  // 衣服更换后每帧轮廓都有细微变化，保留同一重心，另取袖口、帽檐与鞋底的边界。
  const coatFrames={
    winter:{
      boy:[[30,14,159,470],[234,18,274,458],[535,16,164,465],[719,26,310,454],[1047,25,166,452],[1254,161,265,317]],
      girl:[[34,524,156,474],[227,530,280,465],[536,528,168,469],[727,534,302,462],[1038,533,172,463],[1246,682,270,315]]
    },
    rain:{
      boy:[[39,9,147,477],[216,15,290,465],[532,14,171,469],[719,21,312,461],[1047,21,168,460],[1245,159,273,321]],
      girl:[[45,518,142,484],[216,516,291,482],[531,520,174,481],[721,521,309,480],[1044,522,171,479],[1240,676,276,325]]
    },
    villagers:{
      vera:[[33,7,166,408],[255,8,232,407],[528,8,164,406],[735,9,261,406],[1029,23,183,392]],
      otto:[[39,419,158,416],[241,420,255,416],[531,420,143,416],[719,422,287,414],[1036,433,165,402]],
      angler:[[43,843,135,411],[239,843,246,411],[526,845,153,409],[718,844,282,410],[1038,856,155,398]]
    }
  };
  for(const set of Object.values(coatFrames)){
    for(const [kind,boxes] of Object.entries(set)){
      set[kind]=boxes.map(([x,y,w,h],i)=>{
        const baseline=frames[kind][i];
        return [x,y,x+w,y+h,baseline[4],y+h-4,i===5?boxes[0][3]-5:h-5];
      });
    }
  }
  const coats={};
  function garment(key){
    if(coats[key])return coats[key];
    const img=new Image();
    coats[key]={img,ready:load(img,'assets/coats-'+key+'.webp').catch(()=>false)};
    return coats[key];
  }
  const outfit=(s,place=s.place)=>place==='cottage'||place==='throne'?'':Farm.season(s.day)===2?'winter':s.weather==='rain'?'rain':'';
  function prepare(s,place){
    const id=outfit(s,place);
    if(!id||place.startsWith('fishing-'))return;
    garment(id);
  }
  function pose(kind, action, t) {
    if (['hen','pig','chick'].includes(kind)) {
      if (action === 'walk') return Math.floor(t * 7) % 2;
      if (action === 'work') return t % 0.65 < 0.4 ? 2 : 0;
      if (action === 'idle' && (t % 5 < 0.3 || Math.abs(t % 5 - 0.8) < 0.18)) return 2;
      return 0;
    }
    if (kind === 'dog') {
      if (action === 'walk') return 1 + Math.floor(t * 9) % 4;
      if (action === 'work') return 5;
      if (action === 'rest') {
        const time = t % 12;
        if (time < 1.1 || time > 11) return 6;
        if (time < 1.95) return 7;
        return time < 2.7 ? 6 : 8;
      }
      return 0;
    }
    if (action === 'walk') return 1 + Math.floor(t * 6.5) % 4;
    return (action === 'work' || action === 'rest') && frames[kind].length>5 ? 5 : 0;
  }

  // t 以秒为单位，可传动作开始后经过的时间。height 始终为站立高度。
  function draw(ctx, kind, footX, footY, height, action = 'idle', direction = 1, t = 0, goods = null, outfit = '') {
    const id = kind === 'boy' || kind === 'girl' ? people : localsFrames[kind] ? locals :
      kind==='pig'||kind==='chick' ? farmyard : animals;
    if (!Array.isArray(frames[kind]) || !(height > 0)) return;
    const q=picture(id),quick=Opening.images[id];
    let sheet=q.img,sx=1,sy=1;
    if(!sheet.complete||!sheet.naturalWidth){
      redraw(ctx,id,q,arguments);
      if(!quick)return;
      sheet=quick.img;sx=sheet.naturalWidth/quick.w;sy=sheet.naturalHeight/quick.h;
    }
    const frame = pose(kind, action, Math.max(0, t));
    const suit=outfit&&(localsFrames[kind]?'villagers':outfit);
    const clothes=coatFrames[suit]?.[kind];
    const dressed=clothes&&garment(suit).img.naturalWidth;
    if(dressed){sheet=coats[suit].img;sx=sy=1}
    const [left, top, right, bottom, x, y, unit] = (dressed?clothes:frames[kind])[frame];
    const k = height / unit;
    const w = right - left;
    const h = bottom - top;
    ctx.save();
    ctx.translate(footX, footY);
    if (direction < 0) ctx.scale(-1, 1);
    if(goods){
      // 每个迈步姿势的肩背位置不一样，让背篓跟着上身走。
      const [dx,dy]=[[0,0],[.018,-.012],[.005,-.013],[.021,-.023],[.017,-.02],[.025,.17]][frame];
      const hx=(dx-.198)*height,hy=(-.452+dy)*height;
      Produce.creel(ctx,hx,hy,.345*height,goods,frame===5?.31:-.088);
    }
    ctx.drawImage(sheet, left*sx, top*sy, w*sx, h*sy, (left - x) * k, (top - y) * k, w * k, h * k);
    if(goods&&frame!==5){
      ctx.save();ctx.scale(height,height);
      if(frame!==0)ctx.translate(.019,-.018);
      ctx.lineCap='round';
      for(const [width,stroke] of [[.021,'#5e3923'],[.012,'#b78249']]){
        ctx.strokeStyle=stroke;ctx.lineWidth=width;
        ctx.beginPath();ctx.moveTo(-.123,-.74);ctx.bezierCurveTo(-.06,-.83,.031,-.792,.03,-.731);
        ctx.quadraticCurveTo(.028,-.65,-.072,-.602);ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function building(ctx,id,x,y,width){
    const [u,v,w,h]=id==='sty'?[13,829,550,390]:[597,929,626,269];
    const height=h*width/w*(id==='fence'?.67:1);
    const img=picture(farmyard).img;if(!img.naturalWidth)return;
    ctx.drawImage(img,u,v,w,h,x-width/2,y-height,width,height);
  }
  const seats={
    boy:[161,17,283,511,76,371],girl:[640,26,285,501,80,361],vera:[1106,26,297,501,83,375],
    otto:[151,536,299,486,88,351],angler:[636,533,286,487,80,350],anglerRod:[1121,533,286,485,80,351]
  };
  const outdoorSeats={
    winter:{boy:[125,12,302,508,91,374],girl:[613,24,308,496,100,360],anglerRod:[1104,12,314,507,91,370]},
    rain:{boy:[117,520,310,500,99,366],girl:[611,520,304,500,94,364],anglerRod:[1103,521,314,499,100,366]}
  };
  function sit(ctx,id,cx,seatY,h,dir=1,outfit=''){
    const seat=outdoorSeats[outfit]?.[id];
    const dressed=seat&&garment('seated').img.naturalWidth;
    const [x,y,w,v,ax,ay]=dressed?seat:seats[id],m=h/v;
    const img=dressed?coats.seated.img:picture(seated).img;
    if(!img.naturalWidth)return;
    ctx.save();ctx.translate(cx,seatY);ctx.scale(dir,1);
    ctx.drawImage(img,x,y,w,v,-ax*m,-ay*m,w*m,h);ctx.restore();
  }
  window.Actors = {ready, draw, building, sit, outfit, prepare};
})();
