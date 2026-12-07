import {mountAudioPanel} from './audio-panel.mjs';

export function audioTransport(room,fetcher=fetch){
 if(typeof room!=='string'||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(room))throw Error('invalid_room');
 const path='/api/service/pilot-audio/'+room;
 return async(action,expected)=>{
  const read=action==='state';
  const response=await fetcher(path,{
   method:read?'GET':'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
   signal:AbortSignal.timeout(10000),
   ...(!read?{headers:{'Content-Type':'application/json','X-Momento-Request':'1'},body:JSON.stringify({action,expected})}:{})
  });
  if(!response.ok)throw Object.assign(Error('pilot_unavailable'),{status:response.status});
  return response.json();
 };
}
export function mountPilotAudio(host,room,fetcher){
 return mountAudioPanel(host,audioTransport(room,fetcher));
}
