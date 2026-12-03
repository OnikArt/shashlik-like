import sharp from 'sharp';

export const imageWidths = [320,480,960,1440];
export const imageFormats = ['webp','avif','jpeg'];
sharp.concurrency(2);
const pending = new Map();
let queue = Promise.resolve();
let queued = 0;

export async function optimizedImage(buffer, width, format) {
  if (queued >= 24) throw new Error('Image processing queue is full');
  if (!imageWidths.includes(width) || !imageFormats.includes(format)) throw new Error('Unsupported image variant');
  // Serialize decoder work to bound memory use when an old catalog is first visited.
  queued++;
  const operation=queue.then(async()=>{
    const image=sharp(buffer,{limitInputPixels:40000000,failOn:'error'}).rotate().resize({width});
    if(format==='avif')return image.avif({quality:50,effort:3}).toBuffer();
    if(format==='webp')return image.webp({quality:78,effort:4}).toBuffer();
    return image.flatten({background:'#ffffff'}).jpeg({quality:80,mozjpeg:true}).toBuffer();
  });
  operation.finally(()=>{queued--;}).catch(()=>undefined);
  queue=operation.catch(()=>undefined);
  return operation;
}

export function coalesceImage(key, make) {
  if(!pending.has(key)) {
    const promise=Promise.resolve().then(make).finally(()=>pending.delete(key));
    pending.set(key,promise);
  }
  return pending.get(key);
}

export async function uploadVariants(buffer) {
  await sharp(buffer,{limitInputPixels:40000000,failOn:'error'}).metadata();
  const variants=[];
  for(const width of [480,960]) variants.push({width,format:'webp',bytes:await optimizedImage(buffer,width,'webp')});
  return variants;
}
