/* 새해 첫 배달 · 세계: 지형, 집, 캐릭터, 빛, 소리 */
'use strict';
const T=window.THREE, $=id=>document.getElementById(id);
const V=(x,y,z)=>new T.Vector3(x,y,z), {sin,cos,hypot,PI,min,max,abs,random}=Math;
const clamp=(v,a,b)=>min(b,max(a,v)), lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+random()*(b-a);
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const angd=(a,b)=>{let d=(b-a)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return d};
let seed=7;const sr=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a)};

/* 작은 별처럼 살짝 둥글게 휘는 땅 + 털 같은 테두리 빛 */
const BEND=.0011;
{const bend=`bp=modelMatrix*bp;vec2 bd=bp.xz-cameraPosition.xz;bp.y-=${BEND}*dot(bd,bd);vec4 mvPosition=viewMatrix*bp;`;
 for(const s of ['lambert','basic'])T.ShaderLib[s].vertexShader=T.ShaderLib[s].vertexShader.replace('#include <project_vertex>',
  `vec4 bp=vec4(transformed,1.);
#ifdef USE_INSTANCING
bp=instanceMatrix*bp;
#endif
${bend}gl_Position=projectionMatrix*mvPosition;`);
 T.ShaderLib.sprite.vertexShader=T.ShaderLib.sprite.vertexShader.replace('vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );','vec4 bp=vec4(0.,0.,0.,1.);'+bend);
 T.ShaderLib.lambert.fragmentShader=T.ShaderLib.lambert.fragmentShader.replace('#include <opaque_fragment>',
  `#ifdef USE_COLOR
float rimv=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.6);outgoingLight+=(diffuseColor.rgb*.75+.06)*rimv*.5;
#endif
#include <opaque_fragment>`)}

const cv=$('c');
const R=new T.WebGLRenderer({canvas:cv,antialias:true,stencil:true,powerPreference:'high-performance'});
let DPR=min(devicePixelRatio||1,matchMedia('(pointer:coarse)').matches?1.75:2);
R.setPixelRatio(DPR);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();scene.fog=new T.Fog('#b3b5dd',34,105);
const cam=new T.PerspectiveCamera(45,1,.1,400);
const hemi=new T.HemisphereLight('#fff','#99a',2);scene.add(hemi);
const sun=new T.DirectionalLight('#fff',2);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:90});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);

const MAT=new T.MeshLambertMaterial({vertexColors:true}), LIT=new T.MeshBasicMaterial({vertexColors:true});

/* ── 모양 반죽: 여러 도형을 한 덩어리로 합친다 ── */
const geoC={},colC={};
const geo=(k,f)=>geoC[k]||(geoC[k]=(g=>{g=g.index?g.toNonIndexed():g;return g})(f()));
const col=h=>colC[h]||(colC[h]=new T.Color(h));
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_n=new T.Matrix3();
function rbox(w,h,d,r){const g=new T.BoxGeometry(2,2,2,6,6,6).toNonIndexed(),p=g.attributes.position,n=g.attributes.normal,H=[w/2,h/2,d/2];r=min(r,...H);
 const f=(u,i)=>{const a=abs(u),s=u<0?-1:1;return a>.9?s*H[i]:a>.6?s*(H[i]-.3*r):a>.3?s*(H[i]-r):0};
 for(let i=0;i<p.count;i++){const q=[f(p.getX(i),0),f(p.getY(i),1),f(p.getZ(i),2)],c=q.map((v,j)=>clamp(v,-(H[j]-r),H[j]-r));
  _v.set(q[0]-c[0],q[1]-c[1],q[2]-c[2]).normalize();n.setXYZ(i,_v.x,_v.y,_v.z);p.setXYZ(i,c[0]+_v.x*r,c[1]+_v.y*r,c[2]+_v.z*r)}return g}
class Kit{
 constructor(){this.p=[];this.n=[];this.c=[];this.b=new T.Matrix4()}
 at(x,y,z,ry=0,s=1){this.b.compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),V(s,s,s));return this}
 add(g,c,at,sc,rot){const[x,y,z]=at||[0,0,0],[sx,sy,sz]=sc||[1,1,1],[rx,ry,rz]=rot||[0,0,0];
  _m.compose(_v.set(x,y,z).clone(),_q.setFromEuler(_e.set(rx,ry,rz)),V(sx,sy,sz)).premultiply(this.b);_n.getNormalMatrix(_m);
  const P=g.attributes.position,N=g.attributes.normal,C=col(c);
  for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(_m);this.p.push(_v.x,_v.y,_v.z);_v.fromBufferAttribute(N,i).applyMatrix3(_n).normalize();this.n.push(_v.x,_v.y,_v.z);this.c.push(C.r,C.g,C.b)}return this}
 s(r,c,p,sc=[1,1,1],rot,q=18){return this.add(geo('s'+q,()=>new T.SphereGeometry(1,q,max(6,q*.7|0))),c,p,sc.map(v=>v*r),rot)}
 dome(r,c,p,sc=[1,1,1],th=.5){return this.add(geo('d'+th,()=>new T.SphereGeometry(1,24,10,0,2*PI,0,PI*th)),c,p,sc.map(v=>v*r))}
 c_(a,b,h,c,p,rot,q=18){return this.add(geo('c'+[a,b,h,q],()=>new T.CylinderGeometry(a,b,h,q)),c,p,[1,1,1],rot)}
 b_(w,h,d,c,p,r=.08,rot){return this.add(geo('b'+[w,h,d,r],()=>rbox(w,h,d,r)),c,p,[1,1,1],rot)}
 t(r,w,c,p,rot,sc,arc=2*PI){return this.add(geo('t'+[r,w,arc],()=>new T.TorusGeometry(r,w,10,26,arc)),c,p,sc,rot)}
 prism(w,h,d,c,p){return this.add(geo('p'+[w,h,d],()=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return g}),c,p)}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));return g}
 mesh(m=MAT,cast=true){const o=new T.Mesh(this.geo(),m);o.castShadow=cast&&m===MAT;o.receiveShadow=m===MAT;o.frustumCulled=false;return o}
}
const kit=f=>{const k=new Kit();f(k);return k};

/* ── 땅 ── */
const HILL=[0,-58],POND=[27,9],RING=9.5;
const FLAT=[[24,-26,7,14],[-24,-27,5,12],[-32.500,-16,2,6],[-30,8,3,8]];
const edge=(x,z)=>(x/44)**2+((z+18)/52)**2;
const hy=(x,z)=>{let w=ss(6,20,hypot(x,z-2))*ss(11,18,hypot(x-POND[0],z-POND[1]));for(const[a,b,c,d]of FLAT)w*=ss(c,d,hypot(x-a,z-b));
 return 8*(1-ss(8,30,hypot(x-HILL[0],z-HILL[1])))+(sin(x*.11+1)*cos(z*.09)*.45+sin(x*.05-z*.07)*.5)*w+ss(.95,1.7,edge(x,z))*4};
const PATHS=[[[0,15],[0,3]],[[0,2],[-7,1.500],[-15,5],[-25,8]],[[0,2],[8,1.500],[13,5],[17,8]],[[3,-6],[9,-10],[16,-17],[24,-19]],[[-3,-6],[-9,-10],[-16,-16],[-24,-17]],[[0,-8],[.500,-17],[-.800,-28],[.600,-38],[0,-47],[0,-55]],[[-24,-17],[-31,-16]]];
const segd=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);return hypot(x-a[0]-t*dx,z-a[1]-t*dz)};
const pathd=(x,z)=>{let m=99;for(const p of PATHS)for(let i=1;i<p.length;i++)m=min(m,segd(x,z,p[i-1],p[i]));return m};
const canvasTex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
{const S=1536,px=x=>(x+60)/120*S,pz=z=>(z+78)/120*S,u=S/120;
 const tex=canvasTex(S,S,c=>{c.fillStyle='#eff1fb';c.fillRect(0,0,S,S);
  for(let i=0;i<420;i++){const x=sr(0,S),y=sr(0,S),r=sr(20,110),g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,sr()<.5?'#ffffff77':'#d5d9f255');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  c.lineCap=c.lineJoin='round';
  const draw=(w,s)=>{c.lineWidth=w*u;c.strokeStyle=s;for(const p of PATHS){c.beginPath();p.forEach((q,i)=>{const X=px(q[0]),Y=pz(q[1]);if(!i)c.moveTo(X,Y);else if(i<p.length-1)c.quadraticCurveTo(X,Y,px((q[0]+p[i+1][0])/2),pz((q[1]+p[i+1][1])/2));else c.lineTo(X,Y)});c.stroke()}
   c.beginPath();c.arc(px(0),pz(-4),4.7*u,0,7);c.stroke();c.beginPath();c.arc(px(POND[0]),pz(POND[1]),RING*u,0,7);c.stroke();
   c.fillStyle=s;c.beginPath();c.ellipse(px(0),pz(3.500),(5.5+w)*u,(2.6+w/2)*u,0,0,7);c.fill();c.beginPath();c.arc(px(0),pz(-56),(4+w/2)*u,0,7);c.fill();c.beginPath();c.arc(px(-24),pz(-20),(4.5+w/2)*u,0,7);c.fill();c.beginPath();c.arc(px(24),pz(-20),(3+w/2)*u,0,7);c.fill()};
  [[3.9,'#ebebf8'],[3.6,'#e6e4f2'],[3.3,'#e4deeb'],[3,'#e5dbe4'],[2.7,'#e8dadd'],[2.3,'#ead9d2']].forEach(a=>draw(...a));
  for(let i=0;i<900;i++){const x=sr(-45,45),z=sr(-60,20);if(pathd(x,z)<1){c.fillStyle=sr()<.5?'#d9c3bb88':'#f6ebe5aa';c.beginPath();c.ellipse(px(x),pz(z),sr(1.5,5),sr(1,3),sr(0,3),0,7);c.fill()}}
  c.setLineDash([12,16]);c.lineWidth=3;c.strokeStyle='#ffffffcc';c.beginPath();c.arc(px(POND[0]),pz(POND[1]),RING*u,0,7);c.stroke()});
 const g=new T.PlaneGeometry(230,230,170,170);g.rotateX(-PI/2);g.translate(0,0,-18);const p=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,hy(x,z));uv.setXY(i,(x+60)/120,1-(z+78)/120)}g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshLambertMaterial({map:tex}));m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
/* 얼어붙은 호수 */
{const t=canvasTex(512,512,(c,w)=>{const g=c.createRadialGradient(256,256,20,256,256,256);g.addColorStop(0,'#8fc4e6');g.addColorStop(.7,'#b5dcf0');g.addColorStop(.93,'#dff1fa');g.addColorStop(1,'#f4f8ff');c.fillStyle=g;c.fillRect(0,0,w,w);
  c.strokeStyle='#ffffffb0';c.lineWidth=2.5;for(let i=0;i<9;i++){let x=sr(90,420),y=sr(90,420);c.beginPath();c.moveTo(x,y);for(let j=0;j<4;j++)c.lineTo(x+=sr(-50,50),y+=sr(-50,50));c.stroke()}
  c.fillStyle='#f2a15eaa';for(const[x,y,r]of[[200,210,.5],[310,290,2.4],[260,340,4]]){c.save();c.translate(x,y);c.rotate(r);c.beginPath();c.ellipse(0,0,20,9,0,0,7);c.moveTo(-16,0);c.lineTo(-32,-10);c.lineTo(-32,10);c.fill();c.restore()}});
 const m=new T.Mesh(new T.CircleGeometry(6.6,48),new T.MeshLambertMaterial({map:t}));m.rotation.x=-PI/2;m.position.set(POND[0],hy(...POND)+.06,POND[1]);m.receiveShadow=true;scene.add(m)}

/* ── 충돌 원 ── */
const COL=[[0,-4,2.1]];
const place=(k,x,z,ry=0,s=1)=>k.at(x,hy(x,z)-.05,z,ry,s);

/* ── 마을 ── */
const W=new Kit(),G=new Kit();           // W: 고정된 것들, G: 스스로 빛나는 것들
function cottage(x,z,ry,wall,roof,s=1){for(const k of[W,G])place(k,x,z,ry,s);
 W.c_(1.75,1.95,2.1,wall,[0,1,0]).t(1.9,.16,'#f6f4ff',[0,.12,0],[PI/2,0,0]).dome(2.55,roof,[0,1.9,0],[1,.72,1]).dome(2.6,'#f9f8ff',[0,1.95,0],[1,.76,1],.3)
  .c_(.3,.3,1,'#c98d78',[-1.15,3.3,-.5]).dome(.4,'#fff',[-1.15,3.78,-.5],[1,.6,1])
  .b_(.9,1.4,.2,'#8a5a46',[0,.75,1.85],.1).s(.06,'#f2b04e',[.27,.75,1.98]).b_(1.3,.16,.6,'#fff',[0,1.56,2],.08)
  .s(.5,'#fff',[1.6,.1,1.3],[1.2,.6,1]).s(.42,'#fff',[-1.5,.1,1.5],[1.3,.6,1]);
 for(const a of[-.85,.85]){G.s(.36,'#ffd98a',[sin(a)*1.8,1.25,cos(a)*1.8],[1,1,.25],[0,a,0]);W.t(.38,.07,'#8a5a46',[sin(a)*1.87,1.25,cos(a)*1.87],[0,a,0]).b_(.06,.72,.06,'#8a5a46',[sin(a)*1.9,1.25,cos(a)*1.9],.02,[0,a,0]).b_(.72,.06,.06,'#8a5a46',[sin(a)*1.9,1.25,cos(a)*1.9],.02,[0,a,0])}
 COL.push([x,z,2.2*s])}
cottage(-12.5,-3.5,1.1,'#f6e3cf','#7f9bd1');cottage(13,-3,-1.1,'#f9e9d9','#d77a72');cottage(-11.5,13,2,'#eadff2','#c98fb4',1.05);cottage(11.5,13.500,-2.1,'#fbe6c9','#6fa79c');
cottage(5.5,-15.500,-.4,'#f3dfe0','#9a86c9',.9);cottage(-5.8,-16,.4,'#f8ecd6','#e0a25c',.9);
/* 마을 큰 나무 */
{place(W,0,-4);place(G,0,-4);W.c_(.5,.65,1.4,'#8a5f4d',[0,.6,0]);
 [[2.5,1.2,2.3],[2.05,2.6,2.1],[1.55,3.9,1.9],[1,5.1,1.7]].forEach(([r,y,h],i)=>{W.add(geo('cone',()=>new T.ConeGeometry(1,1,20)),['#4d8374','#559080','#5f9c8b','#6aa897'][i],[0,y+h/2,0],[r,h,r]);W.add(geo('cone'),'#fbfbff',[0,y+h*.69+.05,0],[r*.69,h*.66,r*.69])});
 const c=['#ffd36b','#ff9a8a','#9fd6ff','#ffe9a8'];for(let i=0;i<34;i++){const t=i/34,a=i*1.05,r=lerp(2.35,.5,t);G.s(.11,c[i%4],[sin(a)*r,1.5+t*4.3,cos(a)*r])}
 G.add(geo('star',()=>{const s=new T.Shape();for(let i=0;i<10;i++){const a=i*PI/5,q=i%2?.24:.52;s[i?'lineTo':'moveTo'](sin(a)*q,cos(a)*q)}s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2});g.translate(0,0,-.07);return g}),'#ffe28a',[0,7.05,0])}
/* 배달 오두막 */
{const x=5,z=19;for(const k of[W,G])place(k,x,z,PI+.5);W.b_(3.2,2.2,2.6,'#e9cba7',[0,1.1,0],.25).prism(4,1.5,3.3,'#c8475a',[0,2.1,0]).prism(3.3,1.24,3.36,'#fbfbff',[0,2.42,0]).b_(1,1.5,.2,'#7d4f42',[0,.8,1.28],.1).b_(.7,.7,.7,'#c99a62',[1.9,.35,1.2],.06).b_(.55,.55,.55,'#d8ad74',[1.95,.95,1.15],.06);G.s(.28,'#ffd98a',[-1.05,1.3,1.3],[1,1,.2]).s(.28,'#ffd98a',[1.05,1.3,1.3],[1,1,.2]);COL.push([x,z,2.1])}
/* 할머니 솥 */
{const x=-6.2,z=1.2;place(W,x,z);W.c_(.62,.48,.7,'#4b4760',[0,.75,0]).t(.62,.08,'#5f5a78',[0,1.1,0],[PI/2,0,0]).c_(.55,.55,.05,'#fff6e6',[0,1.06,0]).c_(.1,.1,.9,'#8a5f4d',[.35,.2,.2],[.3,0,-.4]).c_(.1,.1,.9,'#8a5f4d',[-.35,.2,.2],[.3,0,.4]).c_(.1,.1,.9,'#8a5f4d',[0,.2,-.35],[-.4,0,0]);
 for(let i=0;i<6;i++)W.s(.1,'#fff',[sin(i*1.05)*.28,1.09,cos(i*1.05)*.28],[1.2,.4,.9]);place(G,x,z);G.s(.24,'#ff9d4a',[0,.18,0],[1,.8,1]).s(.14,'#ffe08a',[0,.24,.1]);COL.push([x,z,.9])}
/* 도리네 숲: 그루터기 창고 */
{const x=-31.500,z=7.5;for(const k of[W,G])place(k,x,z,PI/2);W.c_(2.1,2.5,3,'#a9765a',[0,1.5,0],0,14).c_(2.16,2.1,.2,'#e6c49c',[0,3.05,0]).dome(2.5,'#fbfbff',[0,3.02,0],[1,.45,1]).b_(1.2,1.7,.3,'#6f4738',[0,.9,2.25],.15).s(.07,'#f2b04e',[.35,.9,2.42]);
 for(let i=0;i<5;i++)W.s(.6,'#9a6950',[sin(i*1.3+.6)*2.4,.1,cos(i*1.3+.6)*2.4],[1,.6,1.6],[0,i*1.3+.6,0]);G.s(.3,'#ffd98a',[-1.15,1.8,2],[1,1,.3],[0,-.5,0]).s(.3,'#ffd98a',[1.15,1.8,2],[1,1,.3],[0,.5,0]);COL.push([x,z,2.7])}
const acorn=kit(k=>k.s(.13,'#d6953f',[0,.1,0],[1,1.15,1]).dome(.145,'#7c4f33',[0,.13,0],[1,.8,1]).c_(.015,.02,.07,'#7c4f33',[0,.28,0])).geo();
{const n=150,m=new T.InstancedMesh(acorn,MAT,n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;const spots=[[-28.600,4.500,1.1],[-28.300,11.200,1.25],[-31,11.800,.9]];
 for(let i=0;i<n;i++){const[s,z,r]=spots[i%3],a=sr(0,7),t=sr(),d=r*(1-t)*Math.sqrt(sr());_m.compose(V(s+sin(a)*d,hy(s,z)+t*r*.85*(1-d/r*.5),z+cos(a)*d),_q.setFromEuler(_e.set(sr(-1,1),sr(0,6),sr(-1,1))),V(1,1,1));m.setMatrixAt(i,_m)}
 scene.add(m);for(const[a,b,c]of spots)COL.push([a,b,c*.8])}
/* 뭉치네 큰 집 */
const windows=[];const winMat=()=>new T.MeshBasicMaterial({color:'#5b5f93'});
{const x=24,z=-27;place(W,x,z);const y0=hy(x,z)-.05;
 W.b_(9.4,5.4,5.6,'#cdbbe0',[0,2.6,0],.35).prism(10.4,2.6,6.3,'#6f79b8',[0,5.1,0]).prism(8.6,2.15,6.36,'#fbfbff',[0,5.62,0]);
 for(const s of[-1,1])W.c_(1.5,1.6,7,'#d9c9e8',[s*5,3.5,.9]).dome(2,'#6f79b8',[s*5,6.9,.9],[1,1.15,1]).dome(2.04,'#fbfbff',[s*5,6.95,.9],[1,1.18,1],.3).s(.16,'#f2b04e',[s*5,9.3,.9]);
 W.c_(.42,.42,2,'#c98d78',[2.6,7.2,-1]).dome(.52,'#fff',[2.6,8.15,-1],[1,.6,1]).b_(2.2,.3,1.2,'#b9a7cf',[0,.15,3.1],.1).b_(1.9,2.7,.3,'#8f7fae',[0,1.45,2.75],.12);
 W.b_(.12,4,.12,'#c49a68',[7.3,2,3],.03).b_(.12,4,.12,'#c49a68',[7.3,2,1],.03).b_(.16,.12,2.4,'#c49a68',[7.3,3.1,2],.03).b_(.7,.4,.5,'#d98d76',[7.5,.25,3.9],.06).b_(.7,.4,.5,'#d98d76',[7.1,.65,3.95],.06);
 const spots=[[-3.4,1.9,2.85],[-2.000,4,2.85],[2.000,4,2.85],[3.4,1.9,2.85],[-3.4,4,2.85],[3.4,4,2.85],[-.66,4,2.85],[.66,4,2.85],[-5,2.1,2.52],[5,2.1,2.52],[-5,4.7,2.45],[5,4.7,2.45]];
 for(const[a,b,c]of spots){const m=new T.Mesh(new T.CircleGeometry(.42,20),winMat());m.position.set(x+a,y0+b,z+c);scene.add(m);windows.push(m);W.t(.44,.08,'#8f7fae',[a,b,c],0)}
 COL.push([20.500,-27,3.1],[24,-27.500,3.1],[27.500,-27,3.1],[19,-26,1.8],[29,-26,1.8])}
const door=new T.Group();door.position.set(23.25,hy(24,-27)+.1,-23.98);door.add(kit(k=>k.b_(1.5,2.35,.14,'#a5694f',[.75,1.2,0],.08).s(.08,'#f2b04e',[1.25,1.15,.12]).t(.34,.05,'#7d9d6a',[.75,1.75,.1],0).s(.07,'#c8475a',[.75,1.42,.13])).mesh());scene.add(door);
const doorGlow=new T.Mesh(new T.PlaneGeometry(1.5,2.35),new T.MeshBasicMaterial({color:'#494d80'}));doorGlow.position.set(24,hy(24,-27)+1.300,-24.06);scene.add(doorGlow);
/* 최고상 광장 */
{let x=-24,z=-33;for(const k of[W,G])place(k,x,z);W.b_(6.6,9.5,4.6,'#a9bbe2',[0,4.7,0],.3).b_(7.1,.5,5.1,'#fbfbff',[0,9.5,0],.2).b_(2.6,2.2,2.6,'#a9bbe2',[0,10.5,0],.25).add(geo('cone'),'#5f6fae',[0,12.6,0],[2.1,2.2,2.1]).add(geo('cone'),'#fbfbff',[0,13,0],[1.35,1.5,1.35]).b_(1.6,2.1,.3,'#5f6fae',[0,1.05,2.3],.12);
 W.c_(.85,.85,.12,'#fffaf1',[0,10.6,1.33],[PI/2,0,0]).b_(.1,.55,.06,'#43324a',[0,10.82,1.43],.02).b_(.42,.1,.06,'#43324a',[.17,10.6,1.43],.02);
 for(let r=0;r<3;r++)for(let c=0;c<4;c++)if(!(r==0&&(c==1||c==2)))(sr()<.5?G:W).b_(.9,1,.1,sr()<.5?'#ffdf9a':'#8294cf',[-2.2+c*1.47,2.3+r*2.1,2.3],.05);
 COL.push([-26,-33,2.9],[-22,-33,2.9]);
 x=-24;z=-26;place(W,x,z);W.c_(1.7,1.9,.55,'#e7b25a',[0,.25,0],0,30).c_(1.35,1.5,.5,'#f2c675',[0,.75,0],0,30).t(1.72,.07,'#fff3d0',[0,.5,0],[PI/2,0,0]).b_(1,.55,.1,'#fff3d0',[0,.4,1.82],.05);COL.push([x,z,2])}
const PODY=.98;
/* 얼음 거울 */
const MIR={x:-34,z:-16};{place(W,MIR.x,MIR.z,PI/2);W.t(1.28,.17,'#9a7055',[0,1.85,0],0,[1,1.25,1]).c_(.13,.16,1,'#9a7055',[-1,.3,0],[0,0,-.25]).c_(.13,.16,1,'#9a7055',[1,.3,0],[0,0,.25]).b_(2.6,.25,.9,'#9a7055',[0,.05,0],.1).s(.5,'#fff',[1.2,.1,.5],[1.3,.6,1]).s(.45,'#fff',[-1.3,.1,.4],[1.3,.6,1]).s(.16,'#f2b04e',[0,3.5,.05]);COL.push([MIR.x-.35,MIR.z,1.35])}
/* 언덕 위 작은 집 */
const LAMPS=[],WG=[[-12.5,-3.5,1.1,1],[13,-3,-1.1,1],[-11.5,13,2,1.05],[11.5,13.5,-2.1,1],[5.5,-15.5,-.4,.9],[-5.8,-16,.4,.9]];
{const x=0,z=-63;for(const k of[W,G])place(k,x,z);W.b_(4,2.9,4.6,'#fbeedb',[0,1.4,0],.2).prism(5,2.5,5.4,'#b8635a',[0,2.75,0]).prism(4.1,2.05,5.46,'#fbfbff',[0,3.28,0]).b_(1.15,1.8,.2,'#8a5a46',[0,.95,2.3],.1).dome(.57,'#8a5a46',[0,1.82,2.3],[1,1,.17])
  .b_(1.3,1.1,1.3,'#fbeedb',[0,5.2,1.1],.1).add(geo('cone'),'#b8635a',[0,7.15,1.1],[1.05,1.5,1.05]).add(geo('cone'),'#fbfbff',[0,7.4,1.1],[.7,1,.7]).b_(.11,.95,.11,'#fff6dd',[0,8.3,1.1],.03).b_(.58,.11,.11,'#fff6dd',[0,8.42,1.1],.03).b_(.12,1.2,.12,'#fbeedb',[.55,6.1,1.65],.02).b_(.12,1.2,.12,'#fbeedb',[-.55,6.1,1.65],.02).b_(.12,1.2,.12,'#fbeedb',[.55,6.1,.55],.02).b_(.12,1.2,.12,'#fbeedb',[-.55,6.1,.55],.02);
 for(const s of[-1,1]){G.s(.42,'#ffd07a',[s*1.25,1.6,2.28],[.75,1.25,.15]);W.t(.43,.06,'#8a5a46',[s*1.25,1.6,2.33],0,[.75,1.25,1])}
 G.s(.3,'#ffd07a',[0,3.9,2.72],[1,1,.1]);COL.push([0,-64,2.7],[0,-62.500,2.5])}
const bell=new T.Group();bell.position.set(0,hy(0,-63)+6.55,-61.9);bell.add(kit(k=>k.c_(.14,.36,.5,'#f2b04e',[0,-.35,0]).t(.35,.05,'#d98f2f',[0,-.6,0],[PI/2,0,0]).s(.09,'#8a5a46',[0,-.66,0])).mesh());scene.add(bell);
/* 언덕길 등불 */
const glowT=canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
const GL=[];const glow=(c,s,o=1)=>{const m=new T.Sprite(new T.SpriteMaterial({map:glowT,color:c,blending:T.AdditiveBlending,depthWrite:false,fog:false,transparent:true,opacity:o}));m.scale.set(s,s,1);m.userData.o=o;return m};
for(let i=0;i<5;i++)for(const s of[-1,1]){const z=-27-i*4.6,x=s*2.1;place(W,x,z);W.c_(.07,.1,1.6,'#6c5a78',[0,.8,0]).b_(.42,.08,.42,'#6c5a78',[0,1.62,0],.03).b_(.42,.08,.42,'#6c5a78',[0,2.12,0],.03).dome(.26,'#fff',[0,2.16,0],[1,.7,1]);
 const m=new T.Mesh(geo('lamp',()=>new T.BoxGeometry(.3,.44,.3)),new T.MeshBasicMaterial({color:'#8288b5'}));m.position.set(x,hy(x,z)+1.820,z);const g=glow('#ffc060',3.4,0);g.position.copy(m.position);scene.add(m,g);LAMPS.push({m,g,z,on:0});COL.push([x,z,.3])}
/* 눈사람 관중 */
const snowG=kit(k=>k.s(.5,'#fbfbff',[0,.42,0]).s(.36,'#fbfbff',[0,1.12,0]).s(.045,'#3a3048',[-.12,1.2,.32]).s(.045,'#3a3048',[.12,1.2,.32]).add(geo('cone'),'#ef8b3f',[0,1.1,.45],[.05,.26,.05],[PI/2,0,0]).t(.33,.075,'#6fa79c',[0,.86,0],[PI/2,0,0]).c_(.03,.03,.5,'#8a5f4d',[-.55,.75,.1],[0,0,.9]).c_(.03,.03,.5,'#8a5f4d',[.55,.75,.1],[0,0,-.9])).geo();
const snowmen=[[-28.200,-20.5],[-27,-18.6],[-29.900,-22.400],[-19.800,-20.5],[-21,-18.6],[-18.100,-22.400],[9.400,6.800]].map(([x,z],i)=>{const m=new T.Mesh(snowG,MAT);m.position.set(x,hy(x,z),z);m.rotation.y=i==6?-.5:Math.atan2(-24-x,-26-z);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);COL.push([x,z,.6]);return m});
/* 울타리와 이정표 */
for(const[a,b,n]of[[[-4,9],[-9,8],5],[[4,9],[9,8.5],5]])for(let i=0;i<n;i++){const t=i/(n-1),x=lerp(a[0],b[0],t),z=lerp(a[1],b[1],t);place(W,x,z,.1);W.b_(.16,.85,.16,'#c79f7a',[0,.42,0],.05).s(.13,'#fff',[0,.88,0],[1,.6,1]);if(i<n-1)W.b_(1.3,.1,.08,'#d6b08a',[(b[0]-a[0])/(n-1)/2,.55,0],.03)}

/* ── 나무들 ── */
{const pine=kit(k=>{k.c_(.18,.24,.8,'#8a5f4d',[0,.35,0],0,8);[[1.15,.6,1.5],[.9,1.5,1.3],[.6,2.3,1.2]].forEach(([r,y,h],i)=>{k.add(geo('cone8',()=>new T.ConeGeometry(1,1,11)),['#5b9183','#659e8f','#70ab9b'][i],[0,y+h/2,0],[r,h,r]);k.add(geo('cone8'),'#f9f9ff',[0,y+h*.69+.04,0],[r*.7,h*.66,r*.7])})}).geo();
 const puff=kit(k=>k.c_(.14,.2,1.3,'#95705f',[0,.6,0],0,8).s(.95,'#e9d6ec',[0,1.9,0],[1,.95,1],0,12).s(.6,'#f6f2ff',[.1,2.45,0],[1.15,.75,1.1],0,12).s(.55,'#dfc6e4',[-.62,1.6,.2],[1,1,1],0,10)).geo();
 const A=[],B=[];const ok=(x,z)=>{if(pathd(x,z)<3.4||hypot(x,z-2)<11||hypot(x-POND[0],z-POND[1])<12.5||hypot(x,z+58)<13||(abs(x)<9&&z>8&&z<32))return 0;for(const[a,b,r]of COL)if(hypot(x-a,z-b)<r+1.4)return 0;for(const[a,b,r]of[[24,-21,7.5],[-24,-22,8],[-31,-16,5.500],[-26,8,5],[-23,15,2.5],[-32,15.500,2.5],[-23.500,0,3],[17,-17,2],[32.500,-20,2],[29,-15,2]])if(hypot(x-a,z-b)<r)return 0;return 1};
 for(let i=0;i<5200&&A.length+B.length<330;i++){const x=sr(-66,66),z=sr(-86,48),e=edge(x,z);if(e>2.6||!ok(x,z))continue;const inn=e<1;if(inn&&sr()>.16)continue;const s=sr(.85,1.7)*(inn?.95:1.3);
  let near=0;for(const q of A.concat(B))if(hypot(q[0]-x,q[1]-z)<(inn?2.6:1.9)){near=1;break}if(near)continue;(sr()<.24?B:A).push([x,z,s]);if(e<1.1)COL.push([x,z,.5*s])}
 for(const[g,L]of[[pine,A],[puff,B]]){const m=new T.InstancedMesh(g,MAT,L.length);L.forEach(([x,z,s],i)=>{_m.compose(V(x,hy(x,z)-.1,z),_q.setFromEuler(_e.set(0,sr(0,6),0)),V(s,s*sr(.9,1.15),s));m.setMatrixAt(i,_m)});m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}}
scene.add(W.mesh(),G.mesh(LIT));

/* ── 하늘 ── */
const sky=new T.Group();scene.add(sky);
const skyU={top:{value:new T.Color()},hor:{value:new T.Color()},glo:{value:new T.Color()},sd:{value:V(.25,0,-1).normalize()},ga:{value:0}};
{const m=new T.Mesh(new T.SphereGeometry(300,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 top,hor,glo,sd;uniform float ga;void main(){vec3 n=normalize(d);float t=smoothstep(-.06,.62,n.y);vec3 c=mix(hor,top,pow(t,.75));float s=max(dot(n,normalize(sd)),0.);c+=glo*(pow(s,7.)*.2+pow(s,40.)*.45)*ga;c=mix(c,vec3(1.,.96,.8),smoothstep(.9952,.9966,s)*ga);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}));m.renderOrder=-10;sky.add(m);
 const k=new Kit();for(let i=0;i<30;i++){const a=i/30*2*PI+sr(-.06,.06),r=sr(150,175),s=sr(18,34);k.at(sin(a)*r,-22,cos(a)*r,sr(0,6));k.add(geo('mt',()=>new T.ConeGeometry(1,1,7).toNonIndexed()),'#9aa3d6',[0,s*.5+6,0],[s*1.25,s+12,s*1.1]);k.add(geo('mt'),'#ffffff',[0,s*.75+9,0],[s*.66,s*.58+5,s*.58])}
 const mt=new T.Mesh(k.geo(),new T.ShaderMaterial({uniforms:{hor:skyU.hor},vertexShader:'attribute vec3 color;varying vec3 c;varying float y;varying float l;void main(){c=color;y=position.y;l=.5+.5*dot(normal,normalize(vec3(.6,.7,.4)));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 c;varying float y,l;uniform vec3 hor;void main(){gl_FragColor=vec4(mix(hor,c*hor*(.7+.5*l)*1.1,clamp(.3+y*.016,0.,.62)),1.);
#include <colorspace_fragment>
}`}));mt.renderOrder=-9;mt.frustumCulled=false;sky.add(mt)}
const stars=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:'#fff',size:2.4,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false,map:glowT}));
{const p=[];for(let i=0;i<260;i++){const a=sr(0,6.3),y=sr(.16,.95),r=Math.sqrt(1-y*y);p.push(cos(a)*r*280,y*280,sin(a)*r*280)}stars.geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));stars.renderOrder=-9;sky.add(stars)}
const KEY=[[0,'#3c4690','#b0a5dc','#a9a4da','#c3c9ff','#8d86bb',2.5,'#cfd3ff',1.5],[.5,'#5d7cc6','#f0bfc6','#d5bcd6','#d9dcff','#b79fb5',2.7,'#ffd2ba',1.95],[1,'#74b4ea','#ffe0ad','#fadfc9','#fff0e6','#c9a8b0',2.25,'#ffe2ba',2.05]].map(k=>k.map(v=>typeof v=='string'?new T.Color(v):v));
function daylight(p){let i=p<.5?0:1;const a=KEY[i],b=KEY[i+1],t=(p-a[0])/.5;
 skyU.top.value.lerpColors(a[1],b[1],t);skyU.hor.value.lerpColors(a[2],b[2],t);scene.fog.color.lerpColors(a[3],b[3],t);hemi.color.lerpColors(a[4],b[4],t);hemi.groundColor.lerpColors(a[5],b[5],t);hemi.intensity=lerp(a[6],b[6],t);sun.color.lerpColors(a[7],b[7],t);sun.intensity=lerp(a[8],b[8],t);
 skyU.glo.value.set('#ffb36b');skyU.ga.value=ss(.3,1,p);skyU.sd.value.set(.3,lerp(-.12,.2,p),-1).normalize();stars.material.opacity=1-ss(.1,.6,p)}

/* ── 눈 ── */
const SN=520,snow=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:'#fff',size:.16,map:glowT,transparent:true,depthWrite:false,opacity:.95}));
{const p=new Float32Array(SN*3);for(let i=0;i<SN*3;i+=3){p[i]=rnd(-22,22);p[i+1]=rnd(0,18);p[i+2]=rnd(-22,22)}snow.geometry.setAttribute('position',new T.BufferAttribute(p,3));snow.frustumCulled=false;scene.add(snow)}
function snowfall(dt,c,t){const a=snow.geometry.attributes.position,p=a.array,w=(v,c)=>v<c-22?v+44:v>c+22?v-44:v;for(let i=0;i<SN*3;i+=3){p[i]=w(p[i]+sin(t*.6+i)*.4*dt,c.x);p[i+2]=w(p[i+2]+cos(t*.5+i)*.3*dt,c.z);p[i+1]-=(.9+(i%7)*.12)*dt;if(p[i+1]<c.y-7)p[i+1]+=18;else if(p[i+1]>c.y+12)p[i+1]-=18}a.needsUpdate=true}

/* ── 캐릭터 ── */
const INK='#2f2638',BL='#f59c94';
function face(k,o={}){const{x=.17,y=.03,z=.43,bl=BL,bx=.3}=o;for(const s of[-1,1])k.s(.085,bl,[s*bx,y-.13,z-.06],[1.15,.75,.5],[0,s*.55,0])}
const eyeKit=(o={})=>kit(k=>{const{x=.17,z=.44,r=.062}=o;for(const s of[-1,1])k.s(r,INK,[s*x,0,z],[1,1.35,.6],[0,s*.3,0],12).s(r*.36,'#fff',[s*x+.018,.03,z+r*.52],[1,1,.6],0,8)});
function chibi(o){const g=new T.Group(),body=new T.Group();g.add(body);const part=(f,x,y,z,p=body)=>{const m=(f instanceof Kit?f:kit(f)).mesh();m.position.set(x,y,z);p.add(m);return m};
 const c={g,body,part,rot:0,tr:null,v:0,ph:random()*6,hop:0,talk:0,goal:null,yo:0,s:o.s||1,ground:true,bt:rnd(1,4),legs:[],arms:[]};
 const lx=o.lx||.17,ly=o.ly||.28;c.legs=[-1,1].map(s=>part(o.leg,s*lx,ly,0,g));part(o.body,0,0,0);c.arms=[-1,1].map(s=>{const m=part(o.arm,s*(o.ax||.38),o.ay||.78,.02);m.userData.z=s*(o.az||.35);m.rotation.z=m.userData.z;return m});
 c.head=new T.Group();c.head.position.y=o.hy||1.24;body.add(c.head);part(o.head,0,0,0,c.head);c.eyes=part(eyeKit(o.eye),0,o.ey??.04,0,c.head);g.scale.setScalar(c.s);scene.add(g);return c}
const ch={};
/* 양 (주인공) */
function lamb(o={}){const wool=o.wool||'#fff5e6',skin='#f8cfb4',sc=o.scarf||'#c8475a';
 const c=chibi({s:o.s||1,leg:k=>k.c_(.085,.08,.22,skin,[0,-.1,0]).s(.1,'#8b6659',[0,-.22,.02],[1,.65,1.25]),arm:k=>k.s(.12,wool,[0,-.06,0],[1,1.3,1]).c_(.06,.06,.14,skin,[0,-.24,0]).s(.075,'#8b6659',[0,-.32,0]),
  body:k=>{k.s(.38,wool,[0,.62,0],[1,1.02,.95]);for(let i=0;i<16;i++){const a=i*2.4,y=.34+i*.036;k.s(.17,i%3?wool:'#fffdf6',[sin(a)*.31,y,cos(a)*.29],[1,1,1],0,10)}k.s(.12,'#fffdf6',[0,.52,-.42],[1,1,1],0,10).t(.25,.085,sc,[0,.93,.01],[PI/2,0,0]).b_(.15,.34,.07,sc,[-.17,.76,.33],.03,[-.25,0,.12]).b_(.15,.08,.08,'#fff',[-.19,.62,.37],.02,[-.25,0,.12])},
  head:k=>{k.s(.46,skin,[0,0,0],[1,.94,.95],0,24);face(k,{z:.43});k.s(.045,'#d98a7c',[0,-.09,.455],[1.3,.8,.6]).s(.02,'#a85d55',[0,-.15,.45],[1.6,.7,.5]);
   for(let i=0;i<15;i++){const a=i*2.4,r=.43*Math.sqrt(i/15),y=Math.sqrt(max(0,.235-r*r*.72));k.s(.175,i%3?wool:'#fffdf6',[sin(a)*r,y+.05,cos(a)*r-.05],[1,.95,1],0,10)}
   for(const s of[-1,1]){k.s(.16,skin,[s*.53,.02,-.02],[1.25,.55,.7],[.2,0,-s*.5]).s(.1,BL,[s*.55,.01,.05],[1.1,.45,.6],[.2,0,-s*.5]).s(.15,wool,[s*.42,.15,.05],[1,1,1],0,10).s(.15,wool,[s*.4,.02,-.24],[1,1,1],0,10)}
   for(let i=0;i<20;i++){const a=PI+(i%5-2)*.52+(i/5&1)*.26,e=.5-(i/5|0)*.36;k.s(.165,i%3?wool:'#fffdf6',[sin(a)*cos(e)*.4,sin(e)*.4,cos(a)*cos(e)*.4],[1,1,1],0,10)}
   if(o.beanie)k.dome(.33,o.beanie,[0,.36,-.03],[1,.9,1]).t(.33,.07,'#fff3d8',[0,.37,-.03],[PI/2,0,0]).s(.12,'#fff3d8',[0,.7,-.03]);
   else if(!o.plain)k.dome(.36,'#3f78a6',[0,.52,-.02],[1,.8,1]).t(.35,.055,'#2c5a80',[0,.53,-.02],[PI/2,0,0]).s(.28,'#2c5a80',[0,.52,.33],[1.05,.2,.8],[.22,0,0]).s(.085,'#f2b04e',[0,.68,.28],[1,1,.5])},
  arm_:0});return c}
ch.yang=lamb();
/* 가슴 이름표 */
const tagC=document.createElement('canvas');tagC.width=320;tagC.height=140;const tagT=new T.CanvasTexture(tagC);tagT.colorSpace=T.SRGBColorSpace;
function drawTag(name){const c=tagC.getContext('2d');c.clearRect(0,0,320,140);c.fillStyle=name?'#fff3c9':'#fffdf8';c.strokeStyle=name?'#f2a93a':'#c9b8ae';c.lineWidth=12;c.beginPath();c.roundRect(8,8,304,124,30);c.fill();c.stroke();
 if(name){c.fillStyle='#8a3b34';c.textAlign='center';c.textBaseline='middle';let s=84;do{c.font=`${s}px Jua,"Noto Sans CJK KR",sans-serif`}while(c.measureText(name).width>270&&(s-=6)>20);c.fillText(name,160,76)}
 else{c.strokeStyle='#e9dfd8';c.lineWidth=7;c.beginPath();c.moveTo(70,56);c.lineTo(250,52);c.moveTo(90,84);c.lineTo(214,86);c.stroke()}tagT.needsUpdate=true}
drawTag('');
const tag=new T.Mesh(new T.PlaneGeometry(.34,.15),new T.MeshLambertMaterial({map:tagT,transparent:true,side:T.DoubleSide}));tag.position.set(.11,.7,.475);tag.rotation.set(-.12,.2,0);ch.yang.body.add(tag);
/* 등에 진 짐 */
const pack=new T.Group();pack.position.set(0,.45,-.52);ch.yang.body.add(pack);
const rack=kit(k=>k.b_(.62,.08,.42,'#9a6a48',[0,.0,-.1],.03).b_(.07,1,.07,'#9a6a48',[-.26,.48,.08],.03).b_(.07,1,.07,'#9a6a48',[.26,.48,.08],.03).b_(.6,.07,.07,'#9a6a48',[0,.9,.08],.03)).mesh();pack.add(rack);
const PAR={
 dori:kit(k=>k.s(.3,'#b98a5c',[0,.24,0],[1.15,.85,1]).t(.17,.05,'#8a5f3c',[0,.48,0],[PI/2,0,0]).s(.11,'#d6953f',[.06,.54,.03]).s(.11,'#d6953f',[-.08,.53,-.04]).s(.1,'#e2a552',[0,.56,.1])),
 sseng:kit(k=>{for(let i=0;i<2;i++)k.t(.25,.1,'#3c3546',[0,.11+i*.2,0],[PI/2,0,0]).c_(.19,.19,.14,'#f2b04e',[0,.11+i*.2,0]).c_(.07,.07,.17,'#fff3c9',[0,.11+i*.2,0])}),
 mung:kit(k=>k.c_(.16,.16,.95,'#e9b95b',[0,.16,0],[0,0,PI/2]).c_(.165,.165,.1,'#c8475a',[-.25,.16,0],[0,0,PI/2]).c_(.165,.165,.1,'#c8475a',[.25,.16,0],[0,0,PI/2]).c_(.05,.05,1.1,'#8a5f3c',[0,.16,0],[0,0,PI/2])),
 peng:kit(k=>k.b_(.5,.26,.42,'#8a3350',[0,.13,0],.06).b_(.52,.07,.44,'#f2b04e',[0,.14,0],.02).s(.1,'#ffd76a',[0,.3,0],[1,.5,1])),
 me:kit(k=>k.b_(.34,.26,.3,'#fff3d8',[0,.13,0],.05).b_(.07,.27,.31,'#c8475a',[0,.135,0],.01).b_(.35,.27,.07,'#c8475a',[0,.135,0],.01).s(.07,'#c8475a',[-.06,.29,0],[1.3,.7,.8]).s(.07,'#c8475a',[.06,.29,0],[1.3,.7,.8]))};
const PH={dori:.58,sseng:.43,mung:.33,peng:.34,me:.3};const parcels={};
{let y=.05;for(const k of['me','dori','sseng','mung','peng']){const m=PAR[k].mesh();m.position.set(0,y,-.12);m.userData.on=true;pack.add(m);parcels[k]=m;if(k!='me')y+=PH[k]}parcels.me.visible=false}
function settle(dt){let y=.05;for(const k of['me','dori','sseng','mung','peng']){const m=parcels[k];if(!m.userData.on||(k=='me'&&!m.visible))continue;m.position.y=lerp(m.position.y,y,1-Math.exp(-dt*9));y+=PH[k]}rack.visible=Object.values(parcels).some(m=>m.userData.on&&m.visible)}
/* 도리 (다람쥐) */
ch.dori=chibi({s:.95,hy:1.08,leg:k=>k.s(.13,'#b96c35',[0,-.16,.05],[1,.7,1.5]),arm:k=>k.s(.1,'#c9783f',[0,-.12,.05],[.9,1.6,.9]).s(.07,'#f8dfc0',[0,-.27,.1]),ay:.7,az:.2,
 body:k=>k.s(.35,'#c9783f',[0,.52,0],[1,1.12,.95]).s(.28,'#f8dfc0',[0,.5,.12],[.95,1.1,.9]).s(.3,'#a95f2c',[0,.55,-.45],[.9,1.2,.9]).s(.34,'#b96c35',[0,.95,-.62],[.9,1.15,.9]).s(.27,'#d78f55',[0,1.3,-.5],[.85,.85,.95]).s(.13,'#d6953f',[0,.58,.44]).dome(.14,'#7c4f33',[0,.61,.44],[1,.8,1]),
 head:k=>{k.s(.42,'#c9783f',[0,0,0],[1.06,.94,.95],0,24).s(.25,'#f8dfc0',[-.17,-.1,.22],[1,.85,.9]).s(.25,'#f8dfc0',[.17,-.1,.22],[1,.85,.9]);face(k,{z:.43,bx:.3,y:.02});k.s(.05,'#5a3426',[0,-.04,.44],[1.1,.8,.7]).b_(.09,.09,.04,'#fff',[0,-.2,.43],.02);for(const s of[-1,1])k.s(.14,'#a95f2c',[s*.29,.36,-.04],[.9,1.1,.5]).s(.09,'#f5b9a2',[s*.29,.36,.03],[.9,1.1,.4]);k.b_(.07,.1,.3,'#7c4523',[0,.4,-.02],.03)},eye:{x:.18,z:.4,r:.065},ey:.07});
/* 쌩쌩이 (여우) */
ch.sseng=chibi({s:.95,leg:k=>k.c_(.085,.075,.2,'#e57a35',[0,-.1,0]).s(.1,'#4b3340',[0,-.2,.03],[1,.65,1.3]),arm:k=>k.s(.1,'#ef8a40',[0,-.12,0],[.9,1.6,.9]).s(.075,'#4b3340',[0,-.28,0]),
 body:k=>k.s(.35,'#ef8a40',[0,.6,0],[1,1.1,.92]).s(.27,'#fff1de',[0,.6,.12],[.9,1.05,.85]).t(.24,.08,'#fff6e6',[0,.92,0],[PI/2,0,0]).b_(.14,.3,.07,'#4f86c6',[.15,.78,.3],.03,[-.2,0,-.2]).t(.25,.06,'#4f86c6',[0,.96,0],[PI/2,0,0]).s(.2,'#ef8a40',[0,.48,-.42],[.9,.9,1.4],[.5,0,0]).s(.2,'#f19a56',[0,.66,-.72],[.95,1,1.3],[.9,0,0]).s(.14,'#fff6e6',[0,.88,-.88],[1,1.3,1]),
 head:k=>{k.s(.43,'#ef8a40',[0,0,0],[1.08,.9,.93],0,24).s(.24,'#fff6e6',[-.2,-.14,.2],[1,.75,.9]).s(.24,'#fff6e6',[.2,-.14,.2],[1,.75,.9]).s(.15,'#fff6e6',[0,-.1,.38],[1,.75,1.1]).s(.055,INK,[0,-.04,.53]);face(k,{z:.42,bx:.33,y:.03});for(const s of[-1,1])k.add(geo('cone'),'#ef8a40',[s*.27,.46,-.03],[.16,.36,.1],[0,0,-s*.25]).add(geo('cone'),'#4b3340',[s*.305,.58,-.03],[.085,.16,.07],[0,0,-s*.25]).add(geo('cone'),'#fbd0b0',[s*.265,.42,.045],[.09,.22,.05],[0,0,-s*.25]);
  k.t(.42,.035,'#5a4050',[0,.2,0],[PI/2+.1,0,0]).s(.13,'#8fd0ee',[-.15,.27,.37],[1,.8,.5]).s(.13,'#8fd0ee',[.15,.27,.37],[1,.8,.5]).t(.125,.03,'#f2b04e',[-.15,.27,.39],[-.5,-.3,0]).t(.125,.03,'#f2b04e',[.15,.27,.39],[-.5,.3,0])},eye:{x:.17,z:.4,r:.06},ey:.05});
/* 자동차 */
const car={g:new T.Group(),a:PI,sp:0,hold:false,wheels:[]};
car.g.add(kit(k=>k.b_(1.7,.5,2.9,'#d94a4f',[0,.52,0],.24).b_(1.5,.4,.95,'#d94a4f',[0,.72,1.0],.2).b_(1.55,.45,.35,'#b93a43',[0,.86,-.95],.15).b_(1.24,.12,1.2,'#f6e3cf',[0,.74,-.1],.05).b_(1.2,.5,.16,'#f6e3cf',[0,1.02,-.72],.07,[-.15,0,0]).b_(1.3,.34,.06,'#bfe3f5',[0,1.08,.52],.02,[-.35,0,0]).t(.17,.035,'#43324a',[-.36,1.02,.3],[-.5,0,0]).b_(1.75,.14,.2,'#fff1d0',[0,.4,1.45],.06).b_(1.75,.14,.2,'#fff1d0',[0,.4,-1.45],.06).b_(.18,.03,2.6,'#fff1d0',[0,.935,.0],.01).s(.05,'#f2b04e',[0,.98,1.35])).mesh());
car.lights=kit(k=>k.s(.17,'#fff0b8',[-.52,.62,1.42],[1,1,.5]).s(.17,'#fff0b8',[.52,.62,1.42],[1,1,.5]).s(.1,'#ff9a8a',[-.6,.62,-1.44],[1,1,.5]).s(.1,'#ff9a8a',[.6,.62,-1.44],[1,1,.5])).mesh(LIT);car.g.add(car.lights);
const wheel=(rim)=>kit(k=>k.t(.27,.11,'#3c3546',[0,0,0],[0,PI/2,0]).c_(.2,.2,.16,rim,[0,0,0],[0,0,PI/2]).b_(.19,.07,.34,'#fff3c9',[0,0,0],.02).b_(.19,.34,.07,'#fff3c9',[0,0,0],.02)).geo();
const wOld=wheel('#a7a3b5'),wNew=wheel('#f2b04e');for(const[x,z]of[[-.86,.92],[.86,.92],[-.86,-.92],[.86,-.92]]){const m=new T.Mesh(wOld,MAT);m.position.set(x,.36,z);m.castShadow=true;car.g.add(m);car.wheels.push(m)}
scene.add(car.g);car.g.add(ch.sseng.g);ch.sseng.ground=false;ch.sseng.g.position.set(-.38,.42,-.18);ch.sseng.g.scale.setScalar(.82);
/* 뭉치 (곰) */
ch.mung=chibi({s:1.45,lx:.2,leg:k=>k.s(.17,'#8f6144',[0,-.12,.03],[1,.95,1.2]),arm:k=>k.s(.15,'#9c6c4c',[0,-.16,0],[.9,1.6,.9]),ax:.44,az:.3,
 body:k=>k.s(.46,'#9c6c4c',[0,.62,0],[1,1,.95]).s(.34,'#e8cba6',[0,.58,.18],[1,1.05,.85]).t(.3,.1,'#5f86c9',[0,.99,0],[PI/2,0,0]).b_(.2,.42,.09,'#5f86c9',[.2,.78,.38],.04,[-.15,0,-.1]).b_(.2,.08,.1,'#fff',[.21,.66,.41],.02,[-.15,0,-.1]).s(.12,'#8f6144',[0,.45,-.44]),
 head:k=>{k.s(.47,'#9c6c4c',[0,0,0],[1.06,.94,.95],0,24).s(.22,'#e8cba6',[0,-.12,.36],[1.15,.85,.8]).s(.075,INK,[0,-.04,.53],[1.25,.85,.7]).s(.02,'#6a4033',[0,-.19,.54],[2.4,.7,.5]);face(k,{z:.44,bx:.34,y:.02});for(const s of[-1,1])k.s(.17,'#9c6c4c',[s*.35,.36,-.05],[1,1,.6]).s(.1,'#e8b79a',[s*.35,.36,.04],[1,1,.4])},eye:{x:.19,z:.43,r:.055},ey:.08});
/* 퐁이 (펭귄) */
const penguin=()=>chibi({s:1,hy:1.16,ly:.2,lx:.16,leg:k=>k.s(.13,'#f2a03f',[0,-.14,.07],[1.05,.42,1.5]),arm:k=>k.s(.13,'#414a72',[0,-.2,0],[.45,2,1]),ax:.4,ay:.86,az:.28,
 body:k=>k.s(.42,'#414a72',[0,.6,0],[1,1.12,.95]).s(.35,'#fdfaf4',[0,.57,.12],[.95,1.1,.9]),
 head:k=>{k.s(.43,'#414a72',[0,0,0],[1.04,.95,.96],0,24).s(.25,'#fdfaf4',[-.16,-.02,.21],[.95,1.15,.95]).s(.25,'#fdfaf4',[.16,-.02,.21],[.95,1.15,.95]).s(.24,'#fdfaf4',[0,-.17,.22],[1.3,.8,.9]).s(.1,'#f2a03f',[0,-.08,.46],[1.15,.6,1.1]);face(k,{z:.43,bx:.28,y:.02})},eye:{x:.16,z:.43,r:.058},ey:.06});
ch.peng=penguin();
const hat=kit(k=>k.c_(.27,.27,.3,'#2f2638',[0,.55,-.02]).c_(.42,.42,.05,'#2f2638',[0,.41,-.02]).c_(.275,.275,.07,'#c8475a',[0,.46,-.02])).mesh();ch.peng.head.add(hat);
const medals=[];{const g=kit(k=>k.b_(.13,.15,.03,'#c8475a',[0,.1,0],.01).c_(.095,.095,.04,'#ffcf55',[0,-.03,.01],[PI/2,0,0]).c_(.06,.06,.05,'#fff0b0',[0,-.03,.012],[PI/2,0,0])).geo();
 for(let i=0;i<16;i++){const r=i/5|0,a=(i%5-2)*.42+(r%2?.18:0),y=.9-r*.2,m=new T.Mesh(g,MAT);const R0=.42+.05*(r==1||r==2);m.position.set(sin(a)*R0,y,cos(a)*R0*.98);m.rotation.y=a;m.castShadow=true;ch.peng.body.add(m);medals.push(m)}}
/* 토끼 할머니 (한복) */
ch.gran=chibi({s:.95,hy:1.22,leg:k=>k.s(.1,'#fff6ec',[0,-.2,.06],[1,.5,1.5]),arm:k=>k.s(.13,'#f6dfa6',[0,-.13,0],[1,1.55,1]).s(.08,'#f3ece4',[0,-.32,0]),
 body:k=>k.c_(.2,.5,.66,'#d9626e',[0,.42,0],0,24).s(.3,'#f6dfa6',[0,.78,0],[1.05,.8,.95]).b_(.09,.36,.04,'#c8475a',[.07,.68,.32],.015,[-.15,0,.12]).b_(.3,.07,.05,'#fff',[0,.93,.22],.02,[-.5,0,0]),
 head:k=>{k.s(.41,'#f3ece4',[0,0,0],[1.04,.95,.95],0,24);face(k,{z:.41,bx:.29});k.s(.04,'#e58a86',[0,-.07,.42]).s(.17,'#d9d3d8',[0,.28,-.28]).c_(.02,.02,.42,'#6fa79c',[0,.28,-.28],[0,0,PI/2]);for(const s of[-1,1])k.s(.13,'#f3ece4',[s*.19,.55,-.05],[.75,2.3,.5],[0,0,-s*.16]).s(.08,'#f6bcb6',[s*.19,.55,.01],[.7,2.4,.4],[0,0,-s*.16]).t(.115,.016,'#8a6a5c',[s*.16,.03,.44],[0,s*.3,0]);k.c_(.012,.012,.1,'#8a6a5c',[0,.04,.46],[0,0,PI/2])},eye:{x:.16,z:.41,r:.045},ey:.02});
/* 꼬마 양 몽실이 */
ch.mong=lamb({s:.62,beanie:'#f2b04e',scarf:'#6fa79c'});
/* 등불지기 */
ch.keep=chibi({s:1.3,hy:1.5,ly:.14,lx:.14,leg:k=>k.s(.1,'#a98563',[0,-.08,.1],[1,.6,1.5]),arm:k=>k.c_(.1,.16,.44,'#f4e6cd',[0,-.2,0]).s(.075,'#e0ab84',[0,-.45,.02]),ax:.34,ay:1.14,az:.24,
 body:k=>k.c_(.24,.5,1.06,'#f4e6cd',[0,.62,0],0,28).s(.29,'#f4e6cd',[0,1.1,0],[1.1,.7,.95]).t(.33,.045,'#b8895c',[0,.74,0],[PI/2,0,0]).b_(.07,.5,.04,'#b8895c',[.1,.5,.43],.015,[-.23,0,0]).t(.25,.1,'#e6d2b0',[0,1.2,-.01],[PI/2,0,0]),
 head:k=>{k.s(.38,'#edbd98',[0,0,.03],[1,1,.95],0,24).s(.44,'#f4e6cd',[0,.06,-.1],[1.03,1.05,.95],0,24).t(.35,.075,'#e6d2b0',[0,.02,.14],0,[1,1.06,1]).s(.27,'#7c5138',[0,-.2,.17],[1.05,.8,.8]).s(.2,'#edbd98',[0,-.06,.28],[1.15,.7,.7]).s(.045,'#dfa27d',[0,-.02,.43]).s(.1,'#7c5138',[0,-.11,.385],[1.35,.35,.5]);face(k,{z:.4,bx:.23,y:.03});for(const s of[-1,1])k.t(.06,.016,INK,[s*.13,.05,.385],[0,s*.3,0],[1,1,1],PI)},eye:{r:.0001},ey:0});
ch.keep.eyes.visible=false;
{const a=ch.keep.arms[1],l=new T.Group();l.position.set(0,-.5,.08);l.add(kit(k=>k.b_(.24,.05,.24,'#8a5f3c',[0,-.44,0],.02).b_(.24,.05,.24,'#8a5f3c',[0,-.1,0],.02).t(.09,.018,'#8a5f3c',[0,-.02,0],0)).mesh(),kit(k=>k.b_(.18,.3,.18,'#ffe3a0',[0,-.27,0],.05)).mesh(LIT));const gl=glow('#ffb850',3,.9);gl.position.y=-.27;l.add(gl);a.add(l);a.rotation.z=a.userData.z=.55;
 const st=kit(k=>k.c_(.03,.035,1.9,'#8a5f3c',[0,-.05,.06]).t(.15,.03,'#8a5f3c',[.15,.9,.06],0,[1,1,1],PI)).mesh();ch.keep.arms[0].add(st);ch.keep.arms[0].userData.z=-.16}
for(const[x,z,ry,s]of WG)for(const a of[-.85,.85]){const g=glow('#ffb04d',2.3*s,.5);g.position.set(x+sin(ry+a)*2.05*s,hy(x,z)+1.25*s,z+cos(ry+a)*2.05*s);scene.add(g);GL.push(g)}
{const g=glow('#ffe08a',3.4,.6);g.position.set(0,hy(0,-4)+7.05,-3.9);scene.add(g);GL.push(g)}
for(const s of[-1,1]){const g=glow('#ffb04d',3,.55);g.position.set(s*1.25,hy(0,-63)+1.6,-60.5);scene.add(g);GL.push(g)}
const keepL=new T.PointLight('#ffbf6b',0,9,1.6);scene.add(keepL);
/* 참새들 */
const birds=[0,1,2].map(i=>{const g=new T.Group();g.add(kit(k=>k.s(.17,['#b98a6a','#a7b6dd','#e0a58c'][i],[0,.17,0],[1,.95,1.1]).s(.13,'#fff3e0',[0,.13,.07],[1,.85,.9]).s(.025,INK,[-.07,.22,.15]).s(.025,INK,[.07,.22,.15]).add(geo('cone'),'#f2a03f',[0,.17,.2],[.03,.08,.03],[PI/2,0,0]).s(.07,['#9a6d50','#8796c6','#c98870'][i],[0,.16,-.19],[.6,.4,1.6],[.4,0,0])).mesh());scene.add(g);return g});

function animate(c,dt,t){if(c.goal){const p=c.g.position,dx=c.goal.x-p.x,dz=c.goal.z-p.z,d=hypot(dx,dz),st=c.goal.v*dt;if(d<=st){p.x=c.goal.x;p.z=c.goal.z;const f=c.goal.f;c.goal=null;c.v=0;f()}else{p.x+=dx/d*st;p.z+=dz/d*st;c.tr=Math.atan2(dx,dz);c.v=c.goal.v}}
 if(c.ground){c.g.position.y=hy(c.g.position.x,c.g.position.z)+c.yo+(c.hop>0?sin((1-c.hop)*PI)*.55:0);if(c.hop>0)c.hop-=dt*2.6}
 if(c.tr!=null)c.rot+=angd(c.rot,c.tr)*(1-Math.exp(-dt*10));c.g.rotation.y=c.rot;
 const a=clamp(c.v/4,0,1);c.ph+=dt*(c.v>.1?6+c.v*1.5:0);const s=sin(c.ph)*a;c.legs[0].rotation.x=s*.85;c.legs[1].rotation.x=-s*.85;
 const w=c.wave>0?(c.wave-=dt,1):0;c.arms[0].rotation.x=-s*.7;c.arms[1].rotation.x=s*.7*(1-w);c.arms[1].rotation.z=lerp(c.arms[1].rotation.z,w?2.5+sin(t*11)*.35:c.armUp?2.3:c.arms[1].userData.z,1-Math.exp(-dt*12));c.arms[0].rotation.z=lerp(c.arms[0].rotation.z,c.armUp?-2.3:c.arms[0].userData.z,1-Math.exp(-dt*12));
 c.body.position.y=abs(cos(c.ph))*.07*a+sin(t*2.1+c.ph)*.008;c.body.rotation.z=s*.05;c.body.scale.y=1+sin(t*2.1+c.ph)*.012;
 c.talk=max(0,c.talk-dt);c.head.rotation.x=lerp(c.head.rotation.x,(c.look||0)+(c.talk>0?sin(t*13)*.07:0),.25);c.head.rotation.z=sin(t*1.1+c.ph)*.03+(c.talk>0?sin(t*6)*.03:0);
 c.bt-=dt;if(c.bt<-.13)c.bt=rnd(1.6,5);c.eyes.scale.y=c.bt<0?.12:1}

/* ── 발자국 두 줄 ── */
const FP=170;const prints=[['#b3b2dc',.14],['#f3c987',.155]].map(([c,r],i)=>{const g=new T.CircleGeometry(r,12);g.rotateX(-PI/2);g.scale(1,1,1.55);const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:c,transparent:true,opacity:i?.8:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),FP);m.frustumCulled=false;_m.makeScale(0,0,0);for(let j=0;j<FP;j++)m.setMatrixAt(j,_m);m.renderOrder=1;scene.add(m);return{m,i:0}});
function stamp(k,x,z,r){const p=prints[k];_m.compose(V(x,hy(x,z)+.035,z),_q.setFromEuler(_e.set(0,r,0)),V(1,1,1));p.m.setMatrixAt(p.i=(p.i+1)%FP,_m);p.m.instanceMatrix.needsUpdate=true}

/* ── 소리: 오르골과 작은 효과음 ── */
const AU={c:null,on:true,phr:0,song:'walk',
 init(){if(this.c){this.c.resume();return}try{const c=this.c=new(window.AudioContext||window.webkitAudioContext)();this.out=c.createGain();this.out.gain.value=this.on?.8:0;this.out.connect(c.destination);
   const n=c.sampleRate*1.7|0,b=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);for(let i=0;i<n;i++)d[i]=(random()*2-1)*(1-i/n)**3}const v=c.createConvolver();v.buffer=b;const g=c.createGain();g.gain.value=.3;v.connect(g);g.connect(this.out);this.wet=v;
   const nb=c.createBuffer(1,c.sampleRate,c.sampleRate),q=nb.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=random()*2-1;this.nb=nb;this.next=c.currentTime+.3;this.beat=0;setInterval(()=>this.tick(),120)}catch(e){this.c=null}},
 set(on){this.on=on;if(this.c)this.out.gain.setTargetAtTime(on?.8:0,this.c.currentTime,.08)},
 tone(f,t,d,v,type='sine',w=.6){const c=this.c;if(!c)return;const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g);g.connect(this.out);if(w){const x=c.createGain();x.gain.value=w;g.connect(x);x.connect(this.wet)}o.start(t);o.stop(t+d+.05);return o},
 box(m,t,v=.13){const f=440*2**((m-69)/12);this.tone(f,t,1.9,v);this.tone(f*3.01,t,.45,v*.22);this.tone(f*2,t,.9,v*.16)},
 noise(t,d,v,f,q=1,type='bandpass'){const c=this.c;if(!c)return;const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(b);b.connect(g);g.connect(this.out);s.start(t,random()*.5,d+.05)},
 tick(){const c=this.c;if(!c)return;if(this.next<c.currentTime-1)this.next=c.currentTime+.1;const S=SONGS[this.song];while(this.next<c.currentTime+.35){const b=this.beat%S.n,L=S.len;for(const e of S.ev[b]||[]){if(e[3]!=null&&e[3]>=this.phr&&S.grow)continue;this.box(e[1],this.next+(e[0]-b)*L,e[2])}this.beat=(b+1)%S.n;this.next+=L}},
 play(s){if(this.song!==s){this.song=s;this.beat=0;if(this.c)this.next=max(this.next,this.c.currentTime+.4)}},
 fx(k,a){const c=this.c;if(!c||!this.on)return;const t=c.currentTime;
  if(k=='blip')this.tone(a*rnd(.94,1.1),t,.07,.05,'triangle',.1);
  else if(k=='step')this.noise(t,.09,.09,rnd(1500,2300),1.2);
  else if(k=='pop'){const o=this.tone(420,t,.16,.16);o&&o.frequency.exponentialRampToValueAtTime(860,t+.1)}
  else if(k=='chime')[79,83,86,91,95].forEach((m,i)=>this.box(m,t+i*.09,.12));
  else if(k=='dig'){this.noise(t,.18,.3,900,.7);this.noise(t+.16,.16,.22,700,.7)}
  else if(k=='knock')for(let i=0;i<3;i++){const o=this.tone(190,t+i*.42,.13,.5,'triangle');o&&o.frequency.exponentialRampToValueAtTime(95,t+i*.42+.1);this.noise(t+i*.42,.05,.25,500,1)}
  else if(k=='clap')for(let i=0;i<46;i++)this.noise(t+random()*1.7,.05,.11,rnd(900,2000),1.4);
  else if(k=='vroom'){const o=this.tone(70,t,1.1,.13,'sawtooth',0);o&&o.frequency.linearRampToValueAtTime(150,t+.5)}
  else if(k=='brake'){const o=this.tone(1300,t,.35,.05,'sawtooth',.2);o&&o.frequency.linearRampToValueAtTime(800,t+.3)}
  else if(k=='clink')[1900,2500].forEach((f,i)=>this.tone(f*rnd(.95,1.05),t+i*.05,.35,.07));
  else if(k=='fire')for(let i=0;i<14;i++)this.noise(t+random()*1.6,.05,.2,rnd(1200,3000),2);
  else if(k=='wipe')this.noise(t,.3,.14,2600,2);
  else if(k=='bell')[220,440,554,660,1108].forEach((f,i)=>this.tone(f,t,3.6-i*.4,.16/(i*.5+1)));
  else if(k=='blow')this.noise(t,.8,.3,700,.5);
  else if(k=='engine')this.noise(t,.5,.06,120,1,'lowpass')}};
const SONGS={};
{const song=(n,len,mel,ch,grow,v=.15)=>{const ev=Array.from({length:n},()=>[]);for(const[b,m,p]of mel)ev[(b|0)%n].push([b,m+12,v,p]);ch.forEach((c,i)=>c.forEach((m,j)=>ev[(1+i*3+j)%n].push([1+i*3+j>=n?1+i*3+j-n:1+i*3+j,m,j?.045:.07])));return{n,len,ev,grow}};
 const Gm=[43,59,62],Cm=[48,60,64],Dm=[50,57,66],Em=[52,59,67];
 const M=[[0,62],[1,67],[3,71],[3.5,67],[4,71],[6,69],[7,67],[9,64],[10,62]].map(a=>[...a,0]).concat([[12,62],[13,67],[15,71],[15.5,67],[16,71],[18,69],[19,74]].map(a=>[...a,1]),[[24,71],[25,74],[26.5,71],[27,74],[27.5,71],[28,67],[30,62],[31,64],[32.5,67],[33,67],[33.5,64],[34,62]].map(a=>[...a,2]),[[36,62],[37,67],[39,71],[39.5,67],[40,71],[42,69],[43,67]].map(a=>[...a,3]));
 SONGS.walk=song(48,.6,M,[Gm,Gm,Cm,Gm,Gm,Em,Dm,Dm,Gm,Gm,Cm,Gm,Em,Dm,Gm,Gm],true);
 SONGS.full={...SONGS.walk,len:.66,grow:false};
 SONGS.birth=song(24,.46,[[0,62],[.75,62],[1,64],[2,62],[3,67],[4,66],[6,62],[6.75,62],[7,64],[8,62],[9,69],[10,67],[12,62],[12.75,62],[13,74],[14,71],[15,67],[16,66],[17,64],[18,72],[18.75,72],[19,71],[20,67],[21,69],[22,67]],[Gm,Dm,Dm,Gm,Gm,Cm,Gm,Gm],false,.19)}
