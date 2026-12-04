import {createReadStream,statSync} from 'node:fs';
import {pipeline} from 'node:stream';
import {createGzip} from 'node:zlib';

function qualities(header = '') {
  const encodings = new Map(String(header).toLowerCase().split(',').map(part => {
    const [name, ...parameters] = part.trim().split(';');
    const quality = parameters.find(p => p.trim().startsWith('q='));
    return [name, quality ? Number(quality.trim().slice(2)) : 1];
  }));
  return name=>{const q=encodings.get(name)??encodings.get('*')??0;return Number.isFinite(q)&&q>=0&&q<=1?q:0;};
}
export const acceptsGzip=header=>qualities(header)('gzip')>0;
export function staticEncoding(header,hasBrotli){const q=qualities(header),br=hasBrotli?q('br'):0,gzip=q('gzip');return br>0&&br>=gzip?'br':gzip>0?'gzip':'';}

// Compress public text assets only; private/API responses never enter this path.
export function streamStatic(req, res, file, contentType, cacheControl) {
  const compressible = /\.(?:html|css|js|svg|json|xml|ttf)$/i.test(file);
  let hasBrotli=false;
  if(compressible)try{hasBrotli=statSync(file+'.br').mtimeMs>=statSync(file).mtimeMs;}catch{}
  const encoding=compressible?staticEncoding(req.headers['accept-encoding'],hasBrotli):'';
  res.writeHead(200, {
    'content-type': contentType,
    'cache-control': cacheControl,
    ...(compressible ? {vary: 'Accept-Encoding'} : {}),
    ...(encoding ? {'content-encoding': encoding} : {})
  });
  if (req.method === 'HEAD') { res.end(); return; }
  const streams = [createReadStream(encoding==='br'?file+'.br':file), ...(encoding==='gzip' ? [createGzip()] : []), res];
  pipeline(...streams, error => { if (error) res.destroy(error); });
}
