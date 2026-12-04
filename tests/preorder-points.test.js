import test from 'node:test';
import assert from 'node:assert/strict';
import {sanitizePreorderSettings,preorderAvailability,reservePreorder} from '../server/preorders.js';
const now=Date.parse('2026-12-04T10:00:00Z'),points=[{id:'p1',isActive:true},{id:'p2',isActive:true}];
const slot={id:'one',date:'2026-12-31',startTime:'13:00',endTime:'14:00',capacity:1,isActive:true,pickup:true,delivery:false,pickupPointIds:['p1']};
const store=overrides=>({pickupPoints:points,orders:[],newYearPreorders:sanitizePreorderSettings({enabled:true,slots:[slot],...overrides},{},[],points)});
test('preorder diagnostics distinguish missing configuration, disabled, paused, full and expired',()=>{
 assert.equal(preorderAvailability({orders:[]},now).reason,'unconfigured');
 for(const [settings,reason] of [[{enabled:false},'disabled'],[{paused:true},'paused'],[{totalCapacity:0},'full'],[{cutoffAt:'2026-12-01T10:00'},'cutoff']])assert.equal(preorderAvailability(store(settings),now).reason,reason);
 assert.equal(preorderAvailability(store(),Date.parse('2027-01-01')).reason,'past');
});
test('pickup point windows and holiday exceptions are enforced by the reservation transaction',()=>{
 const s=store();assert.equal(preorderAvailability(s,now,false,{fulfillment:'pickup',pickupPointId:'p1'}).slots[0].available,true);
 assert.equal(preorderAvailability(s,now,false,{fulfillment:'pickup',pickupPointId:'p2'}).slots.length,0);
 assert.throws(()=>reservePreorder(s,{orderType:'new_year',preorderSlotId:'one',deliveryType:'pickup',pickupPointId:'p2'},now));
 assert.equal(reservePreorder(s,{orderType:'new_year',preorderSlotId:'one',deliveryType:'pickup',pickupPointId:'p1'},now).scheduledDate,'2026-12-31');
 assert.equal(preorderAvailability(store({closedDates:['2026-12-31']}),now).reason,'day_closed');
 assert.equal(preorderAvailability(store({pointClosures:[{date:'2026-12-31',pickupPointId:'p1'}]}),now,false,{fulfillment:'pickup',pickupPointId:'p1'}).reason,'day_closed');
});
test('full dates remain visible with reason, and cancellation frees capacity without losing the schedule',()=>{
 const s=store();s.orders.push({orderType:'new_year',preorderSlotId:'one',status:'new'});const full=preorderAvailability(s,now);assert.equal(full.slots.length,1);assert.equal(full.slots[0].available,false);assert.equal(full.slots[0].reason,'full');
 s.orders[0].status='cancelled';assert.equal(preorderAvailability(s,now).slots[0].available,true);
});
test('booked windows cannot be deleted and unknown pickup points are rejected',()=>{
 const s=store();assert.throws(()=>sanitizePreorderSettings({enabled:true,slots:[]},s.newYearPreorders,[{orderType:'new_year',preorderSlotId:'one',status:'new'}],points));
 assert.throws(()=>sanitizePreorderSettings({enabled:true,slots:[{...slot,pickupPointIds:['missing']}]},{},[],points));
});
