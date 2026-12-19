// COOP isolates the provider window. Only signal the tab that started this attempt.
(()=>{
 const result=/^#([a-f0-9]{32})\.(return|cancelled|failed)$/.exec(location.hash);
 history.replaceState(null,'',location.pathname);
 document.querySelector('button').addEventListener('click',()=>window.close());
 if(!result||!window.BroadcastChannel)return;
 const channel=new BroadcastChannel('momento:spotify:'+result[1]);
 const timer=setTimeout(()=>channel.close(),10000);
 channel.onmessage=event=>{
  if(event.data!=='received')return;
  clearTimeout(timer);channel.close();window.close();
 };
 channel.postMessage(result[2]);
})();
