// Download a pinned data revision once; parse only needed entries, never extract paths to disk.
const tar=require('tar-stream'),zlib=require('node:zlib'),{Readable,Transform}=require('node:stream'),{pipeline}=require('node:stream/promises'),core=require('./core.cjs');
async function readArchive(body,progress=()=>{}){
 const result={contractIndex:[]},wanted={'items.json':'items','ships.json':'ships','starmap_positions.json':'positions','blueprints.json':'blueprints','resources/resources.json':'resources','resources/locations.json':'resourceLocations'};
 const extract=tar.extract();let total=0,contracts=0;
 const limit=new Transform({transform(chunk,_enc,cb){total+=chunk.length;cb(total>2500000000?Error('Spieldatenarchiv zu groß'):null,chunk);}});
 extract.on('entry',(header,stream,next)=>{const file=header.name.split('/').slice(1).join('/'),key=wanted[file],contract=/^contracts\/[^/]+\.json$/.test(file);if(!key&&!contract){stream.resume();stream.on('end',next);return;}if(header.size>200000000){extract.destroy(Error('Quelldatei zu groß'));return;}const chunks=[];stream.on('data',c=>chunks.push(c));stream.on('error',e=>extract.destroy(e));stream.on('end',()=>{try{const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(key)result[key]=data;else{const c=core.compactContract(data);if(c)result.contractIndex.push(c);contracts++;if(contracts%500===0)progress('Prüfe Rezept-Fundorte ('+contracts+' Verträge) …');}next();}catch(e){extract.destroy(e);}});});
 await pipeline(body,zlib.createGunzip(),limit,extract);
 if(!Array.isArray(result.items)||result.items.length<100||!Array.isArray(result.ships)||result.ships.length<20||!Array.isArray(result.positions?.entities)||!Array.isArray(result.blueprints)||result.blueprints.length<100||!result.resources?.length||!result.resourceLocations?.length||!result.contractIndex.length)throw Error('Spieldatenarchiv unvollständig');return result;
}
async function fetchRevision(sha,progress=()=>{},fetcher=fetch,repo=WIKI){if(![WIKI,FALLBACK].includes(repo))throw Error('Unbekannte Datenquelle');if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Ungültige Datenrevision');progress('Lade neue Spieldaten mit Rezepten und Fundorten …');const res=await fetcher('https://codeload.github.com/'+repo+'/tar.gz/'+sha,{signal:AbortSignal.timeout(600000),headers:{'User-Agent':'CitizenBuddy/0.4'}});if(!res.ok)throw Error('Spieldatenarchiv: HTTP '+res.status);return readArchive(Readable.fromWeb(res.body),progress);}
// Hauptquelle ist das Star Citizen Wiki. Nur solange es eine ältere Spielversion hat als die Ausweichquelle
// (gleiches Format, Privatperson), kommen die Daten von dort. Zieht das Wiki nach, gilt wieder das Wiki.
const WIKI='StarCitizenWiki/scunpacked-data',FALLBACK='Azharran/sc-unpacked-data';
const version=text=>{const m=/(\d+)\.(\d+)(?:\.(\d+))?/.exec(String(text||''));return m?[+m[1],+m[2],+(m[3]||0)]:null;};
const compare=(a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
const versionOf=r=>version(String(r?.message||'').split('\n')[0]);
async function latest(request,repo){const c=await request(`https://api.github.com/repos/${repo}/commits/master`);if(!/^[a-f0-9]{40}$/.test(c.sha))throw Error('Ungültige Datenrevision');return {sha:c.sha,date:c.commit.committer.date,message:c.commit.message,repo};}
async function fallback(request){
 const r=await latest(request,FALLBACK),info=(await request(`https://raw.githubusercontent.com/${FALLBACK}/${r.sha}/_version.json`)).jeu,v=version(info?.patch);
 if(!v||!/^\d+$/.test(info.changelist))throw Error('Ausweichquelle ohne Versionsangabe');
 // Nur veröffentlichte Versionen, keine Testserver-Daten.
 const live=version((await request('https://api.uexcorp.space/2.0/game_versions')).data?.live);if(!live||compare(v,live)>0)throw Error('Ausweichquelle ist noch nicht live');
 return {...r,message:`${v.join('.')}-LIVE.${info.changelist}\n\nVorübergehend aus ${FALLBACK}, bis das Star Citizen Wiki diese Version hat.`};
}
async function chooseRevision(request,cached){
 const wiki=await latest(request,WIKI),wv=versionOf(wiki);if(!wv)return wiki;
 let best=wiki;try{const f=await fallback(request);if(compare(versionOf(f),wv)>0)best=f;}catch{ /* Ohne Ausweichquelle bleibt das Wiki. */ }
 // Fällt die Ausweichquelle aus, nicht auf eine ältere Spielversion zurückfallen.
 const cv=versionOf(cached);return cached?.repo===FALLBACK&&cv&&compare(cv,versionOf(best))>0?cached:best;
}
module.exports={readArchive,fetchRevision,chooseRevision,WIKI,FALLBACK};
