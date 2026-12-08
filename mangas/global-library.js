// Catalogue multi-sources et suivi des éditions par langue.
// AniList : mangas, one-shots, manhwa/manhua et light novels.
// Google Books : livres, artbooks et guides. Aucune base publique ne couvre toutes les éditions mondiales.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const root=document.querySelector('main');
if(!root)return;
const tabs=document.createElement('nav');
tabs.style.cssText='display:flex;gap:8px;margin:0 0 12px';
tabs.innerHTML='<button id="tabCatalogue" type="button" aria-pressed="true" style="flex:1">🌐 Catalogue mondial</button><button id="tabMine" type="button" aria-pressed="false" style="flex:1">📚 Mes mangas</button>';
root.insertBefore(tabs,root.querySelector('.toolbar'));
window.mangaViewMode='catalogue';
const panel=document.createElement('section');
panel.className='panel';
panel.style.cssText='margin:0 0 14px;line-height:1.5';
panel.innerHTML='<h2 style="margin:0 0 6px;color:#e0c8ff;font-size:19px">🌐 Catalogue mondial de mangas et livres</h2><p style="margin:0 0 10px;color:#aaa1b5;font-size:13px">Titres présents dans notre base intégrée : <strong id="localSeriesCount">0</strong>. Séries de manga indexées dans AniList : <strong id="aniListTotal">chargement…</strong>. Le total mondial exact n’est pas recensé par une source unique. Priorité au français ; l’anglais est recherché si aucune édition française n’est trouvée.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><input id="globalQuery" placeholder="Titre, auteur ou ISBN…" aria-label="Recherche internationale" style="grid-column:1/-1;background:#15121d;color:#fff;border:1px solid #393244;border-radius:9px;padding:11px"><select id="globalKind" style="background:#15121d;color:#fff;border:1px solid #393244;border-radius:9px;padding:10px"><option value="all">Toutes les catégories</option><option value="manga">Manga</option><option value="novel">Light novel / roman</option><option value="oneshot">One-shot</option><option value="manhwa">Manhwa</option><option value="manhua">Manhua</option><option value="artbook">Artbook</option><option value="guide">Guide / livre dérivé</option></select></div><div style="display:flex;gap:8px;margin-top:8px"><button id="globalSearch" type="button">Rechercher</button><button id="globalClear" type="button">Effacer</button></div><div id="globalResults" style="display:grid;gap:8px;margin-top:12px" aria-live="polite"></div><p id="globalStatus" role="status" style="color:#aaa1b5;font-size:12px;margin:8px 0 0">Base intégrée + AniList et Google Books. Les résultats dépendent de leurs catalogues. Pour les mangas, AniList décrit surtout l’œuvre originale ; Google Books aide à repérer une édition française puis anglaise. Vérifie toujours l’éditeur et l’ISBN.</p>';

const librarySources=document.createElement('section');
librarySources.style.cssText='margin-top:14px;padding-top:12px;border-top:1px solid #393244';
librarySources.innerHTML='<h3 style="margin:0 0 5px;color:#e0c8ff;font-size:16px">📖 Catalogues de bibliothèques</h3><p style="margin:0 0 9px;color:#aaa1b5;font-size:12px">Sources locales pour repérer des séries et éditions qui manquent. Ouvre un catalogue, vérifie les notices, puis recherche le titre ici pour l’ajouter. Les catalogues ne sont pas tous connectés par une API publique exploitable directement.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px"><a href="https://www.carouge.ch/vie-pratique/culture-fetes-et-loisirs/culture/bibliotheques" target="_blank" rel="noopener" style="padding:10px;border:1px solid #59436d;border-radius:9px;color:#e0c8ff;text-decoration:none;background:#15121d">Bibliothèques de Carouge ↗<small style="display:block;color:#aaa1b5;margin-top:3px">Portail officiel et accès au catalogue</small></a><a href="https://catalogue-bm.geneve.ch/" target="_blank" rel="noopener" style="padding:10px;border:1px solid #59436d;border-radius:9px;color:#e0c8ff;text-decoration:none;background:#15121d">Bibliothèques municipales de Genève ↗<small style="display:block;color:#aaa1b5;margin-top:3px">Catalogue des documents du réseau</small></a><a href="https://swisscovery.slsp.ch/" target="_blank" rel="noopener" style="padding:10px;border:1px solid #59436d;border-radius:9px;color:#e0c8ff;text-decoration:none;background:#15121d">Swisscovery ↗<small style="display:block;color:#aaa1b5;margin-top:3px">Réseau de bibliothèques suisses</small></a><a href="https://bib.rero.ch/" target="_blank" rel="noopener" style="padding:10px;border:1px solid #59436d;border-radius:9px;color:#e0c8ff;text-decoration:none;background:#15121d">RERO+ ↗<small style="display:block;color:#aaa1b5;margin-top:3px">Catalogue collectif RERO+</small></a><a href="https://ge.ch/edufloraopac/jsp/portal/index.jsp?action=search_expert_dip_opac&portalMenu=menu_search_expert_dip_opac" target="_blank" rel="noopener" style="padding:10px;border:1px solid #59436d;border-radius:9px;color:#e0c8ff;text-decoration:none;background:#15121d">BiblioDIP Genève ↗<small style="display:block;color:#aaa1b5;margin-top:3px">Réseau des bibliothèques scolaires</small></a></div>';
// Les liens de catalogues de bibliothèques ne sont plus affichés dans l’application.
const list=document.getElementById('seriesList');
root.insertBefore(panel,list||null);
const css=document.createElement('style');
css.textContent='.edition-area{padding:0 13px 13px}.edition-area details{border-top:1px solid #393244;padding-top:9px}.edition-area summary{cursor:pointer;color:#d9baff;font-weight:700}.edition-card{margin-top:9px;padding:10px;background:#15121d;border:1px solid #393244;border-radius:10px}.edition-card h4{margin:0 0 4px;font-size:14px}.edition-card p{margin:0 0 8px;color:#aaa1b5;font-size:12px}.edition-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(43px,1fr));gap:5px}.edition-volume{display:flex;align-items:center;justify-content:center;gap:4px;padding:6px 2px;border:1px solid #393244;border-radius:7px;font-size:11px;color:#aaa1b5}.edition-volume input{accent-color:#77d8ad}.edition-form{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:9px}.edition-form input,.edition-form select{min-width:0;width:100%;background:#100e16;color:#fff;border:1px solid #393244;border-radius:8px;padding:9px}.edition-form button{grid-column:1/-1}.global-result{display:flex;gap:9px;align-items:center;padding:9px;background:#15121d;border:1px solid #393244;border-radius:10px}.global-result img{width:45px;height:64px;object-fit:cover;border-radius:5px}.global-result .meta{flex:1;min-width:0}.global-result b{display:block}.global-result small{display:block;color:#aaa1b5;font-size:11px;line-height:1.4}.global-result button{font-size:12px;padding:8px}.edition-delete{margin-top:8px;font-size:11px;padding:6px 8px}';
document.head.append(css);

function safeCount(n){return Number.isInteger(n)&&n>0?Math.min(n,500):1;}
function addWork(item,button){
 const title=(item.title||'').trim();
 if(!title)return;
 const normTitle=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').replace(/[^a-z0-9]+/g,' ').trim();
 const existing=series.find(s=>(item.sourceId&&s.sourceId===item.sourceId)||normTitle(s.name)===normTitle(title));
 if(existing){button.textContent='Déjà ajouté';button.disabled=true;return;}
 const count=safeCount(item.count);
 const id='global-'+(item.sourceId||Date.now()+'-'+Math.random().toString(36).slice(2,7));
 series.push({id,sourceId:item.sourceId||'',name:title,author:item.author||'',count,owned:[],volumeCountKnown:!!item.known,kind:item.kind||'book',source:item.source||'',sourceUrl:item.url||'',cover:item.image||'',startYear:item.startYear||0,editions:item.editionLanguage?[{id:'edition-'+Date.now(),name:title,language:item.editionLanguage,publisher:item.publisher||'',format:item.kindLabel||'Livre',count:1,owned:[],isbn:item.isbn||'',url:item.url||''}]:[]});
 save();render();
 button.textContent='Ajouté ✓';button.disabled=true;
}
function card(item){
 const wrap=document.createElement('div');wrap.className='global-result';
 if(item.image){const img=document.createElement('img');img.src=item.image;img.alt='';img.loading='lazy';wrap.append(img);}
 const meta=document.createElement('div');meta.className='meta';
 const title=document.createElement('b');title.textContent=item.title||'Titre inconnu';
 const small=document.createElement('small');small.textContent=[item.author,item.kindLabel,item.extra,item.source].filter(Boolean).join(' • ');
 meta.append(title,small);wrap.append(meta);
 const btn=document.createElement('button');btn.textContent='＋ Ajouter';btn.addEventListener('click',()=>addWork(item,btn));wrap.append(btn);
 return wrap;
}
async function anilist(q,kind,lang){
 const formats={manga:'MANGA',novel:'NOVEL',oneshot:'ONE_SHOT',manhwa:'MANHWA',manhua:'MANHUA'};
 const fmt=formats[kind]||null;
 const query='query($page:Int,$search:String,$format:MediaFormat){Page(page:$page,perPage:15){media(type:MANGA,search:$search,format:$format,isAdult:false,sort:SEARCH_MATCH){id title{romaji english native} format countryOfOrigin volumes startDate{year} siteUrl coverImage{large} staff(perPage:2){edges{node{name{full}}}}}}}';
 const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query,variables:{page:1,search:q,format:fmt}})});
 if(!response.ok)throw new Error('AniList indisponible ('+response.status+').');
 const json=await response.json();if(json.errors)throw new Error('Erreur AniList.');
 return (json.data.Page.media||[]).map(m=>({title:m.title.english||m.title.romaji||m.title.native,author:m.staff?.edges?.[0]?.node?.name?.full||'',count:m.volumes||1,known:false,sourceId:'anilist-'+m.id,source:'AniList (œuvre, édition à confirmer)',url:m.siteUrl,image:m.coverImage?.large,kind:kind==='novel'?'light-novel':'manga',kindLabel:m.format||kind,startYear:m.startDate?.year||0,image:m.coverImage?.large||'',extra:[m.countryOfOrigin,m.startDate?.year,'nombre indicatif, pas spécifique à l’édition française'].filter(Boolean).join(' • ')}));
}
async function googleBooks(q,kind,lang){
 const isIsbn=/^[0-9]{10,13}$/.test(q);let query=q;
 if(kind==='artbook')query+=' artbook';
 if(kind==='guide')query+=' manga guide OR anime guide';
 if(kind==='novel')query+=' light novel';
 const params=new URLSearchParams({q:isIsbn?'isbn:'+q:'intitle:'+query,maxResults:'15',printType:'books',langRestrict:lang||'fr'});
 const response=await fetch('https://www.googleapis.com/books/v1/volumes?'+params.toString());
 if(!response.ok)throw new Error('Google Books indisponible ('+response.status+').');
 const json=await response.json();
 return (json.items||[]).map(b=>{
  const v=b.volumeInfo||{},id=b.id;
  const isbn=(v.industryIdentifiers||[]).find(x=>x.type==='ISBN_13')?.identifier||'';
  return {title:v.title||'Titre inconnu',author:(v.authors||[]).join(', '),count:1,known:false,sourceId:'gbooks-'+id,source:'Google Books',url:v.infoLink||('https://books.google.com/books?id='+id),image:(v.imageLinks?.thumbnail||'').replace('http://','https://'),startYear:Number(String(v.publishedDate||'').slice(0,4))||0,kind:kind==='artbook'?'artbook':kind==='guide'?'guide':kind==='novel'?'light-novel':kind==='manga'?'manga':kind==='manhwa'?'manhwa':kind==='manhua'?'manhua':'book',kindLabel:kind==='artbook'?'Artbook':kind==='guide'?'Guide / livre':kind==='novel'?'Light novel / roman':kind==='manga'?'Manga':kind==='manhwa'?'Manhwa':kind==='manhua'?'Manhua':'Livre',editionLanguage:(v.language||lang)==='fr'?'Français':'Anglais',publisher:v.publisher||'',isbn,extra:[v.publishedDate,isbn?'ISBN '+isbn:v.publisher].filter(Boolean).join(' • ')};
 });
}
// Base locale de découverte : titres de séries connus, sans inventer leurs éditions ni leur nombre de tomes.
const localMangaCatalog=[{"title":"Fullmetal Alchemist","aliases":[]},{"title":"Hunter x Hunter","aliases":[]},{"title":"Bleach","aliases":[]},{"title":"Death Note","aliases":[]},{"title":"Tokyo Ghoul","aliases":[]},{"title":"Black Clover","aliases":[]},{"title":"Fairy Tail","aliases":[]},{"title":"Blue Exorcist","aliases":[]},{"title":"Haikyu!!","aliases":[]},{"title":"Kuroko's Basket","aliases":[]},{"title":"Slam Dunk","aliases":[]},{"title":"Vagabond","aliases":[]},{"title":"Berserk","aliases":[]},{"title":"Vinland Saga","aliases":[]},{"title":"Kingdom","aliases":[]},{"title":"Golden Kamuy","aliases":[]},{"title":"The Promised Neverland","aliases":[]},{"title":"Dr. STONE","aliases":[]},{"title":"Fire Force","aliases":[]},{"title":"Soul Eater","aliases":[]},{"title":"D.Gray-man","aliases":[]},{"title":"Katekyo Hitman Reborn!","aliases":[]},{"title":"Gintama","aliases":[]},{"title":"Assassination Classroom","aliases":[]},{"title":"Food Wars!","aliases":[]},{"title":"The Seven Deadly Sins","aliases":[]},{"title":"Four Knights of the Apocalypse","aliases":[]},{"title":"Blue Lock","aliases":[]},{"title":"Ao Ashi","aliases":[]},{"title":"Dandadan","aliases":[]},{"title":"Sakamoto Days","aliases":[]},{"title":"Kaiju No. 8","aliases":[]},{"title":"Spy x Family","aliases":[]},{"title":"Frieren","aliases":[]},{"title":"Oshi no Ko","aliases":[]},{"title":"Kaguya-sama: Love Is War","aliases":[]},{"title":"Komi Can't Communicate","aliases":[]},{"title":"The Dangers in My Heart","aliases":[]},{"title":"My Dress-Up Darling","aliases":[]},{"title":"Bocchi the Rock!","aliases":[]},{"title":"Yotsuba&!","aliases":[]},{"title":"March Comes in Like a Lion","aliases":[]},{"title":"Your Lie in April","aliases":[]},{"title":"A Silent Voice","aliases":[]},{"title":"Orange","aliases":[]},{"title":"Nana","aliases":[]},{"title":"Paradise Kiss","aliases":[]},{"title":"Fruits Basket","aliases":[]},{"title":"Ouran High School Host Club","aliases":[]},{"title":"Skip Beat!","aliases":[]},{"title":"Cardcaptor Sakura","aliases":[]},{"title":"Sailor Moon","aliases":[]},{"title":"Magic Knight Rayearth","aliases":[]},{"title":"xxxHolic","aliases":[]},{"title":"Chobits","aliases":[]},{"title":"Tokyo Mew Mew","aliases":[]},{"title":"Inuyasha","aliases":[]},{"title":"Ranma ½","aliases":[]},{"title":"Urusei Yatsura","aliases":[]},{"title":"Maison Ikkoku","aliases":[]},{"title":"JoJo's Bizarre Adventure","aliases":[]},{"title":"Fist of the North Star","aliases":[]},{"title":"City Hunter","aliases":[]},{"title":"Saint Seiya","aliases":[]},{"title":"Captain Tsubasa","aliases":[]},{"title":"Hajime no Ippo","aliases":[]},{"title":"Initial D","aliases":[]},{"title":"MF Ghost","aliases":[]},{"title":"Beck","aliases":[]},{"title":"Nodame Cantabile","aliases":[]},{"title":"Black Butler","aliases":[]},{"title":"Pandora Hearts","aliases":[]},{"title":"The Case Study of Vanitas","aliases":[]},{"title":"Moriarty the Patriot","aliases":[]},{"title":"The Ancient Magus' Bride","aliases":[]},{"title":"To Your Eternity","aliases":[]},{"title":"The Apothecary Diaries","aliases":[]},{"title":"Ascendance of a Bookworm","aliases":[]},{"title":"That Time I Got Reincarnated as a Slime","aliases":[]},{"title":"Overlord","aliases":[]},{"title":"Re:Zero","aliases":[]},{"title":"Mushoku Tensei","aliases":[]},{"title":"Sword Art Online","aliases":[]},{"title":"No Game No Life","aliases":[]},{"title":"The Rising of the Shield Hero","aliases":[]},{"title":"Made in Abyss","aliases":[]},{"title":"Land of the Lustrous","aliases":[]},{"title":"Dorohedoro","aliases":[]},{"title":"Ajin: Demi-Human","aliases":[]},{"title":"Blame!","aliases":[]},{"title":"Knights of Sidonia","aliases":[]},{"title":"Parasyte","aliases":[]},{"title":"Monster","aliases":[]},{"title":"20th Century Boys","aliases":[]},{"title":"Pluto","aliases":[]},{"title":"Billy Bat","aliases":[]},{"title":"The Fable","aliases":[]},{"title":"Usogui","aliases":[]},{"title":"Liar Game","aliases":[]},{"title":"Akira","aliases":[]},{"title":"Ghost in the Shell","aliases":[]},{"title":"Nausicaä of the Valley of the Wind","aliases":[]},{"title":"The Girl from the Other Side","aliases":[]},{"title":"Witch Hat Atelier","aliases":[]},{"title":"Delicious in Dungeon","aliases":[]},{"title":"Dungeon Meshi","aliases":[]},{"title":"The Elusive Samurai","aliases":[]},{"title":"Undead Unluck","aliases":[]},{"title":"Mashle","aliases":[]},{"title":"World Trigger","aliases":[]},{"title":"Drifters","aliases":[]},{"title":"Hellsing","aliases":[]},{"title":"Claymore","aliases":[]},{"title":"Gantz","aliases":[]},{"title":"Deadman Wonderland","aliases":[]},{"title":"Prison School","aliases":[]},{"title":"Grand Blue Dreaming","aliases":[]},{"title":"The Way of the Househusband","aliases":[]},{"title":"Hinamatsuri","aliases":[]},{"title":"Barakamon","aliases":[]},{"title":"Silver Spoon","aliases":[]},{"title":"Astra Lost in Space","aliases":[]},{"title":"Planetes","aliases":[]},{"title":"Space Brothers","aliases":[]},{"title":"20th Century Boys","aliases":[]}];

function normalizeTitle(value){
 return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr').replace(/[^a-z0-9]+/g,' ').trim();
}
function localCatalogResults(q){
 const needle=normalizeTitle(q);
 if(needle.length<2)return [];
 return localMangaCatalog.filter(x=>[x.title,...x.aliases].some(v=>normalizeTitle(v).includes(needle))).slice(0,30).map(x=>({title:x.title,author:'',count:1,known:false,sourceId:'local-manga-'+x.title.toLowerCase().replace(/[^a-z0-9]+/g,'-'),source:'Base de données intégrée • édition et tomes à confirmer',kind:'manga',kindLabel:'Manga',extra:'Titre répertorié — nombre de tomes et édition française à vérifier'}));
}

function showLocalMatches(){
 const q=$('globalQuery').value.trim();
 const results=localCatalogResults(q);
 $('globalResults').replaceChildren();
 results.forEach(x=>$('globalResults').append(card(x)));
 if(q.length<2){$('globalStatus').textContent='Tape au moins 2 lettres pour chercher directement dans la base intégrée.';return;}
 $('globalStatus').textContent=results.length
  ? results.length+' titre(s) trouvé(s) directement dans la base intégrée. Appuie sur Rechercher pour compléter avec les catalogues externes.'
  : 'Aucun titre correspondant dans la base intégrée. Appuie sur Rechercher pour chercher aussi dans AniList et Google Books.';
}

async function search(){
 const q=$('globalQuery').value.trim(),kind=$('globalKind').value,lang='fr';
 if(!q){$('globalStatus').textContent='Saisis un titre, un auteur ou un ISBN.';return;}
 const normalized=normalizeTitle(q);
 const verified=[
  {match:['my hero academia','boku no hero academia','my hero'],title:'My Hero Academia',author:'Kohei Horikoshi',count:42,known:true,sourceId:'verified-my-hero-academia-fr',source:'Éditeur français Ki-oon — série française complète, 42 tomes',url:'https://www.ki-oon.com/mangas/tomes-1942-my-hero-academia.html',kind:'manga',kindLabel:'Manga • édition française',editionLanguage:'Français',publisher:'Ki-oon',extra:'42 tomes en français • série terminée • ISBN du tome 42 : 979-10-327-1965-7'},
  {match:['medaka box','medaka-box','medaka'],title:'Medaka Box',author:'Nisio Isin / Akira Akatsuki',count:22,known:true,sourceId:'verified-medaka-box-fr',source:'Références bibliographiques VF — Tonkam',url:'https://mangainsight.fr/observatoire/series/medaka-box/',kind:'manga',kindLabel:'Manga • édition française',editionLanguage:'Français',publisher:'Delcourt / Tonkam',extra:'22 tomes en français • série terminée'}
 ];
 const curated=verified.find(x=>x.match.some(alias=>normalized===normalizeTitle(alias)||normalized.includes(normalizeTitle(alias))||normalizeTitle(alias).includes(normalized)));
 let results=localCatalogResults(q);
 if(curated&&!results.some(x=>normalizeTitle(x.title)===normalizeTitle(curated.title)))results.unshift(curated);
 const seen=new Set();
 const appendUnique=items=>items.filter(x=>{const k=normalizeTitle(x.title);if(!k||seen.has(k))return false;seen.add(k);return true;});
 results=appendUnique(results);
 $('globalResults').replaceChildren();
 results.forEach(x=>$('globalResults').append(card(x)));
 $('globalStatus').textContent='Recherche dans la base intégrée…';
 try{
  let remote=[];
  if(['all','manga','novel','oneshot','manhwa','manhua'].includes(kind))remote=remote.concat(await anilist(q,kind==='all'?'':kind,lang));
  if(['all','manga','novel','oneshot','manhwa','manhua','artbook','guide'].includes(kind)){
   let books=await googleBooks(q,kind,lang);
   if(!books.length)books=await googleBooks(q,kind,'en');
   remote=remote.concat(books);
  }
  const added=appendUnique(remote);
  added.forEach(x=>$('globalResults').append(card(x)));
  results=results.concat(added);
  $('globalStatus').textContent=results.length+' résultat(s) au total. La recherche commence par la base intégrée, puis complète avec AniList et Google Books.';
 }catch(e){
  $('globalStatus').textContent=results.length
   ? results.length+' résultat(s) trouvés dans la base intégrée. Les catalogues externes sont temporairement indisponibles.'
   : (e.message||'Recherche impossible pour le moment.')+' Aucun titre trouvé dans la base intégrée.';
 }
}
async function loadAniListTotal(){
 const mainCount=document.getElementById('databaseTotal');
 const catalogueCount=$('aniListTotal');
 const query='query{Page(page:1,perPage:1){pageInfo{total} media(type:MANGA,isAdult:false){id}}}';
 try{
  const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query})});
  if(!response.ok)throw new Error('AniList indisponible ('+response.status+').');
  const data=await response.json();
  if(data.errors)throw new Error('Réponse AniList invalide.');
  const total=Number(data.data?.Page?.pageInfo?.total);
  if(!Number.isSafeInteger(total)||total<1)throw new Error('Nombre total non fourni.');
  const formatted=total.toLocaleString('fr-FR');
  if(mainCount)mainCount.textContent=formatted;
  if(catalogueCount)catalogueCount.textContent=formatted;
 }catch(e){
  if(mainCount)mainCount.textContent='—';
  if(catalogueCount)catalogueCount.textContent='Indisponible';
  const status=$('globalStatus');
  if(status)status.textContent='Le nombre total du catalogue AniList est temporairement indisponible. Réessaie plus tard.';
 }
}
loadAniListTotal();

const localBrowse=document.createElement('section');
localBrowse.style.cssText='margin-top:14px;padding-top:12px;border-top:1px solid #393244';
localBrowse.innerHTML='<h3 style="margin:0 0 5px;color:#e0c8ff;font-size:16px">📚 Nouveaux mangas dans la base intégrée</h3><p style="margin:0 0 9px;color:#aaa1b5;font-size:12px">125 séries ajoutées à notre liste de titres. Elles sont proposées ici sans être ajoutées à ta collection personnelle. Appuie sur Ajouter uniquement pour celles que tu possèdes ou souhaites suivre.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="localBrowseLoad" type="button">Afficher les mangas ajoutés</button><button id="localBrowseMore" type="button" disabled>Afficher la suite</button></div><div id="localBrowseResults" style="display:grid;gap:8px;margin-top:10px"></div><p id="localBrowseStatus" role="status" style="color:#aaa1b5;font-size:12px;margin:8px 0 0"></p>';
panel.append(localBrowse);
let localBrowseOffset=0;
function showLocalBrowse(reset){
 const target=$('localBrowseResults'),status=$('localBrowseStatus'),more=$('localBrowseMore');
 if(reset){localBrowseOffset=0;target.replaceChildren();}
 const batch=localMangaCatalog.slice(localBrowseOffset,localBrowseOffset+30);
 batch.forEach(x=>target.append(card({title:x.title,author:'',count:1,known:false,sourceId:'local-manga-'+x.title.toLowerCase().replace(/[^a-z0-9]+/g,'-'),source:'Base intégrée',kind:'manga',kindLabel:'Manga',extra:'Édition et nombre de tomes à confirmer'})));
 localBrowseOffset+=batch.length;
 status.textContent=target.childElementCount+' / '+localMangaCatalog.length+' séries affichées.';
 more.disabled=localBrowseOffset>=localMangaCatalog.length;
}
$('localBrowseLoad').addEventListener('click',()=>showLocalBrowse(true));
$('localBrowseMore').addEventListener('click',()=>showLocalBrowse(false));

const discover=document.createElement('section');
discover.style.cssText='margin-top:14px;padding-top:12px;border-top:1px solid #393244';
discover.innerHTML='<h3 style="margin:0 0 5px;color:#e0c8ff;font-size:16px">Découvrir un maximum de mangas</h3><p style="margin:0 0 9px;color:#aaa1b5;font-size:12px">Parcours les séries internationales les plus populaires répertoriées dans AniList. Charge les pages suivantes et ajoute uniquement les séries que tu veux suivre à ta collection.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="discoverLoad" type="button">Charger des mangas</button><button id="discoverMore" type="button" disabled>Charger 30 de plus</button></div><div id="discoverResults" style="display:grid;gap:8px;margin-top:10px"></div><p id="discoverStatus" role="status" style="color:#aaa1b5;font-size:12px;margin:8px 0 0"></p>';
panel.append(discover);
let discoverPage=1,discoverTotal=0,discoverBusy=false;
async function loadDiscover(reset){
 if(discoverBusy)return;
 discoverBusy=true;
 const status=$('discoverStatus'),load=$('discoverLoad'),more=$('discoverMore');
 if(reset){discoverPage=1;$('discoverResults').replaceChildren();}
 status.textContent='Chargement des mangas…';load.disabled=true;more.disabled=true;
 try{
  const query='query($page:Int){Page(page:$page,perPage:30){pageInfo{total currentPage hasNextPage} media(type:MANGA,isAdult:false,sort:POPULARITY_DESC){id title{romaji english native} format countryOfOrigin volumes startDate{year} siteUrl coverImage{large} staff(perPage:2){edges{node{name{full}}}}}}}';
  const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query,variables:{page:discoverPage}})});
  if(!response.ok)throw new Error('AniList indisponible ('+response.status+').');
  const data=await response.json();if(data.errors)throw new Error('Erreur dans le catalogue AniList.');
  const page=data.data.Page;discoverTotal=page.pageInfo.total;
  page.media.forEach(m=>{
   const item={title:m.title.english||m.title.romaji||m.title.native,author:m.staff?.edges?.[0]?.node?.name?.full||'',count:m.volumes||1,known:false,sourceId:'anilist-'+m.id,source:'AniList',url:m.siteUrl,image:m.coverImage?.large||'',kind:'manga',kindLabel:m.format||'Manga',startYear:m.startDate?.year||0,extra:[m.countryOfOrigin,m.startDate?.year,'tomes selon AniList, édition à confirmer'].filter(Boolean).join(' • ')};
   $('discoverResults').append(card(item));
  });
  status.textContent='Page '+discoverPage+' • '+$('discoverResults').childElementCount+' mangas affichés • '+discoverTotal.toLocaleString('fr-FR')+' œuvres indexées dans AniList.';
  discoverPage++;
  more.disabled=!page.pageInfo.hasNextPage;
 }catch(e){status.textContent=e.message||'Impossible de charger le catalogue.';}
 finally{discoverBusy=false;load.disabled=false;}
}
$('discoverLoad').addEventListener('click',()=>loadDiscover(true));
$('discoverMore').addEventListener('click',()=>loadDiscover(false));
$('globalQuery').addEventListener('input',showLocalMatches);
$('globalSearch').addEventListener('click',search);
$('globalQuery').addEventListener('keydown',e=>{if(e.key==='Enter')search();});
$('globalClear').addEventListener('click',()=>{$('globalQuery').value='';$('globalResults').replaceChildren();$('globalStatus').textContent='Recherche effacée.';});
function setView(mode){
 window.mangaViewMode=mode;
 const catalogue=mode==='catalogue';
 $('tabCatalogue').setAttribute('aria-pressed',String(catalogue));
 $('tabMine').setAttribute('aria-pressed',String(!catalogue));
 $('tabCatalogue').style.background=catalogue?'#59436d':'#15121d';
 $('tabMine').style.background=!catalogue?'#59436d':'#15121d';
 panel.classList.toggle('hidden',!catalogue);
 root.querySelectorAll('.toolbar,.actions,.install-note,#seriesList,#status').forEach(el=>el.classList.toggle('hidden',catalogue));
 if(!catalogue){$('search').value='';$('filter').value='all';render();}
 $('localSeriesCount').textContent=String(series.length);
 stats();
}
$('tabCatalogue').addEventListener('click',()=>setView('catalogue'));
$('tabMine').addEventListener('click',()=>setView('mine'));
setView('mine');

function editionArea(article,s){
 if(article.querySelector('.edition-area'))return;
 const area=document.createElement('div');area.className='edition-area';
 const details=document.createElement('details');
 const hasFrench=(s.editions||[]).some(ed=>ed.language==='Français');
 const visibleEditions=(s.editions||[]).filter(ed=>['Français','Anglais'].includes(ed.language)&&(ed.language!=='Anglais'||!hasFrench));
 const summary=document.createElement('summary');summary.textContent='📚 Éditions française / anglaise ('+visibleEditions.length+')';details.append(summary);
 (s.editions||[]).forEach((ed,index)=>{if(!['Français','Anglais'].includes(ed.language)||(ed.language==='Anglais'&&hasFrench))return;
  const box=document.createElement('div');box.className='edition-card';
  const h=document.createElement('h4');h.textContent=(ed.name||s.name)+' — '+(ed.language||'Langue non précisée');box.append(h);
  const p=document.createElement('p');p.textContent=[ed.publisher,ed.format,ed.count+' tome(s)',ed.isbn?'ISBN '+ed.isbn:''].filter(Boolean).join(' • ');box.append(p);
  const grid=document.createElement('div');grid.className='edition-grid';
  for(let n=1;n<=safeCount(ed.count);n++){
   const label=document.createElement('label');label.className='edition-volume';const cb=document.createElement('input');cb.type='checkbox';cb.checked=(ed.owned||[]).includes(n);cb.setAttribute('aria-label','Édition '+ed.language+', tome '+n);
   cb.addEventListener('change',()=>{ed.owned=ed.owned||[];ed.owned=cb.checked?[...ed.owned,n]:ed.owned.filter(x=>x!==n);save();});
   label.append(cb,document.createTextNode(String(n)));grid.append(label);
  }
  box.append(grid);
  if(ed.url){const a=document.createElement('a');a.href=ed.url;a.target='_blank';a.rel='noopener';a.textContent='Fiche de cette édition';a.style.cssText='display:inline-block;margin-top:7px;color:#d9baff;font-size:12px';box.append(a);}
  const del=document.createElement('button');del.className='edition-delete';del.textContent='Supprimer cette édition';del.addEventListener('click',()=>{if(confirm('Supprimer cette fiche d’édition ?')){s.editions.splice(index,1);save();render();}});box.append(del);
  details.append(box);
 });
 const form=document.createElement('form');form.className='edition-form';
 form.innerHTML='<input name="editionName" placeholder="Nom de l’édition (ex. Perfect Edition)" maxlength="80" aria-label="Nom de l’édition"><select name="language" aria-label="Langue"><option value="Français">Français</option><option value="Anglais">Anglais (si pas de français)</option></select><input name="publisher" placeholder="Éditeur" maxlength="80" aria-label="Éditeur"><select name="format" aria-label="Format"><option>Manga standard</option><option>Perfect / Deluxe</option><option>Omnibus</option><option>Kanzenban</option><option>Tankōbon</option><option>Light novel</option><option>Artbook</option><option>Guide</option><option>Autre</option></select><input name="count" type="number" min="1" max="500" placeholder="Nombre de tomes" required aria-label="Nombre de tomes"><input name="isbn" placeholder="ISBN (facultatif)" maxlength="20" aria-label="ISBN"><input name="url" type="url" placeholder="Lien éditeur (facultatif)" aria-label="Lien éditeur"><button type="submit">＋ Ajouter cette édition</button>';
 form.addEventListener('submit',e=>{
  e.preventDefault();const fd=new FormData(form),count=Number(fd.get('count'));if(!Number.isInteger(count)||count<1||count>500)return;
  s.editions=s.editions||[];s.editions.push({id:'edition-'+Date.now(),name:String(fd.get('editionName')||'').trim()||s.name,language:fd.get('language'),publisher:String(fd.get('publisher')||'').trim(),format:fd.get('format'),count,owned:[],isbn:String(fd.get('isbn')||'').trim(),url:String(fd.get('url')||'').trim()});
  save();render();
 });
 details.append(form);area.append(details);article.append(area);
}
const baseRender=render;
render=function(){baseRender();document.querySelectorAll('.series[data-series-id]').forEach(article=>{const s=series.find(x=>x.id===article.dataset.seriesId);if(s)editionArea(article,s);});};
render();
})();