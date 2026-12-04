import {useContext,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {CalendarDays,Check,ChevronLeft,ChevronRight,Clock3,MapPin,Snowflake} from 'lucide-react';
import {OrderModeContext,dateLabel} from './Preorders';
import tokens from '../design-system/tokens.module.css';
import s from './booking.module.css';
export type BookingPoint={id:string;name:string;address?:string;isActive:boolean};
const reasons:Record<string,string>={unconfigured:'Расписание праздника скоро появится',disabled:'Приём предзаказов ещё не открыт',paused:'Приём предзаказов временно приостановлен',cutoff:'Приём на это время завершён',full:'Все места уже заняты',point_unavailable:'Эта точка пока не принимает предзаказы',no_matching_slots:'Для выбранной точки нет открытых окон',past:'На эти даты приём завершён',day_closed:'В этот день приём закрыт',unavailable:'Сейчас нет открытых окон'};
export function SlotPicker({fulfillment,points=[],showPoint=true}:{fulfillment:'delivery'|'pickup';points?:BookingPoint[];showPoint?:boolean}){
 const state=useContext(OrderModeContext),[selectedDate,setSelectedDate]=useState(state.selected?.date||'');
 const slots=state.availability.slots.filter(v=>v[fulfillment]&&(fulfillment!=='pickup'||!state.pickupPointId||!v.pickupPointIds||v.pickupPointIds.includes(state.pickupPointId)));
 const first=slots.find(v=>v.available)?.date||slots[0]?.date||new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'});
 const [month,setMonth]=useState(first.slice(0,7));
 useEffect(()=>{if(slots.length&&!selectedDate)setMonth(first.slice(0,7));},[first]);
 useEffect(()=>{if(state.selected){setSelectedDate(state.selected.date);setMonth(state.selected.date.slice(0,7));}},[state.selected?.id]);
 const [year,number]=month.split('-').map(Number),days=new Date(Date.UTC(year,number,0)).getUTCDate(),weekday=(new Date(Date.UTC(year,number-1,1)).getUTCDay()+6)%7;
 const label=new Date(month+'-15T12:00:00+03:00').toLocaleDateString('ru-RU',{month:'long',year:'numeric',timeZone:'Europe/Moscow'});
 const months=[...new Set(slots.map(v=>v.date.slice(0,7)))].sort();
 function shift(direction:number){const stamp=new Date(Date.UTC(year,number-1+direction,1));setMonth(stamp.toISOString().slice(0,7));}
 const chosen=slots.find(v=>v.id===state.selected?.id&&v.available),available=slots.some(v=>v.available);
 const changePoint=(id:string)=>{state.setPickupPointId(id);state.select(null);setSelectedDate('');};
 return <section className={s.picker} aria-label="Дата и время получения" data-booking-picker="">
  {fulfillment==='pickup'&&showPoint&&<label className={s.pointLabel}><span><MapPin size={17}/>Где заберёте заказ?</span><select value={state.pickupPointId} onChange={e=>changePoint(e.target.value)} required><option value="">Выберите точку самовывоза</option>{points.filter(p=>p.isActive).map(p=><option value={p.id} key={p.id}>{p.name}{p.address?' · '+p.address:''}</option>)}</select></label>}
  <div className={s.pickerHeading}><h3>Выберите день</h3><span>Время по Москве</span></div>
  {state.loading?<div role="status" className={s.availability}>Проверяем расписание…</div>:state.error?<div role="alert" className={s.availability}><strong>Не удалось получить расписание</strong><p>Проверьте соединение и попробуйте ещё раз.</p><button type="button" onClick={()=>void state.refresh()}>Повторить</button></div>:<>
  {!available&&<div role="status" className={s.availability}><CalendarDays size={22}/><div><strong>{reasons[state.availability.reason||'unavailable']||reasons.unavailable}</strong><p>{state.availability.reason==='full'?'Попробуйте другую дату или точку.':'Вы можете выбрать другую точку или оформить обычный заказ.'}</p></div></div>}
  <div className={s.calendar} data-glass="subtle"><div className={s.month}><button type="button" aria-label="Предыдущий месяц" onClick={()=>shift(-1)} disabled={month<=(months[0]||month)}><ChevronLeft size={18}/></button><strong>{label}</strong><button type="button" aria-label="Следующий месяц" onClick={()=>shift(1)} disabled={month>=(months.at(-1)||month)}><ChevronRight size={18}/></button></div>
   <div className={s.weekdays}>{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(v=><span key={v}>{v}</span>)}</div>
   <div className={s.days}>{Array.from({length:weekday},(_,i)=><span key={'gap'+i}/>)}{Array.from({length:days},(_,i)=>{const day=month+'-'+String(i+1).padStart(2,'0'),possible=slots.some(v=>v.date===day&&v.available);return <button key={day} type="button" disabled={!possible} aria-pressed={selectedDate===day} aria-label={dateLabel(day)} onClick={()=>{setSelectedDate(day);state.select(null);}}>{i+1}{possible&&<i/>}</button>;})}</div>
  </div>
  {selectedDate&&<div className={s.timeSlots}><div className={s.pickerHeading}><h3>Удобное время</h3><span>{dateLabel(selectedDate)}</span></div><div className={s.times}>{slots.filter(v=>v.date===selectedDate).map(v=><button type="button" key={v.id} disabled={!v.available||(fulfillment==='pickup'&&showPoint&&!state.pickupPointId)} aria-pressed={chosen?.id===v.id} onClick={()=>state.select(v)}><span>{v.startTime}–{v.endTime}</span>{chosen?.id===v.id?<Check size={16}/>:!v.available?<small>{v.reason==='full'?'Мест нет':'Закрыто'}</small>:<Clock3 size={15}/>}</button>)}</div></div>}
  {chosen&&<div className={s.selection} role="status"><Check size={20}/><span><strong>{dateLabel(chosen.date)} · {chosen.startTime}–{chosen.endTime}</strong><small>Сохраним время при переходе к блюдам</small></span></div>}
  {state.selected&&!chosen&&!state.loading&&<p role="alert" className={s.stale}>Выбранное окно стало недоступно. Выберите другое время.</p>}
  </>}
 </section>;
}
export function NewYearContent({points=[]}:{points?:BookingPoint[]}){
 const state=useContext(OrderModeContext);
 const selected=state.availability.slots.find(v=>v.id===state.selected?.id&&v.available&&v[state.fulfillment]);
 const ready=!!selected&&(state.fulfillment!=='pickup'||!!state.pickupPointId);
 return <main className={tokens.scope+' '+s.page}>
  <header className={s.campaign}><div className={s.campaignCopy}><p><Snowflake size={18}/>Собираем праздник вместе</p><h1>Планы —<br/>на Новый год.<br/><em>Шашлык — на нас.</em></h1><p>Выберите время, соберите любимые блюда и встречайте праздник за своим столом.</p><a href="#holiday-booking" className={s.glassLink} data-glass="interactive">Выбрать время</a></div><picture><source type="image/avif" srcSet="/assets/grill-pork-480.avif 480w, /assets/grill-pork-900.avif 900w, /assets/grill-pork-1440.avif 1440w" sizes="(max-width:700px) 100vw, 65vw"/><img src="/assets/grill-pork-1440.jpg" width="1440" height="960" alt="Шашлык к праздничному столу"/></picture><div className={s.campaignCaption}>Готовим на настоящих углях</div></header>
  <section className={s.booking} id="holiday-booking"><div className={s.bookingCopy}><span className={s.sectionLabel}>Ваше время для праздника</span><h2>Сначала планы.<br/>Потом — меню.</h2><p>Заберите заказ в удобной точке или выберите доставку. Итоговую стоимость покажем перед оформлением.</p><div className={s.steps}><span><CalendarDays size={22}/>Дата и время</span><span><MapPin size={22}/>Удобная точка</span><span><Check size={22}/>Любимые блюда</span></div><Link to="/menu" onClick={()=>state.setMode('regular')}>Перейти к обычному заказу</Link></div>
   <div className={s.bookingPanel}><div className={s.fulfillment} data-glass="interactive" role="group" aria-label="Способ получения">{(['pickup','delivery'] as const).map(v=><button key={v} type="button" aria-pressed={state.fulfillment===v} onClick={()=>{state.setFulfillment(v);state.select(null);}}>{v==='pickup'?'Самовывоз':'Доставка'}</button>)}</div><SlotPicker fulfillment={state.fulfillment} points={points}/>
    {ready?<Link className={s.primary} to="/menu" onClick={state.start}>Выбрать блюда</Link>:<button className={s.primary} type="button" disabled>Выберите точку, дату и время</button>}
   </div>
  </section>
 </main>;
}
