/* Citroën · Chrome studio. Usage: await CitroenRenderer(canvas, urlOrArrayBuffer) */
async function CitroenRenderer(canvas, source) {
 const buffer=typeof source==='string'? await (async()=>{const r=await fetch(source);if(!r.ok)throw Error('3D-bestand niet beschikbaar');return r.arrayBuffer()})():source;
 const dv=new DataView(buffer);
 const jl=dv.getUint32(12,true), def=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jl)));
 const bin=28+jl;
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL niet beschikbaar');
 const buffers=[];
 const program=gl.createProgram();
 function attach(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 attach(gl.VERTEX_SHADER,"attribute vec3 pos;\nattribute vec3 normal;\nuniform vec2 rot;\nuniform float heightScale;\nvarying vec3 N,P;\nvoid main(){\n mat3 m=mat3(rot.x,0.,-rot.y,0.,1.,0.,rot.y,0.,rot.x);\n vec3 point=m*pos;\n P=point;N=m*normal;\n float w=1.-point.z/6.5;\n gl_Position=vec4(point.xy*heightScale,-point.z*.5,w);\n}\n");attach(gl.FRAGMENT_SHADER,"precision highp float;\nvarying vec3 N,P;\nfloat edge(float a,float b,float x){return smoothstep(a,b,x);}\nfloat band(float x,float w,float feather){return 1.-edge(w,w+feather,abs(x));}\nvec3 environment(vec3 r){\n // Curved paper sweep and black flags, with broad vertical and overhead studio lights.\n float y=r.y, x=r.x, z=r.z;\n float bend=.15*x-.08*z;\n float h=y+bend;\n vec3 L=mix(vec3(.095,.11,.14),vec3(.39,.425,.47),.5+.5*y);\n L+=vec3(.9,.96,1.05)*edge(-.11,.22,h);\n L+=vec3(.60,.62,.65)*band(h+.38,.155,.14);\n L+=vec3(1.34,1.34,1.32)*band(h-.055,.07,.095);\n float above=edge(-.71,-.58,y)*(1.-edge(.70,.90,y));\n L+=vec3(1.75,1.86,2.0)*band(.78*x+.62*z-.27*y,.19,.075)*above;\n L+=vec3(1.99,1.76,1.50)*band(-.85*x+.52*z+.17*y,.22,.085)*above;\n L+=vec3(1.12,1.18,1.25)*band(.36*x+.93*z-.2*y,.038,.06)*above;\n L*=1.-.93*band(h+.15,.069,.10);\n L*=1.-.71*band(x+.12*z-.13*y+.3,.075,.09)*above;\n return L;\n}\nvoid main(){\n vec3 n=normalize(N);\n vec3 v=normalize(vec3(0.,0.,6.5)-P);\n vec3 refl=reflect(-v,n);\n vec3 col=environment(refl)*vec3(.86,.90,.96);\n float f=pow(1.-clamp(dot(n,v),0.,1.),5.);\n col*=.9+.10*f;\n col=mix(col/(.72+col),clamp((col*(2.08*col+.032))/(col*(2.15*col+.55)+.14),0.,1.),.67);\n gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);\n}\n");
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const geom=def.meshes[0].primitives[0];
 function bind(accessor,name){
  const a=def.accessors[accessor],v=def.bufferViews[a.bufferView],b=gl.createBuffer();
  buffers.push(b);
  const target=name?gl.ARRAY_BUFFER:gl.ELEMENT_ARRAY_BUFFER;
  gl.bindBuffer(target,b);gl.bufferData(target,new Uint8Array(buffer,bin+(v.byteOffset||0),v.byteLength),gl.STATIC_DRAW);
  if(name){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)}
  return a.count;
 }
 bind(geom.attributes.POSITION,'pos');bind(geom.attributes.NORMAL,'normal');const count=bind(geom.indices);
 const rot=gl.getUniformLocation(program,'rot'),scale=gl.getUniformLocation(program,'heightScale');
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.uniform1f(scale,.90);
 const limit=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
 let last=0;
 function draw(deg){
  last=deg;
  const w=Math.min(limit,Math.max(1,Math.round(canvas.clientWidth*devicePixelRatio)));
  if(canvas.width!==w||canvas.height!==w){canvas.width=w;canvas.height=w;gl.viewport(0,0,w,w)}
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const a=deg*Math.PI/180;gl.uniform2f(rot,Math.cos(a),Math.sin(a));gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>draw(last)):null;
 if(observer)observer.observe(canvas);
 const lost=event=>{event.preventDefault();canvas.hidden=true;canvas.parentNode.querySelector('img')?.removeAttribute('hidden')};
 canvas.addEventListener('webglcontextlost',lost);
 draw.dispose=()=>{observer?.disconnect();canvas.removeEventListener('webglcontextlost',lost);for(const b of buffers)gl.deleteBuffer(b);gl.deleteProgram(program)};
 canvas.hidden=false;draw(0);
 return draw;
}
/* <cartist-citroen> – responsive, transparent, full turn in 8 s. */
(()=>{
 if(customElements.get('cartist-citroen'))return;
 const base=new URL('.',document.currentScript.src);
 class Emblem extends HTMLElement{
  connectedCallback(){
   if(!this.shadowRoot){
    const s=this.attachShadow({mode:'open'});
    s.innerHTML='<style>:host{display:inline-block;width:180px;max-width:100%;aspect-ratio:1;vertical-align:middle}canvas,img{display:block;width:100%;height:auto;aspect-ratio:1;touch-action:pan-y}canvas[hidden],img[hidden],button[hidden]{display:none}canvas{cursor:grab}canvas:active{cursor:grabbing}button{position:absolute;width:1px;height:1px;padding:0;clip-path:inset(50%);overflow:hidden}button:focus-visible{position:relative;width:auto;height:auto;clip-path:none}</style><img alt="Citroën" width="600" height="600"><canvas role="img" aria-label="Draaiend Citroën-embleem" hidden></canvas><button type="button" aria-label="Rotatie pauzeren">Pauze</button>';
    s.querySelector('img').src=new URL('Citroen-poster.webp',base).href;
   }
   const root=this.shadowRoot,c=root.querySelector('canvas'),poster=root.querySelector('img'),button=root.querySelector('button');
   const reduce=matchMedia('(prefers-reduced-motion: reduce)'),stop=new AbortController();let visible=false,playing=!reduce.matches,last=null,raf=0,ang=0,draw=null,drag=null,stale=false;
   const opts={signal:stop.signal};
   function label(){button.textContent=playing?'Pauze':'Afspelen';button.setAttribute('aria-label',playing?'Rotatie pauzeren':'Rotatie afspelen')}
   function run(){cancelAnimationFrame(raf);last=null;if(playing&&visible&&!document.hidden&&draw&&!stale)raf=requestAnimationFrame(tick);label()}
   function tick(t){if(last!==null){ang=(ang+(t-last)*.045)%360;draw(ang)}last=t;raf=requestAnimationFrame(tick)}
   let job=null;
   function load(){if(job||draw)return;job=CitroenRenderer(c,new URL('Citroen-360.glb',base).href).then(f=>{if(stale){f.dispose?.();return}draw=f;poster.hidden=true;draw(ang);run()}).catch(()=>{poster.hidden=false;c.hidden=true;button.hidden=true})}
   const io=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
     visible=entries[0].isIntersecting;if(visible&&!reduce.matches)load();run();
   },{rootMargin:'70px'});if(io)io.observe(this);else{visible=true;if(!reduce.matches)load()}
   button.onclick=()=>{playing=!playing;if(playing)load();run()};
   reduce.addEventListener('change',()=>{playing=!reduce.matches;if(!playing){ang=0;if(draw)draw(0)}else if(visible)load();run()},opts);
   document.addEventListener('visibilitychange',run,opts);
   c.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;drag=[ang,e.clientX,e.pointerId,playing];c.setPointerCapture(e.pointerId);playing=false;run()},opts);
   c.addEventListener('pointermove',e=>{if(drag&&drag[2]===e.pointerId&&draw){ang=(drag[0]+(e.clientX-drag[1])*360/(c.clientWidth||1)+720)%360;draw(ang)}},opts);
   c.addEventListener('lostpointercapture',e=>{if(!drag)return;if(Math.abs(e.clientX-drag[1])<4)playing=!drag[3];drag=null;run()},opts);
   this.dispose=()=>{stale=true;cancelAnimationFrame(raf);io?.disconnect();stop.abort();if(draw?.dispose)draw.dispose();c.hidden=true;poster.hidden=false};
   label();
  }
  disconnectedCallback(){this.dispose?.()}
 }
 customElements.define('cartist-citroen',Emblem);
})();
