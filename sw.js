// 版本与安装目录共同确定缓存名字。整批下载成功之后才切换，保留正在玩的旧页面。
const version='evening-breeze-yard-161a-'+self.registration.scope;
const files=["./","./index.html","./valley-db1e93db5691.js","./play.html","./manifest.webmanifest","./assets/icon.png","./assets/cluck.mp3","./assets/greeting.mp3","./assets/rooster.mp3","./assets/snuffle.mp3","./assets/cover.webp","./assets/cover-phone.webp","./assets/liuyi.webp","./assets/actors-animals.webp","./assets/actors-people.webp","./assets/locals.webp","./assets/farmyard.webp","./assets/seated.webp","./assets/tackle.webp","./assets/homestead.webp","./assets/pantry.webp","./assets/dishes.webp","./assets/produce.webp","./assets/kit.webp","./assets/granary.webp","./assets/keepsake-summer.webp","./assets/keepsake-autumn.webp","./assets/keepsake-winter.webp","./assets/keepsake-spring.webp","./assets/coats-winter.webp","./assets/coats-rain.webp","./assets/coats-villagers.webp","./assets/coats-seated.webp","./assets/orchard.webp","./assets/garden-kit.webp","./assets/pasture.webp","./assets/visitors.webp","./assets/lake-kit.webp","./assets/barn.webp","./assets/castle.webp","./assets/timber.webp","./assets/valley-map.webp","./assets/storehouses.webp","./assets/caravan.webp","./assets/throne.webp","./assets/regalia.webp","./assets/cakes.webp","./assets/coast.webp","./assets/coast-winter.webp","./assets/balcony.webp","./assets/rare.webp","./assets/rare-animals.webp","./assets/worksites.webp","./assets/craftspeople.webp","./assets/kings-home.webp","./assets/new-tools.webp","./assets/duck-eggs.webp","./assets/plants.webp","./assets/street.webp","./assets/products.webp","./assets/companions.webp","./assets/river.webp","./assets/harvest.webp","./assets/cottage.webp","./assets/yard.webp","./assets/village.webp","./assets/wood.webp","./assets/meadow.webp","./assets/brook.webp","./assets/fishing-dock.webp","./assets/fishing-bridge.webp","./assets/fishing-pool.webp","./assets/garden.webp","./assets/lake.webp","./assets/ranch.webp","./assets/terrace.webp","./assets/wheat.webp","./assets/kingdom.webp","./assets/works.webp","./assets/cottage-autumn.webp","./assets/yard-autumn.webp","./assets/village-autumn.webp","./assets/wood-autumn.webp","./assets/meadow-autumn.webp","./assets/brook-autumn.webp","./assets/fishing-dock-autumn.webp","./assets/fishing-bridge-autumn.webp","./assets/fishing-pool-autumn.webp","./assets/garden-autumn.webp","./assets/lake-autumn.webp","./assets/ranch-autumn.webp","./assets/terrace-autumn.webp","./assets/wheat-autumn.webp","./assets/kingdom-autumn.webp","./assets/works-autumn.webp","./assets/cottage-winter.webp","./assets/yard-winter.webp","./assets/village-winter.webp","./assets/wood-winter.webp","./assets/meadow-winter.webp","./assets/brook-winter.webp","./assets/fishing-dock-winter.webp","./assets/fishing-bridge-winter.webp","./assets/fishing-pool-winter.webp","./assets/garden-winter.webp","./assets/lake-winter.webp","./assets/ranch-winter.webp","./assets/terrace-winter.webp","./assets/wheat-winter.webp","./assets/kingdom-winter.webp","./assets/works-winter.webp","./assets/cottage-spring.webp","./assets/yard-spring.webp","./assets/village-spring.webp","./assets/wood-spring.webp","./assets/meadow-spring.webp","./assets/brook-spring.webp","./assets/fishing-dock-spring.webp","./assets/fishing-bridge-spring.webp","./assets/fishing-pool-spring.webp","./assets/garden-spring.webp","./assets/lake-spring.webp","./assets/ranch-spring.webp","./assets/terrace-spring.webp","./assets/wheat-spring.webp","./assets/kingdom-spring.webp","./assets/works-spring.webp"];
self.assetHashes={"assets/icon.png":"3d4bdc244fa6f33a140ea36a3cec60d44ab9ef35c08c9aa2951fe71c88440051","assets/cluck.mp3":"ebade2406d97743bc426f4fc45da4878531a06b8d4868c91f055b3ddef2462cb","assets/greeting.mp3":"c4a37057e8075479a3f4148249b1b865c3d7afa3d08dff7feee586d7439e473a","assets/rooster.mp3":"4a928e2c9277fdcdf35f8126a0a0cea73ce93286c4be39bec845b9df30ce334e","assets/snuffle.mp3":"ffe4d06ef491bf7af6fa97fef4956a29cb83e7b9b0c6fbf73fd8b75c5a90b22b","assets/cover.webp":"dd67fdb962cf5f3714e1a656d9a8588e3eee27cac2a981b24468bc23bfc78646","assets/cover-phone.webp":"bb2e1787549f0eac509c59b8481d917bf4666248aea4807085004ce6bc28e8ea","assets/liuyi.webp":"a1ebaad06c81843bfb147d5cf16c47bdc3460d806a1150d3446dea2a48978e95","assets/actors-animals.webp":"fdc3a4e34063da842ff7c0abfa531eb53e2692c6634f6c82008a9102e86ba257","assets/actors-people.webp":"1d29e15854c0052850a251ed41dced902e3133b406fb5396197595bdf7174255","assets/locals.webp":"7a56675254bce03aa387efb2c3af0c601182673829237a7244e7f577fd6f63f2","assets/farmyard.webp":"dc37a1f39dd52f376f67ccea7d47be1b754721ddd25d7c305e2813df95e26c20","assets/seated.webp":"b4a7e4e7da558b8c46ed6bc2fce9ad19c93646da80eb72a341d7ef128c0cabd6","assets/tackle.webp":"e31f51415aea2ad8055951de6e3e548ff3e8a29cbdc3d61cc4eab63df642997a","assets/homestead.webp":"ef0fed8ba79d585a66578d6cabe2580f3981a3b8ba2f5397625f1bea85bd5541","assets/pantry.webp":"c97669d6fb768894ec750287575cb62e521df38fe66814f93c4b31629cfe63e1","assets/dishes.webp":"b7d1ab6614a6f8cf104e5392214b297002d90ede8817e7b930c88294bdcf9609","assets/produce.webp":"83dc20384508f01512360d1348e385f8f240140b241f0813697646d99d7c779c","assets/kit.webp":"6b840d2ff3beac4bfcd08eb24ed41d2038cf2b1102916d50d113befe73c1671b","assets/granary.webp":"961106f7cdf933f96bba1f4ca1d0bc1fd6d489f932b854cf3dd6d7ca74825830","assets/keepsake-summer.webp":"61939cde3b41c19e3c7acb01c2caba9dd0e1aa4de0587ed352a8348de56f4934","assets/keepsake-autumn.webp":"1ae9710f097f20acf116c5cf3eb276bd92e343078c6dc901e164cba591c36d5b","assets/keepsake-winter.webp":"6b51001e01eb047293a57362ce4d29ee321d1f3df32e5fcd5d62158280f60013","assets/keepsake-spring.webp":"0199b4defe1b137b87e2525298c014877cb6a23923028dd368af3c0b31bd90e1","assets/coats-winter.webp":"e1a409aad128a5160d4ccccd10e0648096d12ae0f8f160e48a424548b7d09209","assets/coats-rain.webp":"43671aef578a617b23df2c2597ff797354ffe7c404e17f88a14b1be020fc30fb","assets/coats-villagers.webp":"9cbcae9faed299845f843cf5712101bc344f5b0b82a5bfe519c9cb86d5e0e77b","assets/coats-seated.webp":"07b61d2d7cb0eb39b622d2962d8c935c2d3dce7e90a292ddc76795704ee72e9e","assets/orchard.webp":"11e7a2fcb4660366de7d8120770c00aad2616de57aaf391b9ec6397141dcacc3","assets/garden-kit.webp":"126140459b46827a023fa73cfb952770a6d1d9c494d22576ce16166f747704b4","assets/pasture.webp":"66cee0185ecceef2ff7290452e98c541f5f168269f20d7d20935ad4f64ebf054","assets/visitors.webp":"321c878d900a64b75fe4b089c8e22bc8d42766dde6d558aa5753e4f065b044f2","assets/lake-kit.webp":"c6458d1e914d47ba1806e8df391dbc385101ca841640af12c38141f80ed76424","assets/barn.webp":"56dd0c5151aaea7320619bc817360569446a517825c928b538eea404c925f46d","assets/castle.webp":"e919fac4a1d88c4fa71d5aa29365245bba73a4f3032e2d15b1ba96cb6d1bf387","assets/timber.webp":"dacfb0a84cd43cff2c295ca2ab9a8ef0eb97c0fb21e765f7172d7655ba465da0","assets/valley-map.webp":"53849705e8d420a9eabce93c66f74caefb054d492c894ead3cdb440cac73b896","assets/storehouses.webp":"eaba1aa4a092861186f95156198830f17fc68adfe6b75d880e96d4842a9cc1e4","assets/caravan.webp":"f8162abde2d26a83e0e3dd76bdd35f896587da058114d89aa63f2852e3167645","assets/throne.webp":"30a1f68d97915a3e327109129a899ba4ea0cd0d01b32ed04ed54cc9cab5a2f6a","assets/regalia.webp":"9845dbbd50426701213e7906b699abd26041814355076424ef9c47780cedd7f1","assets/cakes.webp":"68a32dfa508f0c0fced9be7b8678e8dc45001ded5c3b0b0034dfcccf061b4c92","assets/coast.webp":"263860db4ae02a7a9b48f3881e43308af178e74ed0f4452722ceaa5eac536633","assets/coast-winter.webp":"d8ce3d3adde9310a34e0fbc9616bb54a83773a4676d5fb3deffa11711378a932","assets/balcony.webp":"a76d4efd33213b583f0aa72a8e9eea5a911466e5cae45e14790c46056a46ccc7","assets/rare.webp":"70d79124028a864ea23c56f6cca1fc5dfcf7603eb84149e672e3e95f3458d5d8","assets/rare-animals.webp":"da52f770afe1986cd7c8439d2415048248840f8ce66917a2669a344781266a07","assets/worksites.webp":"415fb82242e6d995ff24f93587c7c7afef15c9f05a6767f754c97a8d0a0b0724","assets/craftspeople.webp":"e63172ad409385350953723d3248508c05cff66f99e7fbed8203cb5e277c07d3","assets/kings-home.webp":"521899958ad360b4f743f9c1c907c803083c6e41563b25bfd1f349f55f690e9a","assets/new-tools.webp":"e302228e5d5f36d6e75feea7f1363f8874ca8f2bd4358b7b0c1bd1f100c6d6e3","assets/duck-eggs.webp":"0e13ab91daeabba351f7ecdfdd654734978c793a5d34f942d57b37b7dbdd2edc","assets/plants.webp":"517e675480dff64e715e560cc32b721a433ea8a67c01ef9d092bb083d6666717","assets/street.webp":"8e5827870863f83b74318c8c5f93e4d48f3f2f08a8a10f3972ca3210a36eadc9","assets/products.webp":"06c924a2d7763f64f6dd6241ea1c649a0ec31b87baf6a64d16128204c4d24304","assets/companions.webp":"67c42e591a908c16f76fc74c3792a8d49354a262ebcc7c75ef5f701f945b371f","assets/river.webp":"53aee4d96caa62d884da7643134a803512059de6cbf1d790bd3adc77c5cec956","assets/harvest.webp":"67d9f4235fa60b7fef9c255feafcaa548f0d3dfff327fdf486b2aa9a44b4e2de","assets/cottage.webp":"e11a1c9e561bd26c63d6f37587308d72e5aeee92777def3f748c5de0a9028702","assets/yard.webp":"10c2c913d3ec1e925421addda3f9138c85c6d4aa14268e50e89b18043dbe98c9","assets/village.webp":"2b3da4ee6cc85d6fc0be4aacced788f8760a39cd52e34562374a0b3b51084b3c","assets/wood.webp":"73b7a1de9a487270aaa858b9a7bf91a708b5217c5e6f778b3b3e47f36b8fcbfa","assets/meadow.webp":"f3de51b1dc8c74c3a1686e745116be739b6631e2d3484bbf1187c967a020bb59","assets/brook.webp":"9cea7937e050726a24035d14551a9b712bdeca4de02e862b13908520a1974a2a","assets/fishing-dock.webp":"19d167cdbebcbdfb169a5d82f50cb1c9063b1766813f77e47f25ffc5f622464c","assets/fishing-bridge.webp":"0f752ca90b3c2f51ca7ec9c8e4a6098a15391402ff04dc22904419b6e24f5bbc","assets/fishing-pool.webp":"651e9681519fe0c5a13d742dd5d5737d3ef3c97db3349f7d55e72d4a3165a2c5","assets/garden.webp":"3a311f76615f28710a1390c8c20e91c51d8c018a44b3f08a042aa4166a14586d","assets/lake.webp":"26e54b9c6f8ba831322571038ca1b2d46aee633a648919616cf5f980c512a4bc","assets/ranch.webp":"37a1c7c2bcbc113bb3d9b6647cbc119d5503acc47e2bcfa03552cfe7ddd9cf17","assets/terrace.webp":"87c4ed81420c5e79466bac359dcdcf45bf432d8818e47ae78c8e7ffce4879fd4","assets/wheat.webp":"a3adaaab8ad18066eb97afc2a2c83b7a8fc61cb473c97efbf91053c7b9b6511c","assets/kingdom.webp":"70ec1a30c375f13464896040c4756a0663d56886c5ac21979714e825bbfc576d","assets/works.webp":"9c4b7c17e7c8ca684d4dd6ac1c5ca63db5185120164fe46ddda2d1561d255205","assets/cottage-autumn.webp":"cecf67301da415ae26c2b964e224662f52928249e92e8b9a59441a234a63aa04","assets/yard-autumn.webp":"cb89db578f7854578356e41cb9ee438f7bb03265e0bac96b6696c05780a3de4f","assets/village-autumn.webp":"7180850855b3e61b543a77228ee1a08175f58412d4df9142a3702ea227f555f7","assets/wood-autumn.webp":"0ab0cf7d13e85e4ca9551f14df66605071b5387248d921cbbab18a694e397c54","assets/meadow-autumn.webp":"2e9bdc1829d9f23edfebdf2764593eb54f01a8d669af81cc49c21175b3a46ee1","assets/brook-autumn.webp":"30655475584f06cdee0b90d2dcf02145ce8577f1d9bb730d8e6d79e12b3f17a9","assets/fishing-dock-autumn.webp":"55a135db3b4e699964280cdf4a343f6cb8ee7aff3f24912217553c6404ec89bc","assets/fishing-bridge-autumn.webp":"82181f874b55a62065537bacd169b6ef44417f29e98791e1f3e4d55e1e08d898","assets/fishing-pool-autumn.webp":"a5d8c7e409597a22ab7337acd7d991f99059ab897cf0b640d6d12c49c836be40","assets/garden-autumn.webp":"b5f37ab2535d53c3c8383e753101f499c6359667e3ba6bdf5e905ed41cd67be0","assets/lake-autumn.webp":"0ca63013274cf38ab18a12440197786fdab57d7d196759850a50326ae0e4e8b5","assets/ranch-autumn.webp":"a8ff362f473bec37dc5c714ec446d25da170dd44c115da37a60ae004d11f0803","assets/terrace-autumn.webp":"34d892c37246f20f7e46eddb2782f4780d7dcedf6ec406bc1ab56679b95c3b91","assets/wheat-autumn.webp":"08e7447baa2ba7bbbcff4987f84f1aaa54a7cd420909d991c47d14e6ef0a36b7","assets/kingdom-autumn.webp":"ec6c0ceabba1097b7b51ea1106695580f60cdb4bcb33bc470551d75ce9927529","assets/works-autumn.webp":"8ed00370bc956c191008a6386f82c8265a6890daec4dcbffe1cf10fcb95ec66c","assets/cottage-winter.webp":"7fcf700611e91e2fde5305ac4c4a92b4e19009936806ff17fbce12f5b535e28f","assets/yard-winter.webp":"a7e1878f3a417d61c71d35e841389581348cb366ac191faacf57411caa03d613","assets/village-winter.webp":"9273c0f7e4a853ff02079f8712f9c7588e22177534a6a0599bca2b02f676d6e1","assets/wood-winter.webp":"3daab2833f86657d94aac39ff55937e88de209c5037a81ed8084555cb503401b","assets/meadow-winter.webp":"a515d8ee6c6caef6dee4fbf46d756a36fb7d264f6564d36aece66f3d06a775fb","assets/brook-winter.webp":"b2569886916fc296f3bc270addf275314c35ccd2129e6537d9b4b6dbb3ac1125","assets/fishing-dock-winter.webp":"96f54d77d6b81c67daf6fb6d8223200049744ac619d8a78f4bf364b2e2d1ae21","assets/fishing-bridge-winter.webp":"007787e49504f2cf27f9cd4b571faf713daf49fd54928b482dc66dea7e63da46","assets/fishing-pool-winter.webp":"1f2ac96759776b3fb4b42a54aeadad0afe3e81b830d0e5224ffd2e1e8b1a84ae","assets/garden-winter.webp":"b2d14e8c61f99b32615690830a2719f33f7d2ee353194743fd88146b0d2817f4","assets/lake-winter.webp":"88bf4f6567154a8362d9bd31eca7620d17164ec7a8c535c68748034913d70dba","assets/ranch-winter.webp":"fe6940ceff02510bf3afca55b74b5f3d6a7c17d5634fc7e8c41f92653b92b530","assets/terrace-winter.webp":"fcec0041d37f10f0b8329e5f6a37ea8490ac1047173e76c4b5401ba7a50af024","assets/wheat-winter.webp":"b240148a136c774ff75a0c3db4b82736fcb659676c5c13e5610cf973781a57ec","assets/kingdom-winter.webp":"2315411604148e0f7b8bc6a96d4424b16ef50fa7b48718b7f1317bb6eccfc53a","assets/works-winter.webp":"b8f54639e885c230cdda4efb57fd0b19e34fd5c5939f3b64fa313996dd751501","assets/cottage-spring.webp":"c85179a2783d8ae8bde5d7c934875db6db291b94ac362435bf76bd6776775f45","assets/yard-spring.webp":"74953d874148316605ddf249360cc08eea51006980d70281c712e5b166015ba8","assets/village-spring.webp":"61cf85304a06508743ba9421709821d4faf00db135d3dad0c1ede838c077784f","assets/wood-spring.webp":"059ac49f1b5c4fdf201cf893075ca9bfdae6231f839e9e89ea7fee0c3d0d5421","assets/meadow-spring.webp":"8bf1afed305125631b6e0b0f06ec5d74e10f6519db4c5da39240fa5a8a0e3898","assets/brook-spring.webp":"4030ac88b2ec0f255e0f102f19250e3ef7a6cf4a0c574f91773f0e6dc729b151","assets/fishing-dock-spring.webp":"e7b233ebc8937c7b7a5ba25b794fbac589812799cc727666a5bc500ff8786e9d","assets/fishing-bridge-spring.webp":"c86bd1abb2bf5267502e14606b629965cbacf881dc0678f01675bf881f800f12","assets/fishing-pool-spring.webp":"1a16932af54f564814311b2f9b6e4b43bbeae14ba52997ace3804a7d65afd97c","assets/garden-spring.webp":"937ad1843a24b3761d563fc32ac2c95a1092392bd35aff7013145d5e14b1cca4","assets/lake-spring.webp":"c3db920ce583a17af34a5ebe9ee4267f5c186dca38baa8a6c15b2835cf52dbc4","assets/ranch-spring.webp":"5885729f77d09f4a95f242a566eade74b4428c82faefb36591f673961f317159","assets/terrace-spring.webp":"5dac0d1dc2e4771b1554f583914bc2d64c943673216e024e970a5c2bef840467","assets/wheat-spring.webp":"44894b40a2c39de9b4890bc2c21e1e67eea2f0f2ae94639bfb7a457c131cfa13","assets/kingdom-spring.webp":"872cc1ca10f73cb6f554a92188721562be0cbc58f225d981b2a3a9e2d6560092","assets/works-spring.webp":"b04b2695717f56119fb629dffb5abb5fc872bd0fe43d831c7211fb71d8a118a8"};
self.coreHashes={"index.html":"a2fe1b3a479edc15450d07d9d095d42ad6fc97113517998e6e9341d82af2448c","valley-db1e93db5691.js":"db1e93db56919afb3a55b1b94a663cc6975fe6774744876c6d4d70c7d5c9ae6f","play.html":"a2fe1b3a479edc15450d07d9d095d42ad6fc97113517998e6e9341d82af2448c","manifest.webmanifest":"a1a166dfa1ee298cb6ee95f0ccef0b541d653431c71c88ac3c855a6ee9b1e40a","":"a2fe1b3a479edc15450d07d9d095d42ad6fc97113517998e6e9341d82af2448c"};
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
