import {createHash} from 'node:crypto';
import {gzip} from 'node:zlib';
import {promisify} from 'node:util';
import {acceptsGzip} from './static-response.js';
const compress=promisify(gzip);

// Public read model only. Writes invalidate it; another instance is observed within 1s.
export function createPublicSnapshot(load,project,{ttlMs=1000}={}){
 let cached,inFlight,expires=0,revision=0;
 return {
  invalidate(){revision++;cached=undefined;expires=0;inFlight=undefined;},
  async read(){
   if(cached&&Date.now()<expires)return cached;
   if(inFlight)return inFlight;
   const current=revision;
   const promise=Promise.resolve().then(load).then(project).then(value=>{if(revision===current){cached=value;expires=Date.now()+ttlMs;}return value;});
   inFlight=promise;
   try{return await promise;}finally{if(inFlight===promise)inFlight=undefined;}
  }
 };
}

export async function sendPublicJson(req,res,payload){
 const body=Buffer.from(JSON.stringify(payload));
 const etag='"'+createHash('sha256').update(body).digest('base64url')+'"';
 const headers={'content-type':'application/json; charset=utf-8','cache-control':'public, max-age=0, must-revalidate',vary:'Accept-Encoding',etag};
 if(String(req.headers['if-none-match']||'').split(',').some(value=>value.trim().replace(/^W\//,'')===etag)){
  res.writeHead(304,headers);res.end();return;
 }
 const zipped=body.length>=1024&&acceptsGzip(req.headers['accept-encoding']);
 const bytes=zipped?await compress(body):body;
 res.writeHead(200,{...headers,'content-length':bytes.length,...(zipped?{'content-encoding':'gzip'}:{})});res.end(bytes);
}
