/* In-app notices only: no push permission, background delivery or persistent history. */
const MomentoNotices=(()=>{
 const timers=new Map();let root,roomScope=null;
 const styles={
  info:['Information','M12 11v6M12 7h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z'],
  like:['Like privé','M20.5 8.5c0-4-5.8-5.7-8.5-1.6C9.3 2.8 3.5 4.5 3.5 8.5c0 4 4.2 7.6 8.5 11 4.3-3.4 8.5-7 8.5-11Z'],
  time:['Temps restant','M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z'],
  request:['Invitation','M3 5h18v14H3ZM3 6l9 7 9-7'],
  success:['Confirmé','M5 12l5 5L20 7'],
  warning:['À noter','M12 8v5M12 16h.01M12 3 2 21h20Z'],
  reaction:['Réaction','M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z']
 };
 function style(kind){return Object.hasOwn(styles,kind)?kind:'info'}
 function icon(kind){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+styles[style(kind)][1]+'"/></svg>'}
 function remove(item){clearTimeout(timers.get(item));timers.delete(item);item.remove()}
 function clear(){for(const item of [...timers.keys()])remove(item);root?.replaceChildren()}
 function clearCall(){for(const item of [...timers.keys()])if(item.dataset.callNotice==='true')remove(item)}
 function place(){
  if(!root)return;const room=document.querySelector('.roundtable-demo');
  if(room!==roomScope){clear();roomScope=room}
  const anchor=room&&(room.dataset.callFloating==='true'&&room.dataset.callMinimized!=='true'?room.querySelector('.table-call-chrome'):room.querySelector('.room-mobile-nav'));
  if(anchor){if(anchor.nextElementSibling!==root)anchor.after(root)}else if(root.parentElement!==document.body)document.body.append(root)
 }
 function leaveRoom(){if(!roomScope)return;clear();root?.remove();roomScope=null}
 function push(message,kind='info',call=false){
  if(document.hidden||document.visibilityState==='hidden')return;
  if(!root){root=document.createElement('aside');root.className='momento-notices';root.setAttribute('aria-label','Notifications')}
  place();kind=style(kind);const value=String(message).slice(0,600);
  if([...root.children].some(el=>el.dataset.kind===kind&&el.dataset.callNotice===String(call)&&el.querySelector('p')?.textContent===value))return;
  while(root.children.length>=3)remove(root.firstElementChild);
  const item=document.createElement('div');item.className='momento-notice';item.dataset.kind=kind;item.dataset.callNotice=String(call);
  const symbol=document.createElement('span');symbol.className='notice-symbol';symbol.innerHTML=icon(kind);
  const copy=document.createElement('div');copy.className='notice-copy';copy.setAttribute('role','status');
  const title=document.createElement('strong');title.textContent=styles[kind][0];
  const text=document.createElement('p');text.textContent=value;copy.append(title,text);
  const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Fermer la notification');close.addEventListener('click',()=>remove(item));
  const arm=()=>{clearTimeout(timers.get(item));timers.set(item,setTimeout(()=>remove(item),6500))};
  item.addEventListener('pointerenter',()=>clearTimeout(timers.get(item)));item.addEventListener('pointerleave',()=>{if(!item.contains(document.activeElement))arm()});
  item.addEventListener('focusin',()=>clearTimeout(timers.get(item)));item.addEventListener('focusout',e=>{if(!item.contains(e.relatedTarget))arm()});
  item.append(symbol,copy,close);root.append(item);arm()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden||document.visibilityState==='hidden')clear()});
 return{push,clear,clearCall,place,leaveRoom,icon}
})();
function callNotice(kind,message){MomentoNotices.push(message,kind,true)}
