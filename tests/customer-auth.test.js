import test from 'node:test';
import assert from 'node:assert/strict';
import {createCustomerApi,customerPhone} from '../server/customer-auth.js';
import {createServer} from 'node:http';
const base=()=>({orders:[{phone:'+79000001234',orderNumber:'mine',createdAt:'2030-01-01'},{phone:'+79000005678',orderNumber:'other',createdAt:'2030-01-02'}]});
function fixture(){let store=base(),queue=Promise.resolve();const handler=createCustomerApi({read:async()=>structuredClone(store),mutate:fn=>{const op=queue.then(()=>fn(store));queue=op.catch(()=>{});return op;},send:(res,status,body)=>{res.status=status;res.body=body;},readJson:async req=>req.body,publicOrderDto:o=>({orderNumber:o.orderNumber,createdAt:o.createdAt}),secret:'test-secret',production:false,siteOrigin:'http://local.test',rateLimit:()=>true});return{state:()=>store,call:async(path,{body,method=body?'POST':'GET',cookie='',origin='http://local.test',header=true}={})=>{const res={headers:{},setHeader(k,v){this.headers[k]=v;}};await handler({method,body,headers:{cookie,origin,...(header?{'x-customer-action':'1'}:{})}},res,new URL('http://local.test/api/customer/'+path));return res;}};}
const cookieHeader=res=>res.headers['set-cookie'].map(x=>x.split(';')[0]).join('; ');
test('new device never gets name or order history without verification; CSRF is rejected',async()=>{const f=fixture();let r=await f.call('session');assert.equal(r.body.authenticated,false);assert.equal(r.body.profile,undefined);r=await f.call('quick-login',{body:{lastFour:'1234'}});assert.equal(r.status,401);r=await f.call('quick-login',{body:{lastFour:'1234'},origin:'https://evil.test'});assert.equal(r.status,403);r=await f.call('logout',{body:{},header:false});assert.equal(r.status,403);});
test('SMS provider absence is explicit, never simulated',async()=>{const saved=process.env.CUSTOMER_SMS_URL;delete process.env.CUSTOMER_SMS_URL;try{const r=await fixture().call('challenge',{body:{name:'Тест',phone:'+79000001234'}});assert.equal(r.status,503);assert.equal(r.body.code,'verification_unavailable');}finally{if(saved)process.env.CUSTOMER_SMS_URL=saved;}});
test('real provider contract, one-time OTP, secure session, scoped history, quick unlock, lockout and logout',async()=>{
 let code;const sms=createServer(async(req,res)=>{let b='';for await(const chunk of req)b+=chunk;code=JSON.parse(b).message.match(/\d{6}/)[0];res.writeHead(202);res.end('{}');});await new Promise(r=>sms.listen(0,'127.0.0.1',r));const old=[process.env.CUSTOMER_SMS_URL,process.env.CUSTOMER_SMS_TOKEN];process.env.CUSTOMER_SMS_URL=`http://127.0.0.1:${sms.address().port}/sms`;process.env.CUSTOMER_SMS_TOKEN='test';
 try{const f=fixture();let r=await f.call('challenge',{body:{name:'Александр',phone:'+79000001234'}});assert.equal(r.status,202);assert.equal('code' in r.body,false);const challengeId=r.body.challengeId;assert.ok(code);assert.notEqual(f.state().customerChallenges[0].codeHash,code);
 r=await f.call('verify',{body:{challengeId,code:'000000'}});assert.equal(r.status,401);
 r=await f.call('verify',{body:{challengeId,code}});assert.equal(r.status,200);assert.deepEqual(r.body.profile.orders.map(x=>x.orderNumber),['mine']);for(const c of r.headers['set-cookie']){assert.match(c,/HttpOnly/);assert.match(c,/SameSite=Lax/);}const cookie=cookieHeader(r);assert.equal(f.state().customerSessions[0].hash.includes(cookie.split('=')[1]),false);
 assert.equal((await f.call('verify',{body:{challengeId,code}})).status,401);
 assert.equal((await f.call('session',{cookie})).body.authenticated,true);
 f.state().customerSessions.forEach(x=>x.expiresAt=0);assert.equal((await f.call('session',{cookie})).body.recognized.name,'Александр');assert.equal((await f.call('quick-login',{cookie,body:{lastFour:'9999'}})).status,401);
 r=await f.call('quick-login',{cookie,body:{lastFour:'1234'}});assert.equal(r.status,200);assert.equal(r.body.profile.orders.length,1);
 for(let i=0;i<5;i++)await f.call('quick-login',{cookie,body:{lastFour:'9999'}});assert.equal((await f.call('quick-login',{cookie,body:{lastFour:'1234'}})).status,401);
 await f.call('logout',{cookie,body:{}});assert.equal((await f.call('session',{cookie})).body.recognized,null);
 }finally{if(old[0])process.env.CUSTOMER_SMS_URL=old[0];else delete process.env.CUSTOMER_SMS_URL;if(old[1])process.env.CUSTOMER_SMS_TOKEN=old[1];else delete process.env.CUSTOMER_SMS_TOKEN;await new Promise(r=>sms.close(r));}
});
test('Russian phone normalization rejects partial lookup',()=>{assert.equal(customerPhone('8 (900) 000-12-34'),'+79000001234');assert.equal(customerPhone('1234'),'');});
