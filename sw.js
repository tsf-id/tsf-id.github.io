// Studio Kita – service worker: buka cepat (cache) + push notification.
const EXEC='https://script.google.com/macros/s/AKfycbwpnYDsDyrCT-MhlPyBwI58klzF_5hxRIg8bC_bCWcC7YudIes6vVhmzMyjwzsVSECQ/exec',C='sk-443-enabah-1',SHELL=['./','manifest.json','studio-kita-logo.png','studio-kita-icon-192.png','studio-kita-icon-180.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('sk-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||!r.url.startsWith(self.registration.scope))return;
  if(['/staging/'].some(p=>u.pathname.startsWith(p)))return;
  const key=r.mode==='navigate'?new URL('./',self.registration.scope).href:r;
  e.respondWith(caches.open(C).then(c=>c.match(key).then(hit=>{
    const net=fetch(r).then(res=>{if(res.ok)c.put(key,res.clone());return res}).catch(()=>hit);
    return hit||net;
  })));
});
self.addEventListener('push',e=>{e.waitUntil((async()=>{
  let m=null;
  try{const s=await self.registration.pushManager.getSubscription();
    const r=await fetch(EXEC,{method:'POST',body:JSON.stringify({act:'pushPull',endpoint:s&&s.endpoint})});
    const j=await r.json();m=(j&&j.list&&j.list[0])||null}catch(x){}
  await self.registration.showNotification(m&&m.title||'Studio Kita',{
    body:m?(m.body||''):'Ada kabar baru. Ketuk untuk membuka.',
    icon:'studio-kita-icon-192.png',
    tag:m?[m.type,m.id,m.ts].join('|'):'sk',
    data:m?{type:m.type,id:m.id}:{}
  });
  try{if(navigator.setAppBadge){const n=(await self.registration.getNotifications()).length;await navigator.setAppBadge(n)}}catch(x){}
})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const d=e.notification.data||{};e.waitUntil((async()=>{
  const cs=await clients.matchAll({type:'window',includeUncontrolled:true});
  for(const c of cs){if(c.url.startsWith(self.registration.scope)){if(d.type)c.postMessage({tsGo:d});return c.focus()}}
  return clients.openWindow(self.registration.scope+(d.type?'?go='+encodeURIComponent(JSON.stringify(d)):''));
})())});
