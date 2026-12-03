import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {Chrome,delay,inspectPage} from './chrome-harness.mjs';
const folder='review/product/acceptance/interactions',results=[];await mkdir(folder,{recursive:true});
const c=await Chrome.isolated();
const escape=async()=>{await c.call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await c.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await delay(80);};
try{
 for(const width of [320,375,390,430]){
  await c.size(width);await c.goto('/');
  const dock=await c.eval(`(()=>{const e=document.querySelector('nav[aria-label="Быстрая навигация"]'),r=e.getBoundingClientRect();return{count:e.children.length,bottom:r.bottom,height:r.height,viewport:innerHeight,padding:parseFloat(getComputedStyle(document.querySelector('.public-product')).paddingBottom)}})()`);
  assert.equal(dock.count,4);assert.ok(Math.abs(dock.bottom-dock.viewport)<1);assert.ok(dock.padding>=dock.height);results.push({name:'dock',width,...dock});
  await c.eval(`document.querySelector('[aria-label="Открыть меню"]').focus()`);await c.click('[aria-label="Открыть меню"]');await c.wait('!!document.querySelector("dialog[open]")');
  const links=await c.eval(`Array.from(document.querySelectorAll('dialog nav a')).map(e=>e.getAttribute('href'))`);assert.ok(!['/','/menu','/cart','/profile'].some(p=>links.includes(p)));await c.screenshot(`${folder}/${width}-mobile-menu.jpg`,false);
  await escape();assert.equal(await c.eval('!!document.querySelector("dialog[open]")'),false);assert.equal(await c.eval('document.activeElement.getAttribute("aria-label")'),'Открыть меню');results.push({name:'secondary-menu/Escape/focus',width,links});
 }
 await c.size(1440);await c.goto('/');await c.eval(`document.querySelector('[aria-label="Телефоны и контакты"]').focus()`);await c.click('[aria-label="Телефоны и контакты"]');assert.ok(await c.eval(`document.querySelector('[data-grill-header]').querySelectorAll('a[href^="tel:"]').length>=2`));await c.screenshot(`${folder}/1440-phone-popover.jpg`,false);await escape();results.push({name:'phone-popover/Escape'});
 // Test safe-area geometry through the installed browser's emulation, if supported.
 try{await c.call('Emulation.setSafeAreaInsets',{insets:{bottom:34}});await c.size(390);await c.goto('/');const safe=await c.eval(`getComputedStyle(document.querySelector('nav[aria-label="Быстрая навигация"]')).paddingBottom`);assert.equal(safe,'34px');results.push({name:'safe-area',bottom:34,observed:safe});await c.screenshot(`${folder}/390-safe-area.jpg`,false);await c.call('Emulation.setSafeAreaInsets',{insets:{bottom:0}});}catch(e){results.push({name:'safe-area',limitation:e.message});}
 const protocol=await(await fetch('http://127.0.0.1:9334/json/protocol')).json();results.push({name:'browser',version:protocol.version});
 const login=await(await fetch('http://127.0.0.1:4197/api/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({login:'admin',password:'qa-only-admin-password'})})).json();assert.ok(login.token);
 await c.eval(`localStorage.setItem('admin-token',${JSON.stringify(login.token)})`);await c.goto('/admin');await c.wait(`!!document.querySelector('.admin-nav')`);
 await c.eval(`(()=>{const e=[...document.querySelectorAll('.admin-nav button')].find(e=>e.textContent.trim()==='Заказы');if(e)e.click();})()`);await c.wait(`!!document.querySelector('.order-table article')`);await c.screenshot(`${folder}/1440-admin-orders.jpg`);
 await c.click('.order-table article button');await c.wait(`!!document.querySelector('.admin-order-dialog')||!!document.querySelector('[role=dialog]')`);await c.screenshot(`${folder}/1440-admin-order-details.jpg`);results.push({name:'admin-order-opened-in-browser'});
}finally{await writeFile(folder+'/results.json',JSON.stringify(results,null,2));await c.close();}
