import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Snowflake } from "lucide-react";
import { Switch } from "../design-system/Controls";
import { WinterSnow, useSnowPreference } from "../design-system/WinterSnow";
import { money } from "../design-system/pricing";
import tokens from "../design-system/tokens.module.css";
import controls from "../design-system/controls.module.css";
import s from "./grill.module.css";

export function GrillHero({ winter, deliveryPrice, freeFrom, promo, productLink, preorders }: {
  winter: boolean; deliveryPrice: number; freeFrom: number; promo?: { code: string; amount: number }; productLink?: string; preorders?:boolean;
}) {
  const [snow, setSnow] = useSnowPreference();
  return <section className={tokens.scope + " " + s.hero} data-grill-hero="" aria-labelledby="grill-title">
    <div className={s.spread}>
      <div className={s.copy}>
        <p className={s.kicker}>{winter && <Snowflake size={16}/>} {winter ? "Зимнее меню · Воронеж" : "Мангал · Воронеж"}</p>
        <h1 id="grill-title">{winter ? <>Новый год <br/>со вкусом <em>шашлыка.</em></> : <>Настоящий <br/>вкус. <em>На углях.</em></>}</h1>
        <p className={s.lead}>Шашлык, шаурма и люля-кебаб. Готовим на углях в Воронеже.</p>
        <div className={s.ctas}><Link className={controls.button + " " + controls.primary} to="/menu">Перейти в меню<ArrowRight size={18}/></Link><Link to={preorders ? "/new-year" : "/delivery#kiosks"}>{preorders ? "Новогодний предзаказ" : "Наши адреса"} <ArrowUpRight size={16}/></Link></div>
      </div>
      <figure className={s.figure}>
        <div className={s.food}>
          <img src="/assets/grill-pork-900.jpg" srcSet="/assets/grill-pork-480.jpg 480w, /assets/grill-pork-900.jpg 900w, /assets/grill-pork-1440.jpg 1440w" sizes="(max-width: 700px) calc(100vw - 32px), (max-width: 1360px) 52vw, 690px" width="1440" height="960" fetchPriority="high" alt="Свиная шея с румяной корочкой, луком и зеленью на лаваше"/>
          <WinterSnow winter={winter} />
        </div>
        <figcaption>{productLink ? <Link to={productLink}>Свиная шея <ArrowUpRight size={16}/></Link> : "Свиная шея"}
          {winter && <Switch label="Снег" checked={snow} onChange={e => setSnow(e.target.checked)} />}</figcaption>
      </figure>
    </div>
    <div className={s.offer}><div>{promo && <Link to="/promotions"><strong>−{promo.amount}%</strong> по промокоду <b>{promo.code}</b></Link>}
      <Link to="/delivery">Бесплатная доставка от {money(freeFrom)} <span>·</span> до этой суммы {money(deliveryPrice)}</Link>
    </div></div>
  </section>;
}
