'use strict';
const CACHE='jeileye-doctor-schedule-v196';
const SHELL=['./styles.css','./schedule.css','./typography.css','./bottom-sheet.css','./calendar-labels.css','./timetable.css','./refresh-banner.css','./fonts.css','./config.js','./app.js','./scripts/supabase-config.js','./scripts/holidays.js','./scripts/schedule-model.js','./scripts/schedule-source.js','./scripts/schedule-view.js','./scripts/timetable.js','./scripts/eye-tips.js','./scripts/pull-refresh.js','./scripts/app-install.js','./scripts/theme.js','./scripts/text-size.js','./manifest.webmanifest','./assets/logo.svg','./assets/icon.svg','./assets/icon-192.png','./assets/icon-512.png','./assets/doctor-placeholder.svg','./assets/symbol-white.svg','./assets/app-icon-192.png','./assets/app-icon-512.png','./assets/app-icon-180.png','./scripts/doctor-photos.js','./assets/doctors/doctor-1-400.webp','./assets/doctors/doctor-2-400.webp','./assets/doctors/doctor-3-400.webp','./assets/doctors/doctor-4-400.webp','./assets/doctors/doctor-5-400.webp'];
const documentResponse=response=>new Response(response.body,{status:response.status,statusText:response.statusText,headers:response.headers});
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(SHELL);const root=new URL('./',self.registration.scope).href,response=await fetch(root,{cache:'reload'});if(!response.ok)throw Error('App shell unavailable');await cache.put(root,documentResponse(response));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('jeileye-doctor-schedule-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url),scope=new URL(self.registration.scope);
  // Never cache the shared database, auth, or administrator. Offline schedules show an error.
  if(event.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  const relative='./'+url.pathname.slice(scope.pathname.length);
  const isDocument=relative==='./'||relative==='./index.html',key=isDocument?scope.href:event.request;
  if(!isDocument&&!SHELL.includes(relative)&&!relative.startsWith('./assets/fonts/subsets/'))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{const fetched=await fetch(isDocument?scope.href:event.request),response=isDocument?documentResponse(fetched):fetched;if(response.ok)await cache.put(key,response.clone());return response;}
    catch(error){const cached=await cache.match(key);if(cached)return isDocument?documentResponse(cached):cached;throw error;}
  })());
});
