// 收到通知就跳出來，並請開著的首頁重新讀資料。不存任何資料
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
const pages=()=>clients.matchAll({type:'window',includeUncontrolled:true});
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
  e.waitUntil(Promise.all([self.registration.showNotification(d.title||'日報表',{body:d.body||'',tag:d.tag||'daily',icon:'icon-192.png',requireInteraction:true}),pages().then(l=>l.forEach(c=>c.postMessage('load')))]))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(pages().then(l=>l[0]?l[0].focus():clients.openWindow('./')))});
