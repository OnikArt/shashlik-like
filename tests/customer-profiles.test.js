import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {createCustomerProfiles,customerPhone,attachOrderProfile,validateCustomerContacts} from '../server/customer-profiles.js';

function fixture(){const state={orders:[]};let queue=Promise.resolve();const api=createCustomerProfiles({read:async()=>structuredClone(state),mutate:fn=>{const p=queue.then(()=>fn(state));queue=p.catch(()=>{});return p;},send:(res,status,body)=>{res.status=status;res.body=body;},readJson:async req=>req.body,publicOrderDto:o=>({orderNumber:o.orderNumber,createdAt:o.createdAt}),production:true,siteOrigin:'https://local.test',rateLimit:()=>true});return{state,call:async(path,{body,method=body?'POST':'GET',cookie='',origin='https://local.test',header=true}={})=>{const res={headers:{},setHeader(k,v){this.headers[k]=v;}};await api({body,method,headers:{cookie,origin,...(header?{'x-customer-action':'1'}:{})}},res,new URL('https://local.test/api/customer/'+path));return res;}};}
const cookies=r=>r.headers['set-cookie'].map(c=>c.split(';')[0]).join('; ');
test('all equivalent Russian phone formats share one canonical contact; names do not identify customers',async()=>{
 const f=fixture();for(const phone of ['+7 (900) 000-12-34','8 900 000 12 34','9000001234','+79000001234']){const r=await f.call('register',{body:{name:'Первое имя',phone}});assert.equal(r.status,200);assert.equal(r.body.profile.orders.length,0);}
 assert.equal(f.state.customerContacts.length,1);assert.equal(f.state.customerContacts[0].phone,'+79000001234');
 await f.call('register',{body:{name:'Первое имя',phone:'+79000005678'}});assert.equal(f.state.customerContacts.length,2);
 assert.equal(customerPhone('1234'),'');validateCustomerContacts(f.state);assert.throws(()=>validateCustomerContacts({...f.state,customerContacts:[f.state.customerContacts[0],{...f.state.customerContacts[0],id:'different'}]}));
});
test('same phone on an anonymous device cannot overwrite a contact or reveal another grant history',async()=>{
 const f=fixture(),owner=await f.call('register',{body:{name:'Владелец',phone:'9000001234'}}),cookie=cookies(owner);
 const order={id:'one',orderNumber:'mine',phone:'+79000001234',customerName:'Владелец',createdAt:'2026-12-01',trackingToken:'a'.repeat(43)};attachOrderProfile(f.state,{headers:{cookie}},order);f.state.orders.push(order);
 assert.equal((await f.call('session',{cookie})).body.profile.orders.length,1);
 assert.equal((await f.call('login',{body:{phone:'9000001234'}})).status,401);
 assert.equal((await f.call('login',{body:{phone:'9000009999'}})).body.code,'recovery_required');
 const other=await f.call('register',{body:{name:'Другое имя',phone:'8(900)000-12-34'}});assert.equal(other.body.profile.name,'Другое имя');assert.equal(other.body.profile.orders.length,0);assert.equal(f.state.customerContacts[0].name,'Владелец');assert.equal(f.state.customerContacts.length,1);
 assert.equal((await f.call('session',{cookie:cookies(other)})).body.profile.orders.length,0);
});
test('trusted full-phone login, rotating recovery, revoked old sessions and logout require no SMS',async()=>{
 const f=fixture(),created=await f.call('register',{body:{name:'Покупатель',phone:'+79000001234'}}),original=cookies(created),code=created.body.recoveryCode;
 assert.match(code,/^SL-[A-Za-z0-9_-]{43}$/);assert.notEqual(f.state.customerGrants[0].recoveryHash,code);
 for(const c of created.headers['set-cookie']){assert.match(c,/HttpOnly/);assert.match(c,/SameSite=Lax/);assert.match(c,/Secure/);}
 f.state.customerSessions.forEach(s=>s.expiresAt=0);assert.equal((await f.call('session',{cookie:original})).body.authenticated,false);
 const login=await f.call('login',{cookie:original,body:{phone:'8 (900) 000-12-34'}});assert.equal(login.body.authenticated,true);
 assert.equal((await f.call('recover',{body:{phone:'9000001234',code:'wrong'}})).status,401);
 const restored=await f.call('recover',{body:{phone:'9000001234',code}});assert.equal(restored.body.authenticated,true);assert.notEqual(restored.body.recoveryCode,code);
 assert.equal((await f.call('session',{cookie:cookies(login)})).body.authenticated,false);
 assert.equal((await f.call('recover',{body:{phone:'9000001234',code}})).status,401);
 await f.call('logout',{cookie:cookies(restored),body:{}});assert.equal((await f.call('session',{cookie:cookies(restored)})).body.recognized,null);
});
test('order checkout creates one contact and reuses trusted grant; anonymous reuse stays scoped',async()=>{
 const f=fixture(),one={id:'1',orderNumber:'one',phone:'9000001234',customerName:'Имя',createdAt:'2026-12-01',trackingToken:'a'.repeat(43)};
 const access=attachOrderProfile(f.state,{headers:{}},one),cookie='sl_customer='+access.session+'; sl_device='+access.device;f.state.orders.push(one);
 const two={...one,id:'2',orderNumber:'two',phone:'8(900)000-12-34'};attachOrderProfile(f.state,{headers:{cookie}},two);f.state.orders.push(two);
 assert.equal(one.customerGrantId,two.customerGrantId);assert.equal(f.state.customerContacts.length,1);assert.equal((await f.call('session',{cookie})).body.profile.orders.length,2);
 const three={...one,id:'3',orderNumber:'three'};const stranger=attachOrderProfile(f.state,{headers:{}},three);f.state.orders.push(three);assert.equal(f.state.customerContacts.length,1);assert.equal((await f.call('session',{cookie:'sl_customer='+stranger.session})).body.profile.orders.length,1);
});
test('CSRF and unproven order claims are rejected; protected link claims only its order',async()=>{
 const f=fixture();assert.equal((await f.call('register',{body:{name:'Имя',phone:'9000001234'},origin:'https://other.test'})).status,403);
 assert.equal((await f.call('logout',{body:{},header:false})).status,403);
 const a=await f.call('register',{body:{name:'Имя',phone:'9000001234'}}),cookie=cookies(a);
 f.state.orders.push({id:'old',orderNumber:'old',phone:'+79000001234',createdAt:'2026-12-01',trackingToken:'b'.repeat(43)});
 assert.equal((await f.call('claim-order',{cookie,body:{trackingToken:'wrong'}})).status,401);
 const claim=await f.call('claim-order',{cookie,body:{trackingToken:'b'.repeat(43)}});assert.equal(claim.body.profile.orders.length,1);
});

test('legacy verified devices retain proven rights; recovery revokes legacy sessions too',async()=>{
 const f=fixture(),hash=v=>crypto.createHash('sha256').update(v).digest('hex');
 f.state.customerAccounts=[{id:'legacy',name:'Старый профиль',phone:'+79000001234',verifiedAt:'2026-12-01'}];
 f.state.customerSessions=[{accountId:'legacy',hash:hash('old-session'),expiresAt:Date.now()+100000}];
 f.state.customerDevices=[{accountId:'legacy',hash:hash('old-device'),expiresAt:Date.now()+100000,attempts:5}];
 assert.equal((await f.call('login',{cookie:'sl_device=old-device',body:{phone:'9000001234'}})).status,401);
 const cookie='sl_customer=old-session';assert.equal((await f.call('session',{cookie})).body.profile.name,'Старый профиль');
 const issued=await f.call('recovery-key',{cookie,body:{}});assert.match(issued.body.recoveryCode,/^SL-/);
 assert.equal((await f.call('recover',{body:{phone:'9000001234',code:issued.body.recoveryCode}})).status,200);
 assert.equal((await f.call('session',{cookie})).body.authenticated,false);
 assert.equal(f.state.customerAccounts.length,1);
});
