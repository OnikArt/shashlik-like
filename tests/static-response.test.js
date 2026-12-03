import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer, get} from 'node:http';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {acceptsGzip, streamStatic} from '../server/static-response.js';

test('static compression honours explicit gzip refusal and encoding quality', () => {
  for (const header of ['', 'br', 'gzip;q=0', '*;q=1, gzip;q=0']) assert.equal(acceptsGzip(header), false);
  for (const header of ['gzip', 'br, gzip;q=.5', '*;q=1']) assert.equal(acceptsGzip(header), true);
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
