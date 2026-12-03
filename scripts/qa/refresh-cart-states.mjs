import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {Chrome,delay,inspectPage} from './chrome-harness.mjs';
const folder='review/product/acceptance/functional',report=JSON.parse(await readFile(folder+'/results.json','utf8'));
const c=await Chrome.isolated();
try{
 await c.goto('/');await c.eval(`localStorage.setItem('shashlik-cart',JSON.stringify([{productId:'pork-neck',quantity:500,option:'',addons:[],onionChoice:'with'},{productId:'chicken-shawarma-xxl',quantity:1,option:'Стандартный лаваш',addons:['jalapeno','cheese-sauce','bbq'],onionChoice:'with'}]))`);
 const checks=[];
 for(const winter of [false,true]){await c.eval(`localStorage.setItem('winter-mode','${winter?'on':'off'}')`);for(const width of [320,375,390,430,768,1024,1440,1920]){await c.size(width);await c.goto('/cart');await c.screenshot(`${folder}/${winter?'winter':'regular'}-${width}-cart-populated.jpg`);const check={name:'cart-populated',width,winter,...await c.eval(inspectPage)};assert.equal(check.overflow,false);assert.equal(check.clippedControls.length,0);assert.equal(check.contrast.failures.length,0);checks.push(check);}}
 report.checks=[...report.checks.filter(c=>c.name!=='cart-populated'),...checks];await writeFile(folder+'/results.json',JSON.stringify(report,null,2));console.log('16 populated cart states: no clipping, overflow or solid-surface contrast failures');
}finally{await c.close();}
