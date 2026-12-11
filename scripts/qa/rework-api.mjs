// Explicit local-only acceptance. Never accepts a remote URL.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';import path from 'node:path';
const base='http://127.0.0.1:4197',results=[];let adminToken='',saved,created=[];
async function req(url,body,{admin=false,cookie='',key='',method=body?'POST':'GET',csrf=true}={}){const r=await fetch(base+url,{method,headers:{'content-type':'application/json',origin:base,...(csrf?{'x-customer-action':'1'}:{}),...(admin?{authorization:'Bearer '+adminToken}:{}),...(cookie?{cookie}:{}),...(key?{'Idempotency-Key':key}:{})},...(body?{body:JSON.stringify(body)}:{})});const j=await r.json();return{status:r.status,body:j,cookie:r.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ')};}
const pass=name=>{results.push(name);console.log(name);};
async function adminState(){const r=await req('/api/admin/bootstrap',undefined,{admin:true});assert.equal(r.status,200);return r.body;}
async function config(value){const s=await adminState();const r=await req('/api/admin/preorders',{...value,revision:s.newYearPreorders.revision},{admin:true,method:'PUT'});assert.equal(r.status,200,JSON.stringify(r.body));return r.body;}
async function available(point){return(await req('/api/preorders?fulfillment=pickup&pickupPointId='+point)).body;}
async function cancel(order){const s=await adminState(),o=s.orders.find(o=>o.orderNumber===order.orderNumber);if(o&&!['completed','cancelled'].includes(o.status)){const r=await req('/api/admin/orders/'+o.id,{status:'cancelled',expectedStatus:o.status},{admin:true,method:'PUT'});assert.equal(r.status,200);}}
try{
 const health=await req('/api/health');assert.equal(health.body.storage,'file');assert.equal(health.body.ready,true);pass('01. Изолированное локальное файловое хранилище; production не используется');
 adminToken=(await req('/api/admin/login',{login:'admin',password:'qa-only-admin-password'})).body.token;assert.ok(adminToken);
 const b=(await req('/api/bootstrap')).body,[point,other]=b.pickupPoints.filter(p=>p.isActive);assert.ok(other);saved=structuredClone((await adminState()).newYearPreorders);
 let r=await req('/api/customer/session');assert.equal(r.body.authenticated,false);assert.equal('orders' in r.body,false);assert.equal('smsAvailable' in r.body,false);pass('02. Анонимная сессия не возвращает историю и не требует SMS');
 const formats=['+7 (900) 000-45-67','8 900 000 45 67','9000004567','+79000004567'];
 const registrations=await Promise.all(formats.map(phone=>req('/api/customer/register',{name:'Тест контакта',phone})));registrations.forEach(r=>assert.equal(r.status,200));const owner=registrations[0],cookie=owner.cookie;
 const store=JSON.parse(await readFile(process.env.QA_STORE_PATH||path.join(os.tmpdir(),'shashlik-rework-20261204/store.json'),'utf8'));assert.equal(store.customerContacts.filter(c=>c.phone==='+79000004567').length,1);pass('03. Четыре формата телефона при параллельной регистрации создают один контакт');
 const separate=await req('/api/customer/register',{name:'Тест контакта',phone:'9000004568'});assert.equal(separate.status,200);assert.notEqual(separate.body.profile.phone,owner.body.profile.phone);pass('04. Совпадающее имя не объединяет разные телефоны');
 const payload={customerName:'Тест контакта',phone:'8(900)000-45-67',deliveryType:'pickup',pickupPointId:point.id,paymentMethod:'CARD_ON_DELIVERY',items:[{productId:'pork-neck',quantity:100,addons:[]}],total:1};
 const idem=randomUUID();r=await req('/api/orders',payload,{cookie,key:idem});assert.equal(r.status,201);const regular=r.body.order;created.push(regular);assert.ok(r.cookie);const orderCookie=r.cookie;pass('05. Обычный заказ создаёт защищённую сессию в той же транзакции');
 const track=(await req('/api/orders/track/'+regular.trackingToken)).body.order;assert.equal(track.total,b.products.find(p=>p.id==='pork-neck').price);assert.equal(track.fulfillmentType,'pickup');pass('06. Цена и способ получения рассчитаны сервером; подставленный total проигнорирован');
 r=await req('/api/orders',payload,{key:idem});assert.equal(r.status,201);assert.deepEqual(r.body.order,regular);assert.equal(r.cookie,'');pass('07. Повтор idempotency key возвращает тот же заказ без выдачи чужой сессии');
 assert.equal((await req('/api/orders',{...payload,customerName:'Другой'},{key:idem})).status,409);pass('08. Изменённое тело с тем же ключом отклоняется');
 assert.equal('phone' in track,false);assert.equal('customerName' in track,false);pass('09. DTO отслеживания скрывает имя и телефон');
 r=await req('/api/customer/register',{name:'Не владелец',phone:'9000004567'});assert.equal(r.body.profile.orders.length,0);assert.equal(r.body.profile.name,'Не владелец');pass('10. Новая регистрация с тем же номером не открывает старые заказы и имя');
 const known=await req('/api/customer/login',{phone:'9000004567'}),unknown=await req('/api/customer/login',{phone:'9000008999'});assert.equal(known.status,401);assert.deepEqual(known.body,unknown.body);pass('11. Вход на чужом устройстве одинаково отвечает для известного и неизвестного номера');
 assert.equal((await req('/api/customer/logout',{}, {cookie:orderCookie,csrf:false})).status,403);pass('12. Изменение сессии без CSRF-заголовка отклоняется');
 assert.equal((await req('/api/customer/claim-order',{trackingToken:'wrong'},{cookie:r.cookie})).status,401);assert.equal((await req('/api/customer/claim-order',{trackingToken:regular.trackingToken},{cookie:separate.cookie})).status,401);pass('13. Подбор ссылки и несовпадающий номер не дают присвоить заказ');
 const keyCode=await req('/api/customer/recovery-key',{}, {cookie:orderCookie});assert.equal(keyCode.status,200);const recovered=await req('/api/customer/recover',{phone:'9000004567',code:keyCode.body.recoveryCode});assert.equal(recovered.status,200);pass('14. Личный криптографический код восстанавливает доступ без SMS');
 assert.equal((await req('/api/customer/session',undefined,{cookie:orderCookie})).body.authenticated,false);assert.equal((await req('/api/customer/login',{phone:'9000004567'},{cookie:orderCookie})).status,401);pass('15. Восстановление отзывает прежнюю сессию и доверенное устройство');
 assert.equal((await req('/api/customer/recover',{phone:'9000004567',code:keyCode.body.recoveryCode})).status,401);pass('16. Использованный код восстановления не принимается повторно');
 await req('/api/customer/logout',{}, {cookie:recovered.cookie});assert.equal((await req('/api/customer/session',undefined,{cookie:recovered.cookie})).body.recognized,null);pass('17. Выход отзывает текущее устройство');
 const id='qa-final-'+randomUUID(),slot={id,date:'2026-12-31',startTime:'18:00',endTime:'19:00',capacity:1,isActive:true,pickup:true,delivery:false,pickupPointIds:[point.id]},testConfig={...saved,enabled:true,paused:false,totalCapacity:null,cutoffAt:'',closedDates:[],pointClosures:[],slots:[...saved.slots,slot]};
 await config({...testConfig,enabled:false});assert.equal((await available(point.id)).reason,'disabled');pass('18. Отключённый приём имеет отдельную диагностику');
 await config({...testConfig,paused:true});assert.equal((await available(point.id)).reason,'paused');pass('19. Пауза приёма имеет отдельную диагностику');
 await config({...testConfig,closedDates:['2026-12-31']});assert.equal((await available(point.id)).reason,'day_closed');pass('20. Общий праздничный выходной закрывает дату');
 await config({...testConfig,pointClosures:[{date:'2026-12-31',pickupPointId:point.id}]});assert.equal((await available(point.id)).reason,'day_closed');assert.ok((await available(other.id)).slots.some(s=>s.available));pass('21. Исключение одной точки не закрывает другую');
 await config({...testConfig,cutoffAt:'2026-12-01T10:00'});assert.equal((await available(point.id)).reason,'cutoff');pass('22. Истёкший срок приёма блокирует новые бронирования');
 await config(testConfig);assert.equal((await available(other.id)).slots.some(s=>s.id===id),false);const preorder={...payload,orderType:'new_year',preorderSlotId:id};assert.equal((await req('/api/orders',{...preorder,pickupPointId:other.id},{key:randomUUID()})).status,409);pass('23. Окно привязано к точке и проверяется сервером');
 const concurrent=await Promise.all([req('/api/orders',preorder,{key:randomUUID()}),req('/api/orders',preorder,{key:randomUUID()})]);assert.deepEqual(concurrent.map(r=>r.status).sort(),[201,409]);const booked=concurrent.find(r=>r.status===201).body.order;created.push(booked);pass('24. Два параллельных заказа на одно место: сохраняется ровно один');
 let window=(await available(point.id)).slots.find(s=>s.id===id);assert.equal(window.available,false);assert.equal(window.remaining,0);assert.equal(window.reason,'full');pass('25. Полное окно видно в расписании с причиной недоступности');
 let s=await adminState(),bookedRow=s.orders.find(o=>o.orderNumber===booked.orderNumber);const viewed=await req('/api/admin/orders/'+bookedRow.id+'/viewed',{}, {admin:true});assert.equal(viewed.status,200);const stamp=(await req('/api/orders/track/'+booked.trackingToken)).body.order.viewedAt;await req('/api/admin/orders/'+bookedRow.id+'/viewed',{}, {admin:true});const viewedAgain=(await req('/api/orders/track/'+booked.trackingToken)).body.order;assert.equal(viewedAgain.viewedAt,stamp);assert.equal(viewedAgain.status,'new');pass('26. Просмотр сотрудником идемпотентен и не равен подтверждению');
 assert.equal((await req('/api/admin/preorders',{...testConfig,revision:s.newYearPreorders.revision,slots:s.newYearPreorders.slots.filter(s=>s.id!==id)},{admin:true,method:'PUT'})).status,400);pass('27. Окно с заказом нельзя удалить');
 s=await adminState();assert.equal((await req('/api/admin/preorders',{...testConfig,revision:s.newYearPreorders.revision,slots:testConfig.slots.map(s=>s.id===id?{...s,pickupPointIds:[other.id]}:s)},{admin:true,method:'PUT'})).status,400);pass('28. Окно с заказом нельзя переназначить другой точке');
 assert.equal((await req('/api/admin/orders/'+bookedRow.id,{status:'accepted',expectedStatus:'new'},{admin:true,method:'PUT'})).status,200);assert.equal((await req('/api/orders/track/'+booked.trackingToken)).body.order.status,'accepted');pass('29. Подтверждение сохраняет реальный статус предзаказа');
 assert.equal((await req('/api/admin/orders/'+bookedRow.id,{status:'ready',expectedStatus:'new'},{admin:true,method:'PUT'})).status,409);pass('30. Устаревший статус сотрудника не перезаписывает новый');
 await cancel(booked);window=(await available(point.id)).slots.find(s=>s.id===id);assert.equal(window.available,true);assert.equal(window.remaining,1);pass('31. Отмена предзаказа освобождает место');
 assert.equal((await req('/api/orders',{...payload,items:[{productId:'pork-neck',quantity:10100,addons:[]}]},{key:randomUUID()})).status,400);pass('32. Сервер отклоняет вес за установленным пределом');
 assert.equal((await req('/api/admin/preorders',testConfig,{method:'PUT'})).status,401);pass('33. Публичный клиент не может менять расписание');
 assert.equal((await req('/api/admin/preorders',{...testConfig,revision:-1},{admin:true,method:'PUT'})).status,409);pass('34. Конфликт ревизии расписания предотвращает потерю изменений');
}finally{
 for(const order of created)await cancel(order);
 if(saved)await config(saved);
 await writeFile((process.env.QA_REVIEW_DIR||'review/product/rework')+'/api-scenarios.json',JSON.stringify({environment:'localhost:4197, isolated test file; no production requests',passed:results.length,results},null,2));
}
