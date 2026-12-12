import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const source=await readFile('src/api.ts','utf8');
async function moduleFor(host='shashlik-like.ru',configured='https://old-host.layero.app',warmup=false){
 const s=source.replaceAll('import.meta.env',JSON.stringify({VITE_API_URL:configured}));
 const {outputText}=ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});
 const prefix=`const window={location:{hostname:${JSON.stringify(host)}}${warmup?',__slBootstrap:Promise.resolve(new Response(JSON.stringify({ok:true})))':''}};\n`;
 return import('data:text/javascript;base64,'+Buffer.from(prefix+outputText+'\n//'+Math.random()).toString('base64'));
}
test('canonical storefront uses its own API despite a stale hosting URL; development override still works',async()=>{
 const m=await moduleFor();assert.equal(m.apiOrigin,'');assert.equal(m.apiUrl('/api/customer/login'),'/api/customer/login');assert.equal(m.resolveApiOrigin('https://api.test','www.shashlik-like.ru'),'');assert.equal(m.resolveApiOrigin('https://api.test','localhost'),'https://api.test');assert.equal((await moduleFor('localhost')).apiOrigin,'https://old-host.layero.app');
});
test('concurrent bootstrap callers share the complete response, each with a readable body',async()=>{
 const m=await moduleFor('shashlik-like.ru','https://old-host.layero.app',true);
 const responses=await Promise.all([m.fetchBootstrap(),m.fetchBootstrap(),m.fetchBootstrap()]);assert.notEqual(responses[0],responses[1]);for(const r of responses)assert.deepEqual(await r.json(),{ok:true});
});
