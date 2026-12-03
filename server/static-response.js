import {createReadStream} from 'node:fs';
import {pipeline} from 'node:stream';
import {createGzip} from 'node:zlib';

export function acceptsGzip(header = '') {
  const encodings = new Map(String(header).toLowerCase().split(',').map(part => {
    const [name, ...parameters] = part.trim().split(';');
    const quality = parameters.find(p => p.trim().startsWith('q='));
    return [name, quality ? Number(quality.trim().slice(2)) : 1];
  }));
  return (encodings.get('gzip') ?? encodings.get('*') ?? 0) > 0;
}

// Compress public text assets only; private/API responses never enter this path.
export function streamStatic(req, res, file, contentType, cacheControl) {
  const compressible = /\.(?:html|css|js|svg|json|xml|ttf)$/i.test(file);
  const gzip = compressible && acceptsGzip(req.headers['accept-encoding']);
  res.writeHead(200, {
    'content-type': contentType,
    'cache-control': cacheControl,
    ...(compressible ? {vary: 'Accept-Encoding'} : {}),
    ...(gzip ? {'content-encoding': 'gzip'} : {})
  });
  if (req.method === 'HEAD') { res.end(); return; }
  const streams = [createReadStream(file), ...(gzip ? [createGzip()] : []), res];
  pipeline(...streams, error => { if (error) res.destroy(error); });
}
