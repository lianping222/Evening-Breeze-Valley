// 版本与安装目录共同确定缓存名字。整批下载成功之后才切换，保留正在玩的旧页面。
const version='evening-breeze-yard-161a-'+self.registration.scope;
const scenes=["cottage","yard","village","wood","meadow","brook","fishing-dock","fishing-bridge","fishing-pool",
  "garden","lake","ranch","terrace","wheat","kingdom","works"];
const art=["cover","cover-phone","liuyi","actors-animals","actors-people","locals","farmyard","seated","tackle",
  "homestead","pantry","dishes","produce","kit","granary","keepsake-summer","keepsake-autumn","keepsake-winter",
  "keepsake-spring","coats-winter","coats-rain","coats-villagers","coats-seated","orchard","garden-kit","pasture",
  "visitors","lake-kit","barn","castle","timber","valley-map","storehouses","caravan","throne","regalia","cakes",
  "coast","coast-winter","balcony","rare","rare-animals",
  "worksites","craftspeople","kings-home","new-tools","duck-eggs",
  "plants","street","products","companions","river","harvest"];
const files=['./',...["index.html","first-view.js","app.js","farm.js","scene.js","nature.js","produce.js","actors.js","air.js",
  "world.js","life.js","homestead.js","friends.js","pasture.js","garden.js","fishing.js","angling-view.js",
  "panels.js","garden-book.js","style.css","valley.css","fishing.css","garden.css","lake.js","ranch.js",
  "terrace.js","wheat.js","wheat-book.js","wheat.css","workshop.js","stargaze.js","postcard.js","reunion.js",
  "countryside.js","visiting.js","rush.js","rush.css","charter.js","warehouse.js","warehouse-book.js",
  "warehouse.css","haul.js","haul.css","hopes.js","king-guide.js","king-guide.css","king-visit.js","king-visit.css","management.css","outlook.js",
  "rare.js","rare.css","coast.js","coast.css","tide.js","tide.css","sailing.js","sailing.css","hunting.js","hunting.css",
  "works.js","works.css","ledger.js","gear.js","gear.css","hopes.css","tiers.js","tiers-book.js","tiers.css","caravan.js",
  "caravan.css","puzzle.js","puzzle.css","crown.js","skyline.js","yearbook.js","yearbook.css","homecoming.js","homecoming.css",
  "requests.js","trail.js","trail.css","lake-book.js","ranch-book.js","terrace-book.js","workshop-book.js",
  "lake.css","ranch.css","terrace.css","workshop.css","stargaze.css","postcard.css","reunion.css","countryside.css",
  "manifest.webmanifest","assets/icon.png","assets/cluck.mp3","assets/greeting.mp3","assets/rooster.mp3",
  "assets/snuffle.mp3"].map(k=>'./'+k),
  ...art.map(k=>'./assets/'+k+'.webp'),
  ...['','-autumn','-winter','-spring'].flatMap(suffix=>scenes.map(k=>'./assets/'+k+suffix+'.webp'))];
const urls=new Set(files.map(k=>new URL(k,self.registration.scope).href));
async function missing(cache){
  const saved=new Set((await cache.keys()).map(r=>r.url));
  return [...urls].filter(u=>!saved.has(u));
}
// 升级时只复用同一站点、与本版清单逐字节相符的图和音效。旧缓存一直留给正在游玩的页面。
const relative=url=>url.slice(self.registration.scope.length);
const fingerprint=url=>self.assetHashes?.[relative(url)]||self.coreHashes?.[relative(url)];
async function matches(item,url){
  if(!item||item.status!==200)return false;
  const hash=await crypto.subtle.digest('SHA-256',await item.clone().arrayBuffer());
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')===fingerprint(url);
}
async function reuse(old,cache,url){
  if(!old||!fingerprint(url))return false;
  try{
    const item=await old.match(url);
    if(!await matches(item,url))return false;
    if(old!==cache)await cache.put(url,item);
    return true;
  }catch{return false}
}
async function fill(cache,needed,old=null,complete=true){
  for(let i=0;i<needed.length;i+=2){
    const pair=needed.slice(i,i+2);
    const states=await Promise.allSettled(pair.map(async url=>{
      if(await reuse(old,cache,url))return;
      const req=new Request(url,{cache:'reload',priority:'low'});
      if(!fingerprint(url))return cache.add(req);
      const response=await fetch(req);
      if(!await matches(response,url))throw Error('素材校验失败');
      await cache.put(req,response);
    }));
    if(states.some(r=>r.status==='rejected'))throw Error('有素材尚未下载完成');
  }
  if(complete&&(await missing(cache)).length)throw Error('晚风谷的离线画面还不完整');
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  // 首次使用合并版时先装入口和程序，素材在接管后逐份补齐。老玩家仍在全部核对完后才切换。
  const scope=self.registration.scope;
  const prior=self.assetHashes&&(await caches.keys()).reverse().find(k=>k!==version&&k.startsWith('evening-breeze-yard-')&&k.endsWith('-'+scope));
  const partial=await caches.has(version);
  if(partial){
    if(!(await missing(await caches.open(version))).length)return;
    await caches.delete(version);
  }
  const cache=await caches.open(version);
  try{
    if(self.assetHashes&&!prior&&!self.registration.active){
      await fill(cache,[...urls].filter(url=>self.coreHashes[relative(url)]),null,false);
    }else await fill(cache,[...urls],prior?await caches.open(prior):null);
  }catch(error){
    await caches.delete(version);
    throw error;
  }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const old=await caches.keys();
  await Promise.all(old.filter(k=>k.startsWith('evening-breeze-yard-')&&k.endsWith('-'+self.registration.scope)&&k!==version).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
// 多扇窗口共用同一次下载。检查进度不启动另一轮下载。
let repairing;
self.addEventListener('message',event=>{
  const port=event.ports[0];
  const prepare=event.data==='valley-prepare';
  if(!prepare&&(!port||!['valley-check','valley-repair'].includes(event.data)))return;
  event.waitUntil((async()=>{
    try{
      if(event.data==='valley-check'&&repairing){port.postMessage('busy');return}
      const cache=await caches.open(version),needed=await missing(cache);
      if(needed.length&&prepare||event.data==='valley-repair'){
        const work=self.assetHashes?[...urls].filter(u=>fingerprint(u)||needed.includes(u)):needed;
        if(!repairing)repairing=fill(cache,work,cache).finally(()=>{repairing=null});
        port?.postMessage('busy');
        await repairing;
      }
      port?.postMessage(needed.length===0||event.data==='valley-repair');
    }catch{port?.postMessage(false)}
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  let key=req.url;
  // 从聊天里点开的分享链接可能多了查询参数。只有游戏首页共用同一份离线内容。
  if(req.mode==='navigate'){
    const bare=key.split('?')[0];
    if(bare===self.registration.scope||bare===self.registration.scope+'index.html'||bare===self.registration.scope+'play.html')key=bare;
  }
  if(req.method!=='GET'||!urls.has(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const item=await cache.match(key===req.url?req:key);
    if(!item)return fetch(req);
    // Safari 会以 Range 请求播放短音效。完整缓存也应能提供这一段。
    const range=req.headers.get('range');
    if(!range||!req.url.endsWith('.mp3'))return item;
    const m=/^bytes=(\d+)-(\d*)$/.exec(range);
    if(!m)return item;
    const data=await item.arrayBuffer(),end=Math.min(data.byteLength-1,m[2]?Number(m[2]):data.byteLength-1),start=Number(m[1]);
    if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.byteLength}});
    return new Response(data.slice(start,end+1),{status:206,headers:{
      'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Accept-Ranges':'bytes',
      'Content-Range':'bytes '+start+'-'+end+'/'+data.byteLength
    }});
  })());
});
