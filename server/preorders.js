export class PreorderError extends Error {
  constructor(message, code = 'preorder_unavailable', httpStatus = 409) {
    super(message); this.code = code; this.httpStatus = httpStatus;
  }
}

const fail = (message) => { throw new PreorderError(message, 'invalid_preorder_settings', 400); };
const capacity = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const count = Number(value);
  if (!Number.isSafeInteger(count) || count < 0 || count > 100000) fail('Лимит должен быть целым числом от 0 до 100000');
  return count;
};

export function moscowInstant(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fail('Укажите корректные дату и время');
  const stamp = Date.parse(`${date}T${time}:00+03:00`);
  if (!Number.isFinite(stamp) || new Date(stamp + 10800000).toISOString().slice(0,16) !== `${date}T${time}`) fail('Такой календарной даты не существует');
  return stamp;
}

function cutoff(value) {
  if (!value) return '';
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) fail('Срок приёма задаётся по московскому времени');
  moscowInstant(value.slice(0,10), value.slice(11));
  return value;
}

export function sanitizePreorderSettings(value = {}, previous = {}, orders = [], points = null) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.slots) || value.slots.length > 300) fail('Допустимо не более 300 интервалов');
  const ids = new Set();
  const slots = value.slots.map(slot => {
    if (!slot || typeof slot !== 'object' || !/^[A-Za-z0-9_-]{1,80}$/.test(slot.id) || ids.has(slot.id)) fail('У каждого интервала должен быть уникальный идентификатор');
    ids.add(slot.id);
    const date = String(slot.date || ''), startTime = String(slot.startTime || ''), endTime = String(slot.endTime || '');
    if (moscowInstant(date, endTime) <= moscowInstant(date, startTime)) fail('Конец интервала должен быть позже начала');
    const old = previous.slots?.find(s => s.id === slot.id);
    if (old && orders.some(o => o.orderType === 'new_year' && o.preorderSlotId === slot.id && o.status !== 'cancelled') && (old.date !== date || old.startTime !== startTime || old.endTime !== endTime)) fail('Интервал с заказами нельзя переносить. Отключите его и создайте новый');
    const pickupPointIds=Array.isArray(slot.pickupPointIds)?[...new Set(slot.pickupPointIds.map(String))]:null;
    if(pickupPointIds?.some(id=>!id||id.length>100||(points&&!points.some(p=>p.id===id))))fail('Выбрана неизвестная точка самовывоза');
    const result = { id: slot.id, date, startTime, endTime, cutoffAt: cutoff(slot.cutoffAt), capacity: capacity(slot.capacity), isActive: slot.isActive === true, delivery: slot.delivery === true, pickup: slot.pickup === true, ...(pickupPointIds?{pickupPointIds}:{}) };
    if(old && orders.some(o=>o.orderType==='new_year'&&o.preorderSlotId===slot.id&&o.status!=='cancelled') && (old.delivery!==result.delivery||old.pickup!==result.pickup||JSON.stringify([...(old.pickupPointIds||[])].sort())!==JSON.stringify([...(result.pickupPointIds||[])].sort()))) fail('Для окна с заказами нельзя менять способ получения и точки. Отключите окно и создайте новое');
    if (!result.delivery && !result.pickup) fail('Выберите хотя бы один способ получения для каждого интервала');
    return result;
  }).sort((a,b) => (a.date+a.startTime).localeCompare(b.date+b.startTime));
  for(const old of previous.slots||[])if(!ids.has(old.id)&&orders.some(o=>o.orderType==='new_year'&&o.preorderSlotId===old.id&&o.status!=='cancelled'))fail('Окно с заказами нельзя удалить. Отключите приём для этого окна');
  const closedDates=Array.isArray(value.closedDates)?[...new Set(value.closedDates.map(String))]:[];if(closedDates.length>366)fail('Слишком много исключений');for(const day of closedDates)moscowInstant(day,'00:00');
  const pointClosures=Array.isArray(value.pointClosures)?value.pointClosures.map(c=>({date:String(c.date),pickupPointId:String(c.pickupPointId)})):[];if(pointClosures.length>1000)fail('Слишком много исключений точек');for(const c of pointClosures){moscowInstant(c.date,'00:00');if(points&&!points.some(p=>p.id===c.pickupPointId))fail('Неизвестная точка в исключениях');}
  return { enabled: value.enabled === true, paused:value.paused===true, closedDates,pointClosures,cutoffAt: cutoff(value.cutoffAt), totalCapacity: capacity(value.totalCapacity), revision: Number(previous.revision || 0) + 1, slots };
}

const reservedOrders = store => (store.orders || []).filter(o => o.orderType === 'new_year' && o.status !== 'cancelled');
const beforeCutoff = (value, now) => !value || now < moscowInstant(value.slice(0,10), value.slice(11));

export function preorderAvailability(store, now = Date.now(), administrative = false, selection={}) {
  const config = store.newYearPreorders || {};
  const orders = reservedOrders(store);
  const totalRemaining = config.totalCapacity == null ? null : Math.max(0, config.totalCapacity - orders.length);
  const enabled = config.enabled === true;
  const accepting = enabled && !config.paused && beforeCutoff(config.cutoffAt, now) && totalRemaining !== 0;
  const pointId=String(selection.pickupPointId||''),fulfillment=selection.fulfillment;
  let reason=!config.slots?.length?'unconfigured':!enabled?'disabled':config.paused?'paused':!beforeCutoff(config.cutoffAt,now)?'cutoff':totalRemaining===0?'full':'';
  if(fulfillment==='pickup'&&pointId&&!(store.pickupPoints||[]).some(p=>p.id===pointId&&p.isActive))reason='point_unavailable';
  const slots = (config.slots || []).map(slot => {
    const booked = orders.filter(o => o.preorderSlotId === slot.id).length;
    const remaining = slot.capacity == null ? totalRemaining : Math.max(0, Math.min(slot.capacity - booked, totalRemaining ?? Infinity));
    const matchesType=!fulfillment||slot[fulfillment];
    const pointMatches=fulfillment!=='pickup'||!Array.isArray(slot.pickupPointIds)||(pointId?slot.pickupPointIds.includes(pointId):slot.pickupPointIds.length>0);
    const closed=(config.closedDates||[]).includes(slot.date)||(fulfillment==='pickup'&&pointId&&(config.pointClosures||[]).some(c=>c.date===slot.date&&c.pickupPointId===pointId));
    const why=reason||(!slot.isActive?'inactive':!matchesType||!pointMatches?'point_mismatch':closed?'day_closed':!beforeCutoff(slot.cutoffAt,now)?'cutoff':moscowInstant(slot.date,slot.startTime)<=now?'past':remaining===0?'full':'');
    const available=accepting&&!why;
    return { ...slot, ...(administrative ? { booked } : {}), remaining, available,reason:why };
  }).filter(slot => administrative || ((!fulfillment||slot[fulfillment])&&(fulfillment!=='pickup'||!pointId||!Array.isArray(slot.pickupPointIds)||slot.pickupPointIds.includes(pointId))));
  if(!reason&&!slots.some(s=>s.available))reason=!slots.length?'no_matching_slots':slots.every(s=>s.reason==='past')?'past':slots.every(s=>s.reason==='full')?'full':slots.every(s=>s.reason==='day_closed')?'day_closed':'unavailable';
  return { enabled, paused:Boolean(config.paused),reason,accepting: accepting && slots.some(slot => slot.available), timezone: 'Europe/Moscow', totalRemaining, ...(administrative ? { booked: orders.length } : {}), slots };
}

// Invoke only inside mutateStore's PostgreSQL row lock / file mutation queue.
// Orders are the reservation ledger; cancellation frees capacity in the same commit.
export function reservePreorder(store, payload, now = Date.now()) {
  if (payload.orderType === undefined || payload.orderType === 'regular') {
    if (payload.preorderSlotId || payload.scheduledDate || payload.scheduledTime) throw new PreorderError('Выберите режим предзаказа', 'invalid_order_type', 400);
    return { orderType: 'regular' };
  }
  if (payload.orderType !== 'new_year') throw new PreorderError('Неизвестный режим заказа', 'invalid_order_type', 400);
  const availability = preorderAvailability(store, now,false,{fulfillment:payload.deliveryType,pickupPointId:payload.pickupPointId});
  const slot = availability.slots.find(s => s.id === payload.preorderSlotId && s.available);
  if (!slot) throw new PreorderError('Это время уже недоступно. Выберите другой интервал');
  if (!['delivery','pickup'].includes(payload.deliveryType) || !slot[payload.deliveryType]) throw new PreorderError('Для этого интервала недоступен выбранный способ получения');
  return { orderType: 'new_year', preorderSlotId: slot.id, scheduledDate: slot.date, scheduledTime: slot.startTime, scheduledEndTime: slot.endTime, scheduledAt: new Date(moscowInstant(slot.date,slot.startTime)).toISOString(), scheduledTimezone: 'Europe/Moscow' };
}
