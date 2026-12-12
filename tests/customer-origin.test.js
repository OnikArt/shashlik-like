import test from 'node:test';
import assert from 'node:assert/strict';
import {createCustomerProfiles} from '../server/customer-profiles.js';
function fixture(){const state={orders:[]};let readCount=0;const api=createCustomerProfiles({mutate:fn=>fn(state),read:async()=>{readCount++;return state;},send:(res,status,body)=>{res.status=status;res.body=body;},readJson:async req=>req.body,publicOrderDto:o=>o,production:true,siteOrigin:'https://shashlik-like.layero.app',siteOrigins:['https://shashlik-like.ru','https://www.shashlik-like.ru'],rateLimit:()=>true});return{state,get readCount(){return readCount;},async call(origin,body={name:'Тест',phone:'9000000033'},extra={}){const res={headers:{},setHeader(k,v){this.headers[k]=v;}};await api({method:'POST',headers:{origin,'x-customer-action':'1',...extra},body},res,new URL('https://shashlik-like.ru/api/customer/register'));return res;},api};}
test('the exact custom production domain works when PUBLIC_SITE_URL still points to hosting',async()=>{
 for(const origin of ['https://shashlik-like.ru','https://www.shashlik-like.ru','https://shashlik-like.layero.app']){const f=fixture(),r=await f.call(origin);assert.equal(r.status,200);assert.equal(r.body.authenticated,true);assert.match(r.headers['set-cookie'][0],/Secure/);}
});
test('spoofed origins and missing CSRF action remain rejected',async()=>{
 const f=fixture();for(const origin of ['https://evil.test','null','https://shashlik-like.ru.evil.test','http://shashlik-like.ru','https://shashlik-like.ru:444'])assert.equal((await f.call(origin)).status,403);
 assert.equal((await f.call('https://shashlik-like.ru',undefined,{'x-customer-action':''})).status,403);assert.equal(f.state.customerContacts,undefined);
});
test('an anonymous session requires no database read',async()=>{
 const f=fixture(),res={setHeader(){}};await f.api({method:'GET',headers:{}},res,new URL('https://shashlik-like.ru/api/customer/session'));assert.equal(res.status,200);assert.equal(res.body.authenticated,false);assert.equal(f.readCount,0);
});
