// 版本与安装目录共同确定缓存名字。整批下载成功之后才切换，保留正在玩的旧页面。
const version='evening-breeze-yard-160a-'+self.registration.scope;
const files=["./","./index.html","./valley-99491b103dfd.js","./play.html","./manifest.webmanifest","./assets/icon.png","./assets/cluck.mp3","./assets/greeting.mp3","./assets/rooster.mp3","./assets/snuffle.mp3","./assets/cover.webp","./assets/cover-phone.webp","./assets/liuyi.webp","./assets/actors-animals.webp","./assets/actors-people.webp","./assets/locals.webp","./assets/farmyard.webp","./assets/seated.webp","./assets/tackle.webp","./assets/homestead.webp","./assets/pantry.webp","./assets/dishes.webp","./assets/produce.webp","./assets/kit.webp","./assets/granary.webp","./assets/keepsake-summer.webp","./assets/keepsake-autumn.webp","./assets/keepsake-winter.webp","./assets/keepsake-spring.webp","./assets/coats-winter.webp","./assets/coats-rain.webp","./assets/coats-villagers.webp","./assets/coats-seated.webp","./assets/orchard.webp","./assets/garden-kit.webp","./assets/pasture.webp","./assets/visitors.webp","./assets/lake-kit.webp","./assets/barn.webp","./assets/castle.webp","./assets/timber.webp","./assets/valley-map.webp","./assets/storehouses.webp","./assets/caravan.webp","./assets/throne.webp","./assets/regalia.webp","./assets/cakes.webp","./assets/coast.webp","./assets/coast-winter.webp","./assets/balcony.webp","./assets/rare.webp","./assets/rare-animals.webp","./assets/worksites.webp","./assets/craftspeople.webp","./assets/kings-home.webp","./assets/new-tools.webp","./assets/duck-eggs.webp","./assets/plants.webp","./assets/street.webp","./assets/products.webp","./assets/companions.webp","./assets/river.webp","./assets/harvest.webp","./assets/cottage.webp","./assets/yard.webp","./assets/village.webp","./assets/wood.webp","./assets/meadow.webp","./assets/brook.webp","./assets/fishing-dock.webp","./assets/fishing-bridge.webp","./assets/fishing-pool.webp","./assets/garden.webp","./assets/lake.webp","./assets/ranch.webp","./assets/terrace.webp","./assets/wheat.webp","./assets/kingdom.webp","./assets/works.webp","./assets/cottage-autumn.webp","./assets/yard-autumn.webp","./assets/village-autumn.webp","./assets/wood-autumn.webp","./assets/meadow-autumn.webp","./assets/brook-autumn.webp","./assets/fishing-dock-autumn.webp","./assets/fishing-bridge-autumn.webp","./assets/fishing-pool-autumn.webp","./assets/garden-autumn.webp","./assets/lake-autumn.webp","./assets/ranch-autumn.webp","./assets/terrace-autumn.webp","./assets/wheat-autumn.webp","./assets/kingdom-autumn.webp","./assets/works-autumn.webp","./assets/cottage-winter.webp","./assets/yard-winter.webp","./assets/village-winter.webp","./assets/wood-winter.webp","./assets/meadow-winter.webp","./assets/brook-winter.webp","./assets/fishing-dock-winter.webp","./assets/fishing-bridge-winter.webp","./assets/fishing-pool-winter.webp","./assets/garden-winter.webp","./assets/lake-winter.webp","./assets/ranch-winter.webp","./assets/terrace-winter.webp","./assets/wheat-winter.webp","./assets/kingdom-winter.webp","./assets/works-winter.webp","./assets/cottage-spring.webp","./assets/yard-spring.webp","./assets/village-spring.webp","./assets/wood-spring.webp","./assets/meadow-spring.webp","./assets/brook-spring.webp","./assets/fishing-dock-spring.webp","./assets/fishing-bridge-spring.webp","./assets/fishing-pool-spring.webp","./assets/garden-spring.webp","./assets/lake-spring.webp","./assets/ranch-spring.webp","./assets/terrace-spring.webp","./assets/wheat-spring.webp","./assets/kingdom-spring.webp","./assets/works-spring.webp"];
const urls=new Set(files.map(k=>new URL(k,self.registration.scope).href));
async function missing(cache){
  const saved=new Set((await cache.keys()).map(r=>r.url));
  return [...urls].filter(u=>!saved.has(u));
}
async function fill(cache,needed){
  for(let i=0;i<needed.length;i+=2){
    const batch=needed.slice(i,i+2).map(u=>new Request(u,{cache:'reload',priority:'low'}));
    await cache.addAll(batch);
  }
  if((await missing(cache)).length)throw Error('晚风谷的离线画面还不完整');
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  // WebKit 曾在断点重试时只留下最后一批文件。新版本从干净的缓存开始，
  // 核对整张清单后才能接管；旧玩家正在使用的缓存要保留到真正激活时。
  if(await caches.has(version)){
    if(!(await missing(await caches.open(version))).length)return;
    await caches.delete(version);
  }
  const cache=await caches.open(version);
  try{
    await fill(cache,[...urls]);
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
// 只在玩家打开手册时核对清单。主动补齐时不动已有文件，多扇窗口共用同一次下载。
let repairing;
self.addEventListener('message',event=>{
  const port=event.ports[0];
  if(!port||!['valley-check','valley-repair'].includes(event.data))return;
  event.waitUntil((async()=>{
    try{
      const cache=await caches.open(version),needed=await missing(cache);
      if(needed.length&&event.data==='valley-repair'){
        if(!repairing)repairing=fill(cache,needed).finally(()=>{repairing=null});
        await repairing;
      }
      port.postMessage(needed.length===0||event.data==='valley-repair');
    }catch{port.postMessage(false)}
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
