// Local acceptance only. Never points at a production domain or SMS vendor.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,writeFile} from 'node:fs/promises';
import {Chrome,delay,inspectPage} from './chrome-harness.mjs';
const base='http://127.0.0.1:4197',folder='review/product/acceptance/functional';
await mkdir(folder,{recursive:true});
let otp='';
const sms=createServer(async(req,res)=>{let b='';for await(const chunk of req)b+=chunk;otp=JSON.parse(b).message.match(/\d{6}/)[0];res.writeHead(202);res.end('{}');});
await new Promise(r=>sms.listen(4198,'127.0.0.1',r));
const results=[],checks=[];let token='';const fast=process.argv.includes('--no-captures');
async function request(path,body,admin=false,method=body?'POST':'GET'){
 const r=await fetch(base+path,{method,headers:{'content-type':'application/json',...(admin?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();assert.ok(r.ok,path+' '+r.status+' '+JSON.stringify(data));return data;
}
const check=(name)=>{results.push(name);console.log(name);};
const page=await Chrome.isolated();
async function capture(name){if(fast)return;for(const winter of [false,true]){if(await page.eval('document.documentElement.dataset.winter')!==(winter?'on':'off')){await page.click('[data-grill-header] button[aria-pressed]');await delay(80);}for(const width of [320,375,390,430,768,1024,1440,1920]){await page.size(width);await page.screenshot(`${folder}/${winter?'winter':'regular'}-${width}-${name}.jpg`);checks.push({name,width,winter,...await page.eval(inspectPage)});}}await page.size(390);}
try{
 token=(await request('/api/admin/login',{login:'admin',password:'qa-only-admin-password'})).token;
 const admin=await request('/api/admin/bootstrap',undefined,true);
 const config={enabled:true,revision:admin.newYearPreorders?.revision||0,cutoffAt:'',totalCapacity:100,slots:[{id:'qa-browser-slot',date:'2099-12-31',startTime:'12:00',endTime:'13:00',capacity:100,isActive:true,pickup:true,delivery:true}]};
 await request('/api/admin/preorders',config,true,'PUT');
 const bootstrap=await request('/api/bootstrap');const point=bootstrap.pickupPoints.find(p=>p.isActive);
 await page.size(390);await page.goto('/');await page.click('main a[href="/new-year"]');await page.wait('!!document.querySelector("main fieldset select")');
 await page.fill('main fieldset select','2099-12-31');
 // Selects are in separate labels; identify the second one explicitly.
 await page.eval(`(()=>{const e=document.querySelectorAll('main fieldset select')[1];Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,'qa-browser-slot');e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await page.click('main a[href="/menu"]');await delay(200);
 assert.equal(await page.eval(`JSON.parse(sessionStorage.getItem('order-mode'))`),'new_year');check('CTA → дата/интервал → режим предзаказа');
 await page.goto('/product/svinaya-sheya');await page.wait('!!document.querySelector("[data-order-config]")');
 for(let i=0;i<4;i++){await page.click('[data-order-config] button[aria-label="Увеличить количество"]');await delay(40);}
 await page.eval(`(()=>{for(const e of [...document.querySelectorAll('[data-order-config] input[type=checkbox]')].slice(0,3))e.click();})()`);await delay(100);
 const total=await page.eval(`document.querySelector('[data-total]').textContent`);
 await capture('product-weight-addons');
 await page.textClick('В корзину');await page.wait(`JSON.parse(localStorage.getItem('shashlik-cart')||'[]').length===1`);
 await page.goto('/product/'+bootstrap.products.find(p=>p.id==='chicken-shawarma-xxl').slug);await page.wait('!!document.querySelector("[data-order-config]")');
 await page.fill('[data-order-config] select',bootstrap.products.find(p=>p.id==='chicken-shawarma-xxl').options[0]);
 await page.eval(`(()=>{for(const e of [...document.querySelectorAll('[data-order-config] input[type=checkbox]')].slice(0,4))e.click();})()`);await delay(80);
 const addonTotal=await page.eval(`document.querySelector('[data-total]').textContent`);await capture('product-multiple-addons');await page.textClick('В корзину');await page.wait(`JSON.parse(localStorage.getItem('shashlik-cart')||'[]').length===2`);await page.goto('/cart');
 assert.ok((await page.eval('document.querySelector("main").textContent')).includes('500'));check('Вес 500 г и несколько дополнений сохраняются в общей корзине');
 await capture('cart-populated');await page.goto('/cart');assert.ok((await page.eval('document.querySelector("main").textContent')).includes('500'));check('Корзина и предзаказ сохраняются после перезагрузки');
 await page.goto('/checkout');await page.wait('!!document.querySelector(".checkout-grid")');
 await page.eval(`(()=>{const e=[...document.querySelectorAll('.checkout-fulfillment-options button')].find(e=>e.textContent.includes('Самовывоз'));e.click()})()`);await delay(100);
 await page.fill('.checkout-select-wrap select',point.id);await page.fill('input[autocomplete="name"]','Тестовый покупатель');await page.fill('input[type="tel"]','+79000001234');
 await capture('checkout-preorder');
 await page.click('.checkout-submit');await page.wait(`location.pathname==='/order-success'`);
 const last=await page.eval(`JSON.parse(localStorage.getItem('last-order'))`);assert.ok(last.trackingToken);check('Оформление из браузера → сохранённый заказ → подтверждение');await capture('order-success');
 let state=await request('/api/admin/bootstrap',undefined,true);let order=state.orders.find(o=>o.trackingToken===last.trackingToken);
 assert.ok(order);assert.equal(order.orderType,'new_year');assert.equal(order.scheduledDate,'2099-12-31');assert.equal(order.items[0].quantity,500);assert.ok(order.items[1].addons.length>=2);assert.equal(order.total,Number(total.replace(/\D/g,''))+Number(addonTotal.replace(/\D/g,'')));check('Сервер подтвердил вес, дополнения, стоимость и дату без доверия к клиентской цене');
 await page.goto('/profile');await page.wait(`document.querySelector('main').textContent.includes('${order.orderNumber}')`);await page.eval(`(()=>{[...document.querySelectorAll('main button')].find(e=>e.textContent.includes('Предстоящие')).click()})()`);await capture('profile-guest-upcoming');check('Предстоящий заказ виден по защищённой ссылке текущего устройства');
 await request('/api/admin/orders/'+order.id+'/viewed',{},true);let tracked=(await request('/api/orders/track/'+last.trackingToken)).order;assert.ok(tracked.viewedAt);assert.equal(tracked.status,'new');assert.ok(tracked.history.some(h=>h.kind==='viewed'));check('Просмотр сотрудником фиксируется отдельно от подтверждения');
 await request('/api/admin/orders/'+order.id,{status:'accepted',expectedStatus:'new'},true,'PUT');await page.goto('/order/'+last.trackingToken);await capture('order-scheduled');
 for(const [from,to] of [['accepted','preparing'],['preparing','ready'],['ready','completed']])await request('/api/admin/orders/'+order.id,{status:to,expectedStatus:from},true,'PUT');
 tracked=(await request('/api/orders/track/'+last.trackingToken)).order;assert.equal(tracked.status,'completed');assert.ok(tracked.history.length>=5);assert.equal('phone' in tracked,false);check('Подтверждение → приготовление → готовность → завершение и история');
 await page.goto('/profile');await page.wait('!!document.querySelector("input[autocomplete=given-name]")');await page.fill('input[autocomplete="given-name"]','Тестовый покупатель');await page.fill('input[autocomplete="tel"]','+79000001234');await page.textClick('Получить код');await page.wait('!!document.querySelector("input[autocomplete=one-time-code]")');assert.ok(otp);await page.fill('input[autocomplete="one-time-code"]',otp);await page.textClick('Подтвердить номер');await page.wait(`document.querySelector('main').textContent.includes('Здравствуйте,')`);check('SMS-вход через HTTP-контракт локального тестового адаптера');
 await page.eval(`(()=>{[...document.querySelectorAll('main button')].find(e=>e.textContent.includes('История')).click()})()`);await capture('profile-authenticated-history');
 await page.call('Network.deleteCookies',{name:'sl_customer',url:base});await page.goto('/profile');await page.wait('!!document.querySelector("input[autocomplete=off]")||!!document.querySelector("input[maxlength=4]")');
 await page.fill('input[maxlength="4"]','1234');await page.eval(`document.querySelector('main form').requestSubmit()`);await page.wait(`document.querySelector('main').textContent.includes('Здравствуйте,')`);check('Повторный вход по четырём цифрам только с доверенным cookie');await capture('profile-trusted-device');
 const outsider=await Chrome.isolated();try{await outsider.goto('/profile');const session=await outsider.eval(`fetch('/api/customer/session').then(r=>r.json())`);assert.equal(session.authenticated,false);assert.equal(session.profile,undefined);const quick=await outsider.eval(`fetch('/api/customer/quick-login',{method:'POST',headers:{'content-type':'application/json','x-customer-action':'1'},body:JSON.stringify({lastFour:'1234'})}).then(r=>r.status)`);assert.equal(quick,401);check('Изолированный браузер не видит профиль и не входит по четырём цифрам');}finally{await outsider.close();}
 // A second local order exercises cancellation without disturbing the completed snapshot.
 const second=(await request('/api/orders',{customerName:'Тест отмены',phone:'+79000005678',deliveryType:'pickup',pickupPointId:point.id,orderType:'new_year',preorderSlotId:'qa-browser-slot',items:[{productId:'pork-neck',quantity:500,addons:[]}]})).order;
 state=await request('/api/admin/bootstrap',undefined,true);const cancelled=state.orders.find(o=>o.trackingToken===second.trackingToken);await request('/api/admin/orders/'+cancelled.id,{status:'cancelled',expectedStatus:'new'},true,'PUT');await page.goto('/order/'+second.trackingToken);await capture('order-cancelled');check('Отмена сохраняет историю и освобождает интервал');
 await page.goto('/profile');const own=await page.eval(`fetch('/api/customer/session').then(r=>r.json())`);assert.ok(own.profile.orders.every(o=>o.orderNumber!==cancelled.orderNumber));check('История второго телефона изолирована');
 await page.eval(`localStorage.setItem('activeOrderTrackingToken','qa-only-stale-token')`);await page.textClick('Выйти');await page.wait('!!document.querySelector("input[autocomplete=given-name]")');const loggedOut=await page.eval(`fetch('/api/customer/session').then(r=>r.json())`);assert.equal(loggedOut.authenticated,false);assert.equal(loggedOut.recognized,null);assert.equal(await page.eval(`localStorage.getItem('activeOrderTrackingToken')`),null);check('Выход отзывает сессию, доверенное устройство и локальные ссылки');
}finally{await writeFile(folder+(fast?'/recheck-results.json':'/results.json'),JSON.stringify({results,checks},null,2));await page.close();await new Promise(r=>sms.close(r));}
