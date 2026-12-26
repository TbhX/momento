// The pilot transport is session-bound; no device access or production binding.
export function mountTableInvite(host,request){
 const doc=host.ownerDocument,win=doc.defaultView;
 let generation=0,timer,disposed=false;
 function reset(){generation++;win.clearTimeout(timer);host.replaceChildren()}
 async function update(action='state',target=null){
  reset();
  if(disposed||doc.hidden||!host.isConnected)return;
  const current=generation;
  try{
   const value=await request(action,target);
   if(current!==generation||disposed||doc.hidden||!host.isConnected)return;
   if(value&&value.mediaEnabled===false){
    const status=doc.createElement('p');
    status.setAttribute('role','status');
    const button=(label,kind)=>{
     const b=doc.createElement('button');b.type='button';b.textContent=label;
     b.onclick=()=>{if(current===generation)void update(kind,value.target)};
     host.append(b);
    };
    host.append(status);
    if(value.state==='available')button('Proposer un appel à '+value.name,'offer');
    if(value.state==='sent'){status.textContent='En attente de '+value.name;button('Annuler','cancel')}
    if(value.state==='incoming'){status.textContent=value.name+' propose un appel';button('Accepter','accept');button('Refuser','decline')}
    if(value.state==='agreed'){status.textContent='Accord réciproque · micro éteint';button('Annuler','cancel')}
   }
   timer=win.setTimeout(()=>update(),4000);
  }catch{if(current===generation)host.textContent='Proposition indisponible.'}
 }
 function visibility(){if(doc.hidden)reset();else void update()}
 doc.addEventListener('visibilitychange',visibility);
 void update();
 return ()=>{disposed=true;reset();doc.removeEventListener('visibilitychange',visibility)};
}
