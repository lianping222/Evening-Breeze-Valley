const version='evening-breeze-yard-001-'+self.registration.scope;
const files=['./','./index.html','./style.css','./app.js','./actors.js','./farm.js','./nature.js','./produce.js','./scene.js','./manifest.webmanifest',
  './assets/cover.png','./assets/yard.png','./assets/liuyi.png','./assets/actors-animals.png','./assets/actors-people.png','./assets/produce.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(files))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const old=await caches.keys();
  await Promise.all(old.filter(k=>k.startsWith('evening-breeze-yard-')&&k.endsWith('-'+self.registration.scope)&&k!==version).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method==='GET'&&files.some(f=>new URL(f,self.registration.scope).href===event.request.url)){
    event.respondWith(caches.open(version).then(async cache=>(await cache.match(event.request))||fetch(event.request)));
  }
});