/* Opens the encrypted files for a browser that has the key. Without it every file on the server is unreadable. */
const S=self.registration.scope;let mem=null;
const key=()=>new Promise((ok,no)=>{const r=indexedDB.open('my-classes',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>no(r.error);r.onsuccess=()=>{const d=r.result,q=d.transaction('k').objectStore('k').get('key');q.onsuccess=()=>{d.close();ok(q.result?.link?q.result.key:null)};q.onerror=()=>{d.close();ok(null)}}});
const open=async(k,b)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12)));
async function state(fresh){if(mem&&!fresh&&Date.now()-mem.at<6e4)return mem;const k=await key();if(!k)return mem=null;
 try{const r=await fetch(S+'x/list',{cache:'no-cache'});if(!r.ok)throw 0;mem={k,at:Date.now(),map:JSON.parse(new TextDecoder().decode(await open(k,await r.arrayBuffer())))}}catch(e){if(e?.name=='OperationError')return mem=null;if(!mem)throw e}return mem}
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='reset'){mem=null;e.ports[0]?.postMessage(1)}});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(S))return;let p=decodeURIComponent(u.href.slice(S.length).split(/[?#]/)[0]);if(p.startsWith('x/')||p=='sw.js'||p=='robots.txt')return;e.respondWith(serve(p||'index.html',e.request))});
async function serve(p,req){const nav=req.mode=='navigate',gate=()=>fetch(S+'index.html',{cache:'no-store'});let s;
 try{s=await state()}catch(x){return new Response('No connection. Check the internet and reload.',{status:503,headers:{'content-type':'text/plain'}})}
 if(!s)return nav?p=='index.html'?gate():Response.redirect(S):new Response('Locked',{status:403});
 let f=s.map[p];if(!f){s=await state(1).catch(()=>s);f=s?.map[p]}
 if(!f)return nav?Response.redirect(S):new Response('Not found',{status:404});
 let r;try{r=await fetch(S+'x/'+f.i);if(r.status==404){s=await state(1);f=s.map[p];r=await fetch(S+'x/'+f.i)}}catch(x){return new Response('No connection. Check the internet and reload.',{status:503,headers:{'content-type':'text/plain'}})}
 if(!r.ok)return new Response('Not found',{status:404});
 const b=await open(s.k,await r.arrayBuffer()),h={'content-type':f.t,'cache-control':'no-store','accept-ranges':'bytes'},g=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range')||'');
 if(g){const a=+g[1],z=Math.min(g[2]?+g[2]:b.length-1,b.length-1);return new Response(b.slice(a,z+1),{status:206,headers:{...h,'content-range':`bytes ${a}-${z}/${b.length}`}})}
 return new Response(b,{headers:h})}
