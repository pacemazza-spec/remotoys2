import {id,normalize,newJob,windowEnd,advance,PAGE} from './model.mjs';
const env=(k:string)=>Deno.env.get(k)||'';
const base=env('SUPABASE_URL'), service=env('SUPABASE_SERVICE_ROLE_KEY'), origin='https://remotoys.cl', api='https://api.mercadolibre.com', callback=base+'/functions/v1/mercadolibre-history';
const cors={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type','Vary':'Origin','Cache-Control':'no-store','Referrer-Policy':'no-referrer'};
class Safe extends Error{status:number;constructor(message:string,status=400){super(message);this.status=status}}
const json=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{...cors,'Content-Type':'application/json'}});
const enc=new TextEncoder(),dec=new TextDecoder();
function bytes(s:string){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
function b64(b:Uint8Array){return btoa(String.fromCharCode(...b))}
function url64(b:Uint8Array){return b64(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function random(){return url64(crypto.getRandomValues(new Uint8Array(32)))}
async function hash(s:string){return new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)))}
async function key(){const b=bytes(env('ML_TOKEN_ENCRYPTION_KEY'));if(b.length!==32)throw new Safe('Falta configurar cifrado del servidor.',503);return crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt'])}
async function seal(value:unknown){const iv=crypto.getRandomValues(new Uint8Array(12));return b64(iv)+'.'+b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(),enc.encode(JSON.stringify(value)))))}
async function open(s:string){const [iv,data]=s.split('.');return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv)},await key(),bytes(data))))}
const hashState=async(s:string)=>Array.from(await hash(s),n=>n.toString(16).padStart(2,'0')).join('');
async function http(url:string,opts:RequestInit={}){
 const r=await fetch(url,{...opts,redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw new Safe('Servicio remoto no disponible ('+r.status+').',r.status===429?429:502);
 const raw=await r.text();return raw?JSON.parse(raw):null;
}
async function db(table:string,query:Record<string,string>={},method='GET',body?:unknown,prefer='return=representation'){
 const u=new URL(base+'/rest/v1/'+table);for(const [k,v] of Object.entries(query))u.searchParams.set(k,v);
 return http(u.href,{method,headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json',Prefer:prefer},...(body===undefined?{}:{body:JSON.stringify(body)})});
}
const ownerFilter=(owner:string)=>({owner_id:'eq.'+owner});
async function member(owner:string){const rows=await db('rt_admin_members',{select:'role',user_id:'eq.'+owner,role:'eq.owner',limit:'1'});if(rows.length!==1)throw new Safe('Acceso exclusivo del propietario.',403)}
async function authorize(req:Request){
 const token=req.headers.get('Authorization')?.match(/^Bearer ([A-Za-z0-9._-]+)$/)?.[1];if(!token)throw new Safe('Autenticación requerida.',401);
 let user;try{user=await http(base+'/auth/v1/user',{headers:{apikey:service,Authorization:'Bearer '+token}})}catch{throw new Safe('Sesión inválida.',401)}
 const p=token.split('.')[1];let claims;try{claims=JSON.parse(dec.decode(bytes(p.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(p.length/4)*4,'='))))}catch{throw new Safe('Sesión inválida.',401)}
 if(claims.sub!==user.id||claims.aal!=='aal2'||claims.exp<=Date.now()/1000)throw new Safe('Se requiere MFA.',403);await member(user.id);return user.id as string;
}
async function account(owner:string){return (await db('rt_ml_accounts',{...ownerFilter(owner),limit:'1'}))[0]}
async function locked(owner:string,fn:(a:any,lease:string)=>Promise<any>){
 const lease=crypto.randomUUID(),now=new Date().toISOString(),until=new Date(Date.now()+120000).toISOString();
 const a=(await db('rt_ml_accounts',{...ownerFilter(owner),or:'(lease_until.is.null,lease_until.lt.'+now+')'},'PATCH',{lease_id:lease,lease_until:until}))[0];
 if(!a)throw new Safe('Otra operación está en curso. Reintenta.',409);
 try{return await fn(a,lease)}finally{await db('rt_ml_accounts',{...ownerFilter(owner),lease_id:'eq.'+lease},'PATCH',{lease_id:null,lease_until:null}).catch(()=>{})}
}
async function save(owner:string,lease:string,values:Record<string,unknown>){const r=await db('rt_ml_accounts',{...ownerFilter(owner),lease_id:'eq.'+lease},'PATCH',{...values,updated_at:new Date().toISOString()});if(r.length!==1)throw new Safe('Operación vencida; reintenta.',409)}
async function tokenRequest(fields:Record<string,string>){
 const t=await http(api+'/oauth/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},body:new URLSearchParams({...fields,client_id:env('ML_CLIENT_ID'),client_secret:env('ML_CLIENT_SECRET')})});
 if(typeof t.access_token!=='string'||typeof t.refresh_token!=='string'||!Number.isFinite(t.expires_in)||t.expires_in<60)throw new Safe('Respuesta OAuth inválida.',502);return t;
}
async function tokenValues(t:any){return {token_cipher:await seal({access_token:t.access_token,refresh_token:t.refresh_token}),expires_at:new Date(Date.now()+t.expires_in*1000).toISOString()}}
async function access(a:any,owner:string,lease:string){const old=await open(a.token_cipher);if(Date.parse(a.expires_at)>Date.now()+60000)return old.access_token;
 const t=await tokenRequest({grant_type:'refresh_token',refresh_token:old.refresh_token});if(id(t.user_id)!==a.seller_id)throw new Safe('Vendedor no coincide.',403);await save(owner,lease,await tokenValues(t));return t.access_token;
}
function redirect(result:string){return new Response(null,{status:303,headers:{Location:origin+'/admin/?ml='+result,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})}
async function oauth(req:Request){
 const u=new URL(req.url),state=u.searchParams.get('state'),code=u.searchParams.get('code');if(!state||!/^[A-Za-z0-9_-]{43}$/.test(state)||!code||code.length>4096)return redirect('error');
 const rows=await db('rt_ml_oauth_states',{state_hash:'eq.'+await hashState(state),expires_at:'gt.'+new Date().toISOString()},'DELETE');
 if(rows.length!==1)return redirect('error');const s=rows[0];await member(s.owner_id);
 await locked(s.owner_id,async(a,lease)=>{const t=await tokenRequest({grant_type:'authorization_code',code,redirect_uri:callback,code_verifier:await open(s.verifier_cipher)});const seller=id(t.user_id);
 if(a.seller_id&&a.seller_id!==seller)throw new Safe('La cuenta no coincide con el vendedor previamente conectado.',409);
 const me=await http(api+'/users/me',{headers:{Authorization:'Bearer '+t.access_token}});if(id(me.id)!==seller||me.site_id!=='MLC')throw new Safe('Se requiere una cuenta de Mercado Libre Chile.',403);
 await save(s.owner_id,lease,{seller_id:seller,...await tokenValues(t)});
 });return redirect('connected');
}
Deno.serve(async(req:Request)=>{
 try{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(!base||!service||!env('ML_CLIENT_ID')||!env('ML_CLIENT_SECRET')||!env('ML_TOKEN_ENCRYPTION_KEY'))throw new Safe('Integración todavía no configurada en el servidor.',503);
  if(req.method==='GET'){try{return await oauth(req)}catch{return redirect('error')}}
  if(req.method!=='POST'||req.headers.get('Origin')!==origin)throw new Safe('Origen o método no autorizado.',403);
  const owner=await authorize(req),body=await req.json(),action=body.action;
  if(action==='connect'){
   await key();await db('rt_ml_accounts',{},'POST',{owner_id:owner},'resolution=ignore-duplicates,return=minimal');
   await db('rt_ml_oauth_states',{owner_id:'eq.'+owner},'DELETE');
   const state=random(),verifier=random();await db('rt_ml_oauth_states',{},'POST',{state_hash:await hashState(state),owner_id:owner,verifier_cipher:await seal(verifier),expires_at:new Date(Date.now()+600000).toISOString()});
   const u=new URL('https://auth.mercadolibre.cl/authorization');u.search=new URLSearchParams({response_type:'code',client_id:env('ML_CLIENT_ID'),redirect_uri:callback,state,code_challenge:url64(await hash(verifier)),code_challenge_method:'S256'}).toString();return json({url:u.href});
  }
  if(action==='status'){const a=await account(owner);const orders=a?.seller_id?await db('rt_ml_orders',{...ownerFilter(owner),seller_id:'eq.'+a.seller_id,select:'order_id,created_at,status,currency_id,total_amount,lines',order:'created_at.desc,order_id.desc',limit:'50'}):[];return json({connected:!!a?.seller_id,seller_id:a?.seller_id||null,job:a?.job||null,orders})}
  if(!['start','step'].includes(action))throw new Safe('Acción inválida.');
  return json(await locked(owner,async(a,lease)=>{
   if(!a.seller_id)throw new Safe('Primero conecta Mercado Libre.',409);
   if(action==='start'){if(a.job?.status==='running')throw new Safe('Continúa la importación pendiente.',409);const job=newJob(body.months);await save(owner,lease,{job});return {job}}
   const j=a.job;if(!j||j.status!=='running')throw new Safe('No hay importación pendiente.',409);
   const accessToken=await access(a,owner,lease);
   const u=new URL(api+'/orders/search');u.search=new URLSearchParams({seller:a.seller_id,'order.date_created.from':j.cursor,'order.date_created.to':windowEnd(j),sort:'date_asc',limit:String(PAGE),offset:String(j.offset)}).toString();
   const page=await http(u.href,{headers:{Authorization:'Bearer '+accessToken}});
   if(!Array.isArray(page.results)||page.paging?.offset!==j.offset)throw new Safe('Respuesta de búsqueda inválida.',502);
   const next=advance(j,page.results.length,page.paging.total);
   const rows=Array.from(new Map(page.results.map((o:any)=>{const row=normalize(o,owner,a.seller_id);return [row.order_id,row]})).values());
   if(rows.length)await db('rt_ml_orders',{on_conflict:'owner_id,seller_id,order_id'},'POST',rows,'resolution=merge-duplicates,return=minimal');
   await save(owner,lease,{job:next});return {job:next};
  }));
 }catch(e){return json({error:e instanceof Safe?e.message:'No se pudo completar la operación. Revisa configuración o reintenta.'},e instanceof Safe?e.status:500)}
});
