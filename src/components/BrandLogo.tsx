// A single edition switch; the supplied artwork, including the black background, stays intact.
const brandEdition: 'holiday'|'regular' = 'holiday';
const editions={holiday:{src:'/assets/brand-new-year-256.webp',srcSet:'/assets/brand-new-year-128.webp 128w, /assets/brand-new-year-256.webp 256w, /assets/brand-new-year-512.webp 512w'},regular:{src:'/assets/shashlik-like-new-logo.png',srcSet:undefined}};
export function BrandLogo({className=''}:{className?:string}){const art=editions[brandEdition];return <img className={className} {...art} sizes="80px" width="1254" height="1254" alt="Шашлык Лайк" decoding="async"/>;}
export function EditionLogo({winter}:{winter:boolean}){return <span style={{display:'contents'}} data-winter-logo={winter}><BrandLogo/></span>;}
