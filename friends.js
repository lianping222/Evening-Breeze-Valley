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
  const festival=s=>s.festivalDay===s.day&&s.minute>=1130;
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
    for(const place of F.places){
      if(schedule({...s,place}).some(o=>o.id===id))return place;
    }
    return '';
  }
  function speak(s,id){
    const basic=L.chat(s,id);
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
  const lit=s=>s.flags.includes('bridgeLights');
  function timber(s){
    if(s.flags.includes('timber')||F.available(s,'wood')<5||s.place!=='village')return false;
    F.take(s,'wood',5);F.addOnce(s.flags,'timber');
    F.note(s,'把五份木料留给奥托，等他做溪桥的灯架。');
    return true;
  }
  function lightBridge(s){
    if(s.place!=='brook'||!ready(s)||festival(s))return false;
    const first=F.addOnce(s.flags,'bridgeLights');
    if(s.minute>=1390)F.newDay(s);
    if(s.minute<1185)F.advance(s,1185-s.minute);
    s.festivalDay=s.day;s.guest='';
    if(first){
      for(const id of F.friends)s.bonds[id]+=2;
      F.record(s,'lanternNight','和朋友们一起点亮了溪桥。从这天起，回家的路上一直有灯。');
      s.mood=100;
    }else F.note(s,'今晚又约了大家，去老地方看灯。');
    return true;
  }
  window.Friends={kind,status,waiting,visitor,visitGifts,gift,trade,invite,dinner,arrange,
    schedule,where,speak,together,festival,ready,lit,timber,lightBridge};
})();
