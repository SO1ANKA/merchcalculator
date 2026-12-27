const SCOPE=new URL(self.registration.scope);
const PREFIX=`solyanka:${SCOPE.pathname}:`;
const CACHE=PREFIX+'pixel-club-yuna-03';
const FILES=[
  "app.mjs",
  "assets/gifs/cats.gif",
  "assets/gifs/ducklings.gif",
  "assets/gifs/fireflies.gif",
  "assets/gifs/heart.gif",
  "assets/gifs/rabbits.gif",
  "assets/gifs/sparkles.gif",
  "assets/gifs/sprouts.gif",
  "assets/pixel-sky.svg",
  "assets/merch-pixel-bold.ttf",
  "assets/Pixelify-OFL.txt",
  "club.css",
  "club.mjs",
  "pocket-art.mjs",
  "appearance.css",
  "appearance.mjs",
  "assets/brand-main.webp",
  "assets/chiikawa/01.jpg",
  "assets/chiikawa/02.jpg",
  "assets/chiikawa/03.jpg",
  "assets/chiikawa/04.jpg",
  "assets/chiikawa/05.jpg",
  "assets/chiikawa/06.jpg",
  "assets/chiikawa/07.jpg",
  "assets/chiikawa/08.jpg",
  "assets/chiikawa/09.jpg",
  "assets/chiikawa/10.jpg",
  "assets/chiikawa/11.jpg",
  "assets/favicon.svg",
  "assets/kei-chibi.webp",
  "assets/kei-explain.webp",
  "assets/kei-folded.webp",
  "assets/kei-neutral.webp",
  "assets/leya-bin.webp",
  "assets/neli-computer.webp",
  "assets/novel-xp.jpg",
  "assets/team.webp",
  "assets/wallpaper-landscape.webp",
  "assets/wallpaper-portrait.webp",
  "assets/yuna-happy.webp",
  "assets/yuna-mop.webp",
  "assets/yuna-notes.webp",
  "assets/yuna-portrait.webp",
  "assets/yuna-surprised.webp",
  "collaboration.mjs",
  "comfort.css",
  "domain.mjs",
  "easter-egg.mjs",
  "index.html",
  "list-controls.mjs",
  "manifest.webmanifest",
  "photo-cache.mjs",
  "pixels.mjs",
  "render-shell.mjs",
  "retro.css",
  "storage.mjs",
  "styles.css",
  "viewport.mjs",
  "yuna.mjs"
];
const URLS=new Set(FILES.map(file=>new URL(file,SCOPE).href));
// Keep the full mesh out of the installation and the upgrade copy.
const MESH=new URL('assets/yuna.bin',SCOPE).href;
const TEXTURE='assets/yuna.webp';
const ON_DEMAND=new Set([MESH,new URL(TEXTURE,SCOPE).href]);
const INDEX=new URL('index.html',SCOPE).href;
// Reuse only unchanged illustrations. The new cast replaces files under
// their old URLs. Fetch them afresh even when upgrading from a warm cache.
const inkRelease=PREFIX+'pixel-club-ink-02';
const unchangedArtwork=[PREFIX+'pixel-club-yuna-02',PREFIX+'pixel-club-yuna-01',PREFIX+'pixel-club-sky-07',PREFIX+'pixel-club-sky-06',PREFIX+'pixel-club-sky-05',PREFIX+'pixel-club-sky-04',PREFIX+'pixel-club-sky-02'];
const newPortraits=/^assets\/(?:kei-(?:neutral|explain|folded)|yuna-portrait)\.webp$/;
const newCast=/^assets\/(?:kei-|yuna-|leya-|neli-|team\.)/;
async function installRelease(){
  const cache=await caches.open(CACHE);
  const known=[PREFIX+'pixel-17',PREFIX+'pixel-18',PREFIX+'pixel-18b',PREFIX+'pixel-18-release',PREFIX+'pixel-club-02',PREFIX+'pixel-club-03',PREFIX+'pixel-club-04',PREFIX+'pixel-club-05',PREFIX+'pixel-club-cast-01',inkRelease];
  const keys=await caches.keys();
  const previous=unchangedArtwork.find(name=>keys.includes(name))||keys.find(name=>known.includes(name));
  const source=previous&&await caches.open(previous);
  const pending=new Set(URLS);
  if(source){
    const refresh=unchangedArtwork.includes(previous)?null:previous===inkRelease?newPortraits:newCast;
    // Copy an existing texture if available. A missing one stays on demand.
    for(const file of [...FILES,TEXTURE]){
      if(!file.startsWith('assets/')||refresh?.test(file))continue;
      const key=new URL(file,SCOPE).href;
      try{
        const response=await source.match(key);
        if(response?.ok){await cache.put(key,response);pending.delete(key);}
      }catch{ /* Fetch any unavailable file along with the new release. */ }
    }
  }
  // A new release must not install old JavaScript from the browser HTTP cache.
  await cache.addAll([...pending].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
}
self.addEventListener('install',event=>event.waitUntil(installRelease()));
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==SCOPE.origin)return;
  // Keep a single cache entry per static file, including Telegram launch URLs.
  url.search='';url.hash='';
  let key=url.href===SCOPE.href?INDEX:url.href;
  // Keep an already-open tab from the previous PNG release working.
  if(key.endsWith('.png')&&URLS.has(key.replace(/\.png$/,'.webp')))key=key.replace(/\.png$/,'.webp');
  if(!URLS.has(key)&&!ON_DEMAND.has(key))return;
  event.respondWith((async()=>{
    // Installed files form one release. Serve them immediately, even if the
    // network is slow; a new worker/cache refreshes the release on update.
    const cache=await caches.open(CACHE).catch(()=>null),cached=await cache?.match(key).catch(()=>null);
    if(cached)return cached;
    try{
      // The old release used this URL for the cropped mesh.
      const response=await fetch(key,key===MESH?{cache:'reload'}:undefined);
      if(response.ok && cache)await cache.put(key,response.clone()).catch(()=>{});
      return response;
    }catch{
      return Response.error();
    }
  })());
});
