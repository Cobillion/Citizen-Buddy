const {app,BrowserWindow,ipcMain,dialog,shell,session,screen,net}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path'),zlib=require('node:zlib');const {promisify}=require('node:util');const gzip=promisify(zlib.gzip),gunzip=promisify(zlib.gunzip);const core=require('./core.cjs');
let win,dataset,views,places,busy=false;const root=()=>app.getPath('userData');const dataPath=n=>path.join(root(),n);
const empty=()=>({schema:1,loadouts:[],shopping:[],favorites:[],observations:[],settings:{autoUpdate:true,alwaysOnTop:false}});let state=empty();
let atomicId=0;async function atomic(p,data){const tmp=p+'.'+(++atomicId)+'.tmp';await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(tmp,data);await fs.rename(tmp,p);}
async function readJson(p){return JSON.parse(await fs.readFile(p,'utf8'));}
// Über Chromium laden: Node lehnt mit seiner eigenen Zertifikatsliste GitHub sonst als abgelaufen ab.
const download=(url,options)=>net.fetch(url,{...options,cache:'no-store'});
async function request(url){const res=await download(url,{headers:{'User-Agent':'CitizenBuddy/0.4 (unofficial Star Citizen companion)','Accept':'application/json'},signal:AbortSignal.timeout(90000)});if(!res.ok)throw Error(`HTTP ${res.status} bei ${new URL(url).hostname}`);const text=await res.text();if(text.length>200000000)throw Error('Quelldatei zu groß');return JSON.parse(text);}
async function uex(name){let err;for(const host of ['api.uexcorp.space','api.uexcorp.uk'])try{const d=await request(`https://${host}/2.0/${name}`);if(d.status!=='ok'||!Array.isArray(d.data)||!d.data.length)throw Error('Ungültige oder leere Antwort: '+name);return d.data;}catch(e){err=e;}throw err;}
const progress=text=>win&&!win.isDestroyed()&&win.webContents.send('sync-progress',text);
async function sync(force=false){if(busy)return {ok:false,error:'Eine Aktualisierung läuft bereits.'};busy=true;
 try{
  progress('Prüfe Datenquellen …');
  let rawCache;{try{rawCache=JSON.parse(await gunzip(await fs.readFile(dataPath('raw.json.gz'))));}catch{try{rawCache=JSON.parse(await gunzip(await fs.readFile(path.join(__dirname,'data/raw.json.gz'))));}catch{rawCache={};}}}
  const source=require('./source.cjs'),next={...rawCache},revision=await source.chooseRevision(request,rawCache.revision);
  if(next.revision?.sha!==revision.sha||!next.blueprints?.length||!next.contractIndex?.length){Object.assign(next,await source.fetchRevision(revision.sha,progress,download,revision.repo));}
  next.revision=revision;
  const endpoints=[['vehicles','vehicles'],['stations','space_stations'],['cities','cities'],['outposts','outposts'],['terminals','terminals'],['itemPrices','items_prices_all'],['shipPrices','vehicles_purchases_prices'],['rentalPrices','vehicles_rentals_prices'],['commodities','commodities'],['rawPrices','commodities_raw_prices_all'],['commodityPrices','commodities_prices_all'],['refineryMethods','refineries_methods'],['refineryYields','refineries_yields']];
  for(let n=0;n<endpoints.length;n+=2){progress(`Aktualisiere Händler und Orte (${n+1}/${endpoints.length}) …`);await Promise.all(endpoints.slice(n,n+2).map(async([key,endpoint])=>next[key]=await uex(endpoint)));}
  next.miningFetched=new Date().toISOString();next.missionGuide=dataset.missionGuide;
  progress('Prüfe und speichere Daten …');const normalized=core.normalize(next,dataset);if(normalized.items.length<100||normalized.ships.length<20||normalized.locations.length<10||!normalized.crafting||normalized.crafting.recipes.length<100||!normalized.mining||normalized.mining.buyers.length<50)throw Error('Datenprüfung fehlgeschlagen; vorhandener Stand bleibt erhalten.');
  await atomic(dataPath('raw.json.gz'),await gzip(JSON.stringify(next)));await atomic(dataPath('catalog.json'),JSON.stringify(normalized));const patched=dataset.meta?.revision?.sha!==normalized.meta.revision?.sha;dataset=normalized;
  // Neue Schiffe kommen mit Patches. Schlägt das fehl, bleiben die bisherigen Ansichten.
  if(patched||!(Date.now()-new Date(views.fetched)<30*86400000))try{progress('Aktualisiere Schiffsansichten …');views=await require('./views.cjs').fetchViews(request);await atomic(dataPath('ship-views.json'),JSON.stringify(views));}catch{}
  progress('Aktualisierung abgeschlossen');return {ok:true,data:dataset,views};
 }catch(e){progress('Offline-Stand bleibt verfügbar');return {ok:false,error:e.message};}finally{busy=false;}
}
// Persönliche Daten. Eine unlesbare Datei wird zur Seite gelegt statt beim nächsten Speichern überschrieben.
async function loadProfile(){
 const p=dataPath('profile.json');let text;try{text=await fs.readFile(p,'utf8');}catch{return;}
 try{state=core.validateBackup(JSON.parse(text));state.settings??={};}catch{await fs.copyFile(p,dataPath('profile-defekt-'+Date.now()+'.json')).catch(()=>{});}
}
async function loadCatalog(){
 const seed=()=>readJson(path.join(__dirname,'data/seed.json'));let bundled;
 try{dataset=await readJson(dataPath('catalog.json'));if(dataset.schema!==1||!dataset.items?.length)throw Error('Cache');}catch{try{dataset=bundled=await seed();}catch{return firstStart();}}
 if(!dataset.ships?.[0]?.equipmentTree||dataset.format!==core.format){
  try{let raw;try{raw=JSON.parse(await gunzip(await fs.readFile(dataPath('raw.json.gz'))));}catch{raw=JSON.parse(await gunzip(await fs.readFile(path.join(__dirname,'data/raw.json.gz'))));}
   if(raw.revision?.sha===dataset.meta.revision?.sha){const meta=dataset.meta;dataset=core.normalize(raw,dataset);dataset.meta=meta;await atomic(dataPath('catalog.json'),JSON.stringify(dataset));}
  }catch{ /* Keep the last working catalog if migration is unavailable. */ }
 }
 if(!dataset.mining||!dataset.crafting){try{bundled??=await seed();}catch{return firstStart();}dataset.mining??=bundled.mining;dataset.crafting??=bundled.crafting;}
 dataset.missionGuide=await readJson(path.join(__dirname,'data/mission-guide.json'));
 try{views=await readJson(dataPath('ship-views.json'));if(!views.ships)throw 0;}catch{views=await readJson(path.join(__dirname,'data/ship-views.json')).catch(()=>({ships:{}}));}
}
// Der Quellcode und der Download enthalten keine Spieldaten. Beim ersten Start holt die App sie aus den Quellen.
async function firstStart(){
 dataset={missionGuide:await readJson(path.join(__dirname,'data/mission-guide.json'))};views={ships:{}};
 const r=await sync();if(!r.ok)throw Error('Der erste Start braucht Internet, um die Spieldaten zu laden. Bitte Verbindung prüfen und neu starten. / The first start needs an internet connection to load the game data. Please check it and restart. ('+r.error+')');
}
// Fensterplatz merken, aber nur verwenden, wenn er noch auf einem Bildschirm liegt.
async function savedBounds(){
 try{const b=await readJson(dataPath('window.json'));if(![b.x,b.y,b.width,b.height].every(Number.isInteger))return {};
  const a=screen.getDisplayMatching(b).workArea;return b.x<a.x+a.width-80&&b.x+b.width>a.x+80&&b.y<a.y+a.height-60&&b.y>=a.y-10?b:{};}catch{return {};}
}
async function start(){
 await loadProfile();const ready=loadCatalog();ready.catch(()=>{});
 session.defaultSession.setPermissionRequestHandler((_wc,_p,cb)=>cb(false));
 win=new BrowserWindow({width:1180,height:860,...await savedBounds(),minWidth:360,minHeight:300,backgroundColor:'#05090e',title:'Citizen Buddy',icon:path.join(__dirname,'ui/icon.png'),autoHideMenuBar:true,titleBarStyle:'hidden',titleBarOverlay:{color:'#080f16',symbolColor:'#8fa9b8',height:43},webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 win.setAlwaysOnTop(!!state.settings?.alwaysOnTop);win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
 let boundsTimer;const keep=()=>{clearTimeout(boundsTimer);boundsTimer=setTimeout(()=>{if(!win.isDestroyed()&&!win.isMinimized()&&!win.isMaximized())atomic(dataPath('window.json'),JSON.stringify(win.getBounds())).catch(()=>{});},800);};win.on('resize',keep);win.on('move',keep);
 ipcMain.handle('bootstrap',async()=>{await ready;places??=await readJson(path.join(__dirname,'data/places.json')).catch(()=>null);return {data:dataset,state,views,places};});
 // Lageplan eines Ortes: aus dem Paket, falls er dort liegt, sonst von der Karte von CMDR Quattro
 ipcMain.handle('place-plan',async(_e,id)=>{
  const [key,h]=String(id).split('/');if(!/^[a-z0-9-]{1,40}$/.test(key))throw Error('Unbekannter Ort');
  try{const all=JSON.parse(await gunzip(await fs.readFile(path.join(__dirname,'data/place-plans',key+'.json.gz')))),plan=all.shapes[all.at[h]];if(plan)return plan;}catch{ /* nicht im Paket */ }
  return require('./places.cjs').fetchPlan(id,dataPath('place-plans'),request);
 });
 ipcMain.handle('sync',()=>sync(true));
 let saving=Promise.resolve();ipcMain.handle('save-state',(_e,next)=>{core.validateBackup(next);state=next;win.setAlwaysOnTop(!!state.settings?.alwaysOnTop);saving=saving.catch(()=>{}).then(()=>atomic(dataPath('profile.json'),JSON.stringify(next)));return saving.then(()=>true);});
 ipcMain.handle('export-state',async()=>{const {canceled,filePath}=await dialog.showSaveDialog(win,{defaultPath:'Citizen-Buddy-Backup.json',filters:[{name:'JSON',extensions:['json']}]});if(canceled)return false;await fs.writeFile(filePath,JSON.stringify(state,null,2));return true;});
 ipcMain.handle('import-state',async()=>{const {canceled,filePaths}=await dialog.showOpenDialog(win,{filters:[{name:'Citizen Buddy Backup',extensions:['json']}],properties:['openFile']});if(canceled)return null;if((await fs.stat(filePaths[0])).size>5000000)throw Error('Sicherung zu groß');const next=core.validateBackup(await readJson(filePaths[0]));const answer=await dialog.showMessageBox(win,{type:'question',buttons:['Abbrechen','Sicherung übernehmen'],defaultId:0,cancelId:0,message:'Gespeicherte Loadouts, Favoriten, Einkaufsliste und Beobachtungen durch diese Sicherung ersetzen?'});if(answer.response!==1)return null;await atomic(dataPath('profile.json'),JSON.stringify(next));state=next;win.setAlwaysOnTop(!!state.settings?.alwaysOnTop);return state;});
 ipcMain.handle('external',(_e,url)=>{const u=new URL(url);if(u.protocol!=='https:'||!['www.erkul.games','erkul.games','uexcorp.space','github.com','starcitizen.tools','quattrobaje3na-png.github.io'].includes(u.hostname))throw Error('Link nicht freigegeben');return shell.openExternal(u.href);});
 await win.loadFile(path.join(__dirname,'ui/index.html'));
}
// Zwei laufende Kopien würden sich gegenseitig die gespeicherten Daten überschreiben.
app.setAppUserModelId('citizen-buddy');
if(app.requestSingleInstanceLock()){app.on('second-instance',()=>{if(win&&!win.isDestroyed()){if(win.isMinimized())win.restore();win.focus();}});app.whenReady().then(start).catch(e=>{dialog.showErrorBox('Citizen Buddy',String(e?.message||e));app.quit();});}else app.quit();
app.on('window-all-closed',()=>app.quit());
