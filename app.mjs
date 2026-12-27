import {gifMode,gifSwitch,toggleGifs,clubIcon,clubNav,clubTitle,clubModes,petAction,pocketPanel,charms,layoutButton,layoutMode,toggleLayout} from './club.mjs';
import {watchViewport,refreshViewport,present,dismiss,bindDialog,animatePage,beforeSheetChange} from './viewport.mjs';
import {pixelIcon,companion,pixelMerch} from './pixels.mjs';
import {renderShell} from './render-shell.mjs';
import {PhotoCache} from './photo-cache.mjs';
import {paginateLists,prepareQuantityInputs,resetListPages,pageMarkup,changePage,pageWindow} from './list-controls.mjs';
import {albumPhotos,matchesSecretCode,albumIndex} from './easter-egg.mjs';
import {readAppearance,saveAppearance,applyAppearance} from './appearance.mjs';
let appearance=readAppearance();
const yunaKey='tvoy-merch-yuna-3d';
let yuna3D=!navigator.connection?.saveData;
try{
 const choice=localStorage.getItem(yunaKey);
 if(choice!==null)yuna3D=choice==='on';
}catch{}
let portraitModule;
const portraitArt='<img class="header-yuna" decoding="async" src="./assets/yuna-portrait.webp" alt="">';
function yunaPortrait(){
 if(!yuna3D||!globalThis.customElements||!globalThis.IntersectionObserver||!globalThis.ResizeObserver)return portraitArt;
 portraitModule??=import('./yuna.mjs').catch(()=>{
  portraitModule=null;
  document.querySelector('yuna-portrait')?.dispatchEvent(new Event('yuna-unavailable',{bubbles:true}));
 });
 return '<yuna-portrait></yuna-portrait>';
}
function showYuna(){
 if(!app.querySelector('yuna-portrait')){
  setSheet('Юна','<img class="yuna-art" src="./assets/yuna-portrait.webp" width="1536" height="1024" alt="Юна в белом платье показывает знак победы">');
  return;
 }
 setSheet('Юна',`<yuna-viewer>
  <div class="yuna-stage">
   <canvas tabindex="0" role="img" aria-label="Юна в 3D. Вращай модель перетаскиванием или стрелками. Home возвращает исходный ракурс."></canvas>
   <span role="status">Загружаю Юну…</span>
  </div>
  <div class="yuna-controls">
   <button type="button" class="icon-btn" data-turn="left" aria-label="Повернуть влево">${icon('back',20)}</button>
   <button type="button" class="yuna-reset" data-turn="reset">Исходный ракурс</button>
   <button type="button" class="icon-btn" data-turn="right" aria-label="Повернуть вправо">${icon('back',20)}</button>
  </div>
 </yuna-viewer>`);
}
// A failed load is the only automatic fallback. Keep it stable on tab changes.
document.addEventListener('yuna-unavailable',()=>{
 yuna3D=false;
 const portrait=app.querySelector('yuna-portrait');
 if(portrait)portrait.outerHTML=portraitArt;
 app.querySelector('.yuna-switch')?.setAttribute('aria-checked','false');
 if(sheet.querySelector('yuna-viewer'))showYuna();
});
function yunaSwitch(){
 return `<button type="button" class="appearance-toggle yuna-switch" role="switch" aria-checked="${yuna3D}" data-action="yuna-toggle"><span><strong>Юна в 3D</strong><small>Нажми на Юну в шапке, чтобы покрутить модель</small></span><span class="switch-track" aria-hidden="true"><i></i></span></button>`;
}
import {uid,clone,today,roundMoney,categories,blankPlan,emptyState,demoState,available,stockLevels,projection,validateState,saveEvent,soldCounts,makeSale,sellEvent,transferShelf,sellShelf,shelfReport,addStock,deleteItem,deleteEvent,bundleLimits,mergeParts,deleteShelf,setPlanQuantity,sortedInventory,inventoryGroups,remainingSales,finishEventByRemaining} from './domain.mjs';
import {loadState,saveState,getPhoto,setPhoto,getPhotos,compressPhoto,blobDataURL} from './storage.mjs';

import {telegramProfile,initializeWorkspace,recordWorkspaceChanges} from './collaboration.mjs';

const app=document.querySelector('#app'),sheet=document.querySelector('#sheet');
const goalNames={market:'Расходы на участие',all:'Выйти в ноль',plus:'Получить прибыль'};
let personalSnapshot=null,summaryObserver;
const backupKey='tvoy-merch-backup-time-v1';
let preparedAt='',demoPreparedAt='',exporting=false;
try{preparedAt=localStorage.getItem(backupKey)||'';}catch{}
let isDemo=new URLSearchParams(location.search).get('demo')==='1';
let state,itemsById,uiStock,uiDraftStock,numberFrame=null,view='inventory',calcOpen=false,detailPage={},settingsReturn={view:'inventory',scroll:0},placesTab='markets',eventFilter='all',search='',categoryFilter='',inventorySort='name',busy=false,storageReadOnly=false,saveTimer,toastTimer,photoCache=new PhotoCache(id=>readPhoto(id)),demoPhotos=new Map(),reportMonth=today().slice(0,7);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const moneyFormat=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const money=n=>moneyFormat.format(n)+' ₽';
const freeStock=(id,exclude=null)=>(exclude?uiDraftStock:uiStock).get(id)?.free??0;
const dateText=d=>d?new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}):'Без даты';
const fmtDate=d=>d?new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'}):'Без даты';
const dayPlus=(d,n)=>{const date=new Date((d||today())+'T12:00:00');date.setDate(date.getDate()+n);return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;};
const nextMonth=d=>{const date=new Date(d+'T12:00:00'),day=date.getDate();date.setDate(1);date.setMonth(date.getMonth()+1);date.setDate(Math.min(day,new Date(date.getFullYear(),date.getMonth()+1,0).getDate()));return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;};
const iconPaths={plus:'M12 5v14M5 12h14',box:'m12 3 9 5-9 5-9-5 9-5Zm-9 5v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5',calc:'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4h8M8 11h1m6 0h1m-8 4h1m6 0h1m-8 4h1m6 0h1',calendar:'M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',settings:'M8.96 5.47L9.93 3.04L14.07 3.04L15.04 5.47L16.13 6.10L18.73 5.73L20.80 9.31L19.17 11.37L19.17 12.63L20.80 14.69L18.73 18.27L16.13 17.90L15.04 18.53L14.07 20.96L9.93 20.96L8.96 18.53L7.87 17.90L5.27 18.27L3.20 14.69L4.83 12.63L4.83 11.37L3.20 9.31L5.27 5.73L7.87 6.10Z M15.2 12a3.2 3.2 0 1 0-6.4 0a3.2 3.2 0 1 0 6.4 0Z',close:'m6 6 12 12M6 18 18 6',info:'M12 11v6m0-10v.1M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',arrow:'M5 12h14m-5-5 5 5-5 5',check:'m5 12 4 4 10-10',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',search:'m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',shelf:'M3 3v18M21 3v18M3 10h18M3 20h18M6 10V5h4v5M14 10V4h4v6M7 20v-6h5v6m3 0v-5h3v5',bag:'M5 7h14l2 14H3L5 7ZM8 8V6a4 4 0 0 1 8 0v2',target:'M21 12a9 9 0 1 1-9-9m0 4a5 5 0 1 0 5 5m-5 0 9-9m-5 0h5v5',trend:'m3 17 6-6 4 4 8-10m-6 0h6v6',more:'M5 12h.01M12 12h.01M19 12h.01',download:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',upload:'M12 16V4m-5 5 5-5 5 5M4 15v6h16v-6',sun:'M12 3V1m0 22v-2M3 12H1m22 0h-2M5 5 3 3m18 18-2-2M5 19l-2 2M21 3l-2 2M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',back:'m15 5-7 7 7 7',camera:'M8 5l2-3h4l2 3h5v15H3V5h5ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',clock:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',edit:'m16 3 5 5-12 12-6 1 1-6L16 3Z',undo:'M3 10h11a6 6 0 0 1 0 12M3 10l6-6m-6 6 6 6',lock:'M5 10h14v11H5V10ZM8 10V6a4 4 0 0 1 8 0v4',copy:'M9 9h12v12H9V9ZM5 15H3V3h12v2',file:'M14 2H4v20h16V8l-6-6Zm0 0v6h6M8 13h8m-8 4h5'};
const icon=(name,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPaths[name]||iconPaths.box}"/></svg>`;
const star=(size=100)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 100 100" fill="currentColor"><path d="m60 1 3 32 35 9-31 17-1 38-25-28L4 77l19-31L13 15l31 13Z"/></svg>`;
function merchArt(category){if(appearance==='retro')return pixelMerch(category);if(category==='Брелок')return `<svg aria-hidden="true" width="45" height="45" viewBox="0 0 120 120" fill="none"><ellipse cx="60" cy="22" rx="14" ry="16" stroke="currentColor" stroke-width="4"/><path d="M60 36v12" stroke="currentColor" stroke-width="5"/><path d="m67 40 6 21 23 7-21 14-1 26-19-19-26 2 15-23-5-23 23 9Z" fill="currentColor"/><path d="m64 58 2 9 10 4-9 5-1 10-7-7-11 1 6-9-1-9 9 3Z" fill="white" opacity=".8"/></svg>`;
if(category==='Стенд')return `<svg aria-hidden="true" width="45" height="45" viewBox="0 0 120 120"><ellipse cx="60" cy="102" rx="35" ry="8" fill="currentColor" opacity=".35"/><path d="M58 102V86" stroke="currentColor" stroke-width="6"/><path d="M40 22 43 9 56 20 70 17 81 8 84 27Q100 46 88 62L93 86H27l6-25Q23 41 40 22Z" fill="currentColor"/><path d="M46 45h1m23-1h1" stroke="white" stroke-width="7" stroke-linecap="round"/><path d="m54 57 5 4 5-4" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/><path d="m42 75 8-7 9 7 10-7 10 7" fill="none" stroke="white" stroke-width="3" opacity=".6"/></svg>`;
if(['Стикер','Стикерпак'].includes(category))return `<svg aria-hidden="true" width="45" height="45" viewBox="0 0 120 120"><rect x="22" y="15" width="77" height="87" rx="9" fill="white"/><rect x="29" y="22" width="63" height="73" rx="5" fill="currentColor" opacity=".16"/><path d="m45 34 5 12 14-4-5 13 8 10-14 1-6 13-6-12-14-2 10-10-2-14 11 6Z" fill="currentColor"/><circle cx="77" cy="73" r="15" fill="currentColor"/><path d="m70 72 5 5 8-9" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/><path d="M76 103h14a9 9 0 0 0 9-9V80Z" fill="white"/><path d="M76 103V87a7 7 0 0 1 7-7h16" fill="none" stroke="currentColor" opacity=".25"/></svg>`;
if(category==='Значок')return `<svg aria-hidden="true" width="45" height="45" viewBox="0 0 120 120"><circle cx="60" cy="60" r="40" fill="currentColor"/><circle cx="60" cy="60" r="34" fill="none" stroke="white" opacity=".5"/><path d="m65 33 3 18 19 4-17 10-1 20-14-15-19 4 10-17-5-18 17 7Z" fill="white"/></svg>`;
return `<svg aria-hidden="true" width="45" height="45" viewBox="0 0 120 120"><rect x="23" y="12" width="74" height="96" rx="4" fill="white"/><rect x="29" y="18" width="62" height="75" rx="2" fill="currentColor" opacity=".2"/><circle cx="64" cy="43" r="13" fill="currentColor"/><path d="m30 92 22-29 14 16 12-11 13 24Z" fill="currentColor"/><path d="M36 100h47" stroke="currentColor" stroke-width="2" opacity=".5"/></svg>`;}
function thumb(item){return `<span class="thumb ${esc(item.color||'red')}">${item.photo?`<img data-photo="${esc(item.photo)}" alt="${esc(item.name)}" loading="lazy" decoding="async">`:merchArt(item.category)}</span>`;}
const readPhoto=id=>isDemo?Promise.resolve(demoPhotos.get(id)||null):getPhoto(id);
const storePhoto=(id,blob)=>isDemo?Promise.resolve(demoPhotos.set(id,blob)):setPhoto(id,blob);
function visiblePhotos(){return [...document.querySelectorAll('#app img[data-photo],#sheet[open] img[data-photo]')].filter(img=>!img.closest('[hidden]'));}
function releasePhotoCache(){photoCache.trim(new Set(visiblePhotos().map(img=>img.dataset.photo)));}
async function hydratePhotos(root=app){
  paginateLists(root,root===app?view:'');
  const images=visiblePhotos().filter(img=>root.contains(img));
  await Promise.all(images.map(async img=>{
    const key=img.dataset.photo,url=await photoCache.get(key);
    if(!img.isConnected||img.dataset.photo!==key||img.closest('[hidden]'))return;
    if(url){if(img.getAttribute('src')!==url)img.src=url;}
    else{img.removeAttribute('data-photo');img.replaceWith(document.createTextNode('Фото недоступно'));}
  }));
  releasePhotoCache();
}
document.addEventListener('list-page-change',e=>hydratePhotos(e.target.closest('dialog')||app));
function toast(message){const el=document.querySelector('#toast');el.replaceChildren();if(appearance==='retro')el.insertAdjacentHTML('afterbegin',companion(view));el.append(document.createTextNode(message));el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),4200);}
function haptic(){try{const tg=globalThis.Telegram?.WebApp;if(tg?.initData&&tg?.isVersionAtLeast?.('6.1'))tg.HapticFeedback?.impactOccurred('light');}catch{}}
function applyTheme(){const dark=state.settings.theme==='dark';document.documentElement.dataset.theme=dark?'dark':'light';const color=dark?'#211f24':'#f6f4ef';document.querySelector('meta[name=theme-color]').content=color;try{const tg=globalThis.Telegram?.WebApp;if(tg?.initData&&tg?.isVersionAtLeast?.('6.1')){tg.setHeaderColor(color);tg.setBackgroundColor(color);}if(tg?.initData&&tg?.isVersionAtLeast?.('7.10'))tg.setBottomBarColor(color);}catch{}}
function persistDraft(){if(storageReadOnly)return;clearTimeout(saveTimer);state.updatedAt=Date.now();if(!isDemo)saveTimer=setTimeout(()=>saveState(state).catch(e=>toast(e.message)),220);}
async function commit(fn,message){if(storageReadOnly)throw new Error('Ошибка загрузки. Для сохранения восстанови копию в настройках.');if(busy)return false;busy=true;clearTimeout(saveTimer);try{const next=clone(state);const result=await fn(next);next.updatedAt=Date.now();recordWorkspaceChanges(state,next);validateState(next);if(!isDemo)await saveState(next);state=next;render();if(message)toast(message);return result??true;}finally{busy=false;}}
function navigate(next,position=0){if(next==='settings'&&view!=='settings')settingsReturn={view,scroll:window.scrollY};window.scrollTo({top:0,left:0,behavior:'instant'});view=next;render();animatePage(app.querySelector('#main'));if(position>0){window.scrollTo({top:position,left:0,behavior:'instant'});}haptic();}
function heading(title,action=''){if(appearance==='retro')return clubTitle(esc(title),action);return `<div class="page-heading"><h1>${esc(title)}</h1>${action}</div>`;}
function stat(label,value,cls=''){return `<div><div class="stat-label">${label}</div><div class="stat-value ${cls}">${value}</div></div>`;}
function empty(iconName,title,description,buttons=''){return `<div class="card empty-state">${art(iconName==='box'?'team':iconName==='calendar'?'yuna-happy':iconName==='shelf'?'yuna-mop':'yuna-surprised','empty-art')}<h2>${title}</h2><p>${description}</p><div class="empty-actions">${buttons}</div></div>`;}
function sectionCover(title,kind,action=''){
 return heading(title,action);
}
function clubGuide(){
 return `<button class="club-guide" data-action="show-welcome" aria-label="Кей: давай покажу, что здесь есть. Открыть знакомство"><img src="./assets/kei-chibi.webp" alt="" class="rail-guide-kei" loading="lazy" decoding="async"><span>${charms()}<strong>Кей</strong>Давай покажу,<br>что здесь есть →</span></button>`;
}
function desktopWidgets(){
 const now=new Date(),year=now.getFullYear(),month=now.getMonth(),day=now.getDate();
 const offset=(new Date(year,month,1).getDay()+6)%7,days=new Date(year,month+1,0).getDate();
 const date=today(),prefix=date.slice(0,8),marked=new Set();
 let upcoming;
 for(const event of state.events){
  if(event.status==='completed'||!event.date)continue;
  if(event.date>=date&&(!upcoming||event.date<upcoming.date))upcoming=event;
  if(event.date.startsWith(prefix))marked.add(Number(event.date.slice(-2)));
 }
 return `<aside class="club-side" aria-label="Помощник и календарь"><div class="club-rail">${pocketPanel()}<section class="desk-widget calendar-widget"><h2 class="window-caption">${icon('calendar',16)} Календарь</h2><div class="calendar-month">${new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric'}).format(now)}</div><div class="mini-calendar" aria-label="Текущий месяц">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<span class="weekday">${d}</span>`).join('')}${'<span aria-hidden="true"></span>'.repeat(offset)}${Array.from({length:days},(_,i)=>`<span class="calendar-day ${i+1===day?'today':''} ${marked.has(i+1)?'has-market':''}" ${i+1===day?'aria-current="date"':''}>${i+1}</span>`).join('')}</div><p class="calendar-legend"><i></i> День маркета</p></section></div><div class="club-tools"><section class="desk-widget next-widget"><h2 class="window-caption">${icon('pin',16)} Ближайший маркет</h2>${upcoming?`<button class="upcoming-card" data-action="event-detail" data-id="${esc(upcoming.id)}"><strong>${esc(upcoming.name)}</strong><span>${esc(fmtDate(upcoming.date))}</span>${icon('arrow',18)}</button>`:`<div class="widget-body"><p>Пока не запланирован</p><button class="text-btn" data-action="new-market">${icon('plus',15)} Добавить маркет</button></div>`}</section><section class="desk-widget backup-widget"><h2 class="window-caption">${icon('download',16)} Твои данные</h2><div class="widget-body backup-illustrated">${art('neli-computer')}<p>Сохрани копию после закупок и маркетов.</p>${backupTime()}<button class="button secondary full" data-action="export">Сохранить копию</button></div></section>${clubGuide()}<div class="club-post">${secretCodeForm('rail')}<a class="desktop-stamp" href="https://t.me/slnkplus" target="_blank" rel="noopener noreferrer"><strong>солянка+</strong><span>идеи · вопросы · баги ↗</span></a></div></div></aside>`;
}

function render(){
 if(numberFrame!==null){cancelAnimationFrame(numberFrame);numberFrame=null;}
 applyAppearance(appearance);itemsById=new Map(state.inventory.map(i=>[i.id,i]));uiStock=stockLevels(state,null,view==='inventory');uiDraftStock=state.editingId?stockLevels(state,state.editingId):uiStock;applyTheme();
 const controls=`<button class="icon-btn" data-action="theme-toggle" aria-label="Переключить светлую и тёмную тему">${icon(document.documentElement.dataset.theme==='dark'?'sun':'moon',18)}</button><button class="icon-btn" data-action="toggle-settings" aria-label="${view==='settings'?'Закрыть настройки':'Настройки и резервные копии'}" aria-expanded="${view==='settings'}" aria-controls="main">${icon(view==='settings'?'close':'settings',20)}</button>`;
 const markup=appearance==='classic'?classicShell():`<div class="app-shell club" data-gifs="${gifMode()}">
  <header class="club-sky">
   <img class="app-wordmark" fetchpriority="high" src="./assets/brand-main.webp" alt="«Твой Мерч»">
   <button type="button" class="yuna-preview" data-action="show-yuna" aria-haspopup="dialog" aria-label="Рассмотреть Юну" title="Рассмотреть Юну">
    ${yunaPortrait()}
    ${icon('search',22)}
   </button>
   <div class="club-account">${profileHeader()}${controls}</div>
  </header>
  ${clubNav(view,isDemo,icon)}
  <div class="club-layout${view==='calc'&&calcOpen?' is-working':''}">
   <main id="main" class="club-main" data-section="${view}">${view==='calc'?calculator():view==='inventory'?inventory():view==='places'?places():settings()}</main>
   ${desktopWidgets()}
  </div>
  ${siteFooter()}
 </div><nav class="bottom-nav candy-bottom" aria-label="Основная навигация">${[['inventory','Мерч'],['calc','Расчёт'],['places','Площадки']].map(([key,label])=>`<button data-action="nav" data-view="${key}" class="${view===key?'active':''}" ${view===key?'aria-current="page"':''}>${pixelIcon(key)}<span>${label}</span></button>`).join('')}</nav>`;
 renderShell(app,markup,appearance+':'+isDemo);
 if(appearance==='retro'&&!document.querySelector('.ambient-stars'))app.insertAdjacentHTML('beforebegin',`<div class="ambient-stars" aria-hidden="true">${Array.from({length:96},(_,i)=>`<span style="--star-x:${(i*37.19)%100}%;--star-y:${-15+(i*23.71)%112}%;--star-size:${18+(i%5)*5}px;--star-time:${16+(i%11)}s;--star-delay:-${(i*3.73)%27}s;--star-drift:${-16+(i%7)*6}px;--star-color:${['#f693cb','#ffe27b','#9fe5aa','#8bd6f6'][i%4]}">${i%4===0?'✧':'✦'}</span>`).join('')}</div>`);
 prepareInputs(app);hydratePhotos(app);refreshViewport();
 if(categoryFilter)revealTab(app.querySelector('.merch-folders [aria-pressed=true]'));
 observeSummary();
}

function secretCodeForm(place){return `<form class="secret-code-form secret-code-${place}" aria-label="Секретный код"><label><span>Введите код</span><span class="secret-code-entry"><input name="secret-code" type="text" maxlength="48" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="· · · · · ·" aria-label="Введите секретный код"><button type="submit" aria-label="Открыть по коду">${icon('arrow',18)}</button></span></label><p class="secret-code-error" role="status" aria-live="polite"></p></form>`;}
function showChiikawa(value=0){
 const index=albumIndex(value),number=index+1;
 if(!sheet.open||!sheet.querySelector('.chiikawa-scene')){
  setSheet('Секретный альбом',`<div class="chiikawa-scene"><p class="album-found">Код принят. Ты нашёл маленький секрет ♡</p><div class="polaroid-stack"><figure class="chiikawa-polaroid">${appearance==='retro'?pixelIcon('spark'):''}<img id="chiikawa-photo" alt=""><figcaption><span>чикавик и грибочек ♡</span><span id="chiikawa-number"></span></figcaption></figure></div><nav class="album-navigation" aria-label="Листать фотографии"><button class="icon-btn" data-action="chiikawa-photo" data-value="${index-1}" aria-label="Предыдущая фотография">${icon('back',23)}</button><p id="chiikawa-counter" role="status" aria-live="polite" aria-atomic="true"></p><button class="icon-btn" data-action="chiikawa-photo" data-value="${index+1}" aria-label="Следующая фотография">${icon('arrow',23)}</button></nav><div class="chiikawa-film" role="group" aria-label="Кадры альбома">${albumPhotos.map((src,i)=>`<button type="button" data-action="chiikawa-photo" data-value="${i}" aria-label="Открыть фотографию ${i+1}" aria-pressed="false"><img src="${src}" alt="" loading="lazy" decoding="async"><span>${i+1}</span></button>`).join('')}</div></div>`);
  sheet.classList.add('chiikawa-sheet');
 }
 const photo=sheet.querySelector('#chiikawa-photo');photo.src=albumPhotos[index];photo.alt=`Чикавики — фотография ${number} из ${albumPhotos.length}`;
 sheet.querySelector('#chiikawa-number').textContent=String(number);
 sheet.querySelector('#chiikawa-counter').textContent=`${number} / ${albumPhotos.length}`;
 sheet.querySelector('[aria-label="Предыдущая фотография"]').dataset.value=index-1;
 sheet.querySelector('[aria-label="Следующая фотография"]').dataset.value=index+1;
 const film=sheet.querySelector('.chiikawa-film');
 for(const button of film.querySelectorAll('button')){
  const current=Number(button.dataset.value)===index;
  button.setAttribute('aria-pressed',String(current));
  if(current){
   const b=button.getBoundingClientRect(),r=film.getBoundingClientRect();
   if(b.left<r.left+6||b.right>r.right-6)film.scrollBy({left:b.left-r.left-(r.width-b.width)/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
 }
}
document.addEventListener('submit',e=>{
 const form=e.target;if(!form.matches('.secret-code-form'))return;e.preventDefault();
 const input=form.elements['secret-code'],error=form.querySelector('.secret-code-error');
 if(!matchesSecretCode(input.value)){error.textContent=input.value.trim()?'Этот код не подошёл.':'Сначала введи код.';input.setAttribute('aria-invalid','true');return;}
 error.textContent='';input.removeAttribute('aria-invalid');input.value='';input.blur();showChiikawa();
});

function siteFooter(){return `<footer class="site-footer" data-view="${view}">${secretCodeForm('footer')}${appearance==='retro'?'<div class="club-parade" aria-hidden="true"></div>':''}<a href="https://t.me/slnkplus" target="_blank" rel="noopener noreferrer">© солянка+ · 2026</a><span>Все права немножко защищены.</span></footer>`;}
function utilityBar(){return `<div class="workspace-tools"><button class="text-btn" data-action="${isDemo?'exit-demo':'demo'}">${isDemo?'Выйти из демо':'Демо-режим'}</button><button class="text-btn" data-action="show-welcome">Знакомство</button></div>`;}
function classicShell(){return `<div class="app-shell"><header class="topbar">${profileHeader()}<div class="topbar-right"><span class="local-status"><span class="status-dot"></span>${isDemo?'Демо без сохранения':'Данные на устройстве'}</span><button class="icon-btn" data-action="theme-toggle" aria-label="Переключить светлую и тёмную тему">${icon(document.documentElement.dataset.theme==='dark'?'sun':'moon',18)}</button><button class="icon-btn" data-action="toggle-settings" aria-label="${view==='settings'?'Закрыть настройки':'Настройки и резервные копии'}" aria-expanded="${view==='settings'}" aria-controls="main">${icon(view==='settings'?'close':'settings',20)}</button></div></header>${utilityBar()}<main id="main">${view==='calc'?calculator():view==='inventory'?inventory():view==='places'?places():settings()}</main>${siteFooter()}</div><nav class="bottom-nav" aria-label="Основная навигация">${[['inventory','box','Мерч'],['calc','calc','Расчёт'],['places','calendar','Площадки']].map(([v,i,l])=>`<button data-action="nav" data-view="${v}" class="${view===v?'active':''}" ${view===v?'aria-current="page"':''}>${icon(i)}<span>${l}</span></button>`).join('')}</nav>`;}

function payoffNumbers(p){
 const costs=p.costs+p.procurement;
 const scale=Math.max(costs,p.revenue,1);
 const covered=costs>0?Math.min(100,Math.floor(p.revenue/costs*100+1e-8)):(p.total?100:0);
 const caption=!p.total?'Добавь мерч для расчёта':p.cash<0?`До окупаемости ${money(-p.cash)}`:p.cash>0?`Прибыль +${money(p.cash)}`:'Затраты покрыты';
 return {costs:money(costs),revenue:money(p.revenue),cash:money(p.cash),sign:p.cash>=0?'positive':'negative',caption,
  percent:p.total?covered+'%':'',label:`Покрыто ${covered}% затрат`,width:Math.min(100,p.revenue/scale*100)+'%',
  bar:p.cash>=0?'covered':'',marker:`clamp(2px,${costs/scale*100}%,calc(100% - 2px))`};
}
function summary(p){
 const m=payoffNumbers(p);
 return `<section class="card payoff-card" aria-label="Прогноз окупаемости">
 <div class="payoff-heading"><h2>Окупаемость</h2><button class="info-button" data-action="metrics-info" aria-label="Как считаем затраты и прибыль">${icon('info',20)}</button></div>
 <div class="payoff-values"><div><span>Затраты</span><strong>${m.costs}</strong></div><div><span>Выручка</span><strong class="blue-text">${m.revenue}</strong></div><div><span>Прибыль</span><strong class="${m.sign}">${m.cash}</strong></div></div>
 <div class="payoff-track" role="img" aria-label="${m.label}"><span style="width:${m.width}" class="${m.bar}"></span><i style="left:${m.marker}"></i></div>
 <p class="payoff-caption"><span>${m.caption}</span><b>${m.percent}</b></p></section>`;
}
function observeSummary(){
 // Let the heading and values scroll away naturally. Only the meter sticks.
 summaryObserver?.disconnect();summaryObserver=null;
 const box=app.querySelector('.simple-calculator>#summary,.pro-layout .summary-column');
 if(!box||!globalThis.ResizeObserver)return;
 const track=box.querySelector('.payoff-track');
 if(!track)return;
 summaryObserver=new ResizeObserver(()=>{
  const fold=Math.max(0,Math.floor(track.getBoundingClientRect().top-box.getBoundingClientRect().top)-9);
  box.style.setProperty('--fold',fold+'px');
 });
 summaryObserver.observe(box);
}
function refreshSummary(el,p){
 // Avoid building HTML while a slider is dragged. Keep the existing bar and focus.
 const m=payoffNumbers(p);
 const fields=el.querySelectorAll('.payoff-values strong,.payoff-caption span,.payoff-caption b');
 [m.costs,m.revenue,m.cash,m.caption,m.percent].forEach((value,i)=>{
  if(value!==fields[i].textContent)fields[i].textContent=value;
 });
 fields[2].className=m.sign;
 const track=el.querySelector('.payoff-track');
 track.setAttribute('aria-label',m.label);
 track.firstElementChild.style.width=m.width;
 track.firstElementChild.className=m.bar;
 track.lastElementChild.style.left=m.marker;
}
function art(name,cls=''){return `<img class="illustration ${cls}" src="./assets/${name}.webp" alt="" loading="lazy" decoding="async">`;}
function stockCard(item,qty,max,attrs='',limitLabel='доступно'){
 return `<article class="stock-choice ${qty>0?'selected':''}" data-choice="${esc(item.id)}"><button type="button" class="stock-picture" data-counter-toggle aria-label="${qty?'Убрать':'Выбрать'} ${esc(item.name)}" aria-pressed="${qty>0}" ${max<1&&!qty?'disabled':''}>${thumb(item)}<span class="choice-check">${icon('check',18)}</span></button><h3>${esc(item.name)}</h3><p class="stock-limit">${max} шт. ${esc(limitLabel)}</p><div class="quantity-control"><button type="button" data-counter="-1" aria-label="Уменьшить: ${esc(item.name)}" ${qty<=0?'disabled':''}>−</button><input aria-label="Количество: ${esc(item.name)}" type="number" inputmode="numeric" min="0" max="${max}" step="1" value="${qty}" ${attrs}><button type="button" data-counter="1" aria-label="Увеличить: ${esc(item.name)}" ${qty>=max?'disabled':''}>+</button></div></article>`;
}
function stockPage(){
 const selected=new Map(state.draft.lines.map(l=>[l.itemId,l.qty]));
 const items=state.inventory.filter(i=>!i.archived&&(freeStock(i.id,state.editingId)>0||selected.has(i.id)));
 const {cards,nav}=pageMarkup('calc:stock',items,i=>stockCard(i,selected.get(i.id)||0,freeStock(i.id,state.editingId),`data-change="stock-qty" data-id="${esc(i.id)}" readonly aria-haspopup="dialog"`));
 return `<div class="stock-grid" data-windowed>${cards}</div>${nav}`;
}
function stockChoices(){return `<section class="section"><div class="section-top"><h2>Возьми мерч на маркет</h2></div><div data-paged="calc:stock">${stockPage()}</div>${!state.inventory.some(i=>!i.archived&&freeStock(i.id,state.editingId)>0)?`<div class="illustrated-empty">${art('yuna-notes')}<p>Добавь мерч в запасы или освободи его с других площадок.</p></div>`:''}<button class="button secondary full" data-action="new-item-calc">${icon('plus',18)} Добавить новый товар</button></section>`;}
function forecastControl(p){const plan=state.draft;return `<section class="section card range-card"><div class="range-heading"><label for="sell-percent">Сколько мерча продашь?</label><output class="range-output" id="percent-output">${plan.sellPercent}%</output></div><input id="sell-percent" type="range" min="0" max="100" step="1" value="${plan.sellPercent}" data-live="percent" style="--range-pct:${plan.sellPercent}%"><div class="range-meta"><span>0%</span><span id="sold-output">${p.sold} из ${p.total} шт.</span><span>100%</span></div></section>`;}
function goalControl(){const plan=state.draft;return `<section class="section"><h2>Цель расчёта</h2><div class="goal-options">${[['all','target','Выйти в ноль'],['plus','trend','Получить прибыль']].map(([id,i,label])=>`<div class="goal-option ${plan.goal===id?'active':''}"><button class="goal-select" data-action="goal" data-value="${id}" aria-pressed="${plan.goal===id}">${icon(i,22)}<span>${label}</span></button><button class="info-button" data-action="goal-info" data-value="${id}" aria-label="О цели: ${goalNames[id]}">${icon('info',19)}</button></div>`).join('')}</div>${plan.goal==='plus'?`<label class="field">Прибыль от вложений, %<input aria-label="Желаемая прибыль в процентах" type="number" min="0" max="10000" step="1" value="${plan.profit}" data-change="profit"></label>`:''}<label class="field">Округление цены<select data-change="round" aria-label="Округление цены">${[1,10,50,100].map(n=>`<option value="${n}" ${plan.round===n?'selected':''}>до ${n} ₽</option>`).join('')}</select></label></section>`;}
function expenseSection(p=projection(state.draft)){const plan=state.draft;return `<section class="section"><div class="section-top"><h2>Расходы</h2></div><div class="card expense-card"><div class="expense-row">${icon('shelf',17)}<span>Место / стол</span><input aria-label="Стоимость места на маркете" type="number" min="0" max="1000000000" step="0.01" value="${plan.table}" data-change="table"><span style="flex:0;color:var(--muted)">₽</span></div>${plan.expenses.map(e=>`<div class="expense-row">${icon(e.name==='Дорога'?'pin':'bag',17)}<span>${esc(e.name)}</span><input aria-label="${esc(e.name)} — сумма" type="number" min="0" max="1000000000" step="0.01" value="${e.amount}" data-change="expense" data-id="${esc(e.id)}"><button class="remove" data-action="remove-expense" data-id="${esc(e.id)}" aria-label="Удалить расход ${esc(e.name)}">${icon('close',14)}</button></div>`).join('')}</div><button class="text-btn" data-action="add-expense">${icon('plus',14)} Добавить расход</button><div class="expense-total"><span>Расходы на участие</span><strong data-expense-total>${money(p.costs)}</strong></div></section>`;}
function promoSection(p){return `<section class="section" id="calc-promos"><div class="section-top"><h2>Наборы со скидкой</h2></div><div class="bundle-grid">${p.bundles.map(promoCard).join('')}<button class="bundle-create" data-action="promo" ${!state.draft.lines.length?'disabled':''}>${icon('plus',32)}<strong>Создать набор</strong></button></div>${!p.bundles.length?'<p class="sheet-description">Нет акций? Просто нажми «Далее».</p>':''}</section>`;}
function pricesPage(p){
 const pro=state.draft.mode==='pro';
 const {cards,nav}=pageMarkup(pro?'calc:manual':'calc:result',p.lines,pro?planLine:(l=>`<div class="card result-line">${thumb(itemsById.get(l.itemId)||l)}<span>${esc(l.name)}<small>Продам <span data-sold-for="${esc(l.itemId)}">${l.sold}</span> из ${l.qty} шт.</small></span><strong><span data-price-for="${esc(l.itemId)}">${money(l.price)}</span><small>за штуку</small></strong></div>`));
 return `<div class="${pro?'plan-lines':'result-prices'}" data-windowed>${cards}</div>${nav}`;
}
function resultPrices(p){return `<section class="section"><h2>Цены на маркет</h2><div data-paged="calc:result">${pricesPage(p)}</div><p class="sheet-description" id="calc-note">${calcNote(p)}</p></section>`;}
function calculator(){
 const plan=state.draft,step=Math.max(0,Math.min(Number.isInteger(plan.uiStep)?plan.uiStep:0,3));
 if(!calcOpen&&appearance==='retro')return heading('Расчёт')+clubModes(plan.lines.length,icon);
 if(!calcOpen)return `${sectionCover('Калькулятор стоимости','calc')}<div class="calculator-intro"><h2>Выбери режим</h2><div class="mode-choices"><button class="mode-choice" data-action="enter-calc" data-value="simple"><span class="mode-choice-icon"><svg aria-hidden="true" viewBox="0 0 72 72" class="mode-device"><rect x="8" y="7" width="56" height="56" rx="10" fill="#679e85" stroke="#44745e" stroke-width="2"/><rect x="10" y="9" width="52" height="49" rx="8" fill="#c7e8d4"/><path d="M15 14h42" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="17" y="21" width="38" height="25" rx="3" fill="#436258"/><rect x="20" y="24" width="32" height="19" rx="2" fill="#edf8ce"/><path d="m28 34 5 5 11-11" stroke="#50855d" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="25" cy="53" r="3" fill="#fff"/><path d="M35 53h14" stroke="#739984" stroke-width="3" stroke-linecap="round"/></svg></span><span><strong>Простой</strong><small>Подберём цены по твоей цели</small></span>${icon('arrow',22)}</button><button class="mode-choice" data-action="enter-calc" data-value="pro"><span class="mode-choice-icon blue"><svg aria-hidden="true" viewBox="0 0 72 72" class="mode-device"><rect x="12" y="5" width="48" height="62" rx="8" fill="#7395bf" stroke="#4c6791" stroke-width="2"/><rect x="14" y="7" width="44" height="55" rx="6" fill="#d6e7fc"/><path d="M19 11h34" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="20" y="17" width="32" height="15" rx="2" fill="#455b71"/><rect x="22" y="19" width="28" height="11" rx="1" fill="#d6efbf"/><path d="M39 22h3v5h-3m7-5h3v5h-3" stroke="#55744e" stroke-width="2" fill="none"/><path d="M22 40h4m8 0h4m8 0h4M22 49h4m8 0h4m8 0h4M22 58h4m8 0h4" stroke="#88a4c8" stroke-width="6" stroke-linecap="round"/><path d="M48 48v10" stroke="#e68ba5" stroke-width="7" stroke-linecap="round"/></svg></span><span><strong>Про</strong><small>Свои цены и расчёт на одном экране</small></span>${icon('arrow',22)}</button></div>${plan.lines.length?'<p class="sheet-description">Оба режима используют текущий черновик.</p>':''}</div>`;
 const p=plan.mode==='pro'||step!==0?projection(plan):null;
 const top=`${heading(plan.mode==='simple'?'Простой расчёт':'Про-калькулятор')}<div class="calc-toolbar"><button class="text-btn" data-action="calc-home">${icon('back',18)} Выбрать режим</button><button class="text-btn" data-action="reset-draft">Начать заново</button></div>${state.editingId?`<p class="saved-edit">Маркет: ${esc(state.events.find(e=>e.id===state.editingId)?.name)}</p>`:''}`;
 const save=`<button class="button full" data-action="save-event" ${!plan.lines.length?'disabled':''}>${state.editingId?'Сохранить изменения':'Сохранить маркет'}</button>`;
 if(plan.mode==='pro')return `${top}<div class="calc-layout pro-layout"><aside class="summary-column"><div id="summary">${summary(p)}</div></aside><div class="calc-content">${forecastControl(p)}${stockChoices()}<section id="pro-prices" class="section"><h2>Свои цены</h2><div data-paged="calc:manual">${pricesPage(p)}</div></section>${promoSection(p)}${expenseSection(p)}${save}</div></div>`;
 const pages=[stockChoices,()=>promoSection(p),()=>expenseSection(p),()=>`<div id="summary">${summary(p)}</div>${goalControl()}${forecastControl(p)}${resultPrices(p)}`];
 return `${top}<div class="simple-calculator"><nav class="wizard-nav" aria-label="Шаги расчёта">${['Мерч','Акции','Расходы','Итог'].map((label,i)=>`<button data-action="calc-step" data-value="${i}" class="${i===step?'active':''}" aria-current="${i===step?'step':'false'}" ${i>0&&!plan.lines.length?'disabled':''}><span>${i+1}</span>${label}</button>`).join('')}</nav>${pages[step]()}<div class="wizard-actions">${step?`<button class="button secondary" data-action="calc-step" data-value="${step-1}">Назад</button>`:''}${step<3?`<button class="button" data-calc-next data-action="calc-step" data-value="${step+1}" ${!plan.lines.length?'disabled':''}>Далее ${icon('arrow',18)}</button>`:save}</div></div>`;
}
function calcNote(p){
 if(!p.total)return 'Добавь мерч для расчёта.';
 if(!p.sold)return 'При 0% продаж выручки нет. Увеличь процент продаж.';
 if(state.draft.mode==='pro')return 'Расчёт по твоим ценам.';
 let note='Цены учитывают категорию и себестоимость.';
 if(p.shortfall>0)note+=` До цели не хватает ${money(p.shortfall)}. Попробуй продать больше, сократить расходы или задать свои цены в Про.`;
 else note+=' Цель достигнута с учётом округления.';
 if(p.bundles.some(b=>b.clamped))note+=' Продажи наборов ограничены общим прогнозом.';
 return note;
}
function planLine(line){const ceiling=Math.max(1000,line.cost*6,Math.ceil(line.price/100)*100);return `<article class="card manual-price-card"><div class="manual-price-heading">${thumb(itemsById.get(line.itemId)||line)}<span><strong>${esc(line.name)}</strong><small><span data-qty-for="${esc(line.itemId)}">${line.qty}</span> шт. с собой</small></span></div><div class="form-grid"><label class="field"><span>Себестоимость, ₽/шт.</span><input aria-label="Себестоимость в расчёте: ${esc(line.name)}" type="number" min="0" max="1000000000" step="0.01" value="${line.cost}" data-change="line-cost" data-id="${esc(line.itemId)}"></label><label class="field"><span>Цена продажи, ₽/шт.</span><input aria-label="Точная цена: ${esc(line.name)}" type="number" min="0" max="1000000000" step="0.01" value="${line.price}" data-change="line-price" data-id="${esc(line.itemId)}"></label></div><input type="range" aria-label="Цена продажи: ${esc(line.name)}" min="0" max="${ceiling}" step="10" value="${line.price}" data-live="price" data-id="${esc(line.itemId)}" style="--range-pct:${line.price/ceiling*100}%"></article>`;}
function promoCard(bundle){return `<article class="card promo-card visual-bundle" data-bundle="${esc(bundle.id)}"><button class="bundle-picture" data-action="promo" data-id="${esc(bundle.id)}" aria-label="Изменить набор ${esc(bundle.name)}"><span class="bundle-thumbs">${bundle.parts.slice(0,4).map(part=>`<span>${thumb(itemsById.get(part.itemId)||{})}<b>×${part.qty}</b></span>`).join('')}</span></button><h3>${esc(bundle.name)}</h3><p>${money(bundle.price)} за набор</p><button class="button secondary full" data-action="promo" data-id="${esc(bundle.id)}">Изменить набор</button><p class="bundle-forecast">В прогнозе <span data-bundle-count="${esc(bundle.id)}">${bundle.count}</span> из ${bundle.count===undefined?0:(state.draft.promos.find(b=>b.id===bundle.id)?.count||0)} наборов</p></article>`;}
function scheduleNumbers(){if(numberFrame===null)numberFrame=requestAnimationFrame(()=>{numberFrame=null;updateNumbers();});}
function updateNumbers(p){
  if(numberFrame!==null){cancelAnimationFrame(numberFrame);numberFrame=null;}
  if(view!=='calc')return;
  p??=projection(state.draft);
  const lines=new Map(p.lines.map(line=>[line.itemId,line]));
  const el=document.querySelector('#summary');if(el)refreshSummary(el,p);
  const out=document.querySelector('#percent-output');if(out)out.textContent=state.draft.sellPercent+'%';
  const sold=document.querySelector('#sold-output');if(sold)sold.textContent=`${p.sold} из ${p.total} шт.`;
  for(const e of document.querySelectorAll('[data-price-for]')){const line=lines.get(e.dataset.priceFor);if(line)e.textContent=money(line.price);}
  for(const e of document.querySelectorAll('[data-sold-for]')){const line=lines.get(e.dataset.soldFor);if(line)e.textContent=line.sold;}
  for(const e of document.querySelectorAll('[data-qty-for]')){
    const line=lines.get(e.dataset.qtyFor);
    if(line&&e.textContent!==String(line.qty))e.textContent=String(line.qty);
  }
  for(const e of document.querySelectorAll('[data-live=price]')){const line=lines.get(e.dataset.id);if(line&&e!==document.activeElement){e.max=Math.max(Number(e.max),Math.ceil(line.price/100)*100);e.value=line.price;e.style.setProperty('--range-pct',line.price/Number(e.max)*100+'%');}}
  if(p.bundles.length){
    const counts=new Map(p.bundles.map(b=>[b.id,b.count]));
    for(const node of document.querySelectorAll('[data-bundle-count]'))node.textContent=counts.get(node.dataset.bundleCount)??0;
  }
  for(const e of document.querySelectorAll('[data-expense-total]'))e.textContent=money(p.costs);
  const note=document.getElementById('calc-note');if(note)note.textContent=calcNote(p);
}
function inventoryTabs(){
 if(appearance!=='retro')return '';
 const groups=inventoryGroups(state.inventory,categoryFilter);
 if(groups.length<3&&!categoryFilter)return '';
 const labels=new Map([['','Все'],['Брелок','Брелки'],['Стенд','Стенды'],['Значок','Значки'],['Стикер','Стикеры'],['Стикерпак','Стикерпаки'],['Открытка','Открытки'],['Принт','Принты']]);
 return `<div class="merch-folders" role="group" aria-label="Быстрый выбор вида мерча">${groups.map(({category,count})=>`<button type="button" data-action="quick-category" data-value="${esc(category)}" aria-pressed="${category===categoryFilter}">${esc(labels.get(category)||category)} <span>${count}</span></button>`).join('')}</div>`;
}
function inventory(){
 let total=0,free=0,value=0,hasItems=false;
 for(const item of state.inventory){
  if(item.archived)continue;
  hasItems=true;total+=item.qty;free+=freeStock(item.id);value+=item.qty*item.cost;
 }
 if(!hasItems){categoryFilter='';search='';}
 return `${sectionCover('Мои запасы','inventory',hasItems?`<button class="button" data-action="new-item">${icon('plus',17)} Добавить <span class="long-label">мерч</span></button>`:'')}${!hasItems?empty('box','Нет товаров','Добавь мерч, количество и себестоимость за штуку.',`<button class="button" data-action="new-item">${icon('plus',16)} Добавить товар</button>`):`<div class="inventory-overview">${[['В наличии, шт.',total,'box'],['Свободно, шт.',free,'free'],['Стоимость остатка',money(value),'coin']].map(([l,v,k])=>`<div class="overview-stat">${appearance==='retro'?clubIcon(k):''}<div class="stat-value${appearance==='retro'&&String(v).length>8?' is-long':''}">${v}</div><div class="stat-label">${l}</div></div>`).join('')}</div><div class="toolbar"><label class="searchbox">${icon('search',17)}<input id="inventory-search" placeholder="Поиск мерча" aria-label="Поиск товаров" value="${esc(search)}"></label><button class="button secondary filter-button" data-action="inventory-options">${appearance==='retro'?'<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4h18M1 10h18M1 16h18"/><path stroke-width="4" d="M6 1v6m8 0v6m-7 0v6"/></svg>':''}<span>Фильтр и сортировка</span></button>${appearance==='retro'?layoutButton():''}</div>${inventoryTabs()}<div data-paged="inventory:items">${inventoryPage()}</div>`}`;}
function revealTab(tab){
 if(!tab)return;
 const row=tab.parentElement;
 if(row.scrollWidth<=row.clientWidth)return;
 const left=tab.offsetLeft,right=left+tab.offsetWidth;
 if(left<row.scrollLeft||right>row.scrollLeft+row.clientWidth)row.scrollLeft=left-(row.clientWidth-tab.offsetWidth)/2;
}
function inventoryPage(){
 const items=sortedInventory(state.inventory,{search,category:categoryFilter,sort:inventorySort});
 const {cards,nav}=pageMarkup('inventory:items',items,inventoryCard,'<div class="muted small">Ничего не найдено.</div>');
 return `<div class="inventory-grid" id="inventory-grid" data-layout="${appearance==='retro'?layoutMode():'grid'}" data-windowed>${cards}</div>${nav}`;
}
function swapList(region,move=false){
 const key=region.dataset.paged;
 if(key==='calc:stock') region.innerHTML=stockPage();
 else if(key.startsWith('places:')) region.innerHTML=placesPage();
 else if(key==='inventory:items') region.innerHTML=inventoryPage();
 else region.innerHTML=pricesPage(projection(state.draft));
 prepareInputs(region);
 hydratePhotos(region);
 if(!move)return;
 const rect=region.getBoundingClientRect();
 const sticky=document.querySelector('.simple-calculator>#summary,.pro-layout .summary-column');
 const ceiling=sticky&&getComputedStyle(sticky).position==='sticky'&&sticky.getBoundingClientRect().right>rect.left+1?sticky.getBoundingClientRect().bottom:parseFloat(getComputedStyle(document.querySelector('.app-shell')).paddingTop)||0;
 if(rect.top<ceiling)window.scrollBy({top:rect.top-ceiling-10,behavior:'instant'});
 animatePage(region.firstElementChild);
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-list-page]');
 if(!button||button.disabled||busy)return;
 const region=button.closest('[data-paged]');
 changePage(region.dataset.paged,Number(button.dataset.listPage));
 swapList(region,true);
});
function locationsFor(id){
 const places=uiStock.get(id)?.places;
 if(!places?.length)return '';
 return `<section class="held-stock"><h3>Где сейчас мерч</h3>${places.map(p=>`<div><span>${p.type==='shelf'?'Полка':'Маркет'} «${esc(p.name)}»</span><strong>${p.qty} шт.</strong></div>`).join('')}</section>`;
}
function inventoryCard(item){
 const {free,held,places=[]}=uiStock.get(item.id);
 const shelf=places.reduce((sum,p)=>sum+(p.type==='shelf'?p.qty:0),0),market=held-shelf;
 const heldLabel=[market&&`${market} на маркетах`,shelf&&`${shelf} на полках`].filter(Boolean).join(' · ');
 if(appearance==='retro'){
  return `<article class="card inventory-tile merch-tag" data-tone="${esc(item.color||'red')}">
    <button class="inventory-open" data-action="item-menu" data-id="${esc(item.id)}" aria-label="Открыть товар ${esc(item.name)}">
     <span class="album-window${item.photo?' has-photo':''}">${thumb(item)}<span class="tag-corner">${clubIcon('heart')}</span></span>
     <h3>${esc(item.name)}</h3>
     <span class="tile-quantity"><strong>${item.qty} шт.</strong><span class="stock-status" data-empty="${!free}">${free} свободно</span></span>
     ${heldLabel?`<span class="tag-held">${heldLabel}</span>`:''}
     <small><span>Себестоимость</span><b>${money(item.cost)}</b></small>
    </button>
  </article>`;
 }
 return `<article class="card inventory-tile"><button class="inventory-open" data-action="item-menu" data-id="${esc(item.id)}" aria-label="Открыть товар ${esc(item.name)}">${thumb(item)}<h3>${esc(item.name)}</h3><strong>${item.qty} шт.</strong><span class="stock-status" data-empty="${!free}">${free} свободно${heldLabel?' · '+heldLabel:''}</span><small>Себестоимость <span class="unit-cost">${money(item.cost)} / шт.</span></small></button></article>`;}
function visiblePlaces(){
 if(placesTab==='shelves')return state.shelves;
 return state.events.filter(e=>eventFilter==='all'||(eventFilter==='completed'?e.status==='completed':e.status!=='completed'))
   .sort((a,b)=>(a.status==='completed')-(b.status==='completed')||(a.date||'9999').localeCompare(b.date||'9999'));
}
function placesPage(list=visiblePlaces()){
 const {cards,nav}=pageMarkup('places:'+placesTab,list,placesTab==='markets'?eventCard:shelfCard);
 return `<div class="place-list" data-windowed>${cards}</div>${nav}`;
}
function showSavedMarket(id){
 placesTab='markets';
 if(eventFilter==='completed')eventFilter='all';
 resetListPages('places');
 const index=visiblePlaces().findIndex(e=>e.id===id);
 if(index>=0)changePage('places:markets',pageWindow(index+1).total-1);
 navigate('places');
}
function places(){const list=visiblePlaces();return `${sectionCover('Площадки','places',(placesTab==='markets'?state.events.length:state.shelves.length)?`<button class="button" data-action="${placesTab==='markets'?'new-market':'new-shelf'}">${icon('plus',16)} ${placesTab==='markets'?'Маркет':'Полка'}</button>`:'')}<div class="segmented place-tabs"><button class="${placesTab==='markets'?'active':''}" data-action="places-tab" data-value="markets">Маркеты <span class="reduced">${state.events.length}</span></button><button class="${placesTab==='shelves'?'active':''}" data-action="places-tab" data-value="shelves">Полки <span class="reduced">${state.shelves.length}</span></button></div>${placesTab==='markets'&&state.events.length?`<div class="filter-row">${[['all','Все'],['active','Активные'],['completed','Проведены']].map(([v,l])=>`<button class="pill-filter ${eventFilter===v?'active':''}" data-action="event-filter" data-value="${v}">${l}</button>`).join('')}</div>`:''}${list.length?`<div data-paged="places:${placesTab}">${placesPage(list)}</div>`:empty(placesTab==='markets'?'calendar':'shelf',placesTab==='markets'?'Нет маркетов':'Нет полок',placesTab==='markets'?'Сохрани расчёт, затем внеси продажи.':'Укажи аренду и мерч для учёта продаж.',`<button class="button" data-action="${placesTab==='markets'?'new-market':'new-shelf'}">${icon('plus',16)} ${placesTab==='markets'?'Подготовить маркет':'Добавить полку'}</button>`)}`;}
function eventCard(event){const p=event.status==='planned'?projection(event.plan):{total:event.plan.lines.reduce((n,line)=>n+line.qty,0)},actual=event.sales.reduce((n,s)=>n+s.revenue,0),sold=Object.values(soldCounts(event)).reduce((a,b)=>a+b,0),date=event.date?new Date(event.date+'T12:00:00'):null;return `<article class="card place-card market-ticket" data-status="${esc(event.status)}"><div class="place-head"><div class="date-tile"><strong>${date?date.getDate():'—'}</strong><small>${date?date.toLocaleDateString('ru-RU',{month:'short'}):'дата'}</small></div><div><h3>${esc(event.name)}</h3><p>${esc(event.address||'Без адреса')}</p><span class="badge ${event.status==='completed'?'done':event.status==='live'?'live':''}">${event.status==='completed'?icon('check',11):icon('clock',11)} ${event.status==='completed'?'Проведено':event.status==='live'?'Продажи':'В планах'}</span></div></div><div class="place-metrics">${stat(event.status==='planned'?'Прогноз выручки':'Выручка по факту',money(event.status==='planned'?p.revenue:actual))}${stat(event.status==='planned'?'Вложения':'Продано / взято',event.status==='planned'?money(p.procurement+p.costs):`${sold} / ${p.total} шт.`)}</div><div class="place-actions"><button class="button secondary compact" data-action="event-detail" data-id="${esc(event.id)}">Открыть ${icon('arrow',13)}</button>${event.status!=='completed'?`<button class="button compact" data-action="event-sale" data-id="${esc(event.id)}">${icon('plus',13)} Продажи</button>`:''}</div><div class="place-stock">${event.status==='live'?`Осталось ${p.total-sold} шт.`:`${event.plan.lines.length} поз. · ${p.total} шт. ${event.status==='completed'?'было с собой':'выделено'}`}${event.plan.promos.length?` · Акций ${event.plan.promos.length}`:''}</div></article>`;}
function shelfCard(shelf){const r=shelfReport(shelf),count=Object.values(shelf.stock).reduce((a,b)=>a+b,0),due=shelf.nextCheck&&shelf.nextCheck<=today();return `<article class="card place-card"><div class="place-head"><span class="shelf-icon">${icon('shelf',25)}</span><div><h3>${esc(shelf.name)}</h3><p>${esc(shelf.address||'Без адреса')}</p><span class="badge">${money(shelf.rent)} / месяц${shelf.commission?` · ${shelf.commission}% комиссии`:''}</span></div></div><div class="place-metrics">${stat('Выручка за месяц',money(r.revenue))}${stat('На полке',`${count} шт.`)}</div><div class="place-actions"><button class="button secondary compact" data-action="shelf-detail" data-id="${esc(shelf.id)}">Открыть ${icon('arrow',13)}</button><button class="button compact" data-action="shelf-sale" data-id="${esc(shelf.id)}" ${count?'':'disabled'}>Продажи</button></div>${due?`<div class="due">${icon('clock',14)} Пора проверить остатки</div>`:`<div class="place-stock">Проверка: ${shelf.nextCheck?fmtDate(shelf.nextCheck):'не задана'}</div>`}</article>`;}
function settings(){return `${heading('Настройки')}<a class="support-card" href="https://t.me/slnkplus" target="_blank" rel="noopener noreferrer"><span class="support-icon">${icon('file',24)}</span><span><strong>Идеи, вопросы или баги?</strong><span>Пиши в канал «солянка+» · @slnkplus</span></span>${icon('arrow',20)}</a><section class="card settings-card appearance-card"><button class="appearance-toggle" role="switch" aria-checked="${appearance==='classic'}" data-action="appearance-toggle"><span><strong>Я серьёзный человек</strong><small>Спокойное классическое оформление</small></span><span class="switch-track" aria-hidden="true"><i></i></span></button>${appearance==='retro'?gifSwitch()+yunaSwitch():''}</section><div class="settings-grid"><section class="card settings-card"><h2>Тема</h2><p>При открытии — светлая. Переключить тему можно здесь.</p><div class="segmented">${[['light','Светлая'],['dark','Тёмная']].map(([v,l])=>`<button class="${state.settings.theme===v?'active':''}" data-action="theme" data-value="${v}">${l}</button>`).join('')}</div></section><section class="card settings-card" id="backup-settings"><h2>Резервная копия</h2><p>Сохраняй копию после закупок и маркетов. Храни файл вне кэша Telegram: он поможет восстановить данные или перенести их на другой телефон.</p>${backupTime()}<div class="settings-actions"><button class="button secondary" data-action="export">${icon('download',16)} Сохранить копию</button><button class="button ghost" data-action="import">${icon('upload',16)} Восстановить</button></div><button class="text-btn" data-action="backup-notice-info">${icon('info',14)} О хранении данных</button></section><section class="card settings-card"><h2>О расчёте</h2><p>Прибыль учитывает себестоимость проданного и участие. Результат после всех вложений — закупку всего взятого мерча.</p><button class="text-btn" data-action="metrics-info">Подробнее ${icon('arrow',14)}</button></section><section class="card settings-card"><h2>Совместная работа</h2><p>Сейчас данные только на этом устройстве. Синхронизация и приглашения помощников появятся после подключения сервера.</p></section></div><p class="settings-note">«Твой Мерч» · версия 1.8 · Pixel Club<br>Данные на устройстве, без синхронизации. Фото сжимаются до 800 px.<br>Обновлено: ${new Date(state.updatedAt).toLocaleString('ru-RU')}</p>`;}

function closeSheet(){
 dismiss(sheet,()=>{sheet.replaceChildren();releasePhotoCache();});
}
bindDialog(sheet,()=>{if(!busy)closeSheet();});
watchViewport();
function setSheet(title,body){beforeSheetChange(sheet);sheet.classList.remove('welcome-sheet','chiikawa-sheet');sheet.innerHTML=`<div class="sheet-header"><h2 id="sheet-title" tabindex="-1">${appearance==='retro'?pixelIcon('spark'):''}${title}</h2><button class="icon-btn" data-action="close-sheet" aria-label="Закрыть">${icon('close',17)}</button></div><div class="sheet-body">${body}</div>`;prepareInputs(sheet);present(sheet);hydratePhotos(sheet);}
function info(title,copy,foot='Цены рассчитаны под твой прогноз продаж.'){setSheet(title,`${art('yuna-notes','help-art')}<p class="info-copy">${copy}</p><div class="info-foot">${foot}</div><div class="sheet-footer"><button class="button" data-action="close-sheet">Понятно</button></div>`);}
function field(label,name,value='',type='text',attrs='',hint=''){return `<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${esc(value)}" ${attrs}>${hint?`<small>${hint}</small>`:''}</label>`;}
function selectField(label,name,options,value){return `<label class="field"><span>${label}</span><select name="${name}">${options.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${String(value)===String(v)?'selected':''}>${esc(l)}</option>`;}).join('')}</select></label>`;}
const formNum=(form,name,fallback=0)=>{const value=form.elements.namedItem(name)?.value;return value===''||value===undefined?fallback:Number(value);};
function openForm(title,body,label,onSubmit){setSheet(title,`<form id="sheet-form">${body}<div class="form-error" role="alert"></div><div class="sheet-footer"><button type="submit" class="button">${label}</button></div></form>`);const form=sheet.querySelector('form');form.addEventListener('submit',async e=>{e.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;try{await onSubmit(form);}catch(err){const error=form.querySelector('.form-error');if(error.isConnected){error.textContent=err.message;error.scrollIntoView({block:'nearest'});}else toast(err.message);}finally{if(button.isConnected)button.disabled=false;}});return form;}
function backupNotice(){setSheet('Резервные копии',`${art('neli-computer','dialog-art')}<p class="sheet-description">Все данные хранятся на устройстве. Очистка данных миниаппы, переустановка Telegram или смена телефона могут привести к их потере.</p><p class="sheet-description">Сохраняй копию после закупок и маркетов.</p><div class="info-foot">Храни файл в «Файлах» или на своём диске, вне кэша Telegram. Экспорт: Настройки → Резервная копия.</div><div class="sheet-footer backup-notice-actions"><button class="button" data-action="ack-backup-notice">Понятно</button><button class="button secondary" data-action="open-backups">К резервным копиям</button></div>`);}
function goalInfo(value){const copies={all:'Вернуть расходы на участие и закупку всего взятого мерча. Прибыль около нуля; округление цен может дать небольшой плюс.',plus:'Вернуть все вложения и получить выбранный процент сверху. При затратах 10 000 ₽ и +25% цель — выручка 12 500 ₽.'};info(goalNames[value]||'Выйти в ноль',copies[value]||copies.all,'Ориентиры цен — настройки калькулятора по категориям, а не гарантия спроса. Если цель требует слишком высоких цен, покажем недостающую сумму.');}
function metricsInfo(){info('Как считаем','<strong>Затраты</strong> — участие в маркете и закупка всего взятого мерча.<br><br><strong>Выручка</strong> — деньги от прогнозируемых продаж.<br><br><strong>Прибыль</strong> — выручка минус эти затраты. Здесь учитывается и закупка непроданного мерча.<br><br>Полоса показывает, покрывает ли выручка затраты.','В простом режиме наценка зависит от категории и себестоимости. Ориентиры можно превысить, выставив свои цены в Про.');}
function itemForm(id=null,addToCalc=false){const old=itemsById.get(id);const item=old||{name:'',category:'Брелок',qty:1,cost:0,price:0};const form=openForm(old?'Редактировать мерч':'Новый мерч',`<div class="category-choices"><input type="hidden" name="category" value="${esc(item.category)}">${categories.map(c=>`<button type="button" data-category-choice="${esc(c)}" class="category-choice ${c===item.category?'selected':''}" aria-pressed="${c===item.category}">${merchArt(c)}<span>${c}</span></button>`).join('')}</div>${field('Название','name',item.name,'text','required maxlength="120" placeholder="Брелок «Звезда»"')}<div class="form-grid">${old?'':field('В наличии, шт.','qty',item.qty,'number','required min="1" max="10000000" step="1"')}${field('Себестоимость, ₽/шт.','cost',item.cost,'number',`required min="0" max="1000000000" step="0.01" ${old?'disabled':''}`,old?'Меняется через «Добавить».':'')}${field('Цена продажи, ₽/шт.','price',item.price,'number','required min="0" max="1000000000" step="0.01"','Можно изменить для маркета.')}</div><label class="file-label">${icon('camera',20)} <span>${old?.photo?'Заменить фото':'Добавить фото'}<br><small>Необязательно · сожмём локально</small></span><input name="photo" type="file" accept="image/*"></label><p class="filename" id="photo-name"></p>`,old?'Сохранить':'Добавить мерч',async f=>{
 const current=()=>sheet.open&&sheet.contains(f)&&!sheet.classList.contains('leaving');
 const file=f.elements.photo.files[0];
 // Keep the close button available while decoding. Cancel if the form was dismissed.
 f.inert=true;
 try{
  const blob=file?await compressPhoto(file):null;
  if(!current())return;
  const photo=blob?uid():(old?.photo||false),newId=old?.id||uid();
  await commit(async next=>{
   const name=f.elements.name.value.trim(),category=f.elements.category.value,price=formNum(f,'price');
   if(old)Object.assign(next.inventory.find(i=>i.id===id),{name,category,price,photo});
   else{
    const qty=formNum(f,'qty');
    if(!Number.isInteger(qty)||qty<1)throw new Error('Количество — целое, от 1.');
    const cost=roundMoney(formNum(f,'cost'));
    next.inventory.push({id:newId,name,category,qty,cost,price,photo,color:['red','blue','lavender'][next.inventory.length%3]});
    next.activity.push({id:uid(),date:today(),kind:'purchase',itemId:newId,qty,cost});
   }
   if(addToCalc)addLine(next,newId);
   if(blob)await storePhoto(photo,blob);
  },old?'Товар обновлён':'Мерч добавлен');
  if(current())closeSheet();
 }catch(error){if(current())throw error;}
 finally{f.inert=false;}
});progressiveForm(form,['Вид и название','Количество и цены','Фото'],[[0,1],[2],[3,4]]);form.addEventListener('click',e=>{const button=e.target.closest('[data-category-choice]');if(!button)return;form.elements.category.value=button.dataset.categoryChoice;for(const b of form.querySelectorAll('[data-category-choice]')){const selected=b===button;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));}});form.elements.photo.addEventListener('change',()=>{sheet.querySelector('#photo-name').textContent=form.elements.photo.files[0]?.name||'';});}
function itemMenu(id){const item=itemsById.get(id);setSheet(esc(item.name),`${thumb(item)}<div class="detail-stats">${stat('В наличии',`${item.qty} шт.`)}${stat('Свободно',`${freeStock(id)} шт.`)}${stat('Себестоимость / шт.',money(item.cost))}${stat('Обычная цена',money(item.price))}</div>${locationsFor(id)}<div class="settings-actions"><button class="button" data-action="restock" data-id="${esc(id)}">${icon('box',16)} Добавить</button><button class="button secondary" data-action="edit-item" data-id="${esc(id)}">${icon('edit',16)} Название, фото и цена</button><button class="text-btn" data-action="writeoff" data-id="${esc(id)}">Списать брак или потери</button><button class="text-btn" data-action="delete-item" data-id="${esc(id)}">${icon('trash',16)} Удалить товар</button></div>`);}
function restockForm(id){const item=itemsById.get(id);const form=openForm('Пополнить запас',`<p class="sheet-description">${esc(item.name)}. ${item.qty} шт. · ${money(item.cost)}/шт. Закупка пересчитает среднюю себестоимость.</p><div class="form-grid">${field('Добавить, шт.','qty',1,'number','required min="1" max="10000000" step="1"')}${field('Себестоимость, ₽/шт.','cost',item.cost,'number','required min="0" max="1000000000" step="0.01"')}</div>`, 'Добавить',async f=>{await commit(next=>addStock(next,id,formNum(f,'qty'),formNum(f,'cost')),'Закупка добавлена');closeSheet();});const grid=form.querySelector('.form-grid');const cost=grid.lastElementChild;grid.after(cost);progressiveForm(form,['Количество','Себестоимость'],[[0,1],[2]]);}
function writeoffForm(id){const item=itemsById.get(id),max=freeStock(id);const form=openForm('Списать мерч',`<p class="sheet-description">${esc(item.name)} · свободно ${max} шт. Списать можно только свободный мерч.</p>${field('Списать, шт.','qty',1,'number',`required min="1" max="${max}" step="1"`)}${field('Причина','reason','','text','required maxlength="120" placeholder="Брак"')}`,'Списать',async f=>{await commit(next=>{const qty=formNum(f,'qty');if(!Number.isInteger(qty)||qty<1||qty>available(next,id))throw new Error('Недостаточно свободного мерча.');next.inventory.find(i=>i.id===id).qty-=qty;next.activity.push({id:uid(),date:today(),kind:'writeoff',itemId:id,qty,reason:f.elements.reason.value.trim()});},'Списание записано');closeSheet();});progressiveForm(form,['Количество','Причина'],[[0,1],[2]]);}
function addLine(next,id,qty=1){const item=next.inventory.find(i=>i.id===id);const existing=next.draft.lines.find(l=>l.itemId===id),free=available(next,id,next.editingId);if(!item||free<1)throw new Error('Нет свободного мерча.');if(existing){if(existing.qty+qty>free)throw new Error(`Доступно всего ${free} шт.`);existing.qty+=qty;}else{next.draft.lines.push({itemId:item.id,name:item.name,category:item.category,cost:item.cost,price:item.price,qty:Math.min(qty,free),photo:item.photo,color:item.color});}}
function pickItem(){
 const selected=new Map(state.draft.lines.map(l=>[l.itemId,l.qty]));
 const items=state.inventory.filter(i=>!i.archived&&freeStock(i.id,state.editingId)>0);
 const form=openForm('Мерч на маркет',`<p class="sheet-description">Выбери количество каждого товара.</p>${items.map(i=>{const qty=selected.get(i.id)||0;return `<label class="sale-line"><span>${esc(i.name)}<small>Свободно ${freeStock(i.id,state.editingId)} шт.</small></span><input name="pick-${esc(i.id)}" aria-label="Взять: ${esc(i.name)}" type="number" inputmode="numeric" min="0" max="${freeStock(i.id,state.editingId)}" step="1" value="${qty}"></label>`;}).join('')||'<p class="sheet-description">Нет свободного мерча.</p>'}<button type="button" class="text-btn" data-action="new-item-calc">${icon('plus',16)} Новый товар</button>`,'Готово',async f=>{await commit(next=>{for(const item of items){const qty=formNum(f,'pick-'+item.id),line=next.draft.lines.find(l=>l.itemId===item.id);if(line)line.qty=qty;else if(qty>0)addLine(next,item.id,qty);}next.draft.lines=next.draft.lines.filter(l=>l.qty>0&&!next.inventory.find(i=>i.id===l.itemId)?.archived);next.draft.promos=next.draft.promos.filter(p=>p.parts.every(part=>next.draft.lines.some(l=>l.itemId===part.itemId)));});closeSheet();});
}
function expenseForm(){openForm('Добавить расход',`${field('Название','name','','text','required maxlength="120" list="expense-presets" placeholder="Впиши название"')}<datalist id="expense-presets">${['Дорога','Оформление','Проживание','Упаковка','Помощник','Печать ценников'].map(x=>`<option value="${x}">`).join('')}</datalist>${field('Сумма, ₽','amount','','number','required min="0" max="1000000000" step="0.01"')}`,'Добавить расход',async f=>{await commit(next=>next.draft.expenses.push({id:uid(),name:f.elements.name.value.trim(),amount:formNum(f,'amount')}));closeSheet();});}
function promoForm(id=null){
 if(!state.draft.lines.length)return toast('Сначала выбери мерч.');
 const existing=state.draft.promos.find(p=>p.id===id);let parts=clone(existing?.parts||[]),name=existing?.name||'Новый набор',price=existing?.price||0,count=existing?.count||0;
 const choose=()=>{
  const form=openForm('1 из 2 · Состав набора',`<p class="sheet-description">Сколько каждого товара входит в один набор?</p><div class="stock-grid">${state.draft.lines.map(l=>stockCard(itemsById.get(l.itemId)||l,parts.find(p=>p.itemId===l.itemId)?.qty||0,l.qty,`name="part-${esc(l.itemId)}"`)).join('')}</div>`,'Далее',async f=>{
   parts=state.draft.lines.map(l=>{
    const qty=formNum(f,'part-'+l.itemId);
    if(!Number.isInteger(qty)||qty<0||qty>l.qty)throw new Error(`Для «${l.name}» доступно ${l.qty} шт. Проверь состав набора.`);
    return {itemId:l.itemId,qty};
   }).filter(p=>p.qty>0);
   if(!parts.length)throw new Error('Выбери товары для набора.');if(parts.length>10)throw new Error('В наборе может быть до 10 разных товаров.');details();
  });
 };
 const details=()=>{
  const limits=bundleLimits(state.draft,{id,parts});
  const form=openForm('2 из 2 · Цена набора',`<div class="bundle-preview">${parts.map(part=>`<span>${thumb(itemsById.get(part.itemId))}<b>×${part.qty}</b></span>`).join('')}</div>${field('Название набора','name',name,'text','required maxlength="120"')}${field('Цена за набор, ₽','price',price,'number','required min="0" max="1000000000" step="0.01"')}${field('Хочу продать наборов','count',Math.min(count,limits.stock),'number',`required min="0" max="${limits.stock}" step="1"`)}<p class="sheet-description">Из взятого мерча можно собрать ${limits.stock} наборов. В итогах количество продаж зависит от общего процента и других акций.</p>${existing?`<button type="button" class="text-btn" data-action="delete-promo" data-id="${esc(id)}">Удалить набор</button>`:''}`,'Сохранить набор',async f=>{
   const promo={id:id||uid(),name:f.elements.name.value.trim(),parts:clone(parts),price:formNum(f,'price'),count:formNum(f,'count')};
   if(!Number.isInteger(promo.count)||promo.count<0||promo.count>limits.stock)throw new Error(`Укажи от 0 до ${limits.stock} наборов.`);
   await commit(next=>{const index=next.draft.promos.findIndex(p=>p.id===id);if(index<0)next.draft.promos.push(promo);else next.draft.promos[index]=promo;});closeSheet();
  });
  const back=document.createElement('button');back.type='button';back.className='button secondary';back.textContent='Назад';back.onclick=()=>{name=form.elements.name.value;price=formNum(form,'price');count=formNum(form,'count');choose();};form.querySelector('.sheet-footer').prepend(back);
 };choose();
}
function eventForm(){if(!state.draft.lines.length)return toast('Добавь мерч в расчёт.');const existing=state.events.find(e=>e.id===state.editingId),p=projection(state.draft);const form=openForm(existing?'Обновить план':'Сохранить маркет',`${field('Название маркета','name',existing?.name||'','text','required maxlength="120" placeholder="Осенний артмаркет"')}${field('Дата','date',existing?.date||'','date')}${field('Место / адрес','address',existing?.address||'','text','maxlength="500" placeholder="Город, площадка, номер стола"')}<div class="info-foot">${p.total} шт. мерча · ${p.lines.length} поз.<br>Прогноз выручки: <strong>${money(p.revenue)}</strong><br>Цены и себестоимость зафиксируются. Мерч зарезервируется за маркетом.</div>${p.shortfall>0&&state.draft.mode==='simple'?`<div class="notice">До цели не хватает ${money(p.shortfall)}.</div>`:''}`,'Сохранить план',async f=>{const savedId=await commit(next=>saveEvent(next,next.draft,{name:f.elements.name.value,date:f.elements.date.value,address:f.elements.address.value}),'План сохранён, мерч зарезервирован');if(savedId){closeSheet();showSavedMarket(savedId);}});progressiveForm(form,['Название','Дата и место','Проверка'],[[0],[1,2],[3,4]]);}
function eventDetail(id){const e=state.events.find(x=>x.id===id),p=projection(e.plan),sold=soldCounts(e),revenue=e.sales.reduce((n,s)=>n+s.revenue,0),cogs=e.sales.reduce((n,s)=>n+s.cogs,0);setSheet(esc(e.name),`<p class="sheet-description">${dateText(e.date)}${e.address?` · ${esc(e.address)}`:''}</p><div class="detail-stats">${stat('Выручка по факту',money(revenue))}${stat('Все вложения',money(p.costs+p.procurement))}${stat('После всех вложений',money(revenue-p.costs-p.procurement),revenue-p.costs-p.procurement>=0?'positive':'negative')}${stat('Прибыль с проданного',money(revenue-cogs-p.costs),revenue-cogs-p.costs>=0?'positive':'negative')}</div><div class="inline-actions">${e.status!=='completed'?`<button class="button compact" data-action="event-sale" data-id="${esc(id)}">${icon('plus',14)} Внести продажи</button><button class="button secondary compact" data-action="finish-event" data-id="${esc(id)}">Завершить маркет</button>`:`<span class="badge done">${icon('check',12)} Завершён · остатки свободны</span><button class="text-btn" data-action="reopen-event" data-id="${esc(id)}">Открыть снова</button>`}${e.status==='planned'&&!e.sales.length?`<button class="button secondary compact" data-action="edit-event" data-id="${esc(id)}">${icon('edit',13)} Изменить план</button>`:''}<button class="text-btn" data-action="copy-event" data-id="${esc(id)}">${icon('copy',13)} Повторить</button><button class="text-btn" data-action="event-meta" data-id="${esc(id)}">Название, дата и место</button></div>${futureFeature('Добавить помощника','Совместный учёт продаж на маркете появится позже.')}<div class="detail-title">Мерч и цены <span class="muted small">продано / взято</span></div>${e.plan.lines.map(l=>`<div class="detail-row"><div class="detail-row-main">${thumb(l)}<span><strong>${esc(l.name)}</strong><small>${money(l.price)} / шт. · закупка ${money(l.cost)}</small></span></div><strong>${sold[l.itemId]||0} / ${l.qty}</strong></div>`).join('')}${e.plan.promos.length?`<div class="detail-title">Акции</div>${e.plan.promos.map(b=>`<div class="detail-row"><span>${esc(b.name)}</span><strong>${money(b.price)}</strong></div>`).join('')}`:''}<div class="detail-title">Расходы</div><div class="detail-row"><span>Место / стол</span><strong>${money(e.plan.table)}</strong></div>${e.plan.expenses.map(x=>`<div class="detail-row"><span>${esc(x.name)}</span><strong>${money(x.amount)}</strong></div>`).join('')}<div class="detail-title">Чеклист <button class="text-btn" data-action="add-check" data-id="${esc(id)}">${icon('plus',13)} Пункт</button></div>${e.checklist.map(c=>`<div class="checklist-row ${c.done?'checked':''}"><button data-action="toggle-check" data-id="${esc(id)}" data-check="${esc(c.id)}" aria-label="${c.done?'Снять отметку':'Отметить'}: ${esc(c.text)}" aria-pressed="${c.done}">${c.done?icon('check',14):''}</button><span>${esc(c.text)}</span></div>`).join('')}<div class="detail-title">История продаж ${e.sales.length&&e.status!=='completed'?`<button class="text-btn" data-action="undo-event-sale" data-id="${esc(id)}">Отменить последнюю</button>`:''}</div>${history(e.sales)||'<p class="small muted">Продаж пока нет. Прогноз выручки — '+money(p.revenue)+'.</p>'}<div class="section-divider"></div><button class="text-btn" data-action="delete-event" data-id="${esc(id)}">${icon('trash',16)} Удалить маркет</button>`);detailPages('event-'+id,['Обзор','План','Продажи'],[['Мерч и цены',1],['История продаж',2]]);}
function history(sales){return [...sales].reverse().map(s=>`<div class="history-row"><div class="history-top"><strong>${money(s.revenue)}</strong><span class="muted">${fmtDate(s.date)}</span></div><p>${s.details.map(d=>`${esc(d.name)} × ${d.qty}`).join(' · ')}</p></div>`).join('');}
function saleForm(id,shelfMode=false,finish=false){
 const place=(shelfMode?state.shelves:state.events).find(p=>p.id===id);
 const sold=shelfMode?{}:soldCounts(place);
 const plan=shelfMode?{lines:Object.keys(place.stock).filter(k=>place.stock[k]>0).map(itemId=>{const item=itemsById.get(itemId);return {itemId,name:item.name,price:place.prices[itemId],cost:place.costs[itemId]};}),promos:[]}:place.plan;
 const remaining=shelfMode?place.stock:Object.fromEntries(plan.lines.map(l=>[l.itemId,l.qty-(sold[l.itemId]||0)]));
 let step=0,quantities={},revenue=null,date=today();
 const estimate=()=>plan.lines.reduce((n,l)=>n+(quantities[l.itemId]||0)*l.price,0);
 const units=()=>Object.values(quantities).reduce((n,q)=>n+q,0);
 const draw=()=>{
 const content=step===0?`<p class="sheet-description">Новые продажи, включая товары из наборов. Уже записанные продажи не добавляй.</p><div class="stock-grid">${plan.lines.filter(l=>(remaining[l.itemId]||0)>0).map(l=>stockCard(itemsById.get(l.itemId)||l,quantities[l.itemId]||0,remaining[l.itemId]||0,`name="qty-${esc(l.itemId)}"`)).join('')}</div>`:step===1?`<p class="sheet-description">За ${units()} шт. по обычным ценам — ${money(estimate())}. Если были акции или скидки, укажи фактическую сумму.</p>${field('Выручка за эти продажи, ₽','revenue',revenue??estimate(),'number','required min="0" max="1000000000" step="0.01"')}${field('Дата продаж','date',date,'date','required')}`:`<div class="detail-stats">${stat('Продано',units()+' шт.')}${stat('Выручка',money(revenue||0))}</div>${plan.lines.filter(l=>quantities[l.itemId]>0).map(l=>`<div class="detail-row"><span>${esc(l.name)}</span><strong>${quantities[l.itemId]} шт.</strong></div>`).join('')}<p class="sheet-description">${finish?'Маркет завершится. Непроданный мерч станет свободным.':'Продажи спишутся из остатков.'}</p>`;
 const form=openForm(`${step+1} из 3 · ${['Проданный мерч','Выручка','Проверка'][step]}`,content,step<2?'Далее':finish?'Завершить маркет':'Записать продажи',async f=>{
 if(step===0){const previousEstimate=estimate();quantities=Object.fromEntries(plan.lines.map(l=>[l.itemId,formNum(f,'qty-'+l.itemId)]));if(revenue===previousEstimate)revenue=null;if(!units())revenue=0;if(!units()&&!finish)throw new Error('Укажи количество проданного.');if(units())makeSale(plan,remaining,quantities,{});step=units()?1:2;draw();return;}
 if(step===1){revenue=formNum(f,'revenue');date=f.elements.date.value;step=2;draw();return;}
 await commit(next=>{if(shelfMode){sellShelf(next,id,quantities,revenue);next.shelves.find(s=>s.id===id).sales.at(-1).date=date;}else{const event=next.events.find(e=>e.id===id),before=event.sales.length;sellEvent(next,id,quantities,{},revenue,finish);if(event.sales.length>before)event.sales.at(-1).date=date;}},finish?'Маркет завершён':'Продажи записаны');shelfMode?shelfDetail(id):eventDetail(id);
 });
 if(step){const back=document.createElement('button');back.type='button';back.className='button secondary';back.textContent='Назад';back.onclick=()=>{if(step===1){revenue=formNum(form,'revenue');date=form.elements.date.value;}step=step===2&&!units()?0:step-1;draw();};form.querySelector('.sheet-footer').prepend(back);}
 };draw();
}
function collectSale(form,plan){return {quantities:Object.fromEntries(plan.lines.map(l=>[l.itemId,formNum(form,'qty-'+l.itemId)])),bundles:Object.fromEntries(plan.promos.map(b=>[b.id,formNum(form,'bundle-'+b.id)]))};}
function eventMeta(id){const e=state.events.find(x=>x.id===id);const form=openForm('Изменить маркет',`${field('Название','name',e.name,'text','required maxlength="120"')}${field('Дата','date',e.date,'date')}${field('Место / адрес','address',e.address,'text','maxlength="500"')}`,'Сохранить',async f=>{await commit(next=>Object.assign(next.events.find(x=>x.id===id),{name:f.elements.name.value.trim(),date:f.elements.date.value,address:f.elements.address.value.trim()}));eventDetail(id);});progressiveForm(form,['Название','Дата и место'],[[0],[1,2]]);}

function shelfForm(id=null){const old=state.shelves.find(s=>s.id===id),s=old||{name:'',address:'',rent:0,commission:0,interval:14,nextCheck:dayPlus(today(),14),nextRent:today()};const form=openForm(old?'Настройки полки':'Новая полка',`${field('Название','name',s.name,'text','required maxlength="120" placeholder="Полка чудес"')}${field('Адрес / место','address',s.address,'text','maxlength="500"')}<div class="form-grid">${field('Аренда в месяц, ₽','rent',s.rent,'number','required min="0" max="1000000000" step="0.01"')}${field('Комиссия, %','commission',s.commission,'number','required min="0" max="100" step="0.1"')}${field('Следующая оплата','nextRent',s.nextRent,'date')}${field('Проверять раз в, дн.','interval',s.interval,'number','required min="1" max="365" step="1"')}${field('Следующая проверка','nextCheck',s.nextCheck,'date')}</div><div class="info-foot">Аренда попадёт в расходы по кнопке «Записать оплату».</div>`,old?'Сохранить':'Создать полку',async f=>{const newId=id||uid();await commit(next=>{const fields={name:f.elements.name.value.trim(),address:f.elements.address.value.trim(),rent:formNum(f,'rent'),commission:formNum(f,'commission'),interval:formNum(f,'interval'),nextCheck:f.elements.nextCheck.value,nextRent:f.elements.nextRent.value};if(old)Object.assign(next.shelves.find(x=>x.id===id),fields);else next.shelves.push({id:newId,...fields,stock:{},prices:{},costs:{},targets:{},sales:[],payments:[],movements:[]});},old?'Полка обновлена':'Полка создана');shelfDetail(newId);});const grid=form.querySelector('.form-grid');const dates=document.createElement('div');dates.className='form-grid';for(const node of [...grid.children].slice(2))dates.append(node);grid.after(dates);progressiveForm(form,['Полка','Аренда','Даты'],[[0,1],[2],[3,4]]);}
function shelfDetail(id){const s=state.shelves.find(x=>x.id===id),r=shelfReport(s,reportMonth);setSheet(esc(s.name),`<p class="sheet-description">${esc(s.address||'Без адреса')}<br>${money(s.rent)} / месяц${s.commission?` · комиссия ${s.commission}%`:''}</p><div class="inline-actions"><button class="button compact" data-action="shelf-transfer" data-id="${esc(id)}">${icon('plus',14)} Завезти мерч</button><button class="button secondary compact" data-action="shelf-sale" data-id="${esc(id)}" ${Object.values(s.stock).some(q=>q>0)?'':'disabled'}>Внести продажи</button><button class="text-btn" data-action="edit-shelf" data-id="${esc(id)}">Изменить полку</button><button class="text-btn" data-action="delete-shelf" data-id="${esc(id)}">${icon('trash',17)} Удалить полку</button></div><div class="report-toolbar"><span>Отчёт за месяц</span><input type="month" id="report-month" data-id="${esc(id)}" aria-label="Месяц отчёта полки" value="${reportMonth}"></div><div class="detail-stats">${stat('Выручка',money(r.revenue))}${stat('Прибыль',money(r.profit),r.profit>=0?'positive':'negative')}${stat('Оплаченная аренда',money(r.rent))}${stat('Комиссия',money(r.commission))}</div>${!r.rent&&s.rent>0?'<div class="notice">Оплата аренды за месяц не записана и в расходы не включена.</div>':''}<div class="detail-title">Мерч на полке <button class="text-btn" data-action="shelf-transfer" data-id="${esc(id)}" data-return="1">Забрать домой</button></div>${Object.keys(s.stock).map(itemId=>{const item=itemsById.get(itemId),needed=Math.max(0,(s.targets[itemId]||0)-s.stock[itemId]);return `<div class="detail-row"><div class="detail-row-main">${thumb(item)}<span><strong>${esc(item.name)}</strong><small>${money(s.prices[itemId])} / шт. ${needed?`· довезти ${needed} шт.`:''}</small></span></div><button class="text-btn" data-action="shelf-item" data-id="${esc(id)}" data-item="${esc(itemId)}">${s.stock[itemId]} шт. ${icon('edit',12)}</button></div>`;}).join('')||'<p class="small muted">Добавь мерч из инвентаря.</p>'}<div class="detail-title">Проверки и аренда</div><div class="detail-row"><span>Проверить остатки<small class="muted" style="display:block;margin-top:4px">${s.nextCheck?dateText(s.nextCheck):'Дата не задана'} · раз в ${s.interval} дн.</small></span><button class="text-btn" data-action="checked-shelf" data-id="${esc(id)}">Проверено ${icon('check',13)}</button></div><div class="detail-row"><span>Следующая аренда<small class="muted" style="display:block;margin-top:4px">${s.nextRent?dateText(s.nextRent):'Дата не задана'}</small></span><button class="text-btn" data-action="pay-rent" data-id="${esc(id)}">Записать оплату</button></div><div class="detail-title">Продажи за ${esc(reportMonth)} ${s.sales.length?`<button class="text-btn" data-action="undo-shelf-sale" data-id="${esc(id)}">Отменить последнюю</button>`:''}</div>${history(s.sales.filter(x=>x.date.startsWith(reportMonth)))||'<p class="small muted">За месяц продаж нет.</p>'}${s.payments.length?`<div class="detail-title">Платежи за аренду</div>${s.payments.filter(p=>p.date.startsWith(reportMonth)).map(p=>`<div class="detail-row"><span>${fmtDate(p.date)}</span><strong>${money(p.amount)}</strong><button class="info-button" data-action="undo-rent" data-id="${esc(id)}" data-payment="${esc(p.id)}" aria-label="Отменить платёж ${money(p.amount)}">${icon('undo',14)}</button></div>`).join('')}`:''}`);detailPages('shelf-'+id,['Мерч','Отчёт','Аренда'],[['Отчёт за месяц',1],['Мерч на полке',0],['Проверки и аренда',2],['Продажи за',1],['Платежи за аренду',2]]);}
function shelfTransferForm(id,returning=false){
 const shelf=state.shelves.find(s=>s.id===id),items=state.inventory.filter(i=>!i.archived&&(returning?(shelf.stock[i.id]||0):freeStock(i.id))>0);
 if(!items.length)return toast(returning?'На полке нет мерча.':'Нет свободного мерча.');
 const max=i=>returning?(shelf.stock[i.id]||0):freeStock(i.id);let quantities={};
 const choose=()=>{openForm(returning?'1 из 2 · Забрать с полки':'1 из 2 · Завезти на полку',`<div class="stock-grid">${items.map(i=>stockCard(i,quantities[i.id]||0,max(i),`name="move-${esc(i.id)}"`)).join('')}</div>`,'Далее',async f=>{quantities=Object.fromEntries(items.map(i=>[i.id,formNum(f,'move-'+i.id)]));if(!Object.values(quantities).some(q=>q>0))throw new Error('Выбери количество мерча.');review();});};
 const review=()=>{const form=openForm('2 из 2 · Проверка',`<p class="sheet-description">${returning?'Забираем с полки':'Отправляем на полку'} «${esc(shelf.name)}»</p>${items.filter(i=>quantities[i.id]>0).map(i=>`<div class="detail-row"><span>${esc(i.name)}</span><strong>${quantities[i.id]} шт.</strong></div>`).join('')}`,returning?'Забрать мерч':'Завезти мерч',async()=>{await commit(next=>{for(const item of items)if(quantities[item.id]>0)transferShelf(next,id,item.id,quantities[item.id],returning);},returning?'Мерч снова свободен':'Мерч на полке');shelfDetail(id);});const back=document.createElement('button');back.type='button';back.className='button secondary';back.textContent='Назад';back.onclick=choose;form.querySelector('.sheet-footer').prepend(back);};choose();
}
function shelfItemForm(id,itemId){const shelf=state.shelves.find(s=>s.id===id),item=itemsById.get(itemId);openForm(esc(item.name),`${field('Цена на полке, ₽/шт.','price',shelf.prices[itemId],'number','required min="0" max="1000000000" step="0.01"')}${field('Целевой запас, шт.','target',shelf.targets[itemId]||0,'number','required min="0" max="10000000" step="1"','Подскажем, сколько довезти.')}`,'Сохранить',async f=>{await commit(next=>{const s=next.shelves.find(x=>x.id===id);s.prices[itemId]=formNum(f,'price');s.targets[itemId]=formNum(f,'target');});shelfDetail(id);});}
function rentForm(id){const s=state.shelves.find(x=>x.id===id);openForm('Записать оплату аренды',`${field('Сумма, ₽','amount',s.rent,'number','required min="0" max="1000000000" step="0.01"')}${field('Дата оплаты','date',today(),'date','required')}<div class="info-foot">Расход — в месяце оплаты. Следующая оплата — через месяц от этой даты.</div>`,'Записать платёж',async f=>{await commit(next=>{const shelf=next.shelves.find(x=>x.id===id),date=f.elements.date.value;shelf.payments.push({id:uid(),date,amount:formNum(f,'amount'),previousNextRent:shelf.nextRent});shelf.nextRent=nextMonth(date);},'Оплаченная аренда');reportMonth=f.elements.date.value.slice(0,7);shelfDetail(id);});}

function backupTime(){
 const stamp=isDemo?demoPreparedAt:preparedAt;
 const date=stamp?new Date(stamp):null;
 const label=date&&Number.isFinite(date.getTime())?`${isDemo?'Демокопия':'Копия'} подготовлена ${date.toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'})}`:'';
 return `<small data-backup-time${label?'':' hidden'}>${esc(label)}</small>`;
}
function markBackup(stamp){
 if(isDemo)demoPreparedAt=stamp;
 else{
  preparedAt=stamp;
  try{if(stamp)localStorage.setItem(backupKey,stamp);else localStorage.removeItem(backupKey);}catch{}
 }
 for(const el of app.querySelectorAll('[data-backup-time]'))el.outerHTML=backupTime();
}
async function exportBackup(){
 if(exporting)return;
 exporting=true;
 try{
 const source=state,createdAt=new Date().toISOString();
 toast('Готовим резервную копию…');const snapshot=clone(state),referenced=new Set([...snapshot.inventory.map(i=>i.photo),...snapshot.events.flatMap(e=>e.plan.lines.map(l=>l.photo)),...snapshot.draft.lines.map(l=>l.photo)].filter(Boolean));const photos=[];for(const [id,blob]of (isDemo?[...demoPhotos].filter(([id])=>referenced.has(id)):await getPhotos([...referenced])))if(referenced.has(id))photos.push({id,data:await blobDataURL(blob)});if(source!==state||sheet.open)return;
 const missing=referenced.size-photos.length;
 const blob=new Blob([JSON.stringify({app:'solyanka',version:1,createdAt,state:snapshot,photos})],{type:'application/json'}),name=`tvoy-merch-${today()}.json`,url=URL.createObjectURL(blob);setSheet(missing?'Часть фото недоступна':'Копия готова',`${missing?`<div class="notice">В копию не попали фото (${missing}). Проверь их перед переносом данных.</div>`:''}<p class="sheet-description">Мерч: ${snapshot.inventory.length} · маркеты: ${snapshot.events.length}<br>Полки: ${snapshot.shelves.length} · фото: ${photos.length}<br>Размер: ${(blob.size/1024).toFixed(0)} КБ.</p><a class="button full" id="backup-link" href="${url}" download="${name}">${icon('download',16)} Скачать копию</a><div id="share-backup"></div><p class="small muted" style="margin-top:15px">Сохрани файл вне кэша Telegram.</p>`);sheet.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
 if(!missing)markBackup(createdAt);
 const file=new File([blob],name,{type:'application/json'});if(navigator.canShare?.({files:[file]})){const button=document.createElement('button');button.className='button secondary full';button.style.marginTop='10px';button.textContent='Поделиться файлом';button.onclick=()=>navigator.share({files:[file],title:'Резервная копия «Твой Мерч»'}).catch(e=>{if(e.name!=='AbortError')toast('Не удалось поделиться. Скачай копию.');});sheet.querySelector('#share-backup').append(button);}
 }finally{exporting=false;}
}
function importBackup(){setSheet('Восстановить данные',`<p class="sheet-description">Выбери копию «Твой Мерч» (.json). Проверим файл перед восстановлением.</p><label class="file-label">${icon('file',23)} Выбрать копию<input id="backup-file" type="file" accept=".json,application/json"></label><div class="form-error" id="import-error" role="alert"></div>`);sheet.querySelector('#backup-file').addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>40*1024*1024)throw new Error('Копия должна быть до 40 МБ.');const data=JSON.parse(await file.text());if(data.app!=='solyanka'||data.version!==1||!Array.isArray(data.photos))throw new Error('Выбери резервную копию «Твой Мерч» версии 1.');validateState(data.state);initializeWorkspace(data.state);for(const photo of data.photos)if(typeof photo.id!=='string'||photo.id.length>100||typeof photo.data!=='string'||photo.data.length>4e6||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo.data))throw new Error('В копии повреждено фото.');openForm('Восстановить эту копию?',`<p class="sheet-description">В файле: мерч ${data.state.inventory.length}, маркеты ${data.state.events.length}, полки ${data.state.shelves.length}, фото ${data.photos.length}.</p><div class="notice">Копия заменит все текущие данные. При необходимости сначала сохрани их.</div><label class="check-field"><input type="checkbox" required> Заменить текущие данные</label>`,'Восстановить данные',async()=>{clearTimeout(saveTimer);const restored=clone(data.state),mapping=new Map();restored.settings.theme=state.settings.theme;restored.settings.backupNoticeSeen=state.settings.backupNoticeSeen===true;restored.settings.onboardingSeen=state.settings.onboardingSeen===true;restored.settings.onboardingVersion=state.settings.onboardingVersion;for(const photo of data.photos){const newid=uid(),parts=photo.data.split(','),binary=atob(parts[1]),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0)),blob=new Blob([bytes],{type:parts[0].split(':')[1].split(';')[0]});await storePhoto(newid,blob);mapping.set(photo.id,newid);}for(const item of restored.inventory)if(item.photo)item.photo=mapping.get(item.photo)||false;for(const line of [...restored.draft.lines,...restored.events.flatMap(e=>e.plan.lines)])if(line.photo)line.photo=mapping.get(line.photo)||false;restored.updatedAt=Date.now();initializeWorkspace(restored,{fresh:true});if(!isDemo)await saveState(restored);clearTimeout(saveTimer);state=restored;storageReadOnly=false;markBackup('');search='';categoryFilter='';eventFilter='all';detailPage={};calcOpen=false;
 for(const scope of ['inventory','calc','places'])resetListPages(scope);closeSheet();navigate('inventory');toast('Данные восстановлены');});}catch(err){const el=sheet.querySelector('#import-error');if(el)el.textContent=err.message;else toast(err.message);}});}

document.addEventListener('click',async e=>{const button=e.target.closest('[data-action]');if(!button||button.disabled||busy||button.closest('.leaving'))return;const {action,id,value}=button.dataset;try{switch(action){
  case 'nav':if(button.dataset.view==='calc')calcOpen=false;navigate(button.dataset.view);break;
  case 'calc-home':calcOpen=false;navigate('calc');break;
  case 'enter-calc':resetListPages('calc');calcOpen=true;preparePricing(state.draft);state.draft.mode=value;state.draft.uiStep=0;persistDraft();navigate('calc');break;
  case 'welcome-done':await finishWelcome();break;
  case 'welcome-demo':await finishWelcome();await switchDemo(true);break;
  case 'welcome-step':welcome(Number(value));break;
  case 'gif-toggle':toggleGifs(button);break;
  case 'yuna-toggle':
   yuna3D=!yuna3D;
   try{localStorage.setItem(yunaKey,yuna3D?'on':'off');}catch{}
   button.setAttribute('aria-checked',String(yuna3D));
   app.querySelector('.yuna-preview > :first-child').outerHTML=yunaPortrait();
   break;
  case 'catalog-layout':toggleLayout(button);break;
  case 'pet-open':setSheet('Карманный помощник',pocketPanel());break;
  case 'pet-color':case 'pet-tap':petAction(button);haptic();break;
  case 'open-profile':profilePage();break;
  case 'show-welcome':welcome();break;
  case 'show-yuna':showYuna();break;
  case 'chiikawa-photo':showChiikawa(value);break;

  case 'calc-step':if(Number(value)>0&&!state.draft.lines.length)break;state.draft.uiStep=Number(value);persistDraft();navigate('calc');break;
  case 'toggle-settings':if(view==='settings')navigate(settingsReturn.view,settingsReturn.scroll);else navigate('settings');break;
  case 'appearance-toggle':appearance=saveAppearance(appearance==='classic'?'retro':'classic');render();break;
  case 'theme-toggle':state.settings.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';persistDraft();render();break;
  case 'theme':state.settings.theme=value;persistDraft();render();break;
  case 'close-sheet':closeSheet();break;
  case 'demo':await switchDemo(true);break;
  case 'exit-demo':await switchDemo(false);break;
  case 'goal-info':goalInfo(value);break;
  case 'metrics-info':metricsInfo();break;
  case 'goal':state.draft.goal=value;persistDraft();render();haptic();break;
  case 'new-item':itemForm();break;
  case 'new-item-calc':itemForm(null,true);break;
  case 'edit-item':itemForm(id);break;
  case 'item-menu':itemMenu(id);break;
  case 'restock':restockForm(id);break;
  case 'writeoff':writeoffForm(id);break;
  case 'delete-item':{const item=itemsById.get(id);if(freeStock(id)!==item.qty){info('Товар занят','Сначала освободи мерч с активных маркетов и полок.','После этого товар можно удалить.');break;}openForm('Удалить товар?',`${art('leya-bin','dialog-art')}<p class="sheet-description">${esc(item.name)} исчезнет из инвентаря и черновика. Его остаток (${item.qty} шт.) будет списан. История продаж сохранится.</p>`,'Удалить товар',async()=>{await commit(next=>deleteItem(next,id),'Товар удалён');closeSheet();});break;}
  case 'delete-event':openForm('Удалить маркет?',art('leya-bin','dialog-art')+'<p class="sheet-description">План и отчёт удалятся. Непроданный мерч станет доступен, проданный останется списанным.</p>','Удалить маркет',async()=>{await commit(next=>deleteEvent(next,id),'Маркет удалён');closeSheet();});break;
  case 'pick-item':pickItem();break;
  case 'add-to-plan':await commit(next=>addLine(next,id),'Товар добавлен в расчёт');if(sheet.open)closeSheet();break;
  case 'pick-line':{const item=itemsById.get(id),free=freeStock(id,state.editingId),old=state.draft.lines.find(l=>l.itemId===id);openForm(esc(item.name),`${field('Беру на маркет, шт.','qty',Math.min(free-(old?.qty||0),10),'number',`required min="1" max="${free-(old?.qty||0)}" step="1"`)}<div class="info-foot">Свободно ${free} шт.${old?` В расчёт уже добавлено ${old.qty} шт.`:''}</div>`,'В расчёт',async f=>{await commit(next=>addLine(next,id,formNum(f,'qty')));closeSheet();});break;}
  case 'remove-line':{const affected=state.draft.promos.filter(p=>p.parts.some(x=>x.itemId===id)).length;await commit(next=>{next.draft.lines=next.draft.lines.filter(l=>l.itemId!==id);next.draft.promos=next.draft.promos.filter(p=>!p.parts.some(x=>x.itemId===id));});if(affected)toast('Связанные наборы удалены из расчёта');break;}
  case 'add-expense':expenseForm();break;
  case 'remove-expense':await commit(next=>{next.draft.expenses=next.draft.expenses.filter(x=>x.id!==id);});break;
  case 'promo':promoForm(id);break;
  case 'delete-promo':await commit(next=>{next.draft.promos=next.draft.promos.filter(x=>x.id!==id);});closeSheet();break;
  case 'save-event':eventForm();break;
  case 'reset-draft':openForm('Очистить расчёт?','<p class="sheet-description">Черновик очистится. Инвентарь и маркеты сохранятся.</p>','Новый расчёт',async()=>{await commit(next=>{next.draft=blankPlan();next.editingId=null;});closeSheet();});break;
  case 'places-tab':if(placesTab!==value){resetListPages('places');placesTab=value;render();}break;
  case 'event-filter':if(eventFilter!==value){resetListPages('places');eventFilter=value;render();}break;
  case 'new-market':calcOpen=false;if(state.editingId){openForm('Новый расчёт','<p class="sheet-description">Текущий черновик заменится новым. Сохранённый маркет останется.</p>','Новый расчёт',async()=>{await commit(next=>{next.draft=blankPlan();next.editingId=null;});closeSheet();navigate('calc');});}else{navigate('calc');}break;
  case 'event-detail':eventDetail(id);break;
  case 'event-sale':saleForm(id);break;
  case 'finish-event':finishEventPrompt(id);break;

  case 'quick-category':{
   if(value===categoryFilter)break;
   resetListPages('inventory');categoryFilter=value;
   const group=button.parentElement;
   for(const tab of group.children)tab.setAttribute('aria-pressed',String(tab===button));
   revealTab(button);
   swapList(app.querySelector('[data-paged="inventory:items"]'));
   break;
  }
  case 'inventory-options':inventoryOptions();break;
  case 'event-meta':eventMeta(id);break;
  case 'edit-event':calcOpen=true;await commit(next=>{const event=next.events.find(e=>e.id===id);if(event.sales.length||event.status==='completed')throw new Error('После продаж план менять нельзя.');next.draft=clone(event.plan);preparePricing(next.draft);next.editingId=id;});closeSheet();navigate('calc');break;
  case 'copy-event':calcOpen=true;openForm('Повторить маркет?','<p class="sheet-description">План заменит текущий черновик. Количество ограничится свободным мерчем.</p>','Создать черновик',async()=>{await commit(next=>{next.draft=clone(next.events.find(e=>e.id===id).plan);preparePricing(next.draft);next.editingId=null;next.draft.lines=next.draft.lines.map(l=>{const item=next.inventory.find(i=>i.id===l.itemId);return {...l,name:item.name,category:item.category,photo:item.photo,color:item.color,cost:item.cost,qty:Math.min(l.qty,available(next,l.itemId))};}).filter(l=>l.qty>0&&!next.inventory.find(i=>i.id===l.itemId)?.archived);next.draft.promos=next.draft.promos.filter(p=>p.parts.every(x=>next.draft.lines.some(l=>l.itemId===x.itemId)));});closeSheet();navigate('calc');});break;
  case 'toggle-check':await commit(next=>{const c=next.events.find(x=>x.id===id).checklist.find(x=>x.id===button.dataset.check);c.done=!c.done;});eventDetail(id);break;
  case 'add-check':openForm('Добавить пункт',field('Что подготовить?','text','','text','required maxlength="300"'),'Добавить',async f=>{await commit(next=>next.events.find(x=>x.id===id).checklist.push({id:uid(),text:f.elements.text.value.trim(),done:false}));eventDetail(id);});break;
  case 'undo-event-sale':openForm('Отменить последнюю продажу?','<p class="sheet-description">Последняя запись удалится. Мерч вернётся в остаток маркета.</p>','Отменить запись',async()=>{await commit(next=>{const event=next.events.find(x=>x.id===id);if(event.status==='completed')throw new Error('Сначала открой маркет снова.');const last=event.sales.pop();for(const [itemId,q]of Object.entries(last.counts)){const item=next.inventory.find(i=>i.id===itemId);item.qty+=q;delete item.archived;}event.status=event.sales.length?'live':'planned';},'Продажа отменена');eventDetail(id);});break;
  case 'reopen-event':await commit(next=>{const event=next.events.find(x=>x.id===id);event.status=event.sales.length?'live':'planned';delete event.completedAt;},'Маркет снова открыт');eventDetail(id);break;
  case 'delete-shelf':{const sh=state.shelves.find(x=>x.id===id),count=Object.values(sh.stock).reduce((n,q)=>n+q,0);openForm('Удалить полку?',`${art('leya-bin','dialog-art')}<p class="sheet-description">${esc(sh.name)} и её отчёты удалятся. ${count} непроданных шт. снова будут доступны. Проданные товары останутся списанными.</p>`,'Удалить полку',async()=>{await commit(next=>deleteShelf(next,id),'Полка удалена');closeSheet();});break;}
  case 'new-shelf':shelfForm();break;
  case 'edit-shelf':shelfForm(id);break;
  case 'shelf-detail':shelfDetail(id);break;
  case 'shelf-sale':saleForm(id,true);break;
  case 'shelf-transfer':shelfTransferForm(id,button.dataset.return==='1');break;
  case 'shelf-item':shelfItemForm(id,button.dataset.item);break;
  case 'checked-shelf':await commit(next=>{const s=next.shelves.find(x=>x.id===id);s.nextCheck=dayPlus(today(),s.interval);},'Дата проверки обновлена');shelfDetail(id);break;
  case 'pay-rent':rentForm(id);break;
  case 'undo-rent':openForm('Отменить платёж?','<p class="sheet-description">Платёж удалится из отчёта.</p>','Отменить платёж',async()=>{await commit(next=>{const s=next.shelves.find(x=>x.id===id),index=s.payments.findIndex(p=>p.id===button.dataset.payment),p=s.payments[index];if(index===s.payments.length-1)s.nextRent=p.previousNextRent||today();s.payments.splice(index,1);});shelfDetail(id);});break;
  case 'undo-shelf-sale':openForm('Отменить последнюю продажу?','<p class="sheet-description">Последняя запись удалится. Мерч вернётся на полку и в инвентарь.</p>','Отменить запись',async()=>{await commit(next=>{const s=next.shelves.find(x=>x.id===id),last=s.sales.pop();for(const [itemId,qty]of Object.entries(last.counts)){s.stock[itemId]=(s.stock[itemId]||0)+qty;{const item=next.inventory.find(i=>i.id===itemId);item.qty+=qty;delete item.archived;}}},'Продажа отменена');shelfDetail(id);});break;
  case 'ack-backup-notice':await commit(next=>{next.settings.backupNoticeSeen=true;});closeSheet();break;
  case 'open-backups':await commit(next=>{next.settings.backupNoticeSeen=true;});closeSheet();navigate('settings');break;
  case 'backup-notice-info':backupNotice();break;
  case 'export':await exportBackup();break;
  case 'import':importBackup();break;
}}catch(err){toast(err.message);}});
function liveNumber(el,commit=false){
 const {change,id}=el.dataset;
 if(!change||change==='stock-qty'||(!commit&&el.value==='')||!el.validity.valid)return false;
 const value=Number(el.value);
 if(!Number.isFinite(value))return false;
 const plan=state.draft;
 switch(change){
  case 'profit':case 'table':case 'round':plan[change]=value;break;
  case 'expense':plan.expenses.find(x=>x.id===id).amount=value;break;
  case 'line-price':case 'line-cost':{
   const line=plan.lines.find(x=>x.itemId===id);
   if(!line)return false;
   line[change==='line-price'?'price':'cost']=value;
   break;
  }
  default:return false;
 }
 return true;
}
document.addEventListener('input',e=>{
 if(busy||storageReadOnly)return;
 const el=e.target;
 if(el.id==='inventory-search'){
  resetListPages('inventory');search=el.value;
  swapList(el.closest('main').querySelector('[data-paged]'));
  return;
 }
 if(el.dataset.live==='percent'){
  state.draft.sellPercent=Number(el.value);
  el.style.setProperty('--range-pct',el.value+'%');
 }else if(el.dataset.live==='price'){
  const line=state.draft.lines.find(l=>l.itemId===el.dataset.id);
  if(!line)return;
  line.price=Number(el.value);
  el.style.setProperty('--range-pct',line.price/Number(el.max)*100+'%');
  el.closest('.manual-price-card').querySelector('[data-change=line-price]').value=el.value;
 }else if(!liveNumber(el))return;
 persistDraft();scheduleNumbers();
});
document.addEventListener('change',e=>{
 if(busy)return;
 const el=e.target;
 if(el.id==='report-month'){reportMonth=el.value||today().slice(0,7);shelfDetail(el.dataset.id);return;}
 if(storageReadOnly||!el.dataset.change)return;
 if(!el.checkValidity()||!Number.isFinite(Number(el.value))){el.reportValidity();return;}
 if(el.dataset.change!=='stock-qty'){
  if(liveNumber(el,true)){persistDraft();scheduleNumbers();}
  return;
 }
 const previousLines=state.draft.lines.length,previousPromos=state.draft.promos.length;
 const value=Number(el.value);
 try{setPlanQuantity(state,el.dataset.id,value);}
 catch(error){
  el.value=state.draft.lines.find(line=>line.itemId===el.dataset.id)?.qty??0;
  syncChoice(el.closest('.stock-choice'));
  toast(error.message);
  return;
 }
 persistDraft();
 if(!value&&Number(el.max)===0)swapList(el.closest('[data-paged]'));
 updateStockSelection(previousLines!==state.draft.lines.length,previousPromos!==state.draft.promos.length);
});

function flushState(){clearTimeout(saveTimer);if(state&&!isDemo&&!storageReadOnly){try{localStorage.setItem('solyanka-state-v1',JSON.stringify(state));}catch{}saveState(state).catch(()=>{});}}
window.addEventListener('pagehide',flushState);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushState();});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(state)applyTheme();});
function initTelegram(){
 const tg=globalThis.Telegram?.WebApp;if(!tg?.initData)return;
 try{
  tg.ready();tg.expand();
  tg.onEvent('viewportChanged',()=>refreshViewport(true));
  tg.onEvent('themeChanged',()=>{if(state)applyTheme();});
  const updateSafe=()=>{
   const system=tg.safeAreaInset||{},content=tg.contentSafeAreaInset||{};
   for(const edge of ['top','bottom','left','right']){
    const device=Math.max(0,Number(system[edge])||0),overlay=Math.max(0,Number(content[edge])||0);
    if(edge==='top')document.documentElement.style.setProperty('--content-top',(device+overlay)+'px');
    document.documentElement.style.setProperty(`--safe-${edge}`,`calc(max(env(safe-area-inset-${edge}, 0px), ${device}px) + ${overlay}px)`);
   }
   refreshViewport(true);
  };
  updateSafe();
  if(tg.isVersionAtLeast?.('8.0')){
   tg.onEvent('safeAreaChanged',updateSafe);
   tg.onEvent('contentSafeAreaChanged',updateSafe);
   tg.onEvent('fullscreenChanged',updateSafe);
   // Older/unsupported clients keep the expanded view; a failed request must not interrupt startup.
   if(!tg.isFullscreen&&typeof tg.requestFullscreen==='function'){
    try{tg.requestFullscreen();}catch{}
   }
  }
  if(state)applyTheme();
 }catch{}
}
try{const loaded=isDemo?demoState():await boundedStorage(loadState());state=loaded||emptyState();validateState(state);state.settings.theme='light';initializeWorkspace(state);render();initTelegram();if(!globalThis.Telegram?.WebApp)window.addEventListener('load',initTelegram,{once:true});if('serviceWorker'in navigator&&!location.pathname.includes('/tests/'))navigator.serviceWorker.register('./sw.js').catch(()=>{});if(!isDemo){if(state.settings.onboardingVersion!==4)welcome();else if(state.settings.backupNoticeSeen!==true)backupNotice();}}catch(err){storageReadOnly=true;state=emptyState();render();info('Ошибка загрузки','Данные не изменены. Перезагрузи приложение или восстанови копию в настройках.','Причина: '+esc(err.message));}

// Progressive forms retain the original controls and values while hiding later
// fields. Native validation runs only for the current step, then for all fields.
function progressiveForm(form,titles,groups){
 const nodes=[...form.children].filter(n=>!n.matches('.form-error,.sheet-footer'));
 const pages=groups.map(indices=>{const section=document.createElement('section');section.className='form-page';for(const i of indices)if(nodes[i])section.append(nodes[i]);form.insertBefore(section,form.querySelector('.form-error'));return section;});
 const heading=document.createElement('p');heading.className='form-step-label';form.prepend(heading);
 const footer=form.querySelector('.sheet-footer'),submit=footer.querySelector('[type=submit]'),label=submit.textContent;
 const back=document.createElement('button');back.type='button';back.className='button secondary';back.textContent='Назад';footer.prepend(back);
 const originallyDisabled=new Set([...form.elements].filter(e=>e.disabled));let step=0;
 const draw=()=>{if(heading.dataset.ready)beforeSheetChange(sheet);pages.forEach((page,i)=>{page.hidden=i!==step;for(const field of page.querySelectorAll('input,select,textarea'))field.disabled=i!==step||originallyDisabled.has(field);});heading.textContent=`${step+1} из ${pages.length} · ${titles[step]}`;back.hidden=step===0;submit.textContent=step===pages.length-1?label:'Далее';form.querySelector('.form-error').textContent='';sheet.scrollTop=0;
   if(heading.dataset.ready){
    heading.tabIndex=-1;heading.focus({preventScroll:true});animatePage(pages[step]);
   }
   heading.dataset.ready='1';
 };
 back.onclick=()=>{step--;draw();};
 form.addEventListener('submit',e=>{if(step<pages.length-1){e.preventDefault();e.stopImmediatePropagation();step++;draw();}else{for(const page of pages)for(const field of page.querySelectorAll('input,select,textarea'))field.disabled=originallyDisabled.has(field);}},true);
 draw();
}

// Zero is a placeholder until the user edits; blur restores it if left empty.
document.addEventListener('focusin',e=>{const el=e.target;if(el.matches('input[type=number]:not([readonly],[name=quantity])')&&Number(el.value)===0&&el.value!==''){el.dataset.emptyZero='1';el.value='';el.placeholder||='0';}});
document.addEventListener('focusout',e=>{const el=e.target;if(el.matches('input[type=number]')&&el.dataset.emptyZero){if(el.value===''&&!el.validity.badInput){el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));}delete el.dataset.emptyZero;}},true);
function detailPages(key,titles,markers){
 const body=sheet.querySelector('.sheet-body'),nodes=[...body.children];
 const nav=document.createElement('div');nav.className='segmented detail-tabs';nav.setAttribute('aria-label','Разделы площадки');
 const pages=titles.map(()=>{const section=document.createElement('section');section.className='detail-page';return section;});
 let page=0;
 for(const node of nodes){if(node.matches('.detail-title,.report-toolbar')){const match=markers.find(([text])=>node.textContent.startsWith(text));if(match)page=match[1];}pages[page].append(node);}
 const select=index=>{if(nav.isConnected)beforeSheetChange(sheet);detailPage[key]=index;pages.forEach((el,i)=>{el.hidden=i!==index;});[...nav.children].forEach((button,i)=>{button.classList.toggle('active',i===index);button.setAttribute('aria-pressed',String(i===index));});sheet.scrollTop=0;};
 titles.forEach((title,i)=>{const button=document.createElement('button');button.type='button';button.textContent=title;button.onclick=()=>{select(i);hydratePhotos(sheet);animatePage(pages[i]);};nav.append(button);});
 body.append(nav,...pages);select(detailPage[key]||0);
}

function prepareInputs(root){prepareQuantityInputs(root);for(const el of root.querySelectorAll('input[type=number]')){el.inputMode=el.step==='1'?'numeric':'decimal';el.enterKeyHint='done';}}

function welcome(step=0){
 step=Math.max(0,Math.min(2,Number(step)||0));
 const titles=['Привет, я Кей!','Всё на твоём устройстве','Давай попробуем?'];
 const content=[`<div class="intro-feature">${icon('box',22)}<div><strong>Мерч</strong><p>Запасы, фото и себестоимость.</p></div></div><div class="intro-feature">${icon('calc',22)}<div><strong>Расчёт</strong><p>Цены, акции и окупаемость.</p></div></div><div class="intro-feature">${icon('calendar',22)}<div><strong>Площадки</strong><p>Маркеты, полки и продажи.</p></div></div>`,
 `<p class="intro-copy">Запасы и расчёты — только на устройстве. На наш сервер не отправляются.</p><div class="intro-tip">${icon('download',22)}<span>Сохраняй резервную копию в настройках.</span></div><p class="intro-copy intro-future">Друзья и совместный учёт — в планах.</p>`,
 `<p class="intro-copy">В демо есть готовый мерч и расчёт. Попробуй выбрать товары и изменить цены.</p><div class="intro-tip">${icon('lock',22)}<span>Твои запасы останутся отдельно. Изменения в демо не сохраняются.</span></div>`][step];
 const controls=step===2?`<div class="intro-demo-actions"><button class="button" data-action="welcome-demo">${isDemo?'Продолжить демо':'Зайти в демо'}</button><button class="button secondary" data-action="welcome-done">Разберусь сам</button></div>`:`<button class="button secondary intro-arrow" data-action="welcome-step" data-value="0" aria-label="Предыдущий слайд" ${step===0?'disabled':''}>${icon('back',22)}</button><button class="button ${step===0?'intro-arrow':''}" data-action="welcome-step" data-value="${step+1}" aria-label="${step===0?'Следующий слайд':'Хорошо, далее'}">${step===0?icon('arrow',22):'Хорошо'}</button>`;
 setSheet('«Твой Мерч»',`<div class="intro-scene">${art(['kei-neutral','kei-explain','kei-folded'][step],'intro-character')}<section class="intro-panel" aria-labelledby="intro-title"><span class="dialogue-name">Кей</span><h3 id="intro-title" tabindex="-1">${titles[step]}</h3>${content}</section></div><div class="intro-navigation"><span class="intro-progress" aria-label="Страница ${step+1} из 3">${[0,1,2].map(i=>`<i class="${i===step?'current':''}"></i>`).join('')}</span><div class="intro-buttons">${controls}</div></div>`);
 sheet.classList.add('welcome-sheet');
 sheet.querySelector('#intro-title').focus({preventScroll:true});
}
async function finishWelcome(){
 await commit(next=>{next.settings.onboardingSeen=true;next.settings.onboardingVersion=4;next.settings.backupNoticeSeen=true;});
 closeSheet();navigate('inventory');
}
function boundedStorage(operation){
 let timer;
 return Promise.race([operation,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Хранилище не ответило. Попробуй ещё раз — твои данные не изменены.')),6000);})]).finally(()=>clearTimeout(timer));
}
async function switchDemo(enabled){
 if(busy||enabled===isDemo)return;
 if(storageReadOnly)throw new Error('Сначала восстанови доступ к данным в настройках.');
 busy=true;
 try{
  clearTimeout(saveTimer);
  let next;
  if(enabled){
   await boundedStorage(saveState(state));
   personalSnapshot=clone(state);
   next=demoState();
  }else{
   next=personalSnapshot?clone(personalSnapshot):(await boundedStorage(loadState()))||emptyState();
  }
  validateState(next);initializeWorkspace(next);next.settings.theme=state.settings.theme;
  // Commit the mode only after loading succeeds; never persist demo data.
  closeSheet();
  photoCache.clear();demoPhotos.clear();demoPreparedAt='';resetListPages('inventory');resetListPages('calc');resetListPages('places');
  state=next;isDemo=enabled;personalSnapshot=enabled?personalSnapshot:null;
  search='';categoryFilter='';inventorySort='name';detailPage={};calcOpen=false;placesTab='markets';eventFilter='all';
  settingsReturn={view:'inventory',scroll:0};
  // Preserve Telegram launch parameters and hash, changing only the demo flag.
  try{const url=new URL(location.href);if(enabled)url.searchParams.set('demo','1');else url.searchParams.delete('demo');window.history.replaceState(null,'',url.href);}catch{}
  navigate('inventory');toast(enabled?'Демо открыто. Можно пробовать всё.':'Ты вышел из демо');
 }finally{busy=false;}
}

function futureFeature(label,description){return `<div class="planned-feature"><button type="button" class="planned-button" disabled>${icon('plus',19)} ${esc(label)}</button><span class="planned-label">В разработке</span>${description?`<p>${esc(description)}</p>`:''}</div>`;}
function profilePage(){
 const profile=isDemo?null:telegramProfile(globalThis.Telegram?.WebApp);
 const name=profile?.name||(isDemo?'Демо-профиль':'Мой профиль');
 setSheet('Профиль',`<div class="profile-card">${appearance==='retro'?pixelMerch('Брелок'):''}<span class="profile-avatar profile-avatar-large"><span>${esc(profile?.initial||'Я')}</span>${profile?.photo?`<img src="${esc(profile.photo)}" alt="" referrerpolicy="no-referrer" data-avatar>`:''}</span><h3>${esc(name)}</h3><p>${profile?'Имя и фото из Telegram':isDemo?'Здесь будет твой профиль':'Открой миниаппу в Telegram, чтобы увидеть имя и фото.'}</p></div><div class="profile-friends"><h3>Друзья</h3><p>Приглашения по ссылке и совместный учёт появятся позже.</p>${futureFeature('Мои друзья','')}${futureFeature('Добавить друга','')}</div><p class="profile-local">${icon('lock',16)} Сейчас запасы хранятся только на этом устройстве.</p>`);
}

function finishEventPrompt(id){
 const event=state.events.find(e=>e.id===id);if(!event||event.status==='completed')return;
 const recorded=soldCounts(event),leftovers=Object.fromEntries(event.plan.lines.map(l=>[l.itemId,l.qty-(recorded[l.itemId]||0)]));
 const choose=()=>{
  const form=openForm('1 из 2 · Что осталось?',`<p class="sheet-description">Укажи непроданный мерч. Уже внесённые продажи учтены.</p><div class="stock-grid">${event.plan.lines.map(l=>stockCard({...l,id:l.itemId},leftovers[l.itemId],l.qty-(recorded[l.itemId]||0),`name="left-${esc(l.itemId)}" required`,'по учёту')).join('')}</div>`,'Далее',async f=>{
   for(const l of event.plan.lines)leftovers[l.itemId]=formNum(f,'left-'+l.itemId);
   review();
  });
 };
 const review=()=>{
  const counts=remainingSales(event,leftovers),units=Object.values(counts).reduce((n,q)=>n+q,0),recordedRevenue=event.sales.reduce((n,s)=>n+s.revenue,0),estimate=event.plan.lines.reduce((n,l)=>n+counts[l.itemId]*l.price,0);
  const form=openForm('2 из 2 · Завершение',`<p class="sheet-description">Ещё не записано: ${units} проданных шт.</p>${event.plan.lines.filter(l=>counts[l.itemId]>0).map(l=>`<div class="detail-row"><span>${esc(l.name)}</span><strong>${counts[l.itemId]} шт.</strong></div>`).join('')}${units?field('Выручка за эти продажи, ₽','revenue',estimate,'number','required min="0" max="1000000000" step="0.01"','Учти скидки и наборы.'):'<p>Все продажи уже внесены.</p>'}<p class="sheet-description">Ранее записано ${money(recordedRevenue)}. Остатки вернутся в свободный запас.</p>`,'Завершить маркет',async f=>{
   await commit(next=>finishEventByRemaining(next,id,leftovers,units?formNum(f,'revenue'):null),'Маркет завершён');eventDetail(id);
  });
  const back=document.createElement('button');back.type='button';back.className='button secondary';back.textContent='Назад';back.onclick=choose;form.querySelector('.sheet-footer').prepend(back);
 };choose();
}
function syncChoice(tile){
 const input=tile.querySelector('input[type=number]'),qty=Number(input.value)||0,max=Number(input.max);tile.classList.toggle('selected',qty>0);
 tile.querySelector('[data-counter="-1"]').disabled=qty<=0;tile.querySelector('[data-counter="1"]').disabled=qty>=max;
 const picture=tile.querySelector('[data-counter-toggle]');picture.disabled=max<1&&!qty;picture.setAttribute('aria-pressed',String(qty>0));picture.setAttribute('aria-label',`${qty?'Убрать':'Выбрать'} ${tile.querySelector('h3').textContent}`);
}
function updateStockSelection(linesChanged,promosChanged){
 const plan=state.draft;
 for(const button of document.querySelectorAll('[data-calc-next],.wizard-nav [data-action="calc-step"],[data-action="save-event"],.bundle-create')){
  button.disabled=!plan.lines.length&&button.dataset.value!=='0';
 }
 const prices=document.querySelector('#pro-prices [data-paged]');
 if(!prices)return;
 // Changing just a number must leave photos, manual inputs and focus intact.
 if(!linesChanged){scheduleNumbers();return;}
 const p=projection(plan);
 if(promosChanged)document.querySelector('#calc-promos').outerHTML=promoSection(p);
 prices.innerHTML=pricesPage(p);prepareInputs(prices);
 hydratePhotos(promosChanged?app:prices);
 updateNumbers(p);
}
document.addEventListener('click',e=>{
 const counter=e.target.closest('[data-counter],[data-counter-toggle]');if(!counter||counter.disabled||busy||storageReadOnly)return;
 const tile=counter.closest('.stock-choice'),input=tile.querySelector('input[type=number]'),current=Number(input.value)||0;
 input.value=String(counter.hasAttribute('data-counter-toggle')?(current?0:1):Math.min(Number(input.max),Math.max(0,current+Number(counter.dataset.counter))));
 input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
});
document.addEventListener('input',e=>{const tile=e.target.closest('.stock-choice');if(tile)syncChoice(tile);});

function preparePricing(plan){plan.pricingModel='category-v1';if(plan.goal==='market')plan.goal='all';}


function profileHeader(){
 const profile=isDemo?null:telegramProfile(globalThis.Telegram?.WebApp);
 return `<button class="profile-header" data-action="open-profile" aria-label="Открыть профиль"><span class="profile-avatar"><span>${esc(profile?.initial||'Я')}</span>${profile?.photo?`<img src="${esc(profile.photo)}" alt="" referrerpolicy="no-referrer" data-avatar>`:''}</span><span class="profile-name">${esc(profile?.name||(isDemo?'Демо':'Мой профиль'))}</span></button>`;
}
document.addEventListener('error',e=>{if(e.target.matches?.('[data-avatar]'))e.target.remove();},true);
function inventoryOptions(){
 openForm('Фильтр и сортировка',`${selectField('Вид мерча','category',[['','Все виды'],...categories],categoryFilter)}${selectField('Порядок','sort',[['name','По названию'],['price-asc','Цена продажи: дешевле сначала'],['price-desc','Цена продажи: дороже сначала'],['qty-desc','Количество: больше сначала'],['qty-asc','Количество: меньше сначала'],['category','По типу']],inventorySort)}`,'Применить',async f=>{resetListPages('inventory');categoryFilter=f.elements.category.value;inventorySort=f.elements.sort.value;closeSheet();render();});
}
