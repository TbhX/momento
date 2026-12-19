// Isolated free audio pilot. No HTTP endpoint, live status transition or media grant.
import {planWithIntroductionHistory} from './rotation.mjs';

export async function reservePilotRound(db, roomId, roundIndex) {
 if (!Number.isInteger(roundIndex) || roundIndex < 0 || roundIndex >= 10) throw Error('invalid_pilot_round');
 return db.transaction(async tx => {
  const gates = await tx.query(`select 1 from private.runtime_settings
   where singleton and admissions_enabled and billing_environment='test' for share`);
  if (!gates.rows.length) return {status:'closed'};
  const {rows:[room]} = await tx.query(`select opens_at,closes_at,capacity,theme_slug,min_age,max_age from public.rooms r
   where id=$1 and status in ('published','live') and 'audio'=any(allowed_modes)
   and round_seconds=300 and break_seconds=30 and theme_slug is distinct from 'nearby'
   and not exists(select 1 from private.hosted_rooms where room_id=r.id) for update`,[roomId]);
  if (!room) return {status:'closed'};
  const key = [roomId,roundIndex];
  // The receipt records an assignment, never permission to start or resume an encounter.
  const prior = await tx.query('select encounter_ids from private.pilot_rounds where room_id=$1 and round_number=$2',key);
  if (prior.rows.length) return {status:'reserved',encounterIds:prior.rows[0].encounter_ids};
  if ((await tx.query('select 1 from public.encounters where room_id=$1 and round_number=$2 limit 1',key)).rows.length)
   throw Error('pilot_round_conflict');

  const {rows:[{now}]} = await tx.query('select clock_timestamp() as now');
  const {rows} = await tx.query(`select u.id,u.gender,u.age,c.confirmation_id,c.checked_at,c.genders,c.intentions,c.min_age,c.max_age,c.music_slots,c.music_version,c.music_rank,
   coalesce((select max(round_number) from private.round_assignments where room_id=$1 and user_id=u.id and round_number<$3),-1) last_round
   from public.room_presence p join public.profiles u on u.id=p.user_id and u.status='active'
   join public.room_entries n on (n.id,n.user_id,n.room_id)=(p.entry_id,p.user_id,p.room_id)
   join private.pilot_checkins c on c.entry_id=n.id
   join auth.sessions s on s.id=c.session_id and s.user_id=u.id
   where p.room_id=$1 and u.age between $4 and $5 and p.active and p.expires_at>$2 and n.media_mode='audio' and n.admission_type='free'
   and (s.not_after is null or s.not_after>$2)
   and (c.assurance='aal2' or not exists(select 1 from auth.mfa_factors f where f.user_id=u.id and f.status='verified'))
   and not exists(select 1 from private.extended_calls x where x.closed_at is null and x.ends_at>$2 and u.id in(x.user_a,x.user_b))
   limit 101`,[roomId,now,roundIndex,room.min_age,room.max_age]);
  if (rows.length>room.capacity) throw Error('pilot_over_capacity');
  const participants = rows.map(p=>({
   id:p.id,gender:p.gender,age:p.age,lastMatchedRound:p.last_round,checkedInAt:p.checked_at.getTime(),
   active:true,confirmed:true,sessionActive:true,preferencesConfirmed:true,unavailableUntil:0,
   preferences:{genders:p.genders,intentions:p.intentions,minAge:p.min_age,maxAge:p.max_age,modes:['audio']},
   musicAffinity:p.music_rank ? {consented:true,version:p.music_version,slots:p.music_slots} : undefined
  }));
  const ids = participants.map(p=>p.id);
  const blocks = await tx.query('select actor_id,target_id from public.blocks where actor_id=any($1::uuid[]) and target_id=any($1::uuid[])',[ids]);
  const history = await tx.query('select user_a,user_b from public.encounters where room_id=$1 and user_a=any($2::uuid[]) and user_b=any($2::uuid[])',[roomId,ids]);
  const plan = await planWithIntroductionHistory(tx,{
   participants,capacity:room.capacity,theme:room.theme_slug,eventId:roomId,roundIndex,now:now.getTime(),
   opensAt:room.opens_at.getTime(),closesAt:room.closes_at.getTime(),
   blockedPairs:blocks.rows.map(b=>[b.actor_id,b.target_id]),seenPairs:history.rows.map(r=>[r.user_a,r.user_b])
  });
  if (plan.status!=='proposed') return {status:plan.status};
  const times = [new Date(plan.startsAt),new Date(plan.endsAt)], encounterIds = [];
  const confirmations = new Map(rows.map(row=>[row.id,row.confirmation_id]));
  for (const {members:[a,b]} of plan.pairs) {
   const {rows:[{id}]} = await tx.query(`insert into public.encounters(room_id,round_number,user_a,user_b,starts_at,ends_at,status)
    values($1,$2,$3,$4,$5,$6,'scheduled') returning id`,[...key,a,b,...times]);
   await tx.query('insert into private.pilot_pair_confirmations(encounter_id,confirmation_a,confirmation_b) values($1,$2,$3)',
    [id,confirmations.get(a),confirmations.get(b)]);
   encounterIds.push(id);
  }
  // Seal even an empty round; a slow or failed writer rolls everything back.
  await tx.query('insert into private.pilot_rounds values($1,$2,$3,$4,$5)',[...key,...times,encounterIds]);
  const ended = await tx.query("select clock_timestamp() >= $1::timestamptz + interval '10 seconds' as late",[times[0]]);
  if (ended.rows[0].late) throw Error('pilot_boundary_missed');
  return {status:'reserved',encounterIds};
 });
}
