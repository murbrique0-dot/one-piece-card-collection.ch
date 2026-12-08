// Vérification d'une fiche manga avec l'édition française papier de Scrinis.
(function(){
'use strict';
const API='https://scrin.is/api/v1';
const norm=s=>String(s||'').normalize('NFKC').toLocaleLowerCase('fr').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
async function get(url){
 const r=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(18000)});
 if(!r.ok)throw new Error(r.status===429?'Limite de vérification atteinte. Réessaie plus tard.':'Source temporairement indisponible (HTTP '+r.status+').');
 return r.json();
}
function line(root,label,value){
 const p=document.createElement('div'),b=document.createElement('b');
 b.textContent=label+': ';p.append(b,document.createTextNode(String(value)));root.append(p);
}
window.verifyMangaVolumes=async function(series,article){
 const panel=article.querySelector('.verification');panel.style.display='block';panel.replaceChildren();
 const loading=document.createElement('span');loading.textContent='Recherche de l’édition française papier…';panel.append(loading);
 try{
  const search=await get(API+'/search?q='+encodeURIComponent(series.name)+'&limit=20');
  const matches=Array.isArray(search.items)?search.items:[];
  const match=matches.find(x=>!x.nsfw&&norm(x.title)===norm(series.name));
  if(!match||!match.public_n)throw new Error('Aucune correspondance exacte et sûre trouvée. Cette fiche reste à vérifier manuellement.');
  const detail=await get(API+'/series/'+encodeURIComponent(match.public_n));
  const editions=Array.isArray(detail.editions)?detail.editions:[];
  const french=editions.filter(e=>String(e.lang||'').toLowerCase().startsWith('fr')&&String(e.medium||'').toLowerCase()==='print'&&Number(e.volume_count)>0)
   .sort((a,b)=>Number(b.volume_count)-Number(a.volume_count)||Number(!!b.is_primary)-Number(!!a.is_primary));
  panel.replaceChildren();
  const heading=document.createElement('b');heading.textContent='Résultat du contrôle';panel.append(heading);
  line(panel,'Ta fiche',series.count+' tome(s)'+(series.edition?' — '+series.edition:' — édition non précisée'));
  if(!french.length){
   line(panel,'Édition française papier','Aucun nombre confirmé trouvé dans la source.');
   line(panel,'Statut','À vérifier — aucun changement automatique effectué.');
  }else{
   const edition=french[0],count=Number(edition.volume_count);
   line(panel,'Édition trouvée',[edition.publisher,edition.edition,'français papier'].filter(Boolean).join(' • '));
   line(panel,'Nombre recensé en français',count+' tome(s)');
   line(panel,'Comparaison',Number(series.count)===count?'Même nombre que ta fiche.':'Différent de ta fiche ('+series.count+' contre '+count+').');
   if(edition.edition&&edition.medium&&edition.lang){
    const params=new URLSearchParams({edition:edition.edition,medium:edition.medium,edition_lang:edition.lang});
    try{
     const volumeDetail=await get(API+'/series/'+encodeURIComponent(match.public_n)+'?'+params.toString());
     const volumes=Array.isArray(volumeDetail.volumes)?volumeDetail.volumes:[];
     const nums=[...new Set(volumes.map(v=>Number(v.n)).filter(n=>Number.isInteger(n)&&n>0))].sort((a,b)=>a-b);
     if(nums.length){
      const missing=Array.from({length:count},(_,i)=>i+1).filter(n=>!nums.includes(n));
      line(panel,'Numéros de tomes fournis',nums.length+' numéro(s) distinct(s)');
      line(panel,'Contrôle de la liste',missing.length?'Liste incomplète : numéros non recensés '+missing.join(', '):nums.length===count?'Liste complète de 1 à '+count+'.':'Aucun numéro manquant dans la plage 1 à '+count+', mais le nombre de références diffère du total annoncé.');
     }else line(panel,'Liste détaillée des tomes','Non fournie par la source ; seul le total de l’édition est disponible.');
    }catch(e){line(panel,'Liste détaillée des tomes','Impossible à vérifier : '+e.message);}
   }else line(panel,'Liste détaillée des tomes','Paramètres d’édition incomplets dans la source.');
   line(panel,'Statut','Nombre confirmé par la fiche Scrinis ; contrôle des références de tomes indiqué séparément.');
  }
  const link=document.createElement('a');link.href=match.url||('https://scrin.is/fr/series/'+match.public_n);link.target='_blank';link.rel='noopener';link.textContent='Ouvrir la fiche source';link.style.cssText='display:inline-block;margin-top:7px;color:#d9baff';panel.append(link);
  const foot=document.createElement('div');foot.style.marginTop='6px';foot.textContent='Les éditions peuvent avoir des découpages différents. Cette vérification ne modifie jamais tes tomes cochés ni le nombre de ta fiche.';panel.append(foot);
 }catch(e){panel.replaceChildren();const msg=document.createElement('span');msg.textContent=e.message||'Vérification impossible.';panel.append(msg);}
};
})();
