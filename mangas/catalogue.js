// Catalogue mondial de mangas via l'API publique AniList.
// Les nombres de volumes sont des métadonnées de catalogue et peuvent différer selon les éditions.
(function(){
'use strict';
const endpoint='https://graphql.anilist.co';
let page=1,hasNext=false,busy=false;
const $=id=>document.getElementById(id);
const fields='id title{romaji english native} countryOfOrigin format status volumes chapters startDate{year} siteUrl coverImage{large} staff(perPage:3){edges{role node{name{full}}}}';
function country(code){return ({JP:'Japon',KR:'Corée du Sud',CN:'Chine',TW:'Taïwan'}[code]||code||'Origine non renseignée');}
async function request(term,p){
 const search=!!term;
 const query=search
  ?'query ($page:Int,$search:String){Page(page:$page,perPage:20){pageInfo{hasNextPage} media(type:MANGA,search:$search,isAdult:false,sort:SEARCH_MATCH){'+fields+'}}}'
  :'query ($page:Int){Page(page:$page,perPage:20){pageInfo{hasNextPage} media(type:MANGA,isAdult:false,sort:POPULARITY_DESC){'+fields+'}}}';
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query,variables:search?{page:p,search:term}:{page:p}})});
 if(!response.ok)throw new Error('Le catalogue ne répond pas (erreur '+response.status+'). Réessaie plus tard.');
 const json=await response.json();
 if(json.errors&&json.errors.length)throw new Error(json.errors[0].message||'Erreur du catalogue.');
 return json.data.Page;
}
function draw(items){
 const root=$('catalogResults');root.replaceChildren();
 if(!items.length){root.textContent='Aucun résultat trouvé.';return;}
 items.forEach(m=>{
  const card=document.createElement('div');card.className='catalog-card';
  if(m.coverImage&&m.coverImage.large){const img=document.createElement('img');img.src=m.coverImage.large;img.alt='Couverture du manga';img.loading='lazy';card.append(img);}
  const info=document.createElement('div');info.className='catalog-info';
  const title=document.createElement('b');title.textContent=(m.title&& (m.title.english||m.title.romaji||m.title.native))||'Titre non renseigné';
  const author=m.staff&&m.staff.edges&&m.staff.edges.length&&m.staff.edges[0].node&&m.staff.edges[0].node.name?m.staff.edges[0].node.name.full:'';
  const meta=document.createElement('small');meta.textContent=[author,country(m.countryOfOrigin),m.format||'Format non renseigné',m.volumes?m.volumes+' tome(s) référencé(s)':'Nombre de tomes inconnu',m.startDate&&m.startDate.year||''].filter(Boolean).join(' • ');
  info.append(title,meta);card.append(info);
  const add=document.createElement('button');add.textContent='＋ Ajouter';
  add.addEventListener('click',()=>{
   const name=(m.title&&(m.title.english||m.title.romaji||m.title.native))||'Manga sans titre';
   if(series.some(s=>s.anilistId===m.id||s.name.toLocaleLowerCase()===name.toLocaleLowerCase())){add.textContent='Déjà ajouté';add.disabled=true;return;}
   const known=Number.isInteger(m.volumes)&&m.volumes>0;
   series.push({id:'anilist-'+m.id,anilistId:m.id,name,author,count:known?m.volumes:1,owned:[],volumeCountKnown:known,source:'AniList',sourceUrl:m.siteUrl||'https://anilist.co',country:country(m.countryOfOrigin),format:m.format||''});
   save();render();add.textContent='Ajouté ✓';add.disabled=true;
  });
  card.append(add);root.append(card);
 });
}
async function load(p=1){
 if(busy)return;busy=true;$('catalogMessage').textContent='Chargement…';$('catalogResults').replaceChildren();
 try{
  const term=$('catalogSearch').value.trim();const data=await request(term,p);
  page=p;hasNext=data.pageInfo.hasNextPage;draw(data.media);
  $('catalogPages').classList.remove('hidden');$('catalogPageLabel').textContent='Page '+page;
  $('catalogPrev').disabled=page<=1;$('catalogNext').disabled=!hasNext;
  $('catalogMessage').textContent=data.media.length+' résultats affichés • Source : AniList.';
 }catch(error){$('catalogMessage').textContent=error.message;$('catalogPages').classList.add('hidden');}
 finally{busy=false;}
}
$('catalogSearchBtn').addEventListener('click',()=>load(1));
$('catalogSearch').addEventListener('keydown',e=>{if(e.key==='Enter')load(1);});
$('catalogPopularBtn').addEventListener('click',()=>{$('catalogSearch').value='';load(1);});
$('catalogPrev').addEventListener('click',()=>{if(page>1)load(page-1);});
$('catalogNext').addEventListener('click',()=>{if(hasNext)load(page+1);});
load(1);
})();