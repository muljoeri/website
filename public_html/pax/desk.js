window.PAX_URL="https://pax-jmul-default-rtdb.europe-west1.firebasedatabase.app";
// Brug voor de computer: geeft het scherm dezelfde bouwstenen als op de telefoon, maar dan uit de koppeling
(()=>{const{Sync,keys,good}=PaxSync,url=window.PAX_URL,J=JSON.stringify;document.documentElement.classList.add('desk');
const idb=(m,f)=>new Promise((ok,no)=>{const o=indexedDB.open('pax',1);o.onupgradeneeded=()=>o.result.createObjectStore('kv');o.onerror=()=>no(o.error);o.onsuccess=()=>{const d=o.result,t=d.transaction('kv',m),r=f(t.objectStore('kv'));t.oncomplete=()=>{d.close();ok(r?.result)};t.onerror=()=>{d.close();no(t.error)}}});
const get=k=>idb('readonly',s=>s.get(k)),set=o=>idb('readwrite',s=>{for(const[k,v]of Object.entries(o))v===null?s.delete(k):s.put(v,k)});
let sy=null,ready,dub=false,st;const go=new Promise(r=>{ready=r}),subs=new Set(),watch=new Set(),D=window.PaxDesk={st:()=>dub?'dubbel':sy?sy.st:st||'los',at:()=>sy?.at,fresh(){}};
const all=()=>{subs.forEach(g=>g());watch.forEach(g=>g());D.fresh()};
// Bewaarde stand: versleuteld met de koppelsleutel, zodat er geen leesbare taken op de schijf staan
const seal=async(k,o)=>{const iv=crypto.getRandomValues(new Uint8Array(12));return{iv,c:await crypto.subtle.encrypt({name:'AES-GCM',iv},k.aes,new TextEncoder().encode(J(o)))}},unseal=async(k,b)=>JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.iv},k.aes,b.c)));
let next=null,saving=false;const save=async o=>{next=o;if(saving)return;saving=true;while(next){const n=next;next=null;const s=sy;if(!s)break;try{const b=await seal(s.k,n);if(sy===s)await set({stand:b})}catch{}}saving=false};
const make=(k,state)=>new Sync({url,k,state,save,change:all,status(s){if(s==='weg')los('weg');else D.fresh()}});
function los(w){sy?.stop();sy=null;st=w;return set({sleutel:null,stand:null}).then(()=>{D.fresh();if(w!=='weg')location.reload()})}
function hoi(){const u=navigator.userAgent,os=/Windows/.test(u)?'Windows-computer':/Mac OS/.test(u)?'Mac':/CrOS/.test(u)?'Chromebook':/Android|iPhone/.test(u)?'telefoon':'computer',t=Math.floor(Date.now()/864e5);get('ik').then(async i=>{if(!i){i='pc'+crypto.randomUUID().slice(0,8);await set({ik:i})}const o=JSON.parse(sy?.get('pc/'+i)||'null');if(sy&&o?.t!==t)sy.put('pc/'+i,J({os,t}))})}
D.pair=async code=>{if(!good(code))throw{code:'code'};const k=await keys(code),s=make(k);s.save=()=>{};s.status=()=>{};try{await s.run()}catch(e){s.stop();throw e.code==='weg'?{code:'onbekend'}:e}s.save=save;s.status=make(k).status;sy=s;await set({sleutel:k,stand:await seal(k,{docs:[...s.docs],base:[...s.base],at:s.at})});s.listen();hoi();ready();all()};
D.unpair=()=>los();
/** Vraagt de telefoon om de afspraak bij deze taak gelijk te maken. */
const zo=new Set();D.plan=(id,ev)=>{zo.add(id);setTimeout(()=>{zo.delete(id);sy?.put('ag/'+id,J({ev:ev||null,t:Date.now()}))})};D.pend=id=>zo.has(id)||!!sy?.get('ag/'+id); // eerst de taak zelf, dan pas de vraag
D.cal=()=>JSON.parse(sy?.get('cal/0')||'null');

const meta={fromCache:false,hasPendingWrites:false},snap=(id,j)=>({id,exists:j!=null,data:()=>JSON.parse(j),metadata:meta}),sub=g=>{subs.add(g);setTimeout(g);return()=>subs.delete(g)};
const db={doc:p=>({set:async v=>sy?.put(p,J(v)),delete:async()=>sy?.put(p,null),onSnapshot:f=>sub(()=>sy&&f(snap(p.split('/')[1],sy.get(p))))}),collection:c=>({onSnapshot:f=>sub(()=>sy&&f({docs:sy.all(c).map(([k,j])=>snap(k,j)),metadata:meta}))})};
const list=i=>{const c=D.cal();if(!c)throw{code:'geen_agenda'};if(c.err)throw{code:c.err};return{payload:{summary:c.naam,events:c.ev[i.calendarId||'']||[]},cache:{storedAt:c.at}}};
const mcp={async callTool(s,t){if(t==='list_calendars'){const c=D.cal();return{payload:{calendars:c?.cals||[]}}}throw{code:'tool_error'}},watchTool(s,t,i,h){let old;const g=()=>{const j=sy?.get('cal/0')||'';if(j===old)return;old=j;try{h({type:'data',result:list(i)})}catch(error){h({type:'error',error})}};watch.add(g);setTimeout(g);return()=>watch.delete(g)},async invalidate(){}};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition,h={};let r=null;
const dict=SR&&{start:()=>new Promise((ok,no)=>{r=new SR();r.lang='nl-NL';r.continuous=r.interimResults=true;r.onstart=()=>{h.s({state:'listening'});ok()};r.onresult=e=>{let p='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript.trim();if(e.results[i].isFinal)h.f({text:t});else p+=t+' '}if(p)h.p({text:p.trim()})};r.onerror=e=>{no({code:e.error==='not-allowed'?'not_granted':e.error})};r.onend=()=>{r=null;h.s({state:'idle'});h.e?.();h.e=null};r.start()}),stop:()=>new Promise(ok=>{if(!r)return ok();h.e=ok;r.stop()}),onState(f){h.s=f},onPartial(f){h.p=f},onFinal(f){h.f=f}};
window.claude={use:w=>w==='dictation'?Promise.resolve(dict||null):w==='sample'?Promise.resolve(null):go.then(()=>w==='db'?db:mcp)};
addEventListener('online',()=>sy?.poke(0));addEventListener('focus',()=>sy?.poke(0));
document.addEventListener('keydown',e=>{if(e.key==='n'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)&&!document.querySelector('[role=dialog]')){const b=document.querySelector('.bar [data-a=add]');if(b){e.preventDefault();b.click()}}});
// Eén venster tegelijk, anders overschrijven twee vensters elkaars bewaarde stand
async function start(){let k,b;try{k=await get('sleutel');b=k&&await get('stand')}catch{}if(k){let s;try{s=b&&await unseal(k,b)}catch{}sy=make(k,s||undefined);if(!s)await sy.run().catch(()=>{});if(!sy)return;sy.listen();sy.poke(0);hoi();ready();all()}D.fresh()}
const L=navigator.locks;if(L)L.request('pax',{ifAvailable:true},l=>{if(l){start();return new Promise(()=>{})}dub=true;D.fresh();L.request('pax',()=>{dub=false;start();return new Promise(()=>{})})});else start();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{})})();
