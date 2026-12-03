import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const iteration=process.argv[2]||'iteration-1';
const dir='review/product/'+iteration;await mkdir(dir,{recursive:true});
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
const report=[],errors=[];
const pages=['/','/menu','/product/svinaya-sheya','/cart','/checkout','/profile','/new-year','/delivery','/promotions','/favorites','/about','/contacts'];
for(const winter of [false,true])for(const width of [320,375,390,430,768,1024,1440,1920]){
 const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1});
 await context.addInitScript(({winter})=>{localStorage.setItem('winter-mode',winter?'on':'off');}, {winter});
 const page=await context.newPage();page.on('pageerror',e=>errors.push({width,winter,message:e.message}));
 for(const path of pages){await page.goto('http://127.0.0.1:4187'+path,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);const issues=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,badImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src),title:document.title}));report.push({width,winter,path,...issues});if([320,390,1440].includes(width))await page.screenshot({path:`${dir}/${winter?'winter':'regular'}-${width}-${path==='/'?'home':path.split('/').filter(Boolean).join('-')}.jpg`,fullPage:true,quality:78});}
 await context.close();console.log(JSON.stringify({winter,width,done:pages.length}));
}
await browser.close();await writeFile(dir+'/checks.json',JSON.stringify({report,errors},null,2));console.log(JSON.stringify({pages:report.length,overflows:report.filter(r=>r.overflow),badImages:report.filter(r=>r.badImages.length),errors}));
