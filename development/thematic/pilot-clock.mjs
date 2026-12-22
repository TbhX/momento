// Trusted development process, one isolated pilot room per loop. No browser clock.
import {setTimeout as sleep} from 'node:timers/promises';
import {ROUND_MS,CHOICE_MS} from '../../src/domain/room-rotation.mjs';
import {reservePilotRound} from './pilot-scheduler.mjs';

const interval=ROUND_MS+CHOICE_MS;
const transient=new Set(['ECONNRESET','ETIMEDOUT','40001','40P01','PILOT_SELECTION_CHANGED']);

// Cancellation interrupts sleep and prevents new work; an in-flight transaction
// completes under the scheduler's locks. Restarting reuses the sealed receipt.
export async function runPilotClock(db,roomId,{signal,wait=sleep,reserve=reservePilotRound}={}){
 let next=0, retries=0;
 while(next<10){
  signal?.throwIfAborted();
  let delay;
  try{
   const {rows:[room]}=await db.query(`select opens_at,closes_at,clock_timestamp() as moment
    from public.rooms r where r.id=$1 and r.status in ('published','live')
    and exists(select 1 from private.runtime_settings where singleton and admissions_enabled and billing_environment='test')`,[roomId]);
   signal?.throwIfAborted();
   if(!room)return 'closed';
   const now=room.moment.getTime(), opens=room.opens_at.getTime(), closes=room.closes_at.getTime();
   if(![now,opens,closes].every(Number.isSafeInteger))throw Error('invalid_pilot_clock');
   next=Math.max(next,Math.floor((now-opens)/interval));
   const start=opens+next*interval;
   if(next>=10||start+interval>closes)return 'finished';
   if(now>=start+10_000){
    next++;
    retries=0;
    continue;
   }
   if(now<start)delay=Math.min(start-now,30_000);
   else{
    // The transaction independently checks eligibility and the deadline again.
    const {status}=await reserve(db,roomId,next);
    if(status==='closed'||status==='event_finished')return status;
    if(status==='not_started')delay=250;
    else if(status==='reserved'||status==='boundary_missed')next++;
    else throw Error('unexpected_pilot_result');
    retries=0;
   }
  }catch(error){
   // A changing roster can cost this round, not the rest of the event.
   if(error.message==='pilot_boundary_missed'||(error.code==='PILOT_SELECTION_CHANGED'&&retries>=2)){
    next++;
    retries=0;
    continue;
   }
   if(!transient.has(error.code)||retries>=2)throw error;
   delay=250*2**retries++;
  }
  if(delay)await wait(delay,undefined,{signal});
 }
 return 'finished';
}
