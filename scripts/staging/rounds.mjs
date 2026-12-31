// Ephemeral loopback lab. Never mounted on Pages. Isolated synthetic seats.
import {createServer} from 'node:http';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

import {preferencesValid,reciprocalWishes} from '../../src/domain/room-rotation.mjs';

import {profiles} from './round-profiles.mjs';
function wishes(input){
 if(!input||!['music','travel','cinema','food','sport','any'].includes(input.interest))return null;
 const {minAge,maxAge,genders,intentions,interest}=input;
 const preferences={minAge,maxAge,genders,intentions,modes:['audio'],interest};
 return preferencesValid({preferences})?structuredClone(preferences):null;
}
export function table(now=Date.now,four=false){
 const seats=profiles.slice(0,four?4:3).map((profile,i)=>({...profile,premium:i!==2,key:randomUUID(),seen:new Set(),inbox:[]}));
 const expiry=now()+1800000;
 const split=pair=>{
  for(const seat of pair.users){
   seat.pair=null;seat.ready=null;seat.inbox=[];
  }
 };
 function dispatch({key,action,id,mode,signal,request,target,preferences},access){
  const compatible=(a,b)=>reciprocalWishes(a,b)&&(!access||(a.access&&b.access&&a.access.group===b.access.group
   &&!a.access.blocked.includes(b.key)&&!b.access.blocked.includes(a.key)));
  if(access){
   for(const [i,s] of seats.entries()){
    s.access=access[i];
    if(s.access){s.name=s.access.name??s.name;s.gender=s.access.gender;s.age=s.access.age}
    s.premium=!!s.access?.premium;
   }
   for(const s of seats){
    if(s.pair&&(!compatible(...s.pair.users)||(s.ready==='video'&&!s.premium)))split(s.pair);
    if(!s.access&&s.online){s.online=false;s.gone=true}
   }
  }
  const t=now();
  if(t>=expiry)return null;
  for(const s of seats){
   if(s.online&&t-s.last>=7000){s.online=false;s.gone=true;if(s.pair)split(s.pair)}
  }
  // Sweep disconnected seats first: a departure is not a missed invitation.
  for(const s of seats){
   const pair=s.pair;
   if(!pair)continue;
   if(pair.end){
    if(pair.end<=t)split(pair);
   }else if(t>=pair.chooseBy){
    for(const seat of pair.users)if(!seat.ready)seat.paused=true;
    split(pair);
   }
  }
  const me=seats.find(s=>s.key===key);
  if(!me||me.gone||(access&&!me.access))return null;
  if(action==='join'&&!me.online){
   me.preferences=wishes(preferences);
   if(!me.preferences)return null;
   me.online=true;
  }
  if(!me.online)return null;
  if(action==='leave'){me.online=false;me.gone=true;if(me.pair)split(me.pair);return {left:true}}
  me.last=t;
  if(me.paused){
   if(action==='resume')me.paused=false;
   else return ['sync','join'].includes(action)?{paused:true}:null;
  }
  if(action==='resume')action='sync';
  const affinity=s=>Number(me.preferences.interest!=='any'&&me.preferences.interest===s.preferences.interest);
  const available=()=>seats.filter(s=>s!==me&&s.online&&!s.paused&&!s.pair&&compatible(me,s)&&!me.seen.has(s))
   .sort((a,b)=>affinity(b)-affinity(a));
  function link(peer){
   peer.seen.add(me);me.seen.add(peer);
   peer.pair=me.pair={id:randomUUID(),users:[peer,me],chooseBy:t+30000,end:0,choices:new Map()};
  }
  if(action==='switch'){
   const old=me.pair;
   if(!old||old.id!==id||!old.end)return null;
   // The handle belongs to this viewer and pair, never a seat credential.
   const selected=old.choices.get(me)?.find(c=>c.token===target);
   if(!selected||!available().includes(selected.seat))return {stale:true};
   split(old);link(selected.seat);
   return {changed:true};
  }
  if(!me.pair&&['join','sync'].includes(action)){
   const peer=available()[0];
   if(peer)link(peer);
  }
  const p=me.pair;
  if(!['join','sync'].includes(action)&&(!p||id!==p.id))return null;
  if(!p)return {waiting:true};
  const peer=p.users.find(s=>s!==me);
  if(action==='pass'){split(p);return {waiting:true}}
  if(action==='ready'){
   if(me.ready||!['audio','video'].includes(mode)||(mode==='video'&&!me.premium))return null;
   me.ready=mode;
   if(peer.ready)p.end=t+300000;
  }
  if(p.offer?.until<=t)p.offer=null;
  if(action==='signal'){
   if(!p.end||typeof signal!=='string'||signal.length>400000||!signal.length||
      peer.inbox.length>=10||!/^[A-Za-z0-9+/]+=*$/.test(signal))return null;
   peer.inbox.push(signal);
   return {ok:true};
  }else if(action==='extend'){
   if(!p.end||p.offer||p.extended)return null;
   p.offer={from:me,id:randomUUID(),until:Math.min(t+30000,p.end)};
  }else if(['accept','decline','cancel'].includes(action)){
   if(!p.offer||request!==p.offer.id||(action==='cancel')!==(me===p.offer.from))return null;
   if(action==='accept'){p.end+=180000;p.extended=true}
   p.offer=null;
  }else if(!['sync','join','ready'].includes(action))return null;
  const receipt={id:p.id,name:peer.name,premium:me.premium,first:p.users[0]===me,
   choiceMs:p.end?0:p.chooseBy-t,remaining:p.end?p.end-t:0,extended:!!p.extended,ready:!!me.ready,
   video:me.ready==='video'&&peer.ready==='video',
   proposal:p.offer&&{id:p.offer.id,incoming:p.offer.from!==me}};
  if(action==='sync'){
   receipt.frames=me.inbox.splice(0);
   if(p.end){
    const previous=p.choices.get(me)||[];
    const choices=available().slice(0,2).map(seat=>previous.find(c=>c.seat===seat)||{seat,token:randomUUID()});
    p.choices.set(me,choices);
    receipt.neighbours=choices.map(({seat,token})=>({name:seat.name,token}));
   }
  }
  return receipt;
 }
 return {keys:seats.map(s=>s.key),dispatch};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const room=table(Date.now,process.argv.includes('--four')),origin='http://127.0.0.1:8790';
 const zone=process.argv.includes('--zone')?await (await import('./zone-seats.mjs')).zoneSeats(room):null;
 const files=new Map(await Promise.all(['rounds.html','rounds-client.js'].map(async name=>[name,await readFile(new URL(name,import.meta.url))])));
 createServer(async(req,res)=>{
  function reply(status,body='',type='application/json'){
   res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'"});
   res.end(body);
  }
  if(req.headers.host!=='127.0.0.1:8790')return reply(403);
  if(req.method==='GET'&&req.url==='/')return reply(200,files.get('rounds.html'),'text/html');
  if(req.method==='GET'&&req.url==='/rounds-client.js')return reply(200,files.get('rounds-client.js'),'text/javascript');
  if((req.url!=='/round'&&!(zone&&req.url==='/zone'))||req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return reply(403);
  try{
   let size=0;const chunks=[];
   for await(const part of req){if((size+=part.length)>401000)return reply(413);chunks.push(part)}
   const input=JSON.parse(Buffer.concat(chunks).toString());
   const data=zone?await zone(req.url,input):room.dispatch(input);
   reply(data?200:409,JSON.stringify(data));
  }catch{reply(400)}
 }).listen(8790,'127.0.0.1',()=>room.keys.forEach(key=>console.log(origin+'/#'+key)));
}
