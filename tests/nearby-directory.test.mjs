import test from 'node:test';
import assert from 'node:assert/strict';
import {nearbyPage} from '../src/domain/nearby-directory.mjs';
test('national pool ignores 100-seat ceiling and respects reciprocal radius without exposing coordinates',()=>{
 const now=100000;
 const members=new Map(Array.from({length:132},(_,id)=>[id,{
  firstName:'M'+id,sequence:id+1,active:true,sessionActive:true,country:'FR',blocked:new Set(),
  location:{consented:true,measuredAt:now,accuracy:100,latitude:48,longitude:2},expiresAt:now+25000
 }]));
 const page=()=>nearbyPage(members,0,now);
 let cursor=0,names=[];
 do{const result=nearbyPage(members,0,now,cursor);names.push(...result.names);cursor=result.next}while(cursor);
 assert.equal(new Set(names).size,131);
 const a=members.get(0),b=members.get(1);
 b.location.latitude=48.1;
 assert.equal(page().names[0],'M1');
 a.radiusKm=5;assert.equal(page().names[0],'M2');
 a.radiusKm=100;b.location.latitude=48.7;assert.equal(page().names[0],'M2');
 b.radiusKm=100;assert.equal(page().names[0],'M1');
 b.blocked.add(0);assert.equal(page().names[0],'M2');b.blocked.clear();
 b.country='BE';assert.equal(page().names[0],'M2');
 a.location.consented=false;assert.deepEqual(page(),{names:[],next:null});
});
