const failedImages=new Set();
// Bild des Items. Sondervarianten ohne eigenes Bild zeigen das Grundmodell und werden so gekennzeichnet.
const imageCache=new Map();
function imageFor(i){
 if(!i)return null;const all=window.BuddyImages||{};if(all[i.name])return {url:all[i.name],base:null};
 if(imageCache.has(i.id))return imageCache.get(i.id);let hit=null;
 const plain=i.name.replace(/\s*"[^"]+"/,'');
 if(plain!==i.name&&all[plain])hit={url:all[plain],base:plain};
 else if(sm?.has(i.id)){const words=i.name.split(' ');for(let n=words.length-1;n>=2&&!hit;n--){const base=words.slice(0,n).join(' ');if(all[base]&&shipNames.has(base))hit={url:all[base],base};}}
 imageCache.set(i.id,hit);return hit;
}
// Schiffsansicht über die interne Kennung. Sonderausgaben (…_wikelo, …_collector) fallen auf das Grundmodell zurück.
let shipViews={ships:{}};
const viewAlias={anvl_hornet_f7_mk2_collector_mod:'anvl_hornet_f7a_mk2',anvl_lightning_f8:'anvl_lightning_f8c','':'tmbl_nova'};
function shipView(s){
 if(!s||!sm?.has(s.id))return null;const id=String(s.className||'').toLowerCase(),all=shipViews.ships;
 const full=C.norm(s.name),named=Object.values(all).filter(v=>v.name.length>3&&full.endsWith(C.norm(v.name))).sort((a,b)=>b.name.length-a.name.length)[0];
 if(all[id])return {...all[id],exact:true};if(named)return {...named,exact:true};if(all[viewAlias[id]]&&(id||/Nova/.test(s.name)))return {...all[viewAlias[id]],exact:false};
 for(let k=id;(k.match(/_/g)||[]).length>1;){k=k.slice(0,k.lastIndexOf('_'));if(all[k])return {...all[k],exact:false};}
 return null;
}
function viewUrl(ref,size='small'){return ref?shipViews.host+ref[0]+'/'+shipViews[size]+'/'+ref[1]+'/':'';}
// Items und Komponenten sind immer Fotos. Nur Schiffe werden gezeichnet, ausser bei imageStyle 'photo'.
const drawn=()=>state?.settings?.imageStyle!=='photo';
// Reihenfolge der möglichen Bilder: Schiffsansicht, dann Foto. Nicht erreichbare werden übersprungen.
function pictures(i,large){
 if(!i||state?.settings?.itemImages===false)return [];const list=[],photo=imageFor(i),view=shipView(i);
 if(view&&drawn())list.push({url:viewUrl(view.angle,large?'medium':'small'),kind:'ship',base:view.exact?null:view.name});
 if(photo)list.push({url:photo.url,kind:'',base:photo.base});
 if(view&&!drawn())list.push({url:viewUrl(view.angle,large?'medium':'small'),kind:'ship',base:view.exact?null:view.name});
 return list.filter(p=>!failedImages.has(p.url));
}
function itemVisual(i,large=false){
 const pic=pictures(i,large)[0],kind=i&&sm?.has(i.id)?'Schiffe & Fahrzeuge':i?.category||'Weitere Items',hint=!pic?tr('Kein Bild verfügbar','No image available'):pic.base?tr('Bild zeigt: ','Image shows: ')+pic.base:'';
 return `<span class="item-visual ${itemTone(i)} ${large?'large':''}" data-visual="${esc(i?.id||'')}" ${hint?`title="${esc(hint)}"`:''}>${pic?`<img class="${pic.kind?'lines '+pic.kind:''}" src="${esc(pic.url)}" alt="${esc(i.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`:categoryIcon(kind)}</span>`;
}
// Große Blaupause mit zwei Ansichten und Maßen
function blueprint(s){
 const v=shipView(s);if(!v||state?.settings?.itemImages===false||failedImages.has(viewUrl(v.angle,'medium')))return itemVisual(s,true);
 const m=n=>Number(n).toLocaleString(state?.settings?.language==='en'?'en-US':'de-DE',{maximumFractionDigits:1})+' m';
 return `<div class="blueprint">${[['angle',tr('Schrägansicht','Angled view')],['top',tr('Draufsicht','Top view')]].filter(([k])=>v[k]&&!failedImages.has(viewUrl(v[k],'medium'))).map(([k,l])=>`<figure><img class="lines ship" src="${esc(viewUrl(v[k],'medium'))}" alt="${esc(s.name+' – '+l)}" decoding="async" referrerpolicy="no-referrer"><figcaption>${l}</figcaption></figure>`).join('')}<div class="measures">${v.size.every(n=>n>0)?[[tr('Länge','Length'),v.size[0]],[tr('Breite','Beam'),v.size[1]],[tr('Höhe','Height'),v.size[2]]].map(([l,n])=>`<span>${l} <b>${m(n)}</b></span>`).join(''):''}${v.exact?'':`<span>${tr('Ansicht: ','View: ')+esc(v.name)}</span>`}</div></div>`;
}
document.addEventListener('error',e=>{
 const img=e.target;if(!(img instanceof HTMLImageElement))return;failedImages.add(img.src);
 const box=img.closest('.item-visual');if(box){const id=box.dataset.visual,i=entry(id);if(i)box.outerHTML=itemVisual(i,box.classList.contains('large'));else img.remove();}
 else img.closest('figure')?.remove();
},true);
