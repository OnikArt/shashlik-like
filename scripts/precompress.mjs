import {readdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {brotliCompress,constants} from 'node:zlib';
import {promisify} from 'node:util';
const compress=promisify(brotliCompress);
let count=0;
async function visit(dir){for(const item of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,item.name);if(item.isDirectory())await visit(file);else if(/\.(?:html|css|js|svg|json|xml|ttf)$/i.test(file)){const bytes=await readFile(file);if(bytes.length<512)continue;const encoded=await compress(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:11}});if(encoded.length<bytes.length){await writeFile(file+'.br',encoded);count++;}}}}
await visit(path.resolve('dist'));console.log(`Precompressed ${count} public text/font assets with Brotli; originals retained.`);
