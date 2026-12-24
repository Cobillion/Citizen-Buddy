// Ansichten der Schiffe von FleetYards.net (Fanprojekt). Gespeichert werden nur Verweise und Maße, keine Bilder.
const HOST='https://api.fleetyards.net/files/representations/redirect/';
// .../redirect/<Bild>/<Größe>/<Datei>/  ->  [Bild, Größe, Datei]
function parts(url){if(typeof url!=='string'||!url.startsWith(HOST))return null;const p=url.slice(HOST.length).split('/').filter(Boolean);return p.length===3?p:null;}
function buildViews(models){
 const out={host:HOST,small:'',medium:'',ships:{}};
 for(const m of models){
  const id=String(m.scIdentifier||m.slug||'').toLowerCase(),row={};if(!id)continue;
  for(const [key,name] of [['angle','angledView'],['top','topView']]){const v=m.media?.[name],s=parts(v?.smallUrl),l=parts(v?.mediumUrl);if(!s||!l)continue;out.small||=s[1];out.medium||=l[1];if(s[1]===out.small&&l[1]===out.medium)row[key]=[s[0],s[2]];}
  if(!row.angle)continue;
  const x=m.metrics||{};row.size=[x.length,x.beam,x.height].map(n=>Number(n)||0);row.name=m.name;out.ships[id]=row;
 }
 return out;
}
async function fetchViews(request){
 const models=[];for(let page=1;page<=10;page++){const r=await request('https://api.fleetyards.net/v1/models?perPage=240&page='+page);models.push(...(r.items||[]));if(page>=(r.meta?.pagination?.totalPages||1))break;}
 const views=buildViews(models);if(Object.keys(views.ships).length<100)throw Error('Schiffsansichten unvollständig');views.fetched=new Date().toISOString();return views;
}
module.exports={buildViews,fetchViews};
