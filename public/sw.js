'use strict';
// An installable, network-only worker. Never cache signed-in pages, account data,
// API responses or screenshots. Local journal drafts remain in browser storage.
self.addEventListener('install',()=>{});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('edgebook-'))await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',()=>{});
