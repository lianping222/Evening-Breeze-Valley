// 从隔离的游戏页面取景。画面直接使用游戏的场景、相机、动作和钓竿，每次推进一帧。
// 此文件仅用于本地制作试玩短片，不随游戏打包，不访问玩家存档或麦克风。
(() => {
  const S=Scene,F=Farm;
  const stage=document.getElementById('yard'),pond=document.getElementById('pond');
  let player,camera,name,step,fps,bite,sounds,ticks;
  function zoom(z,x,y){
    S.magnify(z,innerWidth/2,innerHeight/2);
    const [a,b,w,h]=S.position;
    S.pan((a+w/2-x)*innerWidth/w,(b+h/2-y)*innerHeight/h);
  }
  // 同一座花园从第 6 天种下树苗到第 54 天拆信。用隔离存档接续四季。
  const gardenName='六一的山坡',letter='明年今天，我们还来这儿坐一会儿吧。';
  function hillside(s){
    if(name==='catDawn'||name==='cattle'){
      Object.assign(s.pasture,{cat:1,cow:2,sheep:4});
      s.bag.carrot=2;
      return;
    }
    if(s.place!=='garden'||name==='sapling')return;
    const a=s.garden;
    Object.assign(a,{name:gardenName,planted:6,letter,ribbon:'rose',quiet:4,lastRest:9});
    s.pet=5;s.harvests=40;s.sold=455;
    s.meals=1;s.recipes=['pie'];s.shared.vera=1;
    a.pages.seat=1;a.pages.border=2;
    a.layout=['border','','','','seat',''];
    if(name==='ribbon'){a.ribbon='';return}
    a.hare[0]=6;a.deer[0]=9;a.pages.easel=2;
    a.layout[2]='easel';
    if(name==='wildlife'){a.layout[4]='';return}
    s.keepsakes=[8,14,0,0];
    a.quiet=10;a.lastRest=19;a.pages.seat=2;
    a.first=18;a.bloom=18;
    if(name==='hush')return;
    s.casts=7;
    a.pages.lamppost=2;a.pages.springPool=1;
    a.layout[1]='lamppost';a.layout[3]='springPool';
    if(name==='snowWalk'){
      a.layout=['','lamppost','','','seat',''];
      a.fruit=31;a.lastApple=s.day;
      return;
    }
    a.fruit=31;a.lastApple=s.day;
    if(name==='tea'||name==='evenfall'){a.layout[5]='feast';a.pages.feast=1}
    if(name==='tea'&&!Garden.gather(s,true))throw Error('没有约到朋友');
    if(name==='evenfall'&&!Garden.open(s))throw Error('还没有等到信');
  }
  function scene(config){
    const {shot,day,minute,rain,place,x,y,rate}=config;
    name=shot;fps=rate;ticks=0;bite=0;step=0;sounds=[];
    if(config.estate){
      const k=shot==='shops'?'street':place;
      const s=shot==='farmI'?F.create('girl','艾拉','六月'):KingVisit.sample(k,F.season(day),minute);
      Object.assign(s,{place,x,y,minute,carry:false});
      if(shot==='waterfall')Works.start(s);
      return s;
    }
    if(config.royal){
      const s=F.validate(config.royal);
      F.away(s,s.crown.seen+1);
      if(!Crown.foundCity(s))throw Error('开城手续不全');
      F.advance(s,minute-s.minute);
      F.travel(s,place,x,y);s.carry=false;
      if(place==='throne'){s.crown.feast=s.day;s.workshop.stock.royalcake=1}
      return F.validate(s);
    }
    const s=F.create('girl','小禾','六一');
    Object.assign(s,{day,minute,place,x,y,weather:rain?'rain':'sun',carry:false,
      yardPlots:6,cleared:4,hens:3,chicks:[2,3],sty:true,pig:3,decor:3,buildings:Hearth.ids.slice(),visited:F.places.filter(k=>!['throne','kingdom'].includes(k))});
    s.plots=['tomato','strawberry','carrot','cabbage','tomato','strawberry','strawberry','carrot','cabbage',null]
      .map(id=>id?{id,age:F.data[id].time,watered:true}:null);
    if(shot==='village'||shot==='forest'){
      s.carry=true;s.bag.apple=2;s.bag.tomato=2;s.bag.carrot=2;
    }
    if(shot==='corn'||shot==='pig'||shot==='veggies'){
      s.plots[1].id='maize';s.plots[1].age=F.data.maize.time;
      s.bag.maize=2;s.bag.carrot=2;
      if(shot==='corn'){s.carry=true;F.setAside(s,'hen','maize')}
      if(shot==='pig'){s.role='boy';F.setAside(s,'pig','maize')}
    }
    if(shot==='porch')s.role='boy';
    if(shot==='fishing'){s.bait='fly';s.flags=['watchFloat']}
    if(shot==='supper'){
      s.guest='vera';s.meals=2;s.bonds.vera=4;s.favoriteDish='braised';
      s.recipes=['scrambled','braised'];s.menu=s.recipes.slice();
    }
    if(shot==='lights'){
      s.flags=['bridgeLights','timber'];s.festivalDay=day;
      s.recipes=['pie'];s.fishBest.sunfish=26;s.fishCount=1;s.casts=1;
      s.delights=['wreath'];
    }
    hillside(s);
    if(['tulips','sails','calves','gold','cart','avenue','fair','sparks','lastBoat'].includes(name)){
      // 在隔离的演示存档里布景，不触碰玩家数据。主程序照常校验每个字段。
      s.harvests=194;
      const a=s.ranch;
      a.slots=['windmill','inn','tower','hall','chapel','glass'];a.flag='sky';
      for(const [j,k] of Ranch.ids.entries()){
        a.pens[k]=3;
        const count=name==='calves'?4:2;
        for(let i=0;i<count;i++)a.animals.push({id:++a.serial,kind:k,name:'豆豆',born:day-(i%2?1:7),bonus:0,fed:0,last:0});
      }
      a.firstHen=true;s.warehouse.level=5;s.haul.level=5;
      if(name==='cart'){s.bag.tomato=12;s.carry=true}
      for(const k of Workshop.buildings)s.workshop.opened[k]=32;
      for(const k of Workshop.orderIds){s.workshop.delivered[k]=4;s.workshop.last[k]=30}
      for(const [i,k] of Terrace.ids.entries()){
        s.terrace.picked[k]=6;s.terrace.first[k]=18;
        for(let j=0;j<2;j++)s.terrace.rows[i][j]={id:k,day:day-13,minute:420,watered:true};
        s.wheat.plots[i]={start:(4+2*i)*1440,tilled:(6+2*i)*1440,cuts:3,plant:{at:24*1440,id:'late',weed:true,tie:true}};
      }
      s.terrace.open=6;s.wheat.brought=234;s.charter=[1,13,20,27,33,37];
      s.lake.opened=3;s.lake.work=Lake.jobs.map((v,i)=>({day:4,method:'walk',choice:[1,1,0,1][i]}));
      if(name==='lastBoat'&&!Lake.gather(s))throw Error('湖上晚会未开始');
      if(name==='sparks'&&!Ranch.feast(s))throw Error('城堡宴会未开始');
    }
    return F.validate(s);
  }
  async function load(config){
    const s=player=scene(config);
    document.getElementById('title').hidden=true;
    document.getElementById('world').hidden=false;
    document.getElementById('hud').hidden=true;
    if(!await Air.prepare(s))throw Error('场景读取失败');
    if(Fishing.active())Fishing.leave();
    camera=stage;
    S.setState(s,name==='welcome'?'cottage':'');
    S.quiet(true);
    if(name==='hush'||name==='evenfall')S.rest('garden');
    if(name==='snowWalk')S.go(706,556);
    if(name==='flock')S.go(498,725);
    if(name==='alpaca')S.go(1456,684);
    if(name==='craft')S.go(1136,689);
    if(name==='shops'){Countryside.toggle();S.refresh();S.go(1036,637)}
    if(name==='gate')S.go(838,604);
    if(name==='sparkle')Countryside.celebrate();
    if(name==='sails')S.rest('boat');
    if(name==='tulips')S.go(1012,605);
    if(name==='gold')S.go(801,475);
    if(name==='cart')S.go(1008,705);
    if(name==='avenue'){Countryside.toggle();S.refresh();S.go(1191,586)}
    if(name==='sparks')Countryside.celebrate();
    if(name==='calves')S.go(1147,616);
    if(name==='king')S.go(801,565);
    if(name==='tea'||name==='petals'){
      if(!Garden.flower(s,name==='tea'))throw Error('苹果树还没开花');
      S.gardenMoment('bloom');
    }
    if(name==='fishing'){
      if(!await Air.prepare(s,'fishing-dock'))throw Error('钓点读取失败');
      camera=pond;
      Fishing.open(s,'dock',{playing:()=>true,save(){},exit(){}});
    }
    if(name==='porch')S.rest('porch');
    if(name==='supper')S.rest('table');
    if(name==='lights')S.showLights();
    if(name==='village')S.go(457,709);
    if(name==='forest')S.go(1297,593);
    if(name==='corn'||name==='pig'){
      const hen=name==='corn';
      S.go(...(hen?[1211,600]:[1019,659]),()=>{
        S.work();
        if(!F.feed(s,hen?'hen':'pig',hen?'maize':'carrot'))throw Error('小动物还没吃饭');
        Nature.play(hen?'cluck':'snuffle');S.refresh();
      },1);
    }
    if(name==='veggies'){
      S.go(733,598,()=>{
        S.work();
        if(F.tend(s,0)!=='harvest')throw Error('番茄没有成熟');
        S.text(781,458,'番茄 +2');Nature.play('harvest');S.refresh();
      },1);
    }
    return [camera.width,camera.height];
  }
  // 仅登记这段动作应该在什么时候发声，渲染后按真实时长回放游戏自己的环境声。
  Nature.play=k=>sounds.push([ticks/fps,k]);
  const still={x:0,y:0};
  function animate(frame,total,poster){
    const s=player,f=frame/total,t=frame/fps,dt=1/fps;
    const u=f*f*(3-2*f);
    ticks=frame;
    F.tick(s,dt);
    if(name==='fishing'){
      if(!step&&t>=.18){
        Fishing.key({code:'Space',preventDefault(){}});Fishing.drop();step++;
      }
      const phase=document.getElementById('fishing').dataset.phase;
      if(phase==='bite'&&++bite>fps*.45){
        Fishing.key({code:'Space',preventDefault(){}});step++;
      }
      if(phase==='fight'&&parseFloat(document.querySelector('.tension i').style.left)>65)Fishing.drop();
      Fishing.frame(dt);
    }else{
      if(name==='catDawn'&&!step&&t>1.35){S.go(893,630);step++}
      if(name==='cattle'&&!step&&t>.55){
        S.go(961,646,()=>{
          if(!F.feed(s,'pig','carrot'))throw Error('还未喂过小猪');
          S.work();Nature.play('snuffle');S.refresh();
        },1);step++;
      }
      if(name==='sapling'&&!step){
        S.go(743,676,()=>{
          if(!Garden.plant(s,gardenName,letter))throw Error('种树失败');
          Nature.play('seed');S.gardenMoment('plant');
        },1);step++;
      }
      if(name==='ribbon'&&!step&&t>.30){
        S.go(882,552,()=>{
          if(!Garden.tie(s,'rose'))throw Error('还不能系布条');
          S.work();
        },-1);step++;
      }
      if(name==='petals'&&!step&&t>.12){Nature.play('bell');step++}
      if(name==='evenfall')s.minute=1092+154*Math.min(1,u*1.6);
      if(name==='morning'&&!step&&t>1.5){S.go(1371,612);step++}
      if(name==='welcome'&&!step&&t>1.38){S.pat();step++}
      S.update(dt,still);
      if(name==='farmI'||name==='farmIV')zoom(1.42,508,420);
      if(name==='flock')zoom(1.71-.26*u,480+115*u,523);
      if(name==='alpaca')zoom(1.8,1070+154*u,548);
      if(name==='craft')zoom(1.02+.18*u,821+67*u,458);
      if(name==='shops')zoom(1.31,686+293*u,462);
      if(name==='gate')zoom(1.18-.18*u,800,452);
      if(name==='dinner')zoom(1.03+.15*u,805,473);
      if(name==='porch')zoom(1.68+.34*u,380,392);
      if(name==='supper')zoom(1.64+.16*u,785,386);
      if(name==='welcome')zoom(1+.26*u,720,438);
      if(name==='veggies')zoom(1.33+.23*u,817,500);
      if(name==='corn')zoom(1.53+.39*u,1153+96*u,467);
      if(name==='pig')zoom(1.8+.28*u,1060+51*u,512);
      if(name==='forest')zoom(1.10,700+177*u,453);
      if(name==='village')zoom(1.12,888-187*u,439);
      if(name==='catDawn')zoom(1.39+.15*u,884+61*u,445);
      if(name==='cattle')zoom(1.45+.28*u,1040+75*u,526);
      if(name==='sapling')zoom(1.48+.55*u,713+57*u,496);
      if(name==='ribbon')zoom(1.58+.11*u,1076+41*u,322);
      if(name==='wildlife')zoom(2.11,754+85*u,619);
      if(name==='hush')zoom(1.75+.27*u,421+48*u,630);
      if(name==='snowWalk')zoom(1.04,775+55*u,443);
      if(name==='petals')zoom(1.1-.1*Math.min(1,u*1.28),818-18*u,450);
      if(name==='tea')zoom(1.07+.06*u,826,437);
      if(name==='king')zoom(1.18-.18*u,800,502-52*u);
      if(name==='throne')zoom(1.03+.13*u,806,464);
      if(name==='tulips')zoom(1.12-.12*u,744+56*u,455);
      if(name==='sails')zoom(1.67+.28*u,Countryside.boatX(t),329);
      if(name==='calves')zoom(1.42+.28*u,668+401*u,502);
      if(name==='gold')zoom(1.15-.15*u,800,496);
      if(name==='cart')zoom(1.19+.24*u,906+175*u,503);
      if(name==='avenue')zoom(1.12,715+175*u,473);
      if(name==='fair')zoom(1.33-.33*u,815,400);
      if(name==='lastBoat')zoom(1.11-.11*u,861,449);
      if(name==='evenfall')zoom(1.17-.17*u,820-20*u,450);
      S.draw();
    }
    if(name==='evenfall'&&t>=3.16){
      const c=camera.getContext('2d');c.save();
      c.setTransform(camera.width/1600,0,0,camera.height/900,0,0);
      c.globalAlpha=Math.min(1,(t-3.16)/.95);
      const base=c.createRadialGradient(330,170,27,330,170,318);
      base.addColorStop(0,'#132433cb');base.addColorStop(1,'#13243300');
      c.fillStyle=base;c.fillRect(0,0,675,500);
      c.fillStyle='#fff1c4';c.shadowBlur=13;c.shadowColor='#171712';c.textAlign='center';
      c.font='bold 85px KaiTi,STKaiti,serif';c.fillText('晚 风 谷',330,168);
      c.font='34px KaiTi,STKaiti,serif';c.fillText('等 一 树 花 开',330,229);
      c.restore();
    }
    if(poster)return;
    // 片尾只叠片名，底下的灯会仍在照常进行。
    if((name==='lights'||name==='lastBoat'||name==='sparkle')&&t>=3.32){
      const c=camera.getContext('2d');c.save();
      c.setTransform(camera.width/1600,0,0,camera.height/900,0,0);
      c.globalAlpha=Math.min(1,(t-3.32)/.9);
      const base=c.createRadialGradient(385,244,15,385,244,318);
      base.addColorStop(0,'#182e34cf');base.addColorStop(1,'#182e3400');
      c.fillStyle=base;c.fillRect(0,0,755,632);
      c.fillStyle='#fff2c4';c.shadowBlur=14;c.shadowColor='#1d1b13';c.textAlign='center';
      c.font='bold 87px KaiTi,STKaiti,serif';c.fillText('晚 风 谷',385,246);
      c.font='32px KaiTi,STKaiti,serif';c.fillText(name==='sparkle'?'风 车 与 炉 火':name==='lastBoat'?'湖 上 有 星 光':'溪 桥 来 信',385,307);
      c.restore();
    }
    return camera.toDataURL('image/jpeg',.967).split(',')[1];
  }
  window.Reel={load,animate,still:()=>camera.toDataURL('image/jpeg',.96).split(',')[1],
    get finish(){return [sounds,step]}};
})();
