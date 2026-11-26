import { useState, type CSSProperties } from "react";
import { ArrowDown, ArrowRight, Check, Snowflake } from "lucide-react";
import { EditionLogo } from "../components/BrandLogo";
import { CheckoutSample } from "./CheckoutSample";
import { WinterSnow, useSnowPreference } from "./WinterSnow";
import { Switch, BottomSheet, Button, CategoryTab, Checkbox, EmptyState, IconButton, Input, Modal, ProductBadge, ProductOption, Radio, SectionHeading, Select, Skeleton, Textarea, Toast } from "./Controls";
import { QuantityStepper, PriceDisplay } from "./Commerce";
import { formatQuantity, lineItemTotal, money } from "./pricing";
import { useWinterMode } from "./useWinterMode";
import tokens from "./tokens.module.css";
import c from "./controls.module.css";
import s from "./preview.module.css";

// Catalog snapshot used in the accepted technical audit. No store or network writes.
const product = { name: "Свиная шея", price: 170, step: 100, unit: "100 г", badge: "Лук бесплатно", description: "Сочная свиная шея, приготовленная на углях до румяной корочки." };
const palette = [
  ["--brand", "Фирменный"], ["--brand-hover", "Тёмный красный"], ["--background", "Фон"],
  ["--surface", "Поверхность"], ["--text", "Основной текст"], ["--text-secondary", "Подпись"],
  ["--border", "Разделитель"], ["--focus", "Фокус"], ["--success", "Успех"],
  ["--warning", "Предупреждение"], ["--error", "Ошибка"], ["--disabled", "Недоступно"]
];

function Foundations() {
  return <section id="foundation" className={s.section}>
    <SectionHeading>Цвет и типографика</SectionHeading>
    <div className={s.foundation}>
      <div className={s.palette}>{palette.map(([token, label]) => <div key={token}>
        <i style={{ background: `var(${token})` }} /><span>{label}</span><code>{token}</code>
      </div>)}</div>
      <div className={s.typeSamples}>
        <h3>Onest</h3>
        <p>Аа Бб Вв Гг Дд Ее Ёё Жж Зз Ии Йй</p>
        <strong className={c.price}>0123456789 ₽</strong>
        <details><summary>Шкала начертаний</summary>{["display","h1","h2","h3","h4","h5","h6","body","caption","label","button","price"].map(role => <div key={role}><small>{role}</small><span style={{ font: `var(--${role})` }}>Вкус</span></div>)}</details>
        <h4>Шаги отступов</h4><div className={s.ruler}>{[1,2,3,4,6,8,12,16].map(step => <span key={step} style={{ "--sample": `var(--s${step})` } as CSSProperties}>{step*4}</span>)}</div>
      </div>
    </div>
  </section>;
}

function ControlSamples() {
  const [name, setName] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState("Кнопки");
  const [category, setCategory] = useState<"Шашлыки" | "Шаурма">("Шашлыки");
  const tabs = ["Кнопки", "Загрузка", "Пустое состояние", "Ошибка"];
  return <section id="controls" className={s.section}><SectionHeading>Элементы заказа</SectionHeading>
    <div className={s.foundation}><div className={s.stack}>
      <h3>Состояния</h3><div className={s.row} role="group" aria-label="Пример состояния">{tabs.map(t => <CategoryTab key={t} selected={tab === t} onClick={() => setTab(t)}>{t}</CategoryTab>)}</div>
      {tab === "Кнопки" && <div className={s.row}>
        <Button onClick={() => setMessage("Выбор подтверждён")}>Подтвердить</Button>
        <Button variant="secondary" onClick={() => setMessage("Выбор сброшен")}>Сбросить выбор</Button>
        <Button variant="text" onClick={() => setMessage("")}>Скрыть сообщение</Button>
        <Button disabled>Недоступно</Button></div>}
      {tab === "Загрузка" && <><Button loading>Загружаем</Button><Skeleton /></>}
      {tab === "Пустое состояние" && <EmptyState title="Пока ничего нет"><Button variant="text" onClick={() => setTab("Кнопки")}>Вернуться к примерам</Button></EmptyState>}
      {tab === "Ошибка" && <Toast error message="Не удалось загрузить позиции." />}
      <Toast message={tab === "Кнопки" ? message : ""} />
      <h3>Категории</h3>
      <div role="group" aria-label="Пример категорий" className={s.row}>{(["Шашлыки", "Шаурма"] as const).map(item => <CategoryTab key={item} selected={category === item} onClick={() => setCategory(item)}>{item}</CategoryTab>)}</div>
      <span>{category === "Шашлыки" ? "Свиная шея · Куриная мякоть" : "Куриная классическая · Свиная классическая"}</span>
      <fieldset><legend>Способ получения</legend><Radio name="delivery-demo" label="Самовывоз" defaultChecked /><Radio name="delivery-demo" label="Доставка" /></fieldset>
      <Checkbox label="Добавить приборы" /><Checkbox label="Вариант недоступен" disabled />
    </div>
    <form className={s.stack} noValidate onSubmit={e => { e.preventDefault(); setAttempted(true); if (!name.trim()) e.currentTarget.querySelector("input")?.focus(); }}>
      <h3>Поля формы</h3><Input label="Имя" autoComplete="off" required value={name} onChange={e => setName(e.target.value)} error={attempted && !name.trim() ? "Введите имя для примера." : undefined} hint="Для проверки достаточно одного символа." />
      <Select label="Упаковка"><option>Обычная</option><option>Раздельная</option></Select>
      <Textarea label="Комментарий" /><Button type="submit" variant="secondary">Проверить форму</Button>
      <Toast message={attempted && name.trim() ? "Форма заполнена" : ""} />
    </form></div>
  </section>;
}

export function Preview({ photo }: { photo: string }) {
  const [snow, setSnow] = useSnowPreference();
  const [winter, setWinter] = useWinterMode();
  const [quantity, setQuantity] = useState(product.step);
  const [onion, setOnion] = useState(false);
  const [overlay, setOverlay] = useState<"modal" | "sheet" | null>(null);
  const [draft, setDraft] = useState(false);
  const [notice, setNotice] = useState("");
  const toggle = () => setWinter(v => !v);
  const open = (type: "modal" | "sheet") => { setDraft(onion); setOverlay(type); };
  const Panel = overlay === "sheet" ? BottomSheet : Modal;
  return <div className={tokens.scope + " " + s.page}>
    <header className={s.mast}><div className={s.wrap}>
      <a className={s.brand} href="#product"><EditionLogo winter={winter} /><span>Шашлык Лайк</span></a>
      <span className={s.edition}>Дизайн-система</span>
      <div className={s.theme}><span>{winter ? "Зимний режим" : "Обычный режим"}</span><IconButton label="Зимний режим" aria-pressed={winter} onClick={toggle}><Snowflake size={21} /></IconButton></div>
    </div></header>
    <main className={s.wrap}>
      <div className={s.title}><h1>Дизайн-система<span>.</span></h1><nav aria-label="Разделы примеров"><a href="#foundation">Основы <ArrowDown /></a><a href="#controls">Компоненты <ArrowDown /></a></nav></div>
      <aside className={s.promoBand}><strong>{winter ? "Принимаем заказы на Новый год" : "Скидка 10% по промокоду САЙТ"}</strong>
        {winter && <Switch label="Снег" checked={snow} onChange={e => setSnow(e.target.checked)} />}</aside>
      <article id="product" className={s.feature}>
        <figure><img src={photo} width="1080" height="720" alt="Кусочки свиной шеи с румяной корочкой на лаваше с луком" /><WinterSnow winter={winter} /></figure>
        <div className={s.product}><div className={s.meta}>Шашлыки <span>/</span> Весовой товар</div>
          <h2>{product.name}</h2><p>{product.description}</p><ProductBadge>{product.badge}</ProductBadge>
          <div className={s.commerce}><div><small>Цена</small><PriceDisplay product={product} className={c.price} /></div>
            <div><small>Вес порции</small><QuantityStepper className={c.quantity} step={product.step} value={quantity} displayValue={formatQuantity(product, quantity)} onChange={setQuantity} /></div>
          </div>
          <div className={s.buy}><Button onClick={() => open("sheet")}>Выбрать порцию <ArrowRight size={18} /></Button><output aria-label="Итоговая стоимость">{money(lineItemTotal(product, quantity))}</output></div>
          <Button variant="text" onClick={() => open("modal")}>{onion ? "С луком" : "Без лука"} · изменить</Button><Toast message={notice} />
        </div>
      </article>
      <Foundations /><ControlSamples /><CheckoutSample />
    </main>
    {overlay && <Panel title={overlay === "sheet" ? "Ваша порция" : "Добавить лук?"} onClose={() => setOverlay(null)}>
      <p>{product.name} · {formatQuantity(product, quantity)} · {money(lineItemTotal(product, quantity))}</p>
      <fieldset className={s.options}><legend>Лук к шашлыку</legend>
        <ProductOption label="Без лука" name="onion" checked={!draft} onChange={() => setDraft(false)} />
        <ProductOption label="С луком" name="onion" checked={draft} onChange={() => setDraft(true)} />
      </fieldset><Button onClick={() => { setOnion(draft); setOverlay(null); setNotice("Порция выбрана"); }}><Check size={18} />Готово</Button>
    </Panel>}
  </div>;
}
