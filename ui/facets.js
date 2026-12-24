'use strict';
// Klassen, Filter, Sortierungen und Kennwerte der Items. Fehlt ein Wert in der Quelle, bleibt er leer.
const armorCategories=new Set(['Helme','Brustrüstung','Armrüstung','Beinrüstung','Undersuits','Rucksäcke']);
const gearCategories=new Set(['Schiffswaffen','Schilde','Kühler','Kraftwerke','Quantum-Antriebe','Jump-Antriebe','Radar','Raketen','Raketenaufhängungen','Türme & Aufhängungen','Mining-Laser','Traktorstrahlen','Salvage-Köpfe','Bomben & Minen','EMP & Quantum-Sperre','Lebenserhaltung','Waffenaufsätze']);
const facetWords={Leicht:'Light',Mittel:'Medium',Schwer:'Heavy',Superschwer:'Super heavy',Arbeitsanzug:'Utility','Munitionsträger':'Ammo carrier',Ballistisch:'Ballistic',Energie:'Energy',Elektron:'Electron',Nahkampf:'Melee',Rakete:'Rocket',Zivil:'Civilian','Militär':'Military',Industrie:'Industrial',Wettkampf:'Competition',Infrarot:'Infrared',Elektromagnetisch:'Electromagnetic',Querschnitt:'Cross section',Sturmgewehr:'Assault Rifle','Scharfschützengewehr':'Sniper Rifle',Schrotflinte:'Shotgun',Pistole:'Pistol',Messer:'Knife',Gewehr:'Rifle',Granatwerfer:'Grenade Launcher',Armbrust:'Crossbow',Spielzeugpistole:'Toy Pistol',Raketenwerfer:'Launcher'};
const wordsGerman=Object.fromEntries(Object.entries(facetWords).map(([de,en])=>[en,de]));
const word=v=>state?.settings?.language==='en'?facetWords[v]||v:v;
const itemType=i=>i.specs?.['Item Type']||'';
function armorClass(i){
 const t=itemType(i);
 if(!armorCategories.has(i.category)&&!/ Armor$/.test(t))return null;
 if(/Super Heavy/.test(t))return 'Superschwer';if(/Racing/.test(t))return 'Racing';if(/Flight/.test(t))return 'Flight';if(/Utility|Worksuit/.test(t))return 'Arbeitsanzug';if(/^Ammo/.test(t))return 'Munitionsträger';if(t==='Undersuit')return 'Undersuit';
 const m=/^(Light|Medium|Heavy)/.exec(t||i.subType||'');return m?{Light:'Leicht',Medium:'Mittel',Heavy:'Schwer'}[m[1]]:null;
}
function damageType(i){
 if(i.category==='Handwaffen'){const c=i.specs?.Class||'';return /Ballistic/.test(c)?'Ballistisch':/Laser/.test(c)?'Laser':/Plasma/.test(c)?'Plasma':/Electron/.test(c)?'Elektron':/Melee/.test(c)?'Nahkampf':/Rocket/.test(c)?'Rakete':null;}
 return i.type==='WeaponGun'?{Physical:'Ballistisch',Energy:'Energie',Distortion:'Distortion'}[i.stats?.damageType]||null:null;
}
const rangeOf=i=>i.category==='Handwaffen'?Number(/\d+/.exec(i.specs?.['Effective Range']||'')?.[0])||null:i.stats?.range||null;
const facets=[
 {key:'klasse',label:['Klasse','Class'],chips:true,wide:true,order:['Leicht','Mittel','Schwer','Superschwer','Flight','Racing','Arbeitsanzug','Undersuit','Munitionsträger'],get:armorClass},
 {key:'schutz',label:['Schutzklasse','Protection'],wide:true,desc:true,get:i=>armorClass(i)&&i.stats?.protection?i.stats.protection+' %':null},
 {key:'art',label:['Art','Type'],get:i=>{if(armorCategories.has(i.category)||sm.has(i.id))return null;const t=i.category==='Waffenaufsätze'?i.specs?.Type:itemType(i);return t?wordsGerman[t]||t:null;}},
 {key:'schaden',label:['Schadensart','Damage type'],get:damageType},
 {key:'groesse',label:['Größe','Size'],get:i=>gearCategories.has(i.category)&&i.size?'S'+i.size:null},
 {key:'grad',label:['Grad','Grade'],get:i=>C.fpsCategory(i)?null:i.specs?.Grade||null},
 {key:'bauart',label:['Komponentenklasse','Component class'],get:i=>i.specs?.Grade&&i.specs.Class?wordsGerman[i.specs.Class]||i.specs.Class:null},
 {key:'suchkopf',label:['Suchkopf','Tracking'],get:i=>{const t=i.specs?.['Tracking Signal'];return t?/^Infra?red/.test(t)?'Infrarot':wordsGerman[t]||{'Cross Section':'Querschnitt'}[t]||t:null;}},
 {key:'module',label:['Modulplätze','Module slots'],get:i=>i.type==='WeaponMining'&&Number.isFinite(i.stats?.moduleSlots)?String(i.stats.moduleSlots):null},
 {key:'hersteller',label:['Hersteller','Manufacturer'],wide:true,get:i=>i.manufacturer&&!/^Unknown/.test(i.manufacturer)?i.manufacturer:null},
];
const st=k=>i=>i.stats?.[k]||null;
const sorts=[
 {key:'preis',label:['Preis (günstig zuerst)','Price (low first)'],asc:true,all:true,get:i=>{const p=minPrice(i);return Number.isFinite(p)?p:null;}},
 {key:'dps',label:['DPS','DPS'],wide:true,get:st('dps')},{key:'alpha',label:['Schaden pro Schuss','Damage per shot'],get:st('alpha')},{key:'rpm',label:['Feuerrate','Fire rate'],get:st('rpm')},{key:'mag',label:['Magazin','Magazine'],get:st('mag')},{key:'reichweite',label:['Reichweite','Range'],get:rangeOf},
 {key:'schutz',label:['Schadensreduktion','Damage reduction'],wide:true,get:i=>armorClass(i)?i.stats?.protection||null:null},{key:'kaelte',label:['Kälteschutz','Cold protection'],wide:true,asc:true,get:i=>i.stats?.tempMin??null},{key:'hitze',label:['Hitzeschutz','Heat protection'],wide:true,get:i=>i.stats?.tempMax??null},{key:'strahlung',label:['Strahlungsschutz','Radiation protection'],wide:true,get:st('radiation')},{key:'stauraum',label:['Stauraum','Storage'],wide:true,get:st('storage')},
 {key:'schild',label:['Schild-HP','Shield HP'],get:st('shield')},{key:'regen',label:['Schild-Regeneration','Shield regeneration'],get:st('regen')},{key:'leistung',label:['Energieleistung','Power output'],get:st('power')},{key:'kuehlung',label:['Kühlleistung','Cooling'],get:st('cooling')},
 {key:'qspeed',label:['Quantum-Geschwindigkeit','Quantum speed'],get:st('quantumSpeed')},{key:'qfuel',label:['Quantum-Verbrauch (sparsam zuerst)','Quantum fuel use (low first)'],asc:true,get:st('quantumFuel')},{key:'mining',label:['Mining-Leistung','Mining power'],get:st('mining')},
 {key:'raketenschaden',label:['Raketenschaden','Missile damage'],get:st('missileDamage')},{key:'raketentempo',label:['Fluggeschwindigkeit','Missile speed'],get:st('missileSpeed')},{key:'aufschaltung',label:['Aufschaltzeit (kurz zuerst)','Lock time (short first)'],asc:true,get:st('lockTime')},
 {key:'hp',label:['Haltbarkeit','Durability'],get:i=>C.fpsCategory(i)?null:st('health')(i)},{key:'em',label:['EM-Signatur (leise zuerst)','EM signature (low first)'],asc:true,get:i=>C.fpsCategory(i)?null:st('em')(i)},
 {key:'fracht',label:['Fracht','Cargo'],get:i=>i.cargo||null},{key:'crew',label:['Crew','Crew'],get:i=>i.crew||null},{key:'scm',label:['SCM-Geschwindigkeit','SCM speed'],get:i=>i.scm||null},
];
const facetState={fps:{sel:{},sort:''},catalog:{sel:{},sort:''}};
function resetFacets(r){facetState[r]={sel:{},sort:''};}
// Kategorie gewechselt: Auswahl behalten, soweit es sie dort gibt (z. B. „Schwer“ von Helmen zu Beinen).
function pruneFacets(r,pool,category){const F=facetState[r];for(const k of Object.keys(F.sel)){const d=facets.find(d=>d.key===k);if(!category&&!d.wide||!pool.some(i=>d.get(i)===F.sel[k]))delete F.sel[k];}const s=sorts.find(s=>s.key===F.sort);if(s&&!s.all&&(!category&&!(s.wide&&r==='fps')||!pool.some(i=>s.get(i)!==null)))F.sort='';}
function applyFacets(r,groups,category){
 const F=facetState[r],defs=facets.filter(d=>category||(d.wide&&(r==='fps'||d.key==='hersteller'))),val=new Map(groups.map(g=>[g,defs.map(d=>d.get(g.i))]));
 const fits=(g,skip)=>defs.every((d,n)=>n===skip||!F.sel[d.key]||val.get(g)[n]===F.sel[d.key]);
 const t=l=>tr(...l),html=[];let chips='';
 defs.forEach((d,n)=>{const count=new Map();for(const g of groups)if(val.get(g)[n]&&fits(g,n))count.set(val.get(g)[n],(count.get(val.get(g)[n])||0)+1);
  if(F.sel[d.key]&&!count.has(F.sel[d.key]))count.set(F.sel[d.key],0);if(count.size<2&&!F.sel[d.key])return;
  const list=[...count].sort((a,b)=>d.order?d.order.indexOf(a[0])-d.order.indexOf(b[0]):(d.desc?-1:1)*collator.compare(a[0],b[0]));
  if(d.chips)chips=`<div class="chips facet-chips" role="group" aria-label="${t(d.label)}">${list.map(([v,c])=>`<button class="chip ${F.sel[d.key]===v?'active':''}" data-action="facet" data-key="${d.key}" data-id="${esc(v)}" aria-pressed="${F.sel[d.key]===v}">${esc(word(v))} <small>${num(c)}</small></button>`).join('')}</div>`;
  else html.push(`<label>${t(d.label)}<select data-facet="${d.key}" id="facet-${d.key}"><option value="">${tr('Alle','All')}</option>${list.map(([v,c])=>`<option value="${esc(v)}" ${F.sel[d.key]===v?'selected':''}>${esc(word(v))} (${num(c)})</option>`).join('')}</select></label>`);});
 const rows=groups.filter(g=>fits(g,-1));
 const usable=sorts.filter(s=>(s.all||category||(s.wide&&r==='fps'))&&(s.key===F.sort||new Set(groups.map(g=>s.get(g.i)).filter(v=>v!==null)).size>1));
 html.push(`<label>${tr('Sortieren nach','Sort by')}<select id="facet-sort"><option value="">${tr('Name','Name')}</option>${usable.map(s=>`<option value="${s.key}" ${F.sort===s.key?'selected':''}>${t(s.label)}</option>`).join('')}</select></label>`);
 const s=sorts.find(s=>s.key===F.sort);if(s){const v=new Map(rows.map(g=>[g,s.get(g.i)]));rows.sort((a,b)=>{const x=v.get(a),y=v.get(b);return x===null?y===null?0:1:y===null?-1:s.asc?x-y:y-x;});}
 const active=Object.keys(F.sel).length||F.sort;
 return {rows,html:chips+`<div class="facets">${html.join('')}${active?btn('facet-reset',tr('Filter zurücksetzen','Reset filters'),'','small'):''}</div>`};
}
// Kennwerte in der Reihenfolge ihrer Wichtigkeit. Karten zeigen die ersten vier, Details alle.
const fmt=(n,d=1)=>Number(n).toLocaleString(state?.settings?.language==='en'?'en-US':'de-DE',{maximumFractionDigits:d});
function itemValues(i){
 const o=[],s=i.stats||{},add=(de,en,v,unit='',d=1)=>{if(v!==null&&v!==undefined&&v!==''&&v!==0&&!Number.isNaN(v))o.push([tr(de,en),(typeof v==='number'?fmt(v,d):v)+unit]);};
 if(sm.has(i.id)){add('Fracht','Cargo',i.cargo,' SCU');add('Crew','Crew',i.crew);add('SCM','SCM',i.scm,' m/s',0);return o;}
 if(armorClass(i)){add('Schutz','Protection',s.protection,' %');if(Number.isFinite(s.tempMin))o.push([tr('Temperatur','Temperature'),fmt(s.tempMin)+' / '+fmt(s.tempMax)+' °C']);add('Stauraum','Storage',s.storage,' µSCU',0);add('Strahlung','Radiation',s.radiation,' REM',0);add('Strahlungsabbau','Radiation scrub',s.radiationScrub,' REM/s');add('Passt zu Brustrüstung','Core compatibility',i.specs?.['Core Compatibility']);return o;}
 add('DPS','DPS',s.dps);add('Schaden/Schuss','Damage/shot',s.alpha);add('Feuerrate','Fire rate',s.rpm,'/min',0);add('Magazin','Magazine',s.mag,'',0);
 if(i.category==='Handwaffen')add('Reichweite','Range',i.specs?.['Effective Range']);else add('Reichweite','Range',s.range,' m',0);
 add('Schaden/Magazin','Damage/magazine',s.perMag);
 add('Schild-HP','Shield HP',s.shield,'',0);add('Regeneration','Regeneration',s.regen,'/s',0);add('Leistung','Output',s.power,tr(' Segmente',' segments'));add('Kühlleistung','Cooling',s.cooling,tr(' Segmente',' segments'));
 add('Quantum-Tempo','Quantum speed',s.quantumSpeed&&s.quantumSpeed/1e6,' Mm/s');add('Verbrauch','Fuel use',s.quantumFuel&&s.quantumFuel*1000,' mSCU/Gm',3);add('Ladezeit','Spool time',s.quantumSpool,' s');add('Abklingzeit','Cooldown',s.quantumCooldown,' s');
 add('Mining-Leistung','Mining power',s.mining,'',0);add('Modulplätze','Module slots',s.moduleSlots);
 add('Schaden','Damage',s.missileDamage,'',0);add('Tempo','Speed',s.missileSpeed,' m/s',0);add('Aufschaltzeit','Lock time',s.lockTime,' s');add('Aufschaltweite','Lock range',s.lockRange,' m',0);
 add('Traktorkraft','Tractor force',s.tractorForce&&s.tractorForce/1000,' kN',0);add('Max. Distanz','Max. distance',s.tractorRange,' m',0);
 if(i.type==='Radar')add('Zielhilfe bis','Aim assist up to',s.assistMax,' m',0);
 if(!C.fpsCategory(i)){add('Haltbarkeit','Durability',s.health,' HP',0);if(i.type!=='PowerPlant')add('Strombedarf','Power use',s.powerUse,tr(' Segmente',' segments'));add('EM-Signatur','EM signature',s.em,'',0);add('IR-Signatur','IR signature',s.ir,'',0);}
 const sp=i.specs||{};for(const [k,de,en] of [['Magnification','Vergrößerung','Magnification'],['Attachment Point','Position','Attachment point'],['Capacity','Kapazität','Capacity'],['Carrying Capacity','Stauraum','Storage'],['Temp. Rating','Temperatur','Temperature'],['Area of Effect','Wirkradius','Area of effect'],['Missiles','Bestückung','Missiles'],['NDR','Nährwert (NDR)','Nutrition (NDR)'],['HEI','Flüssigkeit (HEI)','Hydration (HEI)'],['Effects','Wirkung','Effects'],['Duration','Dauer','Duration'],['Uses','Anwendungen','Uses'],['Mining Laser Power','Laserleistung','Laser power'],['Laser Instability','Instabilität','Instability'],['Resistance','Widerstand','Resistance'],['Optimal Charge Window Size','Ladefenster','Charge window'],['Attachments','Aufsätze','Attachments']])if(sp[k]&&sp[k]!=='None')add(de,en,sp[k]);
 return o;
}
function detailValues(i){
 const o=[],kind=armorClass(i);if(sm.has(i.id))return itemValues(i);
 if(kind)o.push([tr('Klasse','Class'),word(kind)]);else if(itemType(i))o.push([tr('Art','Type'),word(wordsGerman[itemType(i)]||itemType(i))]);
 const d=damageType(i);if(d)o.push([tr('Schadensart','Damage type'),word(d)]);
 if(gearCategories.has(i.category)&&i.size)o.push([tr('Größe','Size'),'S'+i.size]);if(i.specs?.Grade)o.push([tr('Grad','Grade'),i.specs.Grade]);
 if(i.specs?.Grade&&i.specs.Class)o.push([tr('Komponentenklasse','Component class'),word(wordsGerman[i.specs.Class]||i.specs.Class)]);
 return o.concat(itemValues(i));
}
document.addEventListener('change',e=>{const t=e.target,F=facetState[route];if(!F||!t.dataset||(!t.dataset.facet&&t.id!=='facet-sort'))return;
 if(t.id==='facet-sort')F.sort=t.value;else if(t.value)F.sel[t.dataset.facet]=t.value;else delete F.sel[t.dataset.facet];page=0;const id=t.id;catalogResults();document.getElementById(id)?.focus();});
document.addEventListener('click',e=>{const b=e.target.closest('[data-action="facet"],[data-action="facet-reset"]');if(!b||!facetState[route])return;
 if(b.dataset.action==='facet-reset')resetFacets(route);else{const F=facetState[route],k=b.dataset.key,v=b.dataset.id;if(F.sel[k]===v)delete F.sel[k];else F.sel[k]=v;}page=0;catalogResults();});