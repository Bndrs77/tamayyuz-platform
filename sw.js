/* الشبكة أولاً ثم النسخة المخزنة: التحديثات تصل فوراً، والتطبيق يفتح دون اتصال. لا نخزّن أي طلب إلى Supabase */
const C='tmz-app';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET'||new URL(r.url).origin!=location.origin)return;
e.respondWith(fetch(r).then(x=>{if(x.ok){const c=x.clone();e.waitUntil(caches.open(C).then(k=>k.put(r.mode=='navigate'?'./':r,c)))}return x}).catch(async()=>await caches.match(r.mode=='navigate'?'./':r)||Response.error()))});
