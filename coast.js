// 白帆渡口。旅店的日落是可以回看的景色，农场仍按原来的时钟走。
(() => {
  'use strict';
  const F=window.Farm;
  const create=()=>({stay:0});
  function restore(raw,day){
    if(!Number.isSafeInteger(raw?.stay)||raw.stay<0||raw.stay>day)throw Error('旅店的住客簿不完整。');
    return {stay:raw.stay};
  }
  function stay(s){
    if(s.place!=='coast'||s.coast.stay===s.day)return false;
    if(!s.coast.stay)F.note(s,'和'+s.dog+'在白帆渡口看了一场日落。海风吹进窗来，桌上有热茶和草莓挞。');
    s.coast.stay=s.day;
    window.Hearth?.enjoy(s,'balcony',4);
    return true;
  }
  function actions(ui,state){
    const {btn,show,item,controls,html,travel}=ui;
    const here=fn=>state().place==='coast'?fn():travel('coast',fn);
    function coast(){
      const s=state(),sea=s.place==='coast';
      const trip=(id,pic,name,line,arg='')=>btn(id,item(pic)+'<span><b>'+name+'</b><small>'+line+'</small></span>','shore-card',arg);
      const lead='<div class="shore-post"><span>白帆渡口</span><small>'+F.clock(s)+'　·　'+F.skyName(s)+'</small></div>';
      show('coast','去看海吧',lead+'<div class="shore-days">'+
        trip('sailing','boat','帆船出海','朝红旗掌舵 · '+Sailing.count(s)+' / 3 枚航印')+
        trip('tide','shell','礁石赶海','找找水泡和闪光 · '+Tide.count(s)+' / 12')+
        trip('balcony','house','住进海景旅店','和'+html(s.dog)+'在阳台看晚霞')+
        trip('rare','cria','海岸伙伴',Rare.headline(s,'sea'),'sea')+
        '</div>'+controls(btn('beach','坐下听海'),btn(sea?'close':'travel',sea?'去沙滩散步':'出发去海边','primary','coast'),btn('coastPhoto','寄明信片')),'wide-page shore-page');
    }
    function balcony(){
      const s=state();
      if(stay(s)){Nature.play('door');ui.save()}
      show('balcony','海景旅店 · 窗外的晚霞',
        '<div class="balcony-view"><div class="balcony-sun"></div><span>白帆渡口　·　海景旅店</span>'+
        '<div class="balcony-dusk"><b>给'+html(s.name)+'和'+html(s.dog)+'留的窗边座。</b><small>这片晚霞随时都能看，山谷的时间照常走。</small></div></div>'+
        controls(btn('coast','再逛逛'),btn('close','下楼去沙滩','primary'),btn('travel','回小屋','soft','cottage')),'balcony-page');
    }
    return {coast,coastPhoto:()=>here(ui.photo),balcony:()=>here(balcony),sailing:()=>here(()=>Sailing.open(state(),ui)),
      tide:()=>here(()=>Tide.open(state(),ui)),beach:()=>here(()=>ui.rest('beach')),
      hunting(){
        const enter=()=>Hunting.open(state(),ui);
        if(state().place==='wood')enter();else travel('wood',enter);
      }};
  }
  function surf(s,g,t){
    Air.water(g,s,t,627,339,246,47,38);
    Air.water(g,s,t,1054,290,386,112,101);
    Air.water(g,s,t,809,469,300,38,34);
    // 近岸泡沫沿沙滩的弧线推进再退下去，岸边转弯处一段段错开。
    g.save();g.lineCap='round';
    for(let i=0;i<60;i++){
      const x=673+i*14.8;
      if(x>1132&&x<1319)continue;
      const a=(t*.205+i*.011)%1,w=Math.sin(a*Math.PI);
      const y=506+88*(1-Math.exp((670-x)/355))+10*w-6+3*Math.sin(i*.47+a*3);
      g.strokeStyle='rgba(255,255,243,'+(.61*w*w)+')';
      g.lineWidth=1.5+w*2.4;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+7,y+3*w,x+17,y+1);g.stroke();
    }
    g.restore();
  }
  function lights(s,g,t){
    const n=F.night(s);if(n<.04)return;
    g.save();g.globalCompositeOperation='screen';g.globalAlpha=n;
    for(const [x,y,r] of [[176,358,52],[257,422,120],[458,207,59],[321,262,81],[606,238,36]]){
      Air.glow(g,x,y,r,'#ffb64bba');
    }
    const a=Math.sin(t*.95);
    g.translate(1295,172);g.scale(a,1);
    const beam=g.createLinearGradient(0,0,712,0);
    beam.addColorStop(0,'#ffeca49c');beam.addColorStop(1,'#ffeca400');
    g.fillStyle=beam;g.beginPath();g.moveTo(0,-3);g.lineTo(712,-28);g.lineTo(712,101);g.lineTo(0,2);g.fill();
    g.restore();Air.glow(g,1295,172,34,'rgba(255,232,140,'+n+')');
  }
  function chime(g,t){
    g.save();g.translate(396,254);g.rotate(Math.sin(t*1.83)*.095);
    g.strokeStyle='#754728';g.lineWidth=3;
    g.beginPath();g.moveTo(-28,39);g.lineTo(0,1);g.lineTo(28,39);g.closePath();g.stroke();
    for(let i=-1;i<=1;i++){
      const x=23*i,y=115-Math.abs(i)*25,a=x+Math.sin(t*2.2+i)*5;
      g.beginPath();g.moveTo(x,39);g.lineTo(a,y);g.stroke();
      Air.oval(g,a,y-19,4,5,'#ffbe4b');
      g.save();g.translate(a,y);g.rotate(.15*i);g.lineWidth=1.5;
      g.fillStyle=['#f9b297','#fff7cc','#8bd7d2'][i+1];
      g.beginPath();g.moveTo(0,-10);g.bezierCurveTo(-24,3,-12,16,0,12);g.bezierCurveTo(13,16,24,2,0,-10);g.fill();g.stroke();
      for(const d of [-6,0,6]){g.beginPath();g.moveTo(0,-7);g.lineTo(d,11);g.stroke()}
      g.restore();
    }
    g.restore();
  }
  window.Coast={create,restore,stay,actions,surf,lights,chime};
})();
