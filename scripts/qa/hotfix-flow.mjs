import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {Chrome,delay,inspectPage} from './chrome-harness.mjs';
const root='review/product/hotfix-2026-12-12',base='http://127.0.0.1:4197';await mkdir(root,{recursive:true});
const results=[],screens=[];let stall=false,blocked=0;const page=await isolatedSite('shashlik-like.ru');
async function isolatedSite(host){
 const c=await Chrome.isolated();
 c.events.on('Fetch.requestPaused',async e=>{
  const url=new URL(e.request.url);
  if(stall&&url.pathname==='/api/bootstrap'){blocked++;return;}
  try{
   const headers={...e.request.headers,'accept-encoding':'identity'};delete headers.Host;delete headers.host;delete headers['Content-Length'];delete headers['content-length'];
   const jar=await c.call('Network.getCookies',{urls:[url.href]});if(jar.cookies.length)headers.cookie=jar.cookies.map(v=>v.name+'='+v.value).join('; ');
   const r=await fetch(base+url.pathname+url.search,{method:e.request.method,headers,...(e.request.postData?{body:e.request.postData}:{})});
   const body=Buffer.from(await r.arrayBuffer()).toString('base64');
   const responseHeaders=[...r.headers].filter(([k])=>!['content-encoding','content-length','transfer-encoding','set-cookie'].includes(k)).map(([name,value])=>({name,value}));
   for(const value of r.headers.getSetCookie())responseHeaders.push({name:'set-cookie',value});
   await c.call('Fetch.fulfillRequest',{requestId:e.requestId,responseCode:r.status,responseHeaders,body});
  }catch{try{await c.call('Fetch.failRequest',{requestId:e.requestId,errorReason:'Failed'});}catch{}}
 });
 await c.call('Fetch.enable',{patterns:[{urlPattern:'https://'+host+'/*',requestStage:'Request'}]});
 c.goto=async path=>{await c.call('Page.navigate',{url:'https://'+host+path});await c.wait('!!document.querySelector("main")');await c.wait('!!document.querySelector("[data-grill-header]")');await c.eval('document.fonts.ready.then(()=>true)');if(path==='/profile')await c.wait("!!document.querySelector('input[autocomplete=tel]') || document.querySelector('main').textContent.includes('Привет,')");};
 return c;
}
const pass=s=>{results.push(s);console.log(s);};
async function shot(name,c=page){await c.eval('document.activeElement?.blur()');await c.screenshot(`${root}/${name}.jpg`,false);screens.push({name,...await c.eval(inspectPage)});}
async function close(c=page){await c.click('dialog[open] button[aria-label="Закрыть окно"]');await c.wait('!document.querySelector("dialog[open]")');}
try{
 const raw=await fetch(base+'/api/bootstrap',{headers:{'accept-encoding':'identity'}}),body=await raw.text();const zipped=await fetch(base+'/api/bootstrap',{headers:{'accept-encoding':'gzip'}});assert.equal(zipped.headers.get('content-encoding'),'gzip');assert.deepEqual(await zipped.json(),JSON.parse(body));const ratio=Number(zipped.headers.get('content-length'))/Buffer.byteLength(body);assert.ok(ratio<0.5);pass('Сжатие реального bootstrap: '+Buffer.byteLength(body)+' → '+zipped.headers.get('content-length')+' байт');
 const revalidated=await fetch(base+'/api/bootstrap',{headers:{'if-none-match':raw.headers.get('etag')}});assert.equal(revalidated.status,304);pass('Повторная проверка неизменённого меню: HTTP 304');
 await page.size(390,844);await page.goto('/profile');await page.fill('input[autocomplete=given-name]','Тест домена');await page.eval('document.querySelector("input[autocomplete=tel]").focus()');await page.call('Input.insertText',{text:'9000008844'});await page.textClick('Продолжить');await page.wait('!!document.querySelector("dialog code")');const code=await page.eval('document.querySelector("dialog code").textContent');await close();await page.wait("document.querySelector('main').textContent.includes('Привет,')");await shot('profile-created');pass('Регистрация с Origin собственного домена при PUBLIC_SITE_URL хостинга');
 await page.call('Network.deleteCookies',{name:'sl_customer',url:'https://shashlik-like.ru'});await page.goto('/profile');await page.textClick('Вход');await page.fill('input[autocomplete=tel]','9000008844');await page.textClick('Войти');await page.wait("document.querySelector('main').textContent.includes('Привет,')");pass('Вход на доверенном устройстве через новый список разрешённых доменов');
 const outsider=await isolatedSite('www.shashlik-like.ru');try{await outsider.size(1440,900);await outsider.goto('/profile');await outsider.textClick('Вход');await outsider.fill('input[autocomplete=tel]','9000008844');await outsider.textClick('Войти');await outsider.wait('!!document.querySelector("[role=alert]")');assert.ok((await outsider.eval('document.querySelector("[role=alert]").textContent')).includes('код восстановления'));pass('Одного номера на чужом устройстве по-прежнему недостаточно');
 await outsider.eval(`[...document.querySelectorAll('main button')].find(e=>e.textContent.includes('Восстановить доступ')).click()`);await outsider.fill('input[type=password]',code);await outsider.textClick('Восстановить доступ');await outsider.wait('!!document.querySelector("dialog code")');await close(outsider);await outsider.wait("document.querySelector('main').textContent.includes('Привет,')");await shot('profile-restored',outsider);assert.equal((await page.eval('fetch("/api/customer/session").then(r=>r.json())')).authenticated,false);pass('Восстановление с www-домена отзывает прежнее устройство');}finally{await outsider.close();}
 const timeoutPage=await Chrome.isolated();stall=true;blocked=0;
 const proxy=createServer(async(req,res)=>{
  if(stall&&req.url==='/api/bootstrap'){blocked++;return;}
  try{const chunks=[];for await(const chunk of req)chunks.push(chunk);const headers={...req.headers,'accept-encoding':'identity'};delete headers.host;delete headers['content-length'];const r=await fetch(base+req.url,{method:req.method,headers,...(chunks.length?{body:Buffer.concat(chunks)}:{})});const bytes=Buffer.from(await r.arrayBuffer());const h=Object.fromEntries([...r.headers].filter(([key])=>!['content-encoding','content-length','transfer-encoding'].includes(key)));res.writeHead(r.status,h);res.end(bytes);}catch{res.writeHead(502);res.end();}
 });
 await new Promise(r=>proxy.listen(0,'127.0.0.1',r));
 try{
  await timeoutPage.size(390,844);const start=Date.now();await timeoutPage.call('Page.navigate',{url:'http://127.0.0.1:'+proxy.address().port+'/'});await delay(2500);assert.ok((await timeoutPage.eval('document.body.innerText')).includes('Загружаем меню'));await delay(10100);
  assert.ok((await timeoutPage.eval('document.body.innerText')).includes('Не удалось подключиться к серверу меню'));
  assert.equal(blocked,1);await shot('menu-timeout',timeoutPage);pass('Зависший bootstrap прекращается за '+(Date.now()-start)+' мс, запрос один, есть кнопка повторения');
  stall=false;await timeoutPage.textClick('Повторить');await timeoutPage.wait('!!document.querySelector("[data-grill-header]")');await shot('menu-retry-success',timeoutPage);pass('Кнопка повторения действительно восстанавливает сайт после таймаута');
 }finally{await timeoutPage.close();proxy.closeAllConnections();await new Promise(r=>proxy.close(r));}

}finally{await writeFile(root+'/browser.json',JSON.stringify({results,screens,originEmulation:'Canonical HTTPS domain emulated via CDP interception; ALL actual HTTP requests are forwarded to localhost, never production'},null,2));await page.close();}
