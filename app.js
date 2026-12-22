{
const A=Astronomy,$=i=>document.getElementById(i),D=Math.PI/180,HR=36e5,DAY=864e5;
const cl=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,wrap=a=>((a+180)%360+360)%360-180;
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const vec=(ra,de)=>[Math.cos(de*D)*Math.cos(ra*D),Math.cos(de*D)*Math.sin(ra*D),Math.sin(de*D)];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const CITIES=`Aberdeen,57.15,-2.09,Europe/London|Amsterdam,52.37,4.9,Europe/Amsterdam|Anchorage,61.22,-149.9,America/Anchorage|Athens,37.98,23.73,Europe/Athens|Atlanta,33.75,-84.39,America/New_York|Auckland,-36.85,174.76,Pacific/Auckland|Bangkok,13.76,100.5,Asia/Bangkok|Beijing,39.9,116.4,Asia/Shanghai|Belfast,54.6,-5.93,Europe/London|Berlin,52.52,13.4,Europe/Berlin|Bogotá,4.71,-74.07,America/Bogota|Boston,42.36,-71.06,America/New_York|Brisbane,-27.47,153.03,Australia/Brisbane|Buenos Aires,-34.6,-58.38,America/Argentina/Buenos_Aires|Cairo,30.04,31.24,Africa/Cairo|Cape Town,-33.92,18.42,Africa/Johannesburg|Chicago,41.88,-87.63,America/Chicago|Copenhagen,55.68,12.57,Europe/Copenhagen|Dallas,32.78,-96.8,America/Chicago|Delhi,28.61,77.21,Asia/Kolkata|Denver,39.74,-104.99,America/Denver|Dubai,25.2,55.27,Asia/Dubai|Dublin,53.35,-6.26,Europe/Dublin|Edinburgh,55.95,-3.19,Europe/London|Glasgow,55.86,-4.25,Europe/London|Helsinki,60.17,24.94,Europe/Helsinki|Hong Kong,22.32,114.17,Asia/Hong_Kong|Honolulu,21.31,-157.86,Pacific/Honolulu|Istanbul,41.01,28.98,Europe/Istanbul|Jakarta,-6.21,106.85,Asia/Jakarta|Johannesburg,-26.2,28.05,Africa/Johannesburg|Karachi,24.86,67,Asia/Karachi|Lagos,6.52,3.38,Africa/Lagos|Lima,-12.05,-77.04,America/Lima|Lisbon,38.72,-9.14,Europe/Lisbon|London,51.51,-0.13,Europe/London|Los Angeles,34.05,-118.24,America/Los_Angeles|Madrid,40.42,-3.7,Europe/Madrid|Manchester,53.48,-2.24,Europe/London|Manila,14.6,120.98,Asia/Manila|Melbourne,-37.81,144.96,Australia/Melbourne|Mexico City,19.43,-99.13,America/Mexico_City|Miami,25.76,-80.19,America/New_York|Montreal,45.5,-73.57,America/Toronto|Mumbai,19.08,72.88,Asia/Kolkata|Nairobi,-1.29,36.82,Africa/Nairobi|New York,40.71,-74.01,America/New_York|Oslo,59.91,10.75,Europe/Oslo|Paris,48.86,2.35,Europe/Paris|Perth,-31.95,115.86,Australia/Perth|Phoenix,33.45,-112.07,America/Phoenix|Reykjavik,64.15,-21.94,Atlantic/Reykjavik|Rio de Janeiro,-22.91,-43.17,America/Sao_Paulo|Rome,41.9,12.5,Europe/Rome|San Francisco,37.77,-122.42,America/Los_Angeles|Santiago,-33.45,-70.67,America/Santiago|São Paulo,-23.55,-46.63,America/Sao_Paulo|Seattle,47.61,-122.33,America/Los_Angeles|Seoul,37.57,126.98,Asia/Seoul|Singapore,1.35,103.82,Asia/Singapore|Stockholm,59.33,18.07,Europe/Stockholm|Sydney,-33.87,151.21,Australia/Sydney|Tokyo,35.68,139.69,Asia/Tokyo|Toronto,43.65,-79.38,America/Toronto|Tromsø,69.65,18.96,Europe/Oslo|Vancouver,49.28,-123.12,America/Vancouver|Vienna,48.21,16.37,Europe/Vienna|Warsaw,52.23,21.01,Europe/Warsaw|Zurich,47.38,8.54,Europe/Zurich`.split('|').map(s=>{const[n,a,o,z]=s.split(',');return{n,lat:+a,lon:+o,tz:z}});
const store={get(){try{return JSON.parse(localStorage.planetarium)||{}}catch{return{}}},set(){try{localStorage.planetarium=JSON.stringify({v:2,place,layers,lim:limBase,voice})}catch{}}};
const LAYERS=[['fig','Constellation figures',1],['con','Constellation names',1],['names','Star and planet names',1],['deep','Nebulas, clusters and galaxies',1],['grid','Height and compass grid',0]];
const saved=store.get(),layers={},view={az:180,alt:25,fov:85};
for(const[k,,d]of LAYERS)layers[k]=saved.layers?.[k]??!!d;
let limBase=+saved.lim||6.6,voice=!!saved.voice,place,night,t=Date.now(),mode='pause',obs,R,W=0,H=0,K=1,cx=0,cy=0,dpr=1;
let bodies=[],follow=null,sel=null,flight=null,tour=null,stopHi=[],shower=null,sunAlt=-90,labels=[],inTour=false;

// ---------- place ----------
const off=(tz,d=new Date)=>{const f=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'}),p={};f.formatToParts(d).forEach(x=>p[x.type]=+x.value);return Math.round((Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-d)/9e5)*15};
const fmt=(ms,o)=>new Intl.DateTimeFormat('en-GB',{timeZone:place.tz,...o}).format(ms);
const hm=ms=>fmt(ms,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),dm=ms=>fmt(ms,{weekday:'long',day:'numeric',month:'long'});
const iso=ms=>new Intl.DateTimeFormat('en-CA',{timeZone:place.tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(ms);

// ---------- sky maths. Horizon frame: x north, y west, z up ----------
const rotAt=ms=>{const r=A.Rotation_EQJ_HOR(A.MakeTime(new Date(ms)),obs).rot;return[0,1,2].map(i=>[r[0][i],r[1][i],r[2][i]])};
const mul=(m,v)=>[dot(m[0],v),dot(m[1],v),dot(m[2],v)];
const aa=h=>({az:(Math.atan2(-h[1],h[0])/D+360)%360,alt:Math.asin(cl(h[2],-1,1))/D});
const bodyVec=(b,ms)=>{const e=A.Equator(b,new Date(ms),obs,false,true);return{v:norm([e.vec.x,e.vec.y,e.vec.z]),d:e.dist,raw:[e.vec.x,e.vec.y,e.vec.z]}};
const altAt=(o,ms)=>aa(mul(rotAt(ms),o.body?bodyVec(o.body,ms).v:o.v));
const sunAt=ms=>altAt({body:'Sun'},ms).alt;
const PL={Sun:['#fff3d0',695700],Moon:['#f3efe2',1737.4],Mercury:['#d9cfc0',2439.7],Venus:['#fff8e2',6051.8],Mars:['#ff9e6b',3396],Jupiter:['#f8e5c4',69911],Saturn:['#f0dca2',58232],Uranus:['#b5ecec',25362],Neptune:['#98b9ff',24622]};
let bodyT=0;
function calcBodies(ms){
  if(Math.abs(ms-bodyT)<2e4&&bodies.length)return;bodyT=ms;
  bodies=Object.keys(PL).map(b=>{const p=bodyVec(b,ms),old=bodies.find(x=>x.body===b);
    if(!old||Math.abs(ms-old.it)>36e5){const il=A.Illumination(b,new Date(ms));p.mag=il.mag;p.lit=il.phase_fraction;p.pa=il.phase_angle;p.tilt=il.ring_tilt;p.it=ms;p.pole=(x=>[x.x,x.y,x.z])(A.RotationAxis(b,new Date(ms)).north)}
    return Object.assign(old||{kind:'planet',name:b==='Moon'||b==='Sun'?'The '+b:b,body:b,col:PL[b][0]},p,{ang:2*Math.asin(PL[b][1]/(p.d*A.KM_PER_AU))/D})})}
const BY=b=>bodies.find(x=>x.body===b);

function setNight(anchor){ // anchor: solar noon before the night
  const s=A.SearchRiseSet('Sun',obs,-1,new Date(anchor),1),set=s?+s.date:anchor+6*HR;
  const r=A.SearchRiseSet('Sun',obs,1,new Date(set),1),rise=s&&r?+r.date:anchor+18*HR;
  const n={T0:0,anchor,set,rise,real:!!s&&!!r,from:set-HR/2,to:rise+HR/2,alts:[]};
  for(let i=0;i<=96;i++){const m=mix(n.from,n.to,i/96);n.alts.push([m,sunAt(m)])}
  const low=n.alts.reduce((a,b)=>b[1]<a[1]?b:a),lim=Math.max(-9,low[1]+.5),ok=n.alts.filter(a=>a[1]<=lim);
  n.dusk=ok[0][0];n.dawn=ok[ok.length-1][0];
  n.bright=low[1]>-5;n.full=low[1]<-18?+A.SearchAltitude('Sun',obs,-1,new Date(set),1,-18)?.date:0;
  night=n;
  const col=a=>a>0?'#e9b9a0':a>-6?'#b98a92':a>-12?'#54688a':a>-18?'#294a66':'#14303f';
  document.documentElement.style.setProperty('--night',`linear-gradient(90deg,${n.alts.filter((_,i)=>i%4===0).map((a,i,l)=>col(a[1])+' '+(100*i/(l.length-1)).toFixed(1)+'%').join(',')})`);
  $('time').min=n.from;$('time').max=n.to;hours()}
function hours(){ if(!night)return;const w=$('track').clientWidth,step=Math.max(1,Math.ceil((night.to-night.from)/HR/(w/62)));let h='';
  const o=off(place.tz,new Date(night.from))*6e4;
  for(let m=Math.ceil((night.from+o)/HR)*HR-o,i=0;m<night.to;m+=HR,i++){const p=(m-night.from)/(night.to-night.from);if(i%step===0&&p*w>22&&(1-p)*w>22)h+=`<span style="left:calc(6px + (100% - 12px)*${p.toFixed(4)})">${hm(m)}</span>`}
  $('hours').innerHTML=h}
function tonight(){
  const now=Date.now(),l=place.lon/15*HR;let noon=Math.floor((now+l)/DAY)*DAY+DAY/2-l;
  if(now<noon&&sunAt(now)<-.8)noon-=DAY;return noon}
function setPlace(p,anchor){
  place=p;obs=new A.Observer(p.lat,p.lon,0);bodyT=0;setNight(anchor??tonight());
  const now=Date.now();
  if(now>night.dusk&&now<night.dawn){t=now;mode='live'}else{t=Math.min(night.dusk+HR*.75,(night.dusk+night.dawn)/2);mode='pause'}
  $('city').value=p.n;$('lat').value=p.lat;$('lon').value=p.lon;$('date').value=iso(night.set);
  step(0);build();intro();store.set()}
const isTonight=()=>Math.abs(night.anchor-tonight())<HR;

// ---------- catalogue ----------
let stars=[],cons=[],deep=[],mwImg;
const KIND={sfr:'Nebula, a star nursery',oc:'Open star cluster',rn:'Reflection nebula',gc:'Globular star cluster',i:'Irregular galaxy',snr:'Remnant of an exploded star',s:'Spiral galaxy',e:'Elliptical galaxy',pos:'Star cloud or grouping',pn:'Planetary nebula, a dying star’s shell'};
const greek={α:'Alpha',β:'Beta',γ:'Gamma',δ:'Delta',ε:'Epsilon',ζ:'Zeta',η:'Eta',θ:'Theta',ι:'Iota',κ:'Kappa',λ:'Lambda',μ:'Mu',ν:'Nu',ξ:'Xi',ο:'Omicron',π:'Pi',ρ:'Rho',σ:'Sigma',τ:'Tau',υ:'Upsilon',φ:'Phi',χ:'Chi',ψ:'Psi',ω:'Omega'};
const conName=id=>cons.find(c=>c.id===id)?.name||id;
function rgb(bv){const s=[[-.3,.68,.78,1],[0,.82,.88,1],[.4,1,.98,.95],[.8,1,.9,.74],[1.2,1,.8,.57],[1.8,1,.66,.42]];bv=cl(bv,-.3,1.8);let i=0;while(bv>s[i+1][0])i++;const f=(bv-s[i][0])/(s[i+1][0]-s[i][0]);return[1,2,3].map(k=>mix(s[i][k],s[i+1][k],f))}

// ---------- hillside ----------
const HN=4096,hill=new Float32Array(HN),far=new Float32Array(HN);
{let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,wave=(x,a)=>a.reduce((v,[f,m,p])=>v+m*Math.sin(x*f+p),0);
for(let i=0;i<HN;i++){const x=i/HN*2*Math.PI;far[i]=2.6+wave(x,[[2,.9,1],[5,.5,2],[9,.3,.4],[23,.12,1],[41,.06,3]]);hill[i]=.9+wave(x,[[1,.4,2],[3,.35,.5],[7,.2,1.2],[19,.05,2]])}
const px=360/HN,put=(az,w,f)=>{for(let j=-Math.ceil(w/px);j<=w/px;j++){const i=((Math.round(az/px)+j)%HN+HN)%HN,u=Math.abs(j*px)/w;if(u<=1)hill[i]=Math.max(hill[i],f(u,j))}};
const base=az=>hill[Math.round(az/px)%HN];
for(let c=0;c<17;c++){const at=rnd()*360;for(let k=0;k<4+rnd()*11;k++){const az=(at+(rnd()+rnd()-1)*13+360)%360,h=1+rnd()*2.4,b=base(az)-.2;if(Math.abs(az-128)<7)continue;put(az,h*.23,(u,j)=>b+h*(1-u)+((j%4+4)%4)*.05*(1-u))}}
const b=base(128);put(128,1.7,()=>b+1);put(128,1.55,u=>b+1+1.75*Math.sqrt(1-u*u));}
const ridge=az=>Math.max(hill[Math.floor(((az%360+360)%360)/360*HN)%HN],far[Math.floor(((az%360+360)%360)/360*HN)%HN]);

// ---------- WebGL: sky, stars, ground ----------
const gl=$('gl').getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
const HEAD='precision highp float;';
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const RAY=HEAD+`uniform vec2 c;uniform float k;uniform mat3 V;
vec3 ray(){vec2 q=(gl_FragCoord.xy-c)/k;float s=dot(q,q);return V*vec3(2.*q/(1.+s),(1.-s)/(1.+s));}
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
`;
const SKY=RAY+`uniform mat3 E;uniform vec3 sun,moon;uniform float sa,ml,lp;uniform sampler2D mw;
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return .5*ns(p)+.25*ns(p*2.1+3.)+.13*ns(p*4.3+7.)+.07*ns(p*9.1+1.);}
void main(){vec3 d=ray();float z=max(d.z,0.),hz=pow(1.-z,4.);
float day=smoothstep(-9.,4.,sa),tw=smoothstep(-18.,-5.,sa)*(1.-smoothstep(0.,14.,sa));
vec3 col=mix(vec3(.010,.028,.050),vec3(.036,.085,.110),hz);
col=mix(col,mix(vec3(.10,.24,.46),vec3(.50,.66,.76),hz),day*day);
float toward=.5+.5*dot(normalize(d.xy+1e-5),normalize(sun.xy+1e-5));
col+=tw*(vec3(.95,.38,.24)*pow(1.-z,9.)*pow(toward,3.)*.75+vec3(.18,.13,.26)*pow(1.-z,3.)*(.25+.5*toward));
col+=lp*vec3(.30,.20,.14)*(.12+.8*hz);
float md=max(dot(d,moon),0.);
col+=ml*(vec3(.030,.045,.062)+vec3(.10,.12,.14)*pow(md,24.)+vec3(.22,.23,.23)*pow(md,900.));
vec3 e=E*d;float ra=atan(e.y,e.x)/6.2831853;float m=texture2D(mw,vec2(fract(ra),.5-asin(clamp(e.z,-1.,1.))/3.14159265)).r;
float n=fb(e*7.),core=pow(max(dot(e,vec3(-.0547,-.8734,-.4839)),0.),6.);
float g=m*(.35+1.25*n)*(1.-.75*smoothstep(.50,.68,fb(e*11.+9.))*smoothstep(.1,.5,m));
float vis=(1.-smoothstep(-18.,-10.,sa))*(1.-.72*ml)*(1.-.92*lp)*smoothstep(0.,.3,d.z+.05);
col+=vis*g*mix(vec3(.26,.33,.40),vec3(.52,.42,.33),core)*(.75+core);
col+=(h1(vec3(gl_FragCoord.xy,1.))-.5)/200.;gl_FragColor=vec4(col,1.);}`;
const LAND=RAY+`uniform sampler2D hl;uniform float sa,ml;
void main(){vec3 d=ray();float alt=degrees(asin(clamp(d.z,-1.,1.)));if(alt>9.)discard;
float az=fract(atan(-d.y,d.x)/6.2831853);vec4 h=texture2D(hl,vec2(az,.5))*14.;float aw=degrees(1.6/k);
float day=smoothstep(-9.,4.,sa);vec3 nearC=mix(vec3(.010,.022,.026),vec3(.09,.14,.12),day)+ml*vec3(.006,.010,.012),farC=mix(vec3(.022,.050,.064),vec3(.22,.32,.36),day)+ml*vec3(.012,.018,.022);
float a=1.-smoothstep(h.g-aw,h.g+aw,alt),b=1.-smoothstep(h.r-aw,h.r+aw,alt);
gl_FragColor=vec4(mix(farC,nearC*(1.+.5*smoothstep(-25.,0.,alt)),b),max(a,b));}`;
const SVS=HEAD+`attribute vec3 e;attribute vec4 s;uniform mat3 M;uniform vec2 c,wh;uniform float k,lim,px,tm,zb;uniform vec3 up;varying vec4 v;
void main(){vec3 q=M*e;float al=dot(e,up);float am=1./(max(al,0.)+.06);float m=s.w+.16*(min(am,14.)-1.);float f=1.+q.z;
vec2 p=(c+k*q.xy/max(f,1e-4))/wh*2.-1.;float b=lim-m;
gl_Position=(f<.08||al<-.03||b<0.)?vec4(9.,9.,9.,1.):vec4(p,0.,1.);
float tk=1.+tm*0.;if(tm>0.)tk=1.+.22*min(am*.35,1.2)*sin(tm*(5.+fract(e.x*91.)*6.)+e.y*400.);
float r=.62+pow(1.33,5.4-m)*.62*zb;gl_PointSize=min(r*7.*px,90.);
v=vec4(s.rgb,clamp(b*.75,0.,1.)*tk);}`;
const SFS=HEAD+`varying vec4 v;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float co=exp(-r*r*26.),g=pow(1.-r,3.)*.20;
gl_FragColor=vec4(mix(v.rgb,vec3(1.),co*.6)*(co*1.35+g)*v.a,1.);}`;
let P={},buf={},tex={};
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
  gl.linkProgram(p);const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}}
function texture(src,w,h,ws){const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);if(w)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return x}
function initGL(){
  P.sky=prog(VS,SKY);P.land=prog(VS,LAND);P.star=prog(SVS,SFS);
  buf.q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf.q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=new Float32Array(stars.length*7);stars.forEach((s,i)=>a.set([...s.v,...s.rgb,s.mag],i*7));
  buf.s=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf.s);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
  const h=new Uint8Array(HN*4);for(let i=0;i<HN;i++){h[i*4]=hill[i]/14*255;h[i*4+1]=far[i]/14*255}
  tex.h=texture(h,HN,1);tex.m=texture(mwImg)}
function moonlight(){const m=BY('Moon');return m?m.lit**2*cl(mul(R,m.v)[2]*2.5+.05,0,1):0}
function limit(){return limBase-moonlight()*.9-7*Math.pow(cl((sunAlt+18)/18,0,1),1.5)+Math.max(0,Math.log2(60/view.fov))*.8}
let VB,MV; // view basis rows in horizon frame, and J2000 -> view
function basis(){const a=view.az*D,h=view.alt*D,ca=Math.cos(a),sa=Math.sin(a),ch=Math.cos(h),sh=Math.sin(h);
  VB=[[-sa,-ca,0],[-sh*ca,sh*sa,ch],[ch*ca,-ch*sa,sh]];
  MV=VB.map(r=>[0,1,2].map(j=>r[0]*R[0][j]+r[1]*R[1][j]+r[2]*R[2][j]));
  const f=free();cx+=(f.x+f.w/2-cx)*(cx?ease:1);cy+=(f.y+f.h/2-cy)*(cy?ease:1);K=Math.min(f.w,f.h)/2/Math.tan(view.fov*D/4)}
let ease=1;
function free(){ // part of the screen not covered by the card
  const c=$('card'),foot=$('footer')||document.querySelector('footer'),b=H-foot.offsetHeight,top=62;
  if(c.hidden)return{x:0,y:top,w:W,h:b-top};
  const r=c.getBoundingClientRect();return W>760?{x:r.right,y:top,w:W-r.right,h:b-top}:{x:0,y:top,w:W,h:Math.max(140,r.top-top)}}
const colMajor=(m,T)=>T?[...m[0],...m[1],...m[2]]:[0,1,2].flatMap(j=>m.map(r=>r[j]));
function drawGL(sec){
  gl.viewport(0,0,gl.canvas.width,gl.canvas.height);
  const s=BY('Sun'),m=BY('Moon'),ml=moonlight()*(1-cl((sunAlt+8)/10,0,1)),lp=cl((6.6-limBase)/3,0,1)*.55*(1-cl((sunAlt+8)/8,0,1)),common=u=>{gl.uniform2f(u.c,cx*dpr,(H-cy)*dpr);gl.uniform1f(u.k,K*dpr);if(u.V)gl.uniformMatrix3fv(u.V,false,colMajor(VB,true));if(u.sa)gl.uniform1f(u.sa,sunAlt);if(u.ml)gl.uniform1f(u.ml,ml)};
  const quad=(p,f)=>{gl.useProgram(p.p);common(p.u);f(p.u);gl.bindBuffer(gl.ARRAY_BUFFER,buf.q);const l=gl.getAttribLocation(p.p,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3)};
  gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex.m);
  quad(P.sky,u=>{gl.uniformMatrix3fv(u.E,false,colMajor(R,true));gl.uniform3fv(u.sun,mul(R,s.v));gl.uniform3fv(u.moon,mul(R,m.v));gl.uniform1f(u.lp,lp)});
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  const p=P.star,u=p.u;gl.useProgram(p.p);common(u);gl.uniformMatrix3fv(u.M,false,colMajor(MV));gl.uniform2f(u.wh,W*dpr,H*dpr);gl.uniform1f(u.lim,limit());gl.uniform1f(u.px,dpr);gl.uniform1f(u.tm,calm?0:sec%1000);gl.uniform1f(u.zb,cl(1+Math.log2(70/view.fov)*.16,.8,1.7));gl.uniform3fv(u.up,R[2]);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf.s);for(const[n,c,o]of[['e',3,0],['s',4,12]]){const l=gl.getAttribLocation(p.p,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,c,gl.FLOAT,false,28,o)}
  gl.drawArrays(gl.POINTS,0,stars.length);
  landPass=()=>{gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.bindTexture(gl.TEXTURE_2D,tex.h);quad(P.land,()=>{})};landPass()}
let landPass;

// ---------- overlay ----------
const cv=$('over'),g=cv.getContext('2d');
const pv=q=>{const f=1+q[2];return f<.12?null:[cx+K*q[0]/f,cy-K*q[1]/f]};
const pj=v=>pv(mul(MV,v)),pjH=h=>pv(mul(VB,h));
const horV=(az,alt)=>[Math.cos(alt*D)*Math.cos(az*D),-Math.cos(alt*D)*Math.sin(az*D),Math.sin(alt*D)];
const up=(v,pad=0)=>{const h=aa(mul(R,v));return h.alt>ridge(h.az)+pad};
const moonDisc=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.translate(256,256);x.beginPath();x.arc(0,0,255,0,7);x.clip();x.fillStyle='#efeadd';x.fillRect(-256,-256,512,512);
  // main maria, north up, east (Crisium) right: x, y, rx, ry
  x.filter='blur(9px)';x.fillStyle='#a9a79f';for(const[a,b,r,q]of[[-75,-120,72,58],[45,-110,48,42],[78,-38,56,40],[150,-68,28,20],[125,10,46,32],[108,55,24,24],[-150,-20,66,120],[-60,85,54,34],[-125,85,26,24],[-20,-185,95,12],[-90,20,60,40]]){x.beginPath();x.ellipse(a,b,r,q,0,0,7);x.fill()}
  x.filter='blur(3px)';x.fillStyle='#fffaf0';for(const[a,b,r]of[[-32,175,13],[-85,-42,11],[-155,-32,6]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}
  x.filter='none';const l=x.createRadialGradient(0,0,120,0,0,256);l.addColorStop(0,'#0000');l.addColorStop(1,'#0005');x.fillStyle=l;x.fillRect(-256,-256,512,512);return c})();
const toward=(v,w,e=.004)=>{const a=pj(v),b=pj(norm(v.map((x,i)=>x+w[i]*e)));return a&&b?Math.atan2(b[1]-a[1],b[0]-a[0]):0};
const radius=b=>{const tr=K*Math.tan(b.ang*D/4)*1;const zoom=Math.max(1,Math.log2(80/view.fov)*.5+1);
  if(b.body==='Moon'||b.body==='Sun')return Math.max(tr,cl(13*zoom,11,26));return Math.max(tr,cl((2.6-.55*b.mag)*zoom**.6,1.1,6.5))};
function disc(b,x,y,r){
  g.save();g.translate(x,y);
  if(r>5||b.body==='Moon'){
    if(b.body==='Moon'){const gl=g.createRadialGradient(0,0,r*.9,0,0,r*3.2);gl.addColorStop(0,`rgba(214,226,226,${.36*b.lit})`);gl.addColorStop(1,'#d6e2e200');g.fillStyle=gl;g.beginPath();g.arc(0,0,r*3.2,0,7);g.fill()}
    const pole=toward(b.v,b.pole);
    if(b.body==='Saturn'&&r>7)rings(b,r,pole,true);
    g.save();g.rotate(pole+Math.PI/2);
    if(b.body==='Moon')g.drawImage(moonDisc,-r,-r,2*r,2*r);
    else{g.beginPath();g.arc(0,0,r,0,7);g.fillStyle=b.col;g.fill();g.clip();if(b.body==='Jupiter'&&r>7){for(const[y0,h,c]of[[-.52,.12,'#b98f6a'],[-.27,.17,'#a8744f'],[.13,.2,'#a8744f'],[.5,.1,'#c09a76']]){g.fillStyle=c;g.globalAlpha=.6;g.fillRect(-r,y0*r,2*r,h*r)}g.globalAlpha=1}
      if(b.body==='Mars'&&r>9){g.fillStyle='#7b3f2c88';g.beginPath();g.ellipse(r*.1,r*.1,r*.6,r*.22,.2,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.ellipse(0,-r*.97,r*.32,r*.12,0,0,7);g.fill()}}
    g.restore();
    if(b.body!=='Sun'){g.rotate(toward(b.v,BY('Sun').v));const c=Math.cos(b.pa*D);g.beginPath();g.arc(0,0,r+.4,-Math.PI/2,Math.PI/2,true);g.ellipse(0,0,Math.abs(c)*(r+.4),r+.4,0,Math.PI/2,c>0?Math.PI*1.5:-Math.PI/2,c<0);g.fillStyle=b.body==='Moon'?'rgba(9,24,33,.93)':'rgba(5,14,20,.9)';g.fill();g.rotate(-toward(b.v,BY('Sun').v))}
    if(b.body==='Saturn'&&r>7)rings(b,r,pole,false);
  }else{const q=g.createRadialGradient(0,0,0,0,0,r*4);q.addColorStop(0,b.col+'77');q.addColorStop(1,b.col+'00');g.fillStyle=q;g.beginPath();g.arc(0,0,r*4,0,7);g.fill();g.fillStyle=b.col;g.beginPath();g.arc(0,0,r,0,7);g.fill()}
  g.restore()}
function rings(b,r,pole,back){const s=Math.max(.01,Math.abs(Math.sin(b.tilt*D)));g.save();g.rotate(pole+Math.PI/2);
  // tilt > 0 shows the north face, so the near half of the ring lies on the side away from the north pole
  const south=b.tilt>0!==back;g.beginPath();g.rect(-3*r,south?0:-3*r,6*r,3*r);g.clip();
  for(const[a,w,c]of[[1.38,.22,'#a7977499'],[1.74,.42,'#efdfb4'],[2.15,.23,'#cdbd96']]){g.lineWidth=w*r;g.strokeStyle=c;g.save();g.scale(1,s);g.beginPath();g.arc(0,0,a*r,0,7);g.restore();g.lineWidth=Math.max(1,w*r*(s<.3?s*1.4:1));if(s<.3){g.stroke()}else{g.save();g.scale(1,s);g.lineWidth=w*r;g.stroke();g.restore()}}
  g.restore()}
let boxes=[];
function label(s,x,y,o={}){const{size=13,col='#dfeae8',it=0,force=0,al='left',dx=9}=o;g.font=`${it?'italic 500 ':'500 '}${size}px ${it?'Spectral,Georgia,serif':'Figtree,system-ui,sans-serif'}`;const w=g.measureText(s).width,X=al==='center'?x-w/2:x+dx,b=[X-3,y-size*.7,X+w+3,y+size*.7];
  if(!force&&(b[0]<2||b[2]>W-2||boxes.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1])))return;
  boxes.push(b);g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='#04101799';g.strokeText(s,X,y);g.fillStyle=col;g.fillText(s,X,y)}
function drawOver(sec){
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);boxes=[];const lim=limit(),zoom=Math.log2(85/view.fov),fade=cl((lim-.5)/2.5,0,1);
  const card=$('card').hidden?null:$('card').getBoundingClientRect();if(card)boxes.push([card.left,card.top,card.right,card.bottom]);
  const on=p=>p&&p[0]>-60&&p[0]<W+60&&p[1]>-60&&p[1]<H+60;
  if(!gl){const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#071824');q.addColorStop(1,'#16343f');g.fillStyle=q;g.fillRect(0,0,W,H);
    for(const s of stars){if(s.mag>lim)break;const p=pj(s.v);if(on(p)&&up(s.v)){g.fillStyle=s.css;g.beginPath();g.arc(...p,Math.max(.5,(5.8-s.mag)*.5),0,7);g.fill()}}}
  if(layers.grid){g.lineWidth=1;g.strokeStyle='#7fb0b533';const path=(f,a,b,s)=>{g.beginPath();let pen=0;for(let i=a;i<=b;i+=s){const p=pjH(f(i));if(!p){pen=0;continue}pen?g.lineTo(...p):g.moveTo(...p);pen=1}g.stroke()};
    for(let a=0;a<360;a+=30)path(i=>horV(a,i),0,90,3);for(let h=0;h<90;h+=15)path(i=>horV(i,h),0,360,3);
    for(let h=15;h<90;h+=15){const p=pjH(horV(Math.round(view.az/30)*30,h));if(on(p))label(h+'°',...p,{col:'#8fb4b8'})}}
  if(layers.deep)for(const d of deep){if(d.mag>lim+1.4&&!isSel(d))continue;const p=pj(d.v);if(!on(p)||!up(d.v))continue;d.p=p;const r=Math.max(K*d.size*D/60/4*1.0,2.5);if(r>2000)continue;
    if(d.id!=='M45'){const c=d.id==='M42'?'226,150,170':d.type==='gc'?'240,220,180':'190,212,226',a=cl(.2+.5*fade,0,.62)*(d.mag<5?1:.6);g.save();g.translate(...p);if(d.ratio)g.rotate(toward(d.v,[0,0,1])+(d.id==='M31'?-145:0)*D);const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(.35,`rgba(${c},${a*.38})`);q.addColorStop(1,`rgba(${c},0)`);if(d.ratio)g.scale(1,d.ratio);g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()}}
  if(layers.fig||stopHi.length)for(const c of cons){const hi=stopHi.includes(c.id);if(!hi&&!layers.fig)continue;g.beginPath();let n=0;
    for(const l of c.lines)for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i];if(!up(a)||!up(b))continue;const p=pj(a),q=pj(b);if(!p||!q||(!on(p)&&!on(q)))continue;const L=Math.hypot(q[0]-p[0],q[1]-p[1]),k=Math.min(6/L,.3);g.moveTo(mix(p[0],q[0],k),mix(p[1],q[1],k));g.lineTo(mix(q[0],p[0],k),mix(q[1],p[1],k));n++}
    if(n){g.lineWidth=hi?1.7:1;g.strokeStyle=hi?`rgba(255,190,174,${.35+.5*fade})`:`rgba(134,184,196,${.32*fade})`;g.stroke()}}
  // things in the solar system
  const vis=bodies.filter(b=>{b.p=pj(b.v);return b.p&&up(b.v,-.3)});
  for(const b of vis.sort((a,b)=>b.d-a.d)){if(!on(b.p)||(b.body!=='Sun'&&b.body!=='Moon'&&b.mag>lim))continue;b.r=radius(b);
    if(b.body==='Jupiter'&&view.fov<4){const J=A.JupiterMoons(new Date(t-b.d*499e3));for(const m of['io','europa','ganymede','callisto']){const s=J[m],p=pj(norm([b.raw[0]+s.x,b.raw[1]+s.y,b.raw[2]+s.z]));g.fillStyle='#f4ecdc';g.beginPath();g.arc(...p,2,0,7);g.fill();if(Math.hypot(p[0]-b.p[0],p[1]-b.p[1])>b.r+8)label(m[0].toUpperCase()+m.slice(1),p[0],p[1]+15,{al:'center'})}}
    disc(b,...b.p,b.r)}
  if(shower&&!calm)meteors(sec);
  // labels, most important first
  if(sel&&pj(sel.v)&&up(sel.v,-2)){const p=pj(sel.v),r=Math.max(18,(sel.body?radius(BY(sel.body)):0)+9,sel.kind==='deep'?Math.min(K*sel.size*D/60/4,140)+8:0);if(sel.kind!=='con'&&!sel.free){g.strokeStyle='#ffb09c';g.lineWidth=1.8;for(let i=0;i<4;i++){g.beginPath();g.arc(...p,r,i*Math.PI/2+.35,(i+1)*Math.PI/2-.35);g.stroke()}label(sel.name,...p,{dx:r+6,size:15,force:1,col:'#ffd3c7'})}}
  for(let a=0;a<360;a+=45){const p=pjH(horV(a,-1.6));if(on(p))label(['North','North-east','East','South-east','South','South-west','West','North-west'][a/45],...p,{al:'center',size:a%90?14:17,it:1,col:a%90?'#9dbbbd':'#e6efec'})}
  if(layers.names)for(const b of vis)if(on(b.p)&&(b.mag<Math.min(lim,5.2)||zoom>2.5)&&!isSel(b)&&b.r)label(b.name.replace('The ',''),...b.p,{dx:b.r+7,size:14,col:'#fff1dc'});
  const hiC=c=>stopHi.includes(c.id);
  if((layers.con&&fade>.05)||stopHi.length)for(const c of[...cons].sort((a,b)=>hiC(b)-hiC(a))){if(!layers.con&&!hiC(c))continue;const p=pj(c.v);if(on(p)&&up(c.v,2)&&(view.fov<120||c.rank))label(c.name,...p,{al:'center',it:1,size:hiC(c)?19:15,col:hiC(c)?'#ffc9bb':`rgba(150,190,200,${.35+.5*fade})`})}
  if(layers.names){const ml=Math.min(1.3+zoom*1.25,lim);for(const s of stars){if(s.mag>ml)break;if(!s.proper&&(zoom<2.6||!greek[s.short[0]]))continue;const p=pj(s.v);if(on(p)&&up(s.v)&&!isSel(s))label(s.proper||(greek[s.short[0]]?s.short:''),...p,{col:'#c4d6d6'})}}
  if(layers.deep&&layers.names)for(const d of deep)if(d.p&&(d.mag<3.6+zoom*1.6&&d.mag<lim+1.4)&&on(d.p=pj(d.v))&&up(d.v)&&!isSel(d))label(zoom>1||!d.alt?d.name:d.alt,...d.p,{col:'#b2ccd6',dx:12})}
const isSel=o=>sel&&(sel===o||sel.src===o);
let mets=[];
function meteors(sec){if(Math.random()<.018&&mets.length<3){const a=Math.random()*7,d=.2+Math.random()*.5;mets.push({s:sec,a,d,l:.1+Math.random()*.16})}
  const n=shower.v,e1=norm([-n[1],n[0],0]),e2=[n[1]*e1[2]-n[2]*e1[1],n[2]*e1[0]-n[0]*e1[2],n[0]*e1[1]-n[1]*e1[0]],at=(m,d)=>norm(n.map((x,i)=>x*Math.cos(d)+(e1[i]*Math.cos(m.a)+e2[i]*Math.sin(m.a))*Math.sin(d)));
  mets=mets.filter(m=>sec-m.s<.7);for(const m of mets){const f=(sec-m.s)/.7,h=at(m,m.d+m.l*f),b=at(m,m.d+m.l*Math.max(0,f-.5));if(!up(h))continue;const p=pj(h),q=pj(b);if(!p||!q)continue;const l=g.createLinearGradient(...q,...p);l.addColorStop(0,'#dff5ff00');l.addColorStop(1,`rgba(240,250,255,${1-f*f})`);g.strokeStyle=l;g.lineWidth=2;g.beginPath();g.moveTo(...q);g.lineTo(...p);g.stroke()}}

// ---------- movement ----------
const smooth=x=>x*x*x*(x*(x*6-15)+10);
function fly(o,fov,to=t,ms=2600){ // o: object to end centred on, at time `to`
  const h=o.az!=null?o:altAt(o,to);follow=null;
  const target=()=>o.az!=null?o:h,d=Math.hypot(wrap(h.az-view.az)*Math.cos(h.alt*D),h.alt-view.alt);
  if(Math.abs(to-t)>6e4)mode='pause';
  flight={s:performance.now(),ms:calm?1:ms*cl(.6+d/110,.6,1.4),a:{...view},b:{az:target().az,alt:cl(target().alt,-3,90),fov},t0:t,t1:to,lift:cl(d/70,0,.55),end:()=>{if(o.az==null)follow=o}};
  dome(false)}
function step(now){
  if(flight){const f=cl((now-flight.s)/flight.ms,0,1),e=smooth(f),{a,b}=flight;view.az=a.az+wrap(b.az-a.az)*e;view.alt=mix(a.alt,b.alt,e);view.fov=Math.exp(mix(Math.log(a.fov),Math.log(b.fov),e)+Math.sin(Math.PI*e)*flight.lift*(calm?0:1));view.fov=Math.min(view.fov,200);if(flight.t1!==flight.t0)t=mix(flight.t0,flight.t1,e);if(f===1){const q=flight;flight=null;q.end()}}
  R=rotAt(t);calcBodies(t);sunAlt=aa(mul(R,BY('Sun').v)).alt;
  if(follow&&!flight){const h=aa(mul(R,follow.body?BY(follow.body).v:follow.v));view.az=h.az;view.alt=cl(h.alt,-3,90)}
  if(sel?.body)sel.v=BY(sel.body).v}
let last=0,uiT=0;
function frame(now){requestAnimationFrame(frame);if(document.hidden)return;
  const dt=Math.min(100,now-last);last=now;
  if(mode==='live')t=Date.now();else if(mode==='play'&&!flight){t+=dt*600;if(t>night.to){t=night.to;setMode('pause')}}
  ease=calm?1:1-Math.exp(-dt/160);step(now);basis();if(gl)drawGL(now/1000);drawOver(now/1000);
  if(tour)tick(dt);
  if(now-uiT>120){uiT=now;if(document.activeElement!==$('time')||mode!=='pause'||flight)$('time').value=t;$('time').setAttribute('aria-valuetext',hm(t));$('when').textContent=`${W>760?dm(t):fmt(t,{weekday:'short',day:'numeric',month:'short'})}, ${hm(t)}${mode==='live'?', live':''}`}}
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);for(const c of[$('gl'),cv]){c.width=W*dpr;c.height=H*dpr}cx=cy=0;hours()}
function setMode(m){mode=m;$('play').setAttribute('aria-pressed',m==='play');$('play').textContent=m==='play'?'Pause the night':'Play the night'}
function dome(on){$('dome').setAttribute('aria-pressed',on)}

// ---------- words ----------
const DIR=['north','north-east','east','south-east','south','south-west','west','north-west'],dir=az=>DIR[Math.round(az/45)%8];
const high=a=>a<12?'very low':a<25?'low':a<40?'a third of the way up':a<58?'about halfway up':a<74?'high up':'almost overhead';
const place3=h=>h.alt>74?'Almost overhead':`${high(h.alt)[0].toUpperCase()+high(h.alt).slice(1)} in the ${dir(h.az)}`;
const fists=a=>{if(a<7)return'half a fist above the horizon';const n=Math.round(a/10);return`${n} ${n>1?'fists':'fist'} above the horizon`};
function nextRise(o,from){let was=altAt(o,from).alt;for(let m=from+6e5;m<from+DAY;m+=6e5){const a=altAt(o,m).alt;if(was<=0&&a>0)return m;was=a}return 0}
const phase=()=>{const p=A.MoonPhase(new Date(t));return p<4||p>356?'New Moon':p<86?'Waxing crescent':p<94?'First quarter':p<176?'Waxing gibbous':p<184?'Full Moon':p<266?'Waning gibbous':p<274?'Last quarter':'Waning crescent'};
const lm=au=>{const m=au*499.005/60;return m<90?`${Math.round(m)} minutes`:`${(m/60).toFixed(1)} hours`};

// ---------- tour ----------
let route=[];
function build(){
  const T0=mode==='live'?t:Math.min(night.dusk+HR*.75,(night.dusk+night.dawn)/2),end=Math.min(night.dawn,T0+5*HR),pool=[];night.T0=T0;if(night.bright){route=[];return}
  const when=(o,min,win=end)=>{let best=null;for(let m=T0;m<=win+1;m+=HR/2){const h=altAt(o,m);if(h.alt>=min)return{m,h};if(!best||h.alt>best.h.alt)best={m,h}}return best&&best.h.alt>=min*.85?best:null};
  const add=(s,o,min)=>{const w=when(o,min);if(w)pool.push({...s,o,m:w.m,h:w.h,score:s.w+Math.min(w.h.alt,50)/22-(w.m-T0)/HR*.3})};
  calcBodies(T0);
  add({id:'The Moon',type:'moon',w:20,fov:16,con:[],eye:'Naked eye, or binoculars for craters'},{body:'Moon'},12);
  for(const[b,w]of[['Venus',19],['Jupiter',18],['Saturn',16],['Mars',15],['Mercury',11]])if(BY(b).mag<2.2)add({id:b,type:'planet',w,fov:30,con:[],eye:b==='Mercury'?'Naked eye, just':'Naked eye'},{body:b},b==='Mercury'?6:14);
  const l=new Date(T0),y=l.getUTCFullYear();
  for(const[n,[mo,d],r,z,par]of SHOWERS){const k=(T0-Date.UTC(y,mo-1,d,22))/DAY;if(Math.abs(k)<=1.6)add({id:n+' meteor shower',type:'shower',w:15,fov:95,con:[],eye:'Naked eye',n,z,par,peak:Math.abs(k)<.75},{v:vec(...r)},8)}
  for(const s of STOPS)add({...s,type:'star'},{v:vec(...s.at)},s.fov>50?22:s.id==='Sirius'?15:24);
  const take=(k,n)=>pool.filter(s=>s.type===k).sort((a,b)=>b.score-a.score).slice(0,n);
  const pl=take('planet',3),sp=[...take('moon',1),...pl,...take('shower',1)];route=[...sp,...take('star',10-sp.length)];
  // by time, then walk to the nearest neighbour within each half hour
  const out=[],left=[...route];let cur=null;while(left.length){const m0=Math.min(...left.map(s=>s.m)),c=left.filter(s=>s.m===m0);c.sort((a,b)=>cur?sep(cur.h,a.h)-sep(cur.h,b.h):b.score-a.score);cur=c[0];out.push(cur);left.splice(left.indexOf(cur),1)}
  route=out}
const sep=(a,b)=>Math.acos(cl(dot(horV(a.az,a.alt),horV(b.az,b.alt)),-1,1));
function planetsTonight(){const out=[];for(const b of['Venus','Jupiter','Saturn','Mars','Mercury']){const up=[];for(let m=night.set+HR/2;m<=night.rise-HR/2;m+=HR/3){const s=sunAt(m),h=altAt({body:b},m);if(s<(b==='Mercury'?-6:-7)&&h.alt>(b==='Mercury'?5:10))up.push(m)}
  if(!up.length)continue;const mid=(night.set+night.rise)/2,a=up[0],z=up[up.length-1];out.push(`${b} ${a<night.set+3*HR?(z>night.rise-3*HR?'all night':z<mid?'in the evening':'until '+hm(z)):a>night.rise-4*HR?'before dawn':'from '+hm(a)}`)}return out}
const para=s=>s.split('\n\n').map(p=>`<p>${esc(p)}</p>`).join('');
const dl=r=>`<dl>${r.filter(x=>x[1]).map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;
function show(title,where,html,acts,say){$('card').hidden=false;$('ct').textContent=title;$('where').textContent=where;$('where').hidden=!where;$('body').innerHTML=html;$('body').scrollTop=0;$('acts').innerHTML='';
  for(const[l,f,c,p]of acts){const b=document.createElement('button');b.textContent=l;b.className=c||'';b.onclick=f;if(p!=null)b.setAttribute('aria-pressed',p);$('acts').append(b)}
  $('live').textContent=say||title}
function intro(){
  stopTour();sel=null;follow=null;stopHi=[];$('prog').hidden=true;
  $('title').textContent=(isTonight()?'Tonight over ':'The sky over ')+(place.custom?'your spot':place.n);
  calcBodies(night.T0);const m=BY('Moon'),lit=Math.round(m.lit*100),rs=k=>{const r=A.SearchRiseSet('Moon',obs,k,new Date(night.set),1);return r&&+r.date<night.rise?+r.date:0},mr=rs(1),ms=rs(-1),mUp=altAt({body:'Moon'},night.set).alt>0;
  const moon=`${phase()}, ${lit}% lit, ${mUp?(ms?'sets '+hm(ms):'up all night'):mr?'rises '+hm(mr):'not up tonight'}`,pl=planetsTonight();
  show(isTonight()?'What’s up tonight':'What’s up on '+fmt(night.set,{day:'numeric',month:'long'}),'',
   dl([['Sunset',night.real?hm(night.set):'None today'],['Fully dark',night.full?'from '+hm(night.full):'Never quite'],['Moon',moon],['Planets',pl.join(', ')||'None easy to see']])+
   `<p>${!route.length?'The Sun stays too close to the horizon, or above it, for stars to show on this night. Pick another date under Place and date to see a dark sky.':route.length+' sights, picked for this place and night. The tour moves through the evening, so you see each one when it’s well placed.'}</p>`,
   route.length?[['Start the tour',()=>startTour(0),'go'],['Explore on my own',()=>{$('card').hidden=true}]]:[['Explore the sky',()=>{$('card').hidden=true},'go']]);
  const f=route[0];if(f)fly({az:f.h.az,alt:cl(f.h.alt*.8,24,60)},W>760?82:72,t,1)}
function facts(s){const b=s.o.body&&BY(s.o.body);return{alt:s.h.alt,lat:place.lat,...(b?{km:Math.round(b.d*149.5979),lm:lm(b.d),lit:Math.round(b.lit*100),tilt:Math.abs(b.tilt||0).toFixed(0)}:{})}}
function words(s){bodyT=0;calcBodies(s.m);
  if(s.type==='planet')return PLANET_TXT[s.id](facts(s));
  const m=BY('Moon'),lit=Math.round(m.lit*100);
  if(s.type==='star')return(typeof s.txt==='function'?s.txt(facts(s)):s.txt)+(/dark|Binoc|Large Mag/.test(s.eye+s.id)&&lit>50&&altAt({body:'Moon'},s.m).alt>5?'\n\nTonight’s bright Moon will make this one harder to see. Try again in a week or two, when the evenings are darker.':'');
  if(s.type==='moon'){const q=A.MoonPhase(new Date(s.m)),tg=q<176?180:q>184?0:null,nx=tg==null?null:A.SearchMoonPhase(tg,new Date(s.m),35);
    return`${lit}% of the face we see is in sunlight, and it is ${Math.round(m.d*A.KM_PER_AU/1000)*1000>0?(Math.round(m.d*A.KM_PER_AU/1000)*1000).toLocaleString('en-GB'):''} kilometres away. ${nx?`${tg?'Full':'New'} Moon is on ${fmt(+nx.date,{day:'numeric',month:'long'})}.`:'It is full, so it lights the landscape all night.'}\n\nThe dark patches are plains of old lava. ${lit<93?'For craters, look along the line between light and dark, where the shadows are longest.':'With the Sun shining almost straight down on it there are few shadows, so look for the bright rays around the crater Tycho.'}${lit>60?' Its glare hides the fainter stars, so look away from it for those.':''}`}
  const mu=altAt({body:'Moon'},s.m).alt>0&&m.lit>.4;
  return`${s.peak?`The ${s.n} are around their peak tonight.`:`The ${s.n} are active, within a day or two of their peak.`} At their best, in a perfectly dark sky, they give about ${s.z} meteors an hour. Expect fewer${mu?', especially with the bright Moon in the sky':''}.\n\nThe meteors seem to stream from this point, but can flash anywhere. Each one is a speck of dust from ${s.par}, burning up high in the air. Lie back, get comfortable and give it half an hour.`}
function startTour(i){tour={i:-1,play:!calm,el:0,dur:1};inTour=true;goStop(i)}
function goStop(i){
  if(i>=route.length){finish();return}
  const s=route[i];Object.assign(tour,{i,el:0});shower=s.type==='shower'?{v:s.o.v}:null;mets=[];
  stopHi=s.con;const txt=words(s);bodyT=0;calcBodies(t);
  const src=s.type==='star'?[...deep,...stars.slice(0,300)].find(o=>dot(o.v,s.o.v)>Math.cos((o.kind==='deep'?.3:.12)*D)):null;
  sel=s.o.body?{...BY(s.o.body),name:s.id,src:BY(s.o.body)}:src?{...src,name:src.kind==='deep'?s.id:src.name,src}:s.type==='shower'?{v:s.o.v,name:'Meteors appear to come from here'}:null;
  tour.dur=(txt.split(/\s+/).length/2.7+7)*1000;
  setMode('pause');fly(s.o,Math.min(s.fov*(W>760?1:1.05),120),s.m,2900);
  tour.txt=txt;paint(true);speak(`${s.id}. ${place3(s.h)}. ${txt}`)}
function paint(fresh){const i=tour.i,s=route[i],b=$('body').scrollTop;
  $('prog').hidden=false;$('prog').innerHTML=route.map((r,j)=>`<button aria-label="${esc(r.id)}" title="${esc(r.id)}"${j===i?' aria-current="step"':''}><i><b style="width:${j<i?100:0}%"></b></i></button>`).join('');[...$('prog').children].forEach((x,j)=>x.onclick=()=>goStop(j));
  show(s.id,`${place3(s.h)} at ${hm(s.m)}`,para(tour.txt)+dl([['See it with',s.eye],['Height',s.h.alt>74?'Straight up':fists(s.h.alt)+', at arm’s length']]),
   [['Back',()=>i?goStop(i-1):intro()],[tour.play?'Pause':'Play',()=>{tour.play=!tour.play;if(window.speechSynthesis)tour.play?speechSynthesis.resume():speechSynthesis.pause();paint()}],...(canSpeak()?[['Voice',()=>{voice=!voice;store.set();voice?speak(tour.txt):hush();paint()},'',voice]]:[]),[i===route.length-1?'Finish':'Next',()=>goStop(i+1),'go']],
   fresh?`${s.id}. ${place3(s.h)}. ${tour.txt}`:' ');if(!fresh)$('body').scrollTop=b}
function finish(){hush();tour=null;inTour=false;shower=null;sel=null;stopHi=[];$('prog').hidden=true;
  show('The sky is yours','',`<p>That’s the tour. Outside, give your eyes twenty minutes away from bright lights and screens and you’ll see far more.</p><p>Here, tap anything to find out what it is, or play the night to watch the sky turn.</p>`,[['Explore on my own',()=>{$('card').hidden=true},'go'],['Tour again',()=>startTour(0)]]);
  fly({az:view.az,alt:50},100)}
function stopTour(){hush();tour=null;inTour=false;shower=null;$('prog').hidden=true}
function tick(dt){if(!tour.play||flight)return;tour.el+=dt;const talk=voice&&window.speechSynthesis?.speaking;const f=cl(tour.el/tour.dur,0,1),b=$('prog').children[tour.i]?.querySelector('b');if(b)b.style.width=f*100+'%';if(f>=1&&!talk)goStop(tour.i+1)}
function canSpeak(){return'speechSynthesis'in window&&speechSynthesis.getVoices().length>0}
function hush(){try{speechSynthesis.cancel()}catch{}}
function speak(s){hush();if(!voice||!canSpeak())return;const u=new SpeechSynthesisUtterance(s.replace(/°/g,' degrees'));u.rate=.95;u.lang='en-GB';speechSynthesis.speak(u)}
function pauseTour(){if(tour?.play){tour.play=false;if(window.speechSynthesis)speechSynthesis.pause();paint()}}

// ---------- one object ----------
const conAt=v=>{const e=A.EquatorFromVector(new A.Vector(...v,A.MakeTime(new Date(t))));return A.Constellation(e.ra,e.dec).name};
function info(o,move){
  const back=tour?{...tour}:null;if(tour){pauseTour();tour=null;$('prog').hidden=true}
  sel=o;stopHi=o.kind==='con'?[o.id]:[];const h=altAt(o,t),rise=h.alt<=0?nextRise(o,t):0;
  const rows=[],b=o.body&&BY(o.body);
  if(o.kind==='star')rows.push(['What',`${o.bv<0?'Blue-white':o.bv<.3?'White':o.bv<.6?'Yellow-white':o.bv<.9?'Yellow':o.bv<1.4?'Orange':'Red-orange'} star`]);
  if(o.kind==='deep')rows.push(['What',KIND[o.type]||'']);
  if(o.kind==='con')rows.push(['Meaning',o.en]);else rows.push(['In',conAt(b?b.v:o.v)]);
  if(o.mag!=null)rows.push(['Brightness',`Magnitude ${o.mag.toFixed(1)}, ${o.mag<1.5?'very easy to see':o.mag<3.5?'easy to see':o.mag<5?'needs a dark sky':o.mag<6.2?'only just visible in a dark sky':'needs binoculars or a telescope'}`]);
  if(b){rows.push(['Distance',o.body==='Moon'?`${(Math.round(b.d*A.KM_PER_AU/100)*100).toLocaleString('en-GB')} km`:`${Math.round(b.d*149.5979).toLocaleString('en-GB')} million km, ${lm(b.d)} by light`]);if(o.body==='Moon')rows.push(['Phase',`${phase()}, ${Math.round(b.lit*100)}% lit`])}
  if(h.alt>0)rows.push(['Height',`${Math.round(h.alt)}°, ${fists(h.alt)}`]);
  show(o.name,h.alt>0?`${place3(h)} at ${hm(t)}`:rise?`Below the horizon, rises at ${hm(rise)}`:'Never rises from here today',dl(rows),
   [...(h.alt<=0&&rise?[['Go to when it’s up',()=>{let m=rise,top=rise;for(let i=0;i<30&&altAt(o,m).alt<20;i++){m+=6e5;if(altAt(o,m).alt>altAt(o,top).alt)top=m}if(altAt(o,m).alt<20)m=top;if(m>night.to||m<night.from){setNight(night.anchor+Math.floor((m-night.anchor)/DAY)*DAY);$('date').value=iso(night.set)}flyObj(o,m);setTimeout(()=>{if(sel===o)info(o)},calm?50:3800)},'go']]:h.alt>0?[['Zoom in',()=>{setMode(mode);fly(o,o.kind==='con'?view.fov*.6:b&&o.body!=='Moon'&&view.fov<9?(o.body==='Jupiter'?.35:.06):Math.max(o.kind==='planet'?(o.body==='Moon'?1.2:.06):2,view.fov*.25))},'go']]:[]),
    ...(back?[['Back to the tour',()=>startTour(back.i)]]:route.length?[['Tour',()=>startTour(0)]]:[]),['Close',()=>{sel=null;stopHi=[];$('card').hidden=true}]]);
  if(move&&h.alt>0)flyObj(o,t)}
const flyObj=(o,m)=>fly(o,o.kind==='con'?48:o.kind==='deep'?cl(o.size/60*8,6,30):Math.min(view.fov,38),m);
function pick(x,y){let best=null,bs=30;const l=limit(),tryIt=(o,p,r,bias)=>{if(!p)return;const d=Math.hypot(p[0]-x,p[1]-y)-r,s=d+bias;if(d<20&&s<bs){bs=s;best=o}};
  for(const b of bodies)if(up(b.v,-.3)&&(b.mag<l||b.body==='Moon'))tryIt(b,pj(b.v),Math.min(b.r||0,400),-6);
  for(const s of stars){if(s.mag>l)break;const q=mul(MV,s.v);if(q[2]<-.6)continue;const p=pv(q);if(p&&Math.abs(p[0]-x)<22&&Math.abs(p[1]-y)<22&&up(s.v))tryIt(s,p,0,s.mag*2)}
  if(layers.deep)for(const d of deep)if(d.mag<l+1.4&&up(d.v))tryIt(d,pj(d.v),cl(K*d.size*D/60/8,0,40),4);
  if(best)info(best);else if(!tour&&sel){sel=null;stopHi=[];$('card').hidden=true}}

// ---------- input ----------
const pts=new Map;let moved=0,pinch=0;
const hold=()=>{flight&&(t=flight.t1);flight=null;follow=null;dome(false);pauseTour()};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1)moved=0;pinch=0;closePops()});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];
  if(pts.size===1){moved+=Math.abs(dx)+Math.abs(dy);if(moved<6){return}if(flight||follow||tour?.play)hold();pan(dx,dy)}
  p[0]=e.clientX;p[1]=e.clientY;
  if(pts.size===2){moved=99;const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoomBy(pinch/d);pinch=d}});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(!pts.delete(e.pointerId))return;pinch=0;if(n==='pointerup'&&moved<6&&!pts.size)pick(e.clientX,e.clientY)});
function pan(dx,dy){const s=2/K/D;view.az=(view.az-dx*s/Math.max(.25,Math.cos(view.alt*D))+360)%360;view.alt=cl(view.alt+dy*s,-5,90)}
function zoomBy(f){if(flight)return;pauseTour();view.fov=cl(view.fov*f,.03,200);if(view.fov<178)dome(false)}
cv.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(cl(e.deltaY,-120,120)*.0022))},{passive:false});
cv.addEventListener('keydown',e=>{const k={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]}[e.key];if(k){hold();pan(...k)}else if('+='.includes(e.key))zoomBy(.8);else if(e.key==='-')zoomBy(1.25);else return;e.preventDefault()});
const POPS=['find','place','show'];
function closePops(x){for(const p of POPS)if(p!==x){$('p'+p).hidden=true;$('b'+p).setAttribute('aria-expanded',false)}}
for(const p of POPS)$('b'+p).onclick=()=>{closePops(p);const h=$('p'+p).hidden=!$('p'+p).hidden;$('b'+p).setAttribute('aria-expanded',!h);if(!h&&p==='find'){$('q').focus();find()}};
addEventListener('keydown',e=>{if(e.key==='Escape')closePops()});
$('play').onclick=()=>{if(tour)stopTour(),$('card').hidden=true;if(mode!=='play'&&t>=night.to-6e4)t=night.from;follow=null;setMode(mode==='play'?'pause':'play')};
$('now').onclick=()=>{flight=null;if(tour){stopTour();$('card').hidden=true}if(!isTonight()){setNight(tonight());$('date').value=iso(night.set);build()}t=Date.now();setMode('live')};
$('time').oninput=e=>{if(flight)flight=null;pauseTour();setMode('pause');t=+e.target.value};
$('dome').onclick=()=>{const on=$('dome').getAttribute('aria-pressed')!=='true';if(tour)stopTour();$('card').hidden=true;fly({az:180,alt:on?90:28},on?198:85);dome(on)};
$('city').innerHTML=CITIES.map(c=>`<option>${esc(c.n)}</option>`).join('')+'<option value="Custom" hidden>Custom spot</option>';
$('city').onchange=e=>setPlace(CITIES.find(c=>c.n===e.target.value),pickedDay());
const pickedDay=()=>isTonight()?undefined:night.anchor;
for(const i of['lat','lon'])$(i).onchange=()=>{const a=parseFloat($('lat').value),o=parseFloat($('lon').value);if(!(Math.abs(a)<=89&&Math.abs(o)<=180)){$('lat').value=place.lat;$('lon').value=place.lon;return}
  const v=vec(o,a),n=CITIES.map(c=>[dot(v,vec(c.lon,c.lat)),c]).sort((x,y)=>y[0]-x[0])[0],z=Math.round(o/15);
  setPlace({n:'Custom',custom:1,lat:a,lon:o,tz:n[0]>Math.cos(3*D)?n[1].tz:z?`Etc/GMT${z>0?'-':'+'}${Math.abs(z)}`:'UTC'},pickedDay())};
$('date').onchange=e=>{const[y,m,d]=e.target.value.split('-').map(Number);if(!d||y<1900||y>2100)return;setPlace(place,Date.UTC(y,m-1,d,12)-place.lon/15*HR)};
$('today').onclick=()=>setPlace(place);
$('dark').value=limBase;if(!$('dark').value)$('dark').value=limBase=6.6;$('dark').onchange=e=>{limBase=+e.target.value;store.set()};
$('layers').innerHTML=LAYERS.map(([k,n])=>`<label class="chk"><input type="checkbox" id="l-${k}"${layers[k]?' checked':''}>${n}</label>`).join('');
for(const[k]of LAYERS)$('l-'+k).onchange=e=>{layers[k]=e.target.checked;store.set()};
let index=[];const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function find(){const q=plain($('q').value.trim()),hit=q?index.map(o=>[o.keys.reduce((s,k)=>k===q?0:k.startsWith(q)?Math.min(s,1):k.includes(q)?Math.min(s,2):s,9),o]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]||a[1].o.rank0-b[1].o.rank0).slice(0,8).map(x=>x[1]):index.slice(0,7).filter(x=>x.o.body!=='Sun');
  $('hits').innerHTML=hit.length?'':'<p>Nothing by that name. Try a planet, a bright star or a constellation.</p>';
  for(const{o,type}of hit){const b=document.createElement('button'),s=document.createElement('span');b.append(o.name,s);s.textContent=altAt(o,t).alt>0?type:type+', below horizon';b.onclick=()=>{closePops();info(o,true)};$('hits').append(b)}}
$('q').oninput=find;$('q').onkeydown=e=>{if(e.key==='Enter')$('hits').querySelector('button')?.click()};
addEventListener('resize',resize);

// ---------- start ----------
const load=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()});
(async()=>{try{
  const img=new Image;img.src='milkyway.jpg';
  const[s,c,d]=await Promise.all([load('stars.json'),load('constellations.json'),load('deepsky.json'),img.decode()]);mwImg=img;
  cons=c.map(x=>({kind:'con',id:x.id,name:x.n,en:x.en,v:vec(...x.p),lines:x.l.map(l=>l.map(p=>vec(...p))),rank0:20}));
  const big=new Set('Ori,UMa,Cas,Leo,Sco,Cyg,Tau,Gem,Peg,And,Cen,Cru,Boo,Vir,Sgr,Aql,Aur,CMa,Car,Per'.split(','));cons.forEach(x=>x.rank=big.has(x.id));
  stars=s.map(([ra,de,mag,bv,n,ds,con])=>{const g0=greek[ds[0]]?greek[ds[0]]+(ds.slice(1)?' '+ds.slice(1):''):ds,col=rgb(bv);return{kind:'star',v:vec(ra,de),mag,bv,rgb:col,css:`rgb(${col.map(x=>Math.round(x*255))})`,proper:n,short:ds,name:n||(g0?`${g0}, ${conName(con)}`:`Star in ${conName(con)||'the sky'}`),rank0:mag}});
  deep=[...d.map(([id,alt,type,mag,dim,ra,de])=>({id,alt,type,mag,dim,ra,de})),{id:'LMC',alt:'Large Magellanic Cloud',type:'i',mag:.9,dim:'500x420',ra:80.9,de:-69.75},{id:'SMC',alt:'Small Magellanic Cloud',type:'i',mag:2.7,dim:'260x160',ra:13.2,de:-72.8},{id:'Double',alt:'Double Cluster',type:'oc',mag:3.7,dim:'60',ra:35,de:57.13},{id:'Omega Centauri',alt:'Omega Centauri',type:'gc',mag:3.9,dim:'50',ra:201.7,de:-47.48},{id:'47 Tucanae',alt:'47 Tucanae',type:'gc',mag:4.1,dim:'40',ra:6.02,de:-72.08}]
    .map(o=>{const[a,b]=String(o.dim).split('x').map(Number);return{...o,kind:'deep',name:o.id[0]==='M'&&o.alt?`${o.id}, ${o.alt==='Andromeda'?'Andromeda Galaxy':o.alt}`:o.alt||o.id,v:vec(o.ra,o.de),size:a||10,ratio:b&&b<a?b/a:0,rank0:10+o.mag}});
  obs=new A.Observer(0,0,0);calcBodies(Date.now());bodies.forEach((b,i)=>b.rank0=-9+i);
  index=[...bodies.map(o=>({o,type:'Solar system',keys:[plain(o.body),plain(o.name)]})),...cons.map(o=>({o,type:'Constellation',keys:[plain(o.name),plain(o.en)]})),...stars.filter(o=>o.proper).map(o=>({o,type:'Star',keys:[plain(o.proper)]})),...deep.map(o=>({o,type:'Deep sky',keys:[plain(o.id),plain(o.alt||o.id),plain(o.name)]}))];
  const hit=index.find(x=>x.o.id==='LMC');hit.keys.push('magellanic');
  if(gl)initGL();else $('gl').hidden=true;
  $('gl').addEventListener('webglcontextlost',e=>e.preventDefault());$('gl').addEventListener('webglcontextrestored',initGL);
  resize();const p=saved.v===2&&saved.place;setPlace(p&&isFinite(p.lat)&&isFinite(p.lon)&&p.tz?p:CITIES.find(c=>c.n==='Belfast'));setMode(mode);
  $('msg').hidden=true;if(window.speechSynthesis)speechSynthesis.getVoices();
  requestAnimationFrame(n=>{last=n;frame(n)});
}catch(e){console.error(e);$('msg').textContent='The star catalogue didn’t load. Check your connection and reload the page.'}})();
window.__sky={view,get route(){return route},get night(){return night},get t(){return t},altAt,go:goStop,start:startTour,info,find:n=>index.find(x=>x.keys.includes(n)).o,setPlace,CITIES};
}
