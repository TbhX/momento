import {test} from 'node:test';
import assert from 'node:assert/strict';
import themes from '../src/client/themes.js';

const tune=(title,artist)=>({title,artist});
const taste=(tracks,enabled=true)=>({enabled,tracks});

test('same artist and title are required; duplicates, whitespace and case do not inflate counts',()=>{
 const a=taste([tune('  MINUIT  BLEU  ','  Momento'),tune('Minuit bleu','Momento'),tune('Same title','Another artist')]);
 const b=taste([tune('minuit bleu','MOMENTO'),tune('Same title','Momento')]);
 assert.equal(themes.musicOverlap(a,b),1);
 assert.equal(themes.musicOverlap(a,{...b,enabled:false}),0);
 assert.equal(themes.musicOverlap({enabled:false,tracks:a.tracks},b),0);
 assert.equal(themes.musicOverlap(taste([tune('minuit bleu','')]),b),0);
});

test('ranking preserves ties, does not add candidates and ignores demo peers that did not opt in',()=>{
 const people=['demo-0','demo-3','demo-1','demo-4'].map(id=>({id}));
 const r=themes.musicRanking(people,taste(themes.sampleTracks));
 assert.deepEqual(r.map(x=>[x.person.id,x.count]),[['demo-1',2],['demo-4',2],['demo-0',1],['demo-3',0]]);
 assert.deepEqual(themes.musicRanking(people,null).map(x=>x.person.id),people.map(p=>p.id));
});
