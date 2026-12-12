import crypto from 'node:crypto';

const SESSION='sl_customer', DEVICE='sl_device';
const sha=value=>crypto.createHash('sha256').update(String(value)).digest('hex');
const token=()=>crypto.randomBytes(32).toString('base64url');
const same=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y);};
const cleanName=value=>String(value||'').replace(/[\x00-\x1f<>]/g,'').trim().slice(0,80);
export function customerPhone(value){let d=String(value||'').replace(/\D/g,'');if(d.length===10)d='7'+d;if(d.length===11&&d[0]==='8')d='7'+d.slice(1);return /^7\d{10}$/.test(d)?'+'+d:'';}
const cookieValues=req=>Object.fromEntries(String(req.headers.cookie||'').split(';').map(c=>c.trim().split('=')));
function initialize(s){for(const key of ['customerContacts','customerGrants','customerSessions','customerDevices','customerOrderAccess'])s[key]||=[];}

export function validateCustomerContacts(s){
 const phones=new Set(),ids=new Set();
 for(const c of s.customerContacts||[]){if(!c.id||customerPhone(c.phone)!==c.phone||phones.has(c.phone)||ids.has(c.id))throw Error('Customer contact uniqueness violation');phones.add(c.phone);ids.add(c.id);}
}
export async function syncCustomerContacts(client,s,previous=null){
 validateCustomerContacts(s);
 const contacts=(s.customerContacts||[]).filter(c=>!previous||previous.get(c.phone)!==c.id);if(!contacts.length)return;
 const json=JSON.stringify(contacts.map(c=>({phone:c.phone,id:c.id,created_at:c.createdAt})));
 await client.query("INSERT INTO app_customer_contacts (phone,contact_id,created_at) SELECT x.phone,x.id,x.created_at::timestamptz FROM jsonb_to_recordset($1::jsonb) AS x(phone text,id text,created_at text) ON CONFLICT (phone) DO NOTHING",[json]);
 const conflict=await client.query("SELECT 1 FROM app_customer_contacts c JOIN jsonb_to_recordset($1::jsonb) AS x(phone text,id text) ON c.phone=x.phone WHERE c.contact_id<>x.id LIMIT 1",[json]);
 if(conflict.rowCount)throw Error('Customer contact projection conflict');
}
function contact(s,phone,name){
 initialize(s);let c=s.customerContacts.find(c=>c.phone===phone);
 if(!c){c={id:crypto.randomUUID(),phone,name,createdAt:new Date().toISOString()};s.customerContacts.push(c);}return c;
}
function record(s,value,kind){const row=(kind==='session'?s.customerSessions:s.customerDevices).find(r=>r.hash===sha(value||'')&&r.expiresAt>Date.now()&&!r.revokedAt&&!(kind==='device'&&Number(r.attempts)>=5));return row||null;}
function grantForRecord(s,r){
 if(!r)return null;
 if(r.grantId)return s.customerGrants.find(g=>g.id===r.grantId)||null;
 // Old SMS-verified sessions retain their proven rights; no anonymous phone migration.
 const a=(s.customerAccounts||[]).find(a=>a.id===r.accountId&&a.verifiedAt);
 return a?{id:a.id,name:a.name,phone:customerPhone(a.phone),legacyAccountId:a.id,verifiedLegacy:true}:null;
}
function authority(s,cookies,kind='session'){initialize(s);return grantForRecord(s,record(s,cookies[kind==='session'?SESSION:DEVICE],kind));}
function reusableDevice(s,cookies,g){const d=authority(s,cookies,'device');return d&&(d.id===g.id||(d.legacyAccountId&&d.legacyAccountId===g.legacyAccountId))?cookies[DEVICE]:'';}
function persistGrant(s,g){
 if(!g.legacyAccountId||s.customerGrants.some(v=>v.id===g.id))return g;
 const old=s.customerGrants.find(v=>v.legacyAccountId===g.legacyAccountId);if(old)return old;
 const c=contact(s,g.phone,g.name),saved={...g,id:crypto.randomUUID(),contactId:c.id,createdAt:new Date().toISOString()};s.customerGrants.push(saved);return saved;
}
function newGrant(s,c,name){const g={id:crypto.randomUUID(),contactId:c.id,phone:c.phone,name,createdAt:new Date().toISOString(),recoveryHash:'',recoverySaved:false};s.customerGrants.push(g);return g;}
function issue(s,g,knownDevice=''){
 const session=token(),device=knownDevice||token(),now=Date.now();
 s.customerSessions=s.customerSessions.filter(x=>x.expiresAt>now).slice(-20000);s.customerDevices=s.customerDevices.filter(x=>x.expiresAt>now).slice(-20000);
 s.customerSessions.push({hash:sha(session),grantId:g.id,expiresAt:now+86400000});
 if(!knownDevice)s.customerDevices.push({hash:sha(device),grantId:g.id,expiresAt:now+2592000000});
 return {session,device};
}
export function setCustomerCookies(res,access,production,clear=false){res.setHeader('set-cookie',[[SESSION,access?.session,86400],[DEVICE,access?.device,2592000]].map(([key,value,age])=>`${key}=${value||''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${clear?0:age}${production?'; Secure':''}`));}
function rotateRecovery(g){const code='SL-'+token();g.recoveryHash=sha(code);g.recoverySaved=true;g.recoveryUpdatedAt=new Date().toISOString();return code;}

// Invoke inside the same order transaction. Phone identifies a contact, never access.
export function attachOrderProfile(s,req,order){
 initialize(s);const cookies=cookieValues(req),phone=customerPhone(order.phone),c=contact(s,phone,cleanName(order.customerName));
 const known=authority(s,cookies)||authority(s,cookies,'device');
 let g=known&&known.phone===phone?persistGrant(s,known):null;
 if(!g)g=newGrant(s,c,cleanName(order.customerName));
 order.customerContactId=c.id;order.customerGrantId=g.id;
 return issue(s,g,reusableDevice(s,cookies,g));
}

export function createCustomerProfiles({mutate,read,send,readJson,publicOrderDto,production,siteOrigin,siteOrigins=[],rateLimit}){
 const allowedOrigins=new Set([siteOrigin,...siteOrigins].filter(Boolean).map(value=>new URL(value).origin));
 const profile=(s,g)=>({name:g.name,phone:g.phone,phoneMasked:g.phone.replace(/(\+7)\d{6}(\d{4})/,'$1 ••• ••• $2'),recoverySaved:Boolean(g.recoveryHash),
  orders:s.orders.filter(o=>o.customerGrantId===g.id||(s.customerOrderAccess||[]).some(a=>a.grantId===g.id&&a.orderId===o.id)||(g.verifiedLegacy&&customerPhone(o.phone)===g.phone)).map(o=>({...publicOrderDto(o,s),trackingToken:o.trackingToken})).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))});
 return async(req,res,url)=>{
  if(!url.pathname.startsWith('/api/customer/'))return false;
  res.setHeader('cache-control','no-store');const cookies=cookieValues(req);
  const origin=req.headers.origin;
  const originAllowed=!origin||allowedOrigins.has(origin)||(!production&&!allowedOrigins.size&&origin===`http://${req.headers.host}`);
  if(req.method!=='GET'&&(req.headers['x-customer-action']!=='1'||!originAllowed)){send(res,403,{error:'Запрос отклонён',code:'origin_rejected'});return true;}
  if(!rateLimit(req,res,'customer-'+url.pathname,30,60000))return true;
  try{
   if(req.method==='GET'&&url.pathname==='/api/customer/session'){
    if(!cookies[SESSION]&&!cookies[DEVICE]){send(res,200,{authenticated:false,recognized:null});return true;}
    const s=await read();initialize(s);const g=authority(s,cookies);
    if(g){send(res,200,{authenticated:true,profile:profile(s,g)});return true;}
    const trusted=authority(s,cookies,'device');send(res,200,{authenticated:false,recognized:trusted?{name:trusted.name,phoneMasked:trusted.phone.replace(/(\+7)\d{6}(\d{4})/,'$1 ••• ••• $2')}:null});return true;
   }
   if(req.method==='POST'&&url.pathname==='/api/customer/register'){
    const p=await readJson(req),phone=customerPhone(p.phone),name=cleanName(p.name);
    if(!phone||name.length<2){send(res,400,{error:'Укажите имя и полный российский номер телефона'});return true;}
    const r=await mutate(async s=>{initialize(s);const existing=authority(s,cookies)||authority(s,cookies,'device');let g=existing&&existing.phone===phone?persistGrant(s,existing):null;let code='';if(!g){g=newGrant(s,contact(s,phone,name),name);code=rotateRecovery(g);}return{...issue(s,g,reusableDevice(s,cookies,g)),profile:profile(s,g),recoveryCode:code};});
    setCustomerCookies(res,r,production);send(res,200,{authenticated:true,profile:r.profile,...(r.recoveryCode?{recoveryCode:r.recoveryCode}:{})});return true;
   }
   if(req.method==='POST'&&url.pathname==='/api/customer/login'){
    const p=await readJson(req),phone=customerPhone(p.phone);
    if(!phone){send(res,400,{error:'Укажите полный российский номер телефона'});return true;}
    const r=await mutate(async s=>{const trusted=authority(s,cookies)||authority(s,cookies,'device');if(!trusted||!same(trusted.phone,phone))return{changed:false,denied:true};const g=persistGrant(s,trusted);return{...issue(s,g,reusableDevice(s,cookies,g)),profile:profile(s,g)};});
    if(r.denied){send(res,401,{error:'На этом устройстве нужен код восстановления. Вы также можете создать профиль для новых заказов.',code:'recovery_required'});return true;}
    setCustomerCookies(res,r,production);send(res,200,{authenticated:true,profile:r.profile});return true;
   }
   if(req.method==='POST'&&url.pathname==='/api/customer/recover'){
    if(!rateLimit(req,res,'customer-recovery',5,900000))return true;
    const p=await readJson(req),phone=customerPhone(p.phone),code=String(p.code||'').trim();
    const r=await mutate(async s=>{initialize(s);const g=s.customerGrants.find(g=>g.phone===phone&&g.recoveryHash&&same(g.recoveryHash,sha(code)));
     if(!g||!/^SL-[A-Za-z0-9_-]{43}$/.test(code))return{changed:false,denied:true};
     const retained=x=>x.grantId!==g.id&&!(g.legacyAccountId&&x.accountId===g.legacyAccountId);
     s.customerSessions=s.customerSessions.filter(retained);s.customerDevices=s.customerDevices.filter(retained);
     return{...issue(s,g),recoveryCode:rotateRecovery(g),profile:profile(s,g)};});
    if(r.denied){send(res,401,{error:'Не удалось восстановить доступ. Проверьте номер и код.',code:'recovery_denied'});return true;}
    setCustomerCookies(res,r,production);send(res,200,{authenticated:true,profile:r.profile,recoveryCode:r.recoveryCode});return true;
   }
   if(req.method==='POST'&&url.pathname==='/api/customer/recovery-key'){
    const r=await mutate(async s=>{const current=authority(s,cookies);if(!current)return{changed:false,denied:true};const g=persistGrant(s,current);return{recoveryCode:rotateRecovery(g)};});
    if(r.denied){send(res,401,{error:'Войдите на этом устройстве'});return true;}send(res,200,r);return true;
   }
   if(req.method==='POST'&&url.pathname==='/api/customer/claim-order'){
    const p=await readJson(req);const r=await mutate(async s=>{const g=authority(s,cookies),o=s.orders.find(o=>same(o.trackingToken,String(p.trackingToken||'')));
     if(!g||!o||customerPhone(o.phone)!==g.phone)return{changed:false,denied:true};const saved=persistGrant(s,g);if(!s.customerOrderAccess.some(a=>a.grantId===saved.id&&a.orderId===o.id))s.customerOrderAccess.push({grantId:saved.id,orderId:o.id});return{profile:profile(s,saved)};});
    if(r.denied){send(res,401,{error:'Не удалось открыть этот заказ'});return true;}send(res,200,{authenticated:true,profile:r.profile});return true;
   }
   if(req.method==='POST'&&url.pathname==='/api/customer/logout'){
    await mutate(async s=>{initialize(s);s.customerSessions=s.customerSessions.filter(x=>x.hash!==sha(cookies[SESSION]||''));s.customerDevices=s.customerDevices.filter(x=>x.hash!==sha(cookies[DEVICE]||''));return{};});setCustomerCookies(res,null,production,true);send(res,200,{ok:true});return true;
   }
   send(res,404,{error:'Не найдено'});
  }catch{send(res,503,{error:'Сервис профиля временно недоступен. Попробуйте позже'});}return true;
 };
}
