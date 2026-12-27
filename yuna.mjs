// The header and the turntable draw from the same seated mesh and texture.
const vertex=`
attribute vec3 position;
attribute vec2 uv;
attribute vec4 weights; // head, raised arm, upper body, loose hair
attribute vec2 details; // lid displacement, baked light adjustment
uniform vec3 frame;     // left, top, height in model space
uniform vec2 angles;
uniform float aspect;
uniform float time;
uniform float blink;
varying vec2 tex;
varying float light;

mat2 turn(float a){
 float c=cos(a), s=sin(a);
 return mat2(c,s,-s,c);
}
void main(){
 vec3 p=position+vec3(0.,.75,0.);
 float breath=sin(time*1.56);
 float tilt=.033*sin(time*.95)+.011*sin(time*1.80);
 float nod=.028*sin(time*1.56);
 // The lid displacement follows the tilted plane of the face.
 p+=(details.x-128./255.)*.048*blink*vec3(.234,.972,-.034);
 vec3 h=p-vec3(-.058,.876,.020);
 h.xy=turn(tilt*weights.x)*h.xy;
 h.yz=turn(nod*weights.x)*h.yz;
 h.xz=turn(.045*sin(time*.76)*weights.x)*h.xz;
 p=h+vec3(-.058,.876,.020);
 vec2 wrist=vec2(.072,.803);
 p.xy=wrist+turn(.046*sin(time*1.46)*weights.y)*(p.xy-wrist);
 p.xy+=weights.z*vec2(.0022*sin(time*.95),.0042*breath);
 p.z+=weights.z*.003*breath;
 // The tips lag behind the roots and travel farther.
 float flow=weights.w;
 float wave=sin(time*1.76-flow*4.8+p.z*6.);
 p.y+=flow*(.013*wave+.004*sin(time*2.7-flow*6.));
 p.x+=.006*flow*sin(time*1.76-flow*4.8);
 p.z+=.008*flow*wave;
 p.xz=turn(-angles.x)*p.xz;
 p.yz=turn(angles.y)*p.yz;
 vec2 screen=(p.xy-frame.xy)/vec2(frame.z*aspect,frame.z);
 gl_Position=vec4(screen*2.+vec2(-1.,1.),-p.z,1.);
 tex=uv;
 light=details.y*1.25;
}`;

const fragment=`
precision mediump float;
uniform sampler2D atlas;
varying vec2 tex;
varying float light;
void main(){
 vec3 c=texture2D(atlas,tex).rgb;
 float luma=dot(c,vec3(.299,.587,.114));
 c=mix(vec3(luma),c,1.18)*light;
 gl_FragColor=vec4(c*vec3(1.11,1.12,1.16),1.);
}`;

function setup(gl,data,image){
 // YNA2: header with full and portrait index counts, 16-byte vertex records, then uint16 triangle indices.
 const bytes=new DataView(data);
 const count=bytes.getUint32(4,true),indices=bytes.getUint32(8,true);
 const portrait=bytes.getUint32(12,true),end=16+count*16;
 if(bytes.getUint32(0)!==0x594e4132||!count||!portrait||indices<portrait||end+2*indices!==data.byteLength)throw Error('Yuna mesh');
 const program=gl.createProgram();
 for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(kind);
  gl.shaderSource(shader,source);
  gl.compileShader(shader);
  gl.attachShader(program,shader);
  gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Yuna shaders');
 gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(data,16,end-16),gl.STATIC_DRAW);
 for(const [name,size,type,offset] of [['position',3,gl.SHORT,0],['uv',2,gl.UNSIGNED_SHORT,6],['weights',4,gl.UNSIGNED_BYTE,10],['details',2,gl.UNSIGNED_BYTE,14]]){
  const attr=gl.getAttribLocation(program,name);
  gl.vertexAttribPointer(attr,size,type,true,16,offset);
  gl.enableVertexAttribArray(attr);
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(data,end),gl.STATIC_DRAW);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.enable(gl.DEPTH_TEST);
 const uniform=name=>gl.getUniformLocation(program,name);
 const angles=uniform('angles'),frame=uniform('frame'),aspect=uniform('aspect'),time=uniform('time'),blink=uniform('blink');
 if(gl.getError()!==gl.NO_ERROR)throw Error('Yuna texture');
 const vertices=new Int16Array(data,16,count*8);
 let lastYaw,lastPitch,lastAspect;
 return (t,mobile,view)=>{
  const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  gl.viewport(0,0,w,h);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(view){
   const {yaw,pitch}=view;
   if(lastYaw!==yaw||lastPitch!==pitch||lastAspect!==w/h){
    gl.uniform2f(angles,yaw,pitch);
    gl.uniform3fv(frame,fitView(vertices,yaw,pitch,w/h));
    lastYaw=yaw;lastPitch=pitch;lastAspect=w/h;
   }
  }else if(mobile)gl.uniform3f(frame,-.196,1.055,.287);
  else gl.uniform3f(frame,-.235,1.061,.365);
  gl.uniform1f(aspect,w/h);
  gl.uniform1f(time,t);
  const cycle=t%11.8;
  const distance=Math.min(Math.abs(cycle-3.4),Math.abs(cycle-8.6),Math.abs(cycle-9));
  gl.uniform1f(blink,Math.max(0,Math.min(1,(.126-distance)*11)));
  gl.drawElements(gl.TRIANGLES,view?indices:portrait,gl.UNSIGNED_SHORT,0);
 };
}

// Project the bounds only on rotation/resize. Keep the scale steady while
// turning, including when the long hair points straight at the camera.
function fitView(vertices,yaw,pitch,aspect){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 for(let i=0;i<vertices.length;i+=8){
  const x=vertices[i]/32767,y=.75+vertices[i+1]/32767,z=vertices[i+2]/32767;
  const u=x*cy+z*sy,v=y*cp-(z*cy-x*sy)*sp;
  left=Math.min(left,u);right=Math.max(right,u);
  bottom=Math.min(bottom,v);top=Math.max(top,v);
 }
 const height=Math.max(.63,.94/aspect,top-bottom+.085,(right-left+.075)/aspect);
 return [(left+right-height*aspect)/2,(top+bottom+height)/2,height];
}

let assets;
function loadAssets(){
 if(!assets){
  const image=new Image();
  image.src=new URL('./assets/yuna.webp',import.meta.url);
  assets=Promise.all([
   fetch(new URL('./assets/yuna.bin?v=3',import.meta.url)).then(r=>{
    if(!r.ok)throw Error('Yuna download');
    return r.arrayBuffer();
   }),
   image.decode().then(()=>image)
  ]).catch(error=>{assets=null;throw error;});
 }
 return assets;
}

const activity=new EventTarget();
let viewing=false;
const initialPitch=.12;

function controls(canvas,view,paint,signal){
 let pointer=null;
 const turn=(dx,dy=0)=>{
  view.yaw=(view.yaw+dx)%(2*Math.PI);
  view.pitch=Math.min(.46,Math.max(.035,view.pitch+dy));
  paint();
 };
 const reset=()=>{view.yaw=0;view.pitch=initialPitch;paint();};
 canvas.addEventListener('pointerdown',e=>{
  if(pointer||e.button!==0||!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);
  pointer=e;
 },{signal});
 canvas.addEventListener('pointermove',e=>{
  if(pointer?.pointerId!==e.pointerId)return;
  const scale=Math.PI/Math.min(460,canvas.clientWidth*.8);
  turn((e.clientX-pointer.clientX)*scale,(e.clientY-pointer.clientY)*.003);
  pointer=e;
 },{signal});
 const end=e=>{if(pointer?.pointerId===e.pointerId)pointer=null;};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end,{signal});
 const step=Math.PI/6;
 canvas.addEventListener('keydown',e=>{
  switch(e.key){
   case 'ArrowLeft':turn(-step);break;
   case 'ArrowRight':turn(step);break;
   case 'ArrowUp':turn(0,.075);break;
   case 'ArrowDown':turn(0,-.075);break;
   case 'Home':reset();break;
   default:return;
  }
  e.preventDefault();
 },{signal});
 for(const button of canvas.closest('yuna-viewer').querySelectorAll('[data-turn]')){
  button.addEventListener('click',()=>{
   if(button.dataset.turn==='reset')reset();
   else turn(button.dataset.turn==='left'?-step:step);
  },{signal});
 }
}

async function mount(canvas,signal,visibility,view){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<2048)throw Error('WebGL unavailable');
 signal.addEventListener('abort',()=>{
  if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
 },{once:true});
 const [data,image]=await loadAssets();
 if(signal.aborted)return;
 const draw=setup(gl,data,image);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const mobile=matchMedia('(max-width: 800px)');
 let animation=0,previous=0,elapsed=0,dirty=false;
 function paint(){
  draw(reduced.matches?0:elapsed,mobile.matches,view);
  if(!canvas.hasAttribute('data-ready')){
   canvas.setAttribute('data-ready','');
   if(view)canvas.nextElementSibling.hidden=true;
  }
 }
 function tick(now){
  if(dirty||now-previous>=32){
   dirty=false;
   elapsed+=Math.min(.06,(now-previous)/1000);
   previous=now;
   paint();
  }
  animation=requestAnimationFrame(tick);
 }
 function update(){
  cancelAnimationFrame(animation);
  if(signal.aborted||!visibility.inView||(!view&&viewing)||document.hidden||!canvas.clientHeight||!canvas.clientWidth)return;
  const ratio=Math.min(2,Math.max(1.5,devicePixelRatio));
  const width=Math.round(canvas.clientWidth*ratio),height=Math.round(canvas.clientHeight*ratio);
  if(canvas.width!==width||canvas.height!==height){
   canvas.width=width;
   canvas.height=height;
  }
  paint();
  if(!reduced.matches){
   previous=performance.now();
   animation=requestAnimationFrame(tick);
  }
 }
 visibility.update=update;
 const observer=new ResizeObserver(update);
 observer.observe(canvas);
 if(view)controls(canvas,view,()=>{
  // Coalesce several touch samples into the next frame, even without idle.
  if(reduced.matches){
   cancelAnimationFrame(animation);
   animation=requestAnimationFrame(paint);
  }else dirty=true;
 },signal);
 else activity.addEventListener('change',update,{signal});
 reduced.addEventListener('change',update,{signal});
 mobile.addEventListener('change',update,{signal});
 document.addEventListener('visibilitychange',update,{signal});
 signal.addEventListener('abort',()=>{
  cancelAnimationFrame(animation);
  observer.disconnect();
 },{once:true});
 update();
}

// Keep the canvas outside the light DOM reconciled by renderShell.
class YunaPortrait extends HTMLElement{
 connectedCallback(){
  const root=this.shadowRoot||this.attachShadow({mode:'open'});
  const canvas=document.createElement('canvas');
  canvas.setAttribute('part','scene');
  canvas.setAttribute('aria-hidden','true');
  root.replaceChildren(canvas);
  const controller=this.controller=new AbortController();
  const {signal}=controller;
  const visibility={inView:false,update:null};
  const failed=()=>{
   if(!signal.aborted)this.dispatchEvent(new Event('yuna-unavailable',{bubbles:true}));
  };
  let started=false;
  const observer=new IntersectionObserver(([entry])=>{
   if(signal.aborted)return;
   visibility.inView=entry.isIntersecting;
   if(started)visibility.update?.();
   else if(visibility.inView){
    started=true;
    mount(canvas,signal,visibility,null).catch(failed);
   }
  });
  observer.observe(this.parentElement);
  canvas.addEventListener('webglcontextlost',failed,{signal});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
 }
 disconnectedCallback(){this.controller.abort();}
}

class YunaViewer extends HTMLElement{
 connectedCallback(){
  const controller=this.controller=new AbortController();
  const {signal}=controller,canvas=this.querySelector('canvas');
  const failed=()=>{
   if(signal.aborted)return;
   controller.abort();
   const status=this.querySelector('[role=status]');
   status.hidden=false;
   status.textContent='Не удалось открыть 3D. Закрой окно и попробуй ещё раз.';
   this.querySelector('.yuna-controls').hidden=true;
  };
  viewing=true;
  activity.dispatchEvent(new Event('change'));
  canvas.addEventListener('webglcontextlost',failed,{signal});
  mount(canvas,signal,{inView:true},{yaw:0,pitch:initialPitch}).catch(failed);
 }
 disconnectedCallback(){
  this.controller.abort();
  viewing=false;
  activity.dispatchEvent(new Event('change'));
 }
}
customElements.define('yuna-portrait',YunaPortrait);
customElements.define('yuna-viewer',YunaViewer);
