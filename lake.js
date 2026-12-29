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
  const evening=s=>s.minute>=1230||s.minute<300;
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
