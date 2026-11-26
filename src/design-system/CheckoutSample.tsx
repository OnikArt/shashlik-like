import { useState } from "react";
import { Bike, Phone, Store } from "lucide-react";
import { Button, Checkbox, Input, ProductOption, PromoCodeInput, SegmentedControl, Switch, Toast } from "./Controls";
import { Dropdown } from "./Dropdown";
import { formatRussianPhone } from "../components/formatRussianPhone";
import s from "./preview.module.css";

export function CheckoutSample() {
  const [help, setHelp] = useState(false);
  const [method, setMethod] = useState("Самовывоз");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<boolean | null>(null);
  const [submitted, setSubmitted] = useState(false);
  return <section id="checkout-demo" className={s.section}><h2>Оформление заказа</h2>
    <div className={s.foundation}>
      <form className={s.stack} onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
        <fieldset className={s.options}><legend>Получение</legend>
          <ProductOption name="receive" label="Самовывоз" icon={<Store size={19}/>} description="Из выбранной точки" checked={method === "Самовывоз"} onChange={() => setMethod("Самовывоз")} />
          <ProductOption name="receive" label="Доставка" icon={<Bike size={19}/>} description="При заказе менее 2 000 ₽" price="500 ₽" checked={method === "Доставка"} onChange={() => setMethod("Доставка")} />
        </fieldset>
        {method === "Доставка" && <Input label="Адрес" name="street-address" autoComplete="street-address" required />}
        <Input label="Телефон" name="tel" autoComplete="tel" type="tel" inputMode="tel" placeholder="+7 (___) ___-__-__" value={phone}
          leading={<Phone size={18}/>} onChange={e => { setPhone(formatRussianPhone(e.target.value)); setSubmitted(false); }} required
          valid={phone.length === 18} error={submitted && phone.length !== 18 ? "Введите номер полностью." : undefined} />
        <PromoCodeInput value={code} onChange={v => { setCode(v); setApplied(null); }} onApply={() => setApplied(code.trim().toUpperCase() === "САЙТ")}
          valid={applied === true} error={applied === false ? "Для примера используйте САЙТ." : undefined} />
        {applied && <Toast message="Промокод САЙТ · скидка 10%" />}
        <Switch label="Добавить приборы" />
        <Checkbox label="Согласен на обработку данных в примере" required />
        <Button type="submit">Проверить данные</Button>
        <Toast message={submitted && phone.length === 18 ? "Данные проверены. Это демонстрация." : ""} />
      </form>
      <div className={s.stack} id="choice-states"><h3>Состояния выбора</h3>
        <Checkbox label="Без выбора" /><Checkbox label="Выбрано" defaultChecked /><Checkbox label="Выбрана часть позиций" indeterminate />
        <Checkbox label="Выбор недоступен" disabled /><Checkbox label="Требуется подтверждение" aria-invalid="true" />
        <Switch label="Недоступная настройка" disabled /><SegmentedExample />
        <Dropdown label="Условия доставки" open={help} onOpen={setHelp}><p>Доставка — 500 ₽.<br/>От 2 000 ₽ — бесплатно.</p></Dropdown>
        <Input label="Пункт получения" value="Воронеж" readOnly /><Input label="Дополнительный адрес" disabled />
      </div>
    </div>
  </section>;
}
function SegmentedExample() {
  const [payment, setPayment] = useState("Картой");
  return <SegmentedControl label="Оплата" options={["Картой","Наличными"]} value={payment} onChange={setPayment} />;
}
