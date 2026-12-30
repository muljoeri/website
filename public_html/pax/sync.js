// De koppeling met de telefoon. Zelfde regels als android/.../Sync.java: wijzig je hier iets, dan daar ook.
// Alles wordt op het apparaat versleuteld; Firebase ziet alleen onleesbare tekst, een teller (n) en een merkteken (r) dat bij elke wijziging verandert.
(root=>{
const E=new TextEncoder(),W=new TextDecoder(),b64=b=>{let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const norm=s=>String(s).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'');
const good=s=>/^[0-9A-HJKMNP-TV-Z]{20}$/.test(norm(s));
/** Van koppelcode naar sleutels; de code is al 100 willekeurige bits, dus zwaar rekenen is niet nodig. De sleutels zijn daarna niet meer uit te lezen, ook niet door deze pagina. */
async function keys(code){const S=crypto.subtle,k=await S.importKey('raw',E.encode(norm(code)),'HKDF',false,['deriveBits']),b=new Uint8Array(await S.deriveBits({name:'HKDF',hash:'SHA-256',salt:E.encode('nl.joerimul.grip/pax-1'),info:new Uint8Array()},k,768));
 return{aes:await S.importKey('raw',b.slice(0,32),'AES-GCM',false,['encrypt','decrypt']),mac:await S.importKey('raw',b.slice(32,64),{name:'HMAC',hash:'SHA-256'},false,['sign']),room:b64(b.slice(64)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'')}}
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const canon=x=>x===undefined?'':Array.isArray(x)?'['+x.map(canon)+']':obj(x)?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k]))+'}':JSON.stringify(x),eq=(a,b)=>canon(a)===canon(b);
/** Voegt twee versies samen op basis van de laatste gedeelde versie, veld voor veld. Is hetzelfde veld op twee plekken gewijzigd, dan wint de eigen wijziging. */
function merge(b,m,t){if(eq(m,t)||eq(m,b))return t;if(eq(t,b))return m;if(!obj(m)||!obj(t))return m;const B=obj(b)?b:{},o={};for(const k of new Set([...Object.keys(t),...Object.keys(m)])){const v=merge(B[k],m[k],t[k]);if(v!==undefined)o[k]=v}return o}

class Err extends Error{constructor(c){super(c);this.code=c}}
class Sync{
 /** o: url, k (sleutels), state (bewaarde stand), save(state), change(), status(s) */
 constructor(o){Object.assign(this,{save(){},change(){},status(){}},o);this.docs=new Map(o.state?.docs||[]);this.base=new Map(o.state?.base||[]);this.ids=new Map();this.last=null;this.st='bezig';this.at=o.state?.at||0}
 get(p){return this.docs.get(p)??null}
 all(c){return[...this.docs].filter(([p])=>p.startsWith(c+'/')).map(([p,j])=>[p.slice(c.length+1),j])}
 put(p,j){if(j===null)this.docs.delete(p);else this.docs.set(p,j);this.keep();this.poke()}
 u(path){const[a,q]=this.url.split('?');return a+'/p/'+this.k.room+path+'.json'+(q?'?'+q:'')}
 keep(){this.save({docs:[...this.docs],base:[...this.base],at:this.at})}
 say(s){if(s!==this.st){this.st=s;this.status(s)}}
 poke(ms=500){clearTimeout(this.t);this.t=setTimeout(()=>this.run().catch(()=>{}),ms)}
 async id(p){let i=this.ids.get(p);if(!i){i=[...new Uint8Array(await crypto.subtle.sign('HMAC',this.k.mac,E.encode(p))).subarray(0,16)].map(x=>x.toString(16).padStart(2,'0')).join('');this.ids.set(p,i)}return i}
 async enc(id,n,p,j){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:E.encode(id+'.'+n)},this.k.aes,E.encode(JSON.stringify({p,j})))),b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);return b64(b)}
 async dec(id,n,c){const b=un64(c);return JSON.parse(W.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:E.encode(id+'.'+n)},this.k.aes,b.subarray(12))))}
 async http(m,path,body){let r;try{r=await(this.fetch||fetch)(this.u(path),{method:m,body:body&&JSON.stringify(body),cache:'no-store'})}catch{throw new Err('geen_verbinding')}
  if(r.status===401||r.status===403)throw new Err('geweigerd');if(!r.ok)throw new Err('fout_'+r.status);return r.json()}
 async run(){if(this.busy)return this.busy.then(()=>this.run(),()=>this.run());return this.busy=this.loop().finally(()=>{this.busy=null})}
 async loop(){try{for(let i=0;;i++){await this.pull();if(!await this.push())break;if(i>7)throw new Err('geweigerd')}this.at=Date.now();this.keep();this.say('ok')}
  catch(e){this.last=null;this.say(e.code||'fout');if(!['weg','geweigerd'].includes(e.code))this.poke(Math.min(60000,this.w=(this.w||2500)*2));throw e}this.w=0}
 async pull(){const r=await this.http('GET','/r');if(r===null)throw new Err('weg');if(r===this.last)return;
  const D=await this.http('GET','/d')||{},row=new Map([...this.base].map(([p,b])=>[b.id,p])),main=await this.id('app/state');if(this.base.has('app/state')&&!D[main])throw new Err('weg');
  const got=[];for(const[id,x]of Object.entries(D)){const b=this.base.get(row.get(id));if(b&&b.h===x.c.slice(0,16)&&b.n===x.n)continue;let v;try{v=await this.dec(id,x.n,x.c)}catch{continue}if(await this.id(v.p)===id)got.push({id,n:x.n,h:x.c.slice(0,16),...v})}
  let ch=false;const set=(p,j)=>{if(this.get(p)!==j){j===null?this.docs.delete(p):this.docs.set(p,j);ch=true}};
  for(const g of got){const L=this.get(g.p),b=this.base.get(g.p);if(L!==null&&L!==(b?b.j:null)){const m=merge(b&&JSON.parse(b.j),JSON.parse(L),JSON.parse(g.j));set(g.p,eq(m,JSON.parse(g.j))?g.j:JSON.stringify(m))}else set(g.p,g.j);this.base.set(g.p,{id:g.id,n:g.n,h:g.h,j:g.j})}
  for(const[p,b]of[...this.base])if(!D[b.id]){if(this.get(p)===b.j)set(p,null);this.base.delete(p)}
  this.last=r;if(ch||got.length){this.keep();if(ch)this.change()}}
 async push(){const u={},done=[];
  for(const[p,j]of[...this.docs]){const b=this.base.get(p);if(b?.j===j)continue;const id=await this.id(p),n=(b?.n||0)+1,c=await this.enc(id,n,p,j);u['d/'+id]={n,c};done.push(()=>this.base.set(p,{id,n,h:c.slice(0,16),j}))}
  for(const[p,b]of[...this.base])if(!this.docs.has(p)){u['d/'+b.id]=null;done.push(()=>this.base.delete(p))}
  if(!done.length)return false;u.r=crypto.randomUUID();this.last=null;
  try{await this.http('PATCH','',u)}catch(e){if(e.code==='geweigerd')return true;throw e}done.forEach(f=>f());this.keep();return true}
 /** Luistert mee zolang de app openstaat; valt de lijn weg, dan elke minuut opnieuw. */
 listen(){const open=()=>{this.es?.close();const s=this.es=new EventSource(this.u('/r'));s.addEventListener('put',e=>{if(JSON.parse(e.data).data!==this.last)this.poke(50)})};open();
  this.iv=setInterval(()=>{if(this.es.readyState===2)open();if(this.es.readyState!==1||this.st!=='ok')this.poke(0)},60000)}
 stop(){this.es?.close();clearInterval(this.iv);clearTimeout(this.t)}
}
root.PaxSync={Sync,keys,norm,good,merge,eq};
})(typeof window==='undefined'?globalThis:window);
