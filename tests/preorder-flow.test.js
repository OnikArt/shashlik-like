import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const adminPassword = "test-admin-password";
const port = 6000 + (process.pid % 1000);
const baseUrl = `http://127.0.0.1:${port}`;
let directory;
let child;
let serverOutput = "";

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (child?.exitCode !== null) throw new Error("Test API stopped before it became ready:\n" + serverOutput);
    try {
      const response = await fetch(baseUrl + "/health");
      if (response.ok) return;
    } catch {
      // The child process is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("Test API did not start:\n" + serverOutput);
}

before(async () => {
  directory = await mkdtemp(path.join(os.tmpdir(), "shashlik-like-server-"));
  child = spawn(process.execPath, ["server/server.js"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: "development",
      PORT: String(port),
      DATA_STORE_PATH: path.join(directory, "store.json"),
      ADMIN_PASSWORD: adminPassword,
      ADMIN_TOKEN_SECRET: "test-admin-token-secret-with-more-than-32-characters",
      PUBLIC_SITE_URL: baseUrl,
      CORS_ALLOWED_ORIGINS: "http://localhost:5173",
      TELEGRAM_DISABLED: "true",
      TELEGRAM_POLLING_ENABLED: "false"
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  child.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
  child.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });
  await waitForServer();
});

after(async () => {
  if (child && child.exitCode === null) {
    child.kill();
    await new Promise((resolve) => child.once("exit", resolve));
  }
  if (directory) await rm(directory, { recursive: true, force: true });
});

async function request(path, init = {}) {
  const response = await fetch(baseUrl + path, init);
  const body = await response.json().catch(() => ({}));
  return { response, body };
}

let cachedAdminToken;
async function login() {
  if(cachedAdminToken) return cachedAdminToken;
  const result = await request("/api/admin/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ login: "admin", password: adminPassword })
  });
  assert.equal(result.response.status, 200);
  cachedAdminToken=result.body.token;
  return cachedAdminToken;
}

test('preorders use the real checkout transaction, reserve atomically, replay keys, release cancelled capacity and keep snapshots', async () => {
 const token=await login(),headers={'content-type':'application/json',authorization:'Bearer '+token};
 const config={enabled:true,revision:0,cutoffAt:'',totalCapacity:1,slots:[{id:'e2e-slot',date:'2099-12-31',startTime:'12:00',endTime:'13:00',cutoffAt:'',capacity:1,isActive:true,pickup:true,delivery:true}]};
 const saved=await request('/api/admin/preorders',{method:'PUT',headers,body:JSON.stringify(config)});assert.equal(saved.response.status,200,JSON.stringify(saved.body));
 const bootstrap=(await request('/api/bootstrap')).body,point=bootstrap.pickupPoints[0];
 const payload={customerName:'Предзаказ',phone:'+79000001234',deliveryType:'pickup',pickupPointId:point.id,orderType:'new_year',preorderSlotId:'e2e-slot',items:[{productId:'pork-neck',quantity:100,addons:[]}]};
 const submit=key=>request('/api/orders',{method:'POST',headers:{'content-type':'application/json','idempotency-key':key},body:JSON.stringify(payload)});
 const attempts=await Promise.all([submit('preorder-concurrency-key-a'),submit('preorder-concurrency-key-b')]);assert.equal(attempts.filter(x=>x.response.status===201).length,1);assert.equal(attempts.filter(x=>x.response.status===409).length,1);
 const winnerIndex=attempts.findIndex(x=>x.response.status===201),winner=attempts[winnerIndex].body.order;
 const replay=await submit(winnerIndex===0?'preorder-concurrency-key-a':'preorder-concurrency-key-b');assert.deepEqual(replay.body.order,winner);
 let track=(await request('/api/orders/track/'+winner.trackingToken)).body.order;assert.equal(track.scheduledDate,'2099-12-31');assert.equal(track.viewedAt,'');assert.equal('phone' in track,false);
 let admin=(await request('/api/admin/bootstrap',{headers})).body,order=admin.orders.find(o=>o.trackingToken===winner.trackingToken);assert.ok(order);
 assert.equal((await request('/api/admin/orders/'+order.id+'/viewed',{method:'POST',headers,body:'{}'})).response.status,200);
 track=(await request('/api/orders/track/'+winner.trackingToken)).body.order;assert.ok(track.viewedAt);assert.equal(track.status,'new');assert.ok(track.history.some(e=>e.kind==='viewed'));
 assert.equal((await request('/api/admin/orders/'+order.id,{method:'PUT',headers,body:JSON.stringify({status:'cancelled',expectedStatus:'new'})})).response.status,200);
 assert.equal((await request('/api/preorders')).body.slots[0].remaining,1);
 assert.equal((await submit('preorder-after-cancel-key')).response.status,201);
 const disabled={...saved.body.settings,enabled:false};assert.equal((await request('/api/admin/preorders',{method:'PUT',headers,body:JSON.stringify(disabled)})).response.status,200);
 assert.equal((await request('/api/orders/track/'+winner.trackingToken)).body.order.scheduledDate,'2099-12-31');
});

test('uploaded originals stay intact and generated responsive media is cached',async()=>{
 const {readFile}=await import('node:fs/promises');
 const original=await readFile('public/assets/grill-pork-1440.jpg');
 const token=await login(),headers={'content-type':'application/json',authorization:'Bearer '+token};
 const created=await request('/api/admin/uploads',{method:'POST',headers,body:JSON.stringify({dataUrl:'data:image/jpeg;base64,'+original.toString('base64')})});assert.equal(created.response.status,201);
 const originalResponse=await fetch(baseUrl+created.body.url);assert.equal(Buffer.compare(Buffer.from(await originalResponse.arrayBuffer()),original),0);
 const file=created.body.url.split('/').at(-1),url=baseUrl+'/api/images/uploads/'+file+'?w=480&format=webp';
 const image=await fetch(url);assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/webp');assert.ok((await image.arrayBuffer()).byteLength<original.length);
 const cached=await fetch(url,{headers:{'if-none-match':image.headers.get('etag')}});assert.equal(cached.status,304);
 const admin=(await request('/api/admin/bootstrap',{headers})).body;for(const name of ['customerAccounts','customerSessions','customerDevices','customerChallenges'])assert.equal(name in admin,false);
});
