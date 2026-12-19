import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planRoomRound, ROUND_MS, CHOICE_MS, PRESENCE_TTL_MS} from '../src/domain/room-rotation.mjs';

const start = 1_800_000_000_000, slot = ROUND_MS + CHOICE_MS;
const person = (id, gender, patch = {}) => ({id, gender, age: 30, active: true, confirmed: true,
  sessionActive: true, preferencesConfirmed: true, checkedInAt: start, unavailableUntil: 0,
  lastMatchedRound: -1, preferences: {genders: [gender === 'woman' ? 'man' : 'woman'],
    minAge: 18, maxAge: 100, intentions: ['friendship', 'love'], modes: ['audio', 'video']}, ...patch});
const snapshot = (patch = {}) => ({eventId: 'event1', opensAt: start, closesAt: start + 10 * slot,
  capacity: 20, roundIndex: 0, now: start, participants: [person('a', 'woman'), person('b', 'man')],
  seenPairs: [], blockedPairs: [], ...patch});
const key = pair => [...pair].sort().join(':');

test('rounds keep the fixed event clock and never start early, late or partially at event end', () => {
  assert.equal(planRoomRound(snapshot({now: start - 1})).status, 'not_started');
  assert.equal(planRoomRound(snapshot({now: start + 10_000})).status, 'boundary_missed');
  assert.equal(planRoomRound(snapshot({closesAt: start + slot - 1})).status, 'event_finished');
  const p = planRoomRound(snapshot({now: start + 9999}));
  assert.equal(p.startsAt, start); assert.equal(p.endsAt, start + ROUND_MS);
  assert.equal(p.choicesEndAt, start + slot); assert.equal(p.pairs.length, 1);
  assert.deepEqual(planRoomRound(snapshot()), planRoomRound(snapshot()));
});

test('incomplete preferences, absence, revoked sessions, suspension and private calls exclude participants', () => {
  for (const patch of [{active: false}, {confirmed: false}, {sessionActive: false}, {preferencesConfirmed: false},
    {checkedInAt: start - PRESENCE_TTL_MS - 1}, {checkedInAt: start - PRESENCE_TTL_MS}, {checkedInAt: start + 1}, {unavailableUntil: start + 1},
    {gender: 'nonbinary'}, {age: 17}, {preferences: null}, {preferences: {}}]) {
    const p = planRoomRound(snapshot({participants: [person('a', 'woman', patch), person('b', 'man')]}));
    assert.equal(p.pairs.length, 0, JSON.stringify(patch)); assert.deepEqual(p.excluded, ['a']);
  }
  assert.equal(planRoomRound(snapshot({participants: [person('a', 'woman', {checkedInAt: start - PRESENCE_TTL_MS + 1}), person('b', 'man')]})).pairs.length, 1);
});

test('gender, age, intention and media choices must be compatible in both directions', () => {
  const a = person('a', 'woman'), b = person('b', 'man');
  for (const change of [{genders: ['man']}, {minAge: 31}, {maxAge: 29}, {intentions: ['love'], modes: ['audio']}]) {
    const aa = structuredClone(a), bb = structuredClone(b);
    if (change.intentions) { aa.preferences.intentions = ['friendship']; aa.preferences.modes = ['video']; }
    Object.assign(bb.preferences, change);
    assert.equal(planRoomRound(snapshot({participants: [aa, bb]})).pairs.length, 0);
  }
  b.preferences.modes = ['audio'];
  assert.equal(planRoomRound(snapshot({participants: [a, b]})).pairs[0].mode, 'audio');
});

test('blocks and encounter history are symmetric; changing preferences does not erase history', () => {
  for (const field of ['seenPairs', 'blockedPairs']) for (const pair of [['a', 'b'], ['b', 'a']]) {
    const p = planRoomRound(snapshot({[field]: [pair]})); assert.equal(p.pairs.length, 0);
    assert.equal(p.waiting[0].reason, field === 'seenPairs' ? 'all_met' : 'no_compatible_presence');
  }
});

test('maximum matching handles the case where greedy assignment would lose a meeting', () => {
  const p = planRoomRound(snapshot({participants: [person('a', 'woman'), person('b', 'woman'), person('c', 'man'), person('d', 'man')], blockedPairs: [['b', 'd']]}));
  assert.deepEqual(p.pairs.map(x => key(x.members)).sort(), ['a:d', 'b:c']);
});

test('all 512 three-by-three graphs agree with an independent exhaustive matching oracle', () => {
  function oracle(edges, i = 0, used = new Set()) {
    if (i === 3) return 0;
    let best = oracle(edges, i + 1, used);
    for (let j = 0; j < 3; j++) if (edges[i][j] && !used.has(j)) {
      best = Math.max(best, 1 + oracle(edges, i + 1, new Set([...used, j])));
    }
    return best;
  }
  const participants = [0, 1, 2].flatMap(i => [person('w' + i, 'woman'), person('m' + i, 'man')]);
  for (let mask = 0; mask < 512; mask++) {
    const edges = Array.from({length: 3}, (_, i) => Array.from({length: 3}, (_, j) => Boolean(mask & (1 << (3 * i + j)))));
    const blockedPairs = edges.flatMap((row, i) => row.flatMap((allowed, j) => allowed ? [] : [['w' + i, 'm' + j]]));
    const result = planRoomRound(snapshot({participants, blockedPairs}));
    assert.equal(result.pairs.length, oracle(edges), 'graph ' + mask);
    assert.equal(new Set(result.pairs.flatMap(p => p.members)).size, result.pairs.length * 2);
    for (const p of result.pairs) assert.ok(!blockedPairs.some(b => key(b) === key(p.members)));
  }
});

for (const capacity of [20, 50, 100]) test(capacity + ' participants rotate ten times without repeats or double assignment', () => {
  const participants = Array.from({length: capacity}, (_, i) => person('p' + String(i).padStart(3, '0'), i < capacity / 2 ? 'woman' : 'man'));
  const history = [], seen = new Set();
  for (let roundIndex = 0; roundIndex < 10; roundIndex++) {
    const now = start + roundIndex * slot;
    participants.forEach(p => p.checkedInAt = now);
    const input = snapshot({capacity, participants, roundIndex, now, seenPairs: history});
    const before = structuredClone(input), result = planRoomRound(input);
    assert.deepEqual(input, before, 'no mutation of authoritative snapshot');
    assert.equal(result.pairs.length, capacity / 2);
    assert.equal(new Set(result.pairs.flatMap(p => p.members)).size, capacity);
    assert.deepEqual(result, planRoomRound({...input, participants: [...participants].reverse(), seenPairs: [...history].reverse()}));
    for (const p of result.pairs) {
      assert.ok(!seen.has(key(p.members))); seen.add(key(p.members)); history.push(p.members);
    }
    participants.forEach(p => p.lastMatchedRound = roundIndex);
  }
});

test('a departure and a return preserve the pair history and the event end', () => {
  const participants = [person('a', 'woman'), person('b', 'man'), person('c', 'man')];
  const first = planRoomRound(snapshot({participants}));
  const partner = first.pairs[0].members.find(id => id !== 'a');
  participants.find(p => p.id === partner).active = false;
  let now = start + slot;
  participants.forEach(p => p.checkedInAt = now);
  const second = planRoomRound(snapshot({participants, roundIndex: 1, now, seenPairs: first.pairs.map(p => p.members)}));
  assert.equal(second.pairs.length, 1); assert.ok(!second.pairs[0].members.includes(partner));
  participants.find(p => p.id === partner).active = true;
  now += slot; participants.forEach(p => p.checkedInAt = now);
  const third = planRoomRound(snapshot({participants, roundIndex: 2, now, seenPairs: [...first.pairs, ...second.pairs].map(p => p.members)}));
  assert.equal(third.pairs.length, 0); assert.equal(third.waiting.find(p => p.id === 'a').reason, 'all_met');
});

test('waiting priority is deterministic with unequal attendance and reports waiting separately from exhaustion', () => {
  const participants = [person('old', 'woman', {lastMatchedRound: -1}), person('recent', 'woman', {lastMatchedRound: 0}), person('m', 'man')];
  const now = start + slot; participants.forEach(p => p.checkedInAt = now);
  const result = planRoomRound(snapshot({roundIndex: 1, now, participants}));
  assert.deepEqual(result.pairs[0].members, ['m', 'old']);
  assert.deepEqual(result.waiting, [{id: 'recent', reason: 'waiting_for_pair'}]);
});

test('invalid, duplicate, oversize or ambiguous snapshots fail closed', () => {
  for (const patch of [{capacity: 21}, {roundIndex: 10}, {roundIndex: -1}, {now: NaN}, {opensAt: Number.MAX_SAFE_INTEGER},
    {participants: Array.from({length: 21}, (_, i) => person('p' + i, 'woman'))},
    {participants: [person('a', 'woman'), person('a', 'man')]}, {seenPairs: [['a', 'a']]},
    {blockedPairs: [['a']]}, {seenPairs: null}, {participants: [person('a', 'woman', {lastMatchedRound: 0})]}]) {
    assert.throws(() => planRoomRound(snapshot(patch)), TypeError, JSON.stringify(patch));
  }
});

test('proposals contain no profile, session, wallet or media authority', () => {
  const result = planRoomRound(snapshot());
  assert.deepEqual(Object.keys(result.pairs[0]).sort(), ['members', 'mode']);
  assert.ok(!JSON.stringify(result).match(/session|credit|premium|token|preferences/));
});


test('unknown format versions never silently use historical timings', () => {
  for (const formatVersion of [null, 0, 3, '2', true, {}, []]) {
    assert.throws(() => planRoomRound(snapshot({formatVersion})), /invalid_round_snapshot/);
  }
  assert.deepEqual(planRoomRound(snapshot({formatVersion: 1})), planRoomRound(snapshot()));
  for (const value of [null, undefined, [], 'event']) {
    assert.throws(() => planRoomRound(value), /invalid_round_snapshot/);
  }
});

for (const capacity of [20, 50, 100]) test(capacity + ' version 2 seats complete every scheduled round and retain history after absence', () => {
  const rounds = capacity / 2, duration = capacity === 20 ? 330_000 : 150_000;
  const step = duration + CHOICE_MS, closesAt = start + rounds * step;
  const participants = Array.from({length: capacity}, (_, i) => person('p' + String(i).padStart(3, '0'), i < rounds ? 'woman' : 'man'));
  const history = [], seen = new Set();
  for (let roundIndex = 0; roundIndex < rounds; roundIndex++) {
    const now = start + roundIndex * step;
    participants.forEach(p => p.checkedInAt = now);
    const input = snapshot({formatVersion: 2, capacity, roundIndex, now, closesAt, participants, seenPairs: history});
    const result = planRoomRound(input);
    assert.equal(result.pairs.length, rounds);
    assert.equal(result.endsAt, now + duration);
    assert.equal(result.choicesEndAt, now + step);
    assert.equal(new Set(result.pairs.flatMap(p => p.members)).size, capacity);
    assert.deepEqual(result, planRoomRound({...input, participants: [...participants].reverse()}));
    // An exact-expiry heartbeat cannot be scheduled, even in a large final round.
    const expired = participants.map((p, i) => i === 0 ? {...p, checkedInAt: now - PRESENCE_TTL_MS} : p);
    const without = planRoomRound({...input, participants: expired});
    assert.ok(without.excluded.includes(participants[0].id));
    assert.ok(without.pairs.every(p => !p.members.includes(participants[0].id)));
    // A fresh check-in rejoins this same fixed clock, without recycling history.
    assert.deepEqual(planRoomRound(input), result);
    for (const pair of result.pairs) {
      assert.ok(!seen.has(key(pair.members))); seen.add(key(pair.members)); history.push(pair.members);
    }
    participants.forEach(p => p.lastMatchedRound = roundIndex);
  }
  assert.equal(seen.size, rounds * rounds);
  assert.throws(() => planRoomRound(snapshot({formatVersion: 2, capacity, roundIndex: rounds, closesAt, participants, seenPairs: history})), /invalid_round_snapshot/);
});

test('the proposed mode respects native expiry and never substitutes unrequested audio', () => {
  const a = person('a','woman'), b = person('b','man',{premium:true,user_metadata:{premium:true}});
  const plan = () => planRoomRound(snapshot({participants:[a,b]}));
  for(const expiry of [undefined,null,'9999999999999',start-1,start]) {
    b.premiumUntil=expiry;
    b.preferences.modes=['audio','video'];
    assert.equal(plan().pairs[0].mode,'audio');
    b.preferences.modes=['video']; const denied=plan();assert.deepEqual(denied.pairs,[]);
    assert.deepEqual(denied.waiting.map(p=>p.reason),['no_compatible_presence','no_compatible_presence']);
  }
  b.premiumUntil=start+1;assert.equal(plan().pairs[0].mode,'video');
  a.preferences.modes=['audio'];assert.equal(plan().pairs.length,0);
});

test('nearby requires both fresh opt-ins and both radii including position uncertainty',()=>{
 const s=snapshot({theme:'nearby'});const [a,b]=s.participants;
 for(const p of [a,b]){p.location={latitude:0,longitude:0,accuracy:20,measuredAt:start,consented:true};p.preferences.radiusKm=20}
 const count=()=>planRoomRound(s).pairs.length;
 b.location.longitude=.17;assert.equal(count(),1);
 b.preferences.radiusKm=10;assert.equal(count(),0);b.preferences.radiusKm=20;
 b.location.accuracy=2000;assert.equal(count(),0);b.location.accuracy=0;
 b.location.longitude=.19;assert.equal(count(),0);b.location.longitude=0;
 b.location.consented=false;assert.equal(count(),0);b.location.consented=true;
 b.location.measuredAt-=PRESENCE_TTL_MS;assert.equal(count(),0);
 delete b.location;assert.equal(count(),0);assert.deepEqual(planRoomRound(s).waiting.map(p=>p.reason),['no_compatible_presence','no_compatible_presence']);s.theme='music';assert.equal(count(),1);
});

test('music optimizes common titles without changing the roster on all 512 three-by-three graphs', () => {
  const slots = [[0,1,2,3,4],[0,1,2],[5,6],[0,1,2,3],[3,4],[5,6]];
  const participants = slots.map((list,i) => person(String(i), i<3?'woman':'man',
    {musicAffinity:{consented:true,version:1,slots:list}}));
  const score = (a,b) => slots[a].filter(slot => slots[b].includes(slot)).length;
  for(let mask=0;mask<512;mask++){
    const blockedPairs=[];
    for(let a=0;a<3;a++)for(let b=3;b<6;b++)
      if(mask & (1 << (3*a+b-3)))blockedPairs.push([String(b),String(a)]);
    const input=snapshot({participants,blockedPairs});
    const roster=plan=>plan.pairs.flatMap(p=>p.members).sort();
    const baseline=planRoomRound(input);
    const plan=planRoomRound({...input,theme:'music'});
    assert.deepEqual(roster(plan),roster(baseline));
    assert.deepEqual(plan.waiting,baseline.waiting);
    assert.deepEqual(plan,planRoomRound({...input,theme:'music',participants:participants.slice().reverse()}));
    const left=roster(baseline).filter(id=>Number(id)<3);
    const right=roster(baseline).filter(id=>Number(id)>=3);
    function oracle(i,remaining) {
      if(i===left.length)return 0;
      return Math.max(...remaining.filter(b=>!blockedPairs.some(([x,y])=>b===x&&left[i]===y))
        .map(b=>score(left[i],b)+oracle(i+1,remaining.filter(id=>id!==b))));
    }
    const sum=plan.pairs.reduce((total,{members:[a,b],mode})=>{
      assert.ok(!blockedPairs.some(([x,y])=>x===b&&y===a));
      assert.equal(mode,'audio');
      return total+score(a,b);
    },0);
    assert.equal(sum,oracle(0,right),'graph '+mask);
    assert.doesNotMatch(JSON.stringify(plan),/musicAffinity|slots|consented/);
  }
});

test('music ignores unilateral, invalid and out-of-room preferences and never overrides history',()=>{
  const picks={consented:true,version:1,slots:[0,19]};
  const participants=[person('a','woman',{musicAffinity:picks}),person('b','woman'),
    person('c','man',{musicAffinity:picks}),person('d','man')];
  const input=snapshot({participants,theme:'music'});
  const baseline=planRoomRound({...input,theme:'culture'});
  assert.deepEqual(baseline.pairs.map(p=>p.members),[['a','d'],['b','c']]);
  assert.deepEqual(planRoomRound(input).pairs.map(p=>p.members),[['a','c'],['b','d']]);
  assert.deepEqual(planRoomRound({...input,seenPairs:[['c','a']]}),baseline);
  for(const pref of [null,{consented:true,version:2,slots:[0,19]},{slots:[0]},{consented:false,slots:[0]},...[[],[0,0],[0,20],[0,'1'],[0,-1],[0,null],Array(21).fill(0)].map(slots=>({consented:true,version:1,slots}))]){
    participants[2].musicAffinity=pref;
    assert.deepEqual(planRoomRound(input),baseline);
  }
});

test('music keeps full rotations at 20, 50 and 100 seats, with no repeated pairs',()=>{
  for(const capacity of [20,50,100]){
    const size=capacity/2, seenPairs=[];
    const participants=Array.from({length:size},(_,i)=>['woman','man'].map(gender=>
      person(gender+i,gender,{musicAffinity:{consented:true,version:1,slots:[i%20, (i+1)%20]}}))).flat();
    for(let roundIndex=0;roundIndex<10;roundIndex++){
      const now=start+slot*roundIndex;
      for(const p of participants)p.checkedInAt=now;
      const plan=planRoomRound(snapshot({participants,theme:'music',roundIndex,capacity,now,seenPairs}));
      assert.equal(plan.pairs.length,size);
      assert.equal(new Set(plan.pairs.flatMap(p=>p.members)).size,capacity);
      for(const {members} of plan.pairs){
        if(roundIndex===0)assert.equal(Number(members[0].slice(3))%20,Number(members[1].slice(5))%20);
        seenPairs.push(members);
      }
    }
    assert.equal(new Set(seenPairs.map(key)).size,size*10);
  }
});
