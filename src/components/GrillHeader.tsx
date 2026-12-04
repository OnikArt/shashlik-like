import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Grid2X2, Heart, House, MapPin, Menu, Phone, ShoppingBag, Snowflake, UserRound } from "lucide-react";
import { Dropdown } from "../design-system/Dropdown";
import { BottomSheet, IconButton } from "../design-system/Controls";
import { money } from "../design-system/pricing";
import { EditionLogo } from "./BrandLogo";
import tokens from "../design-system/tokens.module.css";
import s from "./grill.module.css";

type CategoryLink = { id: string; name: string };
const infoLinks = [["Акции", "/promotions"], ["Доставка", "/delivery"], ["Адреса", "/delivery#kiosks"], ["О нас", "/about"]];
function CategoryLinks({ categories }: { categories: CategoryLink[] }) {
  return <div className={s.categoryList}>
    <Link to="/menu">Всё меню</Link>
    {categories.map(c => <Link key={c.id} to={`/menu?category=${encodeURIComponent(c.id)}`}>{c.name}</Link>)}
  </div>;
}
export function GrillHeader({ categories, phones, count, total, onCart, favorites, winter, toggleWinter, preorders }: {
  categories: CategoryLink[]; phones: string[]; count: number; total: number; onCart: () => void;
  favorites: number; winter: boolean; toggleWinter: () => void; preorders?:boolean;
}) {
  const location = useLocation();
  const dock = true;
  const [panel, setPanel] = useState<"catalog" | "phones" | "mobile" | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => setKeyboard(Boolean(viewport && window.innerHeight - viewport.height > 180 && document.activeElement?.matches('input,textarea,select')));
    viewport?.addEventListener('resize', update);
    document.addEventListener('focusout', update);
    return () => {viewport?.removeEventListener('resize', update);document.removeEventListener('focusout', update);};
  }, []);
  useEffect(() => setPanel(null), [location.key]);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 960px)");
    const close = () => setPanel(null);
    query.addEventListener("change", close);
    return () => query.removeEventListener("change", close);
  }, []);
  const current = (href: string) => href === location.pathname + location.hash ? "page" as const : undefined;
  const phoneLinks = phones.map(phone => <a key={phone} href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a>);
  const cartLabel = `Открыть корзину, товаров ${count}, ${money(total)}`;
  const cartContent = <><ShoppingBag size={19}/><span>{count ? money(total) : "Корзина"}</span>{count > 0 && <b key={count}>{count}</b>}</>;
  return <header className={tokens.scope + " " + s.header} data-grill-header="">
    <div className={s.bar} data-glass="navigation">
      <Link className={s.brand} to="/" aria-label="Шашлык Лайк, главная"><EditionLogo winter={winter} /><span>Шашлык Лайк</span></Link>
      <nav className={s.desktopNav} aria-label="Основная навигация">
        <Dropdown label="Меню" open={panel === "catalog"} onOpen={v => setPanel(v ? "catalog" : null)}><CategoryLinks categories={categories} /></Dropdown>
        {infoLinks.map(([label, href]) => <Link key={href} aria-current={current(href)} to={href}>{label}</Link>)}
        {true && <Link to="/new-year" aria-current={current("/new-year")}>Предзаказ</Link>}
      </nav>
      <div className={s.actions}>
        <div className={s.desktop}><Dropdown align="end" icon={<Phone size={19}/>} label="Телефоны и контакты" open={panel === "phones"} onOpen={v => setPanel(v ? "phones" : null)}>
          {phoneLinks}<Link to="/contacts">Все контакты</Link></Dropdown></div>
        <Link to="/profile" className={s.desktop} aria-label="Профиль и заказы"><UserRound size={20}/></Link>
        <IconButton label="Зимний режим" aria-pressed={winter} onClick={toggleWinter}><Snowflake size={20}/></IconButton>
        <button type="button" className={s.cart} data-dock={dock} aria-label={cartLabel} onClick={onCart}>{cartContent}</button>
        <button className={s.burger} type="button" aria-label="Открыть меню" aria-expanded={panel === "mobile"} onClick={() => setPanel("mobile")}><Menu size={22}/></button>
      </div>
    </div>
    {dock && <nav className={s.dock} data-glass="floating" data-keyboard={keyboard || undefined} aria-label="Быстрая навигация">
      <NavLink to="/" end><House size={19}/>Главная</NavLink><Link to="/menu" aria-current={location.pathname === "/menu" || location.pathname.startsWith("/product/") ? "page" : undefined}><Grid2X2 size={19}/>Меню</Link>
      <NavLink to="/cart" aria-label={`Корзина, товаров ${count}`}><ShoppingBag size={19}/>Корзина{count>0&&<b className={s.count}>{count}</b>}</NavLink>
      <NavLink to="/profile"><UserRound size={19}/>Профиль</NavLink>
    </nav>}
    {panel === "mobile" && <BottomSheet title="Навигация" onClose={() => setPanel(null)}>
      <nav className={s.mobileNav} aria-label="Разделы сайта" onClick={e => { if ((e.target as Element).closest("a")) setPanel(null); }}>
        <div className={s.mobileLinks}>{infoLinks.map(([label,href]) => <Link key={href} aria-current={current(href)} to={href}>{label}</Link>)}
          {true && <Link to="/new-year">Новогодний предзаказ</Link>}<Link to="/favorites">Избранное</Link><Link to="/contacts">Контакты</Link></div>
        <div className={s.phoneLinks}>{phoneLinks}</div>
      </nav>
    </BottomSheet>}
  </header>;
}
