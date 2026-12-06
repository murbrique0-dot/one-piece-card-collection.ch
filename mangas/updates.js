// Notes de sorties et contrôles éditoriaux vérifiés le 6 décembre 2026.
// Les références concernent les éditions françaises uniquement.
(function(){
'use strict';
const section=document.createElement('section');
section.className='panel';
section.style.cssText='margin:0 0 14px;line-height:1.55';
const heading=document.createElement('h2');
heading.textContent='🆕 Sorties et vérifications récentes';
heading.style.cssText='margin:0 0 7px;color:#e0c8ff;font-size:19px';
section.append(heading);
const intro=document.createElement('p');
intro.textContent='Contrôle du 6 décembre 2026 — éditions françaises. Les volumes cochés restent enregistrés ; seules les anciennes valeurs de départ non personnalisées ont été actualisées.';
intro.style.cssText='margin:0 0 12px;color:#aaa1b5;font-size:13px';
section.append(intro);
function item(title,meta,details,url,label){
 const wrap=document.createElement('div');wrap.style.cssText='padding:10px 0;border-top:1px solid #393244';
 const strong=document.createElement('b');strong.textContent=title;wrap.append(strong);
 const m=document.createElement('div');m.textContent=meta;m.style.cssText='color:#d8c5f0;font-size:13px';wrap.append(m);
 const d=document.createElement('div');d.textContent=details;d.style.cssText='color:#aaa1b5;font-size:12px';wrap.append(d);
 const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=label;a.style.cssText='display:inline-block;margin-top:5px;color:#d9baff;font-size:12px';wrap.append(a);
 section.append(wrap);
}
item('One Piece — Tome 114','Édition française Glénat • paru le 2 décembre 2026','Numéro et date confirmés par Glénat. ISBN : à vérifier, car il n’apparaît pas dans la fiche éditeur consultée.','https://www.glenat.com/glenat-manga/series-one-piece/','Voir la fiche officielle Glénat');
item('Détective Conan — Tome 107','Édition française Kana • paru le 4 septembre 2026','ISBN/EAN confirmé : 9782505143352. Le tome 108 est annoncé pour le 2 avril 2027 (ISBN/EAN 9782505197409).','https://www.kana.fr/produit/detective-conan-t107/','Voir la fiche officielle Kana');
const note=document.createElement('p');
note.textContent='Attention : les numéros français ne remplacent pas les numéros japonais, anglais, allemands ou d’autres éditions. Pour les autres séries de ta liste, aucune nouvelle sortie française supplémentaire n’a été ajoutée sans confirmation officielle suffisante lors de ce contrôle.';
note.style.cssText='margin:10px 0 0;color:#aaa1b5;font-size:12px';
section.append(note);
const main=document.querySelector('main');
const toolbar=main&&main.querySelector('.toolbar');
if(main&&toolbar)main.insertBefore(section,toolbar);
})();