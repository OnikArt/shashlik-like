import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Snowflake } from 'lucide-react';
import { apiFetch } from '../api';
import tokens from '../design-system/tokens.module.css';
import s from './preorders.module.css';

export type PreorderSlot = { id:string; date:string; startTime:string; endTime:string; cutoffAt?:string; capacity:number|null; isActive:boolean; delivery:boolean; pickup:boolean; remaining?:number|null; available?:boolean; booked?:number;pickupPointIds?:string[];reason?:string };
export type PreorderSettings = { paused?:boolean;closedDates?:string[];pointClosures?:Array<{date:string;pickupPointId:string}>;enabled:boolean; revision?:number; cutoffAt:string; totalCapacity:number|null; slots:PreorderSlot[] };
export type Availability = { paused?:boolean;reason?:string;enabled:boolean; accepting:boolean; timezone:string; totalRemaining:number|null; slots:PreorderSlot[]; booked?:number };
type Mode = 'regular' | 'new_year';
type Track = (name:string, data?:Record<string,string|number>)=>void;
const empty:Availability = {enabled:false,accepting:false,timezone:'Europe/Moscow',totalRemaining:null,slots:[]};
const saved = <T,>(key:string, fallback:T):T => { try { return JSON.parse(sessionStorage.getItem(key)||'null') ?? fallback; } catch { return fallback; } };
export const dateLabel = (date:string) => new Date(date+'T12:00:00+03:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'Europe/Moscow'});

export function useOrderMode(track:Track) {
  const [mode,setMode] = useState<Mode>(()=>saved<Mode>('order-mode','regular') === 'new_year' ? 'new_year':'regular');
  const [selected,setSelected] = useState<PreorderSlot|null>(()=>saved('preorder-slot',null));
  const [fulfillment,setFulfillment] = useState<'delivery'|'pickup'>(()=>saved('preorder-fulfillment','pickup'));
  const [pickupPointId,setPickupPointId] = useState<string>(()=>saved('preorder-point',''));
  const [availability,setAvailability] = useState(empty);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const mounted = useRef(true);
  const requestId=useRef(0);
  async function refresh() {
    const id=++requestId.current;
    try { const response=await apiFetch('/api/preorders?'+new URLSearchParams({fulfillment,...(fulfillment==='pickup'&&pickupPointId?{pickupPointId}:{})})); if(!response.ok) throw new Error();
      const next = await response.json() as Availability;
      if(mounted.current&&id===requestId.current){setAvailability(next);setError('');}
    } catch { if(mounted.current) setError('Не удалось проверить доступное время. Повторите попытку.'); }
    finally { if(mounted.current&&id===requestId.current)setLoading(false); }
  }
  useEffect(()=>{ mounted.current=true; void refresh(); const timer=window.setInterval(()=>void refresh(),30000);
    const visible=()=>{if(document.visibilityState==='visible')void refresh();}; document.addEventListener('visibilitychange',visible);
    return ()=>{mounted.current=false;clearInterval(timer);document.removeEventListener('visibilitychange',visible);}; },[fulfillment,pickupPointId]);
  useEffect(()=>{sessionStorage.setItem('order-mode',JSON.stringify(mode));},[mode]);
  useEffect(()=>{sessionStorage.setItem('preorder-slot',JSON.stringify(selected));},[selected]);
  useEffect(()=>{sessionStorage.setItem('preorder-fulfillment',JSON.stringify(fulfillment));},[fulfillment]);
  useEffect(()=>{sessionStorage.setItem('preorder-point',JSON.stringify(pickupPointId));},[pickupPointId]);
  function start(){setMode('new_year');track('preorder_start',{orderType:'new_year'});}
  function select(slot:PreorderSlot|null){setSelected(slot);if(slot)track('preorder_slot_selected',{orderType:'new_year'});}
  return {mode,setMode,start,selected,select,fulfillment,setFulfillment,pickupPointId,setPickupPointId,availability,loading,error,refresh,track};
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

export {SlotPicker,NewYearContent} from './Booking';

export {AdminPreorders} from './AdminPreorderSettings';
