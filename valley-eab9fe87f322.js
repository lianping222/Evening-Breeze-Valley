// 晚风谷 · 院子里的风声、水声和动作音效。动物叫声用本地音频播放，风、水和操作声实时合成。
(() => {
  'use strict';

  let ctx, master, noise, grass, creek, rain;
  let started = false, enabled = true, paused = false, away = false;
  let wet = false, night = 0, breeze = 1, nextBird = 0;
  let natureTimer, suspendTimer;
  const lastPlay = new Map();
  let place='yard';
  const calls=Object.create(null);
  function call(name,level){
    try{
      if(!calls[name]){
        const audio=new Audio();
        audio.playsInline=true;audio.src=assetURL('assets/'+name+'.mp3');
        calls[name]=audio;
      }
      const a=calls[name];
      a.currentTime=0;a.volume=level;
      const p=a.play();if(p)p.catch(()=>{});
    }catch(_){}
  }
  const random = (low, high) => low + Math.random() * (high - low);
  const wanted = () => started && enabled && !paused && !away && !document.hidden;
  const silent = () => {};

  function band(frequency, q) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = q;
    return filter;
  }

  // 三层底声共用一小段白噪声，滤波、起点和播放速度各自独立。
  function bed(hz, q, speed) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.playbackRate.value = speed;
    const volume = ctx.createGain();
    volume.gain.value = 0;
    source.connect(band(hz, q)).connect(volume).connect(master);
    source.start(0, random(0, noise.duration));
    return volume.gain;
  }

  function mix() {
    const t = ctx.currentTime;
    const room=place==='cottage', water=place==='coast'||place==='works'||place==='lake'||place==='water'||place==='brook'||place==='wood';
    grass.setTargetAtTime((room?.011:.044) * breeze * (1 - night * 0.48), t, 1.05);
    creek.setTargetAtTime((room?.003:water?.046:.019) * (1 - night * 0.25), t, 0.7);
    rain.setTargetAtTime(wet ? (room?.019:.045) * (0.8 + breeze * 0.2) : 0, t, 0.5);
  }

  function init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 4.3), ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; ++i) samples[i] = Math.random() * 2 - 1;
    grass = bed(560, 0.86, 0.73);
    creek = bed(1780, 1.2, 0.94);
    rain = bed(3100, 0.7, 1.07);
    lastPlay.clear();
    nextBird = 0;
    ctx.onstatechange = () => {
      if (ctx.state === 'running') {
        if (wanted()) fadeIn();
        else suspend();
      } else {
        stopNature();
      }
    };
  }

  // 短声只在需要时创建，所有起止时间均按音频时钟安排。
  function pulse(source, output, delay, length, peak, attack) {
    const t = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.00001, t + length);
    output.connect(gain).connect(master);
    source.onended = () => {
      source.disconnect();
      if (source !== output) output.disconnect();
      gain.disconnect();
    };
    if (source === output) source.start(t);
    else source.start(t, random(0, noise.duration - length));
    source.stop(t + length);
  }

  function glide(from, to, length, peak, delay = 0, attack = 0.004) {
    const s = ctx.createOscillator();
    const t = ctx.currentTime + delay;
    s.frequency.setValueAtTime(from, t);
    s.frequency.exponentialRampToValueAtTime(to, t + length * 0.62);
    pulse(s, s, delay, length, peak, attack);
  }

  function rustle(hz, q, length, peak, delay = 0, attack = 0.01) {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const filter = band(hz, q);
    s.connect(filter);
    pulse(s, filter, delay, length, peak, attack);
  }

  function drops(count, volume, spread) {
    for (let i = 0; i < count; ++i) {
      const f = random(520, 1550);
      glide(f, f * random(1.25, 2.05), random(0.046, 0.105),
        volume * random(0.4, 1), random(0, spread), 0.002);
    }
  }

  function outdoors() {
    natureTimer = undefined;
    if (!wanted() || ctx.state !== 'running') return;
    breeze = random(0.55, 1.38);
    mix();
    if (place === 'coast') {
      // 沙滩上的浪分两层，先是低低的涌浪，泡沫稍后散开。
      rustle(350, .52, 3.9, .14, 0, 1.45);
      rustle(2400, .7, 2.9, .064, .85, .86);
      if (wet) drops(5, .009, 1.6);
      natureTimer = setTimeout(outdoors, random(3400, 4950));
      return;
    }
    if (wet) {
      drops(4, 0.009, 1.25);
      rustle(3800, 1.4, 0.62, 0.018, random(0, 0.7), 0.085);
    } else if (night > 0.53) {
      // 蟋蟀的短促摩擦声，偶尔停几秒。
      if (Math.random() < 0.73) {
        const f = random(3150, 3920);
        for (let i = 0; i < 4; ++i) {
          rustle(f, 30, 0.07, 0.048 * night, 0.079 * i, 0.015);
        }
      }
    } else if (ctx.currentTime >= nextBird) {
      const f = random(1650, 2360);
      glide(f, 1.6 * f, 0.18, 0.013, 0.16, 0.048);
      glide(f * 1.42, f * 0.92, 0.135, 0.009, 0.29, 0.034);
      nextBird = ctx.currentTime + random(9, 21);
    } else if (Math.random() < 0.4) {
      drops(2, 0.006, 0.8);
    }
    natureTimer = setTimeout(outdoors, random(1800, 3900));
  }

  const effects = {
    morning(){call('rooster',.35)},
    welcome(){call('greeting',.52)},
    cluck(){call('cluck',.63)},
    snuffle(){call('snuffle',.61)},
    cast(){rustle(940,.86,.48,.17,0,.14);rustle(2660,1.1,.32,.12,.07,.06)},
    plop(){glide(235,103,.215,.105);drops(4,.031,.22);rustle(1670,1.15,.42,.14,0,.045)},
    nibble(){glide(680,1320,.063,.018);rustle(1160,1.02,.096,.036)},
    bite(){glide(357,122,.16,.13);rustle(985,1.2,.38,.19,0,.022);drops(6,.03,.29)},
    reel(){rustle(1850,4,.07,.075);rustle(3460,2,.04,.07,.032,.002);glide(720,481,.044,.012)},
    snap(){rustle(2320,2.3,.18,.16);glide(922,189,.19,.046)},
    land(){rustle(777,.5,.65,.25,0,.04);rustle(1320,1.5,.38,.18,.18);drops(13,.033,.48)},
    cook(){rustle(2870,.78,.98,.165,0,.04);rustle(3820,1.06,.65,.11,.18,.03);drops(6,.009,.45)},
    chop(){rustle(346,.86,.26,.27);glide(168,90,.19,.145);rustle(1110,.8,.11,.11)},
    door(){rustle(380,.92,.36,.16);glide(420,209,.13,.036,.076);glide(171,70,.22,.11,.26)},
    bell(){
      for(const f of [412,824,1123,1710,2372])glide(f,f*.999,2.8,.026*(412/f)**.5,.02,.005);
      rustle(1280,1.3,.11,.06);
    },
    click() {
      glide(590, 265, 0.068, 0.072);
      rustle(1400, 1.2, 0.05, 0.07, 0, 0.002);
    },
    seed() {
      rustle(680, 0.78, 0.24, 0.24);
      glide(315, 123, 0.12, 0.083, 0.03);
    },
    water() {
      rustle(2600, 1.05, 0.67, 0.13, 0, 0.12);
      drops(9, 0.04, 0.45);
    },
    harvest() {
      rustle(1800, 0.68, 0.31, 0.17, 0, 0.03);
      glide(360, 980, 0.155, 0.091, 0.067);
      rustle(980, 0.95, 0.19, 0.13, 0.12);
    },
    coins() {
      for (const dt of [0, 0.078]) {
        rustle(3900, 1.5, 0.045, 0.081, dt, 0.002);
        const f = random(1350, 1460);
        glide(f, f * 0.981, 0.27, 0.042, dt, 0.002);
        glide(f * 2.52, f * 2.47, 0.14, 0.012, dt, 0.002);
      }
    },
    pet() {
      for (const dt of [0, 0.26]) {
        rustle(815, 0.8, 0.39, 0.2, dt, 0.068);
        rustle(1820, 1.2, 0.28, 0.077, dt + 0.055, 0.05);
      }
    },
    egg() {
      rustle(930, 1.2, 0.09, 0.1);
      glide(780, 565, 0.099, 0.066);
      glide(1670, 1560, 0.077, 0.023, 0.014);
    },
    sleep() {
      rustle(410, 0.67, 1.36, 0.24, 0, 0.19);
      rustle(1220, 0.96, 1.1, 0.081, 0.09, 0.22);
    }
  };

  function stopNature() {
    clearTimeout(natureTimer);
    natureTimer = undefined;
  }

  function fadeIn() {
    if (natureTimer !== undefined) return;
    master.gain.setTargetAtTime(0.78, ctx.currentTime, 0.025);
    outdoors();
  }

  function suspend() {
    if (wanted() || !ctx || ctx.state === 'closed') return;
    try {
      // 用户可能在系统完成挂起之前就重新打开了音效。
      ctx.suspend().then(() => {
        if (wanted() && ctx.state === 'suspended') sync();
      }).catch(silent);
    } catch (_) {}
  }

  function sync() {
    clearTimeout(suspendTimer);
    try {
      if (!wanted()) {
        for(const a of Object.values(calls))a.pause();
        stopNature();
        if (!ctx || ctx.state === 'closed') return;
        if (!away && !document.hidden && ctx.state === 'running') {
          master.gain.setTargetAtTime(0, ctx.currentTime, 0.009);
          suspendTimer = setTimeout(suspend, 65);
        } else {
          master.gain.setValueAtTime(0, ctx.currentTime);
          suspend();
        }
        return;
      }
      if (!ctx || ctx.state === 'closed') {
        try { init(); } catch (_) {
          const failed = ctx;
          ctx = null;
          if (failed && failed.state !== 'closed') failed.close().catch(silent);
          return;
        }
      }
      if (!ctx) return;
      if (ctx.state !== 'running') ctx.resume().catch(silent);
      else fadeIn();
    } catch (_) {
      // 设备禁用音频时，游戏的其它操作照常进行。
    }
  }

  function retry() {
    if (wanted() && ctx && ctx.state !== 'running') sync();
  }
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { away = true; sync(); });
  window.addEventListener('pageshow', () => { away = false; sync(); });
  // iOS 从锁屏或通话返回后，可能要等下一次手势才能恢复。
  for (const event of ['pointerdown', 'touchend', 'keydown']) {
    document.addEventListener(event, retry, { capture: true, passive: true });
  }

  window.Nature = {
    start() { started = true; sync(); },
    set(value) { enabled = !!value; sync(); },
    pause() { paused = true; sync(); },
    resume() { paused = false; sync(); },
    weather(isRaining, nightLevel, nextPlace='yard') {
      const level = Math.round(Math.max(0, Math.min(1, Number(nightLevel) || 0)) * 25) / 25;
      if (wet === !!isRaining && night === level && nextPlace===place) return;
      place=nextPlace;
      wet = !!isRaining;
      night = level;
      if (wanted() && ctx && ctx.state === 'running') mix();
    },
    play(name) {
      if (!wanted() || !ctx || !Object.prototype.hasOwnProperty.call(effects, name)) return;
      try {
        if (ctx.state !== 'running') retry();
        const now = ctx.currentTime;
        if (now - (lastPlay.get(name) ?? -1) < 0.055) return;
        lastPlay.set(name, now);
        effects[name]();
      } catch (_) {}
    }
  };
})();

;
// 《晚风谷》山谷时钟、农事与存档。不依赖浏览器的画面、音效和本地时区。
(() => {
  'use strict';

  const key='evening-breeze.valley.save.7',coastKey='evening-breeze.valley.save.6',millKey='evening-breeze.valley.save.5',
    lakeKey='evening-breeze.valley.save.4',gardenKey='evening-breeze.valley.save.3',
    previousKey='evening-breeze.valley.save.2',legacyKey='evening-breeze.valley.save.1';
  const places=['yard','cottage','brook','village','wood','meadow','garden','lake','ranch','terrace','wheat','kingdom','throne','works','coast'];
  const firstCrops=['tomato','carrot','cabbage','strawberry'];
  const crops=[...firstCrops,'maize'];
  const foods={hen:['maize','grain'],pig:['carrot','maize','grain']};
  const troughSize=3;
  const newFish=['chub','tench','eel','salmon','koi','sturgeon'];
  const seafood=['pomfret','prawn','blueCrab'];
  const fish=['carp','trout','perch','sunfish','pike','common','catfish','minnow','crayfish','moonfish',...newFish];
  const supplies=['milk','flour','pork','wood','honey'];
  const oldTime={tomato:72,carrot:42,cabbage:100,strawberry:135,maize:84};
  const data={
    tomato:     {name:'番茄',price:4,sale:5,time:240},
    carrot:     {name:'胡萝卜',price:2,sale:3,time:120},
    cabbage:    {name:'卷心菜',price:5,sale:7,time:360},
    strawberry: {name:'草莓',price:8,sale:11,time:720},
    egg:        {name:'鸡蛋',sale:5},
    carp:       {name:'银鲫鱼',sale:7},
    trout:      {name:'虹鳟',sale:12},
    perch:      {name:'河鲈',sale:10},
    sunfish:    {name:'晚霞鱼',sale:21},
    pike:       {name:'白斑狗鱼',sale:17},
    common:     {name:'野鲤',sale:14},
    catfish:    {name:'大口鲶',sale:15},
    minnow:     {name:'银条鱼',sale:4},
    crayfish:   {name:'小龙虾',sale:8},
    moonfish:   {name:'月光鱼',sale:32},
    mushroom:   {name:'牛肝菌',sale:5},
    berry:      {name:'黑莓',sale:4},
    mint:       {name:'薄荷',sale:3},
    truffle:    {name:'黑松露',sale:19},
    milk:       {name:'鲜奶',price:4,sale:2},
    flour:      {name:'面粉',price:3,sale:1},
    pork:       {name:'猪排',price:12,sale:6},
    wood:       {name:'木料',price:24,sale:3},
    honey:      {name:'蜂蜜',price:6,sale:3},
    apple:      {name:'苹果',sale:5},
    daisies:    {name:'雏菊',sale:3},
    shell:      {name:'珍珠贝',sale:6},
    maize:      {name:'甜玉米',price:3,sale:4,time:300},
    chub:       {name:'溪哥鱼',sale:9},
    tench:      {name:'绿丁鱥',sale:13},
    eel:        {name:'银鳗',sale:24},
    salmon:     {name:'红鲑',sale:34},
    koi:        {name:'锦鲤',sale:88},
    sturgeon:   {name:'金背鲟',sale:168},
    duckEgg:    {name:'鸭蛋',sale:9},
    pomfret:    {name:'鲳鱼',sale:5},
    prawn:      {name:'海虾',sale:7},
    blueCrab:   {name:'梭子蟹',sale:9}
  };
  const ids=Object.keys(data);
  const friends=['vera','otto','neighbor','angler'];
  const guestNames={vera:'薇拉',otto:'奥托',angler:'老乔'};
  const seasonNames=['夏','秋','冬','春'];
  // 保持原来的季节编号和初夏开局。七天夏、八天秋、七天冬、八天春。
  const yearLength=30,starts=[0,7,15,22],lengths=[7,8,7,8];
  const season=day=>{const n=(day-1)%yearLength;return n<7?0:n<15?1:n<22?2:3};
  const seasonLength=day=>lengths[season(day)];
  const dayOfSeason=day=>(day-1)%yearLength+1-starts[season(day)];
  const seasonName=day=>['初','仲','暮'][Math.floor((dayOfSeason(day)-1)*3/seasonLength(day))]+seasonNames[season(day)];
  // 老照片、写生仍按当时的季节归册。当天的天气和新记录使用新日历。
  const historicSeason=(day,i)=>season(day)===i||Math.floor((day-1)/12)%4===i;
  const fresh=(id,age=0)=>({id,age,watered:false});
  const zero=list=>Object.fromEntries(list.map(k=>[k,0]));
  const ripe=p=>!!p&&p.age+1e-8>=data[p.id].time;
  const cropYield=s=>s.harvests>=12?10:s.harvests>=8?6:s.harvests>=4?4:2;
  const stage=p=>ripe(p)?2:p.age>=data[p.id].time*.38?1:0;
  const snow=s=>s.weather==='rain'&&season(s.day)===2;
  const skyName=s=>snow(s)?'小雪':s.weather==='rain'?'小雨':night(s)>.55?'星夜':'晴';
  // 预报和行情可以重现，重新打开存档仍是同一天。每一竿的渔获另算。
  function chance(day,seed=0){
    const n=Math.sin(day*137.11+seed*93.31+2)*21031.121;
    return n-Math.floor(n);
  }
  function forecast(day){
    if(day===1||day===3)return 'sun';
    if(day===2)return 'rain';
    if(day%6===4)return 'sun';
    return chance(day,23)<[.30,.23,.45,.39][season(day)]?'rain':'sun';
  }
  function skyFor(day){
    return forecast(day)==='sun'?'晴天':season(day)===2?'小雪':'小雨';
  }
  function night(s){
    if(s.minute<400)return Math.max(0,Math.min(1,(400-s.minute)/95));
    return Math.max(0,Math.min(1,(s.minute-1085)/146));
  }
  const hour=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');
  const clock=s=>hour(s.minute);
  const dawn=s=>s.minute>=330&&s.minute<510;
  // 鱼讯、点灯和晚会共用同一份时段，换算本地时间时也以这里为准。
  const visitingHours={dusk:[990,1215],bridge:[1185,300],lake:[1230,300]};
  function inHours(s,key){
    const [start,end]=visitingHours[key];
    return start<end?s.minute>=start&&s.minute<end:s.minute>=start||s.minute<end;
  }
  const dusk=s=>inHours(s,'dusk');
  // 到了傍晚，家禽会早一点回到屋檐下避雨雪。收蛋和添粮不受时辰限制。
  const roosting=s=>s.minute<360||s.minute>=[1150,1120,1090,1130][season(s.day)]-(s.weather==='rain'?12:0);
  const trading=s=>s.minute>=420&&s.minute<1110;
  const isFair=s=>s.day%4===0;
  const marketSpecial=s=>['token','mushroom','egg','tomato','perch','strawberry','berry','cabbage','trout','apple','carrot','carp'][(s.day-1)%12];
  // 同一天所有摊位共用行情。品类、节令和昨日天气决定每件货的价格。
  function quote(day,id,buying=false){
    // 混合饲料放进家里的粮袋，不会被整篓卖掉。
    if(id==='grain')return buying?[4,3,5,3,2,4][(day-1)%6]:0;
    if(!ids.includes(id))return 0;
    const item=data[id],base=buying?item.price:item.sale;
    if(buying&&id==='wood')return 24;
    if(!base||day<=1)return base||0;
    if(buying&&id==='pork')return [12,16,9,13,10,15][(day-1)%6];
    const local=chance(day,ids.indexOf(id)+51);
    const summer=season(day)===0, winter=season(day)===2;
    const shift=buying?0:(id==='mushroom'&&forecast(day-1)==='rain'?-.15:
      id==='apple'&&season(day)===1?-.13:id==='berry'&&summer?-.08:winter&&crops.includes(id)?.18:0);
    const spread=buying?.22:.31;
    let n=Math.max(1,base+Math.round((local*2-1)*Math.max(1.1,base*spread)+base*shift));
    if(buying)return Math.max(n,supplies.includes(id)?item.sale+1:1);
    if(supplies.includes(id))return Math.min(n,quote(day,id,true)-1);
    if(marketSpecial({day})===id)n+=Math.ceil(base*.6);
    if(isFair({day}))n+=2;
    return n;
  }
  const price=(s,id)=>quote(s.day,id);
  const priceIn=(s,id)=>quote(s.day,id,true);
  const available=(s,id)=>s.bag[id]-s.kept[id];
  function value(s){
    const base=ids.reduce((n,id)=>n+available(s,id)*price(s,id),0);
    return window.Haul?.proceeds(s,base)??base;
  }
  function reserve(s,id,n){
    if(!ids.includes(id)||!integer(n)||n>s.bag[id])return false;
    s.kept[id]=n;window.Haul?.reconcile(s);return true;
  }
  function take(s,id,n=1){
    if(!ids.includes(id)||!integer(n)||s.bag[id]<n)return false;
    window.Warehouse?.consume(s,id,n);
    s.bag[id]-=n;s.kept[id]=Math.min(s.kept[id],s.bag[id]);window.Haul?.reconcile(s);return true;
  }
  const cleanName=(str,def)=>Array.from(String(str||'').replace(/[<>\u0000-\u001f\u007f-\u009f]/g,'').trim()).slice(0,10).join('')||def;
  const neighbor=s=>s.role==='boy'?'露西':'艾文';
  const friend=(s,id)=>id==='neighbor'?neighbor(s):guestNames[id];
  function create(role,name,dog){
    return {
      v:7,role,name:cleanName(name,'小禾'),dog:cleanName(dog,'六一'),
      fleet:{boat:1,net:1,trips:0},
      garden:window.Garden?.create()||{},pasture:window.Pasture?.create()||{},
      lake:window.Lake?.restore()||{},stars:window.Stargaze?.restore()||{},
      rare:window.Rare?.create()||{},
      coast:window.Coast?.create()||{},tide:window.Tide?.create()||{},
      sailing:window.Sailing?.create()||{},hunting:window.Hunting?.create()||{},
      works:window.Works?.create()||{},gear:window.Gear?.create()||{},ledger:window.Ledger?.create()||{},
      trail:window.Trail?.create()||{},yearbook:window.Yearbook?.create()||{},requests:window.Requests?.create()||{},
      caravan:window.Caravan?.create()||{},puzzle:window.Puzzle?.create()||{},crown:window.Crown?.create()||{},
      hopes:window.Hopes?.create()||{},tiers:window.Tiers?.create()||{},
      rush:window.Rush?.create()||{},charter:[],warehouse:window.Warehouse?.create()||{},haul:window.Haul?.create()||{},
      wheat:window.Wheat?.create()||{},
      ranch:window.Ranch?.create()||{},terrace:window.Terrace?.create()||{},workshop:window.Workshop?.create()||{},
      day:1,minute:390,weather:'sun',pace:.05,flow:true,stamp:0,
      coins:20,seeds:{tomato:3,carrot:3,cabbage:2,strawberry:1,maize:2},bag:zero(ids),
      granary:{stock:2,hen:[],pig:[],henMeal:'',pigMeal:'',found:0},
      yardPlots:3,plots:[fresh('tomato',data.tomato.time),null,fresh('carrot',75),null,null,null,null,null,null,null],
      eggs:3,hens:2,chicks:[],fed:false,pet:0,seen:0,harvests:0,sold:0,decor:0,
      place:'cottage',x:868,y:672,visited:['cottage'],
      // 田垄、畜舍和林中拾物。
      cleared:0,sty:false,pig:0,dug:false,finds:[],fishCount:0,fishToday:0,fishBest:zero(fish),
      piers:{dock:1,bridge:1,pool:1},rodDay:{dock:0,bridge:0,pool:0},casts:0,escapes:0,released:0,fishingBook:[],kept:zero(ids),bait:'worm',
      recipes:[],meals:0,full:0,diary:[],album:[],keepsakes:[0,0,0,0],
      chatted:[],bonds:zero(friends),favors:[],dogFound:false,
      picked:0,lettersRead:[],flags:[],favoriteDish:'',giving:0,
      carry:true,buildings:[],mood:60,menu:[],yesterday:[],delights:[],luck:0,hiddenGift:false,
      seedParcel:false,pickedHoney:false,dayJoy:[],wandering:false,
      visits:zero(friends),guest:'',outing:0,festivalDay:0,shared:zero(friends)
    };
  }
  const integer=v=>Number.isSafeInteger(v)&&v>=0&&v<=100000000;
  const requireValid=ok=>{if(!ok)throw Error('这份小院存档不完整。')};
  function numbers(list,obj,cap=100000000){
    requireValid(obj&&typeof obj==='object'&&list.every(k=>integer(obj[k])&&obj[k]<=cap));
    return Object.fromEntries(list.map(k=>[k,obj[k]]));
  }
  function arr(v,test,len){
    requireValid(Array.isArray(v)&&v.length<=len&&v.every(test));
    return v.slice();
  }
  const mark=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,50}$/.test(v)&&!Object.hasOwn(Object.prototype,v);
  // 全量重建对象以排除导入文件的额外键。兼容原始 v1 的 6 格菜地与 5 类物品。
  function validate(raw){
    requireValid(raw&&[1,2,3,4,5,6,7].includes(raw.v)&&['boy','girl'].includes(raw.role));
    requireValid(typeof raw.name==='string'&&typeof raw.dog==='string');
    const old=raw.v===1,s=create(raw.role,raw.name,raw.dog);
    const scalar=['day','coins','eggs','hens','pet','seen','harvests','sold','decor'];
    if(!old)scalar.push('cleared','pig','fishCount','fishToday','meals','picked','full','giving','casts','escapes','released','mood','luck','outing','festivalDay');
    Object.assign(s,numbers(scalar,raw));
    requireValid(s.day>=1&&s.hens>=1&&s.hens<=5&&s.decor<=3&&s.cleared<=4&&s.pig<=4&&s.full<=6&&s.mood<=100&&s.luck<=50);
    const binary=old?['fed']:['fed','flow','sty','dug','dogFound','carry','hiddenGift','seedParcel','pickedHoney','wandering'];
    for(const k of binary){requireValid(typeof raw[k]==='boolean');s[k]=raw[k]}
    requireValid(['sun','rain'].includes(raw.weather));
    s.weather=raw.weather;
    for(const [k,limit] of [['minute',1440],['x',1600],['y',900]]){
      requireValid(Number.isFinite(raw[k])&&raw[k]>=0&&raw[k]<limit);
      s[k]=raw[k];
    }
    // 旧试玩档没有玉米和食槽。只给完整旧结构补初始种子和口粮，避免把新档缺项当成赠送。
    const previous=old||raw.v===2&&raw.granary===undefined&&raw.seeds?.maize===undefined&&raw.bag?.maize===undefined&&raw.kept?.maize===undefined;
    const items=ids.filter(k=>(raw.v>=7||!seafood.includes(k))&&(raw.v>=5||k!=='duckEgg')&&(!previous||k!=='maize')&&(raw.v>=4||!newFish.includes(k)));
    if(raw.v>=7){
      const {boat,net,trips}=numbers(['boat','net','trips'],raw.fleet,5);
      requireValid(boat>=1&&boat<=4&&net>=1&&net<=4&&trips<=boat+1);
      s.fleet={boat,net,trips};
    }
    Object.assign(s.seeds,numbers(previous?firstCrops:crops,raw.seeds));
    Object.assign(s.bag,numbers(old?[...firstCrops,'egg']:items,raw.bag));
    if(previous)s.granary.henMeal=s.fed?'grain':'';
    else{
      const box=raw.granary;
      Object.assign(s.granary,numbers(['stock','found'],box));
      for(const who of ['hen','pig']){
        const key=who+'Meal';
        s.granary[who]=arr(box[who],id=>foods[who].includes(id),troughSize);
        requireValid(box[key]===''||foods[who].includes(box[key]));
        s.granary[key]=box[key];
      }
      requireValid(!!box.henMeal===s.fed);
      requireValid(s.pig||raw.v>=5&&s.sty||!box.pigMeal&&!box.pig.length&&!box.found);
    }
    s.yardPlots=raw.v<4?6:raw.yardPlots;
    requireValid(integer(s.yardPlots)&&s.yardPlots>=3&&s.yardPlots<=6);
    requireValid(Array.isArray(raw.plots)&&raw.plots.length===(old?6:10));
    for(const [i,p] of raw.plots.entries()){
      if(p===null){s.plots[i]=null;continue}
      requireValid(p&&(previous?firstCrops:crops).includes(p.id)&&Number.isFinite(p.age)&&p.age>=0&&typeof p.watered==='boolean'&&(i<s.yardPlots||i>=6&&i<6+s.cleared));
      // 按原来的成熟比例迁移。已经能收的菜不能倒退回幼苗。
      const maturity=data[p.id].time;
      s.plots[i]={id:p.id,age:Math.min(maturity,raw.v<4?p.age/oldTime[p.id]*maturity:p.age),watered:p.watered};
    }
    if(old){
      s.place='yard';s.visited=['yard'];s.flags.push('v1');
      window.Works?.start(s);window.Ledger?.start(s);
      return s;
    }
    requireValid(places.includes(raw.place)&&[.05,.5,1,2].includes(raw.pace));
    if(raw.v<4)requireValid(![raw.place,...(Array.isArray(raw.visited)?raw.visited:[])].some(k=>k==='kingdom'||k==='throne'));
    s.place=raw.place;s.pace=.05;s.flow=true;
    requireValid(Number.isSafeInteger(raw.stamp)&&raw.stamp>=0);s.stamp=raw.v<4&&!raw.flow?0:raw.stamp;
    s.visited=arr(raw.visited,k=>places.includes(k),places.length);
    requireValid(new Set(s.visited).size===s.visited.length);
    if(s.place==='lake')addOnce(s.visited,s.place);
    s.chicks=arr(raw.chicks,n=>[1,2,3].includes(n),5-s.hens);
    Object.assign(s.fishBest,numbers(raw.v<4?fish.filter(k=>!newFish.includes(k)):fish,raw.fishBest,1000));
    if(raw.v>=5){
      const spots=['dock','bridge','pool'];
      s.piers=numbers(spots,raw.piers,4);
      s.rodDay=numbers(spots,raw.rodDay,16);
      for(const k of spots)requireValid(s.piers[k]>=1&&s.rodDay[k]<=[5,8,12,16][s.piers[k]-1]);
    }
    Object.assign(s.kept,numbers(items,raw.kept));
    requireValid(ids.every(id=>s.kept[id]<=s.bag[id]));
    requireValid(['worm','corn','fly','lure'].includes(raw.bait));s.bait=raw.bait;
    s.fishingBook=arr(raw.fishingBook,r=>r&&fish.includes(r.id)&&integer(r.day)&&r.day>=1&&r.day<=s.day&&integer(r.cm)&&r.cm>0&&r.cm<=s.fishBest[r.id]&&
      ['dock','pool','bridge'].includes(r.spot)&&typeof r.kept==='boolean'&&integer(r.g)&&r.g>0,16)
      .map(({id,day,cm,spot,kept,g})=>({id,day,cm,spot,kept,g}));
    // 1.3 旧记录按抛竿次数计。迁入时只从当天保留的渔获中恢复额度。
    if(raw.v===4)for(const f of s.fishingBook)if(f.kept&&f.day===s.day)
      s.rodDay[f.spot]=Math.min(5,s.rodDay[f.spot]+1);
    if(raw.v>=3||raw.keepsakes!==undefined){
      s.keepsakes=arr(raw.keepsakes,(day,i)=>integer(day)&&(!day||day<=s.day&&historicSeason(day,i)),4);
      requireValid(s.keepsakes.length===4);
    }
    s.bonds=numbers(friends,raw.bonds);
    s.visits=numbers(friends,raw.visits);s.shared=numbers(friends,raw.shared);
    requireValid(raw.guest===''||friends.includes(raw.guest));s.guest=raw.guest;
    for(const k of ['finds','album','recipes','chatted','favors','lettersRead','flags','buildings','menu','yesterday','delights','dayJoy'])s[k]=arr(raw[k],mark,160);
    requireValid(s.fishToday<=s.fishCount&&s.released<=s.fishCount&&s.fishingBook.length<=s.fishCount&&s.fishCount+s.escapes<=s.casts);
    requireValid(s.outing<=s.day+1&&s.festivalDay<=s.day&&friends.every(k=>s.visits[k]<=s.day+1));
    requireValid(!s.pig||s.sty);
    for(const k of ['chatted','favors'])requireValid(s[k].every(id=>friends.includes(id)));
    for(const k of ['finds','album','recipes','chatted','favors','lettersRead','flags','buildings','delights','dayJoy'])
      requireValid(s[k].length===new Set(s[k]).size);
    if(window.Hearth)requireValid(s.buildings.every(id=>window.Hearth.ids.includes(id)));
    requireValid(s.menu.length<=8&&s.yesterday.length<=8);
    if(window.Life){
      for(const list of [s.recipes,s.menu,s.yesterday])requireValid(list.every(id=>window.Life.dishIds.includes(id)));
      requireValid(!raw.favoriteDish||window.Life.dishIds.includes(raw.favoriteDish));
    }
    requireValid(raw.favoriteDish===''||mark(raw.favoriteDish));
    s.favoriteDish=raw.favoriteDish;
    s.diary=arr(raw.diary,r=>r&&integer(r.day)&&r.day>=1&&r.day<=s.day&&Number.isFinite(r.minute)&&r.minute>=0&&r.minute<1440&&
      places.includes(r.place)&&typeof r.text==='string'&&r.text.length<=160,48)
      .map(({day,minute,place,text})=>({day,minute,place,text}));
    if(raw.v>=3){
      requireValid(raw.garden&&raw.pasture);
      if(window.Garden){
        s.garden=window.Garden.validate(raw.garden,s.day);
        requireValid(!window.Garden.party(s)||s.place==='garden'&&!s.guest&&s.festivalDay!==s.day);
        for(const id of window.Garden.ids){
          const pages=window.Garden.milestones(s,id).slice(0,s.garden.pages[id]);
          requireValid(pages.every(choice=>choice.some(goal=>goal.done)));
        }
      }
      else requireValid(!Object.keys(raw.garden).length);
      if(window.Pasture)s.pasture=window.Pasture.validate(raw.pasture,s.day);
      else requireValid(!Object.keys(raw.pasture).length);
    }
    if(raw.v>=4){
      requireValid(raw.lake&&raw.stars&&raw.ranch&&raw.terrace&&raw.workshop&&raw.wheat);
      if(window.Stargaze)s.stars=window.Stargaze.restore(raw.stars);
      if(window.Lake){
        s.lake=window.Lake.restore(raw.lake,s.day);
        requireValid(window.Lake.consistent(s));
      }
      if(window.Ranch){
        s.ranch=window.Ranch.validate(raw.ranch,s.day);
        requireValid(s.ranch.host!==s.day||s.place==='ranch'&&!s.guest&&s.festivalDay!==s.day);
      }
      if(window.Terrace)s.terrace=window.Terrace.validate(raw.terrace,s.day,s.minute);
      if(window.Wheat)s.wheat=window.Wheat.validate(raw.wheat,s);
      if(window.Workshop)s.workshop=window.Workshop.validate(raw.workshop,s);
      if(window.Tiers)s.tiers=window.Tiers.validate(raw.tiers,s);
      if(window.Rush)s.rush=window.Rush.validate(raw.rush);
      if(window.Charter)s.charter=window.Charter.validate(raw.charter,s);
      if(window.Haul)s.haul=window.Haul.validate(raw.haul,s);
      if(raw.v>=6&&window.Rare)s.rare=window.Rare.restore(raw.rare,s.day);
      if(window.Warehouse)requireValid(raw.warehouse);
      if(window.Warehouse){
        const box=raw.warehouse;
        requireValid(box.stock&&box.carry);
        const missing=zero(raw.v===4?[...seafood,'duckEgg']:seafood);
        if(raw.v>=7)requireValid(box.fresh);
        s.warehouse=window.Warehouse.validate(raw.v<7?{...box,stock:{...box.stock,...missing},carry:{...box.carry,...missing}}:box,s);
      }
      if(raw.v>=5){
        if(window.Works)s.works=window.Works.validate(raw.works,s,raw.v);
        if(window.Gear)s.gear=window.Gear.validate(raw.gear,s);
        if(window.Ledger)s.ledger=window.Ledger.validate(raw.ledger,s);
      }
      if(raw.v>=6){
        requireValid(raw.rare&&raw.coast&&raw.tide&&raw.sailing&&raw.hunting);
        if(window.Coast)s.coast=window.Coast.restore(raw.coast,s.day);
        if(window.Tide)s.tide=window.Tide.restore(raw.tide);
        if(window.Sailing)s.sailing=window.Sailing.restore(raw.sailing);
        if(window.Hunting)s.hunting=window.Hunting.restore(raw.hunting,s.day);
        if(window.Rare)for(const k of Rare.ids)requireValid(!s.rare[k].since||Rare.ready(s,k));
      }
      if(window.Hopes)s.hopes=window.Hopes.validate(raw.hopes,s);
      if(window.Caravan)s.caravan=window.Caravan.validate(raw.caravan,s);
      if(window.Puzzle)s.puzzle=window.Puzzle.validate(raw.puzzle,s);
      if(window.Crown)s.crown=window.Crown.validate(raw.crown,s);
      if(window.Requests)s.requests=window.Requests.validate(raw.requests,s);
      if(window.Trail)s.trail=window.Trail.validate(raw.trail,s);
      if(window.Yearbook)s.yearbook=window.Yearbook.validate(raw.yearbook,s);
    }
    if(raw.v<5){
      window.Works?.start(s);window.Ledger?.start(s);
      if(s.ranch?.pens){
        if(s.sty&&!s.ranch.pens.pig)s.ranch.pens.pig=1;
        if(s.ranch.pens.pig)s.sty=true;
      }
    }
    if(raw.v<4&&window.Haul&&s.place==='village')window.Haul.depart(s,'',s.place);
    return s;
  }
  function note(s,text){
    if(!text||s.diary[0]?.text===text&&s.diary[0].day===s.day)return;
    s.diary.unshift({day:s.day,minute:s.minute,place:s.place,text});
    if(s.diary.length>48)s.diary.length=48;
  }
  const addOnce=(arr,id)=>{if(arr.includes(id))return false;arr.push(id);return true};
  function record(s,id,text){
    if(addOnce(s.album,id)){note(s,text);return true}
    return false;
  }
  function travel(s,place,x,y){
    if(!places.includes(place))return false;
    if((place==='kingdom'||place==='throne')&&!window.Crown?.found(s))return false;
    if(s.place==='throne'&&place!=='throne'&&s.crown.feast)s.crown.feast=0;
    if(s.place==='garden'&&place!=='garden'&&s.garden.host)s.garden.host=0;
    if(s.place==='lake'&&place!=='lake'&&s.lake.host)s.lake.host=0;
    if(s.place==='ranch'&&place!=='ranch'&&s.ranch.host)s.ranch.host=0;
    const from=s.place;
    s.place=place;s.x=x;s.y=y;window.Haul?.depart(s,from,place);
    addOnce(s.visited,place);
    return true;
  }
  function grow(s,seconds){
    for(const p of s.plots)if(p&&!ripe(p)){
      if(s.weather==='rain')p.watered=true;
      p.age=Math.min(data[p.id].time,p.age+seconds*(p.watered?2.2:1));
    }
  }
  function rollDay(s,n=1){
    // 雏鸡在第三个清晨长大，次日开始下蛋。关掉页面很久也无需逐日循环。
    morningMeals(s,n);
    window.Rare?.morning(s,n);
    s.eggs+=s.hens*n;
    for(const days of s.chicks)if(days<=n){
      s.hens++;s.eggs+=n-days;
    }
    s.eggs=Math.min(s.eggs,100000000);
    s.chicks=s.chicks.map(d=>d-n).filter(d=>d>0);
    window.Ledger?.turnDay(s,n);
    s.day+=n;s.weather=forecast(s.day);window.Haul?.morning(s);
    s.yesterday=n===1?s.menu.slice(-8):[];s.menu=[];
    s.mood=Math.round(60+(s.mood-60)*.56**n);
    s.guest='';s.hiddenGift=false;s.seedParcel=false;s.pickedHoney=false;s.dayJoy=[];
    s.rodDay={dock:0,bridge:0,pool:0};
    s.fleet.trips=0;
    s.dug=false;s.fishToday=0;s.dogFound=false;
    if(s.pig)s.pig=Math.min(4,s.pig+n);
    for(const k of ['finds','chatted','favors'])s[k]=[];
  }
  function newDay(s){
    advance(s,1440-s.minute+390);
  }
  function advance(s,minutes){
    if(!(minutes>0)||!Number.isFinite(minutes))return 0;
    const total=s.minute+minutes,count=Math.floor(total/1440);
    s.minute=total%1440;
    if(count){
      // 午夜前播的菜只长实际经过的几分钟。跨过整天时普通作物都已成熟。
      grow(s,minutes-s.minute);
      rollDay(s,count);
      grow(s,s.minute);
    }
    else grow(s,minutes);
    window.Friends?.closeAtDawn(s,minutes);
    return count;
  }
  // 一个谷中日固定为现实八小时。移动、动画和小游戏使用各自的帧时间。
  const minuteMs=20000,dayMs=minuteMs*1440;
  function tick(s,dt){return advance(s,dt*1000/minuteMs)}
  const until=(s,m)=>(m-s.minute+1440)%1440;
  function localWindow(s,key,now=Date.now(),round=0){
    const [start,end]=visitingHours[key],open=inHours(s,key),active=open&&!round;
    // 正赶上的那一场也算在内。从开场时间推后两轮，避免玩家自己跨午夜换算。
    const wait=active?0:round*1440+(open?-((s.minute-start+1440)%1440):until(s,start));
    const finish=active?until(s,end):wait+(end-start+1440)%1440;
    const today=new Date(now).toDateString();
    const time=minutes=>{
      const date=new Date(Math.round((now+minutes*minuteMs)/60000)*60000);
      return {day:date.toDateString(),clock:hour(date.getHours()*60+date.getMinutes())};
    };
    const a=time(wait),b=time(finish);
    if(active&&finish*minuteMs<60000)return '现在，剩下不到 1 分钟';
    const from=active?'现在':(a.day===today?'今天 ':'明天 ')+a.clock;
    return from+' 至 '+(b.day===(active?today:a.day)?'':'明天 ')+b.clock;
  }
  function realTime(minutes){
    const seconds=Math.max(0,Math.ceil(minutes*minuteMs/1000));
    if(seconds<60)return seconds+' 秒';
    const n=Math.ceil(seconds/60),d=Math.floor(n/1440),h=Math.floor(n%1440/60),m=n%60;
    return '约 '+[d?d+' 天':'',h?h+' 小时':'',m?m+' 分':''].filter(Boolean).join(' ');
  }
  // 菜单、后台和关闭再打开都使用同一时间差。系统钟回拨时不重复补算。
  function away(s,now=Date.now()){
    window.Crown?.clock(s,now);
    const elapsed=s.stamp?Math.max(0,Math.min(525600,(now-s.stamp)/minuteMs)):0;
    s.stamp=Math.max(now,s.stamp);
    const days=advance(s,elapsed);
    window.Works?.migrated(s);
    return {elapsed,days};
  }
  function plant(s,i,id){
    if(!Number.isInteger(i)||i<0||i>=s.yardPlots&&i<6||i>=6+s.cleared||!crops.includes(id)||s.seeds[id]<1||s.plots[i]!==null)return false;
    s.plots[i]=fresh(id);s.seeds[id]--;s.seen=1;
    if(s.weather==='rain')s.plots[i].watered=true;
    record(s,'plant','把第一粒种子埋进了土里。');
    return true;
  }
  function tend(s,i){
    const p=s.plots[i];
    if(!p||!Number.isInteger(i))return;
    if(ripe(p)){
      const bonus=s.full>0?1:0,n=cropYield(s)+bonus,pack={[p.id]:n};
      if(!integer(s.bag[p.id]+n)||!integer(s.harvests+1)||window.Warehouse&&!Warehouse.room(s,pack))return 'full';
      s.bag[p.id]+=n;s.full-=bonus;s.harvests++;s.plots[i]=null;
      window.Warehouse?.received(s,pack);
      window.Ledger?.harvest(s,pack);
      record(s,'firstHarvest','收下了第一篮'+data[p.id].name+'。');
      return 'harvest';
    }
    if(!p.watered){p.watered=true;return 'water'}
    return 'growing';
  }
  function buy(s,id,count=1){
    if(id!=='grain'&&!crops.includes(id)&&!supplies.includes(id))return false;
    const cost=priceIn(s,id)*count;
    if(!integer(count)||!count||s.coins<cost)return false;
    if(id==='grain'){
      if(!integer(s.granary.stock+count))return false;
      s.coins-=cost;s.granary.stock+=count;return true;
    }
    if(id==='wood'&&window.Ledger&&s.place==='village'&&[1,5,10].includes(count))return window.Ledger.buy(s,id,count);
    const box=crops.includes(id)?s.seeds:s.bag;
    if(!integer(box[id]+count))return false;
    s.coins-=cost;box[id]+=count;
    if(id==='wood'&&window.Ledger)window.Ledger.observe(s).imports+=cost;
    if(crops.includes(id))s.seedParcel=true;
    return true;
  }
  // 各摊位先核对库存。整单只结算一次，加成、金币上限和成交笔数在扣货前一起核实。
  function settleSale(s,base,goods,remove){
    if(!integer(base)||!base)return 0;
    const v=window.Haul?.proceeds(s,base)??base;
    if(!integer(s.coins+v)||!integer(s.sold+v)||window.Haul&&!window.Haul.sold(s,base))return 0;
    window.Ledger?.observe(s);
    remove();s.coins+=v;s.sold+=v;
    // 每种货分别记数量，整笔收入只在第一行记一次。
    Object.entries(goods).forEach(([k,n],i)=>window.Ledger?.sale(s,k,n,i?0:v));
    return v;
  }
  function sellPack(s,pack){
    const rows=Object.entries(pack);
    if(!rows.length||rows.some(([k,n])=>!ids.includes(k)||!integer(n)||!n||n>available(s,k)))return 0;
    const base=rows.reduce((total,[k,n])=>total+price(s,k)*n,0);
    const v=settleSale(s,base,pack,()=>{
      for(const [k,n] of rows){
        window.Warehouse?.consume(s,k,n);s.bag[k]-=n;
      }
      window.Haul?.reconcile(s);
    });
    if(v)record(s,'trade','把家里的收成带去卖，换回了 '+v+' 枚金币。');
    return v;
  }
  function sell(s,id,count){
    if(id==='all')return count===undefined?sellPack(s,Object.fromEntries(ids.filter(k=>available(s,k)).map(k=>[k,available(s,k)]))):0;
    return ids.includes(id)?sellPack(s,{[id]:count===undefined?available(s,id):count}):0;
  }
  function collect(s){
    const family=window.Ranch&&s.place==='ranch'?window.Ranch.collectAll(s,'hen'):null;
    const n=Math.min(100000000-s.bag.egg,s.eggs,window.Warehouse?.free(s)??Infinity);
    s.bag.egg+=n;s.eggs-=n;
    if(n){window.Warehouse?.received(s,{egg:n});window.Ledger?.harvest(s,{egg:n})}
    return n+(family?.egg||0);
  }
  const hasPig=s=>!!s.pig||!!window.Ranch?.hasPig(s);
  const laying=(s,days=0)=>s.hens+s.chicks.filter(left=>left<=days).length+
    (window.Ranch?.herd(s,'hen').filter(a=>s.day+days-a.born+a.bonus>=window.Ranch.animals.hen.days).length||0);
  const foodCount=(s,id)=>id==='grain'?s.granary.stock:ids.includes(id)?available(s,id):0;
  const accepts=(s,who,id)=> (who==='hen'||who==='pig'&&hasPig(s))&&foods[who].includes(id);
  // 喂食只用粮袋和可带走的收成。留给厨房的菜、钱和种子都不能动。
  function takeFood(s,who,id){
    if(!accepts(s,who,id)||!foodCount(s,id))return false;
    if(id==='grain'){window.Warehouse?.consume(s,'grain',1);s.granary.stock--}
    else take(s,id);
    return true;
  }
  function rewardMeal(s,who,id,hens){
    if(who==='hen')s.eggs=Math.min(100000000,s.eggs+hens+Number(id==='maize'));
    else s.granary.found=Math.min(100000000,s.granary.found+(id==='carrot'?2:1));
  }
  function feed(s,who='hen',id='grain'){
    const key=who+'Meal';
    if(s.granary[key]||!takeFood(s,who,id))return false;
    s.granary[key]=id;
    if(who==='hen')s.fed=true;
    rewardMeal(s,who,id,laying(s));
    if(id!=='grain')record(s,'handFed','把自己种的'+data[id].name+'分给了'+(who==='hen'?'鸡群。':'小猪。'));
    return true;
  }
  function setAside(s,who,id){
    if(!accepts(s,who,id)||s.granary[who].length>=troughSize||!takeFood(s,who,id))return false;
    s.granary[who].push(id);return true;
  }
  function takeBack(s,who){
    if(who!=='hen'&&who!=='pig')return false;
    const id=s.granary[who].pop();
    if(!id)return false;
    if(id==='grain')s.granary.stock++;
    else s.bag[id]++;
    return id;
  }
  function morningMeals(s,days){
    // 只消耗玩家提前放进食槽的几份。逐顿计算当时已长大的母鸡数，离线跨日结果相同。
    const box=s.granary;
    for(const who of ['hen','pig']){
      if(who==='pig'&&!hasPig(s)){box.pigMeal='';continue}
      const eaten=box[who].splice(0,days);
      box[who+'Meal']=eaten[days-1]||'';
      eaten.forEach((id,i)=>rewardMeal(s,who,id,laying(s,i+1)));
    }
    s.fed=!!box.henMeal;
  }
  function adopt(s,baby){
    const cost=baby?14:28;
    if(s.coins<cost||s.hens+s.chicks.length>=5)return false;
    s.coins-=cost;if(baby)s.chicks.push(3);else s.hens++;
    if(baby)record(s,'chick','一只毛茸茸的小鸡跟着母鸡回家了。');
    return true;
  }
  // 先翻小院或先去屋后都可以。熟练度累计计算，不扣掉已经收过的菜。
  const land={
    yard:[[1,0,0],[4,12,2],[9,35,3]],
    meadow:[[1,0,0],[8,35,3],[18,78,5],[36,145,9]]
  };
  function fieldCost(s,place=s.place){
    const spec=place==='yard'?land.yard[s.yardPlots-3]:place==='meadow'?land.meadow[s.cleared]:null;
    if(!spec)return null;
    const [harvests,coins,wood]=spec;
    return {harvests,coins,wood};
  }
  function canClear(s,place=s.place){
    const need=fieldCost(s,place);
    return !!need&&s.harvests>=need.harvests&&s.coins>=need.coins&&available(s,'wood')>=need.wood;
  }
  function clearField(s,place=s.place){
    if(s.place!==place||!canClear(s,place))return false;
    const {coins,wood}=fieldCost(s,place);
    if(wood&&!take(s,'wood',wood))return false;
    s.coins-=coins;
    if(place==='yard')s.yardPlots++;else s.cleared++;
    record(s,'field','第一次亲手翻好了一畦新地。');
    note(s,(place==='yard'?'院里':'屋后')+'又开了一畦地。现在有 '+(s.yardPlots+s.cleared)+' 畦了。');
    return true;
  }
  function build(s){
    if(s.sty||s.coins<25||available(s,'wood')<3)return false;
    s.coins-=25;take(s,'wood',3);s.sty=true;
    if(s.ranch.pens)s.ranch.pens.pig=Math.max(s.ranch.pens.pig,1);
    record(s,'sty','在牧场搭起了一个小猪窝。');return true;
  }
  function bringPig(s){
    if(!s.sty||s.pig||s.coins<22)return false;
    s.coins-=22;s.pig=1;
    record(s,'pig','给小猪铺好了干草。它把耳朵贴在草堆上，听见了什么呢？');return true;
  }
  function dig(s){
    const herd=window.Ranch&&s.place==='ranch'?window.Ranch.herd(s,'pig'):[];
    let left=window.Warehouse?.free(s)??Infinity;
    if(!left)return false;
    const base=!!s.pig&&!s.dug;
    if(base)left--;
    const extra=Math.min(s.granary.found,left),ripe=[];
    left-=extra;
    let mushrooms=extra+Number(base&&s.pig===1),truffles=Number(base&&s.pig>1);
    for(const a of herd){
      const n=window.Ranch.available(s,a);
      if(!n||n>left)continue;
      left-=n;ripe.push(a);
      const lucky=s.day-a.born>=7&&chance(s.day,a.id+177)<.25;
      mushrooms+=n-Number(lucky);truffles+=Number(lucky);
    }
    if(!(mushrooms+truffles)||!integer(s.bag.truffle+truffles)||!integer(s.bag.mushroom+mushrooms))return false;
    for(const a of ripe)window.Ranch.picked(s,a);
    s.bag.truffle+=truffles;s.bag.mushroom+=mushrooms;
    window.Warehouse?.received(s,{mushroom:mushrooms,truffle:truffles});
    window.Ledger?.harvest(s,{mushroom:mushrooms,truffle:truffles});
    if(base)s.dug=true;
    s.granary.found-=extra;
    const k=truffles?'truffle':'mushroom';
    record(s,'dig','小猪用鼻尖拱开松土，下面藏着一颗'+data[k].name+'。');
    return k;
  }
  window.Farm={key,coastKey,millKey,lakeKey,gardenKey,laying,hasPig,previousKey,legacyKey,places,data,ids,crops,cropYield,fish,seafood,supplies,friends,friend,neighbor,addOnce,note,record,
    minuteMs,dayMs,realTime,until,inHours,localWindow,season,historicSeason,yearLength,seasonLength,dayOfSeason,seasonName,skyFor,skyName,snow,dawn,dusk,forecast,trading,isFair,marketSpecial,chance,
    create,validate,cleanName,ripe,stage,hour,clock,night,roosting,tick,advance,newDay,away,travel,plant,buy,tend,sell,sellPack,settleSale,quote,price,priceIn,value,available,take,reserve,
    foods,troughSize,foodCount,feed,setAside,takeBack,collect,adopt,fieldCost,canClear,clearField,build,bringPig,dig};
})();

;
// 《晚风谷》灶台、林间拾物和邻居的来往。所有日常选择都可跳过。
(() => {
  'use strict';
  const F=window.Farm;
  const dish=(name,items,steps,text)=>({name,items,steps,text});
  const dishes={
    scrambled:dish('西红柿炒鸡蛋',{tomato:1,egg:1},['打散鸡蛋','翻炒番茄','把鸡蛋倒回锅里'],'番茄的酸甜汁水都裹在蛋上。最后一口，得拿面包把盘子擦干净。'),
    braised:dish('红烧鱼',{fish:1},['擦干鱼身','把两面煎黄','淋上酱汁收浓'],'汤汁在锅边咕嘟咕嘟。推开窗，能听见远处的水车还在转。'),
    creamy:dish('奶油蘑菇汤',{mushroom:2,milk:1},['切片','煸出菌香','倒进牛奶慢煮'],'汤勺碰着碗沿。热气里是雨后松林的味道。'),
    tart:dish('草莓小挞',{strawberry:2,flour:1,egg:1},['和面','烤出酥皮','铺满鲜草莓'],'掰开酥皮，碎屑落了一桌。最红的那颗留到了最后。'),
    cordial:dish('黑莓薄荷饮',{berry:1,mint:1},['捣出果汁','加一勺清水','揉两片薄荷叶'],'杯子外面凝了一层小水珠。薄荷叶转了一圈，才慢慢停下来。'),
    stew:dish('田园蔬菜锅',{carrot:1,tomato:1,cabbage:1},['把菜切块','煸香胡萝卜','加盖慢炖'],'几畦地里的颜色都在这一锅。窗台的麻雀也探进头来看。'),
    chop:dish('苹果煎猪排',{apple:1,pork:1},['给猪排抹盐','煎至金黄','铺上熟苹果'],'苹果边上焦焦的，咬一口，里面却像温热的果酱。'),
    toast:dish('松露煎蛋吐司',{truffle:1,egg:1,flour:1},['烤香面包','煎一只鸡蛋','刨上薄薄的松露'],'留了一块最脆的面包角，蘸掉盘里最后一点蛋黄。'),
    rolls:dish('翡翠菜卷',{cabbage:1,carrot:1},['汆烫菜叶','切胡萝卜丝','卷好上锅蒸'],'翠绿的菜叶透着光，一口一个，快得没来得及数。'),
    honeyMilk:dish('蜂蜜热牛奶',{honey:1,milk:1},['温一只杯子','热好牛奶','拌进一匙蜂蜜'],'双手捧着杯子，连指尖都暖起来了。'),
    pie:dish('乡间苹果派',{apple:2,flour:1},['揉好面团','苹果切成薄片','盖上格子酥皮烤香'],'等不及它凉，先在边上切了一小角。果汁顺着酥皮流了下来。'),
    saltEgg:dish('咸鸭蛋拌饭',{duckEgg:1,maize:1},['剥开青壳','碾碎蛋黄','拌进甜玉米饭'],'一颗金黄的蛋黄渗出一点油，刚好拌匀这一碗。'),
    duckTart:dish('牧场小蛋挞',{duckEgg:1,milk:1,flour:1},['揉好酥皮','调鸭蛋奶液','烤到表面焦黄'],'切开酥皮，蛋奶还在微微颤。给窗边的人留了一半。'),
    chowder:dish('番茄鲜鱼汤',{tomato:1,fish:1,mint:1},['切番茄','放入鲜鱼','点两片薄荷叶'],'酸甜的热汤里浮着一小片绿。是从水边带回来的那片。')
  };
  const dishIds=Object.keys(dishes);
  const edible=F.fish.filter(k=>!['moonfish','sunfish','crayfish','koi','sturgeon'].includes(k));
  // 不自动消耗特别的鱼。鱼类食谱要求玩家亲自选一尾。
  function ingredients(id,fish){
    if(!dishIds.includes(id))return [];
    return Object.entries(dishes[id].items).map(([k,n])=>[k==='fish'&&edible.includes(fish)?fish:k,n]);
  }
  function canCook(s,id,fish){
    const items=ingredients(id,fish);
    return items.length>0&&items.every(([k,n])=>k==='fish'?edible.some(f=>s.bag[f]>=n):s.bag[k]>=n);
  }
  function cook(s,id,fish){
    if(!canCook(s,id,fish)||dishes[id].items.fish&&!edible.includes(fish))return false;
    for(const [k,n] of ingredients(id,fish))F.take(s,k,n);
    F.addOnce(s.recipes,id);s.meals++;
    s.full=Math.min(6,s.full+3);s.favoriteDish=id;
    F.note(s,'在窗边吃了'+dishes[id].name+'。'+(s.weather==='rain'?'外头的'+(F.snow(s)?'雪':'雨')+'还在下。':''));
    return true;
  }
  // 拾物位置以小路、果树和蘑菇丛为参照，第二天在附近长出新的。
  const beds={
    wood:[
      ['mushroom',651,522],['mushroom',1317,678],['berry',982,691],['mint',331,607],
      ['wood',1044,501],['wood',534,664],['berry',1390,460],['daisies',788,671]
    ],
    brook:[['mint',490,650],['shell',892,582],['wood',1170,730],['daisies',215,759]],
    meadow:[['apple',197,556],['apple',216,704],['daisies',953,728],['wood',1448,572]]
  };
  function finds(s,place=s.place){
    const out=[],list=beds[place]||[];
    list.forEach(([id,x,y],i)=>{
      const key=place+'-'+i;
      if(s.finds.includes(key))return;
      // 林中第 7、8 处每日不同，雨后的菌子尤其多。
      if(place==='wood'&&i>=6){
        if(s.weather==='rain'||F.season(s.day)===1)id='mushroom';
        else if(F.chance(s.day,i+130)>.57)return;
      }
      if(id==='shell'&&F.chance(s.day,25)>.44)return;
      const dx=Math.round(54*F.chance(s.day,i+31))-27;
      const dy=Math.round(21*F.chance(s.day,i+77))-10;
      out.push({id,key,x:x+dx,y:y+dy,n:id==='wood'&&i===4&&F.chance(s.day,14)>.44?2:1});
    });
    return out;
  }
  function gather(s,key){
    const a=finds(s).find(o=>o.key===key);
    if(!a||window.Warehouse&&!Warehouse.room(s,{[a.id]:a.n}))return false;
    s.bag[a.id]+=a.n;s.picked+=a.n;s.finds.push(key);
    window.Warehouse?.received(s,{[a.id]:a.n});
    F.record(s,'pick-'+a.id,({wood:'林间小路',brook:'溪桥边',meadow:'屋后草甸'})[s.place]+'，捡回了'+F.data[a.id].name+'。');
    return a;
  }
  function dogFind(s){
    if(s.dogFound||!['wood','meadow','brook'].includes(s.place))return false;
    const id=({wood:['truffle','wood','mushroom','berry'],meadow:['apple','daisies','wood'],brook:['shell','mint','wood']})[s.place];
    const k=id[Math.floor(F.chance(s.day,61)*id.length)];
    if(window.Warehouse&&!Warehouse.room(s,{[k]:1}))return false;
    s.bag[k]++;s.picked++;s.dogFound=true;s.pet++;
    window.Warehouse?.received(s,{[k]:1});
    F.note(s,s.dog+'朝我打了个响鼻。原来草里藏着'+F.data[k].name+'。');
    return k;
  }
  // 人物会换地方。摊主不在时仍可在自助篮买卖。
  function schedule(s){
    const t=s.minute, rain=s.weather==='rain';
    const a=[];
    const visit=(id,place,x,y,dir=1)=>{if(place===s.place)a.push({id,kind:id==='neighbor'?(s.role==='boy'?'girl':'boy'):id,x,y,dir})};
    if(t>=345&&t<1160)visit('vera','village',444,543,1);
    if(F.trading(s))visit('otto','village',1233,548,-1);
    else if(t>=1110&&t<1190&&!rain)visit('otto','brook',1092,631,-1);
    if(t>=300&&t<660)visit('angler','brook',336,581,-1);
    else if(t>=660&&t<965)visit('angler','village',706,502,1);
    else if(t>=965&&t<1335)visit('angler',rain?'brook':'wood',rain?1207:521,rain?615:504,-1);
    if(t>=385&&t<1240){
      if(rain||F.isFair(s)||t>=710&&t<915)visit('neighbor','village',918,621,-1);
      else if(t<710)visit('neighbor','meadow',468,550,-1);
      else if(t<1030)visit('neighbor','wood',1178,481,-1);
      else visit('neighbor','brook',807,678,1);
    }
    return a;
  }
  const voices={
    vera:[
      '烤箱刚熄火。我喜欢这会儿开着门，听路过的人说，好香啊。',
      '黑莓捣开，揉两片薄荷放进去。上次我喝得太急，鼻尖都染紫了。',
      '别把番茄都卖了。回家配一颗蛋，热乎乎的，连盘子都能擦干净。',
      '我把最小的苹果也藏进派里了。酸一点，吃到那口才有意思。'
    ],
    otto:[
      '我小时候喜欢在桥上趴着，数水里倒着走的云。一数就是一个下午。',
      '木料可以去山麓的采木场领。再带两根胡萝卜，到牧场看看怎么搭猪窝。',
      '小猪记得松树根底下的味道。等它住惯了，跟着它去找黑松露吧。',
      '今天把椅子挪到西边窗下。太阳一落山，木头就变得跟蜂蜜一样。'
    ],
    angler:[
      '小口碰饵，漂只点点头。等它没进水里、横着跑，或者一下顶高，再提竿。',
      '大鱼往外冲，别跟它较劲。手松一松，等那股力过去，再慢慢摇轮。',
      '夏天我总带把甜玉米，去桥下往远处抛。有一回，竿子差点被拽跑了。',
      '松影潭天一黑，我就不太舍得走。月亮在天上，水里有时还会多出一个。',
      '天刚亮，潭边的飞虫先醒。毛钩落在近处，虹鳟会追过来。',
      '上回捞到一只旧雨靴。左脚的。你要是见着右脚那只，可得告诉我。'
    ],
    neighbor:[
      '你家那只金毛先认得我。我才走到路口，它已经把球送过来了。',
      '我想把这条路慢慢走熟。这样等到下雪，也知道哪块石头底下有野薄荷。',
      '黄昏时溪里有种像晚霞的鱼。它游过的地方，水都是金色的。',
      '赶集那天我会在钟楼下。要是你也来，咱们就一起听钟。'
    ]
  };
  const trades={
    vera:[['egg','flour'],['apple','milk'],['berry','honey']],
    otto:[['carrot','wood'],['mushroom','wood'],['cabbage','wood']],
    angler:[['mint','shell'],['tomato','mushroom'],['apple','honey']],
    neighbor:[['daisies','apple'],['shell','berry'],['strawberry','milk']]
  };
  const talked=(s,id)=>s.chatted.includes(id);
  function chat(s,id){
    if(!F.friends.includes(id))return false;
    if(F.addOnce(s.chatted,id))s.bonds[id]++;
    const list=voices[id];
    let line=list[Math.max(0,s.bonds[id]-1)%list.length];
    if(s.bonds[id]>1&&s.weather==='rain'&&!F.snow(s)&&s.day%2===0)line=({
      vera:'我给炉子添了柴。等雨小一点再走，面包的香气会跟着你回家。',
      otto:'桥栏上全是水珠。挑一颗大的看，整座钟楼都装在里面。',
      angler:'桥底下的鲶鱼喜欢这样的天。甩一条蚯蚓，往水深的地方送。',
      neighbor:'我没带伞。能不能在这里多待一会儿，陪我听雨？'
    })[id];
    return line;
  }
  const offer=(s,id)=>F.friends.includes(id)?trades[id][(s.day-1)%3]:null;
  function exchange(s,id){
    if(!talked(s,id)||!F.friends.includes(id)||s.favors.includes(id))return false;
    const [want,gift]=offer(s,id);
    if(!F.available(s,want)||!F.take(s,want))return false;
    s.bag[gift]++;s.favors.push(id);s.giving++;s.bonds[id]++;
    F.record(s,'gift-'+id,'和'+F.friend(s,id)+'换了点东西。带回家一份'+F.data[gift].name+'。');
    return true;
  }
  const mail=[
    {id:'welcome',from:'neighbor',subject:'有空就来逛逛',show:()=>true,
      body:s=>'我把一张地图放在门边了。院子往外走是小溪，过桥就能闻到面包香。屋后小路通到树林，记得带上'+s.dog+'。我早上常去摘苹果，下雨就躲去钟楼底下。',gift:'milk'},
    {id:'oldgate',from:'otto',subject:'林子后面那扇门',show:s=>s.day>=2||s.visited.includes('wood')||s.visited.includes('garden'),
      body:s=>(s.flags.includes('bridgeLights')?'桥灯亮起来那天，我才看清山坡上那道矮墙。':'昨天修篱笆，在松影林尽头找到一扇旧门。')+'门背后有几道量身高的刻痕。最上面那道是我踮着脚刻的。别告诉大家。门没锁，你和'+s.dog+'有空就去看看。',gift:'apple'},
    {id:'rain',from:'vera',subject:'今天不用浇水啦',show:s=>s.day>=2,body:()=>'头一场雨来得正好。菌子一冒头，我就想起妈妈熬的热汤。两颗牛肝菌、半杯牛奶，能让整间小屋都香起来。',gift:'milk'},
    {id:'hammer',from:'otto',subject:'掉在林子里的小树枝',show:s=>s.cleared>0,body:()=>'看见你把草甸翻成了菜畦。我多锯了一段木料，留给你盖小猪窝。等它住进来，你就明白松林里为什么老有小土坑了。',gift:'wood'},
    {id:'river',from:'angler',subject:'你也爱看漂啊',show:s=>s.casts>=3,body:()=>'我有一整本钓鱼笔记，第一页是空白的。那天坐到太阳下山，鱼一条没钓上。可我至今记得那天的云。',gift:'shell'},
    {id:'fair',from:'vera',subject:'钟楼下的集市',show:s=>s.day>=3,body:()=>'每逢山谷的第四天，大家就出来赶集。菜、鸡蛋、鱼和林子里捡的小东西都更值钱。要是忙不过来，下一回再见也一样。',gift:'flour'},
    {id:'friend',from:'neighbor',subject:'夹在书里的雏菊',show:s=>s.bonds.neighbor>=3,body:s=>'走过草甸的时候，'+s.dog+'非要在同一丛花边等我。原来是你上一次站过的地方。我挑了一朵，压在书里寄给你。',gift:'daisies'},
    {id:'thankyou',from:'vera',subject:'我留了一瓶春蜜',show:s=>s.bonds.vera>=3,body:()=>'隔壁蜂农带来的，说是第一批。加进热牛奶里最香。今晚早些熄灯，做个好梦。',gift:'honey'},
    {id:'basket',from:'otto',subject:'一把刨花',show:s=>s.bonds.otto>=3,body:()=>'早起修了把靠背椅，刨花落了一地。木头的香味让人想去森林里散步。我从林边带回了这个。',gift:'mushroom'},
    {id:'dusk',from:'angler',subject:'太阳掉进溪里了',show:s=>s.bonds.angler>=3,body:()=>'下午四点半以后，等云染上红色，挂几粒甜玉米，往木桩的外头抛。要是鱼鳍也染红了，就算你见过晚霞鱼了。',gift:'apple'}
  ];
  const letters=s=>mail.filter(v=>v.show(s));
  function openLetter(s,id){
    const m=letters(s).find(k=>k.id===id);
    if(!m||!F.addOnce(s.lettersRead,id))return false;
    s.bag[m.gift]++;return m.gift;
  }
  window.Life={dishes,dishIds,edible,ingredients,canCook,cook,finds,gather,dogFind,schedule,chat,offer,exchange,letters,openLetter};
})();

;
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

;
// 朋友会记得送过的东西和请过的饭。没有过期委托，错过见面可以再约。
(() => {
  'use strict';
  const F=window.Farm,L=window.Life,H=window.Hearth;
  const kind=(s,id)=>id==='neighbor'?(s.role==='boy'?'girl':'boy'):id;
  const status=(s,id)=>{
    const v=s.bonds[id];
    return v>=9?'老朋友':v>=5?'好朋友':v>=2?'熟人':v?'刚认识':'还没打招呼';
  };
  const waiting=s=>F.friends.find(k=>s.visits[k]&&s.day>=s.visits[k]&&s.guest!==k);
  const visitor=s=>!window.Garden?.party(s)&&s.minute>=360&&s.minute<720?
    F.friends.find(k=>s.visits[k]&&s.day>=s.visits[k]&&s.guest!==k&&!(k==='angler'&&together(s)))||'':'';
  const bridgeTime=s=>F.inHours(s,'bridge');
  const festival=s=>!!s.festivalDay&&bridgeTime(s)&&
    (s.festivalDay===s.day||s.minute<300&&s.festivalDay===s.day-1);
  // 午夜后还可以接着看灯。只在真实经过清晨五点时散场，离线跨过几天也一样。
  function closeAtDawn(s,minutes){
    const since=s.minute>=300?s.minute-300:s.minute+1140;
    if(minutes<=since)return;
    if(s.lake?.host)s.lake.host=0;
    if(s.festivalDay===s.day||s.minute<300&&s.festivalDay===s.day-1)s.festivalDay=0;
  }
  const together=s=>!window.Garden?.party(s)&&s.outing===s.day&&s.minute>=300&&s.minute<720;
  const visitText={
    vera:'刚出炉的小点心。这一篮是给你的，留两块趁热吃。做点心剩下的面粉和蜂蜜也一起带来了。',
    otto:'昨天刨木板，想着你那片草甸还要添东西。正好赶着晨光，把这两段木头给你送来。',
    neighbor:'路过果林，摘到两颗熟苹果，给你做派刚好够。你家金毛好像记得我的脚步声了。',
    angler:'前几天顺着上游走，在一块苔石后面找到了野薄荷。拿去煮鱼汤吧。'
  };
  const visitGifts={vera:{flour:1,honey:1},otto:{wood:2},neighbor:{apple:2},angler:{mint:2}};
  function gift(s,id){
    if(!F.friends.includes(id)||visitor(s)!==id||s.place!=='yard'||festival(s))return false;
    s.visits[id]=0;s.bonds[id]++;
    for(const [k,n] of Object.entries(visitGifts[id]))s.bag[k]+=n;
    if(id==='vera'){H.enjoy(s,'cakes',6);s.full=Math.min(6,s.full+1)}
    F.note(s,F.friend(s,id)+'一早到门口，带了一份回礼。');
    return visitGifts[id];
  }
  function trade(s,id){
    if(!L.exchange(s,id))return false;
    if(!s.visits[id])s.visits[id]=s.day+1;
    H.enjoy(s,'barter',2);
    return true;
  }
  function invite(s,id){
    if(!F.friends.includes(id)||s.guest||s.bonds[id]<2||festival(s))return false;
    if(s.garden.host)s.garden.host=0;
    if(s.lake.host)s.lake.host=0;
    if(s.ranch.host)s.ranch.host=0;
    if(s.crown?.feast)s.crown.feast=0;
    s.guest=id;
    F.note(s,'和'+F.friend(s,id)+'说好，下一顿来家里吃。');
    return true;
  }
  const lines={
    vera:['每次替别人做饭，我都尝不到第一口。今天终于有人替我下厨啦。','这一口真好。下次你来和面，我来生火。'],
    otto:['你家这张桌子真结实。吃过饭，我顺手把有点晃的那条腿也垫上。','从这扇窗看出去，刚好能看见我小时候放风筝的那块坡。'],
    neighbor:['听，椅子底下是谁在打呼噜？','天气好的时候，咱们带上餐布去草甸吃吧。'],
    angler:['年轻的时候我总想钓最大的鱼。上了年纪，却只想有人一起吃饭。','这口味道，我在河边一个人坐一整天也等不来。']
  };
  function dinner(s,id){
    if(!s.guest||s.place!=='cottage'||!L.dishIds.includes(id))return null;
    const guest=s.guest;s.guest='';s.bonds[guest]+=2;
    const text=lines[guest][s.shared[guest]++%2];
    F.note(s,'和'+F.friend(s,guest)+'分着吃了'+L.dishes[id].name+'。');
    H.enjoy(s,'company',6);
    F.addOnce(s.album,'supper-'+guest);
    return {guest,text};
  }
  function arrange(s){
    if(s.bonds.angler<1||s.outing>s.day)return false;
    s.outing=s.day+1;
    F.note(s,'约了老乔，明天上午在白桦钓台见。');return true;
  }
  function schedule(s){
    if(s.crown?.feast===s.day)return s.place==='throne'?F.friends.map((id,i)=>({
      id,kind:kind(s,id),x:[432,625,982,1168][i],y:[669,606,606,669][i],dir:i<2?1:-1,party:true
    })):[];
    const shore=window.Lake?.party(s),feast=window.Ranch?.party(s);
    if(shore||feast)return F.friends.map((id,i)=>({
      id,kind:kind(s,id),x:[507,644,946,1090][i],y:(shore?[651,624,623,651]:[568,545,545,568])[i],dir:i<2?1:-1,party:true
    }));
    if(festival(s))return s.place==='brook'?F.friends.map((id,i)=>({
      id,kind:kind(s,id),x:[604,778,944,1327][i],y:[634,676,601,612][i],dir:i<3?1:-1,party:true
    })):[];
    if(window.Garden?.party(s))return s.place==='garden'?F.friends.map((id,i)=>({
      id,kind:kind(s,id),x:[546,664,948,1065][i],y:[623,583,583,632][i],dir:i<2?1:-1,party:true
    })):[];
    const morning=visitor(s);
    const fishing=together(s);
    const a=L.schedule(s).filter(p=>p.id!==s.guest&&p.id!==morning&&!(fishing&&p.id==='angler'));
    if(s.guest&&s.place==='cottage')a.push({id:s.guest,kind:kind(s,s.guest),x:919,y:547,dir:-1,sit:true});
    if(morning&&s.place==='yard'&&!(morning==='angler'&&fishing))
      a.push({id:morning,kind:kind(s,morning),x:549,y:632,dir:-1,guest:true});
    if(fishing&&s.place==='brook'&&s.guest!=='angler')a.push({id:'angler',kind:'angler',x:329,y:485,dir:1,fishing:true});
    return a;
  }
  function where(s,id){
    if(window.Lake?.party(s)||window.Ranch?.party(s)||window.Crown?.party(s))return s.place;
    for(const place of F.places){
      if(schedule({...s,place}).some(o=>o.id===id))return place;
    }
    return '';
  }
  function speak(s,id){
    const basic=L.chat(s,id);
    if(window.Lake?.party(s))return window.Lake.speak(s,id);
    if(window.Ranch?.party(s)||window.Crown?.party(s))return ({
      vera:'我在窗边留了块面包，早上第一缕阳光会替你把它烤暖。',
      otto:'从前这儿就几根木桩。今天连塔尖都够得着云了。',
      neighbor:'站在钟楼上，你猜我先看到了什么？是你家门口那几畦地。',
      angler:'这么远还能看见湖上的船。下一回，我带一船人来。'
    })[id];
    if(festival(s))return ({
      vera:'派刚切开，灯就亮了。你看看大家的脸，都照成了杏子色。',
      otto:'你送来的木料，我一段都没浪费。以后每回过桥，都要记得抬头看一眼。',
      neighbor:'我从对岸一路走来。天上的星星，水里的灯，怎么也数不清。',
      angler:'瞧，水里的那条金线。像不像你见过的那尾晚霞鱼？'
    })[id];
    if(window.Garden?.party(s))return ({
      vera:'我把派切成五份，最后那块边最脆。你挑哪一块？',
      otto:'门上那排刻痕，我量了好几次。现在站直了，都不用踮脚。',
      neighbor:'听见了吗？从这里刚好能听见钟楼，还有你家金毛打呼噜的声音。',
      angler:'以前在河上看这面山坡，总以为没人来。今天倒是轮到我看河了。'
    })[id];
    if(id===s.guest)return '我把窗边的位子给你留着。今天随你想吃什么。';
    if(id==='angler'&&together(s))return '就坐我边上吧。咱们慢慢等，不比谁钓得多。';
    if(id===visitor(s)&&s.place==='yard')return visitText[id];
    if(s.shared[id]&&s.bonds[id]%4===0)return '还记得上回坐在你家吃饭，聊得连天色都忘了看。';
    return basic;
  }
  const ready=s=>s.flags.includes('timber')&&s.recipes.includes('pie')&&s.fishBest.sunfish>0;
  const canLight=s=>s.place==='brook'&&ready(s)&&bridgeTime(s)&&!festival(s)&&!s.guest;
  const lit=s=>s.flags.includes('bridgeLights');
  function timber(s){
    if(s.flags.includes('timber')||F.available(s,'wood')<5||s.place!=='village')return false;
    F.take(s,'wood',5);F.addOnce(s.flags,'timber');
    F.note(s,'把五份木料留给奥托，等他做溪桥的灯架。');
    return true;
  }
  function lightBridge(s){
    if(!canLight(s))return false;
    const first=F.addOnce(s.flags,'bridgeLights');
    s.festivalDay=s.day;
    if(first){
      for(const id of F.friends)s.bonds[id]+=2;
      F.record(s,'lanternNight','和朋友们一起点亮了溪桥。从这天起，回家的路上一直有灯。');
      s.mood=100;
    }else F.note(s,'今晚又约了大家，去老地方看灯。');
    return true;
  }
  window.Friends={kind,status,waiting,visitor,visitGifts,gift,trade,invite,dinner,arrange,
    schedule,where,speak,together,festival,bridgeTime,canLight,closeAtDawn,ready,lit,timber,lightBridge};
})();

;
// 屋后的奶牛和绵羊，窗边小屋的橘猫。用山谷的日期记住上一次挤奶、剪毛和加餐。
(() => {
  'use strict';
  const F=window.Farm,H=window.Hearth;
  const animals={
    cow:{name:'奶牛',price:52,place:'meadow',x:1120,y:756,w:202,food:'maize',
      about:'每天能挤两瓶鲜奶。给它留一穗甜玉米，还能多挤一瓶。'},
    sheep:{name:'绵羊',price:36,place:'meadow',x:1330,y:727,w:137,food:'carrot',
      about:'过三个清晨就能剪一捆羊毛。喂一根胡萝卜，这茬能多剪一捆。'},
    cat:{name:'橘猫',price:0,place:'cottage',x:1187,y:418,w:106,
      about:'常在面包摊旁蜷成一团。家里有一块晒得到太阳的地方就好。'}
  };
  const ids=Object.keys(animals),limit=100000000;
  function create(){
    return {cow:0,sheep:0,cat:0,milked:0,sheared:0,cowTreat:0,sheepTreat:0,wool:0};
  }
  function validate(raw,day){
    const p=create(),check=v=>{if(!v)throw Error('这份存档里的小动物记录不完整。')};
    check(raw&&typeof raw==='object'&&!Array.isArray(raw)&&Number.isSafeInteger(day)&&day>0&&day<=limit);
    for(const k of Object.keys(p)){
      const n=raw[k];
      check(Number.isSafeInteger(n)&&n>=0&&n<=(k==='wool'?limit:day));
      p[k]=n;
    }
    for(const day of [p.milked,p.cowTreat])check(!day||p.cow&&day>=p.cow);
    check(!p.sheepTreat||p.sheep&&p.sheepTreat>=p.sheep);
    check(!p.sheared||p.sheep&&p.sheared>=p.sheep+3);
    check(!p.wool||p.sheared&&p.wool<=2*Math.floor((p.sheared-p.sheep)/3));
    return p;
  }
  const quote=s=>6+Math.floor(F.chance(s.day,157)*6)+(F.isFair(s)?2:0);
  const present=(s,id)=>ids.includes(id)&&s.pasture[id]>0&&s.place===animals[id].place;
  const untilShearing=s=>Math.max(0,(s.pasture.sheared||s.pasture.sheep)+3-s.day);
  const extraWool=p=>p.sheepTreat>p.sheared;
  function buy(s,id){
    if(s.place!=='village'||!ids.includes(id)||s.pasture[id]||s.coins<animals[id].price)return false;
    s.coins-=animals[id].price;
    s.pasture[id]=s.day;
    F.record(s,'pasture-'+id,({
      cow:'草甸上传来了牛铃声。奶牛埋头吃草，我站着听了很久。',
      sheep:'解开篱笆门，绵羊一头扎进了又软又深的草里。',
      cat:'从镇上领回一只橘猫。它跟着'+s.dog+'进了屋，径直跳上了床。'
    })[id]);
    return true;
  }
  // 鲜奶这一天先挤或先喂都一样。羊毛长好会一直等着，离开山谷不会丢掉加餐。
  function canTreat(s,id){
    const p=s.pasture;
    return present(s,id)&&(id==='cow'?p.cowTreat!==s.day:
      id==='sheep'&&!extraWool(p)&&p.sheared!==s.day);
  }
  function treat(s,id){
    if(!canTreat(s,id))return false;
    const food=animals[id].food,extra=id==='cow'&&s.pasture.milked===s.day;
    const pack={milk:1};
    if(extra&&(s.bag.milk>=limit||window.Warehouse&&!window.Warehouse.room(s,pack)))return false;
    if(!F.available(s,food)||!F.take(s,food))return false;
    s.pasture[id+'Treat']=s.day;
    if(extra){s.bag.milk++;window.Warehouse?.received(s,pack)}
    H.enjoy(s,'pasture-'+id,2);
    return true;
  }
  function collect(s,id){
    if(!present(s,id))return 0;
    const p=s.pasture;
    if(id==='cow'&&p.milked!==s.day){
      const n=2+Number(p.cowTreat===s.day),pack={milk:n};
      if(s.bag.milk+n>limit||window.Warehouse&&!window.Warehouse.room(s,pack))return 0;
      s.bag.milk+=n;p.milked=s.day;window.Warehouse?.received(s,pack);
      F.record(s,'firstMilk','头一次挤奶。拎回去的时候，瓶子还是暖的。');
      return n;
    }
    if(id==='sheep'&&!untilShearing(s)){
      const n=1+Number(extraWool(p)),pack={fleece:n};
      if(p.wool+n>limit||window.Warehouse&&!window.Warehouse.room(s,pack))return 0;
      p.wool+=n;p.sheared=s.day;window.Warehouse?.received(s,pack);
      F.record(s,'firstFleece','剪下来的羊毛软绵绵的，里面还夹着两根干草。');
      return n;
    }
    return 0;
  }
  function sell(s){
    if(s.place!=='village'||!s.pasture.wool)return 0;
    const n=s.pasture.wool;
    return F.settleSale(s,n*quote(s),{wool:n},()=>{
      s.pasture.wool=0;window.Warehouse?.consume(s,'fleece',n);
    });
  }
  function pat(s){
    if(!present(s,'cat'))return false;
    F.record(s,'catNap','橘猫抱住我的手指，把下巴搁在了我手心里。');
    H.enjoy(s,'pasture-cat',3);
    return true;
  }

  // 三行依次是奶牛、绵羊、橘猫。每只都有独立的站姿、吃草或洗脸、休息姿势。
  const poses=['cow','cowEat','cowRest','sheep','sheepEat','sheepRest','cat','catWash','catRest'];
  const frames=[
    [31,1,458,338],[536,62,455,276],[1051,46,464,293],
    [61,353,376,320],[564,404,399,265],[1084,393,385,269],
    [55,694,410,310],[609,698,301,305],[1100,775,364,215]
  ];
  function sheet(register){register('pasture',poses,frames)}
  function hit(s,x,y){
    for(const id of ids){
      if(!present(s,id))continue;
      const a=animals[id];
      if(Math.abs(x-a.x)<=a.w*.51&&y<=a.y+8&&y>=Math.max(id==='cat'?0:626,a.y-a.w*.82))return id;
    }
    return '';
  }
  // 只在玩家亲自加餐或摸猫后短暂回应。再次读档不重播。
  let reaction=null;
  function paint(s,list,g,t,shade){
    if(reaction&&(reaction.state!==s||!present(s,reaction.id)))reaction=null;
    for(const [i,id] of ids.entries()){
      if(!present(s,id))continue;
      const {x,y,w,food}=animals[id],cat=id==='cat',dir=id==='cow'?1:-1;
      const active=reaction?.id===id;
      let age=Infinity;
      if(active){
        reaction.at??=t;
        age=t-reaction.at;
        if(age>=3||age<0){reaction=null;age=Infinity}
      }
      const phase=(t+i*5.4+s.day*1.7)%23;
      const frame=age<3?1:F.roosting(s)?2:cat?(phase<3?0:phase<10?1:2):phase<7?0:phase<19?1:2;
      const size=cat&&frame===1?78:w;
      list.push([y,()=>{
        shade(x,y-3,size*.41,cat?5:size*.07);
        g.save();g.translate(x,y);g.scale(dir,1);
        window.Produce.draw(g,poses[i*3+frame],3,0,0,size,size*1.05);
        if(age<3&&food){
          const n=Math.ceil(3-age);
          g.translate(w*.433,-9);g.rotate(.28);
          window.Produce.draw(g,food,3,0,0,16+9*n,14+7*n,true);
        }
        g.restore();
        if(age<3){
          g.save();g.globalAlpha=Math.min(1,(3-age)*2);
          g.fillStyle='#fc8d78';g.strokeStyle='#fff4cb';g.lineWidth=2;
          g.font='bold 27px sans-serif';g.textAlign='center';
          const top=y-(cat?84:w*.67)-age*11;
          g.strokeText('♥',x,top);g.fillText('♥',x,top);g.restore();
        }
      }]);
    }
  }

  function book(ui,getState){
    const {item,row,btn,controls,show,flash,sync,travel}=ui;
    const back=()=>btn('pasture','看看其他伙伴','sub');
    const price=s=>'今天每捆底价 '+quote(s)+' 金币'+(F.isFair(s)?'，已算上赶集日加价。':'。');
    const wool=s=>row(item('sheepRest'),'羊毛 · '+s.pasture.wool+' 捆',price(s),
      btn('pastureMarket',s.place==='village'?'卖羊毛':'去卖羊毛','soft'));
    const summary=(s,id)=>{
      const p=s.pasture;
      if(!p[id])return id==='cat'?'在镇上等人领养。':animals[id].about;
      if(id==='cat')return F.roosting(s)?'在被子上睡得正香。':'在小屋里晒太阳。';
      if(id==='cow')return p.milked===s.day?'今天挤过奶了。':'今天还有鲜奶。';
      const n=untilShearing(s);
      return n?'再过 '+n+' 个清晨能剪毛。':'羊毛长好了。';
    };
    function pasture(id=''){
      const s=getState(),p=s.pasture;
      if(!id){
        const body=ids.map(k=>{
          const a=animals[k],status=p[k]?(k==='cat'?'窗边小屋':'屋后草甸'):a.price?a.price+' 金币':'免费领养';
          return row(item(k),a.name+' · '+status,summary(s,k),btn('pasture','看看'+a.name,p[k]?'primary':'soft',k));
        }).join('');
        show('pasture','草甸与小屋',body+(p.wool?wool(s):'')+
          '<p>牛羊自己吃草。羊毛分开放，整篓卖菜时会给你留下。</p>'+
          controls(btn('toMarket','钟楼集市','soft','livestock'),btn('friends','回到伙伴','sub')),'wide-page');
        return;
      }
      if(!ids.includes(id))return;
      const a=animals[id],place=p[id]?a.place:'village',title='pasture-'+id;
      if(s.place!==place){travel(place,()=>pasture(id));return}
      if(!p[id]){
        const label=id==='cat'?'领养橘猫':'接'+a.name+'回家';
        show(title,'钟楼集市 · '+s.coins+' 金币',
          row(item(id),a.name,a.about,'<b>'+(a.price?a.price+' 金币':'免费')+'</b>')+
          (s.coins<a.price?'<p>还差 '+(a.price-s.coins)+' 金币。可以先去卖些收成。</p>':'')+
          controls(btn('pastureBuy',label,'primary',id,s.coins<a.price),
            s.coins<a.price?btn('toMarket','去卖收成','soft','sell'):'')+controls(back()));
        return;
      }
      window.Scene.lookAt(a.x);
      if(id==='cat'){
        const story=s.dayJoy.includes('pasture-cat')?'它把下巴搭在你手上，轻轻打起了呼噜。':summary(s,id);
        show(title,'拼布被上的橘猫',row(item(F.roosting(s)?'catRest':'catWash'),'一起住了 '+(s.day-p.cat+1)+' 天',story,'')+
          controls(btn('pasturePat','挠挠下巴','primary','cat'),btn('close','陪它坐会儿'))+controls(back()));
        return;
      }
      const cow=id==='cow',ready=cow?p.milked!==s.day:!untilShearing(s);
      const food=a.food,n=F.available(s,food),name=F.data[food].name;
      const next=cow?'挤牛奶':'剪羊毛',done=cow?'明天再挤':'等它长好';
      const snack=cow?'今天喂过甜玉米了。':extraWool(p)?'这茬喂过了，能多剪一捆。':'今天刚剪过毛，明天再喂。';
      const info=cow?(ready?'能挤 '+(2+Number(p.cowTreat===s.day))+' 瓶奶。':summary(s,id)):
        ready?'能剪 '+(1+Number(extraWool(p)))+' 捆羊毛。':summary(s,id);
      show(title,'屋后草甸 · '+a.name,
        row(item(id),info,cow?'鲜奶能煮汤，也能冲蜂蜜牛奶。':'每隔三个清晨剪一次。毛长好了，晚点来也行。',
          btn('pastureCollect',ready?next:done,'primary',id,!ready))+
        (canTreat(s,id)?row(item(food),name+' × '+n,cow?'今天多一瓶奶。':'这茬多一捆羊毛。',
          btn('pastureTreat','喂'+name,'soft',id,!n)):'<p>'+snack+'</p>')+
        (canTreat(s,id)&&!n?controls(s.kept[food]?btn('bag','看看预留的菜'):btn('seeds','去播种')):'')+
        (!cow&&p.wool?wool(s):'')+controls(back(),btn('close','去看看它','soft')));
    }
    function pastureMarket(){
      const s=getState();
      if(!s.pasture.wool)return;
      if(s.place!=='village'){travel('village',pastureMarket);return}
      const n=s.pasture.wool;
      show('pasture-market','钟楼集市 · 羊毛',
        row(item('sheep'),'羊毛 · '+n+' 捆',price(s),'<b>'+Haul.proceeds(s,n*quote(s))+' 金币</b>')+
        saleHint(s)+controls(btn('pasture','先留着'),btn('pastureSell','卖掉这 '+n+' 捆','primary','',!Haul.canSell(s))));
    }
    return {
      pasture,pastureMarket,
      pastureBuy(id){
        if(!buy(getState(),id))return;
        window.Nature.play(id==='cat'?'seed':'coins');
        sync();pasture();flash(animals[id].name+'已经到家啦。');
      },
      pasturePat(id){
        const s=getState();
        if(id!=='cat'||!pat(s))return;
        reaction={state:s,id};sync();pasture(id);
      },
      pastureTreat(id){
        const s=getState();
        if(!treat(s,id)){
          if(id==='cow'&&canTreat(s,id)&&s.pasture.milked===s.day)flash('先给鲜奶腾个空位吧，甜玉米还留着。');
          return;
        }
        reaction={state:s,id};window.Nature.play('seed');
        sync();pasture(id);flash(id==='sheep'?'胡萝卜嚼得咔嚓响。':s.pasture.milked===s.day?'多挤的一瓶鲜奶已经入库了。':'它慢慢嚼起了甜玉米。');
      },
      pastureCollect(id){
        const n=collect(getState(),id);
        if(!n){flash('仓库空位不够，腾出地方再来收吧。');return}
        window.Nature.play('harvest');sync();pasture(id);
        flash((id==='cow'?n+' 瓶鲜奶':n+' 捆羊毛')+'已入库。');
      },
      pastureSell(){
        const n=sell(getState());
        if(!n)return;
        window.Nature.play('coins');sync();pasture();flash('羊毛卖了 '+n+' 枚金币。');
      }
    };
  }
  window.Pasture={create,validate,sheet,paint,hit,book,buy,treat,collect,sell,pat,quote};
})();

;
// 一棵树的时间由种下它的日子决定。六条支线读已有的生活记录，不要求接任务或打卡。
(() => {
  'use strict';
  const F=window.Farm,H=window.Hearth;
  const year=F.yearLength,flowerAge=8,fruitAge=15;
  const paths={
    seat:{title:'和你慢慢走',gift:'橡木长椅',honor:'风的老朋友',where:'dog',go:'去陪小狗',who:'奥托',
      text:['把木头仔细磨过了。下边留了空，正好够一只金毛趴着。','椅子腿边有几道浅浅的白线。前两天我来修门，看见它趴在这儿做梦，爪子跑得飞快。','我在椅背上刻了两行脚印。走到一半，小的那行绕了好大一个圈，又追上大的那行。'],
      use:'坐在树下，等它在脚边睡着。',extra:'看星星时，会有萤火虫在长椅旁发光。'},
    border:{title:'花开到篱边',gift:'一畦蜀葵',honor:'花田的主人',where:'yard',go:'回小院种菜',who:'邻居',
      text:['我把花籽放在了菜籽袋的夹层里。还以为你早就发现了呢。','有一枝花弯到了墙的另一边，路过的人都能闻到香味。摘花时看看根边，还能捡到种子。','集市上有人问我，这里卖不卖你种的花。我说你得去山上看，最好挑一个起风的下午。'],
      use:'每天能从花丛里采一束雏菊。',extra:'摘花时多得一包随季节变化的菜籽。'},
    springPool:{title:'溪流的十种颜色',gift:'石砌清泉',honor:'溪流守望人',where:'spots',go:'选个钓位',who:'老乔',
      text:['第一回带我来这儿的人说，把耳朵贴在石头上能听见水。我也想让你听听。','我问过山下的孩子，都说没见过鱼在水里睡觉。咱俩看见过就好。','旧鱼册该添一张你的画了。我留了两页空白。第一页画那条最难钓的鱼，第二页画你放它走的水面。'],
      use:'泉边能翻鱼册，还能挑水浇好所有菜畦。',extra:'每天第一次打水，石缝里有一片薄荷。'},
    feast:{title:'树下多一双碗筷',gift:'格子布长桌',honor:'山谷的掌勺人',where:'cook',go:'回家下厨',who:'薇拉',
      text:['桌布有块补丁，给花瓶压住就好。今天试试把晚饭搬到外面去吧。','我烤面包的钟快了五分钟。听见它响就动身，刚好赶上第一锅出炉。','今天轮到我洗碗。你再坐一会儿吧。趁大家还没走，数数又有多少人在偷偷掰面包。'],
      use:'可以约邻居们到花园喝茶，随时散席。',extra:'摆茶时每天能带一罐蜂蜜回家。'},
    easel:{title:'草叶后的耳朵',gift:'山坡画架',honor:'林间画师',where:'wild',go:'看林间访客',who:'邻居',
      text:['我也瞧见了。它躲在树后，耳朵还留在外面。画架借给你，画的时候别出声。','野兔趴在画架下，小鹿在啃叶子。我第一次把它们画在同一张纸上。','四张画拼起来，刚好能看见日子是怎么过的。空白的那一角，我打算留给你的金毛。'],
      use:'可以在画架旁留影，翻看每一季的访客。',extra:'天亮到傍晚，野兔和小鹿会结伴出现。'},
    lamppost:{title:'从第一篮到庄园',gift:'藤蔓双灯',honor:'钟楼集市的老熟人',where:'quotes',go:'看今日行情',who:'奥托',
      text:['你第一次背着篓子来，我听见里头的东西滚了一路。以后晚归，就看这盏灯。','山下那段路我也挂了灯。你从园子往回走，能看见它们一盏接一盏地亮。','那天我问摊主们手艺是跟谁学的。好几个人都指了指你家的方向。'],
      use:'晚上灯会自己亮，灯下可以看行情、去赶集。',extra:'在园里点灯，树上也会亮起一串暖灯。'}
  };
  const ids=Object.keys(paths);
  const wild=['hare','deer'];
  const slots=[[473,497],[1101,497],[1344,565],[214,675],[485,750],[1225,750]];
  const slotNames=['左墙边','右墙边','白桦下','门前草地','左前坡','右前坡'];
  const sizes={seat:179,border:151,feast:196,easel:137,lamppost:194,springPool:171};
  const zero=()=>Object.fromEntries(ids.map(id=>[id,0]));
  const count=list=>list.filter(Boolean).length;
  const create=()=>({
    name:'',planted:0,ribbon:'',first:0,bloom:0,fruit:0,lastApple:0,letter:'',opened:0,
    host:0,quiet:0,lastRest:0,badge:'',pages:zero(),layout:slots.map(()=>''),hare:[0,0,0,0],deer:[0,0,0,0]
  });
  const clean=(str,n)=>Array.from(String(str??'').trim().replace(/[<>\u0000-\u001f\u007f-\u009f]/g,'')).slice(0,n).join('').trim();
  function validate(a,day){
    const g=create();
    const check=ok=>{if(!ok)throw Error('花园里的这一页没有保存完整。')};
    const date=d=>Number.isInteger(d)&&d>=0&&d<=day;
    check(a&&typeof a.name==='string'&&clean(a.name,10)===a.name&&typeof a.letter==='string'&&clean(a.letter,60)===a.letter);
    for(const k of ['planted','first','bloom','fruit','lastApple','opened','host','lastRest','quiet']){
      check(date(a[k]));g[k]=a[k];
    }
    check(!!a.name===!!g.planted&&!!a.letter===!!g.planted&&!!g.lastRest===!!g.quiet&&g.quiet<=g.lastRest);
    check(['','sun','sky','rose'].includes(a.ribbon)&&(!a.ribbon||g.planted&&day-g.planted>=3));
    check(!g.first||g.planted&&g.first-g.planted>=flowerAge);
    check(g.first?g.bloom>=g.first:!g.bloom);
    check(!g.fruit||g.first&&g.fruit>=g.first&&g.fruit-g.planted>=fruitAge);
    check(g.fruit?g.lastApple>=g.fruit:!g.lastApple);
    check(!g.opened||g.planted&&g.opened-g.planted>=year);
    check(a.pages&&Array.isArray(a.layout)&&a.layout.length===slots.length);
    for(const id of ids){
      const n=a.pages[id];
      check(Number.isInteger(n)&&n>=0&&n<=3);g.pages[id]=n;
    }
    check(a.badge===''||ids.includes(a.badge)&&g.pages[a.badge]===3);
    const items=a.layout.filter(k=>k!=='');
    check(items.every(k=>ids.includes(k)&&g.pages[k])&&new Set(items).size===items.length);
    check(!g.host||g.first&&g.host>=g.first||g.pages.feast);
    for(const id of wild){
      check(Array.isArray(a[id])&&a[id].length===4&&a[id].every((d,i)=>date(d)&&(!d||F.historicSeason(d,i))));
      g[id]=a[id].slice();
    }
    return {...g,name:a.name,letter:a.letter,ribbon:a.ribbon,badge:a.badge,layout:a.layout.slice()};
  }
  const age=s=>s.garden.planted?s.day-s.garden.planted:-1;
  const party=s=>s.garden.host===s.day;
  const guestsFree=s=>!s.guest&&!window.Friends.festival(s)&&!window.Friends.together(s)&&!window.Friends.visitor(s);
  const blooming=s=>s.garden.bloom===s.day||s.garden.first&&F.season(s.day)===3;
  function tree(s){
    if(age(s)<0)return 'sign';
    if(age(s)<3)return 'sapling';
    if(age(s)<flowerAge)return 'youngTree';
    if(blooming(s))return 'blossom';
    if(!s.garden.first)return F.season(s.day)===2?'snowTree':'greenTree';
    return ['greenTree','redTree','snowTree','blossom'][F.season(s.day)];
  }
  function title(s){
    const g=s.garden;
    if(!g.planted)return '松林尽头的旧门';
    if(age(s)>=year&&!g.opened)return '寄给自己的信到了';
    if(!g.first&&age(s)>=flowerAge)return '花苞在等你';
    if(!g.fruit&&age(s)>=fruitAge)return '枝头第一颗苹果';
    if(!g.ribbon&&age(s)>=3)return '风里的小布条';
    return g.name+' · '+(age(s)+1)+' 天';
  }
  function plant(s,name,letter){
    if(s.place!=='garden'||s.garden.planted)return false;
    const g=s.garden;
    g.planted=s.day;
    g.name=clean(name,10)||'晚风花园';
    g.letter=clean(letter,60)||'一年后的我，还记得今天把树种在这里的心情吗？';
    F.record(s,'oldTree','和'+s.dog+'在'+g.name+'种下一棵苹果树，把信藏进了石墙里。');
    return true;
  }
  function tie(s,color){
    if(s.place!=='garden'||age(s)<3||!['sun','sky','rose'].includes(color))return false;
    s.garden.ribbon=color;
    F.record(s,'treeBow','把布条系在树上。风有了颜色。');return true;
  }
  function gather(s,on){
    if(s.place!=='garden'||on&&(!guestsFree(s)||!s.garden.first&&!s.garden.layout.includes('feast')))return false;
    if(on&&!party(s)){
      F.note(s,'老乔抱来一只茶壶，大家在树下坐了好久。');
      if(s.garden.pages.feast>=2&&s.garden.layout.includes('feast')&&(!window.Warehouse||Warehouse.room(s,{honey:1}))&&F.addOnce(s.finds,'gardenHoney')){
        s.bag.honey++;window.Warehouse?.received(s,{honey:1});
      }
    }
    s.garden.host=on?s.day:0;
    return true;
  }
  function flower(s,withFriends){
    const g=s.garden;
    if(s.place!=='garden'||age(s)<flowerAge||withFriends&&!guestsFree(s))return false;
    if(!g.first){
      g.first=s.day;
      F.record(s,'firstBlossom','在'+g.name+'等到了第一树花。'+s.dog+'打了个喷嚏，鼻尖沾了片花瓣。');
    }
    g.bloom=s.day;gather(s,withFriends);
    H.enjoy(s,'firstBloom',8);return true;
  }
  function apple(s,share){
    if(s.place!=='garden'||!s.garden.first||age(s)<fruitAge||s.garden.lastApple===s.day)return false;
    const pack={apple:share?1:2};
    if(window.Warehouse&&!Warehouse.room(s,pack))return false;
    const g=s.garden;
    if(!g.fruit)g.fruit=s.day;
    g.lastApple=s.day;
    s.bag.apple+=pack.apple;window.Warehouse?.received(s,pack);
    if(share){
      const id=F.friends[(s.day-g.fruit)%4];
      s.bonds[id]++;
      F.note(s,'把一颗熟苹果留给'+F.friend(s,id)+'，另一颗收进仓库。');
    }
    F.record(s,'gardenFruit','小时候只有一掌高的树，结出了第一对苹果。');
    return true;
  }
  function open(s){
    if(s.place!=='garden'||age(s)<year||s.garden.opened)return false;
    s.garden.opened=s.day;
    F.record(s,'treeLetter','拆开种树那天的信。门背后多了一道我的刻痕，底下是'+s.dog+'的爪印。');
    return true;
  }
  function rest(s){
    const g=s.garden;
    if(g.lastRest!==s.day){g.lastRest=s.day;g.quiet++}
  }
  function visitors(s){
    if(s.place!=='garden'||party(s)||s.minute<300||s.minute>=1230)return [];
    if(s.garden.pages.easel>=2)return wild;
    return [s.minute<975?'hare':'deer'];
  }
  function sketch(s,id){
    if(!visitors(s).includes(id))return false;
    const i=F.season(s.day);
    if(s.garden[id][i])return false;
    s.garden[id][i]=s.day;
    F.note(s,'画下了'+F.seasonName(s.day)+'的'+(id==='hare'?'野兔。它的耳朵比画纸还长。':'小鹿。它抬头看了我一眼。'));
    H.enjoy(s,'sketch',3);return true;
  }
  // 每条路三封信。门槛取累计且不会倒退的数据，放流、旧版已完成的记录都算。
  const goal=(label,n,target)=>({label,n,target,done:n>=target});
  function milestones(s,id){
    const g=s.garden,steps=(label,n,values)=>values.map(v=>[goal(label,n,v)]);
    switch(id){
      case 'seat':return [
        [goal('陪小狗玩',s.pet,1),goal('歇脚的日子',g.quiet,1)],
        [goal('和小狗的四季画片',count(s.keepsakes),2),goal('歇脚的日子',g.quiet,5)],
        [goal('和小狗的四季画片',count(s.keepsakes),4),goal('歇脚的日子',g.quiet,15)]];
      case 'border':return steps('收成的菜畦',s.harvests,[3,30,120]);
      case 'springPool':return [
        [goal('抛竿',s.casts,3)],
        [goal('鱼册里的种类',count(Object.values(s.fishBest)),5),goal('放流',s.released,12)],
        [goal('鱼册里的种类',count(Object.values(s.fishBest)),10),goal('放流',s.released,40)]];
      case 'feast':return [1,5,12].map((n,i)=>[goal('试过的食谱',s.recipes.length,n),goal('和朋友一起吃饭',Object.values(s.shared).reduce((a,b)=>a+b),[1,4,15][i])]);
      case 'easel':return steps('不同季节的访客画',count(g.hare)+count(g.deer),[1,2,8]);
      case 'lamppost':return [1,4,8].map((n,i)=>[goal('添置的家当',s.buildings.length,n),goal('累计卖出金币',s.sold,[25,350,1600][i])]);
      default:return [];
    }
  }
  const ready=(s,id)=>ids.includes(id)&&!!milestones(s,id)[s.garden.pages[id]]?.some(k=>k.done);
  function read(s,id){
    if(!ready(s,id))return false;
    const g=s.garden,p=paths[id],n=++g.pages[id];
    if(n===1){
      const spot=g.layout.indexOf('');
      if(spot>=0)g.layout[spot]=id;
    }
    if(n===3)g.badge=id;
    F.note(s,n===3?'从今天起，朋友们叫我「'+p.honor+'」。':n===1?'收到了'+p.who+'送来的'+p.gift+'。':p.who+'又来信了。'+p.extra);
    return true;
  }
  function arrange(s,id,index){
    const g=s.garden;
    if(s.place!=='garden'||!ids.includes(id)||!g.pages[id]||!Number.isInteger(index)||index< -1||index>=slots.length)return false;
    const old=g.layout.indexOf(id);
    if(old===index)return false;
    if(old>=0)g.layout[old]=index<0?'':g.layout[index];
    if(index>=0)g.layout[index]=id;
    return true;
  }
  function collect(s,id){
    if(s.place!=='garden'||!s.garden.layout.includes(id))return false;
    const extra=s.garden.pages[id]>1;
    if(id==='border'){
      if(window.Warehouse&&!Warehouse.room(s,{daisies:1}))return false;
      if(!F.addOnce(s.finds,'gardenFlower'))return false;
      s.bag.daisies++;window.Warehouse?.received(s,{daisies:1});
      if(extra)s.seeds[F.crops[F.season(s.day)]]++;
      return true;
    }
    if(id==='springPool'){
      const fresh=extra&&(!window.Warehouse||Warehouse.room(s,{mint:1}))&&F.addOnce(s.finds,'gardenMint');
      if(fresh){s.bag.mint++;window.Warehouse?.received(s,{mint:1})}
      let n=0;
      for(const p of s.plots)if(p&&!p.watered&&!F.ripe(p)){p.watered=true;n++}
      return {fresh,n};
    }
    return false;
  }
  window.Garden={paths,ids,slots,slotNames,sizes,wild,year,flowerAge,fruitAge,create,validate,age,party,guestsFree,blooming,tree,title,plant,tie,gather,flower,
    apple,open,rest,visitors,sketch,milestones,ready,read,arrange,collect};
})();

;
// 一次抛投从生成水下遭遇，到观漂、提竿和收放线。场景只读取漂和线的状态。
(() => {
  'use strict';
  const F=window.Farm;
  const baits={
    worm:{name:'蚯蚓',hint:'水底慢慢等，适合鲫鱼和鲶鱼。'},
    corn:{name:'甜玉米',hint:'香味散得慢，野鲤和银鲫喜欢。'},
    fly:{name:'毛钩',hint:'找近岸的浅水，清晨试试虹鳟。'},
    lure:{name:'亮片',hint:'远水闪过一道光，大鱼会追过来。'}
  };
  const spots={
    dock:{name:'白桦钓台',hint:'浅滩边的小鱼很多，木桩外面水深。',place:'brook'},
    bridge:{name:'桥下回湾',hint:'水流拐了个弯，阴影里藏着大家伙。',place:'brook'},
    pool:{name:'松影潭',hint:'潭水清凉。天色暗下来，水里偶尔会亮一下。',place:'wood'}
  };
  const quota=5,limits=[quota,8,12,16],numerals=['Ⅰ','Ⅱ','Ⅲ','Ⅳ'];
  const valuable=[1,1.2,1.4,1.7],scarce=[1,1.65,2.5,3.8];
  const prices=[
    {coins:60,wood:4,stone:2},
    {coins:180,wood:9,stone:5,brick:6,beam:3},
    {coins:520,wood:24,stone:13,brick:12,beam:8,wool:5}
  ];
  const level=(s,k)=>Object.hasOwn(spots,k)?s.piers?.[k]||1:0;
  const limit=(s,k)=>limits[level(s,k)-1]||0;
  const left=(s,k)=>Object.hasOwn(spots,k)?Math.max(0,limit(s,k)-s.rodDay[k]):0;
  const price=(k,to)=>Object.hasOwn(spots,k)&&[2,3,4].includes(to)?{...prices[to-2]}:null;
  const cost=(s,k)=>price(k,level(s,k)+1);
  function upgrade(s,k,expected=level(s,k)){
    const bill=cost(s,k);
    if(!s.piers||!bill||expected!==level(s,k)||!window.Workshop?.spend(s,bill))return false;
    s.piers[k]++;
    F.note(s,spots[k].name+'修到了 '+numerals[expected]+' 级。一天能带走 '+limit(s,k)+' 条鱼了。');
    return true;
  }
  const rare=id=>id==='koi'||id==='sturgeon';
  const awardText=s=>s.album.includes('goldenHook')?'✦ 金钩徽章　十六种溪鱼都见过了。老乔送的 180 金币已放进钱袋。':
    '集齐十六种溪鱼，老乔送一枚金钩徽章和 180 金币。放流也算。';
  function report(s,spot){
    const dark=F.night(s)>.5,rain=s.weather==='rain';
    if(spot==='dock'){
      if(F.dawn(s)||F.dusk(s))return '浅水里闪过一道红影。把甜玉米抛到近处，试试锦鲤。';
      if(rain)return '水草底下传来细小的响动。绿丁鱥爱吃甜玉米。';
      return '靠岸的浅水有小鱼追虫，试试毛钩。清早和傍晚，锦鲤偶尔也来。';
    }
    if(spot==='pool'){
      if(dark&&!rain)return '今夜潭水清亮。毛钩可能引来月光鱼，远处的亮片能引来金背鲟。';
      if(F.dawn(s)||F.season(s.day)===1)return '水凉了。朝远岸抛一枚亮片，看看红鲑来了没有。';
      return '毛钩适合这里的虹鳟。到了清早，红鲑也会追着小鱼游过来。';
    }
    if(dark||rain)return '往远岸抛亮片，偶尔能遇见金背鲟。挂蚯蚓还有机会钓到银鳗。';
    return '亮片往对岸抛，狗鱼喜欢潜在深处。下雨或入夜后再来找金背鲟。';
  }
  // 长度、体型、力量、各处的相对丰度、各饵偏好。珍稀鱼只在合适时机出现。
  const species={
    carp:    [13,36,.018,.33,[9,4,2],  [1.6,1.75,.6,.22],'白桦钓台的浅滩，蚯蚓或甜玉米。'],
    trout:   [20,54,.011,.61,[1,2,9],  [.8,.18,2.6,1.3],'寒凉的松影潭，天刚亮时试试毛钩。'],
    perch:   [17,44,.015,.47,[5,7,3],  [1,.4,1.1,2.4],'桥边常追着闪光的亮片跑。'],
    sunfish: [19,52,.013,.56,[.8,.6,.6],[.9,1.4,1.25,.8],'金色晚霞照到水面时，鱼鳍也会泛金。'],
    pike:    [38,95,.006,.91,[.2,3,1.5],[.33,.025,.4,2.8],'桥下的深水，有时会猛咬一口。'],
    common:  [24,86,.018,.78,[3,4,.8],[.7,2.7,.04,.08],'雨后的桥湾和钓台外，试试甜玉米。'],
    catfish: [32,98,.009,.84,[.55,3,1],[2.3,.19,.04,.6],'桥下，夜里与雨天比晴天活跃。'],
    minnow:  [7,17,.009,.21,[7,3,4], [1.3,.55,1.5,.15],'清浅的地方，在浮漂旁追小飞虫。'],
    crayfish:[7,16,.026,.24,[3,1,2],[1.8,.65,.06,.02],'水草多的浅滩，慢吞吞地拖着饵走。'],
    moonfish:[15,37,.012,.66,[.11,.15,.58],[1,.15,1.4,.48],'只在晴朗的夜里出现。去松影潭试试毛钩。'],
    chub:    [10,27,.011,.36,[4,2,2],  [.85,.42,2.3,.22],'白桦钓台的浅水里，常追着毛钩跑。'],
    tench:   [18,51,.016,.51,[2,1,.6], [1.2,2.1,.12,.08],'下雨时常来钓台附近翻水草，喜欢甜玉米。'],
    eel:     [36,99,.002,.81,[.2,1,.6],[2.6,.08,.1,.6],'夜里或下雨时，试试桥下深水里的蚯蚓。'],
    salmon:  [34,86,.012,.89,[0,.28,1.2],[.4,.04,.88,1.65],'松影潭。清晨或秋天到远水下亮片。'],
    koi:     [32,83,.018,.88,[.59,.16,0],[.68,2.8,.12,.06],'珍稀 · 清晨或傍晚，把甜玉米抛到白桦钓台附近的浅水。'],
    sturgeon:[63,148,.007,1, [0,.29,.18],[.52,0,.13,3.3],'珍稀 · 雨雪天或夜里，往桥下回湾或松影潭的远水抛亮片。']
  };
  const weights=(s,spot,bait,depth)=>{
    const lake=Object.keys(spots).indexOf(spot),food=Object.keys(baits).indexOf(bait);
    const grade=level(s,spot)-1;
    const night=F.night(s)>.5,wet=s.weather==='rain';
    return F.fish.map(id=>{
      const t=species[id];
      let wt=t[4][lake]*t[5][food];
      if(id==='sunfish')wt*=F.dusk(s)?4:0;
      if(id==='moonfish')wt*=night&&!wet?5:0;
      if(id==='trout')wt*=F.dawn(s)?1.9:night?.32:1;
      if(id==='catfish')wt*=night?2.8:wet?1.5:.22;
      if(id==='common'&&wet)wt*=1.6;
      if(id==='chub')wt*=depth<.4?1.56:.14;
      if(id==='tench')wt*=wet?1.7:.74;
      if(id==='eel')wt*=night||wet?depth>.57?1.6:.36:0;
      if(id==='salmon')wt*=F.dawn(s)||F.season(s.day)===1?depth>.58?1.3:.28:.09;
      if(id==='koi')wt*=depth<.41&&(F.dawn(s)||F.dusk(s))?1:0;
      if(id==='sturgeon')wt*=depth>.67&&(night||wet)?1:0;
      if(id==='minnow'||id==='crayfish')wt*=depth<.38?2:.28;
      if(['pike','common','catfish'].includes(id))wt*=depth>.61?1.9:.38;
      if(F.season(s.day)===2)wt*=id==='trout'?1.6:id==='crayfish'?.23:.87;
      // 只加权原本在这片水里的鱼。时令或水深不对时仍然没有鱼讯，空竿概率不变。
      return wt*(rare(id)?scarce[grade]:F.data[id].sale>=20?valuable[grade]:1);
    });
  };
  function weighted(list,random){
    let cursor=random()*list.reduce((a,b)=>a+b,0);
    for(let i=0;i<list.length;i++)if((cursor-=list[i])<0)return i;
    return list.findIndex(w=>w>0);
  }
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const rand=(fn,min,max)=>min+(max-min)*fn();
  const weightLabel=g=>g>=1000?(g/1000).toFixed(2)+' 千克':g+' 克';
  const catches={
    boot:{title:'一只旧雨靴',text:'靴筒里还挺热闹。两只小虾蹦了出来，跳回了水里。'},
    shell:{title:'珍珠贝',text:'线绕在水草上，里面居然藏着一枚亮闪闪的贝壳。'},
    letter:{title:'漂流瓶',text:'“小镇的钟敲过八点以后，去松影潭看看。晴天的晚上，有月亮在水底游。”'}
  };
  function encounter(s,spot,bait,depth,random){
    const idle=.10+(s.weather==='rain'?-.026:0)+(F.night(s)>.65?.045:0)+(bait==='lure'?.032:0);
    const n=random();
    if(n<idle)return null;
    if(n<idle+.082)return {id:['shell','boot','letter'][Math.floor(random()*3)],odd:true,power:.19};
    const id=F.fish[weighted(weights(s,spot,bait,depth),random)], [lo,hi,factor,power]=species[id];
    const size=clamp(random()**1.45+(depth-.5)*.16+rand(random,-.065,.065),0,1);
    const cm=Math.round(lo+(hi-lo)*size);
    const g=Math.round(cm**3*factor*rand(random,.87,1.12));
    return {id,cm,g:Math.max(6,g),power:clamp(power+size*.19-.085,.14,1),spot};
  }
  // 未落袋前不改背包。抬手、离开、失手后都不能重复结算。
  class Cast {
    constructor(s,spot,bait,x,y,random=Math.random){
      if(!Object.hasOwn(spots,spot)||!Object.hasOwn(baits,bait))throw Error('钓点或钓饵不可用');
      this.spot=spot;this.bait=bait;
      // 鱼竿只缓和收线时的张力增长，鱼种与带走上限由钓位决定。
      this.relief=window.Gear?.ease(s)||0;
      this.phase='flight';this.age=0;this.time=0;this.x=x;this.y=y;
      this.depth=clamp((805-y)/470,0,1);
      this.random=random;
      this.catch=encounter(s,spot,bait,this.depth,random);
      this.signal=this.catch?.id==='carp'&&random()<.28?'lift':(random()<.18?'run':'sink');
      const t=rand(random,3.6,10.2)+(bait==='corn'?1.2:0);
      this.wait=t;
      this.window=rand(random,1.85,3.55)-(this.catch?.power||0)*.43;
      if(rare(this.catch?.id))this.window*=.78;
      this.ticks=[];
      if(random()<.84)this.ticks.push([t*rand(random,.2,.47),rand(random,.32,.64),rand(random,.18,.46)]);
      if(random()<.73)this.ticks.push([t*rand(random,.58,.80),rand(random,.30,.55),rand(random,.24,.58)]);
      this.seed=random()*10;this.dip=0;this.drift=0;this.stress=0;this.far=1;
      this.warning=0;this.loose=0;this.held=false;this.settled=false;
      this.decision=false;this.notice='';this.reason='';this.events=0;
      // 抛竿只记经历。是否还有带走的名额，以鱼上岸的那天为准。
      s.casts++;s.bait=bait;
    }
    change(phase){this.phase=phase;this.time=0;this.events++}
    miss(reason){this.reason=reason;this.held=false;this.change('miss')}
    strike(){
      if(this.phase==='drift'){
        this.miss(this.dip>.075?'tease':'early');return false;
      }
      if(this.phase!=='bite')return false;
      this.change('fight');
      this.stress=.26;this.far=.92;this.loose=0;this.warning=0;
      this.pull=0;this.held=true;return true;
    }
    // fight 的计算细分到 60 Hz，避免高刷新率屏幕和手机产生不同判定。
    update(duration){
      let left=duration;
      while(left>0.000001&&this.phase!=='land'&&this.phase!=='miss'){
        const dt=Math.min(1/60,left);left-=dt;
        this.age+=dt;this.time+=dt;
        switch(this.phase){
          case 'flight':
            if(this.time>=.79)this.change('drift');
            break;
          case 'drift':
            this.drift=9*Math.sin(this.time*.43)+this.time*.9;
            this.dip=0;
            for(const [at,len,depth] of this.ticks){
              const f=(this.time-at)/len;
              if(f>=0&&f<1)this.dip=depth*Math.sin(f*Math.PI)**1.4;
            }
            if(this.time>=this.wait){
              if(this.catch)this.change('bite');else this.miss('stolen');
            }
            break;
          case 'bite':{
            const f=Math.min(1,this.time*4.8);
            this.dip=this.signal==='lift'?-.51*f:this.signal==='run'?.84*f:1.15*f;
            this.drift+=(this.signal==='run'?92:14)*dt;
            if(this.time>this.window)this.miss('late');
            break;
          }
          case 'fight':this.struggle(dt);break;
        }
      }
    }
    struggle(dt){
      const t=this.time,power=this.catch.power, tired=Math.max(.48,1-t*.035);
      const burst=Math.max(0,Math.sin(t*2.45+this.seed))**2;
      this.pull=power*tired*(.44+burst*.76+.13*Math.sin(t*5.1));
      this.stress=clamp(this.stress+dt*(this.held?(.11+this.pull*.88)*(1-this.relief/100):-.86+this.pull*.22),0,1);
      this.warning=this.stress>=.96?this.warning+dt:Math.max(0,this.warning-2*dt);
      this.loose=this.stress<.025&&!this.held?this.loose+dt:0;
      if(this.warning>.62){this.miss('broken');return}
      if(this.loose>2.7){this.miss('slack');return}
      const rate=(.59-.36*power)*(1-.25*this.pull)/(1+.29*this.depth);
      this.far=clamp(this.far+dt*(this.held?-rate:.018+this.pull*.067),0,1.18);
      if(this.far<=0){
        this.held=false;this.change('land');
      }
    }
    finish(s){
      if(this.settled||!['miss','land'].includes(this.phase))return false;
      this.settled=true;
      if(this.phase==='miss'){
        if(['broken','late','slack'].includes(this.reason))s.escapes++;
        return true;
      }
      const c=this.catch;
      if(c.odd){
        if(c.id==='shell'){
          if(s.bag.shell>=100000000||window.Warehouse&&!Warehouse.room(s,{shell:1}))this.reason='basket';
          else{s.bag.shell++;window.Warehouse?.received(s,{shell:1})}
        }
        if(c.id==='letter')F.addOnce(s.flags,'bottle');
        F.record(s,c.id,'在'+spots[this.spot].name+'钓到了'+catches[c.id].title+'。');
        return true;
      }
      c.record=c.cm>s.fishBest[c.id];
      s.fishBest[c.id]=Math.max(c.cm,s.fishBest[c.id]);
      s.fishCount++;s.fishToday++;
      // 上岸后立即装篓并存档，退出时也不会弄丢。没位置就当场放流，图鉴和放流记录仍然保留。
      this.reason=!left(s,this.spot)?'limit':s.bag[c.id]>=100000000||window.Warehouse&&!Warehouse.room(s,{[c.id]:1})?'basket':'';
      const kept=!this.reason;
      if(kept){s.bag[c.id]++;s.rodDay[this.spot]++;window.Warehouse?.received(s,{[c.id]:1})}
      else{s.released++;this.decision=true}
      this.entry={id:c.id,day:s.day,g:c.g,cm:c.cm,spot:this.spot,kept};
      s.fishingBook.unshift(this.entry);
      if(s.fishingBook.length>16){
        const old=s.fishingBook.pop();
        window.Requests?.remember?.(s,old);
      }
      if(c.record)F.note(s,'在'+spots[this.spot].name+'钓到一尾 '+c.cm+' 厘米的'+F.data[c.id].name+'。');
      F.addOnce(s.album,'fish-'+c.id);
      if(F.fish.every(k=>s.fishBest[k]>0)&&F.record(s,'goldenHook','集齐十六种溪鱼，老乔把一枚金钩徽章别在了鱼册上。')){
        s.coins=Math.min(100000000,s.coins+180);c.award=true;
      }
      return true;
    }
    release(s){
      if(!this.settled||this.phase!=='land'||this.catch.odd||this.decision)return false;
      const f=s.fishingBook[0];
      if(!f||f!==this.entry||!f.kept||F.available(s,f.id)<1||!F.take(s,f.id))return false;
      // 昨晚的结算卡可以留到今天看。此时放流不能返还今天另一次收获的名额。
      if(f.day===s.day&&s.rodDay[f.spot]>0)s.rodDay[f.spot]--;
      this.decision=true;f.kept=false;s.released++;return true;
    }
  }
  function piers(ui,state){
    const {show,item,btn,controls,save,flash}=ui;
    const rates=i=>'<b>'+numerals[i]+' 级</b><strong>'+limits[i]+' 条</strong>'+
      '<small>高价鱼 × '+valuable[i]+'</small><small>珍稀鱼 × '+scarce[i]+'</small>';
    function pier(k){
      if(!Object.hasOwn(spots,k))return;
      const s=state(),n=level(s,k),bill=cost(s,k),active=!!window.Fishing?.active();
      const list=bill?Object.entries(bill).map(([id,count])=>{
        const have=Workshop.amount(s,id);
        return '<div class="row">'+item(id==='coins'?'coin':id)+'<div class="desc">'+Workshop.labels[id]+' · '+have+' / '+count+
          '<small>'+(have>=count?'够用了':'差 '+(count-have))+'</small></div></div>';
      }).join(''):'';
      const deck='<div class="pier-view" style="--water:url(assets/fishing-'+k+'.webp)">'+
        '<b>今天已带走 '+s.rodDay[k]+' / '+limit(s,k)+' 条</b><small>随时能抛竿。放流不占名额，满额后自动放流。</small></div>';
      show('pier',spots[k].name+' · 修整钓位',deck+
        '<div class="pier-grade">'+limits.map((_,i)=>'<div class="'+(i===n-1?'now':'')+'">'+rates(i)+'</div>').join('')+'</div>'+
        '<p>高价鱼按平常收购价 20 金币起算。锦鲤和金背鲟只用珍稀鱼的倍率。这是遇鱼权重，天气、时辰、饵和落点仍然重要。</p>'+
        (bill?'<h3>从 '+numerals[n-1]+' 级升到 '+numerals[n]+' 级</h3><div class="pier-cost">'+list+'</div>'+
          '<p>仅升级这里，今天带走的数量照旧。只用手头可支配的材料。</p>'+
          controls(btn('pierImprove','确认升级','primary',k+'-'+n,!Workshop.afford(s,bill)),
            !active?btn('works','去山麓工场'):''):'<p>这里已是最高级。谷里过了午夜，每处都能重新带鱼回家。</p>')+
        controls(active?btn('close','回水边'):btn('spots','看其他钓位'),!active?btn('fish','去这里钓','primary',k):''),
        'wide-page pier-page');
    }
    function pierImprove(value){
      const [k,n]=String(value).split('-'),s=state();
      if(!upgrade(s,k,+n)){pier(k);flash('再看看钓位等级和材料。');return}
      save();Nature.play('chop');pier(k);
      flash('水边修好了，今天还能带走 '+left(s,k)+' 条。');
    }
    return {pier,pierImprove};
  }
  window.Angling={baits,spots,species,weights,weightLabel,catches,quota,left,level,limit,price,cost,upgrade,piers,numerals,
    rare,awardText,report,Cast};
})();

;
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

;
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

;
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

;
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

;
// 老船屋的末班船。带材料、聊聊过去的日子，或和金毛走两站，三条路都能把事办成。
(() => {
  'use strict';
  const F=window.Farm,R=window.Friends,H=window.Hearth;
  const jobs=[
    {who:'otto',title:'磨光的扶手',tool:'wood',bring:{wood:2},memory:'添过一件家当',known:s=>s.buildings.length>0,
      request:'老渡口的扶手磨出了一个浅窝。小时候我够不着，就踮起脚把下巴搁在那儿。咱们换块新板，把有窝的这截留下，好不好？',
      hint:'林子里有一架坏掉的小推车，拆下来的板子还能用。',
      steps:[
        ['wood',1053,564,'林间小路','树丛里探出半只轮子。翻过车斗，哪样东西能拆下来当扶手？',['berry','wood','mushroom'],'wood','板底有个歪歪扭扭的“O”。带去木匠铺，在工具箱里找找看。'],
        ['village',1152,611,'木匠铺前','工具箱的盖子上也有个“O”。哪样东西能把木板两头修齐？',['axe','pan','rod'],'axe','刨花卷了一圈又一圈。把光溜溜的木板带回湖边吧。']
      ],
      method:['木料是你带来的，钉子是我出的。','还记得给你家做的那件家具吗？我把剩下的边角料找出来了。','你拆的那辆推车是我十岁时做的。我爸在车底偷偷加了两颗钉子。'],
      reply:'那截旧扶手我留下了。你把下巴搁上去试试，刚好看得见对岸。'},
    {who:'vera',title:'薇拉的第一口',tool:'feast',bring:{tomato:1,egg:1},memory:'在家做过饭',known:s=>s.meals>0,
      request:'我想把长桌搬到水边。以前船一靠岸，我得先给大伙儿盛汤。等到自己吃，面包都泡软了。这回，能让我坐下来等开饭吗？',
      hint:'薇拉家有特别的开饭规矩。去院子和厨房找两样东西。',
      steps:[
        ['ranch',183,557,'牧场鸡舍旁','一窝鸡睡醒了就会送来早餐。薇拉画在旧菜单上的，是哪一样？',['maize','grain','egg'],'egg','小字写着，“最先坐下的人，负责敲响锅盖。” 回家找那口锅吧。'],
        ['cottage',352,604,'灶台边','铛，铛，铛。哪一样敲起来，能让屋外的人也知道开饭了？',['milk','pan','flour'],'pan','门口晃过一条金尾巴。薇拉的食篮已经送到了，还差你帮她摆盘。']
      ],
      method:['番茄切开的时候，籽溅到我围裙上。你那颗鸡蛋我煎了两面。','我照你家厨房的做法试了一回，特意把火关早了半分钟。','你在家敲锅盖，我在面包铺打了三个喷嚏。这么巧！'],
      reply:'给我端来的第一口，烫得我直哈气。原来刚出炉的东西这么香。'},
    {who:'angler',title:'比水面高一点',tool:'lantern',bring:{mint:1,daisies:1},memory:'鱼册里有鱼，或见过旧雨靴',known:s=>s.fishCount>0||s.album.includes('boot'),
      request:'我总把天上的星星和水里的浮漂认混。咱们挂一盏矮灯吧，照见脚下两步就成。灯再往上提，可就看不清星星喽。',
      hint:'老乔的图纸不见了。他最后一次画图，是在桥边。',
      steps:[
        ['brook',997,616,'桥下回湾','一根线绕在木桩上。最上头的东西红白相间，在水里一沉一浮。',['shell','mint','float'],'float','线头绑着一只左脚的雨靴，里面塞了半张图纸。另一只，会不会在潭边？'],
        ['wood',439,582,'松影潭边','水草里露出一只黑乎乎的鞋尖。试着用树枝把它够上来。',['boot','carp','lure'],'boot','右脚的！两半图纸拼起来，画着膝盖高的一盏灯。']
      ],
      method:['薄荷和雏菊夹在灯罩里，晒干了也好看。','看你翻鱼册，我想起那只旧靴子。灯的图纸我画过两遍，鱼册里正好夹了一张。','两只靴子洗净晾在门外了。我刚伸脚，里头蹦出一只青蛙。'],
      reply:'散步回来，离岸老远就认出了那盏矮灯。原来夜里从湖上看，咱们也像一颗星。'},
    {who:'neighbor',title:'风往哪边吹',tool:'dog',bring:{apple:1,daisies:1},memory:'陪金毛玩过三回，或连过一幅星图',known:s=>s.pet>=3||stars(s)>0,
      request:'风从湖心吹到草甸，再从草甸绕回家。我想把一路上的颜色都缝起来，挂在船屋前。咱们给最小的那面旗盖个爪印吧。',
      hint:'带金毛走一趟草甸和花园，看看它会挑什么颜色。',
      steps:[
        ['meadow',291,632,'苹果树下','草里滚出一个圆滚滚的红东西。鼻子一顶，它又滚远了。',['carrot','apple','cabbage'],'apple','金毛一路追到坡下。苹果红有了，再去山坡找一抹白。'],
        ['garden',353,543,'花园门口','石墙边露出一点白，竖着两只长耳朵。木门上刻的是谁？',['deer','chick','hare'],'hare','木刻野兔的身旁，留着一处小小的空白。正好印上一只爪子。']
      ],
      method:['我照着苹果皮和花瓣，找了两块碎布。','你比谁都熟悉这双小爪子。在旧布上描个轮廓，我就能剪出来。','在花园门口，我找到一枚沾着红泥的爪印。你们俩果然从那儿走过。'],
      reply:'最后一面旗比别的都低。我扯了扯绳子，金毛刚好能用鼻子碰到它。'}
  ];
  const methods=['bring','memory','walk','friend'];
  const woods=['#d9a153','#a96a40','#8e5550'];
  const lights=['#ffcb77','#91ebff','#ffafb6'];
  const pennants=[['#df7455','#f5d272','#a4bf74'],['#709bbb','#f7e8ca','#e88c72'],['#b596c6','#9dcabb','#fed4a4']];
  const dishes=['scrambled','pie','creamy'];
  const stars=s=>window.Stargaze?.count(s)||0;
  const stage=s=>!s.lake?.opened?0:s.lake.nights.some(Boolean)?6:1+s.lake.work.length;
  const evening=s=>F.inHours(s,'lake');
  const active=s=>!!s.lake?.host&&(s.lake.host===s.day||s.minute<300&&s.lake.host===s.day-1);
  const party=s=>s.place==='lake'&&active(s)&&evening(s);
  const color=(s,i)=>s.lake?.work?.[i]?.choice||0;
  const timber=s=>woods[color(s,0)],light=s=>lights[color(s,2)],flags=s=>pennants[color(s,3)],dish=s=>dishes[color(s,1)];
  const title=s=>jobs[stage(s)-1]?.title||(party(s)?'星光晚会':stage(s)===6?'四季的末班船':stage(s)===5?'长桌边的空位':'老船屋的钥匙');
  const date=(s,i)=>i<4?s.lake.work[i]?.day||0:s.lake.nights[i-4];
  const unread=s=>s.lake?.work?s.lake.work.length+s.lake.nights.filter(Boolean).length-s.lake.read.length:0;
  const validChoice=n=>[0,1,2].includes(n);
  const limit=100000000;
  function restore(raw,day=limit){
    const a={opened:0,work:[],trail:0,host:0,nights:[0,0,0,0],read:[]};
    if(raw===undefined)return a;
    const check=ok=>{if(!ok)throw Error('老船屋的记录不完整。')};
    const valid=d=>Number.isSafeInteger(d)&&d>=0&&d<=day;
    check(Number.isSafeInteger(day)&&day>0&&day<=limit&&raw&&typeof raw==='object'&&!Array.isArray(raw));
    check(valid(raw.opened)&&valid(raw.host)&&validChoice(raw.trail));
    a.opened=raw.opened;a.host=raw.host;a.trail=raw.trail;
    check(Array.isArray(raw.work)&&raw.work.length<=jobs.length);
    check(!a.trail||a.opened&&raw.work.length<jobs.length);
    let last=a.opened;
    for(const w of raw.work){
      check(w&&last&&valid(w.day)&&w.day>=last&&methods.includes(w.method)&&validChoice(w.choice));
      last=w.day;a.work.push({day:w.day,method:w.method,choice:w.choice});
    }
    check(Array.isArray(raw.nights)&&raw.nights.length===4);
    for(const [i,d] of raw.nights.entries()){
      check(valid(d)&&(!d||a.work.length===jobs.length&&d>=last&&F.historicSeason(d,i)));
      a.nights[i]=d;
    }
    check(!a.host||a.nights.some((d,i)=>d&&d<=a.host&&F.historicSeason(a.host,i)));
    check(Array.isArray(raw.read)&&raw.read.length<=8);
    for(const i of raw.read){
      check(Number.isInteger(i)&&i>=0&&i<8&&date({lake:a},i)&&!a.read.includes(i));
      a.read.push(i);
    }
    return a;
  }
  // 读档时不依赖邻居此刻的日程。活动中的晚会与花园茶会、家庭晚餐和桥灯会互斥。
  function consistent(s){
    const a=s.lake;
    return (!a.opened||s.visited.includes('lake'))&&
      (!active(s)||party(s)&&!s.guest&&!R.festival(s)&&s.garden.host!==s.day);
  }
  function open(s){
    if(s.place!=='lake'||stage(s))return false;
    s.lake.opened=s.day;
    F.record(s,'lakeDoor',s.dog+'从门垫下拱出一把铜钥匙。星镜湖的船屋又开门了。');
    return true;
  }
  function trace(s,i,j,id){
    if(!Number.isInteger(i)||!Number.isInteger(j)||stage(s)!==i+1||s.lake.trail!==j)return false;
    const point=jobs[i]?.steps[j];
    if(!point)return false;
    const [place,x,y,,,,answer]=point;
    if(s.place!==place||Math.hypot(s.x-x,s.y-y)>60||id!==answer)return false;
    s.lake.trail++;return true;
  }
  function ready(s,i,method){
    if(!Number.isInteger(i)||!jobs[i]||i!==stage(s)-1)return false;
    const task=jobs[i];
    if(method==='walk')return s.lake.trail===task.steps.length;
    if(method==='memory')return task.known(s)||s.bonds[task.who]>=2;
    return method==='bring'&&Object.entries(task.bring).every(([k,n])=>F.available(s,k)>=n);
  }
  function finish(s,i,method,choice){
    if(s.place!=='lake'||!validChoice(choice)||!ready(s,i,method))return false;
    const task=jobs[i];
    if(method==='bring')for(const [k,n] of Object.entries(task.bring))F.take(s,k,n);
    // 记下当时帮上忙的那段交情。后来解锁了别的经历，重读回信也应是原来的内容。
    if(method==='memory'&&!task.known(s))method='friend';
    s.lake.work.push({day:s.day,method,choice});s.lake.trail=0;
    s.bonds[task.who]=Math.min(limit,s.bonds[task.who]+2);
    H.enjoy(s,'lake-'+task.who,4);
    F.note(s,'和'+F.friend(s,task.who)+['修好湖边的木栏。','把长桌搬到了湖边。','点亮湖边的矮灯。','一起把彩旗挂在船屋前。'][i]);
    return true;
  }
  function change(s,i,choice){
    if(s.place!=='lake'||!Number.isInteger(i)||!s.lake.work[i]||!validChoice(choice))return false;
    s.lake.work[i].choice=choice;return true;
  }
  function blocker(s){
    if(s.guest)return 'dinner';
    if(R.festival(s))return 'bridge';
    if(window.Garden?.party(s))return 'garden';
    if(R.visitor(s))return 'visitor';
    if(R.together(s))return 'angler';
    if(!evening(s))return 'daylight';
    return '';
  }
  function gather(s){
    if(s.place!=='lake'||stage(s)<5||party(s)||blocker(s))return false;
    const a=s.lake,i=F.season(s.day);
    a.host=s.day;
    if(!a.nights[i]){
      a.nights[i]=s.day;
      const n=a.nights.filter(Boolean).length;
      if(n===1)F.record(s,'starParty','第一次星光晚会。长桌边的空位，原来是留给我的。');
      else if(n===4)F.record(s,'lakeYear','凑齐了春夏秋冬四张船票。背面的线连起来，正是回家的路。');
      else F.note(s,'湖边的长桌又坐满了人。收好一张'+['夏','秋','冬','春'][i]+'天的船票。');
    }
    H.enjoy(s,'starParty',9);return true;
  }
  function end(s){
    if(!party(s))return false;
    s.lake.host=0;return true;
  }
  function read(s,i){
    return !!(Number.isInteger(i)&&i>=0&&i<8&&date(s,i)&&F.addOnce(s.lake.read,i));
  }
  function speak(s,id){
    if(!party(s)||!F.friends.includes(id))return '';
    return ({
      vera:['这次我只带了五个盘子。有人要添面包，得自己动手掰啦。','苹果皮削成一整条，挂在灯下就是条卷卷的秋风。','捧住杯子，等手暖起来再喝。给你留的那一杯还没放糖。','第一杯茶里掉进一片花瓣，我把它捞出来夹进了菜单。'],
      otto:['扶手上多了个小牙印。倒不像是你家金毛的，兴许是松鼠？','空椅子有点摇晃，我拿一枚圆圆的木片垫好了。试试看。','木栏上结了一层霜。有人用手指写了几个字，我假装没看到。','今年第一只燕子挑了船屋的梁。开门的时候，咱们轻一点。'],
      angler:['飞虫绕着灯转一圈，鱼在水里也转一圈。就差有人给它们数拍子了。','今晚我没带竿。鱼也得有个放假的时候。','那两只旧靴子装满了松果。随手捡的，够在炉边烤一夜。','听，青蛙开口了。等第二只也开口，春天就算坐稳当了。'],
      neighbor:[s.dog+'把脚挨在我鞋尖上。现在我一步也不能走啦。','我把船票夹在书里，过了两页，书里落出一粒草籽。','你看，大家说出口的话都变成一小团白雾了。','咱们数数旗子吧。最矮的那一面，是'+s.dog+'的。']
    })[id][F.season(s.day)];
  }
  window.Lake={jobs,methods,woods,lights,pennants,dishes,stars,restore,consistent,stage,title,evening,party,timber,light,flags,dish,
    date,unread,open,trace,ready,finish,change,blocker,gather,end,read,speak};
})();

;
// 风车牧场。圈舍合并后，原住动物和领养的小伙伴一起生活。原住鸡群保留逐日积蛋。
(() => {
  'use strict';
  const F=window.Farm,limit=100000000;
  // 幼崽单独加餐会早一天长大。鸡猪的公共食槽仍按天结算，绝不从留菜取粮。
  const animals={
    hen:{name:'母鸡',house:'鸡舍',baby:'小鸡',price:8,days:2,food:'maize',product:'egg',period:1,
      materials:{},gift:{coins:16,egg:2},names:['小米','豆花','糯米','栗子','绒球','芝麻'],
      costs:[{},{coins:32,wood:3,egg:4,brick:3},{coins:105,wood:8,brick:12,stone:6,wool:2}]},
    pig:{name:'小猪',house:'猪窝',baby:'小猪仔',price:19,days:4,food:'carrot',product:'mushroom',period:2,
      materials:{},gift:{coins:33,truffle:1},names:['圆圆','栗泥','布丁','小满','核桃','麦芽'],
      costs:[{coins:25,wood:3,carrot:2},{coins:75,wood:6,brick:6,stone:5},{coins:150,wood:10,brick:14,stone:12,beam:4}]},
    sheep:{name:'绵羊',house:'羊圈',baby:'羊羔',price:29,days:5,food:'carrot',product:'wool',period:3,
      materials:{},gift:{coins:46,wool:4},names:['棉花','云团','蒲公英','奶霜','白露','初雪'],
      costs:[{coins:41,wood:4,cabbage:2},{coins:92,wood:7,brick:8,wool:3},{coins:168,wood:11,stone:16,beam:7,wool:6}]},
    cow:{name:'奶牛',house:'牛棚',baby:'牛犊',price:43,days:6,food:'maize',product:'milk',period:1,
      materials:{},gift:{coins:68,milk:4},names:['黑豆','牧歌','奶糖','小溪','斑斑','铃兰'],
      costs:[{coins:58,wood:6,maize:3},{coins:116,wood:8,stone:9,beam:5},{coins:225,wood:14,brick:16,stone:14,beam:12,wool:6}]},
    // 鸭蛋单独装篮。羊驼绒与绵羊毛都可以送去织布。
    duck:{name:'白鸭',house:'鸭舍',baby:'小鸭',price:16,days:3,food:'maize',product:'duckEgg',period:2,
      materials:{},gift:{coins:27,duckEgg:2},names:['水花','船长','咸蛋','泡泡','白帆','青团'],
      costs:[{coins:22,wood:3,maize:1},{coins:65,wood:6,brick:6,stone:3},{coins:132,wood:9,brick:10,stone:9,beam:4}]},
    alpaca:{name:'羊驼',house:'羊驼舍',baby:'小羊驼',price:55,days:6,food:'carrot',product:'wool',period:3,
      materials:{},gift:{coins:88,wool:5},names:['卷云','苏打','绵绵','团子','白糖','毛线'],
      costs:[{coins:72,wood:6,brick:5,cabbage:2},{coins:128,wood:9,wool:4,stone:9,brick:8},{coins:238,wood:14,wool:8,beam:10,stone:18}]}
  };
  const ids=Object.keys(animals);
  // 扩建最后两档不改变原有三级的开拓册与王城条件。
  for(const [i,k] of ids.entries()){
    animals[k].costs.push(
      {coins:270+28*i,wood:18+i,brick:20+i,stone:17+i,beam:13+i,wool:7},
      {coins:510+50*i,wood:26+i*2,brick:32+i,stone:27+i,beam:20+i,wool:10});
    animals[k].names.push(...['杏子','山风','棉铃','青禾'].map(n=>n+'·'+animals[k].name));
  }
  const acceptsGrain=k=>['hen','pig','duck'].includes(k);
  const plans={
    hall:{name:'主楼',cost:{coins:460,wood:24,brick:42,stone:46,beam:28,wool:12},reward:{coins:19},
      about:'窗台够宽，能坐下一人一狗。镇上借用大厅开会，留下一小袋租金。'},
    tower:{name:'瞭望塔',cost:{coins:195,wood:12,brick:18,stone:30,beam:8},reward:{stone:2},
      about:'从塔顶能看见老采石场的路。运石车每天顺路捎来些石料。'},
    windmill:{name:'风车磨坊',cost:{coins:115,wood:9,brick:11,maize:5},reward:{flour:2,brick:1},
      about:'磨坊和砖窑共用这座小山坡。新磨的面粉放在窗台，烧好的砖摆在门边。'},
    inn:{name:'旅人客栈',cost:{coins:225,wood:14,brick:18,beam:12,wool:9,milk:5},reward:{coins:12,honey:1},
      about:'赶路的人在这里歇脚。房费压在茶壶底下，养蜂人还留了一罐蜂蜜。'},
    glass:{name:'花房',cost:{coins:145,wood:10,stone:12,beam:10,daisies:4},reward:{strawberry:2,mint:1},
      about:'玻璃顶下藏着一小片夏天。冬天也能摘到草莓和薄荷。'},
    chapel:{name:'钟楼',cost:{coins:340,wood:15,brick:30,stone:26,beam:18,wool:8},reward:{wood:2,beam:1},
      about:'大钟的绳子垂到小朋友也够得着的高度。木匠每次来上弦都带些好木头。'}
  };
  const buildings=Object.keys(plans),flags={dawn:'晨曦红',sky:'湖水蓝',wheat:'麦穗金'};
  const resources=['brick','stone','wool','beam'];
  const labels={...Object.fromEntries(F.ids.map(k=>[k,F.data[k].name])),
    coins:'金币',brick:'红砖',stone:'石料',wool:'羊毛',beam:'房梁'};
  const zero=list=>Object.fromEntries(list.map(k=>[k,0]));
  const valid=(n,cap=limit)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const here=s=>s.place==='ranch';
  function create(){
    return {residentNames:['阿黄','小花','团团','米糕','圆子','小栗'],pens:zero(ids),animals:[],serial:0,firstHen:false,stock:zero(resources),name:'晚风堡',flag:'dawn',
      slots:buildings.map(()=>''),claimed:zero(buildings),host:0};
  }
  const castle=s=>s.ranch.slots;
  const level=(s,k)=>ids.includes(k)?s.ranch.pens[k]:0;
  const capacity=(s,k)=>level(s,k)*2;
  const herd=(s,k)=>s.ranch.animals.filter(a=>a.kind===k);
  // 常住动物沿用旧档的成长日和食槽记录，负编号不占迁入前已解锁的栏位。
  function residents(s,k){
    const n=k==='hen'?s.hens+s.chicks.length:k==='pig'&&s.pig?1:0;
    return Array.from({length:n},(_,i)=>{
      const j=k==='hen'?i:5;
      return {id:-j-1,name:s.ranch.residentNames[j],kind:k,remaining:k==='hen'?s.chicks[i-s.hens]||0:Math.max(0,4-s.pig)};
    });
  }
  const family=(s,k)=>residents(s,k).concat(herd(s,k));
  const room=(s,k)=>capacity(s,k)+residents(s,k).length;
  const total=s=>s.hens+s.chicks.length+Number(!!s.pig)+s.ranch.animals.length;
  const penOpen=(s,k)=>level(s,k)>0||k==='hen'||k==='pig'&&s.sty;
  const hasPig=s=>!!s.pig||s.ranch.animals.some(a=>a.kind==='pig');
  const find=(s,id)=>id<0?residents(s,id===-6?'pig':'hen').find(a=>a.id===id):s.ranch.animals.find(a=>a.id===id);
  const complete=s=>castle(s).every(Boolean);
  const party=s=>here(s)&&s.ranch.host===s.day;
  const grown=(s,a)=>a.id<0?!a.remaining:s.day-a.born+a.bonus>=animals[a.kind].days;
  const due=a=>a.last?a.last+animals[a.kind].period:a.born+animals[a.kind].days-a.bonus;
  const until=(s,a)=>a.id<0?a.remaining:Math.max(0,due(a)-s.day);
  const available=(s,a)=>a.id<0||until(s,a)?0:Math.min(3,1+Math.floor((s.day-due(a))/animals[a.kind].period));
  const count=(s,k)=>herd(s,k).reduce((n,a)=>n+available(s,a),0);
  const eggCount=s=>s.eggs+count(s,'hen');
  const pigCount=s=>Number(!!s.pig&&!s.dug)+s.granary.found+count(s,'pig');
  function picked(s,a){
    if(!a.first&&!a.last){
      a.first=s.day;
      const label=animals[a.kind].product;
      F.note(s,'第一次从「'+a.name+'」这里收到了'+labels[label]+'。');
      if(label==='duckEgg')F.record(s,'firstDuckEgg','掌心躺着一枚青壳鸭蛋，摸起来还有一点暖。');
    }
    a.last=s.day;
  }
  function validate(raw,day){
    const r=create(),check=ok=>{if(!ok)throw Error('风车牧场的记录不完整。')};
    const clean=name=>typeof name==='string'&&!!name&&F.cleanName(name,'')===name;
    check(day>0&&valid(day)&&raw&&valid(raw.serial)&&clean(raw.name)&&valid(raw.host,day)&&
      typeof raw.flag==='string'&&Object.hasOwn(flags,raw.flag)&&raw.stock&&raw.pens&&raw.claimed);
    if(raw.residentNames!==undefined){
      check(Array.isArray(raw.residentNames)&&raw.residentNames.length===6&&raw.residentNames.every(clean));
      r.residentNames=raw.residentNames.slice();
    }
    check(Array.isArray(raw.slots)&&raw.slots.length===buildings.length);
    for(const [i,id] of raw.slots.entries()){
      check(id===''||buildings.includes(id)&&!r.slots.includes(id));
      r.slots[i]=id;
    }
    check(r.slots.every(Boolean)||!raw.host&&raw.flag==='dawn');
    for(const [keys,field,cap] of [[ids,'pens',5],[resources,'stock',limit],[buildings,'claimed',day]]){
      for(const k of keys){
        const n=raw[field][k];
        check(valid(n,cap)&&!(field==='claimed'&&n&&!r.slots.includes(k)));
        r[field][k]=n;
      }
    }
    check(Array.isArray(raw.animals)&&raw.animals.length<=ids.length*10);
    for(const a of raw.animals){
      check(a&&ids.includes(a.kind)&&clean(a.name)&&a.id>0&&valid(a.id,raw.serial)&&
        !r.animals.some(v=>v.id===a.id)&&r.animals.filter(v=>v.kind===a.kind).length<2*r.pens[a.kind]);
      const {id,kind,name,born,bonus,fed,last}=a,days=animals[kind].days;
      check(valid(born,day)&&born>0&&valid(bonus,days)&&valid(fed,day)&&valid(last,day));
      check(!bonus?!fed:fed>=born+bonus-1&&fed<=born+days-bonus);
      check(!last||last>=born+days-bonus);
      const first=a.first===undefined?0:a.first;
      check(valid(first,last)&&(!first||first>=born+days-bonus));
      r.animals.push({id,kind,name,born,bonus,fed,last,first});
    }
    check(typeof raw.firstHen==='boolean'&&(raw.firstHen?r.pens.hen&&raw.serial:!r.animals.some(a=>a.kind==='hen')));
    return Object.assign(r,{serial:raw.serial,firstHen:raw.firstHen,name:raw.name,flag:raw.flag,host:raw.host});
  }

  function amount(s,k){
    if(k==='coins')return s.coins;
    if(resources.includes(k))return s.ranch.stock[k]+(k==='wool'?s.pasture.wool:0);
    return F.ids.includes(k)?F.available(s,k):0;
  }
  const afford=(s,cost)=>!!cost&&Object.entries(cost).every(([k,n])=>valid(n)&&amount(s,k)>=n);
  // 先用牧场的羊毛，差额才从草甸取。两处羊毛各自腾出仓位。
  function spendResource(s,k,n){
    if(!resources.includes(k)||!valid(n)||n>amount(s,k))return false;
    const part=Math.min(s.ranch.stock[k],n);
    if(part){s.ranch.stock[k]-=part;window.Warehouse?.consume(s,k,part)}
    if(n>part){s.pasture.wool-=n-part;window.Warehouse?.consume(s,'fleece',n-part)}
    return true;
  }
  // 先整笔核对，可用量包含周转区，不动保管区和预留食材。
  function pay(s,cost){
    if(!here(s)||!afford(s,cost))return false;
    for(const [k,n] of Object.entries(cost)){
      if(k==='coins')s.coins-=n;
      else if(resources.includes(k))spendResource(s,k,n);
      else F.take(s,k,n);
    }
    return true;
  }
  function receive(s,pack,store=false){
    const box=k=>k==='coins'?s:resources.includes(k)?s.ranch.stock:s.bag;
    if(Object.entries(pack).some(([k,n])=>!valid(box(k)[k]+n)))return false;
    // 城堡的租金不占仓位，给动物找新家收到的回礼仍按原来的方式交接。
    const {coins,...items}=pack;
    const stock=store&&window.Warehouse&&Object.keys(items).length;
    if(stock&&!window.Warehouse.room(s,items))return false;
    for(const [k,n] of Object.entries(pack))box(k)[k]+=n;
    if(stock)window.Warehouse.received(s,items);
    return {...pack};
  }
  const upgradeCost=(s,k)=>ids.includes(k)?animals[k].costs[level(s,k)]||null:null;
  function upgrade(s,k){
    const bill=upgradeCost(s,k);
    const local=bill?.wood&&s.ledger?.local?.wood>=bill.wood;
    if(!pay(s,bill))return false;
    const n=++s.ranch.pens[k],home=animals[k].house;
    if(k==='pig')s.sty=true;
    window.Ledger?.expansion(s,k,n,bill,local);
    F.note(s,(n===1?'搭好了':'扩建了')+home+'，能住下 '+room(s,k)+' 只了。');
    return true;
  }
  const adoptPrice=(s,k)=>k==='hen'&&!s.ranch.firstHen?0:ids.includes(k)?animals[k].price:null;
  function adopt(s,k,name=''){
    const r=s.ranch;
    if(!ids.includes(k)||r.serial>=limit||herd(s,k).length>=capacity(s,k)||!pay(s,{coins:adoptPrice(s,k)}))return false;
    const names=animals[k].names,used=herd(s,k).map(a=>a.name);
    const initial=names.find(v=>!used.includes(v))||names[0];
    const a={id:++r.serial,kind:k,name:F.cleanName(name,initial),born:s.day,bonus:0,fed:0,last:0,first:0};
    if(k==='hen')r.firstHen=true;
    r.animals.push(a);F.note(s,'带'+animals[k].baby+'「'+a.name+'」回了牧场。');
    return a;
  }
  function rename(s,id,value){
    const a=find(s,id),next=F.cleanName(value,'');
    if(!here(s)||!a||!next)return false;
    if(id<0)s.ranch.residentNames[-id-1]=next;
    else a.name=next;
    return true;
  }
  function feed(s,id,food){
    const a=find(s,id);
    if(!here(s)||!a||id<0||grown(s,a)||a.fed===s.day)return false;
    if(food==='grain'){
      if(!acceptsGrain(a.kind)||!s.granary.stock)return false;
      s.granary.stock--;window.Warehouse?.consume(s,'grain',1);
    }else if(food!==undefined||!pay(s,{[animals[a.kind].food]:1}))return false;
    a.fed=s.day;a.bonus++;
    if(grown(s,a))F.note(s,'今天摸摸「'+a.name+'」的头，已经不用弯那么低了。');
    window.Hearth?.enjoy(s,'ranchSnack',2);
    return true;
  }
  function harvest(s,list){
    if(!here(s)||!list.length)return false;
    const pack={},pickedUp=[];
    for(const a of list){
      const k=animals[a.kind].product,n=(pack[k]||0)+available(s,a);
      // 每只动物攒下的几轮一起收。放不下的留到下次，首次收获和下轮日期都不变。
      if(list.length>1&&window.Warehouse&&!window.Warehouse.room(s,{...pack,[k]:n}))continue;
      pack[k]=n;pickedUp.push(a);
    }
    if(!pickedUp.length||!receive(s,pack,true))return false;
    for(const a of pickedUp)picked(s,a);
    window.Ledger?.harvest(s,pack);
    return pack;
  }
  const collect=(s,id)=>harvest(s,s.ranch.animals.filter(a=>a.id===id&&!until(s,a)));
  const collectAll=(s,k)=>harvest(s,herd(s,k).filter(a=>!until(s,a)));
  function release(s,id){
    const a=find(s,id);
    if(!here(s)||!a||id<0||!grown(s,a))return false;
    const gift=receive(s,animals[a.kind].gift);
    if(!gift)return false;
    s.ranch.animals.splice(s.ranch.animals.indexOf(a),1);
    F.note(s,'送「'+a.name+'」去了河对岸的新家。新主人捎来一份回礼。');
    return gift;
  }

  function build(s,id,slot){
    if(!valid(slot,5)||castle(s)[slot]||castle(s).includes(id)||!buildings.includes(id)||!pay(s,plans[id].cost))return false;
    castle(s)[slot]=id;
    F.note(s,'在'+s.ranch.name+'建好了'+plans[id].name+'。'+(complete(s)?'站上城墙去，第一面旗已经升起来了。':''));
    return true;
  }
  function move(s,from,to){
    const a=castle(s);
    if(!here(s)||!valid(from,5)||!valid(to,5)||from===to||!a[from])return false;
    [a[from],a[to]]=[a[to],a[from]];return true;
  }
  function name(s,value){
    const next=F.cleanName(value,'');
    if(!here(s)||!next)return false;
    s.ranch.name=next;return true;
  }
  function flag(s,id){
    if(!here(s)||!complete(s)||typeof id!=='string'||!Object.hasOwn(flags,id))return false;
    s.ranch.flag=id;return true;
  }
  const ready=(s,id)=>buildings.includes(id)&&castle(s).includes(id)&&s.ranch.claimed[id]!==s.day;
  function gather(s,id){
    if(!here(s)||!ready(s,id))return false;
    const pack=receive(s,plans[id].reward,true);
    if(pack)s.ranch.claimed[id]=s.day;
    return pack;
  }
  function blocker(s){
    if(!complete(s))return '六座建筑落成后，就能请朋友们来赴宴。';
    if(s.guest)return '家里有朋友等着开饭。';
    if(s.festivalDay===s.day||window.Friends?.festival(s))return '朋友们正在溪桥看灯，清晨五点散场。';
    if(window.Garden?.party(s)||window.Lake?.party(s))return '朋友们已经在别处入席了。';
    if(window.Friends?.together(s))return '上午约了老乔钓鱼，过了中午再来吧。';
    if(window.Friends?.visitor(s))return '院门口有朋友带着回礼等你。';
    return '';
  }
  const canFeast=s=>here(s)&&!party(s)&&!blocker(s);
  function feast(s,on=true){
    if(on?!canFeast(s):!party(s))return false;
    s.ranch.host=on?s.day:0;
    if(on){
      F.record(s,'castleParty','第一次在'+s.ranch.name+'开宴，'+s.dog+'从桌子底下钻过去，挨个儿跟大家打招呼。');
      window.Hearth?.enjoy(s,'ranchFeast',8);
    }
    return true;
  }
  window.Ranch={create,validate,animals,ids,plans,buildings,flags,resources,labels,castle,level,capacity,herd,find,
    residents,family,room,total,penOpen,hasPig,available,eggCount,pigCount,picked,count,
    complete,party,grown,until,amount,afford,spendResource,upgradeCost,upgrade,adoptPrice,adopt,rename,acceptsGrain,feed,collect,collectAll,
    release,build,move,name,flag,ready,gather,blocker,canFeast,feast};
})();

;
// 云上梯田。计时只看播种时刻和谷里的钟，跨季、离线或睡到清晨都不会把一天当成一季。
(() => {
  'use strict';
  const F=window.Farm,limit=100000000;
  const crops={
    sunflower:{name:'向日葵',days:1,rarity:'常见',price:4,sale:6,trade:{brick:1},
      text:'早上从窗边望过去，坡上一排小脸都朝着太阳。'},
    pumpkin:{name:'蜜糖南瓜',days:2,rarity:'常见',price:10,sale:13,trade:{stone:2},
      text:'有一只圆滚滚的南瓜长到篱笆外面，摘的时候，得从另一边接住它。'},
    lavender:{name:'薰衣草',days:3,rarity:'少见',price:18,sale:21,trade:{wool:1},
      text:'在枕套里缝上一个小布袋。到了冬天，还能闻见山坡上的风。'},
    grape:{name:'紫葡萄',days:5,rarity:'少见',price:38,sale:40,trade:{beam:4},
      text:'葡萄架下有一小片阴凉，正好够一只金毛伸个懒腰。'},
    rose:{name:'月白玫瑰',days:8,rarity:'珍稀',price:72,sale:72,trade:{brick:5,stone:5,wool:2},
      text:'月光照到花瓣上，连走夜路的人都停下脚步，凑近闻了闻。'},
    lotus:{name:'金莲花',days:12,rarity:'珍稀',price:130,sale:120,trade:{brick:8,stone:8,wool:3,beam:5},
      text:'守过整整一季，山尖上开了第一朵金莲花。花心里还兜着一颗露珠。'}
  };
  const ids=Object.keys(crops);
  // 地块依山路次第开放。经验只看收过几茬，卖掉果实、拿去换建材都不影响开荒。
  const fields=[
    {name:'朝阳坡',cost:0,wood:0,harvests:0,kinds:0},
    {name:'橡树坳',cost:35,wood:2,harvests:1,kinds:1},
    {name:'紫雾台',cost:85,wood:5,harvests:4,kinds:2},
    {name:'燕归岭',cost:165,wood:9,harvests:8,kinds:3},
    {name:'月光坪',cost:310,wood:14,harvests:15,kinds:4},
    {name:'云顶',cost:520,wood:20,harvests:24,kinds:5}
  ];
  const wild=['wood','meadow','brook','garden'];
  const zero=()=>Object.fromEntries(ids.map(id=>[id,0]));
  const valid=(n,cap=limit)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const here=s=>s.place==='terrace';
  const stamp=(d,m)=>(d-1)*1440+m;
  const opened=(s,i)=>valid(i,5)&&i<s.terrace.open;
  const plantAt=(s,i,j)=>opened(s,i)&&valid(j,1)?s.terrace.rows[i][j]:null;
  const elapsed=(s,p)=>Math.round((stamp(s.day,s.minute)-stamp(p.day,p.minute))*1000000)/1000000;
  const left=(s,p)=>Math.max(0,1440*crops[p.id].days-elapsed(s,p));
  const progress=(s,p)=>Math.min(1,Math.max(0,elapsed(s,p)/(1440*crops[p.id].days)));
  function stage(s,p){
    if(!p)return 0;
    const t=progress(s,p);
    return t>=1?3:t>=.6?2:t>=.18?1:0;
  }
  const harvests=s=>ids.reduce((n,id)=>n+s.terrace.picked[id],0);
  const kinds=s=>ids.filter(id=>s.terrace.picked[id]).length;
  const ripe=s=>s.terrace.rows.flat().filter(p=>p&&stage(s,p)===3).length;
  const available=(s,id)=>ids.includes(id)&&ids.indexOf(id)<s.terrace.open;
  function create(){
    return {open:1,seeds:{...zero(),sunflower:2},stock:zero(),picked:zero(),first:zero(),found:0,
      rows:fields.map(()=>[null,null])};
  }
  function validate(raw,day,minute=1440){
    const a=create(),check=v=>{if(!v)throw Error('云上梯田的记录不完整。')};
    check(valid(day)&&day>0&&Number.isFinite(minute)&&minute>=0&&minute<=1440&&raw&&valid(raw.open,6)&&
      raw.open>0&&valid(raw.found,day)&&raw.seeds&&raw.stock&&raw.picked&&raw.first);
    a.open=raw.open;a.found=raw.found;
    for(const id of ids){
      for(const k of ['seeds','stock','picked','first']){
        const n=raw[k][id];check(valid(n,k==='first'?day:limit));a[k][id]=n;
      }
      check(a.stock[id]<=3*a.picked[id]&&!!a.first[id]===!!a.picked[id]);
      if(a.first[id])check(a.first[id]>crops[id].days);
    }
    const requirement=fields[a.open-1];
    check(harvests({terrace:a})>=requirement.harvests&&kinds({terrace:a})>=requirement.kinds);
    check(Array.isArray(raw.rows)&&raw.rows.length===fields.length);
    for(const [i,row] of raw.rows.entries()){
      check(Array.isArray(row)&&row.length===2);
      for(const [j,p] of row.entries()){
        if(p===null)continue;
        check(i<a.open&&p&&ids.includes(p.id)&&valid(p.day,day)&&p.day>0&&
          Number.isFinite(p.minute)&&p.minute>=0&&p.minute<1440&&
          stamp(p.day,p.minute)<=stamp(day,minute)&&typeof p.watered==='boolean');
        a.rows[i][j]={id:p.id,day:p.day,minute:p.minute,watered:p.watered};
      }
    }
    return a;
  }
  // 只在抵达旧景点时尝试。每三天有一次必得，稀有种子也能靠开地获得，不受随机数限制。
  function discover(s){
    const a=s.terrace,i=wild.indexOf(s.place);
    if(!a||i<0||a.found===s.day||s.day%3&&F.chance(s.day,310+i)>.47)return '';
    const n=F.chance(s.day,319+i),id=ids[[.31,.55,.74,.88,.96,1].findIndex(p=>n<p)];
    if(!valid(a.seeds[id]+1))return '';
    a.found=s.day;a.seeds[id]++;
    return id;
  }
  function canOpen(s,i){
    if(i!==s.terrace.open||!valid(i,5))return false;
    const f=fields[i];
    return harvests(s)>=f.harvests&&kinds(s)>=f.kinds&&s.coins>=f.cost&&F.available(s,'wood')>=f.wood;
  }
  function unlock(s,i){
    if(!here(s)||!canOpen(s,i)||!valid(s.terrace.seeds[ids[i]]+1))return false;
    const f=fields[i];
    F.take(s,'wood',f.wood);s.coins-=f.cost;s.terrace.open++;s.terrace.seeds[ids[i]]++;
    F.note(s,'修好了通往'+f.name+'的石阶，口袋里多了一包'+crops[ids[i]].name+'种子。');
    return true;
  }
  function buy(s,id){
    if(!here(s)||!available(s,id)||s.coins<crops[id].price||!valid(s.terrace.seeds[id]+1))return false;
    s.terrace.seeds[id]++;s.coins-=crops[id].price;return true;
  }
  function sow(s,i,j,id){
    if(!here(s)||!opened(s,i)||!valid(j,1)||plantAt(s,i,j)||!ids.includes(id)||!s.terrace.seeds[id])return false;
    s.terrace.seeds[id]--;
    s.terrace.rows[i][j]={id,day:s.day,minute:s.minute,watered:s.weather==='rain'};
    return true;
  }
  function water(s,i,j){
    const p=plantAt(s,i,j);
    if(!here(s)||!p||p.watered||!left(s,p))return false;
    p.watered=true;return true;
  }
  function harvest(s,i,j){
    const p=plantAt(s,i,j),a=s.terrace;
    if(!here(s)||!p||left(s,p))return false;
    const id=p.id,n=p.watered?3:2;
    if(!valid(a.stock[id]+n)||!valid(a.seeds[id]+1)||!valid(a.picked[id]+1)||window.Warehouse&&!Warehouse.room(s,{[id]:n}))return false;
    a.stock[id]+=n;a.picked[id]++;a.seeds[id]++;a.rows[i][j]=null;
    window.Warehouse?.received(s,{[id]:n});
    if(!a.first[id]){
      a.first[id]=s.day;
      F.note(s,'收下第一茬'+crops[id].name+'。'+crops[id].text);
      window.Hearth?.enjoy(s,'first-'+id,3);
    }
    return {id,n};
  }
  // 货郎只收山上的作物。收成和种子分开保管，镇上卖整篓时不会误卖。
  const quote=(s,id)=>ids.includes(id)?Math.round(crops[id].sale*(.86+.28*F.chance(s.day,412+ids.indexOf(id))))+(F.isFair(s)?2:0):0;
  function sell(s,id,n=1){
    if(!here(s)||!ids.includes(id)||!n||!valid(n,s.terrace.stock[id]))return 0;
    return F.settleSale(s,quote(s,id)*n,{[id]:n},()=>{
      window.Warehouse?.consume(s,id,n);s.terrace.stock[id]-=n;
    });
  }
  function trade(s,id){
    if(!here(s)||!ids.includes(id)||!s.terrace.stock[id]||!s.ranch?.stock)return false;
    const pay=crops[id].trade,box=s.ranch.stock;
    if(Object.entries(pay).some(([k,n])=>!valid(box[k]+n)))return false;
    for(const [k,n] of Object.entries(pay))box[k]+=n;
    window.Warehouse?.consume(s,id,1);s.terrace.stock[id]--;
    return true;
  }
  window.Terrace={crops,ids,fields,create,validate,opened,plantAt,progress,stage,left,ripe,harvests,kinds,
    discover,canOpen,unlock,available,buy,sow,water,harvest,quote,sell,trade};
})();

;
// 金穗麦坡。清过草的地可以慢慢等，留种袋和送去磨坊的麦粒分开算。
(() => {
  'use strict';
  const F=window.Farm,limit=100000000;
  const rows=[
    {name:'晨光垄',hours:0,cuts:0,wood:0,cost:0},
    {name:'燕尾垄',hours:6,cuts:1,wood:1,cost:20},
    {name:'白石垄',hours:12,cuts:2,wood:3,cost:45},
    {name:'风铃垄',hours:18,cuts:4,wood:4,cost:95},
    {name:'斜阳垄',hours:24,cuts:7,wood:6,cost:175},
    {name:'长风垄',hours:36,cuts:11,wood:8,cost:280}
  ];
  const types={
    early:{name:'早熟麦',days:2,yield:5},
    late:{name:'长穗麦',days:5,yield:13}
  };
  const valid=(n,cap=limit)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const here=s=>s.place==='wheat';
  const time=s=>(s.day-1)*1440+s.minute;
  // 分多次推进同一段时间时，浮点尾差不能让成熟时间多跳一分钟。
  const span=(to,from)=>Math.round((to-from)*1000000)/1000000;
  const open=s=>s.wheat.plots.filter(q=>q.tilled!==null).length;
  const cuts=s=>s.wheat.plots.reduce((n,q)=>n+q.cuts,0);
  const golden=s=>rows.filter((v,i)=>stage(s,i)===3).length;
  const quote=s=>4+Math.floor(F.chance(s.day,705)*3)+(F.isFair(s)?2:0);
  function create(){
    return {plots:rows.map(()=>({start:null,tilled:null,plant:null,cuts:0})),seed:0,grain:0,brought:0};
  }
  function validate(raw,s){
    const a=create(),now=time(s),check=v=>{if(!v)throw Error('金穗麦坡的记录不完整。')};
    const stamp=(n,after=0)=>Number.isFinite(n)&&n>=0&&span(n,after)>=0&&n<=now;
    check(Array.isArray(raw?.plots)&&raw.plots.length===rows.length&&valid(raw.seed,rows.length)&&
      valid(raw.brought)&&valid(raw.grain,raw.brought));
    for(const [i,q] of raw.plots.entries()){
      check(q&&valid(q.cuts));
      const row=rows[i],prev=i?a.plots[i-1].tilled:0;
      if(q.start!==null)check(prev!==null&&stamp(q.start,prev));
      if(q.tilled!==null)check(q.start!==null&&stamp(q.tilled,q.start+row.hours*60));
      else check(q.plant===null&&!q.cuts);
      if(q.cuts)check(span(now,q.tilled)>=q.cuts*2880);
      const plot=a.plots[i];
      Object.assign(plot,{start:q.start,tilled:q.tilled,cuts:q.cuts});
      if(q.plant!==null){
        check(q.plant&&stamp(q.plant.at,q.tilled+q.cuts*2880));
        const {id,at,weed,tie}=q.plant;
        check(typeof id==='string'&&Object.hasOwn(types,id)&&typeof weed==='boolean'&&typeof tie==='boolean');
        check(!tie||span(now,at)>=types[id].days*720);
        plot.plant={id,at,weed,tie};
      }
    }
    const state={wheat:a},n=cuts(state);
    check(raw.brought>=n*5&&raw.brought<=n*15);
    check(raw.seed===open(state)-a.plots.filter(q=>q.plant).length);
    for(const [i,q] of a.plots.entries())if(q.start!==null)check(n>=rows[i].cuts);
    return Object.assign(a,{seed:raw.seed,grain:raw.grain,brought:raw.brought});
  }
  function stage(s,i){
    if(!valid(i,5))return -2;
    const q=s.wheat.plots[i],p=q.plant;
    if(q.start===null)return -2;
    if(q.tilled===null)return -1;
    if(!p)return 0;
    const age=span(time(s),p.at),full=types[p.id].days*1440;
    return age>=full?3:age>=full/2?2:1;
  }
  function remaining(s,i){
    const q=s.wheat.plots[i],p=q.plant;
    if(stage(s,i)===-1)return Math.max(0,rows[i].hours*60-span(time(s),q.start));
    return p?Math.max(0,types[p.id].days*1440-span(time(s),p.at)):0;
  }
  const canClear=(s,i)=>valid(i,5)&&i===open(s)&&stage(s,i)===-2&&cuts(s)>=rows[i].cuts;
  function clear(s,i){
    if(!here(s)||!canClear(s,i))return false;
    s.wheat.plots[i].start=time(s);return true;
  }
  const canTill=(s,i)=>stage(s,i)===-1&&!remaining(s,i)&&F.available(s,'wood')>=rows[i].wood&&s.coins>=rows[i].cost;
  function till(s,i){
    if(!here(s)||!canTill(s,i))return false;
    const row=rows[i];
    s.coins-=row.cost;
    if(row.wood)F.take(s,'wood',row.wood);
    s.wheat.plots[i].tilled=time(s);s.wheat.seed++;
    F.note(s,'翻好'+row.name+'。'+(i?'新垄和老垄之间，留了一条能走过人的小路。':'第一把麦种放在掌心，沉甸甸的。'));
    return true;
  }
  function sow(s,i,id){
    if(!here(s)||stage(s,i)!==0||!s.wheat.seed||typeof id!=='string'||!Object.hasOwn(types,id))return false;
    s.wheat.seed--;
    s.wheat.plots[i].plant={id,at:time(s),weed:false,tie:false};
    return true;
  }
  // 两次照料都可跳过。拔草和扶穗各多收一份，任意天气都有保底收成。
  function tend(s,i){
    const phase=stage(s,i);
    if(!here(s)||![1,2].includes(phase))return false;
    const p=s.wheat.plots[i].plant,key=phase===1?'weed':'tie';
    if(p[key])return false;
    p[key]=true;return true;
  }
  const yieldCount=p=>types[p.id].yield+Number(p.weed)+Number(p.tie);
  function reap(s,i){
    if(!here(s)||stage(s,i)!==3)return 0;
    const a=s.wheat,q=a.plots[i],n=yieldCount(q.plant);
    if(!valid(a.brought+n)||window.Warehouse&&!Warehouse.room(s,{wheat:n}))return 0;
    a.grain+=n;a.brought+=n;a.seed++;q.plant=null;q.cuts++;
    window.Warehouse?.received(s,{wheat:n});
    F.record(s,'firstWheat','割下第一捆金黄的麦子，'+s.dog+'的耳朵上挂着一根麦芒。');
    window.Hearth?.enjoy(s,'goldenWheat',3);
    return n;
  }
  function sell(s,n=1){
    if(!here(s)||!n||!valid(n,s.wheat.grain))return 0;
    return F.settleSale(s,quote(s)*n,{wheat:n},()=>{
      window.Warehouse?.consume(s,'wheat',n);s.wheat.grain-=n;
    });
  }
  window.Wheat={rows,types,create,validate,open,cuts,golden,quote,stage,remaining,canClear,clear,
    canTill,till,sow,tend,yieldCount,reap,sell};
})();

;
// 工坊街。开工时扣料，完工后自己领，不交付的货一直等在台面上。
(() => {
  'use strict';
  const F=window.Farm,R=window.Ranch,T=window.Terrace,limit=100000000;
  const plans={
    dairy:{name:'乳酪坊',cost:{coins:55,wood:4,brick:4},text:'把鲜奶装进白瓷盆，等乳酪慢慢凝成一整块。'},
    loom:{name:'织布坊',cost:{coins:85,wood:7,stone:4,wool:2},text:'剪下的羊毛纺成线，织块好布，或缝个带花香的小口袋。'},
    bakery:{name:'面包坊',cost:{coins:98,wood:8,brick:10,flour:3},text:'和面、醒发，炉子腾出来时还可以熬一锅果酱。'},
    patisserie:{name:'花冠蛋糕坊',cost:{coins:145,wood:8,brick:9,flour:3},text:'临街开一扇粉色小窗。巧的是，刚好够路过的孩子踮起脚看蛋糕。'},
    pavilion:{name:'圆顶凉亭',cost:{coins:135,wood:9,brick:8,cloth:3},text:'木匠在栏杆边留出一排窄凳，手边正好能放下茶杯。',
      rest:'坐在长凳上听风。每逢一阵风过，屋顶便落下三两片松针。'},
    fountain:{name:'许愿喷泉',cost:{coins:220,stone:18,beam:6,shell:3},text:'小镇的老水管通到了这里，几枚珍珠贝嵌在池沿上。',
      rest:'伸手去接落下来的水。闭上眼睛，想一件明天起床就能做的小事。'},
    pergola:{name:'花廊',cost:{coins:286,wood:12,beam:10,rose:2,cloth:4},text:'在木架边栽一排月白玫瑰。等月亮出来，花廊就亮了。',
      rest:'走到花廊尽头，回头一看，一串湿漉漉的爪印也跟了过来。'}
  };
  const buildings=Object.keys(plans),stations=['windmill','dairy','loom','bakery','patisserie'];
  const goods={
    cheese:{name:'奶酪',sale:11},cloth:{name:'花呢布',sale:19},bun:{name:'奶香面包',sale:10},
    jam:{name:'葡萄果酱',sale:24},sachet:{name:'香囊',sale:23},
    shortcake:{name:'草莓奶油蛋糕',sale:59},honeycake:{name:'蜂蜜芝士蛋糕',sale:55},
    spicecake:{name:'南瓜香料蛋糕',sale:64},mousse:{name:'葡萄慕斯',sale:115},royalcake:{name:'双层花冠蛋糕',sale:310}
  };
  const products=Object.keys(goods);
  const labels={...R.labels,fluff:'雪绒毛',speckle:'鹌鹑蛋',plume:'孔雀翎',seaGlass:'海玻璃',seaPearl:'月光珠',iceBloom:'冰晶花',
    grain:'混合饲料',wheat:'麦粒',
    ...Object.fromEntries(T.ids.map(k=>[k,T.crops[k].name])),...Object.fromEntries(products.map(k=>[k,goods[k].name]))};
  // 磨坊时间按风车计算。开工时用的手磨即使中途建好风车，原批次也保留原来的时刻。
  const recipes={
    grain:{site:'windmill',minutes:30,cost:{maize:1,carrot:1},out:{grain:3}},
    wheatFlour:{site:'windmill',minutes:30,cost:{wheat:2},out:{flour:4}},
    wheatFeed:{site:'windmill',minutes:35,cost:{wheat:1,maize:1},out:{grain:4}},
    pumpkinFeed:{site:'windmill',minutes:45,cost:{pumpkin:1},out:{grain:5}},
    flour:{site:'windmill',minutes:40,cost:{maize:2},out:{flour:3}},
    cheese:{site:'dairy',minutes:240,cost:{milk:3},out:{cheese:2}},
    honeyCheese:{site:'dairy',minutes:300,cost:{milk:4,honey:1},out:{cheese:4}},
    cloth:{site:'loom',minutes:300,cost:{wool:2},out:{cloth:2}},
    sachet:{site:'loom',minutes:120,cost:{cloth:1,lavender:1},out:{sachet:3}},
    roseBag:{site:'loom',minutes:150,cost:{cloth:1,rose:1},out:{sachet:5}},
    bun:{site:'bakery',minutes:120,cost:{flour:1,milk:1,egg:1},out:{bun:2}},
    cheeseBun:{site:'bakery',minutes:180,cost:{flour:2,cheese:1,egg:1},out:{bun:4}},
    shortcake:{site:'patisserie',minutes:120,cost:{flour:1,egg:2,milk:2,strawberry:2},out:{shortcake:1}},
    honeycake:{site:'patisserie',minutes:160,cost:{flour:1,egg:1,cheese:2,honey:2},out:{honeycake:1}},
    spicecake:{site:'patisserie',minutes:180,cost:{flour:2,egg:1,milk:1,pumpkin:2,honey:1},out:{spicecake:1}},
    mousse:{site:'patisserie',minutes:240,cost:{milk:2,cheese:2,grape:1,jam:1},out:{mousse:1}},
    royalcake:{site:'patisserie',minutes:420,cost:{shortcake:1,honeycake:1,rose:2,honey:3},out:{royalcake:1}},
    jam:{site:'bakery',minutes:150,cost:{grape:1,berry:2},out:{jam:3}}
  };
  // 四个人各有四张常年的订单。随时送，哪怕隔了几季，也不会过期。
  const orders={
    eggs:{who:'vera',title:'清早的松饼',text:'早市刚开，第一炉想多做几块，留给赶车的人。',cost:{egg:3},reward:{coins:18,flour:1}},
    scones:{who:'vera',title:'野餐篮',text:'草坡上约了人喝茶，面包和果酱想装在同一个篮里。',cost:{bun:3,jam:1},reward:{coins:65,brick:4}},
    platter:{who:'vera',title:'拼一盘秋天',text:'奶酪切成小方块，一颗紫葡萄配一块，味道正好。',cost:{cheese:2,grape:1},reward:{coins:73,wool:2}},
    supper:{who:'vera',title:'一桌长席',text:'晚餐桌加长了两张，能再送些南瓜和面包来吗？',cost:{pumpkin:2,cheese:3,bun:5},reward:{coins:126,stone:7}},
    boards:{who:'otto',title:'给鸟做扇门',text:'林子里捡来的旧木板就成。来年春天，檐下也能住上邻居。',cost:{wood:3},reward:{coins:15,brick:2}},
    curtains:{who:'otto',title:'挡风的门帘',text:'锯木屑老往屋里飞。一幅厚门帘准能挡住。',cost:{cloth:2},reward:{coins:46,beam:3}},
    roof:{who:'otto',title:'修屋顶',text:'明早带徒弟爬上屋顶。给他留一块刚出炉的面包。',cost:{brick:5,bun:2},reward:{coins:52,beam:4}},
    loomSeat:{who:'otto',title:'给织工的软凳',text:'用一小撮香草填进坐垫，坐久了也舒服。',cost:{cloth:3,sachet:2,wood:3},reward:{coins:137,stone:8}},
    flowers:{who:'neighbor',title:'窗台小花束',text:'我把空奶瓶洗干净啦，就差几枝雏菊。',cost:{daisies:2},reward:{coins:10,milk:1}},
    pillow:{who:'neighbor',title:'枕边的草香',text:'把香囊藏在枕边。睡到半夜翻个身，像躺在田埂上。',cost:{sachet:1},reward:{coins:29,wool:1}},
    ribbon:{who:'neighbor',title:'花车的缎带',text:'绕着花车缝一圈布，四个车轮各别上一朵向日葵。',cost:{sunflower:4,cloth:2},reward:{coins:80,brick:6}},
    lantern:{who:'neighbor',title:'迎冬的灯',text:'想把这盏花灯留在窗台，让最晚回家的人看见。',cost:{lotus:1,rose:1,sachet:2},reward:{coins:266,beam:9}},
    henFeed:{who:'angler',title:'替我喂鸡',text:'明天要去上游。给家里的鸡群备好口粮，我就能放心出门。',cost:{grain:3},reward:{coins:16,wood:2}},
    basket:{who:'angler',title:'船上的午饭',text:'今天有点风，甩竿时得腾出一只手。面包就很好。',cost:{bun:2,apple:1},reward:{coins:31,stone:3}},
    dock:{who:'angler',title:'一罐果酱',text:'钓台边的孩子都在等，猜猜谁会先把果酱抹到鼻子上？',cost:{jam:2},reward:{coins:57,wood:5}},
    winter:{who:'angler',title:'雪夜守船人',text:'夜里得看船。备好厚布，再带点耐放的干粮。',cost:{cloth:2,bun:4,cheese:2},reward:{coins:117,wool:3}}
  };
  const orderIds=Object.keys(orders);
  const badges=[
    [1,'第一张回执','第一份订单送到，邻居在回执上画了朵小花。'],
    [6,'熟手','每座工坊都多出一个排队位置。'],
    [16,'好手艺','新开的每一批都能少用一成时间。'],
    [32,'街坊的老朋友','每座工坊再多一个排队位置。'],
    [64,'山谷工匠','新开的每一批都能少用两成时间。']
  ];
  // 谷里的时钟有小数分钟。只舍入到千分之一分钟，不能把整批生产推迟到下个整分。
  const round=n=>Math.round(n*1000)/1000;
  const stamp=s=>round((s.day-1)*1440+s.minute);
  const time=n=>Number.isFinite(n)&&n>=0&&n<=limit*1440&&round(n)===n;
  const zero=keys=>Object.fromEntries(keys.map(k=>[k,0]));
  const valid=(n,cap=limit)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const here=s=>s.place==='ranch';
  function create(){
    return {opened:zero(buildings),stock:zero(products),jobs:Object.fromEntries(stations.map(k=>[k,[]])),
      delivered:zero(orderIds),last:zero(orderIds),rest:zero(buildings.filter(id=>plans[id].rest))};
  }
  const built=(s,id)=>id==='windmill'?R.castle(s).includes(id):buildings.includes(id)&&!!s.workshop.opened[id];
  const total=s=>orderIds.reduce((n,k)=>n+s.workshop.delivered[k],0);
  const grade=s=>badges.filter(([n])=>total(s)>=n).length;
  const ready=(s,id)=>stations.includes(id)?s.workshop.jobs[id].filter(j=>j.end<=stamp(s)).length:
    id===undefined?stations.reduce((n,k)=>n+ready(s,k),0):0;
  const pending=(s,id)=>stations.includes(id)?s.workshop.jobs[id].length:
    id===undefined?stations.reduce((n,k)=>n+pending(s,k),0):0;
  const baseCapacity=(s,id)=>stations.includes(id)&&(id==='windmill'||built(s,id))?
    (built(s,id)?4:1)+Number(total(s)>=6)+Number(total(s)>=32):0;
  const tier=(s,id)=>window.Tiers?.level(s,id)??(built(s,id)?1:0);
  const capacity=(s,id)=>baseCapacity(s,id)+(stations.includes(id)?Math.max(0,tier(s,id)-1):0);
  // 修缮只作用于新排的批次，旧订单的工期与工价不回写。印章优惠和建筑升级分别生效。
  const duration=(recipe,hand,stars,level)=>Math.ceil(recipes[recipe].minutes*(hand?3:1)*
    (stars>=5?8:stars>=3?9:10)*(10-Math.max(0,level-1))/100);
  const minutes=(s,key)=>duration(key,recipes[key].site==='windmill'&&!built(s,'windmill'),grade(s),tier(s,recipes[key].site));
  function validate(raw,s){
    const a=create(),check=ok=>{if(!ok)throw Error('工坊街的记录不完整。')};
    check(raw&&raw.jobs);
    for(const key of ['opened','stock','delivered','last','rest']){
      check(raw[key]&&typeof raw[key]==='object'&&!Array.isArray(raw[key]));
      for(const k of Object.keys(a[key])){
        const v=raw[key][k];
        check(valid(v,key==='stock'?limit:s.day));
        a[key][k]=v;
      }
    }
    for(const k of orderIds)check(a.delivered[k]<=a.last[k]&&!!a.last[k]===!!a.delivered[k]);
    for(const id of Object.keys(a.rest))check(!a.rest[id]||a.opened[id]&&a.rest[id]>=a.opened[id]);
    const copy={...s,workshop:a};
    for(const id of stations){
      const list=raw.jobs[id],wind=id==='windmill';
      // 先按批次中写下的等级检查，再由修缮册与实际建筑交叉核对。
      check(Array.isArray(list)&&list.length<=baseCapacity(copy,id)+(window.Tiers?3:0));
      let prev=0,prevGrade=0,previousHand=true,prevTier=0;
      for(const j of list){
        const level=j?.tier===undefined?(j?.hand?0:1):j.tier;
        check(j&&typeof j.key==='string'&&Object.hasOwn(recipes,j.key)&&recipes[j.key].site===id&&
          typeof j.hand==='boolean'&&(!j.hand||wind&&previousHand)&&(j.hand||built(copy,id))&&
          valid(level,window.Tiers?4:1)&&level>=prevTier&&(!level===j.hand)&&
          valid(j.grade,grade(copy))&&j.grade>=prevGrade&&time(j.start)&&time(j.end)&&
          j.start>=prev&&(j.start===prev||j.start<=stamp(s))&&round(j.end-j.start)===duration(j.key,j.hand,j.grade,level));
        check(wind||j.start>=(a.opened[id]-1)*1440);
        a.jobs[id].push({key:j.key,start:j.start,end:j.end,hand:j.hand,grade:j.grade,tier:level});
        prev=j.end;prevGrade=j.grade;previousHand=j.hand;prevTier=level;
      }
      check(list.length<=baseCapacity(copy,id)+Math.max(0,prevTier-1));
    }
    return a;
  }
  const amount=(s,k)=>k==='grain'?s.granary.stock:k==='wheat'?s.wheat?.grain||0:products.includes(k)?s.workshop.stock[k]:
    T.ids.includes(k)?s.terrace.stock[k]:R.amount(s,k);
  const afford=(s,cost)=>Object.entries(cost).every(([k,n])=>amount(s,k)>=n);
  const pay=(s,cost)=>here(s)&&spend(s,cost);
  function spend(s,cost){
    if(!cost||!Object.entries(cost).every(([k,n])=>Object.hasOwn(labels,k)&&valid(n)&&n>0)||!afford(s,cost))return false;
    for(const [k,n] of Object.entries(cost)){
      if(k==='coins')s.coins-=n;
      else if(R.resources.includes(k))R.spendResource(s,k,n);
      else if(F.ids.includes(k))F.take(s,k,n);
      else{
        if(k==='grain')s.granary.stock-=n;
        else if(k==='wheat')s.wheat.grain-=n;
        else if(products.includes(k))s.workshop.stock[k]-=n;
        else if(T.ids.includes(k))s.terrace.stock[k]-=n;
        window.Warehouse?.consume(s,k,n);
      }
    }
    return true;
  }
  function dest(s,k){
    if(k==='grain')return [s.granary,'stock'];
    return [k==='coins'?s:R.resources.includes(k)?s.ranch.stock:products.includes(k)?s.workshop.stock:s.bag,k];
  }
  const fits=(s,pack)=>Object.entries(pack).every(([k,n])=>{const [box,key]=dest(s,k);return valid(box[key]+n)});
  function add(s,pack){
    for(const [k,n] of Object.entries(pack)){const [box,key]=dest(s,k);box[key]+=n}
  }
  function build(s,id){
    if(!buildings.includes(id)||built(s,id)||!pay(s,plans[id].cost))return false;
    s.workshop.opened[id]=s.day;
    F.note(s,'工坊街添了'+plans[id].name+'。'+plans[id].text);
    return true;
  }
  function rest(s,id){
    if(!here(s)||!buildings.includes(id)||!built(s,id)||!plans[id].rest||s.workshop.rest[id]===s.day)return false;
    s.workshop.rest[id]=s.day;
    F.note(s,plans[id].rest);window.Hearth?.enjoy(s,'visit-'+id,4);
    return true;
  }
  function start(s,key){
    if(!Object.hasOwn(recipes,key)||typeof key!=='string')return false;
    const recipe=recipes[key],id=recipe.site,list=s.workshop.jobs[id];
    if(list.length>=capacity(s,id))return false;
    const start=Math.max(stamp(s),list.at(-1)?.end||0),end=round(start+minutes(s,key));
    if(!time(end)||!pay(s,recipe.cost))return false;
    list.push({key,start,end,hand:!built(s,id),grade:grade(s),tier:tier(s,id)});
    return true;
  }
  function take(s,id){
    if(!here(s)||!stations.includes(id))return false;
    const list=s.workshop.jobs[id];
    let n=0,pack={};
    // 按开工顺序领完整批次。下一批放不下，留在台面上，不改工期也不重复扣料。
    for(const j of list.slice(0,ready(s,id))){
      const next={...pack};
      for(const [k,v] of Object.entries(recipes[j.key].out))next[k]=(next[k]||0)+v;
      if(window.Warehouse&&!window.Warehouse.room(s,next))break;
      pack=next;n++;
    }
    if(!n||!fits(s,pack))return false;
    add(s,pack);window.Warehouse?.received(s,pack);
    list.splice(0,n);window.Ledger?.harvest(s,pack);return pack;
  }
  function sell(s,id,n=1){
    if(!here(s)||!products.includes(id)||!n||!valid(n,s.workshop.stock[id]))return 0;
    return F.settleSale(s,n*goods[id].sale,{[id]:n},()=>{
      s.workshop.stock[id]-=n;window.Warehouse?.consume(s,id,n);
    });
  }
  const possible=(s,key)=>orderIds.includes(key)&&s.workshop.last[key]!==s.day&&
    afford(s,orders[key].cost)&&fits(s,orders[key].reward);
  function deliver(s,key){
    if(!here(s)||!possible(s,key))return false;
    const o=orders[key],w=s.workshop;
    if(!pay(s,o.cost))return false;
    add(s,o.reward);w.last[key]=s.day;w.delivered[key]++;
    s.bonds[o.who]=Math.min(limit,s.bonds[o.who]+1);
    const badge=badges.find(b=>b[0]===total(s));
    if(badge)F.note(s,'工坊街 · '+badge[1]+'。'+badge[2]);
    else F.note(s,'把「'+o.title+'」送到'+F.friend(s,o.who)+'手里。');
    window.Hearth?.enjoy(s,'order-'+o.who,2);return true;
  }
  window.Workshop={plans,buildings,stations,goods,products,labels,recipes,orders,orderIds,badges,stamp,create,validate,
    built,total,grade,ready,pending,capacity,minutes,amount,afford,pay,spend,build,rest,start,take,sell,possible,deliver};
})();

;
// 码头上的旧星图。星的位置取自谷里的日常，随时可以翻回别的季节。
(() => {
  'use strict';
  const F=window.Farm;
  const seasons=['夏','秋','冬','春'];
  // 每一幅按一笔画的顺序点星。虚线、补笔和回环都交给画面，不用重复点同一颗星。
  const charts=[
    {id:'boat',name:'纸船',points:[[4,28],[26,51],[74,51],[96,28],[68,28],[50,3],[32,28]],joins:[[6,0],[6,4]],
      ink:'M50 3L50 28M26 51L50 28L74 51M7 54Q20 57 31 54M65 55Q82 58 94 54',
      story:s=>'纸船靠岸了。'+s.dog+'只顾凑过去闻，鼻尖把它又推远了一点。'},
    {id:'fish',name:'银鳞',points:[[6,27],[30,9],[58,14],[92,45],[92,8],[58,39],[29,46]],joins:[[6,0]],
      ink:'M31 10Q45 27 29 45M33 9L48 1L57 14M37 44L53 52L54 41M41 25Q48 21 56 24L45 32M17 23a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0',
      story:()=>'老乔说，夏天的鱼也看星星。难怪那一晚，谁的浮漂都没动。'},
    {id:'kite',name:'长尾风筝',points:[[7,17],[37,2],[54,26],[20,47],[44,52],[69,39],[92,46]],joins:[[3,0],[3,1],[0,2]],
      ink:'M40 51L38 45L49 54L52 48L39 54M70 39L64 33L77 44L77 35L66 44',
      story:()=>'风筝挂在树梢上，谁也够不着。入秋第一阵大风，把它还了回来。'},
    {id:'home',name:'窗灯',points:[[12,26],[48,2],[84,26],[84,53],[15,53]],joins:[[4,0],[0,2]],
      ink:'M51 53V33H67V53M24 33H39V46H24Z M24 40H39M31 33V46M63 12V4H74V19M43 17a5 5 0 1 0 10 0a5 5 0 1 0-10 0M48 12V22',
      story:s=>'隔着一湖水，还是一眼就认出了家。那盏灯下有个窝，刚好够'+s.dog+'翻身。'},
    {id:'fox',name:'雪狐',points:[[10,2],[36,16],[64,16],[90,2],[82,36],[50,55],[18,36]],joins:[[6,0]],
      ink:'M17 8L23 29L30 17M83 8L77 29L70 17M18 36Q39 31 50 53Q61 31 82 36M28 29L35 32M65 32L72 29M44 48H56L50 54Z',
      story:()=>'雪地里两行小脚印，绕了好大一圈，停在我们堆的雪人跟前。'},
    {id:'bell',name:'铜铃',points:[[13,43],[26,27],[32,9],[50,2],[68,9],[74,27],[87,43],[50,54]],joins:[[7,0],[6,0]],
      ink:'M25 31Q50 26 75 31M39 44Q50 62 61 44M16 16L10 11M15 24H4M84 16L90 11M85 24H96',
      story:()=>'草甸落满了雪。还没看见牛群，就听见铃铛一声一声地近了。'},
    {id:'bird',name:'归燕',points:[[4,22],[27,17],[68,2],[55,22],[96,16],[74,29],[86,49],[52,35],[25,54],[31,31]],joins:[[9,0]],
      ink:'M27 17Q39 24 55 22M31 31Q40 26 52 35M22 21a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
      story:()=>'去年的泥窝空了一个冬天。今天屋檐下，又多了两截新草茎。'},
    {id:'sprout',name:'发芽',points:[[8,12],[35,17],[50,36],[67,10],[92,3],[80,26],[50,54],[20,34]],joins:[[5,2],[2,6],[7,2],[7,0]],
      ink:'M8 12Q29 29 50 36Q75 23 92 3M22 54Q50 46 78 54',
      story:s=>s.dog+'的爪印里冒出两片小叶子。明天来浇水，记得带个小木牌。'}
  ];
  const chartById=id=>charts.find(q=>q.id===id);
  function restore(raw){
    const marks={};
    if(raw!==undefined&&(!raw?.marks||typeof raw.marks!=='object'||Array.isArray(raw.marks)||
      raw.page!==''&&!chartById(raw.page)))throw Error('没有找到这页星图。');
    for(const {id,points} of charts){
      const n=raw===undefined?0:raw.marks[id];
      if(!Number.isInteger(n)||n<0||n>points.length)throw Error('这页星图不完整。');
      marks[id]=n;
    }
    return {marks,page:raw?.page||''};
  }
  const progress=(s,id)=>chartById(id)?s.stars?.marks[id]||0:0;
  const count=s=>charts.filter(q=>progress(s,q.id)===q.points.length).length;
  function trace(s,id,i){
    const q=chartById(id);
    if(!q||i!==progress(s,id)||i>=q.points.length)return false;
    s.stars.page=id;
    s.stars.marks[id]++;
    if(i===q.points.length-1)F.note(s,'在星镜湖连起「'+q.name+'」。'+q.story(s));
    return true;
  }
  function firstPage(s){
    const q=chartById(s.stars.page);
    if(q&&progress(s,q.id)<q.points.length)return charts.indexOf(q);
    const start=F.season(s.day)*2;
    for(let i=0;i<charts.length;i++){
      const k=(start+i)%charts.length,next=charts[k];
      if(progress(s,next.id)<next.points.length)return k;
    }
    return q?charts.indexOf(q):start;
  }

  // 固定种子，旋转屏幕后山脊和窗灯仍在原处。静态画面单独缓存。
  function random(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  const pi=Math.PI,tau=pi*2;
  const {sin,cos,min,max,abs}=Math;
  const clamp=x=>min(1,max(0,x));
  const mix=(a,b,v)=>a+(b-a)*v;
  const palette=[
    ['#0a153a','#164078','#367da0','#b397a5','#ffd489','#432852','#75fbd7'],
    ['#19163f','#4c4279','#a76b8a','#ffae82','#ffe19e','#703655','#ffba83'],
    ['#0a193b','#174970','#4779a1','#a5bade','#fde2ce','#343676','#7cffbf'],
    ['#131744','#433e81','#927fbb','#f4a6af','#ffe6bb','#522866','#fcabd0']
  ];
  function fade(c,y,h,stops){
    const g=c.createLinearGradient(0,y,0,h);
    stops.forEach(([i,color])=>g.addColorStop(i,color));
    return g;
  }
  function line(c,pts,color,width=1){
    c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function poly(c,pts,color){
    c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function dot(c,x,y,r,color,ry=r){
    c.beginPath();c.ellipse(x,y,r,ry,0,0,tau);c.fillStyle=color;c.fill();
  }
  function halo(c,x,y,r,color,sy=1){
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.save();c.translate(x,y);c.scale(1,sy);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  function flare(c,x,y,r,color){
    poly(c,[[x,y-r],[x+r*.15,y-r*.17],[x+r*.76,y],[x+r*.15,y+r*.17],
      [x,y+r],[x-r*.15,y+r*.17],[x-r*.76,y],[x-r*.15,y-r*.17]],color);
  }
  // 多层平滑噪声为银河留出暗尘、云气与细微的纸纹。
  function nebula(c,w,h,r,season){
    const cloud=document.createElement('canvas'),ctx=cloud.getContext('2d');
    const cw=cloud.width=min(800,Math.ceil(w)),ch=cloud.height=min(600,Math.ceil(h));
    const noise=Array.from({length:65536},r),a=ctx.createImageData(cw,ch);
    const at=(x,y)=>noise[(x&255)+(y&255)*256];
    function n(x,y){
      const i=Math.floor(x),j=Math.floor(y);
      x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
      return mix(mix(at(i,j),at(i+1,j),x),mix(at(i,j+1),at(i+1,j+1),x),y);
    }
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
      const u=x/cw,v=y/ch,i=4*(x+y*cw),X=u*7,Y=v*6;
      let d=0;
      for(let k=1;k<=32;k*=2)d+=(n(X*k,Y*k)-.5)/k**.77;
      const axis=Math.abs(u-.12-.52*v+d*.15),dust=clamp(1-axis*3.6);
      const f=clamp(dust*(.33+d*1.2)+d*.21),mist=clamp((v-.48)*2)*clamp(d+.3);
      a.data[i]=165+d*108;a.data[i+1]=season===2?230:168-d*112;a.data[i+2]=249;
      a.data[i+3]=max(0,135*f*dust+mist*75+(r()-.5)*17);
    }
    ctx.putImageData(a,0,0);
    c.save();c.globalCompositeOperation='screen';c.drawImage(cloud,0,0,w,h);c.restore();
    cloud.width=cloud.height=1;
  }
  function nightSky(c,w,h,u,r,season,lights){
    const p=palette[season];
    c.fillStyle=fade(c,0,h,[[0,p[0]],[.52,p[1]],[.76,p[2]],[.93,p[3]],[1,p[4]]]);c.fillRect(0,0,w,h);
    halo(c,w*.62,h,w*.48,'#ffac7d8f',h/w*.62);
    nebula(c,w,h,r,season);
    if(season===2){
      for(let i=0;i<w;i+=1.5){
        const x=i/w,y=h*(.55+.12*sin(x*6)+.045*sin(x*12+2));
        c.fillStyle=fade(c,y-h*(.25+r()*.12),y+12,[[0,'#a7e4ff00'],[.79,'#4bffd533'],[.94,'#baffd839'],[1,'#7bffff00']]);
        c.fillRect(i,0,1.7,y+12);
      }
    }
    // 一条由大量暗星组成的薄纱，亮星再单独处理闪烁。
    for(let i=0;i<min(12500,w*h*.018+1800);i++){
      const v=r(),x=w*(i%3?r():(.12+.52*v+(r()+r()+r()-1.5)*.17));
      c.globalAlpha=(.05+r()**4*.68)*(1-.7*v);
      c.fillStyle=i%4?'#f3fcff':'#ffddab';c.fillRect(x,v*h,.3+r()*u,.3+r()*u);
    }
    c.globalAlpha=1;
    for(let i=0;i<w*h*.00019+41;i++){
      const x=w*r(),y=h*r()*.82,d=(.55+r()**3*1.25)*u;
      const color=i%4?'#f0fcff':'#ffe1ac';
      if(d>1.2*u)halo(c,x,y,d*5,color+'55');
      dot(c,x,y,d*.77,color);
      if(i%4===0)flare(c,x,y,d*3,color+'cf');
      if(i%2)lights.push([x,y,d,r()*7]);
    }
    const x=w*.823,y=h*(w<h*1.3?.213:.32),size=min(32*u,w*.046);
    halo(c,x,y,size*5,'#b2edff35');halo(c,x,y,size*2.5,'#fff2c04d');
    c.save();c.translate(x,y);c.rotate(2.49);
    c.beginPath();c.arc(0,0,size,-pi*.5,pi*.5);
    const edge=Math.atan2(1,.55);
    c.arc(-size*.55,0,size*Math.hypot(1,.55),edge,-edge,true);
    c.fillStyle='#ffefc0';c.fill();c.restore();
    for(let i=0;i<90;i++){
      const x=r()*w,y=h*(.71+r()*.22),a=r()*w*.13;
      dot(c,x,y,a,'#ffd8d014',.8+r()*h*.005);
    }
  }
  function pine(c,x,y,h,r,color,snow=false){
    const side=d=>{
      const shape=[[x,y-h]];
      for(let i=1;i<=8;i++){
        const a=i*h/8;
        shape.push([x+d*a*(.11+.09*r()),y-h+a*.94],[x+d*a*.077,y-h+a*.88]);
      }
      return shape;
    };
    const left=side(-1),right=side(1);
    poly(c,[...left,...right.slice().reverse()],color);
    c.fillStyle=color;c.fillRect(x-h*.018,y-.28*h,h*.036,h*.35);
    if(snow)for(let i=1;i<left.length;i+=2){
      for(const a of [left,right])line(c,[a[i-1],a[i]],'#addbf16b',h*.014);
    }
  }
  function hills(c,w,h,u,r,season,cabins){
    const winter=season===2;
    const tones=[['#62547e','#36436e','#263962','#172f51','#102645'],
      ['#924e68','#653f69','#45335c','#30274f','#192343'],
      ['#7076a3','#4d6290','#2c4672','#183257','#0e284e'],
      ['#98658c','#615481','#49396d','#302e5d','#182347']][season];
    for(let j=0;j<5;j++){
      const shape=[],step=max(.9,w/1180);
      for(let i=-3;i<=w+step;i+=step){
        const x=i/w,t=abs(x-.59);
        const peak=(t*1.7)**.8*(.16-.022*j);
        const wave=.043*sin(14*x+2*j)+.024*sin(31*x-j)+.015*cos(59*x+j)+.008*sin(127*x)+.003*sin(246*x);
        const y=h*(.835+.036*j-peak-wave*(1-j*.19)-.008*r());
        shape.push([i,y]);
      }
      const fill=fade(c,.6*h,h,[[0,tones[j]],[1,tones[j+1]||'#0a1931']]);
      poly(c,[...shape,[w,h+2],[0,h+2]],fill);
      if(j<2)for(let i=1;i<shape.length-25;i+=Math.floor(1+r()*3)){
        const [x,y]=shape[i],a=shape[i+1];
        if(y>h*(winter?.82:.74)||a[1]<y)continue;
        const down=winter?.047:.033;
        poly(c,[shape[i-1],a,[x+h*.012,y+h*down*r()]],winter?'#d5eeff5a':'#ffd6b43e');
      }
      if(j>1)for(let i=1;i<shape.length;i+=Math.floor(1+r()*3)){
        const [x,y]=shape[i];
        pine(c,x,y+3,h*(.006+.009*(j-1)*r())+2,r,tones[j]);
      }
      if(j<4)halo(c,w*.58,h*(.85+j*.031),w*.45,'#ffcfa45d',h/w*.13);
    }
    // 对岸有几户亮着灯的人家。小屋的位置同时作为水中倒影的起点。
    for(let i=0;i<10;i++){
      const x=w*(.38+r()*.45),y=h-2-h*r()*.015,d=u*(.4+r()*.5);
      c.fillStyle='#142137';c.fillRect(x-9*d,y-10*d,18*d,11*d);
      poly(c,[[x-13*d,y-9*d],[x-4*d,y-18*d],[x+6*d,y-16*d],[x+14*d,y-9*d]],'#0b192e');
      halo(c,x,y-6*d,18*d,'#fca94d62');
      c.fillStyle='#ffd17b';c.fillRect(x-6*d,y-8*d,3*d,4*d);c.fillRect(x+d,y-8*d,4*d,4*d);
      cabins.push([x,d]);
    }
    for(const d of [-1,1]){
      const span=w*(d<0?.29:.17),end=d<0?span:w-span;
      for(let i=0;i<span;i+=2*u){
        const t=i/span;
        pine(c,end+d*i,h,h*(.02+(.06+r()*.14)*t),r,'#0b2138',winter);
      }
      dot(c,end+d*span,h-1,span*1.12,'#0a213b',h*.016);
    }
  }
  function lake(c,w,h,H,u,r,scale,season,cabins){
    const p=palette[season],depth=H-h;
    c.fillStyle=fade(c,h,H,[[0,p[3]],[.35,p[2]],[1,p[1]]]);c.fillRect(0,h,w,depth);
    c.globalAlpha=.83;
    for(let i=0;i<depth;i+=1){
      const t=i/depth,y=max(0,h-(i+r()*3)*(1.26+t*.42)),dx=(r()-.5)*(2+t*22);
      c.drawImage(c.canvas,0,y*scale,w*scale,scale,dx,h+i,w,1.2);
    }
    c.globalAlpha=1;
    c.fillStyle=fade(c,h,H,[[0,'#3b9aae13'],[.33,'#1e659d19'],[1,'#091a3dc4']]);c.fillRect(0,h,w,depth);
    line(c,[[0,h],[w,h]],'#1d384d',1.6*u);
    for(let i=0;i<w*2.6;i++){
      const x=r()*w,t=r(),y=h+t*depth;
      c.fillStyle=i%3?'#091c382e':'#91d5ef34';
      c.fillRect(x,y,(1+20*r()**2)*(1+t)*u,.4+r()*.76*u);
    }
    for(const [x,d] of cabins){
      for(let i=0;i<38;i++){
        const t=r();
        c.globalAlpha=.73*(1-t);
        c.fillStyle='#ffca78';c.fillRect(x+(r()-.5)*(1+t)*8*d,h+t*depth*.28,1+r()*7*d,u);
      }
    }
    c.globalAlpha=1;
  }
  // 前景木栈桥。靠水的一端坐着一人一犬，轮廓用远岸的暖光勾边。
  function dock(c,w,H,{x,y,d},r,season){
    c.save();c.translate(x,y);c.scale(d,d);
    for(const side of [-1,1])for(let i=0;i<3;i++){
      c.fillStyle='#0b1829';c.fillRect(side*(80+i*46)-6,5+42*i,12,42+i*12);
    }
    poly(c,[[-92,-3],[92,-3],[512,403],[-512,403]],'#091020');
    for(let i=0;i<16;i++){
      const top=i*7+i*i*1.5,bottom=top+5+i*3;
      poly(c,[[-89-top,top],[89+top,top],[91+bottom,bottom],[-91-bottom,bottom]],i%2?'#27334a':'#353852');
      for(let a=0;a<15;a++){
        const x=(r()-.5)*(151+top*1.9),y=mix(top,bottom,r());
        line(c,[[x,y],[x+8+r()*22,y]],a%2?'#d59c7252':'#11192b81',.5+r());
      }
    }
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const x=side*(80+i*46),y=4+i*42;
      c.fillStyle='#10182b';c.fillRect(x-7,y-41,14,45);
      dot(c,x,y-41,7,'#715450',2.5);
      for(let j=0;j<3;j++)line(c,[[x-7,y-33+j*3],[x+7,y-31+j*3]],'#604f50',2);
      if(i<2){
        c.strokeStyle='#1c1c2c';c.lineWidth=3;c.beginPath();c.moveTo(x,y-30);
        c.quadraticCurveTo(x+21*side,y+17,x+46*side,y+12);c.stroke();
      }
    }
    const path=(s,color,edge)=>{
      const a=new Path2D(s);c.fillStyle=color;c.fill(a);
      if(edge){c.strokeStyle=edge;c.lineWidth=1.3;c.stroke(a)}
    };
    dot(c,0,15,59,'#0a1225ba',7);
    path('M-34 14Q-33 -32 -18 -35Q1 -40 4 -16L16 9Q12 15 6 9L-2 -3L2 15Q-15 23 -34 14Z','#14203b','#9b715d');
    path('M-27 -21Q-34 -15 -39 -2L-46 10Q-42 14 -37 12L-27 1','#17213a','#bc835c');
    dot(c,-16,-44,15,'#271e35',17);
    path('M-34 -30Q-24 -62 -6 -55L0 -29Q-12 -21 -34 -30Z','#211c32');
    path('M-39 -49Q-32 -51 -29 -60Q-28 -66 -15 -66Q-3 -66 -2 -57L0 -51Q15 -49 6 -46Q-19 -42 -39 -49Z','#573733','#e4a56a');
    line(c,[[-30,-55],[-21,-53],[-4,-53]],'#b37643',3);
    path('M16 14Q10 0 21 -11L36 -11Q42 -6 41 6Q52 16 60 3Q64 1 62 9Q57 21 38 15Q24 20 16 14Z','#7d4936','#dc9753');
    dot(c,28,-16,12,'#aa7044',11);
    path('M20 -25Q11 -24 14 -7Q18 -4 22 -9M35 -25Q44 -23 43 -9Q38 -4 34 -10','#61392f');
    line(c,[[20,-8],[28,-6],[37,-8]],'#bf5a41',2);
    const x0=-60;
    halo(c,x0,6,39,'#ffa14d65',.57);
    c.strokeStyle='#e9ad68';c.lineWidth=1.2;c.beginPath();c.arc(x0,-16,5,pi,tau);c.stroke();
    c.fillStyle='#ffc36b';c.fillRect(x0-6,-13,12,17);
    c.fillStyle='#4c2e28';c.fillRect(x0-8,-16,16,4);c.fillRect(x0-8,3,16,4);
    halo(c,x0,-6,29,'#ff96259c');halo(c,x0,-6,12,'#fff27ec8');dot(c,x0,-6,2.5,'#fff9cb',6);
    for(const k of [-1,1]){
      const offset=k>0?(w-x)/d:-x/d;
      dot(c,offset,116,89,'#071732',39);
      for(let i=0;i<100;i++){
        const tx=offset-k*r()*(w/d*.15),ty=H*.151/d;
        const L=r()*97+46,a=r()*48-24;
        c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(tx+a*.42,ty-L*.8,tx+a,ty-L);
        c.quadraticCurveTo(tx+a*.5,ty-L*.73,tx+6,ty);
        c.fillStyle=i%3?'#081a30':'#102741';c.fill();
        if(i%4===0)dot(c,tx+a,ty-L,2.5,season===1?'#76404d':'#19314a',9);
      }
    }
    c.restore();
  }
  function background(canvas,w,H,scale,season){
    const c=canvas.getContext('2d',{alpha:false}),r=random(551+season),lights=[],cabins=[];
    const h=H*.689,u=max(.65,min(1.8,Math.sqrt(w*H/900000)));
    c.setTransform(scale,0,0,scale,0,0);
    const mobile=w/H<1.25;
    const pier={d:min(u,H/670,w/470),x:w*(mobile?.46:.32),y:mobile?max(H*.752,min(H*.815,H-146)):H*.849};
    nightSky(c,w,h,u,r,season,lights);hills(c,w,h,u,r,season,cabins);
    lake(c,w,h,H,u,r,scale,season,cabins);dock(c,w,H,pier,r,season);
    for(const d of [-1,1]){
      const x=d===1?w*.984:w*.015;
      for(let i=0;i<3;i++)pine(c,x-d*(i-1)*w*.046,h*1.12,h*(.58-i*.13),r,'#081a30',season===2);
      const bank=[[x+d*.04*w,h*1.08]];
      for(let i=0;i<=46;i++)bank.push([x-d*w*(i/400),h*(1.08+i*.0017-.018*r())]);
      poly(c,[...bank,[x-d*.023*w,H*.85],[x+d*.04*w,H*.93]],'#081a30');
    }
    return {lights,cabins,w,h,H,u,season,pier};
  }
  function skyMotion(c,b,t,burst){
    const {lights,cabins,w,h,H,u,season,pier}=b;
    for(const [x,y,d,phase] of lights){
      c.globalAlpha=(.52+.48*cos(t*1.4+phase))**2*.85;
      flare(c,x,y,d*4,'#fffde5');
    }
    // 水纹到栈桥边缘就停，不盖过人物和灯笼。
    c.save();
    const edge=pier.d*103,top=pier.y-70*pier.d;
    c.beginPath();c.rect(0,0,w,H);
    c.rect(pier.x-edge,top,edge*2,H-top);c.clip('evenodd');
    for(const [x,d] of cabins){
      c.globalAlpha=.7+.25*sin(x+t);dot(c,x,h-6*d,1.6*d,'#fffed0');
      for(let j=1;j<8;j++){
        const y=h+(H-h)*j*.024,f=x+y*.43+t*2;
        c.globalAlpha=(1-j/8)*(.6+.25*sin(f));dot(c,x+5*sin(f),y,d*(4+2*sin(f)),'#ffd08a',.7*u);
      }
    }
    for(let i=0;i<77;i++){
      const a=i*6.5+t*.47,x=w*(.07+(i*.353%1)*.86),y=h+(H-h)*(.05+i*.128%1*.44);
      c.globalAlpha=(.5+.5*sin(a*3))**2*.41;
      dot(c,x+8*sin(a),y,u*(6+4*cos(a)),'#bfeafd',u*.65);
    }
    c.restore();c.globalAlpha=1;
    if(season!==2)for(let i=1;i<16;i++){
      const a=i*7.3+t*.6,x=(i*.729%1<.5?0:w)+cos(i*5.1)*w*.15+sin(a)*12,y=H*(.79+.12*cos(i*2.6))+cos(a)*12;
      c.globalAlpha=(.5+.5*sin(a*2.1))**2;
      halo(c,x,y,11*u,'#ffd25670');dot(c,x,y,u*1.5,'#fffec0');
    }
    else for(let i=0;i<55;i++){
      c.globalAlpha=.35;
      dot(c,(i*.729%1)*w+9*sin(t*.5+i),H*((i*.3337+t*.026)%1),u*(i%3?1.2:2),'#fff');
    }
    c.globalAlpha=1;
    const shooting=(f,i)=>{
      if(f<=0||f>=1)return;
      const x=w*(.86-(i*.261)% .67)-f*u*159,y=h*(.02+(i*.167)%.45)+f*u*106;
      const g=c.createLinearGradient(x,y,x+109*u,y-73*u);
      g.addColorStop(0,'#fff8d2');g.addColorStop(1,'#d2fcff00');
      c.globalAlpha=sin(pi*f);line(c,[[x,y],[x+109*u,y-73*u]],g,u*1.5);
      flare(c,x,y,u*4,'#fff');halo(c,x,y,9*u,'#fff8d294');c.globalAlpha=1;
    };
    if(burst>=0&&burst<3)for(let i=0;i<8;i++)shooting((burst-i*.24)/1.1,i);
    else shooting((t%11-4)/1.3,Math.floor(t/11));
  }

  function layout(w,H){
    const tall=w/H<1.25;
    const width=min(w*(tall?.79:.53),H*(tall?.63:.745),710);
    return {x:(w-width)/2,y:max(H*(tall?.36:.307)-width*.28,tall?105:63),k:width/100};
  }
  function drawChart(c,q,n,view,t,help,quiet,age){
    const {x,y,k}=view,d=max(.75,min(k/5,1.3)),done=n===q.points.length;
    const pos=i=>[x+q.points[i][0]*k,y+q.points[i][1]*k];
    if(done){
      c.save();c.translate(x,y);c.scale(k,k);
      c.strokeStyle='#ffedbed6';c.lineWidth=1.44*d/k;c.globalAlpha=clamp(age*1.6);
      c.stroke(new Path2D(q.ink));c.restore();
    }
    const edge=(a,b)=>{
      const j=max(a,b);
      if(j>=n)return;
      let to=pos(b);const from=pos(a);
      if(j===n-1)to=to.map((v,i)=>mix(from[i],v,clamp(age*5)));
      line(c,[from,to],'#ffd68b31',5*d);line(c,[from,to],done?'#ffe6a6':'#fff1c8',1.84*d);
    };
    for(let i=1;i<n;i++)edge(i-1,i);
    for(const [a,b] of q.joins)edge(a,b);
    if(n>0&&help&&!done&&!quiet){
      c.setLineDash([3,7]);line(c,[pos(n-1),pos(n)],'#ffe9aeac',1.66*d);c.setLineDash([]);
    }
    for(let i=0;i<q.points.length;i++){
      if(quiet&&i>=n)continue;
      const [x,y]=pos(i),lit=i<n,aim=i===n&&(!n||help),pulse=.5+.5*sin(t*2.6);
      const color=lit||aim?'#ffe198':'#b3efff';
      halo(c,x,y,(lit?35:26)*d,color+(lit?'81':'56'));
      if(aim||age<.58&&i===n-1){
        c.beginPath();c.arc(x,y,(aim?15+pulse*4:13+age*30)*d,0,tau);
        c.strokeStyle=aim?'#ffdf8c':'#ffdc9977';c.lineWidth=1.85*d;c.stroke();
      }
      flare(c,x,y,(lit?17:13)*d,color);
      dot(c,x,y,d*(lit?4.4:3.3),'#fffdf0');
    }
  }
  function diagram(q,n){
    const mini=(i,j)=>{
      const [x,y]=q.points[i],[a,b]=q.points[j];
      return '<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+(max(i,j)<n?'#ffe08f':'#acc6dc')+'"/>';
    };
    return '<svg viewBox="-3 -5 106 67" aria-hidden="true" fill="none" stroke-width="1.8">'+
      q.points.map((_,i)=>i?mini(i-1,i):'').join('')+q.joins.map(([a,b])=>mini(a,b)).join('')+
      q.points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===n?5:3)+'" fill="'+(i<=n?'#ffe08f':'#ddf2ff')+'"/>').join('')+'</svg>';
  }
  const body='<div class="sky-window">'+
    '<canvas class="sky-land" aria-hidden="true"></canvas><canvas class="sky-lights" aria-hidden="true"></canvas>'+
    '<div class="sky-hit"></div><div class="sky-heading"><div class="sky-guide"></div>'+
    '<div><b></b><span></span></div></div>'+
    '<div class="sky-tools"><button data-sky="quiet" aria-label="静静看星空"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 10V4H8M16 4H21V10M3 14V20H8M16 20H21V14M6 16L10 11L13 15L16 12L18 16M15 9H16"/></svg></button>'+
    '<button data-sky="book">星图册</button></div>'+
    '<div class="sky-note"><span role="status"></span><div>'+
    '<button data-sky="hint">帮我找星</button><button data-sky="again">再连一次</button>'+
    '<button data-sky="next">下一幅</button></div></div>'+
    '<button data-sky="resume" aria-label="轻点画面回到星图" hidden></button></div>'+
    '<div class="sky-shelf" hidden><div class="sky-pages"><div class="sky-label"></div><div class="sky-list"></div>'+
    '<button data-sky="back">回到湖边</button></div></div>';
  function open({s,show,save}){
    if(!s.stars)s.stars=restore();
    show('stargaze','星镜湖 · 四季星图',body,'star-page');
    const panel=document.querySelector('#panel'),$=q=>panel.querySelector(q);
    const root=$('.sky-window'),land=$('.sky-land'),lights=$('.sky-lights'),c=lights.getContext('2d');
    const book=$('.sky-shelf'),hit=$('.sky-hit'),status=$('.sky-note span');
    const cmd=k=>$('[data-sky="'+k+'"]'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let page=firstPage(s),q,n,scene,view,scale,last=0,now=0,changed=-5,burst=-5,frame=0;
    let quiet=false,help=false,replay=false,missed=false;
    const done=()=>n===q.points.length;
    const season=()=>Math.floor(page/2);
    function paint(){
      if(!scene)return;
      c.clearRect(0,0,scene.w,scene.H);
      const t=reduce.matches?0:now;
      skyMotion(c,scene,t,reduce.matches?-1:now-burst);
      drawChart(c,q,n,view,t,help||missed,quiet,reduce.matches?2:now-changed);
    }
    function loop(stamp){
      frame=0;
      if(document.hidden||reduce.matches||!book.hidden||!root.isConnected)return;
      if(stamp-last>40){
        now+=min((stamp-last)/1000,.1);last=stamp;paint();
      }
      frame=requestAnimationFrame(loop);
    }
    function start(){
      cancelAnimationFrame(frame);last=performance.now();
      if(book.hidden&&!document.hidden&&root.isConnected){paint();frame=requestAnimationFrame(loop)}
    }
    function fit(){
      const w=root.clientWidth,H=root.clientHeight;
      if(!w||!H)return;
      scale=min(window.devicePixelRatio||1,2,Math.sqrt(2160000/(w*H)));
      if(!scene||scene.w!==w||scene.H!==H||scene.season!==season()||land.width!==Math.ceil(w*scale)){
        for(const canvas of [land,lights]){
          canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(H*scale);
        }
        c.setTransform(scale,0,0,scale,0,0);
        scene=background(land,w,H,scale,season());
      }
      view=layout(w,H);
      for(let i=0;i<q.points.length;i++){
        const [x,y]=q.points[i],el=hit.children[i];
        el.style.left=(view.x+view.k*x)+'px';el.style.top=(view.y+view.k*y)+'px';
      }
      paint();
    }
    function display(){
      $('.sky-guide').innerHTML=diagram(q,n);
      $('.sky-heading b').textContent=seasons[season()]+' · '+q.name;
      $('.sky-heading span').textContent=n+' / '+q.points.length+' 颗';
      cmd('hint').hidden=done();cmd('again').hidden=!done();
      cmd('hint').textContent=help?'自己找':'帮我找星';
      cmd('hint').setAttribute('aria-pressed',String(help));
      cmd('next').classList.toggle('lit',done());
      status.textContent=done()?q.story(s):help||missed?'跟着金圈点亮下一颗。':
        n?'照着左上角的小图，找下一颗亮星。':'从金圈开始，照着小图依次点亮。';
      Array.from(hit.children).forEach((el,i)=>{
        el.tabIndex=i===n?0:-1;
        el.setAttribute('aria-label','第 '+(i+1)+' 颗星'+(i<n?'，已点亮':i===n?'，待点亮':''));
      });
      paint();
    }
    function turn(i,again=false){
      page=i;q=charts[i];missed=false;replay=again;
      n=again?0:progress(s,q.id);burst=changed=-5;
      if(s.stars.page!==q.id){s.stars.page=q.id;save()}
      hit.innerHTML=q.points.map((v,j)=>'<button data-star="'+j+'"></button>').join('');
      fit();display();start();
    }
    function light(i,keyboard){
      if(done()||quiet||!book.hidden)return;
      if(i!==n){missed=true;display();return}
      if(!replay){if(!trace(s,q.id,i))return;save()}
      n++;changed=now;missed=false;
      if(done())burst=now;
      window.Nature?.play(done()?'bell':'nibble');
      display();
      if(keyboard)(done()?cmd('next'):hit.children[n]).focus({preventScroll:true});
    }
    function showBook(on){
      book.hidden=!on;root.hidden=on;
      if(on){
        $('.sky-label').textContent='四季星图　·　'+count(s)+' / '+charts.length;
        $('.sky-list').innerHTML=charts.map((q,i)=>{
          const n=progress(s,q.id);
          return '<button data-page-id="'+i+'" aria-current="'+(i===page)+'">'+diagram(q,n)+
            '<span>'+seasons[Math.floor(i/2)]+' · '+q.name+'<small>'+(n===q.points.length?'已点亮':n+' / '+q.points.length+' 颗')+'</small></span></button>';
        }).join('');
        cmd('back').focus({preventScroll:true});
      }else{
        fit();cmd('book').focus({preventScroll:true});
      }
      start();
    }
    function rest(on){
      quiet=on;root.classList.toggle('hushed',on);
      cmd('resume').hidden=!on;$('.close').hidden=on;
      cmd(on?'resume':'quiet').focus({preventScroll:true});paint();
    }
    function key(e){
      if(e.key!=='Escape'||book.hidden&&!quiet)return;
      e.stopPropagation();e.preventDefault();
      if(quiet)rest(false);else showBook(false);
    }
    function click(e){
      const el=e.target.closest('button');
      if(!el||!panel.contains(el))return;
      if(el.dataset.star!==undefined){light(+el.dataset.star,e.detail===0);return}
      if(el.dataset.pageId!==undefined){showBook(false);turn(+el.dataset.pageId);return}
      switch(el.dataset.sky){
        case 'next':turn((page+1)%charts.length);break;
        case 'again':turn(page,true);hit.children[0].focus({preventScroll:true});break;
        case 'hint':help=!help;missed=false;display();break;
        case 'book':showBook(true);break;
        case 'back':showBook(false);break;
        case 'quiet':rest(true);break;
        case 'resume':rest(false);break;
      }
    }
    const resize=new ResizeObserver(fit);
    const cleanup=new MutationObserver(()=>{
      if(root.isConnected)return;
      cancelAnimationFrame(frame);resize.disconnect();cleanup.disconnect();
      panel.removeEventListener('click',click);panel.removeEventListener('keydown',key);
      document.removeEventListener('visibilitychange',start);reduce.removeEventListener('change',start);
      land.width=lights.width=1;
    });
    turn(page);
    resize.observe(root);cleanup.observe(panel,{childList:true});
    document.addEventListener('visibilitychange',start);reduce.addEventListener('change',start);
    panel.addEventListener('click',click);panel.addEventListener('keydown',key);
  }
  window.Stargaze={open,restore,charts,total:charts.length,count,progress,trace,firstPage};
})();

;
// 《晚风谷》旅途相册。按下快门时只取画布和谷里的时间地点，照片与进度分开存放。
(() => {
'use strict';
const F=window.Farm,W=window.Valley,limit=36,pageSize=6;
const paper={
  wheat:['麦田','#fff8e3','#f6e5c3','#65442e','#a34432','#be8f45'],
  fern:['春枝','#fbffed','#e0edd5','#284d43','#357560','#a8904e'],
  moon:['星河','#253959','#14233c','#ffebc5','#f3ca7d','#9eacc9'],
  bare:['原片']
};
const drawings={
  coast:'M-13 14L-9 -7H9L13 14M-13 -8H13M-8 -8V-19H8V-8M-12 -19L0 -27L12 -19M-25 -20L-16 -15M16 -15L25 -20M-30 17q5 -5 10 0t10 0t10 0t10 0t10 0t10 0M-20 24q5 -5 10 0t10 0t10 0t10 0',
  works:'M-26 22V-7L-8 -22 10 -7V22ZM-32 -3L-8 -24 16 -3M-14 22V3H-3V22M16 22V-17H25V22M13 -17H28V-23H13ZM-32 23H32',
  cottage:'M-32 -1L0 -26 32 -1M-24 -6V23H24V-6M-7 23V4H7V23M14 -15V-23H22V-9M-19 -1H-12V6H-19Z',
  yard:'M0 25V5M0 18Q-23 18 -23 6Q-7 5 0 18Q9 3 22 6Q20 17 0 18M-4 4Q-22 -3 -14 -22L-5 -14L0 -24L6 -14L16 -22Q21 -3 4 4Z',
  brook:'M-34 9Q0 -32 34 9M-32 16Q0 -23 32 16M-24 -1V-12M-12 -9V-18M0 -11V-21M12 -9V-18M24 -1V-12M-28 -9Q0 -33 28 -9M-19 21q5 -4 10 0t10 0t10 0t10 0',
  village:'M-17 23V-9H17V23M-22 -9L0 -26 22 -9ZM0 -26V-32M0 -4a9 9 0 1 0 0 18a9 9 0 1 0 0 -18M0 0V5L5 7M-24 23H24',
  wood:'M-24 17L-11 -2H-20L-8 -17H-14L-3 -30L8 -17H2L14 -2H6L18 17ZM-3 17V25M16 9L22 0H16L25 -10L34 0H29L37 12H19M25 12V21',
  meadow:'M-27 15Q-40 -4 -22 -9Q-17 -23 -2 -15Q12 -26 20 -11Q35 -10 32 2Q31 16 17 14Q5 23 -4 15Q-16 23 -27 15M-19 18V26M16 16V25M-19 0Q-11 -14 -1 -1Q0 13 -9 13Q-20 12 -19 0M-14 2h1M-7 2h1',
  garden:'M-7 23H6L3 6Q14 13 19 2Q32 -1 23 -12Q26 -24 12 -22Q0 -34 -11 -22Q-26 -23 -23 -10Q-35 -4 -24 6Q-17 11 -4 6ZM0 7V-10M0 2L-11 -7M0 -2L12 -12M-21 24H21',
  ranch:'M-25 24H25M-17 24L-10 -6H10L17 24M-4 24V13H4V24M0 -6L-21 -21L-16 -27L0 -6L21 -21L26 -16L0 -6L-20 11L-25 5L0 -6L19 12L24 6Z',
  terrace:'M-29 4Q-19 -14 -8 -6Q8 -33 30 -5M-28 10Q-11 5 -2 5H15Q27 5 29 0M-26 18Q-16 12 1 12H16Q25 12 32 7M-17 24Q-9 19 2 19H19Q25 19 29 15M-18 -16L-12 -22L-5 -18',
  wheat:'M0 26V-11Q-10 -18 0 -30Q10 -18 0 -11M0 1Q-16 -2 -18 -18Q-4 -15 0 1Q16 -2 18 -18Q4 -15 0 1M0 16Q-18 14 -21 -3Q-6 0 0 16Q18 14 21 -3Q6 0 0 16',
  kingdom:'M-29 24V-7H-15V1H15V-7H29V24H-29M-32 -7L-22 -22L-12 -7M12 -7L22 -22L32 -7M-8 1V-15H8V1M-10 -15L0 -30L10 -15M-6 24V15Q0 5 6 15V24M-22 2V9M22 2V9',
  throne:'M-29 -10L-10 1L0 -19L10 1L29 -10L23 16H-23ZM-22 23H22M-29 -12a3 3 0 1 0 0 -6a3 3 0 1 0 0 6M0 -20a3 3 0 1 0 0 -6a3 3 0 1 0 0 6M29 -12a3 3 0 1 0 0 -6a3 3 0 1 0 0 6',
  lake:'M-27 7L26 7L15 18H-16ZM-4 7V-25L-23 1H-4M3 -19L22 1H3ZM-31 23H-18M-9 25H11M20 22H30M22 -14v-11M17 -20h10'
};
const descriptions={
  coast:'把鞋子提在手里，等海水漫过脚背。',
  works:'山风吹过锯台，袖口沾了一点松木香。',
  cottage:'把窗户推开一点，听得见院子里的动静。',
  yard:'这一畦长得真好，留两颗给晚饭吧。',
  brook:'过桥的时候，我停下来看了会儿水。',
  village:'走到钟楼下，才想起来忘了买什么。',
  wood:'脚底下铺满了松针，走起路来轻轻的。',
  meadow:'风从草坡上吹过来，带着青草味。',
  garden:'沿着石墙走了一圈，才舍得回家。',
  ranch:'走到山坡这头，还听得见那边的牛铃。',
  terrace:'云在脚边，梯田一层一层通向山谷。',
  wheat:'风一过，麦田里也有了波浪。',
  kingdom:'站在城门下，还能看见远处那间小屋。',
  throne:'给老朋友留了座，长桌上摆着新烤的面包。',
  lake:'水边的光一晃一晃，像谁在抖开一匹绸子。'
};
function imprint(s){
  return {place:s.place,day:s.day,clock:F.clock(s),sky:F.skyName(s)};
}
function idea(s){
  if(F.snow(s))return s.place==='cottage'?'窗外在下雪，屋里暖烘烘的。':'脚印后面，还有一串小爪印。';
  if(s.weather==='rain')return s.place==='cottage'?'还不急着出门，再听一会儿雨。':'雨把山谷洗了一遍。';
  if(F.night(s)>.55)return s.place==='lake'?'今晚的星星，天上一半，水里一半。':'回家的路上，还有灯亮着。';
  if(F.dusk(s))return '晚饭可以再等一小会儿。';
  return descriptions[s.place]||'从晚风谷，寄一张风景给你。';
}
const title=card=>W.places[card.place].title;
const when=c=>F.seasonName(c.day)+' · 第 '+c.day+' 天　'+c.clock+' · '+c.sky;
const name=c=>'晚风谷-'+title(c)+'-第'+c.day+'天-'+c.clock.replace(':','')+'.jpg';
const jpeg=data=>typeof data==='string'&&data.startsWith('data:image/jpeg;base64,');
function imageType(bytes){
  // 部分本地入口不给 WebP 填 MIME 类型，先看文件头，再交给浏览器解码。
  if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
  if([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'image/png';
  const header=String.fromCharCode(...bytes);
  if(header.startsWith('RIFF')&&header.slice(8,12)==='WEBP')return 'image/webp';
  return '';
}
function lineBreak(text){
  const chars=Array.from(text),half=Math.ceil(chars.length/2);
  for(let d=0;d<=Math.min(3,half-1);d++)for(const i of [half-d,half+d]){
    if(i<chars.length&&/[，。！？、,!? ]/.test(chars[i-1]))return [chars.slice(0,i).join(''),chars.slice(i).join('')];
  }
  return [chars.slice(0,half).join(''),chars.slice(half).join('')];
}
function sheet(records,place,page){
  const all=place?records.filter(c=>c.place===place):records;
  const pages=Math.max(1,Math.ceil(all.length/pageSize)),index=Math.max(0,Math.min(page,pages-1));
  return {all,pages,index,rows:all.slice(index*pageSize,(index+1)*pageSize)};
}

// 纸和印章都按千分尺绘制。照片始终保持取景比例，不裁掉边缘的小动物。
function stamp(ctx,c,x,y,r,ink){
  ctx.save();ctx.translate(x,y);ctx.rotate(-.13);ctx.scale(r/76,r/76);
  ctx.strokeStyle=ctx.fillStyle=ink;ctx.lineWidth=2.6;ctx.lineCap=ctx.lineJoin='round';
  const ring=n=>{ctx.beginPath();ctx.arc(0,0,n,0,Math.PI*2);ctx.stroke()};
  ring(75);ctx.setLineDash([2,5]);ctx.lineWidth=1.7;ring(69);ctx.setLineDash([]);
  ctx.textAlign='center';ctx.font='bold 17px serif';ctx.fillText('晚 风 谷',0,-37);
  ctx.font='bold 19px serif';ctx.fillText(title(c),0,51,87);
  ctx.lineWidth=3;ctx.stroke(new Path2D(drawings[c.place]||drawings.lake));
  for(const a of [-1,1]){
    ctx.beginPath();ctx.arc(51*a,5,3.3,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=.52;ctx.lineWidth=2.2;
  for(const y of [-5,5,15]){
    ctx.beginPath();ctx.moveTo(-132,y);
    ctx.bezierCurveTo(-100,y-17,-88,y+15,-63,y);ctx.stroke();
  }
  ctx.restore();
}
function sprig(ctx,style,x,y){
  ctx.save();ctx.translate(x,y);ctx.rotate(-.4);ctx.lineWidth=3;ctx.lineCap='round';
  if(style==='moon'){
    ctx.fillStyle='#f6cc78';ctx.beginPath();ctx.arc(0,-16,22,.5,4.6);
    ctx.arc(10,-22,19,4.09,1.12,true);ctx.fill();
    for(const [u,v,r] of [[-24,-46,5],[20,-46,8],[29,-24,4],[-21,10,7],[7,22,4]]){
      ctx.save();ctx.translate(u,v);ctx.scale(r,r);
      ctx.fill(new Path2D('M0 -1 Q.09 -.06 .78 0 Q.09 .12 0 1 Q-.1 .08 -.78 0 Q-.1 -.08 0 -1'));ctx.restore();
    }
  }else{
    const fern=style==='fern';
    ctx.strokeStyle=fern?'#557e58':'#ac7839';
    ctx.stroke(new Path2D('M-3 39Q5 13 0 -44'));
    for(let i=0;i<7;i++){
      ctx.save();ctx.translate(1,22-i*9);ctx.rotate((i%2?1:-1)*(fern?1:.62));
      ctx.fillStyle=(fern?['#869854','#5a865f']:['#d3a04d','#b48232'])[i%2];
      ctx.fill(new Path2D('M0 0Q-13 -12 0 -27Q11 -9 0 0'));ctx.restore();
    }
    if(fern)for(const x of [-7,6,18]){
      ctx.fillStyle=x<0?'#ab5648':'#cc7354';ctx.beginPath();ctx.arc(x,x-45,6,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}
function decorate(out,source,c,style,text){
  const w=source.width,h=source.height;
  if(style==='bare'){
    out.width=w;out.height=h;out.getContext('2d').drawImage(source,0,0);return;
  }
  const [,base,edge,ink,red,trim]=paper[style];
  const tall=w<h,photo=930*h/w,bottom=photo+35,foot=tall?240:188,height=bottom+foot;
  const scale=Math.min(1.95,2140/height,Math.max(1,w/930));
  out.width=Math.round(1000*scale);out.height=Math.round(height*scale);
  const ctx=out.getContext('2d');
  ctx.scale(scale,scale);
  const wash=ctx.createLinearGradient(0,0,960,height);
  wash.addColorStop(0,edge);wash.addColorStop(.53,base);wash.addColorStop(1,edge);
  ctx.fillStyle=wash;ctx.fillRect(0,0,1000,height);
  ctx.strokeStyle=trim;ctx.lineWidth=2;ctx.strokeRect(15,15,970,height-30);
  ctx.setLineDash([2,6]);ctx.lineWidth=1.4;ctx.strokeRect(21,21,958,height-42);ctx.setLineDash([]);
  ctx.shadowColor='#29150060';ctx.shadowBlur=6;ctx.shadowOffsetY=2;
  ctx.drawImage(source,35,35,930,photo);ctx.shadowColor='transparent';
  ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.strokeRect(35,35,930,photo);
  const mid=bottom+foot*.45;
  stamp(ctx,c,866,mid+2,tall?94:74,red);
  sprig(ctx,style,85,mid+7);
  ctx.fillStyle=ink;ctx.textAlign='left';
  ctx.font='bold '+(tall?34:26)+'px Georgia, serif';
  ctx.fillText(title(c)+'　'+when(c),143,mid-(tall?37:29),561);
  ctx.strokeStyle=trim;ctx.beginPath();ctx.moveTo(142,mid-12);ctx.lineTo(702,mid-12);ctx.stroke();
  ctx.font=(tall?43:36)+'px STKaiti, KaiTi, "Kaiti SC", serif';
  const lines=ctx.measureText(text).width>572?lineBreak(text):[text];
  lines.forEach((line,i)=>ctx.fillText(line,141,mid+(lines.length===1?46:28)+i*(tall?45:37),570));
}

// 小图与大图一起提交。翻页只读缩略图，写入前在同一笔事务内检查容量，满了不覆盖。
function store(mode,action){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('evening-breeze.valley.postcards',1);
    let blocked=false;
    req.onblocked=()=>{blocked=true;reject(Error('blocked'))};
    req.onerror=()=>reject(req.error);
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('cards',{keyPath:'id',autoIncrement:true});
      req.result.createObjectStore('prints');
    };
    req.onsuccess=()=>{
      const db=req.result;
      if(blocked){db.close();return}
      try{
        const tx=db.transaction(['cards','prints'],mode);
        let result;
        tx.onabort=()=>reject(tx.error);
        tx.oncomplete=()=>resolve(result);
        action(tx.objectStore('cards'),tx.objectStore('prints'),value=>result=value);
      }catch(e){reject(e)}
      finally{db.close()}
    };
  });
}
function add(card,print){
  return store('readwrite',(cards,prints,finish)=>{
    const count=cards.count();
    count.onsuccess=()=>{
      if(count.result>=limit){finish(false);return}
      const entry=cards.add(card);
      entry.onsuccess=()=>{prints.add(print,entry.result);finish(true)};
    };
  });
}
const remove=id=>store('readwrite',(cards,prints)=>{cards.delete(id);prints.delete(id)});
const read=id=>store('readonly',(cards,prints,finish)=>{
  const req=id?prints.get(id):cards.getAll();
  req.onsuccess=()=>finish(req.result);
});
const known=c=>c&&Number.isSafeInteger(c.id)&&c.id>0&&Number.isSafeInteger(c.day)&&c.day>0&&
  typeof c.place==='string'&&Object.hasOwn(W.places,c.place)&&typeof c.clock==='string'&&
  /^\d\d:\d\d$/.test(c.clock)&&['小雪','小雨','星夜','晴'].includes(c.sky);
const $=q=>document.querySelector('#panel '+q);
const button=(id,label,cls='soft')=>'<button data-pc="'+id+'" class="'+cls+'">'+label+'</button>';
const download='<a class="primary download" hidden>保存图片</a>';
const preview='<button class="pc-print" aria-label="放大照片" aria-expanded="false"><canvas></canvas><img hidden alt="山谷留影"></button>';
const note='<small class="pc-note">相册只在本机，同一入口的玩家共用。导出存档不带照片，请单独保存喜欢的图片。</small>';
function enlarge(el){
  const zoom=()=>{
    const on=el.classList.toggle('pc-large');
    el.setAttribute('aria-expanded',String(on));el.setAttribute('aria-label',on?'轻点返回':'放大照片');
    for(const child of el.closest('#panel').querySelectorAll('.pc-tools,.close'))child.inert=on;
    el.focus({preventScroll:true});
  };
  el.onclick=zoom;
  el.onkeydown=e=>{
    if(e.key==='Escape'&&el.classList.contains('pc-large')){e.stopPropagation();zoom()}
  };
}
function readyImage(root,card,data){
  const a=root.querySelector('a'),img=root.querySelector('img');
  img.src=data;img.hidden=false;
  a.download=name(card);a.href=data;a.hidden=false;
  root.querySelector('canvas').hidden=true;
}
function copy(img,max){
  const frame=document.createElement('canvas'),w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
  const ratio=Math.min(1,max/Math.max(w,h));
  frame.width=Math.max(1,Math.round(w*ratio));frame.height=Math.max(1,Math.round(h*ratio));
  frame.getContext('2d').drawImage(img,0,0,frame.width,frame.height);
  return frame;
}
function open(g){
  const c=imprint(g.s),live=Scene.snapshot(true);
  let source=copy(live?.getContext?live:document.querySelector('#yard'),2140);
  let style=F.night(g.s)>.55?'moon':F.season(c.day)===3?'fern':'wheat';
  const themes=Object.entries(paper).map(([id,[label]])=>button(id,label,'pc-paper '+id)).join('');
  g.show('photo','寄一张晚风谷的明信片','<div class="pc-editor">'+preview+
    '<div class="pc-tools"><b>'+title(c)+'</b><small>'+when(c)+'</small>'+
    '<div class="pc-papers" role="group" aria-label="选择相纸">'+themes+'</div>'+
    '<label class="pc-caption"><input maxlength="28" placeholder="想留句话吗？" aria-label="明信片寄语，最多 28 个字" autocomplete="off"></label>'+
    '<div class="pc-actions">'+download+button('keep','收进相册')+'</div>'+
    '<div class="pc-file" hidden>点照片放大后截屏。也能用游戏截图制作，不会上传。'+
    '<input type="file" hidden accept="image/png,image/jpeg,image/webp">'+button('choose','选取本机截图')+'</div>'+
    '<small role="status"></small>'+button('album','翻开相册','sub')+note+'</div></div>','pc-page');
  const root=$('.pc-editor'),out=$('.pc-print canvas'),keep=$('[data-pc=keep]'),file=$('.pc-file'),status=$('[role=status]');
  const caption=$('.pc-caption input'),options=[...root.querySelectorAll('.pc-paper')];
  const a=root.querySelector('a'),pic=out.parentNode;
  caption.value=idea(g.s);
  enlarge(pic);
  let timer,saving=false;
  function draw(){
    if(!root.isConnected)return;
    clearTimeout(timer);timer=0;status.textContent='';
    caption.disabled=style==='bare';
    for(const b of options)b.setAttribute('aria-pressed',String(b.dataset.pc===style));
    decorate(out,source,c,style,caption.value.trim());
    let data;
    try{data=out.toDataURL('image/jpeg',.94)}catch{}
    if(jpeg(data)){
      readyImage(root,c,data);
      file.hidden=true;keep.hidden=false;a.inert=keep.disabled=false;keep.textContent='收进相册';
    }else{
      out.hidden=false;file.hidden=false;pic.querySelector('img').hidden=true;
      keep.hidden=a.hidden=true;
    }
  }
  for(const b of options)b.onclick=()=>{style=b.dataset.pc;draw()};
  caption.oninput=()=>{
    // 按键连发时不逐字编码整张 JPEG，也不让人下载到上一句。
    clearTimeout(timer);a.inert=keep.disabled=true;timer=setTimeout(draw,120);
  };
  caption.onchange=()=>{if(timer)draw()};
  keep.onclick=async()=>{
    if(saving||keep.disabled||!jpeg(a.href))return;
    saving=true;keep.disabled=true;keep.textContent='正在收好…';
    for(const b of options)b.disabled=true;
    caption.disabled=true;
    try{
      const thumb=copy(out,360).toDataURL('image/jpeg',.81);
      const ok=await add({...c,thumb},a.href);
      keep.textContent=ok?'已入册':'相册已满';
      status.textContent=ok?'收好了。点照片可以放大看。':'相册能放 '+limit+' 张，先保存图片，腾出位置再来吧。';
    }catch{
      keep.disabled=false;keep.textContent='再试一次';status.textContent='浏览器没能收好这张，请点「保存图片」单独留一份。';
    }finally{
      saving=false;caption.disabled=style==='bare';
      for(const b of options)b.disabled=false;
    }
  };
  const input=file.querySelector('input'),choose=$('[data-pc=choose]');
  choose.onclick=()=>input.click();
  input.onchange=async()=>{
    const f=input.files[0];input.value='';
    if(!f)return;
    let url;
    choose.disabled=true;
    try{
      const type=imageType(new Uint8Array(await f.slice(0,12).arrayBuffer()));
      if(!type||f.size>16*1024*1024){
        status.textContent='请选 16 MB 以内的 JPG、PNG 或 WebP 截图。';return;
      }
      url=URL.createObjectURL(f.slice(0,f.size,type));
      const img=new Image();
      img.src=url;await img.decode();
      if(!root.isConnected)return;
      if(img.naturalWidth>img.naturalHeight*4||img.naturalHeight>img.naturalWidth*4)throw Error();
      source=copy(img,2140);draw();
    }catch{status.textContent='没能读到完整画面，请再选一张游戏截图。'}
    finally{if(url)URL.revokeObjectURL(url);choose.disabled=false}
  };
  $('[data-pc=album]').onclick=()=>album(g);
  draw();
}
async function album(g,filter='',page=0){
  g.show('album','旅途相册','<div class="pc-album" role="status">正在翻相册…</div>'+
    '<div class="pc-actions">'+button('back','回到手记')+button('shoot','拍张照片','primary')+'</div>'+note,'pc-page pc-book');
  const root=$('.pc-album');
  $('[data-pc=shoot]').onclick=()=>open(g);
  $('[data-pc=back]').onclick=()=>g.journal();
  let records;
  try{records=(await read()).filter(known).reverse()}
  catch{root.textContent='暂时打不开相册。拍照时仍可以单独保存图片或截屏。';return}
  if(!root.isConnected)return;
  if(!records.length){
    root.innerHTML='<div class="pc-empty">'+g.item('camera')+'<b>第一张想拍哪里？</b>拍张照片，选好相纸，写上几句话，再点「收进相册」。</div>';
    Produce.picture(root.querySelector('canvas'));return;
  }
  const places=[...new Set(records.map(c=>c.place))];
  if(!places.includes(filter))filter='';
  const {all,pages,index,rows}=sheet(records,filter,page);
  const tabs=['',...places].map(k=>{
    const seal='<svg viewBox="-42 -42 84 84" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true">'+
      '<circle r="39"/><path d="'+drawings[k]+'"/></svg>';
    return button(k||'all',k?seal+title({place:k}):'全部',filter===k?'on':'');
  }).join('');
  root.innerHTML='<small>收集了 '+places.length+' 枚邮戳　·　相册 '+records.length+' / '+limit+'</small>'+
    '<div class="tabs">'+tabs+'</div><div class="pc-grid">'+rows.map((c,i)=>
      button('print'+i,'<img alt=""><span>'+title(c)+'<small>'+F.seasonName(c.day)+' · 第 '+c.day+' 天</small></span>','pc-entry')).join('')+
    '</div>'+(pages>1?'<div class="pc-actions">'+button('newer','前页','sub')+(index+1)+' / '+pages+button('older','后页','sub')+'</div>':'');
  for(const b of root.querySelectorAll('.tabs button'))b.onclick=()=>album(g,b.dataset.pc==='all'?'':b.dataset.pc);
  root.querySelectorAll('.pc-entry').forEach((b,i)=>{
    const c=rows[i];if(jpeg(c.thumb))b.querySelector('img').src=c.thumb;
    b.onclick=()=>view(g,all,filter,index*pageSize+i);
  });
  if(pages>1){
    const prev=$('[data-pc=newer]'),next=$('[data-pc=older]');
    prev.disabled=index===0;next.disabled=index===pages-1;
    prev.onclick=()=>album(g,filter,index-1);next.onclick=()=>album(g,filter,index+1);
  }
}
async function view(g,records,filter,index){
  const c=records[index],back=()=>album(g,filter,Math.floor(index/pageSize));
  g.show('postcardView',title(c),'<div class="pc-editor">'+preview+'<div class="pc-tools"><small>'+when(c)+'</small>'+
    '<div class="pc-actions">'+button('prev','上一张','sub')+(index+1)+' / '+records.length+button('next','下一张','sub')+'</div>'+
    '<div class="pc-actions">'+download+button('back','回相册')+'</div>'+
    '<small role="status">正在翻照片…</small>'+button('delete','从相册移除','sub')+
    '<div class="pc-delete" hidden>只会移除相册里的这张照片，移除后不能找回。'+
    '<div class="pc-actions">'+button('cancel','留着')+button('remove','确认移除','soft pc-remove')+'</div></div></div></div>','pc-page');
  const root=$('.pc-editor'),status=$('[role=status]'),pic=$('.pc-print'),prev=$('[data-pc=prev]'),next=$('[data-pc=next]');
  pic.disabled=true;
  prev.disabled=!index;next.disabled=index===records.length-1;
  prev.onclick=()=>view(g,records,filter,index-1);next.onclick=()=>view(g,records,filter,index+1);
  $('[data-pc=back]').onclick=back;
  const removeBtn=$('[data-pc=delete]'),confirm=$('.pc-delete'),yes=$('[data-pc=remove]');
  removeBtn.onclick=()=>{removeBtn.hidden=true;confirm.hidden=false;$('[data-pc=cancel]').focus()};
  $('[data-pc=cancel]').onclick=()=>{removeBtn.hidden=false;confirm.hidden=true;removeBtn.focus()};
  yes.onclick=async()=>{
    yes.disabled=true;
    try{await remove(c.id);if(root.isConnected)back()}
    catch{status.textContent='移除失败，请稍后再试。';yes.disabled=false}
  };
  try{
    const data=await read(c.id);
    if(!root.isConnected)return;
    if(!jpeg(data))throw Error();
    readyImage(root,c,data);pic.disabled=false;enlarge(pic);status.textContent='点照片放大，也可以长按保存。';
  }catch{status.textContent='暂时没找到这张照片，请回到相册重新打开。'}
}
window.Postcard={open,album};
if(typeof module!=='undefined'&&module.exports)module.exports={imprint,idea,sheet,name,jpeg,paper,drawings,decorate,imageType,lineBreak,known};
})();

;
// 同一家庭 Wi-Fi 上的相聚。邀请地址只携带临时房号，个人凭据只存在这一页的内存中。
(() => {
'use strict';
const {clamp,oval,glow}=Air;
const moods={hi:'你好呀',heart:'送颗心',star:'送颗星',come:'来这儿',cheer:'太好啦',lamp:'放纸船灯'};
const sayings={hi:'你好呀',heart:'♥',star:'✦',come:'在这儿',cheer:'太好啦',lamp:'✧'};
const colors={hi:'#346153',heart:'#bb4b4c',star:'#a86916',come:'#365774',cheer:'#b95029',lamp:'#956124'};
const $=q=>document.querySelector(q),now=()=>performance.now();
const short=s=>String(s).replace(/[\u202a-\u202e\u2066-\u2069\ud800-\udfff]/gu,'');
const code=text=>/^#meet=([a-f0-9]{32})$/.exec(text)?.[1]||'';
const local=location.protocol==='http:'&&['/','/index.html'].includes(location.pathname)&&
  /^(?:localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|192\.168\.\d+\.\d+)$/.test(location.hostname);
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const connectionError='没能连上房间。请确认电脑上的试玩窗口还开着，大家连着同一个 Wi-Fi。';
let ui,state,live=null,pending=null,message='',hint='',pose={dir:1,pose:'idle'},labels=[];
const invite=()=>hint||code(location.hash);
const intro=()=>local?'同一个 Wi-Fi 下，最多六个人。':'和朋友连到同一个 Wi-Fi。';
const button=(id,title,cls='soft')=>'<button class="'+cls+'" data-join="'+id+'">'+title+'</button>';
const root=()=>$('#panel .meet-box');
function refresh(){
  const q=$('#meetQuick');if(!q)return;
  const party=live?.players||[],shower=live&&live.until>now();
  const text=live?(live.misses?'重连中':shower&&state()?.place==='lake'?'流星雨':'相聚 '+party.length):
    pending?'连接中':message?'已离场':local&&invite()?'有邀请':'';
  q.hidden=!text;
  if(q.textContent!==text)q.textContent=text;
  q.classList.toggle('meet-stars',!!shower);
  q.setAttribute('aria-label',text+'，打开同网相聚');
}
function resetHash(){
  if(code(location.hash)){
    try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
  }
}
function forget(conn){
  if(!conn?.token)return;
  const body=JSON.stringify({op:'leave',room:conn.room,token:conn.token});
  fetch('/meet',{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'origin',
    headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});
}
function leave(notify=true){
  const old=live;
  if(old)clearTimeout(old.timer);
  pending=live=null;message=hint='';labels=[];
  refresh();if(notify)forget(old);
}
function disconnected(text){
  const room=live?.room||'';
  leave(false);message=text;hint=room;refresh();
  if(root())meet();
  else if(!document.hidden)ui.flash(text,4100);
}
function capture(alias,mood='',seq=0){
  const s=state();
  return {name:alias,role:s.role,place:s.place,x:Math.round(s.x),y:Math.round(s.y),
    dir:pose.dir===-1?-1:1,pose:pose.pose,mood,seq};
}
async function send(body){
  const control=new AbortController(),timer=setTimeout(()=>control.abort(),3400);
  try{
    const response=await fetch('/meet',{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'origin',
      cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:control.signal});
    const reply=await response.json();
    if(!response.ok)throw Object.assign(Error(reply.error||connectionError),{status:response.status});
    if(!/^[a-f0-9]{32}$/.test(reply.room)||!/^[a-f0-9]{32}$/.test(reply.token)||
      !Array.isArray(reply.players)||!reply.players.some(p=>p.id===reply.id))throw Error(connectionError);
    return reply;
  }finally{clearTimeout(timer)}
}
function locationAt(track,at){
  const f=clamp((at-track.time)/245);
  return [track.x+(track.to.x-track.x)*f,track.y+(track.to.y-track.y)*f];
}
function update(c,data){
  const at=now(),tracks=new Map();
  for(const p of data.players){
    if(p.id===c.id)continue;
    const old=c.tracks.get(p.id);
    const near=old&&p.place===old.to.place&&Math.hypot(p.x-old.to.x,p.y-old.to.y)<225;
    const [x,y]=near?locationAt(old,at):[p.x,p.y];
    tracks.set(p.id,{x,y,to:p,time:at});
    if(old&&old.to.seq!==p.seq&&p.mood==='come'&&p.place!==state().place&&!root()){
      ui.flash(p.name+'在'+Valley.places[p.place].title+'等你。',2300);
    }
  }
  const show=data.shower>0&&c.until<at-500;
  c.tracks=tracks;c.players=data.players;c.received=at;c.until=at+data.shower;c.lights=data.lanterns;
  c.misses=0;c.away=false;
  if(show&&state().place==='lake'&&!root())ui.flash('湖上有流星，抬头看！',1800);
  refresh();roster();
}
function schedule(c,delay){
  clearTimeout(c.timer);
  if(!document.hidden&&live===c)c.timer=setTimeout(()=>poll(c),delay);
}
async function poll(c){
  if(live!==c||document.hidden||c.busy)return;
  c.busy=true;
  const at=now(),mood=at<c.sayUntil?c.mood:'';
  try{
    const reply=await send({op:'step',room:c.room,token:c.token,player:capture(c.alias,mood,c.seq)});
    if(live!==c)return;
    update(c,reply);
  }catch(e){
    if(live!==c)return;
    if(e.status===401||e.status===404||now()-c.received>=13500){
      disconnected(e.status===401||e.status===404?e.message:'和房间断开了。需要时可以重新加入。');return;
    }
    c.misses++;refresh();roster();
  }finally{c.busy=false}
  schedule(c,c.misses?Math.min(2500,500*c.misses):Math.max(30,250-(now()-at)));
}
async function start(op){
  const box=root();if(!local||!box||pending||live)return;
  const alias=Farm.cleanName(short($('#meetName').value),'山谷旅人');
  const room=op==='join'?invite():'';
  if(op==='join'&&!room)return;
  const request={op,player:capture(alias)};
  if(room)request.room=room;
  pending=request;message='';refresh();
  box.querySelectorAll('button').forEach(b=>b.disabled=true);
  box.querySelector('[role=status]').textContent='正在敲门…';
  try{
    const data=await send(request);
    if(pending!==request){forget(data);return}
    pending=null;hint='';resetHash();
    const c={room:data.room,token:data.token,id:data.id,alias,seq:0,tracks:new Map(),players:[],
      received:now(),mood:'',sayUntil:0,until:-1000,lights:[],timer:0,misses:0,busy:false};
    live=c;update(c,data);schedule(c,250);
    if(root())meet();
    else ui.flash('已经进来了。点「相聚」看看朋友们。');
  }catch(e){
    if(pending!==request)return;
    pending=null;message=e.status?e.message:connectionError;refresh();
    if(root())meet();else ui.flash(message,3900);
  }
}
function roster(){
  const box=root(),c=live;if(!c||!box?.querySelector('.meet-roster'))return;
  const people=c.players.map(p=>{
    const own=p.id===c.id,here=p.place===state().place;
    return '<div class="meet-person"><b>'+ui.html(p.name)+(own?' · 我':'')+'</b><small>'+
      Valley.places[p.place].title+(p.mood?' · '+moods[p.mood]:'')+'</small>'+
      (here||own?'':button('follow-'+p.id,'去找','sub'))+'</div>';
  }).join('');
  const list=box.querySelector('.meet-roster');
  if(list.dataset.last!==people){list.innerHTML=people;list.dataset.last=people}
  const note=box.querySelector('[role=status]');
  const lake=state().place==='lake';
  note.textContent=c.away?'刚离开了一会儿，正在重新碰面…':c.misses?'联系不上房间，正在重试…':
    c.until>now()?'流星雨正掠过星镜湖。':c.lights.length?'纸船灯亮了。再来一位朋友一起放灯吧。':
    lake?'两个人在半分钟内各放一盏灯，就能一起看流星。':'请朋友到星镜湖，一人一盏纸船灯。';
}
function meet(){
  const card=ui.btn('guestCard','给远方的朋友寄张旅行卡','sub');
  const front='<div class="meet-hero">'+ui.item('paperBoat')+'<div><b>在星镜湖碰个面吧</b><small>'+intro()+'</small></div></div>';
  let html='';
  if(!local){
    html=front+'<p>请在电脑上打开游戏文件夹里的「手机试玩.cmd」。电脑和手机都用窗口显示的地址进入，再到「伙伴」里相聚。</p>'+
      '<p>这个入口可以继续独自散步。切换网址前请先在山谷手册导出存档。</p>'+card;
  }else if(!live){
    const room=invite(),loop=location.hostname==='127.0.0.1'||location.hostname==='localhost';
    html=front+'<p class="meet-info">只在可信的家庭网络里使用。点下方按钮后，房间里的人能看到你的昵称、角色、所在地点、位置和动作，也能拍合照。进度各自保留。局域网传输未加密，请勿转发邀请给陌生人。</p>'+
      (loop?'<p>当前地址只能在本机打开。要和手机一起玩，先用「手机试玩.cmd」启动。</p>':'')+
      '<label class="field">这次的昵称<input id="meetName" maxlength="10" autocomplete="off" value="'+ui.html(state().name)+'"></label>'+
      '<p role="status">'+ui.html(message|| (room?'收到了邀请。加入后，朋友就能看见你。':'朋友发来了邀请？用这个浏览器打开邀请链接。'))+'</p>'+
      '<div class="controls">'+(room?button('join','加入朋友的房间','primary'):'')+button('create','新建房间',room?'soft':'primary')+'</div>'+
      '<details><summary>在这里粘贴邀请</summary><div class="meet-link"><input id="meetInvite" placeholder="朋友发来的同网邀请链接" aria-label="粘贴邀请链接" autocomplete="off">'+
      button('paste','读入邀请')+'</div></details>'+card;
  }else{
    const lake=state().place==='lake';
    html='<div class="meet-link"><input id="meetLink" aria-label="邀请链接" readonly value="'+ui.html(location.origin+'/#meet='+live.room)+'">'+
      button('copy','复制邀请')+'</div><small>只发给同网的朋友，进游戏后点「有邀请」。切到后台约 15 秒会离场，空房随即关闭。</small>'+
      '<div class="meet-roster"></div><div class="meet-moods">'+Object.keys(moods).filter(k=>k!=='lamp').map(k=>
        button('say-'+k,'<i>'+({hi:'☀',heart:'♥',star:'✦',come:'⚑',cheer:'✿'})[k]+'</i>'+moods[k],'meet-mood '+k)).join('')+'</div>'+
      '<p role="status"></p><div class="controls">'+button(lake?'say-lamp':'lake',ui.item('paperBoat')+(lake?'放纸船灯':'去星镜湖'),'primary')+
      ui.btn('photo',ui.item('camera')+'合影')+'</div><div class="meet-foot">'+ui.btn('close','继续散步','sub')+button('leave','离开房间','sub')+'</div>';
  }
  ui.show('meet','同网相聚','<div class="meet-box">'+html+'</div>','meet-page');
  const box=root();
  if(pending){box.querySelectorAll('button').forEach(b=>b.disabled=true);box.querySelector('[role=status]').textContent='正在敲门…'}
  if(live)$('#meetLink').onclick=e=>e.target.select();
  box.onclick=e=>{
    const b=e.target.closest('[data-join]');if(!b||b.disabled)return;
    const k=b.dataset.join;
    if(k==='create'||k==='join'){start(k);return}
    if(k==='paste'){
      const note=box.querySelector('[role=status]');
      try{
        const link=new URL($('#meetInvite').value.trim());
        if(link.origin!==location.origin||!code(link.hash)){
          note.textContent='请检查邀请链接，大家需要从同一台电脑的试玩地址进入。';return;
        }
        hint=code(link.hash);message='';refresh();meet();
      }catch{note.textContent='请粘贴完整的同网邀请链接。'}
      return;
    }
    if(!live)return;
    if(k==='copy'){copyLink();return}
    if(k==='leave'){leave();ui.close();ui.flash('已经离开房间，回到自己的散步时间。');return}
    if(k==='lake'||k.startsWith('follow-')){
      const p=live.players.find(a=>a.id===k.slice(7));
      const place=k==='lake'?'lake':p?.place;
      if(place)ui.travel(place,()=>{ui.flash(place==='lake'?'点「相聚」，一起放纸船灯吧。':'到啦。点「相聚」和朋友打招呼。')});
    }else if(k.startsWith('say-')){
      const mood=k.slice(4);
      if(!Object.hasOwn(moods,mood)||mood==='lamp'&&state().place!=='lake')return;
      live.seq++;live.mood=mood;live.sayUntil=now()+4600;
      ui.close();poll(live);
      if(mood==='lamp')Nature.play('water');else Nature.play('click');
    }
  };
  roster();
}
async function copyLink(){
  const input=$('#meetLink');
  try{
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(input.value);
    else{
      input.focus();input.select();input.setSelectionRange(0,input.value.length);
      if(!document.execCommand('copy'))throw Error();
    }
    ui.flash('邀请已复制。只发给这次一起玩的朋友。');
  }catch{input.focus();input.select();ui.flash('请长按选中的地址，复制邀请。')}
}

// 两人从同一扇门进来时错开脚步。只挪本地画面，朋友的走动和自己的存档都不受影响。
function paint(s,list,g,t,zen){
  labels=[];
  const c=live;if(!c)return;
  const at=now(),occupied=[[s.x,s.y]];
  if(!zen&&c.sayUntil>at)labels.push({x:s.x,y:s.y-height(s.place,s.y)-28,mood:c.mood});
  for(const track of c.tracks.values()){
    const p=track.to;if(p.place!==s.place)continue;
    let [x,y]=locationAt(track,at);
    if(occupied.some(([u,v])=>Math.abs(x-u)<67&&Math.abs(y-v)<91)){
      for(const offset of [106,-106,212,-212,318,-318]){
        if(x+offset<66||x+offset>1534||occupied.some(([u,v])=>Math.abs(x+offset-u)<75&&Math.abs(y-v)<91))continue;
        x+=offset;break;
      }
    }
    occupied.push([x,y]);
    const h=height(p.place,y);
    list.push([y,()=>{
      oval(g,x-6,y,h*.21,h*.05,'#3b271c4c',-.09);
      if(p.pose==='sit')Actors.sit(g,p.role,x,y-h*.21,h*.83,p.dir,Actors.outfit(s));
      else Actors.draw(g,p.role,x,y,h,p.pose,p.dir,t,null,Actors.outfit(s));
    }]);
    if(!zen)labels.push({x,y:y-h-26,name:p.name,mood:p.mood});
  }
}
function height(place,y){
  if(place==='brook'&&y<540)return y<420?78+(y-303)*.53:145+(y-420)*.37;
  return place==='cottage'?256+(y-560)*.29:185+(y-500)*.245;
}
function label(g,p,t){
  const active=!!p.mood,txt=active?sayings[p.mood]:p.name;
  g.save();g.textAlign='center';g.textBaseline='middle';
  g.font='bold '+(active?26:20)+'px "PingFang SC","Microsoft YaHei",sans-serif';
  const size=Math.min(78,g.measureText(txt).width)+22,h=active?39:31;
  const x=clamp(p.x,size/2+4,1596-size/2),y=p.y-(active&&!reduced.matches?5*Math.sin(t*3):0);
  g.lineWidth=h;g.lineCap='round';g.strokeStyle=active?'#fff7db':'#183d39ce';
  g.beginPath();g.moveTo(x-(size-h)/2,y);g.lineTo(x+(size-h)/2,y);g.stroke();
  g.fillStyle=active?colors[p.mood]:'#fff9dd';g.fillText(txt,x,y+1,78);
  g.restore();
}
function light(s,g,t){
  const c=live;if(!c)return;
  const at=now();
  if(s.place==='lake'){
    g.save();
    const moving=!reduced.matches;
    for(const [i,boat] of c.lights.entries()){
      const age=(boat.age+at-c.received)/1000;
      if(age>=30)continue;
      const col=[0,95,-230,222,-129,306][i];
      const x=clamp(852+(boat.x-790)*.155+col+(moving?age+6*Math.sin(age*.55):0),540,1290);
      // 天鹅一家从近水穿过，纸船放在远一点的水面，合影时给它们留条路。
      const y=338-i%3*6-(moving?Math.min(age,25)*.27+2*Math.sin(t*2+i):0);
      g.globalAlpha=clamp((30-age)/3);
      glow(g,x,y-17,49,'#ffbb42b3');
      for(let j=0;j<5;j++)oval(g,x+3*Math.cos(j+t),y+3+j*4,14-2*j,1.4,'#ffe280ad');
      Produce.draw(g,'paperBoat',3,x,y,58,41);
      glow(g,x,y-23,14,'#fff6b5cf');
    }
    const remaining=(c.until-at)/1000;
    if(remaining>0){
      g.globalAlpha=clamp(Math.min(remaining,15-remaining)*3,.1,1);
      const blue=g.createLinearGradient(0,0,0,300);
      blue.addColorStop(0,'#102348bd');blue.addColorStop(1,'#34558200');
      g.fillStyle=blue;g.fillRect(0,0,1600,300);
      g.lineCap='round';g.lineWidth=2.5;
      for(let i=0;i<14;i++){
        const u=moving?((15-remaining)*.50+i*.391)%1:(i*.391)%1;
        const x=385+(i*319)%1010-u*195,y=-10+u*216;
        const tail=g.createLinearGradient(x,y,x+124,y-72);
        tail.addColorStop(0,'#fffed9');tail.addColorStop(1,'#fef8bd00');
        g.globalAlpha=Math.min(1,remaining*2)*Math.sin(Math.PI*u);
        g.strokeStyle=tail;g.beginPath();g.moveTo(x,y);g.lineTo(x+124,y-72);g.stroke();
        glow(g,x,y,14,'#fff5a5ed');oval(g,x,y,2.8,2.8,'#ffffed');
      }
    }
    g.restore();
  }
  for(const p of labels)label(g,p,t);
}
function create(context,getState){
  ui=context;state=getState;
  refresh();
  window.addEventListener('hashchange',()=>{hint='';refresh();if(root()&&!live&&!pending)meet()});
  window.addEventListener('pagehide',leave);
  document.addEventListener('visibilitychange',()=>{
    const c=live;if(!c)return;
    if(document.hidden){
      clearTimeout(c.timer);c.away=true;
    }else if(now()-c.received>=15000){
      disconnected('在后台停了一会儿，已离场。可以重新加入还开着的房间。');
    }else{
      ui.flash('回来了，正在重新碰面。',1500);schedule(c,0);
    }
  });
  return {meet};
}
window.Reunion={create,paint,light,refresh,leave,active:()=>!!(live||pending),pose:value=>{pose=value}};
})();

;
// 湖岸、牧场和山坡都使用绘本坐标。可点的地物与实际绘制用同一组位置。
(() => {
'use strict';
const F=Farm,R=Ranch,L=Lake,T=Terrace,{oval,glow,ring}=Air;
const yards=[131,385,637,963,1215,1469],walls=[176,395,637,943,1198,1420];
const shops=['dairy','loom','bakery','patisserie','pavilion','fountain','pergola'];
const storefronts=[127,351,575,800,1025,1249,1473];
const shopY=[442,423,441,448,421,440,461],wallY=[268,283,254,265,291,277];
const swatches={dawn:'#dc6546',sky:'#5baacf',wheat:'#ffcc61'};
let roost=null,changeAt=-100,street=false,hits=[],sailing=null,festival=false;
const reset=()=>{roost=null;changeAt=-100;street=false;festival=false;hits=[];sailing=null};
const toggle=()=>{street=!street;hits=[]};
const draw=(g,k,x,y,w,h=w)=>Produce.draw(g,k,3,x,y,w,h);
const plot=(w,i)=>w?[i%2?1159:441,438+Math.floor(i/2)*156]:[[340,800,1260][i%3],i<3?507:712];
function signs(s,list){
  const add=(kind,arg,label,icon,x,y,fx,fy,rect)=>{
    list.push({kind,arg,key:kind+'-'+arg,label,icon,x,y,fx,fy,rect});
  };
  if(s.place==='kingdom'||s.place==='throne')return;
  if(s.place==='lake'){
    list.find(p=>p.kind==='lake').label=L.stage(s)?L.party(s)?'星光晚会':'船屋':'打开船屋';
    if(!s.lake.opened)list.pop();
  }
  if(s.place==='ranch'){
    if(!street){
      list.push({kind:'warehouse',arg:'',key:'warehouse-',label:'',icon:Warehouse.icon(s),x:806,y:235,fx:796,fy:498,rect:[720,182,882,358]});
    }
    if(street){
      const back=list[0];list.length=0;
      list.push(back);
      add('street','','回牧场','cow',747,149,786,532,[650,77,890,180]);
      add('workshop','','工坊订单','journal',1203,156,1202,542,[1090,80,1340,185]);
      add('mill','','磨饲料','handmill',405,166,442,566,[325,93,497,206]);
      shops.forEach((k,i)=>{
        const x=storefronts[i],q=Workshop.plans[k];
        add('shopfront',k,Workshop.built(s,k)?'':q.name,k,x,285+(i%2)*65,x,536,[x-98,247,x+98,452]);
      });
    }else{
      list.find(p=>p.kind==='castle').label=s.ranch.name;
      R.ids.forEach((k,i)=>{
        const x=yards[i],house=R.animals[k].house;
        add('pen',k,!i&&!R.level(s,k)?'鸡舍':'',k+'House',x,365,x,528,[x-95,328,x+95,499]);
      });
    }
  }
  if(s.place==='terrace'||s.place==='wheat'){
    const w=s.place==='wheat';
    for(let i=0;i<6;i++){
      const [x,y]=plot(w,i),d=w?273:183;
      const ripe=w?Wheat.stage(s,i)===3:s.terrace.rows[i].some(p=>p&&T.stage(s,p)===3);
      const next=w?Wheat.open(s):s.terrace.open;
      const label=ripe?'收获':i===next?(w?'开垦':'开地'):i===0&&!w&&!s.terrace.rows[0].some(Boolean)?'种点什么':'';
      add(w?'furrow':'field',String(i),label,w?'wheat':T.ids[i],x,y-71,w?i%2?850:747:x,y+(w?10:78),[x-d,y-84,x+d,y+51]);
    }
  }
}
function hit(s,x,y){
  if(s.place!=='ranch')return;
  const h=hits.find(a=>Math.abs(x-a.x)<a.w&&y>a.y-a.h&&y<a.y+9);
  return h&&[h.kind,h.id];
}
function stroke(g,x,y,u,v,color,width=2){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function pennant(g,x,y,w,h,c,t){
  g.save();g.translate(x,y);g.beginPath();g.moveTo(0,0);
  const a=4*Math.sin(t*2+x*.02);g.quadraticCurveTo(w*.4,3+a,w,a-3);
  g.lineTo(w*.75,h*.47+a);g.lineTo(w,h+a);g.quadraticCurveTo(w*.5,h+3+a,0,h);
  g.fillStyle=c;g.fill();g.strokeStyle='#53391d72';g.lineWidth=1;g.stroke();g.restore();
}
function toast(g,x,y,k){
  oval(g,x,y,21,21,'#ffefcafa');oval(g,x,y,19,19,'#fffbdf');
  draw(g,k,x,y+14,31,29);
}
function inset(g,k,x,y,size,opacity=.24){
  g.save();g.globalAlpha=opacity;g.translate(x,y+3);g.scale(1,-.32);draw(g,k,0,0,size);g.restore();
  ring(g,x,y,size*.5,.33,.088);draw(g,k,x,y,size);
}
const boatX=t=>876+222*Math.cos((t-(sailing??t))*.18);
function water(s,g,t,bench){
  g.save();
  g.beginPath();g.moveTo(516,292);g.lineTo(1389,292);g.lineTo(1362,496);g.lineTo(938,531);
  g.lineTo(922,406);g.lineTo(825,406);g.lineTo(683,512);g.lineTo(572,481);g.closePath();g.clip();
  Air.water(g,s,t,497,282,911,247,187);
  g.restore();
  const dx=Math.cos(t*.105),direction=dx>0?1:-1;
  const x=936-279*Math.sin(t*.105),y=370+13*Math.cos(t*.21);
  for(let i=3;i>=0;i--){
    const u=x+(i?direction*(40+32*i):0),v=y+(i?7*Math.sin(i+t*1.1):0);
    g.save();g.translate(u,v);g.scale(direction,1);
    for(let j=0;j<2;j++){
      const p=(t*.68+j*.5+i*.4)%1;ring(g,(i?27:54)*p,2,(i?14:36)+15*p,.36*(1-p),.14);
    }
    inset(g,i?'cygnet':'swan',0,0,i?26:76);g.restore();
  }
  if(bench!=='boat')sailing=null;
  if(!s.lake.opened)return;
  if(bench==='boat'&&sailing===null)sailing=t;
  const moving=bench==='boat',bx=moving?boatX(t):1072,by=(moving?397:512)+2.6*Math.sin(t*1.6);
  g.save();g.translate(bx,by);
  oval(g,0,1,110,9,'#163f5059');
  inset(g,'boat',0,0,245,.14);
  if(moving){
    g.save();g.beginPath();g.moveTo(-91,-250);g.lineTo(102,-250);
    g.lineTo(102,-67);g.quadraticCurveTo(0,-41,-91,-66);g.clip();
    Actors.sit(g,s.role,25,-76,122,-1,Actors.outfit(s));
    Actors.draw(g,'dog',-42,-50,76,'work',1,t);
    g.restore();
    ring(g,0,0,123+Math.sin(t)*7,.56,.11);
  }
  if(F.night(s)>.1)glow(g,-109,-34,47,'#ffb92fc3');
  g.restore();
}
function shore(s,list,g,t,shade){
  const n=L.stage(s);
  if(n>0){
    draw(g,'tulips',472,558,78);
    draw(g,'jar',226,434,39,60);
    draw(g,'sign',144,612,108);
  }
  if(n>=2){
    g.lineCap='round';
    for(const [x,y] of [[728,491],[783,452],[831,434]]){
      stroke(g,x,y,x,y-44,'#52331e',11);stroke(g,x,y,x,y-44,L.timber(s),7);
    }
    for(const [i,j] of [[728,783],[783,831]]){
      const a=i===728?448:409,b=j===783?409:390;
      stroke(g,i,a,j,b,'#604230',12);stroke(g,i,a-1,j,b-1,L.timber(s),8);stroke(g,i,a-4,j,b-4,'#fff1cc8c');
    }
  }
  if(n>=5){
    for(let j=0;j<2;j++){
      // 山坡开始施工后把彩旗挂高，给远处的钟塔和城门留出视线。
      const top=u=>s.crown?.parts?.length?
        [56+1510*u,-48+Math.sin(u*Math.PI)*83+j*8+4*Math.sin(u*12+t)]:
        [408+1085*u,158+Math.sin(u*Math.PI)*64+j*9+5*Math.sin(u*12+t)];
      const a=top(0);g.strokeStyle='#715538';g.lineWidth=2;g.beginPath();g.moveTo(...a);
      for(let i=1;i<=48;i++)g.lineTo(...top(i/48));g.stroke();
      if(!j)for(let i=1;i<=17;i++){
        const [x,y]=top(i/18),v=4*Math.sin(t*2+i);
        g.beginPath();g.moveTo(x-17,y);g.lineTo(x+17,y);g.lineTo(x+v,y+35+v);g.closePath();
        g.fillStyle=L.flags(s)[i%3];g.fill();g.strokeStyle='#654a2b7f';g.stroke();
      }
    }
  }
  list.push([605,()=>{shade(1350,606,119,15);draw(g,'seat',1350,609,212)}]);
  if(n>=3)list.push([613,()=>{
    shade(1171,609,98,21);draw(g,'feast',1171,620,183);draw(g,L.dish(s),1171,567,65);
  }]);
  shade(689,556,42,9);draw(g,'scope',685,557,126,146);
}
function shoreLight(s,g,t,bench){
  const n=L.stage(s),a=F.night(s);
  g.save();g.globalCompositeOperation='screen';
  const lamp=(x,y,r,c,w=3)=>{
    glow(g,x,y,r,c+'d6');oval(g,x,y,w,w*1.2,'#ffedaa');oval(g,x,y,w*.58,w*.74,'#fffbe3');
  };
  if(a>.01){
    g.globalAlpha=a;
    const f=Math.sin(t*.63),x=1259,y=197;
    const beam=g.createLinearGradient(x,y,x-355,y+80);
    beam.addColorStop(0,'#ffdf9399');beam.addColorStop(1,'#ffe4a000');
    g.beginPath();g.moveTo(x,y);g.lineTo(x-421,y+95*f-57);g.lineTo(x-421,y+95*f+53);g.fillStyle=beam;g.fill();
    lamp(x,y,51,'#ffe79c',6);
    for(let i=0;i<21;i++)oval(g,x+Math.sin(i+.52*t)*5,301+i*4.5,8+5*Math.cos(t+i),1.25,'#ffe79c94');
    if(n){lamp(319,285,99,'#ffa845',11);lamp(224,413,61,'#ffb128',6)}
    for(const [x,y] of [[865,217],[897,216],[742,238],[640,214],[1034,249]])lamp(x,y,14,'#ffb75e',2);
  }
  if(n>=4){
    g.globalAlpha=.15+.85*a;
    for(const [x,y] of [[727,449],[783,409],[831,390],[867,478],[1142,520],[1291,472],[394,369]])lamp(x,y,63,L.light(s),5);
    if(L.party(s))for(let i=0;i<14;i++){
      const x=532+(i*115+t*7)%799,y=317+Math.sin(i*5.7+t*.4)*13;
      g.globalCompositeOperation='source-over';draw(g,'paperBoat',x,y,34);
      g.globalCompositeOperation='screen';lamp(x,y-12,43,L.light(s));
    }
  }
  if(L.party(s))for(const x of [510,644,790,943,1090])glow(g,x,x===790?525:485,123,'#ffb15b73');
  g.restore();
}
function orchard(s,g,x,y,w){
  draw(g,['greenTree','redTree','snowTree','blossom'][F.season(s.day)],x,y,w);
}
// 草丛、石埂只在换季或地块变化时重画。种子固定在地面坐标上，缩放、转身都不会换位置。
let bank=null,bankKey='';
function landscape(s,g,key,paint){
  const season=F.season(s.day),tag=key+'-'+season+'-'+s.weather;
  if(!bank){bank=document.createElement('canvas');bank.width=1600;bank.height=660}
  if(bankKey!==tag){
    const c=bank.getContext('2d');
    c.clearRect(0,0,1600,660);c.save();c.translate(0,-180);c.lineCap='round';c.lineJoin='round';
    paint(c,season);c.restore();bankKey=tag;
  }
  g.drawImage(bank,0,180);
}
function flecks(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function patch(g,x,y,w,h,color,angle=0){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(w,h);
  const r=g.createRadialGradient(0,0,0,0,0,1);
  r.addColorStop(0,color);r.addColorStop(.54,color+'b0');r.addColorStop(1,color+'00');
  g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore();
}
function shadow(s,g,x,y,w,h){
  const wet=s.weather==='rain',night=F.night(s),sun=wet?0:(1-night)*Math.cos(s.minute*Math.PI/1440);
  const tone=F.season(s.day)===2?'#455875':'#43321e';
  g.save();g.globalAlpha*=wet?.26:.43;
  patch(g,x+sun*w*.44,y+2,w*1.35,h*1.53,tone,.21*sun);
  g.globalAlpha*=1.35;patch(g,x,y-1,w*.89,h*.64,tone);g.restore();
}
function beam(g,x,y,x2,y2,w){
  stroke(g,x,y,x2,y2,'#63462e',w+2);stroke(g,x,y,x2,y2,'#ac7850',w);
  stroke(g,x-1,y-w*.24,x2-1,y2-w*.24,'#efc693',w*.23);
}
function rail(g,x,y,n,dy=0){
  const count=Math.ceil(n/72);
  for(let j=0;j<=count;j++){
    const u=x+n*j/count,b=y+dy*j/count+Math.sin(j*2.5+x)*2;
    if(j)for(const a of [13,31])beam(g,u-n/count,b-a-dy/count,u,b-a,6);
    beam(g,u,b,u+Math.sin(u)*2,b-40,8);
    oval(g,u,b-41,4.8,2,'#f7d6a8');oval(g,u,b-30,1.4,1.4,'#644129');
  }
}
function stone(g,x,y,w,h,light){
  const r=flecks((x*719+y*81)|0);
  g.save();g.translate(x,y);g.rotate((r()-.5)*.28);
  g.beginPath();
  for(let i=0;i<9;i++){
    const a=i*.698+1.21,k=.83+r()*.25;
    g.lineTo(w*Math.cos(a)*k,h*Math.sin(a)*k);
  }
  g.closePath();g.lineWidth=1.2;g.strokeStyle='#6a523e';g.stroke();
  const fill=g.createLinearGradient(-w*.28,-h,w*.25,h);
  fill.addColorStop(0,light?'#eee0b9':'#d5c6a9');fill.addColorStop(.4,light?'#c8a57b':'#b39f81');
  fill.addColorStop(.5,light?'#ad8f6f':'#8a7d72');fill.addColorStop(1,'#625345');
  g.fillStyle=fill;g.fill();
  for(let i=0;i<7;i++)oval(g,(r()-.5)*w*1.37,(r()-.5)*h*1.4,w*r()*.2+.3,h*.12,i%3?'#5a452943':'#fff2bb73');
  g.restore();
}
const greens=[
  ['#4b6329','#647d34','#8f9e3b','#bac343','#e4d563'],
  ['#754424','#9a662e','#c17a31','#d99029','#f6bf43'],
  ['#544b4a','#6d7979','#88a09f','#c7d8df','#fffefa'],
  ['#466531','#5e893a','#91ab4a','#adc954','#cfe069']
];
function thicket(g,season,x,y,w,h,flowers=0){
  const rand=flecks((x*29+y*17)|0),colors=greens[season];
  g.save();g.globalAlpha=.43;patch(g,x,y,w*1.35,h*.39,season===2?'#53687b':'#4b501c');g.restore();
  // 小丘分几层点叶，亮叶面朝上，草根盖住每座房子的下沿。
  for(let j=0;j<7;j++){
    const a=(j-3)/3,b=x+a*w*.78,t=h*(.62+.38*rand())*(1-a*a*.48);
    oval(g,b,y-t*.41,w*.24,t*.55,colors[1]);
    for(let i=0;i<43;i++){
      const u=rand()*2-1,v=rand()*Math.sqrt(1-u*u),r=Math.min(w*.14,2+t*.19)*(.54+.46*rand());
      const xx=b+u*w*.25,yy=y-t*v;
      const k=Math.max(0,Math.min(4,Math.floor(v*3+rand()*2.3)));
      oval(g,xx,yy,r,r*.52,colors[k],(rand()-.5)*2.6);
      if(k>=3&&i%3===0)oval(g,xx,yy-1,r*.7,r*.16,'#fffcd675');
      if(season!==2&&flowers&&i%17===1&&v>.3){
        const tint=['','#fff6ce','#ef8460','#ab8ccf'][flowers];
        for(let f=0;f<5;f++)oval(g,xx+2*Math.cos(f*1.26),yy+2*Math.sin(f*1.26),1.9,1.8,tint);
        oval(g,xx,yy,1.5,1.5,'#f7b233');
      }
    }
  }
}
function verge(g,season,x,y,w,h,n){
  const rand=flecks((x*13+y*8)|0);
  for(let i=0;i<n;i++){
    const u=2*rand()-1,a=x+w*u,b=y+h*(rand()-.5)*Math.sqrt(1-u*u);
    if(i%9===5){
      stone(g,a,b,3+rand()*8,2+rand()*3,i%2);continue;
    }
    for(let j=-2;j<=2;j++){
      const k=rand()*11+3;
      stroke(g,a,b,a+j*(1+rand()*3),b-k,greens[season][i%2?2:1],1.5);
      if(i%5===0&&season!==2)oval(g,a+j*2,b-k,2.2,1.4,i%4?'#fff3ba':'#eda936');
    }
  }
}
function pool(g,x,y,w,h,ice){
  const rand=flecks(x+y);
  const water=g.createLinearGradient(0,y-h,0,y+h);
  water.addColorStop(0,ice?'#95b4c3':'#486233');water.addColorStop(.27,ice?'#b9d0d9':'#48888a');
  water.addColorStop(.72,ice?'#d8e5e4':'#79b2ad');water.addColorStop(1,ice?'#ebf4f4':'#b4b86c');
  const shore=[];
  g.save();g.beginPath();
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30,r=1+.038*Math.sin(a*5+x)+.025*Math.cos(a*3+y);
    const p=[x+Math.cos(a)*w*r,y+Math.sin(a)*h*r];shore.push(p);g.lineTo(...p);
  }
  g.closePath();g.strokeStyle=ice?'#f8f5ed':'#806538';g.lineWidth=9;g.stroke();g.fillStyle=water;g.fill();g.clip();
  for(let i=0;i<170;i++)oval(g,x+(rand()-.5)*w*2,y+(rand()-.5)*h*2,2+rand()*16,.3+rand(),i%3?'#f3ffe14d':'#23535549');
  g.restore();
  shore.forEach(([a,b],i)=>{
    if(i%4)stone(g,a,b,4+rand()*7,3+rand()*4,i%2);
    if(h>50&&(i%14<4||i<3))for(let j=0;j<6;j++){
      const q=a+rand()*21-10,v=b+3-26*rand(),u=q+rand()*12-6;
      stroke(g,q,b+4,u,v,ice?'#9e8c63':j%2?'#8ca13f':'#616129',2);
      if(!j)stroke(g,u,v,u+1,v-7,'#8c4929',3);
    }
  });
}
function mark(s,g,k,x,y,scale=1){
  shadow(s,g,x,y,37*scale,7);
  g.save();g.translate(x,y);g.scale(scale,scale);
  beam(g,0,0,0,-57,8);
  oval(g,0,-46,31,28,'#704828');oval(g,0,-48,29,26,'#c19755');oval(g,0,-48,26,23,'#ffebbd');
  draw(g,k,0,-29,41,36);g.restore();
}
function planted(g,k,x,y,w,h=w,flip=false){
  g.save();g.translate(x,y);if(flip)g.scale(-1,1);draw(g,k,0,0,w,h);g.restore();
}
function meadow(s,g){
  landscape(s,g,'ranch-'+street,(c,season)=>{
    const r=flecks(3731);
    for(const [x,y,w,h] of [[42,282,176,46],[339,294,142,33],[620,261,158,34],[999,285,157,44],[1234,282,181,33],[1493,251,195,48]]){
      rail(c,x-w*.66,y-8,w*1.23,9);thicket(c,season,x,y,w,h,x%3);
    }
    for(const x of [215,543,970,1329]){
      verge(c,season,x,315+r()*29,126,22,15);
      thicket(c,season,x,303+r()*63,52+r()*38,32,1);
    }
    if(street){
      for(let i=0;i<72;i++){
        const x=17+i*22;
        stone(c,x,455+7*Math.sin(x*.012),11+r()*3,4+r()*2,i%3);
      }
      for(const [x,y,w] of [[76,738,115],[1245,798,160],[1542,707,91],[316,771,120]]){
        verge(c,season,x,y,w*1.2,71,30);thicket(c,season,x,y,w,49,x%3+1);
      }
    }else{
      for(const [i,x] of yards.entries()){
        const y=houseY[i],a=i%2?1:-1;
        if(i!==4)rail(c,x-110,y-16,221,a*12);
        const u=x+a*89;
        thicket(c,season,u,y+6,50,47+i%3*7,i%4);verge(c,season,x,y+14,119,33,30);
      }
      pool(c,1220,638,116,68,season===2);
      for(const [x,y,w,n] of [[60,650,55,2],[280,753,45,1],[503,621,35,1],[632,795,86,3],
        [1080,760,58,1],[1112,695,24,3],[1301,580,31,1],[1546,712,61,2]]){
        verge(c,season,x,y,w*1.2,48,15);thicket(c,season,x,y,w,27,n);
      }
      rail(c,192,816,174,-13);rail(c,1267,803,117,11);
    }
  });
}
// 先排出每个牧栏内互不拥挤的落脚点。增加动物时不重新排列原来的伙伴。
const houseY=[479,443,471,459,451,481];
const grazing=yards.map((x,i)=>{
  const rand=flecks(114+197*i),spots=[];
  for(let j=0;j<15;j++){
    let best=-1,position;
    for(let n=0;n<46;n++){
      const u=x+(rand()-.5)*188+(i===2?-12:i===3?32:0),v=548+rand()*225;
      let gap=spots.length?Infinity:1-Math.hypot(u-x,(v-596)*.6)/200;
      for(const [a,b] of spots)gap=Math.min(gap,Math.max(Math.abs(a-u)*.78,Math.abs(b-v)));
      if(i===3&&u<974&&v>571&&v<702)continue;
      if(gap>best){best=gap;position=[u,v]}
    }
    spots.push(position);
  }
  return spots;
});
function flock(s,list,g,t,zen,id,i,night){
  const x=yards[i],herd=R.family(s,id),bird=id==='hen'||id==='duck';
  const base=[53,81,79,102,56,77][i],crowd=herd.length;
  herd.forEach((a,j)=>{
    const adult=R.grown(s,a),r=F.chance(i+19,a.id+45),r2=F.chance(35,a.id+400);
    const [px,py]=grazing[i][j],depth=.88+(py-540)*.00087;
    const w=base*(adult?1:.67)*depth*(1.01+r*.12)*Math.min(1.29,2.1/Math.sqrt(crowd));
    const cycle=12+r*9,phase=(t+r2*cycle)%cycle,step=phase/cycle*2,side=step<1?1:-1;
    const f=Air.clamp((step%1)*3),ease=f*f*(3-2*f);
    let d=side*(r>.5?1:-1),u=px+(ease-.5)*d*(crowd>6?12:28),b=py+Math.sin(f*Math.PI)*2;
    let alpha=1,walk=f<1;
    if(bird||id==='pig'){
      const progress=Air.clamp((t-changeAt-j*.35)/.95);
      const home=night?progress:1-progress;
      if(home>=1)return;
      if(home>0){
        d=(x>u?1:-1)*(night?1:-1);
        u+=(x-u)*home;b+=(houseY[i]-13-b)*home;walk=true;alpha=Air.clamp((1-home)*5);
      }
    }
    const onWater=id==='duck'&&F.season(s.day)!==2&&((u-1220)/113)**2+((b-638)/68)**2<.88;
    const h=w*(id==='pig'||id==='cow'?.76:id==='alpaca'?1.23:1);
    hits.push({kind:'herd',id:a.id,x:u,y:b,w:w*.5+6,h:h+5});
    list.push([b,()=>{
      g.save();g.globalAlpha=alpha;
      if(onWater)ring(g,u,b,w*.66,.78,.18);
      else shadow(s,g,u,b,w*.44,w*.092);
      if(id==='pig'||id==='hen'){
        const mood=walk?'walk':phase%5<2?'work':'idle';
        Actors.draw(g,id==='hen'&&!adult?'chick':id,u,b,h,mood,d,t+17*r2);
      }else{
        let k=adult?id:({duck:'duckling',alpaca:'cria',cow:'calf',sheep:'lamb'})[id];
        if(adult&&(id==='sheep'||id==='cow'))k+=night||phase>cycle*.87?'Rest':!walk&&phase<cycle*.46?'Eat':'';
        g.save();
        if(onWater){g.beginPath();g.rect(u-w,b-h*1.6,w*2,h*1.6);g.clip()}
        const y=b+(onWater?w*.18:0);
        planted(g,k,u,y,w,w*1.25*(1+.009*Math.sin(t*(1.8+r)+r*7)),d>0);
        if(k==='alpaca'&&a.id%3!==0){
          const x=u+d*w*.255,v=y-w*.8,col=['#427c82','#d35430','#9c587b','#ca962c'][a.id%4];
          stroke(g,x-w*.12,v-2,x+w*.12,v,col,w*.063);
          oval(g,x+d*w*.08,v+2,w*.045,w*.05,'#ffcf6d');
        }
        g.restore();
        if(onWater)oval(g,u,b,w*.34,1.5,'#e7f9e5cf');
      }
      if(!zen&&adult&&R.available(s,a)&&crowd<=3&&!walk)toast(g,u,b-h-11,R.animals[id].product);
      g.restore();
    }]);
  });
}
function estate(s,list,g,t,zen,shade){
  meadow(s,g);
  // 让出山谷中间的视线，树只栽在地界交接处。
  for(const [x,y,z] of [[17,305,203],[89,285,105],[413,299,132],[1116,277,109],[1521,312,178],[1612,313,240]]){
    shadow(s,g,x,y,z*.37,11);orchard(s,g,x,y,z);
  }
  for(let i=0;i<(street?shops.length:6);i++){
    const x=street?storefronts[i]:walls[i],k=street?shops[i]:R.castle(s)[i];
    const y=street?shopY[i]:wallY[i];
    if(k&&(!street||Workshop.built(s,k))){
      const h=street?[198,221,184,224,181,169,188][i]:k==='hall'?252:k==='tower'||k==='chapel'?225:186;
      shadow(s,g,x,y-4,h*.46,h*.085);draw(g,k,x,y,h,h);
      const grade=Tiers.level(s,k);
      if(grade>=2&&i%3===1)draw(g,'windowBox',x-46,y+11,59,40);
      if(grade>=3&&i%2===0)draw(g,'brassLamp',x+48,y-43,26,43);
      if(grade>=4&&['hall','inn','patisserie'].includes(k))draw(g,'seal',x+19,y-h*.49,30,30);
      hits.push({kind:street?'shopfront':'castlePlan',id:k,x,y,w:h*.46,h});
      if(!zen&&(street?Workshop.ready(s,k):R.ready(s,k)))toast(g,x+57,y-112+3*Math.sin(t*2+i),street?'basket':'hamper');
      if(street&&k==='fountain')for(let j=0;j<18;j++){
        const q=(t+j*.18)%1;
        oval(g,x+Math.sin(17*j)*53*q,y-40-120*q*(1-q),2,3,'#ebfbffdc');
      }
    }else if(street)mark(s,g,k,x,y,.94);
    else if(i===1||i===4){shadow(s,g,x,y,45,9);draw(g,i===1?'hay':'wagon',x,y,i===1?88:143)}
    if(!street&&R.complete(s)&&k==='hall'){
      stroke(g,x-94,y,x-94,y-146,'#704421',4);
      pennant(g,x-94,y-145,48,32,swatches[s.ranch.flag],t);
    }
  }
  if(street){
    list.push([634,()=>{shadow(s,g,330,634,67,14);draw(g,'handmill',330,635,121)}]);
    hits.push({kind:'shopfront',id:'windmill',x:330,y:636,w:66,h:119});
    for(const [x,y] of [[180,761],[1158,735]]){
      list.push([y,()=>{shadow(s,g,x,y,42,9);draw(g,'lamppost',x,y,86,180)}]);
    }
    list.push([683,()=>{shadow(s,g,1379,681,91,16);draw(g,'wagon',1379,683,167)}]);
    return;
  }
  const n=s.charter.length;
  if(n>=5)for(const x of [721,882])draw(g,'tower',x,318,89,171);
  shadow(s,g,800,334,Warehouse.level(s)===1?42:76,13);
  draw(g,Warehouse.icon(s),800,334,Warehouse.level(s)===1?74:145);
  if(n>=6)draw(g,'seal',800,266,43);
  if(n>=1)draw(g,'basket',877,377,57);
  if(n>=2)draw(g,'wagon',730,382,113);
  if(n>=3){stroke(g,727,345,727,181,'#624027',4);pennant(g,727,183,49,27,'#5c98b7',t)}
  if(n>=4)for(const x of [671,933])draw(g,'rose',x,367,75);
  const night=F.roosting(s);
  if(roost!==night){changeAt=roost===null?-100:t;roost=night}
  for(const [i,id] of R.ids.entries()){
    const x=yards[i],y=houseY[i],level=R.level(s,id);
    if(!R.penOpen(s,id)){
      if(id==='sheep')draw(g,'hay',x-50,y+4,64);
      if(id==='cow')draw(g,'trough',x+46,y+15,72);
      if(!zen)mark(s,g,id+'House',x,y+9,1.05);
      continue;
    }
    const size=124+level*16;
    shadow(s,g,x,y-5,size*.5,19);draw(g,id+'House',x,y,size,size);
    if(level>2&&i===0)draw(g,'hay',x+88,y+6,70);
    if(level>2&&i===2)draw(g,'basket',x-74,y+3,49);
    if(level>3&&i===3)draw(g,'milk',x+76,y+5,41);
    if(level>3&&i===5)draw(g,'windowBox',x+72,y+9,55);
    if(level>4&&(i===0||i===5)){
      stroke(g,x-76,y-75,x-76,y-175,'#63422d',4);
      pennant(g,x-76,y-175,44,28,swatches[s.ranch.flag],t);
    }
    const bowl=s.granary[id];
    if(bowl?.length||s.granary[id+'Meal']){
      const u=x+(i?-65:58);
      shadow(s,g,u,y+20,34,7);draw(g,'trough',u,y+20,66);
      draw(g,bowl?.[0]||s.granary[id+'Meal'],u,y+8,32,24);
    }
    flock(s,list,g,t,zen,id,i,night);
  }
  hits.sort((a,b)=>b.y-a.y);
  if(R.party(s))list.push([742,()=>{shade(804,739,152,25);draw(g,'feast',803,753,265)}]);
}
// 各畦保留原来的投影中心和左右两个种植位。石埂、松土、水池和葡萄架按实种作物生成。
function ledge(g,season,s,i){
  const [x,y]=plot(false,i),rand=flecks(680+i*93),row=s.terrace.rows[i],wet=row.some(p=>p?.watered);
  const rim=(u,f)=>y+f*(44+7*Math.cos(u*.016+i*3))+2*Math.sin(u*.1);
  if(!T.opened(s,i)){
    verge(g,season,x,y+1,173,76,52);
    for(let j=0;j<3;j++){
      const a=x+Math.sin(19*i+j*9)*144,b=y+rand()*42-24;
      thicket(g,season,a,b,28+rand()*29,14+rand()*21,(j+i)%4);
    }
    return;
  }
  shadow(s,g,x,y+40,166,24);
  g.save();g.beginPath();
  for(const side of [-1,1])for(let j=0;j<=36;j++){
    const a=(18-j)*9*side;
    g.lineTo(x+a*(side===1?1.1:.95),rim(a,side));
  }
  g.closePath();
  const soil=g.createLinearGradient(x,y-44,x,y+47);
  soil.addColorStop(0,wet?'#66422c':'#8e5c36');soil.addColorStop(1,wet?'#9b6541':'#be8650');
  g.fillStyle=soil;g.fill();g.strokeStyle='#6e5439';g.lineWidth=6;g.stroke();g.clip();
  for(let j=0;j<4;j++){
    const h=y+j*21-33;
    g.beginPath();g.moveTo(x-180,h);g.quadraticCurveTo(x+25,h+12*Math.cos(i+j),x+180,h+5);
    g.strokeStyle='#522c2359';g.lineWidth=7;g.stroke();
  }
  for(let j=0;j<820;j++){
    const a=x+rand()*369-185,b=y+rand()*100-50,r=1+rand()*4;
    oval(g,a,b,r,r*.44,j%3?'#5f30194f':'#ffcf8370',rand()-.5);
  }
  g.restore();
  for(const side of [-1,1]){
    for(let j=0;j<18;j++){
      const a=j*20-170,z=rim(a,side),u=x+a*(side===1?1:.89);
      if(side===1)stone(g,u,z+8,12+rand()*4,6+rand()*4,j%2);
      stone(g,u,z,10+rand()*4,5+rand()*4,j%3);
      if(season===2)oval(g,u,z-5,10+rand()*3,3.5,'#f8faf1');
    }
    for(let j=1;j<7;j++)stone(g,x+side*(150+j*4),y-46+j*13,9+rand()*3,8+rand()*3,j%3);
    verge(g,season,x+side*177,y+42,30,24,16);
    thicket(g,season,x+side*(113+rand()*52),y+54,24+rand()*20,13+rand()*16,(i+(side>0?1:0))%4);
  }
  const both=id=>row.every(p=>p?.id===id);
  if(both('lotus'))pool(g,x,y+1,151,35,false);
  for(let j=0;j<2;j++){
    const p=row[j],u=x+(j?81:-81);
    if(!p)continue;
    const k=T.stage(s,p);
    if(p.id==='lotus'&&!both('lotus'))pool(g,u,y,70,33,false);
    if(p.id==='grape'&&k>0){
      for(const a of [-69,69])beam(g,u+a,y+12,u+a,y-108,6);
      beam(g,u-79,y-100,u+79,y-100,6);
      if(k>=2)for(const a of [-58,52])thicket(g,0,u+a,y-88,36,23,0);
    }
    if(p.id==='rose'&&k>=2){
      const a=j?1:-1;
      g.beginPath();g.moveTo(u-63,y+5);g.bezierCurveTo(u-62,y-150,u+72,y-150-a*17,u+63,y+5);
      g.strokeStyle='#775036';g.lineWidth=5;g.stroke();
      thicket(g,0,u+54*a,y+21,43,44,1);
    }
    if(k===3&&p.id==='pumpkin'){
      for(let z=0;z<11;z++){
        const a=u+(j?1:-1)*(42+z*3),b=y+16+Math.sin(z*.5)*12;
        oval(g,a,b,9,5,z%2?'#83a243':'#697b33',z);
      }
    }
  }
}
function terrace(s,list,g,t,zen){
  const signature=s.terrace.rows.flat().map(p=>p?p.id+T.stage(s,p)+p.watered:'').join('/');
  landscape(s,g,'terrace-'+s.terrace.open+signature,(c,season)=>{
    for(let i=0;i<6;i++)ledge(c,season,s,i);
  });
  for(let i=0;i<6;i++){
    const [x,y]=plot(false,i),row=s.terrace.rows[i];
    if(!T.opened(s,i)){
      if(!zen)mark(s,g,T.ids[i],x,y+27,.83);
      continue;
    }
    for(let j=0;j<2;j++){
      const p=row[j],u=x+(j?81:-81);
      if(!p){
        if(!zen){oval(g,u,y,14,8,'#ffdda987');stroke(g,u-5,y,u+5,y,'#ffefba',2.2);stroke(g,u,y-4,u,y+4,'#ffefba',2.2)}
        continue;
      }
      const k=T.stage(s,p),same=row[0]?.id===row[1]?.id,lotus=p.id==='lotus',seed=i*91+j*43;
      const flow=Math.sin(t*1.26+u*.008),wide=['pumpkin','lavender'].includes(p.id);
      const w=[34,68,102,150][k]*(same&&j?.85:1),v=y+(j?9:23)+(lotus?-5:0);
      list.push([v,()=>{
        if(lotus)ring(g,u,v-4,44+9*flow,.38,.23);
        shadow(s,g,u,v-3,w*.42,w*.075);
        // 同种的两株错开前后，一株只画一丛，保留左右两个种植位。
        g.save();g.translate(u,v);g.rotate((.014*flow+.018*Math.sin(seed))*(wide?.5:1));
        planted(g,k===0?'seed':k===1?'sprouts':p.id,0,0,w,w,j!==i%2);
        g.restore();
        if(k===3&&lotus)glow(g,u,v-75,73,'#ffca5a48');
        if(k===3&&p.id==='lavender')for(let a=0;a<2;a++){
          const z=t*.88+a*3.1+j,h=u+Math.sin(z)*58,b=v-w*.8+Math.cos(z*3)*13;
          oval(g,h,b,3,2,'#694421');oval(g,h+1,b-2,2,1.6,'#fff6d1');
        }
      }]);
    }
  }
}
function fields(s,list,g,t,zen,shade,bed){
  if(s.place==='terrace'){terrace(s,list,g,t,zen);return}
  draw(g,'wagon',106,436,157);draw(g,'hay',1494,419,120);
  for(let i=0;i<6;i++){
    const [x,y]=plot(true,i),st=Wheat.stage(s,i),w=629;
    if(st<0){
      if(st===-1)g.drawImage(bed,x-w/2,y-65,w,138);
      else{
        for(let j=0;j<5;j++){
          const a=x+Math.sin(i+j*4)*w*.29,b=y+Math.sin(i+j)*26;
          if(F.season(s.day)!==2)draw(g,j%2?'daisies':'mint',a,b,35);
          if(j%2)draw(g,'stone',a+34,b+19,44);
        }
      }
      draw(g,'sign',x,y+28,80);draw(g,'wheat',x,y-11,39);
      continue;
    }
    g.drawImage(bed,x-w/2,y-69,w,145);
    if(st){
      // 每丛独立扎根。远处与近处的穗头依次迎风倾斜，保留田埂。
      for(let row=0;row<3;row++)for(let col=0;col<9;col++){
        const u=x+(col-4)*(58+row*3)+Math.sin(i+col*5)*5,b=y+row*32-24+Math.sin(col*2)*3;
        const z=76+row*13+Math.sin(i+col*1.7)*7,v=.042*Math.sin(t*1.8+u*.012+row*.78);
        g.save();g.translate(u,b);g.rotate(v);draw(g,['','sprouts','greenWheat','goldenWheat'][st],0,0,z);g.restore();
      }
    }
  }
}
function palace(s,list,g,t,shade){
  const color=Crown.colors[s.crown.trim];
  if(s.place==='kingdom'){
    for(const x of [347,1248]){
      stroke(g,x,561,x,324,'#77502a',6);
      stroke(g,x-1,561,x-1,324,'#d39b4b',2);
      oval(g,x,322,8,10,'#f5c561');
      pennant(g,x,328,80,48,color,t);
      draw(g,'rose',x,579,102);
    }
    for(const x of [176,1424])draw(g,'fountain',x,616,187);
    if(F.season(s.day)!==2)for(let j=0;j<24;j++)for(const x of [175,1424]){
      const q=(t+j*.172)%1;
      oval(g,x+Math.sin(17*j)*51*q,580-138*q*(1-q),1.8,3,'#e6faffda');
    }
  }else{
    for(const x of [421,1180]){
      g.fillStyle=color;g.beginPath();g.moveTo(x-35,155);g.lineTo(x+35,155);
      g.lineTo(x+35,274);g.lineTo(x,300);g.lineTo(x-35,274);g.closePath();g.fill();
      draw(g,'shield',x,255,60,65);
    }
    draw(g,'crown',799,380,54);
    if(Crown.party(s))list.push([772,()=>{
      shade(785,760,209,33);draw(g,'feast',793,788,349);
      const cake=s.album.includes('cake-royalcake')||s.workshop.stock.royalcake?'royalcake':'pie';
      for(const [i,k] of ['cheese',cake,'bun'].entries())draw(g,k,701+i*94,665,i===1?109:77);
    }]);
  }
}
// 工场的烟囱、工人和物料堆都跟随生产状态。旧院的鸡舍改作工具房。
const millX=[208,595,1005,1392];
function workGround(s,g){
  const levels=Works.ids.map(k=>Works.level(s,k));
  landscape(s,g,'works-'+levels.join(''),(c,season)=>{
    const rand=flecks(177);
    for(let i=0;i<4;i++){
      const x=millX[i],y=workY[i],n=levels[i];
      c.save();c.globalAlpha=.45;
      patch(c,x,y-18,193,70,season===2?'#9d9c97':['#b5904c','#998a72','#b16b3c','#c19b65'][i]);
      c.restore();
      // 作业地上的锯末、石屑、窑土和刨花分别留在原处，没开工时沿河放好备料。
      for(let j=0;j<140;j++){
        const a=x+(rand()-.5)*310,b=y+rand()*67-32;
        if(i===1)oval(c,a,b,2+rand()*4,2,j%3?'#9f8d73':'#ece6c9');
        else stroke(c,a,b,a+rand()*8,b+rand()*4-3,i===2?'#9b543b73':j%3?'#ecca7ed5':'#a36736a0',1+rand());
      }
      if(!n){
        if(i===1){
          for(let k=0;k<22;k++){
            const a=x-63+rand()*140,b=y-90+k*3;
            stone(c,a,b,21+rand()*23,13+rand()*18,k%3);
          }
          rail(c,x+75,y-4,77,-7);
        }
        if(i===2){
          for(let j=0;j<7;j++){
            const a=x-52+j*20,b=y-39;
            c.fillStyle=j%2?'#af5636':'#cb7143';c.fillRect(a,b,18,11);
            stroke(c,a,b,a+17,b,'#ffca89',3);
          }
          rail(c,x-144,y-8,104,-13);
        }
        if(i===3){
          for(const a of [x-68,x+37]){
            beam(c,a-13,y-26,a+1,y-76,9);beam(c,a+22,y-22,a+1,y-76,10);
          }
          for(let j=0;j<4;j++)beam(c,x-93,y-76-j*7,x+74-j*4,y-76-j*7,7);
        }
      }
      for(const side of [-1,1])verge(c,season,x+side*158,y+11,37,27,17);
    }
    for(const [x,y,w,h] of [[70,506,70,39],[409,474,77,42],[789,453,64,31],[1160,503,82,42],[1530,480,95,61],[1187,793,136,39]]){
      thicket(c,season,x,y,w,h,x%4);verge(c,season,x,y+13,w*1.3,42,28);
    }
    rail(c,1096,777,166,-14);
  });
}
const workY=[504,484,528,501];
function works(s,list,g,t,zen){
  g.save();g.lineCap='round';
  for(let i=0;i<69;i++){
    const u=(t*(1.5+i%5*.15)+i*.223)%1;
    const x=1180-97*u+Math.cos(i*11)*19,y=93+u*225;
    stroke(g,x,y,x-3,y+14,'rgba(233,252,255,'+(.22+.15*Math.cos(i))+')',1+i%3);
  }
  for(let i=0;i<12;i++)ring(g,1031+i*12,341+Math.sin(i*23)*4,11+((i+t*37)%27),.49,.18);
  g.restore();
  workGround(s,g);
  for(let i=0;i<4;i++){
    const id=Works.ids[i],k=Works.plans[id].product,x=millX[i],y=workY[i];
    const n=Works.level(s,id),size=[206,197,213,214][i]+n*31,have=Works.ready(s,id);
    if(!n){
      if(i===1)draw(g,'stone',x-75,y+4,82);
      if(i===2){orchard(s,g,x+108,y-56,142);draw(g,'brick',x-73,y+3,79)}
      if(i===3)draw(g,'axe',x+77,y,77);
      if(!zen)mark(s,g,k,x,y+19,.95);
      continue;
    }
    shadow(s,g,x,y-7,size*.44,size*.087);
    draw(g,id,x,y,size);
    if(n>1){
      const u=x+[72,-89,117,-87][i];
      if(i===0)draw(g,'windowBox',x-42,y+6,64);
      else if(i===3)draw(g,'wagon',x+54,y+14,90);
      else if(i===1)draw(g,'axe',x-98,y+9,65);
      else draw(g,'jar',u,y+3,46);
    }
    if(n>2){
      if(i===0||i===3)draw(g,'brassLamp',x+(i?84:-62),y-size*.32,39,58);
      if(i===1||i===2)rail(g,x+80,y+9,80,-6);
    }
    if(n===4&&(i===1||i===3)){
      const u=x-122,v=y-size*.71;
      stroke(g,u,y-38,u,v,'#714d2d',4);pennant(g,u,v,54,29,i===1?'#b65336':'#387d84',t);
    }
    const active=Works.staffed(s,id);
    if(active){
      const u=x+[-114,122,-128,109][i],b=y+[51,62,40,58][i];
      list.push([b,()=>{
        shadow(s,g,u,b-2,44,8);
        const h=188+Math.sin(t*1.62+i*3)*1.45;
        draw(g,['staffWood','staffStone','staffBrick','staffBeam'][i],u,b,111,h);
      }]);
    }
    if(have){
      const ratio=have/Works.capacity(s,id),u=x+[72,-67,96,-101][i],b=y+[41,61,33,48][i];
      list.push([b,()=>{
        const w=65+ratio*68;
        shadow(s,g,u,b-2,w*.5,12);
        draw(g,k,u,b,w,w*.81);
        if(!zen&&Works.full(s,id))toast(g,x+117,y-191,'hamper');
      }]);
    }
    if(!Works.full(s,id)&&(id==='kiln'||id==='lumberyard')){
      const u=x+size*(i?.238:.21),v=y-size*(i?.74:.63);
      for(let j=0;j<10;j++){
        const r=(t*(active?.43:.26)+j*.1)%1;
        oval(g,u+36*r*r+Math.sin(t+j)*5,v-r*99,8+14*r,6+12*r,'rgba(250,248,227,'+(.3*(1-r))+')');
      }
    }
  }
  list.push([782,()=>{shadow(s,g,978,780,84,17);draw(g,'handcart',982,782,186)}]);
}
function piers(s,g,t){
  const posts=s.place==='brook'?[['dock',163,552],['bridge',1046,552]]:[['pool',462,525]];
  for(const [k,x,y] of posts){
    const n=Angling.level(s,k);
    if(n>=2)draw(g,'tackle',x,y,77);
    if(n>=3){stroke(g,x-65,y-5,x-65,y-161,'#714222',7);
      stroke(g,x-65,y-144,x-20,y-144,'#684223',6);
      draw(g,'brassLamp',x-26,y-72,52,74);
    }
    if(n>=4){
      pennant(g,x-65,y-163,61,31,'#378487',t);
      draw(g,'windowBox',x-68,y+17,90,65);
    }
  }
}
function details(s,g,t){
  const n=Tiers.level(s,'cottage');
  if(s.place==='yard'){
    draw(g,'storeShed',1422,440,236);
    draw(g,'waterCan',1487,460,78);
    draw(g,'sickle',1363,448,70);
    if(n>=2){
      draw(g,'windowBox',68,431,106);
      draw(g,'windowBox',335,395,77);
    }
    if(n>=3)draw(g,'doorRoses',206,454,239,254);
    if(n>=4){
      draw(g,'brassLamp',302,340,60,87);
      draw(g,'brassLamp',120,338,60,87);
      draw(g,'seal',214,201,60);
    }
  }
  if(s.place==='cottage'){
    if(n>=2)draw(g,'windowBox',1010,373,154,112);
    if(n>=3){draw(g,'brassLamp',470,194,75,118);draw(g,'brassLamp',1128,194,75,118)}
    if(n>=4){
      draw(g,'seal',1222,292,108);
      draw(g,'accounts',1395,548,102);
    }
  }
}
function buildingLight(s,g,t){
  g.save();g.globalCompositeOperation='screen';const a=F.night(s);
  if(s.place==='works'){
    for(const [i,id] of Works.ids.entries()){
      const n=Works.level(s,id);if(!n)continue;
      if(a>.12){
        g.globalAlpha=a;
        const u=millX[i]+[0,-35,82,55][i],y=workY[i]-[90,59,100,113][i];
        glow(g,u,y,86,'#ffaf4379');
        if(n>2&&(i===0||i===3))glow(g,millX[i]+(i?84:-62),workY[i]-123,34,'#ffe197a3');
      }
      if(id==='kiln'&&!Works.full(s,id)){
        g.globalAlpha=.66+.2*Math.cos(t*6);
        glow(g,millX[i]-32,473,70,'#ff7105bb');
      }
    }
  }else if(s.place==='cottage'||s.place==='yard'){
    const n=Tiers.level(s,'cottage');g.globalAlpha=.25+.75*a;
    if(s.place==='cottage'&&n>=3)for(const x of [470,1128])glow(g,x,138,120,'#ffc54cc7');
    if(s.place==='yard'&&n>=4)for(const x of [120,302])glow(g,x,301,98,'#ffbe42e6');
  }
  g.restore();
}
function paint(s,list,g,t,zen,shade,bed){
  hits=[];g.save();
  if(!zen)festival=false;
  if(s.place==='works')works(s,list,g,t,zen,shade);
  if(s.place==='brook'||s.place==='wood')piers(s,g,t);
  if(s.place==='cottage'||s.place==='yard')details(s,g,t);
  if(s.place==='kingdom'||s.place==='throne')palace(s,list,g,t,shade);
  if(s.place==='lake')shore(s,list,g,t,shade);
  if(s.place==='village'&&Haul.level(s)>2){
    const w=Haul.level(s)===3?237:430;
    list.push([718,()=>{shade(1310,711,w*.41,16);draw(g,Haul.icon(s),1310,718,w)}]);
  }
  if(s.place==='ranch')estate(s,list,g,t,zen,shade);
  if(s.place==='wheat'||s.place==='terrace')fields(s,list,g,t,zen,shade,bed);
  g.restore();
}
function light(s,g,t,bench){
  if(s.place==='ranch'||s.place==='terrace'||s.place==='works'){
    // 在场景原有的日落和雨雪光线之上，只补一层来自草地或雪面的弱反光。
    const winter=F.season(s.day)===2,rain=s.weather==='rain',dark=F.night(s);
    const reflected=g.createLinearGradient(0,220,0,845);
    reflected.addColorStop(0,'#fff8d800');
    reflected.addColorStop(.56,winter?'#c1d5eb12':rain?'#c4e0cc0a':'#f4be530c');
    reflected.addColorStop(1,winter?'#def1ff19':'#d5cd7314');
    g.save();g.globalAlpha=1-dark*.45;g.fillStyle=reflected;g.fillRect(0,220,1600,680);g.restore();
  }
  if(['works','cottage','yard'].includes(s.place))buildingLight(s,g,t);
  if(s.place==='lake')shoreLight(s,g,t,bench);
  if(s.place==='kingdom'||s.place==='throne'){
    g.save();g.globalCompositeOperation='screen';
    if(s.place==='throne'){
      glow(g,116,435,151+11*Math.sin(t*2.4),'#ff831696');
      for(const x of [235,801,1360])glow(g,x,100,120,'#ffc95e7a');
      if(Crown.party(s))glow(g,800,577,338,'#ffbe5b6b');
    }else{
      g.globalAlpha=F.night(s);
      for(const x of [643,950])glow(g,x,395,94,'#ffb232fe');
      for(const x of [375,425,481,531,588,643,949,1012,1066,1120,1180,1240])glow(g,x,303,44,'#ffc95ec1');
    }
    g.restore();
  }
  if(s.place!=='ranch'||F.night(s)<.01)return;
  g.save();g.globalAlpha=F.night(s);g.globalCompositeOperation='screen';
  for(let i=0;i<(street?shops.length:6);i++){
    const x=street?storefronts[i]:walls[i];
    const k=street?shops[i]:R.castle(s)[i];
    if(k&&(!street||Workshop.built(s,k))){
      const y=street?shopY[i]:wallY[i];
      if(k!=='fountain'&&k!=='pergola'){
        const v=y-(k==='glass'?76:k==='tower'?84:51);
        glow(g,x,v,71,'#ffad4557');glow(g,x,v,21,'#ffb84949');
      }
      if(Tiers.level(s,k)>=3&&i%2===0){
        glow(g,x+48,y-62,43,'#ffb447ca');glow(g,x+48,y-62,13,'#fff4aaca');
      }
    }
    if(!street&&R.penOpen(s,R.ids[i]))glow(g,yards[i],houseY[i]-49,64,'#ffbd506f');
  }
  if(street)for(const [x,y] of [[180,761],[1158,735]]){
    for(const side of [-30,30])glow(g,x+side,y-112,51,'#ffd671af');
  }
  if(R.party(s)){
    glow(g,800,595,280,'#ffbb5828');
    glow(g,800,655,117,'#ffdb9147');
  }
  if(festival){
    const quiet=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for(let i=0;i<5;i++){
      const q=quiet?.55:(t*.37+i*.39)%1,x=390+205*i,y=95+60*(i%2);
      const c=['#ffd783','#ffa987','#abf0ff','#ffd088','#f5a3d1'][i];
      for(let j=0;j<49;j++){
        const u=j*2.39996,r=(75+70*Math.sin(j*12.78)**2)*(1-(1-q)**3);
        const a=x+Math.cos(u)*r,b=y+Math.sin(u)*r*.82+116*q*q;
        g.globalAlpha=(1-q)*.94;stroke(g,a,b,a-6*Math.cos(u),b-5*Math.sin(u)-q*10,c,2.4);
        oval(g,a,b,2.8,2.8,c);
      }
    }
  }
  g.restore();
}
window.Countryside={reset,celebrate(){festival=true},signs,toggle,hit,water,boatX,paint,light,get street(){return street}};
})();

;
// 异地旅行卡只传玩家确认过的几个公开字段。客人是本机的同行角色，不写入存档。
(() => {
'use strict';
const F=Farm;
const roads={
  path:{title:'山谷漫游者',place:'brook',icon:'bench',line:'看见喜欢的风景，就停一停。',
    memory:s=>s.visited.length+' 处足迹 · 和金毛玩过 '+s.pet+' 回',
    stops:[['travel','lake','去湖边坐一会儿'],['seasons','','和金毛收好四季'],['garden','','种树，写一年后的信']]},
  nature:{title:'山林博物学家',place:'wood',icon:'hare',line:'山上的脚印，溪里的银光，都是线索。',
    memory:s=>Object.values(s.fishBest).filter(Boolean).length+' 种鱼 · '+[...s.garden.hare,...s.garden.deer].filter(Boolean).length+' 幅写生',
    stops:[['wild','','找野兔和鹿'],['spots','','选一处水边垂钓'],['fishBook','','翻开鱼册']]},
  artisan:{title:'小镇手艺人',place:'village',icon:'bun',line:'把一捧麦粒做成刚出炉的面包。',
    memory:s=>s.recipes.length+' 道家常菜 · '+Workshop.total(s)+' 份订单',
    stops:[['wheat','','从种一垄麦开始'],['mill','','磨些面粉和饲料'],['workshop','','开店，给邻居送货']]},
  sky:{title:'追星的画家',place:'lake',icon:'scope',line:'让一颗星带你找到下一颗。',
    memory:s=>Stargaze.count(s)+' 幅星图 · '+s.lake.nights.filter(Boolean).length+' 张晚会船票',
    stops:[['stargaze','','跟着星星画画'],['lake','','和朋友们点亮湖岸'],['travelAlbum','','翻开旅途相册']]},
  grower:{title:'云端园丁',place:'terrace',icon:'rose',line:'在云上养一片可以走进去的花海。',
    memory:s=>s.terrace.open+' 块梯田 · '+Object.values(s.terrace.picked).filter(Boolean).length+' 种收成',
    stops:[['terrace','','上山播种'],['wheat','','等风吹过麦浪'],['garden','','布置山坡花园']]},
  builder:{title:'城堡的主人',place:'ranch',icon:'hall',line:'从第一块木板，到塔尖的旗。',
    memory:s=>(Crown.found(s)?'国王城堡 · ':s.charter.length===6?'星穗之城 · ':'')+Ranch.castle(s).filter(Boolean).length+' 座城堡建筑 · '+Ranch.total(s)+' 只牧场伙伴',
    stops:[['ranch','','先给幼崽盖个窝'],['castle','','亲手排布六座楼'],['workshop','','给工坊街添一座凉亭']]}
};
let guest=null,position=null,road='path';
const clean=(v,n)=>Array.from(String(v||'').replace(/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('').trim();
function pack(a){
  const bytes=new TextEncoder().encode(JSON.stringify(a));
  return '晚风谷·'+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function unpack(text){
  const u=String(text).trim().split('#trip=').at(-1);
  if(u.length>900)throw Error();
  const bits=decodeURIComponent(u);
  if(!/^晚风谷·[A-Za-z0-9_-]{4,852}$/.test(bits))throw Error();
  const bin=atob(bits.slice(4).replaceAll('-','+').replaceAll('_','/'));
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bin,c=>c.charCodeAt(0))));
  if(!Array.isArray(data)||data.length!==6||data.some(x=>typeof x!=='string'))throw Error();
  const [name,role,id,place,note,memory]=data;
  if(!name||!['boy','girl'].includes(role)||!Object.hasOwn(roads,id)||!F.places.includes(place)||
    name!==clean(name,10)||note!==clean(note,42)||memory!==clean(memory,48))throw Error();
  return {name,role,id,place,note,memory};
}
function leave(){guest=null;position=null}
function create(ui,get,all){
  const {show,item,btn,controls,html,save,close,sync,flash,travel}=ui;
  const view=(place,body,tag='div',attr='')=>'<'+tag+' class="country-card" style="--view:url(assets/'+place+'.webp)" '+attr+'>'+body+'</'+tag+'>';
  const field=(id,label,n,value)=>'<label class="field">'+label+'<input autocomplete="off" maxlength="'+n+'" id="'+id+'" value="'+html(value)+'"></label>';
  const card=(a)=>view(a.place,'<b>'+html(a.name)+' · '+roads[a.id].title+'</b><small>'+html(a.memory)+'</small><small>'+html(a.note)+'</small>');
  const allRoads=()=>btn('ways','换一种过法','sub');
  function ways(){
    const s=get();
    show('ways','你想在谷里过怎样的日子？',
      '<p>哪条路都能走。今天想换个心情，随时回来看看。</p><div class="life-grid">'+
      Object.entries(roads).map(([id,r])=>view(r.place,'<b>'+r.title+'</b><small>'+r.line+'</small>','button','data-act="lifePath" data-id="'+id+'"')).join('')+
      '</div>'+controls(btn('guestCard','交换旅行卡'),btn('meet','和好友相聚','primary')),'wide-page');
  }
  function lifePath(id){
    if(!Object.hasOwn(roads,id))return;
    road=id;const r=roads[id];
    show('lifePath',r.title,view(r.place,'<b>'+r.line+'</b><small>'+r.memory(get())+'</small>')+
      r.stops.map(([act,arg,label])=>btn(act,label,'soft wide',arg)).join('')+
      controls(allRoads(),btn('guestCard','寄张旅行卡','primary')),'wide-page');
  }
  function guestCard(id){
    if(Object.hasOwn(roads,id))road=id;
    const s=get(),r=roads[road];
    const alias=document.querySelector('#tripName')?.value??s.name;
    const note=document.querySelector('#tripNote')?.value??'下次来，一起走走吧。';
    const hash=location.hash.startsWith('#trip=')?location.hash.slice(6,906):'';
    show('guestCard','把此刻的风景寄给朋友',
      (guest?card(guest)+controls(btn('photo','和来客合影'),btn('endVisit','挥手道别','sub')):'')+
      '<p>收到旅行卡？粘贴到这里，先看一眼。</p><textarea id="tripImport" class="trip-code" maxlength="910" aria-label="收到的旅行卡">'+html(hash)+'</textarea>'+
      controls(btn('readTrip','拆开旅行卡','primary'))+'<h3>从'+Valley.places[s.place].title+'寄出</h3>'+
      '<div class="trip-role">'+Object.entries(roads).map(([k,v])=>btn('guestCard',v.title,'soft'+(road===k?' active':''),k)).join('')+'</div>'+
      field('tripName','寄件昵称',10,alias)+field('tripNote','想说的话',42,note)+
      '<p>'+r.memory(s)+'。只带上这行足迹、路线、角色、地点、昵称和留言。卡片未加密，请别写私密内容。</p>'+
      controls(allRoads(),btn('writeTrip','预览并生成','primary')),'wide-page');
  }
  function writeTrip(){
    const s=get(),r=roads[road],bits=pack([clean(document.querySelector('#tripName').value,10)||'过路人',s.role,road,s.place,
      clean(document.querySelector('#tripNote').value,42),r.memory(s)]);
    const address=location.protocol==='https:'?new URL('./',location.href).href+'#trip='+encodeURIComponent(bits):bits;
    show('writeTrip','寄给远方的朋友',card(unpack(bits))+'<p>寄自'+Valley.places[s.place].title+'。请把下面整段发给同版本的朋友。对方能在「伙伴 → 交换旅行卡」里邀请你的角色同行。</p>'+
      '<textarea class="trip-code" id="tripOutput" readonly aria-label="旅行卡内容">'+html(address)+'</textarea>'+
      controls(btn('guestCard','回到旅行卡'),btn('copyTrip','复制旅行卡','primary')),'wide-page');
  }
  let waiting=null;
  function readTrip(){
    try{waiting=unpack(document.querySelector('#tripImport').value)}
    catch{waiting=null;flash('没有读到旅行卡。请复制完整的那一段文字。');return}
    show('readTrip','远方来客',card(waiting)+'<p>一起去'+Valley.places[waiting.place].title+'。你会看到朋友留下的角色，它会跟着你散步，直到道别或关掉游戏。朋友本人不需要在线。</p>'+
      controls(btn('guestCard','先收起来'),btn('visitTrip','邀请同行','primary')),'wide-page');
  }
  return {ways,lifePath,guestCard,writeTrip,readTrip,
    async copyTrip(){
      const field=document.querySelector('#tripOutput');field.focus();field.select();field.setSelectionRange(0,field.value.length);
      try{
        if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(field.value);
        else if(!document.execCommand('copy'))throw Error();
        flash('旅行卡已复制。');
      }catch{flash('文字已经选好，请手动复制。')}
    },
    visitTrip(){
      const visitor=waiting;if(!visitor)return;
      const locked=['kingdom','throne'].includes(visitor.place)&&!Crown.found(get());
      travel(locked?'ranch':visitor.place,()=>{
        guest=visitor;position=null;waiting=null;sync();
        flash(locked?'王城还没建好。'+visitor.name+'先来牧场陪你了。':visitor.name+'来陪你散步了。点手册里的「制作明信片」可以合影。',3500);
      });
    },
    endVisit(){leave();close();sync();flash('挥了挥手。下回见。')}
  };
}
function paint(s,list,g,t,zen){
  if(!guest)return;
  const [x,y]=Valley.ground(s,s.x+(s.x>850?-1:1)*(s.place==='cottage'?132:124),s.y-29);
  if(!position||position.place!==s.place)position={x,y,place:s.place,at:t};
  const p=position,dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy),f=Math.min(1,345*Math.max(0,t-p.at)/(d||1));
  p.at=t;
  [p.x,p.y]=Valley.ground(s,p.x+dx*f,p.y+dy*f);
  const h=s.place==='cottage'?244:174+(p.y-500)*.19;
  list.push([p.y,()=>{
    Air.oval(g,p.x,p.y,43,8,'#39210952');Actors.draw(g,guest.role,p.x,p.y,h,d>4?'walk':'idle',d>4?Math.sign(dx)||1:p.x<s.x?1:-1,t,null,Actors.outfit(s));
    if(zen)return;
    g.save();g.font='bold 21px sans-serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle='#284538cd';g.fillStyle='#fffde9';
    g.strokeText(guest.name,p.x,p.y-h-12,143);g.fillText(guest.name,p.x,p.y-h-12,143);g.restore();
  }]);
}
window.Visiting={create,paint,leave,pack,unpack,active:()=>!!guest};
})();

;
// 只在去钟楼集市卖普通收成时计算运力。货单没有第二份库存，卖掉、留菜和入库都以 s.bag 为准。
(() => {
  'use strict';
  const F=window.Farm,limit=5,max=100000000;
  const tiers=[
    {name:'小背篓',icon:'creel',size:12,cost:{}},
    {name:'大背篓',icon:'largeCreel',size:30,cost:{coins:68,wood:6}},
    {name:'手推车',icon:'handcart',size:60,cost:{coins:108,wood:8,brick:6,stone:4}},
    {name:'牛车',icon:'oxcart',size:150,cost:{coins:295,wood:16,beam:8,stone:12,wool:4}},
    {name:'马车',icon:'carriage',size:360,cost:{coins:680,wood:26,brick:28,beam:18,stone:24,wool:10}}
  ];
  const create=()=>({level:1,mode:'auto',plan:{},load:{},trip:0});
  const valid=(n,cap)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const town=s=>s.place==='village';
  const level=s=>s.haul?.level||1;
  const tier=s=>tiers[level(s)-1];
  const capacity=s=>tier(s).size;
  const title=s=>tier(s).name;
  const icon=s=>tier(s).icon;
  const trips=s=>s.haul?.trip||0;
  const left=s=>Math.max(0,limit-trips(s));
  const canSell=s=>!!s.haul&&valid(s.haul.trip,max-1);
  // 前五笔的合计原价乘 10% 后向上取整。只发本次新增的差额，拆卖也只取整一次。
  function bonus(s,base,day=s.day){
    if(!base||day===s.day&&!left(s))return 0;
    const rest=day===s.day?s.haul.remainder||0:0;
    return Math.ceil((base+rest)/10)-Math.ceil(rest/10);
  }
  const proceeds=(s,base,day=s.day)=>base+bonus(s,base,day);
  function sold(s,base){
    if(!canSell(s)||!valid(base,max)||!base)return false;
    const rest=((s.haul.remainder||0)+base)%10;
    if(left(s)>1&&rest)s.haul.remainder=rest;
    else delete s.haul.remainder;
    s.haul.trip++;return true;
  }
  const sum=pack=>Object.values(pack).reduce((n,v)=>n+v,0);
  const total=s=>sum(s.bag);
  const held=s=>sum(s.kept);
  const sorted=s=>F.ids.filter(k=>F.available(s,k)>0).sort((k,l)=>F.price(s,l)-F.price(s,k));
  const price=(s,pack)=>Object.entries(pack).reduce((n,[k,v])=>n+v*F.price(s,k),0);
  const hasMill=s=>window.Ranch?.castle(s).includes('windmill');
  function unlocked(s,n){
    return n<4||n===4&&hasMill(s)||n===5&&window.Ranch?.complete(s);
  }
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('赶集的货单不完整。')};
    check(raw&&valid(raw.level,tiers.length)&&raw.level>0&&unlocked(s,raw.level));
    check(['auto','manual'].includes(raw.mode)&&valid(raw.trip,max)&&raw.trip<=limit+s.sold);
    const h={...create(),level:raw.level,mode:raw.mode,trip:raw.trip};
    if(raw.remainder!==undefined){
      check(h.trip>0&&h.trip<limit&&valid(raw.remainder,9)&&raw.remainder>0);
      h.remainder=raw.remainder;
    }
    for(const field of ['plan','load']){
      const pack=raw[field],size=tiers[h.level-1].size;
      check(pack&&typeof pack==='object'&&!Array.isArray(pack));
      for(const [k,n] of Object.entries(pack)){
        check(F.ids.includes(k)&&valid(n,size)&&n>0);
        if(field==='load')check(town(s)&&n<=F.available(s,k));
        h[field][k]=n;
      }
      check(sum(h[field])<=size);
    }
    check(h.mode==='manual'||!sum(h.plan));
    return h;
  }
  // 预排按今天的行情和库存重算，到了镇上就锁定本趟货物。后来购入和刚出库的都等下一趟。
  function preview(s){
    const a=s.haul||create(),out={};
    let free=capacity(s);
    for(const k of sorted(s)){
      const n=Math.min(free,F.available(s,k),a.mode==='manual'?a.plan[k]||0:free);
      if(n)out[k]=n;
      free-=n;if(!free)break;
    }
    return out;
  }
  function reconcile(s){
    if(!s.haul||!town(s))return;
    const load=s.haul.load;
    for(const k of Object.keys(load)){
      const n=Math.min(F.available(s,k),load[k]);
      if(n>0)load[k]=n;else delete load[k];
    }
  }
  function list(s){
    const pack=town(s)&&s.haul?s.haul.load:preview(s);
    return Object.fromEntries(F.ids.map(k=>[k,Math.min(F.available(s,k),pack[k]||0)]));
  }
  const count=s=>sum(list(s));
  const baseValue=s=>price(s,list(s));
  const value=s=>proceeds(s,baseValue(s));
  function depart(s,from,to){
    if(!s.haul||from===to)return;
    s.haul.load=to==='village'?preview(s):{};
  }
  function morning(s){
    if(!s.haul)return;
    s.haul.trip=0;delete s.haul.remainder;
  }
  function auto(s){
    s.haul.mode='auto';s.haul.plan={};
  }
  function manual(s,empty=false){
    const a=s.haul;
    if(empty)a.plan={};
    else if(a.mode==='auto')a.plan=preview(s);
    a.mode='manual';
  }
  function set(s,k,n){
    const a=s.haul;
    if(!F.ids.includes(k)||a.mode!=='manual'||!valid(n,capacity(s)))return false;
    const old=a.plan[k]||0;
    if(n>old&&n>F.available(s,k)||sum(a.plan)-old+n>capacity(s))return false;
    if(n)a.plan[k]=n;else delete a.plan[k];
    return true;
  }
  function canReturn(s){
    return town(s);
  }
  function sell(s,k='all',n){
    if(!s.haul||!town(s)||!canSell(s))return 0;
    const pack=list(s),all=k==='all';
    if(all?n!==undefined:!F.ids.includes(k)||n!==undefined&&(!valid(n,pack[k])||!n))return 0;
    const out=all?Object.fromEntries(Object.entries(pack).filter(([,qty])=>qty)):{[k]:n??pack[k]};
    const v=F.sellPack(s,out);
    if(!v)return 0;
    // 按卖前装载量扣，避免库存同步时重复扣同一份。
    for(const [id,qty] of Object.entries(out))if(qty){
      const left=pack[id]-qty;
      if(left)s.haul.load[id]=left;else delete s.haul.load[id];
    }
    return v;
  }
  const next=s=>tiers[level(s)]||null;
  // 只在第一次换大背篓时检查，不用新条件重新审核旧档里已经买好的运具。
  function basket(s){
    const plots=12,sales=240;
    return {ready:level(s)>1||s.harvests>=plots||s.sold>=sales,
      text:'累计收菜 '+s.harvests+' / '+plots+' 畦，或卖货收入 '+s.sold+' / '+sales+' 金币'};
  }
  const canUpgrade=s=>!!next(s)&&basket(s).ready&&unlocked(s,level(s)+1)&&window.Ranch.afford(s,next(s).cost);
  function upgrade(s){
    if(!canUpgrade(s))return false;
    const to=next(s);
    for(const [k,n] of Object.entries(to.cost)){
      if(k==='coins')s.coins-=n;
      else if(k==='wood')F.take(s,k,n);
      else window.Ranch.spendResource(s,k,n);
    }
    s.haul.level++;reconcile(s);
    F.note(s,'添置了'+to.name+'。下次赶集，一趟能带 '+to.size+' 份收成。');
    return true;
  }

  function book(ui,state,actions){
    const {btn,item,controls,show,sync,flash}=ui;
    const page=(id,name,body)=>show(id,name,body,'wide-page haul-page');
    const note=t=>'<p class="haul-note">'+t+'</p>';
    const back=()=>btn('haul','回货单','sub');
    const market=()=>btn('toMarket',town(state())?'回摊位':'去赶集','primary','sell');
    const guide=s=>note('全谷每天前 '+limit+' 笔合计多得 10%，总加成向上取整。'+
      (left(s)?'今天还剩 '+left(s)+' 笔加成。':'今天的加成已用完。')+
      '整车一起卖只算一笔，之后按原价照常卖。');
    const group=(pack,f)=>Object.entries(pack).filter(([,n])=>n>0).map(([k,n])=>f(k,n)).join('');
    const chips=pack=>'<div class="haul-chips">'+group(pack,(k,n)=>'<span>'+item(k)+F.data[k].name+' × '+n+'</span>')+'</div>';
    function summary(s,pack,caption){
      const n=sum(pack),size=capacity(s),base=price(s,pack),extra=bonus(s,base);
      return '<div class="haul-hero">'+item(icon(s))+'<div><b>'+title(s)+' · '+n+' / '+size+' 份</b>'+
        '<small>'+caption+' · '+(base+extra)+' 金币'+(extra?'（含加成 '+extra+'）':'')+'</small><div class="haul-meter"><i style="width:'+100*n/size+'%"></i></div></div></div>';
    }
    function totalLine(s){
      const all=total(s),kept=held(s),fresh=F.ids.reduce((n,k)=>n+window.Warehouse.fresh(s,k),0);
      return '<div class="haul-counts">普通货物共 '+all+' 份'+(fresh?'（含周转区 '+fresh+' 份）':'')+
        ' · 已预留 '+kept+' 份 · 另有 '+(all-kept-count(s))+' 份未装</div>';
    }
    function haul(){
      const s=state(),pack=list(s),n=count(s),plan=preview(s);
      const line=town(s)?'进镇时已装好。编辑货单只影响下一趟。':'出发时按货单装货，超出的留在家里。';
      const mode=s.haul.mode==='auto'?'按单价从高到低装':'按手写货单装';
      page('haul','赶集的货单',summary(s,pack,town(s)?'本趟货值':'预计货值')+totalLine(s)+
        (n?chips(pack):note('还没装上货。可用的东西不够，或这趟已经售完。'))+
        controls(btn('haulEdit',town(s)?'安排下一趟':'自己挑货'),btn('haulGear','升级运具'))+
        note(line+mode+'。'+(town(s)?'下一趟预计 '+sum(plan)+' 份。':''))+guide(s)+
        controls(btn('bag','留菜','sub'),btn('warehouse','仓库','sub'),town(s)?againButton(s):'',market()));
    }
    function haulEdit(){
      const s=state(),a=s.haul,manualMode=a.mode==='manual',pack=preview(s);
      const planned=manualMode?sum(a.plan):sum(pack);
      const rows=F.ids.filter(k=>F.available(s,k)||a.plan[k]).map(k=>{
        const n=manualMode?a.plan[k]||0:pack[k]||0,available=F.available(s,k),free=capacity(s)-planned;
        const status=n>available?' · 缺 '+(n-available)+' 份':'';
        const control=manualMode?'<div class="haul-step">'+
          btn('haulLess','−','soft',k,!n)+'<b>'+n+'</b>'+btn('haulMore','＋','soft',k,free<1||available<=n)+
          btn('haulMax',n>=available||!free&&n?'清零':'装满','soft',k,!free&&!n)+'</div>':
          '<b>装 '+n+' 份</b>';
        return '<div class="haul-line">'+item(k)+'<div><b>'+F.data[k].name+' · '+F.price(s,k)+' 金币</b><small>可用 '+available+' 份'+status+'</small></div>'+control+'</div>';
      }).join('');
      page('haulEdit',town(s)?'下一趟怎么装':'挑选收成',summary(s,pack,'按今日行情')+
        controls(btn('haulMode','按价值自动装',manualMode?'soft':'primary','auto'),
          btn('haulMode','手动挑',manualMode?'primary':'soft','manual'),btn('haulMode','清单重写','sub','clear'))+
        note(manualMode?'货单已占 '+planned+' / '+capacity(s)+' 格。缺货的格子留空，下一趟还按这个数量装。':'先装单价高的。改成手动后，可以自己定数量。')+
        (rows||note('去田里收点菜，也可以从保管区取些货。'))+
        '<div class="sticky-foot">'+controls(back(),btn('warehouse','仓库','sub'),town(s)?againButton(s):market())+'</div>');
    }
    function haulMode(mode){
      const s=state();
      if(mode==='auto')auto(s);
      else if(['manual','clear'].includes(mode))manual(s,mode==='clear');
      else return;
      sync();haulEdit();
    }
    function change(k,delta){
      const s=state(),a=s.haul,n=a.plan[k]||0,free=capacity(s)-sum(a.plan);
      const to=delta?n+delta:n>=F.available(s,k)||!free?0:Math.min(n+free,F.available(s,k));
      if(set(s,k,to)){sync();haulEdit()}
    }
    function haulGear(){
      const s=state(),i=level(s),to=next(s),r=window.Ranch;
      const ladder='<div class="haul-road">'+tiers.map((t,j)=>'<span class="'+(j===i-1?'now':j<i?'past':'')+'">'+item(t.icon)+
        '<b>'+t.name+'</b><small>'+t.size+' 份</small></span>').join('')+'</div>';
      let body=note('马车是镇上最大的运具，一趟能带 360 份收成。');
      if(to){
        const requirements=Object.entries(to.cost).map(([k,n])=>{
          const have=r.amount(s,k);
          return '<span class="'+(have>=n?'ok':'')+'">'+item(k==='coins'?'coin':k)+r.labels[k]+' '+have+' / '+n+'</span>';
        }).join('');
        const gate=unlocked(s,i+1)?'':i===3?'城堡里先建好风车磨坊。':'先把城堡的六座建筑都建好。';
        const progress=i===1?basket(s):null;
        body=note('换成'+to.name+'，一趟多带 '+(to.size-capacity(s))+' 份。'+gate)+
          (progress?note((progress.ready?'已达成 · ':'满足一项就行 · ')+progress.text+'。'):'')+
          '<div class="haul-chips">'+requirements+'</div>'+
          note('可用 / 所需。周转区的货可以用，预留和保管的物资不动。'+(town(s)?'本趟不补货，下一趟就能用上。':''))+
          controls(btn('haulUpgrade','换成'+to.name,'primary','',!canUpgrade(s)),gate?btn('castle','去城堡'):'');
      }
      page('haulGear','添一件赶集的家当',ladder+body+controls(back(),btn('ranchStock','材料去哪儿找','sub'),btn('warehouse','仓库','sub')));
    }
    function haulUpgrade(){
      const s=state();
      if(!upgrade(s))return;
      sync();Nature.play('chop');haulGear();flash('换上了'+title(s)+'，能装 '+capacity(s)+' 份。');
    }
    function againButton(s){
      return btn('haulReturn','回家装货','soft','',!canReturn(s));
    }
    function haulReturn(){
      const s=state();if(!canReturn(s))return;
      const pack=preview(s);
      page('haulReturn','回小院装下一趟？',summary(s,pack,'按今天估价')+chips(pack)+
        note('没卖完的货一起带回小院。整理好货单，再从家里出发。往返不占成交次数。')+
        controls(back(),btn('haulEdit','改货单','sub'),btn('haulAgain','回到小院','primary')));
    }
    function haulAgain(){
      const s=state();
      if(!canReturn(s))return;
      ui.travel('yard',haul);
    }
    return {haul,haulEdit,haulMode,haulLess:k=>change(k,-1),haulMore:k=>change(k,1),haulMax:k=>change(k,0),
      haulGear,haulUpgrade,haulReturn,haulAgain};
  }
  window.Haul={tiers,limit,create,validate,level,capacity,title,icon,trips,left,canSell,sold,total,held,
    list,count,baseValue,value,bonus,proceeds,preview,depart,morning,reconcile,auto,manual,set,canReturn,sell,next,basket,canUpgrade,upgrade,book};
})();

;
// 周转货只在各品类的可用总账记一次，fresh 标记其中占用仓位的份数。手动保管的 stock 另存，不参与交易。
(() => {
  'use strict';
  const F=window.Farm,R=window.Ranch,T=window.Terrace,W=window.Workshop,limit=100000000;
  const tiers=[
    {name:'小储物箱',icon:'storeBox',size:60,cost:{},text:'门边一只旧木箱，盖子上有个浅浅的爪印。'},
    {name:'木棚仓',icon:'storeShed',size:240,cost:{coins:28,wood:4},text:'搭起斜屋顶，雨天也能在檐下挑种子。'},
    {name:'石砌仓',icon:'storeHouse',size:900,cost:{coins:105,wood:8,brick:8,stone:6},text:'石墙里侧钉了一排小木抽屉，给不同的花籽安家。'},
    {name:'风车粮仓',icon:'storeGranary',size:3600,cost:{coins:240,wood:12,brick:16,stone:15,beam:8},text:'上层通风，下面阴凉。推开窗，麦香能飘到风车那边。'},
    {name:'城堡粮仓',icon:'storeVault',size:12000,cost:{coins:580,wood:24,brick:32,stone:28,beam:18,wool:10},text:'从主楼廊下穿过去，就是自家的大粮仓。门口的铜牌上刻着城堡的名字。'}
  ];
  const groups={
    bag:{name:'果蔬与食材',icon:'basket',where:'背篓',ids:[]},
    fish:{name:'溪鲜与海鲜',icon:'carp',where:'背篓',ids:[]},
    seeds:{name:'菜籽与花种',icon:'seedBag',where:'种子袋',ids:[]},
    terrace:{name:'梯田收成',icon:'grape',where:'梯田小屋',ids:[]},
    goods:{name:'工坊成品',icon:'bun',where:'成品柜',ids:[]},
    grain:{name:'麦粒与饲料',icon:'wheat',where:'麦仓和粮袋',ids:[]},
    materials:{name:'木料与建材',icon:'beam',where:'背篓、草甸和牧场',ids:[]}
  };
  const catalog=Object.create(null);
  function register(id,group,box,key=id,name=W.labels[id],icon=id){
    catalog[id]={id,group,box,key,name,icon};
    groups[group].ids.push(id);
  }
  const bag=s=>s.bag;
  for(const k of F.ids)register(k,k==='wood'?'materials':F.fish.includes(k)||F.seafood.includes(k)?'fish':'bag',bag);
  for(const k of F.crops)register('seed-'+k,'seeds',s=>s.seeds,k,F.data[k].name+'种子',k);
  for(const k of T.ids){
    register('seed-'+k,'seeds',s=>s.terrace.seeds,k,T.crops[k].name+'种子',k);
    register(k,'terrace',s=>s.terrace.stock);
  }
  for(const k of W.products)register(k,'goods',s=>s.workshop.stock);
  for(const k of R.resources)register(k,'materials',s=>s.ranch.stock,k,k==='wool'?'牧场羊毛':W.labels[k]);
  register('fleece','materials',s=>s.pasture,'wool','草甸羊毛','wool');
  register('grain','grain',s=>s.granary,'stock');
  register('wheat','grain',s=>s.wheat,'grain');
  const ids=Object.keys(catalog),options=[0,20,50,100];
  const zero=keys=>Object.fromEntries(keys.map(k=>[k,0]));
  function registerRare(rare){
    if(groups.rare)return;
    groups.rare={name:'伙伴产物',icon:'hare',where:'伙伴照料页',ids:[]};
    for(const k of rare.ids){
      const q=rare.animals[k];
      register(q.key,'rare',s=>s.rare[k],'stock',q.product,q.icon);
      ids.push(q.key);
    }
  }
  if(window.Rare)registerRare(window.Rare);
  const create=()=>({level:1,auto:0,stock:zero(ids),carry:zero(F.ids),fresh:{}});
  const level=s=>s.warehouse?.level||1;
  const tier=s=>tiers[level(s)-1],capacity=s=>tier(s).size,icon=s=>tier(s).icon,title=s=>tier(s).name;
  const fresh=(s,id)=>id===undefined?Object.values(s.warehouse.fresh||{}).reduce((n,v)=>n+v,0):s.warehouse.fresh?.[id]||0;
  const stored=(s,k)=>s.warehouse.stock[k]+fresh(s,k);
  const used=s=>ids.reduce((n,k)=>n+s.warehouse.stock[k],0)+fresh(s);
  const free=s=>capacity(s)-used(s);
  const valid=(n,max=limit)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const kept=(s,id)=>catalog[id]?.box===bag?s.kept[id]:0;
  function available(s,id){
    const q=catalog[id];
    return q?q.box(s)[q.key]-kept(s,id):0;
  }
  const loose=(s,k)=>Math.max(0,F.available(s,k)-fresh(s,k));
  const carried=s=>F.ids.reduce((n,k)=>n+loose(s,k),0);
  // 先检查全批所需仓位，再由来源结算数量和成熟状态。不会把购买、读档、取出或过场当成新收成。
  function room(s,pack){
    if(!s.warehouse?.stock)return true;
    let left=free(s);
    for(const [id,n] of Object.entries(pack)){
      if(!catalog[id]||catalog[id].group==='seeds'||!valid(n,left))return false;
      left-=n;
    }
    return true;
  }
  function received(s,pack){
    if(!s.warehouse?.stock||!room(s,pack))return false;
    const a=s.warehouse.fresh;
    for(const [id,n] of Object.entries(pack)){
      const q=catalog[id];
      if((a[id]||0)+n>q.box(s)[q.key])return false;
    }
    for(const [id,n] of Object.entries(pack))if(n)a[id]=(a[id]||0)+n;
    return true;
  }
  function consume(s,id,n){
    const a=s.warehouse?.fresh;
    if(!n||!a?.[id])return;
    if(n>=a[id])delete a[id];
    else a[id]-=n;
  }
  const hasHall=s=>R.castle(s).includes('hall');
  const needsHall=s=>level(s)===tiers.length-1&&!hasHall(s);
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('仓库账本不完整。')};
    const a=create();
    if(raw===undefined)return a;
    check(raw&&!Array.isArray(raw)&&valid(raw.level,tiers.length)&&raw.level>0&&options.includes(raw.auto));
    check(raw.level<tiers.length||hasHall(s));
    a.level=raw.level;a.auto=raw.auto;
    for(const key of ['stock','carry']){
      check(raw[key]&&typeof raw[key]==='object'&&!Array.isArray(raw[key]));
      for(const k of Object.keys(a[key])){
        const n=key==='stock'&&catalog[k].group==='rare'&&raw.fresh===undefined&&raw[key][k]===undefined?0:raw[key][k];
        check(valid(n)&&(!n||key!=='carry'||a.auto));
        a[key][k]=n;
      }
    }
    // 旧档没有周转标记，原有可用物品和保管物品均保持原位，不追扣仓容。
    if(raw.fresh!==undefined){
      check(raw.fresh&&typeof raw.fresh==='object'&&!Array.isArray(raw.fresh));
      for(const [id,n] of Object.entries(raw.fresh)){
        const q=catalog[id];
        check(q&&q.group!=='seeds'&&valid(n,q.box(s)[q.key])&&n>0);
        a.fresh[id]=n;
      }
    }
    check(used({warehouse:a})<=tiers[a.level-1].size);
    if(window.Rare)for(const k of Rare.ids)check(a.stock[Rare.animals[k].key]+s.rare[k].stock<=s.rare[k].days);
    // 取出时要能放回原处，不能把过去的收成重复记账。
    check(a.stock.wheat+s.wheat.grain<=s.wheat.brought);
    const p=s.pasture;
    check(!a.stock.fleece||p.sheared&&a.stock.fleece+p.wool<=2*Math.floor((p.sheared-p.sheep)/3));
    for(const k of T.ids)check(a.stock[k]+s.terrace.stock[k]<=3*s.terrace.picked[k]);
    return a;
  }
  // 刚拿出的一篮东西可以一直带去赶集。只有当它被用掉，保护的份额才跟着减小。
  function remember(s){
    if(s.warehouse.auto)for(const k of F.ids)s.warehouse.carry[k]=loose(s,k);
  }
  function maximum(s,key,way){
    const q=catalog[key];
    if(!q)return 0;
    if(way==='in')return Math.min(free(s)+fresh(s,key),available(s,key));
    if(way==='out')return Math.min(s.warehouse.stock[key],limit-q.box(s)[q.key])+fresh(s,key);
    return 0;
  }
  function move(s,id,way,n){
    if(!ids.includes(id)||!n||!valid(n,maximum(s,id,way)))return 0;
    const q=catalog[id],a=s.warehouse,box=q.box(s);
    if(way==='in'){
      consume(s,id,n);
      box[q.key]-=n;a.stock[id]+=n;
    }else{
      const protectedCount=Math.min(n,a.stock[id],limit-box[q.key]);
      box[q.key]+=protectedCount;a.stock[id]-=protectedCount;
      consume(s,id,n-protectedCount);
    }
    if(q.box===bag)window.Haul?.reconcile(s);
    if(way==='out')remember(s);
    else if(q.box===bag)a.carry[id]=Math.min(a.carry[id],loose(s,id));
    return n;
  }
  const list=group=>group==='all'?ids:Object.hasOwn(groups,group)?groups[group].ids:[];
  function bulk(s,group,way){
    let n=0;
    for(const id of list(group)){
      const count=maximum(s,id,way);
      if(count)n+=move(s,id,way,count);
    }
    return n;
  }
  function setAuto(s,n){
    if(!options.includes(n)||s.warehouse.auto===n)return false;
    s.warehouse.auto=n;s.warehouse.carry=zero(F.ids);
    return true;
  }
  // 只处理普通背篓。优先收本次新添的东西，不挪走留饭的那份、袋里的种子或食槽里的粮。
  // 记录的是上次留在手里的数量，存满时没能收进来的那部分，扩容后还可以接着收。
  function tidy(s){
    const a=s.warehouse;
    if(!a?.auto)return 0;
    let held=0,total=0;
    for(const k of F.ids){
      const n=loose(s,k);
      const now=s.place==='village'?s.haul?.load[k]||0:0;
      const plan=s.haul?.mode==='manual'?s.haul.plan[k]||0:0;
      const cargo=Math.max(0,now+plan-fresh(s,k));
      a.carry[k]=Math.min(n,Math.max(a.carry[k],cargo));
      total+=n;held+=a.carry[k];
    }
    let left=Math.max(0,a.auto-held);
    let n=Math.min(free(s),Math.max(0,total-held-left));
    const moved=n;
    for(const k of F.ids){
      const extra=loose(s,k)-a.carry[k];
      if(!extra)continue;
      const take=Math.min(n,extra);
      if(take){s.bag[k]-=take;a.stock[k]+=take;n-=take}
      const keep=Math.min(left,extra-take);
      a.carry[k]+=keep;left-=keep;
    }
    if(moved)window.Haul?.reconcile(s);
    return moved;
  }
  const next=s=>tiers[level(s)]||null;
  const canUpgrade=s=>!!next(s)&&!needsHall(s)&&R.afford(s,next(s).cost);
  function upgrade(s){
    if(!canUpgrade(s))return false;
    for(const [k,n] of Object.entries(next(s).cost)){
      if(k==='coins')s.coins-=n;
      else if(k==='wood')F.take(s,k,n);
      else R.spendResource(s,k,n);
    }
    s.warehouse.level++;
    F.note(s,'仓库扩成了'+title(s)+'。现在能存下 '+capacity(s)+' 份东西。');
    return true;
  }
  window.Warehouse={tiers,groups,catalog,ids,options,create,validate,level,tier,capacity,used,free,icon,title,kept,
    available,carried,needsHall,maximum,move,list,bulk,setAuto,tidy,next,canUpgrade,upgrade,
    room,received,consume,fresh,stored,registerRare};
})();

;
// 钟楼下的早市。六张订单只用关号排布商品，重玩和朋友拿到的是同一场。
(() => {
'use strict';
const F=window.Farm;
const levels=[
  ['面包房的早晨',30,['tomato'],80,8],
  ['一罐果酱',33,['apple','strawberry'],126,12],
  ['农夫的午餐',36,['egg','maize'],166,18],
  ['溪边野餐',39,['carrot','milk','apple'],217,24],
  ['林子里的晚饭',42,['mushroom','berry','honey'],268,32],
  ['钟楼下的长桌',45,['tomato','egg','cabbage'],320,50]
].map(([name,time,wanted,goal,bonus],i)=>{
  const good=12+i*3,max=good*16-10;
  return {name,time,wanted,goal,bonus,good,max,marks:[goal,Math.ceil((goal+max*.89)*.5),Math.ceil(max*.89)]};
});
const wares=['apple','tomato','egg','cabbage','strawberry','honey','berry','maize','milk','carrot','mushroom'];
const create=()=>({best:levels.map(()=>0)});
const rank=(i,score)=>levels[i].marks.filter(n=>score>=n).length;
const stars=s=>s.rush.best.reduce((n,v,i)=>n+rank(i,v),0);
const cleared=s=>s.rush.best.filter((score,i)=>rank(i,score)>0).length;
function validate(raw){
  const best=raw?.best;
  for(const [i,level] of levels.entries()){
    if(!Array.isArray(best)||best.length!==levels.length||!Number.isSafeInteger(best[i])||best[i]<0||
      best[i]>level.max||(i>0&&best[i]&&!rank(i-1,best[i-1])))throw Error('赶集成绩不完整。');
  }
  return {best:best.slice()};
}
const code=(i,score)=>'谷赛-'+(i+1)+'-'+score;
function decode(text){
  const m=/^谷赛-([1-6])-(0|[1-9][0-9]{0,2})$/.exec(String(text).trim());
  return m&&+m[2]<=levels[m[1]-1].max?{index:m[1]-1,score:+m[2]}:null;
}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function plan(i){
  const {time,wanted,good}=levels[i],other=wares.filter(id=>!wanted.includes(id));
  const n=17+6*i,lanes=i<2?4:i<4?5:6,fall=2.85-.21*i;
  let seed=7724+371*i,last=-1;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const pick=list=>list[Math.floor(random()*list.length)];
  const row=Array.from({length:n},(_,j)=>j<good);
  // 第一件永远在正中，收尾也留一次追回连击的机会。
  [row[1],row[n-1]]=[row[n-1],row[1]];
  for(let j=n-2;j>1;j--){
    const k=1+Math.floor(random()*j);
    [row[j],row[k]]=[row[k],row[j]];
  }
  const drops=[];
  for(let j=0;j<n;j++){
    const at=fall+j*(time-fall-.42)/(n-1);
    let lane=Math.floor(random()*lanes);
    if(lane===last)lane=(lane+1+Math.floor(random()*(lanes-1)))%lanes;
    const x=j?(lane+.5)/lanes:.5;
    const add=(id,x)=>drops.push({id,x,at,fall,drift:j?random()*.092-.046:0,tilt:random()-.5});
    add(pick(row[j]?wanted:other),x);
    if(i>=2&&row[j]&&j>0&&j%(8-i)===0)add(pick(other),((lane+Math.ceil(lanes/2))%lanes+.5)/lanes);
    last=lane;
  }
  return drops;
}
class Round {
  constructor(index,target=null){
    if(!Number.isInteger(index)||!levels[index])throw Error('没有这张订单');
    this.index=index;this.level=levels[index];this.target=target;this.drops=plan(index);
    this.x=this.aim=.5;this.time=this.score=this.combo=this.longest=this.hits=this.wrong=this.next=0;
    this.finished=false;this.saved=false;
  }
  move(x){if(Number.isFinite(x))this.aim=clamp(x,.065,.935)}
  tick(dt,direction=0){
    const events=[];
    if(this.finished||!Number.isFinite(dt)||dt<=0)return events;
    const to=Math.min(this.level.time,this.time+dt);
    const until=at=>{
      const distance=(at-this.time)*1.46;
      if(direction)this.aim=clamp(this.x+Math.sign(direction)*distance,.065,.935);
      this.x+=clamp(this.aim-this.x,-distance,distance);
      this.time=at;
    };
    while(this.next<this.drops.length&&this.drops[this.next].at<=to){
      const d=this.drops[this.next++];until(d.at);
      const dx=Math.abs(this.x-d.x),need=this.level.wanted.includes(d.id);
      const caught=dx<=.118-this.index*.005;
      if(caught&&need){
        this.hits++;this.combo++;this.longest=Math.max(this.longest,this.combo);
        const n=10+Math.min(4,this.combo-1)+(dx<.047?2:0);
        this.score+=n;events.push({x:d.x,good:true,label:'+'+n});
      }else if(caught||need){
        this.combo=0;
        const n=Math.min(5,this.score);
        if(caught){this.wrong++;this.score-=n}
        events.push({x:d.x,good:false,label:caught?(n?'−'+n:'不用接'):'漏了'});
      }
    }
    until(to);this.finished=to>=this.level.time;
    return events;
  }
  finish(s){
    if(!this.finished||this.saved)return null;
    this.saved=true;
    const i=this.index,score=this.score,old=s.rush.best[i],grade=rank(i,score);
    const practice=this.target!==null||i>cleared(s);
    const bonus=!practice&&grade&&!rank(i,old)?this.level.bonus:0;
    if(!practice)s.rush.best[i]=Math.max(old,score);
    if(bonus){
      s.coins=Math.min(100000000,s.coins+bonus);
      F.note(s,'在钟楼下送完了「'+this.level.name+'」的订单，得了 '+bonus+' 枚金币。');
    }
    return {grade,practice,bonus,record:!practice&&score>old};
  }
}

const img=k=>'<canvas data-item="'+k+'"></canvas>';
const btn=(key,text,cls='soft')=>'<button data-rush="'+key+'" class="'+cls+'">'+text+'</button>';
const starLine=n=>'<span class="rush-stars" aria-label="'+n+' 星">'+'★'.repeat(n)+'<i>'+'★'.repeat(3-n)+'</i></span>';
function open({s,show,save,sync},challenge){
  show('rush','赶集挑战','<div class="rush-game"><div class="rush-awning"></div><div class="rush-head"></div>'+
    '<div class="rush-court"><canvas id="rushCanvas" aria-label="左右移动篮子。拖动、轻点，或按方向键。"></canvas></div>'+
    '<div class="rush-paper"></div></div>','rush-page');
  const panel=document.querySelector('#panel'),$=q=>panel.querySelector(q);
  const root=$('.rush-game'),paper=$('.rush-paper'),head=$('.rush-head'),canvas=$('#rushCanvas');
  const context=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const held=new Set();
  let round=null,frame=0,prev=0,bits=[],pointer=null,stage='',lastHit=-1,w=0,h=0;
  function stageTo(next){
    stage=next;root.dataset.stage=next;held.clear();pointer=null;prev=0;
    panel.focus({preventScroll:true});
    cancelAnimationFrame(frame);
    paper.hidden=stage==='run';paper.scrollTop=0;
    if(!paper.hidden)paper.innerHTML='';
  }
  function pictures(scope){
    scope.querySelectorAll('canvas[data-item]').forEach(c=>Produce.picture(c));
  }
  function menu(){
    stageTo('menu');round=null;
    head.innerHTML='<strong>钟楼集市</strong><span>★ '+stars(s)+' / 18</span>';
    paper.innerHTML='<div class="rush-heading">'+img('basket')+'<div><h3>赶集挑战</h3><p>左右移动篮子，只接订单上画的东西。</p></div></div>'+
      '<div class="rush-levels">'+levels.map((v,i)=>{
        const locked=i>cleared(s),best=s.rush.best[i];
        return '<button data-rush="level-'+i+'" '+(locked?'disabled':'')+'><span>第 '+(i+1)+' 关 · '+v.time+' 秒</span><b>'+v.name+'</b>'+
          '<div>'+v.wanted.map(img).join('')+'</div>'+(locked?'<small>先过上一关</small>':best?
          starLine(rank(i,best))+'<small>最高 '+best+' 分</small>':'<small>'+v.goal+' 分过关 · 首过 +'+v.bonus+'</small>')+'</button>';
      }).join('')+'</div><p>这里的货由摊主准备，不会拿走你的收成。</p>'+
      '<div class="rush-controls">'+btn('code','输入挑战码')+btn('start','开始第 '+Math.min(6,cleared(s)+1)+' 关','primary')+'</div>';
    pictures(paper);
  }
  function codePage(){
    stageTo('code');
    paper.innerHTML='<h3>和朋友比一场</h3><p>输入朋友的挑战码，就能用同一张订单、同样的落点练习。这里没有奖励，也不会改自己的成绩。</p>'+
      '<input class="rush-code" id="rushEntry" aria-label="挑战码" maxlength="24" autocomplete="off" placeholder="谷赛-2-99">'+
      '<div role="status"></div><div class="rush-controls">'+btn('menu','返回')+btn('compare','去练习','primary')+'</div>';
  }
  function board(){
    const v=round.level;
    head.innerHTML='<div class="rush-score"><b></b><small></small></div>'+
      '<div class="rush-order"><small>只接</small>'+v.wanted.map(img).join('')+'</div>'+
      '<div class="rush-clock"></div>'+btn('pause','暂停','rush-pause');
    pictures(head);
    head.querySelector('.rush-order').setAttribute('aria-label','只接'+v.wanted.map(k=>F.data[k].name).join('、'));
    stats();
  }
  function stats(){
    const label=(q,t)=>{const el=head.querySelector(q);if(el.textContent!==t)el.textContent=t};
    label('b',round.score+' / '+round.level.goal);
    label('small',round.target!==null?'练习 · 对方 '+round.target+' 分':round.combo>1?round.combo+' 连击':'第 '+(round.index+1)+' 关');
    label('.rush-clock',Math.ceil(round.level.time-round.time)+'s');
  }
  function start(i,opponent=null){
    if(opponent===null&&i>cleared(s))return;
    round=new Round(i,opponent);bits=[];lastHit=-1;
    board();
    if(opponent!==null){
      stageTo('challenge');draw();
      paper.innerHTML='<h3>第 '+(i+1)+' 关 · '+round.level.name+'</h3><p>朋友得了 '+opponent+' 分。拖动篮子只接'+
        round.level.wanted.map(k=>F.data[k].name).join('、')+'。</p><p>这一局是练习。不会解锁关卡、修改最高分或领取奖励。</p>'+
        '<div class="rush-controls">'+btn('menu','返回')+btn('resume','开始比试','primary')+'</div>';
    }else resume();
  }
  function resume(){
    stageTo('run');round.aim=round.x;
    draw();frame=requestAnimationFrame(loop);
  }
  function pause(){
    if(stage!=='run')return;
    stageTo('pause');
    paper.innerHTML='<h3>先歇一会儿</h3><p>接'+round.level.wanted.map(k=>F.data[k].name).join('、')+'。接在篮子正中，多得 2 分。连着接对，每件最多再加 4 分。</p>'+
      '<p>接错最多扣 5 分。漏接只断连击。可以点按、拖动，或按左右方向键和 A、D。按空格暂停。</p>'+
      '<div class="rush-controls">'+btn('menu','选关')+btn('retry','重新来')+btn('resume','继续接单','primary')+'</div>';
  }
  function end(){
    stageTo('result');
    const result=round.finish(s),v=round.level;
    if(!result.practice){if(sync)sync();else save()}
    Nature.play(result.grade?'bell':'click');
    const heading=result.practice?(round.score>round.target?'超过朋友了':round.score===round.target?'打成平手了':'下次再比'):result.grade?'订单送到了':'再试一次吧';
    const news=result.practice?'朋友 '+round.target+' 分 · 练习成绩不入榜':result.bonus?'首过奖励，收到 '+result.bonus+' 枚金币':
      !result.grade?'还差 '+(v.goal-round.score)+' 分，接在正中能多拿几分。':result.record?'刷新了自己的纪录！':'这一关的奖励已经领过了。';
    paper.innerHTML='<h3>'+heading+'</h3>'+starLine(result.grade)+'<strong class="rush-total">'+round.score+' 分</strong>'+
      '<p>接对 '+round.hits+' 件 · 接错 '+round.wrong+' 件 · 最高 '+round.longest+' 连击</p><p>'+news+'</p>'+
      '<div class="rush-controls"><input class="rush-code" aria-label="这一局的挑战码" id="rushShare" readonly value="'+code(round.index,round.score)+'">'+btn('copy','复制挑战码')+'</div>'+
      '<small role="status">只含关号和分数。朋友可在「赶集挑战」里输入。</small>'+
      '<div class="rush-controls">'+btn('menu','选关')+btn('retry','再来一局','primary')+
      (result.grade&&!result.practice&&round.index<5?btn('next','下一关'):'')+'</div>';
  }
  function fit(){
    w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2,1800/w,1350/h);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);context.setTransform(ratio,0,0,ratio,0,0);
    draw();
  }
  function draw(){
    if(!w||!h)return;
    const g=context;g.clearRect(0,0,w,h);
    if(!round)return;
    const t=round.time,x=round.x*w,size=clamp(Math.min(w*.123,h*.16),31,70);
    const width=w*(.236-round.index*.01),base=h-Math.max(9,h*.06);
    const basketH=Math.min(width*.75,h*.175),lip=base-basketH*.59;
    const sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#17353123');sky.addColorStop(1,'#162c3233');g.fillStyle=sky;g.fillRect(0,0,w,h);
    g.save();g.translate(x,lip);g.lineCap='round';
    g.fillStyle='#fceeb72b';g.fillRect(-width/2,-lip,width,lip);
    g.strokeStyle='#fff0bcce';g.lineWidth=2;g.setLineDash([4,8]);
    g.beginPath();g.moveTo(0,-7);g.lineTo(0,-lip);g.stroke();g.setLineDash([]);
    g.restore();
    for(let i=round.next;i<round.drops.length;i++){
      const d=round.drops[i],progress=1-(d.at-t)/d.fall;
      if(progress<0)break;
      const u=w*(d.x+d.drift*Math.sin(Math.PI*progress)),v=-size*.52+(lip+size*.52)*(.76*progress+.24*progress*progress);
      const wanted=round.level.wanted.includes(d.id);
      g.save();g.translate(u,v);g.rotate(reduce?0:d.tilt*.54*Math.sin(t*3+i));
      g.shadowBlur=7;g.shadowColor='#39230ed6';g.shadowOffsetY=3;
      Air.oval(g,0,0,size*.56,size*.56,wanted?'#fff8dced':'#f3dfc9ea');
      g.shadowBlur=g.shadowOffsetY=0;g.lineWidth=2;g.strokeStyle=wanted?'#edb24d':'#ab7754';g.stroke();
      Produce.draw(g,d.id,3,0,0,size*.85,size*.85,true);
      if(!wanted&&round.index===0){
        Air.oval(g,size*.36,-size*.38,9,9,'#974831');
        g.font='bold 15px sans-serif';g.fillStyle='#fffbee';g.textAlign='center';g.fillText('×',size*.36,-size*.38+5);
      }
      g.restore();
    }
    const pulse=reduce?0:Math.max(0,1-(t-lastHit)*4);
    Air.oval(g,x,base-2,width*.52,basketH*.092,'#3826088a');
    g.save();g.translate(x,base-pulse*6);
    const woven=g.createLinearGradient(0,-basketH*.66,0,0);
    woven.addColorStop(0,'#d99842');woven.addColorStop(.6,'#ac5f28');woven.addColorStop(1,'#7c4124');
    g.fillStyle=woven;g.strokeStyle='#623c20';g.lineWidth=2;g.lineJoin='round';g.beginPath();
    g.moveTo(-width*.49,-basketH*.61);g.lineTo(width*.49,-basketH*.61);g.lineTo(width*.4,-3);
    g.quadraticCurveTo(0,3,-width*.4,-3);g.closePath();g.fill();g.stroke();
    g.save();g.clip();
    for(let row=0;row<5;row++)for(let k=-6;k<6;k++){
      g.fillStyle=(row+k)%2?'#f7bd644f':'#733d285e';
      g.fillRect(k*width/11+1,-basketH*.58+row*basketH*.11,width/11-2,basketH*.08);
    }
    g.restore();
    g.lineCap='round';
    for(const [weight,color] of [[10,'#704323'],[7,'#efb567'],[2,'#ffde8b']]){
      g.lineWidth=weight;g.strokeStyle=color;g.beginPath();g.moveTo(-width/2,-basketH*.62);g.lineTo(width/2,-basketH*.62);g.stroke();
    }
    g.fillStyle='#526c41';g.fillRect(-width*.095,-basketH*.6,width*.19,basketH*.58);
    g.font='bold '+Math.min(22,basketH*.37)+'px serif';g.textAlign='center';g.fillStyle='#fff0b7';g.fillText('✦',0,-basketH*.19);
    g.restore();
    for(const b of bits){
      const age=t-b.time;
      g.save();g.translate(b.x*w,lip-size*.58-(reduce?0:age*86));g.globalAlpha=clamp(1-age*1.3,0,1);
      g.font='bold '+clamp(size*.55,17,28)+'px sans-serif';g.textAlign='center';g.lineWidth=5;g.lineJoin='round';
      g.strokeStyle=b.good?'#385535':'#743627';g.fillStyle=b.good?'#fff3ac':'#ffedda';
      g.strokeText(b.label,0,0);g.fillText(b.label,0,0);
      if(b.good&&!reduce)for(let j=0;j<7;j++)Air.oval(g,Math.sin(j*2.7)*age*95,Math.cos(j*2.7)*age*75,3,2,'#ffef91',j);
      g.restore();
    }
    if(t<2.35){
      g.save();g.font='bold '+clamp(w*.035,14,20)+'px sans-serif';g.textAlign='center';g.lineWidth=5;g.lineJoin='round';
      g.strokeStyle='#234738';g.fillStyle='#fff5c7';
      const prompt='左右拖动篮子，只接上面的货';
      g.strokeText(prompt,w*.5,h*.47);g.fillText(prompt,w*.5,h*.47);g.restore();
    }
  }
  function loop(at){
    if(stage!=='run'||!root.isConnected)return;
    const dt=prev?Math.min(.13,(at-prev)*.001):0;prev=at;
    const dir=Number(held.has('ArrowRight')||held.has('KeyD'))-Number(held.has('ArrowLeft')||held.has('KeyA'));
    for(const e of round.tick(dt,dir)){
      bits.push({...e,time:round.time});
      if(e.good){lastHit=round.time;Nature.play('harvest')}else Nature.play('nibble');
    }
    bits=bits.filter(e=>round.time-e.time<.83);
    stats();draw();
    if(round.finished){end();return}
    frame=requestAnimationFrame(loop);
  }
  function point(e){
    const r=canvas.getBoundingClientRect();round.move((e.clientX-r.left)/r.width);
  }
  canvas.onpointerdown=e=>{
    if(stage!=='run'||e.button>0||pointer!==null)return;
    e.preventDefault();panel.focus({preventScroll:true});
    pointer=e.pointerId;canvas.setPointerCapture(pointer);point(e);
  };
  canvas.onpointermove=e=>{if(stage==='run'&&e.pointerId===pointer)point(e)};
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(e.pointerId===pointer)pointer=null};
  async function share(){
    const field=$('#rushShare'),status=paper.querySelector('[role=status]');
    field.select();field.setSelectionRange(0,field.value.length);
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(field.value);
      else if(!document.execCommand('copy'))throw Error();
      status.textContent='已复制。把这串字发给朋友就行。';
    }catch{status.textContent='长按选中的挑战码就能复制。'}
  }
  root.onclick=e=>{
    const b=e.target.closest('[data-rush]');if(!b||b.disabled)return;
    const k=b.dataset.rush;Nature.play('click');
    if(k.startsWith('level-'))start(Number(k.slice(6)));
    if(k==='start')start(Math.min(5,cleared(s)));
    if(k==='pause')pause();
    if(k==='resume'&&(stage==='pause'||stage==='challenge'))resume();
    if(k==='retry')start(round.index,round.target);
    if(k==='next')start(round.index+1);
    if(k==='menu')menu();
    if(k==='copy')share();
    if(k==='code')codePage();
    if(k==='compare'){
      const c=decode($('#rushEntry').value);
      if(c)start(c.index,c.score);
      else paper.querySelector('[role=status]').textContent='没读到完整的挑战码。请检查关号和分数。';
    }
  };
  function key(e){
    if(stage==='code'&&e.key==='Enter'){e.preventDefault();$('[data-rush=compare]').click();return}
    if(stage!=='run'&&stage!=='pause')return;
    if(e.code==='Escape'||e.code==='Space'&&!e.target.closest('button')){
      e.stopPropagation();e.preventDefault();
      if(!e.repeat)stage==='run'?pause():resume();
    }else if(stage==='run'&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code)){
      e.preventDefault();held.add(e.code);
    }
  }
  const release=e=>held.delete(e.code);
  const hide=()=>{if(document.hidden)pause()};
  const resize=new ResizeObserver(fit);
  const cleanup=new MutationObserver(()=>{
    if(root.isConnected)return;
    cancelAnimationFrame(frame);resize.disconnect();cleanup.disconnect();
    panel.removeEventListener('keydown',key);window.removeEventListener('keyup',release);
    window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hide);
    canvas.width=canvas.height=1;
  });
  resize.observe(canvas);cleanup.observe(panel,{childList:true});
  panel.addEventListener('keydown',key);window.addEventListener('keyup',release);
  window.addEventListener('blur',pause);document.addEventListener('visibilitychange',hide);
  let friend=decode(challenge);
  if(!friend&&location.hash.startsWith('#rush=')){
    try{friend=decode(decodeURIComponent(location.hash.slice(6,86)))}catch{}
    try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
  }
  fit();menu();if(friend)start(friend.index,friend.score);
}
window.Rush={create,validate,cleared,stars,open,decode,code,levels,plan,Round,rank};
})();

;
// 修缮册。只记录额外的修缮和领取日，房子是否存在仍由各自原来的建造记录决定。
(() => {
  'use strict';
  const F=window.Farm,H=window.Hearth,R=window.Ranch,M=window.Workshop;
  const groups={home:'家和老朋友',yard:'院里与草甸',castle:'城堡',street:'工坊街'};
  const plans=Object.create(null),limit=100000000;
  const numeral=['未建','Ⅰ','Ⅱ','Ⅲ','Ⅳ'];
  function add(id,group,name,icon,go,text,coins,local,finish,gift){
    plans[id]={name,icon,group,go,text,coins,local,finish,gift};
  }
  add('cottage','home','窗边小屋','house',['travel','cottage'],'把灶台砌宽一点，窗下添一只放早餐的柜子。',38,{egg:2},{cloth:4,bun:3},{flour:1,milk:1});
  add('coop','home','牧场鸡舍','coop',['seeCoop'],'换掉松动的窝板，让刚下的蛋沿着软草滚进小篮。',32,{maize:2},{wheat:5,cloth:3},{egg:1});
  add('sty','home','牧场猪窝','pigHouse',['seePig'],'栅栏往林边挪几步，猪鼻子总能拱出几朵菌子。',56,{carrot:3},{pumpkin:3,wool:4},{mushroom:1});
  add('boathouse','home','星镜湖老船屋','boat',['lake'],'修好漏雨的木屋顶，湖边的渔夫会把早上的收成放在檐下。',115,{shell:1},{cloth:6,cheese:4},{carp:1});
  add('garden','home','山坡花园','blossom',['garden'],'把石墙边的空地留给树根，让枝条向有阳光的地方伸。',96,{daisies:3},{lavender:3,honey:6},{apple:2});

  const yard=(id,text,coins,local,finish,gift)=>add(id,'yard',id==='kennel'?'金毛的小窝':H.items[id].name,id,['toMarket','build'],text,coins,local,finish,gift);
  yard('kennel','门边添一个小格，刚好能放下金毛从林子里叼回来的细树枝。',35,{carrot:1},{cloth:3,wool:4},{wood:1});
  yard('wheelbarrow','把车底松动的木板钉牢。雏菊开得再满，也能稳稳地推回来。',45,{daisies:2},{sunflower:4,sachet:3},{daisies:2});
  yard('hive','把蜂箱架高，留条窄缝，方便清早来取蜜。',71,{apple:3},{lavender:4,sunflower:5},{honey:2});
  yard('lantern','擦亮路灯的玻璃。晚归的邻居会在灯下留一束新鲜薄荷。',44,{mint:2},{sachet:4,cloth:2},{mint:2});
  yard('well','水井接出一根细水管，浇透井边刚种下的一小排胡萝卜。',63,{carrot:3},{wheat:6,wool:5},{carrot:2});
  yard('roseGate','把花架往上搭，让枝条越过拱门，给蜜蜂多留一点地方。',72,{daisies:3},{rose:2,sachet:3},{honey:1,daisies:1});
  yard('picnic','垫子加一层防潮衬里，再缝一只装野果的口袋。',38,{berry:2},{cloth:4,jam:3},{berry:2});
  yard('greenhouse','补上南边那块玻璃。冬天也能给草莓留一个暖和的角落。',93,{strawberry:2},{grape:3,rose:2},{strawberry:1});

  const castle=(id,text,coins,local,finish,gift)=>add(id,'castle',R.plans[id].name,id,['castlePlan',id],text,coins,local,finish,gift);
  castle('hall','新添一张长桌。开会或办舞会时，镇上愿意多付一笔租金。',230,{wool:4},{cloth:12,cheese:6},{coins:28});
  castle('tower','塔上安一架滑轮，采石场的车夫卸起石头来轻松多了。',151,{stone:5},{wool:6,cloth:6},{stone:3});
  castle('windmill','给风叶换上结实的帆布，磨完面粉还能顺手磨些饲料。',125,{maize:4},{wheat:12,cloth:7},{grain:2});
  castle('inn','修好阁楼的两扇窗，再添一张小床。旅人出门前会把房钱交给掌柜。',168,{milk:4},{bun:8,jam:5},{coins:18});
  castle('glass','沿窗台接一排小花盆，番茄会顺着垂下来的绳子爬。',118,{tomato:4},{rose:3,grape:5},{tomato:2});
  castle('chapel','给钟楼装上更牢的檐梁。木匠会把多备的梁木送到牧场。',210,{brick:6},{cloth:8,sachet:6},{beam:2});

  const shop=(id,text,coins,local,finish,gift)=>add(id,'street',M.plans[id].name,id,['shopfront',id],text,coins,local,finish,gift);
  shop('dairy','地窖新添一排木架，最靠里的那层专门留给慢慢熟成的奶酪。',105,{milk:4},{cheese:8,honey:4},{cheese:1});
  shop('loom','把旧织机的梭子磨得光滑。省下的好布卷起来，放进成品柜。',123,{wool:3},{cloth:7,sachet:5},{cloth:1});
  shop('bakery','新炉膛的角落还能放下一小盘面包。',114,{flour:4},{bun:9,jam:4},{bun:1});
  shop('pavilion','添一套喝茶的石桌凳。来纳凉的人常会从家里带些牛奶来。',98,{daisies:3},{cloth:5,lavender:4},{milk:2});
  shop('fountain','清理池底的石槽，水流过的地方有闪闪发亮的小贝壳。',137,{shell:2},{rose:3,sachet:4},{shell:1});
  shop('pergola','把花枝编进木格。每次修剪，留下的花瓣都能缝进香囊。',158,{honey:3},{rose:4,cloth:6},{sachet:1});

  shop('patisserie','开一扇能看见山坡的窗，蛋糕放在窗边等凉，每一层都留一勺奶油。',132,{egg:3},{honey:5,flour:6},{flour:2,milk:1});

  const ids=Object.keys(plans),zero=()=>Object.fromEntries(ids.map(k=>[k,0]));
  const create=()=>({extra:zero(),taken:zero()});
  const known=k=>typeof k==='string'&&Object.hasOwn(plans,k);
  const valid=(n,cap)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  function owned(s,id){
    if(!known(id))return false;
    if(id==='cottage'||id==='coop')return true;
    if(id==='sty')return s.sty;
    if(id==='boathouse')return !!s.lake.opened;
    if(id==='garden')return !!s.garden.planted;
    if(plans[id].group==='yard')return s.buildings.includes(id);
    if(plans[id].group==='castle')return R.castle(s).includes(id);
    return M.built(s,id);
  }
  const level=(s,id)=>owned(s,id)?1+(s.tiers?.extra?.[id]||0):0;
  function validate(raw,s){
    const a=create(),check=ok=>{if(!ok)throw Error('修缮册里的记录不完整。')};
    check(raw&&raw.extra&&raw.taken);
    for(const id of ids){
      const n=raw.extra[id],day=raw.taken[id];
      check(valid(n,3)&&valid(day,s.day)&&(!n||owned(s,id))&&(!day||n>0));
      if(day){
        if(plans[id].group==='street')check(day>=s.workshop.opened[id]);
        if(id==='boathouse')check(day>=s.lake.opened);
        if(id==='garden')check(day>=s.garden.planted);
      }
      a.extra[id]=n;a.taken[id]=day;
    }
    const copy={...s,tiers:a};
    for(const id of M.stations){
      const current=level(copy,id);
      check(M.pending(copy,id)<=M.capacity(copy,id)&&s.workshop.jobs[id].every(j=>j.tier<=current));
    }
    return a;
  }
  // 每档都要更多金币和木料。第二步加砌砖石，最后一步还要用工坊或山坡的出产。
  function price(id,to){
    if(!known(id)||![2,3,4].includes(to))return null;
    const q=plans[id],i=to-2,n=[1,2,4][i];
    const cost={coins:q.coins*[1,3,7][i]+(i===2?40:0),wood:[4,9,18][i]};
    const merge=(items,times=1)=>{
      for(const [k,v] of Object.entries(items))cost[k]=(cost[k]||0)+v*times;
    };
    merge(q.local,n);
    if(i===1)merge({brick:6,stone:5});
    if(i===2){merge({brick:17,stone:14,beam:9});merge(q.finish)}
    return cost;
  }
  const cost=(s,id)=>price(id,level(s,id)+1);
  const amount=M.amount;
  const canImprove=(s,id)=>!!cost(s,id)&&M.afford(s,cost(s,id));
  function improve(s,id){
    const bill=cost(s,id);
    if(!bill||!M.spend(s,bill))return false;
    s.tiers.extra[id]++;
    F.note(s,'修缮册 · '+plans[id].name+'升到 '+numeral[level(s,id)]+' 级。'+plans[id].text);
    return true;
  }
  const bonus=(id,n)=>!known(id)||![2,3,4].includes(n)?{}:
    Object.fromEntries(Object.entries(plans[id].gift).map(([k,v])=>[k,v*(n-1)]));
  const due=(s,id)=>level(s,id)>1&&s.tiers.taken[id]!==s.day;
  const ready=s=>ids.filter(id=>due(s,id)).length;
  const parcel=(s,id)=>due(s,id)?bonus(id,level(s,id)):{};
  function basket(s,id){
    const pack={};
    for(const k of id===undefined?ids:[id]){
      for(const [key,n] of Object.entries(parcel(s,k)))pack[key]=(pack[key]||0)+n;
    }
    return pack;
  }
  function location(s,k){
    if(k==='grain')return [s.granary,'stock'];
    return [k==='coins'?s:R.resources.includes(k)?s.ranch.stock:M.products.includes(k)?s.workshop.stock:s.bag,k];
  }
  // 原建筑已有的收获保持原样。这里仅领额外的礼物，按建筑记日，改名、搬家和当天再升级都不能重复拿。
  function collect(s,id){
    const pack=basket(s,id),entries=Object.entries(pack);
    if(!entries.length||entries.some(([k,n])=>{
      const [box,key]=location(s,k);return !valid(box[key]+n,limit);
    }))return false;
    for(const [k,n] of entries){
      const [box,key]=location(s,k);box[key]+=n;
    }
    for(const k of id===undefined?ids:[id])if(due(s,k))s.tiers.taken[k]=s.day;
    return pack;
  }
  window.Tiers={plans,groups,ids,numeral,create,validate,owned,level,price,cost,amount,canImprove,
    improve,bonus,due,ready,parcel,basket,collect};
})();

;
// 山麓工场。记住上次结算时刻和做了一半的进度，日常绘图只读账，不按帧写库存。
(() => {
  'use strict';
  const F=window.Farm,M=window.Workshop;
  const plans={
    lumberyard:{
      name:'采木场',worker:'西蒙',daily:15,product:'wood',rates:[7,9,12,15],
      text:'把山坡上风折的树枝拖回来，去掉树皮，架在通风处慢慢阴干。',
      costs:[{},{coins:42,wood:8,stone:4},{coins:128,wood:16,stone:9,brick:6},
        {coins:285,wood:30,stone:19,brick:14,beam:6}],
      rush:[['送一篮午饭',{carrot:2,egg:1},2],['压稳拖木道',{stone:2,bun:1},4]]
    },
    quarry:{
      name:'采石场',worker:'洛塔',daily:19,product:'stone',rates:[5,7,9,12],
      text:'沿着石头天然的纹路打入木楔。第一批石料就从溪边这块旧石台开采。',
      costs:[{},{coins:52,wood:6,stone:5},{coins:145,wood:14,stone:12,brick:7},
        {coins:298,wood:25,stone:24,brick:16,beam:7}],
      rush:[['送番茄和玉米',{tomato:2,maize:1},2],['架一段滑道',{wood:3,cheese:1},4]]
    },
    kiln:{
      name:'砖窑',worker:'米娅',daily:24,product:'brick',rates:[4,6,9,12],
      text:'坡脚有一层红泥。泥坯在檐下晾透，再进窑烧成一块块结实的红砖。',
      costs:[{wood:4,stone:3},{coins:60,wood:9,stone:8,brick:4},{coins:156,wood:18,stone:14,brick:10,beam:4},
        {coins:330,wood:32,stone:25,brick:18,beam:9}],
      rush:[['给窑工送柴和菜',{wood:1,carrot:1},1],['加砌一层窑床',{stone:2,wood:2},3]]
    },
    sawmill:{
      name:'木工坊',worker:'诺亚',daily:29,product:'beam',rates:[3,5,7,9],
      text:'大锯沿着墨线慢慢往前走。直而长的好木头，正适合架在屋顶上。',
      costs:[{coins:30,wood:7,stone:5,brick:3},{coins:85,wood:13,stone:10,brick:7,beam:2},
        {coins:175,wood:23,stone:19,brick:13,beam:5},{coins:370,wood:34,stone:29,brick:24,beam:12}],
      rush:[['备好木头和鲜奶',{wood:2,milk:2},1],['铺好护木毡',{wood:3,cloth:1},2]]
    }
  };
  const ids=Object.keys(plans),limit=100000000,dayMinutes=1440,terms=[1,3,7];
  const valid=(n,cap)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const clock=s=>(s.day-1)*dayMinutes+s.minute;
  const here=s=>s.place==='works';
  function create(){
    return Object.fromEntries(ids.map(k=>[k,{level:k==='lumberyard'?1:0,at:k==='lumberyard'?390:0,stock:0,boost:0,contract:null}]));
  }
  // 旧档只从迁入工场的这一刻开工，不把之前的日子兑现成木料。
  function start(s){
    s.works=create();
    s.works.lumberyard.at=clock(s);
    return s.works;
  }
  const migrating=new WeakSet();
  function validate(raw,s,version=s.v){
    const a=create(),check=ok=>{if(!ok)throw Error('山麓工场的账本不完整。')};
    check(raw&&typeof raw==='object'&&!Array.isArray(raw));
    for(const id of ids){
      const q=raw[id];
      check(q&&valid(q.level,4)&&(id!=='lumberyard'||q.level));
      const cap=q.level?plans[id].rates[q.level-1]*3:0;
      check(Number.isFinite(q.at)&&q.at>=0&&q.at<=clock(s)&&Number.isFinite(q.stock)&&q.stock>=0&&q.stock<=cap&&
        valid(q.boost,Math.floor(q.at/dayMinutes)+1)&&(!q.boost||q.boost<=s.day));
      check(q.level||!q.at&&!q.stock&&!q.boost);
      a[id]={level:q.level,at:q.at,stock:q.stock,boost:q.boost,contract:null};
      if(q.contract!==undefined&&q.contract!==null){
        const {from,days,tier}=q.contract;
        check(valid(tier,q.level)&&tier>0&&terms.includes(days)&&Number.isFinite(from)&&from>=0&&from<=q.at);
        a[id].contract={from,days,tier};
        if(version>=7&&q.contract.paused!==undefined){
          const paused=q.contract.paused;
          check(Number.isFinite(paused)&&paused>0&&paused<=q.at-from);
          a[id].contract.paused=paused;
        }
      }
    }
    if(version<7){
      // 旧版按日历计费。先结清上次保存前的时间，第一次进谷补算离线时间后再结清一次。
      settleLegacy({...s,works:a});
      if(s.stamp)migrating.add(s);
    }
    return a;
  }
  const level=(s,id)=>ids.includes(id)?s.works?.[id]?.level||0:0;
  const rate=(s,id)=>level(s,id)?plans[id].rates[level(s,id)-1]:0;
  const capacity=(s,id)=>3*rate(s,id);
  const cost=(s,id)=>ids.includes(id)?plans[id].costs[level(s,id)]||null:null;
  const until=c=>c.from+c.days*dayMinutes+(c.paused||0);
  // q.at 是上一次领取、签约、扩建或赶工时刻。每段只为实际能双倍生产的时间计工。
  const fillMinutes=(s,id,stock)=>(capacity(s,id)-stock)*dayMinutes/(2*rate(s,id));
  const payFor=(id,tier,days)=>(plans[id].daily+3*(tier-1))*days;
  const wage=(s,id,days)=>level(s,id)&&terms.includes(days)?payFor(id,level(s,id),days):null;
  function timeLeft(s,id){
    const c=level(s,id)&&s.works[id].contract;
    if(!c)return 0;
    const q=s.works[id],spent=Math.min(clock(s)-q.at,fillMinutes(s,id,q.stock));
    return Math.max(0,Math.round((until(c)-q.at-spent)*1000000)/1000000);
  }
  const staffed=(s,id)=>timeLeft(s,id)>0;
  const output=(s,id)=>rate(s,id)*(staffed(s,id)?2:1);
  function amount(s,id){
    if(!level(s,id))return 0;
    const q=s.works[id],now=clock(s),elapsed=Math.max(0,now-q.at),c=q.contract;
    // 只给本次生产与合同重叠的时间加一份产量。即使离线跨过期满时刻，也不按整段翻倍。
    const extra=c?Math.max(0,Math.min(now,until(c))-Math.max(q.at,c.from)):0;
    const n=q.stock+(elapsed+extra)*rate(s,id)/dayMinutes;
    const snapped=Math.abs(n-Math.round(n))<1e-8?Math.round(n):n;
    return Math.min(capacity(s,id),snapped);
  }
  const ready=(s,id)=>id===undefined?ids.reduce((n,k)=>n+ready(s,k),0):Math.floor(amount(s,id));
  const full=(s,id)=>level(s,id)>0&&ready(s,id)===capacity(s,id);
  const paused=(s,id)=>staffed(s,id)&&full(s,id);
  // 按需计算，读面板和存读档不会重复延长雇期。只有真正腾出位置才记下本次停工时间。
  function resume(s,id){
    if(!paused(s,id))return;
    const q=s.works[id],wait=clock(s)-q.at-fillMinutes(s,id,q.stock);
    if(wait>0)q.contract.paused=(q.contract.paused||0)+wait;
  }
  function settleLegacy(s){
    for(const id of ids){
      const q=s.works[id];
      if(q.contract&&full(s,id)){q.stock=capacity(s,id);q.at=clock(s)}
    }
  }
  function migrated(s){
    if(migrating.delete(s))settleLegacy(s);
  }
  function remaining(s,id){
    if(!level(s,id)||full(s,id))return 0;
    const n=amount(s,id);
    const normal=(Math.floor(n)+1-n)*dayMinutes/rate(s,id);
    return Math.max(normal/2,normal-timeLeft(s,id));
  }
  function hire(s,id,days){
    const price=wage(s,id,days);
    if(!here(s)||!price||staffed(s,id)||full(s,id)||s.coins<price)return false;
    const q=s.works[id],now=clock(s);
    // 先按旧合同结清所有已做进度。工钱一次付清，扩建也不追补差价。
    q.stock=amount(s,id);q.at=now;s.coins-=price;
    q.contract={from:now,days,tier:q.level};
    window.Ledger?.wages?.(s,price);
    F.note(s,'请'+plans[id].worker+'来'+plans[id].name+'帮忙 '+days+' 个谷中日，付了 '+price+' 金币。');
    return true;
  }
  function headline(s){
    const n=ready(s);
    return n?'有 '+n+' 份建材可领':!level(s,'quarry')?'免费开采石场':'下一份还要 '+F.realTime(Math.min(...ids.filter(k=>level(s,k)).map(k=>remaining(s,k))));
  }
  const canBuild=(s,id)=>here(s)&&!!cost(s,id)&&M.afford(s,cost(s,id));
  function build(s,id){
    if(!canBuild(s,id))return false;
    const old=amount(s,id),q=s.works[id],bill=cost(s,id);
    if(Object.keys(bill).length&&!M.spend(s,bill))return false;
    // 先按原来的速度结算，余下的半份也保留。扩建不会把停工的旧时间再算一遍。
    resume(s,id);q.stock=old;q.at=clock(s);q.level++;
    F.note(s,plans[id].name+(q.level===1?'开工了。':'扩建到 '+q.level+' 级。')+'每天能出 '+rate(s,id)+' 份'+M.labels[plans[id].product]+'。');
    return true;
  }
  function boostInfo(s,id,option=0){
    if(!level(s,id)||!valid(option,1))return null;
    const [title,cost,base]=plans[id].rush[option],n=base+Number(level(s,id)>=3);
    const room=Math.floor(capacity(s,id)-amount(s,id));
    return {title,cost,n,room,spent:s.works[id].boost===s.day,enough:M.afford(s,cost)};
  }
  function boost(s,id,option=0){
    if(!here(s))return false;
    const a=boostInfo(s,id,option);
    if(!a||a.spent||!a.enough||a.room<a.n||!M.spend(s,a.cost))return false;
    const q=s.works[id];
    q.stock=amount(s,id)+a.n;q.at=clock(s);q.boost=s.day;
    return true;
  }
  function collect(s,id){
    if(!here(s)||id!==undefined&&!ids.includes(id))return false;
    const pack={},batch=[];
    for(const k of id===undefined?ids:[id]){
      const n=ready(s,k);
      if(!n)continue;
      const key=plans[k].product,box=key==='wood'?s.bag:s.ranch.stock;
      if(!valid(box[key]+n,limit))return false;
      // 按工场分开领，装不下的整批留在原处，不改变半份进度、停工时间或雇期。
      if(window.Warehouse&&!window.Warehouse.room(s,{...pack,[key]:n}))continue;
      batch.push({k,key,box,n,part:amount(s,k)-n});pack[key]=n;
    }
    if(!batch.length)return false;
    for(const {k,key,box,n,part} of batch){
      resume(s,k);box[key]+=n;s.works[k].stock=part;s.works[k].at=clock(s);
    }
    window.Warehouse?.received(s,pack);
    for(const {key,n} of batch)window.Ledger?.produce(s,key,n);
    return pack;
  }
  function book(ui,state){
    const {show,btn,item,controls,travel,flash,sync}=ui;
    const labels=M.labels;
    const page=(id,title,body)=>show(id,title,body,'wide-page works-page');
    const hereNow=fn=>here(state())?fn():travel('works',fn);
    const small=t=>'<small>'+t+'</small>';
    const note=t=>'<p class="works-note">'+t+'</p>';
    const market=()=>btn('materialShop','去镇上补货');
    const back=()=>btn('works','山麓工场','sub');
    const detail=id=>btn('worksSite','回'+plans[id].name,'sub',id);
    const earned=pack=>Object.entries(pack).map(([k,n])=>labels[k]+' × '+n).join('、');
    const need=(s,bill)=>'<div class="works-bill">'+Object.entries(bill).map(([k,n])=>{
      const have=M.amount(s,k),stock=s.warehouse?.stock?.[k]||0;
      return '<span class="'+(have<n?'short':'')+'">'+item(k==='coins'?'coin':k)+'<span>'+labels[k]+' '+have+' / '+n+
        small((have<n?'还缺 '+(n-have):'已备齐')+(stock?' · 另存 '+stock:''))+'</span></span>';
    }).join('')+'</div>';
    const banner=(id,text,extra='')=>'<div class="works-lead">'+item(id)+'<span><b>'+text+'</b>'+small(extra)+'</span></div>';
    const date=t=>'第 '+(1+Math.floor(t/dayMinutes))+' 天 '+F.hour(t%dayMinutes);
    const staffing=(s,id)=>'每个谷中日正常产 '+rate(s,id)+' 份，雇人时产 '+2*rate(s,id)+' 份。';
    const dutyText=(s,id)=>plans[id].worker+(paused(s,id)?' · 工时暂停':'帮工')+' · 还剩 '+F.realTime(timeLeft(s,id));
    const onDuty=(s,id)=>staffed(s,id)?'<small class="works-duty'+(paused(s,id)?' paused':'')+'" data-worker="'+id+'">'+dutyText(s,id)+'</small>':'';
    const lineup=s=>ids.map(k=>Number(staffed(s,k))).join('');
    const timeText=(s,id)=>full(s,id)?'已放满，领取后继续干活':'下一份 · 现实 '+F.realTime(remaining(s,id));
    const clockText=(s,id)=>'<small data-worktime="'+id+'">'+timeText(s,id)+'</small>';
    const fillTime=(s,id)=>F.realTime(fillMinutes(s,id,amount(s,id)));
    const savedTime=(s,id,days)=>F.realTime(Math.max(0,days*dayMinutes-fillMinutes(s,id,amount(s,id))));
    const track=(s,id)=>'<span class="works-bar"><i style="width:'+Math.min(100,100*amount(s,id)/capacity(s,id))+'%"></i></span>';
    // 菜单里时间照走。只更新倒计时，有新产物或换日时才重绘，换页后旧计时器自行停止。
    function watch(fn){
      const root=ui.$('#panel .works-timed'),s=state(),n=ready(s),d=s.day,crew=lineup(s);
      if(!root)return;
      function update(){
        if(!root.isConnected||state()!==s||!here(s))return;
        if(s.day!==d||n!==ready(s)||crew!==lineup(s)){fn();return}
        root.querySelectorAll('[data-worktime]').forEach(el=>el.textContent=timeText(s,el.dataset.worktime));
        root.querySelectorAll('[data-worker]').forEach(el=>{
          el.textContent=dutyText(s,el.dataset.worker);
        });
        root.querySelectorAll('[data-fill]').forEach(el=>el.textContent=fillTime(s,el.dataset.fill));
        root.querySelectorAll('[data-keep]').forEach(el=>el.textContent=savedTime(s,el.dataset.keep,+el.dataset.days));
        setTimeout(update,1000);
      }
      update();
    }
    function works(){
      const s=state();if(!here(s))return hereNow(works);
      const n=ready(s),built=ids.filter(k=>level(s,k)).length;
      const first=ids.find(k=>!level(s,k));
      const task=first?({quarry:'石台已经清好，采石场可以免费开工。',kiln:'攒下 4 份木料、3 份石料，就能砌一座砖窑。',
        sawmill:'木工坊需要木料、石料、红砖和 30 金币。'})[first]:'四处都开工了。收下材料，再给手头最忙的那处扩建。';
      const cards=ids.map(k=>{
        const q=plans[k],tier=level(s,k),count=ready(s,k);
        const title=q.name+(tier?' · '+tier+' 级':'');
        const line=tier?small(labels[q.product]+' '+count+' / '+capacity(s,k)+' 份')+track(s,k)+clockText(s,k)+onDuty(s,k):
          small(k==='quarry'?'免费开工':canBuild(s,k)?'材料齐了':'查看用料')+small('每天产 '+q.rates[0]+' 份'+labels[q.product]);
        return btn('worksSite',item(k)+'<span><b>'+title+'</b>'+line+'</span>',
          'works-card'+(count?' ready':!tier?' unbuilt':''),k);
      }).join('');
      page('works','山麓工场',banner('axe','已有 '+built+' / 4 处工场',task)+
        '<div class="works-grid works-timed">'+cards+'</div>'+
        controls(btn('worksCollect',n?'一起领 · '+n+' 份':'还没有成品','primary','all',!n),btn('close','去工场走走'))+
        note('每处能放三个谷中日的正常产量。工场放满就停，帮工的剩余工时留着，领走建材后接着做。')+
        controls(btn('warehouse','仓库'),market(),btn('tiers','建筑修缮册','sub')));
      watch(works);
    }
    function worksSite(id){
      const s=state();if(!ids.includes(id))return;
      if(!here(s))return hereNow(()=>worksSite(id));
      if(!level(s,id))return worksPlan(id);
      const q=plans[id],k=q.product,n=level(s,id),count=ready(s,id),spent=s.works[id].boost===s.day;
      const pace=staffing(s,id)+'每份现实'+F.realTime(dayMinutes/output(s,id))+'。';
      const status='<div class="works-timed works-stock">'+item(k)+'<div><b>'+labels[k]+' '+count+' / '+capacity(s,id)+' 份</b>'+
        track(s,id)+clockText(s,id)+onDuty(s,id)+'</div></div>';
      page('worksSite',q.name,banner(id,'第 '+n+' 级',pace)+note(q.text)+status+
        controls(btn('worksCollect',count?'领走 '+count+' 份':'等一等','primary',id,!count),
          btn('worksBoost',spent?'今天赶过工了':'赶工','soft',id,spent),
          btn('worksHire',staffed(s,id)?'查看工时':'请人帮忙','soft',id),
          btn('worksPlan',n<4?'扩建到 '+(n+1)+' 级':'看满级产量','soft',id))+
        note('可用'+labels[k]+' '+M.amount(s,k)+' 份。领到的材料直接入库，开工时就能用。')+
        controls(back(),btn('warehouse','仓库'),market()));
      watch(()=>worksSite(id));
    }
    function worksPlan(id){
      const s=state();if(!ids.includes(id))return;
      if(!here(s))return hereNow(()=>worksPlan(id));
      const q=plans[id],n=level(s,id),bill=cost(s,id),free=bill&&!Object.keys(bill).length;
      const ladder='<div class="works-ladder">'+q.rates.map((r,i)=>
        '<span class="'+(i+1===n?'now':i===n?'next':'')+'"><b>'+['Ⅰ','Ⅱ','Ⅲ','Ⅳ'][i]+' 级</b>'+small('日产 '+r+' 份')+small('能存 '+(3*r)+' 份')+'</span>').join('')+'</div>';
      const prompt=free?'旧石台和工具都能用。这次不用交钱，也不用备材料。':
        !bill?'已经扩到最高级。':n?'原来的成品和做到一半的进度都会留下，之后按新速度生产。':
        id==='kiln'?'先让采木场和采石场开工，两处都能自己攒够。':'先砌好砖窑。金币可以靠卖收成或给邻居送货攒。';
      page('worksPlan',n?'扩建'+q.name:'建'+q.name,banner(id,'出产'+labels[q.product],q.text)+ladder+note(prompt)+
        (bill&&!free?need(s,bill)+small('可用 / 所需。周转区的材料能直接用，保管区和留菜不动。'):'')+
        controls(n?detail(id):back(),bill?btn('worksBuild',free?'免费开工':n?'确认扩建':'用料开工','primary',id,!canBuild(s,id)):'')+
        (bill&&!free?controls(btn('warehouse','去仓库'),market(),back()):''));
    }
    function worksBuild(id){
      const s=state();if(!build(s,id)){flash('再看看手头的材料。');return}
      sync();Nature.play('chop');worksSite(id);flash(plans[id].name+'开始干活了。');
    }
    function worksBoost(id){
      const s=state();if(!here(s)||!level(s,id))return;
      const q=plans[id],k=q.product;
      const cards=q.rush.map(([name],i)=>{
        const b=boostInfo(s,id,i),space=b.room>=b.n,ok=!b.spent&&b.enough&&space;
        const text=b.spent?'今天已赶工':!space?'先收成品':!b.enough?'材料还不够':'投入材料 · 加 '+b.n+' 份';
        return '<div class="works-push"><b>'+name+' · '+labels[k]+' +'+b.n+'</b>'+need(s,b.cost)+
          btn('worksRush',text,'primary',id+':'+i,!ok)+'</div>';
      }).join('');
      page('worksBoost',q.name+' · 赶工',note('每处每天任选一次。投入后立刻多做一批，记得领走。正在做的那一份照常继续。')+
        '<div class="works-timed">'+cards+'</div>'+small('可用 / 所需。两种办法共用一次机会，不动保管区和留菜。')+
        controls(detail(id),btn('warehouse','去取料'),back()));
      watch(()=>worksBoost(id));
    }
    function worksRush(key){
      const [id,index]=key.split(':'),s=state(),info=boostInfo(s,id,+index);
      if(!info||!boost(s,id,+index)){flash('这次没赶工，材料都还在。');return}
      sync();Nature.play('chop');worksSite(id);flash('多做了 '+info.n+' 份'+labels[plans[id].product]+'。');
    }
    function worksHire(id){
      const s=state();if(!here(s)||!level(s,id))return;
      const q=plans[id],c=s.works[id].contract,active=staffed(s,id),rest=paused(s,id);
      const pick=btn('worksCollect','领走 '+ready(s,id)+' 份','primary',id);
      if(!active&&full(s,id)){
        page('worksHire',q.name+' · 雇工',banner(id,labels[q.product]+'已放满','先领走成品，腾出地方再请人帮忙。')+
          controls(detail(id),pick,btn('warehouse','仓库')));
        return;
      }
      const title=rest?'工场放满了，'+q.worker+'在歇脚':active?q.worker+'正在帮忙':'请'+q.worker+'帮忙';
      const work=active?'<div class="works-contract"><b>已付 '+payFor(id,c.tier,c.days)+' 金币 · 工时 '+c.days*8+' 小时</b>'+
        small(date(c.from)+' 开工'+(rest?'':' · 不停工时预计'+date(until(c))+' 做完'))+
        onDuty(s,id)+'</div>'+(rest?controls(pick,btn('warehouse','仓库')):''):
        (c?small('上次雇期已在'+date(until(c))+'结束。'):'')+
        '<div class="works-contracts">'+terms.map(n=>{
          const price=wage(s,id,n);
          return btn('worksTerm','<b>'+n+' 个谷中日</b>'+small('现实 '+8*n+' 小时')+'<span>'+price+' 金币</span>',
            'works-term',id+':'+n,s.coins<price);
        }).join('')+'</div>'+small('手上有 '+s.coins+' 金币。工钱按当前等级计算。');
      page('worksHire',q.name+' · 雇工',banner(id,title,staffing(s,id))+
        '<div class="works-timed">'+work+'</div>'+
        note(rest?'领走建材，帮工就按剩余工时继续。离开多久都不会扣掉这段工时。':'帮工期间产量翻倍。工场放满就暂停计时，领走建材后接着做，离线也一样。')+
        note('工钱一次付清，扩建不补差价。工时用完恢复正常产量，不会自动续约。')+
        controls(detail(id),back()));
      watch(()=>worksHire(id));
    }
    function worksTerm(key){
      const [id,n]=key.split(':'),days=+n,s=state(),price=wage(s,id,days);
      if(!here(s)||!price||staffed(s,id))return;
      if(full(s,id))return worksHire(id);
      // 按相同的日历时长比较中途不领的收成，单列装满后保留的工时。
      const q=plans[id],stock=ready(s,id),cap=capacity(s,id),more=rate(s,id)*days;
      const solo=Math.min(cap,stock+more),hired=Math.min(cap,stock+2*more);
      const filled=hired===cap?small('雇人后 <b data-fill="'+id+'">'+fillTime(s,id)+'</b> 放满，保留 <b data-keep="'+id+'" data-days="'+days+'">'+savedTime(s,id,days)+'</b> 工时。'):'';
      const advice='按现在的等级，这次帮工能多产 '+more+' 份'+labels[q.product]+'。'+(filled?'放满后暂停计时，领走再继续。':'');
      page('worksTerm','确认雇期',banner(id,q.worker+' · '+days+' 个谷中日',staffing(s,id))+
        '<div class="works-timed works-contract"><b>帮工 '+days*8+' 小时</b>'+
        small('中途不领，现实 '+days*8+' 小时后能收的'+labels[q.product]+(stock?'（含现有 '+stock+' 份）':''))+
        '<b>雇人 '+hired+' 份　·　不雇 '+solo+' 份</b>'+filled+'</div>'+
        note(advice)+
        note('现在付 '+price+' 金币，工时用完后不会自动续约。')+
        controls(btn('worksHire','再想想','soft',id),btn('worksSign','付 '+price+' 金币开工','primary',key,s.coins<price)));
      watch(()=>worksTerm(key));
    }
    function worksSign(key){
      const [id,n]=key.split(':'),s=state();
      if(full(s,id)){worksHire(id);flash('工场已放满，工钱没有扣。');return}
      if(!hire(s,id,+n)){flash('没能签下这份雇约。工钱没有扣。');return}
      sync();Nature.play('coins');worksHire(id);
    }
    function worksCollect(key){
      const s=state(),all=key==='all',pack=collect(s,all?undefined:key);
      if(!pack){flash(ready(s,all?undefined:key)?'仓库空位不够，建材还在工场。':'暂时没有做好的建材。');return}
      sync();Nature.play('harvest');
      if(!all){worksSite(key);flash(earned(pack)+'已入库。');return}
      const rows=Object.entries(pack).map(([k,n])=>'<span class="ok">'+item(k)+labels[k]+' × '+n+'</span>').join('');
      page('worksTaken','收好建材了','<div class="works-bill">'+rows+'</div>'+
        note(ready(s)?'这些建材已入库。放不下的还在工场，腾出空位再来领。':'建材已入库，开工时就能用。')+
        controls(back(),btn('castle','去城堡'),btn('warehouse','去仓库')));
    }
    return {works,worksSite,worksPlan,worksBuild,worksBoost,worksRush,worksCollect,worksHire,worksTerm,worksSign};
  }
  window.Works={plans,ids,create,start,validate,migrated,level,rate,capacity,cost,amount,ready,full,paused,remaining,headline,canBuild,book,
    build,boostInfo,boost,collect,terms,wage,timeLeft,staffed,output,hire};
})();

;
// 工具不磨损。批量照料仍逐畦走普通浇水、收获规则，只选小院和屋后已经开出的菜地。
(() => {
'use strict';
const F=window.Farm;
const names=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ'],reach=[0,1,3,6,10],relief=[0,0,9,18,27];
const tools={
  can:{name:'洒水壶',icon:'waterCan',verb:'浇水',cost:[
    {coins:20,wood:2},{coins:75,wood:5,brick:4,stone:3},{coins:210,wood:9,brick:10,stone:8,beam:4}
  ]},
  sickle:{name:'收割镰',icon:'sickle',verb:'收菜',cost:[
    {coins:30,wood:3,stone:1},{coins:92,wood:6,stone:6,brick:3},{coins:265,wood:11,stone:14,brick:8,beam:6}
  ]},
  rod:{name:'钓竿',icon:'rod',cost:[
    {coins:28,wood:3,wool:1},{coins:110,wood:6,beam:3,wool:3},{coins:290,wood:12,beam:8,wool:7,stone:6}
  ]}
};
const materials={wood:['lumberyard','采木场'],stone:['quarry','采石场'],brick:['kiln','砖窑'],beam:['sawmill','木工坊']};
const ids=Object.keys(tools),known=k=>ids.includes(k),field=k=>k==='can'||k==='sickle';
const create=()=>({can:1,sickle:1,rod:1});
function validate(raw){
  if(raw===undefined)return create();
  if(!raw||Array.isArray(raw)||ids.some(k=>!Number.isInteger(raw[k])||raw[k]<1||raw[k]>4))throw Error('工具箱的记录不完整。');
  return Object.fromEntries(ids.map(k=>[k,raw[k]]));
}
const level=(s,k)=>known(k)?s.gear?.[k]||1:0;
const cost=(s,k)=>known(k)?tools[k].cost[level(s,k)-1]||null:null;
const capacity=(s,k)=>field(k)?reach[level(s,k)]:0;
const ease=s=>relief[level(s,'rod')];
const effect=(k,n)=>k==='rod'?(relief[n]?'张力增长减慢 '+relief[n]+'%':'普通鱼线'):tools[k].verb+' '+reach[n]+' 畦';
function upgrade(s,k,expected=level(s,k)){
  const bill=cost(s,k);
  if(!bill||!s.gear||expected!==level(s,k)||!Workshop.spend(s,bill))return false;
  s.gear[k]++;
  F.note(s,'把'+tools[k].name+'升到了 '+names[s.gear[k]]+' 级。');
  return true;
}
const place=i=>i<6?'yard':'meadow';
const where=k=>k==='yard'?'小院':'屋后';
const number=i=>i<6?i+1:i-5;
const near=s=>s.place==='yard'||s.place==='meadow';
function plots(s,all){
  const indices=[];
  for(let i=0;i<6+s.cleared;i++){
    if(i<6&&i>=s.yardPlots)continue;
    if(all||s.place===place(i))indices.push(i);
  }
  return indices;
}
function eligible(s,k,i){
  const p=s.plots[i];
  return !!p&&(k==='can'?!F.ripe(p)&&!p.watered&&s.weather!=='rain':k==='sickle'&&F.ripe(p));
}
// 距离按原绘本的脚下坐标计算。指定起点后先走该片的近畦，再去另一片地。
function plan(s,k,start=null,all=true){
  if(!field(k)||!near(s))return [];
  const candidates=plots(s,all).filter(i=>eligible(s,k,i));
  const focus=candidates.includes(start)?start:null,site=focus===null?s.place:place(focus);
  const [x,y]=focus===null?[s.x,s.y]:Valley.plots[focus];
  const distance=i=>Math.hypot(Valley.plots[i][0]-x,Valley.plots[i][1]-y);
  return candidates.sort((a,b)=>Number(place(a)!==site)-Number(place(b)!==site)||distance(a)-distance(b)||a-b)
    .slice(0,capacity(s,k));
}
function use(s,k,start=null,all=true){
  const result={done:[],goods:{},blocked:0};
  for(const i of plan(s,k,start,all)){
    const id=s.plots[i].id,n=s.bag[id],kind=F.tend(s,i);
    if(kind==='full'){result.blocked++;continue}
    if(kind==='water'||kind==='harvest')result.done.push(i);
    if(kind==='harvest')result.goods[id]=(result.goods[id]||0)+s.bag[id]-n;
  }
  if(Object.keys(result.goods).length)window.Hearth?.enjoy(s,'harvest',2);
  return result;
}
function book(ui,state){
  const {show,btn,item,controls,save,travel,flash}=ui;
  let selected='can',start=null,all=true;
  const small=t=>'<small>'+t+'</small>';
  const page=(key,title,body)=>show(key,title,body,'wide-page gear-page');
  function effectBar(k,n){
    const next=n+1;
    const sample=(grade,label)=>{
      const slots=Array.from({length:k==='rod'?3:10},(_,i)=>'<i class="'+(i<(k==='rod'?grade-1:reach[grade])?'lit':'')+'"></i>').join('');
      return '<div><b>'+label+' · '+names[grade]+' 级</b>'+small(effect(k,grade))+
        '<span class="gear-bar">'+slots+'</span></div>';
    };
    return '<div class="gear-compare">'+sample(n,'现在')+(n<4?'<span>›</span>'+sample(next,'升级后'):'')+'</div>';
  }
  function portrait(k,n){
    return '<div class="gear-image quality-'+n+'">'+item(tools[k].icon)+
      '<span>'+names[n]+'</span></div>';
  }
  function chooseTools(s){
    return '<div class="gear-tools">'+ids.map(k=>btn('gear',portrait(k,level(s,k))+
      '<span>'+tools[k].name+'</span>','gear-tab'+(k===selected?' active':''),k)).join('')+'</div>';
  }
  function board(s,k,ids){
    const fields=plots(s,all);
    return [s.place,s.place==='yard'?'meadow':'yard'].map(site=>{
      const cells=fields.filter(i=>place(i)===site);
      if(!cells.length)return '';
      return '<div class="gear-row"><b>'+where(site)+'</b><div class="gear-cells">'+cells.map(i=>{
        const p=s.plots[i],on=ids.includes(i),can=eligible(s,k,i);
        const label=!p?'空地':F.ripe(p)?'成熟':p.watered?'已浇':'生长中';
        const tip=where(site)+'第'+number(i)+'畦'+(p?' · '+F.data[p.id].name:'')+' · '+label;
        return '<button data-act="gearStart" data-id="'+i+'" aria-label="'+tip+'" aria-pressed="'+on+'" '+
          (can?'':'disabled')+' class="gear-bed'+(on?' on':'')+(i===ids[0]?' first':'')+'">'+
          item(p?p.id:'seed')+small(number(i)+' · '+(on?'已选':label))+'</button>';
      }).join('')+'</div></div>';
    }).join('');
  }
  function receipt(k,result){
    if(!result)return '';
    const n=result.done.length,yard=result.done.filter(i=>i<6).length;
    const sites=[yard?'小院 '+yard+' 畦':'',n-yard?'屋后 '+(n-yard)+' 畦':''].filter(Boolean);
    const label=!n?'菜地没有变化':(k==='can'?'浇好':'收好')+'了 '+sites.join('、');
    const goods=Object.entries(result.goods).map(([id,num])=>'<span>'+item(id)+F.data[id].name+' +'+num+'</span>').join('');
    return '<div class="gear-result" role="status"><b>'+label+'</b>'+goods+
      (result.blocked?small(result.blocked+' 畦没能装下，仍留在田里。'):'')+'</div>';
  }
  function gear(k='',result){
    if(known(k)){selected=k;start=null}
    const s=state(),id=selected,n=level(s,id),tool=tools[id];
    const intro=chooseTools(s)+effectBar(id,n);
    const upgradeLink=n<4?btn('gearPlan','升级到 '+names[n+1]+' 级','soft',id):'';
    let body='';
    if(id==='rod'){
      body='<p>收线时，鱼线绷紧得慢一些。鱼猛地往外冲时仍要松手。随时能抛竿，想多带鱼回家，可以去水边升级钓位。</p>'+
        controls(btn('spots','去水边试竿','primary'),upgradeLink);
    }else if(!near(s)){
      body='<p>到菜地旁就能用'+tool.name+'。只照料小院和屋后的普通菜畦。</p>'+
        controls(btn('gearTravel','去小院','primary','yard'),btn('gearTravel','去屋后','soft','meadow'),upgradeLink);
    }else{
      const chosen=plan(s,id,start,all);
      const word=chosen.length?tool.verb+' · '+chosen.length+' 畦':id==='sickle'?'还没有熟菜':s.weather==='rain'?'雨雪已浇过':'不用浇水';
      const sites='<div class="tabs">'+btn('gearScope','两地一起',all?'on':'','both')+btn('gearScope','只做这里',all?'':'on','here')+'</div>';
      body=receipt(id,result)+(id==='sickle'?small('仓库空 '+Warehouse.free(s)+' 格。能放下整畦才收，收好自动入库。'):'')+
        controls(btn('gearUse',word,'primary',id,!chosen.length),upgradeLink,result?.blocked?btn('warehouse','整理仓库'):'')+
        sites+board(s,id,chosen)+'<p>绿框是这次要照看的菜，金边的是起点。点一畦换起点，再从近到远做。梯田、麦田和留菜都不动。</p>';
    }
    page('gear','随身工具箱',intro+body+small('工具不会磨损。'+(n===4?'这件已经升到最高级。':''))+
      controls(btn('journal','回到手记','sub'),btn('close','收好工具','sub')));
  }
  function gearPlan(k){
    if(!known(k))return;
    const s=state(),bill=cost(s,k),n=level(s,k);
    if(!bill){gear(k);return}
    const lines=Object.entries(bill).map(([id,need])=>{
      const have=Workshop.amount(s,id),info=materials[id];
      const source=info?btn('worksSite',info[1],'soft',info[0]):id==='wool'?btn('pen','去羊圈','soft','sheep'):btn('orderBoard','交订单');
      return '<div class="row">'+item(id==='coins'?'coin':id)+'<div class="desc">'+Workshop.labels[id]+' · '+have+' / '+need+
        small(have>=need?'够用了':'差 '+(need-have))+'</div>'+(have<need?source:'')+'</div>';
    }).join('');
    page('gearPlan','升级'+tools[k].name,effectBar(k,n)+lines+'<p>周转区的材料可以直接用，保管区和晚饭预留的照旧留下。</p>'+
      controls(btn('gear','返回','soft',k),btn('gearImprove','确认升级','primary',k+'-'+n,!Workshop.afford(s,bill)))+
      controls(btn('materialShop','高价买建材','sub'),btn('warehouse','去仓库','sub')));
  }
  function gearImprove(token){
    const [k,v]=String(token).split('-'),s=state();
    if(!upgrade(s,k,+v)){if(known(k))gearPlan(k);flash('等级或材料变了，先看看再决定。');return}
    save();gear(k);Nature.play('chop');
    flash(tools[k].name+'已升到 '+names[level(s,k)]+' 级。');
  }
  function gearUse(id){
    if(!field(id)||id!==selected)return;
    const s=state(),result=use(s,id,start,all);
    start=null;
    if(result.done.length){
      save();Scene.refresh();Scene.draw();
      Nature.play(id==='can'?'water':'harvest');
    }
    gear('',result);
  }
  function gearStart(i){start=+i;gear()}
  function gearScope(scope){start=null;all=scope==='both';gear()}
  function gearTravel(place){
    if(['yard','meadow'].includes(place))travel(place,()=>gear(selected));
  }
  return {gear,gearPlan,gearImprove,gearStart,gearUse,gearScope,gearTravel};
}
window.Gear={create,validate,level,capacity,cost,upgrade,ease,plan,use,book,ids,tools,names};
})();

;
// 经营账本。金币按实际余额变化登记，领到手的物品另记数量，报价只用于估算。
(() => {
  'use strict';
  const F=window.Farm,R=window.Ranch;
  const prices={wood:24,stone:30,brick:36,beam:48};
  const keys=Object.keys(prices),limit=100000000;
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  const zero=()=>Object.fromEntries(keys.map(k=>[k,0]));
  const fresh=(day,balance)=>({day,open:balance,balance,income:0,spent:0,sales:0,expanded:0,wages:0,imports:0,duckOrder:false,
    sold:{},gathered:{},made:zero()});
  const create=()=>({pages:[fresh(1,20)],local:zero()});
  const start=s=>{s.ledger={pages:[fresh(s.day,s.coins)],local:zero()}};
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('经营账本缺了一页。')};
    check(raw&&raw.local&&Array.isArray(raw.pages)&&raw.pages.length&&raw.pages.length<=14);
    const out={pages:[],local:zero()};
    for(const k of keys){
      check(valid(raw.local[k])&&raw.local[k]<=limit*2);out.local[k]=raw.local[k];
    }
    for(const p of raw.pages){
      check(p&&valid(p.day)&&p.day>0&&p.day<=s.day&&(!out.pages.length||p.day<out.pages.at(-1).day));
      const q=fresh(p.day,0);
      for(const k of ['open','balance','income','spent','sales','expanded','wages','imports']){
        check(valid(p[k]));q[k]=p[k];
      }
      check(typeof p.duckOrder==='boolean');q.duckOrder=p.duckOrder;
      check(q.balance===q.open+q.income-q.spent&&q.balance<=limit);
      for(const k of ['sold','gathered','made']){
        check(p[k]&&typeof p[k]==='object'&&!Array.isArray(p[k]));
        for(const [id,n] of Object.entries(p[k])){
          check(valid(n)&&(k==='made'?keys.includes(id):Object.hasOwn(Workshop.labels,id)));
          q[k][id]=n;
        }
      }
      out.pages.push(q);
    }
    return out;
  }
  function observe(s){
    const a=s.ledger;if(!a?.pages)return;
    if(a.pages[0].day!==s.day){a.pages.unshift(fresh(s.day,a.pages[0].balance));a.pages.length=Math.min(14,a.pages.length)}
    const p=a.pages[0],diff=s.coins-p.balance;
    if(diff>0)p.income+=diff;
    if(diff<0)p.spent-=diff;
    p.balance=s.coins;
    // 把仓库和背篓视为同一处材料来源。记账按自产先用，不因来回搬动增发额度。
    for(const k of keys)a.local[k]=Math.min(a.local[k],(k==='wood'?s.bag.wood:s.ranch.stock[k])+(s.warehouse.stock[k]||0));
    return p;
  }
  function turnDay(s,n){
    const current=observe(s);
    if(!current)return;
    const a=s.ledger;
    for(let i=Math.max(1,n-13);i<=n;i++)a.pages.unshift(fresh(s.day+i,s.coins));
    a.pages.length=Math.min(14,a.pages.length);
  }
  function order(s){
    const p=s.ledger.pages[0];
    if(p.day!==s.day||p.duckOrder||F.available(s,'duckEgg')<3||s.bag.flour>limit-2||s.bag.milk>limit-2)return false;
    if(!F.take(s,'duckEgg',3))return false;
    p.duckOrder=true;s.bag.flour+=2;s.bag.milk+=2;
    F.note(s,'给薇拉送了三枚鸭蛋，她把做蛋挞的鲜奶和面粉送到了门口。');
    return true;
  }
  function sale(s,k,n,v){
    const p=observe(s);if(!p)return;
    p.sales+=v;
    if(n&&Object.hasOwn(Workshop.labels,k))p.sold[k]=(p.sold[k]||0)+n;
  }
  function harvest(s,items){
    const p=observe(s);if(!p)return;
    for(const [k,n] of Object.entries(items))if(n&&Object.hasOwn(Workshop.labels,k))p.gathered[k]=(p.gathered[k]||0)+n;
  }
  function produce(s,k,n){
    const p=observe(s);if(!p||!keys.includes(k)||!n)return;
    p.made[k]+=n;s.ledger.local[k]+=n;
    F.addOnce(s.flags,'works-'+k);
    if(keys.every(id=>s.flags.includes('works-'+id)))F.record(s,'worksPride','木料、石料、红砖、房梁，山脚下的四间工场都出货了。');
  }
  function wages(s,n){const p=observe(s);if(p)p.wages+=n}
  function expansion(s,k,n,cost,local){
    const p=observe(s);if(!p)return;
    p.expanded+=cost.coins||0;
    if(local)F.record(s,'localPen','牧场的'+R.animals[k].house+'扩建了。自己采的木料，终于也派上了用场。');
  }
  function buy(s,k,n){
    if(s.place!=='village'||!keys.includes(k)||![1,5,10].includes(n))return false;
    const price=n*prices[k],box=k==='wood'?s.bag:s.ranch.stock;
    if(s.coins<price||box[k]+n>limit)return false;
    observe(s);s.coins-=price;box[k]+=n;
    const p=observe(s);if(p)p.imports+=price;
    return true;
  }
  function book(ui,state){
    const {show,btn,controls,item,travel,sync,flash}=ui;
    const words=pack=>Object.entries(pack).filter(([,n])=>n).map(([k,n])=>Workshop.labels[k]+' × '+n).join('、')||'还没有';
    const metric=(title,value)=>'<span>'+title+'<b>'+value+'</b></span>';
    const detail=(title,value)=>'<div class="ledger-detail"><b>'+title+'</b><span>'+value+'</span></div>';
    function ledger(index){
      const s=state();observe(s);
      const pages=s.ledger.pages,i=Math.min(pages.length-1,Math.max(0,+index||0)),p=pages[i];
      const margin=p.income-p.spent,worth=keys.reduce((n,k)=>n+p.made[k]*prices[k],0);
      const prev=pages[i+1],diff=prev?margin-(prev.income-prev.spent):0;
      const head=controls(btn('ledger','前一天','soft',i+1,i+1>=pages.length),
        '<b>第 '+p.day+' 天 · '+F.seasonName(p.day)+'</b>',btn('ledger','后一天','soft',i-1,i===0));
      show('ledger','经营账本',head+
        '<div class="ledger-grid">'+metric('期初',p.open)+metric('进账','+'+p.income)+metric('支出','−'+p.spent)+
        metric('结余变化',(margin>0?'+':'')+margin)+'</div>'+
        '<p>手头 '+p.balance+' 金币'+(prev?'，比前一天的净增额'+(!diff?'相同':(diff>0?'多 ':'少 ')+Math.abs(diff)):'')+'。</p>'+
        detail('卖货收入',p.sales+' 金币 · '+words(p.sold))+detail('实际收获',words(p.gathered))+
        detail('山麓出料',words(p.made))+detail('支出明细','圈舍 '+p.expanded+' · 工钱 '+p.wages+' · 补料 '+p.imports+' · 其他 '+Math.max(0,p.spent-p.expanded-p.wages-p.imports))+
        '<p>这批自产建材若从镇上买，要花 '+worth+' 金币。这个数仅供比价，没算进收入。账本保留最近 14 个谷中日。</p>'+
        controls(btn('outlook','明日打算','primary'),btn('works','领建材'),btn('materialShop','去补货'),btn('hopes','我的计划')),'wide-page');
    }
    let qty=1;
    function materialShop(size){
      const s=state();if(s.place!=='village')return travel('village',()=>materialShop(size));
      if([1,5,10].includes(+size))qty=+size;
      const rows=keys.map(k=>{
        const price=prices[k]*qty,id=Works.ids.find(j=>Works.plans[j].product===k);
        return '<div class="row">'+item(k)+'<div class="desc">'+Workshop.labels[k]+' · 有 '+Workshop.amount(s,k)+' 份<small>每份 '+prices[k]+' 金币</small>'+
          btn('worksSite','去'+Works.plans[id].name,'sub',id)+'</div>'+btn('orderMaterial',price+' 金币','primary',k,s.coins<price)+'</div>';
      }).join('');
      show('materialShop','钟楼建材铺 · '+s.coins+' 金币','<p>从山上送来，价格高。急用时补几份就好。买料不占卖货加成。</p>'+
        controls(...[1,5,10].map(n=>btn('materialShop',n+' 份',qty===n?'primary':'soft',n)))+rows+
        controls(btn('works','回工场'),btn('ledger','查账本')),'wide-page');
    }
    function orderMaterial(k){
      if(!keys.includes(k))return;
      show('orderMaterial','确定补货吗？','<p>'+qty+' 份'+Workshop.labels[k]+'，要付 '+qty*prices[k]+' 金币。交货后还剩 '+(state().coins-qty*prices[k])+' 金币。</p>'+
        controls(btn('materialShop','再想一想'),btn('buyMaterial','确认购买','primary',k)));
    }
    return {ledger,materialShop,orderMaterial,buyMaterial(k){
      if(!buy(state(),k,qty))return flash('这笔补货没有成功，钱还在。');
      sync();materialShop(qty);Nature.play('coins');flash('收到 '+qty+' 份'+Workshop.labels[k]+'。');
    }};
  }
  window.Ledger={prices,order,create,start,validate,observe,turnDay,sale,harvest,produce,wages,expansion,buy,book};
})();

;
// 一页记五件想做的事。第一件显示在手记，后面的也能先做完。材料只估算，不代扣。
(() => {
  'use strict';
  const F=window.Farm,R=window.Ranch,T=window.Terrace,M=window.Workshop,W=window.Wheat;
  const Box=window.Warehouse,H=window.Haul,U=window.Tiers,X=window.Works,G=window.Gear,limit=5;
  const groups={
    pens:['养一群小动物','henHouse'],store:['多存一点，运得更远','handcart'],
    fields:['开一块新地','wheat'],castle:['建自己的城堡','hall'],
    street:['装点工坊街','pavilion'],walk:['今天想慢一点','rod'],
    home:['把小院装扮起来','house']
  };
  const catalog=Object.create(null),keys=[];
  const add=(key,group,title,pic,check,go,cost={},requirements=()=>[],optional={})=>{
    catalog[key]={key,group,title,pic,check,go,cost,requirements,...optional};keys.push(key);
  };
  const step=(what,have,need,go)=>({what,have,need,go});
  const materialSites={wood:'lumberyard',stone:'quarry',brick:'kiln',beam:'sawmill'};
  if(X){
    groups.works=['开办山麓工场','lumberyard'];
    for(const id of X.ids){
      const plan=X.plans[id];
      for(const [i,cost] of plan.costs.entries()){
        const n=i+1,go=['worksPlan',id];
        add('works-'+id+'-'+n,'works',(i?plan.name+' · '+n+' 级':'开办'+plan.name),id,
          s=>X.level(s,id)>=n,go,cost,s=>i?[step(plan.name+'的等级',X.level(s,id),i,go)]:[],
          {detail:'每天产 '+plan.rates[i]+' 份'+M.labels[plan.product]+'。',show:s=>X.level(s,id)===i});
      }
    }
  }
  if(G){
    groups.gear=['升级随身工具','sickle'];
    for(const id of G.ids){
      const tool=G.tools[id],go=['gearPlan',id];
      for(const [i,cost] of tool.cost.entries()){
        const n=i+2;
        add('gear-'+id+'-'+n,'gear',tool.name+' · '+n+' 级',tool.icon,
          s=>G.level(s,id)>=n,go,cost,s=>n>2?[step(tool.name+'的等级',G.level(s,id),n-1,go)]:[],
          {show:s=>G.level(s,id)===n-1});
      }
    }
  }
  const A=window.Angling;
  if(A?.level){
    groups.piers=['修整三处钓位','float'];
    for(const [id,spot] of Object.entries(A.spots)){
      const icon={dock:'float',bridge:'lure',pool:'fly'}[id],go=['pier',id];
      for(let n=2;n<=4;n++){
        const bill=A.price(id,n);
        add('pier-'+id+'-'+n,'piers',spot.name+' · '+n+' 级',icon,
          s=>A.level(s,id)>=n,go,bill,s=>n>2?[step(spot.name+'的等级',A.level(s,id),n-1,go)]:[],
          {detail:'每天可带走 '+A.limit({piers:{[id]:n}},id)+' 条鱼，放流不占名额。',show:s=>A.level(s,id)===n-1});
      }
    }
  }
  for(const k of R.ids){
    const a=R.animals[k];
    a.costs.forEach((cost,i)=>{
      const n=i+1;
      const name=(i||k==='hen'?'扩建':'搭好')+a.house+' · '+(2*n)+' 个领养位';
      add('pen-'+k+'-'+n,'pens',name,k+'House',
        s=>R.level(s,k)>=n||k==='pig'&&n===1&&s.sty,['pen',k],cost,
        s=>i?[step(a.house+'的等级',R.level(s,k),i,['pen',k])]:[],{show:s=>R.level(s,k)===i});
    });
  }
  Box.tiers.forEach(({name,icon,cost},i)=>{
    if(!i)return;
    add('store-'+(i+1),'store','扩建'+name,icon,s=>Box.level(s)>i,['warehousePlan'],cost,
      s=>i===4?[step('城堡主楼',+R.castle(s).includes('hall'),1,['castlePlan','hall'])]:[],{show:s=>Box.level(s)===i});
  });
  H.tiers.forEach(({name,icon,cost},i)=>{
    if(!i)return;
    add('haul-'+(i+1),'store','置办'+name,icon,s=>H.level(s)>i,['haulGear'],cost,s=>{
      const req=i>1?[step('换上'+H.tiers[i-1].name,H.level(s),i,['haulGear'])]:[];
      if(i===1){
        const goal=H.basket(s);
        req.push({...step('收菜或卖货，任选一项',+goal.ready,1,['haulGear']),detail:goal.text});
      }
      if(i===3)req.push(step('风车磨坊',+R.castle(s).includes('windmill'),1,['castlePlan','windmill']));
      if(i===4)req.push(step('六座城堡建筑',R.castle(s).filter(Boolean).length,6,['castle']));
      return req;
    });
  });
  const price=f=>f.cost?{coins:f.cost,wood:f.wood}:{};
  for(const where of ['yard','meadow']){
    const yard=where==='yard',size=s=>yard?s.yardPlots??6:s.cleared;
    for(let n=yard?4:1;n<=(yard?6:4);n++){
      const cost=s=>F.fieldCost({...s,[yard?'yardPlots':'cleared']:n-1},where)||{};
      add(where+'-'+n,'fields',(yard?'小院':'屋后')+'第 '+n+' 畦',yard?'veggies':'axe',
        s=>size(s)>=n,['clear',where],s=>({coins:cost(s).coins||0,wood:cost(s).wood||0}),
        s=>cost(s).harvests?[step('收菜次数',s.harvests,cost(s).harvests,['travel','yard'])]:[],
        {show:s=>size(s)===n-1&&!!F.fieldCost?.(s,where)});
    }
  }
  W.rows.forEach((q,i)=>{
    add('wheat-'+i,'fields','开垦'+q.name,'wheat',s=>W.stage(s,i)>=0,['furrow',i],price(q),s=>{
      const req=[];
      if(i)req.push(step('前面的麦垄',W.open(s),i,['furrow',Math.min(i,W.open(s))]),
        step('割麦茬数',W.cuts(s),q.cuts,['wheat']));
      req.push(step('拔草清垄',+(W.stage(s,i)>-2),1,['furrow',i]));
      if(q.hours)req.push({...step('歇土',+(W.stage(s,i)>=-1&&!W.remaining(s,i)),1,['furrow',i]),
        remaining:W.stage(s,i)===-1?W.remaining(s,i):0});
      return req;
    });
  });
  T.fields.forEach((q,i)=>{
    if(!i)return;
    add('terrace-'+i,'fields','开垦'+q.name,T.ids[i],s=>T.opened(s,i),['field',i],price(q),
      s=>[step('前面的梯田',s.terrace.open,i,['field',Math.min(i,s.terrace.open)]),
        step('采收茬数',T.harvests(s),q.harvests,['terrace']),step('收过的品种',T.kinds(s),q.kinds,['terraceSeeds'])]);
  });
  for(const k of R.buildings){
    const p=R.plans[k];
    add('castle-'+k,'castle','建好'+p.name,k,s=>R.castle(s).includes(k),['castlePlan',k],p.cost);
  }
  for(const k of M.buildings){
    const p=M.plans[k];
    add('shop-'+k,'street','建好'+p.name,k,s=>M.built(s,k),['shopfront',k],p.cost);
  }
  for(const k of window.Hearth.ids){
    const p=window.Hearth.items[k];
    add('home-'+k,'home','添置'+(k==='kennel'?'金毛的小窝':p.name),k,s=>s.buildings.includes(k),['toMarket','build'],{coins:p.price,wood:p.wood});
  }
  add('home-boathouse','home','打开老船屋','boat',s=>!!s.lake.opened,['lake']);
  add('home-garden','home','在山坡种下苹果树','sapling',s=>!!s.garden.planted,['garden']);
  // 每个等级只列本级费用。合计时沿前置关系回溯，多个心愿共用的楼、田或修缮只算一次。
  if(U){
    groups.improve=['小院和山谷修缮','axe'];
    groups.battlement=['城堡修缮','tower'];
    groups.shopwork=['工坊街修缮','windmill'];
    for(const id of U.ids){
      const p=U.plans[id],castle=R.buildings.includes(id),shop=M.buildings.includes(id);
      const group=castle?'battlement':shop?'shopwork':'improve';
      const base=id==='sty'?'pen-pig-1':(castle?'castle-':shop?'shop-':'home-')+id;
      const name=id==='sty'?'牧场猪窝':id==='coop'?'牧场鸡舍':p.name;
      for(let n=2;n<=4;n++){
        const before=n>2?'tier-'+id+'-'+(n-1):catalog[base]?base:'';
        add('tier-'+id+'-'+n,group,name+' · '+n+' 级',p.icon,
          s=>U.level(s,id)>=n,['improve',id],()=>U.price(id,n),s=>[
            step(name+'的等级',U.level(s,id),n-1,U.level(s,id)?['improve',id]:id==='sty'?['pen','pig']:p.go)
          ],{before,building:id,level:n});
      }
    }
  }
  // 轻松的小事从选择那一刻起算。以前已经钓过鱼也可以再许一次愿。
  const slow=(key,title,pic,measure,go,detail,show=()=>true)=>
    add(key,'walk',title,pic,(s,base)=>measure(s)>base,go,{},()=>[],{measure,detail,show});
  slow('fish','钓上一尾鱼','rod',s=>s.fishCount,['travel','brook'],'从钓台、回湾或松影潭下竿，放流也算。');
  slow('rest','找个地方坐坐','bench',s=>s.garden.quiet,['hopeSit'],'坐在湖边听听水声。今天在别处歇脚也算。',s=>s.garden.lastRest!==s.day);
  slow('play','陪金毛玩一次','dog',s=>s.pet,['dog'],'摸摸它，或是扔个球，等它把球叼回来。');
  slow('star','连一幅新星图','scope',s=>Stargaze.count(s),['stargaze'],'找一张还没点亮的星图，从金圈开始。',s=>Stargaze.count(s)<Stargaze.total);
  slow('picnic','去山坡花园走走','blossom',s=>+(s.place==='garden'),['travel','garden'],'穿过松影林，去山坡上看看远处的钟楼。',s=>s.place!=='garden');
  const valid=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const known=k=>typeof k==='string'&&Object.hasOwn(catalog,k);
  const blank=()=>({key:'',since:0,base:0});
  const create=()=>({...blank(),later:[],done:[]});
  const entries=s=>{
    const {key,since,base,later=[]}=s.hopes;
    return key?[{key,since,base},...later]:[];
  };
  function set(s,list){
    Object.assign(s.hopes,list[0]||blank(),{later:list.slice(1)});
    return true;
  }
  const today=s=>s.hopes.done.filter(e=>e.day===s.day);
  // 两处旧猪窝并入一个圈舍。只有新旧两种名字指向同一项时才折叠，不接受真正的重复目标。
  function mergePens(raw){
    if(!raw||!Array.isArray(raw.done)||raw.later!==undefined&&!Array.isArray(raw.later))return raw;
    const merge=list=>{
      const names=new Set(),out=[];
      for(const e of list){
        if(!e||!['home-sty','pen-pig-1'].includes(e.key)){out.push(e);continue}
        if(names.has(e.key))throw Error('猪窝的心愿记了两次。');
        names.add(e.key);
        if(names.size===1)out.push({...e,key:'pen-pig-1'});
      }
      return out;
    };
    const done=merge(raw.done),list=merge(raw.key?[raw,...raw.later||[]]:[]);
    if(!raw.key)return {...raw,done};
    const prior=done.some(e=>e?.key==='pen-pig-1');
    const pending=prior&&[raw,...raw.later||[],...raw.done].some(e=>e?.key==='home-sty')?
      list.filter(e=>e?.key!=='pen-pig-1'):list;
    return {...(pending[0]||blank()),later:pending.slice(1),done};
  }
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('心愿手记里少了一页。')};
    if(raw===undefined)return create();
    raw=mergePens(raw);
    check(raw&&valid(raw.since,s.day)&&valid(raw.base,100000000)&&Array.isArray(raw.done)&&raw.done.length<=keys.length+48);
    const a=create();
    for(const entry of raw.done){
      check(entry&&known(entry.key)&&entry.day>0&&valid(entry.day,a.done.at(-1)?.day||s.day)&&
        !a.done.some(e=>e.key===entry.key&&e.day===entry.day));
      const target=catalog[entry.key];
      check(target.measure||target.check(s));
      const item={key:entry.key,day:entry.day};
      if(entry.first!==undefined||entry.times!==undefined){
        check(target.measure&&valid(entry.first,entry.day)&&entry.first>0&&valid(entry.times,entry.day-entry.first+1)&&entry.times>=2);
        item.first=entry.first;item.times=entry.times;
      }
      a.done.push(item);
    }
    const later=raw.later===undefined?[]:raw.later;
    check(Array.isArray(later)&&later.length<limit);
    if(raw.key==='')check(!raw.since&&!raw.base&&!later.length);
    else{
      const seen=new Set();
      for(const e of [raw,...later]){
        check(e&&known(e.key)&&!seen.has(e.key)&&valid(e.since,s.day)&&e.since>0&&valid(e.base,100000000));
        const goal=catalog[e.key];
        check(!a.done.some(v=>v.key===e.key&&(!goal.measure||v.day>=e.since)));
        check(goal.measure?e.base<=goal.measure(s):e.base===0);
        const item={key:e.key,since:e.since,base:e.base};
        if(!seen.size)Object.assign(a,item);else a.later.push(item);
        seen.add(e.key);
      }
    }
    return a;
  }
  function selectable(s,key){
    const q=catalog[key];
    return !!(known(key)&&(!q.show||q.show(s))&&(q.measure||!q.check(s))&&!today(s).some(e=>e.key===key));
  }
  function choose(s,key){
    if(!selectable(s,key)||entries(s).some(q=>q.key===key))return false;
    Object.assign(s.hopes,{key,since:s.day,base:catalog[key].measure?.(s)||0});return true;
  }
  function addPlan(s,key,replace=''){
    const list=entries(s),at=replace?list.findIndex(e=>e.key===replace):list.length;
    if(at<0||at>=limit||!known(key)||list.some(e=>e.key===key))return false;
    const q=catalog[key];
    if(q.measure?!selectable(s,key):q.check(s))return false;
    list[at]={key,since:s.day,base:q.measure?.(s)||0};
    return set(s,list);
  }
  function move(s,key,to){
    const list=entries(s),i=list.findIndex(e=>e.key===key);
    if(i<0||i===to||!valid(to,list.length-1))return false;
    list.splice(to,0,list.splice(i,1)[0]);
    return set(s,list);
  }
  function cancel(s,key=s.hopes.key){
    const list=entries(s),i=list.findIndex(q=>q.key===key);
    if(i<0)return false;
    list.splice(i,1);return set(s,list);
  }
  function observe(s){
    const a=s?.hopes;
    if(!a?.key)return false;
    const list=entries(s),remaining=[];
    for(const e of list){
      const key=e.key,q=catalog[key];
      if(!q.check(s,e.base)){remaining.push(e);continue}
      const prior=a.done.findIndex(d=>d.key===key);
      const stamp={key,day:s.day};
      if(q.measure&&prior>=0){
        const last=a.done.splice(prior,1)[0];
        stamp.first=last.first||last.day;stamp.times=(last.times||1)+1;
      }
      a.done.unshift(stamp);
      F.note(s,'心愿手记 · '+q.title+'。');
    }
    return remaining.length!==list.length&&set(s,remaining);
  }
  const sources={
    coins:['交订单','orderBoard'],wood:['采木场','worksSite','lumberyard'],stone:['采石场','worksSite','quarry'],
    brick:['砖窑','worksSite','kiln'],beam:['木工坊','worksSite','sawmill'],wool:['去羊圈','pen','sheep'],
    flour:['去磨面','mill'],cloth:['去织布','shopfront','loom'],daisies:['去草甸','travel','meadow'],
    shell:['去溪桥','travel','brook'],milk:['杂货摊','toMarket','store'],egg:['去鸡舍','seeCoop'],
    rose:['种玫瑰','terrace'],wheat:['去麦坡','wheat'],pumpkin:['种南瓜','terrace'],
    lavender:['种薰衣草','terrace'],sunflower:['种向日葵','terrace'],grape:['种葡萄','terrace'],
    cheese:['做奶酪','shopfront','dairy'],sachet:['做香囊','shopfront','loom'],
    bun:['烤面包','shopfront','bakery'],jam:['做果酱','shopfront','bakery'],
    mint:['采薄荷','travel','wood'],berry:['采黑莓','travel','wood'],apple:['摘苹果','travel','meadow'],
    honey:['取蜂蜜','travel','meadow']
  };
  const boxes=k=>k==='wool'?['wool','fleece']:[k];
  // 周转区已经包含在可用量里。只有保管区的物资才需另行取出。
  const stored=(s,k)=>Math.min(Box.maximum(s,k,'out'),s.warehouse.stock[k]||0);
  const costOf=(s,q)=>typeof q.cost==='function'?q.cost(s):q.cost;
  function suppliesFor(s,cost){
    return Object.entries(cost).filter(([,n])=>n>0).map(([id,n])=>{
      const have=M.amount(s,id),missing=Math.max(0,n-have);
      const stock=id==='coins'?0:boxes(id).reduce((sum,k)=>sum+stored(s,k),0);
      return {id,n,have,missing,stock,source:sources[id]||['去小院','travel','yard']};
    });
  }
  const supplies=(s,key)=>known(key)?suppliesFor(s,costOf(s,catalog[key])):[];
  function before(key){
    const q=catalog[key];
    if(q.before)return [q.before];
    const n=Number(key.split('-').at(-1)),prev=key.slice(0,key.lastIndexOf('-')+1)+(n-1);
    const steps=known(prev)?[prev]:[];
    if(key==='store-5')steps.push('castle-hall');
    if(key==='haul-4')steps.push('castle-windmill');
    if(key==='haul-5')steps.push(...R.buildings.map(id=>'castle-'+id));
    return steps;
  }
  function total(s,targets=entries(s)){
    const seen=new Set(),cost={},shares={};
    function visit(key){
      if(!known(key)||seen.has(key))return;
      const q=catalog[key];
      if(q.measure||q.check(s))return;
      for(const prior of before(key))visit(prior);
      seen.add(key);
      for(const [id,n] of Object.entries(costOf(s,q)))if(n)cost[id]=(cost[id]||0)+n;
    }
    for(const {key} of targets){
      const used={...cost};visit(key);
      shares[key]=suppliesFor(s,cost).flatMap(({id,have,stock,n})=>{
        const prior=used[id]||0;
        if(prior===n)return [];
        const due=n-prior,hand=Math.min(due,Math.max(0,have-prior));
        const take=Math.min(due-hand,Math.max(0,stock-Math.max(0,prior-have)));
        return [{id,due,hand,take,gap:due-hand-take}];
      });
    }
    const items=suppliesFor(s,cost).map(a=>({...a,gap:Math.max(0,a.missing-a.stock)}));
    return {cost,items,steps:[...seen],shares,take:items.reduce((n,a)=>n+Math.min(a.stock,a.missing),0)};
  }
  // 正常还要做的谷中分钟数为 n，雇期内走双倍进度，到期后余量按正常速度生产。
  const workTime=(n,contract)=>Math.max(n/2,n-contract);
  const longest=rows=>rows.reduce((n,q)=>Math.max(n,q.minutes),0);
  function production(s,a){
    const site=materialSites[a.id],built=X.level(s,site)>0,rate=X.rate(s,site);
    const amount=X.amount(s,site),ready=Math.floor(amount),take=Math.min(ready,a.gap);
    const missing=a.gap-take,capacity=X.capacity(s,site),full=X.full(s,site);
    const normal=missing&&built?Math.max(0,a.gap-amount)*1440/rate:0;
    const staffed=X.staffed(s,site),left=X.timeLeft(s,site);
    const minutes=!missing?0:built?workTime(normal,left):null;
    const offers=!staffed&&normal?X.terms.map(days=>({
      days,price:X.wage(s,site,days),minutes:workTime(normal,days*1440)
    })):[];
    return {...a,site,built,ready,take,missing,capacity,full,staffed,paused:full&&staffed,left,minutes,offers,
      batches:built?Math.ceil(a.gap/capacity):0,perDay:X.output(s,site),
      price:missing*(window.Ledger?.prices[a.id]||0)};
  }
  // 四处并行。对完成时间相同的组合只选最短的雇期，先给工程本身留足金币。
  function staffing(rows,budget){
    const normal=longest(rows);
    const times=new Set(rows.flatMap(q=>[q.minutes,...q.offers.map(o=>o.minutes)]));
    let fallback=null;
    for(const target of [...times].sort((a,b)=>a-b)){
      if(target>=normal)break;
      const hires=[];
      for(const q of rows)if(q.minutes>target){
        const offer=q.offers.find(o=>o.minutes<=target);
        if(!offer)break;
        hires.push({...offer,site:q.site});
      }
      if(!hires.length||hires.length!==rows.filter(q=>q.minutes>target).length)continue;
      const price=hires.reduce((v,q)=>v+q.price,0);
      const option={hires,price,minutes:target,saved:normal-target};
      if(price<=budget)return option;
      // 暂时雇不起时也能看到需攒的最少工钱。
      if(!fallback||fallback.price>price)fallback=option;
    }
    return fallback;
  }
  function estimate(s,targets=entries(s)){
    const list=typeof targets==='string'?[{key:targets}]:targets;
    const info=total(s,list),coins=info.cost.coins||0,budget=s.coins-coins;
    const rows=X?info.items.filter(a=>materialSites[a.id]).map(a=>production(s,a)):[];
    const other=info.items.filter(a=>a.gap&&a.id!=='coins'&&!materialSites[a.id]);
    const unbuilt=rows.filter(q=>!q.built&&q.missing);
    const minutes=unbuilt.length?null:longest(rows);
    const buy=rows.reduce((v,q)=>v+q.price,0);
    const hire=staffing(rows.filter(q=>q.built),budget);
    const pre=info.steps.filter(k=>!list.some(q=>q.key===k));
    const req=info.steps.flatMap(k=>catalog[k].requirements(s)).filter(r=>r.have<r.need);
    return {info,rows,other,unbuilt,minutes,coins,budget,buy,hire,pre,req};
  }
  function localTime(minutes,now=Date.now()){
    const target=new Date(Math.ceil((now+minutes*F.minuteMs)/60000)*60000),today=new Date(now);
    const prefix=target.toDateString()===today.toDateString()?'今天':target.getMonth()+1+' 月 '+target.getDate()+' 日';
    return prefix+' '+String(target.getHours()).padStart(2,'0')+':'+String(target.getMinutes()).padStart(2,'0');
  }
  function progress(s,key=s.hopes.key){
    if(!known(key))return null;
    const q=catalog[key],req=q.requirements(s),items=supplies(s,key);
    const need=items.length+req.length,n=items.filter(a=>!a.missing).length+req.filter(a=>a.have>=a.need).length;
    const take=items.reduce((sum,a)=>sum+Math.min(a.missing,a.stock),0);
    return {q,req,items,n,need,take,ready:n===need};
  }
  // 在仓库里按当前缺口取出。用同一套出库接口，自动整理不会把刚取出的东西收回去。
  function withdraw(s,key=s.hopes.key){
    let count=0;
    if(key!=='all'&&!entries(s).some(e=>e.key===key))return 0;
    for(const {id,missing} of key==='all'?total(s).items:supplies(s,key)){
      let left=missing;
      if(!left||id==='coins')continue;
      for(const k of boxes(id)){
        const n=Math.min(left,stored(s,k));
        if(n>0){const taken=Box.move(s,k,'out',n);left-=taken;count+=taken}
      }
    }
    return count;
  }
  function headline(s){
    if(!s.hopes?.key)return s.hopes&&today(s).length?'今天完成了 '+today(s).length+' 个心愿':'挑一件想做的事';
    const {q,n,need,ready}=progress(s);
    if(s.hopes.later.length)return q.title+' · 另有 '+s.hopes.later.length+' 个计划';
    if(q.measure)return q.title;
    const first=total(s).steps[0];
    if(first&&first!==q.key)return q.title+' · 先做「'+catalog[first].title+'」';
    return q.title+(ready?' · 可以动工':' · '+n+'/'+need+' 项');
  }
  function options(s,group){
    return keys.filter(k=>(!group||catalog[k].group===group)&&selectable(s,k));
  }
  function suggest(s){
    const choices=options(s).filter(k=>k!==s.hopes.key);
    const order=k=>{
      const d=progress(s,k);
      return d.q.measure?4:d.ready?0:d.take?1:d.need?2-d.n/d.need:3;
    };
    return choices.sort((a,b)=>order(a)-order(b))[0]||'';
  }
  // 不改变山谷时钟。倒计时统一按谷里一分钟等于现实二十秒换算。
  function upcoming(s){
    const out=[];
    const add=(label,icon,minutes,act,arg,detail='')=>out.push({label,icon,minutes:Math.max(0,minutes),act,arg,detail});
    for(const [i,p] of s.plots.entries())if(p){
      const d=F.data[p.id],wet=p.watered||s.weather==='rain';
      let left=(d.time-p.age)/(wet?2.2:1);
      const midnight=F.until(s,0)||1440;
      if(!wet&&left>midnight&&F.forecast(s.day+1)==='rain')left=midnight+(left-midnight)/2.2;
      add(d.name,p.id,left,'travel',i<6?'yard':'meadow',i<6?'小院':'屋后草甸');
    }
    for(const [i,row] of s.terrace.rows.entries())for(const [j,p] of row.entries())if(p)
      add(T.crops[p.id].name,p.id,T.left(s,p),'field',i,T.fields[i].name+' · '+(j?'右边':'左边'));
    for(const [i,q] of s.wheat.plots.entries()){
      if(W.stage(s,i)===-1)add(W.rows[i].name+'歇土','wheat',W.remaining(s,i),'furrow',i,'金穗麦坡');
      if(q.plant)add(W.types[q.plant.id].name,'wheat',W.remaining(s,i),'furrow',i,W.rows[i].name);
    }
    for(const id of M.stations)for(const job of s.workshop.jobs[id]){
      const product=Object.keys(M.recipes[job.key].out)[0];
      add(M.labels[product],product,job.end-M.stamp(s),'shopfront',id,id==='windmill'?job.hand?'手摇石磨':'风车磨坊':M.plans[id].name);
    }
    if(X)for(const id of X.ids)if(X.level(s,id)){
      const ready=X.ready(s,id),q=X.plans[id],where=X.full(s,id)?'已满，先领料':ready?'可领 '+ready+' 份':'下一份';
      add(q.name,q.product,ready?0:X.remaining(s,id),'worksSite',id,where);
    }
    for(const a of s.ranch.animals){
      const d=R.until(s,a),minutes=d?d*1440-s.minute:0;
      add(a.name+' · '+(R.grown(s,a)?M.labels[R.animals[a.kind].product]:'长大'),a.kind,minutes,'hopeAnimal',a.id,R.animals[a.kind].house);
    }
    return out.sort((a,b)=>a.minutes-b.minutes);
  }
  function book(ui,state,actions){
    const {show,controls,item,btn,sync,html,travel,rest,flash}=ui;
    const page=(id,title,body)=>show(id,title,body,'wide-page hope-page');
    const note=t=>'<p class="hope-note">'+t+'</p>';
    const small=t=>'<small>'+t+'</small>';
    const back=()=>btn('hopes','回心愿手记','sub');
    const clock=()=>btn('hopeTimes',item('alarm')+'还要多久');
    const go=(pair,text,cls='soft')=>btn(pair[0],text,cls,pair[1]??'');
    const header=(icon,title,detail)=>'<div class="hope-top">'+item(icon)+'<div><b>'+title+'</b>'+small(detail)+'</div></div>';
    let editing='';
    const choices=(s,group)=>keys.filter(k=>catalog[k].group===group&&
      (catalog[k].measure?selectable(s,k):!catalog[k].check(s)));
    const card=(act,k,pic,title,detail,cls='')=>btn(act,item(pic)+'<span><b>'+title+'</b>'+small(detail)+'</span>','hope-card '+cls,k);
    function picker(s){
      return '<div class="hope-groups">'+Object.entries(groups).map(([group,[title,id]])=>{
        const n=choices(s,group).length;
        return card('hopeGroup',group,id,title,n?n+' 件事可以挑':'先去别处逛逛');
      }).join('')+'</div>';
    }
    function recently(s){
      const list=today(s);
      return list.length?'<div class="hope-heading">今天做到了</div><div class="hope-stamps">'+
        list.map(e=>'<span>'+item(catalog[e.key].pic)+catalog[e.key].title+'</span>').join('')+'</div>':'';
    }
    const selected=(s,key)=>entries(s).some(e=>e.key===key);
    const bookDate=e=>'第 '+e.since+' 天写下';
    const keyBtn=(key,title,cls='soft')=>btn('hopeShow',title,cls,key);
    const tally=(s,key,info)=>{
      const q=catalog[key],share=info.shares[key],due=share.filter(a=>a.gap);
      if(q.measure)return q.detail;
      if(due.length)return '还缺 '+due.length+' 种 · '+M.labels[due[0].id]+'差 '+due[0].gap;
      if(!share.length&&supplies(s,key).length)return '材料已并入前面的计划';
      if(share.some(a=>a.take))return '保管区有余量，记得先领料';
      const path=total(s,[{key}]).steps;
      return path.length>1?'先做「'+catalog[path[0]].title+'」':
        progress(s,key).ready?'现在可以动手':'材料够了，还要做点准备';
    };
    function rows(s){
      const list=entries(s),info=total(s);
      return list.map((e,i)=>{
        const q=catalog[e.key],name=keyBtn(e.key,item(q.pic)+'<span><b>'+q.title+'</b>'+
          small(tally(s,e.key,info))+'</span>','hope-open');
        const arrow=(id,glyph,word)=>'<button data-act="'+id+'" data-id="'+e.key+'" class="hope-arrow" aria-label="'+word+q.title+'">'+glyph+'</button>';
        return (i===1?'<div class="hope-heading">往后的打算</div>':'')+
          '<div class="hope-line'+(i?'':' first')+'"><span class="hope-num">'+(i?i+1:'先')+'</span>'+name+
          (i?arrow('hopeUp','↑','上移'):'')+(i<list.length-1?arrow('hopeDown','↓','下移'):'')+'</div>';
      }).join('');
    }
    function costRows(items){
      return items.map(({id,n,have,missing,stock,source})=>{
        const gap=Math.max(0,missing-stock),detail='可用 '+have+(stock?' · 保管区 '+stock:'');
        const word=!missing?'已备齐':gap?'差 '+gap:'可出库';
        return '<div class="hope-row'+(gap?'':' met')+'">'+item(id==='coins'?'coin':id)+
          '<div><b>'+M.labels[id]+' × '+n+'</b>'+small(detail+(gap?' · '+word:''))+'</div>'+
          (gap?btn(source[1],source[0],'soft',source[2]||''):'<span>'+word+'</span>')+'</div>';
      }).join('');
    }
    // 明细页看这件事连同前置，总清单看合并后的缺口。估算不会领取、采购或签雇约。
    function forecast(s,key){
      const {info,rows,other,unbuilt,minutes,coins,budget,buy,hire,pre,req}=estimate(s,key||entries(s));
      if(!info.items.length)return '';
      const eta=n=>F.realTime(n)+'（本地时间 '+localTime(n,now)+'）';
      const balance=extra=>budget<extra?'还差 '+(extra-budget)+' 金币':'余 '+(budget-extra)+' 金币';
      const now=Date.now(),pending=rows.filter(a=>a.gap);
      const word=!rows.length?'费用估算':unbuilt.length?'先建工场，再估齐料时间':minutes?'建材预计还要 '+eta(minutes):
        pending.length||rows.some(a=>a.missing||a.stock&&a.have<a.n)?'建材凑齐了，记得先领料':'建材已经备齐';
      const lines=pending.map(a=>{
        const q=X.plans[a.site],details='需 '+a.n+' · 可用 '+a.have+' · 保管区 '+a.stock+' · 工场可领 '+a.ready;
        const issue=!a.built?'还没有'+q.name:a.full?'仓满已停工，先领走':a.batches>1?'要分 '+a.batches+' 趟领':'';
        let timing=!a.missing?'领走 '+a.take+' 份就够了':!a.built?'还有 '+a.missing+' 份没有来源':
          '再产 '+a.missing+' 份要'+F.realTime(a.minutes)+'，'+localTime(a.minutes,now);
        if(a.staffed)timing+='。'+q.worker+(a.paused?'的工时已暂停，领料后还能帮忙':'还帮忙')+F.realTime(a.left)+'，到期恢复单倍';
        const label=a.built?a.ready?'去领料':'去工场':'去建造';
        return '<div class="estimate-row"><div><b>'+M.labels[a.id]+' · '+(a.missing?'差 '+a.missing+' 份':'可领齐')+'</b>'+
          small(details)+small((issue?issue+'。':'')+timing)+'</div>'+btn('worksSite',label,'soft',a.site)+'</div>';
      }).join('');
      const extras=[];
      if(pre.length||req.length)extras.push('还有前置条件，先做「'+(pre.length?catalog[pre[0]].title:req[0].what)+'」。');
      if(other.length)extras.push('另缺'+other.map(a=>M.labels[a.id]+' × '+a.gap).join('、')+'。');
      if(rows.some(a=>a.batches>1||a.full))extras.push('按及时领料估算。工场放满时，生产和帮工计时一起暂停，领料后继续。');
      if(minutes||pending.length)extras.push('按当前等级同时生产，只估建材，不含凑钱、其他物资和动工时间。');
      const links=[];
      if(buy){
        const prices=pending.filter(a=>a.missing).map(a=>M.labels[a.id]+' '+a.missing+' 份 '+a.price).join('、');
        links.push('<div class="estimate-buy"><span><b>直接补齐要 '+buy+' 金币</b>'+small(prices+'。连同工程费用，'+balance(buy)+'。')+
          '</span>'+btn('materialShop','去看报价','soft')+'</div>');
      }
      if(hire){
        const choice=hire.hires.map(h=>'<div class="estimate-row"><div><b>'+X.plans[h.site].name+' · '+X.plans[h.site].worker+'</b>'+
          small(h.days+' 个谷中日 · '+h.price+' 金币')+'</div>'+btn('worksSite','去工场','soft',h.site)+'</div>').join('');
        links.push('<div class="estimate-work"><b>请人帮忙 · 可省'+F.realTime(hire.saved)+'</b>'+
          small('工钱 '+hire.price+' 金币，算上工程费用，'+balance(hire.price)+'。'+(unbuilt.length?'只算现有工场，':'')+
            '预计还要'+eta(hire.minutes)+'。'+(hire.hires.some(h=>h.days>1)?'从空仓开始，帮工连续工作 12 小时会装满。放满后保留剩余工时。':''))+choice+'</div>');
      }else if(minutes&&rows.some(a=>a.staffed))extras.push('已把剩余雇期算在内，不能重复雇人。');
      return '<div class="estimate-lead"><b>'+word+'</b>'+
        small((key?'本项和前置':'全部计划')+'要 '+coins+' 金币 · 手头 '+s.coins+' · '+balance(0))+'</div>'+
        lines+(extras.length?note(extras.join('')):'')+links.join('')+
        (links.length?small('这里只算账。取料、购买和雇工都要自己确认。'):'');
    }
    function budgetBox(s,key=''){
      const content=forecast(s,key);
      return content?'<section class="hope-estimate">'+content+'</section>':'';
    }
    function watchEstimate(key=''){
      const box=document.querySelector('#panel .hope-estimate');
      if(!box)return;
      let last=box.innerHTML;
      function refresh(){
        if(!box.isConnected)return;
        const next=forecast(state(),key);
        if(last!==next&&!box.contains(document.activeElement)){
          box.innerHTML=next;last=next;
        }
        setTimeout(refresh,1000);
      }
      setTimeout(refresh,1000);
    }
    function hopeShow(key){
      const s=state(),list=entries(s),index=list.findIndex(e=>e.key===key);
      if(index<0){hopes();return}
      const {q,req,items,n,need,ready,take}=progress(s,key),steps=req.map(r=>{
        const ok=r.have>=r.need;
        const text=r.detail||(r.remaining?'现实还要 '+F.realTime(r.remaining):Math.min(r.have,r.need)+' / '+r.need);
        return '<div class="hope-row'+(ok?' met':'')+'"><div><b>'+r.what+'</b>'+small(text)+'</div>'+
          (ok?'<span>已完成</span>':go(r.go,'去看看','sub'))+'</div>';
      }).join('');
      const path=total(s,[{key}]).steps.slice(0,-1),prior=path.map(k=>catalog[k]);
      const hint=prior.length?note('这一步之前，还要完成 '+prior.length+' 件事。')+
        '<div class="hope-stamps">'+prior.map(p=>go(p.go,item(p.pic)+p.title,'sub')).join('')+'</div>':'';
      const first=prior[0],cta=first?go(first.go,'先做这一步','primary'):
        go(q.go,q.measure?'现在出发':ready?'去完成心愿':'去看看','primary');
      const title=index?'计划清单 · 第 '+(index+1)+' 件':'我的下一个心愿';
      const text=(q.detail||'')+(q.building?U.plans[q.building].text:'');
      page('hopeShow',title,header(q.pic,q.title,bookDate(list[index])+(text?' · '+text:''))+
        controls(cta,index?btn('hopeFirst','设为下一个','soft',key):'',back())+hint+
        (q.measure?'':need?'<div class="hope-rail"><i style="width:'+n*100/need+'%"></i></div>'+small('这一步已备齐 '+n+' / '+need+' 项'):'')+
        steps+(q.measure?'':budgetBox(s,key))+costRows(items)+(items.length?note('上面的估算含前置。这里列的是本级费用，其他计划另算。'):'')+
        (take?controls(btn('hopeTake','取出这一步缺的 '+take+' 份材料','primary',key)):'')+
        controls(btn('hopeMaterials','材料总清单'),btn('hopePick','换一个','soft',key),btn('hopeClear','从计划移除','sub',key)));
      watchEstimate(key);
    }
    function hopes(){
      const s=state();if(observe(s))sync();
      editing='';
      const active=!!s.hopes.key,suggested=!active?suggest(s):'';
      const suggestion=suggested?'<div class="hope-heading">下一件想做的事</div>'+
        card('hopeChoose',suggested,catalog[suggested].pic,catalog[suggested].title,
          progress(s,suggested).ready?'现在就能开始':'看看还缺什么','hope-suggestion'):'';
      const intro=active?'<div class="hope-heading">我的下一个心愿</div>'+rows(s)+
        note('点开看要求或改计划。第一件会显示在手记里，后面的也能先做。')+
        controls(entries(s).length<limit?btn('hopePick','再记一件','primary'):'',btn('hopeMaterials','材料总清单')):
        header('journal','想在山谷里做些什么？','可以写下五件事。哪天想做就去，不用每天来。')+suggestion+picker(s);
      page('hopes','我的计划 · '+entries(s).length+' / '+limit,intro+recently(s)+
        controls(clock(),btn('hopeHistory','已完成 · '+s.hopes.done.length),btn('journal','山谷手记','sub')));
    }
    function hopeHistory(){
      const s=state(),list=s.hopes.done.map(e=>'<div class="hope-row met">'+item(catalog[e.key].pic)+
        '<div><b>'+catalog[e.key].title+'</b>'+small(e.times?'最早在第 '+e.first+' 天 · 最近在第 '+e.day+' 天':'第 '+e.day+' 天')+
        '</div><span>'+(e.times?e.times+' 次':'已完成')+'</span></div>').join('');
      page('hopeHistory','在谷里做过的事',controls(back())+(list||note('愿望完成后，这里会记下那一天。')));
    }
    function hopeMaterials(){
      const s=state(),info=total(s),list=entries(s);
      const shortage=info.items.filter(a=>a.gap).length;
      const detail=list.map((e,i)=>{
        const share=info.shares[e.key];
        return '<details><summary>'+ (i+1)+' · '+catalog[e.key].title+'</summary>'+
          (share.map(a=>small(M.labels[a.id]+' × '+a.due+'　可用 '+a.hand+' · 保管区 '+a.take+' · 差 '+a.gap)).join('')||
            small(catalog[e.key].measure?'这一件不用准备材料。':'这件事的材料已经计入前面的计划。'))+
          keyBtn(e.key,'去看这件事','sub')+'</details>';
      }).join('');
      page('hopeMaterials','材料总清单',header('creel',shortage?'还要攒 '+shortage+' 种材料':info.items.length?'计划里的材料都够了':'轻装出发吧',
        '含必要的前几级工程。共用的建筑只算一次，留作晚饭的不计入。')+
        controls(info.take?btn('hopeTake','按总缺口取出 '+info.take+' 份','primary','all'):'',btn('warehouse','去仓库'),back())+
        budgetBox(s)+costRows(info.items)+'<div class="hope-heading">按计划顺序分配</div>'+
        note('可用量已含周转区，缺的部分再从保管区找。这里只是估一估，物品仍然随你用。')+detail+controls(back()));
      watchEstimate();
    }
    function hopePick(key=''){
      editing=selected(state(),key)?key:'';
      page('hopePick',editing?'换一件想做的事':'还有什么想做的？',
        note(editing?'选好后替换「'+catalog[editing].title+'」，材料和已完成的记录都会保留。':'先记下来，不用马上备齐材料。')+
        picker(state())+controls(back()));
    }
    function hopeGroup(group){
      const s=state();
      if(!Object.hasOwn(groups,group))return;
      const picks=choices(s,group),buildings=[...new Set(picks.map(k=>catalog[k].building).filter(Boolean))];
      const cards=buildings.length?buildings.map(id=>{
        const p=U.plans[id],n=U.level(s,id),name=id==='sty'?'牧场猪窝':id==='coop'?'牧场鸡舍':p.name;
        return '<div class="hope-row hope-tiers">'+item(p.icon)+'<div><b>'+name+'</b>'+small(n?'现有 '+n+' 级':'先建好，再修缮')+'</div>'+
          picks.filter(k=>catalog[k].building===id).map(k=>btn('hopeChoose',catalog[k].level+' 级',selected(s,k)?'primary':'soft',k)).join('')+'</div>';
      }).join(''):picks.map(k=>{
        const q=catalog[k],planned=selected(s,k),prior=total(s,[{key:k}]).steps.length-1;
        const sub=planned?'已在计划里':q.measure?q.detail:prior>0?'先完成 '+prior+' 个步骤':progress(s,k).ready?'已备齐 · 可以动工':'看看还缺什么';
        return card('hopeChoose',k,q.pic,q.title,sub,planned?'now':'');
      }).join('');
      page('hopeGroup',groups[group][0],note(editing?'换掉「'+catalog[editing].title+'」':'选一件写进计划。材料不会被扣走。')+
        (cards?buildings.length?cards:'<div class="hope-groups">'+cards+'</div>':note('这一页都做到了，去别处逛逛吧。'))+
        controls(btn('hopePick','换一页','sub',editing),back()));
    }
    function hopeChoose(k){
      const s=state();
      if(selected(s,k)){hopeShow(k);return}
      if(!addPlan(s,k,editing)){hopes();flash('最多记五件。点开计划可以替换。');return}
      editing='';sync();Nature.play('seed');hopeShow(k);
    }
    function hopeClear(key){
      if(cancel(state(),key))sync();
      hopes();
    }
    function order(key,delta){
      const s=state(),i=entries(s).findIndex(e=>e.key===key);
      if(move(s,key,delta?i+delta:0))sync();
      hopes();
    }
    function hopeTake(key){
      const n=withdraw(state(),key);
      sync();if(key==='all')hopeMaterials();else hopeShow(key);
      if(n)flash('取出了 '+n+' 份材料。');
    }
    function hopeAnimal(id){
      const open=()=>actions().herd(String(id));
      if(state().place==='ranch')open();else travel('ranch',open);
    }
    function hopeSit(){
      if(state().place==='lake')rest('lake');
      else travel('lake',()=>rest('lake'));
    }
    function hopeTimes(group){
      const s=state();
      const tabs=[['land','田地'],['shop','工坊'],['works','工场'],['animals','动物']];
      if(!tabs.some(([k])=>k===group))group='land';
      const jobs=upcoming(s).filter(q=>(q.act==='shopfront'?'shop':q.act==='worksSite'?'works':q.act==='hopeAnimal'?'animals':'land')===group);
      const menu=controls(...tabs.map(([id,title])=>btn('hopeTimes',title,group===id?'primary':'soft',id)));
      const list=jobs.map(q=>'<div class="hope-row">'+item(q.icon)+'<div><b>'+html(q.label)+'</b>'+
        small(q.detail+' · <span data-wait></span>')+'</div>'+btn(q.act,'去看看','sub',q.arg)+'</div>').join('');
      const empty='还没开始。'+(group==='land'?'去院里播一粒种子吧。':group==='shop'?'去磨坊看看吧。':group==='works'?'去山麓看看吧。':'到牧场挑一只喜欢的幼崽吧。');
      page('hopeTimes','还要多久',header('alarm','谷里的一天，现实里八小时','<span data-new-day></span>')+
        menu+(list||note(empty))+note('按现在的进度估算现实时间。浇水、加餐和天气都会影响等候时间。')+
        controls(back(),btn('wheat','麦坡','sub'),btn('terrace','梯田','sub'),btn('workshop','工坊','sub'),btn('ranch','牧场','sub')));
      const day=document.querySelector('#panel [data-new-day]'),waits=document.querySelectorAll('#panel [data-wait]');
      const start=M.stamp(s);
      // 读正在走的游戏时钟，切换面板后即停止。不会跳过等待，也不触发领取。
      function update(){
        if(!day.isConnected)return;
        const elapsed=M.stamp(s)-start;
        day.textContent='第 '+s.day+' 天 · 距下一天 '+F.realTime(F.until(s,0)||1440);
        waits.forEach((span,i)=>{
          const left=jobs[i].minutes-elapsed;
          span.textContent=left>0?F.realTime(left):'已经好了';
        });
        setTimeout(update,1000);
      }
      update();
    }
    return {hopes,hopePick,hopeGroup,hopeChoose,hopeClear,hopeTake,hopeTimes,hopeAnimal,hopeSit,
      hopeHistory,hopeMaterials,hopeShow,hopeUp:k=>order(k,-1),hopeDown:k=>order(k,1),hopeFirst:k=>order(k,0)};
  }
  window.Hopes={create,validate,observe,headline,book,groups,catalog,keys,selectable,choose,cancel,today,options,
    progress,supplies,withdraw,upcoming,suggest,entries,limit,addPlan,move,total,estimate,localTime};
})();

;
// 远行不改变山谷的钟。商队在两个岔口等玩家回信，回来的路上才结算这一程。
(() => {
  'use strict';
  const F=window.Farm,M=window.Workshop,H=window.Haul;
  const routes={
    ford:{name:'白帆渡口',view:'brook',level:1,leg:30,pic:'boat',line:'去送早饭，赶一班挂白帆的小船。',
      orders:[['船夫的早餐',{egg:2,tomato:1},{wood:3}],['野餐小篮',{bun:2,apple:1},{wood:5,brick:1}]],
      fork:['浅滩上的石头','石缝间冒着细小的白泡，船夫说上游刚开过水闸。','水退了，半条白石路刚刚露出来。','踩石过河','沿岸等渡船'],
      rough:'浪头扑上脚边。货没湿，空篮子却得摊开晒。',safe:'白石头只有一层浅浅的水。过了河，鞋底还干着。',
      tasks:[
        ['把钉子送到船台','小木船','船匠在舷板上敲了三下。明天修好的第一条船，就叫“早饭号”。',{brick:2},'boat'],
        ['给候船的人留点心','蓝围裙','最后一块点心分给了船夫。他解下围裙，和大家挤在木凳上吃。',{honey:1,milk:2},'honey'],
        ['捎回河口的来信','白帆','信封里是一片压平的芦苇叶。对岸的孩子用它做了第一面帆。',{daisies:2,berry:2},'mail']
      ]},
    grove:{name:'松香驿站',view:'wood-autumn',level:2,leg:120,pic:'lantern',line:'穿过林场，给看守夜路的人送一趟补给。',
      orders:[['驿站的补给',{wood:4,flour:3,grain:2,coins:6},{stone:6,brick:3}],
        ['守夜人的饭盒',{bun:3,cheese:2,coins:8},{stone:8,beam:4}]],
      fork:['松林里的近道','林边那一排松树上还垂着水珠，倒木挡住了半边小路。','新铺的松针厚厚一层，能看见上一辆车的车辙。','穿过伐木道','绕过旧锯坊'],
      rough:'一路颠簸。赶车人拆开两个空筐，垫在车轮底下。',safe:'风卷走了最后几根枯枝。轮子滚过松针，一点声音都没有。',
      tasks:[
        ['帮木工运榫头','松木榫','木工给冬天的窗子装上最后一道榫。风终于从门缝里退了出去。',{beam:4},'beam'],
        ['给巡林人捎毯子','守夜灯','驿站那盏灯下，巡林人正披着毯子，替一只小鹿挑脚底的刺。',{wool:3,wood:3},'wool'],
        ['送一箱小树苗','年轮','有人在老树桩旁种了一排小树，细细的枝条上还系着红绳。',{honey:3,mushroom:4},'sapling']
      ]},
    amber:{name:'琥珀谷仓',view:'wheat-autumn',level:3,leg:480,pic:'wheat',line:'越过麦浪，把工坊的手艺带到秋收集市。',
      orders:[['田间的长午餐',{wheat:6,bun:4,cheese:3,coins:25},{beam:9,brick:13}],
        ['丰收会的花车',{sunflower:5,cloth:4,sachet:2,coins:28},{beam:12,stone:15}]],
      fork:['两丘之间的风口','低处的风车转得飞快。高处的麦穗全朝同一边倒。','高地那片麦子刚刚收好，碾平的路又宽又直。','上迎风坡','走谷仓外环'],
      rough:'风把捆麦绳吹散了。好在空货位上还能压两块石头，稳住车身。',safe:'风从背后推着车走。到了坡顶，远处一盏盏谷仓灯刚亮起来。',
      tasks:[
        ['捎一架筛谷机','麦芒','风把谷壳吹到空地上，孩子们追着一片金色的云跑。',{stone:12,brick:6},'wheat'],
        ['给谷仓缝布帘','拼布帘','帘子太长，裁下的边角料刚好能缝成几只小钱袋。',{cloth:4},'cloth'],
        ['替蜂农送空罐','蜂蜡印','回程时，空罐里已经装满了最后一拨秋蜜。',{honey:8,flour:6},'honey']
      ]},
    beacon:{name:'雪线灯塔',view:'terrace-winter',level:4,leg:1440,pic:'tower',line:'把棉布、食物和花香送上雪线。守灯人有一封回信。',
      orders:[['山口的过冬箱',{cloth:7,jam:4,cheese:6,wheat:10,coins:75},{beam:24,brick:30,stone:24}],
        ['守灯人的年礼',{sachet:7,rose:2,bun:8,honey:4,coins:80},{beam:32,brick:30,wool:14}]],
      fork:['通往雪线的山口','一圈乳白色的雾围住了月亮。昨晚落了新雪，路桩只剩半截。','巡山人刚从山口下来，带回来一小束结霜的松枝。','翻越山口','沿旧邮路进山'],
      rough:'山口的风扬起雪粒。车上的空架拆下来两格，给大家做了一面挡风墙。',safe:'雪上留着一串串小脚印。顺着脚印，天亮前就看见了塔顶的灯。',
      tasks:[
        ['给塔顶送灯架','冬夜的火','那晚的灯光第一次照到了山脚下。守灯人吹熄手里的油灯，靠着窗歇了一会儿。',{beam:16,stone:12},'lantern'],
        ['替山脚的人带冬衣','雪中信','回信上只有四个字，“袖子正好”。纸角盖着一朵红色小花。',{wool:14,cloth:5},'mail'],
        ['为回程留一盏灯','山间星','夜里下山，前面的驿站一间接一间亮起灯。回头才发现，那是山脊的形状。',{shell:8,sachet:4,honey:10},'scope']
      ]}
  };
  const allies={
    dog:['领路犬 · 糯米','dog','闻得出近路好不好走。顺利抄近路，还能多带一格。'],
    alpaca:['驮羊 · 小丘','alpaca','到中转站时总能多匀出一格货位。'],
    duck:['信鸭 · 阿渡','duck','熟悉沿路的水道，每一段路都能快一些。']
  };
  const ids=Object.keys(routes),friends=Object.keys(allies),limit=100000000;
  const create=()=>({active:null,visits:[0,0,0,0],marks:ids.map(()=>[0,0,0]),last:null});
  const valid=(n,m)=>Number.isSafeInteger(n)&&n>=0&&n<=m;
  const count=s=>s.caravan?.visits.filter(Boolean).length||0;
  const trips=s=>s.caravan?.visits.reduce((n,m)=>n+m,0)||0;
  const stamps=s=>s.caravan?.marks.flat().filter(Boolean).length||0;
  const clock=M.stamp,round=n=>Math.round(n*1000)/1000;
  const route=a=>routes[a.id];
  const base=a=>route(a).orders[a.cargo];
  const risk=a=>(Math.floor(a.seed/100)%2?40:18)+3*route(a).level;
  // 天气和货筐大小出发时就定好。反复看信、重读存档都不会抽到另一条路。
  const challenge=a=>a.seed%100<risk(a);
  const duration=(a,road=2)=>Math.ceil(route(a).leg*(a.ally==='duck'?85:100)*(road===0?65:road===1?115:100)/10000);
  const stages=a=>[duration(a),duration(a,a.path),duration(a)];
  const capacity=a=>3+Number(a.ally==='alpaca')+Number(a.level===5)+
    (a.path===1?1:a.path===0?(challenge(a)?-2:Number(a.ally==='dog')):0);
  const size=(a,i)=>[1,2,4][(i+Math.floor(a.seed/101))%3];
  const selected=(a,i)=>!!(a.mask&(1<<i));
  const load=a=>[0,1,2].reduce((n,i)=>n+(selected(a,i)?size(a,i):0),0);
  const target=a=>a.sent!==null?round(a.sent+duration(a)):a.fork!==null?
    round(a.fork+duration(a,a.path)):round(a.start+duration(a));
  const left=s=>s.caravan.active?Math.max(0,round(target(s.caravan.active)-clock(s))):0;
  function phase(s){
    const a=s.caravan.active;
    if(!a)return 'home';
    if(left(s)>0)return 'road';
    return a.sent!==null?'arrived':a.fork!==null?'camp':'fork';
  }
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('商队的路单不完整。')};
    const c=create(),now=clock(s);
    check(raw&&Array.isArray(raw.visits)&&raw.visits.length===4&&Array.isArray(raw.marks)&&raw.marks.length===4);
    let mostRecent=0,minimum=0;
    for(let i=0;i<4;i++){
      const n=raw.visits[i],marks=raw.marks[i];
      check(valid(n,limit)&&Array.isArray(marks)&&marks.length===3&&marks.every(d=>valid(d,s.day))&&marks.filter(Boolean).length<=2*n&&
        !!n===marks.some(Boolean)&&(!n||H.level(s)>=routes[ids[i]].level));
      const fastest={id:ids[i],ally:'duck'};
      minimum+=n*(2*duration(fastest)+duration(fastest,0));
      c.visits[i]=n;c.marks[i]=marks.slice();mostRecent=Math.max(mostRecent,...marks);
    }
    check((raw.last===null)===!mostRecent&&minimum<=now);
    if(raw.last!==null){
      const p=raw.last;
      check(p&&ids.includes(p.id)&&valid(p.day,s.day)&&p.day>=mostRecent&&valid(p.mask,6)&&p.mask>0&&
        c.visits[ids.indexOf(p.id)]&&[0,1,2].every(i=>!selected(p,i)||c.marks[ids.indexOf(p.id)][i]));
      c.last={id:p.id,day:p.day,mask:p.mask};
    }
    if(raw.active!==null){
      const a=raw.active;
      check(a&&ids.includes(a.id)&&friends.includes(a.ally)&&valid(a.cargo,1)&&valid(a.seed,999999)&&
        valid(a.level,H.level(s))&&a.level>=route(a).level&&valid(a.mask,7));
      const time=(n,from)=>Number.isFinite(n)&&n>=from&&n<=now&&round(n)===n;
      check(time(a.start,minimum));
      if(a.fork===null)check(a.path===-1&&a.sent===null&&!a.mask);
      else{
        check(valid(a.path,1)&&time(a.fork,round(a.start+duration(a)))&&load(a)<=capacity(a));
        if(a.sent!==null)check(a.mask&&time(a.sent,round(a.fork+duration(a,a.path))));
      }
      const {id,ally,cargo,seed,level,mask,path,start,fork,sent}=a;
      c.active={id,ally,cargo,seed,level,mask,path,start,fork,sent};
    }
    return c;
  }
  function cost(id,cargo){return routes[id].orders[cargo][1]}
  function canStart(s,id,cargo,ally){
    return !s.caravan.active&&ids.includes(id)&&valid(cargo,1)&&friends.includes(ally)&&
      H.level(s)>=routes[id].level&&s.caravan.visits[ids.indexOf(id)]<limit&&M.afford(s,cost(id,cargo));
  }
  function start(s,id,cargo,ally,rng=Math.random){
    if(!canStart(s,id,cargo,ally))return false;
    const seed=Math.floor(rng()*1000000);
    if(!valid(seed,999999)||!M.spend(s,cost(id,cargo)))return false;
    s.caravan.active={id,ally,cargo,seed,level:H.level(s),mask:0,path:-1,start:clock(s),fork:null,sent:null};
    F.note(s,'商队捎上「'+base(s.caravan.active)[0]+'」，往'+routes[id].name+'去了。');
    return true;
  }
  function fork(s,path){
    if(phase(s)!=='fork'||!valid(path,1))return false;
    const a=s.caravan.active;a.path=path;a.fork=clock(s);return true;
  }
  function arrange(s,i){
    if(phase(s)!=='camp'||!valid(i,2))return false;
    const a=s.caravan.active;
    if(!selected(a,i)&&load(a)+size(a,i)>capacity(a))return false;
    a.mask^=1<<i;return true;
  }
  function send(s){
    if(phase(s)!=='camp'||!s.caravan.active.mask)return false;
    s.caravan.active.sent=clock(s);return true;
  }
  function reward(a){
    const pack={...base(a)[2]};
    route(a).tasks.forEach((q,i)=>{
      if(selected(a,i))for(const [k,n] of Object.entries(q[3]))pack[k]=(pack[k]||0)+n;
    });
    return pack;
  }
  function finish(s){
    if(phase(s)!=='arrived')return false;
    const c=s.caravan,a=c.active,i=ids.indexOf(a.id),pack=reward(a);
    const box=k=>Ranch.resources.includes(k)?s.ranch.stock:M.products.includes(k)?s.workshop.stock:s.bag;
    if(Object.entries(pack).some(([k,n])=>!valid(box(k)[k]+n,limit)))return false;
    for(const [k,n] of Object.entries(pack))box(k)[k]+=n;
    c.visits[i]++;
    c.marks[i].forEach((day,j)=>{if(!day&&selected(a,j))c.marks[i][j]=s.day});
    c.last={id:a.id,day:s.day,mask:a.mask};c.active=null;
    F.note(s,'商队从'+route(a).name+'回来，交给我一封沿途的回信。');
    return pack;
  }

  const small=t=>'<small>'+t+'</small>';
  const p=t=>'<p>'+t+'</p>';
  const words=pack=>Object.entries(pack).map(([k,n])=>M.labels[k]+' × '+n).join('、');
  const view=q=>'style="--road:url(assets/'+q.view+'.webp)"';
  function book(ui,state){
    const {btn,item,controls,show,flash,sync}=ui;
    const page=(key,title,body)=>show(key,title,body,'wide-page caravan-page');
    const home=()=>btn('caravan','商队远行','sub');
    const album=()=>btn('caravanAlbum',item('mail')+'远行邮册');
    const foot=()=>controls(home(),album(),btn('close','回山谷','sub'));
    const banner=(q,line)=>'<div class="cv-banner" '+view(q)+'><b>'+q.name+'</b>'+small(line)+'</div>';
    const chips=pack=>'<div class="cv-chips">'+Object.entries(pack).map(([k,n])=>
      '<span>'+item(k==='coins'?'coin':k)+M.labels[k]+' × '+n+'</span>').join('')+'</div>';
    const timing=a=>F.realTime(stages({...a,path:0}).reduce((n,m)=>n+m,0))+' 至 '+
      F.realTime(stages({...a,path:1}).reduce((n,m)=>n+m,0)).replace('约 ','');
    function caravan(){
      const s=state(),a=s.caravan.active;
      if(a)return journey();
      const list=ids.map((id,i)=>{
        const q=routes[id],open=H.level(s)>=q.level,n=s.caravan.visits[i];
        return btn('caravanOffer','<span class="cv-photo" '+view(q)+'>'+item(q.pic)+'</span><span><b>'+q.name+'</b>'+
          small(open?'路程 '+F.realTime(q.leg*3):'需要'+H.tiers[q.level-1].name)+
          small(n?'抵达 '+n+' 次':'第一次出发')+'</span>','cv-route'+(open?'':' closed'),id);
      }).join('');
      page('caravan','商队远行','<div class="cv-summary">'+item(H.icon(s))+'<div><b>'+H.title(s)+' · 已走 '+count(s)+' / 4 条路</b>'+
        small('抵达 '+trips(s)+' 次 · 留下 '+stamps(s)+' / 12 枚邮戳')+'</div></div>'+
        '<div class="cv-choices">'+list+'</div>'+p('山谷外有四条路。商队在路口和中转站各等你一封回信，晚些来没关系。')+
        controls(album(),btn('haulGear','升级运具'),btn('close','先回家','sub')));
    }
    function caravanOffer(id){
      if(!ids.includes(id))return;
      caravanPlan(id+':0:dog');
    }
    function caravanPlan(key){
      const [id,index,ally]=key.split(':'),cargo=Number(index),q=routes[id],s=state();
      if(!ids.includes(id)||!valid(cargo,1)||!friends.includes(ally))return;
      if(s.caravan.active)return journey();
      const a={id,cargo,ally},offer=base(a),open=H.level(s)>=q.level,ok=canStart(s,id,cargo,ally);
      const loadout=q.orders.map(([name,items,gift],i)=>btn('caravanPlan',
        '<span><b>'+name+'</b>'+small(words(items))+small('回礼 · '+words(gift))+'</span>',
        'cv-option'+(i===cargo?' on':''),id+':'+i+':'+ally)).join('');
      const partners=friends.map(k=>btn('caravanPlan',item(allies[k][1])+allies[k][0].split(' · ')[0],
        'cv-friend'+(k===ally?' on':''),id+':'+cargo+':'+k)).join('');
      const needs=Object.entries(offer[1]).map(([k,n])=>{
        const have=M.amount(s,k);
        return '<span class="'+(have<n?'short':'')+'">'+item(k==='coins'?'coin':k)+M.labels[k]+' '+have+' / '+n+'</span>';
      }).join('');
      page('caravanPlan','备货与同行',banner(q,q.line)+
        '<div class="cv-section">挑一张送货单</div><div class="cv-choices">'+loadout+'</div>'+
        '<div class="cv-chips">'+needs+'</div>'+small('可用 / 要带走的。周转区的货能直接装车，留菜和保管区的物品不动。')+
        '<div class="cv-section">请一位伙伴带队</div><div class="cv-friends">'+partners+'</div>'+
        p(allies[ally][0]+'。'+allies[ally][2])+small('现实路程'+timing(a)+'，不含等回信的时间。')+
        controls(home(),open?btn('caravanCheck',ok?'核对货单':'还缺货物','primary',key,!ok):
          btn('haulGear','需要'+H.tiers[q.level-1].name,'primary'),btn('shopSources','找材料','sub'),btn('warehouse','仓库','sub')));
    }
    function caravanCheck(key){
      const [id,k,ally]=key.split(':'),a={id,cargo:+k,ally};
      if(!canStart(state(),id,+k,ally))return;
      page('caravanCheck','确认启程',banner(route(a),allies[ally][0]+'带队 · '+base(a)[0])+
        '<div class="cv-section">现在带走</div>'+chips(base(a)[1])+
        '<div class="cv-section">抵达必得</div>'+chips(base(a)[2])+
        p('第一段路要走'+F.realTime(duration(a))+'。途中再选路线和委托，能多带回一些礼物。')+
        small('一次只能派出一支商队，出发就会扣货，途中不能撤回。你在谷里照常活动，赶集运具仍可用。')+
        controls(btn('caravanPlan','重新准备','soft',key),btn('caravanStart','装车出发','primary',key)));
    }
    function caravanStart(key){
      const [id,k,ally]=key.split(':');
      if(start(state(),id,+k,ally)){sync();Nature.play('door');journey()}
      else caravan();
    }
    function road(s,a){
      const q=route(a),i=a.sent!==null?2:a.fork!==null?1:0;
      const heading=['第一程 · 去路口','第二程 · 去中转站','第三程 · 送到终点'][i];
      const marker=['启程','路口','中转站','抵达'].map((l,j)=>'<span class="'+(j<=i?'passed':'')+'">'+l+'</span>').join('');
      const line=i===0?'伙伴会在路口停下来，等你选路。':i===1?
        (a.path===0?q.fork[3]+'。'+(challenge(a)?q.rough:q.safe):'绕远路的时候，顺手在车尾多绑了一个空筐。'):
        '收件人已经备好回礼。等商队抵达，就能在这里拆开回信。';
      page('caravanRoad',heading,'<div class="cv-land" '+view(q)+'><b>'+q.name+'</b><div class="cv-run">'+
        '<div class="cv-cart">'+item(H.tiers[a.level-1].icon)+'</div></div><div class="cv-track">'+marker+'</div></div>'+
        '<div class="cv-clock" role="timer"></div>'+p(line)+small(allies[a.ally][0]+'带队 · '+base(a)[0])+
        chips(reward(a))+small(i===2?'抵达后带回以上物品。':'这是保底回礼，路上的选择只影响额外收获。')+
        controls(album(),btn('close','回谷里走走','primary')));
      const time=document.querySelector('#panel .cv-clock'),wagon=document.querySelector('#panel .cv-cart');
      function update(){
        if(!time.isConnected||state()!==s||s.caravan.active!==a)return;
        if(phase(s)!=='road'){journey();return}
        const remaining=left(s),f=(i+1-remaining/stages(a)[i])/3;
        wagon.style.left=(f*100)+'%';
        time.textContent='这一程还要 '+F.realTime(remaining);
        setTimeout(update,1000);
      }
      update();
    }
    function crossroads(s,a){
      const q=route(a),guide=a.ally==='dog',fog=Math.floor(a.seed/100)%2;
      const guess=guide?'糯米探过路了。'+(challenge(a)?'近路颠簸，要少两格。':'近路平坦，它还能多捎一格。'):
        '近路有 '+risk(a)+'% 的可能少两格货位。';
      const options=[0,1].map(i=>{
        const path={...a,path:i},n=capacity(path);
        const effect=i||guide?'下一站有 '+n+' 格':(3+Number(a.ally==='alpaca')+Number(a.level===5))+' 格，颠簸时少两格';
        return btn('caravanFork',item(i?'sign':'compass')+'<span><b>'+q.fork[3+i]+'</b>'+small(F.realTime(duration(a,i)))+
          small(effect)+'</span>','cv-option',i);
      }).join('');
      page('caravanFork',q.fork[0],banner(q,q.fork[fog?1:2])+p(guess)+
        '<div class="cv-choices">'+options+'</div>'+p('选一条路就继续出发。货位用来帮人捎东西，原来的回礼不会少。')+
        controls(btn('close','想好再回信','sub')));
    }
    function camp(s,a){
      const q=route(a),total=capacity(a),used=load(a);
      const boxes=Array.from({length:total},(_,i)=>'<i class="'+(i<used?'filled':'')+'"></i>').join('');
      const cards=q.tasks.map(([name,stamp,text,gift,pic],i)=>{
        const active=selected(a,i),n=size(a,i);
        return btn('caravanPack',item(pic)+'<span><b>'+name+'</b>'+small('回礼 · '+words(gift))+'</span>'+
          '<b>'+(active?'✓ ':'')+n+' 格</b>','cv-task'+(active?' on':''),i,!active&&used+n>total);
      }).join('');
      page('caravanCamp','中转站的托付',banner(q,'空筐分给谁？选好再出发。')+
        '<div class="cv-slots">'+boxes+'<b>'+used+' / '+total+' 格</b></div>'+cards+
        small('至少挑一份，可再次点选撤回。托运的货由当地人准备，不另扣你的物资。')+
        controls(btn('close','先歇一歇','sub'),btn('caravanSend','装好，出发 · '+F.realTime(duration(a)),'primary','',!a.mask)));
    }
    function journey(){
      const s=state(),a=s.caravan.active;
      switch(phase(s)){
        case 'home':return caravan();
        case 'road':return road(s,a);
        case 'fork':return crossroads(s,a);
        case 'camp':return camp(s,a);
        case 'arrived':return page('caravanArrived','商队到站了',banner(route(a),'有人把回信压在了窗台上。')+
          chips(reward(a))+controls(btn('close','稍后再来'),btn('caravanFinish','收货拆信','primary')));
      }
    }
    function caravanFork(k){
      if(fork(state(),Number(k))){sync();Nature.play('seed')}journey();
    }
    function caravanPack(k){
      if(arrange(state(),Number(k))){sync();Nature.play('click')}journey();
    }
    function caravanSend(){
      if(send(state())){sync();Nature.play('door')}journey();
    }
    const stampCard=(q,i,day)=>'<div class="cv-stamp'+(day?' ink':'')+'">'+item(q.tasks[i][4])+
      '<div><b>'+q.tasks[i][1]+'</b>'+small(day?'第 '+day+' 天 · '+q.tasks[i][2]:q.tasks[i][0]+'，等一封回信。')+'</div></div>';
    function caravanFinish(){
      const s=state(),a=s.caravan.active,pack=finish(s);
      if(!pack){flash('暂时装不下了，腾些地方再来收货。');return}
      sync();Nature.play('bell');
      page('caravanFinish','来自'+route(a).name+'的回信',route(a).tasks.map((v,i)=>selected(a,i)?stampCard(route(a),i,s.day):'').join('')+
        chips(pack)+foot());
    }
    function caravanAlbum(k){
      const s=state(),i=k!==undefined&&k!==''&&valid(+k,3)?+k:Math.max(0,ids.indexOf(s.caravan.last?.id));
      const q=routes[ids[i]],tabs=ids.map((id,j)=>btn('caravanAlbum',routes[id].name,'cv-tab'+(j===i?' on':''),j)).join('');
      page('caravanAlbum','远行邮册 · '+stamps(s)+' / 12',banner(q,'来过 '+s.caravan.visits[i]+' 次 · 每份托付都有一封回信')+
        '<div class="cv-tabs">'+tabs+'</div>'+q.tasks.map((task,j)=>stampCard(q,j,s.caravan.marks[i][j])).join('')+
        controls(home(),btn('close','合上邮册','sub')));
    }
    return {caravan,caravanOffer,caravanPlan,caravanCheck,caravanStart,caravanFork,caravanPack,caravanSend,caravanFinish,caravanAlbum};
  }
  window.Caravan={routes,ids,allies,friends,create,validate,count,trips,stamps,phase,left,capacity,size,load,selected,
    target,duration,challenge,cost,canStart,start,fork,arrange,send,reward,finish,book};
})();

;
// 旧镇修复师。每张施工图先铺一条能走遍所有地块的水路，再从完好的图纸旋转打乱。
(() => {
'use strict';
const drawings=[
  ['井边的小花圃','花匠说，院墙边的花坛已经好久没浇过水了。','yard-spring','flower',['S..','...','...'],14,0,0],
  ['巷尾的水车','木轮子还好好的。只要把泉水接回来，它就会转。','meadow','wheel',['.S..','....','..#.','....'],136,0,0],
  ['石桥的第一盏灯','修好桥边的旧水道，给挑灯回家的人照条路。','brook-autumn','lamp',['#...','..!.','.S..','...#'],82,0,0],
  ['暖房里的春天','搭着铜扣的老石板不能动，试着顺它的方向接下去。','garden-spring','flower',['..#..','.!...','...!.','..#..','S....'],87,0,0],
  ['面粉铺开门了','两股水在磨坊后头汇合。绕一个圈也能走到水车那儿。','wheat','wheel',['...S.','.#.!.','.....','.!.#.','.....'],91,2,0],
  ['钟楼下的雪夜','雪堵住了长街中央的水道。绕开石头，试一条小路。','village-winter','lamp',['.S...','..!..','..#..','.!...','....!'],82,3,0],
  ['两扇花窗','木匠把两块石板的齿轮连到了一起。转一块，另一块就会向反方向转。','terrace-spring','flower',['...!.','..#..','S....','...#.','.!...'],99,1,1],
  ['苹果酒作坊','秋天的苹果都到了。先找同号的齿轮，再把压榨机的水轮接上。','ranch-autumn','wheel',['..#...','...!..','.#....','...#..','.!....','....S.'],96,2,1],
  ['渡口守夜人','天黑前，船夫会回到码头。他认得岸边那一排橘色的灯。','lake','lamp',['#...S.','..#...','.!..!.','....#.','..#...','.....#'],103,3,2],
  ['玫瑰回廊','要让墙根的玫瑰都开花，别忘了绕到拱门背后看一看。','garden','flower',['...#..','.!....','...#.!','......','.#..#.','S.....'],124,4,2],
  ['山谷大磨坊','山上的旧水渠拐了许多弯。沿着沟边，一座一座把磨坊接起来吧。','wheat-autumn','wheel',['...#...','.#...!.','...#...','!...!.S','.#...#.','...!...','..#...#'],86,4,3],
  ['万家灯火','钟声越过屋顶的时候，街巷、花园和渡口，终于又连在了一起。','village','town',['...S...','.!...!.','...#...','.#...#.','...#...','.!...!.','.......'],121,6,3]
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dirs=[1,2,4,8],inverse=[4,8,1,2],dx=[0,1,0,-1],dy=[-1,0,1,0];
const rotate=(m,q)=>((m<<q)|(m>>>(4-q)))&15;
const single=m=>m>0&&(m&(m-1))===0;
function random(seed){
  return ()=>((seed=seed*16807%2147483647)/2147483647);
}
function sketch([name,line,place,theme,rows,seed,loops,pairs],index){
  const n=rows.length,grid=rows.join(''),source=grid.indexOf('S'),size=n*n,r=random(seed);
  const ids=Array.from({length:size},(_,i)=>i).filter(i=>grid[i]!=='#');
  const path=Array(size).fill(0),root=Array.from({length:size},(_,i)=>i);
  const find=i=>i===root[i]?i:root[i]=find(root[i]);
  const neighbors=root.map(i=>dirs.map((_,k)=>{
    const x=i%n+dx[k],y=Math.floor(i/n)+dy[k],j=y*n+x;
    return x<0||x>=n||y<0||y>=n||grid[j]==='#'?-1:j;
  }));
  const edges=[];
  for(const i of ids)for(const k of [1,2]){
    const j=neighbors[i][k];
    if(j>=0)edges.push({i,j,k,weight:r()});
  }
  const link=({i,j,k})=>{path[i]|=dirs[k];path[j]|=inverse[k]};
  const extra=[];
  for(const e of edges.sort((a,b)=>a.weight-b.weight)){
    const a=find(e.i),b=find(e.j);
    if(a===b)extra.push(e);else{root[a]=b;link(e)}
  }
  extra.slice(0,loops).forEach(link);
  const fixed=path.map((m,i)=>!m||m===15||grid[i]==='!'||i===source);
  const ends=ids.filter(i=>i!==source&&single(path[i]));
  const drawing=Array(size).fill(''),mate=Array(size).fill(-1),gear=Array(size).fill(0),start=Array(size).fill(0);
  ends.forEach((i,k)=>drawing[i]=theme==='town'?['lamp','flower','wheel'][k%3]:theme);
  const candidates=ids.filter(i=>!fixed[i]&&!single(path[i])&&path[i]!==5&&path[i]!==10);
  for(let k=1;k<=pairs;k++){
    const a=candidates.shift(),b=candidates.pop();
    if(a===undefined||b===undefined)throw Error('齿轮位置不足');
    mate[a]=b;mate[b]=a;gear[a]=gear[b]=k;
  }
  for(const i of ids){
    if(fixed[i])continue;
    if(mate[i]>=0&&mate[i]<i){start[i]=(4-start[mate[i]])%4;continue}
    if(mate[i]>=0||r()<.36+index*.041)start[i]=1+Math.floor(r()*3);
  }
  if(!index){
    start.fill(0);
    for(const i of [1,4,7])if(!fixed[i])start[i]=3;
  }
  return {index,name,line,place,theme,n,ids,source,path,neighbors,fixed,ends,drawing,mate,gear,start,loops,pairs};
}
const levels=drawings.map(sketch),total=levels.length;
const create=()=>({sites:[]});
const fresh=level=>({turns:level.start.slice(),moves:0,tips:0});
function water(level,page){
  const {source,ids,neighbors,path,ends}=level;
  const masks=path.map((m,i)=>rotate(m,page.turns[i]));
  const leaks=path.map(()=>0),distance=path.map(()=>-1),order=[source];
  distance[source]=0;
  for(let p=0;p<order.length;p++){
    const i=order[p];
    for(let k=0;k<4;k++){
      if(!(masks[i]&dirs[k]))continue;
      const j=neighbors[i][k];
      if(j<0||!(masks[j]&inverse[k])){leaks[i]|=dirs[k];continue}
      if(distance[j]<0){distance[j]=distance[i]+1;order.push(j)}
    }
  }
  const lit=ends.filter(i=>distance[i]>=0).length;
  return {masks,leaks,distance,order,lit,done:order.length===ids.length&&!leaks.some(Boolean)};
}
function turn(level,page,i,back=false){
  if(!Number.isInteger(i)||i<0||i>=level.path.length||level.fixed[i]||back&&!page.moves)return false;
  const j=level.mate[i],q=back?3:1;
  page.turns[i]=(page.turns[i]+q)%4;
  if(j>=0)page.turns[j]=(page.turns[j]+4-q)%4;
  page.moves+=back?-1:1;
  return true;
}
// 从泉眼沿供水顺序找第一块与施工图不同的砖。成对的齿轮只需要拧其中一块。
function hint(level,page){
  const flow=water(level,page);
  if(flow.done)return null;
  for(const i of [...flow.order,...level.ids]){
    if(flow.masks[i]===level.path[i])continue;
    const j=level.mate[i];
    if(j>=0&&page.turns[i]===1)return {i:j,n:1};
    for(let n=1;n<=3;n++)if(rotate(flow.masks[i],n)===level.path[i])return {i,n};
  }
  return null;
}
function count(s){
  const list=s.puzzle?.sites||[],n=list.length;
  return n&&!water(levels[n-1],list[n-1]).done?n-1:n;
}
const integer=(n,max=100000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
function validate(raw){
  if(raw===undefined)return create();
  const check=b=>{if(!b)throw Error('旧镇的施工图不完整。')};
  check(raw&&Array.isArray(raw.sites)&&raw.sites.length<=total);
  const result=create();
  for(const [k,p] of raw.sites.entries()){
    const level=levels[k];
    check(p&&integer(p.moves)&&integer(p.tips)&&Array.isArray(p.turns)&&p.turns.length===level.path.length);
    let minimum=0;
    for(const [i,n] of p.turns.entries()){
      check(integer(n,3)&&(!level.fixed[i]||n===0));
      const j=level.mate[i],delta=(n-level.start[i]+4)%4;
      if(j>=0){
        check((n+p.turns[j])%4===0);
        if(j>i)minimum+=Math.min(delta,4-delta);
      }else minimum+=delta;
    }
    check(p.moves>=minimum&&(p.moves-minimum)%(level.pairs?2:4)===0);
    check(k===raw.sites.length-1||water(level,p).done);
    result.sites.push({turns:p.turns.slice(),moves:p.moves,tips:p.tips});
  }
  return result;
}
function commit(s,k,page){
  if(!integer(k,total-1)||k>count(s))return false;
  const prev=s.puzzle.sites[k],level=levels[k],solved=water(level,page).done;
  const done=prev&&water(level,prev).done;
  if(done&&(!solved||prev.moves<=page.moves))return false;
  s.puzzle.sites[k]={turns:page.turns.slice(),moves:page.moves,tips:page.tips};
  if(solved&&!done)window.Farm.note(s,'修好了「'+level.name+'」的水道，清泉流遍了每一道沟渠。');
  return true;
}
// 每块石板都在一百格的局部坐标里画。砂岩、花叶和水道画在底图，水光和水轮单独刷新。
const pi=Math.PI;
const oval=(c,x,y,w,h,color,tilt=0)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,tilt,0,2*pi);c.fill();
};
function line(c,x,y,u,v,ink,width){
  c.lineWidth=width;c.strokeStyle=ink;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}
function box(c,x,y,w,h,r,fill,stroke,size=1){
  c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=size;c.stroke()}
}
function ring(c,x,y,r,ink,w){
  c.lineWidth=w;c.strokeStyle=ink;c.beginPath();c.arc(x,y,r,0,2*pi);c.stroke();
}
function glow(c,x,y,r,color){
  const a=c.createRadialGradient(x,y,0,x,y,r);
  a.addColorStop(0,color);a.addColorStop(1,'#ffdf6e00');
  c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2);
}
function tile(g,l,f,i){
  const wet=f.distance[i]>=0,r=random(173+l.index*56+i*17),mask=f.masks[i],fixed=l.fixed[i];
  g.lineCap='round';g.lineJoin='round';
  const wash=g.createLinearGradient(-49,-49,38,54);
  wash.addColorStop(0,fixed?'#e1bb82':'#ffe6b4');wash.addColorStop(.47,fixed?'#c7a575':'#ebc38d');
  wash.addColorStop(1,fixed?'#b98e66':'#d4a76e');
  box(g,-49,-47,98,96,8,'#8a5b3b');
  box(g,-49,-49,98,94,8,mask?wash:'#87734b','#724326',1.6);
  box(g,-46,-47,92,89,6,null,'#ffedbb98',1.1);
  for(let a=0;a<50;a++){
    const x=r()*89-44,y=r()*84-43;
    oval(g,x,y,.5+r()*3.3,.3+r(),a%3?'#74411e21':'#ffffe84b',r()*2-1);
  }
  for(let a=0;a<(mask?2:25);a++){
    const x=mask?(r()>.5?-36:36):r()*68-34,y=mask?(r()>.5?-35:35):r()*69-35;
    oval(g,x,y,8,4,'#55411d45');
    for(let j=-1;j<2;j++)oval(g,x+4*j,y-2,2.7,5.4,['#6b8144','#86a252','#749444'][j+1],.8*j);
    if(a%4===0)oval(g,x,y-2,2.8,2.8,'#fff3b7');
  }
  if(!mask)return;
  for(const [width,color] of [[36,'#ffedb483'],[33,'#8a5e36'],[29,'#64422c'],[24,wet?'#155e78':'#9c764c'],[19,wet?'#279eb0':'#b69466'],[13,wet?'#53cbd2':'#c7a474']]){
    g.lineWidth=width;g.strokeStyle=color;g.beginPath();
    for(const [k,bit] of dirs.entries())if(mask&bit){g.moveTo(0,0);g.lineTo(dx[k]*53,dy[k]*53)}
    g.stroke();
  }
  for(const [k,b] of dirs.entries())if(f.leaks[i]&b){
    g.save();g.rotate(k*pi/2);
    line(g,-10,-45,10,-45,'#8c3423',9);line(g,-9,-46,9,-46,'#fa8252',5);g.restore();
  }
  if(fixed&&i!==l.source)for(const x of [-36,36])for(const y of [-35,33]){
    oval(g,x,y,5.5,5.5,'#704120');oval(g,x,y-1,4,4,'#ebb761');line(g,x-2,y,x+2,y-2,'#83582f',1.5);
  }
  if(l.gear[i]){
    const color=['','#96513a','#594f83','#346759'][l.gear[i]];
    g.save();g.translate(31,-32);
    for(let j=0;j<8;j++){g.rotate(pi/4);line(g,0,-12,0,-15,color,5)}
    oval(g,0,0,14,14,color);ring(g,0,0,12,'#fff0b4',1.6);g.fillStyle='#fffce2';
    g.font='bold 19px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText(String(l.gear[i]),0,-.3);g.restore();
  }
  if(i===l.source){
    oval(g,0,0,29,29,'#704327');oval(g,0,-2,27,27,'#f3cd80');
    ring(g,0,-2,24,'#a87a47',2);oval(g,0,-2,21,21,'#12647c');oval(g,1,1,19,17,'#1c9eb3');
    g.fillStyle='#f1fff0';g.beginPath();g.moveTo(0,-19);g.bezierCurveTo(2,-11,12,-5,11,1);
    g.bezierCurveTo(10,16,-12,16,-11,1);g.quadraticCurveTo(-10,-7,0,-19);g.fill();
    oval(g,-5,2,2,4,'#83dce3',-.3);
  }
}
function endPiece(g,kind,wet,t){
  g.lineCap='round';g.lineJoin='round';
  if(!kind)return;
  oval(g,0,10,23,15,'#4d351c48');
  if(kind==='wheel'){
    g.rotate(wet?t*.85:0);
    ring(g,0,0,20,'#67402a',8);ring(g,0,0,20,wet?'#e89b42':'#946034',4);
    for(let a=0;a<8;a++){
      g.rotate(pi/4);
      line(g,0,-5,0,-18,'#5a3821',5);line(g,.7,-5,.7,-18,wet?'#f3bc64':'#a98055',2.6);
      box(g,-6,-29,13,8,1.8,wet?'#dd9a4c':'#b4865b','#724b32',1.6);
    }
    oval(g,0,0,8,8,'#784528');oval(g,0,-1,5,5,'#ffdd81');
  }
  if(kind==='lamp'){
    if(wet)glow(g,0,2,50,'#ffeb67ee');
    ring(g,0,-23,6,'#68402a',3);
    box(g,-16,-15,32,36,6,wet?'#ffce4c':'#846e5d','#623f2e',3);
    for(const x of [-11,11])line(g,x,-14,x,19,'#7f4f2e',3);
    box(g,-20,-20,40,8,3,'#b66539','#613923',2);
    box(g,-19,17,38,7,3,'#93462b','#613923',2);
    if(wet){glow(g,0,2,22,'#fffad3');oval(g,0,4,5,11+Math.sin(t*4),'#fffdeb',.07)}
  }
  if(kind==='flower'){
    for(let j=0;j<5;j++){
      g.rotate(2*pi/5);oval(g,0,-15,9,14,'#426035',.39);oval(g,-1,-17,6,12,'#729845',.35);
    }
    if(wet){
      const n=1+.03*Math.sin(t*2.7);g.scale(n,n);
      for(let j=0;j<7;j++){g.rotate(2*pi/7);oval(g,0,-12,7,11,'#ba493e');oval(g,-1,-13,6,10,'#ff9182');oval(g,-2,-16,2,5,'#ffd2aa')}
      oval(g,0,0,9,9,'#bf7125');oval(g,0,-1,7.5,7,'#ffdf5f');oval(g,-2,-3,3,2,'#fff7b2');
    }else{oval(g,0,0,9,12,'#9f5548',.5);oval(g,3,-2,5,9,'#d58a68',.57)}
  }
}
function sparkle(g,l,f,i,t){
  const d=f.distance[i];
  if(d>=0){
    for(const [k,b] of dirs.entries())if(f.masks[i]&b){
      const j=l.neighbors[i][k];
      g.save();g.rotate(k*pi/2);
      const dir=f.distance[j]<d?-1:1;
      for(let n=0;n<2;n++){
        const u=((t*.78+n*.5+i*.39)%1);
        const x=n?3.5:-4,y=-5-39*(dir>0?u:1-u);
        line(g,x,y,x,y-5,'#e9fff5bb',2.2);oval(g,x-1,y+3,1,1.6,'#eafffff0');
      }
      g.restore();
    }
    if(i===l.source){
      g.globalAlpha=.65*(1-t%1);ring(g,0,-1,25+t%1*16,'#ffffbb',2.2);
    }
  }
  endPiece(g,l.drawing[i],d>=0,t+i);
}
const names={lamp:'街灯',flower:'花圃',wheel:'水车',town:'旧镇'};
const icons={lamp:'lantern',flower:'tulips',wheel:'windmill',town:'chapel'};
const btn=(key,text,cls='soft')=>'<button class="'+cls+'" data-water="'+key+'">'+text+'</button>';
function open({s,show,save,sync,item}){
  show('puzzle','旧镇修复师','<div class="aqueduct"><div class="aq-stage">'+
    '<div class="aq-board"><canvas class="aq-stone"></canvas><canvas class="aq-water"></canvas><div class="aq-buttons"></div></div>'+
    '<div class="aq-desk"></div></div><div class="aq-atlas" hidden></div></div>','aqueduct-page');
  const panel=document.querySelector('#panel'),$=q=>panel.querySelector(q);
  const root=$('.aqueduct'),desk=$('.aq-desk'),map=$('.aq-atlas'),stage=$('.aq-stage'),tiles=$('.aq-buttons');
  const land=$('.aq-stone'),lights=$('.aq-water'),g=lights.getContext('2d'),rock=land.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let l,p,f,stack=[],index,tip=null,frame=0,last=0,size=0,replay=false,reset=false,flashAt=0;
  function stamp(c,i,fn){
    c.save();c.translate((i%l.n+.5)*100,(Math.floor(i/l.n)+.5)*100);fn();c.restore();
  }
  function base(){
    const full=l.n*100;
    rock.fillStyle='#78512d';rock.fillRect(0,0,full,full);
    l.path.forEach((_,i)=>stamp(rock,i,()=>{
      rock.beginPath();rock.rect(-50,-50,100,100);rock.clip();tile(rock,l,f,i);
    }));
  }
  function draw(at){
    const full=l.n*100,t=reduce.matches?0:at*.001;
    g.clearRect(0,0,full,full);
    for(const i of l.ids)stamp(g,i,()=>sparkle(g,l,f,i,t));
    const age=at-flashAt;
    if(f.done&&!reduce.matches&&age<2100){
      g.globalAlpha=clamp(1-age/2100,0,1);
      for(let j=0;j<48;j++){
        const x=(j*237.3+age*.03)%full,y=(full+j*131.4-age*.09)%full;
        glow(g,x,y,10,'#fffa87');oval(g,x,y,2.6,3.5,'#fff4a1',j);
      }
      g.globalAlpha=1;
    }
  }
  function loop(at){
    if(!root.isConnected||document.hidden||!map.hidden||reduce.matches)return;
    if(at-last>=41){draw(at);last=at}
    frame=requestAnimationFrame(loop);
  }
  function animate(){
    cancelAnimationFrame(frame);
    if(map.hidden&&root.isConnected&&!document.hidden){draw(performance.now());frame=requestAnimationFrame(loop)}
  }
  function fit(){
    if(!l)return;
    const w=tiles.clientWidth;if(!w)return;
    const n=Math.max(1,Math.round(w*Math.min(devicePixelRatio||1,2)/l.n))*l.n;
    if(size!==n){
      size=n;
      for(const cv of [land,lights]){
        cv.width=cv.height=n;
        const r=n/(l.n*100);cv.getContext('2d').scale(r,r);
      }
    }
    base();animate();
  }
  function paintBoard(){
    const names=['上','右','下','左'];
    for(const cell of tiles.children){
      const i=+cell.dataset.pipe,x=i%l.n+1,y=Math.floor(i/l.n)+1;
      const end=l.drawing[i],on=f.distance[i]>=0;
      const ways=names.filter((_,k)=>f.masks[i]&dirs[k]).join('、');
      cell.disabled=l.fixed[i]||f.done;
      cell.classList.toggle('guided',i===tip?.i);
      cell.classList.toggle('paired',tip!==null&&i===l.mate[tip.i]);
      cell.setAttribute('aria-label','第 '+y+' 行第 '+x+' 列 · '+(!l.path[i]?'石墙':
        (i===l.source?'泉眼':end?'出水口':'水渠')+'向'+ways+(on?' · 已通水':' · 还缺水')+
          (l.gear[i]?' · '+l.gear[i]+' 号齿轮':'')+(l.fixed[i]?' · 固定':'')));
    }
    base();animate();
  }
  function info(){
    const done=f.done,lost=f.leaks.filter(Boolean).length;
    const mode=tip?'按亮起的金框。第 '+(Math.floor(tip.i/l.n)+1)+' 行，左起第 '+(tip.i%l.n+1)+' 块，向右转 '+tip.n+' 次。':
      done?(index+1===total?'旧镇的灯又亮了。随时可以翻开图册，重走这十二条水路。':'清泉已经流遍这一片街区。') :
        reset?'重来会从这关最开始的样子重新修。':l.pairs?'同号齿轮反向联动。点石板右转，让水流遍全图，消掉红色断口。':
          '点石板向右转，让每道沟渠都变蓝，不留红色断口。铜钉固定的石板不能转。';
    const heading=done?'修复完成':replay?'旧地重游':'旧镇修复师';
    const detail=done?'用了 '+p.moves+' 步 · 最少 '+s.puzzle.sites[index].moves+' 步':l.line;
    desk.innerHTML='<div class="aq-title"><span>'+heading+'　'+(index+1)+' / '+total+'</span><b>'+l.name+'</b></div>'+
      '<p class="aq-story">'+detail+'</p><div class="aq-meter"><div><b>通水 '+f.order.length+' / '+l.ids.length+'</b><span>'+
      (done?'全部点亮':names[l.theme]+' '+f.lit+' / '+l.ends.length)+'</span></div>'+
      '<div class="aq-rail"><i style="width:'+100*f.order.length/l.ids.length+'%"></i></div>'+
      '<small>'+p.moves+' 步　·　'+(lost?lost+' 块有断口':'已接好的水渠没有漏水')+'</small></div>'+
      '<p class="aq-advice" aria-live="polite">'+mode+'</p><div class="aq-tools">'+
      (done?(index+1<total?btn('next','下一处','primary'):'')+btn('replay','再修一次'):
        reset?btn('reset','确认重来','primary')+btn('back','不重来'):
        btn('hint','提示','primary')+btn('undo','撤销')+btn('again','重来'))+btn('atlas','图册')+'</div>';
    const undo=$('[data-water=undo]');if(undo)undo.disabled=!stack.length;
    root.classList.toggle('restored',done);
  }
  function change(k,again=false){
    if(!integer(k,total-1)||k>count(s))return;
    index=k;l=levels[k];tip=null;reset=false;stack=[];flashAt=-9999;
    const record=s.puzzle.sites[k];
    replay=again&&k<count(s);
    p=record&&!again?{...record,turns:record.turns.slice()}:fresh(l);
    f=water(l,p);
    root.style.setProperty('--aq-scene','url(assets/'+l.place+'.webp)');
    map.hidden=true;stage.hidden=false;size=0;
    tiles.style.setProperty('--aq-size',l.n);
    tiles.innerHTML=l.path.map((_,i)=>'<button data-pipe="'+i+'"></button>').join('');
    info();fit();paintBoard();panel.focus({preventScroll:true});
  }
  function persist(){
    if(commit(s,index,p)){
      if(f.done&&sync)sync();else save();
    }
  }
  function rotateCell(i,back=false){
    if(f.done||!turn(l,p,i,back))return;
    if(!back){stack.push(i);if(stack.length>120)stack.shift()}
    const prior=f;f=water(l,p);reset=false;
    if(tip&&tip.i===i&&!back&&tip.n>1)tip.n--;else tip=null;
    if(f.done)flashAt=performance.now();
    persist();paintBoard();info();
    Nature.play(f.done?'bell':f.order.length>prior.order.length?'water':'click');
  }
  function atlas(){
    const n=count(s);
    map.hidden=false;stage.hidden=true;cancelAnimationFrame(frame);
    map.innerHTML='<div class="aq-pages"><div class="aq-title"><span>修好 '+n+' / '+total+' 处</span><b>旧镇水路图册</b></div>'+
      '<p>水渠会保留上次的样子。修好的地方也能回去看看。</p><div class="aq-stops">'+
      levels.map((q,i)=>{
        const rec=s.puzzle.sites[i],caption=i<n?'已修复 · '+rec.moves+' 步':i===n?(rec?'接着修':'从这里开始'):'先修好上一处';
        return '<button data-water="site-'+i+'" '+(i>n?'disabled':'')+' class="'+(i===n?'current':'')+'">'+
          item(icons[q.theme])+'<span><b>'+(i+1)+'　'+q.name+'</b><small>'+caption+'</small></span></button>';
      }).join('')+'</div>'+btn('return','回到水渠','primary')+'</div>';
    map.querySelectorAll('canvas[data-item]').forEach(cv=>Produce.picture(cv));map.scrollTop=0;
  }
  function resume(){
    stage.hidden=false;map.hidden=true;fit();panel.focus({preventScroll:true});
  }
  root.onclick=e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.pipe!==undefined){rotateCell(+b.dataset.pipe);return}
    const cmd=b.dataset.water;
    if(cmd.startsWith('site-')){change(Number(cmd.slice(5)));return}
    if(cmd==='next'){change(index+1);return}
    if(cmd==='atlas'){atlas();return}
    if(cmd==='return'){resume();return}
    if(cmd==='undo'&&stack.length){rotateCell(stack.pop(),true);return}
    if(cmd==='replay'){change(index,true);return}
    if(cmd==='reset'&&reset){change(index,true);persist();return}
    reset=cmd==='again';
    tip=cmd==='hint'?hint(l,p):null;
    if(tip){p.tips=Math.min(100000000,p.tips+1);persist()}
    info();paintBoard();
  };
  function key(e){
    if(e.key==='Escape'&&!map.hidden){e.stopPropagation();resume();return}
    if(!map.hidden||f.done)return;
    if(e.code==='KeyZ'&&stack.length){e.preventDefault();rotateCell(stack.pop(),true);return}
    const k=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.code);
    if(k<0)return;
    e.preventDefault();let i=Number(e.target.dataset.pipe);
    if(!integer(i,l.path.length-1)){tiles.querySelector('button:enabled')?.focus();return}
    for(let j=1;j<=l.n;j++){
      const x=(i%l.n+l.n+j*dx[k])%l.n,y=(Math.floor(i/l.n)+l.n+j*dy[k])%l.n;
      const cell=tiles.children[x+y*l.n];if(!cell.disabled){cell.focus();return}
    }
  }
  const observer=new ResizeObserver(fit),cleanup=new MutationObserver(()=>{
    if(root.isConnected)return;
    observer.disconnect();cleanup.disconnect();cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange',animate);
    panel.removeEventListener('keydown',key);reduce.removeEventListener('change',animate);
    land.width=lights.width=1;
  });
  observer.observe(tiles);cleanup.observe(panel,{childList:true});
  panel.addEventListener('keydown',key);document.addEventListener('visibilitychange',animate);
  reduce.addEventListener('change',animate);
  change(Math.min(total-1,count(s)));
}
window.Puzzle={create,validate,count,total,levels,fresh,water,turn,hint,commit,open};
})();

;
// 国王城堡是普通城堡之后的另一个地方。用现实经过的毫秒计工期，不用可迁移的山谷日历。
(() => {
  'use strict';
  const F=window.Farm,M=window.Workshop,R=window.Ranch;
  const day=86400000,minimum=day*30;
  const plans=[
    ['谷地的测绘图','scroll',{coins:45,wood:3},'把第一根木桩敲在山坡上。站在这里，能听见小院的鸡叫声。'],
    ['引水入城','fountain',{coins:155,wood:7,stone:5,brick:4},'泉水流进了山下的公共水槽。第一位来喝水的是一头小牛。'],
    ['玫瑰城墙','rose',{coins:320,wood:12,stone:11,brick:10,beam:4},'石匠特意漏砌了几块石砖。来年春天，蔷薇会从缝里钻出来。'],
    ['面包长廊','bun',{coins:610,wood:18,stone:18,brick:17,beam:8,bun:6},'门口的长椅上，每天都有人放一袋面包，留给走远路的人。'],
    ['四季钟塔','chapel',{coins:980,wood:25,stone:27,brick:26,beam:13,cloth:5},'老乔说，隔着湖面他也听见了钟响。他的船正在回来的路上。'],
    ['金穗王座','shield',{coins:1580,wood:34,stone:39,brick:37,beam:21,cloth:8,rose:3},'椅背上刻着第一株麦穗。旁边多做了一把椅子，留给想来坐坐的朋友。'],
    ['国王城堡','crown',{coins:3000,wood:50,stone:60,brick:60,beam:35,lotus:2},'城门开了。第一个跑进去的是你的金毛。它穿过大厅，回头看你，像刚搬来小院的那天。']
  ];
  const create=()=>({start:0,seen:0,parts:[],royal:0,trim:'gold',feast:0});
  const elapsed=s=>Math.max(0,s.crown.seen-s.crown.start);
  function clock(s,now){
    const c=s.crown;
    if(!c||!Number.isSafeInteger(now)||now<=0)return;
    if(!c.start)c.start=now;
    c.seen=Math.max(c.seen,now);
  }
  const cost=i=>plans[i]?.[2];
  const found=s=>s.crown?.royal>0;
  const inCastle=s=>['kingdom','throne'].includes(s.place);
  const party=s=>s.place==='throne'&&s.crown?.feast===s.day;
  const full=s=>Tiers.ids.filter(k=>Tiers.level(s,k)===4).length;
  function tracks(s){
    return [
      ['田野园丁','sunflower',Terrace.kinds(s),6,'terrace'],
      ['谷仓主人','wheat',Wheat.cuts(s),36,'wheat'],
      ['村庄巧匠','cloth',M.total(s),85,'orderBoard'],
      ['山林写生','deer',[...s.garden.hare,...s.garden.deer].filter(Boolean).length,6,'wild'],
      ['湖上星图','scope',Stargaze.count(s),8,'stargaze'],
      ['老乔的徒弟','rod',Object.values(s.fishBest).filter(Boolean).length,12,'fishBook'],
      ['赶集好手','basket',Rush.stars(s),12,'rush'],
      ['雪线商队','carriage',window.Caravan?.count(s)||0,4,'caravan'],
      ['旧镇修复师','well',window.Puzzle?.count(s)||0,9,'puzzle']
    ];
  }
  const medals=s=>tracks(s).filter(([, ,v,n])=>v>=n).length;
  function goals(s,i){
    const fields=s.yardPlots+s.cleared,buildings=R.castle(s).filter(Boolean).length;
    const chapters=s.charter.length;
    switch(i){
      case 0:return [['开出菜畦',fields,4,'clear','yard'],['收菜',s.harvests,3,'travel','yard']];
      case 1:return [['麦垄',Wheat.open(s),2,'wheat'],['交付订单',M.total(s),4,'orderBoard']];
      case 2:return [['普通城堡建筑',buildings,2,'castle'],['星穗开拓册',chapters,2,'charter']];
      case 3:return [['普通城堡建筑',buildings,4,'castle'],['运具等级',Haul.level(s),3,'haulGear']];
      case 4:return [['普通城堡建筑',buildings,6,'castle'],['星穗开拓册',chapters,4,'charter']];
      case 5:return [['主楼等级',Tiers.level(s,'hall'),3,'improve','hall'],['满级建筑',full(s),6,'tiers']];
      case 6:return [['星穗开拓册',chapters,6,'charter'],['主楼等级',Tiers.level(s,'hall'),4,'improve','hall'],
        ['满级建筑',full(s),12,'tiers'],['仓库等级',Warehouse.level(s),5,'warehouse'],['拿手本领',medals(s),3,'honors']];
      default:return [];
    }
  }
  function eligible(s,i=6){
    return !found(s)&&Number.isInteger(i)&&i>=0&&i<=6&&s.crown.parts.length===i&&elapsed(s)>=i*5*day&&
      goals(s,i).every(([,v,n])=>v>=n)&&M.afford(s,cost(i));
  }
  function build(s,i){
    if(i>=6||!eligible(s,i)||!M.pay(s,cost(i)))return false;
    s.crown.parts.push(elapsed(s));
    F.note(s,'王城手记 · '+plans[i][0]+'。'+plans[i][3]);return true;
  }
  function foundCity(s){
    if(!eligible(s)||!M.pay(s,cost(6)))return false;
    s.crown.royal=elapsed(s);F.record(s,'royalGate',plans[6][3]);return true;
  }
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('王城的建造记录不完整。')};
    const num=v=>Number.isSafeInteger(v)&&v>=0;
    check(raw&&num(raw.start)&&num(raw.seen)&&raw.seen>=raw.start&&(!raw.seen||raw.start));
    check(Array.isArray(raw.parts)&&raw.parts.length<=6&&num(raw.royal)&&num(raw.feast)&&raw.feast<=s.day);
    check(['gold','poppy','lake'].includes(raw.trim));
    const age=raw.seen-raw.start;
    for(const [i,q] of raw.parts.entries())check(num(q)&&q<=age&&q>=i*5*day&&(!i||q>=raw.parts[i-1]));
    if(raw.royal)check(raw.parts.length===6&&raw.royal>=minimum&&raw.royal>=raw.parts[5]&&raw.royal<=age);
    else check(!inCastle(s)&&!s.visited.some(k=>['kingdom','throne'].includes(k))&&!raw.feast&&raw.trim==='gold');
    const a={start:raw.start,seen:raw.seen,parts:raw.parts.slice(),royal:raw.royal,trim:raw.trim,feast:raw.feast};
    const copy={...s,crown:a};
    for(let i=0;i<a.parts.length+Number(!!a.royal);i++)check(goals(copy,i).every(([,v,n])=>v>=n));
    check(!party(copy)||!s.guest&&!Friends.festival(copy));
    return a;
  }
  const remain=(s,i)=>Math.max(0,i*5*day-elapsed(s));
  const time=ms=>{
    const m=Math.ceil(ms/60000),d=Math.floor(m/1440),h=Math.floor(m/60)%24;
    return [d?d+' 天':'',h?h+' 小时':'',m%60?m%60+' 分':''].filter(Boolean).join(' ')||'已到期';
  };
  const colors={gold:'#f6c24e',lake:'#51c3d0',poppy:'#df5843'};
  function book(ui,state){
    const {show,controls,btn,html,item,travel,sync,flash,view}=ui;
    const link=(k,t,arg='',off=false)=>btn(k,t,'soft',arg,off);
    const top=(id,title,desc)=>'<div class="royal-top">'+item(id)+'<div><b>'+title+'</b><small>'+desc+'</small></div></div>';
    const row=(key,n,m,act,arg)=>'<div class="royal-step">'+btn(act,key,'sub',arg)+'<progress max="'+m+'" value="'+n+'"></progress><span>'+n+' / '+m+(n>=m?' ✓':'')+'</span></div>';
    const payText=c=>Object.entries(c).map(([k,n])=>M.labels[k]+' × '+n).join('、');
    function honors(){
      const s=state();
      const list=tracks(s).map(([title,k,n,total,act])=>btn(act,item(k)+'<span>'+title+'<small>'+n+' / '+total+(n>=total?'　✓':'')+'</small></span>','tile')).join('');
      show('honors','九种本领，挑你喜欢的三种',top('shield','已点亮 '+medals(s)+' 枚纹章','以前的成绩也算。点一枚纹章去看看。')+
        '<div class="tiles">'+list+'</div>'+controls(link('crown','王城手记')),'wide-page');
    }
    function crown(id){
      const s=state(),c=s.crown,done=c.parts.length+Number(found(s));
      const i=id!==''&&id!==undefined&&plans[+id]?+id:Math.min(6,done);
      const [name,icon,bill,detail]=plans[i];
      const left=remain(s,i),wait=left?'还需现实 '+time(left):'工期已到';
      const buttons=plans.map(([n],j)=>btn('crown',(j<done?'✓ ':'')+n,'soft'+(i===j?' active':''),j)).join('');
      const progress=found(s)?'城门已开':Math.min(30,Math.floor(elapsed(s)/day))+' / 30 个现实日 · 离线也算';
      const stage=c.parts.length;
      const lead=window.Skyline?btn('royalVista','<canvas aria-hidden="true"></canvas><span><b>'+
        (found(s)?'国王城堡 · 城门已开':stage+' / 6 · '+Skyline.names[stage])+'</b><small>'+progress+
        '</small></span><em>去湖畔看 ›</em>','royal-vista'):top('palace','山坡上的国王城堡',progress);
      const list=goals(s,i).map(x=>row(...x)).join('');
      const price=Object.entries(bill).map(([k,n])=>'<span class="'+(M.amount(s,k)>=n?'ready':'')+'">'+item(k==='coins'?'coin':k)+M.labels[k]+' '+M.amount(s,k)+' / '+n+'</span>').join('');
      const action=done<i?link('crown','先看看「'+plans[done][0]+'」',done):btn('royalConfirm',i===6?'打开最后一道门':'备好材料，去牧场','primary',i,!eligible(s,i));
      show('crown','王城手记',lead+(found(s)?controls(btn('travel','进国王城堡','primary','kingdom'),link('royalHall','王座大厅')):'')+
        '<div class="trip-role">'+buttons+'</div>'+
        (i<done?top(icon,name+' · 已完成',detail)+controls(i<6?link('crown','下一页',i+1):link('royalHall','去宴会厅')):
        '<h3>'+name+'</h3><p>'+(i?'住满 '+i*5+' 个现实日 · '+wait:'从第一次走进新版山谷开始计时。')+'</p>'+
        list+'<div class="royal-bill">'+price+'</div>'+
        controls(link('warehouse','去取料'),action))+
        '<p>王城工期从第一次进入这个版本起算。每隔 5 个现实日开放一道工序，晚来可以补建。满 30 日后，条件和材料齐了就能落成。</p>'+
        controls(link('honors','九枚纹章'),link('tiers','修缮册'),link('charter','开拓册')),'wide-page royal-page');
      window.Skyline?.plate(document.querySelector('.royal-vista canvas'),s);
      if(left&&done===i){
        const current=document.querySelector('.royal-page h3+p');
        const update=()=>{
          if(!current?.isConnected)return;
          const rest=remain(s,i);
          if(!rest){crown(i);return}
          current.textContent='住满 '+i*5+' 个现实日 · 还需现实 '+time(rest);
          setTimeout(update,Math.min(1000,Math.max(100,rest)));
        };
        setTimeout(update,250);
      }
    }
    function royalConfirm(id){
      const i=Number(id),s=state();if(!eligible(s,i))return crown();
      if(s.place!=='ranch')return travel('ranch',()=>royalConfirm(id));
      show('royalConfirm',plans[i][0],'<p>本次用掉'+payText(cost(i))+'。周转区的材料能直接用，预留食材和保管区的物品不动。</p>'+
        controls(link('crown','再想一想'),btn('royalBuild',i===6?'国王城堡落成':'确认开工','primary',i)));
    }
    function royalBuild(id){
      const s=state(),i=Number(id);
      if(i===6?foundCity(s):build(s,i)){
        sync();Nature.play('bell');
        if(i===6)return travel('kingdom',()=>{view();flash('城门开了，'+s.dog+'第一个跑了进去。',2800)});
      }
      crown(i);
    }
    function royalHall(){
      const s=state();if(!found(s))return crown();
      if(s.place!=='throne')return travel('throne',royalHall);
      const blocked=s.guest||Friends.festival(s)||Friends.together(s)||Friends.visitor(s);
      show('royalHall','王座大厅',top('crown',html(s.ranch.name),'当初那块小菜地还在，从这扇窗就看得见。')+
        '<h3>为窗边换一道颜色</h3>'+controls(...['麦穗金','湖水蓝','虞美人红'].map((n,i)=>link('royalColor',n,Object.keys(colors)[i])))+
        controls(btn('royalFeast',party(s)?'和朋友们道别':blocked?'先赴之前的约':'请四位朋友来吃饭','primary','',!party(s)&&!!blocked),
          link('photo','拍一张留念'),link('travel','到城门外去','kingdom')));
    }
    return {crown,honors,royalBuild,royalConfirm,royalHall,royalVista(){
      travel('lake',()=>{view();Scene.lookAt(820)});
    },royalColor(id){
      const s=state();if(!found(s)||!Object.hasOwn(colors,id))return;
      s.crown.trim=id;sync();view();flash('推开窗，听见远处的牛铃。');
    },royalFeast(){
      const s=state();if(!found(s)||s.place!=='throne')return;
      if(!party(s)&&(s.guest||Friends.festival(s)||Friends.together(s)||Friends.visitor(s)))return royalHall();
      s.crown.feast=party(s)?0:s.day;
      if(party(s))F.record(s,'royalSupper','把老朋友都请到了城堡里。第一盘是自家田里种的番茄。');
      Scene.stop();s.x=809;s.y=683;sync();view();Nature.play('bell');
    }};
  }
  window.Crown={day,minimum,plans,create,validate,clock,tracks,medals,elapsed,goals,cost,found,eligible,
    build,foundCity,remain,party,colors,book};
})();

;
// 湖对岸的王城。手记、院门和湖畔共用一座建筑，只画已经完成的工序。
(() => {
'use strict';
const F=window.Farm,pi=Math.PI;
const views={yard:[911,200,.394],lake:[820,247,.51]};
const still=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
const stage=s=>s.crown?.parts?.length||0;
const seasonColors=[['#47694e','#89a451','#bbbf65'],['#825333','#b77c3d','#e7b851'],
  ['#526b76','#8498a6','#e0e8e8'],['#486f58','#81ae6b','#d2ce8b']];
const names=['山坡还空着','立好测绘木桩','引水渠通了','玫瑰城墙合拢','面包长廊落成','钟楼报时','金穗大殿封顶'];
let cache=null;
function build(n,season,opened,trim){
  const sheet=document.createElement('canvas');
  sheet.width=1600;sheet.height=700;
  const g=sheet.getContext('2d'),lights=[],flags=[];
  g.scale(2,2);g.lineJoin='round';g.lineCap='round';
  const [pine,leaf,grass]=seasonColors[season],snow=season===2;
  const ink='#674941',gold='#e6af4b',tile='#194c5b',sun='#ffecb6';
  let seed=52647;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  function color(x,y,u,v,...shades){
    const a=g.createLinearGradient(x,y,u,v);
    shades.forEach((s,i)=>a.addColorStop(i/(shades.length-1),s));return a;
  }
  function paint(fill,stroke,w=1){
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
  }
  function path(points,fill,stroke,w){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);
    if(fill)g.closePath();paint(fill,stroke,w);
  }
  function dot(x,y,r,h,fill,line,w){
    g.beginPath();g.ellipse(x,y,r,h,0,0,2*pi);paint(fill,line,w);
  }
  function arch(x,y,r,h,fill,edge,w){
    g.beginPath();g.moveTo(x-r,y);g.arc(x,y-h+r,r,pi,2*pi);g.lineTo(x+r,y);
    paint(fill,edge,w);
  }
  function windowAt(x,y,r,h){
    arch(x,y,r+1.8,h+3,'#e0ab73',sun,1.3);
    arch(x,y,r,h,color(x,y-h,x,y,'#183444','#54738a'),ink);
    rect(x-.55,y-h,1.1,h,'#d2b380');rect(x-r,y-h*.62,r*2,1,'#c09a66');
    rect(x-r-2,y,r*2+4,2,'#ffe9b1');lights.push([x,y-h*.46,r,h]);
  }
  function stone(x,y,w,h,round=false){
    const tint=round?color(x,y,x+w,y,'#956851','#edb67f','#ffe4ac','#ffefc8','#ba805d'):
      color(x,y,x,y+h,'#b57956','#f3c388','#ffe8b9','#d89d6c');
    rect(x,y,w,h,tint);
    for(let j=6;j<h;j+=7)for(let i=(j%2?-6:0);i<w-1;i+=12){
      const a=Math.max(0,i),l=Math.min(w,i+11.5)-a;
      rect(x+a,y+j-5,l,5,rnd()<.55?'#fff4cf33':'#9f65451a');
      rect(x+a,y+j,l,.7,'#895e4738');
    }
    rect(x,y,1.5,h,ink);rect(x+w-1,y,1,h,'#906148');
    rect(x-2,y,w+4,5,'#9e684d');rect(x-3,y-1,w+6,3,sun);
    rect(x,y+h-4,w,3,'#926244');
  }
  function roof(x,y,w,h,tip){
    const left=x-w/2,right=x+w/2,top=y-h,k=tip?1:w*.32;
    const face=color(left,y,right,top,tile,'#346270','#589896','#246071','#133846');
    const shape=[left-3,y,x-k,top,x+k,top,right+3,y];
    path(shape,face,ink,1.65);
    g.save();g.clip();
    for(let j=0;j<h;j+=5)for(let i=left-(j%2)*3;i<right;i+=8){
      rect(i,y-j-5,7.5,4.4,rnd()>.42?'#05283830':'#cee3c434');
      rect(i,y-j,7.2,.6,'#a9d8cb69');
    }
    path([x+k,top,right+4,y,x+w*.22,y], '#0f304655');g.restore();
    path([left-3,y,x-k,top,x+k,top,right+3,y],null,snow?'#fffef2':'#e4c680',snow?3.7:1.4);
    rect(left-4,y-1,w+8,3,ink);rect(left-4,y-2,w+8,1.7,gold);
    if(tip){
      rect(x-1,top-9,2,11,ink);dot(x,top-4,3.5,4.4,gold,ink);
      dot(x+.9,top-5,1.3,1.7,sun);
    }
  }
  function flag(x,y,w,c){
    rect(x-1.2,y-w*.72,2.4,w*.9,ink);
    dot(x,y-w*.72,2.6,3.3,gold,ink);
    flags.push([x,y-w*.72+3,w,c]);
  }
  function turret(x,y,w,h,spire,cloth){
    stone(x-w/2,y,w,h,true);
    for(let a=y+24;a<y+h-4;a+=26){
      windowAt(x,a,w*.09,14);
      if(w>34)for(const dir of [-1,1])windowAt(x+dir*w*.31,a,2.3,11);
    }
    stone(x-w*.57,y-9,w*1.14,15,true);
    for(let j=0;j<6;j++)rect(x-w*.47+j*w*.18,y-3,2,4,'#80543b');
    roof(x,y-9,w+10,spire,true);
    if(cloth)flag(x,y-spire-11,Math.min(35,w),cloth);
  }
  function tree(x,y,h){
    rect(x-1.6,y-h*.5,3.2,h*.5,'#64422e');
    for(let i=0;i<8;i++){
      const a=y-h*(.17+i*.105),r=h*(.13-i*.012);
      dot(x,a,r,h*.155,pine);
      dot(x+r*.25,a-h*.042,r*.76,h*.12,i>5?grass:leaf);
      if(snow)dot(x,a-h*.084,r*.8,h*.054,grass);
    }
  }
  function hedge(x,y,r,rose=false){
    dot(x,y,r,r*.44,pine);
    for(let i=0;i<36;i++){
      const a=rnd()*pi,d=rnd();
      const u=x+Math.cos(a)*r*d,v=y-Math.sin(a)*r*.53*d;
      dot(u,v,2+r*.16,1+r*.12,i%3===0?pine:i%3===1?leaf:grass);
      if(rose&&i%4===0)dot(u,v,2.3,2,season===2?'#fff8df':i%8?'#ae3743':'#f99476','#fff2ce',.6);
    }
  }
  // 顺着地势堆起石基，前沿由灌木、河道和山坡遮住。
  const slope=g.createRadialGradient(400,282,0,400,282,411);
  slope.addColorStop(0,pine);slope.addColorStop(.7,pine);slope.addColorStop(1,pine+'00');
  g.save();g.translate(400,282);g.scale(1,.145);g.translate(-400,-282);
  rect(-11,-130,822,822,slope);g.restore();
  dot(400,290,358,35,color(0,248,0,318,grass,leaf,pine));
  for(let j=0;j<48;j++)hedge(96+j*13,277+13*Math.cos(j*.13),10+20*rnd());
  for(const i of [100,122,137,171,635,659,700,718])tree(i,280,32+rnd()*47);
  path([153,278,242,230,541,227,659,278,505,302,284,301],color(0,230,0,301,'#a37952','#ecd6a2'),ink);
  for(let i=0;i<140;i++)rect(218+rnd()*340,253+rnd()*29,3+rnd()*13,1,'#74543033');
  if(n<3){
    for(const x of [197,293,408,517,608]){
      rect(x,216,5,64,'#6c4730');rect(x+2,218,2,61,'#f7d997');
      flag(x+2,218,23,'#bd4a31');
    }
    path([198,235,245,246,294,235,352,246,409,235,465,246,520,235,569,246,610,235],null,ink,1.9);
    path([367,255,408,191,479,195,518,255],'#fcd797',ink,2);
    path([367,255,408,191,432,255],'#c78857',ink,1.5);
    path([391,255,407,207,418,255],'#61413b',ink);
    for(let i=0;i<4;i++)path([420+i*17,195,448+i*17,255],null,'#ffedbd',3);
    for(let i=0;i<4;i++)rect(246+i*2,252+i*6,79,5,i%2?'#ae6540':'#814422');
  }
  if(n>=2){
    // 左侧高架水渠把山泉引入城门旁的蓄水池。
    for(let i=0;i<5;i++){
      const x=107+36*i;
      arch(x,281,18,63,color(0,218,0,281,pine,'#b0c989'),'#7d503d',6);
      arch(x,282,16,59,null,'#f6d49e',3);
      rect(x-20,240,6,40,'#d8aa71');
    }
    stone(84,207,193,13);rect(85,206,192,4,'#78c4bc');
    path([264,208,272,208,292,281,321,291,299,298,265,278],'#72b9bf','#caebd7',2);
    dot(295,284,60,10,'#87c6bc','#edebc8',3);
    path([271,281,312,282,393,312,452,337,398,334,356,312],'#64999c');
    for(const [x,y] of [[250,283],[300,286],[310,291],[340,302],[383,318]])rect(x,y,24,1.9,'#fff3c9');
    turret(84,207,20,74,25);
  }
  if(n>=6){
    // 后殿、中央坡屋顶和两侧的尖塔。
    for(const [x,y] of [[340,129],[535,133],[584,155]])turret(x,y,35,129,58);
    stone(340,119,179,148);roof(430,118,196,52,false);
    for(let j=0;j<3;j++)for(let i=0;i<6;i++)windowAt(364+26*i,151+34*j,7,22);
    for(let i=0;i<3;i++){
      const x=388+42*i;
      stone(x-10,94,20,22);windowAt(x,112,5,14);roof(x,93,24,13,true);
    }
    turret(346,145,44,116,78,trim);turret(517,145,44,116,78,trim);
    flag(430,68,51,opened?trim:'#b23e35');
    dot(430,177,27,26,'#86614d',sun,3);dot(430,177,23,22,'#295970',gold,3);
    path([413,169,423,177,430,163,437,177,447,169,442,187,418,187],gold,sun,1.4);
  }
  if(n>=4){
    for(const [x,w] of [[195,140],[521,109]]){
      stone(x,196,w,69);roof(x+w/2,196,w+8,32,false);
      for(let i=x+16;i<x+w-6;i+=25){
        windowAt(i,219,5,14);
        arch(i,261,9,34,'#603f35','#ffdb99',3);
        rect(i-6,239,12,13,'#cb643b');
      }
      for(let i=x+30;i<x+w-10;i+=39)rect(i,151,8,25,'#eac08b');
    }
    for(let j=0;j<5;j++){
      const x=354+j*31;
      arch(x,260,15,47,'#875444',sun,5);
      rect(x-11,228,22,8,'#e57544');rect(x-3,228,6,8,'#fff2c8');
    }
    stone(329,199,197,15);roof(427,199,200,17,false);
  }
  if(n>=5){
    const x=272;
    stone(x-24,119,48,131);
    for(let i=0;i<3;i++)windowAt(x-15+i*15,195,4.8,30);
    stone(x-29,91,58,70);
    for(let i=0;i<4;i++)windowAt(x-19.5+i*13,107,3.8,11);
    dot(x,133,21,21,'#214554','#98642f',3);dot(x,133,17,17,sun,gold,2);
    for(let i=0;i<12;i++)dot(x+13*Math.cos(i*pi/6),133+13*Math.sin(i*pi/6),1.1,1.1,ink);
    path([x-8,125,x,133,x+10,128],null,ink,2.5);
    roof(x,90,67,50,true);flag(x,39,36,trim);
  }
  if(n>=3){
    for(const [x,w] of [[165,209],[480,184]]){
      stone(x,249,w,43);
      for(let i=x;i<x+w-4;i+=14)stone(i,241,9,11);
      for(let i=x+22;i<x+w-17;i+=32)windowAt(i,277,3,14);
    }
    for(const x of [172,658])turret(x,213,37,79,44,'#cf5138');
    if(n>=6){
      stone(372,222,112,74);
      path([370,223,428,198,487,223],'#f8ce8a',ink,2);
      arch(428,296,30,66,opened?'#efbd68':'#633d32',sun,5);
      if(!opened)for(let i=-3;i<=3;i++)rect(427+i*7,242,2,53,'#b67b48');
      else{
        arch(428,295,24,58,'#ffeec3',gold,2);
        for(const x of [386,470])flag(x,217,31,trim);
      }
    }else{
      arch(428,293,53,57,'#684431',sun,7);
      for(let j=-4;j<=4;j++)rect(426+j*10,263,3,30,'#b88c5c');
    }
    turret(369,242,25,53,30);turret(486,242,25,53,30);
    path([404,293,450,293,489,325,383,324],'#dbbd88',sun,2);
    for(let i=0;i<4;i++)rect(404-i*5,295+i*6,46+12*i,2,'#a27a5e');
  }
  for(let i=0;i<34;i++){
    const x=83+i*19;
    if(Math.abs(x-433)>49)hedge(x,298+4*Math.sin(i*1.7),11+9*rnd(),n>=3&&x>145&&x<685);
  }
  for(let i=0;i<95;i++){
    const x=32+rnd()*736;
    if(Math.abs(x-435)>55)hedge(x,306+9*Math.sin(x*.03)+rnd()*9,5+8*rnd(),n>=3&&i%5===1);
  }
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<7500;i++){
    const x=60+680*rnd(),y=20+306*rnd();
    rect(x,y,.8+rnd()*2,rnd()*2,rnd()<.5?'#ffd98736':'#432e2924');
  }
  return {sheet,lights,flags};
}
function render(g,s,t,alpha=1,night=0){
  const n=stage(s),season=F.season(s.day),opened=Crown.found(s),trim=Crown.colors[s.crown.trim];
  const key=[n,season,opened,trim].join();
  if(!cache||cache.key!==key)cache={key,...build(n,season,opened,trim)};
  g.save();g.globalAlpha=alpha;
  g.drawImage(cache.sheet,0,0,800,350);
  for(const [x,y,w,c] of cache.flags){
    g.beginPath();
    for(let i=0;i<=16;i++){
      const j=i<=8?i:16-i,u=j/8;
      const wave=4*Math.sin(t*2.9-u*6+x)*u;
      g.lineTo(x+w*u,y+wave+(i>8?w*.36:0));
    }
    g.closePath();g.fillStyle=c;g.fill();g.strokeStyle='#995636';g.lineWidth=1;g.stroke();
  }
  if(n>=2)for(let i=0;i<8;i++){
    const k=(t*.84+i*.125)%1;g.fillStyle='#fffce2c2';g.fillRect(266+13*k,212+61*k,3,6);
  }
  if(night)windows(g,night);
  g.restore();
}
function windows(g,dark){
  if(!cache)return;
  g.save();g.globalAlpha=dark*.86;g.fillStyle='#ffd47a';
  for(const [x,y,r,h] of cache.lights)if(Math.floor(x+y)%4)g.fillRect(x-r*.78,y-h*.34,r*1.5,h*.66);
  g.restore();
}
function view(g,s,t,light=false){
  const place=views[s.place];
  if(!place||!stage(s))return;
  const [x,y,k]=place;
  g.save();g.translate(x-400*k,y-300*k);g.scale(k,k);
  if(light)windows(g,F.night(s));
  else{
    if(still?.matches)t=0;
    render(g,s,t,s.weather==='rain'?.72:s.place==='yard'?.83:.93);
    if(s.place==='lake'){
      // 水中只留波纹切开的倒影，越远越轻。
      for(let i=0;i<49;i++){
        g.globalAlpha=.18*(1-i/49);
        g.drawImage(cache.sheet,0,595-i*11,1600,10,6*Math.sin(.95*i+t*2),369+i*3,800,2.6);
      }
    }
  }
  g.restore();
}
function plate(c,s){
  if(!c)return;
  c.width=1440;c.height=588;
  const g=c.getContext('2d');g.scale(1.5,1.5);
  const sky=g.createLinearGradient(0,0,0,392);
  ['#4e87ab','#8ec8d1','#f8e1aa','#edb97f'].forEach((v,i)=>sky.addColorStop(i/3,v));
  g.fillStyle=sky;g.fillRect(0,0,960,392);
  g.fillStyle='#fff0bb';g.beginPath();g.arc(721,111,46,0,2*pi);g.fill();
  let seed=347;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<10;i++){
    const x=rand()*1010,y=16+rand()*100;
    for(let j=0;j<18;j++){
      const v=rand()-.5;
      g.fillStyle='rgba(255,237,198,.19)';g.beginPath();
      g.ellipse(x+v*130,y-Math.sin((v+.5)*pi)*rand()*13,12+rand()*31,2+rand()*6,0,0,2*pi);g.fill();
    }
  }
  for(let j=0;j<4;j++){
    g.beginPath();g.moveTo(0,380);
    let last=0;
    for(let i=0;i<=960;i+=2){
      last=last*.87+rand()*8-4;
      g.lineTo(i,145+j*50+32*Math.sin(.012*i+j*5)+13*Math.cos(i*.04+2*j)+last+(j>1?rand()*10:0));
    }
    g.lineTo(960,380);g.fillStyle=['#8198a5','#6d9191','#618166','#536a48'][j];g.fill();
  }
  g.fillStyle='#699997';g.fillRect(0,326,960,66);
  for(let i=0;i<180;i++){
    g.fillStyle=i%2?'#fff1b845':'#4e788779';g.fillRect((i*479.1)%960,327+(i*13.1)%64,7+i%29,2);
  }
  if(stage(s)){
    g.save();g.translate(80,28);render(g,s,1,1);g.restore();
  }
  for(const side of [-1,1])for(let j=0;j<12;j++){
    const x=(side<0?155:805)+side*j*15,y=382-7*j,h=28+rand()*95+j*4;
    g.fillStyle=j%2?'#2d5645':'#314f42';g.fillRect(x-2,y-h,5,h);
    for(let i=0;i<8;i++){
      const r=h*(.08+i*.021),v=y-h+i*h*.115;
      g.beginPath();g.moveTo(x,v-12);g.lineTo(x+r,v+17);g.lineTo(x-r,v+17);g.fill();
    }
  }
  for(let i=0;i<15;i++){
    const x=710+Math.sin(i*13)*121,y=40+Math.cos(i*27)*21;
    g.beginPath();g.moveTo(x-7,y);g.quadraticCurveTo(x-4,y-3,x,y+2);g.quadraticCurveTo(x+5,y-4,x+8,y);
    g.strokeStyle='#3e5d64';g.lineWidth=1.6;g.stroke();
  }
}
window.Skyline={view,plate,stage,names};
})();

;
// 星穗庆典。每一页列出可核对的生活记录，交付只取未预留的货物。
(() => {
'use strict';
const F=Farm,R=Ranch,T=Terrace,M=Workshop;
const stages=[
  ['摆第一张摊','basket','在磨坊外摆张桌子，给赶路的人留顿早饭。',{egg:2,tomato:1},
    '桌边放了三把椅子，最矮的那把，刚好够一只金毛把下巴搁上去。'],
  ['铺好田间路','wagon','麦子要过磅了。先把车辙最深的那段路铺平。',{wheat:3,wood:4,brick:3},
    '车轮碾过新路，头一次没把牛奶洒在半道上。路旁多了一辆装麦穗的小车。'],
  ['缝一面街旗','cloth','镇上的人各送来一块布。最后一针，留给你。',{cloth:2,sunflower:4,flour:5},
    '风把第一面街旗吹开了。从钟楼上望去，颜色正像一小片晴天。'],
  ['开一间花铺','rose','花铺里的长凳，留给每一个走累了的人。',{sachet:3,jam:2,cheese:4,beam:6},
    '织布坊送来坐垫，薇拉在椅背上系了一大把薰衣草。牧场门口，玫瑰开了。'],
  ['修好城门','tower','让远方来的人隔着山坡就能看见两座门楼。',{stone:32,brick:26,beam:18,cloth:6,rose:4},
    '石匠爬下梯子，让你第一个走过门洞。身后一串轻快的爪印，比你先一步到了。'],
  ['星穗庆典','pennant','麦田、山坡和工坊街，合起来办一场全谷的丰收宴。',{lotus:4,bun:12,cheese:10,jam:6,sachet:5,cloth:8,wheat:48},
    '第一张摊子还在。原来放三把椅子的地方，今天坐满了整条街。天一黑，就放烟花吧。']
];
const title=s=>stages[s.charter.length]?.[0]||'星穗之城';
function goals(s,i){
  const pens=n=>R.ids.filter(k=>R.level(s,k)>=n).length;
  const houses=R.castle(s).filter(Boolean).length;
  const done=M.total(s);
  switch(i){
    case 0:return [['收菜',s.harvests,1,'travel','yard']];
    case 1:return [['收过麦子',Wheat.cuts(s),1,'wheat'],['有动物住处',pens(1),1,'ranch'],['送出订单',done,1,'orderBoard']];
    case 2:return [['风车磨坊',Number(M.built(s,'windmill')),1,'castle'],['开放梯田',s.terrace.open,2,'terrace'],['送出订单',done,6,'orderBoard']];
    case 3:return [['二级圈舍',pens(2),3,'ranch'],['城堡建筑',houses,3,'castle'],['送出订单',done,16,'orderBoard']];
    case 4:return [['城堡建筑',houses,6,'castle'],['开荒麦垄',Wheat.open(s),6,'wheat'],['送出订单',done,32,'orderBoard']];
    case 5:return [['三级圈舍',pens(3),6,'ranch'],['开遍工坊街',M.buildings.filter(k=>M.built(s,k)).length,M.buildings.length,'workshop'],
      ['梯田收过的品种',T.kinds(s),6,'terrace'],['不同的订单',Object.values(s.workshop.delivered).filter(Boolean).length,12,'orderBoard'],['送出订单',done,64,'orderBoard']];
    default:return [];
  }
}
const qualified=(s,i)=>goals(s,i).every(([,v,n])=>v>=n);
function validate(raw,s){
  if(!Array.isArray(raw)||raw.length>stages.length||!raw.every((d,i)=>Number.isSafeInteger(d)&&
    d>=(i?raw[i-1]:1)&&d<=s.day&&qualified(s,i)))throw Error('开拓册上的纪念日不完整。');
  return raw.slice();
}
const ready=(s,i)=>i===s.charter.length&&!!stages[i]&&qualified(s,i)&&M.afford(s,stages[i][3]);
function deliver(s,i){
  if(!Number.isInteger(i)||!ready(s,i)||!M.pay(s,stages[i][3]))return false;
  s.charter.push(s.day);F.note(s,'开拓册 · '+stages[i][0]+'。'+stages[i][4]);
  return true;
}
function create(ui,state,all){
  const {show,item,controls,btn,travel,sync,view,flash}=ui;
  const link=(act,id)=>btn(act,'去看看','sub',id);
  function charter(page){
    const s=state(),done=s.charter.length;
    const i=page!==''&&Number.isInteger(+page)&&stages[+page]?+page:Math.min(done,stages.length-1);
    const [label,k,body,cost,text]=stages[i],past=done>i;
    const steps=stages.map((v,j)=>btn('charter',j<done?'✓ '+(j+1):j+1,'soft'+(j===i?' active':''),j)).join('');
    const meter=([key,v,n,act,id])=>'<div class="charter-line"><span>'+key+'</span><progress value="'+v+'" max="'+n+'"></progress><b>'+v+' / '+n+'</b>'+(v>=n?'✓':link(act,id))+'</div>';
    const supplies=Object.entries(cost).map(([id,n])=>{
      const v=M.amount(s,id),name=M.labels[id]||T.crops[id]?.name;
      const act=T.ids.includes(id)?'terrace':id==='wheat'?'wheat':M.products.includes(id)||id==='flour'?'workshop':
        R.resources.includes(id)?'ranchStock':'travel';
      return meter([item(id)+name,v,n,act,id==='wood'?'wood':'yard']);
    }).join('');
    const next=btn('charter','翻到下一页','primary',i+1);
    show('charter','星穗开拓册 · '+done+' / 6',
      '<div class="trip-role chapters">'+steps+'</div><div class="strip">'+item(k)+'<div><b>'+label+'</b><small>'+
      (past?'第 '+s.charter[i]+' 天 · 已完成':body)+'</small></div></div>'+
      (past?'<div class="note"><p>'+text+'</p></div>':'<h3>准备好这些事</h3>'+goals(s,i).map(meter).join('')+
      '<h3>要带去牧场的东西</h3>'+supplies+'<p>只在确认交付时收下上面这些东西。厨房预留的食材会留在家里。</p>')+
      controls(btn('ways','生活路线','sub'),past?(i===5?btn('fireworks','看庆典烟花','primary'):next):
        i>done?btn('charter','先去做「'+title(s)+'」','primary',done):btn('bringCharter',ready(s,i)?'带去牧场交付':'还差一点','primary',i,!ready(s,i)))+
      (!past&&i<5?controls(btn('charter','看看后面的目标','sub',i+1)):''),
      'wide-page');
  }
  function bringCharter(id){
    const s=state(),i=+id;
    if(!ready(s,i))return charter();
    if(s.place!=='ranch')return travel('ranch',()=>bringCharter(id));
    const v=stages[i],items=Object.entries(v[3]).map(([k,n])=>(M.labels[k]||T.crops[k]?.name)+' × '+n).join('、');
    show('bringCharter',v[0],'<p>这一次送出'+items+'。物品会用在镇上的工程里。</p>'+
      controls(btn('charter','再等等'),btn('giveCharter','确认交付','primary',i)));
  }
  function fireworks(){
    const s=state();if(s.charter.length<6)return;
    if(s.place!=='ranch')return travel('ranch',fireworks);
    if(Countryside.street)Countryside.toggle();
    Scene.stop();[s.x,s.y]=[800,635];Scene.fit();
    if(s.minute>=300&&s.minute<1220){flash('烟花在 20:20 后升空，离那时还有'+F.realTime(1220-s.minute)+'。',3600);return}
    sync();view();Countryside.celebrate();Nature.play('bell');flash('站在城门下，抬头看。',1850);
  }
  return {charter,bringCharter,fireworks,giveCharter(id){
    const s=state(),i=+id;if(deliver(s,i)){Nature.play('bell');sync()}
    charter(i);
  }};
}
window.Charter={create,stages,title,goals,ready,deliver,validate};
})();

;
// 每个谷中日换一组鱼市和甜点委托。两种鱼单各有自己的收件人，珍稀鱼只登记观察，不收走鱼。
(() => {
  'use strict';
  const F=window.Farm,W=window.Workshop;
  const regular=['carp','perch','minnow','tench','common','chub','trout','crayfish'];
  const special=['pike','catfish','salmon','eel','sunfish','moonfish','koi','sturgeon'];
  const cakes=['shortcake','honeycake','spicecake','mousse','royalcake'];
  const stories=[
    ['窗前的生日会','今天小女儿七岁。她在窗台边摆了七只小勺，谁来都能分一口。'],
    ['借住一晚的养蜂人','帽檐上跟了一只小蜜蜂。帮我把这块带蜂蜜的蛋糕送到客栈吧。'],
    ['给看守麦仓的人','收麦时那股肉桂香，他隔着田埂也闻得见。给他留块带南瓜的。'],
    ['紫色的野餐布','我们约在葡萄架下，铺一张紫色格子布。你也来吃一块吧。'],
    ['麦穗上的小皇冠','记得第一年那张歪歪扭扭的小桌子吗？今晚想把最漂亮的蛋糕摆在上面。']
  ];
  const frost=['桥下的小摊','晚归的船员','湖边的画师','老乔的鱼讯'];
  const create=()=>({last:[0,0,0,0],counts:[0,0,0,0]});
  function validate(raw,s){
    const a=create();
    if(!raw||!Array.isArray(raw.counts)||raw.counts.length!==4||!Array.isArray(raw.last)||raw.last.length!==4)
      throw Error('今日委托的回执不完整。');
    for(let i=0;i<4;i++){
      const n=raw.counts[i],d=raw.last[i];
      if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||n<0||n>d||d>s.day||!!n!==!!d)throw Error('委托日期有误。');
      a.last[i]=d;a.counts[i]=n;
    }
    return a;
  }
  const total=s=>s.requests.counts.reduce((a,b)=>a+b,0);
  const cakeReward=[{wood:6,brick:3},{stone:5,wood:4},{brick:8,flour:3},{beam:6,wool:3},{beam:10,stone:16,brick:14}];
  const observations=['moonfish','koi','sturgeon'];
  function specialFish(s){
    const id=special[(s.day-1)%8];
    // 按自然预报选鱼，手动换天气不换单。
    return id==='moonfish'&&F.forecast(s.day)==='rain'?'sturgeon':id;
  }
  function remember(s,f){
    // 包括旧档在内，只有当天的观察鱼翻出最近 16 条时才补记，午夜随当日发现一起清空。
    if(f.day===s.day&&observations.includes(f.id)&&f.id===specialFish(s))F.addOnce(s.finds,'watch-'+f.id);
  }
  function order(s,i){
    if(!Number.isInteger(i)||i<0||i>3)return;
    const d=s.day-1;
    if(i>=2){
      const j=i===2?d%2:2+d%3;
      return {i,id:cakes[j],who:'vera',title:stories[j][0],note:stories[j][1],gift:cakeReward[j]};
    }
    const id=i?specialFish(s):regular[d%8],watch=observations.includes(id);
    const title=watch?'老乔的观察簿':frost[d%frost.length];
    return {i,id,watch,title,who:i?'angler':'neighbor',
      note:(watch?'今天钓到就行，放流也算，不用交鱼。':'收一尾'+W.labels[id]+'。')+Angling.species[id][6],
      gift:i?watch?{beam:5,wool:3}:{stone:4,brick:3}:{wood:2,flour:1}};
  }
  const seen=(s,id)=>s.finds.includes('watch-'+id)||s.fishingBook.some(f=>f.id===id&&f.day===s.day);
  const available=(s,q)=>q.watch?seen(s,q.id):W.amount(s,q.id)>0;
  function deliver(s,i,id,date){
    const q=order(s,i);
    if(!q||q.id!==id||s.day!==date||s.requests.last[i]===s.day||!available(s,q))return false;
    const target=k=>Ranch.resources.includes(k)?s.ranch.stock:s.bag;
    for(const [k,n] of Object.entries(q.gift))if(target(k)[k]+n>100000000)return false;
    if(!q.watch&&!W.spend(s,{[q.id]:1}))return false;
    s.requests.last[i]=s.day;s.requests.counts[i]++;
    for(const [k,n] of Object.entries(q.gift))target(k)[k]+=n;
    s.bonds[q.who]=Math.min(100000000,s.bonds[q.who]+1);
    F.note(s,q.title+' · '+(q.watch?'把'+W.labels[id]+'的样子画给老乔看。':'把'+W.labels[id]+'送到了。'));
    if(i>=2)F.addOnce(s.album,'cake-'+q.id);
    return q;
  }
  function book(ui,state){
    const {show,btn,controls,item,flash,sync,html}=ui;
    const fmt=pack=>Object.entries(pack).map(([k,n])=>W.labels[k]+' × '+n).join('、');
    const hint=(s,q)=>q.id==='moonfish'&&s.weather==='rain'&&!seen(s,q.id)?
      q.note+'点左上角的天气，在「今天想换个天气」里选「放晴」。':q.note;
    function daily(){
      const s=state();
      const ticket=i=>{
        const q=order(s,i),ok=available(s,q),done=s.requests.last[i]===s.day;
        const body='<div class="shop-line">'+item(q.id)+'<span><b>'+q.title+'</b><small>'+html(F.friend(s,q.who))+' · '+W.labels[q.id]+'</small></span>'+
          btn('orderPreview',done?'已送达':q.watch?'看鱼讯':'看委托',ok?'primary':'soft',i,done)+'</div>';
        return '<div class="shop-request'+(done?' sent':'')+'">'+body+'<small>'+hint(s,q)+'</small><small>回礼　'+fmt(q.gift)+'</small></div>';
      };
      show('daily','第 '+s.day+' 天 · 今日委托','<p>已送达 '+total(s)+' 单。午夜换一组，喜欢哪一张就做哪一张。回礼是物品，不占卖货加成。</p>'+
        '<h3>水边的捎话</h3>'+ticket(0)+ticket(1)+'<h3>蛋糕坊的预订</h3>'+ticket(2)+ticket(3)+
        '<h3>薇拉的青壳蛋篮</h3><div class="strip">'+item('eggTray')+'<div>鸭蛋 '+F.available(s,'duckEgg')+' / 3 枚<small>送三枚鸭蛋，换两份面粉和两瓶鲜奶，每天一次。</small></div></div>'+
        controls(btn('pen','去鸭舍','soft','duck'),btn('duckOrder',s.ledger.pages[0].duckOrder?'今天已送':'送出三枚','primary','',s.ledger.pages[0].duckOrder||F.available(s,'duckEgg')<3))+
        controls(btn('spots','去钓鱼'),btn('shopfront','去蛋糕坊','primary','patisserie'),btn('orderBoard','常年订单','sub')),'wide-page workshop-page');
    }
    function orderPreview(num){
      const s=state(),q=order(s,+num);
      if(!q||s.requests.last[q.i]===s.day)return daily();
      const have=available(s,q),name=W.labels[q.id];
      const need=q.watch?(have?'今天已经见过它了。':'今天还没见过它。'):'需要 '+name+' × 1，手上有 '+W.amount(s,q.id)+' 份。';
      show('orderPreview',q.title,'<div class="strip">'+item(q.id)+'<div><b>'+name+'</b><small>'+hint(s,q)+'</small></div></div>'+
        '<p>'+need+'<br>收下 '+fmt(q.gift)+'。'+(q.watch?'只分享见闻，不用交鱼。':'保管区的物品和预留的食材都不动。')+'</p>'+
        controls(btn('daily','回去看看'),q.i<2?btn('spots','去水边'):btn('shopfront','去做蛋糕','soft','patisserie'),
          btn('deliverDaily',q.watch?'分享观察':'送一份','primary',[s.day,q.i,q.id].join('-'),!have)));
    }
    return {daily,orderPreview,duckOrder(){if(Ledger.order(state())){sync();daily();flash('收到了两份面粉和两瓶鲜奶。')}},deliverDaily(code){
      const [day,i,id]=code.split('-'),q=deliver(state(),+i,id,+day);
      if(q){sync();Nature.play('harvest')}
      daily();flash(q?'回礼收好了，'+fmt(q.gift)+'。':'委托或库存变了，东西还在。',2900);
    }};
  }
  window.Requests={cakes,create,validate,total,order,remember,available,deliver,book};
})();

;
// 六一寻宝。只用现成山谷插画和图集。出发时记下图纸编号，途中读档不会换题。
(() => {
  'use strict';
  const F=window.Farm;
  const places=[
    ['yard','小院','门廊旁边种着菜，母鸡顺着一块窄木板回窝。',[
      ['小小守门员','kennel','金毛把一只旧鞋放在门口当枕头。谁一推门，它就先醒了。'],
      ['第七颗番茄','tomato','碗里明明只摘了六颗。篱笆外伸进来一只手，又偷偷放了一颗。'],
      ['咯咯声','chick','一只小鸡把跟在身后的影子当成了妹妹，走三步便停下来等一等。']]],
    ['brook','白桦溪桥','脚下的木板通往钟楼小镇。过桥前，左手边有个钓台。',[
      ['水面的句号','float','漂没动，蜻蜓倒是落在了漂尖上。一句没说完的话，终于有了句号。'],
      ['一只旧靴','boot','老乔把钓回来的旧靴装上泥，种了一棵特别神气的葱。'],
      ['鱼背上的光','carp','有人把手里的鱼放了回去。它甩甩尾巴，带走了一小片夕阳。']]],
    ['meadow','屋后草甸','绕到屋后，苹果落在草地上，远处有低低的牛铃。',[
      ['红围巾','calf','一头小牛从晾衣绳下穿过，出来时，脖子上多了一条红围巾。'],
      ['一口苹果','apple','最圆的苹果上有小小的牙印。树下的松鼠把脸埋在了尾巴里。'],
      ['云朵的边角','wool','篱笆上挂着一小撮羊毛。傍晚路过的时候，已经被鸟儿衔走了。']]],
    ['wood','松影林','树影遮着一口清潭，长椅旁常能捡到牛肝菌。',[
      ['松风邮票','mushroom','一枚小蘑菇从落叶里探出头，伞沿上还粘着一小片松针。'],
      ['绿薄荷','mint','有人把一片薄荷夹进书里。后来每次翻到这一页，都是清凉的夏天。'],
      ['长椅的另一头','bench','金毛费了好大劲爬上长椅，等你坐好，才把头搁到你膝盖上。']]],
    ['lake','星镜湖','旧船屋前挂着小旗，从码头能望见水面上的星星。',[
      ['一张旧船票','boat','潮气把船票的四角都卷起来了，背面铅笔写的日期却很清楚。'],
      ['最小的乘客','cygnet','小天鹅追着船桨的涟漪游，一路跟到了浅滩才肯掉头。'],
      ['星星落脚处','scope','你指给金毛看天上的星星，它却只顾追水里那些会跑的。']]],
    ['village','钟楼小镇','站在报时的钟楼下，左手能买种子，右手能找木匠。',[
      ['赶集日','hamper','薇拉先把最圆的蛋装进篮里，又往每个空隙塞了一颗草莓。'],
      ['磨过的斧柄','axe','斧柄上有几道浅浅的刻痕。奥托说，那是他小时候学着刻自己的名字。'],
      ['面包香','bun','顺着香味拐过两个街角。果然，第一屉面包恰好出炉。']]],
    ['garden','山坡花园','一扇旧门，一道石墙，山坡上有个给苹果树留的位置。',[
      ['耳朵露出来了','hare','野兔躲在一朵花后面，一双耳朵却把自己出卖了。'],
      ['第一阵花雨','blossom','风停下以后，小路上多了一串粉白的脚印。'],
      ['隔着石墙','deer','石墙那边的小鹿抬头看你。你也不动，直到它先眨了一次眼。']]],
    ['wheat','金穗麦坡','两列麦垄，中间一条窄路，远远看得见转动的风叶。',[
      ['麦穗书签','wheat','把一支穗子夹进书里，翻到哪一页，秋天就停在哪一页。'],
      ['风车慢了一拍','windmill','傍晚风小了。最后一点面粉落进袋子，磨坊也该关门了。'],
      ['草垛旁的午觉','hay','小狗醒来后打了两个滚。背上沾的草屑，比睡前还多。']]]
  ];
  const props={
    well:'水井',kennel:'狗窝',roseGate:'花门',lantern:'路灯',hive:'蜂箱',bench:'长椅',wheelbarrow:'花车',
    house:'小屋',boat:'木船',handcart:'推车',windmill:'风车',fountain:'喷泉',coop:'鸡舍',axe:'斧头',
    honey:'蜂蜜',apple:'苹果',daisies:'雏菊',mint:'薄荷',wheat:'麦穗',shell:'贝壳',mushroom:'蘑菇',
    carrot:'胡萝卜',pumpkin:'南瓜',grape:'葡萄',sunflower:'向日葵',strawberry:'草莓',tomato:'番茄',
    basket:'菜篮',seedBag:'种子袋',mail:'信封',alarm:'闹钟',camera:'相机',rod:'鱼竿',boot:'旧靴'
  };
  const icons=Object.keys(props);
  const gifts=['apple','egg','berry','mint','carrot','mushroom','milk'];
  const create=()=>({rounds:0,hard:0,book:Array(places.length*3).fill(0),active:null,last:-1,giftDay:0});
  const count=s=>s.trail?.rounds||0;
  const got=s=>s.trail.book.filter(Boolean).length;
  const headline=s=>s.trail?.active?'还有一只宝盒没拆开':'找到 '+count(s)+' 次 · '+got(s)+' / 24 枚贴纸';
  const area=n=>Math.floor(n/3);
  const sticker=n=>places[area(n)][3][n%3];
  const valid=(n,cap)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
  const reward=s=>gifts[Math.floor(F.chance(s.day,877)*gifts.length)];
  const nowGift=s=>s.trail.giftDay!==s.day&&s.bag[reward(s)]<100000000;
  function validate(raw,s){
    const a=create(),check=ok=>{if(!ok)throw Error('寻宝图的记录不完整。')};
    check(raw&&valid(raw.rounds,100000000)&&valid(raw.hard,raw.rounds)&&valid(raw.giftDay,s.day));
    check(Array.isArray(raw.book)&&raw.book.length===a.book.length&&raw.book.every(d=>valid(d,s.day))&&
      raw.book.filter(Boolean).length===Math.min(raw.rounds,a.book.length));
    check(raw.rounds?valid(raw.last,a.book.length-1)&&raw.book[raw.last]:raw.last===-1&&!raw.giftDay);
    if(raw.active!==null){
      const q=raw.active;
      check(q&&valid(q.seed,2147483647)&&valid(q.prize,a.book.length-1)&&valid(q.step,7)&&valid(q.season,3)&&
        ['easy','logic'].includes(q.mode)&&typeof q.hint==='boolean'&&(!raw.book[q.prize]||raw.rounds>=a.book.length));
      const {seed,prize,mode,season,step,hint}=q;a.active={seed,prize,mode,season,step,hint};
    }
    return Object.assign(a,{rounds:raw.rounds,hard:raw.hard,last:raw.last,giftDay:raw.giftDay,book:raw.book.slice()});
  }
  function random(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  function shuffled(items,r){
    const out=items.slice();
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(r()*(i+1));[out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function start(s,mode,rng=Math.random){
    const a=s.trail,seed=Math.floor(rng()*2147483648);
    if(a.active||a.rounds>=100000000||!['easy','logic'].includes(mode)||!valid(seed,2147483647))return false;
    const open=a.book.map((d,i)=>!d||a.rounds>=a.book.length?i:-1).filter(i=>i>=0);
    const away=open.filter(i=>area(i)!==area(a.last));
    const prize=shuffled(away.length?away:open,random(seed))[0];
    a.active={seed,prize,mode,season:F.season(s.day),step:0,hint:false};return true;
  }

  // 在九宫格上出题。两条线索单看都至少能指向两处，叠起来只能有一个答案。
  const row=i=>Math.floor(i/3),col=i=>i%3;
  const cells=[0,1,2,3,4,5,6,7,8];
  const conditions=[
    ['和@在同一排',(x,a)=>row(x)===row(a)],
    ['和@在同一列',(x,a)=>col(x)===col(a)],
    ['比@靠左',(x,a)=>col(x)<col(a)],
    ['比@靠右',(x,a)=>col(x)>col(a)],
    ['在@上方的行里',(x,a)=>row(x)<row(a)],
    ['在@下方的行里',(x,a)=>row(x)>row(a)],
    ['紧挨@，只算上下左右',(x,a)=>Math.abs(row(x)-row(a))+Math.abs(col(x)-col(a))===1],
    ['和@斜着相邻',(x,a)=>Math.abs(row(x)-row(a))===1&&Math.abs(col(x)-col(a))===1],
    ['与@之间隔着一排',(x,a)=>Math.abs(row(x)-row(a))===2],
    ['与@之间隔着一列',(x,a)=>Math.abs(col(x)-col(a))===2]
  ];
  const test=(i,[a,k])=>conditions[k][1](i,a);
  const candidates=pair=>cells.filter(i=>pair.every(([a])=>a!==i)&&pair.every(q=>test(i,q)));
  const pairs=[];
  function possible(i){
    if(pairs[i])return pairs[i];
    const clues=[];
    cells.forEach(a=>{
      if(i===a)return;
      conditions.forEach(([,match],k)=>{if(match(i,a))clues.push([a,k])});
    });
    const both=[];
    for(const a of clues)for(const b of clues){
      if(a[0]>=b[0]||a[1]===b[1])continue;
      const available=cells.filter(n=>n!==a[0]&&n!==b[0]);
      if(available.filter(n=>test(n,a)).length<2||available.filter(n=>test(n,b)).length<2)continue;
      if(candidates([a,b]).length===1)both.push([a,b]);
    }
    pairs[i]=both;return both;
  }
  function puzzle(s){
    const a=s.trail.active;if(!a)return null;
    const r=random(a.seed^0xf1c9),where=area(a.prize);
    const scenes=shuffled([where,...shuffled(places.map((_,i)=>i).filter(i=>i!==where),r).slice(0,2)],r);
    const board=shuffled(icons,r).slice(0,9),find=shuffled(cells,r).slice(0,3);
    const hints=find.map(i=>{
      const all=possible(i);
      return all[Math.floor(r()*all.length)];
    });
    const order=shuffled(find,r),pattern=Math.floor(r()*3);
    const [x,y,z]=order.map(i=>props[board[i]]);
    const sentence=[
      x+'和'+z+'分别在两头，'+x+'要排在'+z+'之前。',
      y+'紧跟在'+x+'后面，'+z+'不排第一。',
      z+'排在'+y+'后面，'+x+'排在'+y+'前面。'
    ][pattern];
    return {where,scenes,board,find,hints,order,sentence,pattern,answer:[where,...find,...order][a.step]};
  }
  function choose(s,step,i){
    const a=s.trail.active;
    if(!a||a.step!==step||a.step>=7||!valid(i,8)||puzzle(s).answer!==i)return false;
    a.step++;a.hint=false;return true;
  }
  function help(s){
    const a=s.trail.active;
    if(!a||a.step>=7)return false;
    a.hint=true;return true;
  }
  function finish(s){
    const t=s.trail,a=t.active;
    if(!a||a.step!==7||t.rounds>=100000000)return false;
    const prize=a.prize,first=!t.book[prize],gift=nowGift(s)?reward(s):'';
    if(gift){s.bag[gift]++;t.giftDay=s.day}
    if(first){
      t.book[prize]=s.day;
      F.note(s,'和'+s.dog+'在'+places[area(prize)][1]+'找到「'+sticker(prize)[0]+'」贴纸。');
    }
    t.rounds++;if(a.mode==='logic')t.hard++;
    t.last=prize;t.active=null;
    return {prize,first,gift};
  }
  const suffix=['','-autumn','-winter','-spring'];
  const bg=(i,season)=>'style="--sniff:url(assets/'+places[i][0]+suffix[season]+'.webp)"';
  const small=t=>'<small>'+t+'</small>';
  const p=t=>'<p>'+t+'</p>';
  function book(ui,state){
    const {show,controls,item,btn,sync,html,flash}=ui;
    const page=(id,label,body,extra='')=>show(id,label,body,'wide-page sniff-page '+extra);
    const home=()=>btn('trail','回寻宝图','sub');
    const album=()=>btn('trailAlbum',item('journal')+'贴纸册');
    const caption=s=>nowGift(s)?'今天第一只宝盒还带一份食材。':'今天的食材已收好，还能继续找贴纸。';
    const stickerArt=n=>'<div class="sniff-sticker tone-'+(n%4)+'">'+item(sticker(n)[1])+'</div>';
    const prize=(n,day)=>'<div class="sniff-prize">'+stickerArt(n)+'<div><b>'+sticker(n)[0]+'</b>'+
      small(places[area(n)][1]+' · 第 '+day+' 天找到')+p(sticker(n)[2])+'</div></div>';
    function trail(){
      const s=state(),t=s.trail;
      if(t.active)return turn();
      page('trail',s.dog+'寻宝','<div class="sniff-head" '+bg(t.last<0?0:area(t.last),F.season(s.day))+'>'+item('dog')+
        '<div><b>跟着鼻尖去探险</b>'+small('找到 '+t.rounds+' 次 · '+got(s)+' / 24 枚贴纸')+'</div></div>'+
        '<div class="sniff-mode">'+
        btn('trailStart',item('compass')+'<span><b>轻松找一找</b>'+small('照图找出三个物件，再按图开盒。')+'</span>','sniff-card','easy')+
        btn('trailStart',item('tackle')+'<span><b>推理小侦探</b>'+small('读两条位置线索，推断藏点和开锁顺序。')+'</span>','sniff-card','logic')+'</div>'+
        p('走错了可以再试。随时能问'+html(s.dog)+'，中途关掉也会记住找到哪儿。')+
        small(caption(s))+controls(album(),btn('journal','山谷手记','sub')));
    }
    function trailStart(mode){
      if(start(state(),mode)){sync();Nature.play('pet')}
      trail();
    }
    function turn(){
      const s=state(),a=s.trail.active,q=puzzle(s);
      if(!a)return trail();
      const n=a.step,easy=a.mode==='easy',action=(i,label,cls,off=false)=>
        btn('trailTap',label,cls+(a.hint&&i===q.answer?' pointed':''),n+':'+i,off);
      const foot=controls(n===7?'':btn('trailHelp',item('dog')+'给点提示','soft','',a.hint),
        btn('close','下回接着找','sub'),n===7?'':btn('trailCancel','换一轮','sub'));
      const cue=(t,pic='dog')=>'<div class="sniff-clue">'+item(pic)+'<span>'+t+'</span></div>';
      if(!n){
        const map=q.scenes.map(i=>action(i,'<span '+bg(i,a.season)+'></span><b>'+places[i][1]+'</b>','sniff-map')).join('');
        page('trailMap','一 · 辨认地点',cue(places[q.where][2])+'<div class="sniff-sites">'+map+'</div>'+
          p(a.hint?html(s.dog)+'把爪子按在了'+places[q.where][1]+'上。':'哪一幅画里藏着这条线索？')+foot);return;
      }
      if(n<=3){
        const id=q.board[q.answer],pair=q.hints[n-1];
        const words=pair.map(([v,k])=>conditions[k][0].replace('@',props[q.board[v]])).join('，');
        const lead=easy?cue('找一找「'+props[id]+'」，碰一碰它。',id):
          '<div class="sniff-clue">'+pair.map(([i])=>item(q.board[i])).join('')+'<span>'+words+'。'+small('提到的两件物品只作参照。')+'</span></div>';
        const areaName=places[q.where][1];
        const board=q.board.map((key,i)=>{
          const picked=q.find.slice(0,n-1).includes(i);
          return action(i,item(key)+'<small>'+(picked?'✓ ':'')+props[key]+'</small>','sniff-object pos-'+(key.length%3)+(picked?' picked':''),picked);
        }).join('');
        const next=a.hint?cue('看看第 '+(row(q.answer)+1)+' 排、第 '+(col(q.answer)+1)+' 列的'+props[id]+'。',id):'';
        page('trailFind','二 · '+areaName+'　'+n+' / 3','<div class="sniff-layout"><div class="sniff-left">'+
          lead+next+'</div><div class="sniff-board" '+bg(q.where,a.season)+'>'+board+'</div>'+foot+'</div>','sniff-find');return;
      }
      if(n<7){
        const lead=easy?q.order.map(i=>props[q.board[i]]).join(' → '):q.sentence;
        const steps=q.order.map((i,k)=>'<span>'+(k<n-4?item(q.board[i]):k+1)+'</span>').join('');
        const buttons=q.find.map(i=>action(i,item(q.board[i])+props[q.board[i]],'sniff-piece',q.order.slice(0,n-4).includes(i))).join('');
        page('trailLock','三 · 宝盒上的暗号',cue(lead,'storeBox')+
          '<div class="sniff-slots">'+steps+'</div><div class="sniff-sites">'+buttons+'</div>'+
          p(a.hint?'下一件是'+props[q.board[q.answer]]+'。':'从左到右，依次按下三个图案。')+foot);return;
      }
      page('trailChest','找到了！','<div class="sniff-head" '+bg(q.where,a.season)+'>'+item('storeBox')+
        '<div><b>一只小木盒</b>'+small('盖子上还有'+html(s.dog)+'的爪印。')+'</div></div>'+
        p('三声轻响。锁扣松开了。')+controls(btn('trailOpen','打开宝盒','primary')));
    }
    function trailTap(key){
      const [step,i]=key.split(':').map(Number),s=state();
      if(choose(s,step,i)){sync();Nature.play('nibble');turn()}
      else if(s.trail.active?.step===step)flash('再看看线索，'+s.dog+'还在等你。',1300);
    }
    function trailHelp(){
      if(help(state())){sync();Nature.play('pet');turn()}
    }
    function trailCancel(mode){
      const s=state();
      if(mode==='yes'){
        if(s.trail.active?.step===7)return turn();
        s.trail.active=null;sync();trail();return;
      }
      page('trailCancel','换张寻宝图？',p('这轮找到的线索会放回去。已经收好的贴纸和故事都还在。')+
        controls(btn('trail','继续这一轮','primary'),btn('trailCancel','换一轮','soft','yes')));
    }
    function trailOpen(){
      const s=state(),o=finish(s);if(!o)return;
      sync();Nature.play('bell');
      page('trailPrize',o.first?'新贴纸 · '+got(s)+' / 24':'熟悉的老朋友',prize(o.prize,s.trail.book[o.prize])+
        (o.gift?'<div class="sniff-clue">'+item(o.gift)+'今天第一只宝盒，多带回一份'+F.data[o.gift].name+'。</div>':p('今天的探险还可以继续。'))+
        controls(btn('trail','再找一轮','primary'),album(),btn('close','回山谷','sub')));
    }
    function trailAlbum(k){
      const s=state(),t=s.trail,i=k!==''&&valid(+k,7)?+k:Math.max(0,area(t.last));
      const tabs=places.map(([place,label],j)=>btn('trailAlbum',label,j===i?'primary':'soft',j)).join('');
      const sheets=places[i][3].map((q,j)=>{
        const id=i*3+j,d=t.book[id];
        return d?prize(id,d):'<div class="sniff-prize empty">'+item('storeBox')+small('空着一页，留给下一次发现。')+'</div>';
      }).join('');
      page('trailAlbum',s.dog+'寻宝 · '+got(s)+' / 24','<div class="sniff-tabs">'+tabs+'</div>'+sheets+
        small('共 '+t.rounds+' 轮，其中推理寻宝 '+t.hard+' 轮。')+controls(home(),btn('close','合上册子','sub')));
    }
    return {trail,trailStart,trailTap,trailHelp,trailCancel,trailOpen,trailAlbum};
  }
  window.Trail={create,validate,count,got,headline,places,props,puzzle,candidates,start,choose,help,finish,book};
})();

;
// 四年的节气手帐。每季四件小事任选三件，开放后永久留在册里。只存纪念章的领取日。
(() => {
  'use strict';
  const F=window.Farm,years=4,begin=[1,8,16,23],seasons=['夏','秋','冬','春'];
  const create=()=>({marks:Array(16).fill(0)});
  const count=s=>s.yearbook?.marks.filter(Boolean).length||0;
  const books=[];
  const chapter=(name,stamp,pic,view,story,goals,days)=>books.push({name,stamp,pic,view,story,goals,days});
  // 统计只取不会因为交易、搬家或物品消耗而减少的记录。
  const seen=a=>a.filter(Boolean).length;
  const sums=a=>Object.values(a).reduce((n,v)=>n+v,0);
  const stats={
    harvest:['收菜',s=>s.harvests,'travel','yard'],
    dog:['陪金毛玩',s=>s.pet,'dog'],
    pick:['沿途采集',s=>s.picked,'travel','wood'],
    places:['走过的地方',s=>s.visited.length,'map'],
    land:['开出的菜畦',s=>s.yardPlots+s.cleared,'manor'],
    wheat:['开垦麦垄',s=>Wheat.open(s),'wheat'],
    terrace:['梯田收获',s=>Terrace.harvests(s),'terrace'],
    sales:['卖货收入',s=>s.sold,'haul'],
    meals:['在家吃饭',s=>s.meals,'cook'],
    dishes:['做过的菜',s=>s.recipes.length,'cook'],
    pals:['认识的邻居',s=>seen(Object.values(s.bonds)),'friends'],
    letters:['读过的来信',s=>s.lettersRead.length,'mail'],
    plant:['种下苹果树',s=>+!!s.garden.planted,'garden'],
    ribbon:['在树上系布带',s=>+!!s.garden.ribbon,'garden'],
    rest:['停下来歇脚的日子',s=>s.garden.quiet,'travel','wood'],
    keeps:['和金毛的四季画片',s=>seen(s.keepsakes),'seasons'],
    lake:['修好的船屋物件',s=>s.lake.work.length,'lake'],
    catch:['钓过的鱼',s=>s.fishCount,'spots'],
    stars:['连好的星图',s=>Stargaze.count(s),'stargaze'],
    pens:['建好的圈舍',s=>Ranch.ids.filter(k=>Ranch.level(s,k)).length,'ranch'],
    animals:['接回牧场的幼崽',s=>s.ranch.serial,'ranch'],
    haul:['运具等级',s=>Haul.level(s),'haulGear'],
    store:['仓库等级',s=>Warehouse.level(s),'warehousePlan'],
    shops:['工坊街的建筑',s=>Workshop.buildings.filter(k=>Workshop.built(s,k)).length,'workshop'],
    orders:['送出的订单',s=>Workshop.total(s),'orderBoard'],
    orderTypes:['送过的订单种类',s=>seen(Object.values(s.workshop.delivered)),'orderBoard'],
    repairs:['修缮过的地方',s=>Tiers.ids.filter(k=>Tiers.level(s,k)>1).length,'tiers'],
    flowers:['看过第一树花',s=>+!!s.garden.first,'garden'],
    wild:['野兔和小鹿写生',s=>seen(s.garden.hare)+seen(s.garden.deer),'visitWild'],
    wishes:['拆过的心愿信',s=>sums(s.garden.pages),'wishes'],
    fish:['鱼册里的种类',s=>seen(Object.values(s.fishBest)),'fishBook'],
    release:['放回水里的鱼',s=>s.released,'spots'],
    casts:['抛竿次数',s=>s.casts,'spots'],
    trips:['商队平安抵达',s=>Caravan.trips(s),'caravan'],
    cut:['收割麦子',s=>Wheat.cuts(s),'wheat'],
    castle:['建好的城堡建筑',s=>Ranch.castle(s).filter(Boolean).length,'castle'],
    home:['小院和草甸的家当',s=>s.buildings.length,'toMarket','build'],
    kinds:['收过的梯田品种',s=>Terrace.kinds(s),'terraceSeeds'],
    apple:['摘过花园里的苹果',s=>+!!s.garden.fruit,'garden'],
    nights:['四季船票',s=>seen(s.lake.nights),'lakeMail'],
    routes:['走过的商路',s=>Caravan.count(s),'caravan'],
    bigPens:['扩建过的圈舍',s=>Ranch.ids.filter(k=>Ranch.level(s,k)>=2).length,'ranch'],
    max:['修到最高级的建筑',s=>Tiers.ids.filter(k=>Tiers.level(s,k)===4).length,'tiers'],
    year:['读到旧日的信',s=>+!!s.garden.opened,'garden']
  };
  chapter('第一篮夏天','番茄印','tomato','yard',
    '第一只番茄落进竹篓，咚的一声。金毛跟着探头看了半天。你给它闻了闻，它打了个喷嚏，跑去菜畦旁等第二只。',
    {harvest:1,dog:1,pick:2,places:3},[
      ['出门摘下最红的那只番茄。','travel','yard'],
      ['把球扔远一点，看金毛从哪边绕回来。','dog'],
      ['到松影林捡两样晚饭能用的东西。','travel','wood'],
      ['今天先留一枚蛋，再看镇上的行情。','bag'],
      ['去鸡舍听听，母鸡给你留了几枚蛋。','seeCoop'],
      ['沿着溪桥走到尽头，认认对岸的钟楼。','travel','brook'],
      ['翻一页地图，挑一处还没去过的地方。','map']
    ]);
  chapter('麦芒小集','麦束印','wheat','wheat-autumn',
    '赶集的人在帽檐上别了一支麦穗。等到收摊，大家的帽子上只剩光秃秃的秆。麻雀们可过了个好节。',
    {land:4,wheat:1,terrace:1,sales:20},[
      ['给菜园再添一畦地，留给下回买的种子。','clear','yard'],
      ['上金穗麦坡，把晨光垄的野草拔干净。','furrow','0'],
      ['沿着梯田石墙，给向日葵挑块朝阳地。','field','0'],
      ['去麦仓看看，有多少麦粒能带去磨面。','wheatStore'],
      ['把货单改成手写，试试只带最好的那一篮。','haul'],
      ['秋天的第一锅热汤，试着放点林间的菌子。','cook'],
      ['看看哪一排麦子到了可以扶穗的时候。','wheat'],
      ['去山顶小摊，给收成找个好价钱。','terrace']
    ]);
  chapter('窗里的橘灯','炉火印','pan','cottage-winter',
    '有人在窗上呵了一口气，画了一只耳朵很大的狗。屋里的金毛正靠着炉子睡觉，两只耳朵都摊在地上。',
    {meals:2,dishes:2,pals:2,letters:1},[
      ['趁牛奶还热，拌进一小匙蜂蜜。','cook'],
      ['有封信压在窗台下，拆开看看。','mail'],
      ['和木匠聊聊，问问他最近在哪里忙。','friends'],
      ['给家里留两颗番茄，下回做炒蛋。','bag'],
      ['去面包摊打听，橘猫有没有找到家。','pasture'],
      ['看看邻居的口味，挑位熟人来吃饭。','friends'],
      ['冬夜里合上手记，看看窗外的光。','quietHome']
    ]);
  chapter('石墙边的约定','嫩芽印','sapling','garden-spring',
    '旧石墙的缝里长出了小草。你挪开一块松动的石头，发现去年藏起来的一颗橡子，也在悄悄往外钻。',
    {plant:1,ribbon:1,rest:2,keeps:1},[
      ['去松影林找那扇旧门，想一个花园名字。','garden'],
      ['给一年后的自己留一句只有你明白的话。','treeBook'],
      ['坐到小屋门廊，看看金毛歇在哪儿。','travel','yard'],
      ['给树枝上的布带挑一种春天的颜色。','garden'],
      ['到草甸捡一枝雏菊，顺路摸摸小动物。','travel','meadow'],
      ['看看金毛还差哪一季的画片。','seasons'],
      ['去花园量量小树，猜猜哪天能看花。','treeBook'],
      ['从长椅往山下望一眼，给今年留张照片。','travel','garden']
    ]);
  chapter('渡口晚风','船桨印','boat','lake',
    '最后一班船泊在码头，船夫早就睡着了。岸上的小灯被水推开，又被水送回来，一盏变成了好几盏。',
    {lake:1,catch:2,stars:1,places:7},[
      ['沿湖边的小路走一走，看看旧船屋的门。','lake'],
      ['帮奥托找一块合用的旧木板。','lake'],
      ['找一处浅水试竿，别急着抢第一次鱼讯。','spots'],
      ['拿出一张夏夜星图，从纸船的船头连起。','stargaze'],
      ['尝尝薄荷和黑莓调在一起的味道。','cook'],
      ['看看船票夹里，有谁写信给你。','lakeMail'],
      ['到星镜湖边坐一坐，听水拍木板。','travel','lake']
    ]);
  chapter('牛铃长街','铜铃印','calf','ranch-autumn',
    '镇上的孩子闭着眼睛猜铃铛的主人。轮到那头最小的牛时，谁都没猜中。它把铃铛藏进了草堆里。',
    {pens:2,animals:3,haul:2,store:2},[
      ['去牧场挑一间朝阳的小窝。','ranch'],
      ['给新来的幼崽起个顺口的小名。','ranchRound'],
      ['在牛棚边看看，小牛今天吃过玉米没有。','pen','cow'],
      ['把暂时不用的木料放进仓库的保管区。','warehouse'],
      ['估一估下次赶集要不要换只大背篓。','haulGear'],
      ['问问牧羊人，哪一群羊快到剪毛的日子。','pen','sheep'],
      ['沿鸭舍的水盆走一圈，认认几只小鸭。','pen','duck'],
      ['给牧场列一张清单，慢慢补齐各家缺的东西。','ranchRound']
    ]);
  chapter('烤炉初雪','面包印','bun','village-winter',
    '第一盘面包扣在了灶台上。薇拉掀开布巾时，面粉沾在两个人的鼻尖上。屋里也下了一场小雪。',
    {shops:1,orders:5,orderTypes:3,repairs:1},[
      ['清点粮袋，看看手磨今天能磨几份饲料。','mill'],
      ['问薇拉要一张早餐单，给第一炉松饼送鸡蛋。','orderList','vera'],
      ['去工坊街找个能安下烤炉的地方。','shopfront','bakery'],
      ['把两样原料放到队里，看看哪份会先好。','workshop'],
      ['看看乳酪坊，给下一盘面包添点奶香。','shopfront','dairy'],
      ['翻修缮册，给常用的家当选一处加固。','tiers'],
      ['把这一季攒的订单印章排在桌上。','shopBadges']
    ]);
  chapter('春风写生会','鹿蹄印','deer','wood-spring',
    '写生本合上的时候，一片花瓣还夹在里面。多年后再翻到这页，小鹿的鼻尖上依然有一抹淡淡的粉色。',
    {flowers:1,wild:2,wishes:3,rest:4},[
      ['早一点去山坡，看看草里有没有动静。','visitWild'],
      ['给野兔留一张单独的小画。','visitWild'],
      ['翻翻邻居的手写信，看看最近多了哪一封。','wishes'],
      ['把长椅挪一挪，试试从另一边看树。','layout'],
      ['看看花苞，想好开花那天要请谁来。','garden'],
      ['把树边的小路留给傍晚会来的小鹿。','visitWild'],
      ['坐到溪边翻一翻刚画好的几页。','travel','brook'],
      ['给最喜欢的一角花园拍张明信片。','travel','garden']
    ]);
  chapter('桥下的鱼灯','银鳞印','float','fishing-bridge',
    '起初是水面上亮起一粒金豆子。后来整条溪里都有了灯影。老乔提起空空的鱼篓，说他今晚钓到一条银河。',
    {fish:6,release:2,casts:12,lake:3},[
      ['在桥下挂一只亮片饵，试试水深的地方。','spots'],
      ['给刚上钩的小鱼一次游回去的机会。','fishBook'],
      ['数一数水面上的鱼讯，别把星光认成浮漂。','travel','brook'],
      ['老乔送的线索里，哪条藏在旧雨靴里？','lake'],
      ['清早去碰碰运气，试试钓台浅水里的锦鲤。','spots'],
      ['查查鱼册，找一种还没见过的鱼。','fishBook'],
      ['去溪桥看看，点灯还差哪一件事。','story']
    ]);
  chapter('长风邮路','车辙印','handcart','meadow-autumn',
    '车轮绕过土坡，卷起一蓬蒲公英。商队捎回的邮袋里也藏着一粒。把它种在院门边，明年就有一小群白伞替你送信。',
    {trips:2,haul:3,orders:12,cut:8},[
      ['把背篓放在车旁比一比，下一趟想多带什么？','haulGear'],
      ['去邮册里找一枚还没有的渡口邮戳。','caravanAlbum'],
      ['按路程长短，给商队挑一位同行的伙伴。','caravan'],
      ['给赶路的人备面包，给磨坊备一袋麦粒。','mill'],
      ['如果路口的信到了，看看近道上有没有雾。','caravan'],
      ['为下一次送货，挑一张工坊街的订单。','orderBoard'],
      ['经过中转站时算算，哪两件托付能一起捎上。','caravan'],
      ['回麦田走一圈，留下最好的一袋麦种。','wheat']
    ]);
  chapter('屋檐落雪日','木榫印','axe','ranch-winter',
    '奥托说这是今年最后一趟活儿。说完又从工具箱里摸出一小块木头，顺手替院门装了个矮把手。小孩子也能推开了。',
    {castle:3,repairs:4,store:3,home:4},[
      ['看看周转区的木料，想想下次修哪座房子。','warehouse'],
      ['找找老房子的漏风处，先修一间常去的。','tiers'],
      ['看看主楼前有没有合适的空地留给钟楼。','castle'],
      ['沿着工坊街走到尽头，看看雪落在哪块屋顶。','workshop'],
      ['给小院添盏路灯，回家就能认得门。','toMarket','build'],
      ['看看石砌仓的图纸，数一数还缺几块红砖。','warehousePlan'],
      ['到修缮册里看看，哪一户给你留了礼物。','tiers']
    ]);
  chapter('花冠茶会','苹果花印','blossom','garden-spring',
    '苹果花开得太多，落进茶杯里一片。朋友们轮流给它吹风，像在小小的池塘里推一只小小的船。',
    {kinds:4,apple:1,keeps:3,wishes:7},[
      ['去树下摸摸苹果，给邻居挑一颗。','garden'],
      ['把收过的梯田种子按颜色排成一排。','terraceSeeds'],
      ['给花园长桌寻一处树荫，约朋友来坐坐。','layout'],
      ['沿着山路找月白玫瑰，先看哪里有种子。','terraceSeeds'],
      ['翻翻写给不同生活的心愿信，挑一个新方向。','wishes'],
      ['留一束薰衣草，给织布坊做香囊。','shopfront','loom'],
      ['选一张春天的画片，看看那时的金毛。','seasons'],
      ['今天不急着收果子，在石墙边多待一会儿。','travel','garden']
    ]);
  chapter('银河落在湖里','流星印','scope','lake',
    '那天夜里，岸边谁也没有说话。流星从山脊上划过去的时候，金毛忽然抬起头，仿佛听见有人在远处叫它。',
    {nights:2,stars:5,fish:10,wild:4},[
      ['把湖边的灯换个颜色，再看一次水里的倒影。','lakeDecor'],
      ['从星图册翻到冬天，看雪狐的两只耳朵。','stargaze'],
      ['挑个晴夜再去松影潭，或许能碰见月光鱼。','spots'],
      ['找齐船屋缺的几样东西，和朋友约一场晚会。','lake'],
      ['把野兔和小鹿的写生放在一起看。','visitWild'],
      ['到码头看看，船票背后那条线连到哪里。','lakeMail'],
      ['把星图上的按钮收起来，等下一颗流星。','stargaze']
    ]);
  chapter('金穗万里集','风轮印','windmill','wheat-autumn',
    '今天的麦子装满了最后一辆车。磨坊门口的黑板上，有人用面粉画了一条很长的路，一直画到了黑板外面。',
    {routes:3,cut:20,store:4,orders:28},[
      ['挑一条商队还没去过的路，查查能装多少货。','caravan'],
      ['试试长穗麦，把山坡上最暖和的一垄留给它。','wheat'],
      ['给风车换一块更结实的帆布，看看能省多少工时。','castlePlan','windmill'],
      ['看看还有谁在等货，先去送最近的一家。','orderBoard'],
      ['把粮袋里多出来的饲料分给牧场的幼崽。','ranchRound'],
      ['去琥珀谷仓的那页邮册里找蜂蜡印。','caravanAlbum','2'],
      ['理一理散货，看看下次赶集要带多少。','warehouseAuto'],
      ['在金穗麦坡留一垄不割，看看风从哪边吹。','travel','wheat']
    ]);
  chapter('围炉长街','暖窗印','inn','village-winter',
    '雪停以后，炉火还没灭。大家把小板凳挪得更近了一些，听赶车人讲雪线上的灯塔。讲到一半，面包烤好了。',
    {max:3,castle:6,bigPens:4,shops:5},[
      ['在工坊街留个能挡雪的地方，看看圆顶凉亭。','shopfront','pavilion'],
      ['回到牧场，数数哪几间小窝住满了。','ranch'],
      ['替旅人客栈添一张床，给远来的朋友留宿。','castlePlan','inn'],
      ['给雪线灯塔配一箱能带上山的干粮。','caravanOffer','beacon'],
      ['挑一处最喜欢的家当，看看最高等级的图纸。','tiers','yard'],
      ['从城门口望进去，替那面旗子挑个暖色。','castle'],
      ['去炉边看看，今天的晚饭有没有想尝的新菜。','cook']
    ]);
  chapter('风从家门来','归巢印','roseGate','yard-spring',
    '第四年的第一只燕子认得这间屋。它衔着草茎，在旧巢边上又筑了一只小巢。你把手帐摊在窗边，翻到了最初的那只番茄。',
    {year:1,kinds:6,dishes:10,max:6},[
      ['读一读种树那天写给自己的话。','treeBook'],
      ['从山脚一路走到云顶，找还没收过的那朵花。','terraceSeeds'],
      ['按自己喜欢的顺序，把城堡里的几座房子重新摆一摆。','castle'],
      ['找出那道一直没学会的菜，先把食材留在家。','cook'],
      ['回到工坊看看，最早开张的铺子如今是什么样。','tiers','street'],
      ['把这些年最喜欢的一张明信片找出来。','travelAlbum'],
      ['在小院门口停一停，陪那个一直跟着你的家伙。','dog'],
      ['给下一年挑一个愿望，小一点也好。','hopes']
    ]);

  const first=i=>Math.floor(i/4)*F.yearLength+begin[i%4];
  const valid=i=>Number.isInteger(i)&&i>=0&&i<books.length;
  const opened=(s,i)=>valid(i)&&first(i)<=s.day;
  const current=s=>Math.floor((s.day-1)/F.yearLength)%years*4+F.season(s.day);
  const today=s=>books[current(s)].days[F.dayOfSeason(s.day)-1];
  const headline=s=>today(s)[0];
  function tasks(s,i){
    if(!valid(i))return [];
    return Object.entries(books[i].goals).map(([k,n])=>{
      const [name,read,action,arg]=stats[k],value=read(s);
      return {name,value,n,action,arg,ok:value>=n};
    });
  }
  const done=(s,i)=>tasks(s,i).filter(t=>t.ok).length;
  const ready=(s,i)=>opened(s,i)&&!s.yearbook.marks[i]&&done(s,i)>=3;
  const waiting=s=>books.filter((q,i)=>ready(s,i)).length;
  function claim(s,i){
    if(!ready(s,i))return false;
    s.yearbook.marks[i]=s.day;
    F.note(s,'在节气手帐里盖上了「'+books[i].stamp+'」。');
    return true;
  }
  function validate(raw,s){
    const check=ok=>{if(!ok)throw Error('节气手帐里有一页记错了。')};
    check(Array.isArray(raw?.marks)&&raw.marks.length===books.length);
    const a=create();
    for(const [i,d] of raw.marks.entries()){
      check(Number.isInteger(d)&&d>=0&&d<=s.day&&(!d||d>=first(i)&&done(s,i)>=3));
      a.marks[i]=d;
    }
    return a;
  }

  const title=i=>'第 '+(Math.floor(i/4)+1)+' 年 · '+seasons[i%4];
  const small=t=>'<small>'+t+'</small>';
  const p=t=>'<p>'+t+'</p>';
  const view=q=>'style="--festival:url(assets/'+q.view+'.webp)"';
  function book(ui,state,actions){
    const {show,btn,item,controls,travel,sync,flash}=ui;
    const page=(id,title,body)=>show(id,title,body,'wide-page year-page');
    const archive=i=>btn('yearArchive','四年印章册','soft',Math.floor(i/4));
    const back=()=>btn('yearbook','回到今天','sub');
    function seal(i,stamped){
      const q=books[i];
      return '<span class="yb-seal season-'+i%4+(stamped?'':' blank')+'">'+item(q.pic)+'<b>'+q.stamp+'</b></span>';
    }
    function yearbook(){yearChapter(current(state()))}
    function yearChapter(k){
      const i=Number(k),s=state(),q=books[i],now=i===current(s);
      if(!opened(s,i))return;
      const d=s.yearbook.marks[i],n=done(s,i);
      const hero='<div class="yb-hero" '+view(q)+'><div>'+small(title(i)+' · '+(d?'第 '+d+' 天收到纪念章':n+' / 4 项'))+'<b>'+
        q.name+'</b></div>'+seal(i,d)+'</div>';
      const daily=now?btn('yearTip','<span><b>第 '+s.day+' 天 · 今天可以</b>'+small(headline(s))+'</span><i>›</i>',
        'yb-suggestion',i+':'+(F.dayOfSeason(s.day)-1)):'';
      const goals=tasks(s,i).map((t,j)=>btn('yearGo',item(['seed','mail','journal','compass'][j])+
        '<span><b>'+t.name+'</b>'+small((t.ok?'已完成 · ':'')+Math.min(t.value,t.n)+' / '+t.n)+'</span>',
        'yb-goal'+(t.ok?' done':''),i+':'+j)).join('');
      const story=d?'<div class="yb-story">'+q.story+'</div>':
        p('任选三件事就能盖章。往日的成绩也算，过了这一季随时能回来补上。');
      const collect=ready(s,i)?controls(btn('yearStamp','盖上'+q.stamp,'primary',i)):'';
      page('yearChapter','四年节气手帐',hero+daily+story+'<div class="yb-grid">'+goals+'</div>'+collect+
        controls(archive(i),btn('yearDays','这一季的小事','soft',i),now?btn('journal','手记','sub'):back()));
    }
    function yearArchive(k){
      const s=state(),y=k!==''?Number(k):Math.floor(current(s)/4);
      if(!Number.isInteger(y)||y<0||y>=years)return;
      const tabs=[0,1,2,3].map(j=>btn('yearArchive','第 '+(j+1)+' 年',j===y?'primary':'soft',j));
      const cards=seasons.map((v,j)=>{
        const i=y*4+j,q=books[i],d=s.yearbook.marks[i],open=opened(s,i);
        const label=d?'第 '+d+' 天收到':open?ready(s,i)?'可以盖章':done(s,i)+' / 4 项':'第 '+first(i)+' 天开放';
        return btn('yearChapter','<span class="yb-mini" '+view(q)+'>'+seal(i,d)+'</span><b>'+v+' · '+q.name+'</b>'+small(label),
          'yb-card'+(ready(s,i)?' ripe':''),i,!open);
      }).join('');
      page('yearArchive','纪念章 · '+count(s)+' / 16','<div class="yb-years">'+controls(...tabs)+'</div><div class="yb-grid">'+cards+'</div>'+
        p('一季一页，夏天起笔。过完四年，建议会从头轮换，盖过的章一直都在。')+controls(back(),btn('journal','山谷手记','sub')));
    }
    function yearStamp(k){
      const s=state(),i=Number(k);
      if(!claim(s,i))return;
      sync();Nature.play('bell');yearChapter(i);flash('收好了'+books[i].stamp+'。');
    }
    function yearDays(k){
      const s=state(),i=Number(k);
      if(!opened(s,i))return;
      const lines=books[i].days.map(([text],j)=>{
        const now=current(s)===i&&F.dayOfSeason(s.day)===j+1;
        return btn('yearTip','<b>'+seasons[i%4]+' '+(j+1)+'</b><span>'+text+'</span><i>›</i>','yb-line'+(now?' today':''),i+':'+j);
      }).join('');
      page('yearDays',books[i].name,small('这些事哪天想做都行。点一句，就能去看看。')+lines+
        controls(btn('yearChapter','回到节庆','sub',i),archive(i)));
    }
    function follow(action,arg=''){
      const open=()=>actions()[action]?.(arg);
      const to=({wheatStore:'wheat',orderList:'ranch',layout:'garden',ranchRound:'ranch'})[action];
      if(to&&state().place!==to)travel(to,open);else open();
    }
    function yearTip(k){
      const [i,j]=k.split(':').map(Number);
      const entry=opened(state(),i)&&books[i].days[j];
      if(entry)follow(entry[1],entry[2]);
    }
    function yearGo(k){
      const [i,j]=k.split(':').map(Number);
      const task=opened(state(),i)&&tasks(state(),i)[j];
      if(task)follow(task.action,task.arg);
    }
    return {yearbook,yearChapter,yearArchive,yearStamp,yearDays,yearTip,yearGo};
  }
  window.Yearbook={books,create,validate,first,opened,current,today,headline,count,tasks,done,ready,waiting,claim,book};
})();

;
// 回来时看一眼谷里的变化。只比较补算前后的同一份进度，领取仍走原来的菜地、畜舍和工坊。
(() => {
'use strict';
const F=window.Farm,minimum=120000;
let visits=new WeakMap();
const clear=()=>{visits=new WeakMap()};

// 每行一个可去的地方。数量只取确实可收的份数，不能按离开天数乘出多轮鲜奶、羊毛或作坊成品。
function current(s){
  const rows=[];
  function add(key,n,icon,title,unit,detail,action,arg='',benefit=true){
    if(n>0)rows.push({key,n,icon,title,unit,detail,action,arg,benefit});
  }
  for(const [i,p] of s.plots.entries())if(F.ripe(p)){
    const place=i<6?'小院':'屋后草甸',n=i<6?i+1:i-5;
    add('plot-'+i,1,p.id,F.data[p.id].name+'熟了','畦',place+'第 '+n+' 畦，点一下收菜。','homePlot',i);
  }
  add('eggs',s.eggs,'egg','牧场鸡舍的蛋','枚','鸡窝里还暖着。','seeCoop');
  if(s.pig){
    add('truffle',Number(!s.dug),s.pig===1?'mushroom':'truffle','小猪拱开的松土','处','牧场猪窝旁，翻开看看。','seePig');
  }
  if(s.granary.found){
    add('snack',s.granary.found,'mushroom','小猪找到的牛肝菌','朵','给它加餐后留下的。','seePig');
  }
  if(window.Rare&&s.rare)for(const k of Rare.ids){
    const q=Rare.animals[k];
    add('rare-'+k,s.rare[k].stock,q.icon,q.name+' · '+q.product,'份','产物已经收好。可以看食槽或卖出。','rare',q.side);
  }
  const p=s.pasture;
  if(p?.cow&&p.milked!==s.day)add('milk',2+Number(p.cowTreat===s.day),'milk','草甸的鲜奶','瓶','只算今天能挤的奶。','pasture','cow');
  if(p?.sheep&&s.day-(p.sheared||p.sheep)>=3)add('wool',1+Number(p.sheepTreat>p.sheared),'wool','草甸的羊毛','捆','羊毛长齐了，可以剪了。','pasture','sheep');
  if(s.ranch?.animals&&window.Ranch){
    for(const k of Ranch.ids){
      const animal=Ranch.animals[k],herd=Ranch.herd(s,k);
      const n=Ranch.count(s,k);
      add('pen-'+k,n,animal.product,'牧场 · '+animal.name,'份',animal.house+'里可以收'+Ranch.labels[animal.product]+'。','pen',k);
    }
    for(const k of Ranch.buildings)if(Ranch.ready(s,k)){
      add('castle-'+k,1,k,Ranch.plans[k].name,'份','城堡里留给你的今日出产。','castlePlan',k);
    }
  }
  if(window.Works&&s.works)for(const id of Works.ids){
    const q=Works.plans[id];
    add('works-'+id,Works.ready(s,id),q.product,q.name+' · '+Ranch.labels[q.product],'份','领出后可以继续生产。','worksSite',id);
  }
  if(s.workshop?.jobs&&window.Workshop){
    for(const k of Workshop.stations){
      const n=Workshop.ready(s,k);
      const name=k==='windmill'?(Workshop.built(s,k)?'风车磨坊':'手摇石磨'):Workshop.plans[k].name;
      add('work-'+k,n,k,name+'完工了','批','做好的成品还在台面上。','shopfront',k);
    }
  }
  if(s.terrace?.rows&&window.Terrace){
    for(const [i,row] of s.terrace.rows.entries()){
      for(const [j,crop] of row.entries())if(crop&&Terrace.stage(s,crop)===3){
        add('terrace-'+i+'-'+j,1,crop.id,Terrace.crops[crop.id].name+'成熟了','株',
          Terrace.fields[i].name+' · '+(j?'右边':'左边'),'field',i);
      }
    }
  }
  if(s.wheat?.plots&&window.Wheat){
    for(const [i,q] of s.wheat.plots.entries()){
      const stage=Wheat.stage(s,i);
      if(stage===3)add('wheat-'+i,1,'wheat',Wheat.rows[i].name+'的麦子黄了','垄','金穗麦坡 · 可以收割。','furrow',i);
      if(stage===-1&&!Wheat.remaining(s,i))add('tilled-'+i,1,'axe',Wheat.rows[i].name+'歇好土了','垄',
        '备好木料和金币就能翻土。','furrow',i,false);
    }
  }
  if(s.caravan?.active&&window.Caravan){
    const phase=Caravan.phase(s);
    const label={fork:'到了岔路口，等你选路。',camp:'到了中转站，等你选货。',arrived:'已经抵达，可以收货拆信了。'}[phase];
    if(label)add('caravan-'+phase,1,'carriage','商队的消息','封',label,'caravan','',phase==='arrived');
  }
  if(s.garden?.planted&&window.Garden){
    const age=Garden.age(s),tree=s.garden;
    if(age>=Garden.year&&!tree.opened)add('letter',1,'mail','留给自己的信','封','石墙里的信到了拆开的日子。','garden');
    if(age>=Garden.flowerAge&&!tree.first)add('bloom',1,'blossom','第一场花','树',
      age>=Garden.fruitAge?'先一起看花，之后就能摘苹果。':'去山坡碰一碰花苞。','garden');
    if(age>=Garden.fruitAge&&tree.first&&tree.lastApple!==s.day)add('apple',2,'apple','树上的苹果','颗','可以带回家，也可以分给邻居。','garden');
  }
  if(s.buildings.includes('hive')&&!s.pickedHoney)add('honey',1,'honey','草甸的蜂蜜','罐','去蜂箱边取今天的蜜。','visitBuilt','hive');
  if(s.buildings.includes('greenhouse')&&!s.finds.includes('greenhouse'))add('seeds',1,'seedBag','暖房的种子','袋','暖房里有一袋种子。','visitBuilt','greenhouse');
  if(s.tiers?.taken&&window.Tiers){
    const n=Tiers.ready(s);
    add('tiers',n,'axe','修缮过的房子','处','修缮册里可以领取今天的礼物。','tiers');
  }
  return rows;
}
function grown(s){
  return new Set((s.ranch?.animals||[]).filter(a=>Ranch.grown(s,a)).map(a=>a.id));
}
function before(s,now=Date.now()){
  if(!s?.stamp||!Number.isFinite(now)||now-s.stamp<minimum)return null;
  return {owner:s,stamp:s.stamp,day:s.day,hens:s.hens,adults:grown(s),
    amounts:new Map(current(s).map(a=>[a.key,a.n]))};
}
function after(s,snapshot){
  visits.delete(s);
  if(!snapshot||snapshot.owner!==s||s.stamp-snapshot.stamp<minimum)return [];
  const changes=[];
  if(s.hens>snapshot.hens)changes.push({key:'chicks',n:s.hens-snapshot.hens,icon:'hen',title:'小鸡长大了',
    unit:'只',detail:'现在和母鸡一起在院子里觅食。',action:'seeCoop',arg:'',benefit:true});
  for(const row of current(s)){
    const n=row.n-(snapshot.amounts.get(row.key)||0);
    if(n<=0)continue;
    if(row.key.startsWith('pen-')){
      const k=row.arg,who=Ranch.animals[k];
      const adults=Ranch.herd(s,k).filter(a=>Ranch.grown(s,a)&&!snapshot.adults.has(a.id)).length;
      if(adults)row.detail=adults+' 只'+who.baby+'长大了。'+row.detail;
    }
    changes.push({...row,n});
  }
  if(changes.length)visits.set(s,{changes,day:s.day,seen:false});
  return changes;
}
const recent=s=>visits.get(s)?.changes||[];
function headline(s){
  const capture=visits.get(s);
  if(!capture||capture.seen||!capture.changes.some(r=>r.benefit))return '';
  return '回来啦 · '+capture.changes.length+' 件新鲜事';
}
function book(ui,state){
  const {show,controls,btn,item,html,travel}=ui;
  function homecoming(tab){
    const s=state(),capture=visits.get(s);
    const history=!!capture&&(tab==='then'||tab!=='now'&&!capture.seen);
    if(capture)capture.seen=true;
    const rows=history?capture.changes:current(s);
    const heading=history?'第 '+capture.day+' 天，推开院门时':'现在可以去哪儿？';
    const desc=history?'只记离开那阵子的变化。东西要到原处领取，收过的不会再发。':
      rows.length?'成熟的留在地里，做好的留在工坊。想从哪儿开始都行。':'地里还在长，先去镇上逛一圈吧。';
    const cover='<div class="hc-cover"><b>'+heading+'</b><small>'+desc+'</small></div>';
    const tabs=capture?'<div class="tabs">'+btn('homecoming','离开这阵子',history?'on':'','then')+
      btn('homecoming','现在可收',history?'':'on','now')+'</div>':'';
    const list=rows.map(r=>'<div class="hc-item" data-home="'+r.key+'">'+item(r.icon)+
      '<span><b>'+html(r.title)+'</b> <em>'+r.n+' '+r.unit+'</em><small>'+html(r.detail)+'</small></span>'+
      btn(r.action,'去看看','soft',r.arg)+'</div>').join('');
    show('homecoming','回到晚风谷',cover+tabs+'<div class="hc-list">'+list+'</div>'+
      controls(btn('hopeTimes','还要多久'),btn('rush','赶集挑战'),btn('puzzle','旧镇修复师'))+
      controls(btn('journal','回手记','sub'),btn('close','出门走走','primary')),'wide-page homecoming-page');
  }
  function homePlot(key){
    const i=Number(key);
    if(!Number.isInteger(i)||i<0||i>=state().plots.length)return;
    travel(i<6?'yard':'meadow',()=>Scene.lookAt(Valley.plots[i][0]));
  }
  return {homecoming,homePlot};
}
window.Homecoming={before,after,clear,current,recent,headline,book};
})();

;
// 稀有伙伴的两条成长线。粮放入食槽时扣除，跨过午夜只消耗槽里的整份日粮。
(() => {
  'use strict';
  const F=window.Farm,capacity=7;
  const animals={
    rabbit:{name:'安哥拉长毛兔',nick:'雪球',side:'land',food:'carrot',qty:1,cost:6,product:'雪绒毛',key:'fluff',price:10,icon:'hare',
      fact:'它轻轻蹭过篱笆，木梳上留下一团软绒。'},
    quail:{name:'花羽鹌鹑',nick:'小麦',side:'land',food:'maize',qty:1,cost:8,product:'鹌鹑蛋',key:'speckle',price:14,icon:'egg',
      fact:'掀开麦秆，能看见一颗带褐色斑点的小蛋。'},
    peacock:{name:'蓝孔雀',nick:'青岚',side:'land',food:'maize',qty:2,cost:16,product:'孔雀翎',key:'plume',price:28,icon:'blossom',
      fact:'它在花丛里开了屏，石阶上落了一根蓝绿色的长翎。'},
    puffin:{name:'海鹦',nick:'橙子',side:'sea',food:'minnow',qty:1,cost:8,product:'海玻璃',key:'seaGlass',price:13,icon:'shell',
      fact:'它从礁石边叼来一块被海水磨圆的绿玻璃。'},
    otter:{name:'海獭',nick:'贝贝',side:'sea',food:'crayfish',qty:1,cost:13,product:'月光珠',key:'seaPearl',price:22,icon:'shell',
      fact:'它松开抱在胸口的贝壳，里面有一颗小珍珠。'},
    seal:{name:'小白海豹',nick:'雪团',side:'sea',food:'trout',qty:2,cost:22,product:'冰晶花',key:'iceBloom',price:36,icon:'shell',
      fact:'它从浮冰旁游回来，胡须上挂着一朵冰晶花。'}
  };
  const ids=Object.keys(animals),sides=['land','sea'];
  const empty=()=>({since:0,name:'',food:0,days:0,stock:0});
  const create=()=>Object.fromEntries(ids.map(id=>[id,empty()]));
  const allowed=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const group=side=>ids.filter(k=>!side||animals[k].side===side);
  const count=(s,side)=>group(side).filter(k=>s.rare[k].since).length;
  const headline=(s,side)=>{
    const list=group(side),total=count(s,side),n=list.reduce((n,k)=>n+s.rare[k].stock,0);
    return total+' / '+list.length+' 位伙伴 · '+(n?'产物 '+n+' 份':'看看解锁条件');
  };
  function criteria(s,k){
    const a=s.rare;
    switch(k){
      case 'rabbit':return [['收菜',s.harvests,1]];
      case 'quail':return [['长毛兔已吃',a.rabbit.days,3,'餐'],['收菜',s.harvests,5]];
      case 'peacock':return [['鹌鹑已吃',a.quail.days,7,'餐'],['收菜',s.harvests,20]];
      case 'puffin':return [['发现潮池图鉴',Tide.count(s),1]];
      case 'otter':return [['海鹦已吃',a.puffin.days,3,'餐'],['收集航印',Sailing.count(s),1]];
      case 'seal':return [['海獭已吃',a.otter.days,7,'餐'],['收集航印',Sailing.count(s),3],['发现潮池图鉴',Tide.count(s),8]];
    }
  }
  const ready=(s,k)=>ids.includes(k)&&criteria(s,k).every(([,n,t])=>n>=t);
  function restore(raw,day){
    const out=create();
    function check(x){if(!x)throw Error('稀有伙伴的食槽或成长记录不完整。')}
    for(const k of ids){
      const a=raw?.[k];
      check(a&&allowed(a.since,day)&&allowed(a.food,capacity)&&allowed(a.days,day-a.since)&&allowed(a.stock,a.days));
      check(typeof a.name==='string'&&a.name===F.cleanName(a.name,''));
      if(!a.since)check(!a.name&&!a.food&&!a.days&&!a.stock);
      else check(a.name);
      out[k]={since:a.since,name:a.name,food:a.food,days:a.days,stock:a.stock};
    }
    for(const [k,prev,n] of [['quail','rabbit',3],['peacock','quail',7],['otter','puffin',3],['seal','otter',7]]){
      if(out[k].since)check(out[prev].days>=n&&out[k].since>=out[prev].since+n);
    }
    return out;
  }
  function adopt(s,k,name){
    if(!ready(s,k)||s.rare[k].since)return false;
    const p=s.rare[k],q=animals[k];
    p.since=s.day;p.name=F.cleanName(name,q.nick).trimEnd();
    F.note(s,'认识了'+q.name+'「'+p.name+'」。');
    return true;
  }
  function feed(s,k,n,buy=false){
    if(!ids.includes(k)||!Number.isInteger(n)||n<1)return false;
    const p=s.rare[k],q=animals[k];
    if(!p.since||p.food+n>capacity)return false;
    if(buy){
      if(s.coins<q.cost*n)return false;
      s.coins-=q.cost*n;window.Ledger?.observe(s);
    }else{
      if(F.available(s,q.food)<q.qty*n||!F.take(s,q.food,q.qty*n))return false;
    }
    p.food+=n;return true;
  }
  function morning(s,n){
    if(!Number.isSafeInteger(n)||n<1)return;
    // 食槽上限为七餐。按进食先后分配仓位，离线多日与每天回来结果一致。
    for(let day=0;day<Math.min(n,capacity);day++)for(const k of ids){
      const a=s.rare[k],pack={[animals[k].key]:1};
      if(!a.since||!a.food)continue;
      a.food--;a.days++;a.stock++;
      if(window.Warehouse?.room(s,pack))Warehouse.received(s,pack);
    }
  }
  function sell(s,k){
    if(!ids.includes(k)||!s.rare[k].stock)return 0;
    const p=s.rare[k],q=animals[k],n=p.stock;
    return F.settleSale(s,q.price*n,{[q.key]:n},()=>{
      window.Warehouse?.consume(s,q.key,n);p.stock=0;
    });
  }
  // 画面与路牌共用 1600 × 900 坐标。每只伙伴只在自己的家出现，缺粮也照常留在这里。
  // 图集裁框、落脚点和显示宽度。海獭漂在水面，点击范围覆盖浪头的起伏。
  const frames={
    rabbit:[10,21,481,432,558,669,91],quail:[566,90,386,378,365,714,67],
    peacock:[1035,6,496,477,1360,670,166],puffin:[61,528,380,465,772,409,54],
    otter:[504,610,500,308,1111,464,118],seal:[1028,592,503,354,1438,715,164]
  };
  let atlas;
  const loaded=()=>!!atlas?.naturalWidth;
  const present=(s,k)=>s.rare[k]?.since&&s.place===(animals[k].side==='land'?'yard':'coast');
  function point(k){
    const [,,w,h,x,y,width]=frames[k];
    return [x,y-width*h/w*.45];
  }
  function hit(s,x,y){
    if(!loaded()||s.place!=='yard'&&s.place!=='coast')return;
    return ids.find(k=>{
      if(!present(s,k))return false;
      const [u,v]=point(k),[,,w,h,,,size]=frames[k];
      return Math.abs(x-u)<size*.52&&Math.abs(y-v)<Math.max(37,size*h/w*.5);
    });
  }
  function paint(s,list,g,t,shade){
    if(s.place!=='yard'&&s.place!=='coast')return;
    for(const k of ids){
      if(!present(s,k))continue;
      if(!atlas){
        atlas=new Image();atlas.src=window.assetURL('assets/rare-animals.webp');
      }
      if(!loaded())return;
      const [left,top,w,h,x,y,width]=frames[k],height=h*width/w;
      list.push([y,()=>{
        const floats=k==='otter',drawY=y+(floats?Math.sin(t*2.5)*3:0);
        if(floats){
          Air.oval(g,x,drawY-10,68,10,'#185f7763');
          Air.ring(g,x,drawY-11,60+4*Math.sin(t*2),.48,.19);
          g.save();g.beginPath();g.rect(x-width*.6,drawY-height,width*1.2,height-12);g.clip();
        }else shade(x,y-3,width*.43,width*.09);
        g.drawImage(atlas,left,top,w,h,x-width*.5,drawY-height,width,height);
        if(floats){
          g.restore();Air.oval(g,x,drawY-12,48,2,'#f4fcf5b0');
          for(let i=0;i<3;i++)Air.oval(g,x-48+i*41,drawY-8+Math.sin(i+t)*3,10,1.3,'#edf8f2cc');
        }
      }]);
    }
  }
  const responses={
    rabbit:'把两只长耳朵放平，往你手心蹭了蹭。',
    quail:'抖抖翅膀，在你脚边卧成了一个毛球。',
    peacock:'转了个圈，慢慢展开一扇蓝绿色的尾羽。',
    puffin:'歪着脑袋，用橙色的喙轻碰你的指尖。',
    otter:'翻身仰泳，把最喜欢的贝壳举给你看。',
    seal:'用两只前鳍拍了拍水，溅了你一脸水花。'
  };
  const level=n=>n>=7?'形影不离':n>=3?'渐渐亲近':'刚刚相识';
  function actions(ui,state){
    const {btn,show,html,controls,flash,sync}=ui;
    let side='land';
    const face=k=>'<div class="rare-face face-'+k+'" role="img" aria-label="'+animals[k].name+'"></div>';
    const ration=q=>'<small>每餐用'+F.data[q.food].name+' × '+q.qty+'，得'+q.product+' × 1</small>';
    const nextMeal=s=>'<small>谷里午夜开饭，现实中还要 <span data-next-meal>'+F.realTime(1440-s.minute)+'</span></small>';
    const progress=([text,n,t,unit])=>text+' '+Math.min(t,n)+' / '+t+(unit?' '+unit:'');
    function rare(to){
      const s=state();
      if(sides.includes(to))side=to;
      const tabs='<div class="tabs">'+sides.map((k,i)=>btn('rare',(i?'海岸':'陆地')+'　'+count(s,k)+' / 3',k===side?'on':'',k)).join('')+'</div>';
      const cards=group(side).map(k=>{
        const p=s.rare[k],q=animals[k],ok=ready(s,k);
        const goal=criteria(s,k).map(row=>{
          const met=row[1]>=row[2];
          return '<small class="'+(met?'met':'')+'">'+(met?'✓ ':'')+progress(row)+'</small>';
        }).join('');
        const note=p.since?'<small>'+level(p.days)+' · 已吃 '+p.days+' 餐</small><small>'+(p.food?'还剩 '+p.food+' 餐':'食槽空了，先歇一歇')+'</small><strong>'+q.product+' × '+p.stock+'</strong>':goal;
        return '<article>'+face(k)+'<div><b>'+(p.since?html(p.name)+' · ':'')+q.name+'</b>'+note+ration(q)+'</div>'+
          btn('rareCare',p.since?'照料':ok?'领养':'看看',ok?'primary':'soft',k)+'</article>';
      }).join('');
      show('rare','稀有伙伴',tabs+nextMeal(s)+'<div class="rare-group">'+cards+'</div>'+
        '<p>每隔现实 8 小时吃一餐。没粮时伙伴会休息，亲密度和已有产物都会保留。</p>'+
        controls(side==='sea'?btn('coast','去海边'):btn('travel','去菜地','soft','yard'),btn('friends','伙伴和邻居')),'wide-page rare-page');
    }
    function rareCare(k){
      if(!ids.includes(k))return;
      const s=state(),p=s.rare[k],q=animals[k],owned=p.since>0;
      side=q.side;
      const picture=owned?btn('rarePet',face(k)+'<small>摸摸它</small>','rare-touch',k):face(k);
      const summary='<div class="rare-portrait" data-rare-id="'+k+'">'+picture+'<div><b>'+q.name+'</b><small class="rare-line" aria-live="polite">'+q.fact+'</small>'+
        ration(q)+'</div></div>';
      let body;
      if(!owned){
        const goal=criteria(s,k).map(progress).join('　');
        body='<p>'+goal+'</p>'+(ready(s,k)?
          '<label>给它取个名字 <input id="rareName" maxlength="10" value="'+q.nick+'"></label>'+controls(btn('rareAdopt','免费领养','primary',k)):
          controls(side==='land'?btn('travel','去菜地','soft','yard'):btn('coast','去看海吧')));
      }else{
        const left=capacity-p.food,have=F.available(s,q.food),meals=Math.min(left,Math.floor(have/q.qty)),buy=Math.min(left,Math.floor(s.coins/q.cost));
        const pack=(id,label,n,cls)=>btn(id,label,cls,k+'-'+n,!n);
        const portion=n=>'放 '+n+' 餐'+(q.qty>1?' · '+n*q.qty+' 份':'');
        body='<div class="rare-status"><b>'+level(p.days)+'</b>　相识于第 '+p.since+' 天 · 已吃 '+p.days+' 餐'+
          '<div class="rare-days" aria-hidden="true">'+Array.from({length:capacity},(_,i)=>'<i class="'+(i<p.food?'filled':'')+'"></i>').join('')+'</div>'+
          (p.food?'还剩 '+p.food+' 餐'+(left?'':' · 食槽已满'):'食槽空了，先歇一歇。')+nextMeal(s)+'</div>'+
          (left?'<p>可用'+F.data[q.food].name+' '+have+' 份，已扣除预留。手上有 '+s.coins+' 金币。</p>'+
          controls(pack('rareFeed',portion(1),meals?1:0,'primary'),meals>1?pack('rareFeed',portion(meals),meals,'soft'):'')+
          controls(pack('rareBuy','买 1 餐 · '+q.cost+' 金币',buy?1:0,'soft'),buy>1?pack('rareBuy','买 '+buy+' 餐 · '+buy*q.cost+' 金币',buy,'soft'):''):'')+
          '<div class="rare-sale">'+q.product+' × '+p.stock+' · 每份底价 '+q.price+' 金币'+
          (p.stock?'<small>周转区 '+Warehouse.fresh(s,q.key)+' 份，伙伴身边 '+(p.stock-Warehouse.fresh(s,q.key))+' 份。仓满时留在这里。</small>':'')+
          (p.stock?controls(btn('rareSell','全卖 · '+Haul.proceeds(s,p.stock*q.price)+' 金币','primary',k,!Haul.canSell(s)))+
            '<small>'+(Haul.left(s)?'今日还剩 '+Haul.left(s)+' 笔加成，这笔多得 '+Haul.bonus(s,p.stock*q.price)+' 金币。':'今天的加成已用完，按原价卖。')+'</small>':'')+'</div>';
      }
      show('rareCare',owned?p.name:'认识新伙伴',summary+body+controls(btn('rare','回伙伴册','sub',side)),'rare-page');
    }
    function done(k,msg){
      sync();rareCare(k);Nature.play('harvest');flash(msg);
    }
    function fill(id,buy){
      const [k,n]=id.split('-');
      if(feed(state(),k,+n,buy))done(k,'添了 '+n+' 餐的粮。');
      else rareCare(k);
    }
    return {rare,rareCare,rarePet(k){
      const s=state(),line=ui.$('.rare-line');
      if(!line||!ids.includes(k)||!s.rare[k].since)return;
      line.textContent=s.rare[k].name+responses[k];
      line.classList.add('rare-greeting');Nature.play('nibble');
      const el=ui.$('.rare-touch');
      if(el.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        el.animate([{transform:'translateY(0)'},{transform:'translateY(-4px)'},{transform:'translateY(0)'}],360);
    },rareAdopt(k){
      if(adopt(state(),k,ui.$('#rareName')?.value))done(k,'记得给新伙伴添粮。');
    },rareFeed:id=>fill(id,false),rareBuy:id=>fill(id,true),rareSell(k){
      const n=sell(state(),k);
      if(n)done(k,'收到 '+n+' 枚金币。');else flash('这笔没卖成，产物还在。');
    }};
  }
  window.Rare={animals,ids,point,paint,hit,loaded,create,restore,ready,adopt,feed,morning,sell,count,headline,actions};
  window.Warehouse?.registerRare(window.Rare);
})();

;
// 白帆渡口。旅店的日落是可以回看的景色，农场仍按原来的时钟走。
(() => {
  'use strict';
  const F=window.Farm;
  const create=()=>({stay:0});
  const tools={
    boat:{name:'白帆船',icon:'boat',levels:[2,3,4,5],unit:'趟 / 天',
      costs:[{coins:65,wood:4},{coins:160,wood:8,beam:3},{coins:330,wood:12,beam:6}]},
    net:{name:'撒网',icon:'castNet',levels:[6,10,15,20],unit:'份 / 网',
      costs:[{coins:48,wood:2},{coins:116,wool:2},{coins:235,wool:4,cloth:2}]}
  };
  const trips=s=>tools.boat.levels[s.fleet.boat-1];
  const size=s=>tools.net.levels[s.fleet.net-1];
  const left=s=>Math.max(0,trips(s)-s.fleet.trips);
  function improve(s,id,level){
    if(s.place!=='coast'||!Object.hasOwn(tools,id)||s.fleet[id]!==level)return false;
    const cost=tools[id].costs[level-1];
    if(!cost||!Workshop.spend(s,cost))return false;
    s.fleet[id]++;
    F.note(s,tools[id].name+'升到了 '+s.fleet[id]+' 级。');
    return true;
  }
  // 每段航行至多收一网。未抵达、过午夜、仓满都不改变当天的趟数。
  function land(s,b,day){
    if(s.place!=='coast'||!b?.arrived||!Number.isInteger(b.i)||!Sailing.stops[b.i])return {ok:false,reason:'invalid'};
    if(b.fished)return {ok:false,reason:'used'};
    if(day!==s.day)return {ok:false,reason:'day'};
    if(!left(s))return {ok:false,reason:'limit'};
    const n=size(s),pack={},main=F.seafood[b.i];
    // 礁边鲳鱼、海湾鲜虾、岛边梭子蟹。每一网总量固定，配比随当天的鱼群变化。
    for(let j=0;j<n;j++){
      const id=j<n/2?main:F.seafood[Math.floor(F.chance(s.day,1100+s.fleet.trips*30+j)*F.seafood.length)];
      pack[id]=(pack[id]||0)+1;
    }
    if(!Warehouse.room(s,pack)||Object.entries(pack).some(([id,qty])=>s.bag[id]+qty>100000000))return {ok:false,reason:'full'};
    for(const [id,qty] of Object.entries(pack))s.bag[id]+=qty;
    Warehouse.received(s,pack);
    s.fleet.trips++;b.fished=true;
    window.Ledger?.harvest(s,pack);
    F.record(s,'firstNet','在'+Sailing.stops[b.i].name+'收起第一网海鲜，浪花溅到了船舷上。');
    return {ok:true,n,pack};
  }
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
    const caption=s=>'今天还能捕 '+left(s)+' / '+trips(s)+' 趟 · 一网 '+size(s)+' 份';
    function seaGear(){
      const s=state();
      const rows=Object.entries(tools).map(([id,q])=>{
        const level=s.fleet[id],bill=q.costs[level-1];
        const effect=q.levels[level-1]+(bill?' → '+q.levels[level]:'')+' '+q.unit;
        const cost=bill?Object.entries(bill).map(([k,n])=>{
          const have=Workshop.amount(s,k);
          return '<span class="'+(have<n?'short':'')+'">'+Workshop.labels[k]+' '+have+' / '+n+'</span>';
        }).join(''):'';
        return '<section class="net-card">'+item(q.icon)+'<div><b>'+q.name+' · '+level+' 级</b><strong>'+effect+'</strong></div>'+
          (bill?'<div class="net-cost">'+cost+'</div>'+btn('seaImprove','升到 '+(level+1)+' 级','primary',id+'-'+level,!Workshop.afford(s,bill)):'<b>已满级</b>')+'</section>';
      }).join('');
      const where=F.seafood.map((id,i)=>'<span>'+item(id)+Sailing.stops[i].name+' · '+F.data[id].name+'</span>').join('');
      show('seaGear','船和渔网','<div class="net-count">'+caption(s)+'</div>'+rows+
        '<p>材料按可用 / 所需显示。升级不重置已捕趟数，谷里午夜恢复。</p>'+
        '<div class="net-fish">'+where+'</div>'+
        '<p>每到一站能撒一网。收网成功才算一趟，海鲜自动入库。沿途看风景不限次数。</p>'+
        controls(btn('sailing',Sailing.moored(s)?'回到帆船':'乘船出发','primary'),btn('warehouse','仓库'),btn('coast','回渡口','sub')),'wide-page net-page');
    }
    function seaImprove(key){
      const [id,level]=key.split('-'),s=state();
      if(!improve(s,id,+level)){seaGear();ui.flash('等级或材料变了，请重新确认。');return}
      ui.sync();seaGear();Nature.play('chop');ui.flash(tools[id].name+'已升到 '+s.fleet[id]+' 级。');
    }
    function coast(){
      const s=state(),sea=s.place==='coast';
      const trip=(id,pic,name,line,arg='')=>btn(id,item(pic)+'<span><b>'+name+'</b><small>'+line+'</small></span>','shore-card',arg);
      const lead='<div class="shore-post"><span>白帆渡口</span><small>'+F.clock(s)+'　·　'+F.skyName(s)+'</small></div>';
      show('coast','去看海吧',lead+'<div class="shore-days">'+
        trip('sailing','boat','帆船出海','到站撒网 · '+Sailing.count(s)+' / 3 枚航印')+
        trip('seaGear','castNet','船和渔网',caption(s))+
        trip('tide','shell','礁石赶海','找找水泡和闪光 · '+Tide.count(s)+' / 12')+
        trip('balcony','house','住进海景旅店','和'+html(s.dog)+'在阳台看晚霞')+
        trip('rare','cria','海岸伙伴',Rare.headline(s,'sea'),'sea')+
        trip('toMarket','hamper','去镇上卖货',Haul.left(s)?'还剩 '+Haul.left(s)+' 笔加成':'按正常价卖 · 不限次数','sell')+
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
    return {coast,seaGear:()=>here(seaGear),seaImprove,coastPhoto:()=>here(ui.photo),balcony:()=>here(balcony),sailing:()=>here(()=>Sailing.open(state(),ui)),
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
  window.Coast={create,restore,stay,actions,surf,lights,chime,trips,left,size,land,tools,improve};
})();

;
// 退潮后，三片礁洼都能慢慢逛。每圈的四个落点各记一位，跨天、旋屏都不重抽。
(() => {
  'use strict';
  const F=window.Farm;
  const pools=['暖沙洼','海草湾','月牙礁'];
  const pages=[
    ['朝霞扇贝','壳里的细沙冲干净了，留下一道道粉红色的褶。'],
    ['橙海星','有一条腕短了一截，末端刚长出一颗小尖。'],
    ['招潮蟹','把大钳子举过头顶，朝礁石那边打个招呼。'],
    ['小丑鱼','在海葵里露个脸，眨眼又钻了回去。'],
    ['青瓷螺','空壳摸起来凉凉的，旋纹里藏着一圈薄荷绿。'],
    ['小章鱼','从石缝里伸出一条腕，轻轻拉了一下你的手指。'],
    ['蓝纹海兔','背着两枚小耳朵，慢吞吞地爬过一片海藻。'],
    ['海马','尾巴绕着一根细海草，随着水流荡秋千。'],
    ['月白宝螺','翻到背面，有一条像月牙一样的细缝。空的。'],
    ['紫海胆','背上顶着一小片海草，像戴了顶遮阳帽。'],
    ['海月水母','伞边一收一放，水里开出了一朵粉色的花。'],
    ['寄居蟹','一只小钳子探了出来。原来这间小屋有人住。']
  ];
  const create=()=>({pool:0,rounds:[0,0,0],marks:[0,0,0],bell:0,best:0});
  const index=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
  const seen=(t,i)=>t.rounds[i>>2]>0||!!(t.marks[i>>2]&(1<<(i%4)));
  const shells=t=>pools.filter((_,p)=>seen(t,p*4)).length;
  const count=s=>s.tide?pages.filter((_,i)=>seen(s.tide,i)).length:0;
  const chime=s=>s.tide?.bell===1;
  function restore(raw){
    if(raw===undefined)return create();
    const three=(a,n)=>Array.isArray(a)&&a.length===3&&pools.every((_,i)=>index(a[i],n));
    if(!index(raw?.pool,3)||!three(raw.rounds,1000001)||!three(raw.marks,16)||
      !index(raw.bell,3)||raw.bell&&shells(raw)!==3||!index(raw.best,1000001)||
      raw.best&&(raw.best<6||count({tide:raw})<12))throw Error('赶海手册里有一页看不清了。');
    return {pool:raw.pool,rounds:raw.rounds.slice(),marks:raw.marks.slice(),bell:raw.bell,best:raw.best};
  }
  function find(s,i){
    const t=s.tide,p=t.pool;
    if(!index(i,12)||(i>>2)!==p||t.marks[p]&(1<<(i%4)))return false;
    const first=!seen(t,i);
    t.marks[p]|=1<<(i%4);
    if(first&&count(s)===12)F.note(s,'十二张潮池小画都收齐了。最后遇到的是'+pages[i][0]+'。');
    return true;
  }
  function again(s){
    const t=s.tide,p=t.pool;
    if(t.marks[p]!==15)return false;
    t.rounds[p]=Math.min(1000000,t.rounds[p]+1);t.marks[p]=0;
    return true;
  }
  function hang(s){
    const t=s.tide;
    if(shells(t)<3)return false;
    if(!t.bell)F.note(s,'把三片海滩的贝壳串在一起。小院起风的时候，也听得见海了。');
    t.bell=t.bell===1?2:1;
    return true;
  }
  function shuffle(a,r){
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(r()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  // 配对只在打开手册时临时摆牌，不限时。两张不同的牌留到下一次点击才扣下。
  function deal(s,r=Math.random){
    if(count(s)<12)return null;
    const six=shuffle(pages.map((_,i)=>i),r).slice(0,6);
    return {deck:shuffle(six.concat(six),r),pair:[],matched:[],turns:0};
  }
  function flip(s,game,i){
    if(!game||!index(i,12)||game.matched.includes(i)||game.pair.length===1&&game.pair[0]===i)return false;
    if(game.pair.length===2)game.pair=[];
    game.pair.push(i);
    if(game.pair.length===1)return true;
    game.turns++;
    if(game.deck[game.pair[0]]===game.deck[i]){
      game.matched.push(...game.pair);game.pair=[];
      if(game.matched.length===12&&game.turns<(s.tide.best||1000001))s.tide.best=game.turns;
    }
    return true;
  }
  // 潮池手绘小像。壳、活物和图鉴用同一套轮廓。
  const repeat=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('');
  const turn=(n,body)=>repeat(n,j=>'<g transform="rotate('+j*360/n+')">'+body+'</g>');
  const eyes=(x,y)=>[-x,x].map(k=>'<circle cx="'+k+'" cy="'+y+'" r="2.7" fill="#422b32" stroke="none"/><circle cx="'+(k-1)+'" cy="'+(y-1)+'" r=".95" fill="white" stroke="none"/>').join('');
  const ink=[
    '<path d="M-24 30L-19 7H19L24 30L0 26Z" fill="#e88f76"/><path d="M0 29Q-43 5-37-12Q-36-20-28-20Q-26-31-16-29Q-10-37 0-33Q12-37 16-29Q27-30 29-20Q39-18 37-9Q37 5 0 29Z" fill="#ffc29e"/>'+
      repeat(5,j=>'<path transform="rotate('+(j-2)*16+' 0 29)" d="M0 28Q-3-8-6-26Q0-33 6-26Q1-4 0 28" fill="#f08873" stroke="#fff0ba" stroke-width="2.6"/>')+
      '<path d="M-33-2Q0-22 33-2M-24 11Q0 0 24 11" stroke="#ffedd1" opacity=".8" fill="none"/>',
    turn(5,'<path d="M-17-13Q-9-14-5-35Q0-48 6-32Q9-16 17-13L0 4Z" fill="#f58147" stroke="none"/><path d="M-14-17Q-8-19-4-36Q0-45 5-33Q8-19 14-17" fill="none"/><path d="M0-33V-7" stroke="#ffe5a0" stroke-width="4" stroke-dasharray="1 7"/>')+
      '<circle r="6" fill="#ffcf6f" stroke="#fff0b6"/>',
    '<path d="M-16 0L-30 3L-36 10M-18 7L-30 15L-31 23M-16 16L-23 20L-25 28M16 0L30 3L36 10M18 7L30 15L31 23M16 16L23 20L25 28" stroke-width="4" stroke="#9f4736" fill="none"/>'+
      '<path d="M-18 1Q-48-4-34-31L-27-19L-18-30Q-7-18-24-10L-9 0M16 0Q42-5 34-22L29-14L23-21Q14-11 25-7L14-2" fill="#f0533e"/><ellipse cy="8" rx="22" ry="15" fill="#ff9361"/><path d="M-12 16Q0 23 12 16" stroke="#ffd59a" fill="none" stroke-width="5"/><g fill="#fff8dc"><circle cx="-9" cy="-6" r="6"/><circle cx="9" cy="-6" r="6"/></g>'+eyes(9,-6),
    '<path d="M-16-11Q-8-34 15-18L18-7M-12 10Q6 35 17 12M17 0L39-15Q46 4 38 15Z" fill="#fb8a28" stroke-width="3.3"/><path d="M-39 1Q-24-31 12-14L27 0Q4 19-19 17Q-35 13-39 1Z" fill="#ff8934"/>'+
      '<path d="M-19-15Q-9-1-17 17L-8 17Q3 0-10-18ZM3-17Q13 0 4 12L12 9Q21 0 12-14Z" fill="#fffbea"/><circle cx="-26" cy="-3" r="5" fill="#ffefc3"/><circle cx="-26" cy="-3" r="2.5"/>',
    '<path d="M-31 8Q-35-20-11-31Q16-43 32-16Q49 20 16 32Q0 37-7 24L-28 35L-24 20Z" fill="#88d8cc"/><path d="M-23 18C-55-36 36-56 32-4S-29 30-17-5S28-17 17 3Q8 18-1 4Q-7-10 7-6" stroke="#417f76" stroke-width="6" fill="none"/><path d="M-23 11Q-35-23-2-27M-16 8Q-5 22 12 15" stroke="#fff2c5" stroke-width="5" fill="none"/>',
    '<path d="M-18 0C-44-6-30 25-41 11Q-40 38-17 14Q-21 39-35 26Q-27 44-8 25Q-1 44 8 25Q26 43 34 26Q19 37 18 14Q42 37 40 11C30 25 41-7 18 0C47-50-49-49-18 0Z" fill="#ed806d"/><path d="M-18-19Q-11-31 3-28" fill="none" stroke="#ffcc9f" stroke-width="6"/><ellipse rx="5" ry="6" cy="7" fill="#ffc694"/><circle cy="7" r="2"/>'+eyes(12,-5),
    '<path d="M-14-2L-31-18L-26-1L-40-8L-30 14L-35 20L-9 18M14-2L31-18L26-1L40-8L30 14L35 20L9 18" fill="#80cfef"/><path d="M-13-14Q-33-44-16-33L-6-18H6L16-33Q33-44 13-14Q30 13 0 36Q-30 13-13-14Z" fill="#fffbdf"/><path d="M0 8L0 25M-10 6L-7 17M10 6L7 17" stroke-width="5" stroke="#319dca"/>'+eyes(8,-6),
    '<path d="M9-11L26-8L23-2L31 2L23 15L9 8" fill="#ffa942"/><path d="M-30-15L-18-23Q-17-37-1-33L1-40L7-33L13-39L14-29Q30-23 13-8Q-5 4 14 16Q26 32 6 39Q-14 42-16 29Q-14 17-4 23Q-10 31 1 29C11 21-32 15-14-14L-28-9Z" fill="#ffc655"/><path d="M-9-7Q-15 10 4 19" fill="none" stroke="#fff3bc" stroke-width="6"/><circle cx="-6" cy="-24" r="3"/>',
    '<g transform="rotate(26)"><path d="M0-36C36-41 39 30 7 34Q0 32-4 36C-37 32-38-41 0-36Z" fill="#fffbe9"/><path d="M1-35Q15-22 1-3Q-10 16 5 32" stroke="#d3a584" stroke-width="5" fill="none"/><path d="M-6-28H11M-3-20H15M-3-12H14M-8-4H10M-12 4H6M-13 12H5M-11 20H7M-6 28H10" stroke="#e7c1a4"/><path d="M-15-17Q-25 0-14 17" stroke="#eadbe6" stroke-width="5" fill="none"/></g>',
    turn(21,'<path d="M-4-10L0-40L5-17L6-34L10-15" fill="#714789" stroke="#482c5b"/>')+'<circle r="23" fill="#714789" stroke="none"/>'+turn(7,'<circle cy="-16" r="3" fill="#d7a3ce" stroke="none"/><circle cy="-8" r="1.8" fill="#f3d9b7" stroke="none"/>'),
    repeat(5,j=>'<path transform="translate('+(j-2)*11+' 0)" d="M0-2C15 16-13 17 2 '+(j%2?28:37)+'" stroke="#f9cfc4" stroke-width="4" fill="none"/>')+
      '<path d="M-34 0C-34-46 34-46 34 0Q25 10 17 2Q9 10 0 2Q-9 10-17 2Q-25 10-34 0Z" fill="#ffadb9" stroke="#c26b86"/><path d="M-25-12Q-13-34 5-25M-16-9L-14-13M16-9L14-13M0-11V-17" stroke="#ffebda" stroke-width="5" fill="none"/>',
    '<path d="M-2 16L21 27L18 19L38 24L26 4L36-3L31-18L26-11L22-18Q11-4 22 0L5 6" fill="#fe9a57"/><path d="M-35 11Q-21-35 1-27Q23-21 13 15L-11 24Z" fill="#f3bf89"/><path d="M-31 5Q-20 17-15 17Q-30-6-9-14Q7-24 5-4Q0 10-6-1" stroke="#ad6149" stroke-width="4" fill="none"/><g transform="translate(6 8)"><ellipse rx="14" ry="11" fill="#ff9762"/>'+eyes(6,-3)+'</g>'
  ];
  const picture=i=>'<svg viewBox="-46 -46 92 92" aria-hidden="true" stroke="#734134" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">'+ink[i]+'</svg>';

  function random(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  const tau=2*Math.PI;
  const {min,max,sin,cos}=Math;
  const colours=[
    ['#eac690','#0c6d82','#4ac8c2','#b2e8c6','#67555b','#bf916d','#578939'],
    ['#dfc88f','#145b61','#47b598','#ace1ad','#354751','#9c9871','#417b38'],
    ['#dbbfaa','#193d74','#468eaf','#96e8df','#3d374e','#918697','#156563']
  ];
  function paint(canvas,p){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const d=min(2,window.devicePixelRatio||1,Math.sqrt(2400000/w/h));
    canvas.width=Math.ceil(w*d);canvas.height=Math.ceil(h*d);
    const c=canvas.getContext('2d',{alpha:false}),r=random(1578+p),u=Math.sqrt(w*h/600000);
    c.setTransform(d,0,0,d,0,0);c.lineCap='round';c.lineJoin='round';
    const [sand,deep,sea,lagoon,slate,rock,leaf]=colours[p];
    function dot(x,y,dx,dy,colour,angle=0){
      c.beginPath();c.ellipse(x,y,dx,dy,angle,0,tau);c.fillStyle=colour;c.fill();
    }
    function fade(x,y,X,Y,stops){
      const g=c.createLinearGradient(x,y,X,Y);
      stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
      return g;
    }
    c.fillStyle=fade(0,h,w,0,[sand,'#ffeaaf',sand]);
    c.fillRect(0,0,w,h);
    for(let j=0;j<2400;j++)dot(w*r(),h*r(),u*r()*3,u*r()*2,j%2?'#fff3d0ac':'#a567514e');
    const shore=a=>1+.06*cos(a*5+1+p)+.025*sin(a*4+p)+.033*sin(a*11)+.017*cos(a*18-p)+.008*sin(a*39);
    const edge=(a,k)=>[w*(.5+.493*cos(a)*k*shore(a)),h*(.512+.515*sin(a)*k*shore(a))];
    function ring(k,fill){
      c.beginPath();
      for(let i=0;i<540;i++)c.lineTo(...edge(i*tau/540,k));
      c.closePath();c.fillStyle=fill;c.fill();
    }
    ring(1.03,'#b5917288');ring(1.012,'#ffffdd');
    ring(1,fade(w*.09,h*.18,w*.9,h*.9,[lagoon,sea,deep,sea]));
    c.save();c.clip();
    const g=c.createRadialGradient(0,0,.14,0,0,1);
    g.addColorStop(0,'#00103600');g.addColorStop(.76,'#00254518');g.addColorStop(.946,'#b8ffdb69');g.addColorStop(1,'#eff9d7ab');
    c.save();c.translate(w/2,h/2);c.scale(w/2,h/2);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    // 水面折射，两层错开的网纹下能看见细沙、卵石和海草。
    for(let i=0;i<550;i++){
      const x=w*r(),y=h*r(),a=r()*28*u;
      dot(x,y,a,a*.45,i%3?'#0039400a':'#ecfbc514',-.4);
    }
    for(let i=0;i<42;i++){
      const x=w*r(),y=h*r(),a=15*u;
      for(let j=0;j<9;j++){
        const X=x+(r()-.5)*a*4,Y=y+(r()-.5)*a*3,R=a*(.14+.6*r());
        dot(X,Y+2*u,R,.7*R,'#16435136');
        dot(X,Y,R,.67*R,j%3?'#14576442':'#dcf5cd49');
      }
    }
    for(let j=0;j<120;j++){
      const [x,y]=edge(r()*tau,.8+r()*.2),a=r()*65*u;
      c.save();c.translate(x,y);c.rotate(Math.atan2(h/2-y,w/2-x)+r()-.5);
      for(let k=0;k<5;k++){
        const l=(.55+r())*a;
        c.rotate(.26);c.beginPath();c.moveTo(0,0);
        c.bezierCurveTo(l*.22,-l*.42,l*.72,.21*l,l,-.12*l);
        c.bezierCurveTo(.7*l,.38*l,.31*l,-l*.16,0,0);
        c.fillStyle=k%2?'#16666180':'#b9e49361';c.fill();
      }
      c.restore();
    }
    for(let k=0;k<2;k++){
      const size=u*(k?51:77);
      let row;
      for(let y=-2*size;y<h+2*size;y+=size*.71){
        const line=[];
        for(let x=-1.5*size;x<w+2*size;x+=size){
          const a=x+size*(r()-.5),b=y+.61*size*(r()-.5),j=line.length;
          line.push([a,b]);
          for(const v of [line[j-1],row?.[j]])if(v){
            c.beginPath();c.moveTo(a,b);
            c.quadraticCurveTo((v[0]+a)/2+(.5-r())*size*.77,(v[1]+b)/2+(.5-r())*size*.7,...v);
            c.strokeStyle=r()>.6?'#c0fcf52a':'#e7ffb815';c.lineWidth=(k?2:3)*u;c.stroke();
          }
        }
        row=line;
      }
    }
    for(let i=0;i<580;i++){
      const x=r()*w,y=r()*h;
      dot(x,y,u*(1+17*r()**4),u*(r()+.33),i%4?'#ddfff069':'#124a5b48',-.11);
    }
    c.restore();
    for(let j=0;j<1200;j++){
      const [x,y]=edge(tau*r(),.94+r()*.09),a=r()*r()*6*u;
      dot(x,y,a,a*.8,'#ffffecaf');
    }
    function stone(x,y,a){
      c.save();c.translate(x,y);c.rotate(r()-.5);c.scale(a,a*.83);
      dot(0,.39,1.25,.96,'#22373f5c');
      dot(0,.69,1.07,.68,'#dcffeca8');
      c.beginPath();c.moveTo(-.95,-.3);c.lineTo(-.61,-.86);c.lineTo(.25,-1);c.lineTo(.85,-.54);
      c.lineTo(1,.36);c.lineTo(.58,.76);c.lineTo(-.32,1);c.lineTo(-1,.35);c.closePath();
      c.fillStyle=fade(0,-1,0,1,[rock,slate]);c.fill();c.clip();
      c.beginPath();c.moveTo(-1,-.22);c.lineTo(.14,.35);c.lineTo(.89,-.28);c.lineTo(.49,-1.5);c.lineTo(-1,-1.3);
      c.fillStyle=rock;c.fill();c.beginPath();c.moveTo(-.95,-.25);c.lineTo(-.57,-.8);c.lineTo(.29,-.94);
      c.strokeStyle='#ffefb896';c.lineWidth=.13;c.stroke();
      for(let i=0;i<29;i++)dot(r()*2-1,r()*2-1,r()*.1,r()*.08,i%2?'#ffd8af4b':'#290e2f47');
      c.restore();
    }
    for(let j=0;j<18;j++){
      const a=tau*j/18;
      if(sin(a*3+p)>.36)continue;
      for(let i=0;i<9;i++){
        const [x,y]=edge(a+(r()-.5)*.38,.93+.15*r());
        stone(x,y,(13+64*r()**3)*u);
      }
      for(let i=0;i<4;i++){
        const [x,y]=edge(a+(r()-.5)*.27,.93+.13*r());
        for(let k=0;k<14;k++){
          const angle=r()*tau,l=u*(6+r()*15);
          dot(x+cos(angle)*l,y+sin(angle)*l,l,l*.32,k%2?leaf:'#aeb457',angle);
        }
        dot(x,y,4*u,4*u,'#f7c166');
      }
    }
  }

  const ripple='<b></b><b></b><b></b>';
  const sparkle='<svg viewBox="-48 -48 96 96" aria-hidden="true"><path d="M0-41Q2-3 28 0Q2 1 0 42Q-2 2-28 0Q-2-2 0-41" fill="#fff9bd"/><path d="M24-33L26-26L31-24L26-22L24-15L22-22L17-24L22-26Z" fill="white"/></svg>';
  const button=(id,label)=>'<button data-tide="'+id+'">'+label+'</button>';
  const body='<div class="tide-window"><canvas aria-hidden="true"></canvas><div class="tide-light" aria-hidden="true"></div>'+
    '<div class="tide-coast"><div class="tide-head"><span>潮池赶海</span>'+button('book','赶海手册')+button('chime','贝壳风铃')+'</div>'+
    '<div class="tide-shore"></div><div class="tide-bottom"><div class="tide-story"><div aria-live="polite"></div>'+
    button('keep','')+button('again','再找一圈')+'</div><nav aria-label="选择潮池">'+
    pools.map((a,p)=>'<button data-pool="'+p+'">'+a+'</button>').join('')+'</nav></div></div>'+
    '<div class="tide-album" hidden><div class="tide-leaf"><div class="tide-caption"></div><div class="tide-cards"></div>'+
    '<div class="tide-end"><div aria-live="polite"></div>'+button('deal','贝壳翻翻乐')+button('back','回潮池')+'</div></div></div></div>';
  function open(s,{show,save}){
    const t=s.tide??=create();
    show('tide','潮池赶海',body,'tide-page');
    const panel=document.querySelector('#panel'),$=q=>panel.querySelector(q);
    const root=$('.tide-window'),shore=$('.tide-shore'),coast=$('.tide-coast'),book=$('.tide-album'),cards=$('.tide-cards');
    const story=$('.tide-story div'),end=$('.tide-end div'),cmd=k=>$('[data-tide="'+k+'"]');
    const sound=id=>window.Nature?.play(id);
    let looking=-1,game=null;
    function display(msg=''){
      const p=t.pool,n=shells(t),done=t.marks[p]===15;
      const r=random(27+t.rounds[p]*739+p*311);
      const spots=shuffle([[27,27],[68,24],[32,74],[73,68]],r);
      shore.innerHTML=spots.map(([x,y],j)=>{
        const i=4*p+j,known=!!(t.marks[p]&(1<<j)),active=i===looking;
        const name=active||known?pages[i][0]:j?'冒泡的地方':'沙里的闪光';
        const style='left:'+(x+r()*6-3)+'%;top:'+(y+r()*8-4)+'%;--delay:-'+r()*4+'s';
        return '<button data-find="'+i+'" aria-label="'+name+(known?'，已经画过了':'')+'" aria-pressed="'+active+'" class="'+
          (active?'uncovered':known?'sketched':j?'bubbles':'glint')+'" style="'+style+'"><span>'+picture(i)+'</span>'+
          (active||known?'':'<i>'+(j?ripple:sparkle)+'</i>')+'</button>';
      }).join('');
      cmd('book').textContent='手册 '+count(s)+'/12';
      cmd('chime').textContent=t.bell===1?'摘下风铃':t.bell===2?'挂上风铃':n===3?'串风铃':'风铃 '+n+'/3';
      cmd('chime').classList.toggle('ready',n===3&&!t.bell);
      const active=looking!==-1,known=active&&!!(t.marks[p]&(1<<(looking%4)));
      cmd('keep').hidden=!active;cmd('again').hidden=active||!done;
      cmd('keep').textContent=known?'看好了':looking%4?'放回潮池':'收进贝壳盒';
      story.innerHTML=active?'<b>'+pages[looking][0]+'</b>'+pages[looking][1]:
        msg||(!t.bell&&n===3?'三枚空壳都在了，点上面串风铃。':done?count(s)===12?'小画收齐了，翻开手册玩翻翻乐吧。':'这一洼看完了，去旁边走走吧。':
          '点水泡看小动物，点闪光捡空贝壳。');
      root.querySelectorAll('[data-pool]').forEach((el,j)=>{
        el.setAttribute('aria-current',String(j===p));
        el.innerHTML=pools[j]+(seen(t,j*4)?picture(j*4):'');
      });
    }
    function gallery(isGame){
      coast.hidden=true;book.hidden=false;
      game=isGame?deal(s):null;
      $('.tide-caption').textContent=game?'贝壳翻翻乐':'潮池手册　·　'+count(s)+' / 12';
      cmd('back').textContent=game?'回手册':'回潮池';
      cmd('deal').hidden=count(s)<12;
      cmd('deal').textContent=game?'重新发牌':'贝壳翻翻乐';
      cards.classList.toggle('pairs',!!game);
      if(game)faces();
      else{
        cards.innerHTML=pages.map(([name],i)=>'<div>'+(seen(t,i)?picture(i)+name:
          '<span>?</span>'+pools[i>>2])+'</div>').join('');
        end.textContent=count(s)<12?'收齐十二幅小画，就能玩贝壳翻翻乐了。':
          t.best?'翻翻乐最好成绩　'+t.best+' 轮':'一天的海风，都装进这本册子了。';
      }
    }
    function faces(){
      const {deck,pair,matched,turns}=game;
      const complete=matched.length===12;
      cards.innerHTML=deck.map((a,i)=>{
        const hit=matched.includes(i),on=hit||pair.includes(i);
        return '<button data-flip="'+i+'" aria-label="第 '+(i+1)+' 张，'+(on?pages[a][0]:'翻开')+'" '+(hit?'disabled':'')+'>'+
          (on?picture(a):'<span>?</span>')+'</button>';
      }).join('');
      end.textContent=complete?'配齐了！这次 '+turns+' 轮，最好 '+t.best+' 轮。':
        !turns?'翻两张一样的小画，看看几轮能配齐。':
        '第 '+turns+' 轮　·　配成 '+matched.length/2+' / 6 对';
    }
    function back(){
      if(game){gallery(false);cmd('deal').focus();return}
      book.hidden=true;coast.hidden=false;cmd('book').focus();
    }
    function key(e){
      if(e.key==='Escape'&&!book.hidden){e.stopPropagation();e.preventDefault();back()}
    }
    function click(e){
      const el=e.target.closest('button');
      if(!el||!root.contains(el))return;
      const focus=target=>{if(e.detail===0)target?.focus({preventScroll:true})};
      const {pool,find:id,flip:card,tide}=el.dataset;
      if(card!==undefined){
        if(!flip(s,game,+card))return;
        faces();
        const done=game.matched.length===12;
        if(done)save();
        sound(done?'bell':'nibble');
        focus(done?cmd('deal'):cards.children[+card].disabled?cards.querySelector('button:enabled'):cards.children[+card]);
        return;
      }
      if(tide==='back'){back();return}
      if(tide==='book'||tide==='deal'){
        gallery(tide==='deal');focus(game?cards.firstElementChild:cmd('back'));return;
      }
      if(pool!==undefined){
        t.pool=+pool;looking=-1;
        paint($('canvas'),t.pool);display();save();sound('nibble');return;
      }
      if(id!==undefined){
        looking=+id;display();sound('nibble');focus(cmd('keep'));return;
      }
      if(tide==='keep'){
        const old=looking,fresh=find(s,old);
        looking=-1;display(fresh&&old%4&&t.marks[t.pool]!==15?'画好了。'+pages[old][0]+'还住在这里。':'');
        if(fresh){save();sound(old%4?'nibble':'bell')}
        focus(shore.querySelector('.glint,.bubbles')||cmd('again'));
      }else if(tide==='again'){
        if(!again(s))return;
        display('浪花又送来了几位老朋友。');save();sound('nibble');focus(shore.firstElementChild);
      }else if(tide==='chime'){
        looking=-1;
        if(!hang(s)){
          display('还缺'+pools.filter((_,p)=>!seen(t,p*4)).join('、')+'的空壳，找找水里的闪光吧。');return;
        }
        display(chime(s)?'贝壳风铃挂到小院里了。':'风铃收进了贝壳盒，想挂时再取出来。');
        save();sound('bell');
      }
    }
    const resize=new ResizeObserver(()=>paint($('canvas'),t.pool));
    const cleanup=new MutationObserver(()=>{
      if(root.isConnected)return;
      resize.disconnect();cleanup.disconnect();panel.removeEventListener('keydown',key);panel.removeEventListener('click',click);
    });
    root.querySelector('.tide-light').innerHTML=repeat(24,i=>'<b style="left:'+(9+i*19.43%82)+'%;top:'+(13+i*12.41%74)+'%;animation-delay:-'+i*.73+'s"></b>');
    display();resize.observe(root);cleanup.observe(panel,{childList:true});
    panel.addEventListener('click',click);panel.addEventListener('keydown',key);
  }
  window.Tide={create,restore,open,chime,count,find,again,hang,deal,flip,pools,pages};
})();

;
// 白帆出海。靠岸盖航印，自己撒网并把海鲜收进仓库才算一趟海捕。
(() => {
  'use strict';
  const F=window.Farm,{min,max,sin,cos,abs,PI}=Math;
  const stops=[
    {name:'燕尾礁',mark:'海燕',lane:.14,story:'礁石分成了两岔。两只海燕一前一后，钻过了石拱门。'},
    {name:'鲸背湾',mark:'鲸尾',lane:.87,story:'大鲸刚换过气，身后又冒出一小股水雾。'},
    {name:'晚灯岛',mark:'灯塔',lane:.35,story:'灯塔亮了。船头的那盏小铜灯也跟着亮了。'}
  ];
  const create=()=>({marks:0});
  function restore(raw){
    if(raw===undefined)return create();
    if(!Number.isInteger(raw?.marks)||raw.marks<0||raw.marks>stops.length)throw Error('航海纪念章不完整。');
    return {marks:raw.marks};
  }
  const count=s=>s.sailing?.marks||0;
  // 暂时去仓库腾地方或去看渔具，船仍在当前浮标。关掉面板就松缆，不写进存档。
  const tied=new WeakMap();
  const moored=s=>s?.place==='coast'&&tied.has(s);
  const leave=s=>tied.delete(s);
  const clamp=x=>min(1,max(0,x));
  function launch(i){
    if(!Number.isInteger(i)||!stops[i])throw Error('没有找到这条航线。');
    const y=stops[i-1]?.lane??.72;
    return {i,y,aim:y,v:0,way:0,speed:0,arrived:false};
  }
  // 舵只改变目标水道。帆船有惯性，错过浮标时减速等人，不会冲出航线。
  function steer(b,y){
    if(!b.arrived&&Number.isFinite(y))b.aim=clamp(y);
  }
  function sail(b,dt){
    if(b.arrived||!Number.isFinite(dt)||dt<=0)return false;
    // 低帧率时把较长的一帧切成小步，避免顺风航行时间随帧率拉长。
    if(dt>.08){
      const elapsed=min(dt,.5),parts=Math.ceil(elapsed/.06);
      for(let i=0;i<parts;i++)if(sail(b,elapsed/parts))return true;
      return false;
    }
    const q=stops[b.i];
    b.v+=((b.aim-b.y)*18-b.v*7)*dt;
    b.y=clamp(b.y+b.v*dt);
    b.speed+=(min(1,(1-b.way)*5)-b.speed)*min(1,dt*4.5);
    b.way=clamp(b.way+b.speed*dt*.235);
    if(b.way<.97||abs(b.y-q.lane)>.14)return false;
    b.arrived=true;b.way=1;b.v=b.speed=0;
    return true;
  }
  function stamp(s,b){
    if(!b.arrived||count(s)!==b.i||!stops[b.i])return false;
    const q=stops[b.i];
    s.sailing.marks++;
    F.note(s,'和'+s.dog+'乘白帆船到了'+q.name+'，盖下「'+q.mark+'」航印。'+q.story);
    return true;
  }

  const tau=2*PI;
  const ink='#412f31',flax='#ffefb6';
  function seed(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
  function fade(c,top,bottom,...colors){
    const g=c.createLinearGradient(0,top,0,bottom);
    colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a));
    return g;
  }
  function dot(c,x,y,w,h,color){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();
  }
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  const paths=new Map();
  function pen(c,d,fill,stroke,width=1){
    if(!paths.has(d))paths.set(d,new Path2D(d));
    const p=paths.get(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
  }
  function line(c,x,y,x1,y1,color,size=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineWidth=size;c.strokeStyle=color;c.stroke();
  }
  // 把水彩底色、积云和远山留在一张底图上，转动设备也不会重新抽取云的位置。
  function horizon(c,w,h,u){
    const r=seed(3209),Y=.435*h,X=w*.63,R=min(.071*w,.083*h);
    c.fillStyle=fade(c,0,Y,'#386e9c','#73b9cc','#ffe1ad','#ff9971');c.fillRect(0,0,w,Y+1);
    glow(c,X,Y*.88,h*.58,'#ffb75cbd');
    for(let a=0;a<30;a++){
      const x=w*r(),y=h*(.04+r()*.34),v=u*(.16+r()**2),l=94*v;
      dot(c,x,y,l,2*v,'#fff4ca66');
      const p=fade(c,y-46*v,y,'#fff9da','#ffc18f','#be828c');
      c.globalAlpha=.58;
      for(let i=0;i<30;i++){
        const k=r()*2-1,t=(1-abs(k))*(.6+r()*.9);
        dot(c,x+l*k*.83,y-v*13*t,4*v+l*.24*t,1+v*12*t,p);
      }
      c.globalAlpha=1;
      for(let i=0;i<11;i++)dot(c,x+(r()-.5)*l,y+v*8*r(),l*.6*r(),.5+v*.55,'#ffefbd95');
    }
    glow(c,X,Y*.77,R*3.6,'#ffe576df');
    dot(c,X,Y*.77,R,R,'#fffbcf');
    for(let i=0;i<55;i++){
      dot(c,w*r(),Y*(.72+r()*.29),w*r()*.072,r()*u*1.7,'#ffedc379');
    }
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(0,Y);
      for(let i=0;i<=680;i++){
        const x=i/680,a=clamp(abs(x-.63)*3.6-.3);
        const y=.1-j*.03+.021*sin(18*x+j*2)+.01*sin(55*x-j*2)+.004*sin(128*x+j)+r()*.005;
        c.lineTo(x*w,Y-h*y*a);
      }
      c.lineTo(w,Y);
      c.fillStyle=['#b88189','#906c82','#575873'][j];c.fill();
    }
    c.fillStyle=fade(c,Y,h,'#eba579','#53aab0','#2e8f9a','#246f82','#123d60');
    c.fillRect(0,Y,w,h-Y);
    for(let i=0;i<w*5;i++){
      const x=r()*w,v=r(),y=Y+(h-Y)*v;
      dot(c,x,y,(1+r()**2*26)*(v+.24)*u,.25+r()*(.3+v)*u,i%3?'#0d466226':'#fdf0ce45');
    }
    // 近处的亮色宽些，靠近地平线的波纹短而密。
    for(let i=0;i<1200;i++){
      const v=r()**2,x=X+(r()+r()-1)*(.05+v*.2)*w;
      c.globalAlpha=(1-v)*.78;
      dot(c,x,Y+v*(h-Y),u*(1+r()**2*28),.25+r()*u*(1.5+v),i%3?'#ffd483':'#fffbd4');
    }
    c.globalAlpha=1;
    for(let i=0;i<min(46000,w*h*.04);i++)dot(c,r()*w,r()*h,.4,.4,i%2?'#39285916':'#fffded31');
  }
  function island(c,x,y,d,i,t){
    c.save();c.translate(x,y);c.scale(d,d);
    dot(c,0,0,157,7,'#ffeeac9e');dot(c,0,2,144,5,'#25425573');
    if(i===0){
      pen(c,'M-146 0L-127 -15L-101 -23L-85 -65L-65 -74L-54 -90L-9 -99L12 -95L31 -107L61 -99L74 -59L88 -51L96 -20L123 -13L140 0L45 0C53 -29 16 -72 -20 -52Q-41 -41 -41 0Z','#5b4d68');
      pen(c,'M-146 0L-127 -15L-101 -23L-85 -65L-65 -74L-54 -90L-9 -99L12 -95L31 -107L40 -99L5 -77L-35 -68L-67 -13Z','#ae6f68');
      pen(c,'M-85 -65L-57 -92L-8 -102L9 -98L33 -111L59 -102L34 -94L19 -95L-43 -77Z','#6e7350');
      pen(c,'M-100 -23L-64 -42L-79 -21L-68 -24L-91 -8Z M61 -84L77 -48L68 -52L86 -17L58 -44Z','#e09263');
    }else{
      pen(c,'M-149 0L-119 -18L-71 -26L-31 -47L14 -48L67 -34L81 -27L114 -21L151 0Z','#564562');
      pen(c,'M-141 -2L-90 -28L-49 -34L-23 -49L41 -45L-5 -40L-28 -24L-77 -18Z','#c17d5d');
      pen(c,'M-96 -27Q-25 -70 96 -27L58 -22Q0 -40 -96 -27','#47593e');
      for(let j=0;j<8;j++){
        c.save();c.translate(42+j*8,-30+j);c.scale(1,.65+sin(j*2)*.22);
        pen(c,'M0 -70L-9 -39H-5L-15 -18L-9 -21L-21 3L19 4L8 -22L14 -18L5 -40L9 -36Z','#373e41');
        c.restore();
      }
      pen(c,'M-19 -45L-11 -153H15L23 -45Z','#ffdfa5',ink,2);
      pen(c,'M-13 -131H16L18 -106H-15Z M-16 -87H19L21 -63H-17Z','#cc5137');
      pen(c,'M1 -150L15 -151L24 -45L8 -46Z','#5e37576b');
      pen(c,'M-19 -151H23V-157H-19Z M-17 -179H20L3 -194Z M-13 -155V-180H16V-155Z M-4 -45V-54Q2 -61 7 -54V-45Z','#423243',ink,2);
      pen(c,'M-9 -176H11V-159H-9Z','#fffabe');
      glow(c,0,-166,34+9*sin(t*2),'#ffcd65df');
      pen(c,'M-71 -29V-59H-38V-30Z','#e0a875',ink,2);
      pen(c,'M-81 -56L-61 -78L-46 -75L-31 -56Z','#9f3e37',ink,2);
      dot(c,-60,-45,5,6,'#ffef98');
    }
    for(let j=0;j<20;j++){
      const x=90*sin(j*2)+cos(t+j)*6;
      line(c,x,j*1.85,x+42-j,j*1.85,j%3?'#60466269':'#ffebb17a',1+j*.07);
    }
    c.restore();
  }
  function whales(c,x,y,d,t){
    // 鳍叶扭动，鼓起的背脊在同一条水线下起伏。水雾由成束小水滴沿抛物线散开。
    c.save();c.translate(x,y);c.scale(d,d);
    for(let a=0;a<2;a++){
      const k=t+a*1.8,bob=8+sin(k*1.55)*10;
      c.save();c.translate(a?-93:24,a?45:0);c.scale(a?.51:1,a?.51:1);
      dot(c,0,3,122,9,'#1442626e');
      c.save();c.beginPath();c.rect(-200,-200,400,200);c.clip();
      c.translate(0,bob);
      c.save();c.translate(86,-5);c.rotate(sin(k*1.55)*.35);
      pen(c,'M-20 -6Q30 -15 36 -42Q19 -33 3 -64Q39 -58 46 -48Q64 -61 88 -57Q75 -38 50 -37L32 5Z','#214468','#234056',1.6);
      c.restore();
      pen(c,'M-116 -4C-128 -57 -51 -62 7 -48Q25 -49 41 -62L36 -41Q67 -20 109 -21L99 10C43 22 -51 45 -116 -4Z',
        fade(c,-58,16,'#629599','#274b6a','#153855'),'#203d5a',2.2);
      pen(c,'M-113 -18Q-99 -52 -37 -51Q-96 -46 -113 -18Z M-30 -49L17 -42L10 -46Z','#fbdda8');
      pen(c,'M-117 -11Q-73 16 -58 -9Q-55 2 -53 15L-106 16Z','#b7dfcf');
      dot(c,-70,-17,3,3,ink);dot(c,-71,-18,1.2,1.2,'#fff8ce');
      const phase=(k%4)/2.1;
      if(phase<1){
        const r=seed(135);
        for(let j=0;j<92;j++){
          const z=phase-r()*.32,vy=250+r()*101,vx=(r()-.5)*120;
          if(z<0)continue;
          const yy=-52-z*vy+z*z*315;
          if(yy<-44)dot(c,-39+vx*z,yy,1+r()*2,1+r()*3,'#fffadca1');
        }
      }
      c.restore();
      for(let j=0;j<10;j++)dot(c,cos(k+j)*99,j*1.3,14,1+j*.1,'#fffdd798');
      c.restore();
    }
    c.restore();
  }
  function vessel(c,s,x,y,d,t,b){
    const roll=.035*sin(2.27*t)+.018*cos(3.3*t)+b.v*.048;
    c.save();c.translate(x,y);c.scale(d,d);
    dot(c,0,0,102,10,'#16435681');
    for(let j=0;j<26;j++){
      const xx=sin(j*.83+t*2)*(4+j*.37),v=j*3;
      line(c,xx-73+j*2,v,xx+64-j*2,v,j<9?'#6f393774':'#ffc17c47',1.9);
    }
    c.save();c.rotate(roll);
    pen(c,'M-101 -33Q-21 -12 105 -39L69 -1L-82 -2Z','#623324',ink,2);
    pen(c,'M-7 -20L-3 -193H1L1 -23Z','#885335',ink,1.5);
    pen(c,'M-93 -34L-2 -187L98 -36M-67 -33L-53 -71M81 -36L57 -65',null,'#53352f',1.2);
    // 帆脚系在横桁上，帆腹随风鼓起，帆顶仍留在桅杆旁。
    c.save();c.translate(-6,-70);c.scale(1+.018*sin(t*3),1);c.translate(6,70);
    pen(c,'M-7 -181Q-83 -116 -80 -71L-8 -65Q-14 -117 -7 -181Z',
      fade(c,-165,-69,'#fffde3','#fff5c8','#f4bd73'),'#854d37',1.8);
    pen(c,'M-78 -88Q-53 -80 -9 -83L-9 -76Q-42 -74 -80 -82Z M-49 -138Q-34 -133 -9 -132L-9 -126Q-34 -125 -54 -133Z','#ca5440');
    pen(c,'M-15 -169Q-39 -124 -34 -75 M-28 -154Q-55 -112 -53 -84',null,'#a865484f',1.2);
    pen(c,'M-4 -64L-86 -71',null,'#664334',3);
    pen(c,'M5 -172Q69 -110 79 -72Q47 -77 6 -62Q32 -109 5 -172Z','#eb8a58','#914337',1.6);
    pen(c,'M12 -156Q61 -105 72 -79Q48 -85 18 -74Q34 -107 12 -156Z','#ffdc93');
    c.restore();
    c.save();c.translate(-2,-190);c.rotate(.12*sin(t*4));
    pen(c,'M0 0Q15 7 41 6L30 12L37 18Q12 14 0 15Z','#d84d36','#913932');
    c.restore();
    dot(c,-2,-194,3.5,3.5,'#f7c567');
    pen(c,'M-63 -36H-27V-23H-63Z','#79442e');
    window.Actors?.sit(c,s.role,-48,-34,51,1);
    window.Actors?.draw(c,'dog',44,-22,42,'idle',1,t);
    pen(c,'M-105 -36Q-8 -13 106 -40L81 -3Q-2 8 -89 -3Z',fade(c,-38,2,'#f5b353','#b45231','#672e29'),ink,2);
    pen(c,'M-104 -32Q-8 -10 104 -36L100 -30Q-5 -5 -101 -25Z','#fff0b0');
    pen(c,'M-95 -17Q-10 1 89 -17 M-91 -9Q-7 6 85 -11',null,'#5d2c2d',1.3);
    for(let i=-2;i<3;i++)dot(c,i*25,-11-i*i*.79,2.4,2.4,'#efbd60');
    pen(c,'M78 -33V-54H91V-37 M81 -53V-47H88V-53','#74412f',ink,2);
    c.fillStyle='#fff3ac';c.fillRect(80,-50,9,11);glow(c,84,-43,23,'#ffb537ec');
    c.restore();
    for(let j=0;j<46;j++){
      const z=(t*.7+j*.173)%1,k=sin(j)*cos(j*2);
      dot(c,83-z*(181+140*b.speed),6+k*z*19-z*12*sin(z*PI)*b.speed,
        1+z*11,1.3+abs(k)*1.5,'#eef9df97');
    }
    c.restore();
  }
  function castNet(c,x,y,d,w,h,a,net){
    const r=min(w*.175,h*.225),sx=x+80*d,sy=y-32*d;
    const reach=1-(1-net.throw)**2,haul=net.lift;
    const spread=(.1+.9*sin(net.throw*PI/2))*(1-.78*clamp(haul*1.7));
    const lift=haul*haul*(3-2*haul),flight=reach*(1-lift);
    const X=sx+(w*.71-sx)*flight,Y=sy+(h*.657-sy)*flight;
    const jump=r*(.87*sin(PI*net.throw)+.34*sin(PI*lift));
    const cx=X+sin(a*1.5)*flight*r*.025,cy=Y-jump+cos(a*2.6)*flight*r*.018;
    const radius=r*spread,depth=.33+.18*(1-reach),rise=r*(.13+.31*(1-reach)+.54*sin(PI*lift));
    const tide=clamp((net.throw-.7)/.3)*(1-lift);
    c.save();c.lineJoin=c.lineCap='round';
    dot(c,X,Y,radius,radius*.32,'#16384955');
    if(tide){
      for(let i=0;i<3;i++){
        const p=(a*.65+i/3)%1;
        c.globalAlpha=tide*(1-p);
        c.beginPath();c.ellipse(X,Y,r*(1+p*.41),r*(.33+p*.13),0,0,tau);
        c.strokeStyle='#dcffefac';c.lineWidth=1.7;c.stroke();
      }
    }
    c.globalAlpha=1;
    // 绳头跟着船艏起伏，收拢时先提网心，再把网坠和渔获往船边带。
    c.beginPath();c.moveTo(sx,sy);
    c.quadraticCurveTo((sx+cx)/2,(sy+cy-rise)/2+flight*r*.26,cx,cy-rise);
    c.strokeStyle='#69402c';c.lineWidth=3;c.stroke();c.strokeStyle=flax;c.lineWidth=1.5;c.stroke();
    const rings=5,knots=16;
    function point(j,i){
      const k=j/rings,b=(i+j*.5)*tau/knots;
      return [cx+cos(b)*radius*k,cy-rise*(1-k)+sin(b)*depth*radius*k];
    }
    c.beginPath();
    for(let i=0;i<knots;i++)c.lineTo(...point(rings,i));
    c.closePath();c.fillStyle='#42777569';c.fill();c.strokeStyle='#704023';c.lineWidth=3;c.stroke();
    c.strokeStyle='#ffce85';c.lineWidth=1.6;c.stroke();
    if(haul>0&&net.pack){
      const goods=Object.keys(net.pack).filter(k=>net.pack[k]);
      goods.forEach((k,i)=>Produce.draw(c,k,3,cx+radius*.64*(i-(goods.length-1)/2),cy-rise*(i%2?.55:.23),r*.4,r*.35,true));
    }
    c.beginPath();
    for(let i=0;i<knots;i++)for(let j=1;j<=rings;j++){
      c.moveTo(...point(j-1,i));c.lineTo(...point(j,i));c.lineTo(...point(j-1,i+1));
    }
    c.strokeStyle=haul?'#ffebaf75':'#ffebafae';c.lineWidth=min(1.4,max(.45,radius*.015));c.stroke();
    for(let i=0;i<knots;i++){
      const [x,y]=point(rings,i);
      dot(c,x,y,2.8,2.4,'#71432e');dot(c,x,y-.6,1.8,1.5,'#ffdb8a');
      const p=net.splash;
      if(p>0&&p<1)dot(c,x+(x-cx)*.25*p,y-r*(.36+.12*sin(i))*(p-p*p),1.7,2.4,'#f6fae6');
    }
    dot(c,cx,cy-rise,4.4,4.4,'#c45129');dot(c,cx,cy-rise-2,3.3,1.3,'#fff3bb');
    c.restore();
  }
  function open(s,{show,save,worldClock}){
    const control=(id,label)=>'<button data-sail="'+id+'">'+label+'</button>';
    const body='<div class="sail-window"><canvas aria-label="白帆船和金毛，远处是落日下的海岸"></canvas>'+
      '<div class="sail-head"><span></span><b></b><i></i><small></small></div>'+
      '<button data-sail="buoy"><svg viewBox="0 0 62 75" aria-hidden="true"><path d="M31 57V7" stroke="#613d2f" stroke-width="3"/>'+
      '<path fill="#de4937" d="M31 8Q47 6 58 16Q40 14 31 26Z" stroke="#973e35"/>'+
      '<path d="M18 61L24 39H38L44 61Q30 67 18 61" fill="#d34b2c" stroke="#803d35" stroke-width="2"/>'+
      '<path d="M22 47H40L41 52H21" fill="#fff8cd"/><circle cx="31" cy="6" r="3" fill="#ffdd89"/></svg></button>'+
      '<div class="sail-tools">'+control('quiet','看风景')+'</div>'+
      '<div class="sail-foot"><div aria-live="polite"></div><div class="sail-actions">'+
      control('cast','<canvas data-item="castNet" aria-hidden="true"></canvas>撒网')+control('haul','收网')+
      '<button data-act="warehouse">去仓库</button><button data-act="seaGear">渔具</button>'+
      '<button data-act="toMarket" data-id="sell">去赶集</button>'+
      control('next','继续扬帆')+'</div></div>'+
      control('resume','<span>返回航线</span>')+'</div>';
    show('sailing','白帆出海',body,'sail-page');
    const panel=document.querySelector('#panel'),root=panel.querySelector('.sail-window');
    const $=q=>root.querySelector(q),button=id=>$('[data-sail="'+id+'"]');
    const canvas=$('canvas'),paper=document.createElement('canvas'),c=canvas.getContext('2d');
    const sign=$('.sail-head'),buoy=button('buoy'),foot=$('.sail-foot div'),next=button('next');
    const cast=button('cast'),haul=button('haul'),store=$('[data-act="warehouse"]'),gear=$('[data-act="seaGear"]');
    const market=$('[data-act="toMarket"]');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const held=moored(s)?tied.get(s):null;
    leave(s);
    let b=held?.b||launch(count(s)%stops.length),t=0,quiet=false,frame=0,last=0,drawn=0,w,h,u,span,top;
    let day=held?.day??s.day,pending=held?.pending||false,phase='',since=0,warning='';
    function newDay(){
      if(day===s.day)return false;
      day=s.day;warning=pending?'新的一天到了。刚才那网没扣次数，可以重新撒网。':'';
      pending=false;phase='';return true;
    }
    const at=y=>top+y*span;
    function fit(){
      if(w===root.clientWidth&&h===root.clientHeight)return;
      w=root.clientWidth;h=root.clientHeight;
      if(!w||!h)return;
      const scale=min(2,devicePixelRatio||1,2100/max(w,h));
      canvas.width=paper.width=Math.round(w*scale);canvas.height=paper.height=Math.round(h*scale);
      u=min(w/690,h/565);
      top=.56*h;span=.22*h;
      const ctx=paper.getContext('2d');
      ctx.scale(scale,scale);horizon(ctx,w,h,u);
      c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
      paint();
    }
    function paint(){
      if(!w||!h)return;
      const q=stops[b.i],a=reduce.matches?0:t;
      c.drawImage(paper,0,0,w,h);
      const x=w*(.385-.16*(b.i?sin(PI*b.way):1-b.way)),y=at(b.y),bx=w*(.84-.19*b.way),by=at(q.lane);
      const current=b.i+b.way;
      for(let i=0;i<120;i++){
        const k=(i*.731)%1,X=(i*.618-current*(.23+.75*k)+6)%1*w;
        const Y=h*(.44+.57*k)+u*1.9*sin(a*1.5+i);
        line(c,X,Y,X+u*(4+32*k),Y+.7*sin(a*1.9+i),'#d5ffe86a',u*(.75+1.9*k));
      }
      for(let i=0;i<74;i++){
        const v=(i*.27)%1,X=w*(.63+.21*v*sin(i*11+a*.34)),Y=h*(.44+v*.46);
        c.globalAlpha=(.5+.47*sin(a*2.5+i*5))*(1-v);
        dot(c,X,Y,u*(6+5*cos(i*1.5)),u*1.4,'#ffffdb');
      }
      c.globalAlpha=1;
      const scene=(i,k)=>{
        const X=w*(.71+k*.93);
        if(i===1)whales(c,X,h*.48,u*(.77+.14*cos(k*2)),a);
        else island(c,X,h*.45,u*(.91+.15*cos(k*3)),i,a);
      };
      if(b.i>0)scene(b.i-1,-b.way*1.19);
      scene(b.i,(1-b.way)*.52);
      for(let i=0;i<8;i++){
        const v=(i*.263+.012*a)%1,X=v*w,Y=h*(.14+.17*abs(sin(i*4.1)))+4*sin(a+i);
        const bend=(4+7*sin(a*2.5+i))*u;
        c.beginPath();c.moveTo(X-14*u,Y-bend);c.quadraticCurveTo(X-6*u,Y-bend,X,Y);
        c.quadraticCurveTo(X+5*u,Y-bend,X+14*u,Y-bend);c.strokeStyle='#543c46';c.lineWidth=u*2;c.stroke();
      }
      const wave=u*(3.1*sin(2.27*a)+1.1*sin(a*3.3));
      if(!b.arrived&&!quiet){
        buoy.style.left=bx+'px';buoy.style.top=by+'px';
        const aligned=abs(b.aim-q.lane)<=.14;
        c.beginPath();c.ellipse(bx,by,42+u*10,7+u*3,0,0,tau);
        c.lineWidth=2;c.strokeStyle=aligned?'#bbffd7':flax;c.stroke();
        glow(c,bx,by-20,44,aligned?'#7bffc678':'#ffd68287');
        c.setLineDash([u*4,u*8]);
        line(c,x,y,bx,by,aligned?'#b6ffdf':'#fff3ba',max(2,2*u));
        c.setLineDash([]);
        const yy=at(b.aim);
        if(abs(yy-y)>7)dot(c,x,yy,12,4,'#fff1a2');
      }
      const scale=u*(.91+.23*b.y);
      vessel(c,s,x,y+wave,scale,a,b);
      if(!quiet&&(pending||phase==='lift'&&!reduce.matches)){
        const age=t-since;
        castNet(c,x,y+wave,scale,w,h,a,{
          throw:phase==='throw'&&!reduce.matches?clamp(age/.76):1,lift:phase==='lift'?clamp(age/.85):0,
          splash:phase==='throw'&&!reduce.matches?clamp((age-.63)/.32):0,pack:b.catchPack
        });
      }
      sign.style.setProperty('--sailed',100*b.way+'%');
    }
    function display(){
      const q=stops[b.i];
      sign.querySelector('span').textContent='白帆出海　·　航印 '+count(s)+' / 3';
      sign.querySelector('b').textContent=(b.arrived?'抵达':'驶向')+q.name;
      const left=Coast.left(s),size=Coast.size(s);
      sign.querySelector('small').textContent='剩 '+left+' 趟 · 一网 '+size+' 份';
      buoy.hidden=b.arrived;
      buoy.setAttribute('aria-label','驶向'+q.name+'的红色浮标');
      next.hidden=!b.arrived;
      next.disabled=!!phase;
      next.textContent=b.i===stops.length-1?'再航行一次':'继续扬帆';
      cast.hidden=!b.arrived||pending||b.fished||!left;
      haul.hidden=!pending&&phase!=='lift';haul.disabled=!!phase;
      haul.textContent=phase==='throw'?'撒网中…':phase==='lift'?'收网中…':'收网';
      store.hidden=!(pending&&warning&&Warehouse.free(s)<size);
      gear.hidden=!b.arrived||pending||!!phase||b.fished;
      market.hidden=!b.fished||!!phase;
      root.classList.toggle('at-stop',b.arrived);
      if(b.arrived){
        const goods=b.catchPack&&Object.entries(b.catchPack).filter(([,n])=>n).map(([id,n])=>F.data[id].name+' × '+n).join('、');
        foot.textContent=warning||(goods?'已入库 · '+goods:pending?'收网成功才算一趟。':
          !left?'今天的海捕次数用完了，仍可继续航行。':'「'+q.mark+'」'+q.story);
      }else{
        foot.textContent=abs(q.lane-b.aim)<=.14?'对准了，顺风前进…':'点红旗或水面掌舵，让船与浮标平齐';
      }
    }
    function step(now){
      frame=0;
      if(!root.isConnected||document.hidden)return;
      const changed=newDay();
      if(changed){display();drawn=0}
      if((!reduce.matches||!b.arrived&&!quiet||!drawn||phase)&&now-drawn>=32){
        const dt=last?min((now-last)/1000,.5):0;
        last=drawn=now;t+=dt;
        if(!quiet&&sail(b,dt)){
          if(stamp(s,b))save();
          window.Nature?.play('bell');display();
          if(document.activeElement===buoy||document.activeElement===document.body)(cast.hidden?next:cast).focus({preventScroll:true});
        }
        if(phase&&t-since>=(reduce.matches?.32:phase==='throw'?.95:.85)){
          phase='';display();
          if(!quiet)(pending?haul:next).focus({preventScroll:true});
        }
        paint();
      }
      frame=requestAnimationFrame(step);
    }
    function start(){
      cancelAnimationFrame(frame);last=drawn=0;
      if(!document.hidden&&root.isConnected)frame=requestAnimationFrame(step);
    }
    function rest(on){
      quiet=on;root.classList.toggle('sail-quiet',quiet);
      button('resume').hidden=!on;
      panel.querySelector('.close').hidden=on;
      button(on?'resume':'quiet').focus({preventScroll:true});start();
    }
    function rudder(y){
      if(b.arrived||quiet)return;
      const old=abs(b.aim-stops[b.i].lane)<=.14;
      steer(b,y);
      if(old!==(abs(b.aim-stops[b.i].lane)<=.14))display();
    }
    function touch(e){
      if(!e.isPrimary||!e.buttons&&e.type==='pointermove')return;
      rudder((e.clientY-canvas.getBoundingClientRect().top-top)/span);
    }
    function key(e){
      if(quiet&&e.key==='Escape'){e.preventDefault();e.stopPropagation();rest(false);return}
      if(quiet||b.arrived)return;
      if(['ArrowUp','ArrowDown','KeyW','KeyS'].includes(e.code)){
        e.preventDefault();rudder(b.aim+(['ArrowUp','KeyW'].includes(e.code)?-.16:.16));
      }
    }
    function click(e){
      const action=e.target.closest('button');
      if(!root.isConnected||!action||action.disabled||action.hidden)return;
      if(quiet&&action!==button('resume'))return;
      if(action===store||action===gear){
        if(b.arrived)tied.set(s,{b,day,pending});
        return;
      }
      switch(action.dataset.sail){
        case 'cast':
          if(!b.arrived||pending||b.fished||phase)return;
          worldClock?.();newDay();
          if(!Coast.left(s)){display();return}
          pending=true;phase='throw';since=t;warning='';
          window.Nature?.play('water');display();paint();start();
          break;
        case 'haul':{
          if(!b.arrived||!pending||b.fished||phase)return;
          worldClock?.();
          if(newDay()){display();paint();return}
          const result=Coast.land(s,b,day);
          if(result.ok){
            save();pending=false;b.catchPack=result.pack;warning='';
            phase='lift';since=t;
            window.Nature?.play('harvest');
          }else if(result.reason==='full'){
            warning='这一网要 '+Coast.size(s)+' 个空位，仓库还空 '+Warehouse.free(s)+' 个。先去腾位置，回来再收。';
          }else{
            pending=false;
            warning=result.reason==='day'?'已经过了午夜，请重新撒网。':result.reason==='limit'?'今天的海捕次数用完了。':'这网没收上来，可以继续航行。';
          }
          display();paint();start();
          if(!store.hidden)store.focus({preventScroll:true});
          else if(!phase)next.focus({preventScroll:true});
          break;
        }
        case 'next':
          if(!b.arrived||phase)return;
          pending=false;warning='';
          b=launch((b.i+1)%stops.length);display();start();window.Nature?.play('water');
          buoy.focus({preventScroll:true});break;
        case 'buoy':rudder(stops[b.i].lane);break;
        case 'quiet':rest(true);break;
        case 'resume':rest(false);break;
      }
    }
    const resize=new ResizeObserver(fit);
    const cleanup=new MutationObserver(()=>{
      if(root.isConnected)return;
      cancelAnimationFrame(frame);resize.disconnect();cleanup.disconnect();
      panel.removeEventListener('keydown',key);
      document.removeEventListener('visibilitychange',start);reduce.removeEventListener('change',start);
      paper.width=canvas.width=1;
    });
    canvas.addEventListener('pointerdown',touch);canvas.addEventListener('pointermove',touch);
    root.addEventListener('click',click);panel.addEventListener('keydown',key);
    document.addEventListener('visibilitychange',start);reduce.addEventListener('change',start);
    button('resume').hidden=true;
    newDay();display();fit();resize.observe(root);cleanup.observe(panel,{childList:true});start();
  }
  window.Sailing={create,restore,open,count,moored,leave,total:stops.length,launch,steer,sail,stamp,stops};
})();

;
// 松影林深处。足迹和风向只属于这一趟，离开不会消耗名额。照片只记下构图，不存位图。
(() => {
  'use strict';
  const F=window.Farm;
  const animals=[
    {name:'野猪',mark:'分成两瓣的蹄印',clue:'湿泥上有两瓣蹄印，旁边还散着拱出来的橡子。',pace:'慢步',time:5100,
      meal:'炭烤野猪肉',line:'橡子滚下坡，圆鼻子在落叶里拱了两下。'},
    {name:'环颈雉',mark:'三趾印拖着长线',clue:'三趾脚印后面有道细线，长尾羽扫过了地面。',pace:'小跑',time:3900,
      meal:'松枝烤雉',line:'阳光照在颈边，白色的领圈一下子亮了。'},
    {name:'石鸡',mark:'细小交错的三趾印',clue:'石头边有一串细小的三趾印，左右交错，没有尾痕。',pace:'快步',time:3000,
      meal:'石板烤山禽',line:'一阵风吹乱了羽毛，它歪了歪脑袋。'}
  ];
  const seasons=['夏','秋','冬','春'],suffix=['','-autumn','-winter','-spring'];
  const valid=(n,max=100000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const create=()=>({day:0,today:0,taken:0,cooked:0,pack:[0,0,0],photos:Array(12).fill(null)});
  const stock=h=>h.pack.reduce((a,b)=>a+b,0);
  const count=s=>s.hunting.photos.filter(Boolean).length;
  const left=s=>2-(s.hunting.day===s.day?s.hunting.today:0);
  function restore(raw,day=100000000){
    if(raw===undefined)return create();
    const check=ok=>{if(!ok)throw Error('松影林的猎获或相册记录不完整。')};
    check(raw&&valid(raw.day,day)&&valid(raw.today,2)&&valid(raw.taken)&&valid(raw.cooked,raw.taken));
    check(Array.isArray(raw.pack)&&raw.pack.length===3&&Array.isArray(raw.photos)&&raw.photos.length===12);
    const out=create();
    for(let i=0;i<3;i++){
      check(valid(raw.pack[i],raw.taken));out.pack[i]=raw.pack[i];
    }
    check(stock(out)+raw.cooked===raw.taken&&(raw.day?
      raw.today>0&&raw.today<=raw.taken&&raw.taken<=(raw.day-1)*2+raw.today:!raw.taken&&!raw.today));
    for(let i=0;i<12;i++){
      const q=raw.photos[i];
      if(q===null)continue;
      check(q&&valid(q.day,day)&&q.day>0&&F.season(q.day)===i%4&&valid(q.x,64)&&q.x>=36&&typeof q.right==='boolean');
      out.photos[i]={day:q.day,x:q.x,right:q.right};
    }
    return Object.assign(out,{day:raw.day,today:raw.today,taken:raw.taken,cooked:raw.cooked});
  }

  // 只在点中足迹、找到背风处以后才能按快门或放箭。结算一次便封住本轮。
  function start(id,rng=Math.random){
    if(!valid(id,2))return null;
    const tracks=[0,1,2];
    for(let i=2;i>0;i--){
      const j=Math.floor(rng()*(i+1));[tracks[i],tracks[j]]=[tracks[j],tracks[i]];
    }
    return {id,tracks,wind:rng()<.5?0:1,stage:'tracks',noise:0};
  }
  function follow(q,index){
    if(!q||!['tracks','wind'].includes(q.stage)||!valid(index,q.stage==='tracks'?2:1))return false;
    if(q.stage==='tracks'?q.tracks[index]===q.id:index===q.wind){
      q.stage=q.stage==='tracks'?'wind':'ready';return true;
    }
    if(++q.noise>=2)q.stage='fled';
    return false;
  }
  function begin(s,q,mode){
    if(q?.stage!=='ready'||!['camera','bow'].includes(mode)||mode==='bow'&&(!left(s)||s.hunting.taken>=100000000))return false;
    q.mode=mode;q.stage='watch';return true;
  }
  function position(q,ms){
    const t=ms/animals[q.id].time,pass=Math.floor(t);
    const right=(pass+q.wind)%2===0,x=12+76*(right?t-pass:1-t+pass);
    const radius=(q.mode==='camera'?14:10)-q.noise*2;
    return {x,right,pass,radius,ready:pass<3&&Math.abs(x-50)<=radius};
  }
  function finish(s,q,ms){
    if(q?.stage!=='watch'||!Number.isFinite(ms)||ms<0)return false;
    const view=position(q,ms),h=s.hunting,a=animals[q.id];
    q.stage='done';
    if(!view.ready)return {result:'miss',late:view.pass>=3};
    if(q.mode==='camera'){
      const n=q.id*4+F.season(s.day),first=!h.photos[n];
      const shot={day:s.day,x:Math.round(view.x),right:view.right};
      if(first){
        h.photos[n]=shot;
        F.note(s,'在松影林拍到了'+F.seasonName(s.day)+'的'+a.name+'。'+a.line);
      }
      return {result:'photo',shot,first};
    }
    if(!left(s)||h.taken>=100000000)return {result:'limit'};
    if(h.day!==s.day){h.day=s.day;h.today=0}
    h.today++;h.taken++;h.pack[q.id]++;
    F.note(s,'在松影林猎到一只'+a.name+'。留了一份肉，等会儿生火野炊。');
    return {result:'catch'};
  }
  function cook(s,id){
    const h=s.hunting;
    if(!valid(id,2)||!h.pack[id]||s.full>4)return false;
    h.pack[id]--;h.cooked++;s.full+=2;
    F.note(s,'围着小火堆吃了'+animals[id].meal+'，又有力气摘菜了。');
    return true;
  }

  // 用不同的步幅和羽色画出三种成年猎物。院里的动物和山坡访客不会进猎场。
  const boar=`
    <g stroke="#4a342b" stroke-width="2" stroke-linejoin="round">
      <path d="M37 47Q16 62 14 36Q17 44 25 35" stroke-width="3" fill="none"/>
      <path class="hunt-step" d="M43 65L56 66L52 79L61 94H51L40 80Z M104 62L111 68L106 92H116L115 84L122 57" fill="#503930"/>
      <path fill="#77523a" d="M34 66Q20 50 36 38Q44 29 60 29L54 24L66 25L65 20L81 22L76 16L91 21L91 15L102 22L105 18L114 25Q128 27 134 43L152 51L149 65L125 71L103 71Q79 81 57 74L40 77Z"/>
      <path fill="#4c382e" stroke="none" d="M33 61Q44 69 63 65Q91 70 102 52Q111 67 138 61L150 57L146 65L127 70L106 70Q80 83 45 71Z"/>
      <path class="hunt-step-back" d="M60 57Q62 72 43 81L42 94H30L33 88L33 77L39 65 M107 56L107 74L98 88L99 95H87L90 89L92 78L88 68" fill="#79523a"/>
      <path fill="#463630" d="M111 39Q95 39 92 20Q107 21 113 32M119 31L129 17Q136 24 128 35"/>
      <path d="M115 38Q123 32 132 40L119 45Z" fill="#c28a53" stroke="none"/>
      <circle cx="123" cy="41" r="3" fill="#23211f"/><circle cx="124" cy="40" r="1.2" fill="white" stroke="none"/>
      <ellipse cx="151" cy="56" rx="5" ry="8" fill="#c18466"/>
      <path d="M128 59Q131 73 140 47Q132 57 128 59" fill="#fff2c9"/>
      <path d="M39 46L52 38L49 44L61 37 M58 56L74 45 M68 53L79 43 M69 34L80 29 M84 36L93 30 M44 55L50 51" stroke="#bc8952" fill="none" stroke-linecap="round"/>
    </g>`;
  function bird(long){
    const offset=long?12:0;
    return `<g stroke="#51382a" stroke-width="2" stroke-linejoin="round" transform="translate(${offset},0)">
      <g fill="none" stroke="#a4562c" stroke-linecap="round" stroke-width="3">
        <path class="hunt-step" d="M82 67L77 82L84 93H94M84 93L79 95"/>
        <path class="hunt-step-back" d="M99 67L94 83L102 95H111M102 95H97"/>
      </g>
      ${long?`<path d="M76 52L-10 25Q16 50 68 66Z" fill="#b17b40"/>
        <path d="M11 33L9 38M23 36L20 44M35 40L32 49M46 43L43 54M57 47L53 59" fill="none"/>
        <path fill="#b35e30" d="M48 54Q54 38 89 40Q98 40 98 24L118 25Q113 34 121 46Q133 75 97 78Q72 80 48 54Z"/>
        <path fill="#285a4b" d="M95 37L98 25L91 12L101 16Q117 5 121 23L116 35Z"/>
        <path d="M95 35L117 33L118 39L93 41Z" fill="#fff3d5" stroke="none"/>
        <path d="M101 24Q104 14 119 20L119 26L103 30Z" fill="#cc462b" stroke="none"/>
        <path d="M103 47L107 50L110 46M112 53L116 56L119 53M99 58L103 61L107 58M108 65L111 68L115 64" fill="none"/>
        <path d="M45 56Q74 29 91 51Q104 73 45 56Z" fill="#d29a55"/>
        <path d="M49 54L75 55M57 50L78 51M64 47L79 47" stroke="#7b4d30"/>
        <path fill="#ffd676" d="M120 21L131 25L120 27Z"/>
        <circle cx="112" cy="22" r="2.2" fill="#271f1a"/>`:
        `<path d="M58 51L29 43L52 65Z" fill="#955739"/>
        <path fill="#b69b78" d="M45 59Q52 34 87 38Q95 14 114 25Q122 29 119 42Q134 70 106 77Q71 86 45 59Z"/>
        <path d="M90 40Q105 29 121 39Q127 61 108 57Q92 56 90 40Z" fill="#fff0c9" stroke="#3c3434" stroke-width="5"/>
        <path d="M75 51Q101 52 115 66Q98 89 63 69Z" fill="#ffe3ac" stroke="none"/>
        <path d="M68 57Q69 64 68 69M75 57Q77 65 74 73M84 58Q84 69 81 75M92 60Q93 69 89 76M100 62Q101 69 98 77" stroke="#43332f" fill="none" stroke-width="4"/>
        <path d="M41 58Q73 26 91 48Q100 68 41 58Z" fill="#95846c"/>
        <path d="M48 55L71 54M56 50L77 49M65 46L77 45" stroke="#d7c39e"/>
        <path d="M119 36L133 42L119 44Z" fill="#d85834"/>
        <circle cx="110" cy="35" r="3" fill="#20191a" stroke="#bf552e"/>`}
    </g>`;
  }
  const drawings=[boar,bird(true),bird(false)];
  const portrait=id=>'<svg aria-hidden="true" viewBox="0 0 164 101"><ellipse cx="83" cy="91" rx="65" ry="8" fill="#374121" opacity=".27"/>'+drawings[id]+'</svg>';
  const bow='<svg class="hunt-bow" viewBox="0 0 36 36" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
    '<path d="M4 6L10 26L30 32" stroke="#9e7548" stroke-width="1.6"/><path d="M4 6Q29 7 30 32" stroke="#70422d" stroke-width="4"/>'+
    '<path d="M4 6Q29 7 30 32" stroke="#cb8a42" stroke-width="1.7"/><path d="M6 30L31 5L24 6L31 5L30 12M12 24L7 25M12 24L11 29" stroke="#415741" stroke-width="2.2"/></svg>';
  function print(id){
    const feet='<path d="M0 11V-10M-9 -5L0 6L9 -5" fill="none" stroke-linecap="round" stroke-width="3.4"/>';
    const hoof='<path d="M-2 11Q-17 14 -5 -11Q-1 -9 -2 11M2 11Q17 14 5 -11Q1 -9 2 11"/>';
    const points=[[[20,43],[43,20]],[[20,38],[42,16]],[[18,50],[39,38],[23,26],[41,13]]][id];
    return '<svg viewBox="0 0 64 64" aria-hidden="true" stroke="currentColor" fill="currentColor">'+
      points.map(([x,y])=>'<g transform="translate('+x+','+y+') rotate('+(id===2?7:25)+') scale('+(id===2?.64:1)+')">'+(id?feet:hoof)+'</g>').join('')+
      (id===1?'<path d="M20 61Q26 43 44 31" fill="none" stroke-width="2"/>':'')+'</svg>';
  }

  function open(s,ui){
    const {show,controls,item,btn,save,flash}=ui,h=s.hunting;
    let q,root,ms=0,slow=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const act=(key,text,cls='soft',value='',off=false)=>'<button type="button" class="'+cls+'" data-hunt="'+key+
      '" data-value="'+value+'"'+(off?' disabled':'')+'>'+text+'</button>';
    const page=(step,title,body)=>{
      show('hunting',title,'<div class="hunt-book" data-step="'+step+'">'+body+'</div>','hunt-page');
      root=document.querySelector('#panel .hunt-book');
      root.parentElement.scrollTop=0;
      root.addEventListener('click',click);
    };
    const sound=id=>window.Nature?.play(id);
    const back=()=>act('home','回林边','sub');
    const retry=()=>act('pick','再跟一趟','primary',q.id);
    const camp=()=>act('camp',item('pan')+'野炊 · '+stock(h)+' 份');
    const album=()=>act('album',item('camera')+'四季相册 '+count(s)+'/12');
    const label=t=>'<span class="hunt-label">'+t+'</span>';
    const forest=(content,day=s.day,cls='')=>'<div class="hunt-forest '+cls+'" style="background-image:url(assets/wood'+
      suffix[F.season(day)]+'.webp)">'+content+'</div>';
    const animal=(id,x=50,right=true)=>'<div class="hunt-animal kind-'+id+'" style="left:'+x+'%;transform:translate(-50%,-50%) scaleX('+
      (right?1:-1)+')">'+portrait(id)+'</div>';
    const photo=(id,shot)=>forest(animal(id,shot.x,shot.right)+label('第 '+shot.day+' 天 · '+F.seasonName(shot.day)),shot.day,'hunt-photo');
    const caption=t=>'<p class="hunt-caption">'+t+'</p>';
    const tally=()=>'第 '+s.day+' 天 · 还能猎取 '+left(s)+' / 2 只';
    function home(){
      const cards=animals.map((a,id)=>act('pick',portrait(id)+'<b>'+a.name+'</b><small>'+a.pace+' · '+
        (h.photos[id*4+F.season(s.day)]?'已拍到':'待留影')+'</small>','hunt-card',id)).join('');
      page('home','松影林 · 林间狩猎',forest(label(tally())+'<div class="hunt-cards">'+cards+'</div>',s.day,'hunt-front')+
        caption('想找哪一种？跟着脚印走近，再选相机或猎弓。')+
        controls(album(),camp())+'<small>只猎成年动物。拍照不限次数，失手不扣名额。</small>'+
        controls(btn('close','离开猎场','sub')));
    }
    function trail(){
      const a=animals[q.id],tracks=q.stage==='tracks';
      const marks=q.tracks.map((id,i)=>act('track',print(id)+'<span>'+['溪边','草坡','树下'][i]+
        '</span><span class="hunt-read">'+animals[id].mark+'</span>','hunt-mark',i)).join('');
      const wind=q.wind?'叶子向右飘 →':'← 叶子向左飘';
      const leaves='<div class="hunt-leaves" aria-hidden="true" style="transform:scaleX('+(q.wind?1:-1)+')"><i></i><i></i><i></i></div>';
      const hides=[0,1].map(i=>act('hide',i?'右边 · 树后':'左边 · 溪边','hunt-hide',i)).join('');
      page(q.stage,tracks?'一 · 辨认足迹':'二 · 看风向',
        forest(label(tracks?'寻找'+a.name:wind)+(tracks?'':leaves)+'<div class="hunt-path">'+(tracks?marks:hides)+'</div>')+
        caption(tracks?a.clue+'点一下对应的脚印。':'选叶子飘去的那一边躲好，风就不会把气味吹向'+a.name+'。')+
        '<small>'+(q.noise?'枯枝响了一声。再走错一步，它就跑了。':'踩错两次会惊走猎物。')+'</small>'+controls(back()));
    }
    function ready(){
      const a=animals[q.id];
      page('ready','三 · 静候'+a.name,forest(label(tally())+animal(q.id,74,false))+
        caption('它会从林间经过三次。等画框亮绿，再按快门或松弦。')+
        controls(act('camera',item('camera')+'带相机','primary'),act('bow',left(s)?bow+'带猎弓':'今日猎获已满','soft','',!left(s)))+
        controls(act('slow',slow?'慢动作已开':'开慢动作',slow?'soft':'sub'),back()));
    }
    function watch(){
      ms=0;
      const camera=q.mode==='camera',action=camera?'按快门':'松弦',radius=position(q,0).radius;
      page('watch',animals[q.id].name+' · '+(camera?'取景':'张弓'),
        forest(label('第 1 / 3 趟')+'<div class="hunt-frame" style="width:'+(radius*2)+'%"></div>'+
          animal(q.id)+'<i class="hunt-dot"></i>',s.day,'hunt-live')+
        controls(act('release',(camera?item('camera'):bow)+action,'primary hunt-release'),back())+
        '<small>等白点进框，亮绿时'+action+'。只有一次机会。</small>');
      const current=root,view=root.querySelector('.hunt-live'),runner=view.querySelector('.hunt-animal');
      const cue=view.querySelector('.hunt-label'),dot=view.querySelector('.hunt-dot');
      const button=root.querySelector('.hunt-release');
      let last=0,old='';
      function frame(t){
        if(!current.isConnected||q.stage!=='watch')return;
        if(last&&!document.hidden)ms+=Math.min(80,t-last)*(slow?.48:1);
        last=t;
        const v=position(q,ms);
        if(v.pass>=3)return release();
        runner.style.left=dot.style.left=v.x+'%';
        runner.style.transform='translate(-50%,-50%) scaleX('+(v.right?1:-1)+')';
        const title=v.ready?'现在'+action+'！':'第 '+(v.pass+1)+' / 3 趟';
        if(old!==title){
          old=cue.textContent=title;
          view.classList.toggle('in-frame',v.ready);button.classList.toggle('on',v.ready);
        }
        requestAnimationFrame(frame);
      }
      frame(0);button.focus({preventScroll:true});
    }
    function miss(text){
      sound('cast');
      page('miss','林子又静下来了',forest(label('这次没有消耗名额'))+caption(text)+controls(retry(),back()));
    }
    function release(){
      const receipt=finish(s,q,ms);
      if(!receipt)return;
      const a=animals[q.id];
      if(receipt.result==='miss')return miss(receipt.late?'等了三趟，脚步声已经远了。':'白点还在框外。下次可以试试慢动作。');
      if(receipt.result==='limit')return home();
      save();
      if(receipt.result==='photo'){
        sound('snap');
        page('photo','拍到了 · '+a.name,photo(q.id,receipt.shot)+caption(a.line)+
          '<small>'+(receipt.first?'已收入四季相册。':'相册里保留了这个季节的第一张。')+'</small>'+controls(album(),back()));
      }else{
        sound('harvest');
        page('catch','猎到了 · '+a.name,forest(label(tally())+'<span class="hunt-bundle">'+item('basket')+'</span>')+
          caption('收好了一份'+a.name+'肉，可以做'+a.meal+'。')+controls(camp(),retry(),back()));
      }
    }
    function fire(){
      const dishes=animals.map((a,i)=>'<div class="hunt-dish">'+portrait(i)+'<div><b>'+a.meal+'</b><small>余 '+h.pack[i]+' 份</small></div>'+
        act('cook','烤一份','soft',i,!h.pack[i]||s.full>4)+'</div>').join('');
      page('camp','林间野炊',caption('吃完一份，接下来两次收菜各多一份。最多攒六次。')+dishes+
        caption(s.full>4?'已经吃饱了，先去收点菜吧。':(s.full?'还能多收 '+s.full+' 次。':'')+'肉留在营地，不会变质。')+controls(back()));
    }
    function book(){
      const pics=h.photos.map((shot,n)=>{
        const id=Math.floor(n/4),name=seasons[n%4]+' · '+animals[id].name;
        return act('see',(shot?photo(id,shot):portrait(id))+'<small>'+name+'</small>','hunt-print',n,!shot);
      }).join('');
      page('album','四季相册 · '+count(s)+'/12','<div class="hunt-gallery">'+pics+'</div>'+
        caption('每种动物、每个季节留一张。点照片可以放大。')+controls(back()));
    }
    function click(e){
      const b=e.target.closest('button[data-hunt]');
      if(!b||b.disabled||!root.isConnected||!root.contains(b))return;
      const k=b.dataset.hunt,i=Number(b.dataset.value);
      if(k==='release')return release();
      sound('click');
      switch(k){
        case 'home':return home();
        case 'pick':q=start(i);return trail();
        case 'track':case 'hide':
          if(!follow(q,i)&&q.stage==='fled')return miss('林子里扑簌一响，'+animals[q.id].name+'跑远了。');
          return q.stage==='ready'?ready():trail();
        case 'slow':slow=!slow;return ready();
        case 'bow':case 'camera':return begin(s,q,k)?watch():ready();
        case 'camp':return fire();
        case 'cook':
          if(cook(s,i)){
            save();sound('cook');fire();flash('吃完了'+animals[i].meal+'，又能多收两次菜。');
          }
          return;
        case 'album':return book();
        case 'see':{
          const id=Math.floor(i/4);
          return page('view',animals[id].name,photo(id,h.photos[i])+caption(animals[id].line)+controls(album(),back()));
        }
      }
    }
    home();
  }
  window.Hunting={animals,create,restore,count,left,start,follow,begin,position,finish,cook,open};
})();

;
// 《晚风谷》相连的生活场景。所有实体共享脚底深度、寻路和光照。
(() => {
'use strict';
const canvas=document.querySelector('#yard'),g=canvas.getContext('2d',{alpha:false});
const F=window.Farm,W=window.Valley,H=window.Hearth;
const {clamp,glow,oval}=Air,{plots}=W, pi=Math.PI,rnd=Math.random;
const ready=Promise.resolve();
let zen=false,focus=null,lastPortrait=false,s,t=0,zoom=1,camX=800,camY=450,view=[0,0,1600,900],
  lock=0,walking=false,dir=1,target=null,dog,fx=[],ball=null,people=[],gatherables=[],key='',bench=false,tableGuest='',sweep=false;
let prints=[],foot=[null,null];
const plotJobs=[];
let goods=[], bagKey='',unread=false,signs=[],labels=[],post=document.getElementById('signs'),lastBounds='';
let seed=17;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const dots=n=>Array.from({length:n},()=>[rand(),rand(),rand(),rand()]);
const grass=dots(568),leaves=dots(62),wind=dots(6),steam=dots(16),birds=dots(5);
const bed=document.createElement('canvas');bed.width=450;bed.height=242;
const b=bed.getContext('2d');
function shape(c,pts,fill,stroke,w){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function line(c,x,y,a,b,color,size){c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
function prepareBed(){
  b.scale(2,2);b.lineJoin='round';
  oval(b,109,75,107,40,'#5540125e');oval(b,113,73,95,37,'#705126ac');
  shape(b,[[34,17],[190,17],[208,93],[202,108],[20,108],[16,92]],'#935434','#693f23',2);
  shape(b,[[33,14],[189,14],[208,91],[16,91]],'#dbad6d','#664122',2);
  shape(b,[[38,19],[184,19],[198,86],[25,86]],'#885738','#b27842',2);
  b.save();b.clip();
  for(let i=0;i<1300;i++){
    let x=rand()*200+15,y=rand()*74+16;
    oval(b,x,y,rand()*3.6+.2,rand()*1.6+.2,['#6f452dc4','#bd85588d','#c5996d69','#5931216b'][i%4],rand()-.5);
  }
  for(let i=0;i<4;i++){
    let y=30+i*16;
    b.strokeStyle='#623b2580';b.lineWidth=2.5;b.beginPath();b.moveTo(20,y);b.quadraticCurveTo(105,y+rand()*8-4,205,y);b.stroke();
  }
  b.restore();
  shape(b,[[17,91],[207,91],[204,105],[20,105]],'#b87f4e','#6c452d',1.8);
  for(let i=0;i<70;i++){
    const x=rand()*145+22, y=rand()*11+92;
    line(b,x,y,x+rand()*36,y+rand()*2-1,i%2?'#d69d60aa':'#76421f78',rand()*1.2+.3);
  }
  for(const x of [22,192]){
    b.fillStyle='#c98c54';b.strokeStyle='#795032';b.lineWidth=1.6;b.fillRect(x,87,10,23);b.strokeRect(x,87,10,23);
    b.fillStyle='#ffdd9e';b.fillRect(x,87,10,3);oval(b,x+5,98,1.8,1.8,'#5d4639');
  }
}
prepareBed();
function resize(){
  if(!s)return;
  let w=canvas.clientWidth,h=canvas.clientHeight;if(w===0||h===0)return;
  let r=Math.min(window.devicePixelRatio||1,2,2140/w,1370/h);
  if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
  }
  const ratio=w/h;
  let vw=clamp(900*ratio,370,1600)/zoom,vh=clamp(1600/ratio,806,900)/zoom;
  if((ratio<=1)!==lastPortrait){lastPortrait=ratio<=1;camX=bench==='table'?785:lastPortrait?s.x+56:800;focus=null}
  if(zoom===1)camY=ratio>1.99?465:450;
  camX=clamp(camX,vw/2,1600-vw/2);camY=clamp(camY,vh/2,900-vh/2);
  view=[camX-vw/2,camY-vh/2,vw,vh];
  g.setTransform(canvas.width/vw,0,0,canvas.height/vh,-view[0]*canvas.width/vw,-view[1]*canvas.height/vh);
}
function point(x,y){
  const r=canvas.getBoundingClientRect();
  return [view[0]+(x-r.left)*view[2]/r.width,view[1]+(y-r.top)*view[3]/r.height];
}
function magnify(v,x,y){
  sweep=false;
  const [px,py]=point(x,y), oldZoom=zoom;
  zoom=clamp(v,1,2.15);
  camX=px+(camX-px)*oldZoom/zoom;
  camY=py+(camY-py)*oldZoom/zoom;
  if(zoom===1){camX=canvas.clientWidth<canvas.clientHeight?s.x:800;camY=450}
  resize();
}
function shift(side){focus=clamp(camX+side*view[2]*.71,view[2]/2,1600-view[2]/2)}
function pan(x,y){focus=null;sweep=false;camX-=x*view[2]/canvas.clientWidth;camY-=y*view[3]/canvas.clientHeight;resize()}
function fit(){zoom=1;focus=null;camX=canvas.clientWidth<=canvas.clientHeight?s.x+56:800;camY=450;resize()}
function move(a,x,y,speed,dt){
  const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy);
  if(Math.abs(dx)>3)a.dir=dx>0?1:-1;
  if(d<=speed*dt){a.x=x;a.y=y;return true}
  a.x+=dx/d*speed*dt;a.y+=dy/d*speed*dt;return false;
}

function setState(state,from=''){
  plotJobs.length=0;
  Countryside.reset();s=state;zen=false;t=0;lock=0;walking=false;target=null;dir=s.x>1000?-1:1;fx=[];ball=null;
  bench=false;tableGuest='';sweep=false;lanternAt=-50;bloomAt=-60;prints=[];foot=[null,null];key='';people=[];bagKey='';focus=null;
  [s.x,s.y]=W.ground(s,s.x,s.y);
  const indoors=s.place==='cottage',greet=from==='cottage'&&s.place==='yard';
  refresh(true);
  const [dx,dy]=greet?[651,625]:indoors?[1027,710]:dogSpot(s.x+(s.x>965?-125:129),Math.min(704,s.y+25));
  dog={x:dx,y:dy,dir:dx>s.x?-1:1,mode:indoors?'rest':'work',since:indoors?-3:0,wait:indoors?9:4};
  if(greet){
    runDog(s.x+99,s.y+30,349,'work',5);
    Nature.play('welcome');text(s.x+99,s.y-81,'♥','#ff826b',34,.65);
  }
  updateBasket();fit();resize();
}
function refresh(force=false){
  const next=[s.day,s.place,s.harvests,s.eggs,s.cleared,s.sty,s.pig,s.finds.length,s.lettersRead.length,s.weather,s.wandering,s.hens,s.chicks.length,Math.floor(s.minute),s.role,s.buildings.length,s.bonds.neighbor,s.casts,s.guest,s.outing,s.festivalDay,s.visits.vera,s.visits.angler,s.visits.otto,s.visits.neighbor].join('|');
  if(!force&&key===next)return;
  key=next;
  const before=people;
  people=Friends.schedule(tableGuest?{...s,guest:tableGuest}:s).map((p,i)=>{
    const old=before.find(a=>a.id===p.id&&a.home===p.x&&a.y===p.y);
    const scale=s.place==='village'?41:20;
    return {...p,home:p.x,shift:scale,index:i,dir:old?.dir||p.dir,x:old?.x||p.x};
  });
  gatherables=Life.finds(s);
  unread=Life.letters(s).some(k=>!s.lettersRead.includes(k.id));
  signs=W.signs(s);
  const stamp=signs.map(o=>o.key+o.label+o.icon+o.y).join(';');
  if(post.dataset.stamp!==stamp||force){
    post.dataset.stamp=stamp;
    post.replaceChildren();labels=[];
    for(const q of signs.filter(o=>o.label)){
      const b=document.createElement('button');
      b.className='pointer-label'+(q.kind==='travel'?' road':'');
      b.dataset.act='way';b.dataset.id=q.key;
      const c=document.createElement('canvas');c.setAttribute('aria-hidden','true');
      Produce.picture(c,q.icon);
      b.append(c,document.createTextNode(q.label));
      post.append(b);labels.push({q,b});
    }
    lastBounds='';
  }
  updateBasket();
}
function updateBasket(){
  const k=Hearth.basket(s),id=k.join();
  if(id!==bagKey||!id)goods=k;bagKey=id;
}
function positionLabels(){
  const [l,u,vw,vh]=view,w=canvas.clientWidth,h=canvas.clientHeight;
  const hash=[l,u,vw,vh,w,h,s.wandering,zen,walking,bench,Math.floor(s.x/16),Math.floor(s.y/12)].join(':');
  if(hash===lastBounds)return;
  lastBounds=hash;
  post.hidden=zen||s.wandering||bench;
  if(post.hidden)return;
  const assigned=[];
  const topLimit=w<=h?document.getElementById("where").getBoundingClientRect().bottom+8:0;
  for(const {q,b} of labels){
    const x=(q.x-l)*w/vw,y=(q.y-u)*h/vh;
    b.hidden=x<4||x>w-4||y<12||y>h-18;
    if(b.hidden)continue;
    const bw=b.offsetWidth/2,bh=b.offsetHeight;
    const dx=clamp(x,bw+6,w-bw-6);
    let dy=clamp(y,w<=h?topLimit+bh/2:bh+44,h-bh-5);
    const px=(s.x-l)*w/vw,py=(s.y-personHeight(s.y)-u)*h/vh;
    if(Math.abs(dx-px)<bw+35*w/vw&&dy>py-bh*.65&&dy<py+personHeight(s.y)*h/vh*.56){
      dy=Math.max(w<=h?topLimit+bh/2:bh+38,py-bh*.65-9);
    }
    for(const a of assigned)if(Math.abs(dx-a[0])<bw+a[2]+6&&Math.abs(dy-a[1])<bh+8)dy=a[1]+bh+10;
    if(w<=h)dy=Math.min(dy,h-160);
    else if(dy>h-85&&Math.abs(dx-w/2)<Math.min(245,w*.45))dy=h-(h<500?82:102);
    assigned.push([dx,dy,bw]);
    b.style.left=dx+'px';b.style.top=dy+'px';
  }
}
function stop(){
  if(target?.pathOnly)[s.x,s.y]=W.ground(s,s.x,s.y);
  if(plotJobs.length){plotJobs.length=0;focus=null}
  target=null;walking=false;lock=0;bench=false;tableGuest='';sweep=false;
}
function go(x,y,action,face){
  stop();walkTo(x,y,action,face);
}
function walkTo(x,y,action,face){
  const points=W.route(s,[s.x,s.y],[x,y]);
  target={points,action,face};
  if(view[2]<1350)focus=points[0][0]+(face||0)*40;
}
// 只记住手点的菜畦。走到地边才做原来的单畦操作，播种和工具不排队。
function queuePlot(i,action){
  const [start,end]=W.plotRange(s),p=s.plots[i];
  if(!Number.isInteger(i)||i<start||i>=end||!p||plotJobs.some(job=>job.i===i))return false;
  const ripe=F.ripe(p);
  if(!ripe&&p.watered)return false;
  if(!plotJobs.length)stop();
  plotJobs.push({i,p,ripe,action,day:s.day,place:s.place});
  return true;
}
function cancelPlots(){if(plotJobs.length)stop()}
function followPlots(){
  const {i,p,ripe,action,day,place}=plotJobs[0];
  if(s.place!==place||s.day!==day){stop();return}
  // 路上浇过水、换过苗或刚好成熟，都不能把原先的浇水变成收菜。
  if(s.plots[i]!==p||F.ripe(p)!==ripe||!ripe&&p.watered){
    target=null;focus=null;plotJobs.shift();return;
  }
  if(target||t<lock)return;
  const [x,y]=plots[i],face=s.x>x?-1:1;
  walkTo(x-face*48,y+79,()=>{plotJobs.shift();action()},face);
}
function trail(path,action){
  stop();
  target={points:path.slice(),action,pathOnly:true};
  const follow=path.slice(0,-1);
  dogMode('walk',0);
  dog.path=follow;dog.speed=307;dog.after='work';dog.secs=5;
}
function work(){lock=t+.83}
function text(x,y,str,col='#ffefaf',size=30,delay=0){
  fx.push({x,y,str,col,size,start:t+delay});
}
function splash(x,y){
  for(let i=0;i<13;i++)fx.push({x:x+rnd()*55-30,y:y-90-rnd()*42,start:t+i*.027,water:true});
}
function dogMode(mode,secs){
  dog.mode=mode;dog.since=t;dog.wait=t+secs;dog.path=null;dog.callback=null;
}
function dogSpot(x,y){
  // 屋后刚开出的菜畦也要给菜留地方，别让趴在荒地上的狗睡进新菜床。
  const [start,end]=s.place==='meadow'?[6,10]:W.plotRange(s),obstacles=W.obstacles(s);
  const free=(a,b)=>{
    if(Math.hypot(a-s.x,b-s.y)<77)return false;
    if(s.place==='meadow'&&b>585&&(s.pasture.cow&&Math.abs(a-1120)<170||s.pasture.sheep&&Math.abs(a-1340)<151))return false;
    if(people.some(p=>Math.abs(p.x-a)<92&&b-p.y<170&&b-p.y>-32))return false;
    if(s.place==='ranch'&&!Countryside.street&&Math.abs(a-800)<50&&b<520)return false;
    if(s.place==='garden'&&Garden.visitors(s).some(id=>Math.abs(a-wildPose(id).x)<135&&Math.abs(b-wildPose(id).y)<118))return false;
    for(let i=start;i<end;i++){
      const [px,py]=plots[i];
      if(Math.abs(a-px)<139&&b-py>-49&&b-py<135)return false;
    }
    return true;
  };
  const p=W.ground(s,x,Math.min(716,y),obstacles);
  if(free(...p))return p;
  const options=[];
  for(const r of [112,178,254])for(const [u,v] of [[-1,0],[1,0],[-.72,-.6],[.72,-.6],[0,-1],[.5,.8],[-.5,.8]]){
    const a=W.ground(s,x+u*r,Math.min(716,y+v*r),obstacles);
    if(free(...a))options.push(a);
  }
  if(!options.length&&end){
    for(const u of [475,361,1001,1263,1354])for(const v of [449,573,693]){
      const a=W.ground(s,u,v,obstacles);if(free(...a))options.push(a);
    }
  }
  const distance=([a,b])=>Math.hypot(a-x,b-y)+.57*Math.hypot(a-s.x,b-s.y);
  return options.sort((a,b)=>distance(a)-distance(b))[0]||p;
}
function runDog(x,y,speed,mode,secs,callback){
  const [dx,dy]=bench?W.ground(s,x,y):dogSpot(x,y);
  if(ball&&!ball.back){ball.x=dx;ball.y=dy}
  dogMode('walk',0);dog.path=W.route(s,[dog.x,dog.y],[dx,dy]);dog.speed=speed;
  dog.after=mode;dog.secs=secs;dog.callback=callback;
}
function pat(){
  ball=null;
  const d=dog.x<240?-1:dog.x>1350?1:dog.x>s.x?1:-1;
  dogMode('work',10);dog.dir=-d;
  go(dog.x-d*90,dog.y-4,()=>{
    dogMode('work',5);dog.dir=-d;lock=t+1.45;
    text(dog.x,dog.y-100,'♥','#ff8472',46);
    s.pet++;H.enjoy(s,'pet',3);F.record(s,'pet',s.dog+'把脑袋搁在我手上，很久都没挪开。');Nature.play('pet');
  },d);
}
function call(){
  ball=null;
  const side=s.x>780?-1:1;
  runDog(s.x+side*106,s.y+18,358,'work',5);
}
function fetchBall(){
  const x=s.x<680?Math.min(1383,s.x+view[2]*.45):Math.max(210,s.x-view[2]*.45),y=693;
  ball={x0:s.x,y0:s.y-95,x,y,start:t,back:false};
  runDog(x,y,416,'work',2);dir=x>s.x?1:-1;
}
function sniff(callback){
  ball=null;
  const x=s.x>750?s.x-252:s.x+264;
  const y=s.place==='brook'?708:s.y>661?551:723;
  const state=s;
  runDog(x,y,316,'work',4,()=>{
    if(s!==state)return;
    const k=Life.dogFind(s);
    if(k){text(dog.x,dog.y-84,F.data[k].name+' +1');H.enjoy(s,'found',3);Nature.play('welcome');callback(k)}
  });
}
function dogUpdate(dt){
  const far=Math.hypot(s.x-dog.x,s.y-dog.y)>355;
  // 在外面走远了，它会自己追上来。室内和坐下来休息的时候可以放心打盹。
  const follow=far&&walking&&!bench&&s.place!=='cottage'&&t-dog.since>1.1;
  if(dog.path?.length){
    const dest=dog.path[0];
    if(move(dog,...dest,dog.speed,dt)){
      dog.path.shift();
      if(dog.path.length)return;
      if(ball&&!ball.back){
        ball.back=true;runDog(s.x+(s.x>800?-95:95),s.y,405,'work',5);
      }else{
        const done=dog.callback;
        dogMode(dog.after,dog.secs);dog.dir=dog.x>s.x?-1:1;
        if(ball){
          s.pet++;ball=null;text(dog.x,dog.y-99,'♥','#ff9972',36);Nature.play('pet');
          H.enjoy(s,'ball',3);
          if(H.remember(s,'ball'))text(dog.x,dog.y-128,'手记里多了一张画','#fffbce',26,.5);
        }
        if(done)done();
      }
    }
  }else if((t>dog.wait||follow)&&!target?.pathOnly){
    if(far||rnd()<.49){
      const side=far?(dog.x>s.x?1:-1):(s.x>690?-1:1);
      const x=s.x+side*(109+rnd()*(far?36:100));
      runDog(x,s.y+34*rnd(),far?332:212+rnd()*66,'work',4+rnd()*4);
    }else if(s.place==='yard'&&s.buildings.includes('kennel')&&rnd()<.64){
      runDog(457,549,166,'rest',11);
    }else if(rnd()<.65)dogMode('rest',9+rnd()*3);
    else runDog(s.x+370*rnd()-195,s.y+rnd()*134-44,177,'idle',3);
  }
}
// 积雪里的脚印隔一段距离落一次，厚雪会把旧脚印慢慢填上。
function leavePrint(who,index){
  const {x,y}=who,prev=foot[index];
  if(!prev){foot[index]={x,y,side:1};return}
  if(Math.hypot(x-prev.x,y-prev.y)<(index?23:37))return;
  const a=Math.atan2(y-prev.y,x-prev.x),side=-prev.side;
  foot[index]={x,y,side};
  if(s.place==='brook'&&y<565)return;
  prints.push({x:x-Math.sin(a)*side*9,y:y+Math.cos(a)*side*5,t,a,paw:!!index});
  if(prints.length>70)prints.shift();
}
function snowTracks(){
  if(F.season(s.day)!==2||s.place==='cottage')return;
  for(const q of prints){
    const life=clamp(1-(t-q.t)/(F.snow(s)?14:32));
    if(!life)continue;
    g.save();g.globalAlpha=life*.77;g.translate(q.x,q.y);g.scale(1,.56);
    g.rotate(q.a);
    if(q.paw){
      oval(g,-2,1,5,6,'#ffffffa6');oval(g,-2,0,5,5,'#67769dab');
      for(let j=-1.5;j<2;j++){
        oval(g,6-j*j*1.5,j*3.65,2.35,1.77,'#616e96c2',j*.23);
      }
    }else{
      oval(g,3,1,10,5.5,'#ffffffbe');
      oval(g,3,0,9,5,'#65739e99');oval(g,-9,0,3,4.2,'#616f9888');
    }
    g.restore();
  }
}
function update(dt,keys){
  t+=dt;refresh();
  if(sweep&&zen&&view[2]<1200){
    // 竖屏先跟着一盏盏亮起的桥灯向右看，再慢慢回到大家身旁。拖动可随时接管。
    const age=t-lanternAt;
    const smooth=n=>clamp(n)**2*(3-2*clamp(n));
    if(sweep==='guests'){
      const u=t-guestAt;
      camX=800-155*smooth((u-1)/2.5)+312*smooth((u-4)/4.7)-157*smooth((u-9.3)/2.5);
      if(u>=11.8)sweep=false;
    }else{
      camX=1085+230*smooth(age/4.3)-127*smooth((age-5.2)/4.4);
      if(age>=9.6)sweep=false;
    }
  }
  if(focus!==null){camX+=(focus-camX)*Math.min(1,dt*6.8);if(Math.abs(focus-camX)<2)focus=null}
  if(plotJobs.length&&!keys.x&&!keys.y)followPlots();
  if(keys.x||keys.y){
    stop();
    const f=273*dt/Math.hypot(keys.x,keys.y);
    [s.x,s.y]=W.ground(s,s.x+keys.x*f,s.y+keys.y*f);
    if(keys.x)dir=keys.x;walking=true;
  }else if(target){
    const a=target,tmp={x:s.x,y:s.y,dir};
    const arrived=move(tmp,...a.points[0],a.pathOnly?268:366,dt);
    s.x=tmp.x;s.y=tmp.y;dir=tmp.dir;walking=true;
    if(arrived){
      a.points.shift();
      if(!a.points.length){
        target=null;walking=false;if(a.face)dir=a.face;
        if(a.action)a.action();
      }
    }
  }else walking=false;
  if((walking||keys.x||keys.y)&&(zoom>1||view[2]<1350)){
    focus=null;camX+=(s.x-camX)*Math.min(1,dt*4.9);camY+=(s.y-72-camY)*Math.min(1,dt*3.5);
  }
  dogUpdate(dt);
  if(F.season(s.day)===2&&s.place!=='cottage'){
    if(walking)leavePrint(s,0);
    if(dog.mode==='walk')leavePrint(dog,1);
  }
  if(bench==='porch'&&dog.mode==='rest')H.remember(s,'porch');
  for(const p of people){
    if(p.sit||p.fishing||p.guest||p.party)continue;
    const u=t+p.index*3.28,dx=p.shift*Math.sin(.42*u);
    p.walk=Math.abs(Math.cos(.42*u))>.39&&Math.abs(p.x-s.x)>105;
    if(p.walk){p.dir=p.home+dx>p.x?1:-1;p.x+=clamp(p.home+dx-p.x,-dt*28,dt*28)}
    else p.dir=s.x>p.x?1:-1;
  }
  fx=fx.filter(f=>t-f.start<1.55);
}
function drawPlot(i){
  const p=s.plots[i],[x,y]=plots[i],k=y<600?.91:1.05;
  g.save();g.translate(x,y);g.scale(k,k);
  g.drawImage(bed,-96,-47,192,104);
  if(F.season(s.day)===2){
    g.save();g.lineCap='round';g.lineJoin='round';
    g.beginPath();g.moveTo(-81,30);g.lineTo(-67,-35);g.lineTo(65,-35);g.lineTo(80,30);
    g.lineWidth=5;g.strokeStyle='#eff5fff2';g.stroke();
    line(g,-81,31,79,31,'#deecfe',6);
    for(let j=0;j<22;j++){
      const x=-79+j*7.5;
      oval(g,x,29+Math.sin(j)*.65,5+2*Math.sin(i+j),2.4+Math.cos(i*j),'#fffdf5');
    }
    if(!p)shape(g,[[-71,24],[-61,-28],[59,-28],[70,24]],'#c1d5f56b');
    g.restore();
  }
  if(!p){
    if(zen){g.restore();return}
    oval(g,0,-1,15,15,'#fff5c655');line(g,0,-9,0,7,'#ffefc5da',3.6);line(g,-8,-1,8,-1,'#ffefc5da',3.6);
  }else{
    const a=Farm.stage(p);
    if(p.watered&&a<2)oval(g,1,1,70,24,'#3b282445');
    if(!zen&&plotJobs.length){
      const job=plotJobs.find(q=>q.i===i);
      if(job){
        g.lineJoin='round';
        shape(g,[[-68,-35],[66,-35],[82,31],[79,43],[-79,43],[-82,31]],
          job.ripe?'#ffe78133':'#acf0ff33',job.ripe?'#ffef97':'#a8efff',job===plotJobs[0]?5:3);
      }
    }
    const size=[36,61,94][a];
    const plants=a===2&&p.id==='maize'?[[0,22,1.48]]:a===2&&p.id==='tomato'?[[0,18,1.25]]:[[-32,5,.93],[30,8,.94],[1,26,.98]];
    for(const [px,py,f] of plants){
      oval(g,px-3,py-2,size*f*.36,6,'#30271065');Produce.draw(g,p.id,a,px,py,size*f,size*f);
    }
    if(a===2&&!zen){
      const q=9+Math.sin(t*3+i)*2;
      star(52,-75,q,'#fff5af');star(65,-63,5,'#fffef4');
    }else if(a!==2&&p.watered&&!zen){
      oval(g,58,-23,7,8,'#dffaff');oval(g,58,-23,5,6,'#66add1');
    }
  }
  g.restore();
}
function star(x,y,r,color){
  shape(g,[[x,y-r],[x+r*.29,y-r*.23],[x+r,y],[x+r*.23,y+r*.27],[x,y+r],[x-r*.23,y+r*.25],[x-r,y],[x-r*.26,y-r*.23]],color);
}
function shade(x,y,w,h){
  oval(g,x-10,y,w,h,'#3c321948',-.12);oval(g,x,y,w*.62,h*.7,'#39301c30');
}
function renderActor(kind,a,mode,h,tm,carry=null){
  const w=kind==='dog'?h*.65:kind==='pig'?h*.62:['hen','chick'].includes(kind)?h*.45:h*.21;
  shade(a.x,a.y-2,w,w*.22);
  Actors.draw(g,kind,a.x,a.y,h,mode,a.dir,tm,carry,Actors.outfit(s));
}
function distant(){
  const season=F.season(s.day),station=s.place;
  if(station==='cottage'||station==='throne')return;
  if(station!=='wood'){
    for(const [a,b,c,d] of wind){
      const x=((a*1880+t*(3+5*d))%1880)-115,y=18+b*52;
      if(x<502||x>1350||station==='village'&&x>895)continue;
      for(let j=0;j<4;j++)oval(g,x+j*23,y-Math.sin(j*.8)*9,42,8+c*15,'#fff8ee20');
    }
    if(s.weather==='sun'&&F.night(s)<.48)for(let i=0;i<4;i++){
      const x=475+(t*16+i*42+131)%972,y=74+i%3*10+Math.sin(t*.9+i)*4;
      if(station==='village'&&(x<737||x>903))continue;
      const f=Math.sin(t*4.7+i)*4;
      line(g,x-5,y-f,x,y,'#5251439f',1.4);line(g,x,y,x+5,y-f,'#5251439f',1.4);
    }
  }
  if(station==='yard'){
    g.save();g.translate(734,266);g.transform(1,.105,0,1,0,0);
    Air.water(g,s,t,0,0,567,16,61);g.restore();
  }
  if(station==='coast'){Coast.surf(s,g,t);return}
  if(station==='yard'&&Tide.chime(s))Coast.chime(g,t);
  if(station==='lake')Countryside.water(s,g,t,bench);
  if(station==='brook'){
    Air.water(g,s,t,412,389,650,138,92);
    Air.water(g,s,t,103,350,269,76,23);
    for(let i=0;i<4;i++){const k=(t*.48+i*.26)%1;Air.ring(g,470+126*i,437+23*Math.sin(3*i),k*45,(1-k)*.42)}
  }
  if(station==='works')Air.water(g,s,t,25,363,1515,32,160);
  if(station==='wood')Air.water(g,s,t,227,443,194,42,37);
  if(season!==2&&station!=='village'){
    for(const [a,b,c,d] of grass){
      const x=a*1600,y=425+b*465;
      if(station==='lake'&&y<584)continue;
      if(station==='brook'&&(y<590||Math.abs(x-(1416-(y-559)*2.15))<100))continue;
      if(station==='wood'&&(y<533||x>1150&&y<679||x<350&&y<650))continue;
      if(station==='yard'&&((x<390&&y<520)||(x>1360&&y<458)||Math.abs(x-(80+Math.abs(y-668)*1.57))<65))continue;
      const dx=(Math.sin(t*2+x*.015+y*.01)+1.9)*c*3.7;
      line(g,x,y,x+dx,y-(4+7*c),d>.6?'#ffffac56':season===1?'#a6652761':'#42681f51',.8+c*1.7);
    }
    for(const [a,b,c,d] of leaves){
      const x=a*342,y=b*(76-.16*x);
      oval(g,x+2*Math.cos(t+x),y+3*Math.sin(t*1.8+x),4+c*6,2+c*2,
        season===1?(d<.4?'#d7952799':'#ad3c17b9'):d<.4?'#c8cc5599':'#5c7b34b9',.7+Math.sin(t*1.8+x)*.26);
    }
  }
  if(station==='yard')garden();
  if(station==='village')clock();
}
function garden(){
  if(s.decor>=1){
    for(let i=0;i<52;i++){
      const [a,b,c,d]=grass[i],x=445+a*195,y=406+c*18,q=x+3*Math.sin(t+i*.9);
      const top=y-15-b*35, r=2+2*d;
      line(g,x,y,q,top,'#526c2d',1.7);
      oval(g,x-4,top+12,6,2,'#798729',.5);
      oval(g,x+4,top+8,5,2,'#658043',-.52);
      for(let j=0;j<5;j++){
        const an=1.2566*j+b;
        oval(g,q+r*Math.cos(an),top+r*.79*Math.sin(an),r*.83,r*.55,['#e77663','#fff6d5','#ffbb60'][i%3],an);
      }
      oval(g,q,top,1.8,1.6,'#b36822');
    }
  }
  if(s.decor>=2){
    for(let i=0;i<11;i++){
      const x=940+i*35,y=340+Math.sin(pi*i/10)*20;
      if(i)line(g,x-35,340+Math.sin(pi*(i-1)/10)*20,x,y,'#543e27',2);
      if(i%2)shape(g,[[x-14,y],[x+11,y],[x,y+28]],i%3?'#bd604b':'#9acbc6');
    }
  }
}

function clock(){
  const x=986,y=248;
  oval(g,x,y,15.5,15.5,'#ffefd4');
  for(let h=0;h<12;h++){
    const a=h*pi/6;line(g,x+Math.cos(a)*13,y+Math.sin(a)*13,x+Math.cos(a)*15,y+Math.sin(a)*15,'#7a5738',1);
  }
  for(const [m,len,w] of [[720,9,2.8],[60,13,1.7]]){
    const a=2*pi*s.minute/m;line(g,x,y,x+Math.sin(a)*len,y-Math.cos(a)*len,'#623e26',w);
  }
  oval(g,x,y,2,2,'#513920');
}
function hearth(){
  if(s.place!=='cottage')return;
  if(unread)Produce.draw(g,'mail',3,349,389,62,46);
  if(s.delights.includes('flowers'))Produce.draw(g,'tulips',3,479,379,91,96);
  if(s.favoriteDish&&s.menu.length&&Life.dishIds.includes(s.favoriteDish)){
    const plate=(id,x,y)=>{
      g.save();g.translate(x,y);g.scale(1,.58);
      oval(g,0,8,34,20,'#66331345');
      Produce.draw(g,id,3,0,29,74,63);g.restore();
    };
    plate(s.favoriteDish,755,419);
    if(s.meals>=2&&s.menu.length>1)plate(s.menu.at(-2),837,418);
  }
  for(const [a,b,c,d] of steam){
    const f=(b+t*.45)%1;
    oval(g,147+c*35+Math.sin(f*5+a*4)*12,342-100*f,5+f*6,4+f*9,'rgba(255,250,232,'+(.274-f*.27)+')');
  }
  Air.glow(g,163,477,89+6*Math.sin(t*4),'#ff842852');
}
const lamps={
  cottage:[[165,475,169],[1461,356,148],[796,421,143]],
  yard:[[72,341,82],[196,338,107],[291,302,46],[352,347,42],[235,451,130]],
  brook:[[283,309,36],[1525,174,27],[895,261,25]],
  village:[[131,259,83],[278,342,136],[383,342,91],[1271,345,121],[1490,318,75],[985,244,45]],
    meadow:[[1225,201,31]],wood:[],garden:[[1338,193,23],[1268,212,15],[1393,218,17]]
};
function porchFirefly(){
  if(bench!=='porch'||dog.mode!=='rest'||F.season(s.day)!==0||s.weather!=='sun'||s.minute<1110)return;
  const elapsed=t-dog.since;
  const f=clamp(elapsed/3);
  const hover=clamp(Math.sin(Math.max(0,elapsed-4)*.64));
  const x=dog.x+67+193*(1-f)**2+14*Math.sin(t*1.7)+hover*33;
  const y=dog.y-49-102*(1-f)+Math.sin(t*2.1)*11-hover*27;
  const pulse=.78+Math.sin(4*t)*.22;
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=pulse;
  glow(g,x,y,42,'#fff666e6');glow(g,x,y,13,'#fffba7');
  oval(g,x,y,3.5,3.5,'#fffde8');
  oval(g,x+3,y-4,3.2,1.5,'#fffceac7',-.8+.4*Math.sin(t*28));
  g.restore();
}
function windows(){
  const dark=F.night(s);
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=clamp(.05+.93*dark+(s.weather==='rain'?.14:0));
  if(s.place==='yard'){
    g.fillStyle='#ffb34199';for(const x of [44,64,84])for(const y of [309,337,365])g.fillRect(x,y,16,21);
    g.fillStyle='#ffc552a1';g.fillRect(170,287,42,88);g.fillRect(284,289,9,20);g.fillRect(339,322,14,40);
    if(F.roosting(s))glow(g,1489,370,54,'#ffb548b3');
    if(s.buildings.includes('lantern'))Air.glow(g,1040,313,110,'#ffbb5ae1');
    if(s.decor===3||s.delights.includes('lanterns'))for(let i=0;i<8;i++){
      const x=459+i*37,y=340+Math.sin(pi*i/7)*17;
      Air.glow(g,x,y,39,'#ffbf37');oval(g,x,y,5,6,'#fff49e');
    }
  }
  g.restore();
}
let lanternAt=-50;
function lightOnWater(){
  if(!Friends.lit(s)||s.place!=='brook')return;
  const dark=F.night(s);
  g.save();g.globalCompositeOperation='screen';
  for(let i=0;i<13;i++){
    const k=clamp((t-lanternAt-i*.28)*3.8)*dark;
    if(!k)continue;
    g.globalAlpha=k;
    // 只把倒影落在拱洞前的水面上，避开草岸和过桥的人。
    const rx=1030+i*13,ry=407+i*4+7*Math.sin(i*1.18);
    for(let j=0;j<11;j++){
      const yy=ry+j*4.9;
      oval(g,rx+6*Math.sin(t*1.9+ry+j),yy,5+5*Math.sin(j+t),1.4,'rgba(255,196,84,'+(.8-j*.07)+')');
    }
  }
  g.restore();
  if(!Friends.festival(s))return;
  const age=t-lanternAt;
  for(let i=0;i<9;i++){
    const light=clamp((age-i*.31-1)*1.37);
    if(!light)continue;
    const x=421+((i*134+t*(6+i%3))%592),y=386+i%3*42+7*Math.sin(i*1.4)+1.45*Math.sin(t*1.4+i);
    g.save();g.globalAlpha=light;
    Air.ring(g,x,y+4,17+Math.sin(i+t)*2,.42);
    shape(g,[[x-12,y-2],[x+12,y-2],[x+6,y+4],[x-6,y+4]],i%2?'#bc5030':'#f19042');
    g.fillStyle='#ffdb7e';g.fillRect(x-5,y-12,10,11);
    oval(g,x,y-14,1.7,3,'#fff5b0',.28*Math.sin(i+t*6));
    g.globalCompositeOperation='screen';
    glow(g,x,y-6,33,'#ffab42ef');
    for(let a=0;a<6;a++)oval(g,x+3*Math.cos(t*1.9+i+a),y+7+a*3,5+4*Math.sin(t+a*.8),1.12,
      'rgba(255,193,84,'+(.83-a*.14)+')');
    g.restore();
  }
}
function bridgeLights(){
  if(!Friends.lit(s)||s.place!=='brook')return;
  const dark=F.night(s);
  const points=[[1080,296],[1155,282],[1247,285],[1334,316],[1415,335],[1488,387],[1537,434]];
  for(let i=0;i<points.length-1;i++){
    const [x,y]=points[i],[u,v]=points[i+1];
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+u)*.5,(y+v)*.5+34,u,v);g.strokeStyle='#422c1e';g.lineWidth=2.4;g.stroke();
  }
  for(let i=0;i<13;i++){
    const a=points[Math.floor(i/2)],b=points[Math.ceil(i/2)];
    const x=(a[0]+b[0])*.5,y=(a[1]+b[1])*.5+(i%2?16:0);
    const k=clamp((t-lanternAt-i*.28)*3.8)*clamp(dark+.25);
    const u=x+2.6*Math.sin(t*1.9+i);
    line(g,x,y,u,y+10,'#453027',2);
    oval(g,u,y+17,8,11,k>.25?(i%2?'#ffbf52':'#fc7651'):'#b84f30');
    if(k){
      g.save();g.globalAlpha=k;g.globalCompositeOperation='screen';
      Air.glow(g,u,y+17,42+i,'#ffb422f5');oval(g,u,y+17,5,8,'#fff59e');
      g.restore();
    }
  }
  if(Friends.festival(s)){
    g.save();g.globalCompositeOperation='screen';g.globalAlpha=clamp((t-lanternAt)*.55)*.67;
    for(const [x,y] of [...people.map(p=>[p.x,p.y]),[s.x,s.y],[dog.x,dog.y]]){
      glow(g,x,y-(x===dog.x?48:132),161,'#ff9d464e');
    }
    g.restore();
  }
}
function farmProps(list){
  for(const name of s.buildings)if(H.ids.includes(name)&&H.items[name].place===s.place){
    const [x,y,w]=W.buildings[name];
    list.push([y,()=>{
      shade(x,y-5,w*.42,w*.08);
      Produce.draw(g,name,3,x,y,w,w*1.6);
      if(name==='hive'&&F.season(s.day)!==2&&F.night(s)<.35)for(let i=0;i<3;i++){
        const u=x+66*Math.cos(t*1.63+i*5),v=y-79+23*Math.sin(t*2.1+i);
        oval(g,u,v,5,3,'#55371e');oval(g,u-1,v,2,3,'#f7be30');oval(g,u+1,v-4,4,2,'#fffbe1cc',Math.sin(t*21));
      }
    }]);
  }
  if(s.place==='meadow'){
    list.push([486,()=>{shade(1184,482,112,17);Produce.draw(g,'wagon',3,1184,484,209,147)}]);
  }
  if(F.fieldCost(s)){
    const [start,end]=s.place==='yard'?[s.yardPlots,6]:[6+s.cleared,10];
    for(let i=start;i<end;i++){
      const [x,y]=plots[i];
      list.push([y,()=>{
        oval(g,x,y,76,31,'#81522935');
        if(F.season(s.day)!==2)for(let j=0;j<19;j++){
          const [a,b,c]=grass[j+55*i];const u=x+126*(a-.5),v=y+(b-.5)*47;
          line(g,u,v,u-6+Math.sin(t*1.1+j)*5,v-12-12*c,'#77752a',2.7);
          oval(g,u-8,v-12,7,4,'#809330',.6);
        }
        if(i===start)Produce.draw(g,'axe',3,x,y+14,60,64);
      }]);
    }
  }
  if(zen&&Friends.festival(s))return;
  for(const a of gatherables){
    list.push([a.y,()=>{
      const size=a.id==='wood'?73:a.id==='mint'?56:55;
      shade(a.x,a.y-2,size*.42,7);
      Produce.draw(g,a.id,3,a.x,a.y,size,size);
      if(!zen){
        star(a.x+25,a.y-size*.88,6+Math.sin(t*3+a.x)*2,'#ffffc0');
        star(a.x+34,a.y-size*.68,4,'#fffef4');
      }
    }]);
  }
}
function personHeight(y){
  if(s.place==='brook'&&y<540)return y<420?78+(y-303)*.53:145+(y-420)*.37;
  if(s.place==='cottage')return 256+(y-560)*.29;
  return 185+(y-500)*.245;
}
function neighbors(list){
  for(const a of people)list.push([a.y,()=>{
    if(a.sit)Actors.sit(g,a.kind,a.x,469,218,-1);
    else if(a.fishing){
      Actors.sit(g,'anglerRod',a.x,472,128,1,Actors.outfit(s));
      line(g,370,446,507,349,'#6e4523',3.7);line(g,507,349,599,471,'#e2f0eda3',1.5);
      Produce.draw(g,'float',3,599,478+3*Math.sin(t*2),16,27);
    }else renderActor(a.kind,a,a.walk?'walk':'idle',personHeight(a.y)*(a.party?.92:.98),t*.67+a.index);
    if(!zen&&!a.party&&!a.sit&&(a.guest||!s.chatted.includes(a.id))){
      const x=a.x+(a.dir>0?1:-1)*68,y=a.y-personHeight(a.y)*.96+3*Math.sin(t*2+a.index);
      oval(g,x,y,24,17,'#fffae6f2');
      shape(g,[[x-13,y+10],[x-3,y+13],[x-16,y+23]],'#fffae6');
      for(let j=-1;j<=1;j++)oval(g,x+9*j,y,2.9,2.9,'#845838');
    }
  }]);
}
// 山坡花园。果树和摆设与人共享脚底深度，落花与灯光放在日夜光照的上层。
let bloomAt=-60,guestAt=0;
function nameBoard(a){
  // 背面还留着旧刻痕。正面给玩家自己写名字，周年添金毛的爪印。
  const title=a.badge?Garden.paths[a.badge].honor:'',x=1391,y=319;
  const h=title?70:48;
  g.save();g.translate(x,y);g.rotate(-.023);g.lineJoin='round';
  g.fillStyle='#754825';g.fillRect(-9,0,18,132);
  g.fillStyle='#ab7842';g.fillRect(-5,0,10,131);
  const wood=g.createLinearGradient(0,-h/2,0,h/2);
  wood.addColorStop(0,'#ffe1a1');wood.addColorStop(.48,'#ecba71');wood.addColorStop(1,'#c18442');
  const pts=[[-107,-h/2],[74,-h/2+2],[107,-h/2-1],[103,2],[108,h/2-2],[68,h/2-2],[-104,h/2+1]];
  shape(g,pts,wood,'#85512c',3);
  for(let i=1;i<10;i++){
    const u=-h/2+i*h/10;
    line(g,-100,u,97,u+1.7*Math.cos(i),'#8e5e2925',.8);
  }
  for(const d of [-1,1]){
    oval(g,95*d,-h/2+11,3,3,'#815433');oval(g,95*d,-h/2+10,1.8,1,'#feeaba');
  }
  g.fillStyle='#5c371f';g.textAlign='center';g.textBaseline='middle';
  g.font='bold 24px KaiTi, STKaiti, serif';g.fillText(a.name,a.opened?-11:0,title?-12:0,a.opened?143:172);
  if(title){g.font='bold 16px KaiTi, STKaiti, serif';g.fillText(title,0,17,173)}
  if(a.opened){
    g.translate(76,title?-10:2);g.rotate(.33);
    oval(g,0,3,8,6,'#784124');
    for(let i=0;i<4;i++)oval(g,-9+i*6,i===0||i===3?-3:-7,2.5,3.3,'#784124');
  }
  g.restore();
}
function shadeTree(w){
  g.save();g.translate(786,531);g.rotate(-.08);g.scale(1,.224);
  const r=w*.55,gradient=g.createRadialGradient(0,0,5,0,0,r);
  gradient.addColorStop(0,'#3e281d77');gradient.addColorStop(.62,'#483a2236');gradient.addColorStop(1,'#49511a00');
  g.fillStyle=gradient;g.fillRect(-r,-r,r*2,r*2);
  g.restore();
  if(w>210)for(const [a,b,c] of leaves.slice(0,29)){
    const u=w*(a-.5);
    oval(g,794+u,538+w*(b-.5)*.12-u*.09,14+c*25,3+c*5,'#4333260e',-.1);
  }
}
function treeKnot(a,color){
  // 结扣贴住不同树龄的树干。两条布尾各自飘动。
  const x=a<Garden.flowerAge?788-(171+17*(a-3))*.13:803,y=a<Garden.flowerAge?494:462;
  g.save();g.translate(x,y);g.lineJoin='round';g.lineCap='round';
  for(let i=0;i<2;i++){
    const h=9+12*i+5*Math.sin(t*2+i*.84),w=i?27:42;
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(10,-6,w*.45,h+4,w,h-4);
    g.strokeStyle='#64371e91';g.lineWidth=7;g.stroke();
    g.strokeStyle=color;g.lineWidth=5;g.stroke();
    const d=i?1:-1;
    g.beginPath();g.moveTo(0,1);g.quadraticCurveTo(d*20,-17,d*15,-1);g.quadraticCurveTo(d*15,8,0,1);
    g.fillStyle=color;g.fill();g.lineWidth=1.3;g.strokeStyle='#65392299';g.stroke();
    line(g,d*4,-2,d*10,-4,'#fff4beac',1.5);
  }
  oval(g,0,0,4.4,4,color);oval(g,-1,-1,2,1.5,'#ffefe1bd');g.restore();
}
function wildPose(id){
  const rabbit=id==='hare',cycle=rabbit?15:19,u=(t+(rabbit?2:6))%cycle,f=clamp((u-7)/1.42);
  const moving=u>7&&u<8.42;
  const x=(rabbit?615:980)+29*Math.cos(2*pi*(f*.5+(u>12?(u-12)/(2*(cycle-12)):0)));
  const dir=u>=10?-1:1,hop=moving&&rabbit?Math.abs(Math.sin(f*2*pi)):0;
  const grazing=!moving&&u>2.8&&u<6.7;
  const size=rabbit?(moving?90:grazing?76:69):grazing?131:139;
  return {x,y:rabbit?696:677,dir,hop,size,key:id+(moving?'Run':grazing?'Nibble':'')};
}
function hillside(list){
  const a=Garden.age(s),gdn=s.garden,kind=Garden.tree(s);
  const w=a<0?110:a<3?82+a*17:a<Garden.flowerAge?171+17*(a-3):494;
  if(gdn.planted)list.push([438,()=>nameBoard(gdn)]);
  list.push([535,()=>{
    if(a<0){
      shade(790,534,73,16);Produce.draw(g,'sign',3,787,531,120,122);
      Produce.draw(g,'sapling',3,827,535,70,72);
      if(!zen)star(838,453,6+Math.sin(t*3)*2,'#fffce7');
      return;
    }
    shadeTree(w);
    if(a<3)oval(g,790,527,57,15,'#956841a5');
    Produce.draw(g,kind,3,789,532,w,w);
    if(gdn.ribbon){
      const color={sun:'#eeac32',rose:'#d54e3c',sky:'#4e89bd'}[gdn.ribbon];
      treeKnot(a,color);
    }
    if(gdn.first&&a>=Garden.fruitAge&&gdn.lastApple!==s.day){
      Produce.draw(g,'hamper',3,869,542,85,59);
      for(const x of [858,881])Produce.draw(g,'apple',3,x,513,33,32);
    }
  }]);
  gdn.layout.forEach((id,i)=>{
    if(!id)return;
    const [x,y]=Garden.slots[i],size=Garden.sizes[id];
    list.push([y,()=>{
      shade(x,y-4,id==='lamppost'?37:size*.47,13);
      Produce.draw(g,id,3,x,y,size,size);
      if(id==='springPool')for(let j=0;j<3;j++){
        const f=(t*.63+j*.334)%1;
        Air.ring(g,x-6,y-56,f*35,.72*(1-f));
        oval(g,x-6+11*Math.sin(4*j),y-60-21*Math.sin(f*pi),1.8,2.8,'#e0faffd4');
      }
      if(id==='feast')for(let j=0;j<3;j++){
        const f=(t*.35+j*.33)%1;
        oval(g,x-16+5*Math.sin(t+j),y-92-25*f,2,5,'rgba(255,253,227,'+(.45*(1-f))+')');
      }
      if(id==='border'&&gdn.pages.border>1&&F.season(s.day)!==2&&F.night(s)<.4){
        const x0=x+31*Math.sin(t*.84),y0=y-122+11*Math.cos(t*2);
        for(const d of [-1,1])oval(g,x0+d*4,y0,6,3,'#ffffc0',d*Math.sin(t*10));
      }
    }]);
  });
  for(const id of Garden.visitors(s)){
    const b=wildPose(id);
    list.push([b.y,()=>{
      shade(b.x,b.y-2,id==='hare'?24:50,7);
      g.save();g.translate(b.x,b.y-19*b.hop);g.scale(b.dir,1);
      Produce.draw(g,b.key,3,0,0,b.size,b.size);g.restore();
    }]);
  }
}
function gardenGlow(){
  const a=s.garden,night=F.night(s),lamp=a.layout.indexOf('lamppost'),seat=a.layout.indexOf('seat');
  g.save();
  if(Garden.blooming(s)){
    const burst=t-bloomAt;
    for(const [i,[r,u,v,z]] of grass.slice(0,burst>=0&&burst<9?124:35).entries()){
      const f=i<35?(r+t*(.085+.056*z))%1:clamp((burst-z*1.7)/(4+u*3));
      if(!f||f===1)continue;
      const x=596+360*u+f*(210*v-58)+34*Math.sin(f*7+u*18),y=164+109*v+427*f;
      g.globalAlpha=Math.sin(pi*f)*(.88-.26*night);
      oval(g,x,y,3.9+1.8*u,2.8,i%3?'#fff0ec':'#ffa2ab',t*1.93+z*24);
    }
  }
  g.globalAlpha=1;
  if(night>.05){
    g.globalCompositeOperation='screen';g.globalAlpha=night;
    if(lamp>=0){
      const [x,y]=Garden.slots[lamp];
      glow(g,x,y-96,154,'#e59a4433');
      for(const d of [-1,1]){
        glow(g,x+d*36,y-128,46,'#ffc556aa');
        oval(g,x+d*36,y-128,5,8,'#fff2ae');
      }
    }
    if(a.opened||lamp>=0&&a.pages.lamppost>=2&&Garden.age(s)>=Garden.flowerAge){
      for(let j=0;j<=18;j++){
        const x=588+22*j,y=292+41*Math.sin((j%9)*pi/9);
        if(j!==0)line(g,x-22,292+41*Math.sin(((j-1)%9)*pi/9),x,y,'#ffc57377',1.6);
        glow(g,x,y+6,17,'#fba82fbd');oval(g,x,y+5,3.5,5,j%3?'#ffdb78':'#ff8a51');
      }
    }
    if(a.opened){
      glow(g,801,381,247,'#f3b86138');
      for(let j=0;j<7;j++){
        const x=624+56*j,y=216+37*Math.sin(j*pi/6),h=17+(j%2)*13;
        if(j)line(g,x-56,216+37*Math.sin((j-1)*pi/6),x,y,'#ffde9988',1.4);
        line(g,x,y,x,y+h,'#ffdd99b7',1.35);
        g.globalAlpha=night*(.83+.16*Math.sin(j*1.9+t*2.2));
        glow(g,x,y+h,26,'#f9ae42a8');
        star(x,y+h,9+2*Math.sin(j+t),'#fff4b8');
      }
      g.globalAlpha=night;
    }
    if(seat>=0&&a.pages.seat>=2){
      const [x,y]=Garden.slots[seat];
      glow(g,x,y-69,167,'#f9be574f');
      for(const [r,u,v] of leaves.slice(0,19)){
        const px=x-113+225*u+9*Math.sin(t+r*24),py=y-132+102*v+14*Math.sin(r*46+t*.8);
        g.globalAlpha=night*(.5+.5*Math.sin(1.64*t+13*r));glow(g,px,py,13,'#ffe775');oval(g,px,py,2.4,2,'#fff88d');
      }
    }
  }
  g.restore();
}
function gardenMoment(what){
  if(s.place!=='garden')return;
  stop();ball=null;
  if(what==='layout'){
    [s.x,s.y]=W.ground(s,s.x,s.y);
    [dog.x,dog.y]=dogSpot(dog.x,dog.y);dogMode('work',4);
  }else{
    s.x=743;s.y=676;dir=1;dogMode('work',13);dog.x=864;dog.y=702;dog.dir=-1;
    if(what==='plant')work();
    if(what==='bloom')bloomAt=t;
    if(Garden.party(s)&&view[2]<670&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      guestAt=t;sweep='guests';
    }
  }
  refresh(true);fit();
}
function draw(){
  if(!s)return;
  resize();refresh();positionLabels();
  const bg=Air.imageFor(s);
  if(bg.naturalWidth)g.drawImage(bg,0,0,1600,900);
  else{g.fillStyle='#839775';g.fillRect(0,0,1600,900)}
  distant();window.Skyline?.view(g,s,t);hearth();lightOnWater();snowTracks();
  const list=[],[first,end]=W.plotRange(s);
  for(let i=first;i<end;i++)list.push([plots[i][1],()=>drawPlot(i)]);
  if(target?.points.length&&!target.pathOnly&&!zen)oval(g,...target.points.at(-1),15,6,'#fff5ce9a');
  farmProps(list);Pasture.paint(s,list,g,t,shade);Rare.paint(s,list,g,t,shade);neighbors(list);
  if(s.place==='garden')hillside(list);
  Reunion.pose({dir,pose:bench?'sit':walking?'walk':lock>t?'work':'idle'});
  Reunion.paint(s,list,g,t,zen);Visiting.paint(s,list,g,t,zen);
  Countryside.paint(s,list,g,t,zen,shade,bed);
  if(bench!=='boat')list.push([dog.y,()=>{
    const h=personHeight(dog.y)*.475;
    renderActor('dog',dog,dog.mode,h,t-dog.since);
    if((s.delights.includes('wreath')||s.keepsakes[3]&&F.season(s.day)===3)&&(dog.mode==='idle'||dog.mode==='work')){
      const x=dog.x+dog.dir*h*(dog.mode==='work'?.016:.295),y=dog.y-h*.88;
      for(let i=0;i<5;i++)oval(g,x+5*Math.cos(i*1.256),y+5*Math.sin(i*1.256),4,3,'#fffef0');
      oval(g,x,y,3,3,'#ffbf3e');
    }
  }]);
  if(bench==='boat'){
    if(zen&&view[2]<1400)focus=Countryside.boatX(t);
  }else if(bench){
    const seat=bench==='garden'&&Garden.slots[s.garden.layout.indexOf('seat')];
    const pos=bench==='beach'?[1154,604,151,-1]:bench==='lake'?[1345,553,168,-1]:seat?[seat[0]-23,seat[1]-50,159,1]:bench==='table'?[649,466,217,1]:bench==='forest'?[1174,348,129,-1]:bench==='porch'?[308,387,158,1]:[366,664,159,1];
    list.push([pos[1]+76,()=>Actors.sit(g,s.role,...pos,Actors.outfit(s))]);
  }else{
    list.push([s.y,()=>renderActor(s.role,{x:s.x,y:s.y,dir},walking?'walk':lock>t?'work':'idle',personHeight(s.y),t,
      s.carry&&Haul.level(s)<=2&&s.place!=='cottage'&&!(zen&&(Friends.festival(s)||['lake','ranch','garden'].includes(s.place)))?goods:null)]);
  }
  list.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());
  if(ball){
    const f=clamp((t-ball.start)/.78,0,1),x=ball.back?dog.x+dog.dir*54:ball.x0+(ball.x-ball.x0)*f;
    const y=ball.back?dog.y-72:ball.y0+(ball.y-ball.y0)*f-158*Math.sin(f*pi);
    oval(g,x,y,13,13,'#ad402b');oval(g,x-3,y-3,9,9,'#f4824c');oval(g,x-5,y-6,3,3,'#fff6bb');
  }

  Air.light(g,s,t,lamps[s.place]);window.Skyline?.view(g,s,t,true);windows();bridgeLights();Air.weather(g,s,t);porchFirefly();
  if(s.place==='coast')Coast.lights(s,g,t);
  if(s.place==='garden')gardenGlow();
  Countryside.light(s,g,t,bench);Reunion.light(s,g,t);
  for(const f of fx){
    const a=t-f.start;if(a<0)continue;
    g.globalAlpha=clamp((1.4-a)*2.6,0,1);
    if(f.water){if(a<.46)oval(g,f.x,f.y+430*a*a,3,7,'#95e6ff',.23)}
    else{
      g.textAlign='center';g.font='bold '+f.size+'px sans-serif';g.lineWidth=5;g.strokeStyle='#4c2d1f87';
      g.strokeText(f.str,f.x,f.y-61*a);g.fillStyle=f.col;g.fillText(f.str,f.x,f.y-61*a);
    }
    g.globalAlpha=1;
  }
}

function pick(x,y){
  const hit=([a,b,c,d])=>x>=a&&x<=c&&y>=b&&y<=d;
  if(Math.abs(x-dog.x)<72&&Math.abs(y-dog.y+44)<55)return ['dog'];
  const companion=Rare.hit(s,x,y);
  if(companion)return ['rareCare',companion];
  const gath=gatherables.find(k=>Math.abs(k.x-x)<51&&Math.abs(k.y-y-19)<48);
  if(gath)return ['find',gath.key];
  const who=people.find(p=>Math.abs(p.x-x)<65&&y>p.y-personHeight(p.y)-9&&y<p.y+21);
  if(who)return ['talk',who.id];
  if(s.place==='yard'&&Tide.chime(s)&&Math.abs(x-396)<45&&Math.abs(y-321)<76)return ['chime'];
  const at=Countryside.hit(s,x,y);if(at)return at;
  const animal=Pasture.hit(s,x,y);if(animal)return ['pasture',animal];
  if(s.place==='garden')for(const id of Garden.visitors(s)){
    const b=wildPose(id);
    if(Math.abs(b.x-x)<b.size*.57&&y>b.y-b.size-9&&y<b.y+8)return ['wild',id];
  }
  const [start,end]=W.plotRange(s);
  for(let i=start;i<end;i++){
    const [px,py]=plots[i];
    const tall=s.plots[i]?.id==='maize'&&F.ripe(s.plots[i]);
    if(Math.abs(x-px)<(py<600?80:91)&&y>py-(tall?120:92)&&y<=py+58)return ['plot',i];
  }
  for(const name of s.buildings)if(H.ids.includes(name)&&H.items[name].place===s.place){
    const [u,v,w]=W.buildings[name];
    if(Math.abs(x-u)<w*.5&&y>=v-w&&y<=v+15&&name!=='roseGate')return ['building',name];
  }
  if(F.fieldCost(s)){
    for(let i=end;i<(s.place==='yard'?6:10);i++)if(Math.abs(plots[i][0]-x)<88&&Math.abs(plots[i][1]-y)<61)return ['clear'];
  }
  const p=signs.slice().reverse().find(q=>hit(q.rect));
  if(p)return [p.kind,p.arg];
  return ['walk'];
}
function rest(where){
  stop();bench=where;focus=where==='table'?785:where==='forest'?1147:338;
  if(zoom>1)zoom=1;
  if(where==='table'){
    tableGuest=s.guest;
    camX=785;focus=null;
  }
  H.enjoy(s,'rest',3);
  if(where==='boat'){ball=null;focus=Countryside.boatX(t);return}
  if(where==='beach'){focus=1098;ball=null;runDog(1040,674,280,'rest',60);return}
  if(where==='lake'){focus=1306;ball=null;runDog(1215,712,280,'rest',60);return}
  if(where==='garden'){
    const [u,v]=Garden.slots[s.garden.layout.indexOf('seat')];
    focus=u+46;ball=null;runDog(u+108,Math.min(799,v+48),290,'rest',36);return;
  }
  const [x,y]=where==='table'?[564,604]:where==='forest'?[1060,469]:where==='porch'?[222,523]:[501,714];
  runDog(x,y,270,'rest',17);
}
function showLights(){
  lanternAt=t;ball=null;
  [s.x,s.y]=[1094,666];dir=1;
  dogMode('work',14);dog.x=1203;dog.y=685;dog.dir=-1;
  refresh(true);fit();
  sweep=true;
  if(view[2]<1200)camX=1085;
}
function resolveSign(k){return signs.find(p=>p.key===k)}
function snapshot(copy=false){
  const old=zen;zen=true;draw();zen=old;
  if(copy)return canvas;
  try{return canvas.toDataURL('image/jpeg',.94)}catch(_){return null}
}
window.Scene={ready,setState,update,draw,pick,point,stop,go,queuePlot,cancelPlots,work,rest,pat,call,fetchBall,sniff,text,splash,trail,plots,
  shift,fit,magnify,pan,showLights,gardenMoment,resolveSign,snapshot,
  lookAt(x){if(view[2]<1350)focus=clamp(x,view[2]/2,1600-view[2]/2)},
  get zoom(){return zoom},get restAt(){return bench},get pathOnly(){return !!target?.pathOnly},
  get position(){return view.slice()},get people(){return people},get finds(){return gatherables},
  refresh(){
    if(s.place==='terrace'||s.place==='ranch'){
      [s.x,s.y]=W.ground(s,s.x,s.y);
      [dog.x,dog.y]=W.ground(s,dog.x,dog.y);
    }
    refresh(true);updateBasket()
  },
  quiet(v){zen=v;if(!v){bench=false;tableGuest='';sweep=false}}
};
})();

;
// 第一人称水边。判定和背包交给 Angling.Cast，这里只处理视角、声音和触摸。
(() => {
  'use strict';
  const A=window.Angling,F=window.Farm,art=window.Produce;
  const {clamp,ring,oval}=Air;
  const el=document.getElementById('fishing');
  const $=q=>el.querySelector(q);
  const pic=k=>'<canvas data-item="'+k+'"></canvas>';
  const redraw=(root=el)=>root.querySelectorAll('[data-item]').forEach(c=>art.picture(c));
  el.innerHTML=`
    <canvas id="pond" aria-label="在水面上轻点抛竿，咬钩时按下提竿，松手放线。"></canvas>
    <div class="fish-top">
      <button data-fish="exit" class="fish-back" aria-label="收竿离开"><svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg>岸上</button>
      <div class="fish-title"><b id="waterName"></b><small id="riverTime"></small></div>
      <button data-fish="book" class="fish-book">${pic('fishbook')}鱼册</button>
      <button data-fish="help" class="fish-help" aria-label="钓鱼方法">?</button>
    </div>
    <button id="rodBudget" data-fish="pier" aria-live="polite"></button>
    <div id="fight" hidden>
      <div class="tension-label"><b id="strength">线的松紧</b><span id="length"></span></div>
      <div class="tension"><i></i></div>
      <div class="retrieve"><i></i></div>
    </div>
    <div id="floatHint" role="status"></div>
    <div id="castTools">
      <button data-fish="bait" id="bait">${pic('worm')}<span>蚯蚓</span><small>换饵</small></button>
      <button id="strike" aria-label="抛竿"><canvas data-item="reel"></canvas><strong>抛竿</strong></button>
    </div>
    <div id="baitBox" hidden></div>
    <div id="fishResult" role="status" hidden></div>
  `;
  const cv=$('#pond'),g=cv.getContext('2d',{alpha:false});
  const out=$('#fishResult'),hint=$('#floatHint'),strike=$('#strike'),box=$('#baitBox');
  let s,spot,hooks,c=null,time=0,lastPhase='',nibble=false,reelAt=0,hold=null,castId=0;
  let lens=[0,0,1600,900],origin=[758,535],resultAt=0,lip=0,budgetDay=0,budgetLevel=0;
  const misses={
    early:['收得早了','饵还好好地挂在钩上。等漂有大动作再提竿。'],
    tease:['只是试了试饵','刚才那几下是小鱼轻啄。等它把漂拖走。'],
    stolen:['水面又静了','提上来一看，饵已经没了。换个落点试试。'],
    late:['鱼吐钩了','漂都回正了。下回看到急沉、横移或送漂就提。'],
    broken:['线绷断了','鱼往外冲时松松手，等拉力小了再收。'],
    slack:['鱼甩掉了钩','线松得太久，鱼跑了。下次记得接着收。']
  };
  const active=()=>!el.hidden;
  const independent=()=>s.flags.includes('watchFloat');
  const withJoe=()=>spot==='dock'&&Friends.together(s)&&s.guest!=='angler';
  function resize(){
    const w=cv.clientWidth,h=cv.clientHeight;
    if(!w||!h)return;
    const r=Math.min(devicePixelRatio||1,2,2200/w,1560/h);
    if(cv.width!==Math.round(w*r)||cv.height!==Math.round(h*r)){
      cv.width=Math.round(w*r);cv.height=Math.round(h*r);
    }
    const vw=Math.min(1600,900*w/h),vh=Math.min(900,1600*h/w);
    const cx=c?clamp(c.x,vw/2,1600-vw/2):800;
    const left=cx-vw/2,top=(900-vh)*.49;
    lens=[left,top,vw,vh];
    g.setTransform(cv.width/vw,0,0,cv.height/vh,-left*cv.width/vw,-top*cv.height/vh);
  }
  function open(state,id,callbacks){
    if(!A.spots[id])return;
    s=state;spot=id;hooks=callbacks;
    time=0;el.hidden=false;c=null;castId=0;lastPhase='';origin=[760,517];
    $('#waterName').textContent=A.spots[id].name;
    redraw();idle();frame(0);
  }
  function leave(){
    if(!active())return;
    if(c&&!c.settled&&['miss','land'].includes(c.phase))c.finish(s);
    drop();c=null;el.hidden=true;out.hidden=true;box.hidden=true;
    hooks.save();hooks.exit();
  }
  function bait(){
    const btn=$('#bait'),k=s.bait;
    btn.innerHTML=pic(k)+'<span>'+A.baits[k].name+'</span><small>换饵</small>';redraw(btn);
  }
  function remaining(){
    budgetDay=s.day;budgetLevel=A.level(s,spot);
    const n=A.left(s,spot),budget=$('#rodBudget');
    const rod=window.Gear?.level(s,'rod')||1;
    const upgrade=budgetLevel<4?'升级':'详情';
    budget.innerHTML='<b>可带走 '+n+' / '+A.limit(s,spot)+' 条</b><span>钓位 '+A.numerals[budgetLevel-1]+' · '+upgrade+' ›</span>'+
      (rod>1?'<small>'+Gear.names[rod]+' 级竿 −'+Gear.ease(s)+'%</small>':'');
    budget.disabled=!!c&&!c.settled;
    budget.classList.toggle('full',!n);
    budget.setAttribute('aria-label',A.spots[spot].name+'今天还可带走 '+n+' 条，钓位'+upgrade);
    if(!c&&!n)say('今天已带够了。可以继续钓，鱼会自动放流。');
    if(c?.settled){
      out.querySelector('[data-fish="change"]').hidden=!!n;
      out.querySelector('.fish-rest').hidden=!!n||c.reason==='limit';
    }
  }
  function idle(){
    c=null;hold=null;lastPhase='';out.hidden=true;
    el.dataset.phase='ready';el.classList.remove('fish-on');
    box.hidden=true;$('#castTools').hidden=false;$('#fight').hidden=true;
    $('#bait').disabled=false;strike.classList.remove('holding');bait();button('抛竿');
    say(withJoe()?'老乔用的是蓝漂，红漂是你的。':independent()?'':'轻点水面选落点，或按「抛竿」');
    remaining();
    resize();
  }
  function selectBait(){
    if(c&&!c.settled)return;
    idle();
    box.innerHTML='<div class="bait-head"><b>今天挂什么饵？</b><button data-fish="hideBait" aria-label="关闭鱼饵盒">×</button></div>'+
      '<small>'+A.report(s,spot)+'</small>'+
      Object.entries(A.baits).map(([k,b])=>'<button class="bait-type '+(k===s.bait?'selected':'')+'" data-fish="use" data-bait="'+k+'">'+pic(k)+'<span><b>'+b.name+'</b><small>'+b.hint+'</small></span></button>').join('')+
      '<small>不限竿数。每处能带走的鱼有上限，谷中午夜恢复。</small>';
    box.hidden=false;redraw(box);
  }
  function button(label){
    if(strike.lastElementChild.textContent!==label){
      strike.lastElementChild.textContent=label;strike.setAttribute('aria-label',label);
    }
  }
  function say(label){
    if(hint.textContent!==label)hint.textContent=label;
    hint.hidden=!label;
  }
  function cast(x,y){
    strike.classList.remove('holding');
    const [l,t,w,h]=lens;
    const tx=clamp(x??origin[0],l+w*(withJoe()?.265:.145),l+w*.785);
    const ty=clamp(y??origin[1],Math.max(325,t+h*.35),Math.min(741,t+h*.744));
    origin=[tx,ty];castId++;
    c=new A.Cast(s,spot,s.bait,tx,ty);
    out.hidden=true;box.hidden=true;nibble=false;lip=0;
    $('#castTools').hidden=false;$('#bait').disabled=true;
    hooks.save();remaining();Nature.play('cast');phase();
  }
  function take(pointer,x,y){
    if(!active()||!hooks.playing()||hold!==null)return;
    if(!box.hidden){box.hidden=true;return}
    if(!c){cast(x,y);return}
    if(c.phase==='fight'){hold=pointer;c.held=true;phase();return}
    if(c.phase==='drift'||c.phase==='bite'){
      if(c.strike()){hold=pointer;reelAt=time;Nature.play('land')}
      phase();
    }
  }
  function drop(pointer){
    if(pointer!==undefined&&hold!==pointer)return;
    hold=null;
    if(c)c.held=false;
  }
  for(const target of [cv,strike]){
    target.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button>0)return;
      e.preventDefault();target.setPointerCapture?.(e.pointerId);
      if(target===cv){
        const r=cv.getBoundingClientRect();
        const x=lens[0]+(e.clientX-r.left)*lens[2]/r.width;
        const y=lens[1]+(e.clientY-r.top)*lens[3]/r.height;
        take(e.pointerId,x,y);
      }else take(e.pointerId);
    });
    for(const k of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(k,e=>drop(e.pointerId));
    target.addEventListener('contextmenu',e=>e.preventDefault());
  }
  strike.addEventListener('click',e=>{if(!e.detail&&hold===null){take('assist');drop('assist')}});
  window.addEventListener('blur',()=>drop());
  document.addEventListener('visibilitychange',()=>drop());
  window.addEventListener('keyup',e=>{if(e.code==='Space')drop('space')});
  function key(e){
    if(e.code==='Escape'){
      if(!box.hidden)box.hidden=true;
      else if(!out.hidden)idle();
      else leave();
      return;
    }
    if(e.code==='Space'){
      e.preventDefault();
      if(!e.repeat){
        if(!out.hidden){idle();cast()}
        else take('space');
      }
    }
  }
  el.addEventListener('click',e=>{
    const control=e.target.closest('[data-fish]');if(!control||!active()||!hooks.playing())return;
    const cmd=control.dataset.fish;
    if(cmd==='exit'){leave();return}
    if(cmd==='pier'){
      if(!c||c.settled){box.hidden=true;hooks.pier?.(spot)}
      return;
    }
    if(cmd==='change'){
      if(c&&!c.settled)return;
      leave();hooks.spots?.();return;
    }
    if(cmd==='help'||cmd==='book'){drop();hooks[cmd]();return}
    if(cmd==='bait'){selectBait();return}
    if(cmd==='hideBait'){box.hidden=true;return}
    if(cmd==='use'){
      const b=control.dataset.bait;
      if(Object.hasOwn(A.baits,b)){s.bait=b;hooks.save();idle();say(A.baits[b].hint)}
      return;
    }
    if(time-resultAt<.26||!c?.settled)return;
    if(cmd==='again'){idle();cast()}
    if(cmd==='spot')idle();
    if(cmd==='release'){
      if(c.release(s)){
        Nature.play('plop');Hearth.enjoy(s,'release',3);
        idle();say('它甩了一下尾巴，游回了深水。放流不占带走的名额。');hooks.save();
      }
    }
  });
  function finish(){
    if(!c.finish(s))return;
    drop();resultAt=time;$('#fight').hidden=true;
    const miss=c.phase==='miss';
    el.classList.remove('fish-on');$('#castTools').hidden=true;
    let title,text,icon='',extra='',small='',record=false,value='',rare=false;
    if(miss){
      [title,text]=misses[c.reason];
      Nature.play(c.reason==='broken'?'snap':'plop');
    }else{
      const v=c.catch;
      Nature.play('land');icon='<canvas data-item="'+v.id+'" data-size="440"></canvas>';
      if(v.odd){
        title=A.catches[v.id].title;text=A.catches[v.id].text;
        small=v.id==='shell'?(c.reason==='basket'?'仓库已满，珍珠贝留在水里':'已入库'):'记进手记';
      }else{
        title=F.data[v.id].name;record=v.record;rare=A.rare(v.id);
        text=v.cm+' 厘米　·　'+A.weightLabel(v.g);
        small=c.entry.kept?'已入库。放回水里不占名额。':(c.reason==='limit'?'上岸时名额已满':'仓库放不下了')+'，已自动放流，鱼册照常记录。';
        value='<b class="fish-value">'+(rare?'珍稀　·　':'')+'上岸时收购价 '+F.price(s,v.id)+' 金币</b>'+
          (v.award?'<b class="hook-award">十六种集齐了！老乔送来金钩徽章和 180 金币。</b>':'');
        if(v.record)Hearth.enjoy(s,'record',5);
        if(c.entry.kept)extra='<button data-fish="release" class="soft">放回水里</button>';
        else Hearth.enjoy(s,'release',3);
      }
    }
    if(withJoe()){
      const advice=miss?({
        early:'别着急，留点工夫看水。',tease:'它刚才只尝了一口。',stolen:'我这边也没动静。换个地方试试？',
        late:'不要紧，下回再遇见它。',slack:'它回头了，你也得跟着收一点。',broken:'手腕放松些，等它游累了。'
      })[c.reason]:c.catch.odd?'哈哈，钓鱼的人永远猜不到下一竿。':record?'真漂亮。我替你记下今天的水色。':'小心手，鱼鳍扎人。';
      small='老乔说，“'+advice+'”'+(!miss&&!c.catch.odd?'　'+small:'');
    }
    say('');
    out.className=miss?'emptyCast':rare?'landed rare-catch':'landed';
    out.innerHTML=(icon?'<div class="catchPic">'+icon+'</div>':'')+
      '<div class="catchText"><h3>'+title+(record?'<em>个人纪录</em>':'')+'</h3><p>'+text+'</p>'+
      value+(small?'<small>'+small+'</small>':'')+
      '<small class="fish-rest">这里今天带鱼的名额已满，下一尾会自动放流。</small>'+
      '<div class="catchButtons">'+extra+'<button data-fish="spot" class="soft">换落点</button><button data-fish="again" class="primary">再来一竿</button>'+
      '<button data-fish="change" class="soft">换钓位</button></div></div>';
    remaining();out.hidden=false;out.scrollTop=0;redraw(out);hooks.save();
  }
  function phase(){
    if(!c)return;
    const stage=c.phase;
    if(stage!==lastPhase){
      lastPhase=stage;el.dataset.phase=stage;
      if(stage==='flight'){say('');button('抛出')}
      if(stage==='drift'){Nature.play('plop');button('提竿');say('')}
      if(stage==='bite'){
        if(!independent())Nature.play('bite');
      }
      if(stage==='fight'){
        el.classList.remove('fish-on');$('#fight').hidden=false;
      }
      if(stage==='land'||stage==='miss')finish();
    }
    if(stage==='bite'){
      const guide=!independent();
      button(guide?'快提竿':'提竿');el.classList.toggle('fish-on',guide);
      say(guide?({sink:'黑漂了',run:'漂在横走',lift:'送漂了'})[c.signal]+'，现在提竿！':'');
    }
    if(stage==='drift'){
      if(independent()){say('');return}
      if(c.dip>.15&&!nibble){nibble=true;Nature.play('nibble');lip=time+.91}
      if(c.dip<.04)nibble=false;
      say(lip>time?'有鱼碰饵，别急……':c.time>2.3&&castId>1?'':'看漂，轻轻点头时再等等');
    }
    if(stage!=='fight')return;
    if(c.held&&reelAt<time){Nature.play('reel');reelAt=time+.11+c.stress*.048}
    const warning=c.stress>.725,loose=c.loose>.32;
    $('#strength').textContent=warning?'线快绷紧了':loose?'线太松了':c.relief?'张力增长 −'+c.relief+'%':'鱼线张力';
    $('#fight').className=warning?'tight':loose?'loose':'';
    $('#length').textContent='离岸 '+Math.max(.1,c.far*(3.6+c.depth*4.5)).toFixed(1)+' 米';
    $('.tension i').style.left=c.stress*100+'%';
    $('.retrieve i').style.width=clamp(1-c.far)*100+'%';
    strike.classList.toggle('holding',c.held);
    button(warning?'松手':c.held?'收线中':'按住收线');
    say(warning?'松一松，让它游一会儿':loose?'赶快把线收紧':'按住收线，快到红色就松手');
  }

  // 竿尖和鱼漂始终以同一个水面交点为锚。竿身是连续变细、受力弯曲的竹节。
  const rodColors=[
    ['#402919','#b97838','#f2c777','#f9e5ad','#3f2921','#e4b85d'],
    ['#372318','#90512e','#ce9250','#ffdc94','#234c42','#e8b44d'],
    ['#153833','#377365','#8ac3a8','#f0f3c1','#303832','#e5d6a2'],
    ['#18243b','#34476a','#7988a0','#fff4d4','#5c3a1c','#ffcf5e']
  ];
  function rod(x,y,fight,flight,body){
    const [l,t,w,h]=lens,shoulder=l+w*.89,base=t+h*1.16;
    const stress=fight?c.stress:0,jolt=fight?Math.sin(c.time*19)*c.pull*8:0;
    const start=fight?Math.exp(-c.time*8):0;
    const toss=flight?Math.sin(Math.PI*(1-body))*.8:0;
    const raise=135*start+170*toss+(fight?100:0);
    const tx=clamp(l+w*.716+(x-(l+w*.5))*.135+6*Math.sin(time*.85)+jolt+54*toss,l+w*.57,l+w*.90);
    const ty=t+h*.378+Math.sin(time*.99)*5-raise+stress*106+jolt;
    const cx=shoulder-w*.051+30*toss,cy=(ty+base)*.5-stress*177-48;
    const at=q=>[(1-q)**2*shoulder+2*q*(1-q)*cx+q*q*tx,(1-q)**2*base+2*q*(1-q)*cy+q*q*ty];
    g.save();g.lineCap='round';g.lineJoin='round';
    const thin=Math.min(1,w/980)*.34+.78;
    // 收线时绷直，松手时自然垂下来。
    if(c&&!c.settled){
      for(const [color,size] of [['#233c4490',3.4],['#fffce2e0',1.65]]){
        g.lineWidth=size;g.strokeStyle=color;g.beginPath();g.moveTo(tx,ty);
        g.quadraticCurveTo((tx+x)/2+(fight?5:18),(ty+y)/2+(fight?12*(1-stress):54+7*Math.sin(time*2)),x,y);g.stroke();
      }
    }
    const tier=window.Gear?.level(s,'rod')||1,palette=rodColors[tier-1];
    for(const [color,scale,offset] of [[palette[0],1.07,0],[palette[1],.87,0],[palette[2],.34,-.17],[palette[3],.105,-.35]]){
      let [u,v]=at(0);
      g.strokeStyle=color;
      for(let i=1;i<=55;i++){
        const q=i/55,[a,b]=at(q),width=(34-29*q)*thin;
        g.lineWidth=width*scale;g.beginPath();g.moveTo(u+width*offset,v);g.lineTo(a+width*offset,b);g.stroke();
        u=a;v=b;
      }
    }
    for(const q of [.12,.16,.29,.49,.66,.805,.916,.996]){
      const [a,b]=at(q),[u,v]=at(q-.012),ww=(34-29*q)*thin;
      g.save();g.translate(a,b);g.rotate(Math.atan2(v-b,u-a)-Math.PI*.5);
      g.lineWidth=1;g.fillStyle=palette[4];g.fillRect(-ww*.62,-3,ww*1.24,Math.max(7,ww*.48));
      g.fillStyle=palette[5];g.fillRect(-ww*.62,.5,ww*1.24,1.65);
      if(tier===4)g.fillRect(-ww*.53,-6,ww*1.06,1.7);
      g.strokeStyle='#50341d';g.lineWidth=2.8;g.beginPath();g.ellipse(-ww*.51-3,0,4.5,7.5,.1,0,Math.PI*2);g.stroke();
      g.restore();
    }
    g.restore();
  }
  function float(x,y,dip,flight,f){
    const h=(lens[2]<700?102:94)*clamp(1+(y-525)*.00049,.8,1.11);
    const dy=dip*h+Math.sin(time*2.24)*2;
    const tilt=flight?.6-f*1.5:c?.signal==='run'&&c.phase==='bite'?.61:Math.sin(time*1.86)*.068+dip*.15;
    if(!flight){
      g.save();g.globalAlpha=.22*(1-clamp(dip));g.translate(x,y);g.scale(1,-.48);
      art.draw(g,'float',3,0,13,h,h);g.restore();
      g.save();g.beginPath();g.rect(x-2*h,y-2*h,4*h,2*h);g.clip();
    }else g.save();
    g.translate(x,y+dy+9);g.rotate(tilt);
    if(F.night(s)>.28)Air.glow(g,0,-h*.83,h*.26,'#ffec8ebe');
    art.draw(g,'float',3,0,0,h,h);
    if(F.night(s)>.28)oval(g,0,-h*.94,3.6,7,'#ffffaf');
    g.restore();
    if(!flight){
      const t=c.time,r=c.phase==='bite'?1:c.dip;
      ring(g,x,y,18+Math.sin(t*2)*2,.88,.24);
      if(c.phase==='drift'&&t<1.3)for(let j=0;j<2;j++)ring(g,x,y,(t-j*.2)*96,1-t/1.3);
      if(r||c.phase==='bite')for(let j=0;j<2;j++){
        const a=(t*1.74+j*.5)%1;ring(g,x,y,18+a*(c.phase==='bite'?88:48),1-a);
      }
    }
  }
  function spray(x,y,q,amp){
    for(let i=0;i<21;i++){
      const life=(q*.95+i*.39)%1;
      const u=x+Math.sin(i*48.7)*(22+life*83)*amp;
      const v=y-(life-life*life)*amp*(60+i*8);
      g.globalAlpha=.9*(1-life);
      oval(g,u,v,1+i%4,2+i%6,'#e9fdff',i*.19);
    }
    g.globalAlpha=1;
  }
  function companion(){
    // 老乔的青色小漂始终在左侧远水。鱼线从画外来，轻摆时不发玩家的咬口声。
    if(!withJoe())return;
    const [l,t,w,h]=lens;
    const x=l+w*.16+6*Math.sin(time*.66),y=t+h*.435+2*Math.cos(time*1.8);
    const scale=clamp(w/1250,.82,1.25);
    g.save();
    g.lineCap='round';g.lineWidth=1.4;g.strokeStyle='#fff8dcb0';
    g.beginPath();g.moveTo(l-w*.03,t+h*.29);g.quadraticCurveTo(l+.08*w,y-20,x,y);g.stroke();
    g.translate(x,y);g.scale(scale,scale);
    ring(g,0,0,14+Math.sin(time*2),.62);
    g.globalAlpha=.22;oval(g,0,10,5,12,'#1d6674');g.globalAlpha=1;
    const drift=(time+2.8)%11.7;
    const dip=drift<.86?Math.pow(Math.sin(drift*Math.PI/.86),2)*12:0;
    if(dip)ring(g,0,0,17+drift*41,1-drift);
    g.beginPath();g.rect(-40,-75,80,75);g.clip();
    g.translate(0,dip);g.rotate(.09*Math.sin(time*1.7));
    g.fillStyle='#274c51';g.fillRect(-1,-51,2,52);
    oval(g,0,-14,6.8,14,'#18424c');oval(g,0,-15,5.8,12.8,'#338eb6');
    oval(g,-2,-18,1.5,5.5,'#a7ecf3');oval(g,0,-13,6,2.7,'#fff8d5');
    oval(g,0,-49,2.6,5,'#1a638b');g.restore();
  }
  function draw(){
    resize();
    const bg=Air.imageFor(s,'fishing-'+spot);
    if(bg.naturalWidth)g.drawImage(bg,0,0,1600,900);
    else{g.fillStyle='#458d85';g.fillRect(0,0,1600,900)}
    Air.water(g,s,time,0,spot==='pool'?342:288,1600,557,210);
    companion();
    Air.light(g,s,time,spot==='dock'?[[336,114,67]]:[],true);
    Air.weather(g,s,time,true);
    const [l,t,w,h]=lens;
    if(!c||c.settled){rod(l+w*.51,t+h*.6,false,false,1);return}
    let x=c.x+c.drift,y=c.y;
    const f=clamp(c.time/.79),flight=c.phase==='flight',fight=c.phase==='fight';
    if(flight){
      x=(l+w*.81)*(1-f)+c.x*f;y=(t+h*.54)*(1-f)+c.y*f-300*Math.sin(f*Math.PI);
    }
    if(fight){
      const k=clamp(c.far);
      const shift=(.07+.067*c.pull)*Math.sin(c.time*2.15)*k;
      x=l+w*(.5+shift)+k*(c.x-l-.5*w);
      y=clamp(t+h*.81+k*(c.y-t-h*.81)+35*c.pull*Math.sin(c.time*5),325,t+h*.85);
      const q=c.time*2.25;
      g.save();g.translate(x,y+18);g.rotate(Math.sin(q)*.38);
      g.globalAlpha=.16+.07*Math.sin(q*.45);
      if(!c.catch.odd){
        const size=38+c.catch.power*65;
        oval(g,0,0,size*.56,size*.156,'#0c4440');
        const tail=12*Math.sin(q*4);
        g.fillStyle='#0c4440';g.beginPath();g.moveTo(-size*.44,0);g.lineTo(-size*.74,-17+tail);g.lineTo(-size*.74,17+tail);g.closePath();g.fill();
      }
      g.restore();
      for(let i=0;i<4;i++){const a=(q+i*.25)%1;ring(g,x,y,18+a*96,1-a)}
      spray(x,y,c.time*2.2,.46+c.pull*.91);
    }
    rod(x,y,fight,flight,f);
    if(!fight){
      float(x,y,c.dip,flight,f);
      if(c.phase==='drift'&&c.time<.46)spray(x,y,c.time*2,.88*(1-c.time/.46));
      if(c.phase==='bite'&&c.time<.36)spray(x,y,c.time*2,.74);
    }
  }
  function frame(dt){
    if(!active())return;
    time+=dt;
    if(budgetDay!==s.day||budgetLevel!==A.level(s,spot)){
      const midnight=budgetDay!==s.day;
      remaining();
      if(!c)say((midnight?'新的一天。':'钓位修好了。')+'今天这里还可带走 '+A.left(s,spot)+' 条鱼。');
    }
    if(c&&!c.settled){c.update(dt);phase()}
    const label='第 '+s.day+' 天　'+F.clock(s)+' · '+F.skyName(s);
    if($('#riverTime').textContent!==label)$('#riverTime').textContent=label;
    draw();
  }
  window.Fishing={open,leave,active,frame,key,drop};
})();

;
// 山谷的手绘菜单。只在打开页面或执行动作时生成，不在画面循环里创建按钮。
(() => {
'use strict';
const F=Farm,W=Valley,L=Life,H=Hearth,R=Friends,A=Angling,S=Scene;
function create(ui){
  const {$,icon,html,item,row,btn,controls,show,close,flash,save,travel,way,rest,view,bedAction,sync,
    beginFishing,tableScene,photo,help,menu}=ui;
  let s,plot=-1,recipe='',fish='',step=0,stockTab='sell',result=null,marketQty=1;
  const bind=value=>{s=value;plot=-1;recipe='';fish='';step=0;result=null;stockTab='sell';marketQty=1};
  const tabs=(id,list,key)=>'<div class="tabs">'+list.map(([k,label])=>btn(id,label,k===key?'on':'',k)).join('')+'</div>';
  const name=k=>k==='grain'?'混合饲料':F.data[k]?.name||'鲜鱼';
  const title=k=>W.places[k].title;
  const pill=text=>'<span class="pill">'+text+'</span>';
  const text=(t,cls='')=>'<p class="'+cls+'">'+t+'</p>';
  const go=(place,label='去看看',cls='soft')=>btn('travel',label,cls,place);
  const small=(label)=>'<small>'+label+'</small>';
  const strip=(pic,title,body)=>'<div class="strip">'+item(pic)+'<div><b>'+title+'</b>'+small(body)+'</div></div>';
  const note=body=>'<div class="note">'+body+'</div>';
  const localWindow=(key,round=0)=>'<span data-hours="'+key+'" data-round="'+round+'">'+F.localWindow(s,key,Date.now(),round)+'</span>';
  const tile=(act,k,pic,label,muted='',cls='')=>btn(act,item(pic)+'<span>'+label+(muted?small(muted):'')+'</span>','tile '+cls,k);
  const nextAt=(place,act)=>{if(s.place===place)act();else travel(place,act)};
  const avatar=(id)=>'<canvas class="neighbor" data-character="'+R.kind(s,id)+'"></canvas>';
  const guest=id=>html(F.friend(s,id));
  const moveIn=(id,tab)=>nextAt(id,()=>market(tab));
  const near=()=>S.people.length?'<div class="tiny-friends">'+S.people.map(o=>btn('approach',guest(o.id),'soft',o.id)).join('')+'</div>':'';

  function map(){
    const coords={yard:[18,80],meadow:[18,53],wood:[47,45],garden:[43,17],village:[81,51],brook:[57,84],
      works:[62,57],lake:[78,21],ranch:[15,22],terrace:[80,80],wheat:[39,67]};
    const pins=Object.entries(coords).map(([id,[x,y]])=>{
      const isHere=s.place===id;
      return '<div class="pin" style="left:'+x+'%;top:'+y+'%">'+btn('travel',(isHere?'<i></i>':'')+title(id),'map-label '+(isHere?'here':''),id)+'</div>';
    }).join('');
    const line='<div class="map-foot">'+go('coast',item('boat')+' 白帆渡口','primary coast-way')+go('cottage',item('house')+' 回小屋')+btn('crown',item('crown')+' 王城')+btn('kingsHome','国王的家','soft home-map-link')+
      '<span>现在在'+title(s.place)+'　·　'+F.clock(s)+'</span>'+btn('places',item('compass')+' 附近')+'</div>';
    const addresses=F.places.filter(k=>Crown.found(s)||!['kingdom','throne'].includes(k)).map(k=>tile('travel',k,W.places[k].icon,title(k),k===s.place?'你在这里':'')).join('');
    show('map','晚风谷','<div class="county">'+pins+'</div>'+line+'<div class="map-list">'+addresses+'</div>','atlas-page');
  }
  // 上方地名按想做的事指路。只走已有地点和动作，不自动收取、出售或花钱。
  const stops={
    garden:['花园赏花','blossom','山坡花园'],yard:['照看菜地','tomato','我的小院'],ranch:['去鸡舍','egg','风车牧场'],
    market:['卖收成','hamper','钟楼小镇'],sea:['乘船撒网','castNet','白帆渡口'],cook:['做顿饭','pan','窗边小屋'],
    stars:['看星星','scope','星镜湖'],fish:['去钓鱼','rod','白桦溪桥'],works:['收建材','lumberyard','山麓工场'],
    shop:['去加工','windmill','工坊街'],wheat:['种麦子','wheat','金穗麦坡'],terrace:['种花果','grape','云上梯田'],
    wood:['采野菇','mushroom','松影林'],meadow:['看牛羊','cow','屋后草甸'],beach:['赶海','shell','白帆渡口']
  };
  const routes={
    cottage:['yard','ranch','market','sea','fish','stars'],yard:['market','ranch','cook','sea','meadow','works'],
    meadow:['yard','market','ranch','works','wood','cook'],ranch:['shop','market','yard','wheat','terrace','works'],
    works:['ranch','shop','market','yard','wood','meadow'],village:['yard','sea','ranch','cook','fish','works'],
    coast:['market','sea','beach','stars','fish','yard'],lake:['stars','fish','sea','garden','cook','yard'],
    brook:['fish','market','stars','wood','sea','yard'],wood:['garden','fish','meadow','works','stars','yard'],
    garden:['terrace','wood','stars','cook','yard','sea'],wheat:['shop','ranch','market','cook','terrace','yard'],
    terrace:['shop','garden','market','wheat','ranch','yard']
  };
  function route(key){
    if(key==='back'){
      const old=ui.previousStop();
      if(old)travel(old.place,()=>{if(old.street&&!Countryside.street)actions.street()});
      return;
    }
    if(!Object.hasOwn(stops,key))return;
    switch(key){
      case 'yard':case 'meadow':{
        travel(key,()=>{
          const [a,b]=W.plotRange(s),i=s.plots.findIndex((p,i)=>i>=a&&i<b&&F.ripe(p));
          S.lookAt(W.plots[i<0?a:i][0]);
        });return;
      }
      case 'market':market('sell');return;
      case 'sea':actions.sailing();return;
      case 'beach':actions.tide();return;
      case 'cook':nextAt('cottage',mealList);return;
      case 'stars':nextAt('lake',actions.stargaze);return;
      case 'fish':nextAt('brook',chooseSpot);return;
      case 'ranch':nextAt('ranch',()=>{if(Countryside.street)actions.street();actions.pen('hen')});return;
      case 'shop':nextAt('ranch',()=>{if(!Countryside.street)actions.street();actions.workshop()});return;
      case 'works':nextAt('works',actions.works);return;
      default:travel(key);
    }
  }
  function directions(){
    const prev=ui.previousStop(),street=s.place==='ranch'&&Countryside.street;
    const back=prev?btn('route',icon('back')+' 回'+(prev.street?'工坊街':title(prev.place)),'sub','back'):'';
    const ids=street?['ranch','market','wheat','cook','works','yard']:routes[s.place]||routes.ranch;
    const grid=keys=>'<div class="route-grid">'+keys.map(k=>{
      const [label,pic,place]=stops[k];
      const act=k==='ranch'&&Ranch.eggCount(s)?'去捡蛋':k==='yard'&&s.plots.slice(0,s.yardPlots).some(F.ripe)?'去收菜':label;
      return btn('route',item(pic)+'<span>'+act+small(place)+'</span>','route-stop',k);
    }).join('')+'</div>';
    return '<div class="route-strip"><b>想去哪儿？</b>'+back+'</div>'+grid(ids)+
      '<details class="route-more"><summary>更多去处</summary>'+grid(Object.keys(stops).filter(k=>!ids.includes(k)))+'</details>';
  }
  function places(){
    let body='<div class="tiles">'+W.signs(s).map(q=>tile('way',q.key,q.icon,q.label||({haul:'赶集货单',warehouse:'仓库',pen:Ranch.animals[q.arg]?.house,field:Terrace.fields[q.arg]?.name,furrow:Wheat.rows[q.arg]?.name,shopfront:Workshop.plans[q.arg]?.name})[q.kind]||({sit:'坐一会儿',mail:'读信',clock:'钟楼',treeBook:'园名木牌'})[q.kind]||Garden.paths[q.arg]?.gift||'看看')).join('');
    if(s.place==='village')body+=tile('puzzle','','well','旧镇修复师')+tile('caravan','','carriage','商队远行');
    if(s.place==='cottage')body+=tile('improve','cottage','house','修缮小屋')+tile('hopes','','journal','我的计划',html(Hopes.headline(s)));
    if(['meadow','yard','brook','wood'].includes(s.place))body+=tile('gear','','sickle','我的工具');
    if(s.place==='ranch')body+=tile('rare','land','hare','陆地伙伴');
    if(s.place==='ranch')body+=tile('crown','','palace','国王城堡')+tile('caravan','','carriage','商队远行');
    if(s.place==='lake'&&s.lake.opened)body+=tile('improve','boathouse','boat','修缮船屋');
    if(s.place==='garden'&&s.garden.planted)body+=tile('improve','garden','blossom','修缮花园');
    if(s.place==='garden')body+=tile('wild','','hare','林间访客');
    if(s.place==='meadow')body+=tile('pasture','','cow','牧场伙伴');
    if(s.place==='yard'||s.place==='meadow')body+=tile('seeds','','seedBag','播种');
    body+=s.buildings.filter(k=>H.ids.includes(k)&&H.items[k].place===s.place).map(k=>tile('visitBuilt',k,k,html(H.buildingName(s,k)))).join('');
    if(s.place==='brook')body+=tile('story','','lantern','点亮溪桥');
    body+='</div>';
    if(S.finds.length)body+='<h3>路旁的发现</h3><div class="tiles smallTiles">'+S.finds.map(o=>tile('find',o.key,o.id,name(o.id))).join('')+'</div>';
    const street=s.place==='ranch'&&Countryside.street,here=street?'工坊街':title(s.place);
    show('places',here,directions()+'<h3>就在这里</h3>'+text(street?'沿街是石磨、面包坊和蛋糕坊，路口可以回牧场。':W.places[s.place].desc)+body+near()+controls(btn('map','展开地图'),btn('close','随便走走','primary')),'wide-page');
  }
  function weather(){
    const dishes=H.craving(s);
    const forecast=Array.from({length:4},(_,i)=>{
      const day=s.day+i,sky=i===0?F.skyName(s):F.skyFor(day);
      return '<div class="day-tag">'+small(i===0?'今天':i===1?'明天':'第 '+day+' 天')+'<i>'+icon(sky.includes('雪')?'snow':sky.includes('雨')?'rain':sky==='星夜'?'moon':'sun')+'</i><b>'+sky+'</b>'+small(F.isFair({day})?'赶集日':F.seasonName(day))+'</div>';
    }).join('');
    const hours=round=>[['dusk','晚霞鱼'],['bridge','溪桥点灯'],['lake','星光晚会']].map(([key,label])=>
      '<div><span>'+label+'</span>'+localWindow(key,round)+'</div>').join('');
    show('weather',F.seasonName(s.day)+' · 第 '+s.day+' 天',text(title(s.place)+' · 本季第 '+F.dayOfSeason(s.day)+' / '+F.seasonLength(s.day)+' 天')+
      '<div class="forecast">'+forecast+'</div>'+
      '<div class="local-hours"><b>按你的本地时间</b>'+small('每隔 8 小时就能再赶上一次。')+hours(0)+
      '<details><summary>再看后两个时段</summary><section>'+hours(1)+'</section><section>'+hours(2)+'</section></details></div>'+
      strip(dishes,H.moodName(s)+'的一天','想吃'+L.dishes[dishes].name+'。'+(s.full?'接下来 '+s.full+' 次收菜，每次多一份。':'做顿饭，收菜时还有点余力。'))+
      '<h3>谷里的一天</h3>'+
      text('现实 8 小时过一天，20 秒过一分钟。翻手记和离开时也照常走。第 '+(Math.floor((s.day-1)/F.yearLength)+1)+' 年，春秋各 8 天，夏冬各 7 天。')+
      '<div class="note"><p id="worldClock">'+F.clock(s)+'　离午夜还有 '+F.realTime(1440-s.minute)+'</p>'+
      text('今天卖货还剩 '+Haul.left(s)+' 笔加成。用完照常卖，买东西和交委托不占加成。')+'</div>'+
      controls(btn('homecoming','收获清单'),btn('hopes','下一个心愿'),btn('bed','回屋歇一歇'))+
      '<details><summary>今天想换个天气</summary>'+controls(btn('sky',icon('sun')+' 放晴','soft','sun'),btn('sky',icon(F.season(s.day)===2?'snow':'rain')+(F.season(s.day)===2?' 小雪':' 小雨'),'soft','rain'))+
      text('只改今天，明天仍按预报。')+'</details>','wide-page');
  }
  function bed(){
    show('bed','窗边歇一会儿',strip('bed','明天'+F.skyFor(s.day+1),F.isFair({day:s.day+1})?'明天镇上赶集。':'新的一天，鸡窝里会有新蛋。')+
      text('休息时，谷里的钟照常走。离午夜还有 '+F.realTime(1440-s.minute)+'。')+
      (s.guest?text(guest(s.guest)+'还在等你吃饭。'):'')+
      (s.outing===s.day+1?text('明早和老乔约在白桦钓台。'):'')+
      controls(btn('hopes','看计划'),btn('weather','看预报'),btn('quietHome','听听窗外','primary')));
  }
  function seeds(index=-1){
    const [lo,hi]=W.plotRange(s);plot=Number(index);
    const open=s.plots.slice(lo,hi).some(p=>!p);
    const body=F.crops.map(k=>row(item(k),name(k)+' × '+s.seeds[k],
      '现实中'+F.realTime(F.data[k].time)+'成熟 · 今日每份 '+F.price(s,k)+' 金币'+(k==='maize'?small('剥下来喂鸡，也能给小猪吃。'):''),
      s.seeds[k]?btn('plant','播种','primary',k,!open):btn('toMarket','去补种','soft','buy'))).join('');
    show('seeds',plot<0?'种子袋':'这一畦，种点什么？',text('每畦收 '+F.cropYield(s)+' 份'+(s.full?'，吃饱再多 1 份':'')+' · 仓库空 '+Warehouse.free(s)+' 格。'+
      (s.harvests<12?'累计收满 4、8、12 畦后，每畦增至 4、6、10 份。':''))+body+
      text(open?'雨雪会浇好菜地。不浇水也会成熟。':'这里暂时没有空地。')+
      controls(btn('gear','用工具'),btn('toMarket','买种子','soft','buy'),F.fieldCost(s)?btn('clear','再开一畦','soft',s.place):go('meadow','看看屋后')));
  }
  const trend=(k,shop=false)=>{
    const now=F.quote(s.day,k,shop),was=F.quote(Math.max(1,s.day-1),k,shop),n=now-was;
    return '<span class="priceChange '+(n>0?'up':n<0?'down':'')+'">'+(!n?'持平':n>0?'↑ '+n:'↓ '+(-n))+'</span>';
  };
  const quote=(k,buy=false)=>F.quote(s.day,k,buy)+' 金币 '+trend(k,buy);
  function quotes(){
    const list=[...new Set(['pork','grain',...F.crops,'egg',...F.fish,...F.ids])];
    show('quotes','钟楼下的行情',text('第 '+s.day+' 天 · '+(F.isFair(s)?'赶集日，农产和渔获已加价':'箭头表示比昨天贵或便宜多少')+'。卖价是今日单价，前 5 笔的 10% 加成另算。')+
      '<div class="quote-grid">'+list.map(k=>{
        const buying=k==='grain'||F.supplies.includes(k);
        return '<div class="quote-card">'+item(k)+'<div><b>'+name(k)+'</b>'+small((buying?'买入 ':'卖出 ')+quote(k,buying))+'</div></div>';
      }).join('')+'</div><div class="sticky-foot">'+btn('toMarket',s.place==='village'?'去摊位':'去镇上逛逛','primary','sell')+'</div>','wide-page');
  }
  function bag(){
    const ids=F.ids.filter(k=>s.bag[k]>0),cargo=Haul.list(s),tool=Haul.title(s);
    let body=strip(Haul.icon(s),tool+' · '+Haul.count(s)+' / '+Haul.capacity(s)+' 份 · 整车卖得 '+Haul.value(s)+' 金币',
      '仓库 '+Warehouse.used(s)+' / '+Warehouse.capacity(s)+' 份。周转货能直接装车，保管区和留菜不卖。'+(s.place==='village'?'显示本趟余货。':'可在赶集货单里挑货。'))+
      controls(btn('warehouse','仓库'),btn('haul','赶集货单'),btn('haulGear','升级运具'),btn('outlook','明日打算'));
    body+=ids.map(k=>{
      const held=s.kept[k];
      return row(item(k),name(k)+' × '+s.bag[k],'基础卖价 '+quote(k)+small('其中周转 '+Warehouse.fresh(s,k)+' · 装载 '+cargo[k]+' · 留菜 '+held),
        '<div class="counts">'+btn('unkeep','−','qty',k,!held)+btn('keep','留一份','hold',k,!F.available(s,k))+'</div>');
    }).join('')||text('篮子还是空的。去院子摘菜，或沿着小溪走走。');
    body+='<div class="sticky-foot">'+controls(btn('carry',s.carry?'放下'+tool:'带上'+tool),btn('toMarket',s.place==='village'?'卖收成':'去赶集','primary','sell'))+'</div>'+
      text('种子袋　'+F.crops.map(k=>name(k)+' '+s.seeds[k]).join('　'))+
      strip('grain','家里的混合饲料 × '+s.granary.stock,'食槽里还备了 '+s.granary.hen.length+' 天鸡粮'+(Ranch.hasPig(s)?'、'+s.granary.pig.length+' 天猪粮':'')+'。整篓卖出也会留下口粮。');
    show('bag','我的'+tool,body,'wide-page');
  }
  function sellRows(){
    const pack=Haul.list(s),ok=Haul.canSell(s);
    return F.ids.filter(k=>pack[k]).map(k=>{
      const n=pack[k],single=F.price(s,k);
      return '<div class="haul-sale">'+item(k)+'<span><b>'+name(k)+' × '+n+'</b>'+small('每份底价 '+single+' 金币')+'</span>'+
        btn('sellOne','卖 1 份 · '+Haul.proceeds(s,single)+' 金币','soft',k,!ok)+(n>1?btn('sell','卖 '+n+' 份 · '+Haul.proceeds(s,n*single)+' 金币','primary',k,!ok):'')+'</div>';
    }).join('')||text('这趟没带别的货。可以再运一趟，也可以去隔壁买种子。');
  }
  const decor=['栅栏花丛','彩旗','门前灯串'];
  function market(tab='sell'){
    if(s.place!=='village'){moveIn('village',tab);return}
    const depts=[['sell','卖收成'],['buy','种子'],['store','杂货'],['livestock','禽畜'],['build','木匠铺']];
    stockTab=tab;
    const nav=tabs('tab',depts,tab);
    const special=F.marketSpecial(s);
    let line=F.isFair(s)?'今天赶集，农产和渔获每份多卖 2 金币。':F.data[special]?'今天高价收'+name(special)+'。':'今天的番茄和鸡蛋都很新鲜。';
    if(!(tab==='build'||tab==='livestock'?F.trading(s):s.minute>=345&&s.minute<1160))line='摊主歇着呢。东西放进自助篮，照常买卖。';
    let body='';
    if(tab==='sell'){
      const ok=Haul.canSell(s),v=Haul.value(s),pack=Haul.list(s);
      const seafood=F.seafood.reduce((n,k)=>n+pack[k],0);
      if(seafood)line='本趟装了 '+seafood+' 份海鲜，整车一起卖只算一笔。';
      else if(ui.previousStop()?.place==='coast'&&F.seafood.some(k=>F.available(s,k)))line='海鲜还在家，下一趟可以在货单里选。';
      body=strip(Haul.icon(s),Haul.title(s)+' · 本趟 '+Haul.count(s)+' / '+Haul.capacity(s)+' 份 · '+v+' 金币',
        '今天已卖 '+Haul.trips(s)+' 笔。'+(Haul.left(s)?'前 5 笔合计多得 10%，还剩 '+Haul.left(s)+' 笔加成。按钮显示实收。':'加成已用完，按今天的原价继续卖。'))+
        controls(btn('haul','看货单'),btn('haulReturn','回家装货','soft','',!Haul.canReturn(s)))+
        sellRows()+'<div class="sticky-foot">'+controls(btn('bag',seafood?'留几份':'留点做饭'),btn('sellCheck','全卖 · '+v+' 金币','primary','',!ok||!v))+'</div>';
    }
    if(tab==='buy'||tab==='store'){
      const seed=tab==='buy';
      body=tabs('qty',[['1','买一份'],['3','买三份'],['5','买五份']],String(marketQty))+
        (seed?F.crops:['grain',...F.supplies]).map(k=>{
          const cost=F.priceIn(s,k)*marketQty;
          return row(item(seed?'seedBag':k),name(k)+(seed?'种子':'')+' · '+(seed?s.seeds[k]:k==='grain'?s.granary.stock:s.bag[k])+' 份',
            '单价 '+quote(k,true)+(seed?small('收成每份值 '+F.price(s,k)+' 金币'):k==='grain'?small('一份喂一群鸡或一只猪。买好放在家里。'):''),
            btn('buy',cost+' 金币','primary',k,s.coins<cost));
        }).join('');
    }
    if(tab==='store')body=controls(btn('works','工场自制'),btn('materialShop','建材铺 · 高价补货'))+body;
    if(tab==='livestock'){
      body=row(item('hen'),'风车牧场的鸡舍','母鸡、雏鸡住在一起。点鸡舍加盖新窝。',btn('seeCoop','去看看'))+
        row(item('pig'),'风车牧场的猪窝','搭好猪窝，可以接小猪仔回家。',btn('seePig','去看看'))+
        row(item('duck'),'白鸭、奶牛、绵羊和羊驼','每种最多接 10 只，在牧场选一座小窝。',btn('ranch','去牧场'))+
        row(item('grain'),'混合饲料 · '+F.priceIn(s,'grain')+' 金币','鸡群爱甜玉米，小猪爱胡萝卜。忙时也能直接买饲料。',btn('tab','去杂货摊','soft','store'))+
        row(item('cow'),'奶牛、绵羊和橘猫','接回家，或带来羊毛换些金币。',btn('pasture','去看看'))+
        text('小动物会自己觅食，出门几天也不会挨饿。猪排由镇上的杂货摊供应。');
    }
    if(tab==='build'){
      body=controls(btn('works','工场自制'),btn('materialShop','建材铺 · 高价补货'))+strip('axe','带着 '+F.available(s,'wood')+' 份木料','林子里的木料可以捡，杂货摊上也有。')+
        H.ids.map(k=>{
          const a=H.items[k],own=s.buildings.includes(k);
          return row(item(k),html(H.buildingName(s,k))+' · '+title(a.place),a.text+small(own?'已经建好':a.price+' 金币'+(a.wood?' · 木料 '+a.wood+' 份':'')),
            own?go(a.place,'看看'):btn('build','添置','primary',k,s.coins<a.price||F.available(s,'wood')<a.wood));
        }).join('')+
        decor.map((n,i)=>row(item(['daisies','roseGate','lantern'][i]),n,s.decor>i?'已经装点好':s.decor===i?'沿着篱笆布置':'先添置'+decor[i-1],
          btn('decor',s.decor>i?'已拥有':(12+i*16)+' 金币','soft',i,s.decor!==i||s.coins<12+i*16))).join('')+
        controls(btn('story','溪桥灯会'),btn('seePig','牧场的猪窝'));
    }
    const last=ui.previousStop();
    show('market-'+tab,'钟楼集市 · '+s.coins+' 金币',nav+text(line,'marketInfo')+body+
      controls(btn('quotes','看行情','sub'),last?btn('route','回'+(last.street?'工坊街':title(last.place)),'soft','back'):'',
        btn('places','去哪儿','sub'),btn('map','地图','sub')),'wide-page market-page');
  }
  function sell(k,n){
    if(s.place!=='village')return;
    const value=Haul.sell(s,k,n);
    if(value){Nature.play('coins');market('sell');flash('收到 '+value+' 金币。'+(Haul.left(s)?'今天还剩 '+Haul.left(s)+' 笔加成。':'还能按原价继续卖。'),1850);sync()}
    else flash('这笔没能卖出，货和加成都还在。');
  }
  function sellCheck(){
    if(s.place!=='village'||!Haul.canSell(s)||!Haul.value(s))return;
    const base=Haul.baseValue(s),extra=Haul.bonus(s,base);
    show('sellCheck','卖掉这趟带来的货？',strip(Haul.icon(s),Haul.count(s)+' 份 · 共 '+Haul.value(s)+' 金币',
      '货值 '+base+' 金币。'+(Haul.left(s)?'这笔加成 '+extra+' 金币，卖后还剩 '+(Haul.left(s)-1)+' 笔加成。':'加成已用完，按原价成交。')+
      '装车的周转货一起卖，留菜、种子和保管区都不动。')+
      controls(btn('bag','再留几份'),btn('sell','确认卖出','primary','all')));
  }

  function manor(){
    show('manor','屋后的小庄园',strip('house','小院 '+s.yardPlots+' / 6 畦 · 屋后 '+s.cleared+' / 4 畦','木料 '+F.available(s,'wood')+' 份 · 已添置 '+s.buildings.length+' 件家当')+
      '<div class="tiles">'+tile('seePig','','pig',s.sty?'看看猪窝':'搭个猪窝')+tile('toMarket','build','axe','去木匠铺')+
      tile('clear','','seed',s.cleared===4?'菜地开好了':'开一块地')+tile('seeds','','seedBag','种菜')+
      s.buildings.filter(k=>H.ids.includes(k)).map(k=>tile('visitBuilt',k,k,html(H.buildingName(s,k)),title(H.items[k].place))).join('')+
      '</div>'+controls(btn('map','看看地图'),btn('places','在附近走走','primary')),'wide-page');
  }
  function clear(where){
    const place=['yard','meadow'].includes(where)?where:s.place==='yard'?'yard':'meadow';
    if(s.place!==place){nextAt(place,()=>clear(place));return}
    const c=F.fieldCost(s),yard=place==='yard';
    if(!c){seeds();return}
    const n=yard?s.yardPlots:s.cleared;
    show('clear','再开一畦地',strip('axe',(yard?'小院':'屋后')+'的第 '+(n+1)+' 畦','收菜 '+s.harvests+' / '+c.harvests+' 次 · 收获记录会一直保留')+
      text(c.coins?'花费 '+c.coins+' 金币和 '+c.wood+' 份木料。手上有 '+s.coins+' 金币和 '+F.available(s,'wood')+' 份能用的木料。':'第一块自己来翻，不花钱。')+
      controls(btn('hoe','动手翻地','primary','',!F.canClear(s)),go('wood','捡木料'),btn('close','再逛逛','sub')));
  }
  // 只在玩家明确选择时从背篓拿菜。每个食槽一格对应明早起的一天。
  function feedPanel(who){
    const hens=who==='hen',meal=s.granary[who+'Meal'],q=s.granary[who];
    const today=meal?'今天添了'+name(meal)+'。':hens?'一份够整群吃一天。':'胡萝卜是它的最爱。';
    const now=meal?strip(meal,today,hens?'鸡蛋留在窝里，随时来捡。':'它把多找的菌子留在窝边。'):
      F.foods[who].map(id=>{
        const count=F.foodCount(s,id),grain=id==='grain';
        const result=hens?(F.laying(s)+Number(id==='maize'))+' 枚额外的蛋':(id==='carrot'?2:1)+' 朵额外的牛肝菌';
        const label=F.roosting(s)?'添一份':grain&&hens?'撒谷粒':'喂一份';
        const action=count?btn(grain&&hens?'feed':'offer',label,'soft',id):
          grain?btn('toMarket','去买粮','soft','store'):
          s.kept[id]?btn('bag','看预留','soft'):go('yard','去播种');
        return row(item(id),name(id)+' × '+count,result,action);
      }).join('');
    return (meal?'':text(today+'不喂也会自己觅食。'))+now+
      controls(btn('trough','备好口粮 · '+q.length+' / '+F.troughSize,'soft',who));
  }
  function trough(who){
    if(!atBarn(who))return;
    feeding=who;
    const q=s.granary[who],full=q.length>=F.troughSize;
    const plan=q.map((id,i)=>['明天','后天','大后天'][i]+' · '+name(id)).join('<br>');
    const rows=F.foods[who].map(id=>{
      const count=F.foodCount(s,id);
      return row(item(id),name(id)+' × '+count,id==='grain'?'从粮袋里拿。':s.kept[id]?'另有 '+s.kept[id]+' 份留给了厨房。':'从背篓里拿。',
        btn('saveMeal',full?'放满了':'放一份','soft',id,full||!count));
    }).join('');
    show('trough',who==='hen'?'鸡舍的食槽':'小猪的食槽',
      strip('trough','备了 '+q.length+' 天的口粮',plan||'食槽是空的。想起来再添就好。')+rows+
      text('明天起，按顺序每天吃一份。吃完就自己觅食，不扣钱，也不拿背篓里的菜。')+
      controls(btn('backMeal','拿回最后一份','soft',who,!q.length),btn(who==='hen'?'coop':'seePig','放好了','primary'))+
      controls(go('yard','自己种','sub'),btn('toMarket','去镇上买粮','sub','store')));
  }
  let feeding='hen';
  const atBarn=who=>s.place==='ranch'&&(who==='hen'||who==='pig'&&Ranch.hasPig(s));
  function feedBarn(who){
    if(!atBarn(who))return;
    feeding=who;
    show('feedBarn',who==='hen'?'给鸡群加餐':'给猪群加餐',feedPanel(who)+
      controls(btn('pen','回'+Ranch.animals[who].house,'primary',who),btn('mill','去磨饲料')));
  }
  function offer(id){
    const who=feeding;
    if(!atBarn(who)||!F.feed(s,who,id))return;
    H.enjoy(s,'feed-'+who,2);feedBarn(who);
    Nature.play(who==='hen'?'cluck':'snuffle');
    S.lookAt(who==='hen'?192:388);sync();
    flash(who==='hen'?'鸡群围过来吃粮，窝里多了几枚蛋。':'小猪哼哼着凑到了食槽边。');
  }
  function pig(){actions.pen('pig')}
  function building(k){
    if(!H.ids.includes(k)||!s.buildings.includes(k))return;
    const b=H.items[k];
    if(s.place!==b.place){travel(b.place,()=>building(k));return}
    const labels={hive:'取蜂蜜',greenhouse:'收种子',well:'浇遍菜地'};
    show('building',H.buildingName(s,k),strip(k,title(b.place),b.text)+controls(
      k==='kennel'?btn('dog','陪它玩','primary'):k==='picnic'?btn('sit','野餐垫上坐一会儿','primary','picnic'):
      labels[k]?btn('useBuilt',labels[k],'primary',k):btn('view','静静看看','primary'),btn('improve','修缮','soft',k),btn('manor','我的庄园')));
  }
  function pet(){
    const outside=['wood','meadow','brook'].includes(s.place);
    show('dog',s.dog,'<img class="avatar" src="assets/liuyi.webp" alt="金毛小像">'+
      text(html(s.dog)+'摇了摇尾巴，拿鼻尖碰了碰你的手。')+
      controls(btn('pat','摸摸头','primary'),btn('call','叫过来'),btn('ball','扔球'))+
      (outside?controls(btn('sniff',s.dogFound?'今天已经找到了':'闻闻草丛里藏着什么','soft','',s.dogFound)):text('去溪边、草甸或松影林，它能帮你找到些小东西。'))+
      controls(btn('seasons','我们的四季','soft'),btn('change','改名字','sub'),btn('friends','看伙伴','sub')));
  }
  function coop(){actions.pen('hen')}
  function friends(){
    const hens=Ranch.family(s,'hen'),grown=hens.filter(a=>Ranch.grown(s,a)).length;
    const pets=row(item('dog'),html(s.dog),'和你玩了 '+s.pet+' 回。',btn('dog','陪它玩','primary'))+
      row(item('hen'),'母鸡 × '+grown+' · 小鸡 × '+(hens.length-grown),'牧场鸡窝里有 '+Ranch.eggCount(s)+' 枚蛋。',btn('seeCoop','去鸡舍'))+
      (s.sty?row(item('pig'),'牧场的猪窝',Ranch.hasPig(s)?'草堆里沙沙地响。':'软软的干草铺好了。',btn('seePig','去看看')):'')+
      row(item('cat'),'奶牛、绵羊和橘猫','挤奶、剪羊毛，或挠挠猫下巴。',btn('pasture','去看看'))+
      row(item('hare'),'林间访客','到山坡花园画下野兔和小鹿。',btn('wild','去找找'));
    const people=F.friends.map(id=>{
      const place=R.where(s,id),info=place?title(place):'回家休息了';
      return row(avatar(id),guest(id)+' '+pill(R.status(s,id)),info+(s.guest===id?' · 在等你吃饭':'')+(s.shared[id]?' · 同桌 '+s.shared[id]+' 次':''),
        btn('friend','见一见','soft',id));
    }).join('');
    show('friends','伙伴和邻居',controls(btn('meet','和好友相聚','primary'),btn('guestCard','交换旅行卡'),btn('kingsHome','国王的家'))+
      row(item('hare'),'稀有伙伴 · '+Rare.count(s)+' / 6','林地和海岸的伙伴，查看食槽和产物。',btn('rare','去照料','primary'))+
      row(item('cria'),'风车牧场 · '+Ranch.total(s)+' 只','六种幼崽，给它们盖一座小窝。',btn('ranch','去牧场'))+pets+'<h3>住在山谷的人</h3>'+people+controls(btn('mail','读信'),btn('story','一起点亮溪桥')),'wide-page');
  }
  function friend(id){
    if(!F.friends.includes(id))return;
    const place=R.where(s,id);
    const time={
      neighbor:'晴天早上在果林，傍晚会去溪边。下雨和赶集时在镇上。',
      vera:'清晨五点四十五就来镇上开炉了，晚上七点多回家。',
      otto:'白天在木匠铺，傍晚天晴时去桥边走走。',
      angler:'清晨在钓台，中午在镇上，傍晚常在林子里。'
    }[id];
    show('friend',F.friend(s,id),'<div class="chat">'+avatar(id)+'<div><b>'+R.status(s,id)+'</b>'+text(time)+'</div></div>'+
      text(place?'现在在'+title(place)+'。':'这会儿回家休息了。')+
      controls(btn('meet',place===s.place?'打招呼':'去找'+guest(id),'primary',id,!place),btn('friends','其他伙伴'))+
      (s.bonds[id]>=2?controls(inviteBtn(id)):'')+(id==='angler'&&s.bonds.angler?controls(outingBtn()):''));
  }
  function inviteBtn(id){
    return btn('invite',s.guest===id?'等你开饭':s.guest?'家里已有客人':'请到家里吃饭','soft',id,!!s.guest||R.festival(s));
  }
  const outingBtn=()=>btn('outing',s.outing>s.day?'明早见':'约明早钓鱼','soft','',s.outing>s.day);
  function talk(id){
    if(!F.friends.includes(id))return;
    if(R.where(s,id)!==s.place){friend(id);return}
    const line=R.speak(s,id),[want,gift]=L.offer(s,id);
    const atDoor=R.visitor(s)===id&&s.place==='yard';
    const greeting='<div class="chat">'+avatar(id)+'<div>'+pill(R.status(s,id))+text('“'+html(line)+'”')+'</div></div>';
    const exchange=atDoor?controls(btn('gift','收下回礼','primary',id)):
      s.guest===id?controls(btn('cook','一起做饭','primary')):s.favors.includes(id)?text('今天已经互相换过东西了。'):
      row(item(gift),'用 1 份'+name(want)+'，换 1 份'+name(gift),'背篓里有 '+F.available(s,want)+' 份'+name(want)+'。',
        btn('exchange','换一份','primary',id,!F.available(s,want)));
    show('chat',F.friend(s,id),greeting+exchange+
      controls(s.bonds[id]>=2?inviteBtn(id):'',id==='angler'?outingBtn():'',id==='otto'?btn('story','聊灯会'):'')+
      controls(btn('close','回头见','sub'),btn('friends','看伙伴','sub')));
    save();
  }
  function mealList(){
    if(s.place!=='cottage'){nextAt('cottage',mealList);return}
    const list=L.dishIds.slice().sort((a,b)=>Number(L.canCook(s,b))-Number(L.canCook(s,a)));
    const cooked=Object.keys(L.dishes).filter(k=>s.recipes.includes(k)).length;
    const body='<div class="recipe-grid">'+list.map(k=>{
      const d=L.dishes[k],can=L.canCook(s,k),wanted=H.craving(s)===k;
      return btn('recipe',item(k)+'<b>'+d.name+'</b>'+small(wanted?'今天想吃':can?'食材齐了':s.recipes.includes(k)?'做过了':'看看食材'),'dish '+(can?'possible':'')+(wanted?' wanted':''),k);
    }).join('')+'</div>';
    show('cook','窗边的小厨房',text((s.guest?'今晚和'+guest(s.guest)+'一起吃。':'今天想吃'+L.dishes[H.craving(s)].name+'。')+'　做过 '+cooked+' / '+L.dishIds.length+' 道菜')+
      body+controls(btn('toMarket','去买食材','soft','store'),btn('friends','请朋友来吃饭')),'wide-page cook-page');
  }
  function table(){
    const noteBody=s.guest?guest(s.guest)+'在等你开饭。':'椅子晒得暖暖的。';
    show('table','靠窗的老木桌',strip(s.favoriteDish&&L.dishIds.includes(s.favoriteDish)?s.favoriteDish:'pan',H.moodName(s),noteBody)+
      controls(btn('cook','去厨房','primary'),btn('sit','坐下歇会','soft','table'))+controls(btn('friends','请朋友来吃饭'),btn('mail','读信')));
  }
  const ingredients=k=>L.ingredients(k,fish).map(([id,n])=>{
    const have=id==='fish'?L.edible.reduce((n,k)=>n+s.bag[k],0):s.bag[id];
    return '<div class="ing '+(have<n?'short':'')+'">'+item(id==='fish'?'carp':id)+'<span>'+name(id)+small(have+' / '+n)+'</span></div>';
  }).join('');
  function showRecipe(){
    const d=L.dishes[recipe];
    const choose=d.items.fish&&!step;
    const can=L.canCook(s,recipe,fish)&&(!d.items.fish||!!fish);
    const available=L.edible.filter(k=>s.bag[k]);
    const chooseFish=choose?(available.length?text('想用哪一尾？')+
      '<div class="fish-pick">'+available.map(k=>btn('useFish',item(k)+name(k)+' × '+s.bag[k],'soft '+(fish===k?'on':''),k)).join('')+'</div>':
      text('先去河边钓尾鱼。晚霞鱼、月光鱼和小龙虾不能入这口锅。')):'';
    const guide='<div class="cookSteps">'+d.steps.map((n,i)=>'<span class="'+(i<step?'done':i===step?'now':'')+'">'+(i<step?'✓ ':i+1+' ')+n+'</span>').join('')+'</div>';
    show('recipe',d.name,'<div class="plate '+(step?'cooking':'')+'">'+item(step?'pan':recipe)+
      (step?'<i></i><i></i><i></i>':'')+'</div><div class="ingredients">'+ingredients(recipe)+'</div>'+chooseFish+guide+
      (!can&&!step?text(choose&&available.length?'选中一尾再下锅。':'食材还没齐。没有火候倒计时，关上食谱不会扣食材。'):'')+
      controls(btn('cook',step?'先放着':'换道菜'),btn('cookStep',d.steps[step],'primary','',!can))+
      (!can?controls(btn('toMarket','买食材','sub','store'),go('wood','进林子','sub'),go('brook','去钓鱼','sub')):''),
      'wide-page dish-page');
  }
  function cookStep(){
    const d=L.dishes[recipe];
    if(!d||!L.canCook(s,recipe,fish)||d.items.fish&&!fish)return;
    if(step<2){step++;Nature.play(step===1?'chop':'cook');showRecipe();return}
    if(!L.cook(s,recipe,fish))return;
    Nature.play('cook');
    const experience=H.taste(s,recipe);
    const guestId=s.guest;
    tableScene(guestId);
    const companion=R.dinner(s,recipe);
    result={recipe,experience,companion};recipe='';step=0;fish='';save();
    const extra=experience.surprise;
    const story=companion?guest(companion.guest)+'说，“'+html(companion.text)+'”':d.text;
    const reward=extra?'<div class="secret">'+strip(extra.seed?'seedBag':extra.item,extra.title,html(extra.text(s)))+'</div>':'';
    show('dishEnd',d.name,'<div class="meal">'+item(result.recipe)+'<div>'+text(story)+small(H.moodName(s)+' · '+experience.reason)+'</div></div>'+
      reward+controls(btn('close','吃好了','primary'),btn('moreFood','再来一道')),'meal-page');
  }

  function mail(){
    const rows=L.letters(s).map(m=>row(item('mail'),m.subject,'来自'+guest(m.from),btn('openMail',s.lettersRead.includes(m.id)?'重读':'拆开',s.lettersRead.includes(m.id)?'soft':'primary',m.id))).join('');
    show('mail','山谷来信',rows+controls(btn('journal','回到手记')));
  }
  function openMail(id){
    const m=L.letters(s).find(k=>k.id===id);if(!m)return;
    const gift=L.openLetter(s,id);
    if(gift){Nature.play('harvest');sync()}
    show('openMail',m.subject,'<div class="letter-paper">'+text(html(s.name)+'，')+text(html(m.body(s)))+
      '<address>写信人　'+guest(m.from)+'</address></div>'+
      (gift?strip(gift,'随信收到了'+name(gift),'已经放进背篓。'):'')+controls(btn('mail','其他信'),id==='oldgate'?btn('garden','去看旧花园','primary'):btn('close','收好','primary')));
  }
  function journalNews(){
    const unread=L.letters(s).filter(m=>!s.lettersRead.includes(m.id)).length;
    const lake=Lake.unread(s),fresh=s.keepsakes.some((v,i)=>H.unread(s,i));
    const garden=Garden.ids.some(id=>Garden.ready(s,id));
    return {unread,lake,fresh,garden,story:!!(unread||lake||fresh||garden),harvest:Homecoming.headline(s)};
  }
  function journal(){
    const news=journalNews(),{unread,lake,fresh,harvest}=news;
    const fish=F.fish.filter(k=>s.fishBest[k]).length;
    const pictures=s.keepsakes.filter(Boolean).length;
    const mark=(on,kind='')=>on?'<i class="book-dot '+kind+'" aria-hidden="true"></i>':'';
    const events=s.diary.slice(0,48).map(e=>'<div class="memory">'+small('第 '+e.day+' 天 · '+F.hour(e.minute)+'　'+title(e.place))+text(html(e.text))+'</div>').join('');
    const heading=(id,label)=>'<h3 class="book-mark" id="book-'+id+'">'+label+'</h3>';
    const page=(...parts)=>'<div class="tiles new-pages">'+parts.join('')+'</div>';
    show('journal',s.name+'的山谷手记',
      '<div class="book-jumps">'+[['day','今天'+mark(harvest,'harvest')],['play','挑战'],['home','经营'],['city','王城'],['story','回忆'+mark(news.story)]].map(([k,t])=>btn('bookJump',t,'sub',k)).join('')+'</div>'+
      '<div id="book-day" class="book-mark"></div>'+
      btn('coast',item('boat')+'<span><b>去看海吧</b>'+small('白帆渡口 · 潮池 '+Tide.count(s)+' / 12 · 航印 '+Sailing.count(s)+' / 3')+'</span>'+icon('arrow'),'garden-ribbon coast-link')+
      btn('hopes',item('journal')+'<span><b>我的计划</b>'+small(html(Hopes.headline(s)))+'</span>'+icon('arrow'),'garden-ribbon plan-link')+
      controls(btn('outlook','明日打算'),btn('ways','选一种过法','primary'),btn('guestCard','寄张旅行卡'))+
      btn('kingsHome',item('palace')+'<span><b>国王的家</b>'+small('逛逛满级庄园 · 和自己家比一比')+'</span>'+icon('arrow'),'garden-ribbon king-ribbon')+
      page(tile('homecoming','','hamper','收获清单'+mark(harvest,'harvest'),harvest||'看看现在能收什么'),
        tile('hopeTimes','','alarm','还要多久','查看收获和完工时间'),
        tile('daily','','shortcake','今日委托','今天的鱼和蛋糕'),
        tile('yearbook','','seal','四年节气手帐',Yearbook.count(s)+' / 16 枚纪念章'))+
      btn('yearDays','<b>今天去哪里</b><span>'+html(Yearbook.headline(s))+'</span>'+icon('arrow'),'book-advice',Yearbook.current(s))+
      heading('play','闲时来一局')+
      page(tile('hunting','','compass','林间狩猎','追踪或拍照 · '+Hunting.count(s)+' / 12 张'),
        tile('rare','','cria','稀有伙伴',Rare.headline(s)),
        tile('rush','','basket','赶集挑战',Rush.cleared(s)+' / 6 关 · '+Rush.stars(s)+' 颗星'),
        tile('trail','','dog',html(s.dog)+'寻宝',Trail.headline(s)),
        tile('puzzle','','well','旧镇修复师',Puzzle.count(s)+' / '+Puzzle.total+' 关'),
        tile('caravan','','carriage','商队远行',Caravan.count(s)+' / 4 条路线'),
        tile('stargaze','','scope','湖畔观星',Stargaze.count(s)+' / 8 幅星图'),
        tile('fishBook','','fishbook','鱼册',fish+' / '+F.fish.length+' 种'))+
      heading('home','田间与工坊街')+
      page(tile('ledger','','accounts','经营账本','收支和产量'),tile('materialShop','','brick','建材铺','高价补货，不占卖货加成'),
        tile('works','','lumberyard','山麓工场',Works.headline(s)),tile('gear','','waterCan','我的工具','洒水壶、镰刀和钓竿'),
        tile('ranch','','calf','风车牧场',Ranch.total(s)+' 只动物'),
        tile('terrace','','sunflower','云上梯田','已开 '+s.terrace.open+' 块 · 待收 '+Terrace.ripe(s)+' 株'),
        tile('wheat','','wheat','金穗麦坡','已开 '+Wheat.open(s)+' 垄 · 待收 '+Wheat.golden(s)+' 垄'),
        tile('workshop','','windmill','工坊与订单','已送出 '+Workshop.total(s)+' 单'),
        tile('shopfront','patisserie','patisserie','花冠蛋糕坊','烤一份小惊喜'),
        tile('orderBoard','','mail','邻居的订单','看看大家缺什么'),
        tile('warehouse','',Warehouse.icon(s),Warehouse.title(s),Warehouse.used(s)+' / '+Warehouse.capacity(s)+' 份'),
        tile('haul','',Haul.icon(s),Haul.title(s),Haul.left(s)?'今日还剩 '+Haul.left(s)+' 笔加成':'今天按原价继续卖'))+
      heading('city','从第一块砖到国王城堡')+
      btn('crown',item('crown')+'<span><b>国王城堡</b>'+small(Crown.found(s)?'城门已经打开':s.crown.parts.length+' / 6 道工序 · 已住满 '+Math.floor(Crown.elapsed(s)/Crown.day)+' 个现实日')+'</span>'+icon('arrow'),'garden-ribbon royal-link')+
      page(tile('castle','','hall',html(s.ranch.name),Ranch.castle(s).filter(Boolean).length+' / 6 座建筑'),
        tile('tiers','','storeVault','修缮册',Tiers.ready(s)?'可领 '+Tiers.ready(s)+' 份回礼':'查看升级收益'),
        tile('honors','','shield','我的纹章',Crown.medals(s)+' / 9 枚'),
        tile('charter','','pennant','星穗开拓册',Charter.title(s)))+
      heading('story','想记住的日子')+
      btn('lake',item('boat')+'<span><b>湖上有星光'+mark(lake)+'</b>'+small(Lake.title(s)+(lake?' · 有新信':''))+'</span>'+icon('arrow'),'garden-ribbon lake-link')+
      btn('garden',item(Garden.tree(s))+'<span><b>等一树花开'+mark(news.garden)+'</b>'+small(html(Garden.title(s))+(news.garden?' · 有新信':''))+'</span>'+icon('arrow'),'garden-ribbon')+
      page(tile('mail','','mail','来信'+mark(unread),unread?unread+' 封没拆':'信箱'),tile('story','','lantern','点亮溪桥',R.lit(s)?'桥上有灯了':'朋友们的心愿'),
        tile('travelAlbum','','camera','旅途相册','翻看明信片'),tile('album','','camera','拾光簿','山谷里的第一次'),
        tile('seasons','','dog','我们的四季'+mark(fresh),fresh?'有新的画':pictures?pictures+' 张画':'和'+html(s.dog)+'去散步'),tile('photo','','camera','留影','收好此刻的风景'))+
      '<h3>想记住的事</h3><div class="memories">'+(events||text('去摘下第一颗番茄，或在路旁捡一束花吧。'))+'</div>','wide-page');
  }
  const cardPath=i=>'assets/keepsake-'+H.seasons[i].id+'.webp';
  function seasons(){
    const which=F.season(s.day),m=H.seasons[which],waiting=!s.keepsakes[which];
    const gallery=H.seasons.map((a,i)=>{
      const day=s.keepsakes[i],hint=day?'第 '+day+' 天'+(H.unread(s,i)?' · 新画':''):a.hint;
      const cover=day?'<img src="'+cardPath(i)+'" alt="'+a.name+'">':'<i>'+item(a.item)+'</i>';
      return btn('keepsake',cover+'<span><b>'+a.season+' · '+a.name+'</b>'+small(hint)+'</span>','leaflet '+(day?'filled':'empty'),i,!day);
    }).join('');
    const ready=which!==0||s.weather==='sun';
    const hint=which===0&&s.minute<1110?'萤火虫还要等'+F.realTime(1110-s.minute):m.action;
    const walk=waiting?(ready?btn('seasonWalk',hint,'primary'):btn('weather','看看哪天放晴','primary')):'';
    const intro=s.keepsakes.every(Boolean)?'翻到最后一页才发现，四张画里，它都离我那么近。':
      '和'+html(s.dog)+'一起过的日子，慢慢就攒成了一本画册。错过的季节，明年还会来。';
    show('seasons','我和'+s.dog+'的四季',text(intro)+controls(walk,btn('journal','回到手记'))+
      '<div class="leaflets">'+gallery+'</div>','wide-page');
  }
  function keepsake(id){
    const i=Number(id),m=H.seasons[i],day=s.keepsakes[i];
    if(!day||!m)return;
    F.addOnce(s.lettersRead,'keepsake-'+i);
    const local=location.protocol==='file:';
    const link=local?' target="_blank" rel="noopener"':' download="晚风谷-'+m.season+'-'+m.name+'.webp"';
    show('keepsake',m.name,'<figure><img class="postcard" src="'+cardPath(i)+'" alt="'+m.name+'">'+
      '<figcaption>'+F.seasonName(day)+' · 第 '+day+' 天</figcaption></figure>'+
      text(html(m.words(s.dog)))+
      controls(btn('seasons','翻翻画册'),'<a class="primary download" href="'+cardPath(i)+'"'+link+'>'+(local?'打开原画':'保存画片')+'</a>')+
      small(local?'打开原画后，可以右键另存。':'也可以长按画片保存。'),'wide-page');
    save();
  }
  function seasonWalk(){
    const i=F.season(s.day),m=H.seasons[i];
    if(i===0&&s.weather!=='sun'){weather();return}
    nextAt(m.place,()=>{
      close();
      if(i===0){
        if(s.minute<1110){flash('萤火虫傍晚六点半才来。离那时还有'+F.realTime(1110-s.minute)+'。');return}
        rest('porch');return;
      }
      if(i===2){S.fetchBall();Nature.play('seed');return}
      const a=S.finds.find(f=>f.id===m.key);
      if(a)way('find',a.key);
      else flash('今天路边的'+name(m.key)+'已经摘完了，明天再来看看。');
    });
  }
  function album(){
    const memories=[
      ['firstHarvest','tomato','第一篮菜'],['plant','seed','种下希望'],['chick','chick','毛茸茸的新邻居'],['handFed','maize','分你一口'],['pet','dog',html(s.dog)+'的信任'],
      ['trade','coin','第一笔收入'],['field','axe','自己的田'],['sty','wood','屋后有了新家'],['dig','truffle','鼻尖的秘密'],
      ['firstMilk','cow','还温热的牛奶'],['firstFleece','sheep','第一捆羊毛'],['catNap','cat','窗边的午觉'],
      ['oldTree','sapling','门后的苹果树'],['treeBow','youngTree','风的颜色'],['firstBlossom','blossom','一树花开'],
      ['gardenFruit','redTree','第一对苹果'],['treeLetter','mail','一年后的信'],
      ...Requests.cakes.map(k=>['cake-'+k,k,Workshop.labels[k]]),
      ['firstDuckEgg','duckEgg','第一枚青壳鸭蛋'],['localPen','henHouse','用了自家木料'],['worksPride','sawmill','四样自己造'],
      ['royalGate','crown','打开王城大门'],['royalSupper','palace','第一场王城晚宴'],
      ['lakeDoor','boat','老船屋开门'],['starParty','paperBoat','湖上有星光'],['lakeYear','jar','四季船票'],
      ['castleParty','hall','城堡的第一场宴会'],['goldenHook','lure','老乔的金钩'],['boatTrip','swan','和天鹅同行'],
      ['letter','letter','水里的来信'],['boot','boot','另一只在哪儿'],['lanternNight','lantern','点亮溪桥'],
      ...F.friends.map(id=>['supper-'+id,'pan','和'+guest(id)+'一起吃饭'])
    ];
    const tags=memories.map(([id,pic,caption])=>'<div class="keepsake '+(s.album.includes(id)?'':'unknown')+'">'+item(pic)+small(caption)+'</div>').join('');
    show('album','拾光簿',text('村里的日子不用赶。以后再来看，纸上会多出一些颜色。')+
      '<div class="keepsakes">'+tags+'</div>'+controls(btn('journal','回到手记'),btn('photo','给今天拍照','primary')),'wide-page');
  }
  function story(){
    const goal=(k,title,ok,desc,action)=>row(item(k),title+(ok?' '+pill('准备好了'):''),desc,ok?'':action);
    const wood=s.flags.includes('timber'),pie=s.recipes.includes('pie'),fish=s.fishBest.sunfish>0;
    const lit=R.lit(s),near=s.place==='brook';
    const message=lit?'每到黄昏，桥上的灯都会亮。还可以再约一次大家。':
      '大家想在溪桥办一场小小的灯会。你愿意一起来吗？什么时候准备好都行。';
    const goals=goal('wood','给灯架备好木料',wood,wood?'奥托正拿木尺比划。':'木匠铺要 5 份，背篓里有 '+F.available(s,'wood')+' 份。',
        s.place==='village'?btn('timber','交木料','primary','',F.available(s,'wood')<5):go('village','去镇上'))+
      goal('pie','为灯会试烤一次苹果派',pie,'薇拉的方子用两颗苹果和一份面粉。',btn('tryPie','看食谱'))+
      goal('sunfish','让老乔看看晚霞鱼的模样',fish,fish?'鱼册里已经画下来了。':
        '谷里 16:30 至 20:15，用甜玉米试试，放流也算。<br>本地时间 · '+localWindow('dusk'),btn('sunset','去溪边'));
    show('story','点亮溪桥',text(message)+(lit?'':goals)+
      (R.ready(s)?(R.festival(s)?controls(btn('close','一起看灯','primary')):text('点灯时间（本地） · '+localWindow('bridge'))+controls(near?
        btn('party',!R.bridgeTime(s)?'谷里 19:45 开始点灯':s.guest?'朋友还在家里等你':'请朋友们来点灯','primary','',!R.canLight(s)):go('brook','去溪桥点灯','primary'))):text('不必一次做完。已经准备好的东西会留下来。'))+
      controls(btn('journal','回到手记','sub'),btn('friends','见见邻居','sub')),'wide-page');
  }
  function party(){
    if(!R.lightBridge(s))return;
    close();S.stop();S.showLights();sync();Nature.play('bell');setTimeout(()=>Nature.play('welcome'),780);
    view();flash('晚风吹过溪面，朋友们一盏盏点亮了灯。',3200);
  }
  function bookRow(id){
    const len=s.fishBest[id],caption=len?'最长 '+len+' 厘米':'尚未遇见';
    return '<div class="species '+(len?'':'unseen')+'">'+item(id)+'<div><b>'+name(id)+'</b> '+small(caption)+text(A.species[id][6])+'</div></div>';
  }
  function fishBook(tab='fish'){
    const count=F.fish.filter(k=>s.fishBest[k]).length;
    const log=s.fishingBook.map(o=>row(item(o.id),name(o.id)+' · '+o.cm+' 厘米 · '+A.weightLabel(o.g),
      '第 '+o.day+' 天　'+A.spots[o.spot].name,pill(o.kept?'带回':'放流'))).join('');
    show('fishBook-'+tab,'溪流鱼册 · '+count+' / '+F.fish.length,text(A.awardText(s))+text('抛竿 '+s.casts+' 次　钓获 '+s.fishCount+' 尾　放流 '+s.released+' 尾')+
      (Fishing.active()?'':controls(btn('daily','今日鱼单')))+tabs('fishTab',[['fish','溪鱼图鉴'],['records','近 16 次钓获']],tab)+
      (tab==='fish'?'<div class="speciesGrid">'+F.fish.map(bookRow).join('')+'</div>':log||text('下次来时，希望这里有你和溪水的故事。'))+
      (s.flags.includes('bottle')?strip('letter','捡到的漂流瓶',A.catches.letter.text):'')+
      controls(btn('fishHelp','怎样看漂'),btn('close',Fishing.active()?'继续钓鱼':'合上鱼册','primary')),'wide-page');
  }
  function fishHelp(){
    show('fishHelp','老乔教你钓鱼',
      text('抛竿不限次数。每处每天能带走 5、8、12 或 16 条鱼，放流不占名额。集齐 16 种，老乔送一枚金钩徽章和 180 金币。')+
      strip('tackle','先选饵，再选落点','点水面抛竿。靠近对岸水深，脚边水浅。时间、季节、天气、钓点和鱼饵都会影响鱼情。')+
      strip('float','轻点是试饵，别着急','漂忽然没进水里、横着跑，或一下顶高时，按下水面或提竿键。太早太晚都有可能空手。')+
      strip('reel','按住收线，松开放线','鱼往外冲，拉力快到红色就松手。力道小了继续按。一直绷着会断，松得太久也会跑鱼。电脑可用空格。')+
      text('有时饵会被偷吃，也可能钩上意想不到的东西。打开鱼册或帮助会暂停收线，谷里的钟照常走。')+
      '<h3>等鱼咬钩时</h3>'+tabs('floatMode',[['guide','提醒我提竿'],['watch','自己看漂']],s.flags.includes('watchFloat')?'watch':'guide')+
      text('自己看漂时，碰饵和咬钩只看水面。提竿后仍会显示线的松紧。')+
      controls(btn('fishBook','看看鱼册'),btn('close','知道了','primary')),'wide-page');
  }
  function chooseSpot(){
    const body=Object.entries(A.spots).map(([k,p])=>row(item(k==='dock'?'float':k==='bridge'?'lure':'fly'),p.name,p.hint+'　今天还能带走 '+A.left(s,k)+' / '+A.limit(s,k)+' 条',controls(btn('pier','升级钓位','soft',k),btn('fish',!A.left(s,k)?'钓了放流':p.place===s.place?'下竿':'去钓','primary',k)))).join('');
    show('spots','今天在哪儿钓？',body+controls(btn('daily','今日鱼单'),btn('fishHelp','怎样看漂'),btn('fishBook','翻翻鱼册')));
  }
  function startRecipe(id){
    if(!L.dishIds.includes(id))return;
    recipe=id;fish='';step=0;showRecipe();
  }
  const gardenBook=GardenBook.create(ui,()=>s,()=>actions);
  const guide=()=>({...ui,s,journal,kingsHome,visit:kingVisit,leaveTour:()=>KingVisit.exit(),
    action:(k,v)=>actions[k]?.(v),tourList:place=>KingGuide.list(guide(),place),compare:key=>KingGuide.open(guide(),key)});
  function kingVisit(place){
    if(!KingVisit.active()&&!ui.prepareTour())return;
    KingVisit.open(guide(),place);
  }
  function kingsHome(){
    if(KingVisit.active())KingVisit.exit();
    const q=KingGuide.items(s),ready=q.filter(v=>v.complete).length;
    const pins=Object.entries(KingGuide.sections).map(([id,label])=>{
      const group=q.filter(v=>v.place===id),built=group.filter(v=>v.complete).length;
      const k=id==='street'?'patisserie':Valley.places[id].icon;
      return btn('kingVisit',item(k)+'<span>'+label+small(group.length?'已达成 '+built+' / '+group.length:'去走走')+'</span>','king-destination',id);
    }).join('');
    const order=['kingdom','throne','garden','yard','cottage','meadow','ranch','works','street','terrace','wheat','wood','brook','village','lake'];
    const hot=order.map(k=>'<button aria-label="参观'+KingGuide.sections[k]+'" data-act="visitPicture" data-id="'+k+'"></button>').join('');
    show('kingsHome','国王的家','<div class="king-wall"><img alt="满级庄园十五景，点任意一幅去参观" src="assets/kings-home.webp"><div>'+hot+'</div></div>'+
      controls(btn('kingVisit','从城门出发 '+icon('arrow'),'primary','kingdom'),'<a href="assets/kings-home.webp" target="_blank" rel="noopener" class="soft king-large">看大图</a>')+
      '<div class="king-index"><span>我的家园 · 已达成 '+ready+' / '+q.length+' 项</span>'+btn('kingList','对照全部','soft')+'</div>'+
      '<div class="king-destinations">'+pins+'</div>'+
      '<p>点实景里的房子、菜地和动物，看看自己家还差什么。参观不带走物品，也不会改变自己的季节、时钟和建造进度。</p>','royal-map');
  }
  const reunion=Reunion.create(ui,()=>s);
  const actions={
    kingsHome,kingVisit,visitPicture:kingVisit,kingList:()=>KingGuide.list(guide(),'all'),
    ...Coast.actions(ui,()=>s),...Rare.actions(ui,()=>s),
    ...LakeBook.create(ui,()=>s,()=>actions),...RanchBook.create(ui,()=>s,()=>actions),
    ...WheatBook.create(ui,()=>s,()=>actions),
    ...TerraceBook.create(ui,()=>s,()=>actions),...WorkshopBook.create(ui,()=>s,()=>actions),
    ...Angling.piers(ui,()=>s,()=>actions),...TiersBook.create(ui,()=>s,()=>actions),
    ...Yearbook.book(ui,()=>s,()=>actions),...Homecoming.book(ui,()=>s),
    bookJump(id){document.getElementById('book-'+id)?.scrollIntoView({block:'start'})},
    ...Trail.book(ui,()=>s,()=>actions),
    ...Requests.book(ui,()=>s),...Crown.book(ui,()=>s),...Caravan.book(ui,()=>s),puzzle:()=>Puzzle.open(guide()),
    ...Outlook.book(ui,()=>s,()=>actions),...Ledger.book(ui,()=>s,()=>actions),...Works.book(ui,()=>s,()=>actions),...Gear.book(ui,()=>s,()=>actions),
    ...Hopes.book(ui,()=>s,()=>actions),
    ...WarehouseBook.create(ui,()=>s,()=>actions),
    ...Visiting.create(ui,()=>s,()=>actions),...Charter.create(ui,()=>s,()=>actions),
    rush:()=>Rush.open(guide()),
    stargaze:()=>Stargaze.open(guide()),travelAlbum:()=>Postcard.album(guide()),
    street:()=>nextAt('ranch',()=>{close();Countryside.toggle();S.refresh(true);sync();flash(Countryside.street?'工坊街 · 点房子进门':'回到风车牧场')}),
    boatRide(){
      if(!s.lake.opened){actions.lake();return}
      F.record(s,'boatTrip','和'+s.dog+'坐上木船，跟着一只小天鹅绕了半圈。');
      rest('boat');
    },
    ...gardenBook,...Pasture.book(ui,()=>s),spots:chooseSpot,
    places,route,map,weather,bed,bag,quotes,manor,pig,clear,dog:pet,coop,friends,friend,table,mail,openMail,journal,story,album,party,seasons,keepsake,seasonWalk,
    quietHome:()=>nextAt('cottage',view),
    sky(k){if(k!=='rain'&&k!=='sun')return;s.weather=k;if(k==='rain')for(const p of s.plots)if(p&&!F.ripe(p))p.watered=true;close();sync();flash(k==='rain'?'窗外飘起了'+F.skyName(s)+'。':'天放晴了。')},
    travel:id=>travel(id),sit:rest,
    context(){
      ({coast:actions.coast,yard:()=>seeds(),cottage:mealList,meadow:manor,village:()=>market(),wood:chooseSpot,brook:chooseSpot,garden:gardenBook.garden,lake:actions.lake,ranch:Countryside.street?actions.workshop:actions.ranch,terrace:actions.terrace,wheat:actions.wheat,kingdom:actions.crown,throne:actions.royalHall,works:actions.works})[s.place]();
    },
    find:id=>way('find',id),approach:id=>way('talk',id),
    seeds:()=>seeds(),plant(id){
      const [lo,hi]=W.plotRange(s),i=plot<0?s.plots.findIndex((p,k)=>k>=lo&&k<hi&&!p):plot;
      if(i<lo||i>=hi||s.plots[i])return;
      close();bedAction(i,id);
    },
    ...Haul.book(ui,()=>s,()=>actions),
    carry(){s.carry=!s.carry;close();sync();flash(s.carry?'带上'+Haul.title(s)+'，出发。':'把'+Haul.title(s)+'放下，货单还在。')},
    keep(k){if(F.reserve(s,k,s.kept[k]+1)){bag();sync()}},
    unkeep(k){if(F.reserve(s,k,s.kept[k]-1)){bag();sync()}},
    tab:market,toMarket:k=>market(k||'sell'),qty(n){marketQty=+n;market(stockTab)},
    sell:k=>sell(k),sellOne:k=>sell(k,1),sellCheck,
    buy(k){
      if(s.place!=='village'||!F.buy(s,k,marketQty))return;
      Nature.play('coins');market(stockTab);sync();flash('买到了 '+marketQty+' 份'+name(k)+(F.crops.includes(k)?'种子':'')+'。',1300);
    },
    build(k){
      if(s.place==='village'&&H.build(s,k)){
        Nature.play('chop');market('build');sync();flash(H.buildingName(s,k)+'已经送到'+title(H.items[k].place)+'。');
      }
    },
    decor(k){
      const price=12+16*s.decor;
      if(s.place!=='village'||s.decor!==+k||s.decor>=3||s.coins<price)return;
      s.coins-=price;s.decor++;Nature.play('coins');market('build');sync();flash('回到院里就能看见。');
    },
    visitBuilt:building,useBuilt(k){
      const x=H.collect(s,k);
      if(!x){flash(k==='well'?'没有需要浇水的菜。':k==='hive'&&!s.pickedHoney&&!Warehouse.free(s)?'仓库满了，蜂蜜还在蜂箱里。':'今天已经收过啦。');return}
      close();sync();Nature.play(k==='well'?'water':'harvest');
      flash(k==='well'?'浇好了 '+x+' 块地。':k==='hive'?'收下一罐带花香的蜂蜜。':'收到两粒'+name(x)+'种子。');
    },
    hoe(){
      if(!F.canClear(s))return;
      const [x,y]=S.plots[s.place==='yard'?s.yardPlots:6+s.cleared];close();S.go(x-28,y+80,()=>{
        if(F.clearField(s)){S.work();Nature.play('chop');S.text(x,y-66,'新菜畦');sync()}
      },1);
    },
    seePig:pig,seeCoop:coop,feedBarn,
    dig(){
      if(s.place!=='ranch')return;
      const a=s.bag.mushroom,b=s.bag.truffle;
      if(!F.dig(s)){flash('仓库空间不够，菌子还在猪窝旁。');return}
      const n=s.bag.mushroom-a,k=s.bag.truffle-b;
      close();sync();Nature.play('harvest');
      flash('小猪找到了'+[n?n+' 朵牛肝菌':'',k?k+' 颗黑松露':''].filter(Boolean).join('和')+'。');
    },
    offer,feed:()=>offer('grain'),trough,
    saveMeal(id){
      if(atBarn(feeding)&&F.setAside(s,feeding,id)){trough(feeding);sync();Nature.play('seed')}
    },
    backMeal(who){if(atBarn(who)&&F.takeBack(s,who)){trough(who);sync()}},
    collect(){
      if(s.place!=='ranch')return;
      const n=F.collect(s);
      if(n){close();sync();Nature.play('egg');flash('鸡蛋入库 '+n+' 枚。'+(Ranch.eggCount(s)?'剩下的还在鸡舍。':''))}
      else if(!Warehouse.free(s))flash('仓库满了，鸡蛋还在鸡舍。');
    },
    pat(){close();S.pat()},call(){close();S.call();flash(s.dog+'，过来。')},ball(){close();S.fetchBall();Nature.play('seed')},
    sniff(){close();S.sniff(()=>sync())},
    meet(id){
      if(!id)return reunion.meet();
      const place=R.where(s,id);if(place)nextAt(place,()=>way('talk',id));
    },
    exchange(id){
      if(R.trade(s,id)){Nature.play('harvest');talk(id);sync();flash('收下了'+guest(id)+'送来的'+name(L.offer(s,id)[1])+'。')}
    },
    gift(id){
      const a=R.gift(s,id);if(!a)return;Nature.play('harvest');close();sync();
      flash('收到'+Object.entries(a).map(([k,n])=>name(k)+' × '+n).join('、')+'。');
    },
    invite(id){
      if(R.invite(s,id)){
        sync();show('invited','多摆一双碗筷',text(guest(id)+'会在家里等你，今天记得一起吃饭。')+controls(btn('close','再逛一会儿'),btn('cook','一起回家','primary')));
      }
    },
    outing(){if(R.arrange(s)){close();sync();flash('明早去白桦钓台，老乔会等到中午。',2800)}},
    cook:mealList,recipe:startRecipe,useFish(k){if(L.edible.includes(k)&&s.bag[k]){fish=k;showRecipe()}},
    cookStep,moreFood(){close();mealList()},
    timber(){if(R.timber(s)){Nature.play('chop');story();sync()}},
    tryPie:()=>nextAt('cottage',()=>startRecipe('pie')),
    sunset(){nextAt('brook',chooseSpot)},
    floatMode(mode){
      if(mode==='watch')F.addOnce(s.flags,'watchFloat');
      else s.flags=s.flags.filter(f=>f!=='watchFloat');
      save();fishHelp();
    },
    fishBook:()=>fishBook(),fishTab:fishBook,fishHelp,fish(id){
      if(!A.spots[id])return;
      nextAt(A.spots[id].place,()=>way('fish',id));
    }
  };
  return {bind,guide,actions,seeds,pet,market,weather,talk,building,fishBook,fishHelp,journalNews};
}
window.Panels={create};
})();

;
// 入口共用手记和花园里的树。不同玩法的信分别保存，不要求选定一种身份。
(() => {
  'use strict';
  const F=window.Farm,G=window.Garden,S=window.Scene;
  function create(ui,state,actions){
    const {$,btn,item,html,controls,show,close,flash,sync,travel,row,view,rest}=ui;
    const p=x=>'<p>'+x+'</p>';
    const back=()=>btn('garden','回到花园手记','sub');
    const field=(label,k,placeholder,max)=>'<label class="garden-field">'+label+'<input id="'+k+'" type="text" placeholder="'+placeholder+'" maxlength="'+max+'" autocomplete="off"></label>';
    const here=act=>state().place==='garden'?act():travel('garden',act);
    const scenic=(s,id,heading,caption)=>'<div class="garden-card season-'+F.season(s.day)+'">'+item(id)+
      '<div><b>'+heading+'</b><small>'+caption+'</small></div></div>';
    const date=d=>F.seasonName(d)+' · 第 '+d+' 天';
    const lightsLabel=()=>F.night(state())>.55?'去看树下的灯':'去树下走走';
    const lightsTime=s=>F.night(s)>.55?'':p('谷里 19:30 左右，树下就能看见灯光。离那时还有'+F.realTime(F.until(s,1170))+'。');
    function excuse(s){
      const visitor=Friends.visitor(s);
      if(Friends.festival(s))return p('朋友们在溪桥看灯，清晨五点散场。')+controls(btn('travel','去看灯','soft','brook'));
      if(s.guest)return p(F.friend(s,s.guest)+'还在家里等你吃饭。')+controls(btn('cook','回家开饭'));
      if(visitor)return p(F.friend(s,visitor)+'正在小院等你收礼。')+controls(btn('travel','去院门口','soft','yard'));
      if(Friends.together(s))return p('上午约了老乔钓鱼。离中午还有'+F.realTime(F.until(s,720))+'。')+controls(btn('travel','去溪桥','soft','brook'));
      return '';
    }
    const ribbon={sun:'麦穗黄',rose:'晚霞红',sky:'溪水蓝'};
    function garden(){
      const s=state(),g=s.garden,d=G.age(s),near=s.place==='garden';
      const ready=G.ids.filter(id=>G.ready(s,id)).length;
      const main=(act,label,id='')=>btn(act,label,'primary',id);
      const pages=G.ids.reduce((n,k)=>n+g.pages[k],0);
      const links='<div class="tiles garden-links">'+
        [['wishes','mail','各自的心愿',ready?ready+' 条心愿有新信':pages?'读过 '+pages+' 封信':'六种过日子的方法'],
         ['layout','seat','布置花园',g.layout.filter(Boolean).length+' 件摆设 · 能搬动'],
         ['wild','hare','林间访客',g.hare.concat(g.deer).filter(Boolean).length+' / 8 幅小画'],
         ['treeBook','journal','树的年轮',g.opened?'再读那封信':g.planted?'种于第 '+g.planted+' 天':'门背后的刻痕']]
        .map(([act,pic,title,sub])=>btn(act,item(pic)+'<span>'+title+'<small>'+sub+'</small></span>','tile')).join('')+'</div>';
      let head,caption,word,cta=[];
      if(!g.planted){
        head='松影林的另一边';caption='一棵树，一年后的一封信';
        word=html(s.dog)+'把鼻尖伸进半开的门缝。石墙下放着一棵小树苗，根上还裹着湿布。纸条上写着，“挑个看得见钟楼的地方吧。”';
        cta.push(main(near?'plantTree':'toGarden',near?'给花园取个名字':'跟着'+html(s.dog)+'去看看'));
      }else{
        head=html(g.name);caption=d?'第 '+g.planted+' 天种下 · 已过 '+d+' 天':'今天刚种下';
        if(!g.first&&d>=G.flowerAge){
          word='枝头挤满了花苞，碰一碰最低的那枝。第一场花一直等着你。';
          cta.push(main('flowerDay','去看第一场花'));
        }else if(!g.opened&&d>=G.year){
          word='石墙上多了一枚爪印。那封一年前的信，还好好地躺在石缝里。';
          cta.push(main('readYear','取出那封信'));
        }else if(!g.fruit&&d>=G.fruitAge){
          word='枝头有两颗熟苹果。小一点的那颗挨着大一点的，太阳把它们晒得暖暖的。';
          cta.push(main('appleDay','去摘第一对苹果'));
        }else if(!g.ribbon&&d>=3){
          word='新枝已经高过'+html(s.dog)+'的耳朵。邻居捎来了三条旧布，想请你替风挑个颜色。';
          cta.push(main('ribbon','去系一条布带'));
        }else if(d<G.flowerAge){
          word=(d<3?'今天的树苗，刚好够'+html(s.dog)+'凑近闻一闻。':'站在树下，能听见布条在叶子间轻轻地响。')+
            '再过 '+(G.flowerAge-d)+' 个清晨就能看花。忙自己的事，树会自己长。';
        }else{
          word=d<G.fruitAge?'再过 '+(G.fruitAge-d)+' 个清晨能摘到第一对苹果。':d<G.year?'再过 '+(G.year-d)+' 个清晨，就能读到种树那天留给自己的信。':'又是一年。'+html(s.dog)+'已经记住了这条路，一到门口，就回头等你。';
        }
        if(g.first&&d>=G.fruitAge&&g.lastApple!==s.day&&(g.fruit||!cta.length))cta.push(main('appleDay','摘苹果'));
        if(d>=G.year&&!g.opened&&!g.first)cta.push(btn('readYear','取出那封信'));
        if(!near)cta.push(btn('travel','去花园','soft','garden'));
        if(d>=G.flowerAge&&g.first)cta.push(btn('flowerDay','再看花开'));
      }
      if(near)cta.push(btn('close','随便走走'));
      if(G.party(s))cta.push(btn('tea','送朋友们回家','soft','end'));
      const label=g.badge?' · '+G.paths[g.badge].honor:'';
      const markers=g.planted?'<div class="tree-steps">'+[['树苗',1],['系布带',g.ribbon],['花开',g.first],['初果',g.fruit],['一年',g.opened]]
        .map(([name,ok])=>'<span class="'+(ok?'done':'')+'">'+name+'</span>').join('')+'</div>':'';
      show('garden','等一树花开',scenic(s,G.tree(s),head,caption)+markers+p(word)+controls(...cta)+links+
        '<small class="garden-sign">'+html(s.name)+label+'</small>'+controls(btn('journal','山谷手记','sub'),btn('map','展开地图','sub')),'wide-page garden-page');
    }
    function plantTree(){
      if(state().place!=='garden'||state().garden.planted)return;
      show('plantTree','门背后的刻痕',p('奥托说，小时候他们每年都在门上量一次身高。你也可以留下一封信，等谷里过完一年，再回来拆开。')+
        field('给这座花园起个名字','gardenName','晚风花园',10)+
        field('给一年后的自己留一句话','myLetter','一年后的我，还记得今天把树种在这里的心情吗？',60)+
        p('都可以留空。信会随存档保存。山谷里一年有 '+G.year+' 天，树会陪你走过四季。')+controls(back(),btn('sowTree','种下苹果树','primary')));
    }
    function sowTree(){
      const s=state();
      if(!G.plant(s,$('#gardenName').value,$('#myLetter').value))return;
      close();S.gardenMoment('plant');Nature.play('seed');sync();
      flash('信藏好了。'+s.dog+'在新土上印了个小爪印。',3400);
    }
    function treeBook(){
      const s=state(),g=s.garden,d=G.age(s);
      const page=(pic,name,body,action='')=>row(item(pic),name,body,action);
      const disabled='日子照常过，晚点来也赶得上。';
      show('treeBook','树的年轮',p('门背后，最高的一道刻痕旁写着奥托的名字。'+(g.opened?'下边多了你的名字和一枚小小的爪印。':'他承认当时踮了脚。'))+
        page('sapling','一 · 把信藏好',g.planted?date(g.planted)+'，和'+html(s.dog)+'种下第一棵树。':'带上金毛，去找门边的树苗。',g.planted?'':btn('toGarden','去花园'))+
        page('youngTree','二 · 风的颜色',g.ribbon?'枝头系着'+ribbon[g.ribbon]+'的布条。':'种下 3 天后能系上布条。',d>=3?btn('ribbon',g.ribbon?'换颜色':'去系上'):'')+
        page('blossom','三 · 满树花',g.first?date(g.first)+'，第一片花瓣落下来。':'树龄满 '+G.flowerAge+' 天时，碰一碰枝头的花苞。',d>=G.flowerAge?btn('flowerDay','看花'):'')+
        page('redTree','四 · 第一对苹果',g.fruit?date(g.fruit)+'，苹果红了。':'看过花、树龄满 '+G.fruitAge+' 天后，每天都能摘两颗。',g.first&&d>=G.fruitAge&&g.lastApple!==s.day?btn('appleDay','去摘'):'')+
        page('mail','五 · 一年后的我',g.opened?date(g.opened)+'，读到了旧日的字迹。':g.planted?'到第 '+(g.planted+G.year)+' 天就能拆信。':'种树时留下自己的话。',d>=G.year?btn('readYear',g.opened?'重读':'拆信'):'')+
        p(disabled)+controls(g.planted?btn('newSign','重写园名'):'',back()),'wide-page');
    }
    function ribbonPage(){
      if(G.age(state())<3)return;
      show('ribbon','给风挑个颜色',p('挑一段布系上。以后想换颜色，随时可以回来。')+
        controls(...Object.entries(ribbon).map(([key,name])=>btn('tieRibbon',name,'soft cloth '+key,key)))+controls(back()));
    }
    function flowerDay(){
      const s=state(),ok=G.guestsFree(s);
      show('flowerDay','树下给谁留座？',scenic(s,'blossom','花要开了','花会一直开到今天结束。')+
        p('选一个喜欢的时刻，和'+html(s.dog)+'一起看，或把朋友们也叫来。再来还能重温。')+
        controls(btn('bloom','只和'+html(s.dog),'primary','quiet'),btn('bloom','请朋友们来','soft','party',!ok))+
        excuse(s)+controls(back()));
    }
    function bloom(id){
      if(!G.flower(state(),id==='party'))return;
      close();S.gardenMoment('bloom');sync();Nature.play('bell');view();
      flash(state().dog+'打了个喷嚏。花瓣落在了鼻尖。',2900);
    }
    function appleDay(){
      const s=state();
      const name=F.friend(s,F.friends[s.garden.fruit?(s.day-s.garden.fruit)%4:0]);
      show('appleDay',s.garden.fruit?'两颗熟苹果':'第一对苹果',scenic(s,'redTree','一颗大的，一颗小的','明天还会有。')+
        p('两颗正好够烤一个苹果派。也可以留一颗给'+name+'，明天再摘。')+
        controls(btn('treePick','都带回家','primary','mine'),btn('treePick','分给'+name+'一颗','soft','share'))+controls(back()));
    }
    function readYear(){
      const s=state(),g=s.garden;
      if(G.age(s)<G.year)return;
      if(G.open(s)){Nature.play('bell');sync()}
      show('yearLetter','写给一年后的我','<div class="letter-paper garden-letter">'+p(html(g.letter))+
        '<address>'+date(g.planted)+'　'+html(s.name)+'</address></div>'+
        p('第 '+g.opened+' 天拆开信。'+html(s.dog)+'抬起前爪，你把一枚爪印留在名字旁边。入夜以后，树上会亮起一串星星灯。')+
        lightsTime(s)+controls(btn('treeLights',lightsLabel(),'primary'),back()));
    }
    function wishes(){
      const s=state(),g=s.garden;
      const cards=G.ids.map(id=>{
        const a=G.paths[id],n=g.pages[id],ready=G.ready(s,id);
        const stateName=ready?'新来信':n===3?a.honor:n?a.gift+' · '+n+' / 3':a.gift;
        return btn('wish',item(id)+'<span><b>'+a.title+'</b><small>'+stateName+'</small></span>','tile wish-card'+(ready?' fresh':''),id);
      });
      show('wishes','各自的心愿',p('每条路都有三封信，第一封带来一件摆设。喜欢哪一条就走哪一条，走过的路都记得。')+
        '<div class="tiles">'+cards.join('')+'</div>'+controls(back(),btn('layout','布置花园')),'wide-page');
    }
    function wish(id){
      if(!G.ids.includes(id))return;
      const s=state(),g=s.garden,a=G.paths[id],n=g.pages[id],ok=G.ready(s,id);
      const entries=G.milestones(s,id).map((opts,i)=>{
        const req=opts.map(o=>o.label+' '+Math.min(o.n,o.target)+' / '+o.target).join('　或　');
        return row(item([id,'mail','blossom'][i]),[a.gift,'来自'+a.who+'的心意',a.honor][i],
          i<n?[a.use,a.extra,'把这个称呼写在花园的名牌上。'][i]:req,
          i<n?btn('oldWish','重读','soft',id+'-'+i):i===n&&ok?btn('getWish','拆信','primary',id):'');
      }).join('');
      show('wish',a.title,entries+p('有两种做法时，任选一种就好。')+
        controls(n===3?btn('badge',g.badge===id?'收起称呼':'用这个称呼','soft',id):btn('wishGo',a.go,'primary',id),
          n?btn('gardenItem',a.gift,'soft',id):'',btn('wishes','其他心愿','sub')),'wide-page');
    }
    function message(id,i){
      const a=G.paths[id],s=state();
      if(!a||i<0||i>=s.garden.pages[id])return;
      const sender=a.who==='邻居'?F.neighbor(s):a.who;
      show('wish-letter',a.title,'<div class="letter-paper">'+p(a.text[i])+'<address>'+sender+'</address></div>'+
        p([a.gift+(s.garden.layout.includes(id)?'已经放在花园里。':'收在木箱里。')+a.use,a.extra,'现在大家叫你「'+a.honor+'」。'][i])+
        controls(btn('gardenItem','去看看','primary',id),btn('wish','回信笺','soft',id),btn('wishes','其他心愿','sub')));
    }
    function layout(){
      const s=state(),g=s.garden;
      const goods=G.ids.filter(id=>g.pages[id]).map(id=>row(item(id),G.paths[id].gift,G.slotNames[g.layout.indexOf(id)]||'收在木箱里',
        btn('moveGift','换个位置','soft',id))).join('');
      show('layout','布置花园',(goods||p('木箱还是空的。翻一翻朋友们的心愿，歇脚或陪小狗玩一次，就有一把长椅。'))+
        controls(btn('wishes','各自的心愿','primary'),back(),btn('travel','去花园','soft','garden')),'wide-page');
    }
    function moveGift(id){
      const s=state(),g=s.garden;
      if(!G.ids.includes(id)||!g.pages[id])return;
      const spots=G.slotNames.map((slot,i)=>{
        const old=g.layout[i];
        return btn('setGift',item(old||'daisies')+'<span>'+slot+'<small>'+(old?G.paths[old].gift:'空地')+'</small></span>','tile',id+'-'+i,old===id);
      });
      show('moveGift','安放'+G.paths[id].gift,p('选个位置。有东西就互换，从箱里取出时，原先那件会收进箱里。')+
        '<div class="tiles">'+spots.join('')+'</div>'+controls(btn('layout','回到布置'),g.layout.includes(id)?btn('setGift','收进木箱','soft',id+'-box'):''),'wide-page');
    }
    function gardenItem(id){
      const s=state(),g=s.garden;
      if(!G.ids.includes(id)||!g.pages[id])return;
      const a=G.paths[id],slot=g.layout.indexOf(id);
      const acts={
        seat:()=>btn('sitUnder','和'+html(s.dog)+'坐坐','primary'),
        border:()=>btn('gardenGet',s.finds.includes('gardenFlower')?'明天再摘':'摘束花','primary',id,s.finds.includes('gardenFlower')),
        springPool:()=>btn('gardenGet','浇好菜畦','primary',id)+btn('fishBook','翻鱼册'),
        feast:()=>btn('tea',G.party(s)?'送大家回家':'请大家喝茶','primary',G.party(s)?'end':'start',!G.party(s)&&!G.guestsFree(s)),
        easel:()=>btn('photo','留张照片','primary')+btn('wild','访客画册'),
        lamppost:()=>btn('treeLights',lightsLabel(),'primary')+btn('quotes','看行情')+btn('travel','去镇上','soft','village')
      };
      show('gardenItem',a.gift,scenic(s,id,a.title,slot<0?'收在木箱里':G.slotNames[slot])+p(a.use+(g.pages[id]>1?a.extra:''))+
        (slot<0?'':s.place!=='garden'?controls(btn('visitGift','去花园看看','primary',id)):controls(acts[id]()))+
        (id==='feast'&&!G.party(s)?excuse(s):'')+(id==='lamppost'?lightsTime(s):'')+
        controls(btn('moveGift',slot<0?'摆出来':'换个位置','soft',id),btn('layout','其他布置','soft'),back()));
    }
    function wild(){
      const s=state(),seen=G.visitors(s),season=F.season(s.day),near=s.place==='garden';
      const visitors=G.wild.map(id=>{
        const days=s.garden[id];
        const pages=days.map((d,i)=>btn('sketchPage','<span>'+['夏','秋','冬','春'][i]+'</span>'+(d?'第 '+d+' 天':'未画'),'sketch season-'+i,id+'-'+i,!d)).join('');
        return '<div class="visitor">'+item(id)+'<div><b>'+(id==='hare'?'野兔':'小鹿')+'</b><div class="seasons-row">'+pages+'</div></div></div>'+
          (seen.includes(id)?controls(btn('observe','静静看看','soft',id),!days[season]?btn('sketch','画下来','primary',id):''):'');
      }).join('');
      const words=G.party(s)?'朋友们还在树下喝茶，等散席后再来。':s.garden.pages.easel>=2?'清晨五点到晚上八点半，它们结伴来吃草。':'清晨五点到下午四点一刻找野兔，再往后到晚上八点半找小鹿。';
      const next=s.minute<300||s.minute>=1230?300:s.garden.pages.easel<2&&s.minute<975?975:0;
      const notice=near&&!G.party(s)&&next?p((next===300?'清晨五点，草丛里又会有动静。':'小鹿在 16:15 左右过来。')+'离那时还有'+F.realTime(F.until(s,next))+'。'):'';
      show('wild','草叶后的耳朵',p(words)+visitors+notice+
        controls(!near?btn('visitWild','去山坡花园','primary'):G.party(s)?btn('tea','送朋友们回家','soft','end'):
          btn('wild','看看谁来了'),btn('wish','画架的心愿','soft','easel'),back()),'wide-page');
    }
    function sketchPage(id,i){
      const s=state(),day=s.garden[id]?.[i];if(!G.wild.includes(id)||!day)return;
      const words=id==='hare'?['耳尖被草穗搔了一下。它摇摇头，又把鼻子埋回草里。','一片落叶跟了它一路。它停下来，叶子也停了。','两排脚印拐进雪地里。回来时，多了一排梅花印。','草地好像动了一下。原来有只野兔探出头来。']:
        ['小鹿喝完水，鼻尖还挂着一粒亮晶晶的水珠。','一颗橡果落下来，树林里有两只耳朵同时转向了我。','它在雪地里站了一会儿。呼出来的白气比雪还轻。','刚冒芽的嫩叶只剩半片。那双眼睛正从树后看着我。'];
      const title=F.season(day)===i?date(day):['夏','秋','冬','春'][i]+' · 第 '+day+' 天';
      show('sketchPage',title,'<div class="wild-paint season-'+i+'">'+item(id+(i%2?'Nibble':''))+'</div>'+p(words[i])+controls(btn('wild','翻翻其他画'),btn('wish','画架的心愿','primary','easel')));
    }
    return {garden,plantTree,sowTree,treeBook,wishes,wish,layout,gardenItem,wild,bloom,
      toGarden(){here(garden)},ribbon(){here(ribbonPage)},flowerDay(){here(flowerDay)},appleDay(){here(appleDay)},readYear(){here(readYear)},
      newSign(){
        const g=state().garden;if(!g.planted)return;
        show('newSign','给木牌换个名字',field('新的园名','newName',html(g.name),10)+p('改园名不会动到种树那天写下的信。')+controls(back(),btn('signName','写好了','primary')));
        $('#newName').value=g.name;
      },
      signName(){
        const s=state();if(!s.garden.planted)return;
        s.garden.name=F.cleanName($('#newName').value,s.garden.name).trim();
        sync();here(()=>{close();S.lookAt(1380);flash('木牌上写着「'+s.garden.name+'」。')});
      },
      tieRibbon(color){if(G.tie(state(),color)){close();sync();S.lookAt(785);flash('树枝上系好了'+ribbon[color]+'的布带。')}},
      treePick(id){if(G.apple(state(),id==='share')){close();sync();S.lookAt(785);Nature.play('harvest');flash(id==='share'?'分了一颗，另一颗入库了。':'两颗苹果已入库。')}else flash('仓库放不下，苹果还在树上。')},
      treeLights(){here(()=>{
        const s=state();
        const i=s.garden.layout.indexOf('lamppost');
        S.lookAt(!s.garden.opened&&i>=0?G.slots[i][0]:795);view();
      })},
      wishGo(id){
        if(!G.ids.includes(id))return;
        const k=G.paths[id].where;
        if(k==='yard')travel(k);else actions()[k]();
      },
      getWish(id){
        const s=state();if(!G.read(s,id))return;
        if(s.place==='garden')S.gardenMoment('layout');
        sync();Nature.play('harvest');message(id,s.garden.pages[id]-1);
      },
      oldWish(key){const [id,i]=key.split('-');message(id,+i)},
      badge(id){const g=state().garden;if(g.pages[id]===3){g.badge=g.badge===id?'':id;sync();garden()}},
      visitGift(id){here(()=>gardenItem(id))},
      moveGift(id){here(()=>moveGift(id))},
      setGift(key){
        const [id,i]=key.split('-');if(!G.arrange(state(),id,i==='box'?-1:+i))return;
        close();S.gardenMoment('layout');sync();if(i!=='box')S.lookAt(G.slots[+i][0]);Nature.play('chop');flash(i==='box'?'收好了，想摆就再拿出来。':'摆好了。');
      },
      gardenGet(id){
        const result=G.collect(state(),id);if(!result){if(!Warehouse.free(state()))flash('仓库满了，腾出地方再来吧。');return}
        close();sync();Nature.play(id==='border'?'harvest':'water');
        flash(id==='border'?'采到一束雏菊。'+(state().garden.pages.border>1?'还有一包菜籽。':''):
          (result.n?'浇好 '+result.n+' 畦菜。':'地里都不缺水。')+(result.fresh?'找到一片薄荷。':''));
      },
      sitUnder(){if(state().place==='garden'&&state().garden.layout.includes('seat'))rest('garden')},
      tea(mode){
        if(!G.gather(state(),mode==='start'))return;
        close();S.gardenMoment(mode==='start'?'tea':'layout');sync();if(mode==='start')view();
        flash(mode==='start'?'茶刚沏好。离开花园时，大家就各自回家。':'茶杯收好了。草丛里又有了动静。',2800);
      },
      sketch(id){if(G.sketch(state(),id)){Nature.play('seed');sync();sketchPage(id,F.season(state().day))}},
      sketchPage(key){const [id,i]=key.split('-');sketchPage(id,+i)},
      visitWild(){here(wild)},
      observe(id){if(G.visitors(state()).includes(id)){view();S.lookAt(id==='hare'?617:1004)}}
    };
  }
  window.GardenBook={create};
})();

;
// 船屋里的票夹和四段旧事。路线可随时离开，回到手记能从上一次找到的线索接着走。
(() => {
  'use strict';
  const F=window.Farm,L=window.Lake,S=window.Scene;
  const seasons=['夏','秋','冬','春'];
  const tickets=[
    ['萤火虫验票','neighbor','dog','我偷偷在船票上扎了几个眼儿。灯光穿过去，小亮点落到桌布上，金毛追着满桌跑。后来一只萤火虫飞进来，它就不追了。'],
    ['两个口袋','otto','apple','我穿了那件口袋特别多的旧外套。左边装着你给我的船票，右边是一把小苹果。走一步，咚一声。路过钟楼，连钟都没我的口袋忙。'],
    ['多烤一只','vera','honeyMilk','今天只烤了五只面包，可最后一个人走的时候，篮子里居然还剩一只。掰开才明白，大家都悄悄留下了一小半。'],
    ['水上的信','angler','float','浮漂轻轻一沉，我还没来得及抬手，一片新叶就先钓了上来。我把叶子压在船票里。你看看，它像不像一条刚解缆的小船？']
  ];
  const names=[['麦芽黄','栗子棕','樱桃木'],L.dishes.map(id=>Life.dishes[id].name),['熟杏黄','浅湖蓝','桃花粉'],['草甸午后','晴日溪桥','山坡薄暮']];
  const tasks=['给木栏上色','给薇拉摆盘','试一盏灯','缝一串彩旗'];
  const take=['钉好木栏','摆上长桌','挂好矮灯','系上彩旗'];
  const completed=['留了一截旧木头','趁热，坐下吃','灯离水面三尺','旗尾的小爪印'];
  const objects=['木栏','长桌','矮灯','彩旗'];
  const methodLabel=['用现有的材料','聊起旧日子','带金毛走一趟'];
  const seasonsView=['','-autumn','-winter','-spring'];
  const p=x=>'<p>'+x+'</p>';
  const mark=(shape,body)=>'<svg aria-hidden="true" viewBox="'+shape+'" fill="none" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  const star=mark('0 0 28 28','<path d="M14 1Q15 12 26 14Q15 15 14 27Q13 15 2 14Q13 13 14 1" fill="currentColor"/><path d="M22 3v6m-3-3h6" stroke="currentColor" stroke-width="1.6"/>');
  function create(ui,state){
    const {btn,html,item,controls,show,close,flash,sync,travel,view}=ui;
    const back=()=>btn('lake','回到船屋','sub');
    const at=(place,action)=>state().place===place?(close(),action()):travel(place,action);
    const here=action=>at('lake',action);
    const next=()=>L.stage(state())-1;
    const nearby=id=>Valley.places[id].title;
    const name=(s,i)=>F.friend(s,L.jobs[i].who);
    const thumb=(act,id,pic,label,small,chosen=false)=>btn(act,pic+'<span>'+label+(small?'<small>'+small+'</small>':'')+'</span>','lake-pick'+(chosen?' chosen':''),id);
    const caption=x=>'<small class="lake-caption">'+x+'</small>';
    const letterCount=s=>s.lake.work.length+s.lake.nights.filter(Boolean).length;
    const quantity=(s,i,withCount=true)=>Object.entries(L.jobs[i].bring).map(([k,n])=>
      F.data[k].name+(withCount?' '+F.available(s,k)+'/'+n:' × '+n)).join('　');
    const current=(s,i)=>names[i][s.lake.work[i].choice];
    const when=d=>F.seasonName(d)+' · 第 '+d+' 天';
    function cover(s,title,note,pic=''){
      return '<div class="lake-cover" style="--shore:url(assets/lake'+seasonsView[F.season(s.day)]+'.webp)">'+
        (pic?item(pic):star)+'<div><b>'+title+'</b><small>'+note+'</small></div></div>';
    }
    function letter(s,text,person){
      return '<div class="letter-paper lake-note">'+p(text)+'<address>'+person+'</address></div>';
    }
    function footer(s){
      const n=L.unread(s),count=L.stars(s),on=s.place==='lake';
      return '<div class="lake-links">'+
        thumb('stargaze','',star,'去观星',count+' / 8 幅星图')+
        thumb('lakeMail','',item('mail'),'船屋票夹',n?n+' 封待拆':letterCount(s)+' / 8 份纪念')+
        thumb('lakeDecor','',item('lantern'),'湖边布置',s.lake.work.length?'换颜色与菜式':'重开船屋后添置')+
        (on?thumb('photo','',item('camera'),'拍张照片','留住这一刻'):thumb('travel','lake',item('atlas'),'去星镜湖','到岸边走走'))+
        '</div>'+controls(on&&s.lake.opened?btn('boatRide',item('boat')+'湖上泛舟'):'',btn('journal','山谷手记','sub'),btn('close','继续散步','sub'));
    }
    function lake(){
      const s=state(),a=s.lake,near=s.place==='lake',step=L.stage(s),i=step-1;
      const title=L.title(s);
      let body='';
      if(!step){
        body=cover(s,title,'星镜湖 · 一块歪歪斜斜的船牌','dog')+
          p('船牌上写着“末班船，晚饭后”。底下还有一行铅笔字，淡得快看不清了。'+html(s.dog)+'在门垫边使劲拱了拱。')+
          controls(btn('lakeDoor',near?'掀开门垫':'跟着'+html(s.dog)+'去找钥匙','primary'));
      }else if(step<5){
        const task=L.jobs[i],j=a.trail,done=L.ready(s,i,'walk'),enough=L.ready(s,i,'bring'),memory=L.ready(s,i,'memory');
        const label=done?'带线索回湖边':j?'接着散步':'和'+html(s.dog)+'去找找';
        body=cover(s,title,'第 '+['一','二','三','四'][i]+' 件事 · '+name(s,i)+'的纸条',task.tool)+
          '<div class="lake-request"><canvas data-character="'+Friends.kind(s,task.who)+'"></canvas>'+p('“'+task.request+'”')+'</div>'+
          '<div class="lake-choose">'+
          thumb(done?'lakeCraft':'lakeTrail',done?i+'-walk':i+'-'+j,item('dog'),label,done?'两处都找到了':nearby(task.steps[j][0])+' · '+(j+1)+' / 2',true)+
          thumb(enough?'lakeCraft':'lakeHint',i+'-bring',item(Object.keys(task.bring)[0]),enough?'我带了材料':'还差点材料',quantity(s,i))+
          thumb(memory?'lakeCraft':'lakeHint',i+'-memory',item('journal'),memory?'聊聊旧日子':'一起做过的事',memory?'有段回忆能帮上忙':task.memory)+
          '</div>'+caption('任选一种办法。散步和聊旧事都不花钱，也不用带材料。');
      }else{
        const days=a.nights.filter(Boolean).length;
        body=cover(s,title,'星镜湖 · '+(days?'收好了 '+days+' / 4 张四季船票':'这回，谁来坐第五把椅子？'),'feast');
        if(L.party(s)){
          const season=a.nights[F.season(a.host)]?F.season(a.host):a.nights.findIndex((d,k)=>d&&F.historicSeason(a.host,k));
          body+=p('长桌边的空位，原来是特意留给你的。'+html(s.dog)+'钻进桌子底下，把下巴搁在你脚背上。')+
            controls(btn('view','看一会儿','primary'),btn('lakeLetter','看看今晚的船票','soft',4+season),btn('lakeEnd','送大家回家'))+
            caption('点朋友能聊两句。离开湖边或到了清晨五点，晚会就散场。');
        }else{
          const text=step===5?'那行铅笔字终于看清了。“末班船要等齐五个人。掌勺的，修船的，钓鱼的，领路的，还有……最后来的人。”':
            days===4?'四张票排起来，背面的线刚好接在一起。再约一次吧。这回换你带路。':
            '每个季节和大家聚一回，能收到四张不同的船票。错过哪一季，下一年还能再来。';
          body+=p(text)+(near?invitation(s):controls(btn('lakeVisit','回湖边约大家','primary')))+
            (days?controls(btn('lakeMail','看看四季船票','sub')):'');
        }
      }
      show('lake','湖上有星光',body+footer(s),'wide-page lake-page');
    }
    function invitation(s){
      const block=L.blocker(s);
      if(block==='bridge')return p('大家在溪桥看灯，清晨五点散场。')+controls(btn('travel','去溪桥','soft','brook'));
      if(block==='dinner')return p(F.friend(s,s.guest)+'正在家里等你吃饭。')+controls(btn('cook','先回家开饭'));
      if(block==='visitor'||block==='angler'){
        const angler=block==='angler';
        return p(angler?'上午和老乔约好去钓鱼。':F.friend(s,Friends.visitor(s))+'捎了回礼，正在院子里。')+
          controls(btn('travel',angler?'去钓台':'去院子','soft',angler?'brook':'yard'))+
          caption('湖边 20:30 起可以邀约。离开场还有'+F.realTime(F.until(s,1230))+'。');
      }
      if(block==='daylight')return p('晚会从谷里 20:30 开到次日 05:00。<br>本地时间 · <span data-hours="lake">'+F.localWindow(s,'lake')+'</span>')+
        controls(btn('lake','再看看时间','soft'),btn('travel','去溪桥钓鱼','soft','brook'));
      return controls(btn('lakeParty','邀请大家来晚会','primary'))+
        caption('离开星镜湖或到了清晨五点，大家就各自回家。');
    }
    function lakeDoor(){
      here(()=>{
        const s=state();if(!L.open(s))return lake();
        S.stop();S.call();sync();Nature.play('door');
        show('lakeDoor','末班船，晚饭后',cover(s,'一把铜钥匙',html(s.dog)+'在门垫下找到了它','mail')+
          p('门开了。桌上四张旧纸条被一只搪瓷杯压着。杯口朝下，底下写着第五个人的名字。')+
          p('你正要把杯子翻过来，门外一阵咯吱声。先看看扶手吧。')+
          controls(btn('lake','读奥托的纸条','primary'),btn('close','看看船屋')),'wide-page lake-page');
      });
    }
    function lakeHint(key){
      const [n,method]=key.split('-'),i=+n,s=state(),task=L.jobs[i],bring=method==='bring';
      if(!task||i!==next())return;
      const hints=['松影林、白桦溪桥和草甸都有木料。','院里能收番茄，去鸡舍捡一颗鸡蛋。','溪桥边有薄荷和雏菊。','草甸有苹果和雏菊。'];
      const place=['wood','yard','brook','meadow'][i];
      const text=bring?quantity(s,i)+'。'+hints[i]+'留给晚饭的那份不算在内。':
        task.memory+'，或者和'+name(s,i)+'成了熟人，就能一起回忆这件事。以前做过的也算。';
      show('lakeHint',bring?'可以带去的材料':'聊起旧日子',p(text)+p('还没准备好也没关系。'+task.hint)+
          controls(bring?btn('travel','去'+nearby(place),'soft',place):btn('friend','去找'+name(s,i),'soft',task.who),
          i===3&&!bring?btn('stargaze','去观星'):'',back()),'lake-page');
    }
    function lakeTrail(key){
      const [i,j]=key.split('-').map(Number),a=state().lake,point=L.jobs[i]?.steps[j];
      if(i!==next()||j!==a.trail||!point)return;
      const [place,x,y]=point;
      at(place,()=>S.go(x,y,()=>{
        if(i!==next()||j!==state().lake.trail)return;
        S.call();
        const [,,,title,text,items]=point;
        const picks=items.map(id=>thumb('lakeTrace',key+'-'+id,item(id),F.data[id]?.name||({pan:'铁锅',axe:'斧头',rod:'钓竿',grain:'饲料',float:'浮漂',boot:'旧雨靴',lure:'拟饵',deer:'小鹿',chick:'小鸡',hare:'野兔'})[id])).join('');
        show('lakeClue',title,caption(nearby(place)+' · 第 '+(j+1)+' 处 / 共 2 处')+p(text)+
          '<div class="lake-choose lake-clue">'+picks+'</div>'+caption('点一下你想看的东西，不用带材料。')+
          controls(back(),btn('close','在这儿走走','sub')),'wide-page lake-page');
      }));
    }
    function lakeTrace(key){
      const [n,m,id]=key.split('-'),i=+n,j=+m,s=state(),point=L.jobs[i]?.steps[j];
      if(!point||i!==next()||s.lake.trail!==j)return;
      if(!L.trace(s,i,j,id)){flash(s.dog+'歪了歪头。再看看旁边那样？');return}
      Nature.play('harvest');sync();
      const following=L.jobs[i].steps[j+1];
      show('lakeFound','找到了',cover(s,point[3],html(s.dog)+'也过来闻了闻',id)+p(point[7])+
        controls(following?btn('lakeTrail','去'+following[3],'primary',i+'-'+(j+1)):btn('lakeCraft','带线索回湖边','primary',i+'-walk'),
          btn('close','稍后再去'))+caption('线索记在船屋的纸条上。翻开手记就能接着走。'),'wide-page lake-page');
    }
    function sample(i,j){
      if(i===1)return item(L.dishes[j]);
      if(i===0)return mark('0 0 86 60','<g transform="rotate(-9 43 30)"><rect x="5" y="17" width="76" height="30" fill="#6b402a" rx="4"/>'+
        '<rect x="5" y="13" width="76" height="30" rx="4" fill="'+L.woods[j]+'" stroke="#683a23" stroke-width="1.6"/>'+
        '<path d="M11 20q12-3 27 0t37 0M10 34q16-2 31 1t33 1M29 29q10-11 24 0Q43 38 29 29Z" stroke="#562e1a" stroke-opacity=".43" stroke-width="1.5"/>'+
        '<path d="M14 27h.1M72 27h.1" stroke="#54412f" stroke-width="4"/></g>');
      if(i===2)return mark('0 0 86 60','<circle cx="43" cy="30" r="29" fill="'+L.lights[j]+'" opacity=".19"/>'+
        '<path d="M36 17q0-18 7-15 7 0 7 15" stroke="#b69366" stroke-width="3"/><path d="M26 19h34l-4 30H30Z" fill="'+L.lights[j]+'" stroke="#714632" stroke-width="2"/>'+
        '<path d="M22 20 35 9h16l13 11ZM30 48h26l5 7H25Z" fill="#855535" stroke="#61371f" stroke-width="1.6"/><path d="M43 23q1 11 11 11-10 0-11 11-1-11-11-11 10 0 11-11" fill="#fffcea"/>');
      return mark('0 0 86 60','<path d="M2 9Q43 32 84 9" stroke="#745433" stroke-width="2"/>'+
        L.pennants[j].map((c,k)=>'<path d="M-11 0H11L0 30Z" fill="'+c+'" stroke="#795332" stroke-width="1" transform="translate('+(17+26*k)+' '+(k===1?20:16)+') rotate('+(18-k*18)+')"/>').join(''));
    }
    function lakeCraft(key){
      const [n,method,look]=key.split('-'),i=+n,s=state(),job=L.jobs[i],change=method==='change';
      if(!job||!(change?s.lake.work[i]:L.ready(s,i,method)))return;
      if(s.place!=='lake'){here(()=>lakeCraft(key));return}
      const selected=look===undefined?(s.lake.work[i]?.choice||0):+look;
      if(!names[i][selected])return;
      const choices=names[i].map((label,j)=>thumb('lakeCraft',i+'-'+method+'-'+j,sample(i,j),label,'',selected===j)).join('');
      const act=change?'换成这一款':take[i];
      const info=change?'以后还可以再换。不花钱，也不用带材料。':method==='bring'?'这次带上 '+quantity(s,i,false)+'，保管区和晚饭留菜不动。':
        methodLabel[L.methods.indexOf(method)]+'。不花钱，不用带材料。';
      show('lakeCraft',tasks[i],p(['挑一罐木蜡油，给新木板刷一层。','薇拉到门口了。第一盘，想端什么给她？','灯罩有三种颜色。挑一盏，天黑时就能看见它。','挑三块喜欢的布，把爪印缝在末尾。'][i])+
        '<div class="lake-choose lake-clue lake-sample part-'+i+'">'+choices+'</div>'+caption(info)+
        controls(btn('lakeFinish',act,'primary',i+'-'+method+'-'+selected),change?btn('lakeDecor','回到布置','sub'):back()),'wide-page lake-page');
    }
    function lakeFinish(key){
      const [n,method,j]=key.split('-'),i=+n,s=state(),change=method==='change';
      if(!(change?L.change(s,i,+j):L.finish(s,i,method,+j)))return;
      S.stop();sync();Nature.play(['chop','harvest','bell','seed'][i]);
      if(change){close();flash(objects[i]+'换好了。');return}
      show('lakeDone',completed[i],cover(s,objects[i]+' · '+current(s,i),name(s,i)+'把回信夹在了票夹里。',i===1?L.dish(s):L.jobs[i].tool)+
        p(['扶手接好了。旁边那块旧木头比新漆还亮。','桌子摆稳了。薇拉唇边粘着一小粒面包屑。','灯挂好了。太阳下山后，光会落在湖面上。',html(s.dog)+'抖了抖爪子。最后一面小旗扬起来了。'][i])+
        controls(btn('lakeLetter','拆开回信','primary',i),btn('lake',i===3?'去约晚会':'接着读纸条'),btn('close','看看湖边','sub')),'wide-page lake-page');
    }
    function lakeDecor(){
      const s=state(),a=s.lake;
      const goods=a.work.map((w,i)=>thumb('lakeCraft',i+'-change',sample(i,w.choice),objects[i],current(s,i))).join('');
      show('lakeDecor','湖边布置',(goods?p('选一样想换的。换好以后，回湖边看看。')+'<div class="lake-links lake-looks">'+goods+'</div>':
        p('打开船屋，读一读桌上的纸条。每帮一个人办完一件事，岸边就会多一样东西。'))+
        controls(back(),btn('travel','去星镜湖','soft','lake')),'wide-page lake-page');
    }
    function lakeMail(){
      const s=state(),a=s.lake;
      const letters=L.jobs.map((job,i)=>{
        const opened=a.read.includes(i);
        return btn('lakeLetter',item(opened?job.tool:'mail')+'<span>'+name(s,i)+'<small>'+(a.work[i]?opened?completed[i]:'新回信':'还没寄出')+'</small></span>',
          'lake-pick'+(a.work[i]&&!opened?' chosen':''),i,!a.work[i]);
      }).join('');
      const slips=a.nights.map((day,i)=>btn('lakeLetter','<b>'+seasons[i]+'</b><small>'+(day?a.read.includes(i)?'第 '+day+' 天':'新票根':'未登船')+'</small>',
        'lake-slip slip-'+i,4+i,!day)).join('');
      const all=a.nights.every(Boolean);
      show('lakeMail','船屋票夹','<div class="lake-links">'+letters+'</div><h3>四季的末班船</h3>'+
        '<div class="lake-tickets">'+slips+'</div>'+
        (all?controls(btn('lakeRoad','把四张票翻过来','primary')):p('每一季的第一场星光晚会，都会有人送你一张船票。'))+
        controls(back()),'wide-page lake-page');
    }
    function lakeLetter(key){
      const i=+key,s=state();
      if(!Number.isInteger(i)||i<0||i>7||!L.date(s,i))return;
      if(L.read(s,i))sync();
      const [title,from,pic,words]=i<4?[completed[i],L.jobs[i].who,L.jobs[i].tool,'']:tickets[i-4];
      const task=L.jobs[i],method=s.lake.work[i]?.method;
      const line=words||(method==='friend'?'我还记得第一次和你打招呼的那天。':task.method[L.methods.indexOf(method)])+task.reply;
      const day=L.date(s,i),stamp=i>=4&&F.season(day)!==i-4?'第 '+day+' 天':when(day);
      show('lakeLetter',title,cover(s,i<4?'来自'+F.friend(s,from):seasons[i-4]+'天的船票',stamp,pic)+
        letter(s,line,F.friend(s,from))+
        controls(btn('lake',i<4&&next()===i+1?i===3?'去约晚会':'读下一张纸条':'回到船屋','primary'),btn('lakeMail','其他回信')),'wide-page lake-page');
    }
    function lakeRoad(){
      const s=state();if(!s.lake.nights.every(Boolean))return;
      const route='<div class="lake-route">'+mark('0 0 440 110',
        '<path d="M38 48Q87 10 110 38C150 94 157 95 220 56S304 9 330 63Q351 109 404 47" stroke="#fbd278" stroke-width="3" stroke-dasharray="4 6"/>'+
        '<path d="M110 0v110M220 0v110M330 0v110" stroke="#ddd5a2" stroke-dasharray="3 7"/>'+
        '<path d="M141 13v16M133 21h16M291 75v20M281 85h20M403 14v9M398 18h10" stroke="#f5db99" stroke-width="2"/>')+
        ['lantern','wood','apple','house'].map(k=>item(k)).join('')+'</div>';
      show('lakeRoad','末班船到家了',route+
        p('夏天那盏灯，秋天的木栏，冬天下过雪的苹果树。春天这张票上，画的是你家的门廊。')+
        letter(s,'还记得杯底那个名字吗？是你呀，'+html(s.name)+'。下回晚饭后，我们来接你。别忘了带上'+html(s.dog)+'。','同船的四个人')+
        controls(btn('lakeMail','把票收好'),btn('travel','回家看看','primary','yard')),'wide-page lake-page');
    }
    function lakeParty(){
      const s=state();if(s.place!=='lake'||L.stage(s)<5||L.party(s)||L.blocker(s))return;
      close();S.go(795,687,()=>{
        if(!L.gather(s)){lake();return}
        S.stop();S.fit();S.call();sync();view();Nature.play('bell');
        flash('点点灯火漂到了湖心。'+s.dog+'守在你身边。',3500);
      });
    }
    return {lake,lakeDoor,lakeHint,lakeTrail,lakeTrace,lakeCraft,lakeFinish,lakeDecor,lakeMail,lakeLetter,lakeRoad,lakeParty,
      lakeVisit(){here(lake)},
      lakeEnd(){if(L.end(state())){close();sync();flash('长桌收拾好了。湖边的灯还亮着。')}}
    };
  }
  window.LakeBook={create};
})();

;
// 风车牧场的圈舍、成长手册与城堡图纸。看材料、预览和搬动都不扣库存。
(() => {
  'use strict';
  const R=window.Ranch,F=window.Farm,S=window.Scene;
  const levels=['常住小屋','小窝','暖棚','大院','花篱庭院','宽草场'];
  const sounds={hen:'cluck',pig:'snuffle',sheep:'pet',cow:'bell',duck:'plop',alpaca:'pet'};
  const home={
    hen:['薇拉的面包铺','薇拉在后院铺了一层碎麦秆。面包出炉时，这里总能分到最香的面包屑。'],
    pig:['奥托的松林小屋','奥托给屋檐下装了个蹭痒的木桩，出门十步就是一片长菌子的松林。'],
    sheep:['山坡花园的邻居家','篱笆另一头是缓缓起伏的草坡。主人答应了，剪下来的第一把羊毛要织成小围巾。'],
    cow:['老乔的溪畔草场','老乔在溪边拴了只叮当响的铜铃。每天傍晚，摇三下铃就知道该回家了。'],
    duck:['星镜湖的船屋','老乔修了条矮矮的木坡。走到尽头，往前一跳，就能游进一湖星光。'],
    alpaca:['山脚下的织布坊','院子里晒着柔软的毛线，窗下有一小片苜蓿。织布的人说，等天冷了，要给它织条小围巾。']
  };
  const greetings={
    hen:['掌心里那团小绒球忽然动了动，探出一只尖尖的小嘴。','啄一粒谷子，抬头看你一眼。走到哪儿，脚边都跟着一串小爪印。'],
    pig:['小鼻子一拱，额头上多了一顶干草帽。','鼻尖沾了点泥，像是偷偷去林子里找过什么。'],
    sheep:['才走了两步，四条细腿就打了个结。再走两步，已经能追上风了。','把手埋进毛里，指尖暖洋洋的。还有一颗蒲公英的种子。'],
    cow:['它伸出舌头，轻轻卷走了你衣角上的草叶。','低下头的时候，脖子上的铃铛跟着响了一声。'],
    duck:['它先把一只脚伸进水盆，扑通一声，整团绒毛都坐进去了。','低头扎进水里，只剩一截白尾巴在外面晃。过了一会儿，水面冒出一串小泡泡。'],
    alpaca:['一截小脖子从篱笆后探出来。和你对上眼，它又慢慢缩回去了。','它凑过来闻你的袖口，额头那撮卷毛软软地扫过手背。']
  };
  const slotNames=['一号地','二号地','三号地','四号地','五号地','六号地'];
  const seasons=['','-autumn','-winter','-spring'];
  const youngest={hen:'chick',cow:'calf',sheep:'lamb',duck:'duckling',alpaca:'cria'};
  const heroPic=(a,grown)=>!grown&&youngest[a.kind]||a.kind;
  const icon=k=>k==='coins'?'coin':k;
  const label=k=>k==='grain'?'混合饲料':R.labels[k]||F.data[k]?.name||'金币';
  const goods=items=>Object.entries(items).filter(([,n])=>n>0);
  const amount=items=>goods(items).map(([k,n])=>label(k)+' × '+n).join('，');
  const total=s=>R.ids.reduce((n,k)=>n+R.family(s,k).length,0);
  const built=s=>R.castle(s).filter(Boolean).length;
  const babies=Object.fromEntries(R.ids.map(k=>[k,R.animals[k].baby]));
  const productName=k=>k==='alpaca'?'羊驼绒':k==='pig'?'菌子':label(R.animals[k].product);
  const yieldText=k=>productName(k)+' × 1';
  const source=k=>k==='duck'?'鸭蛋和鸡蛋分开入库。':k==='alpaca'?'剪下的羊驼绒和羊毛放在一起。':
    k==='pig'?'有时它还会找到一颗黑松露。':'';
  const shared=k=>k==='hen'||k==='pig';
  const resident=a=>a.id<0;
  const {grown,until:waiting}=R;
  const unclaimed=(s,k)=>k==='hen'?R.eggCount(s):k==='pig'?R.pigCount(s):R.count(s,k);
  const floorName=(s,k)=>R.level(s,k)?R.level(s,k)+' 级'+levels[R.level(s,k)]:levels[0];
  const sites={wood:['lumberyard','采木场'],stone:['quarry','采石场'],brick:['kiln','砖窑'],beam:['sawmill','木工坊']};
  const caption=(s,a)=>{
    const adult=grown(s,a),days=waiting(s,a);
    if(resident(a))return '常住 · '+(!adult?'还差 '+days+' 天长大':a.kind==='hen'?'鸡蛋一起捡':'和猪群一起找菌子');
    if(!adult)return '还差 '+days+' 天长大';
    const n=R.available(s,a);
    return n?productName(a.kind)+' × '+n:'再过 '+days+' 天可收';
  };
  function create(ui,state){
    const {$,btn,html,item,controls,show,close,flash,sync,travel,view}=ui;
    const at=act=>{if(state().place==='ranch')act();else travel('ranch',act)};
    function page(id,title,body){
      if(state().place==='ranch'&&window.Countryside?.street){
        Countryside.toggle();sync();
      }
      show(id,title,'<div style="--ranch:url(assets/ranch'+seasons[F.season(state().day)]+'.webp)">'+body+'</div>','wide-page ranch-page');
    }
    const small=x=>'<small>'+x+'</small>';
    const p=x=>'<p>'+x+'</p>';
    const field=(title,value,empty)=>'<label class="ranch-field">'+title+'<input id="ranchName" autocomplete="off" maxlength="10" placeholder="'+html(empty)+'" value="'+html(value)+'"></label>';
    const input=()=>$('#ranchName')?.value.trim()||'';
    const back=()=>btn('ranch','风车牧场','sub');
    const house=k=>k+'House';
    const tally=(n,cap,cls='')=>'<div class="ranch-dots '+cls+'">'+Array.from({length:cap},(_,i)=>'<i'+(i<n?' class="on"':'')+'></i>').join('')+'</div>';
    const pill=(k,n)=>'<span>'+item(icon(k))+'<b>'+label(k)+'</b> '+n+'</span>';
    const stock=items=>'<div class="ranch-stock">'+goods(items).map(([k,n])=>pill(k,n)).join('')+'</div>';
    const hint=x=>'<small class="ranch-hint">'+x+'</small>';
    const pick=(act,key,pic,name,sub,cls='',off=false)=>btn(act,(pic?item(pic):'')+'<span>'+name+small(sub)+'</span>','ranch-pick '+cls,key,off);
    const grid=(body,cls='')=>'<div class="ranch-grid '+cls+'">'+body+'</div>';
    const cover=(pic,name,desc,tail='')=>'<div class="ranch-cover">'+item(pic)+'<div><b>'+name+'</b>'+small(desc)+tail+'</div></div>';
    const ranchLink=()=>btn('ranchStock',item('wood')+'材料和来处','soft');
    const castleLink=()=>btn('castle',item('hall')+'我的城堡','soft');
    const workshopLink=()=>btn('workshop',item('windmill')+'磨坊与工坊','soft');
    const resources=s=>'<div class="ranch-stock">'+['coins','wood',...R.resources].map(k=>pill(k,R.amount(s,k))).join('')+'</div>';
    const toPen=k=>btn('pen','回'+R.animals[k].house,'sub',k);
    const period=n=>n===1?'每天':'每 '+n+' 天';
    const shop=()=>btn('materialShop','高价买建材','soft');
    const works=()=>btn('works',item('axe')+'山麓工场');
    const pickUp=(s,k)=>{
      const n=unclaimed(s,k),hen=k==='hen';
      return btn(hen?'collect':'dig',item(hen?'egg':'mushroom')+(hen?'捡鸡蛋 · '+n+' 枚':'找菌子 · '+n+' 份'),'primary','',!n);
    };
    function familyCare(s,k,compact=false){
      if(!shared(k)||!R.penOpen(s,k))return '';
      const hen=k==='hen',houseName=R.animals[k].house,who=hen?'鸡群':'猪群';
      const food=s.granary[k+'Meal'],active=hen||R.hasPig(s);
      const text=!active?'还没有小猪，先接一只回家。':(food?'今天吃过'+label(food)+'了':'今天还没加餐')+
        ' · 食槽已备 '+s.granary[k].length+' / '+F.troughSize+' 顿';
      const adj=btn('feedBarn',who+'加餐','soft',k,!active);
      const action=compact?btn('pen','进'+houseName,'soft',k):
        btn('improve','修缮'+houseName,'soft',hen?'coop':'sty');
      return '<div class="family-care" data-family="'+k+'"><div class="family-food">'+item(house(k))+
        '<span><b>'+(compact?houseName+' · '+R.family(s,k).length+' 只':who+'的食槽')+'</b>'+small(text)+'</span></div>'+
        '<div class="family-actions">'+pickUp(s,k)+adj+btn('trough','预备口粮','soft',k,!active)+action+'</div></div>';
    }
    const supplies={
      ...Object.fromEntries(Object.entries(sites).map(([k,[site,name]])=>[k,['worksSite','去'+name,site]])),
      coins:['toMarket','去卖收成','sell'],daisies:['travel','去摘花','meadow'],wool:['pen','去羊圈','sheep'],
      egg:['pen','去鸡舍','hen'],duckEgg:['pen','去鸭舍','duck'],milk:['pen','去牛棚','cow']
    };
    const done=(sound,act,msg='')=>{
      S.stop();sync();Nature.play(sound);act();if(msg)flash(msg,2600);
    };
    const failure=()=>flash('再看看材料和今天的收成，进度没有变化。');
    const noSpace=()=>flash('仓库空位不够，收成还在原处。');
    function cost(s,items){
      const list=goods(items).map(([k,n])=>{
        const have=R.amount(s,k);
        const body=item(icon(k))+'<b>'+label(k)+'</b><span>'+have+' / '+n+'</span>';
        if(have>=n)return '<div class="ranch-price">'+body+small('够了')+'</div>';
        const [act,text,arg]=supplies[k]||['travel','回家种菜','yard'];
        return btn(act,body+small('缺 '+(n-have)+' · '+text+' ›'),'ranch-price short',arg);
      });
      return list.length?'<div class="ranch-cost">'+list.join('')+'</div>'+hint('可用 / 本次需要。周转区的材料能直接用，保管区和留菜不动。'):p('奥托送来了一车旧木板。头一回加盖鸡舍，木料和工钱都省了。');
    }
    function ranch(){
      if(state().place!=='ranch')return at(ranch);
      const s=state(),n=total(s),first=!R.level(s,'hen'),capacity=R.ids.reduce((a,k)=>a+R.room(s,k),0);
      const goods=R.ids.reduce((a,k)=>a+unclaimed(s,k),0);
      const text=first?'先去鸡舍看看吧。加盖第一间新窝和接第一只小鸡都免费。':
        !n?'小窝铺好了干草。挑一只喜欢的小家伙，带它来认认门。':
        '住着 '+n+' 只 · 还有 '+(capacity-n)+' 个空位'+(goods?' · 有 '+goods+' 份收成':'');
      const pens=R.ids.map(k=>{
        const a=R.animals[k],open=R.penOpen(s,k),count=R.family(s,k).length,r=unclaimed(s,k);
        const status=open?floorName(s,k)+' · '+count+' / '+R.room(s,k)+' 只':'查看用料';
        const countText=k==='hen'||k==='duck'?productName(k)+' '+r+' 枚':'可收 '+r+' 份';
        return pick('pen',k,open?house(k):k,a.house,status+(r?' · '+countText:''),r?'ready':'');
      }).join('');
      const guide=controls(btn('ranchRound','巡牧 · '+n+' 只'+(goods?' · 可收 '+goods+' 份':''),'primary'),works());
      page('ranch','风车牧场',cover('windmill',n?'风车下的小家伙们':'给它们一个家',text)+guide+grid(pens,'ranch-pens')+
        pick('castle','','hall',html(s.ranch.name),'我的城堡 · 已建 '+built(s)+' / 6 座'+(R.complete(s)?' · 可以开宴会':''),'ranch-estate')+
        controls(ranchLink(),shop(),workshopLink(),btn('terrace','开垦梯田'),btn('close','看看牧场','sub')));
    }
    function ranchRound(){
      if(state().place!=='ranch')return at(ranchRound);
      const s=state(),gifts=R.castle(s).filter(k=>k&&R.ready(s,k)).length;
      const ready=R.ids.reduce((a,k)=>a+unclaimed(s,k),0);
      const young=s.ranch.animals.filter(a=>!grown(s,a)&&a.fed!==s.day).length;
      const cards=R.ids.map(k=>{
        const family=R.family(s,k);if(!family.length)return '';
        const list=family.map(a=>{
          const adult=grown(s,a),snack=R.animals[k].food,have=R.amount(s,snack);
          const canGrain=R.acceptsGrain(k)&&s.granary.stock,n=R.available(s,a);
          const action=resident(a)||adult&&shared(k)?'<span class="round-tag">'+(resident(a)?'常住':'一起收')+'</span>':
            adult?btn('roundCare',n?'收下 '+n+' 份':'再等等','soft',a.id,!n):
            a.fed===s.day?btn('roundCare','吃饱了','soft',a.id,true):have?btn('roundCare','喂 1 份'+label(snack),'soft',a.id):
            canGrain?btn('roundGrain','喂 1 份饲料','soft',a.id):btn('travel','去种'+label(snack),'soft','yard');
          return '<div class="ranch-round">'+pick('herd',a.id,heroPic(a,adult),html(a.name),caption(s,a))+action+'</div>';
        }).join('');
        return '<section class="round-block" data-ranch-group="'+k+'">'+btn('pen',R.animals[k].house+' · '+family.length+' 只','sub',k)+list+'</section>';
      }).join('');
      const skips=total(s)>8?'<div class="round-skips">'+R.ids.filter(k=>R.family(s,k).length)
        .map(k=>btn('roundJump',R.animals[k].name,'sub',k)).join('')+'</div>':'';
      page('ranchRound','巡牧',p('有 '+ready+' 份收成，'+young+' 只幼崽还可以加餐。')+
        familyCare(s,'hen',true)+familyCare(s,'pig',true)+hint('点名字看成长。小鸡、小鸭和小猪仔也能吃混合饲料。')+
        (gifts?controls(btn('castleCollect','城堡还有 '+gifts+' 份礼物','primary')):'')+skips+cards+controls(back(),btn('close','去走走','sub')));
    }
    function roundJump(k){
      if(!R.ids.includes(k))return;
      $('#panel [data-ranch-group="'+k+'"]')?.scrollIntoView({block:'start'});
    }
    function roundCare(id,food){
      const s=state(),b=R.find(s,+id);if(!b)return;
      const adult=grown(s,b);if(resident(b)||adult&&shared(b.kind))return pen(b.kind);
      const result=adult?R.collect(s,b.id):R.feed(s,b.id,food);
      if(!result)return adult&&R.available(s,b)?noSpace():failure();
      const msg=adult?amount(result)+'已入库。':b.name+(R.grown(s,b)?'长大了！':'吃饱了。');
      done(adult?'harvest':sounds[b.kind],ranchRound,msg);
    }
    function pen(k){
      if(!R.ids.includes(k))return;
      if(state().place!=='ranch')return at(()=>pen(k));
      const s=state(),a=R.animals[k],level=R.level(s,k),cap=R.room(s,k),family=R.family(s,k),price=R.adoptPrice(s,k);
      if(!R.penOpen(s,k))return ranchUpgrade(k);
      const ready=unclaimed(s,k),vacant=level&&cap>family.length,permanent=R.residents(s,k).length;
      const list=family.map(b=>{
        const adult=grown(s,b);
        return pick('herd',b.id,heroPic(b,adult),html(b.name),caption(s,b),resident(b)?'resident':R.available(s,b)?'ready':'');
      }).join('');
      const desc=(permanent?'常住 '+permanent+' 只。'+(level?'另有 '+R.capacity(s,k)+' 个领养位。':'加盖新窝就能领养。'):'')+
        babies[k]+'长大要 '+a.days+' 天，喜欢吃'+label(a.food)+'。';
      const summary=cover(house(k),floorName(s,k)+' · '+family.length+' / '+cap+' 只',desc,tally(family.length,cap));
      const add=vacant?btn('ranchAdopt','接'+babies[k]+(price?' · '+price+' 金币':' · 免费'),'primary',k):'';
      const expand=!level&&k==='hen'?'免费加盖 · 再住 2 只':'扩到 '+(cap+2)+' 只';
      page('pen',a.house,summary+familyCare(s,k)+controls(add,R.upgradeCost(s,k)?btn('ranchUpgrade',expand,vacant?'soft':'primary',k):'',
        ready&&!shared(k)?btn('ranchCollectAll','收下 '+ready+' 份','primary',k):'')+
        (list?grid(list):p('干草晒得松松软软，等第一只'+babies[k]+'来睡。'))+
        hint('领养的幼崽长大后，'+period(a.period)+'产出'+yieldText(k)+'，最多存三轮。'+source(k))+
        controls(back(),btn('warehouse','仓库'),castleLink(),btn('close','去看看它们','sub')));
    }
    function ranchUpgrade(k){
      if(!R.ids.includes(k))return;
      const s=state(),a=R.animals[k],level=R.level(s,k),items=R.upgradeCost(s,k);
      if(!items)return pen(k);
      const ok=R.afford(s,items),cap=R.room(s,k)+2,open=R.penOpen(s,k);
      const phrase=level?'保留现在的小伙伴，再给两只'+babies[k]+'腾出地方。':
        (R.adoptPrice(s,k)?'接一只'+babies[k]+'要 '+R.adoptPrice(s,k)+' 金币。':'第一只小鸡免费。')+'长大后，'+period(a.period)+'能收'+yieldText(k)+'。';
      page('ranchUpgrade',open?'给'+a.house+'扩建':'搭一座'+a.house,
        cover(house(k),levels[level+1]+' · 能住 '+cap+' 只',phrase,tally(level+1,a.costs.length,'levels'))+
        cost(s,items)+controls(btn('ranchBuild',open?'动手扩建':'动手搭窝','primary',k,!ok),!ok?ranchLink():'')+
        controls(open?toPen(k):back(),works(),shop()));
    }
    function ranchBuild(k){
      if(!R.ids.includes(k)||!R.upgrade(state(),k))return failure();
      done('chop',()=>pen(k),R.animals[k].house+'盖好了，能住 '+R.room(state(),k)+' 只。');
    }
    function ranchAdopt(k){
      if(!R.ids.includes(k))return;
      const s=state(),a=R.animals[k],price=R.adoptPrice(s,k),ok=s.coins>=price;
      if(!R.level(s,k)||R.family(s,k).length>=R.room(s,k))return pen(k);
      page('ranchAdopt','接一只'+babies[k],cover(youngest[k]||k,a.house+'的新伙伴',greetings[k][0])+
        field('给它取个名字','', '留空也有小名')+
        hint('过 '+a.days+' 个清晨就能长大。'+(price?'你有 '+s.coins+' 金币。':'邻居把它送给了你。'))+
        controls(btn('ranchBring',price?'花 '+price+' 金币带回家':'免费带回家','primary',k,!ok),ok?'':btn('toMarket','去卖收成','soft','sell'),toPen(k)));
    }
    function ranchBring(k){
      if(!R.ids.includes(k))return;
      const b=R.adopt(state(),k,input());
      if(!b)return failure();
      done(sounds[k],()=>herd(b.id),b.name+'住进了'+R.animals[k].house+'。');
    }
    function herd(id){
      if(state().place!=='ranch')return at(()=>herd(id));
      const s=state(),b=R.find(s,+id);if(!b)return ranch();
      const k=b.kind,a=R.animals[k],adult=grown(s,b),d=waiting(s,b),fed=b.fed===s.day,food=R.amount(s,a.food);
      const fixed=resident(b),n=R.available(s,b);
      const desc=adult?(fixed?(k==='hen'?'每天和鸡群一起下蛋。':'和伙伴一起在松土里找菌子。'):
        n?'攒了 '+n+' 份'+productName(k)+'，现在可以收取。':'再过 '+d+' 天可以收取'+productName(k)+'。'):'再过 '+d+' 个清晨长大。';
      const about=(fixed?'常住伙伴':'第 '+b.born+' 天到家')+' · '+(adult?a.name:babies[k]);
      const first=b.first?'第一次收获 · 第 '+b.first+' 天':b.last?'上一次收获 · 第 '+b.last+' 天':
        fixed?'第一次收获 · 常住伙伴一起收取，不单记日子。':'第一次收获 · 等你亲手来收';
      const profile=cover(heroPic(b,adult),about,desc,!adult&&!fixed?tally(Math.max(0,a.days-d),a.days):'')+
        '<div class="ranch-memory">'+item('journal')+first+'</div>';
      const grain=R.acceptsGrain(k);
      const next=fixed?hint('它会一直住在这里，可以给它改个小名。')+familyCare(s,k):
        adult?(n&&k!=='pig'?stock({[a.product]:n}):'')+hint('长大后'+period(a.period)+'收一份，最多攒三轮。'+source(k))+
        controls(shared(k)?pickUp(s,k):n?btn('ranchCollect','收下 '+n+' 份','primary',id):'',btn('ranchOffer','看看谁想接它','soft',id)):
        p((grain?label(a.food)+'和混合饲料任选一种。':'')+'每天加餐一次，能早一天长大。不喂也会好好长大。')+
        controls(btn('ranchFeed',fed?'今天吃过了':'喂一份'+label(a.food)+' · 有 '+food+' 份','primary',id,fed||!food),
          grain&&!fed?btn('ranchGrain','喂一份饲料 · 有 '+s.granary.stock+' 份','soft',id,!s.granary.stock):'')+
        (!fed&&(!food||grain&&!s.granary.stock)?controls(!food?btn('travel','回小院种菜','sub','yard'):'',
          grain&&!s.granary.stock?btn('mill','去磨坊做饲料','sub'):''):'');
      page('herd',b.name,profile+p(greetings[k][adult?1:0])+next+
        controls(toPen(k),btn('ranchRename','改个小名','sub',id),btn('close','去看它','sub')));
    }
    function ranchRename(id){
      const b=R.find(state(),+id);if(!b)return;
      page('ranchRename','换个小名',field('叫它什么好？',b.name,'小名')+
        controls(btn('ranchNamed','就叫这个','primary',b.id),btn('herd','再想想','sub',b.id)));
    }
    function ranchNamed(id){
      if(!input()){flash('先写下一个名字吧。');return}
      if(R.rename(state(),+id,input()))done('pet',()=>herd(id));
      else flash('换个小名试试。');
    }
    function ranchFeed(id,food){
      const s=state(),b=R.find(s,+id);if(!b||resident(b)||!R.feed(s,b.id,food))return failure();
      done(sounds[b.kind],()=>herd(b.id),b.name+(R.grown(s,b)?'长大了！':'吃饱了，能早一天长大。'));
    }
    function ranchCollect(id){
      const b=R.find(state(),+id);if(!b)return;
      if(resident(b)||shared(b.kind))return pen(b.kind);
      const reward=R.collect(state(),+id);if(!reward)return R.available(state(),b)?noSpace():failure();
      done('harvest',()=>herd(id),amount(reward)+'已入库。');
    }
    function ranchCollectAll(k){
      if(shared(k))return pen(k);
      const s=state(),reward=R.collectAll(s,k);if(!reward)return R.count(s,k)?noSpace():failure();
      done('harvest',()=>pen(k),amount(reward)+'已入库。'+(R.count(s,k)?'其余的等有空位再收。':''));
    }
    function ranchOffer(id){
      const s=state(),b=R.find(s,+id);if(!b||resident(b)||!R.grown(s,b))return;
      const [place,desc]=home[b.kind],a=R.animals[b.kind],name=html(b.name);
      page('ranchOffer','给它找个新家',cover(b.kind,place,desc)+p('邻居愿意用这些东西，换你把'+name+'托付给他们。')+
        stock(a.gift)+p('<strong>确认后，'+name+'会永久离开牧场，空出一个位置。</strong>')+
        (R.available(s,b)?controls(shared(b.kind)?pickUp(s,b.kind):btn('ranchCollect','先收下攒好的'+productName(b.kind),'soft',b.id)):'')+
        controls(btn('herd','留下来陪我','primary',b.id),btn('ranchRelease','确认送去新家','soft',b.id)));
    }
    function ranchRelease(id){
      const s=state(),b=R.find(s,+id);if(!b||resident(b))return;
      const reward=R.release(s,b.id);if(!reward)return failure();
      done('welcome',()=>page('ranchSent','在新家安顿好了',
        cover(b.kind,html(b.name)+'搬到了'+home[b.kind][0],'邻居捎来了回礼。')+
        stock(reward)+controls(toPen(b.kind),ranchLink(),castleLink())));
    }
    function ranchStock(){
      const s=state();
      const list=Object.entries(sites).map(([k,[site,name]])=>pick('worksSite',site,k,
        label(k)+' · '+R.amount(s,k)+' 份','到'+name+'看看')).join('');
      page('ranchStock','材料和来处',resources(s)+p('四处工地都能备料。要是赶着开工，也可以花高价买现成的。')+
        grid(list,'ranch-origins')+controls(works(),shop())+
        p('羊圈和羊驼舍都能剪毛，屋后草甸剪下的羊毛也能一起用。')+
        controls(btn('pen','去羊圈','soft','sheep'),btn('pen','去羊驼舍','soft','alpaca'),btn('toMarket','卖收成','soft','sell'))+
        controls(back(),castleLink(),btn('terrace','开垦梯田')));
    }
    // 同一张图既能点亮已建成的房子，也能在建造和搬家时预览位置。
    function blueprint(s,id=''){
      const slots=R.castle(s),from=slots.indexOf(id),moving=from>=0&&!!id;
      const areas=slots.map((old,i)=>{
        const key=old||i;
        const blocked=id&&(moving?i===from:!!old);
        const label=old?R.plans[old].name:id?'放在这里':'空地';
        const title=old&&moving&&i!==from?'调换 · '+label:label;
        const sub=slotNames[i]+(old&&R.ready(s,old)?' · 有礼物':'');
        const tag=old?item(old):'<i aria-hidden="true">＋</i>';
        return btn(id?'castleSet':old?'castlePlan':'castleEmpty',tag+'<b>'+title+'</b>'+small(sub),
          'castle-slot'+(old?' built':'')+(old&&R.ready(s,old)?' fresh':''),id?id+'-'+i:key,!!blocked);
      }).join('');
      return '<div class="castle-board">'+areas+'</div>';
    }
    function castle(){
      if(state().place!=='ranch')return at(castle);
      const s=state(),n=built(s),slots=R.castle(s),a=s.ranch;
      const unbuilt=R.buildings.filter(k=>!slots.includes(k));
      const plans=unbuilt.map(k=>pick('castlePlan',k,k,R.plans[k].name,R.afford(s,R.plans[k].cost)?'可动工':'看看材料')).join('');
      const gifts=slots.filter(k=>k&&R.ready(s,k)).length;
      const intro='<div class="castle-title">'+item('pennant')+'<div><b>'+html(a.name)+'</b>'+small('盖好 '+n+' / 6 座'+(gifts?' · 有 '+gifts+' 份礼物':''))+'</div>'+btn('castleName','改名字','soft')+'</div>';
      const party=R.party(s);
      const ready=R.complete(s)?controls(btn('castleFlag','换面旗帜'),btn('castleParty',party?'送朋友们回家':'开一场宴会','primary',party?'end':'start')):'';
      page('castle','我的城堡',intro+blueprint(s)+controls(btn('charter','星穗开拓册'),btn('warehouse','仓库'),btn('haul','运货'))+
        (gifts?controls(btn('castleCollect','收下 '+gifts+' 份礼物','primary')):'')+
        ready+(plans?'<h3>挑一张图纸</h3>'+grid(plans,'ranch-plans'):'')+
        hint('一到六号地在山坡上从左往右排开。点房子可以挪位置。'+(!R.complete(s)?'六座都盖好后，可以换旗帜、请朋友来做客。':'离开牧场时，大家会各自回家。'))+
        controls(back(),ranchLink(),workshopLink(),btn('close','去看看','sub')));
    }
    function castleEmpty(index){
      const s=state(),slots=R.castle(s),at=+index;
      if(slots[at]!==''||!slotNames[at])return;
      const plans=R.buildings.filter(k=>!slots.includes(k)).map(k=>pick('castlePlan',k+'-'+at,k,R.plans[k].name,R.afford(s,R.plans[k].cost)?'可动工':'看看材料')).join('');
      page('castleEmpty',slotNames[at]+'的空地',grid(plans)+controls(castleLink()));
    }
    function castlePlan(key){
      if(state().place!=='ranch')return at(()=>castlePlan(key));
      const [k,where]=key.split('-');if(!R.buildings.includes(k))return;
      const s=state(),plan=R.plans[k],slots=R.castle(s),i=slots.indexOf(k),ok=R.afford(s,plan.cost),fixed=slots[+where]==='';
      const action=i<0?cost(s,plan.cost)+controls(btn(fixed?'castleSet':'castleChoose',fixed?'在'+slotNames[+where]+'动工':'选个位置','primary',fixed?key:k,!ok),!ok?ranchLink():''):
        controls(btn('castleGather',R.ready(s,k)?'收下礼物':'今天收过了','primary',k,!R.ready(s,k)),btn('castleChoose','换个位置','soft',k),
          btn('improve','修缮 · '+Tiers.numeral[Tiers.level(s,k)]+' 级','soft',k));
      page('castlePlan',plan.name,cover(k,i<0?'还在图纸上':slotNames[i]+' · 已建好',plan.about)+
        p('建好后每天能收到'+amount(plan.reward)+'。')+action+
        controls(castleLink(),k==='windmill'?btn('mill','去磨坊做饲料'):k==='hall'?workshopLink():'',back()));
    }
    function castleChoose(k){
      if(!R.buildings.includes(k))return;
      const s=state(),moved=R.castle(s).includes(k);
      const word=moved?'点一块空地搬过去。选有房子的地方，两栋房子会互换位置。':'点一块空地开始建造。用掉'+amount(R.plans[k].cost)+'。';
      page('castleChoose','安放'+R.plans[k].name,p(word)+blueprint(s,k)+controls(castleLink(),btn('castlePlan','看图纸','sub',k)));
    }
    function castleSet(key){
      const [k,index]=key.split('-'),s=state(),to=+index;
      if(!R.buildings.includes(k)||!slotNames[to])return;
      const from=R.castle(s).indexOf(k);
      if(!(from<0?R.build(s,k,to):R.move(s,from,to)))return failure();
      done(from<0?'chop':'seed',castle,R.plans[k].name+(from<0?'建好了！':'搬到了'+slotNames[to]+'。'));
    }
    function castleGather(k){
      const reward=R.gather(state(),k);if(!reward)return R.ready(state(),k)?noSpace():failure();
      done('harvest',()=>castlePlan(k),'收到'+amount(reward)+'。');
    }
    function castleCollect(){
      const s=state(),total={};
      for(const k of R.buildings)if(R.ready(s,k)){
        const reward=R.gather(s,k);if(reward)for(const [key,n] of goods(reward))total[key]=(total[key]||0)+n;
      }
      const waiting=R.buildings.some(k=>R.ready(s,k));
      if(!goods(total).length)return waiting?noSpace():failure();
      const text=waiting?'仓库放不下的礼物还在城堡，腾出空位再来领。':'今天的礼物收好了。明天再来，门口又会有些新东西。';
      done('harvest',()=>page('castleBasket','城堡里的礼物',stock(total)+p(text)+controls(castleLink(),ranchLink(),btn('warehouse','仓库'))));
    }
    function castleName(){
      page('castleName','城堡叫什么？',field('写在城门上',state().ranch.name,'给城堡取名')+
        controls(btn('castleNamed','挂好名牌','primary'),castleLink()));
    }
    function castleNamed(){
      if(!input()){flash('先写下一个名字吧。');return}
      if(R.name(state(),input()))done('seed',castle);
      else flash('换个名字试试。');
    }
    function castleFlag(){
      const s=state();if(!R.complete(s))return;
      const choices=Object.entries(R.flags).map(([id,name])=>btn('castleHoist',name,'soft ranch-flag '+id,id,s.ranch.flag===id)).join('');
      page('castleFlag','风吹过塔尖',p('换一面喜欢的旗帜。以后回来，还能再换。')+controls(choices)+controls(castleLink()));
    }
    function castleHoist(k){
      if(R.flag(state(),k))done('seed',castle,'城堡上空飘着一面'+R.flags[k]+'的旗子。');
    }
    function castleParty(arg){
      const s=state();
      if(arg==='end'&&R.feast(s,false)){done('seed',close,'朋友们挥挥手，各自回家了。');return}
      if(arg!=='start'||!R.complete(s))return;
      const note=R.blocker(s);
      if(!R.canFeast(s)){
        page('castleParty','下回再聚',p(html(note))+controls(castleLink(),btn('friends','看看朋友们')));return;
      }
      if(!R.feast(s,true))return failure();
      S.stop();[s.x,s.y]=Valley.ground(s,800,643);S.fit();S.call();sync();view();Nature.play('bell');
      flash('欢迎来'+s.ranch.name+'做客。'+s.dog+'已经跑去迎接大家了。',3400);
    }
    return {ranch,pen,herd,ranchRound,roundJump,roundCare,roundGrain:id=>roundCare(id,'grain'),ranchGrain:id=>ranchFeed(id,'grain'),
      ranchStock,ranchUpgrade,ranchBuild,ranchAdopt,ranchBring,ranchRename,ranchNamed,
      ranchFeed,ranchCollect,ranchCollectAll,ranchOffer,ranchRelease,castle,castleEmpty,castlePlan,castleChoose,
      castleSet,castleGather,castleCollect,castleName,castleNamed,castleFlag,castleHoist,castleParty};
  }
  window.RanchBook={create};
})();

;
// 山路上的六块地和山顶的小摊。播种、浇水和收获都用地块号与左右位置定位。
(() => {
  'use strict';
  const F=window.Farm,T=window.Terrace;
  const slotName=['左边','右边'];
  const names=['左上','上排中间','右上','左下','下排中间','右下'];
  const p=t=>'<p>'+t+'</p>';
  const note=t=>'<small class="terrace-note">'+t+'</small>';
  const grid=t=>'<div class="terrace-grid">'+t+'</div>';
  const timeLeft=n=>'现实'+F.realTime(n);
  const costText=pack=>Object.entries(pack).map(([k,n])=>Ranch.labels[k]+' × '+n).join('、');
  const stock=a=>T.ids.reduce((n,k)=>n+a[k],0);
  function create(ui,state){
    const {btn,item,controls,show,sync,travel,flash}=ui;
    const at=act=>state().place==='terrace'?act():travel('terrace',act);
    const page=(id,title,body)=>show(id,title,body,'wide-page terrace-page');
    const back=()=>btn('terrace','六块梯田','sub');
    const shop=()=>btn('terraceStore',item('hamper')+'山顶小摊');
    const tile=(act,key,pic,name,text,cls='',off=false)=>btn(act,
      item(pic)+'<span>'+name+'<small>'+text+'</small></span>','terrace-tile '+cls,key,off);
    const returning=i=>btn('field','回'+T.fields[i].name,'sub',i);
    const finish=(sound,act,msg)=>{
      window.Scene?.stop();sync();Nature.play(sound);act();if(msg)flash(msg,2300);
    };
    const summary=(pic,title,text)=>'<div class="terrace-lead">'+item(pic)+'<div><b>'+title+'</b><small>'+text+'</small></div></div>';
    function terrace(){
      const s=state(),a=s.terrace;
      if(s.place!=='terrace')return at(terrace);
      const soon=T.ripe(s),n=T.harvests(s);
      const cards=T.fields.map(({name},i)=>{
        const row=a.rows[i],open=T.opened(s,i),ready=row.filter(v=>v&&T.stage(s,v)===3).length;
        const next=i===a.open,why=!open?'尚未开垦':ready?'可收 '+ready+' 株':
          !row[0]&&!row[1]?'两处空地':!row[0]||!row[1]?'可再种一株':'正在长大';
        const pics=open?row.map(v=>v?item(v.id):'<i>＋</i>').join(''):item(T.ids[i]);
        return btn('field','<span class="terrace-pair">'+pics+'</span><b>'+name+'</b><small>'+
          (next?(T.canOpen(s,i)?'现在能开垦':'查看开垦条件'):why)+'</small>',
          'terrace-card'+(ready?' ripe':next?' next':open?'':' later'),i);
      }).join('');
      const line=!n&&!a.rows.flat().some(Boolean)?'从朝阳坡开始种向日葵。':
        (soon?soon+' 株成熟了':'种了 '+T.kinds(s)+' 种作物')+' · 采收 '+n+' 茬 · 余种 '+stock(a.seeds)+' 包';
      page('terrace','云上梯田',summary('sunflower',a.open===6?'从山脚种到了云顶':'已开垦 '+a.open+' / 6 块地',line)+
        '<div class="terrace-fields">'+cards+'</div>'+
        note('一块地能种两株。每次收获都留一包种子，晚些来收也无妨。')+
        controls(shop(),btn('terraceSeeds',item('seedBag')+'种子册'),btn('close','看看山景','sub')));
    }
    function clearing(s,i){
      const a=s.terrace,f=T.fields[i],next=i===a.open;
      const needs=[[T.harvests(s),f.harvests,'采收茬数'],[T.kinds(s),f.kinds,'收过的品种'],[s.coins,f.cost,'金币'],[F.available(s,'wood'),f.wood,'木料']];
      const lines=needs.map(([own,want,what])=>'<span class="'+(own>=want?'enough':'')+'">'+what+'<b>'+own+' / '+want+'</b></span>').join('');
      page('field','开垦'+f.name,summary(T.ids[i],names[i]+' · 两处空地','开好送一包'+T.crops[T.ids[i]].name+'种子，小摊也会开始卖。')+
        (!next?p('先修通往'+T.fields[a.open].name+'的山路，再顺着石阶往上开。'):'')+
        '<div class="terrace-needs">'+lines+'</div>'+note('只花金币和可用木料。采收记录一直算数，木料能在松影林捡到。')+
        controls(next?btn('terraceOpen','花 '+f.cost+' 金币和 '+f.wood+' 份木料开垦','primary',i,!T.canOpen(s,i)):
          btn('field','去'+T.fields[a.open].name,'primary',a.open))+
        controls(back(),btn('travel','去捡木料','sub','wood'),shop()));
    }
    function field(k){
      const i=Number(k),s=state();
      if(!Number.isInteger(i)||!T.fields[i])return;
      if(s.place!=='terrace')return at(()=>field(i));
      if(!T.opened(s,i))return clearing(s,i);
      const places=s.terrace.rows[i].map((v,j)=>{
        const key=i+':'+j;
        if(!v)return '<div class="terrace-bed"><b>'+slotName[j]+' · 空地</b>'+item('seedBag')+
          '<small>想在这儿种点什么？</small>'+btn('terraceChoose','挑种子','primary',key)+'</div>';
        const d=T.crops[v.id],left=T.left(s,v),ripe=!left,yieldCount=v.watered?3:2;
        const line=ripe?'可收 '+yieldCount+' 份，留种一包':'还差 '+timeLeft(left);
        const action=ripe?btn('terracePick','摘下来','primary',key):
          v.watered?'<span>已浇水 · 多收 1 份</span>':btn('terraceWater','浇水增产','soft',key);
        return '<div class="terrace-bed'+(ripe?' ripe':'')+'"><b>'+slotName[j]+' · '+d.name+'</b>'+item(v.id)+
          '<div class="terrace-bar"><i style="width:'+Math.floor(T.progress(s,v)*100)+'%"></i></div><small>'+line+'</small>'+action+'</div>';
      }).join('');
      page('field',T.fields[i].name,grid(places)+note('从播种那一刻起算，一个谷中日是现实 8 小时。浇一次水能多收一份，雨雪天播种自带水分。')+
        controls(back(),shop(),btn('close','去田里看看','sub')));
    }
    function terraceOpen(k){
      const i=+k;
      if(!T.unlock(state(),i))return;
      finish('chop',()=>field(i),'山路通了，收到一包'+T.crops[T.ids[i]].name+'种子。');
    }
    function terraceChoose(key){
      const [i,j]=key.split(':').map(Number),s=state();
      if(!T.opened(s,i)||T.plantAt(s,i,j)||!slotName[j])return;
      const cards=T.ids.map(id=>{
        const n=s.terrace.seeds[id],d=T.crops[id];
        return tile('terraceSow',key+':'+id,id,d.name,'现实 '+d.days*8+' 小时 · '+n+' 包',n?'':'muted',!n);
      }).join('');
      page('terraceChoose',T.fields[i].name+' · '+slotName[j],p('点有种子的作物，种在这块地上。')+grid(cards)+
        note('在松影林、草甸、溪桥和山坡花园散步，有时能捡到别处还买不到的种子。')+
        controls(returning(i),btn('terraceSeeds','看看种子册')));
    }
    function terraceSow(key){
      const [i,j,id]=key.split(':');
      if(T.sow(state(),+i,+j,id))finish('seed',()=>field(i),'种下了'+T.crops[id].name+'。');
    }
    function terraceWater(key){
      const [i,j]=key.split(':').map(Number);
      if(T.water(state(),i,j))finish('water',()=>field(i),'水渗进了泥土里。');
    }
    function terracePick(key){
      const [i,j]=key.split(':').map(Number),o=T.harvest(state(),i,j);
      if(o)finish('harvest',()=>field(i),T.crops[o.id].name+'入库 '+o.n+' 份，留种一包。');
      else ui.flash('仓库放不下，收成还在梯田。');
    }
    function shelf(seeds){
      const s=state(),a=s.terrace;
      if(s.place!=='terrace')return at(()=>shelf(seeds));
      const cards=T.ids.map((id,i)=>{
        const d=T.crops[id],n=seeds?a.seeds[id]:a.stock[id];
        const text=seeds?d.rarity+' · '+d.days+' 天 · '+n+' 包':n+' 份 · 底价 '+T.quote(s,id)+' 金币 / 份';
        return tile('terraceCrop',(seeds?'seed':'basket')+':'+id,id,d.name,text,!n?'muted':'');
      }).join('');
      const line=seeds?'上山散步时，记得看看脚下。':'卖给货郎，或换成城堡用的材料。';
      page(seeds?'terraceSeeds':'terraceStore',seeds?'山里的种子册':'山顶小摊',
        summary(seeds?'seedBag':'hamper',s.coins+' 金币 · '+(seeds?stock(a.seeds)+' 包种子':stock(a.stock)+' 份收成'),line)+
        grid(cards)+note(seeds?'每个品种第一次收获时，册子里都会多一句话。':'这里单独存放梯田收成，镇上卖整篓时不会动。收购价每天变，赶集日每份多 2 金币。')+
        controls(back(),seeds?shop():btn('terraceSeeds','去买种子'),btn('castle','我的城堡','sub')));
    }
    const terraceSeeds=()=>shelf(true),terraceStore=()=>shelf(false);
    function terraceCrop(key){
      const [tab,id]=key.split(':'),s=state(),a=s.terrace,seeds=tab==='seed';
      if(!T.ids.includes(id))return;
      const d=T.crops[id],i=T.ids.indexOf(id),n=a.stock[id],price=T.quote(s,id);
      let action;
      if(seeds){
        const buy=T.available(s,id)?btn('terraceBuy','买一包 · '+d.price+' 金币','primary',id,s.coins<d.price):
          btn('field','去看'+T.fields[i].name,'soft',i);
        action=p(T.available(s,id)?'手上有 '+s.coins+' 金币。':'开垦'+T.fields[i].name+'后能买到，散步时捡到的现在就能种。')+controls(buy);
      }else{
        action=p('今天每份底价 '+price+' 金币，手上还有 '+n+' 份。')+
          saleHint(s)+controls(btn('terraceSell','卖 1 份 · '+Haul.proceeds(s,price),'primary',id,!n||!Haul.canSell(s)),n>1?btn('terraceSell','卖完 · '+Haul.proceeds(s,n*price)+' 金币','soft',id+':all',!Haul.canSell(s)):'')+
          p('一份能换'+costText(d.trade)+'。')+controls(btn('terraceTrade','换 1 份，送去牧场','soft',id,!n));
      }
      const memory=a.first[id]?'<div class="terrace-memory">第 '+a.first[id]+' 天，第一次收获。'+d.text+'</div>':'';
      page('terraceCrop',d.name,summary(id,d.rarity+' · 生长 '+d.days+' 个谷中日（现实 '+d.days*8+' 小时）','种子 '+a.seeds[id]+' 包 · 收过 '+a.picked[id]+' 茬')+
        memory+action+controls(btn(seeds?'terraceSeeds':'terraceStore',seeds?'回种子册':'回小摊','sub'),back()));
    }
    function terraceBuy(id){
      if(T.buy(state(),id))finish('coins',()=>terraceCrop('seed:'+id),'买了一包'+T.crops[id].name+'种子。');
    }
    function terraceSell(key){
      const [id,all]=key.split(':'),s=state(),v=T.sell(s,id,all==='all'?s.terrace.stock[id]:1);
      if(v)finish('coins',()=>terraceCrop('basket:'+id),'收到 '+v+' 金币。');
    }
    function terraceTrade(id){
      if(T.trade(state(),id))finish('chop',()=>terraceCrop('basket:'+id),'送到牧场了。');
    }
    return {terrace,field,terraceOpen,terraceChoose,terraceSow,terraceWater,terracePick,
      terraceSeeds,terraceStore,terraceCrop,terraceBuy,terraceSell,terraceTrade};
  }
  window.TerraceBook={create};
})();

;
// 麦坡的手记。两列三排和地里的方向一致，每条垄可以单独播种、照料和收割。
(() => {
  'use strict';
  const W=window.Wheat,F=window.Farm;
  const sides=['左后','右后','左中','右中','左前','右前'];
  const titles=['荒地','歇土','空垄','青苗','抽穗','金黄'];
  const p=t=>'<p>'+t+'</p>';
  const wait=n=>'现实'+F.realTime(n);
  // 小图上草色随实际长势变化。空地、整地、出苗、抽穗和成熟各有独立轮廓。
  function patch(phase){
    let strokes='';
    for(let i=0;i<6;i++){
      const x=10+i*11,y=32+(i%2)*4,h=phase===1?11:17+((i*3)%5);
      strokes+='<path d="M'+(x-7)+' '+y+'l10 -4" stroke="#b38054" stroke-width="3"/>';
      if(phase<=0&&phase!==-2)continue;
      const sprout=phase===1||phase===-2;
      const veg=phase===3?'#b66f18':phase===-2?'#807141':'#658044';
      strokes+='<path d="M'+x+' '+y+'q0 -6 3 -'+h+'m-3 '+(h-6)+'q-1 -5 -5 -7m6 5l6 -5" stroke="'+veg+'" stroke-width="2"/>';
      if(!sprout)strokes+='<ellipse cx="'+(x+4)+'" cy="'+(y-h)+'" rx="3.1" ry="6" transform="rotate(25 '+(x+4)+' '+(y-h)+')" fill="'+(phase===3?'#f5b833':'#b2b353')+'"/>';
    }
    return '<svg class="wheat-icon" aria-hidden="true" viewBox="0 0 78 44" fill="none" stroke-linecap="round">'+
      '<path d="M2 35L15 25L72 25L76 36Q37 48 2 35" fill="'+(phase===-2?'#d2be81':phase===-1?'#c8ab75':'#daac72')+'"/>'+strokes+'</svg>';
  }
  function create(ui,state){
    const {show,btn,item,controls,sync,travel,flash}=ui;
    const here=act=>state().place==='wheat'?act():travel('wheat',act);
    const page=(id,title,body)=>show(id,title,body,'wide-page wheat-page');
    const back=()=>btn('wheat','回到麦坡','sub');
    const mill=()=>btn('mill',item('handmill')+'去磨坊');
    const market=()=>btn('wheatStore',item('wheat')+'麦仓');
    const header=(title,line,pic='wheat')=>'<div class="wheat-head">'+item(pic)+'<div><b>'+title+'</b><small>'+line+'</small></div></div>';
    const act=(sound,showPage,msg)=>{
      window.Scene?.stop();sync();Nature.play(sound);showPage();if(msg)flash(msg,2400);
    };
    function wheat(){
      const s=state();
      if(s.place!=='wheat')return here(wheat);
      const n=W.open(s),ready=W.golden(s),a=s.wheat;
      const title=n?'已开 '+n+' / 6 垄 · 割过 '+W.cuts(s)+' 茬':'从晨光垄开始';
      const line=!n?'清草、松土，第一垄不花钱。':(ready?ready+' 垄已金黄 · ':'')+'麦粒 '+a.grain+' 份 · 留种 '+a.seed+' 袋';
      const plots=W.rows.map(({name},i)=>{
        const phase=W.stage(s,i),left=W.remaining(s,i);
        const text=phase===3?'麦熟了 · 去收割':phase>0?titles[phase+2]+' · '+wait(left):
          phase===0?'空垄 · 去播种':phase===-1?left?'歇土 · '+wait(left):'可以翻土了':W.canClear(s,i)?'去清草':'尚未开垦';
        return btn('furrow',patch(phase)+'<span><b>'+name+'</b><small>'+text+'</small></span>',
          'wheat-patch '+(phase===3?'golden':phase===-2&&n!==i?'wild':phase>=1?'growing':''),i);
      }).join('');
      page('wheat','金穗麦坡',header(title,line)+'<div class="wheat-fields">'+plots+'</div>'+
        p('每垄留一条小路。走进麦田听听风，等一坡麦浪都变成金色。')+
        controls(market(),mill(),btn('close','去麦田走走','sub')));
    }
    function furrow(k){
      const i=+k,s=state();
      if(!Number.isInteger(i)||!W.rows[i])return;
      if(s.place!=='wheat')return here(()=>furrow(i));
      const f=W.rows[i],a=s.wheat,q=a.plots[i],phase=W.stage(s,i);
      let body='';
      if(phase<0){
        const next=W.open(s),count=W.cuts(s),left=W.remaining(s,i),wood=F.available(s,'wood');
        const line=phase===-2?i===next?'先拔掉草根，让泥土晒一晒。':'沿着山路一垄一垄往上开。':
          left?'让新土歇一歇，再过 '+wait(left)+'就能翻土。':'泥土松了，可以理出第一道沟了。';
        const cost=!i?p('奥托把旧锄头靠在篱笆边，旁边还有一袋麦种。两样都送给你。'):
          '<div class="wheat-price">'+[['割麦',count,f.cuts,'茬'],['金币',s.coins,f.cost,''],['木料',wood,f.wood,'']].map(([name,n,want,unit])=>
            '<span class="'+(n>=want?'ok':'')+'">'+name+'<b>'+n+' / '+want+unit+'</b></span>').join('')+'</div>'+
          p('清草不花钱。新土歇 '+f.hours+' 个谷中小时后才能翻土，翻土才扣金币和木料。木料能在松影林捡到。');
        const tap=phase===-1?btn('wheatTill',i?'付工钱，翻好这垄地':'翻土开第一垄','primary',i,!W.canTill(s,i)):
          next===i?btn('wheatClear','拔草清垄','primary',i,!W.canClear(s,i)):btn('furrow','去'+W.rows[next].name,'primary',next);
        body=header(sides[i]+' · '+titles[phase+2],line,'axe')+cost+controls(tap)+
          (i?controls(btn('travel','去捡木料','sub','wood'),market()):'');
      }else if(!phase){
        const choices=Object.entries(W.types).map(([id,d])=>btn('wheatSow',patch(id==='early'?1:3)+
          '<b>'+d.name+'</b><small>'+d.days+' 个谷中日 · 至少 '+d.yield+' 份</small>','wheat-choice',i+':'+id)).join('');
        body=header('留种 '+a.seed+' 袋','播一袋，收割时再留一袋。早熟麦和长穗麦共用麦种。')+
          p('选好就播下。从播种那一刻起算，一个谷中日是现实 8 小时。')+
          '<div class="wheat-fields">'+choices+'</div>';
      }else{
        const plant=q.plant,d=W.types[plant.id],left=W.remaining(s,i),n=W.yieldCount(plant);
        const line=phase===3?'这垄能收 '+n+' 份麦粒，另留一袋种子。':
          '还要 '+wait(left)+'成熟。现在预计能收 '+n+' 份麦粒。';
        const tended=phase===1?plant.weed:plant.tie;
        const action=phase===3?btn('wheatReap','弯腰割麦','primary',i):
          btn('wheatTend',phase===1?plant.weed?'拔过草了':'拔草 · 多收 1 份':plant.tie?'扶过麦穗了':'扶穗 · 多收 1 份','primary',i,tended);
        const status=phase===3?'麦芒在太阳下闪着光。不急着收，整片金色能一直留在山坡上。':
          (phase===1?'再过 '+wait(left-d.days*720)+'抽穗。':'穗子沉甸甸的，麦秆弯下了腰。')+'青苗时拔草，抽穗后扶穗，各能多收一份。没来得及也有收成。';
        body=header(d.name+' · '+titles[phase+2],line)+
          '<div class="wheat-phases">'+[1,2,3].map(n=>'<span class="'+(phase===n?'current':'')+'">'+patch(n)+titles[n+2]+'</span>').join('')+'</div>'+
          p(status)+controls(action,btn('close','看麦浪','soft'));
      }
      page('furrow',f.name,body+controls(back(),mill()));
    }
    function wheatStore(){
      const s=state(),a=s.wheat,n=a.grain,price=W.quote(s);
      page('wheatStore','山坡上的麦仓',header('麦粒 '+n+' 份 · 留种 '+a.seed+' 袋','收过 '+a.brought+' 份，今天每份底价 '+price+' 金币。')+
        p('种子单独装袋。卖光麦粒也能接着种，带去磨坊还能做面粉和饲料。')+
        saleHint(s)+controls(btn('wheatSell','卖 1 份 · '+Haul.proceeds(s,price),'soft','1',!n||!Haul.canSell(s)),n>1?btn('wheatSell','卖完 · '+Haul.proceeds(s,n*price)+' 金币','soft','all',!Haul.canSell(s)):'')+
        controls(back(),mill()));
    }
    function wheatSell(id){
      const s=state(),v=W.sell(s,id==='all'?s.wheat.grain:1);
      if(v)act('coins',wheatStore,'收下了 '+v+' 金币。');
    }
    function wheatClear(i){
      if(W.clear(state(),+i))act('seed',()=>furrow(i),'草清干净了。');
    }
    function wheatTill(i){
      if(W.till(state(),+i))act('chop',()=>furrow(i),'新垄翻好了，还有一袋麦种。');
    }
    function wheatSow(key){
      const [i,id]=key.split(':');
      if(W.sow(state(),+i,id))act('seed',()=>furrow(i),'播下了'+W.types[id].name+'。');
    }
    function wheatTend(i){
      if(W.tend(state(),+i))act('seed',()=>furrow(i),'这垄会多收一份。');
    }
    function wheatReap(i){
      const n=W.reap(state(),+i);
      if(n)act('harvest',wheat,'麦粒入库 '+n+' 份，留种一袋。');
      else if(W.stage(state(),+i)===3)ui.flash('仓库放不下这一垄，麦子还在地里。');
    }
    return {wheat,furrow,wheatStore,wheatSell,wheatClear,wheatTill,wheatSow,wheatTend,wheatReap};
  }
  window.WheatBook={create};
})();

;
// 工坊街。剩余时间和原料都在下单之前列出来。翻手册时照常开工，下次再来仍能领取。
(() => {
  'use strict';
  const W=window.Workshop,F=window.Farm;
  const p=t=>'<p>'+t+'</p>';
  const small=t=>'<small>'+t+'</small>';
  const when=n=>'现实'+F.realTime(n);
  const label=k=>W.labels[k];
  const icon=k=>({coins:'coin',wool:'sheepRest'})[k]||k;
  const words=pack=>Object.entries(pack).map(([k,n])=>label(k)+' × '+n).join('、');
  const siteName=(s,id)=>id==='windmill'?W.built(s,id)?'风车磨坊':'手摇石磨':W.plans[id].name;
  const sitePic=(s,id)=>id==='windmill'&&!W.built(s,id)?'handmill':id;
  const list=who=>W.orderIds.filter(k=>!who||W.orders[k].who===who);
  const opportunities=(s,who)=>list(who).filter(k=>W.possible(s,k)).length;
  const delivered=(s,who)=>list(who).reduce((n,k)=>n+s.workshop.delivered[k],0);
  const description={vera:'面包铺的预订',otto:'木匠的清单',neighbor:'隔壁的新点子',angler:'船上的补给'};
  function create(ui,state){
    const {btn,item,controls,show,flash,sync,travel}=ui;
    const page=(id,title,body)=>show(id,title,body,'wide-page workshop-page');
    const here=act=>state().place==='ranch'?act():travel('ranch',act);
    const back=()=>btn('workshop','回工坊街','sub');
    const board=()=>btn('orderBoard',item('mail')+'邻里的订单');
    const store=()=>btn('shopStore',item('hamper')+'成品柜');
    const sources=()=>btn('shopSources','材料去哪儿找','sub');
    const street=()=>btn('street',window.Countryside?.street?'回到牧场':'看看街景');
    const grid=(t,cls='')=>'<div class="shop-grid '+cls+'">'+t+'</div>';
    const banner=(pic,title,caption)=>'<div class="shop-banner">'+item(pic)+'<div><b>'+title+'</b>'+small(caption)+'</div></div>';
    const card=(id,k,pic,title,detail,cls='')=>btn(id,pic+'<span><b>'+title+'</b>'+small(detail)+'</span>','shop-card '+cls,k);
    const tag=(text,cls='')=>'<i class="shop-tag '+cls+'">'+text+'</i>';
    const flow=(sound,act,note)=>{
      window.Scene?.stop();sync();Nature.play(sound);act();if(note)flash(note,2400);
    };
    const need=(s,cost)=>'<div class="shop-pile">'+Object.entries(cost).map(([k,n])=>{
      const number=W.amount(s,k),enough=number>=n;
      return '<span class="'+(enough?'':'short')+'">'+item(icon(k))+label(k)+' <b>'+number+' / '+n+'</b></span>';
    }).join('')+'</div>';
    const pack=(t,things)=>'<div class="shop-pile">'+t+Object.entries(things).map(([k,n])=>
      '<span>'+item(icon(k))+label(k)+' × '+n+'</span>').join('')+'</div>';
    const hint=()=>'<div class="shop-hint">可用 / 所需。周转区的材料可以直接用。保管区、食槽和晚饭留菜都不动。</div>';
    function workshop(){
      const s=state();
      if(s.place!=='ranch')return here(workshop);
      const ready=W.ready(s),pending=W.pending(s)-ready,open=opportunities(s);
      const prompt=ready?ready+' 批等你来收':pending?pending+' 批正在做':'手磨随时能用';
      const cards=W.stations.map(id=>{
        const n=W.ready(s,id),k=W.pending(s,id);
        const detail=n?'领 '+n+' 批成品':k?'还有 '+when(s.workshop.jobs[id][0].end-W.stamp(s)):
          id==='windmill'?'饲料、面粉':W.built(s,id)?({dairy:'奶酪',loom:'花呢布、香囊',bakery:'面包、果酱',patisserie:'五种庆祝蛋糕'})[id]:'看看图纸';
        return card('shopfront',id,item(sitePic(s,id)),siteName(s,id),detail,n?'ripe':'');
      }).join('');
      const views=W.buildings.filter(k=>W.plans[k].rest).map(k=>{
        const built=W.built(s,k);
        return card('shopfront',k,item(k),W.plans[k].name,built?'去歇一歇':'建造图纸',built?'ripe':'');
      }).join('');
      page('workshop','工坊街',banner('windmill',prompt,'有 '+open+' 张订单能交货 · 已送 '+W.total(s)+' 单')+
        controls(board(),store(),btn('daily','今日委托'))+grid(cards)+
        '<div class="shop-title">沿街走走</div>'+grid(views,'shop-walk')+controls(street(),btn('wheat',item('wheat')+'金穗麦坡'),btn('ranch','牧场手册','sub'),sources()));
    }
    function blueprint(s,id){
      const q=W.plans[id],ok=W.afford(s,q.cost);
      page('shopfront',q.name,banner(id,'图纸上的'+q.name,q.text)+need(s,q.cost)+hint()+
        controls(btn('shopBuild','用这些材料建造','primary',id,!ok),sources())+controls(back(),btn('terrace','云上梯田','sub')));
    }
    function garden(s,id){
      const q=W.plans[id],sat=s.workshop.rest[id]===s.day;
      page('shopfront',q.name,banner(id,'午后散步',q.text)+
        (sat?'<div class="shop-story">'+q.rest+'</div>':p('想在这儿歇一会儿吗？'))+
        controls(!sat?btn('shopSit','坐一会儿','primary',id):'',btn('improve','修缮 · '+Tiers.numeral[Tiers.level(s,id)],'soft',id),street(),back()));
    }
    function shopBuild(id){
      if(W.build(state(),id))flow('chop',()=>shopfront(id),W.plans[id].name+'落成了。');
    }
    function shopSit(id){
      if(W.rest(state(),id))flow('seed',()=>shopfront(id));
    }
    function shopfront(id){
      if(!W.buildings.includes(id)&&id!=='windmill')return;
      const s=state();
      if(s.place!=='ranch')return here(()=>shopfront(id));
      if(id!=='windmill'&&!W.built(s,id))return blueprint(s,id);
      if(W.plans[id]?.rest)return garden(s,id);
      const free=W.capacity(s,id)-W.pending(s,id),ready=W.ready(s,id),hand=!W.built(s,id);
      const list=s.workshop.jobs[id].map(job=>{
        const end=job.end-W.stamp(s);
        return '<div class="shop-ticket">'+item(icon(Object.keys(W.recipes[job.key].out)[0]))+
          '<span>'+words(W.recipes[job.key].out)+'</span>'+tag(end<=0?'已做好':(job.start>W.stamp(s)?'排队 · ':'还需 ')+when(end),end<=0?'ready':'')+'</div>';
      }).join('');
      const recipes=Object.entries(W.recipes).filter(([,q])=>q.site===id).map(([key,q])=>{
        const ok=W.afford(s,q.cost),pic=Object.keys(q.out)[0];
        return '<div class="shop-recipe"><div class="shop-line">'+item(icon(pic))+
          '<span><b>'+words(q.out)+'</b>'+small(when(W.minutes(s,key)))+'</span>'+
          btn('makeBatch',!free?'已排满':ok?'做一批':'缺原料','primary',key,!ok||!free)+'</div>'+need(s,q.cost)+'</div>';
      }).join('');
      const lead=hand?'手磨慢些，建好风车后，新一批只花三分之一的时间。':
        id==='windmill'?'领到的面粉和饲料直接入库。厨房能用面粉，给动物加餐时能用饲料。':'领到的成品直接入库，可以交订单，也能在成品柜里卖。';
      page('shopfront',siteName(s,id),banner(sitePic(s,id),'还能排 '+free+' 批',lead)+
        (!hand?controls(btn('improve','修缮 · '+Tiers.numeral[Tiers.level(s,id)]+' 级','soft',id),btn('tiers','建筑修缮册','sub','street')):'')+
        (id==='windmill'?controls(btn('wheat',item('wheat')+'去种麦子','soft'),btn('bag','看看粮袋','sub')):'')+
        list+(ready?controls(btn('takeBatch','按批入库 · '+ready+' 批待领','primary',id),btn('warehouse','仓库')):'')+
        '<div class="shop-recipes">'+recipes+'</div>'+hint()+
        (id==='windmill'?p('混合饲料能喂家里的鸡和猪，也能给牧场里的小鸡、小猪仔和小鸭加餐。'):'')+
        p('翻手册、出门或者关掉游戏，工坊都会照常开工。')+
        controls(back(),hand?btn('castlePlan','去建风车','soft','windmill'):store(),sources()));
    }
    const mill=()=>shopfront('windmill');
    function makeBatch(key){
      if(W.start(state(),key))flow('seed',()=>shopfront(W.recipes[key].site),'材料备齐，已经排上了。');
    }
    function takeBatch(id){
      const s=state(),pack=W.take(s,id);
      if(pack)flow('harvest',()=>shopfront(id),words(pack)+'已入库。'+(W.ready(s,id)?'其余的还在台面上。':''));
      else flash(W.ready(s,id)?'仓库放不下这一批，成品还在台面上。':'还没做好，等会儿再来吧。');
    }
    function shopStore(){
      const s=state(),box=s.workshop.stock;
      const rows=W.products.map(k=>{
        const qty=box[k],price=W.goods[k].sale;
        return '<div class="shop-line">'+item(k)+'<span><b>'+label(k)+' × '+qty+'</b>'+small('每份底价 '+price+' 金币')+'</span>'+
          btn('shopSell','卖 1 份 · '+Haul.proceeds(s,price),'soft',k,!qty||!Haul.canSell(s))+(qty>1?btn('shopSell','卖完 · '+Haul.proceeds(s,qty*price),'soft',k+':all',!Haul.canSell(s)):'')+'</div>';
      }).join('');
      page('shopStore','成品柜',banner('hamper',s.coins+' 金币','周转区的手工成品能在这里直接卖。赶集卖整篓收成也会留下它们。')+
        saleHint(s)+rows+controls(back(),board(),sources()));
    }
    function shopSell(key){
      const [k,all]=key.split(':'),s=state();
      const v=W.sell(s,k,all==='all'?s.workshop.stock[k]:1);
      if(v)flow('coins',shopStore,'收到 '+v+' 金币。');
    }
    function shopSources(){
      const s=state();
      const info=[
        ['travel','yard','maize','小院','收鸡蛋，种甜玉米和胡萝卜。'],
        ['wheat','','wheat','金穗麦坡','亲手开一块麦田。割下的麦子能磨面、配饲料，麦种单独留着。'],
        ['terrace','','lavender','云上梯田','南瓜、薰衣草、葡萄、玫瑰和金莲花。想换建材，找山顶货郎。'],
        ['works','','lumberyard','山麓工场','采木场出木料，采石场出石料，砖窑烧红砖，木工坊做房梁。'],
        ['materialShop','','beam','建材铺','缺一两份又赶时间，可以去镇上高价补货。'],
        ['toMarket','store','milk','镇上杂货摊','补一点鲜奶、面粉和蜂蜜。'],
        ['ranchStock','','sheep','风车牧场','收蛋、挤奶、剪羊毛。草甸和牧场的羊毛都能用。'],
        ['travel','wood','berry','松影林','沿着小路捡黑莓和木料。'],
        ['travel','brook','shell','白桦溪桥','在水边找珍珠贝和雏菊。']
      ];
      page('shopSources','材料去哪儿找',p('给晚餐留的菜在背篓里。粮袋里还有 '+s.granary.stock+' 份饲料。')+
        grid(info.map(([act,arg,id,title,text])=>card(act,arg,item(id),title,text)).join(''))+controls(back(),board(),btn('bag','背篓','sub')));
    }
    function orderBoard(){
      const s=state(),n=W.total(s),rank=W.grade(s),next=W.badges[rank];
      if(s.place!=='ranch')return here(orderBoard);
      const people=F.friends.map(k=>{
        const can=opportunities(s,k);
        const icon='<canvas data-character="'+Friends.kind(s,k)+'"></canvas>';
        const caption=can?'可交 '+can+' 单 · 已送 '+delivered(s,k):description[k];
        return card('orderList',k,icon,F.friend(s,k),caption,can?'ripe':'');
      }).join('');
      const caption=next?'再送 '+(next[0]-n)+' 单，收到「'+next[1]+'」':'五枚印章已经收齐。';
      page('orderBoard','邻里的订单',banner('mail',n?'已送 '+n+' 单 · '+W.badges[rank-1][1]:'谁家需要帮忙？',caption)+
        p('每张单子每天能送一回，没做完的隔天接着做。只在交货时扣材料。')+
        controls(btn('daily','今日鱼单和蛋糕预订','primary'))+grid(people,'shop-people')+controls(btn('shopBadges','印章册 · '+rank+' / 5'),store(),back()));
    }
    function orderList(who){
      if(!F.friends.includes(who))return;
      const s=state(),served=s.workshop.last;
      const tickets=list(who).map(key=>{
        const o=W.orders[key],done=served[key]===s.day,can=W.possible(s,key);
        return '<div class="shop-request'+(done?' sent':'')+'"><div class="shop-line"><b>'+o.title+'</b>'+
          btn('fillOrder',done?'今天已送':can?'按单交货':'还差材料','primary',key,!can)+'</div>'+small(o.text)+
          need(s,o.cost)+pack('回礼',o.reward)+'</div>';
      }).join('');
      page('orderList',F.friend(s,who)+'的订单',hint()+tickets+controls(board(),back(),sources()));
    }
    function fillOrder(key){
      const s=state(),before=W.grade(s);
      if(!W.deliver(s,key))return;
      flow('coins',()=>{
        const o=W.orders[key],rank=W.grade(s),newBadge=before<rank?W.badges[rank-1]:null;
        page('shopReceipt','收到回礼了',banner('mail',o.title,'送给'+F.friend(s,o.who)+' · 第 '+s.day+' 天')+
          pack('收下',o.reward)+(newBadge?'<div class="shop-story">新印章 · '+newBadge[1]+'<br>'+newBadge[2]+'</div>':'')+
          controls(btn('orderList','再看看订单','primary',o.who),board(),back()));
      });
    }
    function shopBadges(){
      const s=state(),total=W.total(s),level=W.grade(s);
      const badges=W.badges.map(([n,title,text],i)=>
        '<div class="shop-stamp'+(i<level?' on':'')+'"><i>'+n+' 单</i><div><b>'+title+'</b>'+small(text)+'</div></div>').join('');
      page('shopBadges','回执上的印章',p('累计送出 '+total+' 单。已经开工的批次保持原来的时间。')+badges+controls(board(),back()));
    }
    return {workshop,shopfront,mill,shopBuild,shopSit,makeBatch,takeBatch,shopStore,shopSell,shopSources,
      orderBoard,orderList,fillOrder,shopBadges};
  }
  window.WorkshopBook={create};
})();

;
// 仓库账本跟着玩家走。每次打开、存取或扩建后都从游戏当前状态重新读数。
(() => {
  'use strict';
  const W=window.Warehouse,R=window.Ranch,F=window.Farm;
  const p=x=>'<p>'+x+'</p>';
  const small=x=>'<small>'+x+'</small>';
  function create(ui,state){
    const {$,btn,html,item,show,flash,sync,controls}=ui;
    const page=(name,title,body)=>show(name,title,body,'wide-page warehouse-page');
    const back=()=>btn('warehouse','仓库账本','sub');
    const groups={...W.groups,all:{name:'全部物品',icon:'creel',where:'背篓和各处存放的东西'}};
    const sum=(s,k,n)=>W.list(k).reduce((a,id)=>a+n(s,id),0);
    const loose=(s,id)=>W.available(s,id)+W.kept(s,id)-W.fresh(s,id);
    const movable=(s,id)=>Math.min(W.fresh(s,id),W.available(s,id));
    const badge=key=>W.groups[W.catalog[key].group].name;
    const market=s=>btn('toMarket',s.place==='village'?'回摊位':'去赶集','primary','sell');
    const sail=s=>window.Sailing?.moored(s)?action('sailing','回到帆船'):'';
    const receipt=(s,n,way,name='')=>(way==='in'?'已保管 ':'已取出 ')+n+' 份'+name+'。仓库还空 '+W.free(s)+' 份。';
    function banner(s){
      const left=W.free(s),name=W.level(s)===5?html(s.ranch.name)+' · '+W.title(s):W.title(s);
      const size=W.capacity(s),used=W.used(s),fresh=W.fresh(s),safe=used-fresh;
      const fill='<div class="store-track"><i style="width:'+fresh*100/size+'%"></i><i style="width:'+safe*100/size+'%"></i></div>';
      return '<div class="store-banner">'+item(W.icon(s))+'<div><b>'+name+'</b>'+
        small('已存 '+used+' / '+size+' 份 · '+(left?'还能放 '+left+' 份':'仓库已满'))+fill+
        '<div class="store-legend"><span>周转区 '+fresh+'</span><span>保管区 '+safe+'</span></div></div></div>';
    }
    const action=(act,label,id='',off=false)=>btn(act,label,'primary',id,off);
    const note=(x)=>'<div class="store-note">'+x+'</div>';
    function warehouse(){
      const s=state();
      const tabs=Object.entries(groups).map(([k,g])=>{
        const n=sum(s,k,W.stored),fresh=sum(s,k,W.fresh),outside=sum(s,k,loose);
        const line=n?'周转 '+fresh+' · 保管 '+(n-fresh):outside?'手上 '+outside+' 份':'暂无库存';
        return btn('warehouseGroup',item(g.icon)+'<span>'+g.name+small(line)+'</span>',
          'store-bin'+(n?' filled':''),k);
      }).join('');
      const full=W.free(s)?'':'<div class="store-full">放不下的收成还在原处。取出或卖掉一些，再回来收吧。</div>';
      page('warehouse','我的仓库',banner(s)+full+
        controls(sail(s),market(s),btn('warehousePlan',W.next(s)?'扩建仓库':'仓库等级'),btn('warehouseAuto','整理散货'))+
        note('收成自动进周转区，赶集、做饭和开工都能用。想留的放进保管区，取出前谁也不动。')+
        '<div class="store-bins">'+tabs+'</div>'+
        controls(btn('bag',item('creel')+'背篓'),btn('castle',item('hall')+'我的城堡'),btn('close','继续散步','sub')));
    }
    function warehouseGroup(key){
      if(!Object.hasOwn(groups,key))return;
      const s=state(),g=groups[key],stock=s.warehouse.stock;
      const ids=W.list(key).filter(k=>W.stored(s,k)||W.available(s,k)||W.kept(s,k));
      const out=sum(s,key,(a,k)=>W.maximum(a,k,'out')),incoming=sum(s,key,W.available);
      // 周转区转保管不占新位置。只有手上的散货共用剩下的空位。
      const n=Math.min(incoming,sum(s,key,movable)+W.free(s)),fresh=sum(s,key,W.fresh);
      const where='周转区 '+fresh+' · 保管区 '+(sum(s,key,W.stored)-fresh)+' · 全仓空位 '+W.free(s);
      const table=ids.map(k=>{
        const c=W.catalog[k],held=W.kept(s,k);
        const name=c.name+(held?small('其中留菜 '+held+' 份'):'');
        return btn('warehousePick',item(c.icon)+'<span>'+name+'</span><b>'+loose(s,k)+'</b><b>'+W.fresh(s,k)+'</b><b>'+stock[k]+'</b><i aria-hidden="true">›</i>',
          'store-row',key+':'+k,!W.stored(s,k)&&!W.available(s,k));
      }).join('');
      const more=key==='seeds'?'菜籽和梯田种子分开存。麦坡每垄留的麦种会一直留在地头。':
        key==='materials'?'草甸和牧场的羊毛分开记账，取出后各自送回原处。':key==='grain'?'已放进食槽的口粮不会动。':
        key==='all'?'按清单从上往下整理。手动取出不会取消留菜。':'取出后送回'+g.where+'。厨房留菜仍会留给晚饭。';
      page('warehouseGroup',g.name,note(where)+
        (table?controls(action('warehouseBulk',n?'保管 '+n+' 份':incoming?'仓库已满':'暂无可保管物品',key+':in',!n),
          btn('warehouseBulk',out?'取出 '+out+' 份':'暂无可取物品','soft',key+':out',!out))+
          note('保管起来的东西不会被卖掉或用掉。取出时先取保管区，再取周转区。')+
          (incoming>n?note('空位不够，剩下的 '+(incoming-n)+' 份仍留在手上。'):'')+
          '<div class="store-sheet"><div class="store-row store-columns"><span>点一行选数量</span><b>手上</b><b>周转</b><b>保管</b></div>'+table+'</div>':
          '<div class="store-empty">'+item(g.icon)+p('这里还空着。')+'</div>')+
        note(more)+controls(back(),!W.free(s)&&W.next(s)?btn('warehousePlan','扩建仓库'):'',sail(s),market(s)));
    }
    function warehouseBulk(key){
      const [group,way]=key.split(':'),s=state();
      if(!Object.hasOwn(groups,group))return;
      const n=W.bulk(s,group,way);
      if(!n)return;
      sync();Nature.play(way==='in'?'door':'harvest');warehouseGroup(group);flash(receipt(s,n,way));
    }
    const entry=key=>{
      const [group,id]=key.split(':');
      return Object.hasOwn(groups,group)&&W.list(group).includes(id)?{group,id}:null;
    };
    function warehousePick(key){
      const q=entry(key);if(!q)return;
      const {group,id}=q,s=state(),c=W.catalog[id],held=W.kept(s,id);
      const input=W.maximum(s,id,'in'),out=W.maximum(s,id,'out'),max=Math.max(input,out);
      if(!max&&!W.available(s,id)&&!W.stored(s,id))return warehouseGroup(group);
      const number='<div class="store-step">'+btn('warehouseQty','−','soft',key+':-1')+
        '<input id="storeCount" type="number" min="1" max="'+Math.max(1,max)+'" step="1" inputmode="numeric" value="1" aria-label="存取份数">'+
        btn('warehouseQty','＋','soft',key+':1')+'</div>';
      const choose=controls(btn('warehouseQty','可保管 '+input,'soft',key+':in',!input),btn('warehouseQty','可取 '+out,'soft',key+':out',!out));
      page('warehousePick',c.name,'<div class="store-single">'+item(c.icon)+'<div>手上<b>'+loose(s,id)+'</b></div>'+
        '<div>周转区<b>'+W.fresh(s,id)+'</b></div><div>保管区<b>'+s.warehouse.stock[id]+'</b></div></div>'+
        note(badge(id)+' · 仓库还空 '+W.free(s)+' 份'+(held?' · 其中留菜 '+held+' 份':''))+
        number+choose+controls(action('warehouseMove','保管',key+':in',!input),btn('warehouseMove','取出','soft',key+':out',!out))+
        '<div id="storeTip" role="status" class="store-note"></div>'+
        controls(btn('warehouseGroup','返回'+groups[group].name,'sub',group),back()));
      const field=$('#storeCount');
      field.addEventListener('input',()=>showLimit(key));
      showLimit(key);
    }
    function showLimit(key){
      const q=entry(key),field=$('#storeCount');if(!q||!field)return;
      const s=state(),n=field.valueAsNumber,input=W.maximum(s,q.id,'in'),out=W.maximum(s,q.id,'out');
      const ok=n>0&&Number.isSafeInteger(n);
      const box=$('#panel'),actions=box.querySelectorAll('[data-act="warehouseMove"]');
      actions[0].disabled=!ok||n>input;actions[1].disabled=!ok||n>out;
      const extra=Math.max(0,n-movable(s,q.id)),safe=s.warehouse.stock[q.id];
      const into=extra?'保管这批要用 '+extra+' 个空位。':'从周转区转入保管区，不多占空位。';
      const from=n>safe&&safe?'取出时先取保管区的 '+safe+' 份，其余从周转区拿。':
        '从'+(safe?'保管区':'周转区')+'取出可腾出 '+n+' 个空位。';
      $('#storeTip').textContent=!ok?'请填一个正整数。':!input&&!out?'仓库已满，先取出一些其他物品。':
        n>Math.max(input,out)?'这个数量放不下或不够取。':(n<=input?into:'')+(n<=out?from:'');
    }
    function warehouseQty(key){
      const q=entry(key),field=$('#storeCount');if(!q||!field)return;
      const op=key.split(':')[2],s=state();
      if(op==='in'||op==='out')field.value=W.maximum(s,q.id,op);
      else if(op==='1'||op==='-1')field.value=Math.max(1,Math.min(+field.max,Math.trunc(field.valueAsNumber||0)+Number(op)));
      showLimit(key);
    }
    function warehouseMove(key){
      const q=entry(key),field=$('#storeCount');if(!q||!field)return;
      const s=state(),way=key.split(':')[2],n=W.move(s,q.id,way,field.valueAsNumber);
      if(!n){showLimit(key);return}
      sync();Nature.play(way==='in'?'door':'harvest');warehouseGroup(q.group);
      flash(receipt(s,n,way,W.catalog[q.id].name));
    }
    function warehouseAuto(){
      const s=state(),n=s.warehouse.auto;
      const choices=W.options.map(v=>btn('warehouseMode',v?'留 '+v+' 份':'关闭',n===v?'primary':'soft',v,n===v)).join('');
      page('warehouseAuto','整理散货',banner(s)+p('每次收获都会自动入库。这里只管手边的散货。')+
        '<div class="store-modes">'+choices+'</div>'+
        '<div class="note">'+p(n?'手边留 '+n+' 份，多出的散货送进保管区。':'已关闭散货整理。新收成仍会进周转区。')+
        p('选好份数就会整理一次。已装车的货、手动挑好的货、厨房留菜和种子都不动。')+
        p('手动取出的东西会留在身上，重新选份数时再整理。仓库装不下的散货仍在手边。')+'</div>'+
        controls(back(),btn('warehouseGroup','查看库存','soft','all')));
    }
    function warehouseMode(key){
      const s=state();if(!W.setAuto(s,+key))return;
      const n=W.tidy(s);sync();warehouseAuto();
      flash(n?'这次保管了 '+n+' 份散货。':s.warehouse.auto?'已选好手边要留的份数。':'散货整理已关闭。收成照常入库。');
    }
    function warehousePlan(){
      const s=state(),level=W.level(s),next=W.next(s),hall=W.needsHall(s);
      const strip='<div class="store-levels">'+W.tiers.map((a,i)=>
        '<div class="'+(i<level?'done':i===level?'next':'')+'">'+item(a.icon)+'<b>'+a.name+'</b>'+small(a.size+' 份')+'</div>').join('')+'</div>';
      const cost=next?Object.entries(next.cost).map(([k,n])=>{
        const have=R.amount(s,k),held=k==='coins'?0:s.warehouse.stock[k]+(k==='wool'?s.warehouse.stock.fleece:0);
        const d=have<n;
        return '<div class="'+(d?'short':'')+'">'+item(k==='coins'?'coin':k)+'<span>'+R.labels[k]+small(have+' / '+n+(d&&held?' · 保管区 '+held:''))+'</span></div>';
      }).join(''):'';
      const help=hall?controls(btn('castlePlan','还差一座主楼，去看图纸','soft','hall')):'';
      const detail=next?p('下一间是'+next.name+'，能多放 '+(next.size-W.capacity(s))+' 份。'+next.text)+
        '<div class="store-cost">'+cost+'</div>'+note('可用 / 需要。周转区的材料可以直接用，保管区的要先取出。')+
        help+controls(action('warehouseBuild','动手扩建','',!W.canUpgrade(s)),btn('warehouseGroup','从仓库取料','soft','materials')):
        banner(s)+p(W.tier(s).text)+controls(btn('travel','去看看粮仓','soft','ranch'));
      page('warehousePlan','从木箱到粮仓',strip+detail+controls(back(),btn('ranchStock','去找建材','sub'),btn('toMarket','去卖收成','sub','sell')));
    }
    function warehouseBuild(){
      const s=state();if(!W.upgrade(s))return;
      sync();Nature.play('chop');
      page('warehouseBuilt','新仓库盖好了',banner(s)+p(W.tier(s).text)+controls(action('warehouse','整理东西'),btn('travel','去牧场看看','soft','ranch')));
    }
    return {warehouse,warehouseGroup,warehouseBulk,warehousePick,warehouseQty,warehouseMove,
      warehouseAuto,warehouseMode,warehousePlan,warehouseBuild};
  }
  window.WarehouseBook={create};
})();

;
// 看一眼这栋房子现在的样子，也能提前翻到下两页，看看将来需要些什么。
(() => {
  'use strict';
  const T=window.Tiers,M=window.Workshop;
  const small=text=>'<small>'+text+'</small>';
  const p=text=>'<p>'+text+'</p>';
  const icons={coins:'coin',grain:'grain'};
  const mark=n=>T.numeral[n]+(n?' 级':'');
  const costs=pack=>Object.entries(pack).map(([k,n])=>M.labels[k]+' × '+n).join('、');
  function create(ui,state){
    const {btn,item,show,controls,sync,flash}=ui;
    const page=(id,title,body)=>show(id,title,body,'wide-page tiers-page');
    const top=(pic,title,text)=>'<div class="tier-banner">'+item(pic)+'<div><b>'+title+'</b>'+small(text)+'</div></div>';
    const meter=n=>'<span class="tier-meter">'+[1,2,3,4].map(k=>'<i class="'+(k<=n?'full':'')+'"></i>').join('')+'</span>';
    const back=id=>btn('tiers','回修缮册','sub',T.plans[id]?.group||'');
    const link=(pair,label,cls='soft')=>btn(pair[0],label,cls,pair[1]||'');
    const pile=pack=>'<div class="tier-pile">'+Object.entries(pack).map(([k,n])=>'<span>'+item(icons[k]||k)+M.labels[k]+' × '+n+'</span>').join('')+'</div>';
    function tiers(group){
      const s=state(),groups=Object.keys(T.groups);
      if(!groups.includes(group))group='home';
      const n=T.ready(s),owned=T.ids.filter(k=>T.owned(s,k)).length,done=T.ids.filter(k=>T.level(s,k)===4).length;
      const tabs=controls(...groups.map(k=>btn('tiers',T.groups[k],group===k?'primary':'soft',k)));
      const cards=T.ids.filter(k=>T.plans[k].group===group).map(k=>{
        const q=T.plans[k],level=T.level(s,k),due=T.due(s,k),upgrade=T.canImprove(s,k);
        const tag=due?'有礼物':!level?'看去处':level===4?'已到顶':upgrade?'可修缮':'看用料';
        return btn('improve',item(q.icon)+'<span><b>'+q.name+'</b>'+meter(level)+small(mark(level)+' · '+tag)+'</span>',
          'tier-card'+(due?' fresh':upgrade?' ready':!level?' empty':''),k);
      }).join('');
      const hero=top('house','已有 '+owned+' / '+T.ids.length+' · 满级 '+done,
        n?'有 '+n+' 处留了礼物，打开看看。':'从Ⅱ级起，每个谷中日都能多收一份礼物。');
      const bonus=n?controls(btn('tierGift','一起领 · '+n+' 处','primary'),btn('tierPreview','先看看')):'';
      page('tiers','建筑修缮册',hero+bonus+'<div class="tier-tabs">'+tabs+'</div>'+
        '<div class="tier-grid">'+cards+'</div>'+p('用料随等级增加。原来能收的东西照常收，额外礼物在这里领。错过几天也不影响等级。')+
        '<div class="tier-sub">另外几处也能扩建</div>'+controls(btn('ranch','动物圈舍'),btn('warehousePlan','仓库'),btn('haulGear','赶集运具'))+
        controls(btn('journal','回手记','sub'),btn('close','继续散步','sub')));
    }
    function use(s,cost){
      return '<div class="tier-cost">'+Object.entries(cost).map(([k,n])=>{
        const have=T.amount(s,k),stored=(s.warehouse?.stock?.[k]||0)+(k==='wool'?s.warehouse?.stock?.fleece||0:0);
        return '<span class="'+(n<=have?'ok':'')+'">'+item(icons[k]||k)+'<div>'+M.labels[k]+
          small(have+' / '+n+(stored?' · 另存 '+stored:''))+'</div></span>';
      }).join('')+'</div>';
    }
    function description(id,n){
      const goods=n>1?'每天另有'+costs(T.bonus(id,n))+'。':'保留原有用途。';
      const shop=M.stations.includes(id)&&n>1?'多排 '+(n-1)+' 批，工时缩短 '+(n-1)*10+'%。':'';
      return '<div class="tier-effect"><b>'+mark(n)+'</b>'+small(goods)+small(shop)+'</div>';
    }
    function improve(id){
      if(!T.ids.includes(id))return;
      const s=state(),q=T.plans[id],n=T.level(s,id);
      const hero=top(q.icon,n?q.name+' · '+mark(n):'还没有'+q.name,q.text);
      if(!n){
        const reason=id==='boathouse'?'先去星镜湖把老船屋的门打开。':id==='garden'?'先在山坡花园种下第一棵苹果树。':
          q.group==='yard'?'可以在钟楼小镇的木匠铺添置。':'还在图纸上，建好就能修缮。';
        page('improve',q.name,hero+p(reason)+controls(back(id),link(q.go,'去看看','primary')));return;
      }
      const effects='<div class="tier-effects">'+description(id,n)+(n<4?'<i>›</i>'+description(id,n+1):'')+'</div>';
      const daily=T.due(s,id)?controls(btn('tierGift','领今天的礼物','soft',id)):'';
      const ready=T.canImprove(s,id);
      const more=n<4?'<div class="tier-sub">升到'+mark(n+1)+' · 可用 / 所需</div>'+use(s,T.cost(s,id))+
        p('可用量已含周转区的材料。确认后才扣，保管区和晚饭留菜都不动。')+
        controls(btn('tierBuild','修到'+mark(n+1),'primary',id,!ready),btn('warehouse','去仓库'),btn('shopSources','找材料','sub'))+
        (n<3?controls(btn('tierLater','看看更高等级','sub',id)):''):p('这座建筑已经修到最高等级。');
      const lead=M.stations.includes(id)?p('修好后，新排的批次会更快。已开工和排队中的批次仍按原来的时刻交货。'):'';
      page('improve',q.name,hero+effects+daily+lead+more+controls(back(id),link(q.go,'去看看','sub')));
    }
    function tierLater(id){
      if(!T.ids.includes(id))return;
      const s=state(),q=T.plans[id];
      const steps=[2,3,4].filter(n=>n>T.level(s,id)).map(n=>description(id,n)+use(s,T.price(id,n))).join('');
      page('tierLater',q.name+'的图纸',p('每一档单独列出用料。先修好上一档，才能动工。')+steps+
        controls(btn('improve','回到当前等级','primary',id),back(id)));
    }
    function tierBuild(id){
      if(!T.improve(state(),id)){flash('先核对一下用料和当前等级。');return}
      sync();Nature.play('chop');improve(id);
      flash(T.plans[id].name+'修好了，到了'+mark(T.level(state(),id))+'。');
    }
    function tierPreview(){
      const s=state(),n=T.ready(s);
      page('tierPreview','今天的礼物',top('hamper',n+' 处建筑的心意','每处一天一份，搬动或再修缮都不会多领。')+pile(T.basket(s))+
        controls(back(),btn('tierGift','一起收下','primary','',!n)));
    }
    function tierGift(id){
      const pack=T.collect(state(),id||undefined);
      if(!pack){flash('今天已经领过，或东西暂时放不下。');return}
      sync();Nature.play('harvest');
      page('tierGift','收下了',pile(pack)+p('礼物已经放好。新的一天还有新的一份。')+
        controls(back(id),id?btn('improve','再看看'+T.plans[id].name,'soft',id):btn('warehouse','去仓库')));
    }
    return {tiers,improve,tierBuild,tierLater,tierGift,tierPreview};
  }
  window.TiersBook={create};
})();

;
// 明日打算。用手头现货和已知的明日行情试算，不往背篓中虚增预计收成。
(() => {
  'use strict';
  const F=window.Farm,H=window.Haul;
  const sum=list=>list.reduce((n,v)=>n+v,0);
  const validMode=mode=>['cash','plan','wait'].includes(mode);
  const targets=s=>window.Hopes?.total(s).items||[];
  function load(s,mode){
    if(!validMode(mode))return null;
    const guard={},pack={},reserved={};
    if(mode!=='cash')for(const {id,n,stock} of targets(s))guard[id]=Math.max(0,n-stock);
    let left=H.capacity(s),today=0,tomorrow=0,waiting=0;
    const rows=F.ids.map(id=>{
      const qty=F.available(s,id),protect=Math.min(guard[id]||0,qty);
      if(protect)reserved[id]=protect;
      const now=F.price(s,id),next=F.quote(s.day+1,id),free=qty-protect;
      return {id,free,now,next};
    }).filter(q=>q.free>0).sort((a,b)=>b.now-a.now||a.next-b.next);
    for(const {id,free,now,next} of rows){
      if(mode==='wait'&&next>now){waiting+=free;continue}
      const n=Math.min(free,left);if(!n)break;
      pack[id]=n;today+=now*n;tomorrow+=next*n;left-=n;
    }
    const todayBonus=H.bonus(s,today),tomorrowBonus=H.bonus(s,tomorrow,s.day+1);
    return {pack,today:today+todayBonus,tomorrow:tomorrow+tomorrowBonus,todayBonus,tomorrowBonus,waiting,reserved,qty:H.capacity(s)-left};
  }
  function apply(s,mode){
    if(s.place==='village'||!H.canSell(s))return false;
    const q=load(s,mode);if(!q?.qty)return false;
    H.manual(s,true);
    for(const [k,n] of Object.entries(q.pack))H.set(s,k,n);
    return true;
  }
  function fields(s,wet=false){
    const free=s.plots.filter((p,i)=>!p&&(i<s.yardPlots||i>=6&&i<6+s.cleared)).length;
    const picked=s.plots.filter(F.ripe).length,bonus=Number(s.full>0),yieldPerPlot=F.cropYield(s);
    const candidates=F.crops.map(k=>{
      const minutes=F.data[k].time/(wet||s.weather==='rain'?2.2:1),seed=F.priceIn(s,k);
      const day=s.day+Math.floor((s.minute+minutes)/1440),hour=F.hour(s.minute+minutes);
      const at=F.quote(day,k),value=H.proceeds(s,F.quote(s.day+1,k)*yieldPerPlot,s.day+1)-seed;
      return {k,minutes,day,hour,seed,at,net:H.proceeds(s,at*yieldPerPlot,day)-seed,value,owned:s.seeds[k]};
    });
    return {free,picked,bonus,yieldPerPlot,candidates};
  }
  function book(ui,state){
    const {btn,controls,show,sync,flash,item}=ui;
    const names={plan:'先顾计划',cash:'今天多卖',wait:'留涨价货'};
    const word=n=>(n>0?'+':'')+n;
    const label=k=>F.data[k].name;
    const list=box=>Object.entries(box).map(([k,n])=>label(k)+' × '+n).join('、');
    const back=()=>btn('outlook','回到打算','sub');
    let chosen='plan',watered=true;
    function outlook(k){
      if(validMode(k))chosen=k;
      const s=state(),q=load(s,chosen),next=H.next(s),left=H.left(s),inTown=s.place==='village';
      const price=next?.cost.coins,need=price?Math.max(0,price-s.coins):0;
      const progress=H.level(s)===1?H.basket(s):null;
      const tip=next?'换成'+next.name+'能装 '+next.size+' 份。'+(need?'还差 '+need+' 金币。':'金币已够。')+
        (need&&q.qty?'按今天的价格卖完这车，'+(need<=q.today?'金币就够了。':'还差 '+(need-q.today)+' 金币。'):'')+
        (progress?(progress.ready?'收菜或卖货已达标。':progress.text+'，满足一项即可。'):'')+'用料见运具图纸。':'运具已满级。';
      const rows=Object.entries(q.pack).map(([id,n])=>{
        const a=F.price(s,id),b=F.quote(s.day+1,id);
        return '<div class="ledger-row">'+item(id)+'<b>'+label(id)+' × '+n+'</b><span>'+a*n+' → '+b*n+'</span><b>'+word((b-a)*n)+'</b></div>';
      }).join('');
      show('outlook','明日打算',
        '<div class="strip">'+item(H.icon(s))+'<div><b>'+H.title(s)+' · '+H.capacity(s)+' 份</b><small>'+(left?'今天还剩 '+left+' 笔加成':'今天按原价继续卖')+' · 明天'+(F.isFair({day:s.day+1})?'赶大集':'是平常集市')+'</small></div></div>'+
        controls(...Object.entries(names).map(([key,text])=>btn('outlook',text,chosen===key?'primary':'soft',key)))+
        '<p>'+(chosen==='cash'?'按今天单价从高到低装。会用到原本打算给计划留的货。':'先给计划留料，保管区有的不用再留。')+
        (chosen==='wait'?'明天涨价的 '+q.waiting+' 份先不装。':'')+'周转区的货可装车，厨房留菜和保管区的物资不动。</p>'+
        (list(q.reserved)?'<p>给计划留出 '+list(q.reserved)+'。</p>':'')+
        '<h3>试装 '+q.qty+' 份 · 今天 '+q.today+' 金币</h3>'+
        (rows?'<p>同一车明天卖 '+q.tomorrow+' 金币，差 '+word(q.tomorrow-q.today)+' 金币。下方各行按基础价比较。</p>'+rows+
          '<p>总价含整单加成。今天下一笔多得 '+q.todayBonus+' 金币，明天第一笔多得 '+q.tomorrowBonus+' 金币。</p>':'<p>暂时没有适合装车的货。可以先收菜，或换一种装法。</p>')+
        controls(inTown?btn('haulReturn','回家再装货'):btn('packLook','按这张货单装','primary',chosen,!q.qty),btn('haul','自己挑货'))+
        '<p>'+tip+'</p>'+controls(btn('tomorrowField','田地怎么排','primary'),btn('haulGear','升级运具'),btn('hopes','看计划'),btn('ledger','查账','sub'))+
        '<small>只算现货和当前这辆车。试算不改货单，到镇上后货物按出发时锁定。</small>','wide-page');
    }
    function packLook(mode){
      const s=state(),q=load(s,mode);if(!q?.qty)return;
      show('packLook','要换成这张货单吗？','<p>'+list(q.pack)+'</p><p>这会替换原货单。以后按这张单子装车，不够的位置会空着。随时可以再改为自动。</p>'+
        controls(back(),btn('setLook','确定换单','primary',mode)));
    }
    function setLook(mode){
      if(!apply(state(),mode)){outlook();flash('库存有变化，先看看新货单吧。');return}
      sync();ui.close();flash('货单已经换好。可以去镇上了。');
    }
    function tomorrowField(arg){
      const s=state();if(arg)watered=arg==='wet';
      const f=fields(s,watered);
      const rows=f.candidates.sort((a,b)=>b.value-a.value).map(q=>{
        const {k,minutes,day,hour,value,net,seed}=q;
        return '<div class="row">'+item(k)+'<div class="desc">'+label(k)+' · 有 '+q.owned+' 包种子<small>'+
          (day===s.day?'今天':'明天')+' '+hour+' 熟，现实还需'+F.realTime(minutes)+'<br>种子 '+seed+' 金币 · 熟时卖净得 '+net+' 金币</small></div><b>明天 '+word(value)+'</b></div>';
      }).join('');
      show('tomorrowField','给明天留几畦', '<p>小院和草甸共 '+(s.yardPlots+s.cleared)+' 畦，空着 '+f.free+' 畦，已熟 '+f.picked+' 畦。累计收了 '+s.harvests+' 畦，现在每畦通常收 '+f.yieldPerPlot+' 份。</p>'+
        (s.weather==='rain'?'<p>今天的雨雪会替你浇水。</p>':controls(btn('tomorrowField','浇好水',watered?'primary':'soft','wet'),btn('tomorrowField','不浇水',watered?'soft':'primary','dry')))+
        rows+'<p>每畦按现在的产量单独卖一笔，扣掉今天买一包种子的钱。今天按下一笔、明天按第一笔计算加成。熟练后增产、饱腹多收和跨日降雨都没算进去。</p>'+
        '<p>累计收满 12 畦后，每畦能收 10 份。比如种胡萝卜，5 畦 × 3 轮 × 10 份 = 150 份。想晚些再收也行，熟了会等你。</p>'+
        '<details><summary>小储物箱和大背篓怎么装下三轮收成？</summary>'+
        '<p>从空箱开始，每次整篓卖 30 份。第一轮收完卖一篓，箱里还剩 20 份。第二轮先收 4 畦，卖一篓腾出位置，再收最后一畦，卖一篓。第三轮收完正好两篓。</p>'+
        '<p>这样共卖 5 笔。加成用完也能按原价继续卖，想留到明天也行。</p></details>'+
        controls(btn('travel','去小院','primary','yard'),btn('travel','去草甸','soft','meadow'),btn('gear','用工具'),back()),'wide-page');
    }
    return {outlook,packLook,setLook,tomorrowField};
  }
  window.Outlook={load,apply,fields,book};
})();

;
// 参观时只读自己的存档。图鉴、路牌和场景中的可点物件都用同一组条目。
(() => {
  'use strict';
  const F=window.Farm,H=window.Hearth,U=window.Tiers,R=window.Ranch,M=window.Workshop,
    X=window.Works,G=window.Garden,B=window.Wheat,T=window.Terrace,P=window.Hopes;
  const sections={
    cottage:'窗边小屋',yard:'我的小院',meadow:'屋后草甸',wheat:'金穗麦坡',terrace:'云上梯田',
    ranch:'风车牧场',street:'工坊街',works:'山麓工场',garden:'山坡花园',wood:'松影林',
    brook:'白桦溪桥',lake:'星镜湖',coast:'白帆渡口',village:'钟楼小镇',kingdom:'国王城堡',throne:'王座大厅'
  };
  const groups=['全部','田地','房屋','牧场','工坊','工具','花园','王城'];
  const own=(a,k)=>Object.prototype.hasOwnProperty.call(a,k);
  const unit=(k,n)=>M.labels[k]+' × '+n;
  const pack=a=>Object.entries(a).map(([k,n])=>unit(k,n)).join('，');
  const itemKey=id=>R.buildings.includes(id)?'castle-'+id:M.buildings.includes(id)?'shop-'+id:'home-'+id;
  const home={cottage:'cottage',coop:'ranch',sty:'ranch',boathouse:'lake',garden:'garden'};
  function site(id){
    if(R.buildings.includes(id))return 'ranch';
    if(M.buildings.includes(id))return 'street';
    return H.items[id]?.place||home[id];
  }
  function key(place,kind,arg,street=false,sample){
    const i=Number(arg);
    switch(kind){
      case 'plot':return Number.isInteger(i)&&i>=0&&i<10?(i<6?'yard-'+(i+1):'meadow-'+(i-5)):'';
      case 'field':return T.fields[i]?'terrace-'+i:'';
      case 'furrow':return B.rows[i]?'wheat-'+i:'';
      case 'building':case 'castlePlan':case 'shopfront':case 'improve':
        return U.ids.includes(arg)?itemKey(arg):'';
      case 'herd':{
        const who=sample&&R.find(sample,i);
        return who?'pen-'+who.kind:'';
      }
      case 'pen':return R.ids.includes(arg)?'pen-'+arg:'';
      case 'pasture':return ['cow','sheep','cat'].includes(arg)?'pasture-'+arg:'';
      case 'worksSite':case 'worksPlan':return X.ids.includes(arg)?'works-'+arg:'';
      case 'gardenItem':return G.ids.includes(arg)?'gift-'+arg:'';
      case 'gear':case 'gearPlan':return 'gear-'+(Gear.ids.includes(arg)?arg:'can');
      case 'fish':case 'pier':return own(Angling.spots,arg)?'pier-'+arg:'';
      case 'shop':return arg==='livestock'?'pen-hen':arg==='build'?'home-kennel':'haul';
      case 'sit':return place==='lake'?'home-boathouse':place==='wood'?'gear-rod':'home-cottage';
      case 'ranch':return street?'shop-bakery':'pen-cow';
      case 'find':return place==='wood'?'gear-rod':'store';
      case 'talk':return place==='throne'?'throne':place==='lake'?'shore':'';
      case 'photo':return place==='throne'?'throne':'';
      default:{
        const aliases={
        garden:'garden-tree',treeBook:'garden-tree',wild:'gift-easel',lake:'home-boathouse',boatRide:'shore',
        sailing:'sea-sail',tide:'sea-pool',balcony:'sea-inn',beach:'sea-inn',rare:'sea-pals',rareCare:'sea-pals',hunting:'tracks',
        stargaze:'stars',crown:'crown',royalHall:'throne',castle:'castle-hall',street:'shop-bakery',
        mill:'castle-windmill',workshop:'shop-bakery',works:'works-lumberyard',warehouse:'store',haul:'haul',
        bed:'home-cottage',table:'home-cottage',mail:'home-cottage',cook:'home-cottage',
        coop:'pen-hen',pig:'pen-pig',clock:'haul',
        terrace:'terrace-0',wheat:'wheat-0',story:'bridge'
        };
        return own(aliases,kind)?aliases[kind]:'';
      }
    }
  }
  // 图鉴中的每个计划指向整件目标。报价与回家入口则取第一步未完成的工程。
  function items(s){
    const all=[];
    function add(key,place,category,icon,title,level,max,mine,king,go,plan='',extra={}){
      const complete=level>=max;
      const q={key,place,icon,title,category,level,max,complete,mine,king,go,
        plan:complete?'':plan,next:'',cost:{},needs:[],description:'',...extra};
      if(q.plan&&P.catalog[q.plan]){
        const path=P.total(s,[{key:q.plan}]).steps;
        if(path.length){
          q.next=path[0];
          const first=P.progress(s,q.next);
          q.cost=Object.fromEntries(first.items.map(a=>[a.id,a.n]));
          q.needs=first.req.filter(a=>a.have<a.need).map(a=>a.detail||a.what+' '+a.have+' / '+a.need);
          q.go=first.q.go;
        }
      }
      all.push(q);
    }
    for(let i=0;i<10;i++){
      const yard=i<6,place=yard?'yard':'meadow',n=yard?i+1:i-5,id=place+'-'+n,p=s.plots[i];
      const opened=n<=(yard?s.yardPlots:s.cleared);
      const mine=!opened?'还没翻土':!p?'空着，可以播种':F.data[p.id].name+(F.ripe(p)?'熟了':p.watered?' · 已浇水':' · 正在长');
      add(id,place,1,p?.id||F.crops[i%F.crops.length],(yard?'小院':'草甸')+'第 '+n+' 畦',+opened,1,
        mine+(opened?' · 每畦通常收 '+F.cropYield(s)+' 份':''),'累计收满 12 畦后，每畦收 10 份。吃饱后多 1 份。',['travel',place],id,
        {description:yard?'院里从三畦起步，可以开到六畦。':'草甸能再开四畦，和小院分开开荒。'});
    }
    T.fields.forEach((f,i)=>{
      const id='terrace-'+i,opened=T.opened(s,i),crop=T.crops[T.ids[i]];
      const beds=s.terrace.rows[i].map(p=>p?T.crops[p.id].name+(T.stage(s,p)===3?'已熟':''):'空地');
      add(id,'terrace',1,T.ids[i],f.name,+opened,1,opened?beds.join('、'):'还未开垦',
        '两处种植位。每株收 2 份，浇水后收 3 份。',['field',i],id,
        {description:'这里能买到'+crop.name+'种子。种下 '+crop.days+' 个谷中日成熟，收获后留种。'});
    });
    B.rows.forEach((f,i)=>{
      const id='wheat-'+i,n=B.stage(s,i),p=s.wheat.plots[i].plant;
      const word=n<0?n===-2?'还没清草':'正在歇土 · '+F.realTime(B.remaining(s,i)):
        n===0?'等你撒麦种':B.types[p.id].name+(n===3?'可以收割了':' · 还要'+F.realTime(B.remaining(s,i)));
      add(id,'wheat',1,'wheat',f.name,+(n>=0),1,word,
        '早熟麦 2 天收 5 份，长穗麦 5 天收 13 份。',['furrow',i],id,
        {description:'拔草和扶穗各多收 1 份。每茬收好后，麦种留在这一垄。'});
    });
    for(const id of U.ids){
      const q=U.plans[id],level=U.level(s,id),station=M.stations.includes(id);
      const title=id==='sty'?'牧场猪窝':id==='coop'?'牧场鸡舍':q.name;
      const describe=(n,royal=false)=>{
        if(!n)return id==='windmill'?'还在用手磨':'还未建造';
        const result=U.bonus(id,n);
        if(R.buildings.includes(id))for(const [k,v] of Object.entries(R.plans[id].reward))result[k]=(result[k]||0)+v;
        const gift=pack(result);
        const shop=station?(royal?'最高可排 9 批':'可排 '+M.capacity(s,id)+' 批')+'，修缮缩短工时 '+(n-1)*10+'%。':'';
        return n+' 级。'+shop+(gift?'每天可领'+gift+'。':'下一次修缮会有新礼物。');
      };
      add(itemKey(id),site(id),M.buildings.includes(id)?4:2,q.icon,title,level,4,describe(level),describe(4,true),
        ['improve',id],'tier-'+id+'-4',{description:q.text+(station?' 订单印章还会影响排队位置和新批次工时。':'')});
    }
    for(const id of R.ids){
      const a=R.animals[id],n=R.level(s,id),extra=R.herd(s,id),resident=R.residents(s,id).length;
      const grown=extra.filter(b=>R.grown(s,b)).length;
      const cadence=a.period===1?'每天':'每 '+a.period+' 天';
      add('pen-'+id,'ranch',3,id+'House',a.house+' · 领养位',n,5,
        n?'已领养 '+extra.length+' / '+R.capacity(s,id)+' 只，长大 '+grown+' 只。':'还没加盖领养位。',
        '可领养 10 只。全部长大后，'+cadence+'可收 10 份'+M.labels[a.product]+'。',
        ['pen',id],'pen-'+id+'-5',{description:(resident?'你家还有 '+resident+' 只常住伙伴，不占领养位。':'')+
          a.baby+'过 '+a.days+' 个清晨长大。加餐能提早一天，收成最多存三轮。'});
    }
    for(const [id,name,icon,place,price,benefit] of [
      ['cat','窗边橘猫','cat','cottage',0,'窝在拼布被上等你回来。'],
      ['sheep','草甸绵羊','sheep','meadow',36,'每三个清晨剪一次羊毛。'],
      ['cow','草甸奶牛','cow','meadow',52,'每天挤两瓶奶，加餐后多一瓶。']
    ]){
      const has=!!s.pasture[id];
      add('pasture-'+id,place,3,icon,name,+has,1,has?'已接回家':'还没接回来',benefit,['pasture',id],'',
        {cost:!has&&price?{coins:price}:{},description:'在钟楼小镇的禽畜集接回家。'});
    }
    for(const id of X.ids){
      const n=X.level(s,id),q=X.plans[id],product=M.labels[q.product],rate=q.rates.at(-1);
      add('works-'+id,'works',4,id,q.name,n,q.rates.length,
        !n?'还没开工':n+' 级。每天 '+X.output(s,id)+' 份'+product+'，可领 '+X.ready(s,id)+' / '+X.capacity(s,id)+' 份。',
        '常规日产 '+rate+' 份'+product+'，雇工时 '+2*rate+' 份，能存 '+3*rate+' 份。',
        ['worksSite',id],'works-'+id+'-'+q.rates.length,{description:q.text+' 工场放满时，帮工计时暂停。领走建材后按剩余工时继续。'});
    }
    for(const k of Gear.ids){
      const n=Gear.level(s,k),q=Gear.tools[k],high={...s,gear:{...s.gear,[k]:4}};
      const detail=a=>k==='rod'?'鱼线张力增长减慢 '+Gear.ease(a)+'%。':'一次'+q.verb+' '+Gear.capacity(a,k)+' 畦。';
      add('gear-'+k,k==='rod'?'wood':'yard',5,q.icon,q.name,n,4,detail(s),detail(high),['gear',k],'gear-'+k+'-4',
        {description:k==='rod'?'鱼往外冲的时候，记得松线。抛竿不限次数，只有带走的鱼才占名额。':'可以一起照料小院和草甸的普通菜地。'});
    }
    for(const [id,spot] of Object.entries(Angling.spots)){
      const n=Angling.level(s,id),max=Angling.limit({piers:{[id]:4}},id);
      add('pier-'+id,spot.place,5,{dock:'float',bridge:'lure',pool:'fly'}[id],spot.name,n,4,
        '每天可带走 '+Angling.limit(s,id)+' 条，今天还剩 '+Angling.left(s,id)+' 条。',
        '每天能带走 '+max+' 条鱼，珍稀鱼也更常出现。',['pier',id],'pier-'+id+'-4',
        {description:'随时能抛竿。放流不占带走的名额，钓位升级会保留今天已经带走的数量。'});
    }
    for(const [id,place,system,action,title,verb] of [
      ['store','ranch',Warehouse,'warehouse','仓库','能存'],['haul','village',Haul,'haul','赶集运具','一趟装']
    ]){
      const last=system.tiers.at(-1);
      add(id,place,5,last.icon,title,system.level(s),system.tiers.length,
        system.title(s)+' · '+verb+' '+system.capacity(s)+' 份。',last.name+' · '+verb+' '+last.size+' 份。',
        [action],id+'-'+system.tiers.length,{description:id==='store'?'周转区的物资可直接卖或开工用。保管区里的要先取出。':'全谷每天前五笔合计多得 10%，之后仍可照常卖。整车一起卖算一笔。'});
    }
    const age=G.age(s),tree=s.garden;
    const events=[tree.planted,tree.ribbon,tree.first,tree.fruit,tree.opened];
    const nextTree=['给树苗挑个地方','满 3 天可以系布带','满 '+G.flowerAge+' 天看花','满 '+G.fruitAge+' 天摘苹果','满 '+G.year+' 天读信'][events.findIndex(v=>!v)];
    add('garden-tree','garden',6,'blossom','苹果树的年轮',events.filter(Boolean).length,5,
      (age<0?'': '树龄 '+age+' 天。')+(nextTree||'读过树下的信了。'),'每天摘两颗苹果，树下亮着一串小灯。',['garden'],
      !tree.planted?'home-garden':'',{description:'第一场花会等你。晚些来，也能把信拆开。'});
    for(const id of G.ids){
      const a=G.paths[id],n=tree.pages[id],goals=G.milestones(s,id)[n]||[];
      add('gift-'+id,'garden',6,id,a.gift,n,3,'已读 '+n+' / 3 封信。'+(n?a.use:''),a.extra+' 称呼「'+a.honor+'」。',
        ['wish',id],'',{description:a.title,needs:goals.length?[goals.map(o=>o.label+' '+o.n+' / '+o.target).join(' 或 ')]:[]});
    }
    add('bridge','brook',2,'lantern','白桦桥灯',+Friends.lit(s),1,Friends.lit(s)?'桥灯已经亮过':'桥灯还没点亮',
      '每天入夜后都有灯光照路。',['story'],'',{description:'交木料，做过苹果派，钓过晚霞鱼。谷里 19:45 到次日 05:00 可邀约点灯。',
        cost:s.flags.includes('timber')?{}:{wood:5}});
    const stage=Lake.stage(s);
    add('shore','lake',6,'boat','湖岸与星光晚会',stage,6,Lake.title(s),'木栏、长桌、灯和彩旗都已备好。',['lake'],'',
      {description:'邻居的四张纸条各有几种完成方式。每天 20:30 至次日 05:00 能请朋友来坐。'});
    add('stars','lake',6,'scope','四季星图',Stargaze.count(s),Stargaze.total,'连好 '+Stargaze.count(s)+' 幅星图。','四季的星星都收进了画册。',['stargaze'],'',
      {description:'白天也能翻看。跟着金圈，从一颗星连到下一颗。'});
    const tide=Tide.count(s),marks=Sailing.count(s),pals=Rare.count(s),pictures=Hunting.count(s);
    add('sea-sail','coast',6,'boat','白帆航印',marks,3,'已收集 '+marks+' 枚航印。','从燕尾礁一直航行到晚灯岛。',['sailing'],'',
      {description:'点水面或红旗掌舵。到鲸背湾，停一会儿看鲸鱼。'});
    add('sea-pool','coast',6,'shell','潮池图鉴',tide,12,'画下了 '+tide+' 种。','三片潮池都找过了。',['tide'],'',
      {description:'点水泡和闪光处。每个潮池都有一种可以带走的空壳。'});
    add('sea-inn','coast',6,'house','海景旅店',+!!s.coast.stay,1,s.coast.stay?'已看过晚霞。':'还没住过。','阳台上有一张看海的桌子。',['balcony']);
    add('sea-pals','coast',3,'cria','稀有伙伴',pals,6,'认识了 '+pals+' 位。','六位伙伴都安了家。',['rare','sea'],'',
      {description:'陆地从第一回收菜开始，海边从第一张潮池小画开始。'});
    add('tracks','wood',6,'compass','林间相册',pictures,12,'拍到了 '+pictures+' 张。','收齐三种动物的四季照片。',['hunting'],'',
      {description:'看足迹，选好位置。相机可以一直用。'});
    const built=Crown.found(s),i=s.crown.parts.length,n=built?7:i,days=i*5;
    const req=built?[]:Crown.goals(s,i).filter(([,v,need])=>v<need).map(([name,v,need])=>name+' '+v+' / '+need);
    if(!built&&Crown.remain(s,i)>0)req.push('需要住满 '+days+' 个现实日。还要'+F.realTime(Crown.remain(s,i)/F.minuteMs)+'。');
    add('crown','kingdom',7,'palace','国王城堡',n,7,built?'城门已经打开。':'下一步 · '+Crown.plans[i][0],
      '完成六道工程，打开最后一道门。',['crown',Math.min(i,6)],'',
      {description:'从自己的王城手记开始计时。至少住满 30 个现实日，备齐条件和材料才能落成。',needs:req,cost:built?{}:Crown.cost(i)});
    add('throne','throne',7,'crown','王座大厅',+built,1,built?'已开放':'随王城一起开放','给窗边换色，请四位朋友赴宴。',
      built?['royalHall']:['crown'],'',{description:'在国王的家参观，不会改变自己庄园的工期。'});
    return all;
  }
  const meter=q=>'<span class="kg-meter">'+Array.from({length:q.max},(_,i)=>'<i'+(i<q.level?' class="on"':'')+'></i>').join('')+'</span>';
  const count=q=>q.max===1?q.complete?'已有':'尚未开放':q.level+' / '+q.max;
  const p=t=>'<p>'+t+'</p>';
  const small=t=>'<small>'+t+'</small>';
  function controls(g){
    const handlers=[];
    function button(act,label,fn,cls='soft',id=''){
      const i=handlers.push(fn)-1;
      return '<button class="'+cls+'" type="button" data-kg="'+act+'" data-kg-key="'+id+'" data-kg-no="'+i+'">'+label+'</button>';
    }
    function show(page,title,body){
      g.show(page,title,'<div class="kg-root">'+body+'</div>','wide-page king-guide-page');
      const panel=g.$('#panel'),root=panel.querySelector('.kg-root');
      panel.scrollTop=0;
      // 仅委托给本页显式注册的按钮。不会把参观时的点击送进实景种植、支付或领取流程。
      root.addEventListener('click',e=>{
        const el=e.target.closest('button[data-kg-no]');
        if(!el||!root.contains(el)||el.disabled)return;
        e.preventDefault();e.stopPropagation();
        const run=handlers[+el.dataset.kgNo];if(run)return run();
      });
    }
    return {button,show};
  }
  function leave(g,then){
    const result=g.leaveTour();
    if(result?.then)return result.then(then);
    return then();
  }
  function goHome(g,route){
    return leave(g,()=>g.action(route[0],route[1]??''));
  }
  const view=(g,b,place)=>b('visit',g.item('atlas')+'去看实景',()=>g.visit(place),'soft',place);
  function list(g,place='all',group=0,unfinished=false){
    const {button:b,show}=controls(g),{item,html}=g;
    if(!own(sections,place))place='all';
    if(!Number.isInteger(group)||!groups[group])group=0;
    const all=items(g.s),local=all.filter(q=>place==='all'||q.place===place);
    const selected=local.filter(q=>(!group||q.category===group)&&(!unfinished||!q.complete));
    const done=local.filter(q=>q.complete).length;
    const intro='<div class="kg-overview">'+item(place==='all'?'palace':local[0]?.icon||'atlas')+'<div><b>'+
      (place==='all'?'我的庄园和国王的家':sections[place])+'</b>'+small('已达到展示进度 '+done+' / '+local.length+' 项。点一项看下一步。')+'</div></div>';
    const browse=place==='all'?b('map','回总图',()=>g.kingsHome(),'sub'):
      b('list','对照所有',()=>list(g),'sub')+view(g,b,place);
    const nav=groups.map((title,i)=>{
      const n=local.filter(q=>!i||q.category===i).length;
      if(!n)return '';
      return b('filter',title,()=>list(g,place,i,unfinished),'kg-tab'+(group===i?' on':''),i);
    }).join('');
    const body=Object.entries(sections).map(([id,title])=>{
      const rows=selected.filter(q=>q.place===id);
      if(!rows.length)return '';
      const heading='<div class="kg-area"><b>'+title+'</b>'+b('visit','去参观 ›',()=>g.visit(id),'sub',id)+'</div>';
      const cards=rows.map(q=>{
        const progress='<span class="kg-dot">'+count(q)+'</span>';
        return b('open',item(q.icon)+'<span><b>'+html(q.title)+'</b>'+meter(q)+small(progress)+'</span>',()=>{
          const scroll=g.$('#panel').scrollTop;
          open(g,q.key,()=>{list(g,place,group,unfinished);g.$('#panel').scrollTop=scroll});
        },'kg-card'+(q.complete?' done':''),q.key);
      }).join('');
      return heading+'<div class="kg-grid">'+cards+'</div>';
    }).join('');
    show('kingList','庄园对照册',intro+'<div class="kg-tabs">'+nav+'</div><div class="kg-tools">'+
      b('pending',unfinished?'显示全部':'只看没完成的',()=>list(g,place,group,!unfinished),'soft')+
      browse+'</div>'+(body||p('这一页都做到了。翻翻别的地方吧。'))+
      '<div class="controls">'+b('map','回到总图',()=>g.kingsHome())+'</div>');
  }
  function routeFor(s,id){
    const depots={wood:'lumberyard',stone:'quarry',brick:'kiln',beam:'sawmill'};
    const sources={
      coins:['交订单','orderBoard'],wheat:['收小麦','wheat'],egg:['鸡舍','pen','hen'],duckEgg:['鸭舍','pen','duck'],
      wool:['羊圈','pen','sheep'],milk:['牛棚','pen','cow'],honey:['蜂箱','travel','meadow'],
      shell:['溪桥','travel','brook'],daisies:['草甸','travel','meadow'],apple:['摘苹果','travel','meadow'],
      berry:['松影林','travel','wood'],mint:['松影林','travel','wood'],flour:['磨面','mill'],grain:['磨饲料','mill']
    };
    if(depots[id])return [X.plans[depots[id]].name,'worksSite',depots[id]];
    if(T.ids.includes(id))return ['去梯田','terrace'];
    if(M.products.includes(id)){
      const site=Object.values(M.recipes).find(q=>q.out[id])?.site;
      if(site)return [M.plans[site]?.name||'去工坊','shopfront',site];
    }
    return sources[id]||['去小院','travel','yard'];
  }
  function requirements(g,b,q){
    const s=g.s;
    const rows=Object.entries(q.cost).filter(([,n])=>n>0).map(([k,n])=>{
      const have=M.amount(s,k),stock=(s.warehouse.stock[k]||0)+(k==='wool'?s.warehouse.stock.fleece:0);
      const gap=Math.max(0,n-have-stock),take=Math.min(stock,Math.max(0,n-have));
      const [title,act,arg]=routeFor(s,k);
      const link=gap?b('source',title,()=>goHome(g,[act,arg]),'soft',k):
        take?b('source','去取料',()=>goHome(g,['warehouse']),'soft',k):'<em>齐了</em>';
      return '<div class="kg-row">'+g.item(k==='coins'?'coin':k)+'<span><b>'+unit(k,n)+'</b>'+
        small('可用 '+have+(stock?' · 保管区 '+stock:'')+(gap?' · 还需准备 '+gap:''))+'</span>'+link+'</div>';
    }).join('');
    const conditions=q.needs.map(t=>'<li>'+g.html(t)+'</li>').join('');
    const next=q.next?P.catalog[q.next].title:'回家后可以做的事';
    if(q.complete)return '<div class="kg-achieved">这一项，你的庄园也做到了。</div>';
    return '<div class="kg-step"><b>下一步 · '+g.html(next)+'</b>'+
      (conditions?'<ul>'+conditions+'</ul>':'')+rows+
      (rows?small('只列下一步用量。可用量已含周转区，不含留菜。保管区的物资需先取出。'):'')+'</div>';
  }
  function confirmPlan(g,q,returnTo,replace=''){
    const {button:b,show}=controls(g),{controls:bar,html,item}=g;
    const list=P.entries(g.s),plan=P.catalog[q.plan];
    const previous=list.find(e=>e.key===replace);
    const back=()=>b('cancel','再想想',returnTo);
    const title='<div class="kg-plan">'+item(q.icon)+'<b>'+html(plan.title)+'</b></div>';
    if(list.length>=P.limit&&!previous){
      const choices=list.map(e=>b('replace',item(P.catalog[e.key].pic)+html(P.catalog[e.key].title),
        ()=>confirmPlan(g,q,returnTo,e.key),'kg-replace',e.key)).join('');
      show('kingPlan','替换哪一件？',title+p('五件计划已经写满。先挑一件，确认后再替换。')+choices+bar(back()));return;
    }
    const text=previous?'用这件事替换「'+html(P.catalog[previous.key].title)+'」。':'把它放在自己计划的第 '+(list.length+1)+' 位。';
    let busy=false;
    function confirm(){
      if(busy)return;busy=true;
      return leave(g,()=>{
        const current=items(g.s).find(entry=>entry.key===q.key);
        if(!current||current.plan!==q.plan||!P.addPlan(g.s,q.plan,replace)){
          g.action('hopes');g.flash('计划已经变化，回来再选一次吧。');return;
        }
        g.sync();g.action('hopeShow',q.plan);
      });
    }
    show('kingPlan','写进我的计划？',title+p(text)+p('确认后结束参观，回到自己的庄园。这里只记下心愿，不花钱、不扣材料。')+
      bar(back(),b('confirm',previous?'确认替换':'确认加入',confirm,'primary',q.plan)));
  }
  function open(g,id,previous){
    const q=items(g.s).find(entry=>entry.key===id);
    if(!q)return list(g);
    const {button:b,show}=controls(g),{item,html,controls:bar}=g;
    const top='<div class="kg-title">'+item(q.icon)+'<div><b>'+sections[q.place]+' · '+groups[q.category]+'</b>'+
      small('我的进度　'+count(q))+meter(q)+'</div></div>';
    const comparison='<div class="kg-compare"><div><b>我的庄园</b>'+p(html(q.mine))+'</div>'+
      '<div><b>国王的家</b>'+p(html(q.king))+'</div></div>';
    const back=previous||(()=>list(g,q.place));
    const planned=P.entries(g.s).some(e=>e.key===q.plan);
    const plan=!q.plan?'':planned?b('homePlan','回家看这项计划',()=>goHome(g,['hopeShow',q.plan])):
      b('plan','加入我的计划',()=>confirmPlan(g,q,()=>open(g,id,previous)),'primary',q.plan);
    const home=b('home',q.complete?'回家看看':'回家看下一步',()=>goHome(g,q.go),plan?'soft':'primary',q.key);
    show('kingGuide',q.title,top+comparison+(q.description?p(html(q.description)):'')+bar(plan,home)+
      requirements(g,b,q)+bar(view(g,b,q.place),b('list',previous?'返回清单':'本地清单',back,'sub'),b('map','回总图',()=>g.kingsHome(),'sub'))+
      small('参观不会带走物资。点材料去找来源时，会先回到自己的庄园。'));
  }
  window.KingGuide={items,key,sections,groups,open,list};
})();

;
// 国王的家是一套临时绘图数据。参观时沿用主场景的人物、镜头和寻路，不把它交给玩家的背篓、存档或联机模块。
(() => {
  'use strict';
  const F=window.Farm;
  const places=['cottage','yard','meadow','wheat','terrace','ranch','street','works','garden','wood','brook','lake','coast','village','kingdom','throne'];
  const seasons=['夏','秋','冬','春'],days=[184,191,199,206],hours=[['晨光',420],['午后',930],['落日',1095],['星夜',1275]];
  const title=k=>k==='street'?'工坊街':Valley.places[k].title;
  const name=k=>k==='street'?'ranch':k;
  const minuteOf=m=>Math.max(0,Math.min(1439,Number.isFinite(m)?Math.floor(m):930));
  const isSeason=k=>Number.isInteger(k)&&k>=0&&k<4;
  function lights(s,street){
    const dusk=s.minute>=1080||s.minute<300;
    s.festivalDay=s.place==='brook'?s.day:0;
    s.crown.feast=s.place==='throne'?s.day:0;
    s.garden.host=s.place==='garden'&&dusk?s.day:0;
    s.ranch.host=s.place==='ranch'&&!street&&dusk?s.day:0;
    s.lake.host=s.place==='lake'&&Lake.evening(s)?s.day:0;
  }
  function sample(place='yard',season=0,minute=930){
    if(!places.includes(place)||!isSeason(season))throw Error('没有这幅参观画面。');
    const s=F.create('girl','艾拉','六月'),site=name(place);
    // 只借用字段形状。特意用存档校验拒绝的版本，王城计时和城门解锁标志仍保持新档初值。
    Object.assign(s,{v:0,demo:true,place:site,day:days[season],minute:minuteOf(minute),weather:'sun',
      yardPlots:6,cleared:4,decor:3,hens:4,chicks:[2],sty:true,pig:4,eggs:15,carry:true,wandering:true,
      piers:{dock:4,bridge:4,pool:4},
      flags:['timber','bridgeLights'],buildings:Hearth.ids.slice(),keepsakes:[1,8,16,23],delights:['wreath']});
    [s.x,s.y]=Valley.places[site].start;
    s.plots=['tomato','carrot','strawberry','cabbage','maize','tomato','maize','strawberry','carrot','cabbage']
      .map(id=>({id,age:F.data[id].time,watered:true}));
    Object.assign(s.pasture,{cat:2,cow:3,sheep:4});
    Object.assign(s.granary,{hen:['maize','grain'],pig:['carrot','grain'],stock:12});
    s.terrace.open=6;
    s.terrace.rows=Terrace.ids.map(id=>[0,1].map(()=>({id,day:1,minute:390,watered:true})));
    s.wheat.plots=Wheat.rows.map((f,i)=>({start:0,tilled:1440,cuts:4,
      plant:{id:i%2?'early':'late',at:2880,weed:true,tie:true}}));
    s.wheat.grain=36;s.wheat.brought=200;
    Object.assign(s.garden,{name:'晚风花园',planted:1,first:10,bloom:s.day,fruit:23,opened:45,ribbon:'rose',
      layout:['seat','border','lamppost','easel','feast','springPool'],hare:[2,9,17,24],deer:[3,10,18,25]});
    for(const k of Garden.ids)s.garden.pages[k]=3;
    Object.assign(s.lake,{opened:1,work:Lake.jobs.map((q,i)=>({day:i+2,method:'walk',choice:[0,1,2,0][i]})),nights:[6,8,16,23]});
    s.coast.stay=1;s.sailing.marks=3;
    if(window.Rare)for(const k of Rare.ids)s.rare[k].since=1;
    Object.assign(s.tide,{marks:[15,15,15],bell:1});
    for(const q of Stargaze.charts)s.stars.marks[q.id]=q.points.length;
    s.warehouse.level=Warehouse.tiers.length;s.haul.level=Haul.tiers.length;
    for(const k of Gear.ids)s.gear[k]=4;
    for(const k of Tiers.ids)s.tiers.extra[k]=3;
    for(const k of Workshop.buildings)s.workshop.opened[k]=2;
    for(const k of Workshop.orderIds)s.workshop.delivered[k]=5;
    s.workshop.stock.royalcake=1;
    Object.assign(s.ranch,{name:'晴风堡',flag:'wheat',slots:['windmill','inn','tower','hall','glass','chapel'],firstHen:true});
    for(const kind of Ranch.ids){
      s.ranch.pens[kind]=5;
      for(let i=0;i<Ranch.capacity(s,kind);i++){
        const id=++s.ranch.serial;
        s.ranch.animals.push({id,kind,name:Ranch.animals[kind].names[i],born:i<8?2:s.day,bonus:0,fed:0,first:0,last:0});
      }
    }
    const yesterday=(s.day-2)*1440+s.minute;
    for(const k of Works.ids)Object.assign(s.works[k],{level:4,at:yesterday,stock:0,contract:{from:yesterday,days:7,tier:4}});
    s.crown.trim='gold';
    lights(s,place==='street');
    return s;
  }

  let tour=null;
  const active=()=>!!tour;
  function pose(){
    if(!tour)return null;
    const {place,season,minute,demo,loading}=tour;
    return {place,street:place==='street',season,minute,x:demo?.x,y:demo?.y,zoom:Scene.zoom,loading};
  }
  const modal=()=>!document.querySelector('#modal').hidden;
  function clearInput(t){
    t.keys.clear();t.pointers.clear();t.last=0;t.drag=false;
  }
  function updateClock(t){
    t.node.querySelector('[data-tour="sky"]').textContent=seasons[t.season]+' · '+F.hour(t.minute);
    t.node.querySelector('input').value=t.minute;
    t.node.querySelectorAll('[data-tour="season"]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.id===t.season)));
    t.node.querySelectorAll('[data-tour="time"]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.id===t.minute)));
  }
  function moment(t,m){
    if(!t.demo||t.loading)return;
    const s=t.demo;
    t.minute=s.minute=minuteOf(m);lights(s,t.place==='street');
    Scene.refresh();updateClock(t);Scene.draw();
  }
  async function go(place,season=tour?.season,minute=tour?.minute){
    const t=tour;
    if(!t||!places.includes(place)||!isSeason(season))return false;
    const token=++t.pending,keep=t.demo&&t.place===place;
    clearInput(t);t.loading=true;t.node.classList.add('loading');
    if(modal())t.g.close();
    const model=sample(place,season,minute);
    let ok=false;
    try{ok=await Air.prepare(model)}catch{}
    if(t!==tour||t.pending!==token)return false;
    t.loading=false;t.node.classList.remove('loading');
    if(!ok){
      if(!t.demo)exit();
      t.g.flash('这一页还没画好，稍后再进来看看。');
      return false;
    }
    const old=keep?Scene.position:null,zoom=Scene.zoom;
    if(keep){model.x=t.demo.x;model.y=t.demo.y}
    t.place=place;t.demo=model;t.season=season;t.minute=model.minute;
    Scene.setState(model);
    if(place==='street'){Countryside.toggle();Scene.refresh()}
    Scene.quiet(true);
    if(place==='ranch')Countryside.celebrate();
    if(keep)restoreView(t,old,zoom);
    Scene.update(0,{x:0,y:0});Scene.draw();
    t.node.querySelector('.tour-location').textContent=title(place);
    t.node.querySelector('[data-tour="street"]').hidden=!['ranch','street'].includes(place);
    t.node.querySelector('[data-tour="street"]').textContent=place==='street'?'到牧场':'逛工坊';
    updateClock(t);
    return true;
  }
  function restoreView(t,view,zoom){
    const w=t.canvas.clientWidth,h=t.canvas.clientHeight;
    if(!w||!h)return;
    if(zoom>1)Scene.magnify(zoom,w/2,h/2);
    const [x,y,width,height]=Scene.position;
    Scene.pan((x-view[0])*w/width,(y-view[1])*h/height);
  }
  function exit(){
    const t=tour;if(!t)return;
    tour=null;cancelAnimationFrame(t.frame);clearInput(t);
    for(const remove of t.clean)remove();
    t.node.remove();t.world.classList.remove('touring');
    const player=t.g.s,x=player.x,y=player.y;
    // 场景恢复到原来的玩家对象，不进行旅行、解锁、领取或进度合并。
    Scene.setState(player);
    if(t.oldStreet&&player.place==='ranch'){Countryside.toggle();Scene.refresh()}
    player.x=x;player.y=y;
    restoreView(t,t.oldView,t.oldZoom);
    Scene.draw();t.g.finishTour();
  }
  function animate(t,now){
    if(t!==tour)return;
    if(document.hidden||modal()||t.loading||!t.demo)t.last=0;
    else if(!t.last||now-t.last>=30){
      const dt=Math.min(.12,(now-(t.last||now))/1000),keys=t.keys;t.last=now;
      const down=(a,b)=>Number(keys.has(a)||keys.has(b));
      Scene.update(dt,{x:down('ArrowRight','KeyD')-down('ArrowLeft','KeyA'),y:down('ArrowDown','KeyS')-down('ArrowUp','KeyW')});
      Scene.draw();
    }
    t.frame=requestAnimationFrame(next=>animate(t,next));
  }
  function tap(t,x,y){
    if(!t.options.hidden){t.options.hidden=true;return}
    const [u,v]=Scene.point(x,y),[kind,arg]=Scene.pick(u,v);
    if(kind==='travel'&&places.includes(arg)){go(arg);return}
    if(kind==='street'){go(t.place==='street'?'ranch':'street');return}
    let key=window.KingGuide?.key(t.demo.place,kind,arg,t.place==='street',t.demo);
    if(!key&&t.place==='village'&&Math.abs(u-1310)<208&&v>435&&v<722)key='haul';
    if(!key&&t.place==='kingdom'&&v<515)key='crown';
    if(!key&&t.place==='throne'&&v<565)key='throne';
    if(key){clearInput(t);t.g.compare(key);return}
    if(kind==='dog'){Scene.call();return}
    Scene.go(u,v);
  }
  function inputs(t){
    const {canvas,node}=t,points=t.pointers;
    const on=(target,kind,fn)=>{
      const options={capture:true,passive:false};
      target.addEventListener(kind,fn,options);
      t.clean.push(()=>target.removeEventListener(kind,fn,options));
    };
    const stop=e=>{e.stopImmediatePropagation();e.preventDefault()};
    const gap=()=>{const [a,b]=points.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
    on(canvas,'touchstart',stop);
    on(canvas,'pointerdown',e=>{
      stop(e);if(t.loading||modal())return;
      canvas.setPointerCapture(e.pointerId);
      points.set(e.pointerId,{x:e.clientX,y:e.clientY,u:e.clientX,v:e.clientY});
      t.drag=points.size>1;
      if(points.size===2)t.scale=Scene.zoom/gap();
    });
    on(canvas,'pointermove',e=>{
      const p=points.get(e.pointerId);if(!p)return;
      stop(e);const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
      if(Math.hypot(p.x-p.u,p.y-p.v)>7)t.drag=true;
      if(points.size===2){
        const [a,b]=points.values();Scene.magnify(t.scale*gap(),(a.x+b.x)/2,(a.y+b.y)/2);
      }else if(t.drag)Scene.pan(dx,dy);
    });
    on(canvas,'pointerup',e=>{
      stop(e);if(!points.delete(e.pointerId))return;
      if(!t.drag&&!t.loading&&!modal())tap(t,e.clientX,e.clientY);
    });
    on(canvas,'pointercancel',e=>{points.delete(e.pointerId);t.drag=true});
    on(canvas,'wheel',e=>{stop(e);if(!t.loading&&!modal())Scene.magnify(Scene.zoom*Math.exp(-e.deltaY*.001),e.clientX,e.clientY)});
    on(window,'blur',()=>clearInput(t));
    on(document,'visibilitychange',()=>clearInput(t));
    on(document,'keydown',e=>{
      if(modal())return;
      if(e.key==='Escape'){
        stop(e);if(!t.options.hidden)t.options.hidden=true;else exit();return;
      }
      if(e.target.matches('input'))return;
      if(['KeyA','KeyS','KeyW','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
        t.keys.add(e.code);stop(e);
      }else if(e.code==='KeyM'){stop(e);if(!e.repeat)t.g.kingsHome()}
    });
    on(document,'keyup',e=>t.keys.delete(e.code));
    on(node,'input',e=>{if(e.target.matches('input'))moment(t,+e.target.value)});
    on(node,'click',e=>{
      e.stopPropagation();
      const b=e.target.closest('button[data-tour]');if(!b)return;
      e.preventDefault();clearInput(t);
      const action=b.dataset.tour,id=+b.dataset.id;
      if(action==='exit'){exit();return}
      if(action==='map'){t.g.kingsHome();return}
      if(t.loading)return;
      const i=places.indexOf(t.place);
      if(action==='sky'){t.options.hidden=!t.options.hidden;return}
      if(action==='season'){go(t.place,id);return}
      if(action==='time'){moment(t,id);return}
      t.options.hidden=true;
      if(action==='list')t.g.tourList(t.place);
      if(action==='prev'||action==='next')go(places[(i+places.length+(action==='next'?1:-1))%places.length]);
      if(action==='street')go(t.place==='ranch'?'street':'ranch');
      if(action==='fit')Scene.fit();
      if(action==='closer'||action==='farther')Scene.magnify(Scene.zoom*(action==='closer'?1.28:.78),canvas.clientWidth/2,canvas.clientHeight/2);
    });
  }
  function open(g,place='yard'){
    if(!places.includes(place))return false;
    if(tour)return go(place);
    const world=document.querySelector('#world'),canvas=document.querySelector('#yard');
    const t=tour={world,canvas,node:document.createElement('section'),g,keys:new Set(),pointers:new Map(),clean:[],
      place,season:0,minute:930,oldView:Scene.position,oldZoom:Scene.zoom,oldStreet:Countryside.street,pending:0};
    const b=(key,label,id='',alt='')=>'<button type="button" data-tour="'+key+'" data-id="'+id+'"'+
      (alt?' aria-label="'+alt+'"':'')+'>'+label+'</button>';
    t.node.id='kingTour';t.node.setAttribute('aria-label','参观国王的家');
    t.node.innerHTML='<div class="tour-top"><span class="tour-place"><small>国王的家 · 参观中</small><b class="tour-location">'+title(place)+'</b></span>'+
      '<div>'+b('sky','夏 · 15:30')+b('map','总图')+b('exit','离开')+'</div></div>'+
      '<div class="tour-options" hidden><div>'+seasons.map((v,i)=>b('season',v,i)).join('')+'</div>'+
      '<input aria-label="参观时刻" type="range" min="0" max="1439" value="930">'+
      '<div>'+hours.map(([v,m])=>b('time',v,m)).join('')+'</div><small>只改变参观画面，谷里的钟照常走。</small></div>'+
      '<div class="tour-bottom"><div>'+b('prev','‹','','上一处')+b('next','›','','下一处')+'</div>'+
      '<div class="tour-zoom">'+b('farther','−','','拉远')+b('fit','复位')+b('closer','＋','','拉近')+'</div>'+
      '<div>'+b('street','逛工坊')+b('list','本区对照')+'</div></div>';
    t.options=t.node.querySelector('.tour-options');
    world.classList.add('touring');world.append(t.node);
    t.node.querySelector('[data-tour="street"]').hidden=true;
    inputs(t);
    t.frame=requestAnimationFrame(now=>animate(t,now));
    return go(place);
  }
  window.KingVisit={sample,open,active,exit,go,pose,places};
})();

;
function saleHint(s){
  const n=Haul.left(s);
  return '<p>'+(n?'今天还剩 '+n+' 笔加成，前五笔合计多得 10%。':'今天的加成已用完，可以继续按正常价卖。')+'</p>';
}
(() => {
'use strict';
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const F=Farm, S=Scene, art=Produce, canvas=$('#yard'), panel=$('#panel'), modal=$('#modal');
const paths={
  snow:'<path d="M2 12h20M7 3l10 18M7 21 17 3M4 9l3 3-3 3M20 9l-3 3 3 3M6 6l3 1 2-4M18 6l-3 1-2-4M6 18l3-1 2 4M18 18l-3-1-2 4" stroke="#497d93"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  arrow:'<path d="M3 12h17M13 5l7 7-7 7"/>',
  back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="#a8b680"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  quiet:'<path d="M3 9h4l5-5v16l-5-5H3z"/><path d="M16 9l6 6m0-6-6 6"/>',
  view:'<path d="M2 10V4h7m6 0h7v6M2 15v5h7m6 0h7v-5M5 16l5-6 4 5 2-2 3 3z"/><circle cx="16" cy="8" r="1.4" fill="currentColor"/>',
  sun:'<circle cx="12" cy="12" r="6.3" fill="#fac24b"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5 20 20m0-16-1.5 1.5M5.5 18.5 4 20"/>',
  rain:'<path d="M5 15Q0 14 2 10Q3 7 6 7C8 0 17 1 18 8Q23 8 22 12Q22 15 18 15Z" fill="#b7d0d5" stroke="#52788b"/><path d="M6 18l-1 2m6-2-2 4m8-4-1 2" stroke="#387e9c"/>',
  moon:'<path d="M11 2a10 10 0 1 0 11 12A9 9 0 0 1 11 2" fill="#ffce68"/><path d="M18 3v5m-2.5-2.5h5"/>',
  market:'<g stroke="#754928" stroke-width="1.1"><path d="M4 8v13h16V8" fill="#e8b267"/><path d="M8 12h8v5H8z" fill="#91a371"/><path d="M2 8l3-5h14l3 5v2H2z" fill="#cc7153"/><path d="M8 3 6 8v2h4V8l1-5m3 0 .4 5v2h4V8l-2-5" fill="#fff1ce"/><path d="M3 16h18v2H3z" fill="#fce3a3"/></g>',
  paw:'<g stroke="#784929" stroke-width="1.1" fill="#c5844c"><ellipse cx="4" cy="10" rx="2.2" ry="3" transform="rotate(-20 4 10)"/><ellipse cx="9" cy="6" rx="2.2" ry="3.2"/><ellipse cx="15" cy="6" rx="2.2" ry="3.2"/><ellipse cx="20" cy="10" rx="2.2" ry="3" transform="rotate(20 20 10)"/><path d="M5 16Q12 5 19 16Q22 22 15 21Q12 20 9 21Q2 22 5 16Z"/></g>',
  home:'<g stroke="#6b472c" stroke-width="1.1"><path d="M4 10v11h16V10L12 4Z" fill="#f3c580"/><path d="M15 7V3h3v5" fill="#a67b4c"/><path d="M1 10 12 2l11 8-1 2-10-7-10 7z" fill="#b55735"/><path d="M9 21v-6a3 3 0 0 1 6 0v6Z" fill="#79956a"/><circle cx="12" cy="9" r="1.2" fill="#fff"/></g>'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>';
$$('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
for(let i=0;i<35;i++){
  const b=document.createElement('b'),r=Math.random()*3+1;
  b.style.cssText='left:'+Math.random()*96+'%;top:'+(10+Math.random()*90)+'%;width:'+r+'px;height:'+r+'px;animation-delay:-'+10*Math.random()+'s';
  $('.flecks').append(b);
}
let s=null,mode='title',role='boy',editing=false,viewing=false,selected=-1,stored=null,invalid=false,fileData=null,
  fileLegacy=false,ready=false,sound=true,timer,sleeping=false,saveTicks=0,storageGood=true,stale=false,screen='',prevWeather='',lastClock='',prevName='',prevDog='',time=0;
const pressed=new Set(), keys={x:0,y:0};
const html=x=>String(x).replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
const btn=(id,label,cls='soft',arg='',off=false)=>'<button data-act="'+id+'" data-id="'+arg+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>';
const item=k=>'<canvas data-item="'+k+'"></canvas>';
const controls=(...args)=>'<div class="controls">'+args.join('')+'</div>';
const row=(pic,title,info,end)=>'<div class="row">'+pic+'<div class="desc">'+title+'<small>'+info+'</small></div>'+end+'</div>';
let lastStop=null;
const W=Valley, P=Panels.create({$,icon,html,item,row,btn,controls,show,close,flash,save,travel,way,rest,view,bedAction,previousStop:()=>lastStop,
  sync,beginFishing,tableScene,photo,help,menu,finishTour,prepareTour,worldClock,profile:()=>form(true),getScreen:()=>screen});
let statusAt=0,focusBefore=null,suspended=false,lastPlace='',legacy=false,restGuest=null,bookmark=null;
function pictures(scope=document){
  scope.querySelectorAll('[data-item]').forEach(c=>art.picture(c));
  scope.querySelectorAll('[data-character]').forEach(c=>{
    c.width=190;c.height=380;
    Actors.draw(c.getContext('2d'),c.dataset.character,95,367,350,'idle',c.dataset.character==='girl'?-1:1,0);
  });
}
function flash(msg,length=2200){
  const n=$('#notice');clearTimeout(timer);n.textContent=msg;n.hidden=false;
  timer=setTimeout(()=>n.hidden=true,length);
}
function soundIcon(){
  const e=$('.music');e.innerHTML=icon(sound?'sound':'quiet');e.setAttribute('aria-label',sound?'关闭声音':'开启声音');
}

function load(){
  let old;
  try{
    sound=(localStorage.getItem(F.key+'.audio')??localStorage.getItem(F.coastKey+'.audio')??localStorage.getItem(F.millKey+'.audio')??localStorage.getItem(F.lakeKey+'.audio')??localStorage.getItem(F.gardenKey+'.audio')??localStorage.getItem(F.previousKey+'.audio')??localStorage.getItem(F.legacyKey+'.audio'))!=='0';
    stored=localStorage.getItem(F.key);
    // 只在没有新档时读旧档。新档损坏应进入恢复页，不能用更早的小院覆盖。
    if(stored===null)old=localStorage.getItem(F.coastKey)??localStorage.getItem(F.millKey)??localStorage.getItem(F.lakeKey)??localStorage.getItem(F.gardenKey)??localStorage.getItem(F.previousKey)??localStorage.getItem(F.legacyKey);
  }catch(e){storageGood=false}
  Nature.set(sound);soundIcon();
  if(stored!=null||old!=null){
    try{const raw=JSON.parse(stored??old);s=F.validate(raw);legacy=old?raw.v:0}
    catch(e){invalid=true}
  }
  titleText();
}
function titleText(){
  if(ready)$('#enterText').textContent=invalid?'恢复存档':s?'回到山谷':'走进山谷';
  if(ready)$('#motto').textContent=s?s.name+'，'+s.dog+'在等你。':'愿你在这里，过上自己喜欢的生活。';
}
function save(){
  if(!s||mode!=='play'||invalid||stale)return;
  try{
    if(stored!==localStorage.getItem(F.key)){
      stale=true;flash('另一个窗口更新了存档，请在手册中导出当前进度。',5200);return;
    }
    window.Hopes?.observe(s);Ledger.observe(s);
    const json=JSON.stringify(s);
    localStorage.setItem(F.key,json);stored=json;storageGood=true;saveTicks=0;
  }catch(e){if(storageGood)flash('浏览器未能保存，请用手册导出存档。',4200);storageGood=false}
}
function show(id,title,body,layout=''){
  S.cancelPlots();
  const same=screen===id,top=same?panel.scrollTop:0;
  if(!same&&!stale&&storageGood){clearTimeout(timer);$('#notice').hidden=true}
  if(modal.hidden)focusBefore=document.activeElement;
  screen=id;pressed.clear();modal.hidden=false;
  panel.className=layout;panel.dataset.page=id;
  panel.innerHTML=btn('close',icon('close'),'close')+'<h2>'+html(title)+'</h2>'+body;
  const exit=panel.querySelector('.close');
  exit.setAttribute('aria-label','关闭');
  if(id==='journal')panel.querySelector('.book-jumps').append(exit);
  panel.setAttribute('aria-label',title);pictures(panel);panel.scrollTop=top;
  if(!same)panel.focus({preventScroll:true});
  // 用刚才按下的卡片定位。旋转手机或信件行数变化时，原来的滚动距离未必合适。
  if(id==='journal'&&bookmark){
    const card=$$('#panel [data-act]').find(b=>b.dataset.act===bookmark.act&&b.dataset.id===bookmark.id);
    if(card){
      const header=panel.querySelector('.book-jumps').offsetHeight;
      const offset=Math.min(Math.max(header,bookmark.offset),Math.max(header,panel.clientHeight-card.offsetHeight-10));
      panel.scrollTop+=card.getBoundingClientRect().top-panel.getBoundingClientRect().top-offset;
      card.focus({preventScroll:true});
    }
    bookmark=null;
  }
}
function close(){
  window.Sailing?.leave?.(s);
  if(screen==='dishEnd'&&restGuest)endDinner();
  modal.hidden=true;modal.style.height='';screen='';bookmark=null;panel.replaceChildren();
  if(focusBefore?.isConnected&&focusBefore.matches('button'))focusBefore.focus({preventScroll:true});
  focusBefore=null;time=0;updateHUD();
}
function prepareTour(){
  if(!s||mode!=='play'||sleeping||Fishing.active())return false;
  if(Reunion.active()||Visiting.active()){
    flash('先在伙伴里和朋友道别，再来参观国王的家。',2900);return false;
  }
  if(viewing)setView(false);
  S.stop();pressed.clear();touch.clear();save();
  return true;
}
function finishTour(){
  time=0;pressed.clear();touch.clear();
  worldClock();sync();
}
function sync(){
  if(!s||mode!=='play'||KingVisit.active())return;
  if(!Fishing.active())window.Warehouse?.tidy(s);
  S.refresh();updateHUD();save();if(!Fishing.active())S.draw();
}
async function enter(imported=null){
  const next=imported||s;
  if(sleeping||!next)return;
  sleeping=true;
  const before=Homecoming.before(next);
  const {days}=F.away(next);
  if(imported?fileLegacy:legacy&&legacy<5){Works.start(next);if(window.Ledger)Ledger.start(next)}
  Homecoming.after(next,before);
  const begin=$('.begin');
  begin.disabled=true;$('#enterText').textContent='正在回到山谷…';
  const prepared=await Air.prepare(next);
  begin.disabled=false;titleText();
  if(!prepared){
    sleeping=false;
    flash('这幅画面没能打开。'+(imported?'现有进度没有变化。':'请检查网络后重试。'),4300);return;
  }
  // 先确认新地点能画出来，再替换存档。旧进度和导入预览在此之前都可用。
  if(imported){
    Reunion.leave();Visiting.leave();s=imported;fileData=null;fileLegacy=false;invalid=false;stale=false;legacy=false;
    try{stored=localStorage.getItem(F.key)}catch(e){}
  }
  mode='play';screen='';viewing=false;selected=-1;lastPlace='';lastStop=null;
  $('#title').hidden=true;$('#world').hidden=false;
  pictures($('#hud'));P.bind(s);S.setState(s);setView(false);S.update(0,{x:0,y:0});S.draw();close();
  sleeping=false;sync();Reunion.refresh();
  const migrated=legacy;legacy=false;
  if(location.hash.startsWith('#rush=')){P.actions.rush();return}
  if(location.hash.startsWith('#trip=')){P.actions.guestCard();return}
  if(!storageGood)flash('这里无法自动存档，离开前请导出存档。',4500);
  else if(migrated)flash('原来的存档还在。点上方地名，去白帆渡口撒网吧。',3900);
  else if(Homecoming.headline(s)&&!s.wandering)flash(Homecoming.headline(s)+'。点手记看收获清单。',3200);
  else if(days)flash('欢迎回来。山谷里已经过了 '+days+' 天，收成都在。',3300);
  else if(s.place==='cottage'&&F.dawn(s)){
    Nature.play('morning');flash('早安，'+s.name+'。'+(s.weather==='rain'?'今天不用浇水了。':'窗外传来鸡鸣声。'),2500);
  }else flash('欢迎回来，'+s.name+'。');
}
function home(){
  Reunion.leave();Visiting.leave();Homecoming.clear();save();mode='title';close();$('#title').hidden=false;$('#world').hidden=true;
  $('.music').hidden=false;Nature.weather(false,0);titleText();
}
function form(isEdit){
  editing=isEdit;role=isEdit?s.role:'boy';
  prevName=isEdit?s.name:'';prevDog=isEdit?s.dog:'六一';
  show('profile',isEdit?'我和我的金毛':'谁要搬进小院？',
    '<div class="pieces">'+['boy','girl'].map(k=>btn('role','<canvas data-character="'+k+'"></canvas>'+(k==='boy'?'男孩':'女孩'),'choice'+(role===k?' on':''),k)).join('')+'</div>'+
    '<label class="field">你的名字<input id="yourName" maxlength="10" autocomplete="off" placeholder="小禾" value="'+html(prevName)+'"></label>'+
    '<label class="field"><span><img src="'+Opening.images.liuyi.img.src+'" alt="" class="avatar">金毛的名字</span><input id="dogName" autocomplete="off" maxlength="10" placeholder="六一" value="'+html(prevDog)+'"></label>'+
    btn('confirm',isEdit?'保存更改':'带六一回家','primary wide'));
  $('#dogName').addEventListener('input',()=>{if(!editing)$('[data-act="confirm"]').textContent='带'+F.cleanName($('#dogName').value,'六一')+'回家'});
}
function finishProfile(){
  const name=F.cleanName($('#yourName').value,'小禾'),dog=F.cleanName($('#dogName').value,'六一');
  if(editing){Object.assign(s,{name,dog,role});sync();close();flash('小院里有你，也有'+dog+'。')}
  else{s=F.create(role,name,dog);enter()}
}

function setView(v){
  if(v)S.cancelPlots();
  if(viewing&&!v&&S.restAt==='porch'&&Hearth.unread(s,0))flash('把今晚画在了手记里。',2300);
  viewing=v;S.quiet(v);$('#hud').hidden=v;$('.music').hidden=v;$('.back').hidden=!v;$('.take-photo').hidden=!v;
  if(!v){S.fit();updateHUD()}
}
function view(){close();setView(true);flash('轻点画面，就能回到日常。',1550)}
function rest(id){
  close();S.rest(id);Garden.rest(s);setView(true);save();flash('坐一会儿。轻点画面就能起身。',2100);
}
function endDinner(){
  restGuest=null;S.stop();S.fit();S.refresh();S.draw();
}
function tableScene(guest){
  clearTimeout(timer);$('#notice').hidden=true;
  restGuest=guest||'alone';
  S.rest('table');S.refresh();S.draw();
}
function photo(){
  Postcard.open(P.guide());
}
const defaults={
  yard:['seedBag','种子'],cottage:['pan','做饭'],meadow:['axe','庄园'],brook:['rod','钓鱼'],wood:['rod','钓鱼'],village:['hamper','赶集'],
  coast:['boat','海边'],works:['sawmill','工场'],garden:['blossom','花园'],lake:['boat','船屋'],ranch:['cow','牧场'],terrace:['sunflower','梯田'],wheat:['wheat','麦田'],kingdom:['crown','王城'],throne:['feast','宴会']
};
function updateHUD(){
  if(mode!=='play')return;
  const weather=F.snow(s)?'snow':s.weather==='rain'?'rain':F.night(s)>.52?'moon':'sun';
  if(prevWeather!==weather){$('#sun').innerHTML=icon(weather);prevWeather=weather}
  const set=(q,x)=>{const el=$(q);if(el.textContent!==String(x))el.textContent=x};
  set('#clock',F.clock(s)+' · '+F.skyName(s));set('#today',F.seasonName(s.day)+' · 第 '+s.day+' 天');set('#wallet',s.coins);
  $('#hud').classList.toggle('many',s.day>9||s.coins>999);
  $('#hud').classList.toggle('wealthy',s.coins>99999);
  const count=window.Haul?Haul.count(s):F.ids.reduce((n,k)=>n+F.available(s,k),0);
  const tool=$('.dock [data-act="bag"] canvas');
  if(tool.dataset.item!==Haul.icon(s)){
    tool.dataset.item=Haul.icon(s);art.picture(tool);
    tool.parentElement.childNodes[1].textContent=Haul.level(s)<=2?'背篓':Haul.title(s);
  }
  set('#count',count>99?'99+':count||'');
  const news=P.journalNews();
  set('#mailCount',news.story?'有新信或新画':news.harvest?'有新收获':'');
  $('#mailCount').classList.toggle('harvest',!!news.harvest&&!news.story);
  if(s.place!==lastPlace){
    const [k,n]=defaults[s.place];
    const c=$('#context canvas');c.dataset.item=k;art.picture(c);set('#context b',n);
    $('#where').textContent=W.places[s.place].title;
    $('#world').setAttribute('aria-label',W.places[s.place].title);
    lastPlace=s.place;
  }
  if(s.place==='ranch'){
    set('#context b',Countryside.street?'工坊':'牧场');set('#where',Countryside.street?'工坊街':W.places.ranch.title);
  }
  const tip=s.place==='yard'&&Friends.visitor(s)?'有人来啦':s.place==='brook'&&Friends.ready(s)&&!Friends.lit(s)?'点亮溪桥':
    s.place==='cottage'&&!s.visited.includes('yard')?'和'+s.dog+'出门':
    s.place==='yard'&&!s.harvests&&s.plots.slice(0,6).some(F.ripe)?'摘下红番茄':
    s.place==='village'&&!s.sold&&count?'去卖收成':
    s.place==='wood'&&s.picked===0?'找一找野菇':'';
  set('#tip',s.wandering?'':tip);
  $('#rushQuick').hidden=s.wandering||!(s.place==='village'||s.place==='cottage'&&s.day<=3||s.place==='yard'&&!s.harvests);
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function travel(to,after,byFoot=false){
  if(sleeping||!F.places.includes(to))return;
  if((to==='kingdom'||to==='throne')&&!Crown.found(s)){P.actions.crown();return}
  const from=s.place,firstVisit=!s.visited.includes(to),street=from==='ranch'&&Countryside.street;
  close();S.stop();pressed.clear();setView(false);
  if(to===from&&!byFoot){after?.();return}
  sleeping=true;
  const fade=$('#fade');
  fade.classList.add('crossing');Nature.play(from==='cottage'||to==='cottage'?'door':'seed');
  const [ok]=await Promise.all([Air.prepare(s,to),delay(195)]);
  if(!ok){fade.classList.remove('crossing');sleeping=false;flash('画面还没准备好，稍后可以再来。');return}
  const [x,y]=W.arrival(from,to);
  F.travel(s,to,x,y);
  if(from!==to)lastStop={place:from,street};
  const found=from!==to&&Terrace.discover(s);
  S.setState(s,from);S.update(0,{x:0,y:0});S.draw();
  if(firstVisit&&to==='yard'&&!after&&!s.wandering)S.lookAt(W.plots[0][0]);
  sync();fade.classList.remove('crossing');
  sleeping=false;time=0;
  if(byFoot&&from==='village'&&to==='brook'){
    [s.x,s.y]=W.bridge.at(-1);
    S.trail(W.bridge.slice().reverse(),after);
  }else if(after)after();
  else if(found)flash('路边捡到一包'+Terrace.crops[found].name+'种子，收进梯田手册了。',3100);
  else if(to==='coast'&&firstVisit&&!s.wandering)flash('到了白帆渡口。点「海边」去逛逛。',2400);
  else if(to==='village'&&F.isFair(s))flash('今天赶集，农产和溪鲜每份多卖 2 枚金币。',2800);
  else if(to==='yard'&&Friends.visitor(s))flash(F.friend(s,Friends.visitor(s))+'在门口等你。');
  else if(to==='brook'&&Friends.together(s))flash('老乔给你留了一个钓位。');
}
function bedAction(i,k){
  const [a,b]=W.plotRange(s);if(!Number.isInteger(i)||i<a||i>=b)return;
  const [x,y]=S.plots[i],p=s.plots[i];
  if(!p&&!k){P.seeds(i);return}
  if(!k&&p.watered&&!F.ripe(p)){
    flash(F.data[p.id].name+'喝饱水了，现实中再过'+F.realTime((F.data[p.id].time-p.age)/2.2)+'就熟。');return;
  }
  function act(){
    S.work();
    if(k){
      if(F.plant(s,i,k)){S.text(x,y-42,'种下了'+F.data[k].name);Nature.play('seed')}
    }else{
      const n=s.bag[p.id],result=F.tend(s,i);
      if(result==='harvest'){
        S.text(x,y-61,F.data[p.id].name+'入库 +'+(s.bag[p.id]-n));Nature.play('harvest');
        Hearth.enjoy(s,'harvest',2);
      }
      if(result==='full')flash('这畦要 '+(F.cropYield(s)+Number(s.full>0))+' 格，仓库还空 '+Warehouse.free(s)+' 格。菜还在地里。',3400);
      if(result==='water'){S.splash(x,y);S.text(x,y-60,'浇好水了','#e5fcff');Nature.play('water')}
    }
    sync();
  }
  if(k){
    const face=s.x>x?-1:1;
    S.go(x-face*48,y+79,act,face);
  }else S.queuePlot(i,act);
}
async function beginFishing(id){
  if(!Angling.spots[id]||sleeping)return;
  const place=Angling.spots[id].place;
  if(s.place!==place){await travel(place,()=>beginFishing(id));return}
  close();S.stop();pressed.clear();sleeping=true;
  $('#fade').classList.add('crossing');
  const [ok]=await Promise.all([Air.prepare(s,'fishing-'+id),delay(190)]);
  if(ok){
    $('#world').hidden=true;$('.music').hidden=true;
    Fishing.open(s,id,{
      save,book:P.fishBook,help:P.fishHelp,spots:P.actions.spots,pier:P.actions.pier,playing:()=>modal.hidden&&!sleeping,
      exit(){
        $('#world').hidden=false;$('.music').hidden=false;
        [s.x,s.y]=W.ground(s,s.x,s.y);
        S.setState(s);S.update(0,{x:0,y:0});sync();time=0;
      }
    });
  }else flash('没读到水面，稍后再来试试。');
  $('#fade').classList.remove('crossing');sleeping=false;time=0;
  if(ok&&Friends.together(s)&&s.guest!=='angler'&&id==='dock'){
    if(F.addOnce(s.flags,'fishedTogether')){
      s.bonds.angler+=2;F.note(s,'和老乔并肩坐在白桦钓台。');
    }
    flash('老乔说，今天我们慢慢等。',1950);save();
  }
}
function way(kind,arg){
  if(sleeping||!s)return;
  if(kind!=='plot')S.cancelPlots();
  close();
  if(kind==='rareCare'){P.actions.rareCare(arg);return}
  if(kind==='chime'){Nature.play('bell');S.text(396,346,'叮铃','#fff9ce');return}
  if(kind==='plot'){bedAction(+arg);return}
  if(kind==='dog'){P.pet();return}
  if(kind==='photo'){photo();return}
  if(kind==='herd'||kind==='castlePlan'||kind==='shopfront'||kind==='pasture'||kind==='wild'){P.actions[kind](arg);return}
  if(kind==='find'){
    const a=S.finds.find(f=>f.key===arg);
    if(!a)return;
    const face=s.x>a.x?-1:1;
    S.go(a.x-52*face,a.y+19,()=>{
      const o=Life.gather(s,a.key);if(!o){if(Warehouse.free(s)<a.n)flash('仓库放不下，先留在这里。');return}
      if(Hearth.remember(s,o.id)){S.call();flash('手记里多了一张和'+s.dog+'的画。',2700)}
      S.work();Nature.play('harvest');S.text(o.x,o.y-72,F.data[o.id].name+' +'+o.n);sync();
    },face);
    return;
  }
  if(kind==='building'){P.building(arg);return}
  if(kind==='talk'){
    const who=S.people.find(p=>p.id===arg);
    if(!who){flash('朋友已经出门了，翻翻通讯录找找吧。');return}
    const d=s.x>who.x?-1:1;
    S.go(who.x-d*125,who.y+48,()=>P.talk(arg),d);return;
  }
  const q=S.resolveSign(kind+'-'+(arg||''));
  if(!q)return;
  if(kind==='fish')Air.prepare(s,'fishing-'+arg);
  if(kind==='travel')Air.prepare(s,arg);
  S.go(q.fx,q.fy,()=>{
    if(kind==='travel'){
      if(s.place==='brook'&&arg==='village')S.trail(W.bridge,()=>travel('village',null,true));
      else travel(arg,null,true);
    }else if(kind==='fish'){
      if(arg==='dock')S.trail(W.dock,()=>beginFishing(arg));
      else beginFishing(arg);
    }else if(kind==='sit')rest(s.place==='wood'?'forest':s.place==='lake'?'lake':'porch');
    else if(kind==='shop')P.market(arg);
    else if(kind==='clock')P.weather();
    else P.actions[kind]?.(arg);
  },q.x>q.fx?1:-1);
}
function checkOffline(worker,repair){
  return new Promise(resolve=>{
    const {port1,port2}=new MessageChannel();
    const end=ok=>{clearTimeout(fallback);port1.close();resolve(ok)};
    const fallback=setTimeout(()=>end(false),repair?120000:8000);
    port1.onmessage=e=>end(e.data==='busy'?'busy':e.data===true);
    try{worker.postMessage(repair?'valley-repair':'valley-check',[port2])}
    catch{end(false)}
  });
}
async function offlineNote(note,repair=false){
  if(!note?.isConnected)return;
  const say=(key,label)=>{
    if(note.isConnected){note.dataset.ready=key;note.innerHTML=label}
  };
  if(repair)say('busy','正在补齐离线版，请先保持联网。');
  try{
    const mgr=navigator.serviceWorker;
    let reg=await mgr.getRegistration();
    if(reg?.scope!==new URL('./',location.href).href)reg=null;
    if(repair){
      if(!reg){
        reg=await mgr.register('./sw.js');
        mgr.ready.then(next=>{
          if(next.scope===reg.scope)next.active?.postMessage('valley-prepare');
        }).catch(()=>{});
      }
      else if(!reg.installing&&!reg.waiting)await reg.update();
    }
    if(reg?.installing||reg?.active?.state==='activating'||!reg&&performance.now()<2300){
      say('busy','正在下载离线版，请先保持联网。');
      setTimeout(()=>offlineNote(note),850);
      return;
    }
    if(reg?.waiting)return say('next','新版已备好，关掉所有山谷页面再打开就能玩。');
    if(reg?.active){
      const ready=await checkOffline(reg.active,repair);
      if(ready===true)return say('yes','离线版已备好，断网也能玩。');
      if(ready==='busy'){
        say('busy','正在补齐离线画面，可以继续玩。');
        setTimeout(()=>offlineNote(note),1200);return;
      }
    }
  }catch{}
  say('no','离线版还没备好。'+btn('repairCache','联网重试','sub'));
}
function menu(){
  save();
  const status=!storageGood||stale?'当前无法自动保存，请导出进度。':'进度保存在当前浏览器。换设备前，先导出存档。';
  const support=location.protocol.startsWith('http')&&window.isSecureContext&&'serviceWorker' in navigator;
  const note=support?'<br><small id="cacheNote" role="status">正在检查离线版…</small>':'';
  show('menu','山谷手册','<p>'+status+note+'</p><div class="menu-grid">'+
    btn('help','玩法与操作')+btn('weather','时间与天气')+btn('change','我和金毛')+btn('signs',s.wandering?'显示路牌':'隐藏路牌')+
    btn('rush','赶集挑战')+btn('charter','星穗开拓册')+btn('ways','选一种过法')+btn('guestCard','交换旅行卡')+btn('meet','和好友相聚')+btn('travelAlbum','旅途相册')+btn('photo','制作明信片')+btn('view','静静看风景')+btn('export','导出存档')+btn('file','读入存档')+
    btn('full',document.fullscreenElement?'退出全屏':'全屏')+btn('home','返回封面')+'</div>'+btn('close','继续散步','primary wide'));
  if(support)offlineNote($('#cacheNote'));
}
function help(){
  show('help','刚搬来的一天',
    '<div class="note"><p>点地面散步，点人和物品互动。拖动画面看四周，双指或滚轮缩放。电脑也能用方向键、WASD 或空格收线。</p>'+
    '<p>在小院点成熟的菜收获，点空地选种子。浇水会长得快些。太阳、雨雪和换季都不会毁了收成。</p>'+
    '<p>鸡群和小猪住在风车牧场。种甜玉米喂鸡，给小猪留根胡萝卜。镇上也卖饲料。食槽能放三天的口粮，空着它们也能自己找吃的。</p>'+
    '<p>收成自动入库，周转区的东西能直接用。点背篓留菜，或去仓库把不想卖的收成转到保管区。点上方地名就能换地方。</p>'+
    '<p>从白帆渡口乘船，点红旗驶向浮标。到站后可以撒网、收网。船越大，每天能捕的趟数越多，网越大，每趟带回的海鲜越多。看风景不限次数。</p>'+
    '<p>点上方地名，能看到附近所有去处。打开手记，翻到「等一树花开」，在山坡种树、画小鹿，或看看邻居寄来的礼物。伙伴里能领养橘猫。</p>'+
    '<p>在手记里进牧场领第一只小鸡，到云上梯田种向日葵。手磨能做饲料，攒够建材还能开工坊、盖城堡。种子、订单和成熟的花都可以等你。</p>'+
    '<p>手记里的「国王的家」可以看满级庄园。点「经营账本」看收支，去山麓工场做建材。选好钓位，随时能下竿，每天带走几条由钓位等级决定。</p>'+
    '<p>从溪桥去星镜湖，可以划船、看星图。去「伙伴」找好友，用同一家庭网络相聚，或交换旅行卡。</p>'+
    '<p>按右下角的小窗藏起菜单，再点画面就能回来。点左上角看预报，谷里的一天相当于现实 8 小时。</p></div>'+
    controls(btn('menu','返回手册'),btn('map','打开地图','primary')));
}
function exportSave(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'})),a=document.createElement('a');
  a.download='晚风谷-第'+s.day+'天-'+Date.now()+'.json';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('#file').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;fileData=null;
  try{
    if(f.size>320000)throw Error();
    const raw=JSON.parse(await f.text());fileData=F.validate(raw);fileLegacy=raw.v<5;
    show('restore','回到这座小院？','<p>'+html(fileData.name)+'和'+html(fileData.dog)+' · 第 '+fileData.day+' 天 · '+fileData.coins+' 金币</p>'+
      '<p>读入后会替换当前进度。'+(s?'需要保留的话，可以先导出。':'')+'</p>'+
      controls(s?btn('export','先导出当前进度'):'',btn('restore','确认读入','primary')));
  }catch(_){flash('没有读到完整的晚风谷存档，原进度没有变化。',4000)}
});

const commands={
  ...P.actions,close,menu,help,repairCache:()=>offlineNote($('#cacheNote'),true),change:()=>form(true),home,photo,
  start(){
    Nature.start();
    if(!ready){flash('正在打开院门，请稍等片刻。');return}
    if(invalid){show('bad','存档暂时无法打开','<p>原存档已保留。可以从导出的文件恢复进度。</p>'+btn('file','选择存档文件'));return}
    s?enter():form(false);
  },
  sound(){
    sound=!sound;Nature.set(sound);Nature.start();soundIcon();
    try{localStorage.setItem(F.key+'.audio',sound?'1':'0')}catch(e){}
    flash(sound?'听听山谷的声音':'已静音',1250);
  },
  role(id){role=id;$$('.choice').forEach(el=>el.classList.toggle('on',el.dataset.id===id))},
  confirm:finishProfile,file(){Nature.start();$('#file').click()},export:exportSave,
  restore(){
    if(fileData)enter(fileData);
  },
  prev(){S.shift(-1)},next(){S.shift(1)},view,leaveView(){setView(false)},
  way(key){const q=S.resolveSign(key);if(q)way(q.kind,q.arg)},
  signs(){s.wandering=!s.wandering;close();sync();flash(s.wandering?'路牌藏起来了。点上方地名也能找路。':'路牌放回来了。')},
  tutorial(){
    if(s.place==='cottage')way('travel','yard');
    else if(s.place==='yard'){
      if(Friends.visitor(s))way('talk',Friends.visitor(s));
      else{const i=s.plots.slice(0,6).findIndex(F.ripe);if(i>=0)bedAction(i)}
    }else if(s.place==='village')way('shop','sell');
    else if(s.place==='brook')P.actions.story();
    else if(s.place==='wood'&&S.finds.length)way('find',S.finds[0].key);
  },
  async full(){
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();close()}
    catch(e){flash('当前浏览器不支持全屏，可横握手机游玩。')}
  }
};
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-act]');
  if(!el||el.disabled||sleeping||KingVisit.active()&&el.dataset.act!=='close')return;
  const id=el.dataset.act;
  if(!modal.hidden&&!panel.contains(el))return;
  worldClock();if(!el.isConnected)return;
  if(screen==='journal'&&id!=='bookJump'&&id!=='close'){
    bookmark={act:id,id:el.dataset.id,offset:el.getBoundingClientRect().top-panel.getBoundingClientRect().top};
  }
  if(id!=='sound')Nature.play('click');
  if(Object.hasOwn(commands,id))commands[id](el.dataset.id);
  if(mode==='play'&&id!=='restore'){updateHUD();save()}
});
modal.addEventListener('click',e=>{if(!sleeping&&e.target===modal)close()});
function tap(x,y){
  if(viewing){setView(false);return}
  const [kind,id]=S.pick(x,y);
  if(kind==='walk')S.go(x,y);
  else way(kind,id);
}
const touch=new Map();let moved=false,pinch=0;
function span(){let [a,b]=touch.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
// iOS WebKit 会在手指抬起后把合成的点击交给刚弹出的面板。画布只用 Pointer Events。
canvas.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
canvas.addEventListener('pointerdown',e=>{
  if(sleeping||!modal.hidden||KingVisit.active())return;
  canvas.setPointerCapture(e.pointerId);
  touch.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY});moved=touch.size>1;
  if(touch.size===2)pinch=S.zoom/span();
});
canvas.addEventListener('pointermove',e=>{
  const a=touch.get(e.pointerId);if(!a)return;
  const dx=e.clientX-a.x,dy=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;
  if(Math.hypot(a.x0-a.x,a.y0-a.y)>9)moved=true;
  if(touch.size===2){const [u,v]=touch.values();S.magnify(pinch*span(),(u.x+v.x)/2,(u.y+v.y)/2)}
  else if(moved)S.pan(dx,dy);
});
canvas.addEventListener('pointerup',e=>{
  if(!touch.has(e.pointerId))return;
  touch.delete(e.pointerId);
  if(!moved&&!sleeping&&modal.hidden)tap(...S.point(e.clientX,e.clientY));
});
canvas.addEventListener('pointercancel',e=>{touch.delete(e.pointerId);moved=true});
canvas.addEventListener('wheel',e=>{if(KingVisit.active())return;e.preventDefault();S.magnify(S.zoom*Math.exp(-e.deltaY*.001),e.clientX,e.clientY)},{passive:false});

document.addEventListener('keydown',e=>{
  if(sleeping||KingVisit.active()&&modal.hidden)return;
  if(Fishing.active()&&modal.hidden){Fishing.key(e);return}
  if(e.key==='Escape'){if(!modal.hidden)close();else if(viewing)setView(false);else if(mode==='play')menu();return}
  if(!modal.hidden){
    if(e.key==='Enter'&&screen==='profile'&&e.target.matches('input'))finishProfile();
    if(e.key==='Tab'){
      const nodes=[...panel.querySelectorAll('button:not(:disabled),a,input,summary')].filter(n=>n.getClientRects().length);
      if(!nodes.length)return;
      if(e.shiftKey&&[panel,nodes[0]].includes(document.activeElement)){e.preventDefault();nodes.at(-1).focus()}
      else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus()}
    }
    return;
  }
  if(mode!=='play')return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){
    e.preventDefault();if(viewing)setView(false);pressed.add(e.code);
  }
  if(!e.repeat&&!viewing&&e.code==='KeyM')P.actions.map();
  if(!e.repeat&&!viewing&&e.code==='KeyB')P.actions.bag();
});
document.addEventListener('keyup',e=>pressed.delete(e.code));
window.addEventListener('blur',()=>{pressed.clear();touch.clear();save()});
function hide(){
  if(!suspended){save();suspended=true}
  S.cancelPlots();
  time=0;pressed.clear();touch.clear();
}
function resume(){
  if(!suspended||document.hidden)return;suspended=false;time=0;
  if(mode!=='play'||!s||KingVisit.active())return;
  const before=Homecoming.before(s);
  worldClock();Homecoming.after(s,before);
  if(screen==='journal')P.actions.journal();
  sync();
  if(Homecoming.headline(s)&&!viewing&&!s.wandering&&modal.hidden&&!Fishing.active())flash(Homecoming.headline(s)+'。点手记看收获清单。',3200);
}
document.addEventListener('visibilitychange',()=>document.hidden?hide():resume());
window.addEventListener('pagehide',hide);window.addEventListener('pageshow',resume);
if(window.visualViewport){
  const vv=window.visualViewport;
  vv.addEventListener('resize',()=>{
    if(modal.hidden)return;
    modal.style.height=vv.height+'px';
    if(document.activeElement?.matches('input'))document.activeElement.scrollIntoView({block:'center'});
  });
}
// 山谷时钟按实际毫秒推进。动画只取短帧；阅读、钓鱼、切后台都不能重置或拨快日期。
function worldClock(){
  if(mode!=='play'||!s||suspended||KingVisit.active())return;
  const before=Math.floor(s.minute),hour=Math.floor(s.minute/60),second=Math.floor(s.minute*F.minuteMs/1000);
  const {days}=F.away(s);
  if((screen==='rare'||screen==='rareCare')&&second!==Math.floor(s.minute*F.minuteMs/1000)){
    const next=panel.querySelector('[data-next-meal]');
    if(next)next.textContent=F.realTime(1440-s.minute);
  }
  if(days||before!==Math.floor(s.minute)){
    const note=$('#worldClock');
    if(note)note.textContent=F.clock(s)+'　离午夜还有 '+F.realTime(1440-s.minute);
    if(screen==='story'&&(days||F.inHours({minute:before},'bridge')!==F.inHours(s,'bridge')))P.actions.story();
    if(screen==='lake'&&(days||F.inHours({minute:before},'lake')!==F.inHours(s,'lake')))P.actions.lake();
    if(!modal.hidden)for(const el of panel.querySelectorAll('[data-hours]')){
      el.textContent=F.localWindow(s,el.dataset.hours,Date.now(),Number(el.dataset.round||0));
    }
    if(days){
      // 过午夜旧货价和确认数量可能失效，回到场景后再选，保留输入中的信件和小游戏。
      if(screen==='journal')P.actions.journal();
      if(!modal.hidden&&screen==='rare')P.actions.rare();
      if(!modal.hidden&&screen==='rareCare'&&!$('#rareName'))P.actions.rareCare(panel.querySelector('[data-rare-id]')?.dataset.rareId);
      if(!modal.hidden&&/^(market-|daily|orderPreview|sellCheck|pasture-market|quotes|terraceCrop|shopStore|wheatStore|weather|haul|bag|recipe|coop|warehouse|outlook|tomorrowField|packLook)/.test(screen))close();
      if(screen==='seaGear'||screen==='coast')P.actions[screen]();
      S.stop();S.refresh();updateHUD();
      if(!viewing&&!s.wandering&&modal.hidden&&!Fishing.active())flash('山谷到了第 '+s.day+' 天，卖货加成和捕鱼名额都恢复了。',3000);
    }else if(s.place==='village'&&hour!==Math.floor(s.minute/60)&&!Fishing.active())Nature.play('bell');
    save();
  }
}
function loop(now){
  if(mode==='play'&&!document.hidden&&ready&&!KingVisit.active()){
    const dt=Math.min(.18,Math.max(0,(now-(time||now))/1000));
    if(dt>(Fishing.active()?.014:.029)||!time){
      time=now;
      worldClock();
      if(!sleeping&&modal.hidden){
        keys.x=Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft'));
        keys.y=Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-Number(pressed.has('KeyW')||pressed.has('ArrowUp'));
        if(Fishing.active())Fishing.frame(dt);
        else{
          // 抚摸、叼球和门廊的萤火虫要到动作结束时才记入手记。
          // 当场存好，别让玩家刚看到这份回忆就关掉页面时还得等下一次自动存档。
          const season=F.season(s.day),before=s.keepsakes[season],pets=s.pet;
          S.update(dt,keys);
          if(s.pet!==pets||s.keepsakes[season]!==before)save();
          if(statusAt<now){statusAt=now+260;updateHUD()}
          if(!Fishing.active())S.draw();
        }
        saveTicks+=dt;if(saveTicks>4)save();
        Nature.weather(s.weather==='rain'&&!F.snow(s),F.night(s),Fishing.active()?'water':s.place);
      }
    }
  }else time=0;
  requestAnimationFrame(loop);
}
load();
Promise.all([Opening.ready,art.ready,Actors.ready,S.ready]).then(()=>{
  if(openingError||!Opening.ready){retryEntry();return}
  ready=true;Opening.finish(true);titleText();$('.begin').disabled=false;
  requestAnimationFrame(loop);
}).catch(retryEntry);
})();
