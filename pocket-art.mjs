// Original pixel illustrations. Shared inks keep the casing and decorations
// coordinated. The face and the shell are independent of application data.
const ink = {
  x:'#502e5b', d:'#754579', u:'#ac7cad', l:'#e3c9f3',
  w:'#fffdf7', c:'#fff4cb', f:'#ffe89c', y:'#ffce55', o:'#ed8e44', b:'#ad564c',
  p:'#ffabc8', r:'#fa628e', h:'#c33672', q:'#ffdae4',
  a:'#adf4fa', t:'#5ed1e6', v:'#478bc1', n:'#36698d',
  g:'#cef9c7', m:'#72dfb7', s:'#33aa9b', j:'#367a81'
};
const shells = {
  berry:['#9e3171','#d63a77','#f75486','#ff7ba2','#ffaec2','#ffe0df'],
  soda: ['#455da7','#307fc7','#399fdf','#5ecaf0','#95eaf9','#def8ff'],
  grape:['#733e9f','#9055c4','#aa71e8','#c18df4','#ddbeff','#f8e4ff']
};

// Compose once, then emit non-overlapping shapes grouped by ink. Adjacent
// identical scanlines share a path segment, including in the display.
function artwork(width,height,cls,palette,draw){
  const grid=Array.from({length:height},()=>Array(width).fill('.'));
  function rect(x,y,w,h,tone){
    for(let i=y;i<y+h;i++)grid[i].fill(tone,x,x+w);
  }
  function stamp(x,y,rows){
    rows.forEach((row,i)=>{
      for(let j=0;j<row.length;j++){
        const k=row[j];
        if(k!=='.')grid[y+i][x+j]=k;
      }
    });
  }
  draw(rect,stamp);
  const shapes=new Map();
  let active=new Map();
  grid.forEach((row,y)=>{
    const next=new Map();
    for(let x=0;x<width;){
      const start=x,tone=row[x++];
      while(x<width&&row[x]===tone)x++;
      if(tone==='.')continue;
      const key=tone+start+':'+x;
      const slice=active.get(key);
      if(slice){slice.height++;next.set(key,slice);continue;}
      const block={x:start,y,width:x-start,height:1};
      if(!shapes.has(tone))shapes.set(tone,[]);
      shapes.get(tone).push(block);
      next.set(key,block);
    }
    active=next;
  });
  const paths=Array.from(shapes,([tone,blocks])=>{
    const d=blocks.map(b=>`M${b.x} ${b.y}h${b.width}v${b.height}H${b.x}z`).join('');
    return `<path fill="${palette[tone]}" d="${d}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false" shape-rendering="crispEdges">${paths}</svg>`;
}

const glint=['..w..','..w..','wwwww','..w..','..w..'];
const heart=['pp.pp','rrrrr','.rrr.','..h..'];
const drop=['..w..','.wcw.','wcccw','.wcw.','..w..'];
const ring=[
  '.....xxxxxx.....','...xxwwwwllxx...','..xwwlllllllux..',
  '.xwwluxxxxlllux.','.xwlux....xllux.','xwlux......xllux',
  'xwlux......xllux','xllux......xllux','xllux......xludx',
  '.xlux......xudx.','.xllux....xuddx.','..xluuxxxuudxx..',
  '...xxuuuudddx...','.....xxxxxx.....'
];
const pill=[
  '...xxxxxx...','.xxccccccxx.','xwwwwwwfffyx',
  'xwccffyyyyyx','xfyyyyyyyyox','xoyyyyyyooox',
  '.xoooooooox.','..xxxxxxxx..','...111111...'
];
const topBow=[
  '..xxxx........xxxx..','.xwcccx......xcccwx.',
  'xwwffffx....xfffcwwx','xwfffffyxxxxyfffffwx',
  'xcffyyyxwccyxyyyffcx','xcffooyxwffyxyooffcx',
  'xyyyyyoxfyyoxoyyyyyx','xyffyyoxxxxxxoyyffyx',
  '.xyyyxx......xxyyyx.','..xxx..........xxx..'
];

function casing(rect,stamp){
  stamp(28,0,ring);
  // Margins at each change of slope, from the keyring to the curved base.
  const contour=[
    [10,29],[11,25],[12,22],[13,20],[14,18],[15,17],[16,15],[17,14],[18,13],
    [19,12],[20,11],[22,10],[23,9],[25,8],[27,7],[30,6],[33,5],[36,4],[41,3],
    [55,4],[59,5],[62,6],[64,7],[66,8],[67,9],[68,10],[69,11],[70,12],[71,13],
    [72,15],[73,16],[74,18],[75,20],[76,23],[77,26],[78,30],[79,36]
  ];
  for(let i=0;i<contour.length-1;i++){
    const [y,left]=contour[i],height=contour[i+1][0]-y;
    rect(left,y,72-2*left,height,'x');
    if(y>=12&&y<77)rect(left+2,y,68-2*left,height,'1');
    if(y>=12&&y<74)rect(left+2,y,66-2*left,height,'2');
    if(y>=12&&y<71)rect(left+2,y,64-2*left,height,'3');
    if(y>=12&&y<64)rect(left+2,y,61-2*left,height,'4');
    if(y>=12&&y<49)rect(left+2,y,4,height,'5');
    if(y>=12&&y<31)rect(left+2,y,2,height,'6');
  }
  // Rim reflections at the edges of the glazed shell.
  stamp(16,12,[
    '...........666666666666666....','........666666666666666666666.',
    '......6666wwwwwwwwwww666666666','....666wwwwwwww666666655555555',
    '...66wwwwww6666555555555555555','..6wwwww6665555555555555555555',
    '.6wwww665555555555555555555555','6www66555555555555555555555555',
    'ww6555555555555555555555555555','w65555555555555555555555555555'
  ]);
  stamp(5,28,['....ww','....ww','...ww.','...ww.','...w..','..ww..','..ww..','..ww..','..w...','.ww...','.ww...','.ww...','.ww...','.w....']);
  rect(6,43,2,3,'w');
  stamp(61,33,['.5..','.55.','.55.','..5.','..5.','..55','..55','..55','..55','...5','...5']);
  stamp(56,58,['......4.','.....44.','.....44.','....44..','....44..','...44...','..44....','.44.....','44......']);
  stamp(18,70,['.....55555...............55555','........4444444444444444444...','...............55555..........']);
  stamp(9,53,glint);stamp(60,47,drop);
  stamp(46,12,topBow);
  stamp(32,7,['..xxxx..','.xwllux.','.xwllux.','.xwllux.','.xwllux.','.xlludx.','.xxddxx.','..xxxx..']);
  stamp(18,16,['.xx.xx.','xwwxwwx','xwccccx','.xcccx.','..xcx..','...x...']);
  stamp(9,24,glint);stamp(59,25,glint);
  stamp(17,60,pill);stamp(30,63,pill);stamp(43,60,pill);
}

function display(rect,stamp,mood){
  function bevel(x,y,w,h,corner,tone){
    for(let i=0;i<corner;i++){
      const n=corner-i;
      rect(x+n,y+i,w-2*n,1,tone);rect(x+n,y+h-1-i,w-2*n,1,tone);
    }
    rect(x,y+corner,w,h-2*corner,tone);
  }
  bevel(12,23,48,37,5,'1');bevel(12,22,48,37,5,'x');
  bevel(13,23,46,35,5,'o');bevel(13,23,46,34,5,'f');
  bevel(14,23,44,32,4,'c');rect(19,23,32,1,'w');
  bevel(15,25,42,31,3,'d');bevel(16,26,40,29,2,'j');
  bevel(16,27,40,28,2,'m');bevel(17,28,38,26,1,'a');
  rect(17,41,38,9,'g');
  stamp(17,42,['mmm...mmmmmmmmmmmmmmmmmmmmmmmm.....mmm','mmmmm.mmmmmmmmmmmmmmmmmmmmmmmmm...mmmm','mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm','mmmsmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmsmmm']);
  rect(17,46,38,7,'m');rect(18,53,36,1,'m');
  rect(24,52,24,1,'s');rect(29,53,15,1,'s');
  stamp(17,37,['.www..','wwwww.','wwwwww']);
  stamp(48,35,['..www..','.wwwwww','wwwwwww']);
  stamp(18,45,['.c.','cyc','.c.','.js','..s']);
  stamp(51,46,['.p.','pyp','.p.','sj.','j..']);
  stamp(19,30,heart);
  if(mood==='sleep')stamp(47,28,['.dddddd','.....d.','....d..','...d...','..d....','.dddddd']);
  else stamp(48,29,heart);

  // The tail sits behind the body. Tiny paws rest on the lawn.
  stamp(43,43,[
    '...xxx..','..xwwcx.','..xwccx.','..xwclx.','.xwwclx.',
    'xwwclx..','xcclx...','xlxx....','xx......'
  ]);
  stamp(27,45,[
    '..xxxxxxxxxxxxxx..','.xrrphhhhhhhhhhrx.','..xrprrrrrrrrhhx..',
    '..xwwwwwwwwwwwwx..','.xwwxwwwwwwwwxwwx.','.xcwxccccccccxwcx.',
    '.xcllxxxxxxxxllcx.','..xxx........xxx..'
  ]);
  stamp(24,30,[
    '...xxx............xxx...','..xwwwx..........xwwwx..',
    '..xwwwwx........xwwwwx..','..xwpwwwxxxxxxxxwwwpwx..',
    '..xwppwwwwwwwwwwwwppwx..','..xwpppwwwwwwwwwwpppwx..',
    '..xwwwwwwwwwwwwwwwwwwx..','.xwwwwwwwwwwwwwwwwwwwwx.',
    '.xwwwwwwwwwwwwwwwwwwwwx.','xwwwwwwwwwwwwwwwwwwwwwwx',
    'xwwwwwwwwwwwwwwwwwwwwwwx','xwwwwwwwwwwwwwwwwwwwwwwx',
    'xwwpppwwwwwwwwwwwwpppwwx','xcprprpwwwwwwwwwwprprpcx',
    '.xccpppwwwwwwwwwwpppccx.','..xccwwwwwwwwwwwwwwccx..',
    '...xxccccccccccccccxx...','.....xxxxxxxxxxxxxx.....'
  ]);
  const eye=['.xx.','xwxx','xxxx','.xx.'];
  const blink=['....','....','x..x','.xx.'];
  const love=['.rr.rr.','rwrhrrh','rrrrrrh','.rrrrh.','..rrh..','...h...'];
  if(mood==='love'){
    stamp(26,37,love);stamp(39,37,love);
  }else{
    stamp(29,38,mood==='sleep'?blink:eye);
    stamp(39,38,mood==='sleep'?blink:mood==='wink'?['....','..xx','xx..','..xx']:eye);
  }
  if(mood==='sleep')stamp(33,42,['..xx..','.x..x.','..xx..']);
  else if(mood==='wink')stamp(33,42,['..xx..','x.xx.x','.xxxx.','..pp..']);
  else stamp(33,42,['x.xx.x','.xxxx.','.xrrx.','..xx..']);
  stamp(33,46,['.h..h.','hyyyyh','hyfyyh','.hooh.','..hh..']);
}

const pets=new Map();
export function pocketPet(mood='happy',shell='berry'){
  if(!['happy','sleep','love','wink'].includes(mood))mood='happy';
  if(!Object.hasOwn(shells,shell))shell='berry';
  const key=shell+':'+mood;
  if(!pets.has(key)){
    const palette={...ink};
    shells[shell].forEach((value,i)=>{palette[i+1]=value;});
    pets.set(key,artwork(72,80,'pocket-pet-art',palette,(rect,stamp)=>{
      casing(rect,stamp);
      display(rect,stamp,mood);
    }));
  }
  return pets.get(key);
}

// A repeatable strand. Half a pearl at each end joins the neighbouring tile.
const pearl=['.d.','dwd','.d.'];
const star=[
  '.....x.....','....xcx....','....xwx....','xxxxxcxxxxx',
  'xwcccfyffox','.xwffffyox.','..xcyyyox..','..xfoooox..',
  '..xyxxxox..','.xxx...xxx.'
];
const jewel=[
  '....x....','...xwx...','..xcwcx..','.xwffwcx.',
  '.xcftfcx.','xwtaaatwx','xatwtattx','xtawatvvx',
  '.xttatvx.','.xvatvvx.','..xttvx..','...xvx...','....x....'
];
const pendant=[
  '..xxx.xxx..','.xwqpxpppx.','xwwqpprrrhx','xwqpprrrrrx',
  'xqprrrrhrhx','.xprrrhrhx.','..xprrhhx..','...xprhx...',
  '....xrx....','.....x.....'
];
const ribbon=[
  '..xxxx.........xxxx..','.xwqqpx.......xpqqwx.',
  'xwwppppx.....xppppqwx','xwqppprrxxxxxrrrpppqx',
  'xqprrrrhxwqpxhrrrpppx','xppphhhpxpprxphhhpppx',
  'xpprrrrhxrrrxhrrrpppx','xrpppphxrhxhrxhpppprx',
  '.xrrrhxprx.xrpxhrrrx.','..xxxxpphx.xhppxxxx..',
  '....xwprx...xrpwx....','...xwprx.....xrpwx...',
  '..xwprrx.....xrrpwx..','.xqprhx.......xhrpqx.',
  '.xxprx.........xrpxx.','...xx...........xx...'
];
const blueBow=ribbon.map(row=>row.replace(/[qprh]/g,k=>({q:'a',p:'t',r:'v',h:'n'})[k]));
let chain;
export function charmLine(){
  if(!chain)chain=artwork(164,40,'charm-line-art',ink,(rect,stamp)=>{
    for(let i=0;i<4;i++){
      const origin=i*41;
      // Necklace arcs are pixel-stepped and threaded with glass pearls.
      const arc=[1,2,3,4,5,6,6,7,8,8,9,10,10,10,11,11,11,12,12,12,12];
      for(let dx=0;dx<41;dx++){
        const y=arc[Math.min(dx,41-dx)];
        rect(origin+dx,y,1,1,'d');
        rect(origin+dx,y+1,1,1,'f');
      }
      for(const dx of [5,10,15,26,31,36]){
        stamp(origin+dx-1,arc[Math.min(dx,41-dx)]-1,pearl);
      }
    }
    const hang=(x,y,target)=>{
      rect(x,y,1,target-y,'d');
      for(let i=y+1;i<target;i+=4)stamp(x-1,i-1,pearl);
    };
    for(const x of [20,62,102,144]){
      const high=x===20||x===144;
      hang(x,13,high?18:22);
      stamp(x-5,high?17:21,star);
    }
    for(const x of [41,123]){
      hang(x,2,28);
      stamp(x-10,1,x===41?ribbon:blueBow);
      stamp(x-5,27,pendant);
      stamp(x-2,17,['..d..','.dcd.','dcwcd','.dyd.','..d..']);
    }
    hang(82,0,13);stamp(78,12,jewel);
    stamp(79,0,['.xxxxx.','xwfffyx','xcffyox','.xfoox.','..xxx..']);
    for(const x of [0,163]){
      rect(x,0,1,3,'d');rect(x,1,1,1,'w');
    }
    // Small isolated glints leave the area behind the chain visible.
    for(const [x,y,tone] of [[6,13,'o'],[26,28,'r'],[52,21,'t'],[70,12,'r'],[80,28,'o'],[92,13,'v'],[107,16,'r'],[133,29,'o'],[154,13,'t']]){
      rect(x+1,y,1,5,tone);rect(x,y+2,3,1,tone);rect(x+1,y+2,1,1,'w');
    }
  });
  return chain;
}
