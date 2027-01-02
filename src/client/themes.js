/* One vocabulary for the public discovery, room directory and local round tables. */
(function(root){
 const catalog=[
  ['music','Musique','Sur la même fréquence','Imaginez votre première danse à deux. Qui choisit le morceau ?','music','Musique'],
  ['nearby','À proximité','Un bonjour à deux pas','Imaginez un dimanche à deux dans votre quartier. Radar d’essai, position facultative.','pin','Tous'],
  ['culture','Culture','Des histoires à partager','Partagez le film que vous aimeriez revoir pour la première fois.','culture','Tous'],
  ['travel','Voyages','La prochaine escale','Vous avez deux jours et un sac à dos. Choisissez votre escapade à deux.','travel','Voyages'],
  ['astrology','Astro','Sous une bonne étoile','Défendez votre signe ou amusez-vous à déjouer les clichés.','star','Tous'],
  ['sport','Sport','La bonne énergie','Proposez une activité à deux. Le défi : vous mettre d’accord sur le rythme.','sport','Sport'],
  ['profession','Univers pro','Au-delà des projets','Oubliez les intitulés de poste. Racontez ce qui vous anime après le travail.','work','Tous'],
  ['random','Au hasard','La belle surprise','Pas de thème imposé. Lancez une idée de premier rendez-vous et voyez où elle vous mène.','refresh','Tous']
 ].map(([slug,label,title,description,icon,interest])=>Object.freeze({slug,label,title,description,icon,interest}));
 const paths={music:'M9 18V5l11-2v13M9 8l11-2M9 18c0 2-6 3-6 0s6-3 6 0m11-2c0 2-6 3-6 0s6-3 6 0',pin:'M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',culture:'M3 4h6l3 2 3-2h6v15h-6l-3 2-3-2H3ZM12 6v15',travel:'m3 10 7 1 6-8 3 1-4 8 5 3-1 2-6-2-4 6-2-1 2-7-6-1Z',star:'m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',sport:'M6 3v18M3 7h6M3 17h6M18 3v18M15 7h6M15 17h6M9 12h6',work:'M8 7V3h8v4M3 7h18v14H3ZM3 12l9 4 9-4M12 13v5',clock:'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',people:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 8 0 0 1 16 0v2',audio:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8',video:'M3 5h12v14H3ZM15 10l7-4v12l-7-4',heart:'M12 21S2 15 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 7-10 13-10 13',plus:'M12 4v16M4 12h16',refresh:'M20 7V2l-3 3a9 9 0 1 0 3 12M20 7h-5',info:'M12 11v7M12 7v1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',arrow:'M5 12h14m-6-6 6 6-6 6',filter:'M4 6h16M7 12h10M10 18h4',credit:'M3 5h18v14H3ZM16 12h5M7 9h3'};
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const get=slug=>catalog.find(t=>t.slug===slug)||catalog[0];
 const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${paths[name]||paths.info}"/></svg>`;
 function hint(name,label,value=''){return `<button type="button" class="ui-hint" data-tip="${escape(label)}" aria-label="${escape(label)}">${icon(name)}${value!==''?'<span aria-hidden="true">'+escape(value)+'</span>':''}</button>`}
 // A single visual signature follows each room from discovery to the conversation.
 const signatures={
 music:['Soul ou électro ?','M9 18V6l10-2v12M9 9l10-2M9 17c0 4-6 5-6 2s6-5 6-2Zm10-2c0 4-6 5-6 2s6-5 6-2Z'],
 nearby:['Terrasse ou balade ?','M20 12a8 8 0 1 1-8-8M16 12a4 4 0 1 1-4-4m0 4 8-8m-2 3h.1'],
 culture:['Ciné ou musée ?','M3 6q5-2 9 1 4-3 9-1v13q-5-2-9 1-4-3-9-1Zm9 1v13M6 10l3 1m6 0 3-1'],
 travel:['Mer ou montagne ?','M4 7l5-2 6 2 5-2v13l-5 2-6-2-5 2Zm5-2v13m6-11v13'],
 astrology:['Hasard ou destin ?','m3 16 5-8 7 4 5-8M5 16a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm5-8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm7 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm5-8a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'],
 sport:['Danse ou course ?','m3 14 4-8 4 4-1 2 4 3 5 1 2 2v2H3Zm7-2 2-2m0 4 2-2M3 17l6 1'],
 profession:['Après le boulot ?',paths.work],
 random:['On improvise ?','M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 4-3 5-5m2-4c2-3 3-3 5-3h3m-3-3 3 3-3 3']
 };
 function badge(slug){const key=get(slug).slug;return '<span class="vibe-badge theme-'+key+'" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="'+signatures[key][1]+'"/></svg></span>'}
 function signatureHeading(slug,title,subtitle){return badge(slug)+'<span class="vibe-heading"><strong>'+escape(title)+'</strong><small>'+escape(subtitle)+'</small></span><span class="vibe-chevron" aria-hidden="true"></span>'}
 // Miniature line landscapes: decorative, with no external asset or member data.
 const landscapes={
  music:'<circle cx="80" cy="36" r="27"/><circle cx="80" cy="36" r="21"/><circle cx="80" cy="36" r="15"/><circle cx="80" cy="36" r="6"/><path d="M117 6v15l-15 13-5-3M9 31v6m5-12v17m5-23v29m5-23v17m5-11v7"/>',
  nearby:'<circle cx="102" cy="38" r="29"/><circle cx="102" cy="38" r="19"/><circle cx="102" cy="38" r="9"/><path d="m102 38 20-21M4 15l20 5 9-12 20 5m-43 27 19-6 23 5"/><circle cx="117" cy="27" r="3"/>',
  culture:'<path d="M8 41h64M13 39V15h7v24m4 0V9h8v30m4 0V17h7v22m7-23 6-2 9 23-6 2zM82 12h35v28H82zM86 16h27v20H86z"/><path d="m88 32 8-9 6 5 4-3 5 7"/>',
  travel:'<path d="m3 12 27-6 24 9 25-8 32 6 14-4m-95-3v37l24 5V15m25-8v35l32 6V13"/><path stroke-dasharray="3 4" d="M10 32q16-17 37-4t48-5"/><circle cx="96" cy="22" r="3"/>',
  astrology:'<path d="m8 36 22-16 20 9 24-17 28 8 15-13"/><circle cx="30" cy="20" r="3"/><circle cx="50" cy="29" r="2"/><circle cx="74" cy="12" r="3"/><circle cx="102" cy="20" r="2"/><path d="m97 33 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
  sport:'<path d="M-3 40h68c18 0 18-27 37-27h26M-3 34h65c18 0 18-27 37-27h29M-3 46h71c18 0 18-27 37-27h23M12 21l9-10 9 10 10-14 11 15"/>',
  profession:'<path d="M8 35h24l17-20h21l17 18h31M32 35l17 8h23l15-10M53 9h13v11H53zM91 27h15v12H91z"/><circle cx="18" cy="35" r="4"/><circle cx="62" cy="43" r="3"/>',
  random:'<path stroke-dasharray="3 4" d="M2 29q18-20 35-1t30-6 34 5 25-10"/><g transform="rotate(-14 57 21)"><rect x="45" y="9" width="24" height="24" rx="5"/><circle cx="51" cy="15" r="1"/><circle cx="57" cy="21" r="1"/><circle cx="63" cy="27" r="1"/></g>'
 };
 function landscape(slug){return '<svg class="vibe-landscape" viewBox="0 0 128 50" aria-hidden="true" focusable="false">'+landscapes[get(slug).slug]+'</svg>'}
 // Small home illustrations use the theme ink and keep the labels as the accessible name.
 const barArt={
  music:'<circle cx="60" cy="33" r="26" fill="#362541"/><circle cx="60" cy="33" r="21" stroke="#996483"/><circle cx="60" cy="33" r="17" stroke="#754865"/><circle cx="60" cy="33" r="11" fill="#ff9caa"/><circle cx="60" cy="33" r="3" fill="#fff5db"/><path d="M75 41V18l22-5v21" stroke-width="4"/><path d="M75 24l21-5" stroke-width="3"/><g fill="#ffcb80"><ellipse cx="70" cy="42" rx="6" ry="5"/><ellipse cx="92" cy="35" rx="6" ry="5"/></g>',
  nearby:'<path d="M38 17q-7-5 0-10m11 10q-6-4 0-9m32 9q-6-5 0-10"/><path d="M36 28C12 18 24 48 39 40m50-12c24-10 12 20-3 12" stroke-width="4"/><path d="M31 23h34q0 26-17 26T31 23" fill="#ffbc91"/><path d="M60 23h34q0 26-17 26T60 23" fill="#fff9dc"/><path d="M26 50h74l-7 5H34Z" fill="#80b59f"/><path d="M62 15c-10-6-3-11 0-7 4-4 10 1 0 7" stroke="none" fill="#cc534e"/>',
  culture:'<g transform="rotate(-7 63 36)"><rect x="36" y="23" width="56" height="33" rx="4" fill="#e68766"/><path d="M36 23h56v8H36zm0 0-2-8 54-8 2 8Z" fill="#fff5d8"/><path d="m43 23 7 8m7-8 7 8m7-8 7 8m7-8 6 7M43 14l-5 8m20-10-5 8m20-10-5 8m20-10-5 8" stroke-width="4"/><path d="M59 36v15l13-8Z" fill="#fff5d8"/></g>',
  travel:'<circle cx="77" cy="32" r="23" fill="#ffb28d" stroke="none"/><path d="M16 48Q40 65 49 37" stroke-dasharray="3 4"/><path d="m29 23 70-13-37 47-7-22Z" fill="#fff9e9"/><path d="M55 35 99 10 65 39l-3 18Z" fill="#83cacf"/><path d="M65 39 99 10 82 48Z" fill="#c6ece7"/>',
  astrology:'<circle cx="64" cy="32" r="28" fill="#55437d" stroke="none"/><path d="M68 10a22 22 0 1 0 17 33Q50 46 68 10" fill="#ffe1a1"/><path d="M80 10q0 13 12 13-12 0-12 13 0-13-12-13 12 0 12-13" fill="#fff4d5"/><ellipse cx="64" cy="33" rx="43" ry="10" transform="rotate(-20 64 33)" stroke="#d09cba"/><circle cx="35" cy="51" r="4" fill="#ffb5ad"/>',
  sport:'<path d="M22 22h28M11 33h26M26 44h22"/><g transform="rotate(32 68 32)"><circle cx="68" cy="32" r="25" fill="#e1e885"/><path d="M51 15q21 17 0 34m34-34Q64 32 85 49" stroke="#fffdf3" stroke-width="4"/></g>',
  profession:'<g transform="rotate(6 64 34)"><path d="M54 19V9h20v10" stroke-width="4"/><rect x="34" y="17" width="60" height="38" rx="6" fill="#889ec9"/><path d="M34 30V20q0-3 5-3h50q5 0 5 4v9q-28 15-60 0" fill="#bedcf3"/><rect x="59" y="32" width="10" height="10" rx="2" fill="#ffd28b"/></g>',
  random:'<g transform="rotate(-16 51 30)"><rect x="32" y="11" width="38" height="38" rx="8" fill="#fff7df"/><path d="M51 40c-23-14-6-25 0-16 7-9 23 2 0 16" fill="#fb8b99"/></g><g transform="rotate(14 81 39)"><rect x="65" y="23" width="32" height="32" rx="7" fill="#ffb5ab"/><path d="M73 31h.1M81 39h.1M89 47h.1" stroke-width="5"/></g>'
 };
 function barIllustration(slug){
  return `<svg class="bar-art" viewBox="0 0 128 66" aria-hidden="true" focusable="false" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
   <ellipse cx="64" cy="59" rx="32" ry="3" fill="currentColor" opacity=".12" stroke="none"/>
   <path d="M23 7v10m-5-5h10m77 32v8m-4-4h8" opacity=".7"/>
   ${barArt[slug]}
  </svg>`;
 }
 // Local conversation starters. No member data, affinity score or message.
 // Two complementary roles, played by voice. Never send a choice or a new signal.
 const duets={
  music:['La face cachée',
   ['Le blind test','Décris un clip sans nommer le morceau ni l’artiste.','Devine le clip. Tu peux demander l’époque et un indice de plus.'],
   ['La dédicace','Invente une occasion à fêter ensemble.','Choisis un titre pour cette fête et raconte pourquoi.'],
   ['Le dernier slow','Quel titre garderais-tu pour la dernière danse ?','Invente la première phrase que tu dirais en invitant l’autre à danser.']],
  nearby:['Une heure à deux',
   ['Le rendez-vous','Propose un décor public : parc, marché ou terrasse.','Tu as dix euros pour surprendre ton duo dans ce décor. Tu fais quoi ?'],
   ['Le détour','Invente un arrêt surprise sur le chemin du retour.','Choisis un trajet à pied, à vélo ou en bateau. Où faites-vous escale ?'],
   ['Plan pluie','La pluie commence. Trouve un abri insolite pour deux.','Imagine une activité à deux sous cet abri, sans téléphone.']],
  culture:['Moteur, action !',
   ['La rencontre','Commence par « Je crois que vous avez ma valise… ».','Réponds comme si cette valise cachait un secret.'],
   ['Le doublage','Décris une scène de film sans ses dialogues.','Prête ta voix au personnage principal. Fais-en une comédie.'],
   ['Le générique','Invente le titre du film de votre rencontre.','Présente ce film en une phrase, comme dans une bande-annonce.']],
  travel:['Escale mystère',
   ['La destination','Fais deviner une ville avec trois indices : un plat, un son, une couleur.','Devine la ville. Si tu hésites, demande un indice sur la météo.'],
   ['Bagage cabine','On part sans valise. Choisis deux objets indispensables.','Ajoute un seul objet complètement inutile et défends ton choix.'],
   ['Carte postale','Termine la carte postale par une promesse pour demain.','Commence par « On ne pensait pas finir la journée ici… ».']],
  astrology:['Entre les étoiles',
   ['Mon signe secret','Décris deux de tes qualités et un petit défaut sans donner ton signe.','Tente de deviner son signe. Quel indice t’a mis sur la piste ?'],
   ['À ton tour','Devine son signe à partir de sa façon de gérer les imprévus.','Un train raté et quatre heures devant toi : comment réagis-tu ?'],
   ['Notre constellation','Invente une constellation qui vous ressemble.','Donne un nom à cette constellation et raconte sa légende.']],
  sport:['Chacun son tempo',
   ['Le rythme','Tape un rythme de quatre temps dans tes mains.','Reproduis le rythme puis ajoute un temps. À vous de continuer !'],
   ['La finale','Commente sa victoire comme à la radio.','Choisis une discipline insolite dans laquelle tu viens de gagner la finale.'],
   ['Notre équipe','Trouve un nom pour votre équipe de deux.','Invente votre cri de victoire, même à voix basse.']],
  profession:['Après le boulot',
   ['Métier mystère','Décris un métier de rêve en trois verbes, sans le nommer.','Devine le métier. Tu peux demander quel outil sert le plus.'],
   ['Le pitch','Choisis un objet banal près de toi.','Vends cet objet en quinze secondes comme une invention révolutionnaire.'],
   ['Associés','Imagine ce que vous pourriez créer avec vos deux talents.','Choisis un talent que tu aimerais apporter à un projet commun.']],
  random:['Le duo improbable',
   ['Deux vérités','Dis trois choses anodines sur toi, dont une inventée.','Repère le mensonge. Une seule question avant de trancher !'],
   ['Le mot secret','Fais deviner « parapluie » sans dire pluie, eau ni abri.','Devine l’objet. Tu peux poser trois questions fermées.'],
   ['Et ensuite ?','Commence par « À minuit, le téléphone a sonné… ».','Poursuis par « Au bout du fil, c’était… ». Inventez la suite à tour de rôle.']]
 };
 function duetGame(slug,host){
  const key=get(slug).slug,[title,...steps]=duets[key];
  const game=document.createElement('details');
  game.className='duet-game';game.setAttribute('name','duet-panels');
  game.innerHTML=`<summary>${badge(key)}${escape(title)}</summary>
   <div class="game-cue"><div aria-live="polite" aria-atomic="true"><b></b><p></p></div>
   <div role="group" aria-label="Choisissez le même numéro à voix haute"></div></div>`;
  const group=game.querySelector('[role=group]');
  function select(index){
   const step=steps[index];
   game.querySelector('b').textContent=(index+1)+' · '+step[0];
   game.querySelector('p').textContent=step[host?1:2];
   Array.from(group.children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  }
  steps.forEach(([label],i)=>{
   const button=document.createElement('button');
   button.type='button';button.textContent=i+1;button.setAttribute('aria-label',(i+1)+' · '+label);
   button.onclick=()=>select(i);group.append(button);
  });
  group.insertAdjacentHTML('beforebegin','<div class="game-tip">Choisissez le même numéro à voix haute.</div>');
  select(0);
  return game;
 }
 const starters={
  music:['La face B','Un morceau pour…',
   ['Le premier regard','Quelle chanson démarre au moment où nos regards se croisent ?'],
   ['La route','Tu prends le volant, je choisis la musique. Quel titre est interdit ?'],
   ['La dernière danse','Le DJ te laisse finir la soirée. Tu passes quoi ?']],
  nearby:['À deux pas','Une heure devant nous. On fait quoi ?',
   ['En terrasse','Tu commandes toujours la même chose ou tu me laisses choisir ?'],
   ['En balade','On se perd à pied dans une ville inconnue. Qu’est-ce qui te fait ralentir ?'],
   ['Au marché','On a dix euros pour improviser un pique-nique. Tu prends quoi ?']],
  culture:['Le générique','Notre rencontre serait plutôt…',
   ['Une comédie','Quelle maladresse rendrait notre premier rendez-vous mémorable ?'],
   ['Un polar','Quel objet dans ton sac donnerait une fausse piste sur toi ?'],
   ['Un roman','Tu donnerais quel titre au chapitre que tu vis en ce moment ?']],
  travel:['Escale surprise','Deux billets, départ demain…',
   ['Lisbonne','On a raté le dernier tram. Tu préfères marcher ou trouver une terrasse ?'],
   ['Tokyo','On entre dans un minuscule restaurant sans comprendre le menu. Comment tu choisis ?'],
   ['Reykjavík','On attend une aurore qui ne vient pas. Tu me racontes quelle aventure ?']],
  astrology:['Devine mon signe','Un indice sans révéler ton signe ?',
   ['Mon caractère','Quel cliché sur ton signe te fait rire parce qu’il est un peu trop vrai ?'],
   ['Mon intuition','La dernière fois que tu as suivi ton intuition, ça a donné quoi ?'],
   ['Mes contraires','Quel trait de caractère chez ton opposé te plaît en secret ?']],
  sport:['Le défi en duo','On forme une équipe pour…',
   ['Danser','Tu dois m’apprendre un seul pas. Tu me montres lequel ?'],
   ['Randonner','Une montée difficile : tu me motives avec une blague ou une récompense au sommet ?'],
   ['Jouer','Quel jeu te transforme en adversaire redoutable en deux minutes ?']],
  profession:['Après le boulot','Et si on échangeait nos vies ?',
   ['Une journée','Quel moment de ta journée tu voudrais me faire vivre ?'],
   ['Un talent','Si on échangeait un savoir-faire chacun, tu m’apprendrais quoi ?'],
   ['Un rêve','Sans contrainte de salaire, quel métier tu essaierais juste pour le plaisir ?']],
  random:['Le tirage surprise','Choisis une carte à retourner.',
   ['Carte 1','Tu peux revivre une seule journée ordinaire. Laquelle ?'],
   ['Carte 2','Quelle petite bizarrerie chez quelqu’un te fait tout de suite sourire ?'],
   ['Carte 3','On invente une tradition rien qu’à nous. Par quoi on commence ?']]
 };
 function conversationCard(slug){
  const key=get(slug).slug,[title,prompt,...options]=starters[key];
  const questions=key==='random'?shuffle(options.map(row=>row[1])):options.map(row=>row[1]);
  const card=document.createElement('div');
  card.className='lobby-starter theme-'+key;
  card.innerHTML=`<div class="starter-scene">${barIllustration(key)}<div><span>${escape(title)}</span><strong aria-live="polite" aria-atomic="true"></strong></div></div>
   <div class="starter-options" role="group" aria-label="Idées de conversation · choix privé"></div>`;
  const line=card.querySelector('strong'),group=card.lastElementChild;
  line.textContent=prompt;
  let current=-1;
  options.forEach(([label],index)=>{
   const button=document.createElement('button');
   button.type='button';button.textContent=label;button.setAttribute('aria-pressed','false');
   button.onclick=()=>{
    current=current===index?-1:index;
    line.textContent=current<0?prompt:questions[current];
    Array.from(group.children).forEach((item,i)=>item.setAttribute('aria-pressed',String(i===current)));
   };
   group.append(button);
  });
  return card;
 }
 function tiles(action,selected='',items=catalog){return `<div class="theme-tiles" aria-label="Thèmes des tables rondes">${items.map(t=>`<button type="button" class="theme-tile theme-${t.slug}" data-theme="${t.slug}" aria-pressed="${t.slug===selected}" data-tip="${escape(t.description)}"><span class="vibe-cover">${barIllustration(t.slug)}</span><span class="vibe-heading"><strong>${escape(t.label)}</strong><small>${escape(signatures[t.slug][0])}</small></span><span class="theme-tile-arrow" aria-hidden="true">↗</span></button>`).join('')}</div>`}
 function bindTiles(host,listener){
  if(!host||typeof listener!=='function')return;
  host.querySelectorAll('.theme-tiles [data-theme]').forEach(button=>{
   if(button.dataset.themeBound==='true')return;
   button.dataset.themeBound='true';
   button.addEventListener('click',()=>{
    if(!button.isConnected||!host.contains(button)||button.disabled||button.closest('[hidden],[inert]'))return;
    listener(button.dataset.theme);
   });
  });
 }
 const ambiances={
 music:{name:'Le vinyle rose',accent:'#995577',floor:'#f5e3ec',wall:'#ba9fcf',prop:'vinyl',questions:['Quelle sera la musique de votre mariage et pourquoi ?','La chanson qui vous donne immédiatement le sourire ?','Quel concert aimeriez-vous vivre à deux ?','Votre playlist idéale pour un premier rendez-vous ?'],date:'Imaginer ensemble un concert ou un café musical.',link:['Explorer Radio France','https://www.radiofrance.fr/']},
 nearby:{name:'La terrasse du quartier',accent:'#427c69',floor:'#e4eee0',wall:'#a7c6b1',prop:'plant',questions:['Votre petit bonheur du dimanche ?','Un lieu public où vous aimez prendre le temps ?','Balade ou café pour un premier rendez-vous ?'],date:'Choisir un lieu public, sans partager votre adresse personnelle.',link:['Trouver une idée de sortie','https://www.france.fr/fr/destination/']},
 culture:{name:'Le café des histoires',accent:'#986243',floor:'#f2e4d2',wall:'#cfb79c',prop:'books',questions:['Quel film vous a donné envie de refaire le monde ?','Un livre que vous aimeriez offrir ?','Musée, cinéma ou cuisine à deux ?'],date:'Choisir une exposition ou un film à découvrir ensemble.',link:['Explorer des œuvres','https://artsandculture.google.com/explore']},
 travel:{name:'L’escale turquoise',accent:'#317c89',floor:'#dcefeb',wall:'#9bc9cc',prop:'globe',questions:['Votre plus beau souvenir de voyage ?','Partir à l’improviste ou tout préparer ?','Mer, montagne ou ville pour une escapade à deux ?'],date:'Imaginer une petite escapade, sans réserver maintenant.',link:['Explorer des destinations','https://www.france.fr/fr/destination/']},
 astrology:{name:'Le jardin des étoiles',accent:'#7854a1',floor:'#e8e1f5',wall:'#a698cb',prop:'stars',questions:['Vous êtes plutôt intuition ou réflexion ?','Quel petit hasard a changé votre journée ?','Une qualité que vous aimez découvrir chez quelqu’un ?'],date:'Imaginer une promenade sous les étoiles. Les signes sont un jeu, pas un score de compatibilité.'},
 sport:{name:'La pause au grand air',accent:'#517749',floor:'#e7efd9',wall:'#acc38f',prop:'ball',questions:['L’activité qui vous recharge vraiment ?','En équipe ou chacun son rythme ?','Une activité douce que vous aimeriez essayer à deux ?'],date:'Proposer une balade adaptée aux envies de chacun, sans défi imposé.'},
 profession:{name:'L’atelier des possibles',accent:'#5b6f99',floor:'#e2e8f2',wall:'#a9b8d3',prop:'books',questions:['Qu’aimez-vous créer en dehors du travail ?','Un projet qui vous fait briller les yeux ?','Quelle place donnez-vous au temps à deux ?'],date:'Se découvrir au-delà du métier, autour d’un café.'},
 random:{name:'Le bar des heureux hasards',accent:'#9c607a',floor:'#f6e7d9',wall:'#d1aed1',prop:'dice',questions:['Un détail inattendu qui vous fait craquer ?','Votre idée d’un premier rendez-vous spontané ?','Quelle passion aimeriez-vous faire découvrir ?','Qu’est-ce qui vous fait vous sentir bien avec quelqu’un ?'],date:'Tirer une question, puis inventer votre propre idée de rendez-vous.'}
 };
 const preferenceTitles={
  music:'Mes goûts musicaux',nearby:'Autour de moi',culture:'Notre prochaine sortie',
  travel:'Mon passeport voyage',astrology:'Affinités astro',sport:'Mon binôme sportif',
  profession:'Nos projets en commun',random:'Un rendez-vous surprise'
 };
 // ISO 3166-1: destination choices, never a guess at nationality.
 const regions=new Intl.DisplayNames(['fr'],{type:'region'});
 const countryCodes=('FR IT ES PT GR MA SN JP KR TH ID CA US MX BR AU '+'AW AF AO AI AX AL AD AE AR AM AS AQ TF AG AU AT AZ BI BE BJ BQ BF BD BG BH BS BA BL BY BZ BM BO BR BB BN BT BV BW CF CA CC CH CL CN CI CM CD CG CK CO KM CV CR CU CW CX KY CY CZ DE DJ DM DK DO DZ EC EG ER EH ES EE ET FI FJ FK FR FO FM GA GB GE GG GH GI GN GP GM GW GQ GR GD GL GT GF GU GY HK HM HN HR HT HU ID IM IN IO IE IR IQ IS IL IT JM JE JO JP KZ KE KG KH KI KN KR KW LA LB LR LY LC LI LK LS LT LU LV MO MF MA MC MD MG MV MX MH MK ML MT MM ME MN MP MZ MR MS MQ MU MW MY YT NA NC NE NF NG NI NU NL NO NP NR NZ OM PK PA PN PE PH PW PG PL PR KP PT PY PS PF QA RE RO RU RW SA SD SN SG GS SH SJ SB SL SV SM SO PM RS SS ST SR SK SI SE SZ SX SC SY TC TD TG TH TJ TK TM TL TO TT TN TR TV TW TZ UG UA UM UY US UZ VA VC VE VG VI VN VU WF WS YE ZA ZM ZW').split(' ');
 const countries=[...new Set(countryCodes)].map(code=>({code,name:regions.of(code),flag:String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0)))}));
 countries.splice(16,Infinity,...countries.slice(16).sort((a,b)=>a.name.localeCompare(b.name,'fr')));
 const preferenceFields={
  music:[['Mes styles',['Pop','Rap / R&B','Électro','Rock','Jazz / Soul','Classique']],['À deux',['Concert','Festival','Karaoké','Blind test']]],
  nearby:[['Une sortie à deux',['Café','Balade','Restaurant','Exposition','Marché']]],
  culture:[['De quoi parler ?',['Cinéma','Livres','Musées','Cuisine','Théâtre','Jeux']]],
  travel:[['Pays à découvrir',countries.map(c=>c.name)],['Sur place',['Improviser','Planifier','Prendre le temps','Partir à l’aventure']]],
  astrology:[['Mon signe',['Bélier','Taureau','Gémeaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons']]],
  sport:[['Je pratique',['Marche','Course à pied','Vélo','Natation','Danse','Yoga','Musculation','Football','Basket','Tennis','Padel','Escalade','Boxe','Arts martiaux','Randonnée','Ski']]],
  profession:[['J’aime surtout',['Créer','Entreprendre','Aider','Transmettre','Résoudre','Explorer']]],
  random:[['Pour une première sortie',['Café','Balade','Sortie culturelle','Activité à deux','Dîner','Pique-nique']]]
 };
 // Twelve engraved zodiac emblems; array order follows the named choices.
 const zodiacPaths=['M16 25V14C15 4 4 4 5 13c1 4 5 4 6 1M16 14C17 4 28 4 27 13c-1 4-5 4-6 1','M6 5q2 8 10 8t10-8M23 20a7 7 0 1 1-14 0 7 7 0 1 1 14 0','M6 6q10 5 20 0M6 26q10-5 20 0M12 9v14m8-14v14','M5 15Q10 3 26 9M27 17Q22 29 6 23M13 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0m14 4a4 4 0 1 1-8 0 4 4 0 1 1 8 0','M11 19a4 4 0 1 1-8 0 4 4 0 1 1 8 0M10 16C2 1 26 1 21 15S18 30 27 23','M4 23V9q3-5 6 0v13-13q3-5 6 0v13-12q4-6 7 1c3 7-1 12-6 15m-1-12q0 10 10 13','M5 24h22M5 19h8c-8-7-2-14 3-14s11 7 3 14h8','M4 22V9q3-5 6 0v13-13q3-5 6 0v11q0 6 10 3m-4-4 5 4-4 4','M6 26 25 7M15 7h10v10M8 16l8 8','M3 9q5-6 7 3l2 9 5-15q2 9 2 15c0 8 11 4 8-2s-10-2-15 7','M3 15l6-6 4 4 6-6 4 4 6-6M3 24l6-6 4 4 6-6 4 4 6-6','M7 5q13 11 0 22M25 5q-13 11 0 22M7 16h18'];
 function zodiacArt(i){return `<svg class="zodiac-art" aria-hidden="true" focusable="false" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#efe4f4"/><circle cx="20" cy="20" r="16.5" fill="none" stroke="#cab0d0" stroke-dasharray="1 3"/><path transform="translate(4 4)" d="${zodiacPaths[i]}" fill="none" stroke="#67436e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
 const signs=preferenceFields.astrology[0][1];
 const menus={astrology:['signFilter','Filtrer par signe',['Affinités par élément','Duo 80 % et plus',...signs]],sport:['duo','À essayer à deux',preferenceFields.sport[0][1]],profession:['sector','Mon secteur',['Arts et culture','Santé','Éducation','Tech','Commerce','Artisanat','Industrie','Services','Autre']]};
 function extraMenu(slug){const m=menus[slug];return m?'<label>'+m[1]+'<select data-detail="'+m[0]+'"><option value="">Sans préférence</option>'+m[2].map(v=>'<option value="'+escape(v)+'">'+escape(v)+'</option>').join('')+'</select></label>':''}
 function demoIndex(id){return Number(/^demo-(\d+)$/.exec(id)?.[1]??-1)}
 // Playful sun-sign wheel. Opposite signs share the same score in either direction.
 function astroScore(a,b){
  const i=signs.indexOf(a),j=signs.indexOf(b);
  if(i<0||j<0)return null;
  const gap=Math.abs(i-j);return [86,58,84,64,92,55,78][Math.min(gap,12-gap)]
 }
 function astroAllows(id,prefs){
  const filter=prefs?.details?.signFilter;if(!filter)return true;
  const n=demoIndex(id);if(n<0)return false;
  const peer=signs[n%12],own=prefs?.choices?.[0]?.[0];
  if(filter==='Duo 80 % et plus')return astroScore(own,peer)>=80;
  if(filter==='Affinités par élément')return signs.includes(own)&&signs.indexOf(own)%4===n%4;
  return peer===filter
 }
 // Fixed fictional picks, independent of the visitor's choices. Never use native IDs.
 function sharedPick(slug,prefs,id){
  const n=demoIndex(id),choices=prefs?.choices?.[0]||[];
  if(n<0||!['travel','culture','sport','profession','random','music','nearby'].includes(slug))return '';
  const options=preferenceFields[slug][0][1];
  const picks=slug==='travel'?[n%16,(n+5)%16,16+n%233,16+(n*31+75)%233]:
   [n%options.length,(n+1+Math.floor(n/options.length)%(options.length-1))%options.length];
  return choices.find(value=>picks.some(i=>options[i]===value))||''
 }
 function themeAllows(slug,prefs,id){
  if(slug==='astrology')return astroAllows(id,prefs);
  if(!['travel','culture','sport','profession','random','music','nearby'].includes(slug)||!prefs?.choices?.[0]?.length)return true;
  return !!sharedPick(slug,prefs,id)
 }
 function zodiacPair(prefs,id){
  const n=demoIndex(id),own=prefs?.choices?.[0]?.[0],peer=signs[n%12];
  const score=astroScore(own,peer);
  return score===null?null:{own,peer,score}
 }
 function affinityLabel(slug,prefs,id){
  if(slug!=='astrology')return sharedPick(slug,prefs,id);
  const n=demoIndex(id);if(n<0)return '';
  const {peer,score}=zodiacPair(prefs,id)||{score:null};
  return score===null?'':peer+' · '+score+' % (jeu)'
 }
 function themeMoment(theme,prefs,id){
  const n=Math.max(0,demoIndex(id)),d=prefs?.details||{};
  const pick=list=>list?.length?list[n%list.length]:'';
  const shared=sharedPick(theme,prefs,id),first=shared||pick(prefs?.choices?.[0]),second=pick(prefs?.choices?.[1]);
  const destination=[shared||first,d.otherCountries].filter(Boolean).join(" · "),sport=shared||d.duo||d.otherSports||first;
  const questions={
   music:second?second+' à deux : quel morceau vous ferait chanter ensemble ?':first?'Vous me faites découvrir le style « '+first+' ». Par quel morceau commencez-vous ?':'Quelle sera la musique de votre mariage et pourquoi ?',
   culture:first?({Cinéma:'Quel film aimeriez-vous revoir pour la première fois ?',Livres:'Quel livre offririez-vous à quelqu’un que vous venez de rencontrer ?',Musées:'Une expo après la fermeture : laquelle choisissez-vous ?',Cuisine:'Quel plat vous rappelle votre enfance ?',Théâtre:'Vous montez sur scène ensemble : comédie ou drame ?',Jeux:'Vous jouez en équipe ou en duel ?'})[first]:'On échange un coup de cœur : un film, un livre ou une expo ?',
   travel:(destination?'Destination : '+destination+'. ':'')+(second?second+' : à quoi ressemble votre premier jour ?':destination?'Que fait-on le premier jour ?':'Vous avez deux billets : quelle destination choisissez-vous ?'),
   sport:sport?'Au programme : '+sport+'. Comment me donneriez-vous envie de vous suivre ?':'Quel sport aimeriez-vous essayer à deux ?',
   profession:first?first+' : quel projet vous a donné le plus de plaisir ?':d.sector?'Dans votre secteur ('+d.sector+'), qu’est-ce qui surprend le plus les gens ?':'Si je vous suivais au travail une journée, que découvrirais-je ?',
   astrology:'Votre rencontre fictive a choisi le signe '+signs[n%12]+'. Vous reconnaissez-vous dans votre propre signe ?',
   nearby:first?first+' dans le quartier : où iriez-vous pour un premier rendez-vous ?':'À deux pas de chez vous, où iriez-vous pour un premier café ?',
   random:first?first+' à deux : quelle surprise rendrait ce moment inoubliable ?':pick(ambiances.random.questions)
  };
  return {question:questions[theme]};
 }
 const shortText=(v,n=80)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
 function spotifyPlaylist(value){try{const u=new URL(shortText(value,500));if(u.protocol!=='https:'||u.hostname!=='open.spotify.com'||u.port||u.username||u.password||!/^\/(?:intl-[a-z]{2}\/)?playlist\/[A-Za-z0-9]{22}\/?$/.test(u.pathname))return '';return 'https://open.spotify.com/playlist/'+u.pathname.split('/').filter(Boolean).at(-1)}catch{return ''}}
 const choiceLimit=(slug,i)=>slug==='astrology'&&i===0?1:3;
 function cleanPreferences(slug,raw={}){if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={};slug=get(slug).slug;const fields=preferenceFields[slug],details={};
 const menu=menus[slug];if(menu&&menu[2].includes(raw.details?.[menu[0]]))details[menu[0]]=raw.details[menu[0]];
 if(slug==='nearby'){const n=Number(raw.details?.radiusKm);details.radiusKm=[5,20,100].includes(n)?n:20}
 if(slug==='travel')details.otherCountries=shortText(raw.details?.otherCountries,120);
 if(slug==='sport')details.otherSports=shortText(raw.details?.otherSports,120);
 if(slug==='profession')details.job=shortText(raw.details?.job);
 return{choices:fields.map(([,options],i)=>[...new Set(Array.isArray(raw.choices?.[i])?raw.choices[i]:[])].filter(x=>options.includes(x)).slice(0,choiceLimit(slug,i))),details}}
 function extraFields(slug){
  if(slug==='nearby')return '<label>Rayon de recherche<select data-detail="radiusKm">'+[5,20,100].map(n=>'<option value="'+n+'">'+n+' km</option>').join('')+'</select></label><p>Votre position reste sur cet appareil. Les lieux des profils sont fictifs.</p><button type="button" class="secondary" data-nearby-locate>Utiliser ma position</button><button type="button" class="text-button" data-nearby-clear hidden>Oublier ma position</button><p role="status" data-nearby-status>Position requise pour ce salon.</p>';
  const custom={
   travel:['otherCountries','Une ville à évoquer en duo (hors filtre)','Kyoto, Dakar…',120],
   sport:['otherSports','Autre sport','Surf, escrime…',120],
   profession:['job','Mon métier','Sans préciser l’employeur',80]
  }[slug];
  if(!custom)return '';
  const [key,label,hint,limit]=custom;
  return '<label>'+label+'<input type="text" data-detail="'+key+'" maxlength="'+limit+'" placeholder="'+hint+'" autocomplete="off"></label>';
 }
 function musicPicker(){
  return `<details class="vibe-spotify">
   <summary><i class="song-vinyl" aria-hidden="true"></i><span class="song-title"><strong data-song-title>Mon morceau</strong><small data-song-by>Choisir sur Spotify · facultatif</small></span><span class="vibe-chevron" aria-hidden="true"></span></summary>
   <div class="song-picker">
    <small>Le lecteur Spotify affichera d’abord le favori du partenaire, puis votre titre sur demande.</small>
    <div data-spotify-manual-card></div>
    <div class="song-sources"><button type="button" class="secondary" data-spotify-load aria-haspopup="dialog" aria-expanded="false">Mes titres aimés <span aria-hidden="true">⌄</span></button><button type="button" class="secondary" data-song-link aria-expanded="false">Coller un lien</button></div>
    <button type="button" class="text-button" data-song-device>Choisir un fichier audio sur cet appareil</button>
    <input type="file" accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm" data-song-file hidden>
    <div data-song-entry hidden><label>Lien Spotify · morceau ou playlist<input type="url" autocomplete="off" maxlength="500" data-spotify-manual placeholder="https://open.spotify.com/track/…"></label><button type="button" class="secondary" data-spotify-use>Utiliser ce lien</button></div>
    <div data-spotify-actions hidden><a data-spotify-open target="_blank" rel="noopener noreferrer">Ma playlist ↗</a><button type="button" class="text-button" data-spotify-copy>Copier le lien</button><button type="button" class="text-button" data-playlist-remove>Retirer</button></div>
    <p role="status" data-spotify-status></p>
    <dialog class="song-library" aria-label="Mes titres aimés sur Spotify">
     <div class="song-library-head"><i class="song-vinyl" aria-hidden="true"></i><span class="song-title"><strong>Mes titres aimés</strong><small>Spotify · 1 morceau</small></span><button type="button" data-library-close aria-label="Fermer la liste">×</button></div>
     <p role="status" data-library-status></p>
     <button type="button" class="primary" data-spotify-connect hidden>Connecter Spotify</button>
     <div data-spotify-likes></div>
    </dialog>
    <div class="song-account"><button type="button" class="text-button" data-spotify-connect>Connecter Spotify</button><button type="button" class="text-button" data-spotify-disconnect>Déconnecter</button></div>
    <small>Jusqu’à 20 titres aimés · Spotify sur invitation. Vous pouvez aussi coller un lien.</small>
   </div>
  </details>`;
 }
 function songTitle(track){
  const copy=document.createElement('span');copy.className='song-title';
  const name=document.createElement('strong');name.textContent=track.name;copy.append(name);
  if(track.artists){const artist=document.createElement('small');artist.textContent=track.artists;copy.append(artist)}
  copy.title=[track.name,track.artists].filter(Boolean).join(' — ');
  return copy;
 }
 function stopSpotifyPlayers(root=document){for(const card of root.querySelectorAll('.spotify-track-card'))card.dispatchEvent(new Event('momento:stop-spotify'))}
 if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpotifyPlayers();else for(const card of document.querySelectorAll('.table-call-spotify .spotify-track-card'))card.dispatchEvent(new Event('momento:resume-spotify'))});
  window.addEventListener('pagehide',()=>stopSpotifyPlayers());
 }
 function spotifyTrackCard(track,inCall=false){
  const card=document.createElement('div');card.className='spotify-track-card';if(!track||!/^[A-Za-z0-9]{22}$/.test(track.id))return card;
  const url='https://open.spotify.com/track/'+track.id,title=songTitle(track),listen=document.createElement('button'),share=document.createElement('button'),status=document.createElement('small'),player=document.createElement('div'),fallback=document.createElement('a');
  const disc=document.createElement('i');disc.className='song-vinyl';disc.setAttribute('aria-hidden','true');
  player.className='spotify-inline-player';player.hidden=true;
  listen.type='button';listen.className='spotify-listen';listen.textContent='▶ Écouter';listen.setAttribute('aria-expanded','false');
  fallback.href=url;fallback.target='_blank';fallback.rel='noopener noreferrer';fallback.textContent='Spotify ↗';fallback.className='spotify-external';
  // Load a single official player on explicit request; no SDK, OAuth token,
  // audio relay, postMessage or autoplay. Removing the frame stops playback.
  const close=()=>{player.replaceChildren();player.hidden=true;listen.textContent='▶ Écouter';listen.setAttribute('aria-expanded','false')};
  card.addEventListener('momento:stop-spotify',close);
  function show(){
   if(document.hidden||!player.hidden)return;
   stopSpotifyPlayers();
   const frame=document.createElement('iframe');frame.src='https://open.spotify.com/embed/track/'+track.id;
   frame.title='Lecteur Spotify · '+title.title;frame.setAttribute('allow','encrypted-media');frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');frame.setAttribute('referrerpolicy','no-referrer');
   frame.loading='eager';frame.width='100%';frame.height=inCall?'80':'152';
   player.append(frame);player.hidden=false;listen.textContent='Fermer le lecteur';listen.setAttribute('aria-expanded','true');
  }
  if(inCall){
   show();
   card.addEventListener('momento:resume-spotify',()=>{if(card.isConnected&&!card.closest('[hidden],[inert]'))show()});
  }else listen.addEventListener('click',()=>{
   if(!card.isConnected||card.closest('[hidden],[inert]'))return;
   if(player.hidden)show();else close();
  });
  share.type='button';share.className='spotify-share';share.textContent='Partager';share.setAttribute('aria-label','Partager le lien de '+title.title);status.setAttribute('role','status');
  share.addEventListener('click',async()=>{
   if(!card.isConnected||share.disabled)return;
   share.disabled=true;status.replaceChildren();
   try{
    if(navigator.share){await navigator.share({title:title.title,url});return}
    await navigator.clipboard.writeText(url);
    if(card.isConnected)status.textContent='Lien copié.';
   }catch(e){
    if(e.name==='AbortError'||!card.isConnected)return;
    const field=document.createElement('input');field.readOnly=true;field.value=url;field.setAttribute('aria-label','Lien du morceau à copier');status.append(field);field.select();
   }finally{share.disabled=false}
  });
  card.append(disc,title,listen,share,player,fallback,status);return card;
 }
 // Open during the click, not after fetching the authorization URL. The provider
 // gets no opener. COOP may sever the window handle after leaving Momento.
 function spotifyWindow(){
  if(!window.BroadcastChannel||!window.crypto?.getRandomValues)return null;
  let channel,popup;
  try{
   const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
   channel=new BroadcastChannel('momento:spotify:'+id);
   popup=window.open('about:blank','_blank','popup,width=480,height=680');
   if(!popup){channel.close();return null}
   popup.opener=null;
   if(popup.opener)throw Error();
   popup.document.title='Spotify · Momento';
   popup.document.body.textContent='Ouverture de Spotify…';
   return {id,channel,popup};
  }catch{channel?.close();popup?.close();return null}
 }
 function bindSpotifyImport(panel,isActive,onTrack){
 let generation=0,busy=false,pending,tracks=[],selected=null;const status=panel.querySelector('[data-spotify-status]'),list=panel.querySelector('[data-spotify-likes]');const active=ticket=>panel.isConnected&&isActive()&&ticket===generation;
 async function request(path,post=false,signal,windowId){
  let r;try{r=await fetch('/api/spotify/'+path,{signal,method:post?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:post?{'X-Momento-Request':'1',...(windowId?{'X-Momento-Spotify-Window':windowId}:{})}:{}})}catch{throw Error('Connexion interrompue. Vérifiez votre réseau ou collez le lien du morceau.')}
  const data=await r.json().catch(()=>null);
  if(!r.ok||!data){let message='Service momentanément indisponible. Réessayez plus tard ou collez le lien du morceau.';
   if(data?.error==='spotify_library_forbidden')message='Spotify refuse l’accès aux titres aimés de ce compte. Vous pouvez choisir un morceau en collant son lien.';
   else if(data?.error==='spotify_reconnect')message='Reconnectez Spotify pour accéder à vos titres aimés.';
   else if(data?.error==='authentication_required')message='Reconnectez-vous à Momento, puis revenez dans le salon Musique.';
   else if(r.status===429)message='Trop de demandes. Patientez avant de réessayer ou collez le lien du morceau.';
   throw Object.assign(Error(message),{code:data?.error})
  }return data
 }
 const picker=panel.querySelector('.vibe-spotify'),manual=picker.querySelector('[data-spotify-manual]'),manualCard=picker.querySelector('[data-spotify-manual-card]');
 picker.addEventListener('toggle',()=>{if(!picker.open)stopSpotifyPlayers(picker)});
 const link=picker.querySelector('[data-song-link]'),entry=picker.querySelector('[data-song-entry]');
 const library=picker.querySelector('.song-library'),load=picker.querySelector('[data-spotify-load]');
 const notice=library.querySelector('[data-library-status]'),reconnect=library.querySelector('[data-spotify-connect]');
 let endReturn=null;
 function waitForReturn(attempt,ticket){
  const {channel}=attempt;
  const observer=new MutationObserver(()=>{if(!active(ticket))finish()});
  const timer=setTimeout(()=>finish('expired'),600000);
  function finish(result){
   if(endReturn!==finish)return;
   endReturn=null;observer.disconnect();channel.close();clearTimeout(timer);
   window.removeEventListener('pagehide',finish);
   picker.classList.remove('spotify-waiting');
   if(!active(ticket)||typeof result!=='string')return;
   const out=library.open?notice:status;
   if(result==='return'){
    out.textContent='Ouvrez vos titres aimés pour choisir un morceau.';
    if(picker.open&&!picker.closest('[hidden],[inert]')&&!document.querySelector('dialog[open]:not(.song-library)'))load.click();
   }else{
    out.textContent=result==='cancelled'?'Connexion annulée.':'Connexion interrompue. Réessayez ou collez un lien.';
    if(library.open)reconnect.hidden=false;
   }
  }
  endReturn=finish;
  for(let parent=picker.parentElement;parent;parent=parent.parentElement)observer.observe(parent,{childList:true});
  window.addEventListener('pagehide',finish);
  channel.onmessage=event=>{
   if(!['return','cancelled','failed'].includes(event.data))return;
   channel.postMessage('received');
   finish(event.data);
  };
  picker.classList.add('spotify-waiting');
  (library.open?notice:status).textContent='Validez dans Spotify, puis revenez ici.';
 }
 function openLibrary(){
  picker.open=true;status.textContent='';notice.textContent='Chargement des titres…';reconnect.hidden=true;
  const box=load.getBoundingClientRect();
  library.style.setProperty('--song-x',box.left+'px');
  library.style.setProperty('--song-y',(box.bottom+8)+'px');
  load.setAttribute('aria-expanded','true');
  if(library.showModal)library.showModal();else library.open=true;
 }
 function closeLibrary(){
  if(!library.open)return;
  endReturn?.();generation++;pending?.abort();pending=null;busy=false;
  for(const control of actions)control.disabled=false;
  if(library.close)library.close();else library.open=false;
  tracks=[];list.replaceChildren();notice.textContent='';reconnect.hidden=true;
  load.setAttribute('aria-expanded','false');load.focus({preventScroll:true});
 }
 library.querySelector('[data-library-close]').addEventListener('click',closeLibrary);
 library.addEventListener('cancel',e=>{e.preventDefault();closeLibrary()});
 library.addEventListener('click',e=>{
  if(e.target!==library)return;
  const b=library.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeLibrary();
 });
 function showEntry(open){
  entry.hidden=!open;link.setAttribute('aria-expanded',String(open));
  if(open)manual.focus();
 }
 anchorPanel(picker);
 link.addEventListener('click',()=>showEntry(entry.hidden));
 const playlist=picker.querySelector('[data-spotify-actions]'),openPlaylist=playlist.querySelector('a');
 function setPlaylist(url){
  if(url)openPlaylist.href=url;else openPlaylist.removeAttribute('href');
  playlist.hidden=!url;
 }
 playlist.querySelector('[data-playlist-remove]').addEventListener('click',()=>{setPlaylist('');status.textContent='';link.focus()});
 playlist.querySelector('[data-spotify-copy]').addEventListener('click',async()=>{
  if(busy||playlist.hidden||!panel.isConnected||!isActive())return;
  const url=openPlaylist.href,ticket=generation;
  try{
   await navigator.clipboard.writeText(url);
   if(active(ticket)&&openPlaylist.href===url)status.textContent='Lien copié.';
  }catch{
   if(active(ticket)&&openPlaylist.href===url){showEntry(true);manual.value=url;manual.select();status.textContent='Copiez le lien sélectionné.'}
  }
 });
 function clearMusic(){
  setPlaylist('');
  tracks=[];manual.value='';showEntry(false);list.replaceChildren();choose(null);status.textContent='';
 }
 function confirmTrack(track){
  closeLibrary();generation++;choose(track);manual.value='';showEntry(false);status.textContent='Morceau choisi pour l’appel.';
  picker.open=false;picker.querySelector('summary').focus();
 }
 function syncChoice(){
  for(const row of list.querySelectorAll('[data-song-id]'))row.setAttribute('aria-pressed',String(row.dataset.songId===selected?.id));
 }
 function choose(track){
  selected=track;onTrack(track);manualCard.replaceChildren();syncChoice();
  picker.querySelector('[data-song-title]').textContent=track?.name||'Mon morceau';
  picker.querySelector('[data-song-by]').textContent=track?(track.artists||'Choisi pour le salon'):'Choisir sur Spotify · facultatif';
  if(!track)return;
  const remove=document.createElement('button');remove.type='button';remove.className='text-button';remove.textContent='Retirer le morceau';
  remove.addEventListener('click',()=>{
   if(!remove.isConnected||!isActive())return;
   generation++;choose(null);status.textContent='Morceau retiré.';picker.querySelector('[data-spotify-load]').focus();
  });
  manualCard.append(track.file?songTitle(track):spotifyTrackCard(track),remove);
 }
 const fileInput=picker.querySelector('[data-song-file]');
 picker.querySelector('[data-song-device]').addEventListener('click',()=>fileInput.click());
 fileInput.addEventListener('change',()=>{
  const file=fileInput.files?.[0];fileInput.value='';
  if(!file||!panel.isConnected||!isActive())return;
  if(!['audio/mpeg','audio/mp4','audio/ogg','audio/wav','audio/webm'].includes(file.type)||!file.size||file.size>30*1024*1024){
   status.textContent='Choisissez un fichier audio compatible de 30 Mo maximum.';return;
  }
  confirmTrack({file,name:file.name,artists:'Écoute sur cet appareil uniquement'});
 });
 function render(){
  list.replaceChildren();if(!tracks.length)return;
  const search=document.createElement('input'),rows=document.createElement('div'),count=document.createElement('small');
  search.type='search';search.placeholder='Titre ou artiste';search.setAttribute('aria-label','Rechercher un titre ou un artiste');search.autocomplete='off';
  rows.className='song-results';rows.setAttribute('role','group');rows.setAttribute('aria-label','Mes titres aimés');count.setAttribute('role','status');
  const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr').trim();
  for(const t of tracks){
   const row=document.createElement('button');row.type='button';row.dataset.songId=t.id;
   row.append(songTitle(t));rows.append(row);
   row.addEventListener('click',()=>{
    if(!row.isConnected||!library.open||row.hidden||!isActive())return;
    confirmTrack(t);
   });
  }
  function filter(){
   const query=fold(search.value);let n=0;
   for(const row of rows.children){row.hidden=!fold(row.firstChild.title).includes(query);if(!row.hidden)n++}
   rows.scrollTop=0;
   count.textContent=n===0?'Aucun résultat dans vos titres aimés.':n+' titre'+(n>1?'s':'');
  }
  search.addEventListener('input',filter);
  search.addEventListener('keydown',e=>{
   if(e.isComposing||!['Enter','ArrowDown'].includes(e.key))return;
   e.preventDefault();const first=rows.querySelector('button:not([hidden])');
   if(e.key==='Enter')first?.click();else first?.focus();
  });
  rows.addEventListener('keydown',e=>{
   if(!['ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();const visible=[...rows.querySelectorAll('button:not([hidden])')],i=visible.indexOf(e.target);
   if(e.key==='ArrowUp')(visible[i-1]||search).focus();else visible[i+1]?.focus();
  });
  list.append(search,count,rows);syncChoice();filter();
  if(library.contains(document.activeElement)&&!window.matchMedia?.('(pointer:coarse)').matches)search.focus({preventScroll:true});
 }
 panel.querySelector('[data-spotify-use]').addEventListener('click',()=>{
  if(!panel.isConnected||!isActive())return;
  const url=spotifyPlaylist(manual.value);
  if(url){
   generation++;setPlaylist(url);manual.value='';showEntry(false);openPlaylist.focus();
   status.textContent='Playlist privée. Seul le morceau choisi apparaît dans l’appel.';return;
  }
  let id;try{const u=new URL(manual.value.trim());if(u.origin==='https://open.spotify.com'&&!u.username&&!u.password)id=u.pathname.match(/^\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]{22})\/?$/)?.[1]}catch{}
  if(!id){status.textContent='Utilisez un lien Spotify de morceau ou de playlist.';return}
  confirmTrack(tracks.find(t=>t.id===id)||{id,name:'Mon morceau Spotify',artists:''});
 });
 const actions=picker.querySelectorAll('[data-spotify-load],[data-spotify-connect],[data-spotify-disconnect]');
 for(const button of actions)button.addEventListener('click',async()=>{
  if(busy||!panel.isConnected||!isActive())return;
  const action=button.hasAttribute('data-spotify-load')?'likes':button.hasAttribute('data-spotify-connect')?'connect':'disconnect';
  endReturn?.();
  const attempt=action==='connect'?spotifyWindow():null;
  if(action==='likes'&&!library.open)openLibrary();
  if(action==='likes')reconnect.hidden=true;
  const feedback=library.open?notice:status;
  busy=true;const ticket=++generation;
  const controller=new AbortController();pending=controller;
  if(action==='disconnect')clearMusic();
  for(const control of actions)control.disabled=true;
  feedback.textContent=action==='likes'?'Chargement des titres…':action==='connect'?'Connexion à Spotify…':'Déconnexion…';
  try{
   const data=await request(action,action!=='likes',controller.signal,attempt?.id);
   if(!active(ticket)){attempt?.popup.close();attempt?.channel.close();return}
   if(action==='connect'){
    const u=new URL(data.url);if(u.origin!=='https://accounts.spotify.com'||u.pathname!=='/authorize'||u.username||u.password)throw Error('Adresse Spotify invalide.');
    if(!attempt){MomentoNavigation.external(u);return}
    if(attempt.popup.closed)throw Error('Fenêtre Spotify fermée. Réessayez.');
    waitForReturn(attempt,ticket);
    attempt.popup.location.replace(u.href);
   }else if(action==='disconnect'){
    status.textContent='Spotify déconnecté de cette session.';
   }else{
    const seen=new Set();tracks=[];
    for(const t of Array.isArray(data.items)?data.items.slice(0,20):[]){
     if(!t||typeof t.id!=='string'||!/^[A-Za-z0-9]{22}$/.test(t.id)||seen.has(t.id)||typeof t.name!=='string'||!t.name.trim()||typeof t.artists!=='string')continue;
     seen.add(t.id);tracks.push({id:t.id,name:t.name,artists:t.artists});
    }
    render();notice.textContent=tracks.length?'':'Aucun titre aimé disponible. Vous pouvez coller un lien.';
   }
  }catch(e){
   if(attempt){attempt.channel.close();attempt.popup.close();if(active(ticket))endReturn?.()}
   if(active(ticket)){
    feedback.textContent=e.message;
    if(library.open&&e.code==='spotify_reconnect')reconnect.hidden=false;
   }
  }finally{
   if(pending===controller){pending=null;busy=false;for(const control of actions)control.disabled=false}
  }
 });

 }
 function anchorPanel(panel){panel.addEventListener('toggle',()=>{if(!panel.open||!panel.isConnected||panel.closest('[hidden],[inert]'))return;const viewport=panel.closest('#app');if(!viewport)return;const box=panel.getBoundingClientRect(),frame=viewport.getBoundingClientRect(),space=16;if(box.top>=frame.top+space&&box.bottom<=frame.bottom-space)return;const delta=box.height>frame.height-2*space||box.top<frame.top+space?box.top-frame.top-space:box.bottom-frame.bottom+space;viewport.scrollTop+=delta})}
 function preferenceGroup(slug,[label,options],i){
  const limit=choiceLimit(slug,i),zodiac=slug==='astrology',passport=slug==='travel'&&i===0;
  const chips=options.map((option,j)=>`<label><input type="checkbox" data-group="${i}" value="${escape(option)}"><span>${zodiac?zodiacArt(j):passport?'<b aria-hidden="true">'+countries[j].flag+'</b>':''}${escape(option)}${zodiac?'<small data-score></small>':''}</span></label>`).join('');
  return `<fieldset><legend>${escape(label)}<small>${limit} max</small></legend>
   <div class="theme-preference-choices${passport?' passport-grid':''}">${chips}</div>
   ${options.length>12?'<button type="button" class="text-button" data-more aria-expanded="false">Voir tout</button>':''}</fieldset>`;
 }
 function mountPreferences(host,slug,{value={},onSave=()=>{},onTrack=()=>{},isActive=()=>true}={}){
  slug=get(slug).slug;
  const fields=preferenceFields[slug],panel=document.createElement('details');
  const ready=()=>panel.isConnected&&isActive();
  const hint=({nearby:'Radar et carte · 5, 20 ou 100 km',astrology:'Comparer les 12 signes',travel:'Choisir jusqu’à trois drapeaux',culture:'Cinéma, livres, musées…',sport:'Trouver un sport en commun',profession:'Créer, aider, entreprendre…',random:'Tirer une idée de sortie'})[slug]||'Pour lancer la conversation';
  panel.className='theme-preferences theme-'+slug;
  const extras=extraMenu(slug)+extraFields(slug);
  const controls=extras?'<div class="theme-specific-fields">'+extras+'</div>':'';
  const groups=fields.map((field,i)=>preferenceGroup(slug,field,i)).join('');
  panel.innerHTML=`<summary>${signatureHeading(slug,preferenceTitles[slug],hint)}</summary>
   <div class="theme-preferences-body">
    <div class="affinity-intro" hidden></div>
    ${slug==='nearby'?controls+groups:groups+controls}
    <p role="status"></p>
    <div class="theme-preference-actions"><small>Pour cette visite</small><button type="button" class="text-button" data-clear hidden>Effacer mes choix</button></div>
   </div>${slug==='music'?musicPicker():''}`;
  const status=panel.querySelector('.theme-preferences-body > [role=status]'),summary=panel.querySelector('summary .vibe-heading small');
  const reset=panel.querySelector('[data-clear]'),inputs=[...panel.querySelectorAll('input[data-group]')];
  const details=[...panel.querySelectorAll('[data-detail]')],sets=[...panel.querySelectorAll('fieldset')];
  const signFilter=panel.querySelector('[data-detail=signFilter]');
  const choices=()=>fields.map((_,i)=>inputs.filter(el=>el.checked&&el.dataset.group===String(i)).map(el=>el.value));
  const intro=panel.querySelector('.affinity-intro');
  const lead={travel:'Un pays en commun suffit. Les drapeaux indiquent des envies de voyage, pas des origines.',culture:'Sélectionnez les sorties que vous aimeriez partager.',sport:'Retrouvez les personnes qui pratiquent au moins un de vos sports.',profession:'Choisissez ce qui vous motive pour rencontrer des profils qui partagent cet intérêt.',random:'Choisissez une sortie ou laissez le hasard décider.',astrology:'Choisissez votre signe pour comparer les duos. Scores ludiques, sans valeur prédictive.'}[slug];
  if(lead){
   intro.hidden=false;intro.textContent=lead;
   const result=document.createElement('output');result.dataset.affinityCount='';result.hidden=true;intro.after(result);
  }
  let best;
  if(signFilter){
   best=document.createElement('button');best.type='button';best.className='astro-best';
   best.textContent='Seulement les duos à 80 % et plus';
   best.addEventListener('click',()=>{
    if(!ready()||best.hidden)return;
    signFilter.value=signFilter.value==='Duo 80 % et plus'?'':'Duo 80 % et plus';
    signFilter.dispatchEvent(new Event('change',{bubbles:true}));
   });
   sets[0].after(best);
  }
  let search;
  if(slug==='travel'){
   search=document.createElement('input');search.type='search';search.placeholder='Rechercher un pays ou territoire';search.setAttribute('aria-label',search.placeholder);
   search.className='passport-search';intro.after(search);
   search.addEventListener('input',()=>{reflect(read());panel.querySelector('.passport-grid').scrollTop=0});
  }
  if(slug==='random'){
   const draw=document.createElement('button');draw.type='button';draw.className='secondary';draw.textContent='✧ Surprenez-moi';intro.after(draw);
   draw.addEventListener('click',()=>{if(!ready())return;const pool=inputs.filter(el=>!el.checked);inputs.forEach(el=>el.checked=false);pool[Math.floor(Math.random()*pool.length)].click()});
  }
  const normalized=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  function reflect(prefs){
   const selected=prefs.choices.flat();
   for(const set of sets){
    const more=set.querySelector('[data-more]');
    if(!more)continue;
    const expanded=more.getAttribute('aria-expanded')==='true';
    const items=[...set.querySelectorAll('label')];
    const query=normalized(search?.value||'');
    items.forEach((item,j)=>item.hidden=!item.querySelector('input').checked&&(query?!normalized(item.textContent).includes(query):!expanded&&j>=6));
    more.hidden=!!query;
    if(search)status.textContent=query&&!items.some(el=>normalized(el.textContent).includes(query))?'Aucun pays trouvé.':'';
    more.textContent=expanded?'Réduire':'Voir les '+items.length+(slug==='travel'?' destinations':' sports');
   }
   if(signFilter){
    signFilter.options[1].disabled=signFilter.options[2].disabled=!selected.length;
    best.hidden=!selected.length;best.setAttribute('aria-pressed',String(signFilter.value==='Duo 80 % et plus'));
    panel.querySelectorAll('[data-score]').forEach((el,i)=>{
     const score=astroScore(selected[0],signs[i]);
     el.textContent=score===null?'':score+' %';
     if(score===null)el.removeAttribute('data-tone');else el.dataset.tone=score;
    });
   }
   const facts=Object.entries(prefs.details).filter(([key,v])=>v&&(key!=='radiusKm'||v!==20))
    .map(([key,v])=>key==='radiusKm'?v+' km':key==='signFilter'?'Filtre : '+v:v);
   const items=[...selected,...facts];
   summary.textContent=items.length?items.slice(0,2).join(' · ')+(items.length>2?'  +'+(items.length-2):''):hint;
   reset.hidden=!items.length;
  }
  function display(prefs){
   for(const input of inputs)input.checked=prefs.choices[Number(input.dataset.group)].includes(input.value);
   for(const field of details)field.value=prefs.details[field.dataset.detail]??'';
   reflect(prefs);
  }
  function read(){
   const data=Object.fromEntries(details.map(el=>[el.dataset.detail,el.value]));
   return cleanPreferences(slug,{choices:choices(),details:data});
  }
  function update(e){
   const input=e.target;
   if(!ready()||!input.matches('[data-group],[data-detail]'))return;
   status.textContent='';
   if(input.checked){
    const group=input.dataset.group,limit=choiceLimit(slug,Number(group));
    const peers=inputs.filter(el=>el!==input&&el.dataset.group===group&&el.checked);
    if(limit===1)peers.forEach(el=>el.checked=false);
    else if(peers.length>=limit){input.checked=false;status.textContent='Retirez un choix pour en ajouter un autre.';return}
   }
   if(signFilter&&!inputs.some(el=>el.checked)&&signFilter.selectedIndex>0&&signFilter.selectedIndex<=2)signFilter.value='';
   const prefs=read();reflect(prefs);onSave(prefs);
   if(input.closest('label[hidden]'))input.closest('fieldset').querySelector('[data-more]').focus();
  }
  panel.addEventListener('change',e=>{if(e.target.type!=='text')update(e)});
  panel.addEventListener('input',e=>{if(e.target.type==='text')update(e)});
  for(const more of panel.querySelectorAll('[data-more]'))more.addEventListener('click',()=>{
   more.setAttribute('aria-expanded',String(more.getAttribute('aria-expanded')!=='true'));reflect(read());
  });
  reset.addEventListener('click',()=>{
   if(!ready())return;
   if(search)search.value='';const empty=cleanPreferences(slug);display(empty);onSave(empty);status.textContent='';
   panel.querySelector('summary').focus();
  });
  display(cleanPreferences(slug,value));
  if(slug==='music')bindSpotifyImport(panel,isActive,onTrack);
  host.append(panel);anchorPanel(panel);return panel;
 }
 const ambiance=slug=>ambiances[get(slug).slug];
 function shuffle(items,random=Math.random){const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
 function mount(host,slug){const t=get(slug),a=ambiance(slug);host.dataset.roomTheme=t.slug;host.style.setProperty('--room-accent',a.accent);host.style.setProperty('--room-floor',a.floor);host.style.setProperty('--room-wall',a.wall);
 const panel=document.createElement('details');panel.className='room-connections';panel.innerHTML=`<summary>${badge(t.slug)}<span>${escape(a.name)}<small>Un point commun, un premier bonjour</small></span></summary><div class="room-connections-body"><p>Le thème ouvre la conversation. Vos envies et votre accord restent essentiels ; aucune affinité amoureuse n’est garantie.</p><blockquote aria-live="polite"></blockquote><button type="button" class="secondary">${icon('refresh')} Une autre question</button><p class="room-date-idea">${escape(a.date)}</p>${a.link?`<a href="${a.link[1]}" target="_blank" rel="noopener noreferrer">${escape(a.link[0])} ↗<small>Site externe · nouvel onglet</small></a>`:''}<small>Questions à partager oralement, sans enregistrement ni envoi automatique.</small></div>`;
 let questions=shuffle(a.questions),index=0;const quote=panel.querySelector('blockquote');quote.textContent=questions[0];panel.querySelector('button').addEventListener('click',()=>{index=(index+1)%questions.length;quote.textContent=questions[index]});host.append(panel);anchorPanel(panel);return panel;
 }
 // Stable keys shared with the visit RPC. Append only; never renumber.
 const sports='Marche|Course à pied|Vélo|Natation|Danse|Yoga|Musculation|Football|Basket|Tennis|Padel|Escalade|Boxe|Arts martiaux|Randonnée|Ski|Trail|Marathon|Athlétisme|Triathlon|Cyclisme sur route|VTT|BMX|Roller|Skateboard|Parkour|Gymnastique|Pilates|Fitness|CrossFit|Haltérophilie|Calisthenics|Stretching|Zumba|Salsa|Bachata|Hip-hop|Danse classique|Danse contemporaine|Badminton|Squash|Tennis de table|Pickleball|Volley-ball|Beach-volley|Handball|Rugby|Futsal|Football américain|Baseball|Softball|Cricket|Hockey sur gazon|Hockey sur glace|Ultimate|Water-polo|Surf|Bodyboard|Paddle|Planche à voile|Kitesurf|Voile|Kayak|Canoë|Aviron|Plongée|Apnée|Aquagym|Natation artistique|Équitation|Golf|Escrime|Tir à l’arc|Pétanque|Bowling|Billard|Judo|Karaté|Taekwondo|Aïkido|Jiu-jitsu brésilien|MMA|Muay-thaï|Kick-boxing|Lutte|Capoeira|Tai-chi|Snowboard|Ski de fond|Patinage|Alpinisme|Spéléologie|Canyoning|Parapente|Karting|Motocross|Course d’orientation|Boccia|Basket fauteuil|Handbike'.split('|');
 const works=[
  ['Films','Amélie Poulain','Interstellar','Parasite','La Haine','Le Voyage de Chihiro','Intouchables'],
  ['Livres','Le Petit Prince','Dune','L’Étranger','Orgueil et Préjugés','Bel-Ami','Le Comte de Monte-Cristo'],
  ['Art','La Nuit étoilée','Les Nymphéas','Le Cri','Guernica','La Grande Vague','Le Baiser'],
  ['Séries','Dark','The Bear','Arcane','Friends','Lupin','Severance']
 ];
 const sectors='Création & design|Numérique|Santé|Éducation|Commerce|Médias|Finance|Droit|Tourisme|Artisanat|Industrie|Écologie|Sport|Service public|Associatif|Recherche'.split('|');
 function visitWall(slug,redraw){
  const config={
   travel:['Mon passeport','nv',countries.map(x=>x.name),['Prochaine destination','Déjà visité']],
   astrology:['Mon signe','a',signs],profession:['Mon univers pro','j',sectors],
   sport:['Mon terrain de jeu','sp',sports,['Je pratique','J’aimerais essayer']],
   culture:['Mon mur de favoris','c',works.flatMap(x=>x.slice(1))],
   music:['Mes styles et sorties','m',preferenceFields.music.flatMap(x=>x[1])],
   random:['Une surprise à deux','r',preferenceFields.random[0][1]]
  }[slug];
  if(!config)return null;
  const [title,prefixes,labels,modes]=config;
  const travel=slug==='travel',astro=slug==='astrology',sport=slug==='sport',culture=slug==='culture';
  const limit=astro?1:travel?24:8,chosen=new Set(),lookup=new Map();
  const key=(i,m=0)=>prefixes[m]+(travel?countries[i].code:i);
  labels.forEach((name,i)=>[...prefixes].forEach((_,m)=>lookup.set(key(i,m),{i,m,name})));
  const el=document.createElement('details');
  el.className='visit-wall';
  el.innerHTML='<summary>'+barIllustration(slug)+'<strong>'+title+'</strong><span></span></summary>'+
    '<small>Vos choix sont visibles par les membres de cette table pendant votre visite.'+(astro?' Score ludique, sans valeur prédictive.':'')+'</small>'+
    '<div class="wall-tabs"></div><div class="wall-grid"></div><div class="wall-end"><small aria-live="polite"></small><button type="button">Terminé</button></div>';
  const grid=el.querySelector('.wall-grid'),tabs=el.querySelector('.wall-tabs'),end=el.querySelector('.wall-end');
  const summary=el.querySelector('summary span'),info=end.querySelector('small');
  end.querySelector('button').onclick=()=>{el.open=false;el.querySelector('summary').focus()};
  const filter=document.createElement('div');filter.className='wall-filter';filter.hidden=true;
  filter.innerHTML='<select aria-label="Filtrer les membres visibles"></select><small aria-live="polite"></small>';
  const select=filter.firstChild;
  select.onchange=redraw;
  const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b};
  let mode=0,category=0,only=false,linkedin='';
  function group(options,fn){
   const buttons=options.map((name,i)=>button(name,()=>{buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));fn(i);grid.scrollTop=0;paint()}));
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(!i)));tabs.append(...buttons);
  }
  if(modes)group(modes,i=>mode=i);
  if(culture)group(['Tout',...works.map(w=>w[0])],i=>category=i);
  const search=document.createElement('input');
  if(travel||sport||culture){
   search.type='search';search.placeholder=travel?'Rechercher un pays':sport?'Rechercher un sport':'Rechercher une œuvre';
   search.setAttribute('aria-label',search.placeholder);
   search.oninput=()=>{grid.scrollTop=0;paint()};
   const row=document.createElement('div');row.className='wall-search';
   const mine=button('Mes choix',()=>{only=!only;mine.setAttribute('aria-pressed',String(only));paint()});
   mine.setAttribute('aria-pressed','false');row.append(search,mine);grid.before(row);
  }
  if(slug==='profession'){
   const row=document.createElement('div');row.className='wall-search';
   const field=document.createElement('input');field.placeholder='linkedin.com/in/votre-profil';field.setAttribute('aria-label','Profil LinkedIn facultatif');field.autocomplete='off';
   const share=button('Partager',()=>{
    if(linkedin){linkedin='';field.disabled=false;field.value='';share.textContent='Partager';changed();return}
    const match=field.value.trim().match(/^(?:https:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-z0-9][a-z0-9-]{2,99})\/?(?:[?#].*)?$/i);
    if(!match){info.textContent='Lien attendu : linkedin.com/in/votre-profil';return}
    linkedin='in:'+match[1];field.value='linkedin.com/in/'+match[1];field.disabled=true;share.textContent='Retirer';changed();
   });
   row.append(field,share);end.before(row);
  }
  const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const tiles=labels.map((name,i)=>{
   const b=button('',()=>{
    const k=key(i,mode);
    if(chosen.has(k))chosen.delete(k);
    else{
     if(astro)chosen.clear();
     if(chosen.size>=limit){info.textContent='Maximum atteint · retirez un choix';return}
     chosen.add(k);
    }
    changed();
   });
   if(astro)b.innerHTML=zodiacArt(i);
   if(travel){const flag=document.createElement('b');flag.textContent=countries[i].flag;flag.setAttribute('aria-hidden','true');b.append(flag)}
   if(culture){const tag=document.createElement('small');tag.textContent=works[Math.floor(i/6)][0];b.append(tag)}
   b.append(document.createTextNode(name),document.createElement('small'));
   b.dataset.item=String(i);grid.append(b);return b;
  });
  const empty=document.createElement('small');empty.textContent='Aucun résultat';grid.append(empty);
  function paint(){
   const q=clean(search.value),own=lookup.get([...chosen][0])?.name;
   let count=0;
   tiles.forEach((b,i)=>{
    const selected=chosen.has(key(i,mode));
    b.hidden=(only&&!selected)||(category&&Math.floor(i/6)!==category-1)||!clean(labels[i]+' '+(travel?countries[i].code:'')).includes(q);
    if(!b.hidden)count++;
    b.setAttribute('aria-pressed',String(selected));
    if(astro){
     const score=astroScore(own,labels[i]);
     b.lastChild.textContent=score?score+' %':'';
     b.style.setProperty('--score',score?'hsl('+((score-55)*3.8+22)+' 64% 85%)':'white');
    }
   });
   empty.hidden=count!==0;
  }
  function changed(){
   summary.textContent=chosen.size?String(chosen.size):'Choisir';
   info.textContent=chosen.size+' / '+limit+(linkedin?' · LinkedIn partagé':'');
   const prev=select.value;
   select.replaceChildren(new Option('Tous les membres','all'));
   if(chosen.size){
    select.add(new Option(astro?'Affinités ≥ 80 %':sport?'Même pratique':'En commun','match'));
    if(modes)select.add(new Option(travel?'Ils y sont déjà allés':'Ils le pratiquent','guide'));
    if(!astro)select.add(new Option('Découvertes','new'));
   }
   if(astro)signs.forEach((s,i)=>select.add(new Option(s,key(i))));
   else for(const k of chosen){
    const {name,m}=lookup.get(k);
    select.add(new Option((modes?modes[m]+' · ':'')+name,k));
   }
   if([...select.options].some(o=>o.value===prev))select.value=prev;
   paint();redraw();
  }
  function decorate(seat,raw){
   const peer=Array.isArray(raw)?raw:[],keys=peer.filter(k=>lookup.has(k)),match=keys.filter(k=>chosen.has(k)&&(!sport||k.startsWith('s')));
   const guide=keys.filter(k=>modes&&lookup.get(k).m===(travel?1:0)&&chosen.has(key(lookup.get(k).i,travel?0:1)));
   const score=astro?astroScore(lookup.get([...chosen][0])?.name,lookup.get(keys[0])?.name):null;
   const f=select.value;
   const show=f==='all'||(f==='match'?(astro?score>=80:match.length>0):f==='guide'?guide.length>0:f==='new'?keys.length&&!keys.some(k=>chosen.has(k)):keys.includes(f));
   if(!show)return false;
   if(keys.length){
    const note=document.createElement('small');note.className='seat-picks';
    const names=arr=>arr.map(k=>lookup.get(k).name).join(', ');
    const priority=[...new Set([...guide,...match,...keys])];
    const label=k=>{const {m,name}=lookup.get(k);return modes?(travel?['Envie de ','Déjà visité : ']:['Pratique : ','À essayer : '])[m]+name:name};
    note.textContent=score?names(keys)+' · '+score+' %':guide.length?label(guide[0]):match.length?'En commun : '+names(match.slice(0,2)):label(priority[0]);
    if(score)note.style.background='hsl('+((score-55)*3.8+22)+' 64% 85%)';
    if(keys.length>1){
     const details=document.createElement('details'),head=document.createElement('summary');
     head.append(note);details.append(head,document.createTextNode(priority.map(label).join(' · ')));seat.append(details);
    }else seat.append(note);
   }
   const link=peer.find(k=>slug==='profession'&&typeof k==='string'&&/^in:[a-z0-9][a-z0-9-]{2,99}$/i.test(k));
   if(link){
    const a=document.createElement('a');a.textContent='LinkedIn';a.href='https://www.linkedin.com/in/'+link.slice(3);a.target='_blank';a.rel='noopener noreferrer';seat.append(a);
   }
   return true;
  }
  return {el,filter,decorate,picks:()=>[...chosen,...(linkedin?[linkedin]:[])],init:changed};
 }
 let selected='music';const api={visitWall,barIllustration,duetGame,spotifyWindow,conversationCard,spotifyTrackCard,stopSpotifyPlayers,landscape,badge,signatureHeading,astroAllows,astroScore,zodiacPair,themeAllows,affinityLabel,themeMoment,catalog:Object.freeze(catalog),get,icon,hint,tiles,bindTiles,ambiance,mount,shuffle,cleanPreferences,mountPreferences,selected:()=>selected,select:slug=>{if(catalog.some(t=>t.slug===slug))selected=slug}};
 if(typeof module!=='undefined'){module.exports=api;return}root.MomentoThemes=api;
 let tip,anchor;
 function hide(){if(tip)tip.hidden=true;anchor?.removeAttribute('aria-describedby');anchor=null}
 function show(button){hide();if(!button.isConnected)return;anchor=button;if(!tip){tip=document.createElement('div');tip.id='momento-ui-tip';tip.className='ui-tooltip';tip.setAttribute('role','tooltip');document.body.append(tip)}tip.textContent=button.dataset.tip;tip.hidden=false;button.setAttribute('aria-describedby',tip.id);const r=button.getBoundingClientRect(),width=Math.min(260,innerWidth-24);tip.style.width=width+'px';tip.style.left=Math.max(12,Math.min(innerWidth-width-12,r.left+r.width/2-width/2))+'px';tip.style.top=Math.max(12,Math.min(innerHeight-tip.offsetHeight-12,r.bottom+8))+'px'}
 document.addEventListener('pointerover',e=>{const b=e.target.closest?.('[data-tip]');if(b&&b!==anchor)show(b)});
 document.addEventListener('pointerout',e=>{if(anchor&&anchor.contains(e.target)&&(!e.relatedTarget||!anchor.contains(e.relatedTarget)))hide()});
 document.addEventListener('focusin',e=>{const b=e.target.closest?.('[data-tip]');if(b)show(b);else hide()});
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-tip]');if(b)show(b);else hide()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 document.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);api.hideTip=hide;
})(typeof globalThis!=='undefined'?globalThis:this);
