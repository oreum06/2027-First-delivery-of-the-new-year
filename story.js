/* 새해 첫 배달 · 조작, 카메라, 이야기 */
'use strict';
const yang=ch.yang, P=yang.g.position, NPCS=['dori','sseng','mung','peng'];
const S={mode:'title',done:[],q:{},name:'',ended:false,p:0,pt:0,t:0};
const KEYN='first-delivery-v1';
const save=()=>{try{localStorage.setItem(KEYN,JSON.stringify({done:S.done,name:S.name,ended:S.ended}))}catch(e){}};
const load=()=>{try{return JSON.parse(localStorage.getItem(KEYN))}catch(e){return null}};
self.claude?.hot?.snapshot?.(()=>({done:S.done,name:S.name,ended:S.ended}));

/* ── 시간 도우미 ── */
const tws=[];const tween=(ms,f)=>new Promise(r=>tws.push({t:0,d:ms/1000,f:f||(()=>{}),r}));const wait=ms=>tween(ms);
const io=t=>t*t*(3-2*t);
const go=(c,x,z,v=3.4)=>new Promise(f=>{c.goal={x,z,v,f}});
const put=(c,x,z,rot)=>{c.goal=null;c.g.position.set(x,hy(x,z)+c.yo,z);if(rot!=null){c.rot=rot;c.tr=null}};
const look=(c,p)=>{const q=c.g.getWorldPosition(V());c.tr=Math.atan2(p.x-q.x,p.z-q.z)};
const wp=c=>c.g.getWorldPosition(V());

/* ── 대화창 ── */
const WHO={yang:['배달 양','#c8475a',560],dori:['도리','#b0642d',760],sseng:['쌩쌩이','#d9651f',470],mung:['뭉치','#7d543b',210],peng:['펭 부장','#39426b',300],gran:['토끼 할머니','#4f8a80',390],mong:['꼬마 양 몽실이','#a87913',880],keep:['등불지기','#a0703a',240],bird:['참새','#6c7bb5',1150],all:['모두 함께','#c8475a',620]};
let adv=null,typing=null,lastTap=0;
const josa=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xAC00;return c>=0&&c<11172&&c%28?a:b};
const voc=()=>S.name+josa(S.name,'아','야');
function say(who,text){return new Promise(res=>{const w=WHO[who],el=$('say');$('talk').hidden=false;$('talk').className=w?'':'narr';$('opts').replaceChildren();$('box').hidden=false;$('nx').hidden=true;
 if(w){$('who').textContent=w[0];$('who').style.background=w[1]}
 const c=ch[who];let i=0;el.textContent='';const chars=[...text];
 typing=setInterval(()=>{i++;el.textContent=chars.slice(0,i).join('');if(c)c.talk=.16;if(w&&i%2&&chars[i-1]!=' ')AU.fx('blip',w[2]);if(i>=chars.length)end()},who?34:42);
 const end=()=>{clearInterval(typing);typing=null;el.textContent=text;$('nx').hidden=false};
 adv=()=>{if(typing)return end();adv=null;res()}})}
const narr=t=>say(null,t);
function hush(){$('talk').hidden=true;adv=null;if(typing){clearInterval(typing);typing=null}}
function choose(...o){return new Promise(r=>{const bare=$('talk').hidden;$('talk').hidden=false;$('box').hidden=bare; /* 대화창이 닫힌 뒤에도 선택지는 꼭 보이게 */$('nx').hidden=true;$('opts').replaceChildren(...o.map((t,i)=>{const b=document.createElement('button');b.textContent=t;b.onclick=e=>{e.stopPropagation();lastTap=performance.now();AU.fx('pop');$('opts').replaceChildren();r(i)};return b}));$('opts').firstChild.focus({preventScroll:true})})}
const tapNext=()=>{const n=performance.now();if(n-lastTap<140)return;lastTap=n;if(adv)adv()};
$('talk').addEventListener('click',e=>{if(!e.target.closest('#opts'))tapNext()});
let capT;function cap(t,ms=3600){const c=$('cap');c.textContent=t;c.style.opacity=1;clearTimeout(capT);capT=setTimeout(()=>c.style.opacity=0,ms)}
function slip(t){return new Promise(r=>{hush();AU.fx('chime');$('slipt').textContent=t;$('slipv').hidden=false;$('slipb').focus({preventScroll:true});$('slipb').onclick=()=>{$('slipv').hidden=true;AU.fx('pop');r()}})}
const fade=async(on,ms=900)=>{$('fade').style.transitionDuration=ms+'ms';$('fade').style.opacity=on?1:0;await wait(ms)};
const goal=t=>$('goal').textContent=t;
let hintT;const hint=(t,ms=7000)=>{$('hint').textContent=t;$('hint').hidden=false;clearTimeout(hintT);hintT=setTimeout(()=>$('hint').hidden=true,ms)};
$('lamps').innerHTML=NPCS.map(()=>'<svg viewBox="0 0 24 36"><path d="M8 7V4.500a4 4 0 0 1 8 0V7" fill="none" stroke="#fffaf1" stroke-width="2.200"/><path class="g" d="M5 9h14v19H5z"/><path d="M3.500 7h17v3h-17zM3.500 27h17v4h-17z" fill="#fffaf1"/><path d="M5 9v19M19 9v19" stroke="#fffaf1" stroke-width="2"/></svg>').join('');
const lampsUI=()=>[...$('lamps').children].forEach((e,i)=>e.classList.toggle('on',i<S.done.length));

/* ── 카메라 ── */
const C={yaw:0,pitch:.36,t:V(0,1.2,12),free:0,shot:null,pos:V(0,4,20),look:V(0,1,0),k:4};
const portrait=()=>cam.aspect<1;
function setShot(pos,lk,cut,k=3.2){C.shot={pos,lk};C.k=k;if(cut){C.pos.copy(pos);C.look.copy(lk)}}
/* 두 캐릭터를 옆에서 비추기 */
function two(a,b,o={}){const A=a.isVector3?a:wp(a),B=b.isVector3?b:wp(b),m=A.clone().add(B).multiplyScalar(.5),d=B.clone().sub(A);d.y=0;const gap=max(1.6,d.length());d.normalize();const q=V(d.z,0,-d.x);
 if(q.dot(C.pos.clone().sub(m))<0)q.negate();if(o.flip)q.negate();const th=o.th??(portrait()?.9:.1);const dir=q.multiplyScalar(cos(th)).addScaledVector(d,-sin(th));
 const h=Math.tan(cam.fov*PI/360),need=(gap*cos(th)/2+1.1)/(h*cam.aspect);const D=max(o.d||5.4,min(need,13))*(o.z||1);
 const pos=m.clone().addScaledVector(dir,D);pos.y=max(hy(pos.x,pos.z)+.7,m.y+(o.up||1.7)+D*.07);setShot(pos,V(m.x,m.y+(o.ly??(portrait()?.25:.5)),m.z),o.cut)}
function camera(dt){if(C.shot){const e=1-Math.exp(-dt*C.k);C.pos.lerp(C.shot.pos,e);C.look.lerp(C.shot.lk,e)}
 else{const f=1-Math.exp(-dt*9);C.t.lerp(V(P.x,P.y+1.25,P.z),f);const D=portrait()?10.5:8.6;const q=V(C.t.x+sin(C.yaw)*cos(C.pitch)*D,C.t.y+sin(C.pitch)*D,C.t.z+cos(C.yaw)*cos(C.pitch)*D);q.y=max(q.y,hy(q.x,q.z)+.6);
  const e=1-Math.exp(-dt*C.k);C.k=min(30,C.k+dt*26);C.pos.lerp(q,e);C.look.lerp(C.t,e)}
 cam.position.copy(C.pos);cam.lookAt(C.look);sky.position.set(C.pos.x,0,C.pos.z)}
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?50:43;cam.updateProjectionMatrix()}addEventListener('resize',resize);resize();

/* ── 입력 ── */
const keys={};let stick=null,drag=null,auto=null;const tmp=V(),MAP={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
addEventListener('keydown',e=>{if(e.target.tagName=='INPUT')return;if(MAP[e.code]){keys[MAP[e.code]]=1;if(S.mode=='play')e.preventDefault()}
 if(['Space','Enter','KeyE'].includes(e.code)&&!e.repeat){if(S.mode=='play'){e.preventDefault();act()}else if(adv&&!e.target.closest?.('#opts')){e.preventDefault();tapNext()}}
 if(/^Digit[123]$/.test(e.code)){const b=$('opts').children[e.code[5]-1];b&&b.click()}});
addEventListener('keyup',e=>{if(MAP[e.code])keys[MAP[e.code]]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const SE=$('stick'),SI=SE.firstElementChild;
cv.addEventListener('pointerdown',e=>{if(S.mode!='play'){tapNext();return}cv.setPointerCapture?.(e.pointerId);const touch=e.pointerType!='mouse';
 if(touch&&!stick&&e.clientX<innerWidth*.5)stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,t:performance.now(),m:0};
 else if(!drag)drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),m:0}});
cv.addEventListener('pointermove',e=>{if(stick?.id==e.pointerId){let dx=e.clientX-stick.x,dy=e.clientY-stick.y;const d=hypot(dx,dy);if(d>9||stick.m){stick.m=1;auto=null;const k=min(1,54/max(d,1));stick.dx=dx*k/54;stick.dy=dy*k/54;SE.style.cssText=`left:${stick.x-62}px;top:${stick.y-62}px;bottom:auto;opacity:1`;SI.style.transform=`translate(${dx*k}px,${dy*k}px)`}}
 else if(drag?.id==e.pointerId){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(hypot(e.clientX-drag.sx,e.clientY-drag.sy)>9)drag.m=1;if(drag.m){C.yaw-=dx*.0062;C.pitch=clamp(C.pitch+dy*.004,.1,1.05);C.free=2.2}}});
const up=e=>{if(stick?.id==e.pointerId){if(!stick.m&&performance.now()-stick.t<420)tapWorld(e.clientX,e.clientY);stick=null;SE.style.cssText='';SI.style.transform=''}
 if(drag?.id==e.pointerId){if(!drag.m&&performance.now()-drag.t<420)tapWorld(e.clientX,e.clientY);drag=null}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{if(stick?.id==e.pointerId){stick=null;SE.style.cssText='';SI.style.transform=''}if(drag?.id==e.pointerId)drag=null});
const ring=new T.Mesh(new T.RingGeometry(.3,.42,28).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#f2b04e',transparent:true,depthWrite:false}));ring.visible=false;scene.add(ring);
const bendY=(x,y,z)=>y-BEND*((x-cam.position.x)**2+(z-cam.position.z)**2);
function tapWorld(cx,cy){if(S.mode!='play')return;let best=null,bd=matchMedia('(pointer:coarse)').matches?74:60;
 for(const th of things){if(!th.on())continue;const p=th.p();tmp.set(p.x,bendY(p.x,p.y+.9,p.z),p.z).project(cam);if(tmp.z>1)continue;const d=hypot((tmp.x+1)/2*innerWidth-cx,(1-tmp.y)/2*innerHeight-cy);if(d<bd){bd=d;best=th}}
 if(best){if(best==near)return act();auto={th:best,s:0};return}
 const dir=V(cx/innerWidth*2-1,1-cy/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize(),p=V();
 for(let t=1;t<70;t+=.3){p.copy(cam.position).addScaledVector(dir,t);if(p.y<bendY(p.x,hy(p.x,p.z),p.z)){auto={x:p.x,z:p.z,s:0};ring.position.set(p.x,hy(p.x,p.z)+.06,p.z);ring.visible=true;ring.userData.t=0;return}}}

/* ── 말 걸 수 있는 것들 ── */
const things=[];let near=null;
function act(){if(S.mode!='play'||!near)return;const t=near;auto=null;AU.fx('pop');scenePlay(t.go)}
$('act').addEventListener('click',e=>{e.stopPropagation();act()});
async function scenePlay(f){S.mode='talk';$('cap').style.opacity=0;$('hint').hidden=true;ring.visible=false;yang.v=0;$('hud').classList.add('off');stick=null;SE.style.cssText='';SI.style.transform='';for(const k in keys)keys[k]=0;
 await f();hush();C.shot=null;C.k=2.5;C.yaw=Math.atan2(C.pos.x-P.x,C.pos.z-P.z);C.free=.6;S.mode='play';$('hud').classList.remove('off');refresh();save()}
const meet=async(c,o)=>{look(yang,wp(c));look(c,P);two(yang,c,o);await wait(350)};

/* ── 길잡이: 빛기둥, 느낌표, 화살표 ── */
const beamT=canvasTex(8,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff0');g.addColorStop(1,'#ffffffcc');c.fillStyle=g;c.fillRect(0,0,w,h)});
const bangT=canvasTex(128,150,c=>{c.fillStyle='#fffaf1';c.beginPath();c.roundRect(14,10,100,100,34);c.fill();c.beginPath();c.moveTo(46,104);c.lineTo(64,138);c.lineTo(82,104);c.fill();c.fillStyle='#c8475a';c.beginPath();c.roundRect(55,26,18,46,9);c.fill();c.beginPath();c.arc(64,90,10,0,7);c.fill()});
const mkBeam=()=>{const g=new T.Group(),b=new T.Mesh(new T.CylinderGeometry(.9,1.15,12,24,1,true),new T.MeshBasicMaterial({map:beamT,color:'#ffcf6a',transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false,opacity:.3}));b.position.y=6;b.frustumCulled=false;const s=new T.Sprite(new T.SpriteMaterial({map:bangT,fog:false}));s.scale.set(.85,1,1);g.add(b,s);g.userData={b,s};g.visible=false;scene.add(g);return g};
const beams=Array.from({length:4},mkBeam);
const arrow=kit(k=>k.add(geo('tri',()=>{const s=new T.Shape();s.moveTo(0,.42);s.lineTo(.3,-.18);s.lineTo(0,-.05);s.lineTo(-.3,-.18);const g=new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false});g.rotateX(PI/2);return g}),'#ffbf3f')).mesh(LIT);scene.add(arrow);arrow.visible=false;
let tgt=null;

/* ── 상황별 목표 ── */
const Q=S.q={dori:{s:0,dig:0},sseng:{s:0},mung:{s:0,log:0},peng:{s:0,wipe:0}};
const left=()=>NPCS.filter(k=>!S.done.includes(k));
const HOME={dori:[-25.600,8],sseng:[17.300,9],mung:[24,-20.200],peng:[-24,-26]};
const mounds=[[-22.500,15.500],[-32,15.500],[-23.500,-.200]].map(([x,z])=>{const g=new T.Group();g.add(kit(k=>k.s(.6,'#ffffff',[0,.08,0],[1.15,.75,1]).s(.38,'#f2f0ff',[.42,.04,.2],[1,.7,1]).s(.3,'#f2f0ff',[-.4,.02,.25],[1,.7,1])).mesh(),glow('#ffe08a',2.6,.55));g.children[1].position.y=.6;g.position.set(x,hy(x,z),z);g.visible=false;scene.add(g);return{g,x,z,dug:false}});
const logs=[[16.500,-16.500],[32.500,-19.500],[28.500,-14.500]].map(([x,z],i)=>{const g=new T.Group();g.add(kit(k=>{for(const[a,b]of[[-.17,.15],[.17,.15],[0,.42]])k.c_(.15,.15,.95,'#96684b',[a,b,0],[PI/2,0,0],12).c_(.12,.12,.97,'#e9c79d',[a,b,0],[PI/2,0,0],12)}).mesh(),glow('#ffe08a',2.6,.5));g.children[1].position.y=.4;g.rotation.y=i*1.2+.4;g.position.set(x,hy(x,z),z);g.visible=false;scene.add(g);return{g,x,z,got:false}});
const sprout=new T.Group();sprout.visible=false;scene.add(sprout);sprout.add(kit(k=>{k.c_(.16,.26,1.7,'#a87a5c',[0,.8,0]).c_(.07,.1,.8,'#a87a5c',[.35,1.5,0],[0,0,-.8]).c_(.07,.1,.8,'#a87a5c',[-.35,1.4,.05],[0,0,.8]);for(const[x,y,z,r,c]of[[0,2.5,0,.85,'#7fc08a'],[.75,2.1,.1,.55,'#93cf98'],[-.75,2,.05,.58,'#8ac893'],[.1,2.2,.6,.55,'#9bd6a0'],[-.1,2.2,-.6,.55,'#7fc08a']])k.s(r,c,[x,y,z],[1,.9,1]);for(let i=0;i<26;i++){const a=i*2.4,y=1.75+(i%9)*.16,r=.98-abs(y-2.2)*.35;k.s(.1,i%2?'#ffd3dc':'#fff3f0',[sin(a)*r,y,cos(a)*r],[1,1,1],0,8)}}).mesh());
/* 거울 속: 짐도 훈장도 없는 진짜 모습 */
const mirG=new T.Group();mirG.position.set(MIR.x,hy(MIR.x,MIR.z)-.05,MIR.z);scene.add(mirG);
const icePl=new T.Mesh(new T.CircleGeometry(1.2,40).scale(1,1.27,1).rotateY(PI/2),new T.MeshBasicMaterial({color:'#b9dcf2',depthWrite:false,stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp}));icePl.position.set(.02,1.85,0);icePl.renderOrder=2;mirG.add(icePl);
const frost=new T.Mesh(icePl.geometry,new T.MeshLambertMaterial({transparent:true,map:canvasTex(256,256,c=>{c.fillStyle='#f4faff';c.fillRect(0,0,256,256);c.strokeStyle='#cfe3f3';c.lineWidth=4;for(let i=0;i<26;i++){const x=sr(0,256),y=sr(0,256);for(let j=0;j<6;j++){c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(j*1.047)*18,y+sin(j*1.047)*18);c.stroke()}}})}));frost.position.set(.1,1.85,0);frost.renderOrder=5;mirG.add(frost);
const MATM=MAT.clone();Object.assign(MATM,{stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc});
const twin=penguin();twin.g.visible=false;twin.s=1;twin.g.traverse(o=>{if(o.isMesh){o.material=MATM;o.renderOrder=3;o.castShadow=false}});
const twinY=lamb({plain:true});twinY.g.visible=false;twinY.g.traverse(o=>{if(o.isMesh){o.material=MATM;o.renderOrder=3;o.castShadow=false}});
function mirror(){const on=Q.peng.s==1||S.near?.mir;for(const[a,b]of[[ch.peng,twin],[yang,twinY]]){const p=a.g.position,d=p.x-MIR.x;const vis=Q.peng.wipe>0&&d>0&&d<5&&abs(p.z-MIR.z)<4;b.g.visible=vis;if(vis){b.g.position.set(MIR.x-d,p.y,p.z);b.rot=b.g.rotation.y=-a.rot;b.tr=null}}}

/* 잔치 소품 */
const tableC=[5.900,6.300,1.150];const party=new T.Group();party.visible=false;scene.add(party);const covered=new T.Group();scene.add(covered);
{const x=5.9,z=6.3,y=hy(x,z);covered.position.set(x,y,z);covered.add(kit(k=>k.b_(1.9,.12,1.3,'#b98a62',[0,.78,0],.05).c_(.08,.08,.75,'#9a6f4c',[-.8,.38,-.5]).c_(.08,.08,.75,'#9a6f4c',[.8,.38,-.5]).c_(.08,.08,.75,'#9a6f4c',[-.8,.38,.5]).c_(.08,.08,.75,'#9a6f4c',[.8,.38,.5]).dome(.62,'#8fb0e0',[0,.84,0],[1.15,1.25,1]).t(.66,.06,'#a5c2ea',[0,.86,0],[PI/2,0,0],[1.08,.95,1]).s(.1,'#a5c2ea',[0,1.64,0])).mesh());COL.push(tableC);
 const py=hy(0,6);party.position.set(0,py,6);party.add(kit(k=>{k.b_(3.9,.14,1.5,'#b98a62',[0,.8,0],.05).b_(4,.5,1.56,'#fffaf1',[0,.66,0],.1);for(let i=0;i<9;i++)k.dome(.22,'#c8475a',[-1.78+i*.445,.5,.79],[1,-.9,.15]);for(const a of[-1.8,1.8])for(const b of[-.6,.6])k.c_(.08,.08,.8,'#9a6f4c',[a,.4,b]);
   k.c_(.72,.72,.06,'#ffe3a8',[0,.95,0]).c_(.6,.6,.28,'#fff8ec',[0,1.1,0],0,30).t(.6,.06,'#ffd9dd',[0,1.22,0],[PI/2,0,0]).c_(.38,.38,.24,'#ffe7ea',[0,1.34,0],0,30).t(.38,.05,'#fff8ec',[0,1.45,0],[PI/2,0,0]);
   for(let i=0;i<9;i++){const a=i*.7;k.s(.075,'#dd4a58',[sin(a)*.5,1.28,cos(a)*.5],[1,1.2,1],0,10)}for(let i=0;i<5;i++){const a=i*1.257+.4;k.s(.06,'#d6953f',[sin(a)*.27,1.5,cos(a)*.27],[1,1.2,1],0,10)}
   k.c_(.035,.035,.26,'#fff3c9',[0,1.58,0]).b_(.075,.05,.075,'#c8475a',[0,1.56,0],.01);
   for(const[x,z]of[[-1.35,.2],[1.35,.2],[-.95,-.35],[.95,-.35]])k.c_(.25,.15,.17,'#fffaf1',[x,.98,z]).c_(.22,.22,.02,'#5f8f63',[x,1.05,z]).s(.05,'#3f6f4a',[x+.05,1.07,z],[1.4,.4,1]).s(.04,'#9a6b4c',[x-.07,1.07,z+.05])}).mesh());
 for(const s of[-1,1])party.add(kit(k=>k.c_(.06,.07,4.8,'#9a6f4c',[s*2.75,2.4,-3.1]).s(.13,'#f2b04e',[s*2.75,4.8,-3.1])).mesh())}
const flame=new T.Group();flame.add(kit(k=>k.s(.055,'#ffb13d',[0,.05,0],[1,1.7,1]).s(.03,'#fff3c0',[0,.04,.03],[1,1.6,1])).mesh(LIT),glow('#ffb850',.75,.6));flame.position.y=1.72;party.add(flame);
const banT=canvasTex(1024,220,()=>{});const ban=new T.Mesh(new T.PlaneGeometry(5.4,1.16,24,1),new T.MeshLambertMaterial({map:banT,side:T.DoubleSide}));{const p=ban.geometry.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/2.7;p.setY(i,p.getY(i)+u*u*.34);p.setZ(i,sin(u*7)*.05)}ban.geometry.computeVertexNormals()}ban.position.set(0,3.95,-3.08);ban.castShadow=true;party.add(ban);
function drawBan(){const c=banT.image.getContext('2d');c.fillStyle='#f0c063';c.fillRect(0,0,1024,220);c.fillStyle='#d9a23f';for(let i=0;i<32;i++)c.fillRect(i*34,0,5,220);c.fillStyle='#c8475a';c.fillRect(0,0,1024,14);c.fillRect(0,206,1024,14);c.fillStyle='#7d2536';c.textAlign='center';c.textBaseline='middle';let s=112;const t=(S.name?voc()+' ':'')+'생일 축하해';do{c.font=`${s}px Jua,"Noto Sans CJK KR",sans-serif`}while(c.measureText(t).width>930&&(s-=6));c.fillText(t,512,118);banT.needsUpdate=true}
/* 꽃종이 */
const CF=240,conf=new T.InstancedMesh(new T.PlaneGeometry(.13,.17),new T.MeshBasicMaterial({side:T.DoubleSide}),CF);conf.frustumCulled=false;conf.visible=false;scene.add(conf);const cfd=Array.from({length:CF},()=>({p:V(rnd(-9,9),rnd(2,12),rnd(-2,14)),r:rnd(0,6),s:rnd(1,3)}));cfd.forEach((_,i)=>conf.setColorAt(i,new T.Color(['#ff8f8f','#ffd36b','#8fd0b0','#9dbcf5','#ffc6d9','#fff3d0'][i%6])));
const orb=glow('#ffc766',3.2,0);scene.add(orb);
const smoke=Array.from({length:5},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:glowT,color:'#fff',transparent:true,depthWrite:false,opacity:0}));scene.add(s);return s});let smokeOn=false;
const winOn=i=>{windows[i].material.color.set('#ffcf70');const g=glow('#ffb850',2.2,.55);g.position.copy(windows[i].position);g.position.z+=.15;scene.add(g);GL.push(g)};

/* ── 세계 상태를 저장된 진행에 맞추기 ── */
function applyDone(k,instant){const m=parcels[k];m.userData.on=false;m.visible=false;
 if(k=='dori'&&instant){sprout.position.set(mounds[2].x,hy(mounds[2].x,mounds[2].z),mounds[2].z);sprout.visible=true;put(ch.dori,mounds[2].x+1.9,mounds[2].z+.6,PI/2);Q.dori.s=3}
 if(k=='sseng'){car.hold=true;car.wheels.forEach(w=>w.geometry=wNew);if(instant){car.a=PI+.25;car.sp=0}Q.sseng.s=3}
 if(k=='mung'&&instant){windows.forEach((_,i)=>winOn(i));smokeOn=true;door.rotation.y=-1.9;doorGlow.material.color.set('#ffd27a');Q.mung.s=3}
 if(k=='peng'&&instant){hat.visible=false;medals.forEach(m=>m.visible=false);WHO.peng[0]='퐁이';frost.visible=false;put(ch.peng,-29.500,-17.500,1.2);Q.peng.s=3;Q.peng.wipe=3}}
function refresh(){lampsUI();const n=S.done.length;AU.phr=n;S.pt=S.ended?1:[0,.17,.33,.48,.62][n];
 if(S.ended)goal('생일 축하해요! 마을을 마음껏 걸어요');
 else if(Q.dori.s==1)goal(`반짝이는 눈 무더기 파 보기  ${Q.dori.dig}/3`);
 else if(Q.mung.s==1)goal(`장작 모으기  ${Q.mung.log}/3`);
 else if(Q.mung.s==2)goal('뭉치에게 장작 가져다주기');
 else if(Q.peng.s==1)goal('펭 부장과 얼음 거울까지 걷기');
 else if(n<4)goal(`배달이 ${['','하나','둘','셋','네 개'][4-n]} 남았어요. 빛기둥으로 가요`);
 else goal('상자에 적힌 곳으로: 언덕 위 등불지기');}
function targets(){if(S.ended)return[];if(Q.dori.s==1)return mounds.filter(m=>!m.dug).map(m=>m.g.position);if(Q.mung.s==1)return logs.filter(l=>!l.got).map(l=>l.g.position);if(Q.mung.s==2)return[ch.mung.g.position];if(Q.peng.s==1)return[V(MIR.x+2,hy(MIR.x+2,MIR.z),MIR.z)];
 const L=left();return L.length?L.map(k=>V(HOME[k][0],hy(...HOME[k]),HOME[k][1])):[ch.keep.g.position]}
const busy=()=>Q.dori.s==1||Q.mung.s==1||Q.mung.s==2||Q.peng.s==1;

/* ───────────── 이야기 ───────────── */
async function give(k,to){const m=parcels[k],a=m.getWorldPosition(V()),b=to.isVector3?to:wp(to).add(V(0,1,0));m.userData.on=false;scene.attach(m);AU.fx('pop');await tween(750,t=>{m.position.lerpVectors(a,b,io(t));m.position.y+=sin(t*PI)*1.3;m.rotation.y+=.05;m.scale.setScalar(t>.85?max(.001,(1-t)/.15):1)});m.visible=false;AU.fx('chime')}
async function finish(k,line){S.done.push(k);applyDone(k);refresh();save();await slip(line);const n=S.done.length;const c=ch[k];
 if(n==1){await say(k,'그런데 너, 누구랑 같이 왔어?\n네 옆에 발자국이 한 줄 더 있는데.');await say('yang','…저 혼자 왔는데요?');await narr('돌아보니 정말이었어요.\n내 발자국 옆에, 누군가의 발자국이 나란히 찍혀 있었어요.')}
 if(n==2){await narr('이상하네. 길마다 눈이 깨끗이 쓸려 있어요.\n마치 내가 올 걸 알고 있었던 것처럼.')}
 if(n==3){await narr('가방은 거의 비었는데, 왜 아직도 어깨가 무거울까요.');await narr('언제부터였더라.\n짐이 없으면 오히려 불안해진 게.')}
 if(n==4){await wait(300);look(yang,C.pos.clone());await say('yang','배달 끝! 이제 집에 가서… 음, 집에 가서 뭐 하지?');parcels.me.visible=true;AU.fx('pop');await narr('어? 가방 맨 밑에 작은 상자가 하나 더 있어요.');await narr('받는 이: ‘너에게’\n보내는 이: ‘언덕 위 등불지기’');await say('yang','나한테 온 거라고요…?\n내 앞으로 뭔가 온 게, 얼마 만이더라.')}}

/* 1. 도리 */
async function dori(){const d=ch.dori;await meet(d);
 if(Q.dori.s==0){await say('dori','구백구십칠, 구백구십팔…\n앗, 말 걸지 마! 까먹잖아!');await say('yang','배달이요. 도토리 한 자루예요.');await say('dori','왔구나! 이걸로 딱 천 개야!\n천 개만 모으면 발 뻗고 자기로 했거든!');hush();await give('dori',d);d.hop=1;await say('dori','천 개다! 야호!');await narr('삼 초쯤 지났어요.');await say('dori','…근데 말이야.\n천백 개면 더 안심되지 않을까?');
  const i=await choose('작년엔 몇 개였는데요?','그럼 잠은 언제 자요?');
  if(i==0){await say('dori','작년엔 백 개. 그땐 오백 개면 된다고 했지.\n어라, 재작년엔 열 개였네?')}else{await say('dori','그러게. 언제 푹 잤더라…\n누가 가져갈까 봐 밤마다 지키느라.')}
  await say('dori','사실 제일 아끼던 건 따로 있어. 내 첫 도토리.');await say('dori','아무것도 없던 겨울에, 누가 우리 집 문 앞에 살짝 놓고 갔어.\n너무 소중해서 꽁꽁 숨겼는데… 숨긴 데를 까먹었어.');await say('dori','근처 눈 무더기 어디쯤일 텐데, 난 창고를 지켜야 해서 못 가.');await say('yang','제가 찾아볼게요.');
  Q.dori.s=1;mounds.forEach(m=>m.g.visible=true)}
 else if(Q.dori.s==1)await say('dori','첫 도토리는 반짝이는 눈 무더기 어딘가에 있을 거야!');
 else await say('dori','음냐… 창고 문 열어 두니까 잠이 솔솔 오네.\n너도 하나 먹고 가. 아니, 두 개!')}
async function dig(m){look(yang,m.g.position);two(yang,m.g.position,{d:4.6});await wait(250);yang.look=.35;AU.fx('dig');await tween(900,t=>{m.g.scale.setScalar(1-io(t)*.95);yang.body.rotation.x=sin(t*PI*4)*.12});yang.body.rotation.x=0;yang.look=0;m.g.visible=false;m.dug=true;const n=++Q.dori.dig;
 if(n==1){await narr('반찬 통 뚜껑이 나왔어요.\n…이게 여기 있었네. 한참 찾았는데.')}
 else if(n==2){await narr('장갑 한 짝이 나왔어요. 안에서 무당벌레가 자고 있어요.\n쉿, 다시 덮어 줬어요.')}
 else{const x=m.x,z=m.z;mounds[2].x=x;mounds[2].z=z;await narr('도토리가… 없어요.\n대신 초록색 싹이 하나 있어요.');hush();sprout.position.set(x,hy(x,z),z);sprout.visible=true;AU.fx('chime');
  const side=V(P.x-x,0,P.z-z).normalize();{const q=portrait()?1.55:1;setShot(V(x+(side.x*2.5+side.z*6.4)*q,hy(x,z)+2.6,z+(side.z*2.5-side.x*6.4)*q),V(x,hy(x,z)+1.1,z),0,2)}await tween(2600,t=>{const e=t<.8?io(t/.8)*1.08:lerp(1.08,1,io((t-.8)/.2));sprout.scale.setScalar(max(.02,e));sprout.rotation.y=(1-t)*1.5});
  const d=ch.dori;put(d,x-side.x*7+side.z*2,z-side.z*7-side.x*2);await go(d,x-side.x*1.9+side.z*.8,z-side.z*1.9-side.x*.8,5.5);look(d,V(x,0,z));birds.forEach((b,i)=>{b.position.set(x+[-.5,.15,.6][i],hy(x,z)+[2.9,3.25,2.75][i],z+[.5,.2,.4][i])});
  await say('dori','내 도토리… 없어졌네.');await say('yang','없어진 게 아니라, 나무가 됐어요.');await say('dori','꼭 쥐고 있던 천 개는 그대로 천 개인데,\n땅에 놓친 하나가… 이렇게 컸네.');await say('bird','짹! 우리는 창고 없는데!\n오늘 아침도 배부르게 먹었는데!');await say('dori','창고가 없다고? 그런데 어떻게 그렇게 잘 자?');await say('bird','짹짹! 매일 챙겨 주시는 분이 있거든!');await say('dori','…배달 양. 나 오늘은 창고 문 열어 둘래.\n다 같이 나눠 먹고, 그리고 좀 잘래.');
  Q.dori.s=3;look(d,P);await finish('dori','저 새들을 보렴.\n너는 새들보다\n훨씬 더 귀하단다.')}}

/* 2. 쌩쌩이 */
async function sseng(){const f=ch.sseng;const cp=()=>car.g.position.clone();look(yang,cp());two(yang,cp(),{d:6.4,up:2});await wait(350);
 if(Q.sseng.s==0){await say('sseng','끼익! 봤어? 봤지?\n방금 나 엄청 멋있었지?');await say('yang','배달이요. 번쩍번쩍 새 바퀴 네 개예요.');await say('sseng','왔구나, 올해 제일 비싼 바퀴!\n이거면 온 마을이 날 돌아볼걸!');hush();await give('sseng',cp().add(V(0,.6,0)));car.wheels.forEach(w=>w.geometry=wNew);AU.fx('vroom');await tween(500,t=>car.hop=sin(t*PI)*.3);car.hop=0;
  const i=await choose('그런데 어디 가는 길이에요?','옆자리는 왜 비어 있어요?');
  if(i==0){await say('sseng','어디…? 음. 그냥, 남들보다 앞으로!');await say('yang','뒤에 아무도 없는데요.');await say('sseng','…그러네. 언제부터 없었지.')}else{await say('sseng','빨리 달리면 다들 어지럽대.\n그래서 늘 혼자 타.');await say('sseng','…원래는 둘이 타려고 산 거였는데.')}
  await say('sseng','이 호숫가를 만 바퀴쯤 돌았거든?\n근데 호수가 어떻게 생겼는지 모르겠어.');await say('yang','그럼 천천히, 딱 한 바퀴만 같이 돌아 볼까요?');await say('sseng','천천히? 그런 건 한 번도 안 해 봤는데…\n좋아, 타!');hush();await ride();
  await say('sseng','시동을 끄니까… 이렇게 조용하구나.');await say('sseng','사실 나, 멈추면 아무도 안 봐 줄까 봐 무서웠어.');await say('yang','…저도 그 마음, 조금 알아요.');await say('sseng','근데 이상하다. 멈췄는데도 너는 옆에 있네.');await finish('sseng','쉴 만한 물가로\n데려다줄게.\n거기서 숨을 돌리렴.')}
 else await say('sseng','물가에 세워 두니까 여기가 명당이네.\n옆자리 비었어. 아무 때나 와서 앉아!')}
async function ride(){const a0=car.a,pr=yang.ground;await fade(1,500);yang.ground=false;car.g.add(yang.g);yang.g.position.set(.38,.4,-.18);yang.g.scale.setScalar(.8);yang.rot=0;yang.tr=null;pack.visible=false;ch.sseng.tr=null;ch.sseng.rot=0;S.ride=1;AU.fx('vroom');
 const lines=['얼음 밑에 물고기가 살고 있었네.','저기 봐, 집집마다 불이 켜져 있어.','천천히 가니까 바람도 안 무섭다.','…천천히 가니까, 네 얼굴이 보여.'];fade(0,700);let li=0;
 await tween(15500,t=>{car.a=a0+lerp(t,io(t),.7)*2*PI;car.sp=t<.96?4:1;
  const c=car.g.position,o=V(c.x-POND[0],0,c.z-POND[1]).normalize(),f=V(-o.z,0,o.x),pt=portrait();const w=sin(t*PI);setShot(V(c.x+f.x*(pt?6.2:4.6)+o.x*(pt?1.6:3.0)*(1-.2*w),hy(c.x,c.z)+(pt?2.6:2),c.z+f.z*(pt?6.2:4.6)+o.z*(pt?1.6:3.0)*(1-.2*w)),V(c.x-o.x*.5,hy(c.x,c.z)+(pt?.9:1.15),c.z-o.z*.5),t<.01,7);
  if(t>.05+li*.235&&li<4)cap(lines[li++],3000)});
 car.sp=0;S.ride=0;await fade(1,500);scene.add(yang.g);yang.g.scale.setScalar(yang.s);yang.ground=pr;pack.visible=true;const c=car.g.position,o=V(c.x-POND[0],0,c.z-POND[1]).normalize();put(yang,c.x+o.x*2.3,c.z+o.z*2.3);look(yang,c);yang.rot=yang.tr;two(yang,c.clone(),{d:6,up:1.9,cut:1});ch.sseng.rot=Math.atan2(o.x,o.z)-car.g.rotation.y;await fade(0,600)}

/* 3. 뭉치 */
async function mung(){const b=ch.mung;await meet(b,{d:6.6,up:2.1,ly:.8});
 if(Q.mung.s==0){await say('mung','에, 에취! 어서 와…\n우리 집 어때? 방이 열두 개야.');await say('yang','배달이요. 금실 커튼이에요.\n…그런데 왜 밖에 나와 계세요?');await say('mung','안이 더 추워서.');hush();await give('mung',b);
  const i=await choose('열두 방에 누가 살아요?','친구들은 자주 놀러 와요?');
  if(i==0)await say('mung','나 하나. 나머지 열한 방엔…\n음, 바람이 살아.');else await say('mung','아직. 방이 하나만 더 있으면, 마당만 더 넓으면,\n그때 부르려고 했거든. 근데 늘 ‘아직’이야.');
  await say('mung','밤마다 누가 문을 두드리긴 해. 똑, 똑, 똑.');await say('mung','근데 한 번도 못 열었어.\n보여 줄 만한 집이 되려면 아직 멀었으니까.');await say('yang','커튼보다 난로가 먼저인 것 같아요.\n장작 좀 모아 올게요!');Q.mung.s=1;logs.forEach(l=>l.g.visible=true)}
 else if(Q.mung.s==1)await say('mung','장작은 집 둘레에 떨어져 있을 거야. 에취!');
 else if(Q.mung.s==2)await hearth();
 else await say('mung','커튼 천으로 커다란 이불을 만들 거야.\n다 같이 덮을 만한 걸로!')}
async function log(l){look(yang,l.g.position);l.got=true;AU.fx('pop');const a=l.g.position.clone();await tween(450,t=>{l.g.position.lerpVectors(a,P,t);l.g.position.y+=sin(t*PI)*1.1;l.g.scale.setScalar(1-t*.9)});l.g.visible=false;if(++Q.mung.log==3){Q.mung.s=2;cap('장작을 다 모았어요. 뭉치에게 가요!')}}
async function hearth(){const b=ch.mung;await say('yang','장작이요! 들어가서 불부터 피워요.');hush();await fade(1,700);yang.g.visible=b.g.visible=false;const hx=24,hz=-24,H=hy(24,-24);const pt=portrait();
 setShot(V(pt?20:17.5,H+3.4,pt?-5:-11.5),V(24,H+(pt?2.6:2.9),-25),1);AU.fx('fire');await fade(0,900);smokeOn=true;await wait(500);for(let i=0;i<12;i++){winOn(i);AU.fx('blip',500+i*60);await wait(190)}
 await narr('열두 개의 창문에 처음으로 불이 켜졌어요.');await say('mung','우와… 우리 집이 이렇게 생겼었구나.');hush();
 setShot(V(pt?22:20,H+2.3,pt?-11:-15),V(24,H+1.3,-23.5),0,1.6);orb.position.set(24,H+1.1,-14);await tween(2600,t=>{orb.material.opacity=min(1,t*3);orb.position.z=-14-t*8.2;const n=t*12|0;if(n!=orb.userData.n){orb.userData.n=n;stamp(1,24+(n%2?.2:-.2),-14-n*.68,PI);AU.fx('step')}});
 AU.fx('knock');await wait(1500);await say('mung','왔, 왔다! 어떡하지?\n커튼도 아직 못 달았는데!');const i=await choose('괜찮아요. 그냥 열어 봐요.','지금 이대로도 충분해요.');await say('mung',i?'이대로도…? 정말 이대로 열어도 돼?':'그, 그냥? …그래. 그냥 열어 볼게.');hush();
 AU.fx('wipe');await tween(1300,t=>{door.rotation.y=-1.9*io(t);doorGlow.material.color.lerpColors(new T.Color('#494d80'),new T.Color('#ffd27a'),t)});await tween(1500,t=>{orb.position.z=-22.2-t*2.2;orb.scale.setScalar(3.2+t*3);orb.material.opacity=1-t});AU.fx('chime');
 put(b,24.8,-21.6,0);put(yang,23,-21,0);yang.g.visible=b.g.visible=true;await narr('따뜻한 빛이 먼저 들어왔어요. 그리고 식탁 위엔,\n둘이 나눠 먹기 딱 좋은 갓 구운 빵이 놓여 있었어요.');two(yang,b,{d:6.4,up:2});look(b,P);look(yang,wp(b));await say('mung','이상하다. 방은 그대로 열두 개인데…\n처음으로 집 같아.');await say('mung','그동안 문밖에서 얼마나 기다리셨을까.');Q.mung.s=3;
 await finish('mung','문밖에서\n두드리고 있단다.\n열면, 같이 밥 먹자.')}

/* 4. 펭 부장 */
const clap=()=>{AU.fx('clap');snowmen.forEach((s,i)=>i<6&&(s.userData.c=1.7))};
async function peng(){const g=ch.peng;
 if(Q.peng.s==0){await meet(g,{d:6.2,up:2.1,ly:.9});await say('peng','흠흠! 나는 펭 부장일세.\n보다시피 훈장이 스물아홉 개지.');await say('yang','배달이요. 서른 번째 훈장이에요.');await say('peng','드디어! 이걸로 모두가 나를…');hush();await give('peng',g);await tween(900,t=>g.body.rotation.z=sin(t*PI*3)*.28*(1-t));await say('peng','어이쿠, 무거… 아니, 영광일세!\n박수! 박수 부탁하네!');hush();clap();g.armUp=true;await wait(2100);g.armUp=false;await say('peng','…벌써 끝났군.\n박수는 왜 항상 이렇게 짧을까.');
  const i=await choose('안 무거워요?','훈장을 떼면 어떻게 돼요?');
  await say('peng',i?'떼면? 글쎄… 마지막으로 떼 본 게 언제더라.\n떼면 아무도 날 못 알아볼 것 같네.':'무겁지. 근데 떼면…\n내가 안 보일 것 같아서 말이야.');
  await say('peng','자네도 알 걸세.\n이런 날까지 짐을 메고 나온 걸 보면.');await narr('배달 양은 대답 대신 웃었어요.\n조금, 들킨 기분이었어요.');await say('yang','저기 얼음 거울까지 같이 걸어요.\n무거우면 제가 천천히 갈게요.');Q.peng.s=1;COL.find(c=>c[0]==-24&&c[1]==-26)[2]=1.95;hush();ch.peng.yo=0;ch.peng.hop=1;await go(g,-25.5,-22.6,3)}
 else if(Q.peng.s==1){await meet(g);await say('peng','거울은 저쪽일세. 헉, 헉… 먼저 가게. 금방 따라가지.')}
 else{await meet(g);await say('peng','방금 미끄럼 여덟 번 탔어! 아무도 안 봤는데\n엄청 재밌었어! 너도 탈래?')}}
async function wipe(){const g=ch.peng;const x=MIR.x+1.9;if(Q.peng.wipe==0){go(yang,x-.65,MIR.z+1.8,3);await go(g,x,MIR.z-.75,3.5);await wait(200);g.tr=-PI/2;yang.tr=-PI/2-.5;const pt=portrait();const H=hy(MIR.x,MIR.z);setShot(V(MIR.x+(pt?7.6:5.6),H+2.3,MIR.z+(pt?1.7:2.5)),V(MIR.x+.5,H+(pt?1:1.25),MIR.z+(pt?.35:.2)),0,2.6);await wait(500);await say('peng','서리가 잔뜩 꼈군. 아무것도 안 보이네.');
   const L=['쓱쓱 닦기','조금 더 닦기','마지막으로 닦기'];for(let i=0;i<3;i++){await choose(L[i]);$('box').hidden=true;AU.fx('wipe');Q.peng.wipe=i+1;const ms=medals.filter((_,j)=>j%3==i);yang.armUp=true;
     await tween(1100,t=>{frost.material.opacity=1-(i+t)/3;ms.forEach((m,j)=>{const u=clamp(t*1.6-j*.08,0,1);if(u>0&&!m.userData.y){m.userData.y=m.position.y;AU.fx('clink')}if(u>0){m.position.y=max(.05,m.userData.y-u*u*1.3);m.position.z+=.012;m.rotation.x=u*3;m.visible=u<1}})});yang.armUp=false}
   frost.visible=false;hush();await tween(600,t=>{hat.position.y=-t*t*1.2;hat.position.z=-t*.9;hat.rotation.x=-t*2;hat.visible=t<1});await wait(300);await say('peng','…이게 누구야.\n훈장 뒤에 웬 꼬마 펭귄이 있었네.');await say('peng','나, 어릴 때 눈밭에서 미끄럼 타는 걸 제일 좋아했는데.\n상 같은 거 안 줘도 말이야.');await say('yang','이름이 뭐예요? 부장님 말고요.');await say('peng','…퐁이. 퐁이야.');WHO.peng[0]='퐁이';g.hop=1;await say('peng','박수 쳐 준 사람은 많았는데,\n이름을 물어봐 준 건 네가 처음이야!');look(g,P);look(yang,wp(g));await say('peng','너는? 배달 양 말고, 진짜 이름은 뭐야?');await say('yang','…어?');yang.look=.5;await narr('이름표를 내려다봤어요.\n오래전에 지워져서, 하얗기만 했어요.');yang.look=0;Q.peng.s=3;await finish('peng','사람은 겉모습을 보지만\n나는 네 마음을\n본단다.')}}

/* 5. 언덕 */
const climb=[[-31,'언덕길에도 눈이 깨끗이 쓸려 있어요.'],[-38,'발자국이 두 줄. 처음부터, 줄곧 두 줄이었네요.'],[-46,'숨이 차지 않아요. 등에 진 게 없어서요.']];
async function hill(){const k=ch.keep;AU.play('full');await meet(k,{d:6.6,up:1.9,ly:.9,th:portrait()?.6:.1});
 await say('keep','왔구나.');await say('yang','저, 배달… 아니, 상자를 받아서요.\n여기 주소가 적혀 있길래.');await say('keep','그래. 내가 보냈단다. 아주 오래전부터.');await say('yang','혹시 길에 눈도 쓸어 두셨어요?\n제 옆에 발자국도…');await say('keep','네가 혼자라고 생각한 날에도, 나란히 걸었지.');await narr('등불지기가 손을 내밀었어요.\n그 손바닥에, 오래된 상처 자국이 있었어요.');
 await say('yang','그런데 저, 오늘은 빈손이에요.\n드릴 게 하나도 없는데…');await say('keep','빈손이라 좋구나.\n이제야 손을 잡을 수 있으니.');
 const i=await choose('아직 해 놓은 게 없는데요.','더 잘하고 나서 오려고 했어요.');
 await say('keep',i?'잘해서 오는 집이 아니란다.\n지쳤을 때 오라고 불을 켜 둔 집이지.':'네가 무얼 해내기 전에, 무얼 갖기 전에\n나는 이미 너를 기뻐했단다.');await say('keep','자, 상자를 열어 보렴.');hush();await give('me',P.clone().add(V(sin(yang.rot)*.7,1.1,cos(yang.rot)*.7)));await narr('상자 안에는 새 이름표가 들어 있었어요.\n아직 아무것도 적혀 있지 않은.');await say('keep','무슨 일을 하는 누구 말고.\n누구의 무엇 말고.');
 if(GIFT.name){await say('keep','네 진짜 이름을 들려주겠니?');await choose(`제 이름은… ${GIFT.name}${josa(GIFT.name,'이에요','예요')}.`);hush();S.name=GIFT.name}else{hush();S.name=await askName()}save();drawTag(S.name);tag.scale.setScalar(1.45);tag.position.set(0,.68,.5);tag.rotation.y=0;WHO.yang[0]=S.name;const f=V(sin(yang.rot),0,cos(yang.rot));
 {const q=P.clone().addScaledVector(f,portrait()?3:2.3).add(V(f.z*.8,1.05,-f.x*.8));k.g.visible=false;setShot(q,P.clone().add(V(0,.82,0)),1,2.4)}AU.fx('chime');await wait(900);await say('keep',`${S.name}.`);await say('keep',`그래, ${S.name}.\n한 번도 잊은 적 없는 이름이지.`);await narr('이름표에 글씨가 새겨졌어요.\n이번엔 지워지지 않을 것 같았어요.');
 k.g.visible=true;two(yang,k,{d:5.6,up:1.7,ly:.9,th:portrait()?.6:.1});await say('keep',`수고하고 무거운 짐 진 ${voc()}.\n이제 내게 와서 쉬렴.`);await say('keep','내가 너를 지명하여 불렀으니,\n너는 내 것이란다.');hush();await wait(1300);await say('keep','그리고 오늘이 무슨 날인지도 안단다.');await say('yang','…새해 첫날이요?');await say('keep','그것도 맞지. 하지만 내게는,\n네가 태어난 날이란다.');hush();
 S.pt=1;S.fast=1;const H=hy(0,-55);setShot(V(.5,H+1.9,portrait()?-45:-47.6),V(.5,H+(portrait()?3.6:3.1),-62),0,1.1);yang.tr=PI+.1;k.tr=PI;S.bell=7;for(let i=0;i<3;i++){AU.fx('bell');await wait(1700)}await narr('해가 떠올라요.\n언덕 아래에서 시끌시끌한 소리가 들려와요.');await say('all',`${voc()}!\n빨리 내려와! 다 식어!`);hush();await fade(1,1100);await feast()}
const askName=()=>new Promise(r=>{const v=$('askv'),n=$('nm');v.hidden=false;n.value=S.name||'';$('nmb').disabled=!n.value.trim();n.focus({preventScroll:true});n.oninput=()=>$('nmb').disabled=!n.value.trim();v.onsubmit=e=>{e.preventDefault();let t=n.value.trim();if(!t)return;if(/^[김이박최정강조윤장임한오서신권황안송류유전홍고문양손배백허남심노하곽성차주우구민][가-힣]{2}$/.test(t))t=t.slice(1);n.blur();v.hidden=true;r(t)}});

/* 6. 생일 */
function seats(){const k=portrait()?.58:1,z=v=>portrait()?v-.5:v;yang.yo=.95;put(yang,0,4.6,0);put(ch.keep,-4.9*k,1.9,.35);put(ch.mung,-3*k,portrait()?2.6:4,.35);put(ch.peng,-1.55*k-(portrait()?.3:0),portrait()?4.3:4.7,.2);put(ch.dori,1.55*k+(portrait()?.3:0),portrait()?4.3:4.7,-.2);ch.sseng.ground=true;scene.add(ch.sseng.g);ch.sseng.g.scale.setScalar(ch.sseng.s);put(ch.sseng,2.8*k,portrait()?2.6:4.1,-.35);put(ch.gran,portrait()?2.35:4.1,portrait()?4:5.3,-.6);put(ch.mong,portrait()?-1.5:1.9,portrait()?7.6:7.3,portrait()?2.5:-2.4);for(const c of[ch.keep,ch.mung,ch.peng,ch.dori,ch.sseng,ch.gran])c.tr=c.rot;birds.forEach((b,i)=>b.position.set([-1.5,.3,1.7][i],party.position.y+[4.65,4.45,4.67][i],2.92))}
async function feast(){covered.visible=false;tableC[2]=0;party.visible=true;drawBan();COL.push([0,6,1.5]);snowmen[6].visible=false;ch.peng.yo=0;seats();car.hold=true;car.a=PI+.3;car.sp=0;S.p=S.pt=1;const pt=portrait(),H=hy(0,6);
 setShot(V(pt?0:.6,H+(pt?3.6:2.9),pt?17.5:14.6),V(0,H+(pt?1.3:1.8),pt?4:3.6),1,1.2);AU.play('birth');await fade(0,1200);for(const c of['dori','peng','sseng','mong','mung','gran'])ch[c].armUp=true;yang.hop=1;conf.visible=true;await say('all',`${voc()}, 생일 축하해!`);for(const c in ch)ch[c].armUp=false;
 await say('mong','짠! 비밀이 이거였어요!\n안 들키느라 얼마나 힘들었다고요!');await say('gran','미역국 냄새, 기분 탓이라고 한 거\n다 거짓말이야. 호호.');await say('dori','도토리 케이크야! 창고 탈탈 털었어!');await say('sseng','내가 실어 왔어. 천천히 와서 하나도 안 쏟았지!');await say('mung','금실 커튼은 현수막이 됐어.\n역시 이럴 때 쓰는 거였네.');await say('peng','내 훈장 서른 개는 케이크 받침으로 썼어!\n반짝반짝하지?');
 setShot(V(pt?0:.9,H+(pt?3:2.6),pt?12.6:10.6),V(0,H+(pt?1.35:1.6),pt?4.8:5),0,1.6);await narr('촛불 앞에서 눈을 감아요.\n오늘은 나를 위한 소원을 빌어도 되는 날이에요.');yang.eyes.visible=false;await choose('후— 촛불 불기');$('box').hidden=true;AU.fx('blow');yang.look=.15;await tween(700,t=>flame.scale.set(1+t,1-t*.9,1));flame.visible=false;yang.look=0;yang.eyes.visible=true;AU.fx('chime');yang.hop=1;for(const c of['dori','peng','sseng','mong','mung','gran'])ch[c].hop=1;S.burst=1;await wait(1300);
 await say('mong','편지도 있어요. 꾹꾹 눌러 썼어요!');hush();await letter();AU.play('full');await ending();}
const letter=()=>new Promise(r=>{$('lett').textContent=GIFT.letter;$('letf').textContent=GIFT.from;$('letv').hidden=false;$('letv').scrollTop=0;$('letb').onclick=()=>{$('letv').hidden=true;r()}});
const VERSES=[['도리의 나무 아래','너는 새들보다 훨씬 더 귀하단다','공중의 새를 보라 심지도 않고 거두지도 않고 창고에 모아 들이지도 아니하되 너희 천부께서 기르시나니 너희는 이것들보다 귀하지 아니하냐','마태복음 6:26'],['쌩쌩이의 호숫가','쉴 만한 물가로 데려다줄게','그가 나를 푸른 초장에 누이시며 쉴만한 물 가으로 인도하시는도다','시편 23:2'],['뭉치네 문 앞','열면, 같이 밥 먹자','볼찌어다 내가 문밖에 서서 두드리노니 누구든지 내 음성을 듣고 문을 열면 내가 그에게로 들어가 그로 더불어 먹고 그는 나로 더불어 먹으리라','요한계시록 3:20'],['퐁이의 얼음 거울','나는 네 마음을 본단다','사람은 외모를 보거니와 나 여호와는 중심을 보느니라','사무엘상 16:7'],['언덕 위에서','이제 내게 와서 쉬렴','수고하고 무거운 짐진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라','마태복음 11:28'],['새 이름표에','너는 내 것이란다','너는 두려워 말라 내가 너를 구속하였고 내가 너를 지명하여 불렀나니 너는 내 것이라','이사야 43:1'],['그리고 네 생일에','너를 기뻐한단다','그가 너로 인하여 기쁨을 이기지 못하여 하시며 너를 잠잠히 사랑하시며 너로 인하여 즐거이 부르며 기뻐하시리라','스바냐 3:17']];
function ending(){return new Promise(r=>{S.ended=true;save();$('endp').textContent=`주머니 속 쪽지를 펼쳐 보니 모두 한 분의 글씨였어요. 아주 오래전부터 ${S.name}에게 부치던 편지였어요.`;$('endl').replaceChildren(...VERSES.map(v=>{const l=document.createElement('li');for(const[t,x]of[['span',v[0]],['b',v[1]]]){const e=document.createElement(t);e.textContent=x;l.append(e)}const q=document.createElement('q');q.textContent=v[2]+' ';const c=document.createElement('cite');c.textContent=v[3];q.append(c);l.append(q);return l}));$('endv').hidden=false;$('endv').scrollTop=0;$('stay').onclick=()=>{$('endv').hidden=true;yang.yo=0;put(yang,.2,9.5,0);r()};$('re').onclick=restart})}
function restart(){try{localStorage.removeItem(KEYN)}catch(e){}S.done=[];S.name='';S.ended=false;location.reload()}

/* 곁가지 대화 */
let gi=0,mi=0;
async function gran(){const g=ch.gran;await meet(g);if(S.ended){await say('gran',`${voc()}, 미역국은 두 그릇 먹는 거야.\n오늘은 설거지 금지!`);return}
 if(gi++%2==0){await say('gran','새해 복 많이 받아요!\n떡국 한 그릇 하고 가. 밥은 먹었고?');const i=await choose('이것만 배달하고 먹을게요.','그런데… 미역 냄새가 나요?');if(i==0)await say('gran','늘 그 말이지. 떡국은 안 식게 두마.\n너도 좀 식지 말고.');else{await say('gran','어머, 아니야! 떡국이야, 떡국!\n기분 탓이지, 호호호.')}}else await say('gran','국자가 왜 두 개냐고? …비밀이란다.\n어서 가 봐, 어서.')}
async function mong(){const m=ch.mong;await meet(m,{d:4.6,up:1.4});if(S.ended){await say('mong','있잖아요, 오늘 하루 종일 놀 거죠?\n약속!');return}
 if(mi++%2==0){await say('mong','앗! 안 돼요! 보면 안 돼요!');await say('yang','뭘 만드는 건데?');await say('mong','아무것도 아니에요! 그냥 천이에요!\n…천 밑에도 천이에요!')}else{await say('mong','오늘은 일찍 끝나요?');const i=await choose('이것만 하고 놀자.','응, 금방 올게.');await say('mong',i?'진짜죠? 손가락 걸었어요!':'그 말 어제도 했는데…\n괜찮아요! 오늘은 기다릴 이유가 있거든요. 히히.')}}
async function bird(){look(yang,birds[1].position);two(yang,birds[1].position.clone().setY(hy(P.x,P.z)));await say('bird',S.ended?'짹짹! 생일 축하 노래는 우리가 제일 잘해!':['짹! 짐이 많네! 내려놔도 되는데!','짹? 우리는 내일 걱정 안 해! 내일 걱정은 내일 거야!','짹짹! 오늘 해 뜨는 거 봤어? 공짜야, 저거!'][random()*3|0])}
async function keepEnd(){const k=ch.keep;await meet(k,{d:6,ly:.9});await say('keep',`${voc()}, 내일도 같이 걷자꾸나.`)}

const DN=c=>()=>S.done.includes(c);
things.push({p:()=>ch.dori.g.position,r:2.8,v:'말 걸기',on:()=>1,go:dori},
 {p:()=>car.g.position,r:S.ended?0:3.6,v:'말 걸기',on:()=>!S.ended&&car.sp<.4,go:sseng},{p:()=>ch.sseng.g.position,r:2.4,v:'말 걸기',on:()=>S.ended,go:async()=>{await meet(ch.sseng);await say('sseng','이따 드라이브 갈래? 천천히, 호숫가로!')}},
 {p:()=>ch.mung.g.position,r:3,v:'말 걸기',on:()=>1,go:mung},{p:()=>ch.peng.g.position,r:3.3,v:'말 걸기',on:()=>!(Q.peng.s==1&&hypot(P.x-MIR.x,P.z-MIR.z)<4.6),go:peng},
 {p:()=>V(MIR.x+1,hy(MIR.x+1,MIR.z),MIR.z),r:3.4,v:'거울 보기',on:()=>Q.peng.s==1&&hypot(ch.peng.g.position.x-MIR.x,ch.peng.g.position.z-MIR.z)<7,go:wipe},
 {p:()=>ch.gran.g.position,r:2.4,v:'말 걸기',on:()=>1,go:gran},{p:()=>ch.mong.g.position,r:2.1,v:'말 걸기',on:()=>1,go:mong},{p:()=>birds[1].position,r:2.2,v:'말 걸기',on:()=>!S.ended&&!S.done.includes('dori'),go:bird},
 {p:()=>ch.keep.g.position,r:4,v:'말 걸기',on:()=>S.ended||left().length==0,go:()=>S.ended?keepEnd():hill()},
 ...mounds.map(m=>({p:()=>m.g.position,r:1.9,v:'눈 파기',on:()=>Q.dori.s==1&&!m.dug,go:()=>dig(m)})),...logs.map(l=>({p:()=>l.g.position,r:1.9,v:'장작 줍기',on:()=>Q.mung.s==1&&!l.got,go:()=>log(l)})));

/* ── 걷기 ── */
let dist=0,lr=1,hist=[],moved=0,stepT=0,gateT=0;
function walk(dt){let mx=(keys.r||0)-(keys.l||0),my=(keys.u||0)-(keys.d||0);if(mx||my)auto=null;if(stick?.m){mx=stick.dx;my=-stick.dy}let m=min(1,hypot(mx,my)),dx=0,dz=0;
 if(m>.12){const a=Math.atan2(mx,my);const w=C.yaw+PI-a;dx=sin(w);dz=cos(w)}else m=0;
 if(!m&&auto){const p=auto.th?auto.th.p():auto,x=p.x-P.x,z=p.z-P.z,d=hypot(x,z);if(auto.th&&d<auto.th.r*.85){const th=auto.th;auto=null;if(th.on()){near=th;return act()}}else if(d<.25)auto=null;else{dx=x/d;dz=z/d;m=min(1,.35+d*.6);if(auto.av>0){auto.av-=dt;const f=auto.sd*1.25,a=dx;dx=a*cos(f)-dz*sin(f);dz=a*sin(f)+dz*cos(f)}}}
 const sp=[4.1,4.7,5.3,5.9,6.6][S.done.length]*m,ox=P.x,oz=P.z;
 if(m){P.x+=dx*sp*dt;P.z+=dz*sp*dt;yang.tr=Math.atan2(dx,dz);C.free-=dt;if(C.free<=0){const d=angd(C.yaw,yang.tr+PI);C.yaw+=d*min(1,dt*1.5)*(abs(d)>2.5?.25:1);C.pitch=lerp(C.pitch,.34,dt*.5)}}
 for(let i=0;i<2;i++){for(const[x,z,r]of COL)push(x,z,r+.42);for(const c of['dori','mung','peng','gran','mong','keep'])if(ch[c].g.visible&&!(c=='peng'&&Q.peng.s==1))push(ch[c].g.position.x,ch[c].g.position.z,.45*ch[c].s+.35);if(!S.ended||1)push(car.g.position.x,car.g.position.z,1.75)}
 const e=edge(P.x,P.z);if(e>1){const k=1/Math.sqrt(e);P.x*=k;P.z=(P.z+18)*k-18}
 if(left().length&&!S.ended){const d=hypot(P.x,P.z+58);if(d<29.5){P.x=P.x/d*29.5;P.z=(P.z+58)/d*29.5-58;if(S.t>gateT){gateT=S.t+6;cap('짐이 무거워서 언덕은 아직 못 오르겠어요.')}}}
 const q=hypot(P.x-ox,P.z-oz);yang.v=lerp(yang.v,q/dt,1-Math.exp(-dt*14));dist+=q;moved+=q;if(auto&&q<sp*dt*.5){auto.s+=dt;if(!(auto.av>0)){auto.av=.5;auto.sd=auto.s>1?-auto.sd:Math.sign(dx*(P.z-oz)-dz*(P.x-ox))||1;if(auto.s>1)auto.s=.2,auto.n=(auto.n||0)+1}if(auto.n>3)auto=null}
 if(dist>.62){dist=0;lr=-lr;const r=yang.rot,sx=cos(r),sz=-sin(r);stamp(0,P.x+sx*.14*lr,P.z+sz*.14*lr,r);AU.fx('step');if(!S.ended)hist.push([S.t+.55,P.x+sx*1.05+sx*.16*lr,P.z+sz*1.05+sz*.16*lr,r])}
 while(hist.length&&hist[0][0]<S.t){const h=hist.shift();let ok=1;for(const[x,z,r]of COL)if(hypot(h[1]-x,h[2]-z)<r)ok=0;if(ok)stamp(1,h[1],h[2],h[3])}
 if(!left().length&&!S.ended)for(const c of climb)if(!c[2]&&P.z<c[0]&&abs(P.x)<9){c[2]=1;cap(c[1],4200)}}
function push(x,z,r){const dx=P.x-x,dz=P.z-z,d=hypot(dx,dz);if(d<r&&d>.0001){P.x=x+dx/d*r;P.z=z+dz/d*r}}

/* ── 매 프레임 ── */
let last=0,slow=0,fr=0;
function frame(ts){requestAnimationFrame(frame);const raw=(ts-last)/1000;last=ts;step(min(.05,max(.001,raw)));R.render(scene,cam);
 if(raw<.3&&S.t>3){slow=lerp(slow,raw,.03);if(++fr>90&&slow>.03){fr=0;if(DPR>1){DPR=max(1,DPR*.8);R.setPixelRatio(DPR);resize()}else if(R.shadowMap.type!=T.BasicShadowMap&&slow>.045){R.shadowMap.type=T.BasicShadowMap;sun.shadow.mapSize.set(768,768);sun.shadow.map?.dispose();sun.shadow.map=null;scene.traverse(o=>o.material&&(o.material.needsUpdate=true))}}}}
function step(dt){const t=S.t+=dt;
 for(let i=tws.length-1;i>=0;i--){const w=tws[i];w.t+=dt;const u=min(1,w.t/w.d);w.f(u);if(u>=1){tws.splice(i,1);w.r()}}
 if(S.mode=='play')walk(dt);else if(!yang.goal)yang.v=lerp(yang.v,0,1-Math.exp(-dt*12));
 /* 시간 */
 let pt=S.pt;if(!S.ended&&!left().length&&pt<1)pt=.62+.2*ss(-28,-54,P.z);S.p+=(pt-S.p)*(1-Math.exp(-dt*(S.fast?.55:.6)));if(S.lp==null||abs(S.p-S.lp)>.0008){daylight(S.p);S.lp=S.p}
 /* 자동차 */
 if(!S.ride){const d=hypot(P.x-car.g.position.x,P.z-car.g.position.z);const goalV=car.hold||S.mode=='talk'&&car.sp<.5?0:d<6.2&&S.mode!='title'?0:d<9&&car.sp<.5?0:12.5;const was=car.sp;car.sp+=clamp(goalV-car.sp,-dt*26,dt*9);car.sp=max(0,car.sp);if(was>3&&goalV==0&&!car.bk){car.bk=1;if(d<14)AU.fx('brake')}if(goalV>0)car.bk=0;car.a+=car.sp/RING*dt}
 {const x=POND[0]+cos(car.a)*RING,z=POND[1]+sin(car.a)*RING;car.g.position.set(x,hy(x,z)+(S.ride?sin(t*9)*.015:car.hop||0),z);car.g.rotation.y=Math.atan2(-sin(car.a),cos(car.a));car.wheels.forEach(w=>w.rotation.x+=car.sp*dt*3);car.g.rotation.z=-car.sp*.004}
 if(!S.ride&&ch.sseng.g.parent==car.g&&S.mode=='play'&&car.sp>.5)ch.sseng.tr=0;else if(ch.sseng.g.parent==car.g&&S.mode=='talk'&&!S.ride&&car.sp<.5)ch.sseng.tr=Math.atan2(P.x-car.g.position.x,P.z-car.g.position.z)-car.g.rotation.y;
 /* 따라오는 펭귄 */
 if(Q.peng.s==1&&S.mode=='play'){const g=ch.peng,p=g.g.position,d=hypot(P.x-p.x,P.z-p.z);if(d>2.1){const v=min(6.2,1.5+d*1.3);p.x+=(P.x-p.x)/d*v*dt;p.z+=(P.z-p.z)/d*v*dt;g.tr=Math.atan2(P.x-p.x,P.z-p.z);g.v=v}else g.v=0}else if(!ch.peng.goal)ch.peng.v=0;
 for(const k in ch)if(ch[k].g.visible)animate(ch[k],dt,t);if(twin.g.visible)animate(twin,dt,t);if(twinY.g.visible)animate(twinY,dt,t);mirror();
 settle(dt);pack.rotation.z=sin(yang.ph)*.045*min(1,yang.v/3)+sin(t*2)*.008;pack.rotation.x=-.04*min(1,yang.v/4);
 birds.forEach((b,i)=>{b.children[0].position.y=max(0,sin(t*5+i*2.1)-.75)*.5;b.rotation.y=sin(t*.7+i*2)*.9});
 snowmen.forEach((s,i)=>{if(s.userData.c>0){s.userData.c-=dt;s.scale.set(1,1+abs(sin(t*13+i))*.16,1);s.rotation.z=sin(t*13+i)*.09}else{s.scale.y=1;s.rotation.z=0}});
 if(S.bell>0){S.bell-=dt;bell.rotation.x=sin(t*4)*.6*min(1,S.bell/2)}
 /* 언덕 등불 */
 for(const l of LAMPS){const on=S.ended||(!left().length&&P.z<l.z+5&&S.mode!='title');l.on=clamp(l.on+(on?dt*2:-dt*2),0,1);l.g.material.opacity=l.on*lerp(.85,.4,ss(.6,1,S.p));l.m.material.color.set('#8288b5').lerp(tcol,l.on)}
 {const k=ch.keep.g.position;keepL.position.set(k.x+.5,k.y+1.4,k.z+1);keepL.intensity=lerp(3.5,.7,ss(.4,.8,S.p));for(const g of GL)g.material.opacity=g.userData.o*lerp(1,.3,ss(.5,1,S.p))}
 smoke.forEach((s,i)=>{const u=(t*.22+i/5)%1;s.material.opacity=smokeOn?(1-u)*min(1,u*6)*.55:0;s.position.set(26.6+sin(t*.5+i)*.3+u*1.2,hy(24,-27)+8.4+u*4,-28);s.scale.setScalar(1+u*2.6)});
 if(party.visible){ban.rotation.x=sin(t*1.3)*.03;if(flame.visible)flame.children[0].scale.set(1,1+sin(t*17)*.12,1)}
 if(conf.visible){if(S.burst){S.burst=0;cfd.forEach(c=>c.p.set(P.x+rnd(-7,7),P.y+rnd(4,10),P.z+rnd(-3,8)))}cfd.forEach((c,i)=>{c.p.y-=c.s*.55*dt;c.p.x+=sin(t+c.r)*.5*dt;if(c.p.y<hy(c.p.x,c.p.z)-.5)c.p.set(P.x+rnd(-9,9),P.y+rnd(8,12),P.z+rnd(-6,9));_m.compose(c.p,_q.setFromEuler(_e.set(t*c.s+c.r,t*1.3+c.r,c.r)),V(1,1,1));conf.setMatrixAt(i,_m)});conf.instanceMatrix.needsUpdate=true}
 /* 길잡이 */
 const play=S.mode=='play',L=play?targets():[];beams.forEach((b,i)=>{const p=L[i];b.visible=!!p;if(p){b.position.copy(p);const d=hypot(P.x-p.x,P.z-p.z);b.userData.b.material.opacity=.3*ss(1.5,7,d);b.userData.s.position.y=(busy()&&Q.peng.s!=1&&Q.mung.s!=2?1.7:3.1)+sin(t*3)*.12}});
 if(play&&L.length){let b=L[0],bd=1e9;for(const p of L){let d=hypot(P.x-p.x,P.z-p.z);if(tgt&&hypot(tgt.x-p.x,tgt.z-p.z)<.5)d*=.6;if(d<bd){bd=d;b=p}}tgt=b;const a=Math.atan2(b.x-P.x,b.z-P.z),d=hypot(P.x-b.x,P.z-b.z);arrow.visible=d>4;arrow.position.set(P.x+sin(a)*1.55,P.y+.16+sin(t*4)*.04,P.z+cos(a)*1.55);arrow.rotation.y=a}else arrow.visible=false;
 if(ring.visible){const u=ring.userData.t+=dt*1.6;ring.scale.setScalar(1+u*.6);ring.material.opacity=1-u;if(u>=1)ring.visible=false}
 if(play){let b=null,bd=1e9;for(const th of things)if(th.on()){const p=th.p(),d=hypot(p.x-P.x,p.z-P.z);if(d<th.r&&d<bd){bd=d;b=th}}if(b!==near){near=b;const a=$('act');a.hidden=!b;if(b){a.textContent=b.v;const k=document.createElement('kbd');k.textContent='Space';a.append(k)}}}
 camera(dt);snowfall(dt,C.look,t);sun.target.position.set(C.look.x,hy(C.look.x,C.look.z),C.look.z);sun.position.copy(sun.target.position).add(V(20,30,16));
 if(S.mode=='title')titleCam(t)}
const tcol=new T.Color('#ffdf9a');
function titleCam(t){const pt=portrait(),x=.6+sin(t*.16)*.7;setShot(pt?V(x,hy(0,12)+2.3,21.5):V(1+x,hy(0,12)+1.9,18.600),pt?V(0,hy(0,12)+1.5,8):V(-2.1,hy(0,12)+1.75,8),S.t<.2,1.5)}

/* ── 시작 ── */
put(yang,.2,12,0);
put(ch.dori,-26.700,8,PI/2);put(ch.mung,24,-20.9,0);ch.peng.yo=PODY;put(ch.peng,-24,-26,0);put(ch.gran,-5,2.2,.6);put(ch.mong,4.3,5.3,-.5);put(ch.keep,.9,-56.2,0);
birds.forEach((b,i)=>{const t=(i+1)/4;b.position.set(lerp(-4,-9,t),hy(lerp(-4,-9,t),lerp(9,8,t))+.9,lerp(9,8,t))});
for(const c in ch)if(c!='sseng')ch[c].tr=ch[c].rot;
function signs(){for(const[x,z,ry,s]of[[-10.500,4.800,.9,'도토리 숲'],[10.800,4.800,-.9,'쌩쌩 호수'],[6.8,-6.800,-.5,'방 열두 개 집'],[-6.8,-6.800,.5,'최고상 광장'],[3,-24.500,-.15,'등불 언덕']]){const g=new T.Group();g.add(kit(k=>k.c_(.07,.09,1.3,'#9a6f4c',[0,.6,0]).b_(1.9,.62,.12,'#d9b184',[0,1.25,0],.06).b_(2,.12,.2,'#fff',[0,1.58,0],.06)).mesh());
  const m=new T.Mesh(new T.PlaneGeometry(1.75,.5),new T.MeshLambertMaterial({transparent:true,map:canvasTex(448,128,c=>{c.fillStyle='#5a3a2b';c.textAlign='center';c.textBaseline='middle';let f=76;do{c.font=`${f}px Jua,"Noto Sans CJK KR",sans-serif`}while(c.measureText(s).width>420&&(f-=4));c.fillText(s,224,68)})}));m.position.set(0,1.25,.07);const m2=m.clone();m2.position.z=-.07;m2.rotation.y=PI;g.add(m,m2);g.position.set(x,hy(x,z),z);g.rotation.y=ry;scene.add(g);COL.push([x,z,.5])}
 const b=new T.Mesh(new T.PlaneGeometry(3.4,.95),new T.MeshLambertMaterial({map:canvasTex(512,144,c=>{c.fillStyle='#c8475a';c.fillRect(0,0,512,144);c.strokeStyle='#ffd76a';c.lineWidth=8;c.strokeRect(10,10,492,124);c.fillStyle='#fff6dc';c.textAlign='center';c.textBaseline='middle';c.font='84px Jua,"Noto Sans CJK KR",sans-serif';c.fillText('이달의 최고상',256,78)})}));b.position.set(-24,hy(-24,-33)+8.2,-30.62);scene.add(b)}
async function intro(){C.yaw=0;S.mode='talk';yang.wave=0;const H=hy(0,12);$('skip').hidden=false;let sk=false;const skip=new Promise(r=>$('skip').onclick=()=>{sk=true;r()});
 const run=async()=>{setShot(V(13,H+9,22),V(-3,H+1,-8),0,.9);await narr('1월 1일, 새벽이에요.\n마을에서 제일 먼저 일어나는 건 언제나 배달 양이에요.');if(sk)return;
  setShot(V(portrait()?1.6:2.6,H+1.7,portrait()?17:15.800),V(0,H+.75,12),0,1.8);await narr('다들 이렇게 불러요.\n‘배달 양!’ ‘저기요!’ ‘여기 빨리 좀요!’');if(sk)return;yang.look=.45;await narr('원래는 이름이 있었는데, 부를 일이 없다 보니\n이름표 글씨가 하얗게 지워졌어요.');if(sk)return;yang.look=0;
  setShot(V(-2.8,H+2.2,portrait()?6.6:8),V(0,H+1.3,12),0,1.6);yang.tr=PI-.25;await narr('오늘이 무슨 날인지 배달 양은 알아요.\n하지만 말하지 않았어요. 새해라 다들 바쁘니까요.');if(sk)return;await say('yang','영차. 짐이 네 개네.\n이것만 다 나르면, 그땐 좀 쉬어야지.')};
 await Promise.race([run(),skip]);$('skip').hidden=true;yang.look=0;yang.tr=PI;hush()}
async function begin(fresh){AU.init();$('title').style.opacity=0;$('title').style.pointerEvents='none';setTimeout(()=>$('title').hidden=true,800);
 if(fresh){try{localStorage.removeItem(KEYN)}catch(e){}if(S.done.length||S.ended)return restart();await intro()}
 const back=!fresh;C.shot=null;C.k=2;yang.tr=PI;C.yaw=0;S.mode='play';$('hud').classList.remove('off');refresh();
 hint(matchMedia('(pointer:coarse)').matches?'왼쪽을 끌면 걷고, 오른쪽을 끌면 둘러봐요.\n가고 싶은 곳을 톡 눌러도 돼요.':'방향키나 WASD로 걷고, 화면을 끌어 둘러봐요. 땅을 클릭해도 걸어가요.',9000);
 if(back&&S.ended){AU.play('full')}}
$('snd').onclick=()=>{AU.init();AU.set(!AU.on);$('sndw').style.display=AU.on?'':'none';$('snd').setAttribute('aria-label',AU.on?'소리 끄기':'소리 켜기')};
document.addEventListener('visibilitychange',()=>{if(AU.c)document.hidden?AU.c.suspend():AU.c.resume()});
(async()=>{const hot=self.claude?.hot?.data,sv=(hot&&hot.done?.length?hot:null)||load();
 try{await Promise.race([Promise.all([document.fonts.load('40px Jua','도토리숲쌩호수방열두개집최고상광장등불언덕이달의생일축하해'),document.fonts.load('20px "Gowun Dodum"','배달')]),new Promise(r=>setTimeout(r,2500))])}catch(e){}
 signs();if(sv&&(sv.done?.length||sv.ended)){S.done=(sv.done||[]).filter(k=>NPCS.includes(k));S.name=(sv.ended&&GIFT.name)||sv.name||'';S.ended=!!sv.ended;S.done.forEach(k=>applyDone(k,1));if(S.done.length==4&&!S.ended)parcels.me.visible=true;if(S.ended){parcels.me.userData.on=false;drawTag(S.name);tag.scale.setScalar(1.45);tag.position.set(0,.68,.5);tag.rotation.y=0;WHO.yang[0]=S.name;covered.visible=false;tableC[2]=0;party.visible=true;flame.visible=false;drawBan();COL.push([0,6,1.5]);snowmen[6].visible=false;ch.peng.yo=0;seats();yang.yo=0;put(yang,.2,12,0)}
  $('again').hidden=false;$('start').textContent=S.ended?'마을 걷기':'이어 하기'}else $('start').textContent='시작하기';
 refresh();S.p=S.pt;$('start').disabled=false;$('start').onclick=()=>begin(!(S.done.length||S.ended));$('again').onclick=restart;yang.wave=2.5;last=performance.now();requestAnimationFrame(frame)})();
