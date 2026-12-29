// 山谷共享的光线、空气与水面。手机只解码当前和相邻的几幅大图。
(() => {
  'use strict';
  const F=window.Farm, seasons=['','-autumn','-winter','-spring'];
  const background=new Map();
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  function load(name){
    const found=background.get(name);
    if(found){
      background.delete(name);background.set(name,found);return found;
    }
    const img=new Image();
    const ready=new Promise(resolve=>{
      const timeout=setTimeout(()=>{img.removeAttribute('src');failed()},18000);
      function done(ok){
        clearTimeout(timeout);img.onload=img.onerror=null;resolve(ok);
      }
      img.onload=()=>done(true);
      function failed(){
        // 连接恢复后允许重试。绘制循环不应每帧都重复请求一张丢失的图片。
        setTimeout(()=>{if(background.get(name)?.img===img)background.delete(name)},2400);
        done(false);
      }
      img.onerror=failed;
    });
    img.src=assetURL('assets/'+name+'.webp');
    const item={img,ready};
    background.set(name,item);
    if(background.size>5)background.delete(background.keys().next().value);
    return item;
  }
  function imageFor(s,name=s.place){
    const suffix=name==='throne'?'':name==='coast'&&F.season(s.day)!==2?'':seasons[F.season(s.day)];
    const layer=load(name+suffix);
    if(layer.img.complete&&layer.img.naturalWidth)return layer.img;
    const quick=window.Opening?.images[name]?.img;
    if(quick)return quick;
    return suffix?load(name).img:layer.img;
  }
  async function prepare(s,name=s.place){
    const primary=load(name+(name==='throne'?'':name==='coast'&&F.season(s.day)!==2?'':seasons[F.season(s.day)]));
    window.Actors?.prepare(s,name);
    if(window.Opening?.images[name]?.img.naturalWidth)return true;
    if(await primary.ready)return true;
    return load(name).ready;
  }
  let seed=431;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const dots=n=>Array.from({length:n},()=>[rand(),rand(),rand(),rand()]);
  const stars=dots(93), rain=dots(390), ripple=dots(45), motes=dots(56), waves=dots(215),leaves=dots(37);
  function oval(g,x,y,rx,ry,color,angle=0){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fill();
  }
  function glow(g,x,y,r,color){
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(1,'rgba(255,202,73,0)');
    g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function ring(g,x,y,r,a,ratio=.29){
    if(r<=0||a<=0)return;
    g.beginPath();g.ellipse(x,y,r,r*ratio,0,0,Math.PI*2);
    g.lineWidth=Math.max(1.3,r/40);g.strokeStyle='rgba(230,250,250,'+a+')';g.stroke();
  }
  const gold=s=>clamp(1-Math.abs(s.minute-1095)/115);
  const warm=s=>Math.max(gold(s),.295*clamp(1-Math.abs(s.minute-395)/86));
  function water(g,s,t,x,y,w,h,amount=95){
    const sunset=gold(s),d=F.night(s);
    const tint=sunset>.42?'255,212,120':d>.52?'184,234,249':'255,254,224';
    g.save();g.lineCap='round';
    for(let i=0;i<amount;i++){
      const [a,b,c,f]=waves[i];
      const u=x+(a+.018*Math.sin(t*.62+12*b))*w,v=y+h*(b+.008*Math.cos(1.2*t+a*18));
      const q=.5+.5*Math.sin(t*(1.25+c)+48*d+f*37+a*3);
      if(q<.2)continue;
      const len=(.0015+.022*c)*w;
      g.strokeStyle='rgba('+tint+','+q*q*(.22+f*.6)+')';
      g.lineWidth=.8+clamp(h/225,.5,1.25)*b*2.3;
      g.beginPath();g.moveTo(u-len*q,v);g.quadraticCurveTo(u,v-1.25*q,u+len*q,v+.25);g.stroke();
    }
    if(sunset>.03||d>.48&&s.weather==='sun'){
      const x0=x+w*(.56-.08*sunset);
      for(const [a,b,c,f] of stars){
        const v=y+b*h,r=4+c*32;
        const u=x0+(a-.5)*w*(.07+.23*b)+6*Math.sin(t+b*62);
        oval(g,u,v,r,1.5+c*1.3,'rgba('+tint+','+(.48+.42*Math.sin(2*t+f*17))*Math.max(sunset,d*.6)+')');
      }
    }
    g.restore();
  }
  function light(g,s,t,lamps=[],fishing=false){
    const dark=F.night(s),golden=warm(s),wet=s.weather==='rain',indoors=!fishing&&(s.place==='cottage'||s.place==='throne');
    g.save();
    if(golden){
      const haze=g.createLinearGradient(0,0,0,900);
      haze.addColorStop(0,'rgba(255,126,96,'+golden*.51+')');
      haze.addColorStop(.39,'rgba(255,180,52,'+golden*.29+')');
      haze.addColorStop(1,'rgba(226,109,35,'+golden*.14+')');
      g.fillStyle=haze;g.fillRect(0,0,1600,900);
      if(!wet)glow(g,910,158,430,'rgba(255,223,126,'+golden*.46+')');
    }
    if(wet){
      g.fillStyle=F.snow(s)?'#6186b031':indoors?'#34567e46':'#32597d4d';
      g.fillRect(0,0,1600,900);
    }
    if(dark){
      const party=!fishing&&(s.place==='lake'&&Lake.party(s)||s.place==='ranch'&&Ranch.party(s));
      if(party){
        const veil=g.createLinearGradient(0,0,0,900);
        for(const [pos,a] of [[0,.82],[.34,.65],[.57,.31],[.8,.48],[1,.69]])veil.addColorStop(pos,'rgba(12,29,66,'+dark*a+')');
        g.fillStyle=veil;
      }else g.fillStyle='rgba(12,29,66,'+dark*(indoors?.56:.705)+')';
      g.fillRect(0,0,1600,900);
      const sky=g.createLinearGradient(0,0,0,360);
      sky.addColorStop(0,'rgba(10,20,55,'+dark*.81+')');sky.addColorStop(1,'rgba(13,26,67,0)');
      g.fillStyle=sky;g.fillRect(0,0,1600,360);
      if(!wet&&!indoors&&!fishing)for(const [a,b,c,d] of stars){
        if(a<.32||a>.88||s.place==='wood'&&(a<.4||a>.64)||s.place==='village'&&(a<.43||a>.68))continue;
        oval(g,a*1600,b*112,c*1.7,c*1.7,'rgba(255,247,202,'+dark*(.58+.41*Math.sin(t*1.9+d*12))+')');
      }
    }
    g.globalCompositeOperation='screen';
    g.globalAlpha=clamp(.055+.99*dark+(wet?.22:0)+golden*.35);
    for(const [x,y,r] of lamps){
      glow(g,x,y,r,'#ff9820b7');glow(g,x,y,r*.51,'#ffce635c');
      if(dark>.2)glow(g,x,y,r*.18,'#fff3a6be');
    }
    g.restore();
  }
  function weather(g,s,t,fishing=false){
    const dark=F.night(s),wet=s.weather==='rain',indoor=!fishing&&s.place==='cottage',season=F.season(s.day);
    if(!fishing&&s.place==='throne')return;
    g.save();
    if(indoor){
      g.beginPath();g.rect(491,114,623,241);g.rect(1546,172,54,184);g.clip();
    }
    if(wet&&season!==2){
      g.lineWidth=1.42;g.strokeStyle='#edf7ff79';g.beginPath();
      for(const [a,b,c,d] of rain){
        const y=(t*(485+c*336)+b*990)%990-45,x=a*1760-y*.15;
        g.moveTo(x,y);g.lineTo(x-2-d,y+9+11*c);
      }
      g.stroke();
      if(!fishing&&s.place==='yard'){
        g.strokeStyle='#e3f6ffb0';g.lineWidth=2.3;g.beginPath();
        for(let i=0;i<10;i++){
          let y=((t*1.6+i*.43)%1)**2*234+250;
          g.moveTo(24+i*39,y);g.lineTo(24+i*39,y+8);
        }
        g.stroke();
      }
      if(!indoor)for(const [a,b,c] of ripple){
        const f=(c+t)%1;
        ring(g,50+a*1500,(fishing?320:527)+b*(fishing?528:307),f*(fishing?32:16),.72-f*.72);
      }
    }else if(wet){
      for(const [a,b,c,d] of rain){
        const x=a*1680-40+22*Math.sin(t*.96+b*23);
        const y=(b*982+t*(50+d*65))%982-40;
        oval(g,x,y,1.5+c*2.6,1.5+c*2.6,'rgba(255,255,251,'+(.55+.4*d)+')');
      }
    }else{
      if(season===3||season===1)for(const [a,b,c,d] of leaves){
        const x=(a*1710+t*(16+d*39)+31*Math.sin(t+c*20))%1710-55;
        const y=(b*990+t*(28+d*42))%990-42;
        oval(g,x,y,3+c*6,1.1+Math.abs(Math.sin(t*2+c*63))*3,season===1?(d>.5?'#ba5621bf':'#e59229bf'):'#fff1f4da',t*1.28+d*23);
      }
      if(season!==2)for(const [a,b,c,d] of motes){
        const x=a*1530+30*Math.sin(t*.28+c*9),y=b*510+270+15*Math.cos(t*.6+d*18);
        g.globalAlpha=(.45+.4*Math.sin(t*1.6+c*20))*(.38+.62*dark);
        if(dark>.05)glow(g,x,y,9,'#fcfa73');
        oval(g,x,y,c*2+1,c*2+1,'#ffffb1');
      }
    }
    g.restore();
  }
  window.Air={prepare,imageFor,clamp,oval,glow,ring,water,light,weather,rand,dots};
})();
