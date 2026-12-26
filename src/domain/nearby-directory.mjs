import Proximity from '../client/proximity.js';
import {PRESENCE_TTL_MS} from './room-rotation.mjs';

// Trusted server snapshot only. No raw device request or theme-table capacity.
// The adapter must supply a verified country, fresh session and bilateral blocks.
export function nearbyPage(snapshot,viewerId,now,after=0){
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(after)||after<0)throw Error('invalid_cursor');
 const radius=p=>p.radiusKm===undefined?20:p.radiusKm;
 const active=p=>p?.country==='FR'&&p.active===true&&p.sessionActive===true&&p.location?.consented===true&&
  Number.isSafeInteger(p.location.measuredAt)&&p.location.measuredAt<=now&&now-p.location.measuredAt<PRESENCE_TTL_MS&&
  p.expiresAt>now&&[5,20,100].includes(radius(p))&&p.blocked instanceof Set;
 const me=snapshot.get(viewerId);
 if(!active(me))return {names:[],next:null};
 const visible=[];
 for(const [id,p] of snapshot){
  if(id===viewerId||!active(p)||me.blocked.has(id)||p.blocked.has(viewerId)||
     !Number.isSafeInteger(p.sequence)||p.sequence<=after||typeof p.firstName!=='string')continue;
  if(!Proximity.within(me.location,p.location,Math.min(radius(me),radius(p))))continue;
  visible.push(p);
 }
 visible.sort((a,b)=>a.sequence-b.sequence);
 return {names:visible.slice(0,12).map(p=>p.firstName),next:visible.length>12?visible[11].sequence:null};
}
