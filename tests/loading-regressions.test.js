import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {createPublicSnapshot,sendPublicJson} from '../server/public-response.js';
import {deliverOutbox} from '../server/outbox.js';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve};};

test('slow notification delivery releases the write queue; leases prevent concurrent duplicates',async()=>{
 const store={outbox:[{id:'one',nextAttemptAt:0,attempts:0}],writes:0};let serial=Promise.resolve();
 const mutate=fn=>{const p=serial.then(()=>fn(store));serial=p.catch(()=>{});return p;};
 const started=deferred(),finish=deferred();let calls=0;
 const job={mutate,queue:'outbox',deliver:async()=>{calls++;started.resolve();await finish.promise;return{sent:true};},record:s=>s.writes++};
 const worker=deliverOutbox(job);await started.promise;
 await Promise.race([mutate(s=>{s.profileCreated=true;return{};}),new Promise((_,reject)=>setTimeout(()=>reject(Error('profile blocked by network')),300))]);
 await deliverOutbox(job);assert.equal(calls,1);assert.equal(store.profileCreated,true);
 finish.resolve();await worker;assert.equal(store.outbox.length,0);assert.equal(store.writes,1);
});
test('failed delivery retains the job and releases its lease for a later retry',async()=>{
 const store={outbox:[{id:'one',nextAttemptAt:0,attempts:0}]};
 await deliverOutbox({mutate:fn=>fn(store),queue:'outbox',deliver:async()=>{throw Error('offline');}});
 assert.equal(store.outbox.length,1);assert.equal(store.outbox[0].attempts,1);assert.ok(store.outbox[0].nextAttemptAt>Date.now());assert.equal(store.outbox[0].leaseId,undefined);
});
test('public reads coalesce and writes invalidate the snapshot; secrets are not projected',async()=>{
 let calls=0;const api=createPublicSnapshot(async()=>{calls++;return{products:[calls],secret:'private'};},s=>({products:s.products}));
 const values=await Promise.all([api.read(),api.read(),api.read()]);assert.equal(calls,1);assert.deepEqual(values[0],{products:[1]});assert.equal('secret' in values[0],false);
 api.invalidate();assert.deepEqual(await api.read(),{products:[2]});
});
test('an invalidated in-flight read cannot become a fresh snapshot',async()=>{
 const gate=deferred();let calls=0;const api=createPublicSnapshot(async()=>{if(++calls===1)await gate.promise;return calls;},s=>s);
 const old=api.read();await Promise.resolve();api.invalidate();await api.read();gate.resolve();await old;await api.read();assert.equal(calls,2);
});
test('public JSON compresses losslessly and revalidates with an ETag',async()=>{
 const payload={products:Array.from({length:200},(_,i)=>({id:i,name:'Тестовый товар на мангале',price:170}))};let response;
 const res={writeHead(status,headers){response={status,headers};},end(body){response.body=body;}};
 await sendPublicJson({headers:{'accept-encoding':'gzip'}},res,payload);assert.equal(response.headers['content-encoding'],'gzip');assert.deepEqual(JSON.parse(gunzipSync(response.body)),payload);assert.ok(response.body.length<JSON.stringify(payload).length/4);
 const tag=response.headers.etag;await sendPublicJson({headers:{'if-none-match':tag}},res,payload);assert.equal(response.status,304);assert.equal(response.body,undefined);
 await sendPublicJson({headers:{'accept-encoding':'gzip;q=0'}},res,payload);assert.equal(response.headers['content-encoding'],undefined);
});
