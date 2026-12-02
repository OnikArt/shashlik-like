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

export function sanitizePreorderSettings(value = {}, previous = {}, orders = []) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.slots) || value.slots.length > 300) fail('Допустимо не более 300 интервалов');
  const ids = new Set();
  const slots = value.slots.map(slot => {
    if (!slot || typeof slot !== 'object' || !/^[A-Za-z0-9_-]{1,80}$/.test(slot.id) || ids.has(slot.id)) fail('У каждого интервала должен быть уникальный идентификатор');
    ids.add(slot.id);
    const date = String(slot.date || ''), startTime = String(slot.startTime || ''), endTime = String(slot.endTime || '');
    if (moscowInstant(date, endTime) <= moscowInstant(date, startTime)) fail('Конец интервала должен быть позже начала');
    const old = previous.slots?.find(s => s.id === slot.id);
    if (old && orders.some(o => o.orderType === 'new_year' && o.preorderSlotId === slot.id && o.status !== 'cancelled') && (old.date !== date || old.startTime !== startTime || old.endTime !== endTime)) fail('Интервал с заказами нельзя переносить. Отключите его и создайте новый');
    const result = { id: slot.id, date, startTime, endTime, cutoffAt: cutoff(slot.cutoffAt), capacity: capacity(slot.capacity), isActive: slot.isActive === true, delivery: slot.delivery === true, pickup: slot.pickup === true };
    if (!result.delivery && !result.pickup) fail('Выберите хотя бы один способ получения для каждого интервала');
    return result;
  }).sort((a,b) => (a.date+a.startTime).localeCompare(b.date+b.startTime));
  return { enabled: value.enabled === true, cutoffAt: cutoff(value.cutoffAt), totalCapacity: capacity(value.totalCapacity), revision: Number(previous.revision || 0) + 1, slots };
}

const reservedOrders = store => (store.orders || []).filter(o => o.orderType === 'new_year' && o.status !== 'cancelled');
const beforeCutoff = (value, now) => !value || now < moscowInstant(value.slice(0,10), value.slice(11));

export function preorderAvailability(store, now = Date.now(), administrative = false) {
  const config = store.newYearPreorders || {};
  const orders = reservedOrders(store);
  const totalRemaining = config.totalCapacity == null ? null : Math.max(0, config.totalCapacity - orders.length);
  const enabled = config.enabled === true;
  const accepting = enabled && beforeCutoff(config.cutoffAt, now) && totalRemaining !== 0;
  const slots = (config.slots || []).map(slot => {
    const booked = orders.filter(o => o.preorderSlotId === slot.id).length;
    const remaining = slot.capacity == null ? totalRemaining : Math.max(0, Math.min(slot.capacity - booked, totalRemaining ?? Infinity));
    const available = accepting && slot.isActive && beforeCutoff(slot.cutoffAt, now) && moscowInstant(slot.date, slot.startTime) > now && remaining !== 0;
    return { ...slot, ...(administrative ? { booked } : {}), remaining, available };
  }).filter(slot => administrative || slot.available);
  return { enabled, accepting: accepting && slots.some(slot => slot.available), timezone: 'Europe/Moscow', totalRemaining, ...(administrative ? { booked: orders.length } : {}), slots };
}

// Invoke only inside mutateStore's PostgreSQL row lock / file mutation queue.
// Orders are the reservation ledger; cancellation frees capacity in the same commit.
export function reservePreorder(store, payload, now = Date.now()) {
  if (payload.orderType === undefined || payload.orderType === 'regular') {
    if (payload.preorderSlotId || payload.scheduledDate || payload.scheduledTime) throw new PreorderError('Выберите режим предзаказа', 'invalid_order_type', 400);
    return { orderType: 'regular' };
  }
  if (payload.orderType !== 'new_year') throw new PreorderError('Неизвестный режим заказа', 'invalid_order_type', 400);
  const availability = preorderAvailability(store, now);
  const slot = availability.slots.find(s => s.id === payload.preorderSlotId && s.available);
  if (!slot) throw new PreorderError('Это время уже недоступно. Выберите другой интервал');
  if (!['delivery','pickup'].includes(payload.deliveryType) || !slot[payload.deliveryType]) throw new PreorderError('Для этого интервала недоступен выбранный способ получения');
  return { orderType: 'new_year', preorderSlotId: slot.id, scheduledDate: slot.date, scheduledTime: slot.startTime, scheduledEndTime: slot.endTime, scheduledAt: new Date(moscowInstant(slot.date,slot.startTime)).toISOString(), scheduledTimezone: 'Europe/Moscow' };
}
