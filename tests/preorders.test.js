import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizePreorderSettings, preorderAvailability, reservePreorder, moscowInstant } from '../server/preorders.js';

const now = Date.parse('2030-12-01T10:00:00Z');
const slot = { id:'s1', date:'2030-12-31', startTime:'12:00', endTime:'13:00', capacity:1, isActive:true, delivery:true, pickup:true };
const settings = (overrides = {}) => sanitizePreorderSettings({ enabled:true, slots:[slot], ...overrides });
const store = (overrides = {}) => ({ newYearPreorders:settings(), orders:[], ...overrides });
const request = { orderType:'new_year', preorderSlotId:'s1', deliveryType:'pickup' };

test('preorders default to closed without fabricated slots; ordinary orders remain ordinary', () => {
  assert.equal(preorderAvailability({orders:[]},now).accepting,false);
  assert.deepEqual(preorderAvailability({orders:[]},now).slots,[]);
  assert.deepEqual(reservePreorder({}, {}, now),{orderType:'regular'});
  assert.throws(()=>reservePreorder({}, {preorderSlotId:'s1'},now));
});
test('Moscow conversion is independent of host timezone and validates calendar dates', () => {
  assert.equal(new Date(moscowInstant('2030-12-31','12:00')).toISOString(),'2030-12-31T09:00:00.000Z');
  assert.throws(()=>moscowInstant('2030-02-31','12:00'));
  assert.throws(()=>moscowInstant('2030-12-31','24:00'));
});
test('capacity includes all non-cancelled reservations and cancellation releases exactly one place', () => {
  const state=store();
  const reservation=reservePreorder(state,request,now);
  state.orders.push({...reservation,status:'new'});
  assert.throws(()=>reservePreorder(state,request,now));
  state.orders[0].status='completed';
  assert.throws(()=>reservePreorder(state,request,now));
  state.orders[0].status='cancelled';
  assert.equal(reservePreorder(state,request,now).scheduledDate,'2030-12-31');
  assert.equal(preorderAvailability(state,now).slots[0].remaining,1);
});
test('disabled, past, full, cutoff and incompatible fulfillment slots are rejected', () => {
  for(const overrides of [{enabled:false},{totalCapacity:0},{cutoffAt:'2030-12-01T12:00'},{slots:[{...slot,isActive:false}]},{slots:[{...slot,pickup:false}]}]) {
    assert.throws(()=>reservePreorder(store({newYearPreorders:settings(overrides)}),request,now));
  }
  assert.throws(()=>reservePreorder(store(),request,Date.parse('2030-12-31T09:00Z')));
});
test('settings retain existing reservations and prohibit moving a booked interval', () => {
  const previous=settings(),orders=[{...reservePreorder(store(),request,now),status:'accepted'}];
  assert.throws(()=>sanitizePreorderSettings({enabled:true,slots:[{...slot,startTime:'11:00'}]},previous,orders));
  assert.equal(sanitizePreorderSettings({enabled:false,slots:[slot]},previous,orders).enabled,false);
  assert.throws(()=>settings({slots:[slot,slot]}));
  assert.throws(()=>settings({totalCapacity:-1}));
});
