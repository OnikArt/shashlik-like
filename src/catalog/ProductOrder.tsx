import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Heart, X } from "lucide-react";
import type { Bootstrap, CartItem, MenuProps, Product } from "../App";
import { Button, Checkbox, IconButton, Radio, Select } from "../design-system/Controls";
import { QuantityStepper } from "../design-system/Commerce";
import { formatQuantity, isWeightedProduct, lineItemTotal, money, pricePer100g, unitPriceLabel } from "../design-system/pricing";
import controls from "../design-system/controls.module.css";
import tokens from "../design-system/tokens.module.css";
import { activeGroups, availableAddons, defaultModifierSelections, modifierSelectionTotal, productDisplayImage, supportsOnionChoice } from "./productOptions";
import s from "./catalog.module.css";
import { ProductPhoto } from "./ProductPhoto";

type OrderProps = { product: Product; data: Bootstrap; onAdd: MenuProps["onAdd"] };
const supplement = (price: number) => price ? "+" + money(price) : "Бесплатно";

function Rate({ product }: { product: Product }) {
  const weighted = isWeightedProduct(product);
  return <div className={s.rate}><strong>{money(weighted ? pricePer100g(product) : product.price)}</strong>
    <span>{weighted ? "/ 100 г" : product.unit}</span></div>;
}

export function ProductConfiguration({ product, data, onAdd, onDone, initial }: OrderProps & { onDone?: () => void; initial?: CartItem }) {
  const [quantity, setQuantity] = useState(initial?.quantity ?? (product.step || 1));
  const [option, setOption] = useState(initial?.option ?? "");
  const [addons, setAddons] = useState<string[]>([...new Set(initial?.addons ?? [])]);
  const [modifiers, setModifiers] = useState(() => defaultModifierSelections(product, data).map(selection => initial ? { ...selection, optionIds: initial.modifiers?.find(group => group.groupId === selection.groupId)?.optionIds ?? [] } : selection));
  const [onion, setOnion] = useState(initial?.onionChoice === "with");
  const prefix = useId();
  const groups = activeGroups(product, data);
  const extras = availableAddons(product, data);
  const hasOnion = supportsOnionChoice(product);
  const extraPrice = extras.reduce((sum, a) => sum + (addons.includes(a.id) ? a.price : 0), 0);
  const total = lineItemTotal(product, quantity, extraPrice + modifierSelectionTotal(modifiers, data));
  const minimum = (g: typeof groups[number]) => Math.max(g.required ? 1 : 0, g.minSelections || 0);
  const missing = groups.find(g => (modifiers.find(m => m.groupId === g.id)?.optionIds.length || 0) < minimum(g));
  const needsOption = !!product.options?.length && !option;
  const canAdd = product.isAvailable && !missing && !needsOption;
  const add = () => {
    if (!canAdd) return;
    onAdd(product, quantity, option, addons, modifiers, hasOnion ? (onion ? "with" : "without") : "");
    onDone?.();
  };
  return <div className={s.config} data-order-config="">
    <div className={s.configFields}>
      <div className={s.portion}><div><h3>{isWeightedProduct(product) ? "Вес порции" : "Количество"}</h3><span>{unitPriceLabel(product)}{!isWeightedProduct(product) && product.unit && " · " + product.unit}</span></div>
        <QuantityStepper className={controls.quantity} value={quantity} step={product.step || 1}
          displayValue={formatQuantity(product, quantity)} onChange={setQuantity} disabled={!product.isAvailable}/></div>
      {!!product.options?.length && <Select label="Вариант · обязательно" value={option} onChange={e => setOption(e.target.value)}>
        <option value="" disabled>Выберите вариант</option>{product.options.map(o => <option key={o}>{o}</option>)}</Select>}
      {groups.map(group => {
        const selected = modifiers.find(m => m.groupId === group.id)?.optionIds || [];
        const single = group.selection === "single";
        const max = single ? 1 : Math.max(minimum(group), group.maxSelections || group.options.length);
        return <fieldset key={group.id}><legend>{group.name}</legend><small>{minimum(group) ? `Обязательно · минимум ${minimum(group)}` : "По желанию"}</small>
          {group.options.filter(o => o.isActive).map(o => {
            const Choice = single ? Radio : Checkbox;
            return <div className={s.choiceRow} key={o.id}><Choice name={prefix+group.id} aria-describedby={prefix+group.id+o.id} label={o.name} checked={selected.includes(o.id)}
              disabled={!selected.includes(o.id) && !single && selected.length >= max}
              onChange={e => {
                const checked = e.target.checked;
                setModifiers(prev => prev.map(m => m.groupId !== group.id ? m : { ...m, optionIds: single ? [o.id] : checked ? [...new Set([...m.optionIds,o.id])] : m.optionIds.filter(id => id !== o.id) }));
              }}/><small id={prefix+group.id+o.id}>{supplement(o.price)}</small></div>;
          })}
          {single && !minimum(group) && selected.length > 0 && <Button variant="text" onClick={() => setModifiers(prev => prev.map(m => m.groupId === group.id ? {...m, optionIds:[]} : m))}>Снять выбор</Button>}
        </fieldset>;
      })}
      {(hasOnion || extras.length > 0) && <fieldset><legend>Дополнения</legend><small>По желанию</small>
        {hasOnion && <div className={s.choiceRow}><Checkbox aria-describedby={prefix+"onion"} label="С луком" checked={onion} onChange={e => setOnion(e.target.checked)}/><small id={prefix+"onion"}>Бесплатно</small></div>}
        {extras.map(a => <div className={s.choiceRow} key={a.id}><Checkbox aria-describedby={prefix+a.id} label={a.name} checked={addons.includes(a.id)}
          onChange={e => { const checked = e.target.checked; setAddons(prev => checked ? [...new Set([...prev,a.id])] : prev.filter(id => id !== a.id)); }}/><small id={prefix+a.id}>{supplement(a.price)}</small></div>)}
      </fieldset>}
    </div>
    <div className={s.buyBar}>
      {(needsOption || missing) && product.isAvailable && <small>Выберите {needsOption ? "вариант блюда" : missing?.name}.</small>}
      <div aria-live="polite" aria-atomic="true"><span>Итого</span><strong data-total="">{money(total)}</strong></div>
      <Button disabled={!canAdd} onClick={add}>{product.isAvailable ? (initial ? "Сохранить" : "В корзину") : "Недоступно"}</Button>
    </div>
  </div>;
}

export function ProductDialog({product, data, onAdd, close, initial}: OrderProps & { close: () => void; initial?: CartItem }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  useEffect(() => {
    const el = dialog.current!;
    const previous = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({preventScroll:true});
    };
  }, []);
  return createPortal(<dialog ref={dialog} aria-labelledby={title} className={tokens.scope + " " + s.dialog}
    onCancel={close} onClick={e => { if (e.target === dialog.current) {
      const rect = dialog.current.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close();
    }}}>
    <div className={s.dialogClose}><IconButton label="Закрыть настройку" onClick={close}><X size={20}/></IconButton></div>
    <ProductPhoto sizes="(max-width: 540px) 100vw, 480px" className={s.dialogPhoto} src={productDisplayImage(product)} width="800" height="600" alt=""/>
    <div className={s.dialogBody}><header><h2 id={title}>{product.name}</h2>{product.description && <p>{product.description}</p>}</header>
      <ProductConfiguration product={product} data={data} onAdd={onAdd} onDone={close} initial={initial}/></div>
  </dialog>,document.body);
}

export function ProductCard({product,data,onAdd,favorite,onFavorite,onConfigure,priority}: OrderProps & {
  favorite: boolean; onFavorite: (id: string) => void; onConfigure: (id: string) => void; priority?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const weighted = isWeightedProduct(product);
  const configure = weighted || supportsOnionChoice(product) || !!product.options?.length || !!activeGroups(product,data).length || !!availableAddons(product,data).length;
  const label = !product.isAvailable ? "Недоступно" : weighted ? "Выбрать порцию" : configure ? "Выбрать" : "Добавить";
  const href = "/product/"+product.slug;
  return <article className={tokens.scope+" "+s.card} data-product={product.id} data-available={product.isAvailable}>
    <div className={s.media}><Link to={href} aria-label={`Открыть ${product.name}`}><ProductPhoto sizes="(max-width: 369px) 96vw, (max-width: 700px) 46vw, (max-width: 1199px) 30vw, 310px" src={productDisplayImage(product)} alt="" width="640" height="480" decoding="async" loading={priority ? "eager" : "lazy"}/></Link>
      <button className={s.favorite} type="button" aria-pressed={favorite} aria-label={`${favorite ? "Убрать из избранного" : "В избранное"} · ${product.name}`}
        onClick={() => onFavorite(product.id)}><Heart size={18} fill={favorite ? "currentColor" : "none"}/></button></div>
    <div className={s.cardCopy}><h3><Link to={href}>{product.name}</Link></h3>
      {product.description && <p>{product.description}</p>}
      <div className={s.cardBuy}><Rate product={product}/><Button disabled={!product.isAvailable} aria-haspopup={configure ? "dialog" : undefined}
        aria-label={`${label} · ${product.name}`} onClick={() => {
          if (configure) { onConfigure(product.id); setOpen(true); } else onAdd(product,product.step || 1);
        }}>{label}</Button></div></div>
    {open && <ProductDialog product={product} data={data} onAdd={onAdd} close={() => setOpen(false)}/>}
  </article>;
}
