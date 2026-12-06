// Vérification bibliographique par série avec Mangainfo.
// Cette source couvre surtout les éditions japonaises et anglaises, pas toutes les éditions locales.
(function(){
'use strict';
const API='https://mangainfo.com/api/v1';
const norm=s=>(s||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
async function get(path){
 const r=await fetch(API+path,{headers:{Accept:'application/json'}});
 if(!r.ok)throw new Error(r.status===404?'Série introuvable dans Mangainfo.':r.status===429?'Trop de vérifications rapprochées. Réessaie dans une minute.':'Service de vérification indisponible.');
 return r.json();
}
function line(root,label,value){
 const p=document.createElement('div'),b=document.createElement('b');
 b.textContent=label+': ';p.append(b,document.createTextNode(value));root.append(p);
}
window.verifyMangaVolumes=async function(series,article){
 const panel=article.querySelector('.verification');panel.style.display='block';panel.replaceChildren();
 const loading=document.createElement('span');loading.textContent='Vérification du nombre de tomes…';panel.append(loading);
 try{
  const search=await get('/series?q='+encodeURIComponent(series.name)+'&page=1');
  const matches=search.data||[],wanted=norm(series.name);
  const match=matches.find(x=>norm(x.title)===wanted)||matches.find(x=>norm(x.title).includes(wanted)||wanted.includes(norm(x.title)));
  if(!match||!match.slug)throw new Error('Aucune correspondance suffisamment fiable. Le nombre affiché reste à vérifier.');
  const [detail,volumes]=await Promise.all([get('/series/'+encodeURIComponent(match.slug)),get('/series/'+encodeURIComponent(match.slug)+'/volumes')]);
  const d=detail.data||{},v=volumes.data||{};
  panel.replaceChildren();
  const heading=document.createElement('b');heading.textContent='Résultat de la vérification';panel.append(heading);
  line(panel,'Nombre affiché dans ta collection',series.count+' tome(s)'+(series.edition?' — '+series.edition:' — édition non précisée'));
  const comparisons=[];
  if(Number.isInteger(d.volumes_japan)&&d.volumes_japan>0)comparisons.push(['Japon',d.volumes_japan]);
  if(Number.isInteger(d.volumes_english)&&d.volumes_english>0)comparisons.push(['Anglais',d.volumes_english]);
  if(comparisons.length){
   comparisons.forEach(([label,count])=>{
    const result=count===series.count?'même nombre que ta fiche':'différent de ta fiche';
    line(panel,'Référence '+label,count+' tome(s) — '+result);
   });
   const note=document.createElement('div');note.style.marginTop='6px';
   note.textContent='Attention : une différence peut être normale, car les éditions et découpages varient selon les pays. Ne remplace pas automatiquement ton nombre : choisis l’édition exacte (éditeur et langue).';
   panel.append(note);
  }else line(panel,'Nombre de tomes','non renseigné par cette source');
  line(panel,'Édition française','non couverte de façon fiable par cette source — à vérifier chez l’éditeur français');
  if(d.status_japan)line(panel,'Statut au Japon',d.status_japan==='finished'?'Terminée':d.status_japan);
  if(d.status_english)line(panel,'Statut en anglais',d.status_english);
  const list=Array.isArray(v.volumes)?v.volumes:Array.isArray(v)?v:[];
  if(list.length){
   const sub=document.createElement('div');sub.style.marginTop='7px';sub.textContent='Exemples de références de tomes (ISBN et dates lorsqu’ils sont disponibles) :';panel.append(sub);
   list.slice(0,10).forEach(item=>{
    const bits=[item.label||('Tome '+(item.volume_number||item.number||'?')),item.isbn13?'ISBN '+item.isbn13:'',item.release_date||''].filter(Boolean);
    const row=document.createElement('div');row.textContent='• '+bits.join(' — ');panel.append(row);
   });
   if(list.length>10){const more=document.createElement('div');more.textContent='… et '+(list.length-10)+' autre(s) référence(s).';panel.append(more);}
  }
  const link=document.createElement('a');link.href=d.url||match.url||('https://mangainfo.com/series/'+match.slug);link.target='_blank';link.rel='noopener';link.textContent='Consulter la fiche source Mangainfo';link.style.cssText='display:inline-block;margin-top:7px;color:#d9baff';panel.append(link);
  const foot=document.createElement('div');foot.style.marginTop='6px';foot.textContent='Vérification indicative : Mangainfo ne recense pas toutes les éditions mondiales. Le résultat confirme une référence japonaise ou anglaise, pas automatiquement l’édition française, allemande ou autre.';panel.append(foot);
 }catch(e){panel.replaceChildren();const msg=document.createElement('span');msg.textContent=e.message||'Vérification impossible.';panel.append(msg);}
};
})();