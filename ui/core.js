/* Shared pure data logic: used by desktop, import pipeline and tests. */
(function(root,factory){if(typeof module==='object')module.exports=factory();else root.BuddyCore=factory()})(this,()=>{
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const equip=new Set(['WeaponGun','Shield','Cooler','PowerPlant','QuantumDrive','WeaponMining','MiningModifier','Missile','SalvageHead','SalvageModifier','TractorBeam','Radar','JumpDrive']);
const types={Turret:'Türme & Aufhängungen',MissileLauncher:'Raketenaufhängungen',WeaponMount:'Waffenaufhängungen',WeaponGun:'Schiffswaffen',Shield:'Schilde',Cooler:'Kühler',PowerPlant:'Kraftwerke',QuantumDrive:'Quantum-Antriebe',WeaponMining:'Mining-Laser',MiningModifier:'Mining-Module',Missile:'Raketen',SalvageHead:'Salvage-Köpfe',SalvageModifier:'Salvage-Module',WeaponPersonal:'Handwaffen',Char_Armor_Helmet:'Helme',Char_Armor_Torso:'Rüstung',Char_Armor_Arms:'Rüstung',Char_Armor_Legs:'Rüstung',Char_Armor_Undersuit:'Undersuits',Paints:'Lackierungen',Radar:'Radar',TractorBeam:'Traktorstrahlen',TowingBeam:'Traktorstrahlen',JumpDrive:'Jump-Antriebe',
 TurretBase:'Türme & Aufhängungen',UtilityTurret:'Türme & Aufhängungen',GroundVehicleMissileLauncher:'Raketenaufhängungen',WeaponDefensive:'Gegenmaßnahmen',BombLauncher:'Bomben & Minen',Bomb:'Bomben & Minen',SpaceMine:'Bomben & Minen',EMP:'EMP & Quantum-Sperre',QuantumInterdictionGenerator:'EMP & Quantum-Sperre',
 Module:'Schiffsmodule',FuelTank:'Tanks & Treibstoff',QuantumFuelTank:'Tanks & Treibstoff',ExternalFuelTank:'Tanks & Treibstoff',FuelIntake:'Tanks & Treibstoff',MainThruster:'Triebwerke',ManneuverThruster:'Triebwerke',Armor:'Schiffspanzerung',LifeSupportGenerator:'Lebenserhaltung',DockingCollar:'Andocktechnik',DockingAnimator:'Andocktechnik',ToolArm:'Werkzeugarme',
 Cargo:'Fracht & Behälter',Container:'Fracht & Behälter',InventoryContainer:'Fracht & Behälter',Battery:'Batterien & Chips',RemovableChip:'Batterien & Chips',Currency:'Währung',Flair_Surface:'Dekoration',Flair_Wall:'Dekoration',Flair_Floor:'Dekoration',Flair_Cockpit:'Dekoration',Misc:'Gegenstände',Usable:'Gegenstände',Bottle:'Gegenstände',NOITEM_Vehicle:'Fahrzeug-Datensätze'};
 // Teile, die fest zum Schiff gehören (Sitze, Türschalter, Steuergeräte). Im Katalog nur auf Wunsch.
 const internalTypes=new Set(['Door','DoorController','SeatAccess','Seat','SeatDashboard','ControlPanel','Display','Elevator','Relay','LightController','AttachedPart','FlightController','ShieldController','MissileController','WheeledController','WeaponController','CoolerController','CommsController','EnergyController','TargetSelector','SelfDestruct','AIModule','Crafter','SalvageFillerStation','NOITEM_Vehicle','Usable','DockingAnimator','Armor','FuelTank','QuantumFuelTank','FuelIntake']);
 const isInternal=i=>internalTypes.has(i.type);
const fpsCategories=['Helme','Brustrüstung','Armrüstung','Beinrüstung','Undersuits','Rucksäcke','Handwaffen','Waffenaufsätze','Munition & Magazine','Werkzeuge','Werkzeugaufsätze','Medizin','Verbrauchsmaterial','Gadgets','Granaten & Signalmittel','Kleidung','Persönliche Geräte','Verpflegung'];
function fpsCategory(i){
 const armor={Char_Armor_Helmet:'Helme',Char_Armor_Torso:'Brustrüstung',Char_Armor_Arms:'Armrüstung',Char_Armor_Legs:'Beinrüstung',Char_Armor_Undersuit:'Undersuits',Char_Armor_Backpack:'Rucksäcke',Char_Clothing_Backpack:'Rucksäcke'};
 if(armor[i.type])return armor[i.type];
 if(i.type?.startsWith('Char_Clothing_')||['Char_Accessory_Eyes','Char_Head_Piercings'].includes(i.type))return 'Kleidung';
 const spec=i.specs||i.stdItem?.DescriptionData||{};
 if(i.type==='WeaponPersonal'){
  if(/medical device/i.test(spec['Item Type']||''))return 'Medizin';
  if(i.subType==='Gadget')return 'Werkzeuge';
  if(i.subType==='Grenade')return 'Granaten & Signalmittel';
  return 'Handwaffen';
 }
 if(i.type==='WeaponAttachment')return ['Magazine','Missile'].includes(i.subType)?'Munition & Magazine':i.subType==='Utility'?'Werkzeugaufsätze':'Waffenaufsätze';
 if(i.type==='FPS_Consumable')return ['Medical','MedPack'].includes(i.subType)?'Medizin':'Verbrauchsmaterial';
 if(i.type==='Gadget')return 'Gadgets';
 if(i.type==='Grenade')return 'Granaten & Signalmittel';
 if(['MobiGlas','Suit'].includes(i.type))return 'Persönliche Geräte';
 if(['Food','Drink'].includes(i.type))return 'Verpflegung';
 return null;
}
function categoryFor(i){
 if(i.type==='Misc'){if(['Mineable','Harvestable'].includes(i.subType))return 'Rohstoffe';if(i.subType==='Mission')return 'Missionsgegenstände';if(/^Flair|Trophy/.test(i.subType||''))return 'Dekoration';}
 return fpsCategory(i)||types[i.type]||(internalTypes.has(i.type)?'Bordtechnik':'Weitere Items');
}
const services={refinery:'Raffinerie',weapons:'Waffenladen',components:'Bauteile',medical:'Klinik',repair:'Reparatur',refuel:'Tanken',cargo:'Frachtzentrum',ships:'Schiffskauf',rental:'Schiffsmiete',shops:'Geschäfte'};
function port(p,index=0){return {id:p.PortId||p.PortName||String(index),name:(p.Path||[p.HardpointName||p.PortName||'Slot']).join(' / ').replaceAll('hardpoint_','').replaceAll('_',' '),min:p.MinSize??p.Size??1,max:p.MaxSize??p.Size??1,types:p.CompatibleTypes||[],tags:p.PortTags||p.Tags||[],required:p.RequiredTags||[],editable:p.Editable===true||p.Uneditable===false,installed:p.UUID||null,children:(p.Loadout||[]).filter(c=>c.UUID).map(c=>({name:c.HardpointName,id:c.UUID})),type:(p.Type||p.CompatibleTypes?.[0]?.Type||'').split('.')[0]};}
function flatten(loadout,out=[]){for(const p of loadout||[]){const t=(p.Type||'').split('.')[0];if(equip.has(t)||(p.CompatibleTypes||[]).some(x=>equip.has(x.Type)&&x.Type!=='WeaponGun'))out.push(port(p,out.length));if(!['WeaponMining','SalvageHead','QuantumDrive'].includes(t))flatten(p.Loadout,out);}return out;}
function compatible(p,i){if(!p||!i||!p.editable||i.archived||i.size<p.min||i.size>p.max)return false;
 const match=p.types.some(t=>t.Type===i.type&&(!t.SubTypes?.length||t.SubTypes.includes(i.subType)||i.subType==='UNDEFINED'));
 if(!match)return false;
 const canonical=t=>String(t).replace(/^\$/,'');const tags=new Set([...(p.tags||[]),...(p.required||[])].map(canonical)),itags=new Set([...(i.tags||[]),...(i.required||[])].map(canonical));
 return (i.required||[]).every(t=>tags.has(canonical(t)))&&(p.required||[]).every(t=>itags.has(canonical(t)));}

function compactContract(c){
 if(!c.Blueprints?.length||c.NotForRelease)return null;
 const unique=xs=>[...new Set(xs.filter(Boolean))];
 const locs=Object.values(c.LocationPools||{}).flatMap(p=>(p.ResolvedLocations||[]).map(l=>l.Name));
 const available=(c.AvailabilityLocations||[]).flatMap(p=>(p.ResolvedLocations||[]).map(l=>l.Name));
 return {id:c.UUID,title:c.DisplayTitle||c.Title||c.DebugName,faction:c.MissionGiver||c.Faction?.Name||'Unbekannt',type:c.MissionType?.Name||'',locations:unique(locs),available:unique(available),systems:unique((c.RequiredLocations||[]).map(l=>l.Name)),rank:c.MinStanding?.Name||'',reputation:c.MinStanding?.MinReputation??null,illegal:!!c.Illegal,prerequisites:(c.Prerequisites||[]).filter(p=>(p.RequiredCount||0)>0).map(p=>({count:p.RequiredCount,missions:(p.RequiredMissions||[]).map(m=>m.Title||m.DebugName),tags:(p.RequiredTags||[]).map(t=>t.Name)})),pools:c.Blueprints.map(p=>({chance:p.Chance??null,id:p.PoolUUID,blueprints:(p.PoolContents||[]).map(i=>i.BlueprintUUID).filter(Boolean)}))};
}
function normalizeCrafting(raw){
 if(!raw.blueprints?.length)return null;
 const contracts=raw.contractIndex||[],by=new Map();
 for(const c of contracts)for(const p of c.pools)for(const id of p.blueprints){if(!by.has(id))by.set(id,[]);if(!by.get(id).some(x=>x.id===c.id))by.get(id).push({id:c.id,poolSize:p.blueprints.length,poolChance:p.chance});}
 const recipes=raw.blueprints.filter(b=>b.Kind==='creation'&&b.Output?.Name&&b.UUID).map(b=>({id:b.UUID,name:b.Output.Name,item:b.Output.UUID,category:categoryFor({type:b.Output.Type,subType:b.Output.Subtype})||'Weitere Rezepte',default:!!b.Availability?.Default,pools:(b.Availability?.RewardPools||[]).map(p=>p.Key),contracts:by.get(b.UUID)||[],tiers:(b.Tiers||[]).map(t=>({index:t.TierIndex,seconds:t.CraftTimeSeconds,requirements:t.Requirements})),dismantle:b.Dismantle||null}));
 return {revision:raw.revision,recipes,contracts,resources:normalizeResources(raw.resources||[],raw.resourceLocations||[])};
}
// Schreibweisen der Quellen: Iron (Ore), Raw Ouratite, Hephaestanite (R)
function resourceBase(name){return norm(String(name||'').replace(/^Raw\s+/i,'').replace(/\s*\((?:Raw|Ore|R)\)\s*$/i,'')).replace('quantainium','quantanium');}
// Mittlerer Anteil eines Materials am Gestein. Ohne Prozentangaben (Pflanzen, Fundstücke) zählt das ganze Vorkommen.
function materialContent(parts){const known=parts.filter(p=>Number.isFinite(p.MinPercentage)&&Number.isFinite(p.MaxPercentage));return known.length?Math.min(1,known.reduce((n,p)=>n+(p.MinPercentage+p.MaxPercentage)/200*(p.Probability??1),0)):1;}
function normalizeResources(resources,providers){
 const rm=new Map(resources.map(r=>[r.UUID,r])),materials=new Map(),add=(id,name)=>{if(!name||name.startsWith('<='))return;const key=resourceBase(name);if(!materials.has(key))materials.set(key,{key,name,sites:[]});};
 for(const r of resources)for(const part of [...(r.Composition?.Parts||[]),...(r.Parts||[])])add(part.ResourceTypeUUID||part.UUID,part.Name);
 for(const provider of providers)for(const group of provider.Groups||[]){
  const shares=new Map();
  for(const deposit of group.Deposits||[]){const r=rm.get(deposit.ResourceUUID);if(!r||r.Kind==='salvageable')continue;
   let parts=r.Composition?.Parts||r.Parts||[];
   if(deposit.ResourceTypeUuids?.length)parts=parts.filter(p=>deposit.ResourceTypeUuids.includes(p.ResourceTypeUUID)||p.ResourceTypes?.some(t=>deposit.ResourceTypeUuids.includes(t.ResourceTypeUUID)));
   const names=new Set(parts.map(p=>p.Name).filter(Boolean));for(const name of names){const key=resourceBase(name);if(!materials.has(key))continue;const p=Number(deposit.RelativeProbability)||0,e=shares.get(key)||{weight:0,content:0};e.weight+=p;e.content+=p*materialContent(parts.filter(x=>x.Name&&resourceBase(x.Name)===key));shares.set(key,e);}
  }
  const method=group.GroupName.includes('SpaceShip')?'Schiff':group.GroupName.includes('GroundVehicle')?'Bodenfahrzeug / ROC':group.GroupName.includes('FPS')?'Hand-Mining':'Sammeln / Vorkommen';
  for(const [key,{weight,content}] of shares)if(weight>0)for(const l of provider.Locations||[]){if(!l.Name||l.MatchStrategy==='none')continue;const sites=materials.get(key).sites;const row={name:l.Name,system:l.System||'',method,weight,content:Math.round(content*1e5)/1e5,group:group.GroupName};const prev=sites.find(s=>s.name===row.name&&s.system===row.system&&s.group===row.group);if(prev){prev.weight=Math.max(prev.weight,weight);prev.content=Math.max(prev.content,row.content);}else sites.push(row);}
 }
 return [...materials.values()].map(m=>({...m,sites:m.sites.sort((a,b)=>b.content-a.content||b.weight-a.weight||a.name.localeCompare(b.name))}));
}
function recipeMaterials(node,multiplier=1,choices={},path='r'){
 if(!Number.isInteger(multiplier)||multiplier<1||multiplier>999)throw Error('Ungültige Herstellmenge');
 if(!node)return [];
 if(node.Kind==='resource'||node.Kind==='item')return [{name:node.Name||node.UUID,uuid:node.UUID,quantity:(node.QuantityScu??node.Quantity??0)*multiplier,unit:node.QuantityScu!==undefined?'SCU':'Stück',quality:node.MinQuality??null}];
 let children=(node.Children||[]).map((child,index)=>({child,index}));
 if(node.Kind==='group'&&children.length>(node.RequiredCount??children.length)){
  const chosen=choices[path];if(!Array.isArray(chosen)||chosen.length!==node.RequiredCount||new Set(chosen).size!==chosen.length||chosen.some(n=>!Number.isInteger(n)||n<0||n>=children.length))throw Error('Materialauswahl erforderlich: '+(node.Name||node.Key));
  children=children.filter(({index})=>chosen.includes(index));
 }
 const all=children.flatMap(({child,index})=>recipeMaterials(child,multiplier,choices,path+'.'+index));const merged=new Map();for(const m of all){const key=m.uuid+':'+m.unit+':'+m.quality;if(merged.has(key))merged.get(key).quantity+=m.quantity;else merged.set(key,{...m});}return [...merged.values()];
}

// UEX prices are in aUEC per SCU; price_sell is what the player receives.
function normalizeMining(raw){
 if(!raw.commodities?.length)return null;
 const tm=new Map((raw.terminals||[]).map(t=>[t.id,t]));
 const commodities=raw.commodities.filter(c=>c.is_available_live!==0&&c.is_visible!==0).map(c=>({id:c.id,parent:c.id_parent,name:c.name,raw:c.is_raw===1,extractable:c.is_extractable===1,refinable:c.is_refinable===1,refined:c.is_refined===1,harvestable:c.is_harvestable===1,inert:c.is_inert===1,volatile:c.is_volatile_time===1||c.is_volatile_qt===1,illegal:c.is_illegal===1,wiki:c.wiki||'',updated:c.date_modified}));
 const ids=new Set(commodities.map(c=>c.id)),by=new Map();
 for(const row of [...(raw.rawPrices||[]),...(raw.commodityPrices||[])]){
  const t=tm.get(row.id_terminal);if(!t||t.is_available_live===0||!ids.has(row.id_commodity)||!Number.isFinite(row.price_sell)||row.price_sell<=0)continue;
  const key=row.id_commodity+':'+row.id_terminal,prev=by.get(key);if(prev&&prev.updated>row.date_modified)continue;
  by.set(key,{id:key,commodity:row.id_commodity,terminalId:t.id,terminal:t.fullname||t.name,location:t.space_station_name||t.city_name||t.outpost_name||t.displayname||t.name,system:t.star_system_name||'',region:[t.planet_name,t.moon_name].filter(Boolean).join(' · '),price:row.price_sell,updated:row.date_modified,demand:Number.isFinite(row.scu_sell)?row.scu_sell:null,containerSizes:row.container_sizes||'',locationId:t.id_space_station?'station:'+t.id_space_station:t.id_city?'city:'+t.id_city:t.id_outpost?'outpost:'+t.id_outpost:null});
 }
 // Händler, bei denen der Spieler das Material kaufen kann
 const sellers=(raw.commodityPrices||[]).filter(r=>r.price_buy>0&&ids.has(r.id_commodity)&&tm.has(r.id_terminal)&&tm.get(r.id_terminal).is_available_live!==0).map(r=>{const t=tm.get(r.id_terminal);return {commodity:r.id_commodity,terminal:t.fullname||t.name,system:t.star_system_name||'',price:r.price_buy,quality:r.quality??null,updated:r.date_modified};});
 const yields=(raw.refineryYields||[]).filter(r=>ids.has(r.id_commodity)&&Number.isFinite(r.value)&&tm.get(r.id_terminal)?.is_available_live!==0).map(r=>({commodity:r.id_commodity,bonus:r.value,station:r.space_station_name||r.terminal_name,system:r.star_system_name,locationId:r.id_space_station?'station:'+r.id_space_station:null,updated:r.date_modified}));
 return {fetched:raw.miningFetched||new Date().toISOString(),commodities,buyers:[...by.values()],sellers,yields,methods:(raw.refineryMethods||[]).map(m=>({name:m.name,yield:m.rating_yield,cost:m.rating_cost,speed:m.rating_speed}))};
}
function refinedFor(ore,commodities){
 if(!ore?.refinable)return null;
 const valid=c=>c.id!==ore.id&&!c.raw&&c.refined;
 return commodities.find(c=>valid(c)&&c.id===ore.parent)||commodities.find(c=>valid(c)&&c.parent===ore.id)||null;
}
function sellOffers(mining,id,system=''){return (mining?.buyers||[]).filter(b=>b.commodity===id&&(!system||norm(b.system)===norm(system))).sort((a,b)=>b.price-a.price||a.terminal.localeCompare(b.terminal));}
function refiningComparison({rawSCU,outputSCU,fee,haul,rawPrice,refinedPrice}){
 const parsed=v=>v!==''&&v!==null&&v!==undefined&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
 const [q,o,f,h,r,p]=[rawSCU,outputSCU,fee,haul,rawPrice,refinedPrice].map(parsed);
 const raw=q!==null&&r>0?q*r:null;
 const refined=o!==null&&p>0&&f!==null&&h!==null?o*p-f-h:null;
 const breakEven=raw!==null&&p>0&&f!==null&&h!==null?(raw+f+h)/p:null;
 return {raw,refined,breakEven,delta:raw!==null&&refined!==null?refined-raw:null};
}

const mountTypes=new Set(['Turret','MissileLauncher','WeaponMount']);
function equipmentTree(rows){return (rows||[]).flatMap((p,n)=>{const node={...port(p,n),key:p.HardpointName||p.PortName||String(n),label:p.PortDisplayName||p.DisplayName||p.HardpointName||p.PortName||'Slot',nodes:equipmentTree(p.Loadout)};const t=(p.Type||'').split('.')[0];return equip.has(t)||mountTypes.has(t)||(p.CompatibleTypes||[]).some(t=>equip.has(t.Type)||mountTypes.has(t.Type))?[node]:node.nodes;});}
function activeEquipment(ship,selection,items){
 const im=items instanceof Map?items:new Map(items.map(i=>[i.id,i]));
 function walk(nodes,depth=0){if(depth>10)return [];return nodes.map(p=>{const assigned=Object.hasOwn(selection,p.id)?selection[p.id]:p.installed;const i=im.get(assigned);const valid=assigned===p.installed||(assigned===null&&p.editable)||!!i&&compatible(p,i);const id=valid?assigned:p.installed,item=im.get(id);let children=[];
 if(id&&id===p.installed)children=p.nodes||[];
 else if(item){
  function mounted(q,prefix){const id=prefix+'::'+q.id;return {...q,id,key:q.id,label:q.label||q.name,installed:q.fixedMount||null,nodes:(q.fixedNodes||[]).map(child=>mounted(child,id+'::'+q.fixedMount))};}
  children=(item.mountPorts||item.ports||[]).filter(q=>q.types.some(t=>equip.has(t.Type)||mountTypes.has(t.Type))).map(q=>mounted(q,p.id+'::'+item.id));
 }
 return {...p,current:id||null,item,changed:id!==p.installed,nodes:walk(children,depth+1)};});}
 return walk(ship.equipmentTree||ship.slots.map(p=>({...p,nodes:[]})));
}
function equipmentRows(tree,out=[]){for(const p of tree){out.push(p);equipmentRows(p.nodes||[],out);}return out;}
function reconcileEquipment(ship,selection,items){const rows=equipmentRows(activeEquipment(ship,selection,items)),result={};for(const p of rows)if(Object.hasOwn(selection,p.id)&&selection[p.id]===p.current)result[p.id]=selection[p.id];return result;}
function migrateEquipment(ship,slots={},modules={},items=[]){
 const next={...slots};
 function visit(nodes){for(const p of nodes){for(const child of p.nodes||[]){const legacy=p.id+'::'+p.current+'::'+child.key;if(Object.hasOwn(modules,legacy))next[child.id]=modules[legacy]||null;}visit(p.nodes||[]);}}
 visit(activeEquipment(ship,next,items));
 for(const [key,value] of Object.entries(modules))if(equipmentRows(activeEquipment(ship,next,items)).some(p=>p.id===key))next[key]=value||null;
 return reconcileEquipment(ship,next,items);
}
function equipmentStats(tree){let dps=0,shield=0,power=0,empty=0;for(const p of equipmentRows(tree)){const s=p.item?.stats;if(!s){if(!p.current&&p.editable)empty++;continue;}dps+=Number(s.dps)||0;shield+=Number(s.shield)||0;power+=Number(s.power)||0;}return {dps,shield,power,empty};}

// Some adapters contain a locked gimbal with an editable weapon inside.
// Recover that fixed infrastructure from recorded ship loadouts, never unlock the fixed socket.
function enrichFixedMounts(ships,im){
 function template(node){const item=im.get(node.installed);return {...node,id:node.key,installed:null,fixedMount:!node.editable&&mountTypes.has(item?.type)?item.id:null,fixedNodes:!node.editable&&mountTypes.has(item?.type)?(node.nodes||[]).map(template):[]};}
 for(const ship of ships)for(const parent of equipmentRows(ship.equipmentTree||[])){
  const item=im.get(parent.installed);if(!item)continue;
  for(const port of item.mountPorts||[]){if(port.editable||port.fixedMount)continue;const child=parent.nodes.find(n=>n.key===port.id);if(!child||child.editable||!mountTypes.has(im.get(child.installed)?.type)||!equipmentRows(child.nodes||[]).some(n=>n.editable))continue;
   port.fixedMount=child.installed;port.fixedNodes=(child.nodes||[]).map(template);port.fixedSource=ship.name;
  }
 }
}
// Vergleichswerte. Angaben aus dem Spieltext gehen vor, sonst zählen die technischen Daten.
const format=3;
function itemStats(i,s){
 const D=s.DescriptionData||{},W=s.Weapon,d=W?.Damage,personal=i.type==='WeaponPersonal',o={},set=(k,v)=>{if(Number.isFinite(v))o[k]=v;};
 if(personal&&d?.Burst>0&&W.Capacity>1)o.dps=d.Burst; // Bei einem einzigen Schuss wäre DPS eine reine Rechengröße.
 if(d){set('rpm',W.RateOfFire);if(personal){set('mag',W.Capacity);set('perMag',d.MaxPerMag);}const top=Object.entries(d.Dps||d.Alpha||{}).sort((a,b)=>b[1]-a[1])[0];if(top?.[1]>0)o.damageType=top[0];}
 set('health',s.Durability?.Health);set('em',s.Emission?.Em?.Maximum);set('ir',s.Emission?.Ir);
 const M=s.Missile;if(M){set('missileDamage',M.DamageTotal);set('missileSpeed',M.GCS?.LinearSpeed);set('lockTime',M.Targeting?.LockTime);set('lockRange',M.Targeting?.LockRangeMax);}
 const Q=s.QuantumDrive;if(Q){set('quantumSpeed',Q.StandardJump?.DriveSpeed);set('quantumSpool',Q.StandardJump?.SpoolUpTime);set('quantumCooldown',Q.StandardJump?.CooldownTime);set('quantumFuel',Q.FuelConsumptionSCUPerGM);}
 const A=s.Radar?.AimAssist;if(A){set('assistMin',A.DistanceMinAssignment);set('assistMax',A.DistanceMaxAssignment);}
 const T=s.TractorBeam;if(T&&!personal){set('tractorForce',T.MaxForce);set('tractorRange',T.MaxDistance);set('tractorFull',T.FullStrengthDistance);}
 if(/^Char_/.test(i.type)){
  const m=s.SuitArmor?.DamageResistance?.Physical?.Multiplier,t=/(-?\d+)\s*\/\s*(-?\d+)/.exec(D['Temp. Rating']||'');
  set('protection',parseFloat(D['Damage Reduction'])||(Number.isFinite(m)?Math.round((1-m)*100):NaN));
  set('tempMin',t?Number(t[1]):s.TemperatureResistance?.Minimum);set('tempMax',t?Number(t[2]):s.TemperatureResistance?.Maximum);
  set('radiation',parseFloat(D['Radiation Protection'])||s.RadiationResistance?.MaximumRadiationCapacity);set('radiationScrub',parseFloat(D['Radiation Scrub Rate'])||s.RadiationResistance?.RadiationDissipationRate);
  if(s.InventoryContainer?.SCU>0)set('storage',Math.round(s.InventoryContainer.SCU*1e6));
 }
 return o;
}
function normalize(raw,old=null){
 const fetched=new Date().toISOString();const terminals=raw.terminals||[];const tm=new Map(terminals.map(t=>[t.id,t]));const vehicles=new Map((raw.vehicles||[]).map(v=>[v.id,v]));
 const items=(raw.items||[]).filter(i=>i.reference&&i.name&&!i.name.startsWith('<=')&&!i.name.startsWith('@')).map(i=>{const s=i.stdItem||{};return {id:i.reference,className:i.className,name:i.name,type:i.type,subType:i.subType,size:i.size||0,grade:s.DescriptionData?.Grade||String(i.grade||''),category:categoryFor(i),manufacturer:s.Manufacturer?.Name||i.manufacturer||'',description:s.DescriptionText||s.Description||'',tags:s.Tags||[],required:s.RequiredTags||[],mountPorts:(s.Ports||[]).map((p,n)=>({...port(p,n),label:p.DisplayName||p.PortName})),ports:(s.Ports||[]).filter(p=>!p.Uneditable).map(port),stats:{dps:i.type==='WeaponGun'?s.Weapon?.Damage?.Burst:null,alpha:s.Weapon?.Damage?.AlphaTotal,range:s.Weapon?.EffectiveRange,shield:s.Shield?.MaxShieldHealth,regen:s.Shield?.MaxShieldRegen,power:s.ResourceNetwork?.Generation?.Power,powerUse:s.ResourceNetwork?.Usage?.Power?.Maximum,cooling:s.ResourceNetwork?.Generation?.Coolant,mining:s.MiningLaser?.PowerTransfer,moduleSlots:s.MiningLaser?.ModuleSlots,...itemStats(i,s)},specs:s.DescriptionData||{},salvageable:!!s.Durability?.Salvageable,offers:[],stockShips:[],archived:false};});
 const im=new Map(items.map(i=>[i.id,i]));
 const offer=(r,price,kind)=>{const t=tm.get(r.id_terminal)||r;return {price:Number(price),kind,terminal:t.fullname||t.name||r.terminal_name||'Unbekannter Händler',location:t.space_station_name||t.city_name||t.outpost_name||r.terminal_name||'',system:t.star_system_name||r.star_system_name||'',updated:r.date_modified,version:r.game_version||t.game_version||null,available:t.is_available_live!==0};};
 for(const r of raw.itemPrices||[]){let item=im.get(r.item_uuid);if(!item){const id=r.item_uuid||'uex-item-'+r.id_item;item=im.get(id);if(!item){item={id,name:r.item_name,type:'UEX',category:'Weitere Items',size:0,manufacturer:'',description:'Händlereintrag von UEX; technische Daten nicht zugeordnet.',stats:{},specs:{},offers:[],stockShips:[],ports:[],archived:false};items.push(item);im.set(id,item);}}
 if(r.price_buy>0)item.offers.push(offer(r,r.price_buy,'Kauf'));}
 const ships=(raw.ships||[]).filter(s=>s.Name&&s.UUID).map(s=>{const ship={id:s.UUID,className:s.ClassName,name:s.Name,manufacturer:s.Manufacturer?.Name||'',role:s.Role||s.Career||'',description:s.DescriptionText||s.Description||'',cargo:s.Cargo||0,crew:s.Crew||1,scm:s.FlightCharacteristics?.ScmSpeed||s.Systems?.FlightControllers?.Summary?.Speeds?.Scm||null,equipmentTree:equipmentTree(s.Loadout),slots:flatten(s.Loadout),offers:[],archived:false};for(const p of ship.slots){const item=im.get(p.installed);if(item&&!item.stockShips.includes(ship.name))item.stockShips.push(ship.name);}return ship;});
 enrichFixedMounts(ships,im);
 const sm=new Map(ships.map(s=>[s.id,s]));for(const [rows,key,kind] of [[raw.shipPrices,'price_buy','Kauf'],[raw.rentalPrices,'price_rent','Miete / Tag']])for(const r of rows||[]){const v=vehicles.get(r.id_vehicle);let s=v&&(sm.get(v.uuid||'uex-ship-'+v.id)||ships.find(s=>norm(s.name)===norm(v.name_full)));if(!s&&v){s={id:v.uuid||'uex-ship-'+v.id,name:v.name_full||v.name,manufacturer:'',role:'UEX',description:'Keine Einbauplatzdaten in dieser Quelle verfügbar.',slots:[],offers:[],archived:false};ships.push(s);sm.set(s.id,s);}if(s&&r[key]>0)s.offers.push(offer(r,r[key],kind));}
 // Preserve genuinely missing records from the previous successful snapshot; missing shops alone do not mean archived.
 for(const [now,before] of [[items,old?.items],[ships,old?.ships]]){const ids=new Set(now.map(i=>i.id));for(const i of before||[])if(!ids.has(i.id))now.push({...i,archived:true,offers:(i.offers||[]).map(o=>({...o,available:false}))});}
 const positions=raw.positions?.entities||[];const named=new Map(positions.filter(p=>!p.hidden).map(p=>[norm(p.name),p]));const locations=[];
 for(const [kind,rows] of [['station',raw.stations],['city',raw.cities],['outpost',raw.outposts]])for(const l of rows||[]){const pos=named.get(norm(l.name));const related=terminals.filter(t=>t['id_'+({station:'space_station',city:'city',outpost:'outpost'}[kind])]===l.id&&t.is_available_live!==0);
 const has=k=>related.some(t=>t[k]===1);const svc=[];for(const [key,yes] of Object.entries({refinery:l.has_refinery===1||has('is_refinery'),weapons:has('is_shop_fps'),components:has('is_shop_vehicle'),medical:l.has_clinic===1||has('is_medical'),repair:l.has_repair===1,refuel:l.has_refuel===1,cargo:l.has_cargo_center===1,ships:related.some(t=>t.type==='vehicle_buy'),rental:related.some(t=>t.type==='vehicle_rent'),shops:l.has_shops===1}))if(yes)svc.push(key);
 // FPS shops may sell only clothing; weapon locations below are verified using actual weapon inventory.
 const weaponTerminals=new Set((raw.itemPrices||[]).filter(r=>r.price_buy>0&&im.get(r.item_uuid)?.type==='WeaponPersonal').map(r=>r.id_terminal));
 if(svc.includes('weapons')&&!related.some(t=>weaponTerminals.has(t.id)))svc.splice(svc.indexOf('weapons'),1);
 locations.push({id:kind+':'+l.id,name:l.name,kind,system:l.star_system_name||pos?.system||'',region:[l.planet_name,l.moon_name,l.orbit_name].filter(Boolean).join(' · '),services:svc,position:pos?{x:pos.x,y:pos.y,z:pos.z}:null,available:l.is_available_live!==0&&!l.is_decommissioned,shops:related.filter(t=>t.type==='item'||t.type.startsWith('vehicle')).map(t=>t.fullname||t.name),updated:l.date_modified});}
 const origins=positions.filter(p=>!p.hidden&&p.name&&!p.name.startsWith('<=')).map((p,n)=>({id:p.uuid+':'+n,name:p.name,system:p.system,position:{x:p.x,y:p.y,z:p.z}}));
 return {schema:1,format,meta:{fetched,revision:raw.revision,uexFetched:fetched,source:(raw.revision?.repo||'StarCitizenWiki/scunpacked-data')+' + UEX',warnings:[]},items,ships,locations,origins,crafting:normalizeCrafting(raw)||old?.crafting||null,mining:normalizeMining(raw)||old?.mining||null,missionGuide:raw.missionGuide||old?.missionGuide||null};
}
function distance(a,b){if(!a?.position||!b?.position||norm(a.system)!==norm(b.system))return null;const p=a.position,q=b.position;if(![p.x,p.y,p.z,q.x,q.y,q.z].every(Number.isFinite))return null;return Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)/1000;}
function nearest(origin,locations,filters=[]){return locations.filter(l=>l.available&&filters.every(s=>l.services.includes(s))&&(!origin||norm(l.system)===norm(origin.system))).map(l=>({...l,distance:distance(origin,l)})).sort((a,b)=>(a.distance??Infinity)-(b.distance??Infinity)||a.name.localeCompare(b.name));}
function stats(ship,loadout,items){const im=new Map(items.map(i=>[i.id,i]));let dps=0,shield=0,power=0,unknown=0;for(const p of ship.slots){const i=im.get(loadout[p.id]||p.installed);if(!i){unknown++;continue;}dps+=Number(i.stats.dps)||0;shield+=Number(i.stats.shield)||0;power+=Number(i.stats.power)||0;}return {dps,shield,power,unknown};}
function validateBackup(b){if(!b||b.schema!==1||!Array.isArray(b.loadouts)||!Array.isArray(b.shopping)||!Array.isArray(b.favorites)||!Array.isArray(b.observations))throw Error('Keine gültige Citizen-Buddy-Sicherung.');if(JSON.stringify(b).length>5000000)throw Error('Sicherung zu groß.');if(b.loadouts.some(x=>typeof x.ship!=='string'||typeof x.name!=='string'||!x.slots||typeof x.slots!=='object')||b.shopping.some(x=>typeof x.id!=='string'||!Number.isInteger(x.qty)||x.qty<1||x.qty>999)||b.favorites.some(x=>typeof x!=='string')||b.observations.some(x=>typeof x.item!=='string'||typeof x.location!=='string'||!Number.isInteger(x.attempts)||!Number.isInteger(x.hits)||x.attempts<1||x.hits<0||x.hits>x.attempts))throw Error('Sicherung enthält ungültige Einträge.');
 const c=b.crafting;if(c!==undefined&&(!c||!Array.isArray(c.tasks)||!c.have||typeof c.have!=='object'||c.tasks.some(t=>typeof t?.id!=='string'||typeof t.recipe!=='string'||typeof t.name!=='string'||!Number.isInteger(t.qty)||t.qty<1||t.qty>999||!Array.isArray(t.materials)||t.materials.some(m=>typeof m?.name!=='string'||typeof m.unit!=='string'||!Number.isFinite(m.quantity)))||Object.values(c.have).some(n=>!Number.isFinite(n)||n<0)))throw Error('Sicherung enthält eine ungültige Materialliste.');
 return b;}
return {format,isInternal,migrateEquipment,equipmentTree,activeEquipment,equipmentRows,reconcileEquipment,equipmentStats,mountTypes,compactContract,normalizeCrafting,normalizeResources,resourceBase,recipeMaterials,normalizeMining,refinedFor,sellOffers,refiningComparison,normalize,compatible,flatten,types,fpsCategory,fpsCategories,categoryFor,services,distance,nearest,stats,validateBackup,norm};
});
