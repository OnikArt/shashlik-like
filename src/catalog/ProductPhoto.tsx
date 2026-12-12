import {useState,type ImgHTMLAttributes} from 'react';
import {apiUrl} from '../api';
const photos=import.meta.glob<string>('./photos/*.{jpg,webp,avif}',{eager:true,query:'?url',import:'default'});
const originals:Record<string,number>={'/assets/chicken-skewer-reference-v1.jpg':1672,'/assets/shashlik-hero-optimized.jpg':1600,'/assets/shawarma-optimized.jpg':1200};
function candidates(src:string,format:string){
 const id=src.match(/^\/api\/media\/([a-f0-9-]{36})$/)?.[1];
 if(id){const small=photos[`./photos/${id}-480.${format}`],large=photos[`./photos/${id}-960.${format}`];if(small&&large)return `${small} 480w, ${large} 960w`;if(format==='webp')return `${apiUrl(src)}?w=480&format=webp 480w, ${apiUrl(src)}?w=960&format=webp 960w`;}
 const upload=src.match(/^\/uploads\/([A-Za-z0-9_-]+\.(?:png|jpe?g|webp))$/)?.[1];
 // Upload already prepares WebP. Do not serialize expensive AVIF work on a visit.
 if(upload&&format==='webp'){const base=apiUrl('/api/images/uploads/'+upload);return `${base}?w=480&format=webp 480w, ${base}?w=960&format=webp 960w`;}
 if(originals[src]){
  if(format==='jpg')return `${src.replace('/assets/','/assets/catalog/').replace('.jpg','-480.jpg')} 480w, ${src} ${originals[src]}w`;
  // Smaller static variants are generated from the same source, never a placeholder.
  return `${src.replace('/assets/','/assets/catalog/').replace('.jpg','-480.'+format)} 480w, ${src.replace('.jpg','.'+format)} ${originals[src]}w`;
 }
}
export function ProductPhoto({src,sizes,...props}:ImgHTMLAttributes<HTMLImageElement>&{src:string}){
 const [failed,setFailed]=useState(false);
 return <picture style={{display:'contents'}}>{!failed&&['avif','webp'].map(format=>{const set=candidates(src,format);return set?<source key={format} style={{display:'none'}} type={'image/'+format} srcSet={set} sizes={sizes}/>:null;})}<img {...props} decoding={props.decoding||'async'} src={src.startsWith('/api/')?apiUrl(src):src} srcSet={!failed?candidates(src,'jpg'):undefined} sizes={!failed?sizes:undefined} onError={()=>setFailed(true)}/></picture>;
}
