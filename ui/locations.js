'use strict';
// Location Finder: Orte in Stanton, Pyro und Nyx mit Geschützen, Gegebenheiten und Lootspots.
// Die Anflug-Ampel gibt es nur dort, wo Geschütze wirklich feuern können und die Höhenkarte fein genug ist (Nyx I).
// Daten: data/places.json, der Lageplan erst beim Öffnen eines Ortes (api.placePlan).
let places=null,locMap=new Map(),locByName=new Map(),locShow=40,locPlans=new Map(),locView={level:0,kind:-1};
const locDefaults={q:'',system:'',body:'',type:'',guns:'',loot:'',amp:'',sort:'loot'};let locFilter={...locDefaults};
const locGuns={0:['M1',1.6],1:['M3',1.9],2:['M6',2.9],3:['M8',2.9],4:['Gatling S4',2.8],5:['Raketenturm',10],6:['M4',2.2],7:['S10',6.4],8:['S6',6],9:['Raketenturm',10],10:['S10',6.4],11:['Innengeschütz S1',0],12:['S10',6.4]};
const locTypes={Campsite:'Camp',Cave:'Höhle','Construction Site':'Baustelle',Farm:'Farm',Fort:'Fort',Habitation:'Wohnanlage','Logistics Hub':'Logistik-Hub','Mining Hub':'Mining-Hub','Mining Outpost':'Mining-Außenposten','Moisture Farm':'Wasserfarm','Research Station':'Forschungsstation','Security Post':'Sicherheitsposten',Settlement:'Siedlung',Storage:'Lager','Supply Cache':'Nachschublager','Survey Outpost':'Vermessungsposten',Town:'Stadt','Research Lab':'Lazarus-Labor','Salvage Yard':'Schrottplatz','Trading Post':'Handelsposten','Farming Outpost':'Farm-Außenposten',Homestead:'Gehöft','Data Centre':'Datenzentrum','Ship Graveyard':'Schiffsfriedhof','Emergency Shelter':'Notunterkunft','Forward Operating Base':'Vorgeschobene Basis','Onyx Facility':'Onyx-Anlage','Orbital Laser Platform':'Orbitale Laserplattform','Planetary Alignment Facility':'Ausrichtungsanlage (PAF)',Prison:'Gefängnis',Shipwreck:'Schiffswrack',Hideout:'Versteck','Race Track':'Rennstrecke','Research Outpost':'Forschungsaußenposten','Security Centre':'Sicherheitszentrum','Measured in game':'Besonderer Ort','Stash House':'Schmugglerversteck','Underground Facility':'Untergrundanlage','Abandoned Site':'Verlassener Ort',Ruins:'Ruinen','Floating Island':'Schwebende Insel','Drug Lab':'Drogenlabor','Derelict Settlement':'Verfallene Siedlung','Distribution Centre':'Verteilzentrum','Security Outpost':'Sicherheitsaußenposten',Outpost:'Außenposten','Processing Centre':'Verarbeitungszentrum',Depot:'Depot',Bunker:'Bunker','Creature Lab':'Kreaturenlabor','Shuttle Station':'Lazarus-Transportstation'};
const locTypesEn={'Measured in game':'Special place','Research Lab':'Lazarus lab','Shuttle Station':'Lazarus transport hub'};
const locLoot=[['Lootkisten','Loot containers'],['Waffenständer','Weapon racks'],['Medizinschränke','Medical cabinets'],['Schiffskomponenten','Ship components'],['Frachtkisten','Commodity crates'],['Schlüsselkarten','Keycards'],['Datapads','Datapads'],['Handabbau-Gestein','Hand-mining rocks'],['Pflanzen','Plants'],['Tierreste','Creature remains'],['Bergungsschrott','Salvage debris'],['Weitere feste Fundstellen','Other fixed spawns']];
const locTiers=[['gewöhnlich','common'],['ungewöhnlich','uncommon'],['selten','rare'],['legendär','legendary'],['Stufe unbekannt','tier unknown']],locTierColors=['var(--soft)','var(--green)','var(--blue)','var(--gold)','var(--muted)'];
const locKindColors={3:'var(--violet)',4:'var(--orange)',5:'var(--red)',6:'var(--teal)'};
const locFacilities=[['Medizinbetten','Med beds'],['Handelsterminals','Commodity terminals'],['Läden','Shops'],['Frachtaufzüge','Freight elevators'],['Hangars','Hangars'],['Fahrzeugpads','Vehicle pads'],['Fahrzeugterminals','Vehicle terminals'],['Schlüsselkartentüren','Keycard doors'],['Innengeschütze','Indoor turrets']];
const locLand={Schnee:'Snow',Marschland:'Marshland',Flussland:'River land','Ödland':'Wasteland','Trockene Ebene':'Dry plain','Canyonküste':'Canyon coast',Gebirge:'Mountains','Hügelland':'Hills',Tundra:'Tundra',Flachland:'Lowland'};
const locClimate={'Rocky barrens':'Felsiges Ödland',Desert:'Wüste',Grassland:'Grasland',Swamp:'Sumpf',Forest:'Wald','Arctic snow':'Arktischer Schnee',Coast:'Küste',Scrubland:'Buschland','Patchy snow':'Schneeflecken','Snowy mountains':'Verschneites Gebirge',Mountains:'Gebirge'};
const locTreesEn={Birken:'birches',Espen:'aspens',Weiden:'willows','tote Weiden':'dead willows',Rosenholz:'rosewood','Talgbäume':'tallow trees'};
const locEn=()=>state.settings.language==='en',locPair=p=>tr(p[0],p[1]);
const locName=n=>n.replace(/^Liberated (?=Fort|Stronghold)/,'');
const locType=c=>tr(locTypes[c]||c,locTypesEn[c]||c.replace('Centre','Center'));
const locKm=m=>(m/1000).toLocaleString(locEn()?'en-US':'de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})+' km';
const locDeg=n=>n.toLocaleString(locEn()?'en-US':'de-DE',{maximumFractionDigits:3})+'°';
const locWay=a=>tr(['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'],['north','north-east','east','south-east','south','south-west','west','north-west'])[Math.round(a/45)%8];
const locDir=i=>`${locWay(i*15)} (${i*15}°)`;

function locInit(raw){
 places=raw;if(!raw)return;locMap=new Map();locByName=new Map();
 for(const p of raw.places){
  p.s=raw.bodies[p.b].s;p.name=locName(p.n);p.outer=Object.entries(p.t||{}).filter(([k])=>k!=='11');
  p.live=p.outer.length>0&&p.w.some(w=>w==='hostile'||w==='trespass');p.crime=p.outer.length>0&&p.w.length>0&&p.w.every(w=>w==='crime');
  p.gg=p.c==='Fort'&&!!p.t?.[3];p.ring=p.outer.length&&p.rg?Math.ceil(p.rg/100)*100:0;p.reach=Math.max(p.ring,p.outer.length&&p.rm?Math.ceil(p.rm/100)*100:0);
  p.tiers=[0,0,0,0,0];for(const k of [0,1,2])(p.l?.[k]||[]).forEach((n,i)=>p.tiers[i]+=n);
  p.boxes=p.tiers.reduce((a,b)=>a+b,0);p.rare=p.tiers[2]+p.tiers[3];
  p.find=C.norm([p.name,p.n,p.b,p.s,p.f,p.c,locTypes[p.c],p.c==='Fort'?(p.gg?'GG Großgebäude':'KG Kleingebäude'):''].join(' '));
  if(p.cov)p.cover=[...p.cov].map(c=>c==='.'||!p.ring?null:(c.charCodeAt(0)-64)*100);
  locMap.set(p.id,p);locByName.set(C.norm(p.n)+'|'+C.norm(p.s),p);
 }
}
const locSum=(p,k)=>(p.l?.[k]||[]).reduce((a,b)=>a+b,0);
const locGunText=p=>p.outer.length?p.outer.map(([k,n])=>`${n}× ${locGunName(k)}`).join(', '):p.ly?tr('keine festen Geschütze','no fixed guns'):tr('Geschütze unbekannt','guns unknown');
const locGunName=k=>k==='5'||k==='9'||k===5||k===9?tr('Raketenturm','missile turret'):String(k)==='11'?tr('Innengeschütz','indoor turret'):locGuns[k][0];
const locWho=()=>({trespass:tr('Feuern auf alle ohne Freigabe','Fire at anyone without clearance'),hostile:tr('Feuern auf jeden, der nicht zur eigenen Seite gehört','Fire at anyone not on their side'),crime:tr('Feuern nur auf Spieler mit CrimeStat','Fire only at players with a CrimeStat'),unknown:tr('Ziele unbekannt','Targets unknown')});
// Texte der Ampel. Farben und Regeln stammen aus der Anflug-Ampel und liegen fertig gerechnet in den Daten.
const locTrees=p=>(p.trees||'').split(', ').map(t=>tr(t,locTreesEn[t]||t)).join(', ');
function locApproach(p){
 const best=p.bx>=0?p.cover?.[p.bx]:null;
 const base=!p.outer.length?tr('Keine eigenen Geschütze','No guns of its own'):p.co?tr('Küste, Deckung nicht auswertbar','Coast, cover cannot be assessed'):best?tr(`Gedeckt bis ${locKm(best)} aus ${locDir(p.bx)}`,`Covered down to ${locKm(best)} from the ${locDir(p.bx)}`):p.A==='y'?(p.trees?tr('Nur Bäume als mögliche Deckung','Only trees as possible cover'):tr('Keine Deckung, aber nur M1','No cover, but only M1')):tr('Keine Deckung, Abstand halten','No cover, keep your distance');
 return base+(p.an?tr(`. Achtung, ${p.an} schießt bis hierher`,`. Careful, ${p.an} can reach this place`):'');
}
function locGround(p){
 const flat=[...p.gr].filter(c=>c==='-').length,marsh=p.land==='Marschland';if(!flat&&p.gr.includes('w'))return tr('Laut Karte ringsum Wasser','Surrounded by water on the map');
 return [flat===24?(marsh?tr('Eben, aber sumpfig','Level, but swampy'):tr('Rundum flach','Flat all around')):tr(`${flat} von 24 Richtungen flach`,`${flat} of 24 directions flat`),p.gr.includes('S')?tr('Steilhänge','steep slopes'):'',p.gr.includes('w')?tr('Wasser','water'):'',p.trees?tr('Bäume möglich','trees possible'):''].filter(Boolean).join(', ');
}
const locLightText=k=>({g:tr('grün','green'),y:tr('gelb','yellow'),r:tr('rot','red'),n:tr('offen','open')})[k];
const locLight=k=>`<span class="light light-${k}" role="img" aria-label="${locLightText(k)}">${{g:'✓',y:'!',r:'×',n:'?'}[k]}</span>`;

function locPool(skip){
 const f=locFilter,q=C.norm(f.q),has=k=>skip!==k&&f[k];
 return places.places.filter(p=>(!q||p.find.includes(q)||f.q.split(/\s+/).every(w=>p.find.includes(C.norm(w))))
  &&(!has('system')||p.s===f.system)&&(!has('body')||p.b===f.body||f.body==='+'+(places.bodies[p.b].parent||p.b))
  &&(!has('type')||p.c===f.type)
  &&(!has('guns')||(f.guns==='live'?p.live||!!p.near:f.guns==='none'?p.ly&&!p.outer.length&&!p.near:p.crime))
  &&(!has('loot')||(f.loot==='rare'?p.rare>0:locSum(p,+f.loot)>0))
  &&(!has('amp')||(p.A&&(f.amp==='A'?p.A==='g':f.amp==='B'?p.B==='g':f.amp==='AB'?p.A==='g'&&p.B==='g':f.amp==='R'?p.A!=='r'&&p.B!=='r':true))));
}
const locScore={g:0,y:1,n:2,r:3};
function locSort(rows){
 const by={loot:(a,b)=>b.rare-a.rare||b.tiers[1]-a.tiers[1]||b.boxes-a.boxes,name:()=>0,amp:(a,b)=>(a.A?0:1)-(b.A?0:1)||(a.A?locScore[a.A]+locScore[a.B]-locScore[b.A]-locScore[b.B]:0)||(a.cover?.[a.bx]||9e3)-(b.cover?.[b.bx]||9e3),guns:(a,b)=>a.reach-b.reach||(a.ly?0:1)-(b.ly?0:1)}[locFilter.sort];
 return rows.sort((a,b)=>by(a,b)||collator.compare(a.name,b.name)||collator.compare(a.b,b.b));
}
function locSelect(key,label,options){return `<label>${label}<select data-loc="${key}">${options.map(([v,t])=>`<option value="${esc(v)}" ${v===locFilter[key]?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;}
function locBodyOptions(){
 const count=new Map();for(const p of locPool('body'))count.set(p.b,(count.get(p.b)||0)+1);let html=`<option value="">${tr('Alle Planeten und Monde','All planets and moons')}</option>`;
 for(const s of ['Stanton','Pyro','Nyx']){if(locFilter.system&&s!==locFilter.system)continue;
  const groups=new Map();for(const [n,b] of Object.entries(places.bodies))if(b.s===s){const k=b.parent||n;groups.set(k,[...(groups.get(k)||[]),n]);}
  for(const [k,list] of [...groups].sort((a,b)=>collator.compare(a[0],b[0]))){
   list.sort((a,b)=>(a===k?-1:b===k?1:0)||collator.compare(a,b));const opt=(v,t,n)=>`<option value="${esc(v)}" ${v===locFilter.body?'selected':''}>${esc(t)} (${n})</option>`;
   html+=`<optgroup label="${esc(s+' · '+k)}">${list.length>1?opt('+'+k,places.bodies[k]?tr(k+' mit Monden',k+' with moons'):tr('Alle Monde von '+k,'All moons of '+k),list.reduce((a,n)=>a+(count.get(n)||0),0)):''}${list.map(n=>opt(n,n,count.get(n)||0)).join('')}</optgroup>`;}}
 return html;
}
function locations(){
 if(!places){main.innerHTML=head('')+`<div class="empty" data-no-translate>${tr('Die Ortsdaten fehlen in dieser Installation.','The location data is missing in this installation.')}</div>`;return;}
 const systems=['','Stanton','Pyro','Nyx'].map(s=>btn('loc-system',s||tr('Alle Systeme','All systems'),s,'chip'+(locFilter.system===s?' active':''))).join('');
 main.innerHTML=`<div data-no-translate>`+head(tr('Forts, Außenposten, Höhlen und Wracks mit Geschützen, Gegebenheiten und Lootspots.','Forts, outposts, caves and wrecks with guns, conditions and loot spots.'),btn('loc-help',tr('Hilfe','Help'),'','small'))
 +`<section class="panel loc-filter"><div class="searchbar"><input id="loc-search" type="search" placeholder="${tr('Ort, Fraktion oder Art suchen: Fort Quebec, Bunker …','Search place, faction or type: Fort Quebec, bunker …')}" aria-label="${tr('Ort suchen','Search place')}" value="${esc(locFilter.q)}"><select id="loc-body" data-loc="body" aria-label="${tr('Planet oder Mond','Planet or moon')}"></select></div><div class="chips">${systems}</div><div id="loc-facets"></div></section><div id="loc-results" aria-live="polite"></div></div>`;
 locResults();
}
function locResults(){
 if(!$('#loc-results'))return;
 $('#loc-body').innerHTML=locBodyOptions();
 const types=new Map();for(const p of locPool('type'))types.set(p.c,(types.get(p.c)||0)+1);if(locFilter.type&&!types.has(locFilter.type))types.set(locFilter.type,0);
 const lights=locFilter.amp||locPool('amp').some(p=>p.A);
 $('#loc-facets').innerHTML=`<div class="facets">`
 +locSelect('type',tr('Art','Type'),[['',tr('Alle Arten','All types')],...[...types].map(([c,n])=>[c,`${locType(c)} (${n})`]).sort((a,b)=>collator.compare(a[1],b[1]))])
 +locSelect('loot',tr('Lootspots','Loot spots'),[['',tr('Alle','All')],['rare',tr('Selten oder legendär','Rare or legendary')],...[1,3,2,5,4,7].map(k=>[String(k),locPair(locLoot[k])])])
 +locSelect('guns',tr('Geschütze','Guns'),[['',tr('Alle','All')],['live',tr('Feuern auf Eindringlinge','Fire at intruders')],['none',tr('Ohne Geschütze','No guns')],['crime',tr('Nur bei CrimeStat','Only with CrimeStat')]])
 +(lights?locSelect('amp',tr('Ampel (nur Nyx I)','Traffic light (Nyx I only)'),[['',tr('Alle','All')],['any',tr('Mit Ampel','With light')],['A',tr('Anflug grün','Approach green')],['B',tr('Boden grün','Ground green')],['AB',tr('Beide grün','Both green')],['R',tr('Ohne Rot','No red')]]):'')
 +locSelect('sort',tr('Sortierung','Sort by'),[['loot',tr('Bester Loot zuerst','Best loot first')],['amp',tr('Beste Ampel zuerst','Best light first')],['guns',tr('Geringste Schussweite','Shortest gun range')],['name',tr('Name','Name')]])
 +(Object.keys(locDefaults).some(k=>k!=='sort'&&locFilter[k])?btn('loc-reset',tr('Zurücksetzen','Reset'),'','small'):'')+`</div>`;
 const rows=locSort(locPool()),body=places.bodies[locFilter.body];
 $('#loc-results').innerHTML=`<div class="panel-head"><h2>${num(rows.length)} ${rows.length===1?tr('Ort','place'):tr('Orte','places')}</h2>${body?`<span class="muted tiny">${esc(locBodyFacts(body))}</span>`:''}</div><div class="loc-list">${rows.slice(0,locShow).map(locRow).join('')}</div>`
 +(rows.length>locShow?btn('loc-more',tr(`Weitere anzeigen (noch ${num(rows.length-locShow)})`,`Show more (${num(rows.length-locShow)} left)`),'','full'):'')
 +(rows.length?'':`<div class="empty">${tr('Kein Ort passt zu allen Filtern.','No place matches all filters.')}</div>`)
 +`<p class="source-note">${locSource()}</p>`;
}
const locSource=()=>tr(`Orte, Geschütze und Lootspots: Star Citizen Location Finder von CMDR Quattro, Alpha ${places.patch}, Stand ${date(places.date)}. Aus Kartendaten berechnet, nicht im Spiel geprüft.`,`Places, guns and loot spots: Star Citizen Location Finder by CMDR Quattro, Alpha ${places.patch}, as of ${date(places.date)}. Calculated from map data, not verified in game.`)+' '+btn('external',tr('Zur Karte ↗','Open the map ↗'),'https://quattrobaje3na-png.github.io/Star-Citizen-Location-Finder/','small');
// -20 bis 50 °C steht bei vielen Monden als Vorgabewert und sagt nichts aus.
const locTemp=b=>b.temp&&!(b.temp[0]===-20&&b.temp[1]===50)?`${Math.round(b.temp[0])} ${tr('bis','to')} ${Math.round(b.temp[1])} °C`:'';
const locBodyFacts=b=>[locTemp(b),(b.weather||[]).filter(w=>w!=='clouds').map(w=>({rain:tr('Regen','rain'),snow:tr('Schnee','snow')})[w]||w).join(', ')].filter(Boolean).join(' · ');
function locRow(p){
 const guns=p.outer.length?badge((p.live?'':p.crime?tr('Nur bei CrimeStat: ','Only with CrimeStat: '):'')+locGunText(p),p.live?'t-red':'gray'):p.ly?badge(tr('Keine Geschütze','No guns'),'green'):'';
 const loot=[p.boxes?badge(num(p.boxes)+' '+tr('Lootspots','loot spots'),'gray'):'',p.rare?badge(num(p.rare)+' '+tr('selten+','rare+'),'t-blue'):'',locSum(p,3)?badge(locSum(p,3)+' '+locPair(locLoot[3]),'t-violet'):'',locSum(p,5)?badge(locSum(p,5)+' '+locPair(locLoot[5]),'t-red'):''].join('');
 return `<article class="panel loc-row"><div class="grow"><h3>${esc(p.name)}</h3><p class="muted tiny">${esc([locType(p.c)+(p.c==='Fort'?(p.gg?' (GG)':' (KG)'):''),p.b,p.s,p.f].filter((x,i,a)=>x&&a.indexOf(x)===i).join(' · '))}</p><div class="tagrow">${guns}${p.near&&!p.live?badge(tr('Nachbar schießt bis hierher','Neighbour can reach this place'),'orange'):''}${loot}</div></div><div class="loc-side">${p.A?`<span class="lights" title="${tr('A: Anflug und Parken, B: Bodenanfahrt','A: approach and parking, B: ground route')}">A${locLight(p.A)} B${locLight(p.B)}</span>`:''}${btn('loc-detail','Details ↗',p.id,'small')}</div></article>`;
}

// --- Einzelner Ort ---
const locPoint=(r,a)=>[(120+r*Math.sin(a*Math.PI/180)).toFixed(1),(120-r*Math.cos(a*Math.PI/180)).toFixed(1)].join(' ');
function locCompass(p){
 const R=94,M=p.ring||2500,seg=(r0,r1,i,col,t)=>{const a=i*15-7.1,z=i*15+7.1;return `<path d="M${locPoint(r0,a)}A${r0} ${r0} 0 0 1 ${locPoint(r0,z)}L${locPoint(r1,z)}A${r1} ${r1} 0 0 0 ${locPoint(r1,a)}Z" fill="${col}" stroke="none"><title>${esc(t)}</title></path>`;};let o='';
 for(let i=0;i<24;i++){const v=p.cover[i],hid=v&&v<M&&!p.co,r=hid?v/M*R:R,g=p.gr[i],ground={h:tr('hügelig','hilly'),S:tr('steil','steep'),w:tr('Wasser','water'),'-':tr('flach','flat')}[g],t=p.co?locDir(i):`${locDir(i)}: ${!p.ring?tr('kein Geschütz','no gun'):hid?tr('gedeckt bis ','covered down to ')+locKm(v):tr('keine Deckung','no cover')}, ${ground}`;
  o+=seg(4,r,i,p.co?'#24323b':p.ring?'#64262d':'#1d4a38',t);if(hid)o+=seg(r,R,i,'var(--green)',t);if(g!=='-')o+=seg(98,104,i,{h:'var(--gold)',S:'var(--red)',w:'var(--blue)'}[g],t);}
 if(M>1000)o+=`<circle cx="120" cy="120" r="${(1000/M*R).toFixed(1)}" fill="none" stroke="var(--text)" stroke-opacity=".5" stroke-dasharray="2 4" stroke-width="1"/><text x="120" y="${(117-1000/M*R).toFixed(1)}" text-anchor="middle" font-size="9">1 km</text>`;
 o+=`<rect x="115" y="115" width="10" height="10" fill="var(--orange)" stroke="none"/><text x="120" y="12" text-anchor="middle" font-size="13">N</text>`;
 if(p.bx>=0&&p.cover[p.bx]){const [x,y]=locPoint(p.cover[p.bx]/M*R+5,p.bx*15).split(' ');o+=`<circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="#05090e" stroke-width="2"/>`;}
 const key=(c,t,round)=>`<span><i style="background:${c}${round?';border-radius:50%':''}"></i>${t}</span>`;
 return `<div class="loc-compass"><svg viewBox="0 0 240 230" role="img" aria-label="${esc(tr('Deckungskompass: ','Cover compass: ')+locApproach(p))}">${o}</svg><div class="loc-key">${p.ring&&!p.co?key('var(--green)',tr('gedeckt','covered'))+key('#64262d',tr('im Schussfeld','in the line of fire'))+`<span>${tr('Außenring','Outer ring')} ${locKm(p.ring)}</span>`:''}${p.gr.includes('h')?key('var(--gold)',tr('hügelig','hilly')):''}${p.gr.includes('S')?key('var(--red)',tr('steil','steep')):''}${p.gr.includes('w')?key('var(--blue)',tr('Wasser','water')):''}${p.bx>=0?key('#fff',tr('bester Punkt','best point'),1):''}</div></div>`;
}
function locGunSection(p){
 let h=`<h2>${tr('Geschütze','Guns')}</h2>`;
 if(p.outer.length){
  const missiles=p.rm&&p.outer.some(([k])=>k==='5'||k==='9'||k==='7'||k==='12');
  h+=`<p class="loc-range ${p.live?'':'calm'}">${missiles?locKm(Math.ceil(p.rm/100)*100):locKm(p.ring)}</p><p class="tiny muted">${p.crime?tr('Maximale Schussweite ab der Mitte. Die Geschütze sind nur bei CrimeStat relevant.','Maximum range from the centre. The guns only matter with a CrimeStat.'):missiles?tr('Sicherheitsabstand zur Mitte, so weit erfassen die Raketentürme Ziele.','Safe distance to the centre, this is how far the missile turrets lock on.')+(p.ring?' '+tr(`Die übrigen Geschütze schießen bis ${locKm(p.ring)}.`,`The other guns reach ${locKm(p.ring)}.`):''):tr('Sicherheitsabstand zur Mitte des Ortes.','Safe distance to the centre of the place.')}</p>`
  +`<table><thead><tr><th>${tr('Typ','Type')}</th><th>${tr('Anzahl','Count')}</th><th>${tr('Reichweite','Range')}</th></tr></thead><tbody>${p.outer.map(([k,n])=>`<tr><td>${esc(locGunName(k))}</td><td>${n}</td><td>${k==='5'||k==='9'?tr('Zielerfassung bis 10 km','locks on up to 10 km'):locKm(locGuns[k][1]*1000)}</td></tr>`).join('')}</tbody></table><p class="tiny muted">${p.w.map(w=>locWho()[w]).filter(Boolean).join('. ')}${p.w.length?'.':''}</p>`;
 }else h+=`<p class="muted">${p.ly?tr('Laut Lageplan steht hier kein festes Geschütz. Aufträge können trotzdem welche mitbringen.','According to the site plan there is no fixed gun here. Contracts may still bring some.'):tr('Für diesen Ort gibt es keinen Lageplan, Geschütze sind unbekannt.','There is no site plan for this place, guns are unknown.')}</p>`;
 if(p.near)h+=`<div class="notice warning">${tr('In Schussweite anderer Orte: ','Within range of other places: ')}${p.near.map(([n,m])=>`${esc(locName(n))} (${locKm(m)})`).join(', ')}</div>`;
 return h;
}
function locFactsSection(p){
 const b=places.bodies[p.b],f=(l,v,t='')=>v||v===0?`<div class="detail-cell ${t}"><label>${l}</label><b>${esc(v)}</b></div>`:'';
 const ground=[p.land?tr(p.land,locLand[p.land]):'',p.cl?tr(locClimate[p.cl[0]]||p.cl[0],p.cl[0]):''].filter((x,i,a)=>x&&a.indexOf(x)===i).join(', ')||p.bio||'';
 return `<h2>${tr('Gegebenheiten','Conditions')}</h2><div class="details-grid">`
 +f(tr('Gelände','Terrain'),ground)+(p.trees?f(tr('Bäume möglich','Trees possible'),locTrees(p),'t-green'):'')
 +f(tr('Temperatur','Temperature'),p.cl?tr(`meist ${p.cl[1]} °C`,`usually ${p.cl[1]} °C`):locTemp(b)?`${p.b}: ${locTemp(b)}`:'','t-amber')
 +f(tr('Fraktion / Zuständigkeit','Faction / jurisdiction'),p.f,p.st==='h'?'t-red':p.st==='f'?'t-green':'')+(p.st?f(tr('Haltung','Stance'),p.st==='h'?tr('feindlich','hostile'):tr('friedlich','friendly'),p.st==='h'?'t-red':'t-green'):'')
 +(p.fauna?f(tr('Tiere','Creatures'),tr('ja','yes'),'t-red'):'')+(p.occ?f(tr('Bewohnt','Occupied'),tr('ja','yes'),'t-red'):'')
 +f(tr('Auftragsarten zu diesem Ort','Contract types coming here'),p.con,'t-violet')
 +Object.entries(p.fac||{}).map(([k,n])=>f(locPair(locFacilities[k]),n,{0:'t-green',7:'t-amber',8:'t-red'}[k])).join('')+`</div>`;
}
function locLootSection(p){
 let h=`<h2>${tr('Lootspots','Loot spots')}</h2>`;
 if(!p.l)return h+`<p class="muted">${tr('Für diesen Ort sind keine Lootspots verzeichnet. Das heißt nicht sicher, dass es dort nichts gibt.','No loot spots are recorded for this place. That does not prove there is nothing.')}</p>`;
 h+=`<div class="table-wrap"><table class="loc-loot"><thead><tr><th>${tr('Art','Type')}</th><th>${tr('Anzahl','Count')}</th><th>${tr('Stufen','Tiers')}</th></tr></thead><tbody>${Object.entries(p.l).map(([k,t])=>`<tr><td>${locPair(locLoot[k])}</td><td>${num(locSum(p,k))}</td><td>${+k<3?t.map((n,i)=>n?`<span class="tier"><i style="background:${locTierColors[i]}"></i>${num(n)} ${locPair(locTiers[i])}</span>`:'').join(' '):''}</td></tr>`).join('')}</tbody></table></div><p class="tiny muted">${tr('Mögliche Fundstellen laut Kartendaten. Was darin liegt und ob gerade etwas da ist, entscheidet das Spiel.','Possible spots from the map data. The game decides what is inside and whether anything is there right now.')}</p>`;
 return h+(p.pl?`<div id="loc-plan"><p class="muted tiny">${tr('Lageplan wird geladen …','Loading site plan …')}</p></div>`:'');
}
function locTravel(p){
 const way=p.orbit?tr(`Liegt im Orbit, etwa ${num(p.orbit)} km über der Oberfläche.`,`In orbit, about ${num(p.orbit)} km above the surface.`):p.um?tr('Das Spiel gibt diesem Ort keinen Namen, die Bezeichnung stammt von der Karte. Hin kommst du nur über die Koordinaten.','The game does not name this place, the label comes from the map. You can only get there by coordinates.'):p.q?tr('Direkt als Quantum-Ziel wählbar.','Can be selected as a quantum target.')+(p.live?' '+tr('Prüf vorher, wo du aus dem Sprung kommst.','Check first where you will drop out.'):''):p.j?tr(`Nächstes Quantum-Ziel ist ${p.j[0]}. Von dort ${p.j[1].toLocaleString('de-DE')} km Richtung ${locWay(p.j[2])} (${p.j[2]}°).`,`Nearest quantum target is ${p.j[0]}. From there ${p.j[1]} km ${locWay(p.j[2])} (${p.j[2]}°).`):tr('Kein Quantum-Ziel in den Daten hinterlegt.','No quantum target in the data.');
 return `<h2>${tr('Anreise','Getting there')}</h2><p>${esc(way)}</p><p class="tiny muted">${tr('Koordinaten: Breite','Coordinates: latitude')} ${locDeg(p.la)}, ${tr('Länge','longitude')} ${locDeg(p.lo)}</p>`;
}
const locStation=p=>data.locations.find(l=>C.norm(l.name)===C.norm(p.n)&&C.norm(l.system)===C.norm(p.s));
function locDetail(id){
 const p=locMap.get(id);if(!p)return;locView={level:0,kind:-1};const shop=locStation(p);modal.className='t-cyan';
 openModal(`<div data-no-translate>`+modalHead(p.name,[locType(p.c)+(p.c==='Fort'?(p.gg?tr(', GG (Großgebäude)',', GG (large buildings)'):tr(', KG (nur Kleingebäude)',', KG (small buildings only)')):''),p.b,p.s].filter((x,i,a)=>a.indexOf(x)===i).join(' · '))
 +(shop?`<div class="actions">${btn('loc-station',tr('Dienstleistungen & Geschäfte ↗','Services & shops ↗'),p.id)}</div>`:'')
 +(p.A?`<h2>${tr('Anflug-Ampel','Approach light')}</h2><div class="loc-amp"><div><p class="loc-line">${locLight(p.A)}<span><b>A · ${tr('Anflug und Parken','Approach and parking')}:</b> ${esc(locApproach(p))}</span></p><p class="loc-line">${locLight(p.B)}<span><b>B · ${tr('Bodenanfahrt','Ground route')}:</b> ${esc(locGround(p))}</span></p><p class="tiny muted">${tr('Die Höhenkarte hat etwa alle 1,5 km einen Messpunkt. Kleine Hügel und Felsen fehlen, prüf die Deckung vor Ort.','The height map has one sample about every 1.5 km. Small hills and rocks are missing, so check the cover on site.')}</p></div>${locCompass(p)}</div>`:'')
 +locGunSection(p)+(p.live&&!p.A?`<p class="tiny muted">${tr('Keine Ampel: Die Höhenkarte ist hier zu grob, um Deckung zu bewerten.','No light: the height map is too coarse here to assess cover.')}</p>`:'')
 +locLootSection(p)+locFactsSection(p)+locTravel(p)+`<p class="description" id="loc-text">${esc(p.d||'')}</p>`+`<p class="source-note">${locSource()}</p></div>`);
 modal.dataset.place=id;if(p.pl)locPlan(p);
}
async function locPlan(p){
 try{if(!locPlans.has(p.id)){if(locPlans.size>200)locPlans.clear();locPlans.set(p.id,await api.placePlan(p.id));}}catch{const el=$('#loc-plan');if(el&&modal.dataset.place===p.id)el.innerHTML=`<p class="muted tiny">${tr('Der Lageplan konnte nicht geladen werden. Beim ersten Öffnen eines Ortes braucht er Internet.','The site plan could not be loaded. It needs an internet connection the first time you open a place.')}</p>`;return;}
 if(modal.dataset.place!==p.id||!$('#loc-plan'))return;
 const plan=locPlans.get(p.id);if(plan.text&&!p.d&&$('#loc-text'))$('#loc-text').textContent=plan.text;
 // Mit der Ebene anfangen, auf der die meisten Lootspots liegen
 const per=plan.lv.map((_,i)=>plan.s.filter(s=>s[3]===i).length);locView.level=Math.max(0,per.indexOf(Math.max(...per,0)));locDraw(p,plan);
}
const locLevel=n=>locEn()?n:n.replace('Surface','Oberfläche').replace('Underground','Untergrund').replace('Upper level','Obere Ebene').replace(/^Level/,'Ebene').replace(/about (\d+) m down/,'etwa $1 m tiefer').replace(/about (\d+) m up/,'etwa $1 m höher').replace('Outside','Außen');
function locDraw(p,plan){
 const lv=plan.lv[locView.level]||{b:[],m:[]},spots=plan.s.filter(s=>s[3]===locView.level&&(locView.kind<0||s[2]===locView.kind)),kinds=[...new Set(plan.s.filter(s=>s[3]===locView.level).map(s=>s[2]))].sort((a,b)=>a-b);if(locView.kind>=0&&!kinds.includes(locView.kind)){locView.kind=-1;return locDraw(p,plan);}
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const add=(x,y)=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,-y);y1=Math.max(y1,-y);};
 const focus=plan.s.filter(s=>s[3]===locView.level);focus.forEach(s=>add(s[0],s[1]));lv.m.forEach(m=>add(m[0],m[1]));if(x1<x0)lv.b.forEach(b=>{for(let i=0;i<b.length;i+=2)add(b[i],b[i+1]);});if(x1<x0)add(0,0);
 const pad=Math.max(12,(Math.max(x1-x0,y1-y0))*.06);x0-=pad;x1+=pad;y0-=pad;y1+=pad;const w=x1-x0,h=y1-y0,u=Math.max(w/640,h/420),r=4.2*u;
 const color=s=>s[2]<3?locTierColors[s[4]<0?4:s[4]]:locKindColors[s[2]];
 const shape=s=>{const x=s[0],y=-s[1],t=`<title>${esc(locPair(locLoot[s[2]])+(s[2]<3?', '+locPair(locTiers[s[4]<0?4:s[4]]):''))}</title>`,a=`fill="${color(s)}" stroke="#05090e" stroke-width="${u.toFixed(2)}"`;return s[2]===0?`<circle cx="${x}" cy="${y}" r="${r.toFixed(2)}" ${a}>${t}</circle>`:s[2]===1?`<path d="M${x} ${(y-r*1.3).toFixed(2)}l${(r*1.3).toFixed(2)} ${(r*2.3).toFixed(2)}h${(-r*2.6).toFixed(2)}z" ${a}>${t}</path>`:`<rect x="${(x-r).toFixed(2)}" y="${(y-r).toFixed(2)}" width="${(2*r).toFixed(2)}" height="${(2*r).toFixed(2)}" ${a}>${t}</rect>`;};
 const marks=[['var(--red)',tr('Geschütz','Gun')],['var(--green)',tr('Medizinbett','Med bed')],['var(--orange)',tr('Schlüsselkartentür','Keycard door')],['var(--cyan)',tr('Aufzug','Elevator')]],used=[...new Set(lv.m.map(m=>m[2]))].sort();
 const mark=m=>`<path d="M${m[0]-r} ${-m[1]-r}l${2*r} ${2*r}m0 ${-2*r}l${-2*r} ${2*r}" stroke="${marks[m[2]][0]}" stroke-width="${(1.8*u).toFixed(2)}" fill="none"><title>${marks[m[2]][1]}</title></path>`;
 let bar=10;for(const n of [20,50,100,200,500,1000])if(n<w/3)bar=n;
 const tiers=[...new Set(spots.filter(s=>s[2]<3).map(s=>s[4]<0?4:s[4]))].sort();
 $('#loc-plan').innerHTML=`${plan.lv.length>1?`<div class="chips">${plan.lv.map((l,i)=>btn('loc-level',esc(locLevel(l.n))+` <small>${plan.s.filter(s=>s[3]===i).length}</small>`,i,'chip'+(i===locView.level?' active':''))).join('')}</div>`:''}${kinds.length>1?`<div class="chips">${btn('loc-kind',tr('Alles','All'),-1,'chip'+(locView.kind<0?' active':''))}${kinds.map(k=>btn('loc-kind',locPair(locLoot[k]),k,'chip'+(locView.kind===k?' active':''))).join('')}</div>`:''}`
 +`<svg class="loc-plan" viewBox="${x0} ${y0} ${w} ${h}" role="img" aria-label="${esc(tr('Lageplan mit Lootspots','Site plan with loot spots'))}">${lv.b.map(b=>{let d='';for(let i=0;i<b.length;i+=2)d+=(i?'L':'M')+b[i]+' '+-b[i+1];return `<path d="${d}Z" class="wall" stroke-width="${u.toFixed(2)}"/>`;}).join('')}${lv.m.map(mark).join('')}${[...spots].sort((a,b)=>(a[4]<0?-1:a[4])-(b[4]<0?-1:b[4])).map(shape).join('')}<path d="M${x0+10*u} ${y1-10*u}h${bar}" stroke="var(--text)" stroke-width="${2*u}"/><text x="${x0+10*u}" y="${y1-16*u}" font-size="${13*u}">${bar} m</text>${p.c==='Cave'?'':`<text x="${x1-22*u}" y="${y0+20*u}" font-size="${15*u}">N ↑</text>`}</svg>`
 +`<div class="loc-key">${tiers.map(t=>`<span><i style="background:${locTierColors[t]}"></i>${locPair(locTiers[t])}</span>`).join('')}${kinds.includes(1)?`<span>▲ ${locPair(locLoot[1])}</span>`:''}${kinds.includes(2)?`<span>■ ${locPair(locLoot[2])}</span>`:''}${kinds.filter(k=>k>2).map(k=>`<span><i style="background:${locKindColors[k]}"></i>${locPair(locLoot[k])}</span>`).join('')}${used.map(k=>`<span style="color:${marks[k][0]}">✕ ${marks[k][1]}</span>`).join('')}</div>`;
 locDraw.last=[p,plan];
}
function locHelp(){
 modalBack=null;modal.className='t-cyan';const line=(k,t)=>`<p class="loc-line">${locLight(k)}<span>${t}</span></p>`;
 openModal(`<div data-no-translate>`+modalHead(tr('So liest du den Location Finder','How to read the Location Finder'))
 +`<h2>${tr('Ampel','Traffic light')}</h2><p>${tr('A steht für Anflug und Parken, B für die Bodenanfahrt. Die Ampel erscheint nur, wo Geschütze wirklich auf dich feuern können, und nur auf Nyx I. Für Stanton und Pyro ist die Höhenkarte zu grob, dort siehst du Geschütze und Sicherheitsabstand.','A is approach and parking, B is the ground route. The light only appears where guns can really fire at you, and only on Nyx I. The height map is too coarse for Stanton and Pyro, so you see guns and safe distance there.')}</p>`
 +line('g',tr('A: Gelände deckt bis 1,5 km oder näher. B: überwiegend flach, keine Bäume.','A: terrain covers you down to 1.5 km or closer. B: mostly flat, no trees.'))
 +line('y',tr('A: wenig Deckung, nur Bäume, nur ein M1 oder ein feindlicher Nachbar in Schussweite. B: Bäume, Sumpf oder nur teilweise flach.','A: little cover, only trees, only M1 guns or a hostile neighbour in range. B: trees, swamp or only partly flat.'))
 +line('r',tr('A: keine Deckung, Abstand halten. B: viele Hügel, dazu Steilhang oder Bäume.','A: no cover, keep your distance. B: many hills plus steep slopes or trees.'))
 +line('n',tr('Nicht auswertbar, zum Beispiel Küste oder Wasser.','Cannot be assessed, for example coast or water.'))
 +`<h2>${tr('Geschütze','Guns')}</h2><p>${tr('Der Sicherheitsabstand ist die maximale Schussweite ab der Mitte des Ortes, aufgerundet. Ab wann ein Geschütz wirklich feuert, steht nicht in den Daten. Aufträge können zusätzliche Geschütze bringen. GG heißt Großgebäude (mit M8), KG nur Kleingebäude.','The safe distance is the maximum range from the centre of the place, rounded up. The data does not say when a gun really opens fire. Contracts can bring extra guns. GG means large buildings (with M8), KG small buildings only.')}</p>`
 +`<h2>${tr('Lootspots','Loot spots')}</h2><p>${tr('Die Zahlen zählen feste Stellen, an denen etwas liegen kann. Die Stufe beschreibt die Kiste, nicht ihren Inhalt. In Pyro fehlt die Stufe oft.','The numbers count fixed spots where something can spawn. The tier describes the container, not its content. In Pyro the tier is often missing.')}</p><p class="source-note">${locSource()}</p></div>`);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action^="loc-"]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;
 if(a==='loc-system'){locFilter.system=id;locFilter.body='';locShow=40;locations();}
 if(a==='loc-reset'){locFilter={...locDefaults,sort:locFilter.sort};locShow=40;locations();}
 if(a==='loc-more'){locShow+=80;locResults();}
 if(a==='loc-help')locHelp();
 if(a==='loc-detail'){modalBack=null;locDetail(id);}
 if(a==='loc-from-station'){modalBack=['station-detail',tr('← Zurück zur Station','← Back to station'),b.dataset.id.split('|')[1]];locDetail(b.dataset.id.split('|')[0]);}
 if(a==='loc-station'){modalBack=['loc-detail',tr('← Zurück zum Ort','← Back to place'),id];stationDetail(locStation(locMap.get(id)).id);}
 if(a==='loc-level'){locView.level=+id;locDraw(...locDraw.last);}
 if(a==='loc-kind'){locView.kind=+id;locDraw(...locDraw.last);}
});
document.addEventListener('change',e=>{const k=e.target.dataset?.loc;if(!k)return;locFilter[k]=e.target.value;locShow=40;locResults();document.querySelector(`[data-loc="${k}"]`)?.focus();});
document.addEventListener('input',e=>{if(e.target.id==='loc-search'){locFilter.q=e.target.value;locShow=40;later(locResults);}});
