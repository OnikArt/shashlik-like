import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {once} from 'node:events';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
const delay=ms=>new Promise(r=>setTimeout(r,ms));

test('orders and preorders notify Telegram/MAX, retain privacy through queued retries and persist delivery outcomes', {timeout:140000}, async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'shashlik-notification-'));
 const storePath=path.join(dir,'store.json');
 const requests=[];let child,base,token,mode='ok',failOnce=new Set();
 const mock=createServer(async(req,res)=>{
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const body=JSON.parse(Buffer.concat(chunks).toString()||'{}');
  const telegram=req.url.startsWith('/bot'),method=req.url.split('/').at(-1);
  if(method==='getUpdates'){res.setHeader('content-type','application/json');return res.end(JSON.stringify({ok:true,result:[]}));}
  const transport=telegram?'telegram':'max';
  requests.push({transport,method,body,authorization:req.headers.authorization,url:req.url});
  if(body.text?.includes('SL-')){
   const number=body.text.match(/SL-\d+/)?.[0];
   const state=JSON.parse(await readFile(storePath,'utf8'));
   assert.ok(state.orders.some(o=>o.orderNumber===number),'order is persisted before notification');
  }
  const fail=mode==='down'||(mode==='temporary'&&!failOnce.has(transport));failOnce.add(transport);
  res.writeHead(fail?503:200,{'content-type':'application/json'});
  res.end(JSON.stringify(fail?{ok:false,description:'local transient failure',message:'local transient failure'}:telegram?{ok:true,result:{message_id:requests.length}}:{body:{mid:'local-'+requests.length}}));
 });
 await new Promise(r=>mock.listen(0,'127.0.0.1',r));const mockBase=`http://127.0.0.1:${mock.address().port}`;
 const reserved=createServer();await new Promise(r=>reserved.listen(0,'127.0.0.1',r));const port=reserved.address().port;await new Promise(r=>reserved.close(r));base=`http://127.0.0.1:${port}`;
 const state=async()=>JSON.parse(await readFile(storePath,'utf8'));
 async function start(){
  child=spawn(process.execPath,['server/server.js'],{env:{...process.env,NODE_ENV:'development',PORT:String(port),DATA_STORE_PATH:storePath,DATABASE_URL:'',LAYERO_DATABASE_URL:'',PUBLIC_SITE_URL:base,ADMIN_PASSWORD:'test-admin-password',ADMIN_TOKEN_SECRET:'test-notification-secret-with-more-than-32-characters',TELEGRAM_DISABLED:'false',TELEGRAM_POLLING_ENABLED:'true',TELEGRAM_BOT_TOKEN:'local-telegram-token',TELEGRAM_CHAT_ID:'1001',TELEGRAM_API_BASE_URL:mockBase,MAX_DISABLED:'false',MAX_BOT_TOKEN:'local-max-token',MAX_CHAT_ID:'-100500',MAX_API_BASE_URL:mockBase},stdio:'ignore'});
  for(let i=0;i<100;i++){try{if((await fetch(base+'/api/bootstrap')).ok)return;}catch{}await delay(60);}throw Error('Local notification API did not start');
 }
 async function stop(){if(child&&child.exitCode===null){const exited=once(child,'exit');child.kill();await exited;}}
 async function api(url,body,admin=false,method=body?'POST':'GET',key=''){
  const r=await fetch(base+url,{method,headers:{'content-type':'application/json',...(admin?{authorization:'Bearer '+token}:{}),...(key?{'Idempotency-Key':key}:{})},...(body?{body:JSON.stringify(body)}:{})});const j=await r.json();assert.ok(r.ok,url+' '+r.status+' '+JSON.stringify(j));return j;
 }
 try{
  await start();await stop();
  const seed=await state();seed.telegramRecipients=[{id:'local-group',type:'group',chatId:'-100700',isActive:true,events:['new_order','order_status']}];await writeFile(storePath,JSON.stringify(seed));await start();
  token=(await api('/api/admin/login',{login:'admin',password:'test-admin-password'})).token;
  const point=(await api('/api/bootstrap')).pickupPoints.find(p=>p.isActive);
  const settings=(await api('/api/admin/bootstrap',undefined,true)).newYearPreorders;
  await api('/api/admin/preorders',{...settings,enabled:true,paused:false,totalCapacity:10,cutoffAt:'2099-12-30T12:00',closedDates:[],pointClosures:[],slots:[{id:'notify-slot',date:'2099-12-31',startTime:'13:00',endTime:'14:00',capacity:10,isActive:true,pickup:true,delivery:false,pickupPointIds:[point.id]}]},true,'PUT');
  const regular={customerName:'Локальный тест уведомлений',phone:'9000006677',deliveryType:'pickup',pickupPointId:point.id,paymentMethod:'CASH_ON_DELIVERY',items:[{productId:'pork-neck',quantity:100,addons:[]}]};
  const first=(await api('/api/orders',regular)).order;
  const holiday={...regular,orderType:'new_year',preorderSlotId:'notify-slot'};
  mode='temporary';failOnce.clear();const key=randomUUID(),preorder=(await api('/api/orders',holiday,false,'POST',key)).order;
  const forOrder=number=>requests.filter(r=>r.body.text?.includes(number));
  assert.ok(forOrder(first.orderNumber).some(r=>r.transport==='telegram'));
  assert.ok(forOrder(first.orderNumber).some(r=>r.transport==='max'));
  for(const r of forOrder(preorder.orderNumber)){
   assert.match(r.body.text,/НОВОГОДНИЙ ПРЕДЗАКАЗ/);assert.match(r.body.text,/2099-12-31/);assert.match(r.body.text,/13:00–14:00/);assert.match(r.body.text,/Москва/);assert.ok(r.body.text.includes(point.name));
   if(r.transport==='max'||r.body.chat_id==='-100700')assert.doesNotMatch(r.body.text,/9000006677|Локальный тест уведомлений/);
  }
  assert.ok(forOrder(preorder.orderNumber).filter(r=>r.transport==='max').length>=2);
  assert.ok(forOrder(preorder.orderNumber).filter(r=>r.transport==='telegram'&&r.body.chat_id==='1001').length>=2);
  const count=requests.length;assert.equal((await api('/api/orders',holiday,false,'POST',key)).order.orderNumber,preorder.orderNumber);assert.equal(requests.length,count,'idempotent replay does not send duplicate messages');
  let saved=(await state()).orders.find(o=>o.orderNumber===preorder.orderNumber);assert.equal(saved.telegram.sent,true);assert.equal(saved.max.sent,true);
  mode='down';const failed=(await api('/api/orders',holiday)).order;
  let persisted=await state();saved=persisted.orders.find(o=>o.orderNumber===failed.orderNumber);assert.equal(saved.telegram.sent,false);assert.equal(saved.max.sent,false);
  const queuedGroup=persisted.telegramOutbox.find(e=>e.body?.chat_id==='-100700');assert.ok(queuedGroup);assert.equal(queuedGroup.audience,'group');assert.doesNotMatch(queuedGroup.body.text,/9000006677|Локальный тест уведомлений/);
  assert.ok(persisted.maxOutbox.some(e=>e.orderId===saved.id));
  // Leave the API running: both queues must retry automatically after their real delay.
  mode='ok';const deadline=Date.now()+100000;
  while(Date.now()<deadline){persisted=await state();if(!persisted.telegramOutbox.length&&!persisted.maxOutbox.length)break;await delay(200);}
  assert.equal(persisted.telegramOutbox.length,0);assert.equal(persisted.maxOutbox.length,0);
  saved=persisted.orders.find(o=>o.orderNumber===failed.orderNumber);assert.equal(saved.telegram.sent,true);assert.equal(saved.max.sent,true,'MAX retry updates persisted delivery status');
  assert.equal(saved.telegram.messages.find(m=>m.chatId==='-100700').audience,'group');
  await api('/api/admin/orders/'+saved.id,{status:'accepted',expectedStatus:'new'},true,'PUT');
  const edits=requests.filter(r=>r.method==='editMessageText'&&r.body.chat_id==='-100700');assert.ok(edits.length);for(const r of edits)assert.doesNotMatch(r.body.text,/9000006677|Локальный тест уведомлений/);
  assert.ok(requests.filter(r=>r.transport==='max').every(r=>r.authorization==='local-max-token'&&r.url.includes('chat_id=-100500')));
 }finally{await stop();await new Promise(r=>mock.close(r));await rm(dir,{recursive:true,force:true});}
});
