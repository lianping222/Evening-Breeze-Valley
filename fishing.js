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
    moonfish:[15,37,.012,.66,[.11,.15,.58],[1,.15,1.4,.48],'只在晴朗的夜里出现，松影潭最有机会。']
  };
  const weights=(s,spot,bait,depth)=>{
    const lake=Object.keys(spots).indexOf(spot),food=Object.keys(baits).indexOf(bait);
    const night=F.night(s)>.5,wet=s.weather==='rain';
    return F.fish.map(id=>{
      const t=species[id];
      let wt=t[4][lake]*t[5][food];
      if(id==='sunfish')wt*=F.dusk(s)?4:0;
      if(id==='moonfish')wt*=night&&!wet?5:0;
      if(id==='trout')wt*=F.dawn(s)?1.9:night?.32:1;
      if(id==='catfish')wt*=night?2.8:wet?1.5:.22;
      if(id==='common'&&wet)wt*=1.6;
      if(id==='minnow'||id==='crayfish')wt*=depth<.38?2:.28;
      if(['pike','common','catfish'].includes(id))wt*=depth>.61?1.9:.38;
      if(F.season(s.day)===2)wt*=id==='trout'?1.6:id==='crayfish'?.23:.87;
      return wt;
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
      if(!spots[spot]||!baits[bait])throw Error('钓点或钓饵不可用');
      this.spot=spot;this.bait=bait;
      this.phase='flight';this.age=0;this.time=0;this.x=x;this.y=y;
      this.depth=clamp((805-y)/470,0,1);
      this.random=random;
      this.catch=encounter(s,spot,bait,this.depth,random);
      this.signal=this.catch?.id==='carp'&&random()<.28?'lift':(random()<.18?'run':'sink');
      const t=rand(random,3.6,10.2)+(bait==='corn'?1.2:0);
      this.wait=t;
      this.window=rand(random,1.85,3.55)-(this.catch?.power||0)*.43;
      this.ticks=[];
      if(random()<.84)this.ticks.push([t*rand(random,.2,.47),rand(random,.32,.64),rand(random,.18,.46)]);
      if(random()<.73)this.ticks.push([t*rand(random,.58,.80),rand(random,.30,.55),rand(random,.24,.58)]);
      this.seed=random()*10;this.dip=0;this.drift=0;this.stress=0;this.far=1;
      this.warning=0;this.loose=0;this.held=false;this.settled=false;
      this.decision=false;this.notice='';this.reason='';this.events=0;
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
      this.stress=clamp(this.stress+dt*(this.held?.11+this.pull*.88:-.86+this.pull*.22),0,1);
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
        if(c.id==='shell')s.bag.shell++;
        if(c.id==='letter')F.addOnce(s.flags,'bottle');
        F.record(s,c.id,'在'+spots[this.spot].name+'钓到了'+catches[c.id].title+'。');
        return true;
      }
      c.record=c.cm>s.fishBest[c.id];
      s.fishBest[c.id]=Math.max(c.cm,s.fishBest[c.id]);
      s.fishCount++;s.fishToday++;
      // 初次钓获先进入鱼篓，关闭弹窗或中途退出不会弄丢。
      s.bag[c.id]++;
      s.fishingBook.unshift({id:c.id,day:s.day,g:c.g,cm:c.cm,spot:this.spot,kept:true});
      if(s.fishingBook.length>16)s.fishingBook.pop();
      if(c.record)F.note(s,'在'+spots[this.spot].name+'钓到一尾 '+c.cm+' 厘米的'+F.data[c.id].name+'。');
      F.addOnce(s.album,'fish-'+c.id);
      return true;
    }
    release(s){
      if(!this.settled||this.phase!=='land'||this.catch.odd||this.decision)return false;
      const f=s.fishingBook[0];
      if(!f||f.id!==this.catch.id||!f.kept||!F.take(s,f.id))return false;
      this.decision=true;f.kept=false;s.released++;return true;
    }
  }
  window.Angling={baits,spots,species,weights,weightLabel,catches,Cast};
})();
