import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
import {Chrome,delay,inspectPage} from './chrome-harness.mjs';
const folder='review/product/fixes-2026-12-11',phase=process.argv[2]||'iteration-1';await mkdir(folder,{recursive:true});
const c=await Chrome.isolated(),results=[],booking=[],phone=[];
const cases=[[320,568],[375,667],[390,844],[430,932],[768,600],[768,740],[1024,600],[1024,668],[1280,600],[1366,600],[1440,780],[1920,920]];
try{
 for(const winter of [false,true])for(const [width,height] of cases){
  await c.size(width,height);await c.goto('/');if(await c.eval('document.documentElement.dataset.winter')!==(winter?'on':'off'))await c.click('[data-grill-header] button[aria-pressed]');await delay(220);
  const info=await c.eval(`(()=>{const dock=document.querySelector('nav[aria-label="Быстрая навигация"]'),limit=dock&&getComputedStyle(dock).display!=='none'?dock.getBoundingClientRect().top:innerHeight;return {limit,scrollY,heading:document.querySelector('main h1').getBoundingClientRect().toJSON(),actions:[...document.querySelectorAll('main section:first-child a')].slice(0,2).map(e=>{const r=e.getBoundingClientRect();return {text:e.textContent,top:r.top,bottom:r.bottom,visible:r.top>=0&&r.bottom<=limit,unobscured:e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}})}})()`);
  await c.screenshot(`${folder}/${phase}/${winter?'winter':'regular'}-${width}x${height}.jpg`,false);
  const checks=await c.eval(inspectPage);results.push({width,height,winter,...info,overflow:checks.overflow,contrast:checks.contrast.failures});
 }
 for(const winter of [false,true])for(const [width,height] of cases){
  await c.size(width,height);await c.goto('/new-year');if(await c.eval('document.documentElement.dataset.winter')!==(winter?'on':'off'))await c.click('[data-grill-header] button[aria-pressed]');await delay(220);const info=await c.eval(`(()=>{const e=document.querySelector('a[href="#holiday-booking"]'),r=e.getBoundingClientRect(),dock=document.querySelector('nav[aria-label="Быстрая навигация"]'),limit=dock&&getComputedStyle(dock).display!=='none'?dock.getBoundingClientRect().top:innerHeight;return {top:r.top,bottom:r.bottom,limit,visible:r.bottom<=limit-8}})()`);booking.push({width,height,winter,...info,checks:await c.eval(inspectPage)});await c.screenshot(`${folder}/${phase}/booking-${winter?'winter':'regular'}-${width}x${height}.jpg`,false);
 }
 await c.size(390,844);await c.goto('/profile');await c.wait('!!document.querySelector("input[autocomplete=tel]")');
 const field='input[autocomplete=tel]';
 async function clear(){await c.eval(`(()=>{const e=document.querySelector('${field}');e.focus();e.select()})()`);await c.call('Input.dispatchKeyEvent',{type:'keyDown',key:'Backspace',code:'Backspace',windowsVirtualKeyCode:8});await c.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Backspace',code:'Backspace',windowsVirtualKeyCode:8});}
 async function key(key){await c.call('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode:key==='Delete'?46:8});await c.call('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:key==='Delete'?46:8});}
 async function value(expected,label){const actual=await c.eval(`document.querySelector('${field}').value`);assert.equal(actual,expected,label);phone.push(label);}
 await clear();for(const text of '9000001234')await c.call('Input.insertText',{text});await value('+7 (900) 000-12-34','Набор 10 цифр по одной');
 assert.equal(await c.eval(`document.querySelector('${field}').checkValidity()`),true);phone.push('Полный номер проходит HTML-валидацию');
 await key('Backspace');await value('+7 (900) 000-12-3','Backspace удаляет последнюю цифру');
 assert.equal(await c.eval(`document.querySelector('${field}').checkValidity()`),false);phone.push('Неполный номер не проходит HTML-валидацию');
 await clear();for(const text of '89000001234')await c.call('Input.insertText',{text});await value('+7 (900) 000-12-34','Набор российского префикса 8');
 await c.eval(`document.querySelector('${field}').setSelectionRange(8,8)`);await key('Backspace');await value('+7 (900) 001-23-4','Удаление цифры перед закрывающей скобкой');
 await clear();await c.call('Input.insertText',{text:'+7 (900) 000-12-34'});await c.eval(`document.querySelector('${field}').setSelectionRange(4,7)`);await c.call('Input.insertText',{text:'123'});await value('+7 (123) 000-12-34','Замена выделенного кода оператора');
 await clear();await c.call('Input.insertText',{text:'9000001234'});await c.eval(`document.querySelector('${field}').setSelectionRange(7,7)`);await key('Delete');await value('+7 (900) 001-23-4','Delete пропускает разделители и удаляет следующую цифру');
 for(const [text,expected,label] of [['8 (900) 000-12-34','+7 (900) 000-12-34','Вставка номера с 8'],['+79000001234','+7 (900) 000-12-34','Вставка E.164'],['8000001234','+7 (800) 000-12-34','Вставка национального номера с первой 8'],['7000001234','+7 (700) 000-12-34','Вставка национального номера с первой 7']]){
  await clear();await c.eval(`(()=>{const d=new DataTransfer();d.setData('text/plain',${JSON.stringify(text)});document.querySelector('${field}').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:d}));})()`);await value(expected,label);
 }
 await c.eval(`document.querySelector('${field}').focus()`);await c.eval(`(()=>{const d=new DataTransfer();d.setData('text/plain','+79001112233');document.querySelector('${field}').dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:d}));})()`);await value('+7 (900) 111-22-33','Вставка полного номера заменяет ранее введённый');
 await clear();await c.call('Input.insertText',{text:'abc'});await value('','Буквы не попадают в номер');
 await clear();await value('','Полная очистка поля');await c.call('Input.insertText',{text:'9000001234'});await c.fill('input[autocomplete=given-name]','Тест маски');await c.eval(`document.querySelector('${field}').scrollIntoView({block:'center'})`);await c.screenshot(`${folder}/${phase}/profile-mask-390.jpg`,false);
 await c.size(1440,780);await c.eval(`document.querySelector('${field}').scrollIntoView({block:'center'})`);await c.screenshot(`${folder}/${phase}/profile-mask-1440.jpg`,false);
}finally{await writeFile(`${folder}/${phase}.json`,JSON.stringify({results,booking,phone},null,2));await c.close();}
console.log(JSON.stringify({cases:results.length,bookingHidden:booking.filter(r=>!r.visible),hidden:results.filter(r=>r.actions.some(a=>!a.visible)),overflow:results.filter(r=>r.overflow).length,contrastFailures:results.reduce((n,r)=>n+r.contrast.length,0),phone}));
assert.ok(results.every(r=>r.actions.every(a=>a.visible)),'Both CTAs must be visible without scrolling or dock overlap');
assert.ok(results.every(r=>!r.overflow));
assert.ok(results.every(r=>r.actions.every(a=>a.unobscured)));
assert.ok(booking.every(r=>r.visible),'Booking CTA must clear the dock with margin');

assert.ok(booking.every(r=>!r.checks.overflow&&r.checks.contrast.failures.length===0));
