import crypto from 'node:crypto';
const SESSION='sl_customer',TRUST='sl_device';
const hash=x=>crypto.createHash('sha256').update(String(x)).digest('hex');
const random=()=>crypto.randomBytes(32).toString('base64url');
export const customerPhone=value=>{let d=String(value||'').replace(/\D/g,'');if(d.length===11&&d[0]==='8')d='7'+d.slice(1);return /^7\d{10}$/.test(d)?'+'+d:'';};
const equal=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y);};
function init(s){s.customerAccounts||=[];s.customerSessions||=[];s.customerDevices||=[];s.customerChallenges||=[];}
export function createCustomerApi({mutate,read,send,readJson,publicOrderDto,secret,production,siteOrigin,rateLimit}){
 const codeHash=(id,code)=>crypto.createHmac('sha256',secret).update(id+':'+code).digest('hex');
 const cookies=req=>Object.fromEntries(String(req.headers.cookie||'').split(';').map(c=>c.trim().split('=')));
 const setCookies=(res,session,device,clear=false)=>res.setHeader('set-cookie',[[SESSION,session,86400],[TRUST,device,2592000]].map(([n,v,age])=>`${n}=${v||''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${clear?0:age}${production?'; Secure':''}`));
 const configured=()=>Boolean(process.env.CUSTOMER_SMS_URL&&process.env.CUSTOMER_SMS_TOKEN);
 const identify=(s,value,kind)=>{init(s);const record=(kind==='session'?s.customerSessions:s.customerDevices).find(x=>x.hash===hash(value||'')&&x.expiresAt>Date.now()&&!x.revokedAt);return record&&s.customerAccounts.some(a=>a.id===record.accountId)?record:null;};
 const profile=(s,a)=>({name:a.name,phoneMasked:'+7 ••• ••• •• ••',orders:s.orders.filter(o=>customerPhone(o.phone)===a.phone).map(o=>({...publicOrderDto(o,s),trackingToken:o.trackingToken})).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))});
 const issue=(s,a,known)=>{init(s);const session=random(),device=known||random(),now=Date.now();s.customerSessions=s.customerSessions.filter(x=>x.expiresAt>now).slice(-20000);s.customerDevices=s.customerDevices.filter(x=>x.expiresAt>now).slice(-20000);s.customerSessions.push({hash:hash(session),accountId:a.id,expiresAt:now+86400000});if(!known)s.customerDevices.push({hash:hash(device),accountId:a.id,expiresAt:now+2592000000,attempts:0});return{session,device};};
 return async(req,res,url)=>{
  if(!url.pathname.startsWith('/api/customer/'))return false;
  res.setHeader('cache-control','no-store');const cookie=cookies(req),current=await read();init(current);
  if(req.method!=='GET'&&(req.headers['x-customer-action']!=='1'||(req.headers.origin&&req.headers.origin!==(siteOrigin||`http://${req.headers.host}`)))){send(res,403,{error:'Запрос отклонён'});return true;}
  if(!rateLimit(req,res,'customer-'+url.pathname,30,60000))return true;
  try{
   if(req.method==='GET'&&url.pathname==='/api/customer/session'){
    const session=identify(current,cookie[SESSION],'session');if(session){send(res,200,{authenticated:true,profile:profile(current,current.customerAccounts.find(a=>a.id===session.accountId))});return true;}
    const d=identify(current,cookie[TRUST],'device'),a=d&&current.customerAccounts.find(a=>a.id===d.accountId);
    send(res,200,{authenticated:false,recognized:a?{name:a.name,phoneMasked:'+7 ••• ••• •• ••'}:null,verificationAvailable:configured()});return true;
   }
   if(req.method==='POST'&&url.pathname==='/api/customer/logout'){
    await mutate(async s=>{init(s);s.customerSessions=s.customerSessions.filter(x=>x.hash!==hash(cookie[SESSION]||''));s.customerDevices=s.customerDevices.filter(x=>x.hash!==hash(cookie[TRUST]||''));return{};});setCookies(res,'','',true);send(res,200,{ok:true});return true;
   }
   if(req.method==='POST'&&url.pathname==='/api/customer/challenge'){
    if(!configured()){send(res,503,{error:'Вход по SMS пока недоступен. Откройте заказ по защищённой ссылке, полученной при оформлении.',code:'verification_unavailable'});return true;}
    if(!rateLimit(req,res,'customer-sms',3,60000))return true;
    const p=await readJson(req),phone=customerPhone(p.phone),name=String(p.name||'').replace(/[\x00-\x1f<>]/g,'').trim().slice(0,60);
    if(!phone||name.length<2){send(res,400,{error:'Укажите имя и полный российский номер телефона'});return true;}
    const endpoint=new URL(process.env.CUSTOMER_SMS_URL);if(endpoint.protocol!=='https:'&&production)throw Error();
    const id=random(),code=String(crypto.randomInt(100000,1000000)),now=Date.now();
    const allowed=await mutate(async s=>{init(s);s.customerChallenges=s.customerChallenges.filter(c=>c.expiresAt>now);if(s.customerChallenges.some(c=>c.phone===phone&&now-c.createdAt<60000))return{changed:false,limited:true};s.customerChallenges.push({id,phone,name,codeHash:codeHash(id,code),expiresAt:now+300000,createdAt:now,attempts:0,sent:false});return{};});
    if(allowed.limited){send(res,429,{error:'Повторите запрос кода через минуту'});return true;}
    const r=await fetch(endpoint,{method:'POST',headers:{authorization:'Bearer '+process.env.CUSTOMER_SMS_TOKEN,'content-type':'application/json'},body:JSON.stringify({phone,message:`Код входа в Шашлык Лайк: ${code}. Никому не сообщайте код.`,requestId:id}),signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();
    await mutate(async s=>{init(s);const c=s.customerChallenges.find(c=>c.id===id);if(c)c.sent=true;return{};});send(res,202,{challengeId:id,expiresIn:300});return true;
   }
   if(req.method==='POST'&&url.pathname==='/api/customer/verify'){
    const p=await readJson(req),result=await mutate(async s=>{init(s);const c=s.customerChallenges.find(c=>c.id===p.challengeId&&c.expiresAt>Date.now()&&c.sent&&!c.consumedAt);if(!c||c.attempts>=5)return{denied:true};c.attempts++;if(!equal(c.codeHash,codeHash(c.id,String(p.code))))return{denied:true};c.consumedAt=Date.now();let a=s.customerAccounts.find(a=>a.phone===c.phone);if(!a){a={id:crypto.randomUUID(),name:c.name,phone:c.phone,verifiedAt:new Date().toISOString()};s.customerAccounts.push(a);}return{...issue(s,a),profile:profile(s,a)};});
    if(result.denied){send(res,401,{error:'Неверный или просроченный код'});return true;}setCookies(res,result.session,result.device);send(res,200,{authenticated:true,profile:result.profile});return true;
   }
   if(req.method==='POST'&&url.pathname==='/api/customer/quick-login'){
    if(!rateLimit(req,res,'customer-quick',5,900000))return true;
    const p=await readJson(req),result=await mutate(async s=>{const d=identify(s,cookie[TRUST],'device');if(!d||d.attempts>=5)return{denied:true};d.attempts++;const a=s.customerAccounts.find(a=>a.id===d.accountId);if(!/^\d{4}$/.test(String(p.lastFour))||!equal(a.phone.slice(-4),p.lastFour))return{denied:true};d.attempts=0;return{...issue(s,a,cookie[TRUST]),profile:profile(s,a)};});
    if(result.denied){send(res,401,{error:'Проверьте цифры или подтвердите номер по SMS'});return true;}setCookies(res,result.session,result.device);send(res,200,{authenticated:true,profile:result.profile});return true;
   }
   send(res,404,{error:'Не найдено'});
  }catch{send(res,503,{error:'Сервис входа временно недоступен. Повторите позже'});}return true;
 };
}
