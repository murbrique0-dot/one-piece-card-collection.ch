import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const problems = [];
const warnings = [];
const ok = [];
const read = p => fs.readFileSync(path.join(root,p),"utf8");
const exists = p => fs.existsSync(path.join(root,p));
const check = (condition,message) => condition ? ok.push(message) : problems.push(message);

for (const site of ["mangas","pokemon"]) {
  const htmlPath = site + "/index.html";
  const html = read(htmlPath);
  const manifest = JSON.parse(read(site + "/manifest.webmanifest"));
  check(manifest.display === "standalone", site + ": manifeste standalone");
  check(manifest.start_url && manifest.scope, site + ": start_url et scope présents");
  for (const icon of manifest.icons || []) {
    const iconPath = path.posix.join(site, icon.src.replace(/^\.\//,""));
    check(exists(iconPath), site + ": icône présente " + icon.src);
  }
  let inlineCount = 0;
  for (const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = match[1] || "";
    const code = match[2] || "";
    if (/\bsrc\s*=/.test(attrs) || /application\/ld\+json/i.test(attrs) || !code.trim()) continue;
    inlineCount++;
    const tmp = path.join("/tmp", site + "-inline-check-" + inlineCount + ".js");
    fs.writeFileSync(tmp, code);
    const result = spawnSync("node",["--check",tmp],{encoding:"utf8"});
    check(result.status === 0, site + ": JavaScript intégré valide" + (result.status === 0 ? "" : " — " + result.stderr));
  }
  check(inlineCount > 0, site + ": script intégré trouvé");
  for (const match of html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)) {
    const src = match[1];
    if (/^https?:/i.test(src)) continue;
    const asset = path.posix.join(site,src.replace(/^\.\//,"").split(/[?#]/)[0]);
    check(exists(asset), site + ": script présent " + src);
    if (exists(asset)) {
      const result = spawnSync("node",["--check",path.join(root,asset)],{encoding:"utf8"});
      check(result.status === 0, site + ": syntaxe valide " + src);
    }
  }
  const swCheck = spawnSync("node",["--check",path.join(root,site,"sw.js")],{encoding:"utf8"});
  check(swCheck.status === 0, site + ": service worker syntaxiquement valide");
  check(html.includes('id="installBtn"') || html.includes('id="install"'), site + ": bouton d'installation présent");
}

check(read("mangas/index.html").includes("https://scrin.is/api/v1/search"), "Manga: recherche de couvertures francophones Scrinis");
check(read("mangas/global-library.js").includes("https://scrin.is/api/v1/search"), "Manga: recherche du catalogue francophone Scrinis");
check(read("mangas/global-library.js").includes("https://www.googleapis.com/books/v1/volumes?"), "Manga: couvertures des livres via Google Books");
check(read("pokemon/index.html").includes("function imageUrl(c)"), "Pokémon: fonction de chargement des images de cartes");

async function imageAvailable(url) {
  let response = await fetch(url,{method:"HEAD",signal:AbortSignal.timeout(12000)});
  if (response.status === 405 || response.status === 403) {
    response = await fetch(url,{headers:{Range:"bytes=0-0"},signal:AbortSignal.timeout(12000)});
  }
  return response.ok;
}

const titles = [
  "One Piece","Naruto","Dragon Ball","Demon Slayer","Jujutsu Kaisen",
  "My Hero Academia","Spy x Family","Attack on Titan","Chainsaw Man",
  "Tokyo Revengers","Detective Conan"
];
let coversFound = 0;
let coversReachable = 0;
for (const title of titles) {
  try {
    const query = 'query($search:String){Media(type:MANGA,search:$search,isAdult:false,sort:SEARCH_MATCH){title{romaji english native} coverImage{large}}}';
    const response = await fetch("https://graphql.anilist.co",{
      method:"POST",
      headers:{"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify({query,variables:{search:title}}),
      signal:AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error("AniList HTTP " + response.status);
    const data = await response.json();
    const media = data.data?.Media;
    if (media?.coverImage?.large) {
      coversFound++;
      try {
        if (await imageAvailable(media.coverImage.large)) {
          coversReachable++;
          ok.push("Couverture chargée : " + title);
        } else warnings.push("URL de couverture inaccessible : " + title);
      } catch (error) {
        warnings.push("Image non vérifiable pour " + title + " : " + error.message);
      }
    } else warnings.push("Couverture AniList non trouvée : " + title);
  } catch (error) {
    warnings.push("Contrôle AniList impossible pour " + title + " : " + error.message);
  }
  await new Promise(resolve=>setTimeout(resolve,400));
}

let pokemonImageChecked = false;
for (const language of ["fr","en","ja","de","es","it"]) {
  try {
    const response = await fetch("https://api.tcgdex.net/v2/"+language+"/sets",{signal:AbortSignal.timeout(15000)});
    if (!response.ok) throw new Error("HTTP " + response.status);
    const sets = await response.json();
    if (Array.isArray(sets) && sets.length) ok.push("TCGdex: extensions " + language.toUpperCase() + " accessibles");
    else warnings.push("TCGdex: catalogue vide en " + language);
    if (language === "fr" && Array.isArray(sets) && sets.length) {
      const sample = sets.find(x=>x && x.id);
      if (sample) {
        const detailResponse = await fetch("https://api.tcgdex.net/v2/fr/sets/"+encodeURIComponent(sample.id),{signal:AbortSignal.timeout(15000)});
        if (!detailResponse.ok) throw new Error("Détail extension HTTP " + detailResponse.status);
        const detail = await detailResponse.json();
        const card = (detail.cards||[]).find(x=>x && x.image);
        if (card && await imageAvailable(card.image+"/high.webp")) {
          pokemonImageChecked = true;
          ok.push("Pokémon: image réelle de carte chargée ("+sample.id+")");
        } else warnings.push("Pokémon: image de la carte testée non accessible");
      }
    }
  } catch (error) {
    warnings.push("Contrôle TCGdex "+language.toUpperCase()+" impossible : " + error.message);
  }
}

console.log("\n=== CONTRÔLES VALIDÉS ===");
for (const item of ok) console.log("OK  " + item);
console.log("\n=== CONTRÔLES À SURVEILLER ===");
for (const item of warnings) console.log("ATTENTION  " + item);
console.log("\nCouvertures AniList trouvées : " + coversFound + "/" + titles.length);
console.log("Couvertures AniList accessibles : " + coversReachable + "/" + titles.length);
console.log("Image Pokémon testée : " + (pokemonImageChecked ? "oui" : "non"));
console.log("Erreurs structurelles : " + problems.length);
for (const item of problems) console.error("ERREUR  " + item);
if (problems.length) process.exit(1);
