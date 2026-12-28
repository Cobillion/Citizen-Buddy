'use strict';
// Virtueller Test-Fabrikator: rechnet die Qualitätsfaktoren der Baupläne auf die Standardwerte des Items an.
let fabView='recipes',simRecipe=null,simQuality={},simPick={},simQuery='',simCategory='';
// Bezeichnung, Grundwert, Teiler, Einheit, Richtung (1 mehr ist besser, -1 weniger ist besser, 0 unbewertet)
const simStats={
 weapon_damage:[i=>i.type==='WeaponMining'?['Laserleistung','Laser power']:['Schaden pro Schuss','Damage per shot'],i=>i.type==='WeaponMining'?i.stats.mining:i.stats.alpha,1,'',1],
 weapon_firerate:[['Feuerrate','Fire rate'],i=>i.stats.rpm,1,'/min',1],
 weapon_recoil_kick:[['Rückstoß','Recoil kick'],null,1,'',-1],weapon_recoil_handling:[['Rückstoß: Handhabung','Recoil handling'],null,1,'',-1],weapon_recoil_smoothness:[['Rückstoß: Unruhe','Recoil smoothness'],null,1,'',-1],
 armor_damagemitigation:[['Schadensreduktion','Damage mitigation'],i=>i.stats.protection,1,' %',1],armor_temperaturemin:[['Kälte bis','Min. temperature'],i=>i.stats.tempMin,1,' °C',1],armor_temperaturemax:[['Hitze bis','Max. temperature'],i=>i.stats.tempMax,1,' °C',1],armor_radiationdissipation:[['Strahlungsabbau','Radiation scrub'],i=>i.stats.radiationScrub,1,' REM/s',1],
 health_maxhealth:[['Haltbarkeit','Durability'],i=>i.stats.health,1,' HP',1],shield_maxhealth:[['Schild-HP','Shield HP'],i=>i.stats.shield,1,'',1],
 itemresource_coolantgeneration:[['Kühlleistung','Cooling'],i=>i.stats.cooling,1,'',1],itemresource_powergeneration:[['Energieleistung (Segmente)','Power output (segments)'],i=>i.stats.power,1,'',1],
 quantum_speed:[['Quantum-Tempo','Quantum speed'],i=>i.stats.quantumSpeed,1e6,' Mm/s',1],quantum_fuelrequirement:[['Quantum-Verbrauch','Quantum fuel use'],i=>i.stats.quantumFuel,.001,' mSCU/Gm',-1],
 radar_minaimassistdistance:[['Zielhilfe ab','Aim assist from'],i=>i.stats.assistMin,1,' m',0],radar_maxaimassistdistance:[['Zielhilfe bis','Aim assist up to'],i=>i.stats.assistMax,1,' m',1],
 weapon_tractor_force:[['Traktorkraft','Tractor force'],i=>i.stats.tractorForce,1000,' kN',1],weapon_tractor_maxdist:[['Max. Distanz','Max. distance'],i=>i.stats.tractorRange,1,' m',1],weapon_tractor_fullstrengthdist:[['Distanz mit voller Kraft','Full strength distance'],i=>i.stats.tractorFull,1,' m',1],weapon_tractor_maxvolume:[['Max. Volumen','Max. volume'],null,1,'',1],
 weapon_hullscraping_speed:[['Abtragetempo','Scraping speed'],null,1,'',1],weapon_hullscraping_radius:[['Abtrageradius','Scraping radius'],null,1,'',1],weapon_hullscraping_efficiency:[['Ausbeute','Efficiency'],null,1,'',1],
};
const simLabel=(key,item,name)=>{const l=simStats[key]?.[0];return l?tr(...(typeof l==='function'?l(item||{stats:{}}):l)):name||key;};
// Bauteile mit Qualitätswirkung. Bei Materialvarianten zählt nur der gewählte Zweig.
function simSlots(node,path='r',out=[]){
 if(!node)return out;let kids=(node.Children||[]).map((n,i)=>({n,i}));const need=node.RequiredCount??kids.length;
 if(node.Kind==='group'&&kids.length>need){const pick=simPick[path]??0;kids=kids.filter(k=>need===1?k.i===pick:k.i<need);}
 if(node.Modifiers?.length){const mats=[...new Set(kids.flatMap(k=>materialNames(k.n)))],mins=kids.map(k=>k.n.MinQuality||0);out.push({path,name:node.Name||node.Key,mats,min:Math.max(0,...mins),mods:node.Modifiers,node});}
 for(const k of kids)simSlots(k.n,path+'.'+k.i,out);return out;
}
function simChoices(node,path='r',out=[]){if(!node)return out;const kids=node.Children||[];if(node.Kind==='group'&&kids.length>(node.RequiredCount??kids.length)&&node.RequiredCount===1)out.push({path,node});kids.forEach((k,i)=>simChoices(k,path+'.'+i,out));return out;}
// Wirkung eines Bauteils bei Qualität q: {f: Faktor} oder {a: Zuschlag}; null, wenn die Quelle keine Werte nennt.
function modifierAt(m,q){
 const seg=m.ValueSegments?.length?m.ValueSegments.find(s=>q<=s.QualityMax)||m.ValueSegments.at(-1):Number.isFinite(m.ModifierRange?.AtMinQuality)?{QualityMin:m.QualityRange.Min,QualityMax:m.QualityRange.Max,ModifierAtStart:m.ModifierRange.AtMinQuality,ModifierAtEnd:m.ModifierRange.AtMaxQuality}:null;
 if(!seg)return null;const p=Math.min(1,Math.max(0,(q-seg.QualityMin)/((seg.QualityMax-seg.QualityMin)||1))),mix=(a,b)=>a+(b-a)*p;
 return Number.isFinite(seg.AdditiveAtStart)?{a:Math.round(mix(seg.AdditiveAtStart,seg.AdditiveAtEnd))}:{f:mix(seg.ModifierAtStart,seg.ModifierAtEnd)};
}
function simTotals(slots,quality){const t=new Map();for(const s of slots)for(const m of s.mods){const e=t.get(m.Key)||{f:1,a:0,n:0,missing:0,name:m.Name},v=modifierAt(m,quality(s));if(!v)e.missing++;else{e.n++;if(v.a!==undefined)e.a+=v.a;else e.f*=v.f;}t.set(m.Key,e);}return t;}
const simQ=s=>Math.max(s.min,simQuality[s.path]??500);
function recipeEffects(r){return [...new Set(simSlots(r.tiers[0]?.requirements).flatMap(s=>s.mods).filter(m=>modifierAt(m,500)).map(m=>simLabel(m.Key,im.get(r.item),m.Name)))];}
function openSimulator(id){const r=data.crafting.recipes.find(r=>r.id===id);if(!r)return;fabView='test';simRecipe=id;simQuality={};simPick={};simQuery='';simCategory='';if(modal.open)modal.close();setRoute('fabricator');main.scrollTo(0,0);}
function fabTabs(){return `<div class="chips segment">${[['recipes',tr('Rezepte','Recipes'),'fabricator'],['test',tr('Test-Fabrikator','Test fabricator'),'components'],['list',tr('Materialliste','Material list'),'missions']].map(([k,l,i])=>btn('fab-view',icon(i)+' '+l+(k==='list'&&openNeeds()?`<i class="count">${openNeeds()}</i>`:''),k,'chip '+(fabView===k?'active':''))).join('')}</div>`;}
function simRecipes(){return data.crafting.recipes.filter(r=>(!simCategory||r.category===simCategory)&&(!simQuery||C.norm(r.name).includes(C.norm(simQuery)))).sort((a,b)=>collator.compare(a.name,b.name));}
function simOptions(){const list=simRecipes();return (list.some(r=>r.id===simRecipe)?'':`<option value="${esc(simRecipe)}" selected>${esc(data.crafting.recipes.find(r=>r.id===simRecipe)?.name||'')}</option>`)+list.map(r=>`<option value="${esc(r.id)}" ${r.id===simRecipe?'selected':''}>${esc(r.name)}</option>`).join('');}
function simulator(){
 const recipes=data.crafting.recipes;if(!recipes.some(r=>r.id===simRecipe)){simRecipe=(recipes.find(r=>r.name==='P4-AR Rifle')||recipes[0]).id;simQuality={};simPick={};}
 const r=recipes.find(r=>r.id===simRecipe),i=im.get(r.item),need=r.tiers[0]?.requirements,slots=simSlots(need);
 main.innerHTML=head(tr('Qualität der Ressourcen einstellen und sofort sehen, was dabei herauskommt.','Set resource quality and see the result at once.'))+fabTabs()
 +`<section class="panel"><div class="field-row"><div class="field"><label for="sim-search">${tr('Bauplan suchen','Search blueprint')}</label><input id="sim-search" value="${esc(simQuery)}" placeholder="P4-AR, Glacier, Pembroke …"></div><div class="field"><label for="sim-category">${tr('Kategorie','Category')}</label><select id="sim-category"><option value="">${tr('Alle Kategorien','All categories')}</option>${[...new Set(recipes.map(r=>r.category))].sort().map(c=>`<option value="${esc(c)}" ${c===simCategory?'selected':''}>${esc(c)}</option>`).join('')}</select></div><div class="field"><label for="sim-recipe">${tr('Bauplan','Blueprint')}</label><select id="sim-recipe">${simOptions()}</select></div></div></section>`
 +`<div class="sim-layout"><section class="panel"><div class="ptitle">${icon('components')}<h2>${tr('Ressourcen','Resources')}</h2></div>`
 +simChoices(need).map(c=>`<div class="field"><label for="pick-${c.path}">${tr('Materialvariante','Material option')}: ${esc(c.node.Name||'')}</label><select id="pick-${c.path}" data-sim-pick="${c.path}">${c.node.Children.map((k,n)=>`<option value="${n}" ${n===(simPick[c.path]??0)?'selected':''}>${esc([k.Name&&!k.Name.startsWith('<=')?k.Name:k.Key,materialNames(k).join(', ')].filter((v,n,a)=>v&&a.indexOf(v)===n).join(' · '))}</option>`).join('')}</select></div>`).join('')
 +(slots.length?`<div class="actions sim-presets"><span class="muted tiny">${tr('Alle auf','Set all to')}</span>${[0,250,500,750,1000].map(q=>btn('sim-all',String(q),String(q),'small')).join('')}</div>`+slots.map(s=>`<div class="sim-slot"><div class="sim-top"><div><b>${esc(s.mats.join(' / '))}</b><span class="muted tiny">${esc(s.name)}${s.min>1?' · '+tr('mindestens ','at least ')+s.min:''}</span></div><input type="number" min="${s.min}" max="1000" step="1" value="${simQ(s)}" data-sim-number="${s.path}" aria-label="${esc(tr('Qualität ','Quality ')+s.mats.join(' / '))}"></div><input type="range" min="${s.min}" max="1000" step="1" value="${simQ(s)}" data-sim-range="${s.path}" aria-label="${esc(tr('Qualität ','Quality ')+s.mats.join(' / '))}"><p class="tiny" data-sim-effect="${s.path}"></p></div>`).join(''):`<div class="empty">${tr('Für diesen Bauplan nennen die Spieldaten keine Wirkung der Materialqualität.','The game data lists no effect of material quality for this blueprint.')}</div>`)
 +`</section><section class="panel sim-result"><div class="ptitle">${icon('fabricator')}<h2>${tr('Ergebnis','Result')}</h2></div><div class="list-row">${itemVisual(i)}<div class="grow"><h3>${esc(r.name)}</h3><p><span>${esc(r.category)}</span>${i?.manufacturer?' · '+esc(i.manufacturer):''}</p></div></div><div id="sim-values"></div>${need?`<div class="actions list-add"><input id="sim-quantity" type="number" min="1" max="999" step="1" value="1" aria-label="${tr('Stückzahl','Quantity')}">${btn('task-sim',tr('+ Materialliste','+ Material list'),'','primary')}<span class="tiny muted">${tr('übernimmt deine eingestellte Qualität','keeps the quality you set')}</span></div>`:''}<div class="actions">${btn('recipe-detail',tr('Rezept & Fundorte ↗','Recipe & locations ↗'),r.id)}${i?btn('detail',tr('Itemdetails ↗','Item details ↗'),r.item):''}</div></section></div>`;
 simUpdate();
}
const pct=n=>Math.abs(n)<.05?'±0 %':(n>0?'+':'')+fmt(n,1)+' %';
function simUpdate(){
 const r=data.crafting.recipes.find(r=>r.id===simRecipe),el=$('#sim-values');if(!r||!el)return;const i=im.get(r.item)||{stats:{}},slots=simSlots(r.tiers[0]?.requirements);
 for(const s of slots){const box=main.querySelector(`[data-sim-effect="${s.path}"]`);if(box)box.innerHTML=s.mods.map(m=>{const v=modifierAt(m,simQ(s)),dir=simStats[m.Key]?.[4]??0;if(!v)return `<span class="muted">${esc(simLabel(m.Key,i,m.Name))}: ${tr('keine Angabe','not specified')}</span>`;const d=v.a!==undefined?v.a:(v.f-1)*100,good=d*dir;return `<span>${esc(simLabel(m.Key,i,m.Name))} <b class="${Math.abs(d)<.05||!dir?'':good>0?'positive':'negative'}">${v.a!==undefined?(d>0?'+':'')+d:pct(d)}</b></span>`;}).join('');}
 if(!slots.length){el.innerHTML='';return;}
 const now=simTotals(slots,simQ),top=simTotals(slots,()=>1000);let several=false,missing=false;const rows=[];
 for(const [key,e] of now){if(e.missing)missing=true;if(!e.n)continue;const def=simStats[key]||[null,null,1,'',0],base=def[1]?.(i),t=top.get(key),known=Number.isFinite(base)&&base!==0;if(e.n>1&&!e.a&&key!=='itemresource_powergeneration')several=true;
  const calc=x=>base*x.f+x.a,show=x=>known?fmt(calc(x)/def[2],def[2]===.001?3:1)+def[3]:x.a?(x.a>0?'+':'')+x.a:pct((x.f-1)*100),delta=e.a||!e.f?e.a:(e.f-1)*100,additive=key==='itemresource_powergeneration';
  rows.push({key,known,label:simLabel(key,i,e.name),base:known?fmt(base/def[2],def[2]===.001?3:1)+def[3]:'±0 %',now:show(e),top:show(t),delta,additive,good:delta*def[4],dir:def[4],e,t});}
 const dmg=rows.find(x=>x.key==='weapon_damage'),rate=rows.find(x=>x.key==='weapon_firerate');
 if(dmg&&i.type!=='WeaponMining'&&i.stats.dps){const f=dmg.e.f*(rate?.e.f||1),g=dmg.t.f*(rate?.t.f||1);rows.unshift({label:'DPS',known:true,base:fmt(i.stats.dps),now:fmt(i.stats.dps*f),top:fmt(i.stats.dps*g),delta:(f-1)*100,good:f-1,dir:1});}
 el.innerHTML=`<div class="table-wrap"><table class="sim-table"><thead><tr><th>${tr('WERT','STAT')}</th><th>STANDARD</th><th>${tr('DEIN BAU','YOUR BUILD')}</th><th>${tr('BEI 1000','AT 1000')}</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.label)}</td><td>${x.base}</td><td>${x.known?`<b>${x.now}</b> `:''}<span class="${Math.abs(x.delta)<.05||!x.dir?'muted':x.good>0?'positive':'negative'}">${x.additive?(x.delta>0?'+':'')+x.delta:pct(x.delta)}</span></td><td>${x.top}</td></tr>`).join('')}</tbody></table></div>`
 +`<p class="tiny muted">${tr('Standard ist das normale Item aus dem Handel. Qualität 500 entspricht bei den meisten Bauteilen genau diesem Wert.','Standard is the regular store item. For most parts, quality 500 matches it exactly.')}${several?' '+tr('Wirken mehrere Bauteile auf denselben Wert, multipliziere ich ihre Faktoren. Wie das Spiel sie verrechnet, ist nicht belegt, das Ergebnis kann also leicht abweichen.','Where several parts affect the same stat, their factors are multiplied. How the game combines them is not documented, so results may differ slightly.'):''}${missing?' '+tr('Für mindestens ein Bauteil nennt die Quelle keine Zahl. Es ist nicht eingerechnet.','The source gives no number for at least one part. It is not included.'):''}</p>`;
}
document.addEventListener('input',e=>{const t=e.target,p=t.dataset?.simRange??t.dataset?.simNumber;
 if(p!==undefined){if(t.value==='')return;simQuality[p]=Math.min(1000,Math.max(Number(t.min),Math.round(Number(t.value))||0));const other=main.querySelector(t.dataset.simRange!==undefined?`[data-sim-number="${p}"]`:`[data-sim-range="${p}"]`);if(other)other.value=simQuality[p];simUpdate();}
 if(t.id==='sim-search'){simQuery=t.value;later(()=>{const s=$('#sim-recipe');if(s)s.innerHTML=simOptions();});}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset?.simNumber!==undefined)t.value=simQuality[t.dataset.simNumber]??500;
 if(t.id==='sim-category'){simCategory=t.value;$('#sim-recipe').innerHTML=simOptions();}
 if(t.id==='sim-recipe'){simRecipe=t.value;simQuality={};simPick={};simulator();$('#sim-recipe')?.focus();}
 if(t.dataset?.simPick!==undefined){simPick[t.dataset.simPick]=Number(t.value);simulator();}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;
 if(a==='fab-view'){fabView=id;fabricator();main.scrollTo(0,0);}if(a==='sim-open')openSimulator(id);
 if(a==='sim-all'){for(const s of simSlots(data.crafting.recipes.find(r=>r.id===simRecipe).tiers[0].requirements)){const q=Math.max(s.min,Number(id));simQuality[s.path]=q;for(const el of main.querySelectorAll(`[data-sim-range="${s.path}"],[data-sim-number="${s.path}"]`))el.value=q;}simUpdate();}});