// Lagepläne für den Location Finder. Sie gehören CMDR Quattro und sind nicht im Download enthalten:
// Die App holt den Plan eines Ortes beim ersten Öffnen von der Karte und behält ihn auf dem PC.
const fs=require('node:fs/promises'),path=require('node:path');
const SITE='https://quattrobaje3na-png.github.io/Star-Citizen-Location-Finder/',KEEP=30*86400000;
const LOOT=['Loot containers','Weapon racks','Medical cabinets','Ship components','Commodity crates','Keycards','Datapads'];
// Dieselbe Kennung wie in data/places.json: FNV-1a über den kleingeschriebenen Namen
const hash=s=>{let h=0x811c9dc5;for(const b of new TextEncoder().encode(String(s).toLowerCase())){h^=b;h=Math.imul(h,0x01000193)>>>0;}return h.toString(16).padStart(8,'0');};
function convert(y){
 const count=(y.s||[]).length,tiers=y.ct&&y.ct.length===count?y.ct:'',s=[];
 (y.s||[]).forEach((q,i)=>{const k=LOOT.indexOf(y.sk[q[2]]);if(k>=0)s.push([Math.round(q[0]),Math.round(q[1]),k,q[3]||0,tiers?'CURL'.indexOf(tiers[i]):-1]);});
 const mark=n=>/turret/i.test(n)?0:/Med bed/.test(n)?1:/Keycard door/.test(n)?2:/^Elevator|Freight/.test(n)?3:-1;
 return {lv:(y.lv||[]).map(v=>({n:String(v.n),b:v.b.map(q=>q[1].flat().map(Math.round)),m:(v.m||[]).map(m=>[Math.round(m[0]),Math.round(m[1]),mark(y.mk[m[2]])]).filter(m=>m[2]>=0)})),s};
}
// Liegt eine Kopie vor, die jünger als 30 Tage ist, reicht sie. Ohne Internet gilt auch eine ältere.
async function cached(file,load){
 let old;try{old=JSON.parse(await fs.readFile(file,'utf8'));if(Date.now()-old.at<KEEP)return old.data;}catch{ /* noch keine Kopie */ }
 try{const data=await load();await fs.mkdir(path.dirname(file),{recursive:true});const tmp=file+'.'+process.hrtime.bigint()+'.tmp';await fs.writeFile(tmp,JSON.stringify({at:Date.now(),data}));await fs.rename(tmp,file);return data;}catch(e){if(old)return old.data;throw e;}
}
async function fetchPlan(id,dir,request){
 const m=/^([a-z0-9-]{1,40})\/([0-9a-f]{8})$/.exec(id);if(!m)throw Error('Unbekannter Ort');const [,key,h]=m;
 return cached(path.join(dir,key+'-'+h+'.json'),async()=>{
  const index=await cached(path.join(dir,key+'.json'),async()=>{const d=await request(SITE+key+'/data.json'),out={};for(const l of d.locations)if(l.ly||l.desc)out[hash(l.name)]=[l.ly||'',l.desc||''];return out;});
  const [ly,text]=index[h]||[];if(!/^[\w.-]{1,120}$/.test(ly||''))throw Error('Kein Lageplan');
  return {...convert(await request(SITE+key+'/layout/'+ly+'.json')),text};
 });
}
module.exports={fetchPlan,convert,hash,SITE};
