import {Link} from 'react-router-dom';
import {ArrowRight,Snowflake} from 'lucide-react';
import {WinterSnow} from '../design-system/WinterSnow';
import {money} from '../design-system/pricing';
import tokens from '../design-system/tokens.module.css';
import s from './grill.module.css';
export function GrillHero({winter,deliveryPrice,freeFrom,promo,productLink,preorders}:{winter:boolean;deliveryPrice:number;freeFrom:number;promo?:{code:string;amount:number};productLink?:string;preorders?:boolean}){
 return <section className={tokens.scope+' '+s.hero} aria-labelledby="grill-title" data-grill-hero="">
  <div className={s.spread}>
   <div className={s.copy}><p className={s.kicker}>{winter?<Snowflake size={16}/>:null}Воронеж · готовим на углях</p><h1 id="grill-title">{winter?<>Новый год<br/>со вкусом<br/><em>шашлыка.</em></>:<>Огонь.<br/>Мясо.<br/><em>Ваш вечер.</em></>}</h1><p className={s.lead}>{winter?'Пусть за столом будет тепло. Шашлык, люля-кебаб и любимые блюда — с нашего мангала к вашему празднику.':'Шашлык с румяной корочкой, сочная шаурма и люля-кебаб. Выбирайте любимое — приготовим на настоящих углях.'}</p><div className={s.ctas}><Link to="/menu">Перейти в меню <ArrowRight size={19}/></Link><Link to="/new-year">Новогодний предзаказ <ArrowRight size={17}/></Link></div></div>
   <figure className={s.figure}><div className={s.food}><picture><source type="image/avif" srcSet="/assets/grill-pork-480.avif 480w, /assets/grill-pork-900.avif 900w, /assets/grill-pork-1440.avif 1440w" sizes="(max-width:700px) 100vw, 75vw"/><source type="image/webp" srcSet="/assets/grill-pork-480.webp 480w, /assets/grill-pork-900.webp 900w, /assets/grill-pork-1440.webp 1440w" sizes="(max-width:700px) 100vw, 75vw"/><img src="/assets/grill-pork-1440.jpg" width="1440" height="960" fetchPriority="high" alt="Шашлык из свиной шеи на лаваше с луком и зеленью"/></picture><WinterSnow winter={winter}/></div><figcaption>{productLink?<Link to={productLink}>Свиная шея · выбрать порцию <ArrowRight size={16}/></Link>:'Блюда на углях'}</figcaption></figure>
  </div>
  <div className={s.offer}><div>{promo?<Link to="/promotions"><strong>−{promo.amount}%</strong> по коду <b>{promo.code}</b></Link>:<span>С мангала к вашему столу</span>}<Link to="/delivery">Доставка бесплатно от {money(freeFrom)}<span>·</span>до этой суммы {money(deliveryPrice)}</Link></div></div>
 </section>;
}
