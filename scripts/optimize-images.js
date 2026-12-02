import sharp from 'sharp';
import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

const report=[];
for(const directory of ['src/catalog/photos','public/assets']) {
  const files=(await readdir(directory)).filter(file=>file.endsWith('.jpg'));
  for(const file of files) {
    const source=path.join(directory,file),original=await stat(source);
    for(const format of ['webp','avif']) {
      const output=source.replace(/\.jpg$/,'.'+format);
      const image=sharp(source).rotate();
      await (format==='webp'?image.webp({quality:78,effort:4}):image.avif({quality:50,effort:3})).toFile(output);
      report.push({source,format,originalBytes:original.size,optimizedBytes:(await stat(output)).size});
    }
  }
}
const brand='public/assets/brand-new-year-original.png';
for(const size of [32,128,180,192,256,512]) {
  await sharp(brand).resize(size,size,{fit:'contain',background:'#000000'}).png().toFile(`public/assets/brand-new-year-${size}.png`);
  if([128,256,512].includes(size))await sharp(brand).resize(size,size).webp({lossless:true}).toFile(`public/assets/brand-new-year-${size}.webp`);
}
await sharp({create:{width:1200,height:630,channels:3,background:'#000000'}}).composite([{input:await sharp(brand).resize(600,600).toBuffer(),gravity:'centre'}]).jpeg({quality:88}).toFile('public/assets/brand-new-year-og.jpg');
await mkdir('review/new-year',{recursive:true});
await writeFile('review/new-year/image-bytes.json',JSON.stringify(report,null,2));
console.log(`Generated ${report.length} food variants and brand derivatives. Originals retained.`);
