/* One vocabulary for the public discovery, room directory and local round tables. */
(function(root){
 const catalog=[
  ['music','Musique','Sur la même fréquence','Imaginez votre première danse à deux. Qui choisit le morceau ?','music','Musique'],
  ['nearby','À proximité','Un bonjour à deux pas','Imaginez un dimanche à deux dans votre quartier. Radar simulé, sans géolocalisation.','pin','Tous'],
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
 function tiles(action,selected='',items=catalog){return `<div class="theme-tiles" aria-label="Thèmes des tables rondes">${items.map(t=>`<button type="button" class="theme-tile theme-${t.slug}" data-theme="${t.slug}" aria-pressed="${t.slug===selected}" data-tip="${escape(t.description)}"><span class="vibe-cover">${action==='homeThemeOpen'?barIllustration(t.slug):landscape(t.slug)}</span><span class="vibe-heading"><strong>${escape(t.label)}</strong><small>${escape(signatures[t.slug][0])}</small></span><span class="theme-tile-arrow" aria-hidden="true">↗</span></button>`).join('')}</div>`}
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
 const preferenceFields={
 music:[['Styles que j’aime',['Pop','Rap / R&B','Électro','Rock','Jazz / Soul','Classique']],['À partager',['Concert','Festival','Playlist','Découverte musicale']]],
 nearby:[['Mes sorties préférées',['Café','Balade','Restaurant','Exposition','Marché']],['Mon rythme',['En semaine','Le week-end','En journée','En soirée']]],
 culture:[['Mes univers',['Cinéma','Livres','Musées','Cuisine','Théâtre','Jeux']],['Ce que j’aime partager',['Découvrir','Créer','Débattre','Apprendre']]],
 travel:[['Pays où j’aimerais partir',['France','Italie','Espagne','Portugal','Grèce','Maroc','Sénégal','Japon','Corée du Sud','Thaïlande','Indonésie','Canada','États-Unis','Mexique','Brésil','Australie']],['Ma façon de voyager',['Improviser','Planifier','Prendre le temps','Partir à l’aventure']]],
 astrology:[['Mon signe, si je souhaite le préciser',['Bélier','Taureau','Gémeaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons']],['Ma curiosité',['Pour rire','Pour discuter','Passionné·e','Simple découverte']]],
 sport:[['Les sports que je pratique',['Marche','Course à pied','Vélo','Natation','Danse','Yoga','Musculation','Football','Basket','Tennis','Padel','Escalade','Boxe','Arts martiaux','Randonnée','Ski']],['Mon rythme',['Détente','Débutant·e','Régulier','Passionné·e']]],
 profession:[['Ce qui me motive',['Créer','Entreprendre','Aider','Transmettre','Résoudre','Explorer']],['Au-delà du travail',['Équilibre de vie','Projets personnels','Nouvelles idées','Reconversion']]],
 random:[['Ce que j’aimerais découvrir',['Une passion','Une autre façon de voir','Une histoire drôle','Une belle surprise']],['Mon premier rendez-vous idéal',['Café','Balade','Sortie culturelle','Activité à deux']]]
 };
 // Twelve engraved zodiac emblems; array order follows the named choices.
 const zodiacPaths=['M16 25V14C15 4 4 4 5 13c1 4 5 4 6 1M16 14C17 4 28 4 27 13c-1 4-5 4-6 1','M6 5q2 8 10 8t10-8M23 20a7 7 0 1 1-14 0 7 7 0 1 1 14 0','M6 6q10 5 20 0M6 26q10-5 20 0M12 9v14m8-14v14','M5 15Q10 3 26 9M27 17Q22 29 6 23M13 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0m14 4a4 4 0 1 1-8 0 4 4 0 1 1 8 0','M11 19a4 4 0 1 1-8 0 4 4 0 1 1 8 0M10 16C2 1 26 1 21 15S18 30 27 23','M4 23V9q3-5 6 0v13-13q3-5 6 0v13-12q4-6 7 1c3 7-1 12-6 15m-1-12q0 10 10 13','M5 24h22M5 19h8c-8-7-2-14 3-14s11 7 3 14h8','M4 22V9q3-5 6 0v13-13q3-5 6 0v11q0 6 10 3m-4-4 5 4-4 4','M6 26 25 7M15 7h10v10M8 16l8 8','M3 9q5-6 7 3l2 9 5-15q2 9 2 15c0 8 11 4 8-2s-10-2-15 7','M3 15l6-6 4 4 6-6 4 4 6-6M3 24l6-6 4 4 6-6 4 4 6-6','M7 5q13 11 0 22M25 5q-13 11 0 22M7 16h18'];
 function zodiacArt(i){return `<svg class="zodiac-art" aria-hidden="true" focusable="false" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#efe4f4"/><circle cx="20" cy="20" r="16.5" fill="none" stroke="#cab0d0" stroke-dasharray="1 3"/><path transform="translate(4 4)" d="${zodiacPaths[i]}" fill="none" stroke="#67436e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
 const signs=preferenceFields.astrology[0][1];
 const menus={astrology:['signFilter','Qui aimeriez-vous rencontrer ?',['Affinités par élément',...signs]],sport:['duo','Un sport à essayer à deux',preferenceFields.sport[0][1]],profession:['sector','Mon secteur',['Arts et culture','Santé','Éducation','Tech','Commerce','Artisanat','Industrie','Services','Autre']]};
 function extraMenu(slug){const m=menus[slug];return m?'<label>'+m[1]+'<select data-detail="'+m[0]+'"><option value="">Sans préférence</option>'+m[2].map(v=>'<option value="'+escape(v)+'">'+escape(v)+'</option>').join('')+'</select></label>':''}
 function demoIndex(id){return Number(/^demo-(\d+)$/.exec(id)?.[1]??-1)}
 function astroAllows(id,prefs){const filter=prefs?.details?.signFilter;if(!filter)return true;const n=demoIndex(id);if(n<0)return false;const i=n%12;if(filter!=='Affinités par élément')return signs[i]===filter;const own=signs.indexOf(prefs?.choices?.[0]?.[0]);return own>=0&&own%4===i%4}
 function themeMoment(theme,prefs,id){const d=prefs?.details||{},first=prefs?.choices?.[0]?.[0],n=demoIndex(id);const questions={
 music:'Quelle sera la musique de votre mariage et pourquoi ?',culture:first?'Quelle découverte en '+first.toLowerCase()+' aimeriez-vous me faire partager ?':'On échange un coup de cœur : un film, un livre ou une expo ?',
 travel:first?'Destination : '+first+'. Que fait-on le premier jour ?':'Vous avez deux billets : quelle destination choisissez-vous ?',
 sport:d.duo?'Pour notre première séance de '+d.duo.toLowerCase()+', par quoi commence-t-on ?':'Quel sport aimeriez-vous essayer à deux ?',
 profession:d.sector?'Dans votre secteur ('+d.sector+'), qu’est-ce qui surprend le plus les gens ?':'Si je vous suivais au travail une journée, que découvrirais-je ?',
 astrology:'Votre rencontre fictive a choisi le signe '+signs[Math.max(0,n)%12]+'. Vous reconnaissez-vous dans votre propre signe ?',
 nearby:'À deux pas de chez vous, où iriez-vous pour un premier café ?',random:ambiances.random.questions[Math.max(0,n)%ambiances.random.questions.length]};
 return {question:questions[theme]}}
 const shortText=(v,n=80)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
 function spotifyPlaylist(value){try{const u=new URL(shortText(value,500));if(u.protocol!=='https:'||u.hostname!=='open.spotify.com'||u.port||u.username||u.password||!/^\/(?:intl-[a-z]{2}\/)?playlist\/[A-Za-z0-9]{22}\/?$/.test(u.pathname))return '';return 'https://open.spotify.com/playlist/'+u.pathname.split('/').filter(Boolean).at(-1)}catch{return ''}}
 const choiceLimit=(slug,i)=>slug==='astrology'&&i===0?1:3;
 function cleanPreferences(slug,raw={}){if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={};slug=get(slug).slug;const fields=preferenceFields[slug],details={};
 const menu=menus[slug];if(menu&&menu[2].includes(raw.details?.[menu[0]]))details[menu[0]]=raw.details[menu[0]];
 if(slug==='music')details.spotify=spotifyPlaylist(raw.details?.spotify);
 if(slug==='nearby'){const n=Number(raw.details?.radiusKm);details.radiusKm=Number.isInteger(n)&&n>=1&&n<=20?n:20;details.city=shortText(raw.details?.city)}
 if(slug==='travel')details.otherCountries=shortText(raw.details?.otherCountries,120);
 if(slug==='sport')details.otherSports=shortText(raw.details?.otherSports,120);
 if(slug==='profession')details.job=shortText(raw.details?.job);
 return{choices:fields.map(([,options],i)=>[...new Set(Array.isArray(raw.choices?.[i])?raw.choices[i]:[])].filter(x=>options.includes(x)).slice(0,choiceLimit(slug,i))),note:shortText(raw.note,180),details}}
 function extraFields(slug){
 if(slug==='music')return '<label>Ma playlist Spotify · facultatif<input data-detail="spotify" type="url" maxlength="500" placeholder="https://open.spotify.com/playlist/…"></label><div data-spotify-actions hidden><a data-spotify-open target="_blank" rel="noopener noreferrer">Ouvrir dans Spotify ↗</a><button type="button" class="secondary" data-spotify-copy>Copier le lien à partager</button></div><small>Ce lien reste privé tant que vous ne le partagez pas.</small>';
 if(slug==='nearby')return '<label>Mon rayon souhaité<select data-detail="radiusKm">'+[1,5,10,15,20].map(n=>'<option value="'+n+'">'+n+' km maximum</option>').join('')+'</select></label><p>La distance est estimée à vol d’oiseau autour de votre position. Dans cet essai, les lieux des participants sont fictifs. Votre position sert uniquement au calcul sur cet appareil.</p><button type="button" class="secondary" data-nearby-locate>Lancer mon radar de proximité</button><button type="button" class="text-button" data-nearby-clear>Oublier ma position</button><p role="status" data-nearby-status>Sans position, aucun profil de proximité ne sera proposé.</p>';
 if(slug==='travel')return '<label>D’autres pays qui me tentent<input data-detail="otherCountries" maxlength="120" placeholder="Par exemple : Islande, Pérou, Nouvelle-Zélande"></label>';
 if(slug==='sport')return '<label>Un autre sport que je pratique<input data-detail="otherSports" maxlength="120" placeholder="Par exemple : escrime, surf, équitation"></label>';
 if(slug==='profession')return '<label>Mon métier<input data-detail="job" maxlength="80" placeholder="Par exemple : infirmière, développeur, artisan"></label><small>Facultatif. Inutile de préciser votre employeur ou votre lieu de travail.</small>';
 if(slug==='astrology')return '<p>Un seul signe, choisi par vous. Aucune date de naissance demandée et aucun score de compatibilité déduit.</p>';
 if(slug==='random')return '<p>Ordre aléatoire parmi les profils compatibles avec vos envies. Vos blocages et les personnes déjà rencontrées restent exclus.</p>';
 return '<p>Pour le moment : cinéma, livres, musées, cuisine, théâtre ou jeux. Vous pouvez laisser ces choix ouverts.</p>';
 }
 function musicPicker(){
  return `<details class="vibe-spotify">
   <summary><i class="song-vinyl" aria-hidden="true"></i><span class="song-title"><strong data-song-title>Mon morceau</strong><small data-song-by>Choisir sur Spotify · facultatif</small></span><span class="vibe-chevron" aria-hidden="true"></span></summary>
   <div class="song-picker">
    <div data-spotify-manual-card></div>
    <div class="song-sources"><button type="button" class="secondary" data-spotify-load>Mes titres aimés</button><button type="button" class="secondary" data-song-link aria-expanded="false">Coller un lien</button></div>
    <div data-song-entry hidden><label>Lien du morceau<input type="url" autocomplete="off" maxlength="500" data-spotify-manual placeholder="https://open.spotify.com/track/…"></label><button type="button" class="secondary" data-spotify-use>Choisir ce morceau</button></div>
    <p role="status" data-spotify-status></p>
    <div data-spotify-likes></div>
    <div class="song-account"><button type="button" class="text-button" data-spotify-connect>Connecter Spotify</button><button type="button" class="text-button" data-spotify-disconnect>Déconnecter</button></div>
    <small>20 derniers titres aimés · accès Spotify sur invitation. Un lien fonctionne aussi sans connexion.</small>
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
 function spotifyTrackCard(track){
  const card=document.createElement('div');card.className='spotify-track-card';if(!track||!/^[A-Za-z0-9]{22}$/.test(track.id))return card;
  const url='https://open.spotify.com/track/'+track.id,title=songTitle(track),listen=document.createElement('a'),share=document.createElement('button'),status=document.createElement('small');
  const disc=document.createElement('i');disc.className='song-vinyl';disc.setAttribute('aria-hidden','true');
  listen.href=url;listen.target='_blank';listen.rel='noopener noreferrer';listen.textContent='Spotify ↗';listen.setAttribute('aria-label','Écouter sur Spotify : '+title.title+' (nouvel onglet)');
  share.type='button';share.textContent='Partager';share.setAttribute('aria-label','Partager le lien de '+title.title);status.setAttribute('role','status');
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
  card.append(disc,title,listen,share,status);return card;
 }
 function bindSpotifyImport(panel,isActive,onTrack){
 let generation=0,busy=false,tracks=[],selected=null;const status=panel.querySelector('[data-spotify-status]'),list=panel.querySelector('[data-spotify-likes]');const active=ticket=>panel.isConnected&&isActive()&&ticket===generation;
 async function request(path,post=false){
  let r;try{r=await fetch('/api/spotify/'+path,{method:post?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:post?{'X-Momento-Request':'1'}:{}})}catch{throw Error('Connexion interrompue. Vérifiez votre réseau ou collez le lien du morceau.')}
  const data=await r.json().catch(()=>null);
  if(!r.ok||!data){let message='Service momentanément indisponible. Réessayez plus tard ou collez le lien du morceau.';
   if(data?.error==='spotify_library_forbidden')message='Spotify refuse l’accès aux titres aimés de ce compte. Vous pouvez choisir un morceau en collant son lien.';
   else if(data?.error==='spotify_reconnect')message='Reconnectez Spotify pour accéder à vos titres aimés.';
   else if(data?.error==='authentication_required')message='Reconnectez-vous à Momento, puis revenez dans le salon Musique.';
   else if(r.status===429)message='Trop de demandes. Patientez avant de réessayer ou collez le lien du morceau.';
   throw Error(message)
  }return data
 }
 const picker=panel.querySelector('.vibe-spotify'),manual=picker.querySelector('[data-spotify-manual]'),manualCard=picker.querySelector('[data-spotify-manual-card]');
 const link=picker.querySelector('[data-song-link]'),entry=picker.querySelector('[data-song-entry]');
 function showEntry(open){
  entry.hidden=!open;link.setAttribute('aria-expanded',String(open));
  if(open)manual.focus();
 }
 anchorPanel(picker);
 link.addEventListener('click',()=>showEntry(entry.hidden));
 function clearMusic(){
  tracks=[];manual.value='';showEntry(false);list.replaceChildren();choose(null);status.textContent='';
 }
 function confirmTrack(track){
  generation++;choose(track);manual.value='';showEntry(false);status.textContent='Morceau choisi pour l’appel.';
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
  manualCard.append(spotifyTrackCard(track),remove);
 }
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
    if(!row.isConnected||!isActive())return;
    confirmTrack(t);
   });
  }
  function filter(){
   const query=fold(search.value);let n=0;
   for(const row of rows.children){row.hidden=!fold(row.firstChild.title).includes(query);if(!row.hidden)n++}
   count.textContent=n===0?'Aucun résultat dans vos titres aimés.':n+' titre'+(n>1?'s':'');
  }
  search.addEventListener('input',filter);
  search.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();rows.querySelector('button:not([hidden])')?.focus()}});
  list.append(search,count,rows);syncChoice();filter();
 }
 panel.querySelector('[data-spotify-use]').addEventListener('click',()=>{
  if(!panel.isConnected||!isActive())return;
  let id;try{const u=new URL(manual.value.trim());if(u.origin==='https://open.spotify.com'&&!u.username&&!u.password)id=u.pathname.match(/^\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]{22})\/?$/)?.[1]}catch{}
  if(!id){status.textContent='Collez le lien d’un morceau Spotify, depuis Partager → Copier le lien.';return}
  confirmTrack(tracks.find(t=>t.id===id)||{id,name:'Mon morceau Spotify',artists:''});
 });
 const actions=picker.querySelectorAll('[data-spotify-load],[data-spotify-connect],[data-spotify-disconnect]');
 for(const button of actions)button.addEventListener('click',async()=>{
  if(busy||!panel.isConnected||!isActive())return;
  const action=button.hasAttribute('data-spotify-load')?'likes':button.hasAttribute('data-spotify-connect')?'connect':'disconnect';
  busy=true;const ticket=++generation;
  if(action==='disconnect')clearMusic();
  for(const control of actions)control.disabled=true;
  status.textContent=action==='likes'?'Recherche de vos titres…':action==='connect'?'Connexion à Spotify…':'Déconnexion…';
  try{
   const data=await request(action,action!=='likes');if(!active(ticket))return;
   if(action==='connect'){
    const u=new URL(data.url);if(u.origin!=='https://accounts.spotify.com'||u.pathname!=='/authorize'||u.username||u.password)throw Error('Adresse Spotify invalide.');
    location.assign(u.href);
   }else if(action==='disconnect'){
    status.textContent='Spotify déconnecté de cette session.';
   }else{
    const seen=new Set();tracks=[];
    for(const t of Array.isArray(data.items)?data.items.slice(0,20):[]){
     if(!t||typeof t.id!=='string'||!/^[A-Za-z0-9]{22}$/.test(t.id)||seen.has(t.id)||typeof t.name!=='string'||!t.name.trim()||typeof t.artists!=='string')continue;
     seen.add(t.id);tracks.push({id:t.id,name:t.name,artists:t.artists});
    }
    render();status.textContent=tracks.length?'Choisissez un titre pour l’appel.':'Aucun titre aimé disponible. Vous pouvez coller un lien.';
   }
  }catch(e){if(active(ticket))status.textContent=e.message}
  finally{busy=false;for(const control of actions)control.disabled=false}
 });
 panel.querySelector('[data-clear]').addEventListener('click',()=>{if(panel.isConnected&&isActive()){generation++;clearMusic()}});
 }
 function anchorPanel(panel){panel.addEventListener('toggle',()=>{if(!panel.open||!panel.isConnected||panel.closest('[hidden],[inert]'))return;const viewport=panel.closest('#app');if(!viewport)return;const box=panel.getBoundingClientRect(),frame=viewport.getBoundingClientRect(),space=16;if(box.top>=frame.top+space&&box.bottom<=frame.bottom-space)return;const delta=box.height>frame.height-2*space||box.top<frame.top+space?box.top-frame.top-space:box.bottom-frame.bottom+space;viewport.scrollTop+=delta})}
 function mountPreferences(host,slug,{value={},onSave=()=>{},onTrack=()=>{},isActive=()=>true}={}){
 const t=get(slug),fields=preferenceFields[t.slug];let saved=cleanPreferences(t.slug,value);const panel=document.createElement('details');panel.className='theme-preferences theme-'+t.slug;
 panel.innerHTML=`<summary>${signatureHeading(t.slug,signatures[t.slug][0],t.label+' · Mes envies pour ce salon')}</summary><div class="theme-preferences-body"><div class="theme-specific-fields">${extraMenu(t.slug)}${t.slug==='music'?musicPicker():''}${extraFields(t.slug)}</div><p>Choisissez jusqu’à trois réponses par rubrique, ou laissez ouvert. ${t.slug==='astrology'?'Pour Astro, un seul signe.':''}</p>${fields.map(([label,options],i)=>`<fieldset><legend>${escape(label)}</legend><div class="theme-preference-choices">${options.map((option,j)=>`<label><input type="checkbox" data-group="${i}" value="${escape(option)}"><span>${t.slug==='astrology'&&i===0?zodiacArt(j):''}${escape(option)}</span></label>`).join('')}</div></fieldset>`).join('')}<label class="theme-preference-note">Un détail à raconter<textarea maxlength="180" rows="3" placeholder="Un artiste, une envie, une anecdote…"></textarea></label><small>180 caractères maximum. Évitez les coordonnées et les informations confidentielles.</small><div class="theme-preference-actions"><button type="button" class="secondary" data-save>Garder pour cette visite</button><button type="button" class="text-button" data-clear>Effacer</button></div><p role="status"></p><p class="theme-preference-summary"></p><small>Essai local : conservé pendant cette visite uniquement, sans envoi aux membres. ${t.slug==='nearby'?'Seul le rayon filtre les profils de cet essai.':t.slug==='astrology'?'Le filtre Astro utilise les signes fictifs. Les affinités proposent le même élément que votre signe : un jeu, sans prédiction.':'Ces détails ne filtrent pas encore les rencontres.'}</small></div>`;
 const note=panel.querySelector('textarea'),status=panel.querySelector('.theme-preferences-body > [role=status]'),summary=panel.querySelector('.theme-preference-summary');
 function display(){for(const input of panel.querySelectorAll('input[data-group]'))input.checked=saved.choices[Number(input.dataset.group)].includes(input.value);for(const field of panel.querySelectorAll('[data-detail]'))field.value=saved.details[field.dataset.detail]??'';const actions=panel.querySelector('[data-spotify-actions]');if(actions){actions.hidden=!saved.details.spotify;panel.querySelector('[data-spotify-open]').href=saved.details.spotify||'#'}note.value=saved.note;summary.textContent=[...saved.choices.flat(),...Object.entries(saved.details).map(([key,value])=>key==='radiusKm'?value+' km maximum':value),saved.note].filter(Boolean).join(' · ')}display();if(t.slug==='music')bindSpotifyImport(panel,isActive,onTrack);
 panel.addEventListener('change',e=>{const input=e.target;if(!input.matches('input[data-group]'))return;const checked=panel.querySelectorAll('input[data-group="'+input.dataset.group+'"]:checked');if(checked.length>choiceLimit(t.slug,Number(input.dataset.group))){if(t.slug==='astrology'&&input.dataset.group==='0'){for(const other of checked)if(other!==input)other.checked=false;status.textContent='Votre signe a été sélectionné.'}else{input.checked=false;status.textContent='Trois choix maximum par rubrique.'}}else status.textContent='Modifications à garder pour cette visite.'});
 panel.querySelector('[data-save]').addEventListener('click',()=>{if(!panel.isConnected||!isActive())return;const details=Object.fromEntries([...panel.querySelectorAll('[data-detail]')].map(n=>[n.dataset.detail,n.value]));if(t.slug==='music'&&details.spotify?.trim()&&!spotifyPlaylist(details.spotify)){status.textContent='Collez un lien de playlist Spotify valide (open.spotify.com/playlist/…).';return}saved=cleanPreferences(t.slug,{details,choices:fields.map((_,i)=>[...panel.querySelectorAll('input[data-group="'+i+'"]:checked')].map(n=>n.value)),note:note.value});onSave(cleanPreferences(t.slug,saved));display();status.textContent='Vos détails sont gardés pour cette visite.'});
 let copying=false;panel.querySelector('[data-spotify-copy]')?.addEventListener('click',async()=>{if(copying||!panel.isConnected||!isActive()||!saved.details.spotify)return;const link=saved.details.spotify;copying=true;try{await navigator.clipboard.writeText(link);if(panel.isConnected&&isActive()&&saved.details.spotify===link)status.textContent='Lien copié. Vous choisissez à qui le partager.'}catch{if(panel.isConnected&&isActive()&&saved.details.spotify===link){const field=panel.querySelector('[data-detail=spotify]');field.focus();field.select();status.textContent='Copie indisponible : sélectionnez et copiez le lien.'}}finally{copying=false}});
 panel.querySelector('[data-clear]').addEventListener('click',()=>{if(!panel.isConnected||!isActive())return;saved=cleanPreferences(t.slug);onSave(cleanPreferences(t.slug,saved));display();status.textContent='Vos détails ont été effacés.'});host.append(panel);anchorPanel(panel);return panel;
 }
 const ambiance=slug=>ambiances[get(slug).slug];
 function shuffle(items,random=Math.random){const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
 function mount(host,slug){const t=get(slug),a=ambiance(slug);host.dataset.roomTheme=t.slug;host.style.setProperty('--room-accent',a.accent);host.style.setProperty('--room-floor',a.floor);host.style.setProperty('--room-wall',a.wall);
 const panel=document.createElement('details');panel.className='room-connections';panel.innerHTML=`<summary>${badge(t.slug)}<span>${escape(a.name)}<small>Un point commun, un premier bonjour</small></span></summary><div class="room-connections-body"><p>Le thème ouvre la conversation. Vos envies et votre accord restent essentiels ; aucune affinité amoureuse n’est garantie.</p><blockquote aria-live="polite"></blockquote><button type="button" class="secondary">${icon('refresh')} Une autre question</button><p class="room-date-idea">${escape(a.date)}</p>${a.link?`<a href="${a.link[1]}" target="_blank" rel="noopener noreferrer">${escape(a.link[0])} ↗<small>Site externe · nouvel onglet</small></a>`:''}<small>Questions à partager oralement, sans enregistrement ni envoi automatique.</small></div>`;
 let questions=shuffle(a.questions),index=0;const quote=panel.querySelector('blockquote');quote.textContent=questions[0];panel.querySelector('button').addEventListener('click',()=>{index=(index+1)%questions.length;quote.textContent=questions[index]});host.append(panel);anchorPanel(panel);return panel;
 }
 let selected='music';const api={spotifyTrackCard,landscape,badge,signatureHeading,astroAllows,themeMoment,catalog:Object.freeze(catalog),get,icon,hint,tiles,bindTiles,ambiance,mount,shuffle,cleanPreferences,mountPreferences,selected:()=>selected,select:slug=>{if(catalog.some(t=>t.slug===slug))selected=slug}};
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
