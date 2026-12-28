'use strict';
// Materialliste: Bauvorhaben aus Rezepten und Test-Fabrikator, daraus der Gesamtbedarf mit den besten Orten.
// Gespeichert in state.crafting = {tasks:[{id,recipe,name,qty,test,sig,materials}], have:{Schlüssel: vorhandene Menge}}.
const craft=()=>state.crafting??={tasks:[],have:{}};
const matKey=m=>[C.resourceBase(m.name),m.unit,m.quality||0].join('|');
const unitName=u=>u==='SCU'?'SCU':tr('Stück','pcs');
const round=n=>Math.round(n*1e6)/1e6;
// Kennung des Rezeptinhalts. Weicht sie später ab, hat ein Datenupdate das Rezept verändert.
const recipeSig=n=>!n?'':n.Kind==='resource'||n.Kind==='item'?[n.Name,n.QuantityScu??n.Quantity,n.MinQuality??0].join(':'):(n.Children||[]).map(recipeSig).join(';');
function taskNeeds(){
 const by=new Map();
 for(const t of craft().tasks)for(const m of t.materials){const k=matKey(m),e=by.get(k)||{...m,key:k,need:0,tasks:[]};e.need=round(e.need+m.quantity*t.qty);if(!e.tasks.includes(t.name))e.tasks.push(t.name);by.set(k,e);}
 return [...by.values()].map(m=>{const have=craft().have[m.key]||0;return {...m,have,left:Math.max(0,round(m.need-have))};}).sort((a,b)=>(a.left===0)-(b.left===0)||collator.compare(a.name,b.name)||(a.quality||0)-(b.quality||0));
}
const openNeeds=()=>taskNeeds().filter(m=>m.left>0).length;
async function addTask(id,qty,materials,test=false){
 const r=data.crafting.recipes.find(r=>r.id===id);if(!r||!materials.length){toast(tr('Für dieses Rezept fehlen Materialdaten.','No material data for this recipe.'));return;}
 const list=materials.map(m=>({name:m.name,uuid:m.uuid,quantity:m.quantity,unit:m.unit,quality:m.quality??null})),same=craft().tasks.find(t=>t.recipe===id&&t.test===test&&JSON.stringify(t.materials)===JSON.stringify(list));
 if(same)same.qty=Math.min(999,same.qty+qty);else craft().tasks.push({id:crypto.randomUUID(),recipe:id,name:r.name,qty,test,sig:recipeSig(r.tiers[0]?.requirements),materials:list});
 await save();stale=modal.open;craftCount();toast(`${qty} × ${r.name} ${tr('auf der Materialliste.','added to the material list.')}`);
}
// Zähler im Reiter und im Umschalter nachziehen, ohne die Seite neu aufzubauen
function craftCount(){const n=openNeeds();for(const host of document.querySelectorAll('#nav a[href="#fabricator"],[data-action="fab-view"][data-id="list"]')){host.querySelector('.count')?.remove();if(n)host.insertAdjacentHTML('beforeend',`<i class="count">${n}</i>`);}}
// Gewählte Qualität aus dem Test-Fabrikator in den Materialbedarf übernehmen
function simMaterials(){
 const need=structuredClone(data.crafting.recipes.find(r=>r.id===simRecipe).tiers[0]?.requirements),choices={};
 (function walk(n,path){const kids=n?.Children||[],count=n?.RequiredCount??kids.length;if(n?.Kind==='group'&&kids.length>count)choices[path]=count===1?[simPick[path]??0]:kids.map((_,i)=>i).slice(0,count);kids.forEach((k,i)=>walk(k,path+'.'+i));})(need,'r');
 const leaves=(n,q)=>{if(n.Kind==='resource'||n.Kind==='item')n.MinQuality=Math.max(n.MinQuality||0,q);else(n.Children||[]).forEach(k=>leaves(k,q));};
 for(const s of simSlots(need))leaves(s.node,simQ(s));
 return C.recipeMaterials(need,1,choices);
}

// --- Orte ---
let placeCache=null,placeData=null;
// Lagepunkte wie „ARC L1“ stehen nur mit ihrer Station in den Ortsdaten. Deren Position gilt als Näherung.
function placePosition(name,system){
 if(placeData!==data){placeData=data;placeCache=new Map();for(const o of [...data.locations,...data.origins])if(o.position)placeCache.set(C.norm(o.name)+'|'+C.norm(o.system),o.position);
  for(const l of data.locations){const m=/^([A-Z]{3}\d?)[- ](L\d)\b/.exec(l.name);if(m&&l.position){const k=C.norm(m[1]+m[2])+'|'+C.norm(l.system);if(!placeCache.has(k))placeCache.set(k,l.position);}}}
 return placeCache.get(C.norm(name)+'|'+C.norm(system))||null;
}
const craftOrigin=()=>data.origins.find(o=>originLabel(o)===state.settings.origin)||null;
const craftSystem=()=>state.settings.craftSystem||'',craftMethod=()=>state.settings.craftMethod||'';
// Auf zwei Stellen gerundet: Feinere Unterschiede geben die Daten nicht her, dann entscheidet die Entfernung.
const siteValue=s=>Number((s.content??s.weight).toPrecision(2));
function sitesFor(name){
 const origin=craftOrigin(),by=new Map();
 for(const s of resourceInfo(name)?.sites||[]){if(craftSystem()&&s.system!==craftSystem()||craftMethod()&&s.method!==craftMethod())continue;const k=s.name+'|'+s.system,p=by.get(k);if(!p||siteValue(s)>siteValue(p))by.set(k,{...s,key:k});}
 return [...by.values()].map(s=>({...s,distance:C.distance(origin,{system:s.system,position:placePosition(s.name,s.system)}),near:origin&&C.norm(origin.system)===C.norm(s.system)?0:1})).sort((a,b)=>siteValue(b)-siteValue(a)||a.near-b.near||(a.distance??Infinity)-(b.distance??Infinity)||collator.compare(a.name,b.name));
}
// Gleich gute Orte eines Systems in einer Zeile
function siteGroups(name){const groups=new Map();for(const s of sitesFor(name)){const k=[siteValue(s),s.system,s.method].join('|');if(!groups.has(k))groups.set(k,{...s,places:[]});groups.get(k).places.push(s);}return [...groups.values()];}
const far=d=>d===null||d===undefined?'':d>=1e6?(d/1e6).toLocaleString(state.settings.language==='en'?'en-US':'de-DE',{maximumFractionDigits:1})+tr(' Mio. km',' M km'):num(d)+' km';
const methodName=m=>({'Schiff':tr('Schiff','Ship'),'Bodenfahrzeug / ROC':tr('Bodenfahrzeug / ROC','Ground vehicle / ROC'),'Hand-Mining':tr('Hand-Mining','Hand mining'),'Sammeln / Vorkommen':tr('Sammeln','Gathering')})[m]||m;
// So wenige Stopps wie möglich: Ein Ort deckt ein Material ab, wenn er mindestens halb so ergiebig ist wie der beste.
function bestStops(needs){
 const places=new Map(),open=new Map(needs.map(m=>[C.resourceBase(m.name),m.name]));
 for(const [key,name] of open){const sites=sitesFor(name),best=siteValue(sites[0]||{weight:0});for(const s of sites){const v=siteValue(s)/best;if(!(v>=.5))continue;if(!places.has(s.key))places.set(s.key,{...s,mats:new Map()});places.get(s.key).mats.set(key,{name,method:s.method,value:v});}}
 const stops=[];
 while(open.size&&stops.length<8){
  const score=p=>round([...p.mats].reduce((n,[k,m])=>n+(open.has(k)?m.value:0),0));
  const ranked=[...places.values()].map(p=>({p,v:score(p)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v||a.p.near-b.p.near||(a.p.distance??Infinity)-(b.p.distance??Infinity)||collator.compare(a.p.name,b.p.name));
  if(!ranked.length)break;const {p,v}=ranked[0],keys=[...p.mats.keys()].filter(k=>open.has(k));
  stops.push({...p,found:keys.map(k=>p.mats.get(k)),same:ranked.slice(1).filter(x=>x.v===v&&keys.every(k=>x.p.mats.has(k))).map(x=>x.p)});for(const k of keys)open.delete(k);
 }
 return {stops,missing:[...open.values()]};
}
function sellersFor(name){const base=C.resourceBase(name),ids=new Set((data.mining?.commodities||[]).filter(c=>!c.raw&&C.resourceBase(c.name)===base).map(c=>c.id));return (data.mining?.sellers||[]).filter(s=>ids.has(s.commodity)&&(!craftSystem()||s.system===craftSystem())).sort((a,b)=>a.price-b.price);}
function buyLine(m){
 const s=sellersFor(m.name);if(!s.length)return '';
 if(m.quality>0)return `<p class="tiny muted">${tr('Gibt es auch im Handel, dort meldet UEX aber Qualität 0. Du brauchst mindestens ','Also sold in stores, but UEX reports quality 0 there. You need at least ')}${m.quality}.</p>`;
 return `<div class="place-row t-gold"><span class="place-kind">${tr('Kaufen','Buy')}</span><div class="grow"><b>${esc(s[0].terminal)}</b><p>${esc(s[0].system)} · ${tr('gemeldet','reported')} ${date(s[0].updated)}${s.length>1?' · '+(s.length-1)+' '+tr('weitere Händler','more stores'):''}</p></div><span class="price">${money(s[0].price)}/SCU</span></div>`;
}
function refineLine(m,system){
 if(m.unit!=='SCU')return '';const base=C.resourceBase(m.name),ids=new Set((data.mining?.commodities||[]).filter(c=>c.raw&&C.resourceBase(c.name)===base).map(c=>c.id));
 const y=(data.mining?.yields||[]).filter(y=>ids.has(y.commodity)&&C.norm(y.system)===C.norm(system)).sort((a,b)=>b.bonus-a.bonus)[0];if(!y)return '';
 return `<div class="place-row t-violet"><span class="place-kind">${tr('Raffinieren','Refine')}</span><div class="grow"><b>${esc(y.station)}</b><p>${esc(y.system)} · ${tr('höchster gemeldeter Bonus im System','highest reported bonus in the system')}</p></div><span class="place-value">${y.bonus>0?'+':''}${decimal(y.bonus)} %</span></div>`;
}
function placesHTML(m){
 const groups=siteGroups(m.name),all=resourceInfo(m.name)?.sites?.length,guide=data.missionGuide?.items.find(i=>C.resourceBase(i.name)===C.resourceBase(m.name)),item=im.get(m.uuid),shop=item&&Number.isFinite(minPrice(item));
 const mine=groups.slice(0,3).map((g,n)=>`<div class="place-row ${n?'':'best'}"><span class="place-kind">${n?n+1+'.':tr('Beste','Best')}</span><div class="grow"><b>${g.places.slice(0,3).map(p=>esc(p.name)).join(', ')}${g.places.length>3?` <span class="muted">+${g.places.length-3}</span>`:''}</b><p>${esc(g.system)} · ${methodName(g.method)}${far(g.places[0].distance)?` · ${esc(g.places[0].name)}: ${far(g.places[0].distance)}`:''}</p></div><span class="place-value" title="${tr('Geschätzter Anteil an allem, was dort mit dieser Methode abbaubar ist','Estimated share of everything minable there with this method')}">${decimal(Math.round(siteValue(g)*1000)/10)} %</span></div>`).join('');
 const none=mine||guide||shop||!m.quality&&sellersFor(m.name).length?'':`<p class="tiny muted">${all?tr('Mit deiner Auswahl kein Fundort. System oder Abbauart oben ändern.','No location for your selection. Change system or method above.'):tr('In den Spieldaten steht dafür kein Fundort.','The game data lists no location for this.')}</p>`;
 const ice=C.resourceBase(m.name)==='pressurizedice'&&!mine?siteGroups('Raw Ice')[0]:null;
 return mine+(ice?`<div class="place-row"><span class="place-kind">${tr('Vermutung','Guess')}</span><div class="grow"><b>${ice.places.slice(0,3).map(p=>esc(p.name)).join(', ')}</b><p>${esc(ice.system)} · ${tr('bestes Gebiet für Raw Ice. Dass daraus Pressurized Ice wird, sagen die Spieldaten nicht ausdrücklich.','best area for Raw Ice. The game data does not state that it becomes Pressurized Ice.')}</p></div></div>`:'')+(groups[0]?refineLine(m,groups[0].system):'')+(guide?`<div class="place-row t-violet"><span class="place-kind">${tr('Hinweis','Hint')}</span><div class="grow"><b>${esc(guide.where)}</b><p>${esc(guide.hint)}</p></div></div>`:'')+(shop?`<div class="place-row t-gold"><span class="place-kind">${tr('Kaufen','Buy')}</span><div class="grow">${btn('detail',tr('Kaufstellen','Stores'),item.id,'small')}</div><span class="price">${money(minPrice(item))}</span></div>`:'')+buyLine(m)+none;
}

// --- Ansicht ---
function materialList(){
 const {tasks}=craft(),needs=taskNeeds(),open=needs.filter(m=>m.left>0),origin=craftOrigin();
 const sub=tr('Alles, was du für deine Bauvorhaben brauchst, und wo du es am besten bekommst.','Everything your builds need and the best places to get it.');
 if(!tasks.length){main.innerHTML=head(sub)+fabTabs()+`<div class="empty">${tr('Noch nichts geplant. Öffne ein Rezept oder den Test-Fabrikator und tippe auf „+ Materialliste“.','Nothing planned yet. Open a recipe or the test fabricator and press “+ Material list”.')}</div>`;return;}
 const {stops,missing}=bestStops(open),sites=needs.flatMap(m=>resourceInfo(m.name)?.sites||[]),pick=(id,label,all,values,value,name=x=>x)=>`<div class="field"><label for="${id}">${label}</label><select id="${id}"><option value="">${all}</option>${[...new Set([...values,...(value?[value]:[])])].sort().map(v=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(name(v))}</option>`).join('')}</select></div>`;
 const changed=t=>{const r=data.crafting.recipes.find(r=>r.id===t.recipe);return !r?tr('Rezept in den aktuellen Spieldaten nicht mehr vorhanden','Recipe no longer in the current game data'):recipeSig(r.tiers[0]?.requirements)!==t.sig?tr('Rezept wurde durch ein Update geändert, bitte neu hinzufügen','Recipe changed with an update, please add it again'):'';};
 main.innerHTML=head(sub)+fabTabs()
 +`<section class="panel"><div class="ptitle">${icon('fabricator')}<h2>${tr('Bauvorhaben','Builds')}</h2><span class="r">${tasks.length}</span></div>${tasks.map(t=>{const r=data.crafting.recipes.find(r=>r.id===t.recipe),i=im.get(r?.item),warn=changed(t);return `<div class="shopping-row task-row">${itemVisual(i)}<div class="grow"><h3>${esc(t.name)}</h3><p class="tiny muted">${t.test?tr('Mit deiner Qualität aus dem Test-Fabrikator','With your quality from the test fabricator'):tr('Mindestqualität laut Rezept','Minimum quality of the recipe')}</p>${warn?`<p class="tiny negative">${warn}</p>`:''}</div><input type="number" min="1" max="999" value="${t.qty}" data-task-qty="${esc(t.id)}" aria-label="${esc(tr('Stückzahl ','Quantity ')+t.name)}">${btn('task-built',tr('Hergestellt','Crafted'),t.id,'small')}<button class="small danger" data-action="task-remove" data-id="${esc(t.id)}" aria-label="${esc(tr('Entfernen: ','Remove: ')+t.name)}">×</button></div>`;}).join('')}</section>`
 +`<section class="panel t-green"><div class="ptitle">${icon('stations')}<h2>${tr('Beste Orte für deine Liste','Best places for your list')}</h2></div><div class="field-row">${pick('craft-system','System',tr('Alle Systeme','All systems'),sites.map(s=>s.system),craftSystem())}${pick('craft-method',tr('Abbauart','Method'),tr('Alle Arten','All methods'),sites.map(s=>s.method),craftMethod(),methodName)}<div class="field"><label for="craft-origin">${tr('Mein Standort','My location')}</label><input id="craft-origin" list="craft-origins" value="${esc(origin?originLabel(origin):'')}" placeholder="Hurston, New Babbage …"><datalist id="craft-origins">${data.origins.map(o=>`<option value="${esc(originLabel(o))}"></option>`).join('')}</datalist></div></div>`
 +(open.length?stops.map((s,n)=>`<div class="place-row stop"><span class="rank">${String(n+1).padStart(2,'0')}</span><div class="grow"><b>${esc(s.name)}</b> <span class="muted tiny">${esc(s.system)}${far(s.distance)?' · '+far(s.distance)+' '+tr('Luftlinie','straight line'):''}</span><div class="tagrow">${s.found.map(f=>badge(f.name+' · '+methodName(f.method))).join('')}</div>${s.same.length?`<p>${tr('Gleich gut: ','Equally good: ')}${esc(s.same.slice(0,5).map(x=>x.name).join(', '))}${s.same.length>5?' +'+(s.same.length-5):''}</p>`:''}</div></div>`).join('')+(missing.length?`<p class="tiny muted">${tr('Ohne Abbaugebiet in dieser Auswahl: ','No mining area for this selection: ')}${esc(missing.join(', '))}. ${tr('Hinweise dazu stehen unten beim Material.','See the material below for hints.')}</p>`:''):`<div class="notice">${tr('Du hast alles beisammen.','You have everything you need.')}</div>`)
 +`</section><section class="panel t-gold"><div class="ptitle">${icon('resources')}<h2>${tr('Material','Materials')}</h2><span class="r">${needs.length-open.length} / ${needs.length}</span></div>${needs.map(m=>`<article class="need ${m.left?'':'done'}"><div class="need-top"><input type="checkbox" data-need-done="${esc(m.key)}" ${m.left?'':'checked'} aria-label="${esc(tr('Habe ich: ','Got it: ')+m.name)}"><div class="grow"><h3>${esc(m.name)}</h3><p class="tiny muted">${m.quality?tr('Qualität ab ','Quality from ')+m.quality:tr('Qualität egal','Any quality')} · ${esc(m.tasks.join(', '))}</p></div><div class="need-amount"><input type="number" min="0" step="any" value="${m.have}" data-need-have="${esc(m.key)}" aria-label="${esc(tr('Vorhanden: ','In stock: ')+m.name)}"><span>/ ${decimal(m.need)} ${unitName(m.unit)}</span></div></div>${m.left?`<div class="places">${placesHTML(m)}</div>${btn('resource-detail',tr('Alle Fundgebiete ↗','All locations ↗'),m.name,'small')}`:''}</article>`).join('')}</section>`
 +`<div class="notice">${tr('Prozent = geschätzter Anteil des Materials an allem, was dort mit dieser Abbauart vorkommt, berechnet aus den Spieldaten. Das ist keine Fundgarantie und sagt nichts über die Qualität der einzelnen Vorkommen. SCU-Mengen meinen das raffinierte Material, du musst also mehr Roherz abbauen.','Percent = estimated share of the material in everything found there with this method, calculated from game data. It is no guarantee and says nothing about the quality of a single deposit. SCU amounts are refined material, so you need to mine more raw ore.')}</div><p class="source-note">${tr('Orte: ','Locations: ')}${esc(sourceRepo())} · ${esc(data.crafting.revision?.message?.split('\n')[0]||'')} · ${tr('Händler und Raffinerien: UEX','Stores and refineries: UEX')}</p>`;
}
function redrawList(){const y=main.scrollTop;render();main.scrollTop=y;}
function pruneHave(){const keys=new Set(taskNeeds().map(m=>m.key));for(const k of Object.keys(craft().have))if(!keys.has(k))delete craft().have[k];}
document.addEventListener('change',async e=>{const t=e.target,d=t.dataset||{};try{
 if(d.taskQty){const n=Number(t.value);if(Number.isInteger(n)&&n>=1&&n<=999){craft().tasks.find(x=>x.id===d.taskQty).qty=n;await save();}else toast(tr('Die Stückzahl muss zwischen 1 und 999 liegen.','Quantity must be between 1 and 999.'));redrawList();}
 if(d.needHave){const n=Number(t.value);if(t.value!==''&&Number.isFinite(n)&&n>=0&&n<=1e9){craft().have[d.needHave]=round(n);await save();}redrawList();}
 if(d.needDone){craft().have[d.needDone]=t.checked?taskNeeds().find(m=>m.key===d.needDone).need:0;await save();redrawList();}
 if(t.id==='craft-system'||t.id==='craft-method'){state.settings[t.id==='craft-system'?'craftSystem':'craftMethod']=t.value;await save();redrawList();}
 if(t.id==='craft-origin'){const q=C.norm(t.value),o=data.origins.find(o=>originLabel(o)===t.value)||data.origins.find(o=>C.norm(o.name)===q);if(q&&!o){toast(tr('Diesen Standort kenne ich nicht. Wähle einen aus der Vorschlagsliste.','Unknown location. Choose one from the list.'));return;}state.settings.origin=o?originLabel(o):'';selectedOrigin=o?.id||'';await save();redrawList();}
}catch(err){toast(err.message);}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;try{
 if(a==='task-recipe'){const r=data.crafting.recipes.find(r=>r.id===id);let mats;try{mats=C.recipeMaterials(r.tiers[0]?.requirements);}catch{openRecipe(id);toast(tr('Dieses Rezept hat Materialvarianten. Bitte zuerst wählen.','This recipe has material options. Please choose first.'));return;}await addTask(id,1,mats);}
 if(a==='task-modal')await addTask(id,recipeQuantity,C.recipeMaterials(data.crafting.recipes.find(r=>r.id===id).tiers[recipeTier]?.requirements,1,recipeChoices));
 if(a==='task-sim'){const n=Number($('#sim-quantity').value);if(!Number.isInteger(n)||n<1||n>999){toast(tr('Die Stückzahl muss zwischen 1 und 999 liegen.','Quantity must be between 1 and 999.'));return;}await addTask(simRecipe,n,simMaterials(),true);}
 if(a==='task-list'){fabView='list';if(modal.open)modal.close();setRoute('fabricator');main.scrollTo(0,0);}
 if(a==='task-remove'||a==='task-built'){const c=craft(),t=c.tasks.find(t=>t.id===id);if(!t)return;
  if(a==='task-built')for(const m of t.materials){const k=matKey(m);if(c.have[k])c.have[k]=Math.max(0,round(c.have[k]-m.quantity*t.qty));}
  c.tasks=c.tasks.filter(x=>x!==t);pruneHave();await save();redrawList();toast(t.name+(a==='task-built'?tr(' hergestellt, Material abgezogen.',' crafted, materials deducted.'):tr(' entfernt.',' removed.')));}
}catch(err){toast(err.message);}});
