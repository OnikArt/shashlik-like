// Explicit local-only fixture. Does not run during app startup or deployment.
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4197';
const health=await(await fetch(base+'/api/health')).json();assert.equal(health.storage,'file');assert.equal(health.ready,true);
const login=await(await fetch(base+'/api/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({login:'admin',password:'qa-only-admin-password'})})).json();assert.ok(login.token);
const headers={'content-type':'application/json',authorization:'Bearer '+login.token};
const admin=await(await fetch(base+'/api/admin/bootstrap',{headers})).json();const points=admin.pickupPoints.filter(p=>p.isActive);assert.ok(points.length);
const slots=points.slice(0,2).flatMap((point,n)=>[13,14,15].map(hour=>({id:`local-2026-${n}-${hour}`,date:'2026-12-31',startTime:`${hour}:00`,endTime:`${hour+1}:00`,capacity:2,isActive:true,pickup:true,delivery:false,pickupPointIds:[point.id],cutoffAt:''})));
slots.push({id:'local-2026-delivery',date:'2026-12-31',startTime:'16:00',endTime:'17:00',capacity:2,isActive:true,pickup:false,delivery:true,pickupPointIds:[],cutoffAt:''});
const config={enabled:true,paused:false,revision:admin.newYearPreorders?.revision||0,cutoffAt:'2026-12-31T12:00',totalCapacity:20,slots,closedDates:['2026-12-30'],pointClosures:[]};
const response=await fetch(base+'/api/admin/preorders',{method:'PUT',headers,body:JSON.stringify(config)});assert.equal(response.status,200,await response.text());
console.log(JSON.stringify({fixture:'LOCAL TEST ONLY',date:'2026-12-31',pickupPoints:points.slice(0,2).map(p=>p.id),windows:slots.length}));
