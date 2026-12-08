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
  const manifestPath = site + "/manifest.webmanifest";
  const manifest = JSON.parse(read(manifestPath));
  check(manifest.display === "standalone", site + ": manifeste standalone");
  check(manifest.start_url && manifest.scope, site + ": start_url et scope présents");
  for (const icon of manifest.icons || []) {
    const iconPath = path.posix.join(site, icon.src.replace(/^\.\//,""));
    check(exists(iconPath), site + ": icône présente " + icon.src);
  }
  for (const match of html.matchAll(/<script([^>]*)>([\\s\\S]*?)<\\/script>/gi)) {
    const attrs = match[1] || "";
    const code = match[2] || "";
    if (/\\bsrc\\s*=/.test(attrs) || /application\\/ld\\+json/i.test(attrs) || !code.trim()) continue;
    const tmp = path.join("/tmp", site + "-inline-check.js");
    fs.writeFileSync(tmp, code);
    const result = spawnSync("node",["--check",tmp],{encoding:"utf8"});
    check(result.status === 0, site + ": JavaScript intégré valide" + (result.status === 0 ? "" : " — " + result.stderr));
  }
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
  const sw = read(site + "/sw.js");
  const swCheck = spawnSync("node",["--check",path.join(root,site,"sw.js")],{encoding:"utf8"});
  check(swCheck.status === 0, site + ": service worker syntaxiquement valide");
  check(/serviceWorker\\.register\\(["']\\.\\/sw\\.js/.test(html) || /navigator\\.serviceWorker\\.register\\(["']\\.\\/sw\\.js/.test(read(site + "/ton-pwa-install.js")), site + ": enregistrement du service worker");
  check(html.includes('id="installBtn"') || html.includes('id="install"'), site + ": bouton d'installation présent");
}

const mangaHtml = read("mangas/index.html");
check(mangaHtml.includes("https://graphql.anilist.co"), "Manga: recherche automatique de couvertures AniList");
check(read("mangas/global-library.js").includes("https://www.googleapis.com/books/v1/volumes?"), "Manga: couvertures des livres via Google Books");
check(read("pokemon/index.html").includes("function imageUrl(c)"), "Pokémon: fonction de chargement des images de cartes");

const titles = [
  "One Piece","Naruto","Dragon Ball","Demon Slayer","Jujutsu Kaisen",
  "My Hero Academia","Spy x Family","Attack on Titan","Chainsaw Man",
  "Tokyo Revengers","Detective Conan"
];
let coversFound = 0;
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
      ok.push("Couverture AniList trouvée : " + title);
    } else warnings.push("Couverture AniList non trouvée : " + title);
  } catch (error) {
    warnings.push("Contrôle AniList impossible pour " + title + " : " + error.message);
  }
  await new Promise(resolve=>setTimeout(resolve,350));
}

let pokemonImageChecked = false;
try {
  const response = await fetch("https://api.tcgdex.net/v2/fr/sets",{signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error("TCGdex HTTP " + response.status);
  const sets = await response.json();
  check(Array.isArray(sets) && sets.length > 0, "Pokémon: catalogue français des extensions accessible");
  const sample = sets.find(x=>x && x.id);
  if (sample) {
    const detailResponse = await fetch("https://api.tcgdex.net/v2/fr/sets/"+encodeURIComponent(sample.id),{signal:AbortSignal.timeout(15000)});
    if (!detailResponse.ok) throw new Error("Détail extension HTTP " + detailResponse.status);
    const detail = await detailResponse.json();
    const card = (detail.cards||[]).find(x=>x && x.image);
    if (card) {
      const imageResponse = await fetch(card.image+"/high.webp",{method:"HEAD",signal:AbortSignal.timeout(15000)});
      pokemonImageChecked = imageResponse.ok;
      if (pokemonImageChecked) ok.push("Pokémon: image réelle de carte accessible ("+sample.id+")");
      else warnings.push("Pokémon: l'API répond, mais l'image testée répond HTTP "+imageResponse.status);
    } else warnings.push("Pokémon: aucune image trouvée dans l'extension de test "+sample.id);
  }
} catch (error) {
  warnings.push("Contrôle des images Pokémon impossible : " + error.message);
}

console.log("\\n=== CONTRÔLES VALIDÉS ===");
for (const item of ok) console.log("OK  " + item);
console.log("\\n=== CONTRÔLES À SURVEILLER ===");
for (const item of warnings) console.log("ATTENTION  " + item);
console.log("\\nCouvertures AniList trouvées : " + coversFound + "/" + titles.length);
console.log("Image Pokémon testée : " + (pokemonImageChecked ? "oui" : "non"));
console.log("Erreurs structurelles : " + problems.length);
for (const item of problems) console.error("ERREUR  " + item);
if (problems.length) process.exit(1);
