import {Chrome,delay} from './chrome-harness.mjs';
import {writeFile} from 'node:fs/promises';
const results=[];
for(const width of [390,1440])for(const path of ['/','/menu'])for(let run=1;run<=3;run++){
 const c=await Chrome.isolated();
 try{
  await c.size(width);await c.call('Network.setCacheDisabled',{cacheDisabled:true});
  await c.call('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'});
  await c.call('Emulation.setCPUThrottlingRate',{rate:4});
  await c.call('Page.addScriptToEvaluateOnNewDocument',{source:`window.__lab={lcp:0,cls:0,longTasks:[]};new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lab.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__lab.cls+=e.value}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lab.longTasks.push(e.duration)}).observe({type:'longtask',buffered:true});`});
  await c.goto(path);await delay(5000);
  const result=await c.eval(`(()=>{const n=performance.getEntriesByType('navigation')[0];return {...window.__lab,ttfb:n.responseStart,fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,resources:performance.getEntriesByType('resource').map(e=>({name:new URL(e.name).pathname,transfer:e.transferSize,encoded:e.encodedBodySize,decoded:e.decodedBodySize})),images:[...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>({src:i.currentSrc,width:i.width,naturalWidth:i.naturalWidth,loaded:i.complete&&!!i.naturalWidth}))}})()`);
  results.push({width,path,run,...result});console.log(JSON.stringify({width,path,run,lcp:result.lcp,cls:result.cls,fcp:result.fcp,bytes:result.resources.reduce((n,r)=>n+r.transfer,0)}));
 }finally{await c.close();}
}
await writeFile((process.env.QA_REVIEW_DIR||'review/product/rework')+'/performance.json',JSON.stringify({kind:'Local laboratory CDP, not field CWV or Lighthouse',browser:'Chrome 158 Windows headless, software rendering',network:{latencyMs:150,downloadBytesPerSecond:200000,uploadBytesPerSecond:93750},cpuSlowdown:4,cache:'disabled',runsPerCase:3,results},null,2));
