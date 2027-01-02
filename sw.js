// 收到通知就跳出來，並請開著的首頁重新讀資料；首頁真的有出聲時通知才靜音，不響兩次。
// 總部訊息不等 Google：直接交給開著的首頁，也放在這台裝置，點進去馬上看得到；首頁讀到最新資料或登出就清掉
const SW=5;
self.addEventListener('install',()=>self.skipWaiting());
// 1/2 試過把網頁也存一份，iPad 反而變慢，撤掉；以前存的清掉
self.addEventListener('activate',e=>e.waitUntil(Promise.all([clients.claim(),caches.delete('daily-page').catch(()=>{})])));
// 放在這台裝置：iPad 上網頁讀不到暫存（caches），所以資料庫（indexedDB）也放一份。記不到也不能擋通知
const db=()=>new Promise((r,x)=>{const q=indexedDB.open('daily',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>r(q.result);q.onerror=()=>x(q.error)});
const put=async(k,o)=>{await Promise.allSettled([(async()=>(await caches.open('daily-news')).put('./'+k,new Response(JSON.stringify(o))))(),(async()=>{const d=await db();await new Promise((r,x)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(o,k);t.oncomplete=r;t.onerror=()=>x(t.error)});d.close()})()])};
const soon=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
// 請首頁重新讀資料，並問它有沒有出聲；半秒內沒回答就當作沒有，通知自己響
const ask=c=>new Promise(r=>{const m=new MessageChannel();m.port1.onmessage=e=>r(e.data===true);setTimeout(()=>r(false),500);c.postMessage('load',[m.port2])});
const pages=()=>clients.matchAll({type:'window',includeUncontrolled:true});
// 重新發送的：先收掉同一則還沒滑掉的舊通知，畫面上只留一則
const clear=id=>id?self.registration.getNotifications().then(l=>l.filter(n=>n.tag.startsWith(id)).forEach(n=>n.close())).catch(()=>{}):Promise.resolve();
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
  const at=Date.now(),msg=d.msg?{...d.msg,text:d.body,at}:null,kept=Promise.all([put('push',{t:at}),msg&&put('news/'+msg.id,msg)]).catch(()=>{});e.waitUntil(kept);
  e.waitUntil(soon(kept,800).then(()=>clear(d.old)).then(pages).then(l=>Promise.all(l.map(c=>{if(msg)c.postMessage({news:msg});return ask(c)}))).then(a=>self.registration.showNotification(d.title||'日報表',{body:d.body||'',tag:d.tag||'daily',icon:'icon-192.png',requireInteraction:true,silent:a.some(x=>x),data:msg})))});
self.addEventListener('notificationclick',e=>{const m=e.notification.data,t=Date.now(),give=c=>c&&c.postMessage({news:m,tap:t});e.notification.close();e.waitUntil(put('tap',{t}).catch(()=>{}));
  e.waitUntil(pages().then(l=>{if(l[0]){give(l[0]);return l[0].focus()}return clients.openWindow('./').then(give)}))});
// 「系統」頁問版本；順便各放一筆，讓網頁看哪一種讀得到
self.addEventListener('message',e=>{if(e.data==='ver')e.waitUntil(put('self',{t:Date.now()}).catch(()=>{}).then(()=>e.ports[0]?.postMessage(SW)))});
