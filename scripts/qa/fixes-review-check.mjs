import assert from 'node:assert/strict';
import {readFile,readdir,access,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {Chrome} from './chrome-harness.mjs';
const root='review/product/fixes-2026-12-11';
for(const file of ['ACCEPTANCE.md']){const text=await readFile(root+'/'+file,'utf8');for(const m of text.matchAll(/\]\(([^)]+)\)/g))if(!m[1].startsWith('http'))await access(path.join(root,m[1]));}
const c=await Chrome.isolated();try{await c.size(1440,900);await c.call('Page.navigate',{url:pathToFileURL(path.resolve(root,'index.html')).href});await c.wait('!!document.querySelector("#group")');const count=await c.eval('document.querySelectorAll("article").length');assert.equal(count,123);await c.fill('#group','final');assert.equal(await c.eval('[...document.querySelectorAll("article")].filter(e=>!e.hidden).length'),50);await c.fill('#search','profile-mask');assert.equal(await c.eval('[...document.querySelectorAll("article")].filter(e=>!e.hidden).length'),2);await writeFile(root+'/report-check.json',JSON.stringify({markdownLinks:'all exist',galleryImages:count,finalFilter:50,phoneFilter:2},null,2));console.log('Report links and gallery filters passed');}finally{await c.close();}
