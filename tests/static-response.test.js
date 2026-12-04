import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer, get} from 'node:http';
import {readFile,mkdtemp,writeFile,unlink,rmdir,utimes} from 'node:fs/promises';
import os from 'node:os';import path from 'node:path';
import {gunzipSync,brotliCompressSync,brotliDecompressSync} from 'node:zlib';
import {acceptsGzip, streamStatic,staticEncoding} from '../server/static-response.js';

test('static compression honours explicit gzip refusal and encoding quality', () => {
  for (const header of ['', 'br', 'gzip;q=0', '*;q=1, gzip;q=0']) assert.equal(acceptsGzip(header), false);
  for (const header of ['gzip', 'br, gzip;q=.5', '*;q=1']) assert.equal(acceptsGzip(header), true);
});

test('precompressed Brotli negotiates quality and streams exact public bytes',async()=>{
 assert.equal(staticEncoding('br, gzip',true),'br');assert.equal(staticEncoding('br;q=0,gzip',true),'gzip');assert.equal(staticEncoding('br;q=.5,gzip;q=1',true),'gzip');assert.equal(staticEncoding('br',false),'');
 const dir=await mkdtemp(path.join(os.tmpdir(),'sl-brotli-test-')),file=path.join(dir,'sample.css'),bytes=Buffer.from('body{color:#241916}\n'.repeat(500));await writeFile(file,bytes);await writeFile(file+'.br',brotliCompressSync(bytes));
 const server=createServer((req,res)=>streamStatic(req,res,file,'text/css','no-cache'));await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const request=()=>new Promise((resolve,reject)=>get({hostname:'127.0.0.1',port:server.address().port,headers:{'accept-encoding':'br,gzip'}},res=>{const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({encoding:res.headers['content-encoding'],bytes:Buffer.concat(chunks)}));}).on('error',reject));
 try{const br=await request();assert.equal(br.encoding,'br');assert.deepEqual(brotliDecompressSync(br.bytes),bytes);await utimes(file+'.br',new Date(0),new Date(0));const fallback=await request();assert.equal(fallback.encoding,'gzip');assert.deepEqual(gunzipSync(fallback.bytes),bytes);}finally{await new Promise(r=>server.close(r));await unlink(file+'.br');await unlink(file);await rmdir(dir);}
});

test('compressed static bytes decode exactly, vary by encoding, and HEAD has no body', async () => {
  const file = 'src/product.css', original = await readFile(file);
  const server = createServer((req,res) => streamStatic(req,res,file,'text/css','no-cache'));
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const request = (encoding, method='GET') => new Promise((resolve,reject) => {
    get({hostname:'127.0.0.1',port:server.address().port,method,headers:{'accept-encoding':encoding}},res => {
      const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({headers:res.headers,bytes:Buffer.concat(chunks)}));
    }).on('error',reject);
  });
  try {
    const gzip=await request('gzip');assert.equal(gzip.headers['content-encoding'],'gzip');assert.equal(gzip.headers.vary,'Accept-Encoding');assert.deepEqual(gunzipSync(gzip.bytes),original);assert.ok(gzip.bytes.length<original.length);
    const plain=await request('gzip;q=0');assert.equal(plain.headers['content-encoding'],undefined);assert.deepEqual(plain.bytes,original);
    assert.equal((await request('gzip','HEAD')).bytes.length,0);
  } finally { await new Promise(resolve=>server.close(resolve)); }
});
