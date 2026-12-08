import fs from "node:fs";

const source = fs.readFileSync("mangas/global-library.js","utf8");
const match = source.match(/const localMangaCatalog=(\[[\s\S]*?\]);\s*\nlet catalogAudit=/);
if (!match) throw new Error("Catalogue local introuvable");
const catalog = JSON.parse(match[1]);
const norm = s => String(s||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const sleep = ms => new Promise(r=>setTimeout(r,ms));
const base = "https://scrin.is/api/v1";
const results = {};
const warnings = [];
const exactByTitle = new Map();
for (const item of catalog) {
  const key = norm(item.title);
  if (exactByTitle.has(key)) warnings.push({type:"duplicate-title",titles:[exactByTitle.get(key),item.title]});
  else exactByTitle.set(key,item.title);
}
const aliasOwners = new Map();
for (const item of catalog) for (const name of [item.title,...(item.aliases||[])]) {
  const key=norm(name);
  if (!key) continue;
  const previous=aliasOwners.get(key);
  if (previous && previous!==item.title) warnings.push({type:"alias-collision",name,series:[previous,item.title]});
  else aliasOwners.set(key,item.title);
}
async function json(url) {
  const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(18000)});
  if (response.status===429) { await sleep(2500); return json(url); }
  if (!response.ok) throw new Error("HTTP "+response.status);
  return response.json();
}
async function audit(item) {
  const variants=[item.title,...(item.aliases||[])];
  let found=null,usedQuery=item.title;
  for (const query of variants) {
    const data=await json(base+"/search?q="+encodeURIComponent(query)+"&limit=20");
    const items=Array.isArray(data.items)?data.items:[];
    found=items.find(x=>!x.nsfw&&variants.some(v=>norm(x.title)===norm(v)));
    if(found) {usedQuery=query;break;}
  }
  if(!found || !found.public_n) return {title:item.title,status:"not-found",query:usedQuery};
  const detail=await json(base+"/series/"+encodeURIComponent(found.public_n));
  const editions=Array.isArray(detail.editions)?detail.editions:[];
  const french=editions.filter(e=>String(e.lang||"").toLowerCase().startsWith("fr")&&String(e.medium||"").toLowerCase()==="print"&&Number(e.volume_count)>0)
    .sort((a,b)=>Number(b.volume_count)-Number(a.volume_count)||Number(!!b.is_primary)-Number(!!a.is_primary));
  if(!french.length) return {title:item.title,status:"no-french-print-count",publicId:found.public_n,titleFound:found.title,coverUrl:found.cover_url||null,sourceUrl:found.url||null};
  const edition=french[0];
  return {
    title:item.title,status:"verified",publicId:found.public_n,titleFound:found.title,
    count:Number(edition.volume_count),edition:[edition.publisher,edition.edition,"édition française papier"].filter(Boolean).join(" • "),
    language:edition.lang,medium:edition.medium,coverUrl:found.cover_url||null,
    sourceUrl:found.url||("https://scrin.is/fr/series/"+found.public_n),
    ongoing:detail.status||null
  };
}
let cursor=0,done=0,coversChecked=0,coversReachable=0;\nasync function checkCover(url){if(!url)return 'missing';const full=url.startsWith('http')?url:'https://scrin.is'+url.replace('.webp','_w160.webp');try{let response=await fetch(full,{method:'HEAD',signal:AbortSignal.timeout(12000)});if(response.status===405||response.status===403)response=await fetch(full,{headers:{Range:'bytes=0-0'},signal:AbortSignal.timeout(12000)});return response.ok?'reachable':'unreachable';}catch{return 'unreachable';}}
async function worker() {
  while(true) {
    const index=cursor++;
    if(index>=catalog.length)return;
    const item=catalog[index];
    try { results[norm(item.title)]=await audit(item); }
    catch(error) { results[norm(item.title)]={title:item.title,status:"error",error:error.message}; }
    done++;
    if(done%25===0) console.log("Audit mangas: "+done+"/"+catalog.length);
    await sleep(220);
  }
}
await Promise.all(Array.from({length:3},worker));
const values=Object.values(results);
const summary={
  checkedAt:new Date().toISOString(),total:catalog.length,
  verified:values.filter(x=>x.status==="verified").length,
  noFrenchPrintCount:values.filter(x=>x.status==="no-french-print-count").length,
  notFound:values.filter(x=>x.status==="not-found").length,
  errors:values.filter(x=>x.status==="error").length,
  duplicateWarnings:warnings.length,coversChecked,coversReachable,coversUnreachable: coversChecked-coversReachable
};
fs.writeFileSync("mangas/catalog-audit.json",JSON.stringify({summary,results,warnings},null,2)+"\\n");
console.log("Résumé audit manga:",summary);
if(warnings.length) console.log("Doublons/alias à examiner:",JSON.stringify(warnings.slice(0,30)));
