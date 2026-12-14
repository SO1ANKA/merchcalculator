// Small original 20px illustrations. One path per colour keeps the DOM light.
const palette = {
  x:'#604365', w:'#fffdf6', p:'#ffabc7', r:'#e96293', b:'#8ed5ff', d:'#589bcc',
  y:'#ffd36d', o:'#f5a569', g:'#7ccda8', m:'#beefd4', l:'#c7b9f4', a:'#9479bf'
};
function sprite(rows, cls, symbolId) {
  const paths = {};
  rows.forEach((row,y)=>{
    for(let i=0;i<row.length;){
      const color=row[i],start=i++;
      while(row[i]===color)i++;
      if(palette[color]) (paths[color]??=[]).push(`M${start} ${y}h${i-start}v1H${start}z`);
    }
  });
  const w=Math.max(...rows.map(r=>r.length));
  const pathsMarkup=Object.entries(paths).map(([c,path])=>`<path fill="${palette[c]}" d="${path.join('')}"/>`).join('');
  const box=`0 0 ${w} ${rows.length}`;
  if(symbolId) return `<symbol id="${symbolId}" viewBox="${box}">${pathsMarkup}</symbol>`;
  return `<svg class="${cls}" aria-hidden="true" focusable="false" viewBox="${box}" shape-rendering="crispEdges">${pathsMarkup}</svg>`;
}
const pictures = {
  inventory:[
    '......xxxxxx......','.....xwwwwwpx.....','....xwx....xpx....','....xwx....xpx....',
    '..xxxxxxxxxxxxxx..','.xwwwwwwwwwwwwwwx.','.xwpppppppppppprx.','.xwppxxppppxxpprx.',
    '.xwpppppppppppprx.','.xwpppwwppwwppprx.','.xwppwwwwwwwwpprx.','.xwppwwwwwwwwpprx.',
    '.xwpppwwwwwwppprx.','.xwppppwwwwpppprx.','.xwpppppwwppppprx.','.xprrrrrrrrrrrrrx.',
    '..xxxxxxxxxxxxxx..'],
  calc:[
    '...xxxxxxxxxxxx...','..xwwwwwwwwwwwwx..','..xwbbbbbbbbbbdx..','..xwxxxxxxxxxxdx..',
    '..xwxwmmmmxwmxdx..','..xwxmmmmmxxmxdx..','..xwxxxxxxxxxxdx..','..xwbbbbbbbbbbdx..',
    '..xwwwbwwbwwbbdx..','..xwddbddbddbbdx..','..xwbbbbbbbbbbdx..','..xwwwbwwbyyybdx..',
    '..xwddbddbyoybdx..','..xwbbbbbboyobdx..','..xbbbbbbbbbbbdx..','..xddddddddddddx..',
    '...xxxxxxxxxxxx...'],
  places:[
    '...xxx......xxx...','...xyx......xyx...','.xxxyxxxxxxxxyxxx.','xwmxyxmmmmmxyxmmgx',
    'xwmxxxmmmmmxxxmmgx','xwmmmmmmmmmmmmmmgx','xxxxxxxxxxxxxxxxxx','xwwwwwwwwwwwwwwmlx',
    'xwwggwwggwwrrwwmlx','xwwggwwggwwppwwmlx','xwwwwwwwwwwwwwwmlx','xwwggwwggwwggwwmlx',
    'xwwggwwggwwggwwmlx','xwwwwwwwwwwwwwwmlx','xmmmmmmmmmmmmmmmgx','xggggggggggggggggx',
    '.xxxxxxxxxxxxxxxx.'],
  spark:['.....x.....','....xyx....','....xyx....','...xwyox...','xxxwwyyoxxx','xywyyyyyyox','.xxoyyyoxx.','...xoyox...','....xox....','....xox....','.....x.....']
};
const icons=Object.fromEntries(Object.entries(pictures).map(([key,rows])=>[key,sprite(rows,'pixel-icon')]));
export const pixelIcon=key=>icons[key]||icons.spark;
const heads={
  inventory:['...xx.......xx...','..xwwx.....xwwx..','..xwpwxxxxxwpwx..','..xwpwwwwwwwpwx..'],
  calc:['....xx.....xx....','...xwwx...xwwx...','...xwpx...xwpx...','...xwpxxxxxwpx...'],
  places:['........x..xxx...','....xxx.xgxggx...','....xgggxggxx....','.....xxxxxxx.....'],
  settings:['...xxx.....xxx...','..xlllx...xlllx..','..xlalxxxxxallx..','..xllwwwwwwwllx..']
};
const pets=Object.fromEntries(Object.entries(heads).map(([name,ears])=>[name,sprite([
  ...ears,'..xwwwwwwwwwwwx..','.xwwwwwwwwwwwwwx.','.xwwwxwwwwwxwwwx.','.xwwwxwwwwwxwwwx.',
  '.xwppwwwxwwwppwx.','.xwwwwxxwxxwwwwx.','..xwwwwwwwwwwwx..','...xxxxxxxxxxx...','..xwwwxxxxxxwwwx..','...xxx......xxx...'
],'pocket-pet')]));
export const companion=key=>`<span class="companion" aria-hidden="true">${pets[key]||pets.inventory}${icons.spark}</span>`;

// Share the paths across the catalogue, calculator and sheets. A long stock
// list only needs one small <use> per item; user-uploaded photos take precedence.
const charm=[
 '........xxxx.........',
 '.......xwbbdx........',
 '......xwx..xdx.......',
 '......xbx..xdx.......',
 '.......xdxxdx........',
 '........xxxx.........',
 '.........xbx.........',
 '.........xxx.........',
 '........xwyox........',
 '........xwyox........',
 '.......xwyyyox.......',
 '.......xyyyyox.......',
 '..xxxxxwyyyyyoxxxxx..',
 '.xwwwwyyyyyyyyyyyyox.',
 '.xyyyyyyyyyyyyyyyyox.',
 '..xoyyyyxyyyxyyyyox..',
 '...xoyyyxyyyxyyyox...',
 '....xoyppyyyppyox....',
 '.....xyyyxxxyyox.....',
 '.....xyyyyyyyyox.....',
 '....xwyyyyoyyyyox....',
 '....xyyyoxxxyyyox....',
 '....xyoxx...xxoox....',
 '....xxx.......xxx....'
];
const cat=[
 '....xx........xx....',
 '...xwwx......xwwx...',
 '...xwpwxxxxxxwpwx...',
 '...xwpwwwwwwwwpwx...',
 '...xwwwwwwwwwwwwx...',
 '..xwwwwwwwwwwwwwwx..',
 '..xwwwwxwwwwxwwwwx..',
 '..xwwwwxwwwwxwwwwx..',
 '..xwwppwwxxwwppwwx..',
 '...xwwwwxwwxwwwwx...',
 '....xxwwwwwwwwxx....',
 '.....xprrxxrrpx.....',
 '....xwprryyrrpwx.xx.',
 '....xwwwwwwwwwwxxwx.',
 '....xwxwwwwwwxwxwwx.',
 '....xwwxxwwxxwwxwx..',
 '.....xxxxxxxxxxxx...'
];
const seal=[
 '.....xxxxxxxxxx.....','...xxwwwwwwwwppxx...','..xwwwpppppppppprx..',
 '.xwwwpppppppppppprx.','.xwwppppppppppppprx.','xwwpppppppppppppprrx',
 'xwpppwwwppppwwwppprx','xwppwwwwwppwwwwwpprx','xpppwwwwwwwwwwwwpprx',
 'xpppwwwwwwwwwwwwpprx','xppppwwwwwwwwwwppprx','xpppppwwwwwwwwpppprx',
 'xppppppwwwwwwppppprx','xpppppppwwwwpppppprx','xppppppppwwpppppprrx',
 '.xrppppppppppppprrx.','.xrrppppppppppprrrx.','..xrrrrrrrrrrrrrrx..',
 '...xxrrrrrrrrrrxx...','.....xxxxxxxxxx.....'
];
const scene=[
 'xxxxxxxxxxxxxxxxxxxxxxxx','xwwwwwwwwwwwwwwwwwwwwwwx','xwbbbbbbbbbbbbbbbbyyybwx',
 'xwbbbbwwwwbbbbbbbywyyowx','xwbbbwwwwwwbbbbbbbyyybwx','xwbwwwwwwwwwwbbbbbbbbbwx',
 'xwbbbbbbbbbbbbbbbwwbbbwx','xwbbbbbbbbbbbbbwwwwwbbwx','xwbbbmmmmmbbbbbbbbbbbbwx',
 'xwbmmmmmmmmmbbbbmmmmmbwx','xwmmmmmmmmmmmgmmmmmmmmwx','xwggggmmmmmmmgggmmmmmgwx',
 'xwggggggggggggggggggggwx','xwwwwwwwwwwwwwwwwwwwwwwx','xxxxxxxxxxxxxxxxxxxxxxxx'
];
const pack=[
 '..xxxxxxxxxxxxxxxx..','..xwwwwwwwwwwwwwwx..','..xwllllllllllllwx..','..xwlllyllllppllwx..',
 '..xwllyyyllprrplwx..','..xwloyyolllppllwx..','..xwloyyolllllllwx..',
 '..xwlllllllwwlllwx..','..xwllbbllwwwwllwx..','..xwlbwwblwwwwllwx..',
 '..xwlbddbllwwlllwx..','..xwllbbllllllxxxx..','..xwllllllllllxwx...',
 '..xwwwwwwwwwwwxx....','..xxxxxxxxxxxxx.....'
];
const merch = {
 'Брелок':charm, 'Значок':seal, 'Стикер':cat, 'Стикерпак':pack, 'Открытка':scene,
 'Стенд':[...cat,'..xxxxxxxbbxxxxxxx..','.xwwwwwwwbbwwwwwwwx.','xwbbbbbbbbbbbbbbbbdx','xddddddddddddddddddx','.xxxxxxxxxxxxxxxxxx.'],
 'Принт':[...scene.slice(0,-1),'xwwwwwwwwwwwwwwwwwwwwwwx','xwwpppppppwwwwwppppppwwx','xwwwwwwwwwwwwwwwwwwwwwwx','xxxxxxxxxxxxxxxxxxxxxxxx'],
 'Другое':pictures.inventory
};
let library='';
const stamps=new Map();
for(const [i,[category,rows]] of Object.entries(merch).entries()){
 const id='merch-stamp-'+i;
 const viewBox=`0 0 ${Math.max(...rows.map(r=>r.length))} ${rows.length}`;
 library+=sprite(rows,'stamp',id);
 stamps.set(category,'<svg aria-hidden="true" focusable="false" class="merch-stamp" viewBox="'+viewBox+'" width="45" height="45" shape-rendering="crispEdges"><use href="#'+id+'"/></svg>');
}
export function pixelMerch(category){
 if(library){
  document.body.insertAdjacentHTML('beforeend','<svg style="position:absolute;width:0;height:0;pointer-events:none" aria-hidden="true" focusable="false"><defs>'+library+'</defs></svg>');
  library='';
 }
 return stamps.get(category)||stamps.get('Другое');
}
