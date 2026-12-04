import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {CalendarDays,Copy,Download,Flame,Heart,KeyRound,LogOut,MapPin,Package,Phone,Settings2,ShieldCheck} from 'lucide-react';
import {apiFetch} from '../api';
import {Modal} from '../design-system/Controls';
import tokens from '../design-system/tokens.module.css';
import s from './profile.module.css';
export type CustomerOrder={orderNumber:string;trackingToken:string;status:string;statusLabel:string;orderType?:string;viewedAt?:string;scheduledDate?:string;scheduledTime?:string;scheduledEndTime?:string;createdAt:string;total:number;fulfillmentType:string;items:Array<{name:string;quantityLabel?:string;quantity:number}>;reorderItems?:Array<{productId:string;quantity:number;option:string;addons:string[];modifiers:Array<{groupId:string;optionIds:string[]}>;onionChoice:'with'|'without'|''}>};
type Profile={name:string;phone:string;phoneMasked:string;recoverySaved:boolean;orders:CustomerOrder[]};
type Session={authenticated:boolean;recognized?:{name:string;phoneMasked:string}|null;profile?:Profile};
async function request(path:string,body?:object){const r=await apiFetch('/api/customer/'+path,{credentials:'include',...(body?{method:'POST',headers:{'content-type':'application/json','x-customer-action':'1'},body:JSON.stringify(body)}:{})});const data=await r.json();if(!r.ok)throw Error(data.error||'Не удалось выполнить запрос');return data;}
const money=(n:number)=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n);
const date=(v:string)=>new Date(v.length===10?v+'T12:00:00+03:00':v).toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'Europe/Moscow'});
function status(o:CustomerOrder){return o.status==='new'?(o.viewedAt?'Заказ просмотрен':'Ожидает просмотра'):o.status==='accepted'&&o.orderType==='new_year'?'Запланирован':o.statusLabel;}
function recent(){try{const data=JSON.parse(localStorage.getItem('recentOrders')||'[]');return Array.isArray(data)?data.filter(v=>/^[A-Za-z0-9_-]{40,}$/.test(v.trackingToken)).slice(0,5):[];}catch{return[];}}

export function Account({onRepeat}:{onRepeat:(order:CustomerOrder)=>void}){
 const [session,setSession]=useState<Session|null>(null),[screen,setScreen]=useState<'login'|'register'|'recover'>('register'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[name,setName]=useState(''),[phone,setPhone]=useState(''),[code,setCode]=useState(''),[newCode,setNewCode]=useState(''),[notice,setNotice]=useState(''),[settings,setSettings]=useState(false),[tab,setTab]=useState('active'),[guest,setGuest]=useState<CustomerOrder[]>([]);
 const alive=useRef(true);
 async function refresh(){try{const next=await request('session');if(alive.current)setSession(next);}catch(e){if(alive.current)setError((e as Error).message);}}
 useEffect(()=>{alive.current=true;void refresh();const timer=setInterval(()=>{if(document.visibilityState==='visible')void refresh();},15000);return()=>{alive.current=false;clearInterval(timer);};},[]);
 useEffect(()=>{if(!session||session.authenticated)return;let active=true;void Promise.all(recent().map(async item=>{try{const r=await apiFetch('/api/orders/track/'+item.trackingToken);const j=await r.json();return r.ok?{...j.order,trackingToken:item.trackingToken}:null;}catch{return null;}})).then(orders=>{if(active)setGuest(orders.filter(Boolean) as CustomerOrder[]);});return()=>{active=false;};},[session]);
 async function action(type:'register'|'login'|'recover'|'logout'|'recovery-key'){
  if(busy)return;setBusy(true);setError('');setNotice('');
  try{
   if(type==='logout'){await request(type,{});for(const key of ['recentOrders','last-order','activeOrderTrackingToken'])localStorage.removeItem(key);window.dispatchEvent(new CustomEvent('active-order-changed'));setGuest([]);setNewCode('');setSettings(false);setSession(await request('session'));return;}
   if(type==='recovery-key'){const r=await request(type,{});setNewCode(r.recoveryCode);setSettings(false);await refresh();return;}
   const next=await request(type,{name,phone,...(type==='recover'?{code}:{})});setSession(next);setCode('');setPhone(next.profile?.phone||phone);
   if(next.recoveryCode)setNewCode(next.recoveryCode);
   for(const item of recent())try{await request('claim-order',{trackingToken:item.trackingToken});}catch{}
   await refresh();
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 const saveKey=()=>{const text=`Шашлык Лайк\nТелефон: ${session?.profile?.phone||phone}\nКод восстановления: ${newCode}\n\nХраните этот код отдельно от устройства. После восстановления будет выдан новый код.`;const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='shashlik-like-recovery.txt';a.click();URL.revokeObjectURL(url);setNotice('Файл с кодом подготовлен к сохранению');};
 const recoveryDialog=newCode&&<Modal title="Ваш код восстановления" onClose={()=>{setNewCode('');setNotice('');}}><div className={s.keyDialog}><KeyRound size={32}/><p>Сохраните код отдельно от этого устройства. Он открывает доступ к вашим заказам в новом браузере. Никому его не передавайте.</p><code>{newCode}</code><div className={s.keyActions}><button onClick={async()=>{try{await navigator.clipboard.writeText(newCode);setNotice('Код скопирован');}catch{setNotice('Выделите и скопируйте код вручную');}}}><Copy size={17}/>Скопировать</button><button onClick={saveKey}><Download size={17}/>Сохранить файл</button></div><p role="status">{notice}</p><small>Показываем новый код только здесь. Новый выпуск кода заменяет предыдущий.</small></div></Modal>;
 if(!session)return <main className={tokens.scope+' '+s.page}><div className={s.loading} role="status">{error||'Открываем ваш профиль…'}{error&&<button onClick={()=>void refresh()}>Повторить</button>}</div></main>;
 if(!session.authenticated)return <main className={tokens.scope+' '+s.page}>
  <div className={s.gateHero}><img src="/assets/grill-pork-900.avif" srcSet="/assets/grill-pork-480.avif 480w, /assets/grill-pork-900.avif 900w" sizes="(max-width:700px) 90vw, 55vw" width="900" height="600" alt=""/><div><p>Любимые блюда. Ваши планы.</p><h1>Всегда<br/><em>под рукой.</em></h1></div></div>
  <section className={s.gate} aria-label="Доступ к профилю"><div className={s.gateBrand}><Flame size={25}/><span>Шашлык Лайк</span><ShieldCheck size={19}/></div>
   <nav className={s.loginTabs} data-glass="interactive" aria-label="Доступ к профилю">{(['login','register'] as const).map(v=><button type="button" key={v} aria-pressed={screen===v} onClick={()=>{setScreen(v);setError('');}}>{v==='login'?'Вход':'Создать профиль'}</button>)}</nav>
   <h2>{screen==='register'?'Создайте свой профиль':screen==='recover'?'Вернуться к своим заказам':'Вход в профиль'}</h2><p>{screen==='register'?'Заказы и предзаказы в одном месте. Без лишних шагов.':screen==='recover'?'Используйте код, который сохранили при создании профиля.':'Введите номер на вашем доверенном устройстве.'}</p>
   <form onSubmit={e=>{e.preventDefault();void action(screen);}} className={s.form}>
    {screen==='register'&&<label>Ваше имя<input required minLength={2} maxLength={80} autoComplete="given-name" placeholder="Как к вам обращаться" value={name} onChange={e=>setName(e.target.value)}/></label>}
    <label>Номер телефона<input required type="tel" inputMode="tel" autoComplete="tel" placeholder="+7 (900) 000-00-00" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
    {screen==='recover'&&<label>Код восстановления<input required type="password" autoComplete="off" spellCheck={false} placeholder="SL-…" value={code} onChange={e=>setCode(e.target.value)}/></label>}
    <button className={s.primary} disabled={busy}>{busy?'Продолжаем…':screen==='register'?'Продолжить':screen==='recover'?'Восстановить доступ':'Войти'}</button>
    {error&&<p className={s.error} role="alert">{error}</p>}
   </form>
   <button className={s.textButton} type="button" onClick={()=>{setScreen(screen==='recover'?'login':'recover');setError('');}}>{screen==='recover'?'Назад ко входу':'Другое устройство? Восстановить доступ'}</button>
   <div className={s.securityNote}><KeyRound size={19}/><p>Сохраните личный код, чтобы открыть свои заказы с другого устройства.</p></div>
  </section>
  <div className={s.gateBottom}><Link to="/menu">Сначала выбрать блюда</Link><span>Оформить заказ можно и без регистрации.</span></div>
  {!!guest.length&&<section className={s.savedOrders}><h2>Заказы с этого устройства</h2>{guest.map(o=><Link key={o.trackingToken} to={'/order/'+o.trackingToken}><span>№ {o.orderNumber}<small>{status(o)}</small></span><strong>{money(o.total)}</strong></Link>)}</section>}
  {recoveryDialog}
 </main>;
 const profile=session.profile!,orders=profile.orders,active=orders.filter(o=>!['completed','cancelled'].includes(o.status)),upcoming=active.filter(o=>o.orderType==='new_year').sort((a,b)=>(a.scheduledDate||'').localeCompare(b.scheduledDate||'')),history=orders.filter(o=>['completed','cancelled'].includes(o.status));
 const displayed=tab==='history'?history:tab==='upcoming'?upcoming:active,feature=tab!=='history'?displayed[0]:null;
 return <main className={tokens.scope+' '+s.page}><div className={s.dashboard}>
  <header className={s.personalHeader}><div><p>Ваши заказы и планы</p><h1>Привет, {profile.name}.</h1><span>{profile.phoneMasked}</span></div><button aria-label="Настройки профиля" className={s.settingsButton} data-glass="interactive" onClick={()=>setSettings(true)}><Settings2 size={22}/></button></header>
  {!profile.recoverySaved&&<aside className={s.recoveryPrompt}><KeyRound size={22}/><div><strong>Ваши заказы останутся с вами</strong><p>Сохраните код для входа с другого устройства.</p></div><button onClick={()=>void action('recovery-key')} disabled={busy}>Получить код восстановления</button></aside>}
  <nav className={s.tabs} data-glass="interactive" aria-label="Разделы заказов">{[['active','Активные',active.length],['upcoming','Предстоящие',upcoming.length],['history','История',history.length]].map(([key,label,count])=><button key={key} aria-pressed={tab===key} onClick={()=>setTab(String(key))}>{label}<span>{count}</span></button>)}</nav>
  {feature&&<section className={s.feature} data-status={feature.status}><div className={s.featureTop}><span><span className={s.statusMark}/>{status(feature)}</span><small>Заказ № {feature.orderNumber}</small></div><div className={s.featureBody}><div><p>{feature.orderType==='new_year'?'Ваш праздничный стол':'Всё идёт по плану'}</p><h2>{feature.scheduledDate?date(feature.scheduledDate):feature.status==='ready'?'Можно забирать!':feature.status==='new'?'Заказ у нас.':feature.status==='accepted'?'Всё подтверждено.':feature.status==='delivering'?'Уже в пути.':'На мангале.'}</h2>{feature.scheduledTime&&<strong className={s.time}>{feature.scheduledTime}–{feature.scheduledEndTime}<small>МСК</small></strong>}<p><MapPin size={17}/>{feature.fulfillmentType==='pickup'?'Самовывоз':'Доставка'}</p></div><div className={s.featureReceipt}>{feature.items.map((i,n)=><p key={n}><span>{i.name}<small>{i.quantityLabel||i.quantity}</small></span></p>)}<strong>{money(feature.total)}</strong></div></div><Link to={'/order/'+feature.trackingToken} className={s.featureAction}>Отследить заказ</Link></section>}
  {displayed.length>0?<section className={s.orderList} aria-label="Заказы">{displayed.filter(o=>o!==feature).map(o=><article key={o.trackingToken} className={s.receiptRow}><div className={s.dateBadge}>{o.orderType==='new_year'?<CalendarDays size={23}/>:<Package size={23}/>}</div><div><Link to={'/order/'+o.trackingToken}>Заказ № {o.orderNumber}</Link><p>{o.scheduledDate?date(o.scheduledDate):date(o.createdAt)} · {o.items.map(i=>i.name).join(', ')}</p><small data-status={o.status}>{status(o)}</small></div><div className={s.rowActions}><strong>{money(o.total)}</strong>{o.status==='completed'&&o.reorderItems?<button onClick={()=>onRepeat(o)}>Повторить</button>:<Link to={'/order/'+o.trackingToken}>Детали заказа</Link>}</div></article>)}</section>:<section className={s.empty}><div className={s.emptyPhoto}><img src="/assets/grill-pork-480.avif" width="480" height="320" alt="Шашлык на углях"/><span><Flame size={30}/></span></div><div><p>{tab==='history'?'Первые впечатления впереди':'На сегодня есть вкусный план'}</p><h2>{tab==='history'?'Здесь будет ваша история.':'Добавим огня?'}</h2><p>Выберите блюда, а статус заказа и время получения мы сохраним здесь.</p><Link className={s.primary} to="/menu">Выбрать блюда</Link></div></section>}
  {error&&<p role="alert" className={s.error}>{error}</p>}
  <section className={s.accountLinks}><Link to="/favorites"><Heart size={23}/><span>То, что любите<small>Избранные блюда</small></span></Link><Link to="/new-year"><CalendarDays size={23}/><span>Праздник близко<small>Новогодний предзаказ</small></span></Link><Link to="/contacts"><Phone size={23}/><span>Мы рядом<small>Связаться с нами</small></span></Link></section>
 </div>
 {settings&&<Modal title="Ваш профиль" onClose={()=>setSettings(false)}><div className={s.profileSettings}><p><strong>{profile.name}</strong><br/>{profile.phoneMasked}</p><p>Заказы защищены этим устройством. Для другого браузера сохраните личный код.</p><button onClick={()=>void action('recovery-key')} disabled={busy}><KeyRound size={18}/>Новый код восстановления</button><button onClick={()=>void action('logout')} disabled={busy}><LogOut size={18}/>Выйти из профиля</button></div></Modal>}
 {recoveryDialog}
 </main>;
}
