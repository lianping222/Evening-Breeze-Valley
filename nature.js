// 晚风谷 · 院子里的风声、水声和动作音效。动物叫声用本地音频播放，风、水和操作声实时合成。
(() => {
  'use strict';

  let ctx, master, noise, grass, creek, rain;
  let started = false, enabled = true, paused = false, away = false;
  let wet = false, night = 0, breeze = 1, nextBird = 0;
  let natureTimer, suspendTimer;
  const lastPlay = new Map();
  let place='yard';
  const calls=Object.fromEntries(['rooster','greeting','cluck','snuffle'].map(name=>{
    const a=new Audio(assetURL('assets/'+name+'.mp3'));
    a.preload='auto';a.playsInline=true;
    return [name,a];
  }));
  function call(name,level){
    const a=calls[name];
    try{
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
