import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,CalendarDays,LogOut,Package,ShieldCheck} from 'lucide-react';
import {apiFetch} from '../api';
import s from './account.module.css';
export type CustomerOrder={orderNumber:string;trackingToken:string;status:string;statusLabel:string;orderType?:string;viewedAt?:string;scheduledDate?:string;scheduledTime?:string;scheduledEndTime?:string;createdAt:string;total:number;fulfillmentType:string;items:Array<{name:string;quantityLabel?:string;quantity:number}>;reorderItems?:Array<{productId:string;quantity:number;option:string;addons:string[];modifiers:Array<{groupId:string;optionIds:string[]}>;onionChoice:'with'|'without'|''}>};
type Session={authenticated:boolean;verificationAvailable?:boolean;recognized?:{name:string;phoneMasked:string}|null;profile?:{name:string;phoneMasked:string;orders:CustomerOrder[]}};
async function request(path:string,body?:object){const r=await apiFetch('/api/customer/'+path,{credentials:'include',...(body?{method:'POST',headers:{'content-type':'application/json','x-customer-action':'1'},body:JSON.stringify(body)}:{})});const data=await r.json();if(!r.ok)throw Error(data.error||'Не удалось выполнить запрос');return data;}
const money=(n:number)=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n);
const date=(v:string)=>new Date(v.length===10?v+'T12:00:00+03:00':v).toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'Europe/Moscow'});
export function Account({onRepeat}:{onRepeat:(order:CustomerOrder)=>void}){
 const [session,setSession]=useState<Session|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[name,setName]=useState(''),[phone,setPhone]=useState(''),[code,setCode]=useState(''),[lastFour,setLastFour]=useState(''),[challenge,setChallenge]=useState(''),[other,setOther]=useState(false),[tab,setTab]=useState('active'),[guest,setGuest]=useState<CustomerOrder[]>([]);
 const alive=useRef(true);
 async function refresh(){try{const next=await request('session');if(alive.current){setSession(next);setError('');}}catch(e){if(alive.current)setError((e as Error).message);}}
 useEffect(()=>{alive.current=true;void refresh();const timer=setInterval(()=>{if(document.visibilityState==='visible')void refresh();},15000);return()=>{alive.current=false;clearInterval(timer);};},[]);
 useEffect(()=>{if(!session||session.authenticated)return;let active=true;let recent:Array<{trackingToken:string}>=[];try{recent=JSON.parse(localStorage.getItem('recentOrders')||'[]');if(!Array.isArray(recent))recent=[];}catch{}
  void Promise.all(recent.slice(0,5).filter(o=>/^[A-Za-z0-9_-]{40,}$/.test(o.trackingToken)).map(async o=>{try{const r=await apiFetch('/api/orders/track/'+o.trackingToken);const json=await r.json();return r.ok?{...json.order,trackingToken:o.trackingToken}:null;}catch{return null;}})).then(orders=>{if(active)setGuest(orders.filter(Boolean) as CustomerOrder[]);});return()=>{active=false;};},[session]);
 async function action(type:'start'|'verify'|'quick'|'logout') {if(busy)return;setBusy(true);setError('');try{
  if(type==='start'){const next=await request('challenge',{name,phone});setChallenge(next.challengeId);setCode('');}
  if(type==='verify')setSession(await request('verify',{challengeId:challenge,code}));
  if(type==='quick')setSession(await request('quick-login',{lastFour}));
  if(type==='logout'){await request('logout',{});localStorage.removeItem('recentOrders');localStorage.removeItem('last-order');localStorage.removeItem('activeOrderTrackingToken');window.dispatchEvent(new CustomEvent('active-order-changed'));setGuest([]);setOther(false);await refresh();}
 }catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 if(!session)return <section className={s.loading} role="status">{error||'Открываем профиль…'}{error&&<button onClick={()=>void refresh()}>Повторить</button>}</section>;
 const orders=session.profile?.orders||guest;
 const active=orders.filter(o=>!['completed','cancelled'].includes(o.status)),upcoming=active.filter(o=>o.orderType==='new_year');
 const displayed=tab==='history'?orders.filter(o=>['completed','cancelled'].includes(o.status)):tab==='upcoming'?upcoming:active;
 const cards=<div className={s.orders}>{displayed.map(order=><article key={order.trackingToken} className={s.order}>
  <div className={s.orderTop}><span>Заказ № {order.orderNumber}</span><b data-status={order.status}>{order.status==='new'?(order.viewedAt?'Заказ просмотрен':'Ожидает рассмотрения'):order.status==='accepted'&&order.orderType==='new_year'?'Запланирован':order.statusLabel}</b></div>
  <h3>{order.orderType==='new_year'&&order.scheduledDate?<><CalendarDays size={23}/>{date(order.scheduledDate)} · {order.scheduledTime}–{order.scheduledEndTime}</>:date(order.createdAt)}</h3>
  <p>{order.fulfillmentType==='pickup'?'Самовывоз':'Доставка'} · {money(order.total)}</p><p>{order.items.map(i=>`${i.name} · ${i.quantityLabel||i.quantity}`).join(', ')}</p>
  <div className={s.orderActions}><Link to={'/order/'+order.trackingToken}>Детали и статус <ArrowRight size={17}/></Link>{order.status==='completed'&&order.reorderItems&&<button onClick={()=>onRepeat(order)}>Повторить заказ</button>}</div>
 </article>)}</div>;
 return <div className={s.account}>
  {session.authenticated?<header className={s.welcome}><div><p>Ваш личный кабинет</p><h2>Здравствуйте, {session.profile?.name}!</h2><p>{session.profile?.phoneMasked}</p></div><button onClick={()=>void action('logout')} disabled={busy}><LogOut size={18}/>Выйти</button></header>:<section className={s.login}>
   <div className={s.loginCopy}><ShieldCheck size={28}/><h2>{session.recognized&&!other?`Здравствуйте, ${session.recognized.name}!`:'Все заказы — в одном месте'}</h2><p>Активные заказы, предстоящие предзаказы и история покупок. Подтвердите номер, чтобы открыть профиль на любом устройстве.</p><span>Заказ можно оформить без регистрации.</span></div>
   <form onSubmit={e=>{e.preventDefault();void action(session.recognized&&!other?'quick':challenge?'verify':'start');}} className={s.form}>
   {session.recognized&&!other?<><label>Последние 4 цифры номера<span>{session.recognized.phoneMasked}</span><input aria-label="Последние 4 цифры номера" required inputMode="numeric" autoComplete="off" pattern="[0-9]{4}" maxLength={4} value={lastFour} onChange={e=>setLastFour(e.target.value.replace(/\D/g,''))}/></label><button disabled={busy||lastFour.length!==4}>Открыть профиль <ArrowRight size={17}/></button><button type="button" className={s.textButton} onClick={()=>{setOther(true);setError('');}}>Это не я / другой номер</button></>:challenge?<><label>Код из SMS<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label><button disabled={busy||code.length!==6}>Подтвердить номер</button><button type="button" className={s.textButton} onClick={()=>setChallenge('')}>Изменить номер</button></>:<><label>Ваше имя<input required minLength={2} autoComplete="given-name" value={name} onChange={e=>setName(e.target.value)}/></label><label>Номер телефона<input required type="tel" inputMode="tel" autoComplete="tel" placeholder="+7 (900) 000-00-00" value={phone} onChange={e=>setPhone(e.target.value)}/></label><button disabled={busy||!session.verificationAvailable}>Получить код <ArrowRight size={17}/></button>{!session.verificationAvailable&&<p className={s.notice}>Вход по SMS пока недоступен. Ниже доступны заказы, защищённые ссылки на которые сохранены на этом устройстве. Для нового устройства сохраните ссылку из подтверждения заказа.</p>}</>}
   {error&&<p className={s.error} role="alert">{error}</p>}</form>
  </section>}
  <nav className={s.tabs} aria-label="Разделы заказов">{[['active','Активные',active.length],['upcoming','Предстоящие',upcoming.length],['history','История',orders.length-active.length]].map(([key,label,count])=><button key={key} aria-pressed={tab===key} onClick={()=>setTab(String(key))}>{label}<span>{count}</span></button>)}</nav>
  {!session.authenticated&&orders.length>0&&<p className={s.notice}>Показаны только заказы по сохранённым на этом устройстве защищённым ссылкам.</p>}
  {displayed.length?cards:<section className={s.empty}><Package size={32}/><h2>{tab==='history'?'Здесь будет история покупок':'Пока нет заказов'}</h2><p>Выберите любимые блюда. После оформления здесь появится актуальный статус.</p><Link to="/menu">Перейти в меню <ArrowRight size={17}/></Link></section>}
  <div className={s.accountLinks}><Link to="/favorites">Избранные блюда <ArrowRight size={18}/></Link><Link to="/new-year">Заказ к Новому году <ArrowRight size={18}/></Link><Link to="/contacts">Помощь с заказом <ArrowRight size={18}/></Link></div>
 </div>;
}
