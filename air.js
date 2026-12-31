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
  const still=window.matchMedia?.('(prefers-reduced-motion: reduce)');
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
    const sunset=s.weather==='sun'?gold(s):0,d=F.night(s);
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
    if(s.weather==='sun'&&(sunset>.03||d>.48)){
      // 远处的溪面只有十几像素高，高光也要收小、留出间隙。
      const x0=x+w*(.56-.08*sunset),scale=clamp(h/84,.16,1),thin=Math.sqrt(scale);
      for(let i=0;i<stars.length;i+=h<48?3:1){
        const [a,b,c,f]=stars[i],v=y+b*h,r=(4+c*32)*scale;
        const u=x0+(a-.5)*w*(.07+.23*b)+6*Math.sin(t+b*62);
        oval(g,u,v,r,(1.5+c*1.3)*thin,'rgba('+tint+','+(.48+.42*Math.sin(2*t+f*17))*Math.max(sunset,d*.6)*thin+')');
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
  // 三季小院共用的斜檐。各自从瓦缝攒成一滴，落在花丛、石阶和檐下的浅水里。
  // 每行依次是檐口横坐标、落点高度、滴水间隔、起始相位和水洼半径。
  const eaves=[
    [117,434,1.67,.83,0],[145,462,1.12,.14,0],[167,412,1.43,.63,0],
    [256,445,1.27,.35,12],[272,456,2.05,.82,0],[349,443,1.83,.51,10],
    [364,458,1.39,.03,0],[430,431,1.21,.42,0]
  ];
  function groundRain(g,s,t,view){
    if(s.weather!=='rain'||F.snow(s)||s.place==='cottage'||s.place==='throne')return;
    const [l,u,w,h]=view,quiet=still?.matches;
    g.save();g.lineCap='round';
    if(s.place==='yard'&&l<450&&u<480){
      for(const [x,end,period,offset,r] of eaves){
        if(x<l-20||x>l+w+20)continue;
        const y=225+.069*x,age=quiet?0:(t+period*offset)%period;
        const fall=Math.sqrt((end-y)/980),wait=period-fall-.33;
        if(age<wait){
          const swell=quiet?.67:age/wait;
          oval(g,x,y+1+2*swell,1.1+swell,1.3+2.1*swell,'#e5f5ffbe');
        }else if(age<wait+fall){
          const f=(age-wait)/fall,px=x-f*5,py=y+3+(end-y-3)*f*f;
          g.strokeStyle='#edfaffce';g.lineWidth=2.1;
          g.beginPath();g.moveTo(px+.3,py-3-7*f);g.lineTo(px,py);g.stroke();
          oval(g,px,py,1.5,2,'#eafcffb6');
        }else{
          const f=(age-wait-fall)/.33;
          if(r)ring(g,x-5,end,r*f,.66*(1-f),.22);
          if(f<.6)for(const d of [-1,1]){
            oval(g,x-5+d*f*13,end-4*Math.sin(f*5),1.35,1,'#f2fbffb5');
          }
        }
      }
    }
    // 地面涟漪在人物和菜畦之前绘制。雨丝仍在前景，缩放时两层都固定在世界坐标上。
    if(!quiet)for(const [a,b,c,d] of ripple){
      const x=50+a*1500,y=527+b*307;
      if(x<l-17||x>l+w+17||y<u-6||y>u+h+6)continue;
      const f=(c+t*(.63+d*.38))%1;
      if(f<.68)ring(g,x,y,(7+b*9)*f/.68,.5*(1-f/.68),.24);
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
      const quiet=still?.matches;
      for(let i=0;i<rain.length;i+=quiet?4:1){
        const [a,b,c,d]=rain[i];
        const y=((quiet?0:t)*(485+c*336)+b*990)%990-45,x=a*1760-y*.15;
        g.moveTo(x,y);g.lineTo(x-2-d,y+9+11*c);
      }
      g.stroke();
      if(fishing&&!quiet)for(const [a,b,c] of ripple){
        const f=(c+t)%1;
        ring(g,50+a*1500,320+b*528,f*32,.72-f*.72);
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
  window.Air={prepare,imageFor,clamp,oval,glow,ring,water,light,groundRain,weather,rand,dots};
})();
