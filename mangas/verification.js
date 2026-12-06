// Vérification bibliographique par série avec l'API Mangainfo (lecture seule).
// Couverture : éditions japonaises originales et éditions anglaises répertoriées.
// Les éditions françaises ne sont pas certifiées par cette API.
(function(){
'use strict';
const API='https://mangainfo.com/api/v1';
const norm=s=>(s||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
async function get(path){
 const r=await fetch(API+path,{headers:{Accept:'application/json'}});
 if(!r.ok)throw new Error(r.status===404?'Cette série ne figure pas dans Mangainfo.':r.status===429?'Trop de vérifications rapprochées. Réessaie dans une minute.':'Le service de vérification est momentanément indisponible.');
 return r.json();
}
function addLine(root,label,value){
 const p=document.createElement('div');const b=document.createElement('b');b.textContent=label+': ';p.append(b,document.createTextNode(value));root.append(p);
}
window.verifyMangaVolumes=async function(series,article){
 const panel=article.querySelector('.verification');panel.style.display='block';panel.replaceChildren();
 const loading=document.createElement('span');loading.textContent='Vérification des références…';panel.append(loading);
 try{
  const search=await get('/series?q='+encodeURIComponent(series.name)+'&page=1');
  const matches=search.data||[];
  const wanted=norm(series.name);
  const match=matches.find(x=>norm(x.title)===wanted)||matches.find(x=>norm(x.title).includes(wanted)||wanted.includes(norm(x.title)));
  if(!match||!match.slug)throw new Error('Aucune fiche correspondante trouvée avec certitude. Le nombre de tomes reste à vérifier.');
  const [detail,volumes]=await Promise.all([get('/series/'+encodeURIComponent(match.slug)),get('/series/'+encodeURIComponent(match.slug)+'/volumes')]);
  const d=detail.data||{},v=volumes.data||{};
  panel.replaceChildren();
  const heading=document.createElement('b');heading.textContent='Références bibliographiques trouvées';panel.append(heading);
  if(Number.isFinite(d.volumes_japan))addLine(panel,'Édition japonaise',d.volumes_japan+' tomes référencés');
  else addLine(panel,'Édition japonaise','nombre non renseigné');
  if(Number.isFinite(d.volumes_english))addLine(panel,'Édition anglaise',d.volumes_english+' tomes référencés');
  else addLine(panel,'Édition anglaise','nombre non renseigné');
  addLine(panel,'Édition française','non couverte par cette source — à vérifier séparément');
  if(d.status_japan)addLine(panel,'Statut au Japon',d.status_japan==='finished'?'Terminée':d.status_japan);
  if(d.status_english)addLine(panel,'Statut en anglais',d.status_english);
  const list=Array.isArray(v.volumes)?v.volumes:Array.isArray(v)?v:[];
  if(list.length){
   const sub=document.createElement('div');sub.style.marginTop='6px';sub.textContent='Références de tomes disponibles :';panel.append(sub);
   list.slice(0,12).forEach(item=>{
    const bits=[item.label||('Tome '+(item.volume_number||item.number||'?')),item.isbn13?'ISBN '+item.isbn13:'',item.release_date||''].filter(Boolean);
    const line=document.createElement('div');line.textContent='• '+bits.join(' — ');panel.append(line);
   });
   if(list.length>12){const more=document.createElement('div');more.textContent='… et '+(list.length-12)+' autre(s) référence(s).';panel.append(more);}
  }
  const link=document.createElement('a');link.href=d.url||match.url||('https://mangainfo.com/series/'+match.slug);link.target='_blank';link.rel='noopener';link.textContent='Consulter la fiche source Mangainfo';link.style.cssText='display:inline-block;margin-top:7px;color:#d9baff';panel.append(link);
  const note=document.createElement('div');note.style.marginTop='5px';note.textContent='Source : Mangainfo. Les données indiquent les volumes répertoriés par cette base, pas une garantie exhaustive de toutes les éditions. Vérifie les ISBN et l’éditeur avant de valider ta collection.';panel.append(note);
 }catch(e){panel.replaceChildren();const msg=document.createElement('span');msg.textContent=e.message||'Vérification impossible.';panel.append(msg);}
};
})();