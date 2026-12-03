import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Snowflake } from 'lucide-react';
import { apiFetch } from '../api';
import tokens from '../design-system/tokens.module.css';
import s from './preorders.module.css';

export type PreorderSlot = { id:string; date:string; startTime:string; endTime:string; cutoffAt?:string; capacity:number|null; isActive:boolean; delivery:boolean; pickup:boolean; remaining?:number|null; available?:boolean; booked?:number };
export type PreorderSettings = { enabled:boolean; revision?:number; cutoffAt:string; totalCapacity:number|null; slots:PreorderSlot[] };
export type Availability = { enabled:boolean; accepting:boolean; timezone:string; totalRemaining:number|null; slots:PreorderSlot[]; booked?:number };
type Mode = 'regular' | 'new_year';
type Track = (name:string, data?:Record<string,string|number>)=>void;
const empty:Availability = {enabled:false,accepting:false,timezone:'Europe/Moscow',totalRemaining:null,slots:[]};
const saved = <T,>(key:string, fallback:T):T => { try { return JSON.parse(sessionStorage.getItem(key)||'null') ?? fallback; } catch { return fallback; } };
export const dateLabel = (date:string) => new Date(date+'T12:00:00+03:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'Europe/Moscow'});

export function useOrderMode(track:Track) {
  const [mode,setMode] = useState<Mode>(()=>saved<Mode>('order-mode','regular') === 'new_year' ? 'new_year':'regular');
  const [selected,setSelected] = useState<PreorderSlot|null>(()=>saved('preorder-slot',null));
  const [fulfillment,setFulfillment] = useState<'delivery'|'pickup'>(()=>saved('preorder-fulfillment','pickup'));
  const [availability,setAvailability] = useState(empty);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const mounted = useRef(true);
  async function refresh() {
    try { const response=await apiFetch('/api/preorders'); if(!response.ok) throw new Error();
      const next = await response.json() as Availability;
      if(mounted.current){setAvailability(next);setError('');}
    } catch { if(mounted.current) setError('Не удалось проверить доступное время. Повторите попытку.'); }
    finally { if(mounted.current)setLoading(false); }
  }
  useEffect(()=>{ mounted.current=true; void refresh(); const timer=window.setInterval(()=>void refresh(),30000);
    const visible=()=>{if(document.visibilityState==='visible')void refresh();}; document.addEventListener('visibilitychange',visible);
    return ()=>{mounted.current=false;clearInterval(timer);document.removeEventListener('visibilitychange',visible);}; },[]);
  useEffect(()=>{sessionStorage.setItem('order-mode',JSON.stringify(mode));},[mode]);
  useEffect(()=>{sessionStorage.setItem('preorder-slot',JSON.stringify(selected));},[selected]);
  useEffect(()=>{sessionStorage.setItem('preorder-fulfillment',JSON.stringify(fulfillment));},[fulfillment]);
  function start(){setMode('new_year');track('preorder_start',{orderType:'new_year'});}
  function select(slot:PreorderSlot|null){setSelected(slot);if(slot)track('preorder_slot_selected',{orderType:'new_year'});}
  return {mode,setMode,start,selected,select,fulfillment,setFulfillment,availability,loading,error,refresh,track};
}
type OrderModeState=ReturnType<typeof useOrderMode>;
export const OrderModeContext=createContext<OrderModeState>(null!);

export function OrderModeBar() {
  const state=useContext(OrderModeContext);
  if(state.mode!=='new_year') return null;
  return <aside className={tokens.scope+' '+s.modeBar} aria-label="Режим заказа"><CalendarDays size={19}/>
    <span><strong>Новогодний предзаказ</strong>{state.selected && <small>{dateLabel(state.selected.date)} · {state.selected.startTime}–{state.selected.endTime} МСК</small>}</span>
    <Link to="/new-year">Изменить время</Link><button type="button" onClick={()=>state.setMode('regular')}>Обычный заказ</button>
  </aside>;
}

export function PreorderPromo({compact=false}:{compact?:boolean}) {
  const state=useContext(OrderModeContext);

  return <section className={tokens.scope+' '+s.promo} data-surface="inverse" data-compact={compact} aria-labelledby={compact?'preorder-catalog-title':'preorder-home-title'}>
    {!compact&&<picture className={s.promoPhoto}><source type="image/avif" srcSet="/assets/grill-promo-640.avif 640w, /assets/grill-promo-1280.avif 1280w" sizes="(max-width:700px) 100vw, 50vw"/><img src="/assets/grill-promo-1280.webp" width="1280" height="720" alt="" loading="lazy" decoding="async"/></picture>}
    <div><p><Snowflake size={16}/>К праздничному столу</p><h2 id={compact?'preorder-catalog-title':'preorder-home-title'}>{state.availability.enabled ? "Принимаем новогодние заказы!" : "К новогоднему столу"}</h2>
    {!compact&&<p>Выберите блюда сейчас и удобное время получения. Доступные интервалы проверим при оформлении.</p>}</div>
    <Link to="/new-year">Оформить предзаказ <ArrowRight size={18}/></Link>
  </section>;
}

export function SlotPicker({fulfillment}:{fulfillment:'delivery'|'pickup'}) {
  const state=useContext(OrderModeContext);
  const slots=state.availability.slots.filter(slot=>slot[fulfillment]);
  const dates=[...new Set(slots.map(slot=>slot.date))];
  const [date,setDate]=useState(state.selected?.date||'');
  useEffect(()=>{if(state.selected)setDate(state.selected.date);},[state.selected?.date]);
  const current=slots.find(slot=>slot.id===state.selected?.id);
  return <fieldset className={s.picker}><legend>Дата и время получения</legend><p>Все часы указаны по Москве.</p>
    {state.loading?<p role="status">Проверяем доступное время…</p>:state.error?<div role="alert"><p>{state.error}</p><button type="button" onClick={()=>void state.refresh()}>Повторить</button></div>:!slots.length?<p role="status">Сейчас нет доступных интервалов для {fulfillment==='pickup'?'самовывоза':'доставки'}. Попробуйте позже или выберите обычный заказ.</p>:<div className={s.pickerFields}>
      <label>Дата<select required value={date} onChange={e=>{setDate(e.target.value);state.select(null);}}><option value="">Выберите дату</option>{dates.map(day=><option key={day} value={day}>{dateLabel(day)}</option>)}</select></label>
      <label>Время<select required value={current?.id||''} onChange={e=>state.select(slots.find(slot=>slot.id===e.target.value)||null)} disabled={!date}><option value="">Выберите интервал</option>{slots.filter(slot=>slot.date===date).map(slot=><option key={slot.id} value={slot.id}>{slot.startTime}–{slot.endTime}</option>)}</select></label>
    </div>}
    {state.selected&&!current&&!state.loading&&<p role="alert">Выбранное ранее время больше недоступно. Укажите другой интервал.</p>}
  </fieldset>;
}

export function NewYearContent() {
  const state=useContext(OrderModeContext);
  const seen=useRef(false);
  useEffect(()=>{if(!seen.current){seen.current=true;state.track('preorder_page_view');}},[]);
  const selected=state.availability.slots.find(slot=>slot.id===state.selected?.id&&slot[state.fulfillment]);
  return <div className={s.page}>
    <section className={s.intro}><div><p className={s.eyebrow}>С мангала · к празднику</p><h2>Праздничный стол.<br/>Без лишних хлопот.</h2><p>Выберите время, соберите заказ из обычного меню и укажите способ получения. Итоговую стоимость покажем до отправки.</p>
      <ol><li>Удобная дата и время</li><li>Любимые блюда и дополнения</li><li>Оплата при получении</li></ol></div>
      <img src="/assets/grill-pork-900.jpg" width="900" height="600" alt="Шашлык на лаваше с луком и зеленью" decoding="async"/>
    </section>
    <section className={s.booking} aria-label="Настройка предзаказа"><div><h2>Начнём со времени</h2><p>Выберите время сейчас или при оформлении. Состав корзины сохранится при смене режима.</p></div><div>
      <div className={s.fulfillment} role="group" aria-label="Способ получения">{(['pickup','delivery'] as const).map(type=><button type="button" key={type} aria-pressed={state.fulfillment===type} onClick={()=>state.setFulfillment(type)}>{type==='pickup'?'Самовывоз':'Доставка'}</button>)}</div>
      <SlotPicker fulfillment={state.fulfillment}/>
      {<Link className={s.primary} to="/menu" onClick={state.start}>Выбрать блюда <ArrowRight size={18}/></Link>}
      {!state.loading&&!state.availability.enabled&&<p>Приём новогодних предзаказов пока закрыт. Обычные заказы доступны в меню.</p>}
      <Link to="/menu" className={s.regular} onClick={()=>state.setMode('regular')}>Перейти к обычному заказу</Link>
    </div></section>
  </div>;
}

export function AdminPreorders({settings,availability,save}:{settings?:PreorderSettings;availability?:Availability;save:(url:string,init?:RequestInit)=>Promise<void>}) {
  const [draft,setDraft]=useState<PreorderSettings>(settings||{enabled:false,revision:0,cutoffAt:'',totalCapacity:null,slots:[]});
  const [busy,setBusy]=useState(false);
  useEffect(()=>{setDraft(settings||{enabled:false,revision:0,cutoffAt:'',totalCapacity:null,slots:[]});},[settings]);
  const change=(id:string,patch:Partial<PreorderSlot>)=>setDraft(current=>({...current,slots:current.slots.map(slot=>slot.id===id?{...slot,...patch}:slot)}));
  return <form className={tokens.scope+' '+s.admin} onSubmit={async e=>{e.preventDefault();if(busy)return;setBusy(true);try{await save('/api/admin/preorders',{method:'PUT',body:JSON.stringify(draft)});}finally{setBusy(false);}}}>
    <header><p className={s.eyebrow}>Новогодние заказы</p><h2>Расписание предзаказов</h2><p>Дата, время и срок приёма — по Москве. Пустой лимит означает отсутствие ограничения. Нулевой лимит закрывает приём.</p></header>
    <label className={s.check}><input type="checkbox" checked={draft.enabled} onChange={e=>setDraft({...draft,enabled:e.target.checked})}/>Принимать предзаказы</label>
    <div className={s.pickerFields}><label>Общий лимит заказов<input type="number" min="0" max="100000" value={draft.totalCapacity??''} onChange={e=>setDraft({...draft,totalCapacity:e.target.value===''?null:Number(e.target.value)})}/></label>
      <label>Принимать до (МСК)<input type="datetime-local" value={draft.cutoffAt} onChange={e=>setDraft({...draft,cutoffAt:e.target.value})}/></label></div>
    <p>Забронировано заказов: <strong>{availability?.booked??0}</strong></p>
    {draft.slots.map((slot,index)=><fieldset className={s.adminSlot} key={slot.id}><legend>Интервал {index+1} · заказов {availability?.slots.find(s=>s.id===slot.id)?.booked??0}</legend>
      <div className={s.slotFields}><label>Дата<input required type="date" value={slot.date} onChange={e=>change(slot.id,{date:e.target.value})}/></label><label>С<input required type="time" value={slot.startTime} onChange={e=>change(slot.id,{startTime:e.target.value})}/></label><label>До<input required type="time" value={slot.endTime} onChange={e=>change(slot.id,{endTime:e.target.value})}/></label><label>Лимит<input type="number" min="0" max="100000" value={slot.capacity??''} onChange={e=>change(slot.id,{capacity:e.target.value===''?null:Number(e.target.value)})}/></label><label>Принимать до (МСК)<input type="datetime-local" value={slot.cutoffAt||''} onChange={e=>change(slot.id,{cutoffAt:e.target.value})}/></label></div>
      <div className={s.checks}>{(['isActive','pickup','delivery'] as const).map((field,index)=><label className={s.check} key={field}><input type="checkbox" checked={slot[field]} onChange={e=>change(slot.id,{[field]:e.target.checked})}/>{['Включён','Самовывоз','Доставка'][index]}</label>)}<button type="button" onClick={()=>setDraft({...draft,slots:draft.slots.filter(s=>s.id!==slot.id)})}>Убрать интервал</button></div>
    </fieldset>)}
    <div className={s.adminActions}><button type="button" onClick={()=>setDraft({...draft,slots:[...draft.slots,{id:crypto.randomUUID(),date:'',startTime:'',endTime:'',capacity:null,isActive:false,pickup:true,delivery:true}]})}>Добавить интервал</button><button type="submit" className={s.primary} disabled={busy}>{busy?'Сохраняем…':'Сохранить расписание'}</button></div>
  </form>;
}
