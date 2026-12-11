import fs from "node:fs";

const source = fs.readFileSync("mangas/global-library.js","utf8");
const match = source.match(/const localMangaCatalog=(\[[\s\S]*?\]);\s*\nlet catalogAudit=/);
if (!match) throw new Error("Catalogue local introuvable");
const catalogAll = JSON.parse(match[1]);
const part = Number(process.env.AUDIT_PART || 0);
if (![0,1,2].includes(part)) throw new Error("AUDIT_PART doit valoir 1 ou 2");
const midpoint = Math.ceil(catalogAll.length / 2);
const catalog = part === 1 ? catalogAll.slice(0, midpoint) : part === 2 ? catalogAll.slice(midpoint) : catalogAll;
const norm = s => String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
const base = "https://scrin.is/api/v1";
const results = {};
const warnings = [];
const exactByTitle = new Map();
for (const item of catalogAll) {
  const key = norm(item.title);
  if (exactByTitle.has(key)) warnings.push({type:"duplicate-title",titles:[exactByTitle.get(key),item.title]});
  else exactByTitle.set(key,item.title);
}
const aliasOwners = new Map();
for (const item of catalogAll) for (const name of [item.title,...(item.aliases||[])]) {
  const key=norm(name);
  if (!key) continue;
  const previous=aliasOwners.get(key);
  if (previous && previous!==item.title) warnings.push({type:"alias-collision",name,series:[previous,item.title]});
  else aliasOwners.set(key,item.title);
}
async function json(url) {
  for(let attempt=0;attempt<4;attempt++){
    const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(18000)});
    if(response.status===429){await sleep(2500*(attempt+1));continue;}
    if(!response.ok)throw new Error("HTTP "+response.status);
    return response.json();
  }
  throw new Error("HTTP 429 après plusieurs tentatives");
}
async function checkCover(url) {
  if(!url)return "missing";
  const full=url.startsWith("http")?url:"https://scrin.is"+url.replace(".webp","_w160.webp");
  try {
    let response=await fetch(full,{method:"HEAD",signal:AbortSignal.timeout(12000)});
    if(response.status===405||response.status===403)response=await fetch(full,{headers:{Range:"bytes=0-0"},signal:AbortSignal.timeout(12000)});
    return response.ok?"reachable":"unreachable";
  } catch { return "unreachable"; }
}
async function audit(item) {
  const variants=[item.title,...(item.aliases||[])];
  let found=null,usedQuery=item.title;
  for(const query of variants){
    const data=await json(base+"/search?q="+encodeURIComponent(query)+"&limit=20");
    const items=Array.isArray(data.items)?data.items:[];
    found=items.find(x=>!x.nsfw&&variants.some(v=>norm(x.title)===norm(v)));
    if(found){usedQuery=query;break;}
  }
  if(!found||!found.public_n)return {title:item.title,status:"not-found",query:usedQuery,coverStatus:"missing"};
  const detail=await json(base+"/series/"+encodeURIComponent(found.public_n));
  const editions=Array.isArray(detail.editions)?detail.editions:[];
  const french=editions.filter(e=>String(e.lang||"").toLowerCase().startsWith("fr")&&String(e.medium||"").toLowerCase()==="print"&&Number(e.volume_count)>0)
    .sort((a,b)=>Number(!!b.is_primary)-Number(!!a.is_primary)||Number(b.volume_count)-Number(a.volume_count));
  const baseResult={title:item.title,publicId:found.public_n,titleFound:found.title,coverUrl:found.cover_url||null,sourceUrl:found.url||("https://scrin.is/fr/series/"+found.public_n),ongoing:detail.status||null};
  if(!french.length)return {...baseResult,status:"no-french-print-count",coverStatus:await checkCover(found.cover_url)};
  const edition=french[0],count=Number(edition.volume_count);
  const result={...baseResult,status:"verified",count,edition:[edition.publisher,edition.edition,"édition française papier"].filter(Boolean).join(" • "),language:edition.lang,medium:edition.medium,volumeListStatus:"not-provided",volumeNumbers:[],missingVolumeNumbers:[]};
  if(edition.edition&&edition.medium&&edition.lang){
    const params=new URLSearchParams({edition:edition.edition,medium:edition.medium,edition_lang:edition.lang});
    try{
      const volumeDetail=await json(base+"/series/"+encodeURIComponent(found.public_n)+"?"+params.toString());
      const volumes=Array.isArray(volumeDetail.volumes)?volumeDetail.volumes:[];
      const numbers=[...new Set(volumes.map(v=>Number(v.n)).filter(n=>Number.isInteger(n)&&n>0))].sort((a,b)=>a-b);
      if(numbers.length){
        result.volumeNumbers=numbers;
        result.missingVolumeNumbers=Array.from({length:count},(_,i)=>i+1).filter(n=>!numbers.includes(n));
        result.volumeListStatus=result.missingVolumeNumbers.length?"incomplete":numbers.length===count?"complete":"count-mismatch";
      }
    }catch(error){result.volumeListStatus="lookup-error";result.volumeListError=error.message;}
  }
  if(count===100&&!result.volumeNumbers.length){
    result.status="count-suspect";
    delete result.count;
    result.volumeListStatus="unavailable";
  } else if(count===100&&result.volumeNumbers.length){
    const max=Math.max(...result.volumeNumbers);
    const contiguous=result.volumeNumbers.length===max&&result.volumeNumbers[0]===1;
    if(contiguous&&max<100){result.count=max;result.countSource="detailed-french-volume-list";}
    else {result.status="count-suspect";delete result.count;}
  }
  if(count===100&&!result.volumeNumbers.length){result.status="count-suspect";delete result.count;result.volumeListStatus="unavailable";}
  else if(count===100&&result.volumeNumbers.length){const max=Math.max(...result.volumeNumbers),contiguous=result.volumeNumbers.length===max&&result.volumeNumbers[0]===1;if(contiguous&&max===100&&result.volumeNumbers.length===100){result.count=100;result.countSource="detailed-french-volume-list";}else{result.status="count-suspect";delete result.count;}}
  result.coverStatus=await checkCover(found.cover_url);
  return result;
}
let cursor=0,done=0;
async function worker(){
  while(true){
    const index=cursor++;
    if(index>=catalog.length)return;
    const item=catalog[index];
    try{results[norm(item.title)]=await audit(item);}
    catch(error){results[norm(item.title)]={title:item.title,status:"error",error:error.message,coverStatus:"not-checked"};}
    done++;
    if(done%25===0)console.log("Audit mangas: "+done+"/"+catalog.length);
    await sleep(220);
  }
}
await Promise.all(Array.from({length:3},worker));
const values=Object.values(results);
const summary={
  checkedAt:new Date().toISOString(),total:catalog.length,
  verified:values.filter(x=>x.status==="verified").length,
  countSuspect:values.filter(x=>x.status==="count-suspect").length,
  noFrenchPrintCount:values.filter(x=>x.status==="no-french-print-count").length,
  notFound:values.filter(x=>x.status==="not-found").length,
  errors:values.filter(x=>x.status==="error").length,
  volumeListsComplete:values.filter(x=>x.volumeListStatus==="complete").length,
  volumeListsIncomplete:values.filter(x=>x.volumeListStatus==="incomplete").length,
  volumeListCountMismatch:values.filter(x=>x.volumeListStatus==="count-mismatch").length,
  volumeListsUnavailable:values.filter(x=>!x.volumeListStatus||["not-provided","lookup-error"].includes(x.volumeListStatus)).length,
  coversChecked:values.filter(x=>x.coverStatus==="reachable"||x.coverStatus==="unreachable").length,
  coversReachable:values.filter(x=>x.coverStatus==="reachable").length,
  coversUnreachable:values.filter(x=>x.coverStatus==="unreachable").length,
  coversMissing:values.filter(x=>x.coverStatus==="missing").length,
  duplicateWarnings:warnings.length
};
const output = part ? `mangas/catalog-audit-part-${part}.json` : "mangas/catalog-audit.json";
fs.writeFileSync(output,JSON.stringify({summary,results,warnings},null,2)+"\n");
console.log("Résumé audit manga:",summary);
if(warnings.length)console.log("Doublons/alias à examiner:",JSON.stringify(warnings.slice(0,30)));
