'use strict';
let installPrompt=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
window.installEdgebook=async()=>{
 if(installPrompt){await installPrompt.prompt();installPrompt=null;return;}
 toast('iPhone: Share → Add to Home Screen. Android: browser menu → Install app. Use HTTPS.');
};
if('serviceWorker' in navigator && window.isSecureContext)navigator.serviceWorker.register('/sw.js').catch(()=>{});
