import {pocketPet,charmLine} from './pocket-art.mjs';
import {pixelIcon} from './pixels.mjs';

const ink={x:'#5d396f',p:'#ff93b9',r:'#dd487f',w:'#fffdf8',b:'#90e0ff',d:'#4a97c4',g:'#60c49a',m:'#b6f4a8',y:'#ffdd65',o:'#ed963d',l:'#d9b8fb',v:'#9264bf'};
function pixel(rows){
 const paths={};
 rows.forEach((row,y)=>[...row].forEach((letter,x)=>{
  if(ink[letter])paths[letter]=(paths[letter]||'')+`M${x} ${y}h1v1h-1z`;
 }));
 return `<svg class="club-icon" viewBox="0 0 ${Math.max(...rows.map(row=>row.length))} ${rows.length}" aria-hidden="true" focusable="false" shape-rendering="crispEdges">${Object.entries(paths).map(([k,d])=>`<path fill="${ink[k]}" d="${d}"/>`).join('')}</svg>`;
}
const glyphs={
 box:pixel([
  '.....xxxxxxxxxx.....','....xyyyxwwxyyox....','...xyyyxwwwwxyyox...','..xyyyyxwwwwxyyyox..',
  '.xxxxxxxxxxxxxxxxxx.','.xwyyyypwppwpyyyyox.','.xyyyyypwppwpyyyyox.','.xyyyyypwppwpyyyyox.',
  '.xyyyyyxxxxxxoyyyox.','.xyyyyyyyyyyyyyyyox.','.xyyyyxyyyyyyxyyyox.','.xyyyyxyyyyyyxyyyox.',
  '.xyyppyyyxxyyyppyox.','.xoyyyyyyyyyyyyyyox.','.xoooooooooooooooox.','.xxxxxxxxxxxxxxxxxx.'
 ]),
 heart:pixel([
  '...xxxxx....xxxxx...','..xwwwppx..xpppppx..','.xwppppppxxpppppprx.','.xwpwwppppppppppprx.',
  '.xwpwppppppppppprrx.','.xpppppppppppppprrx.','..xpppppppppppprrx..','...xpppppppppprrx...',
  '....xpppppppprrx....','.....xpppppprrx.....','......xpppprrx......','.......xpprrx.......','........xrrx........','.........xx.........'
 ]),
 free:pixel([
  '........xx........','.......xwwx.......','......xwmmgx......','.....xwmmmmgx.....','....xwmmmmmmgx....','...xwmmmxwmmmgx...',
  '..xwmmmxwwxmmmgx..','.xwmmmxwwwwxmmmgx.','.xgmmmmxwwxmmmgdx.','..xgmmmmxxmmmgdx..','...xgmmmmmmmgdx...',
  '....xgmmmmmgdx....','.....xgmmmgdx.....','......xgggdx......','.......xddx.......','........xx........'
 ]),
 coin:pixel([
  '.....xxxxxxxx.....','...xxwwyyyyyyxx...','..xwwyyyyyyyyyox..','.xwyyoooooooooyox.','.xwyoyywwwwyyoyox.',
  'xwyyoyywyywyyoyyox','xwyyoyywwwwyyoyyox','xwyyoyywyyyyyoyyox','xwyyoywwwwyyyoyyox',
  'xwyyoyywyyyyyoyyox','.xwyoyyyyyyyyoyox.','.xyyyoooooooooyox.','..xyyyyyyyyyyyox..','...xxooooooooox...','.....xxxxxxxx.....'
 ]),
 wing:pixel([
  'xxxxxxxx................','xwwwwwwwxxx.............','.xwbbbbwwwwxx...........','..xwwwbbbbbwwxx.........',
  '...xxwwwwbbbbwxx........','....xbbbwwwwbbwxx.......','.....xwwbbbwwwwxx...xx..','......xxwwwwbbwwx..xyyx.',
  '.......xbbbwwwwwx.xywwyx','........xwwwwbwx...xyyx.','.........xxwwwx.....xx..','...........xxx..........'
 ])
};
export const clubIcon=name=>glyphs[name]||pixelIcon(name);
const pets=['berry','soda','grape'];
const petKey='tvoy-merch-club-pet';
const listKey='tvoy-merch-club-layout';
function getChoice(key,allowed){
 try{const item=localStorage.getItem(key);if(allowed.includes(item))return item;}catch{}
 return allowed[0];
}
function saveChoice(key,value){try{localStorage.setItem(key,value);}catch{}}
const gifKey='tvoy-merch-club-gifs';
let gifs=getChoice(gifKey,['on','off']);
export function gifMode(){return gifs;}
export function gifSwitch(){
 return `<button type="button" class="appearance-toggle gif-switch" role="switch" aria-checked="${gifs==='on'}" data-action="gif-toggle"><span><strong>Гифки на странице</strong><small>Сердечко, светлячки и зверята внизу</small></span><span class="switch-track" aria-hidden="true"><i></i></span></button>`;
}
export function toggleGifs(button){
 gifs=gifs==='on'?'off':'on';
 saveChoice(gifKey,gifs);
 button.closest('.club').dataset.gifs=gifs;
 button.setAttribute('aria-checked',String(gifs==='on'));
}

let shell=getChoice(petKey,pets),layout=getChoice(listKey,['grid','list']),mood='happy',currentTip=0;
const tips=['Нажми на меня, и я дам подсказку!','Нажми на количество и выбери +10 или −10.','Цены из «Про» сохранятся, даже если сменить режим.','На карточке товара видно, где лежат запасы.','Сохрани копию после маркета в настройках.'];
export function pocketPanel(){
 return `<section class="pet-panel">
  <div class="pet-stage">
   <div class="pet-chain" aria-hidden="true">${charmLine()}</div>
   <button class="pet-button" type="button" data-action="pet-tap" aria-label="Получить подсказку от кота">${pocketPet(mood,shell)}</button>
   <div class="pet-switches" role="group" aria-label="Цвет брелока">${pets.map((color,i)=>`<button data-action="pet-color" data-value="${color}" aria-label="${['Розовый','Голубой','Сиреневый'][i]} брелок" aria-pressed="${color===shell}"><i></i></button>`).join('')}</div>
  </div>
  <div class="pet-talk" role="status">${tips[currentTip]}</div>
 </section>`;
}
export function petAction(button){
 const group=button.closest('.pet-panel');
 if(button.dataset.action==='pet-color'){
  if(!pets.includes(button.dataset.value))return;
  shell=button.dataset.value;
  saveChoice(petKey,shell);
  mood='love';
 }else{
  currentTip=currentTip%(tips.length-1)+1;
  mood=['happy','wink','love','sleep','happy'][currentTip];
 }
 const pet=group.querySelector('.pet-button');
 const root=group.ownerDocument;
 for(const el of root.querySelectorAll('[data-action=pet-color]'))el.setAttribute('aria-pressed',String(el.dataset.value===shell));
 for(const label of root.querySelectorAll('.pet-talk'))label.textContent=tips[currentTip];
 for(const art of root.querySelectorAll('.pet-button,.mini-pet'))art.innerHTML=pocketPet(mood,shell);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)pet.animate?.([{rotate:'0deg'},{rotate:'-7deg'},{rotate:'5deg'},{rotate:'0deg'}],{duration:380,easing:'ease-in-out'});
}
export function layoutButton(){
 return `<button type="button" class="view-picker" data-action="catalog-layout" aria-pressed="${layout==='list'}" aria-label="Показывать товары списком" title="Плитка или список"><svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path class="view-grid" d="M2 2h7v7H2zM11 2h7v7h-7zM2 11h7v7H2zM11 11h7v7h-7z"/><path class="view-list" d="M1 3h3v3H1zM6 3h13v3H6zM1 9h3v3H1zM6 9h13v3H6zM1 15h3v3H1zM6 15h13v3H6z"/></svg></button>`;
}
export function layoutMode(){return layout;}
export function toggleLayout(button){
 layout=layout==='grid'?'list':'grid';
 saveChoice(listKey,layout);
 button.setAttribute('aria-pressed',String(layout==='list'));
 document.getElementById('inventory-grid').dataset.layout=layout;
}
export function charms(){return `<span class="guide-charms" aria-hidden="true">${charmLine()}</span>`;}
export function clubTitle(title,action){
 return `<div class="page-heading club-heading"><h1>${clubIcon('wing')}<span>${title}</span>${clubIcon('wing')}</h1>${action}</div>`;
}
export function clubNav(view,demo,icon){
 const sections=[['inventory','Мерч'],['calc','Расчёт'],['places','Площадки']];
 return `<div class="club-strip"><nav class="candy-nav" aria-label="Разделы приложения">${sections.map(([key,label])=>`<button data-action="nav" data-view="${key}" ${key===view?'aria-current="page"':''}>${pixelIcon(key)}<span>${label}</span></button>`).join('')}</nav>
 <div class="club-links"><button data-action="pet-open" class="mini-pet" aria-label="Карманный помощник">${pocketPet(mood,shell)}</button><button class="demo-switch" data-action="${demo?'exit-demo':'demo'}">${icon(demo?'close':'play',16)}${demo?'Выйти из демо':'Демо-режим'}</button>
 <button data-action="show-welcome" class="mini-welcome">${icon('info',16)}Знакомство</button></div></div>`;
}
export function clubModes(hasLines,icon){
 return `<div class="calculator-intro club-modes"><h2>Выбери режим</h2><div class="mode-choices">
 ${[['simple','Простой','Подберём цены по твоей цели','happy','soda'],['pro','Про','Свои цены и расчёт на одном экране','wink','grape']].map(([key,title,desc,face,color])=>
 `<button class="mode-choice" data-action="enter-calc" data-value="${key}"><span class="mode-portrait">${pocketPet(face,color)}</span><span><strong>${title}</strong><small>${desc}</small></span>${icon('arrow',22)}</button>`).join('')}
 </div>${hasLines?'<p class="sheet-description">Оба режима используют текущий черновик.</p>':''}</div>`;
}
