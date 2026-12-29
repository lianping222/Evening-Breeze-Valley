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
