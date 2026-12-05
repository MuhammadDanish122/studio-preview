/* Studio hall: one Three.js scene. A glass document sculpture, then a gallery of 36 agent monoliths.
   Scroll drives the camera along a spline (damped); the pointer adds parallax. Local only. */
(function(){
const cv=document.getElementById('gl');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const AG=window.STUDIO_AGENTS.flatMap(g=>g[1].map(a=>a.slice(0,6).concat([a[6]||0,g[0]])));
let R;
try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});}catch(e){document.documentElement.classList.add('no-gl');return}
R.setPixelRatio(Math.min(devicePixelRatio,1.75));
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.2;R.outputColorSpace=THREE.SRGBColorSpace;
const BG=0x06080b, scene=new THREE.Scene();
scene.background=new THREE.Color(BG);scene.fog=new THREE.FogExp2(BG,0.024);
const cam=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,0.1,260);

/* studio-lighting environment built from emissive softboxes, then prefiltered */
(function(){const s=new THREE.Scene();
 s.add(new THREE.Mesh(new THREE.BoxGeometry(40,24,40),new THREE.MeshBasicMaterial({color:0x080a0e,side:THREE.BackSide})));
 const box=(w,h,c,k,p)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(p[0],p[1],p[2]);m.lookAt(0,0,0);s.add(m)};
 box(18,3,0xffffff,5,[0,11,0]);box(5,14,0xc4d6ff,2.6,[-19,2,-3]);box(5,14,0xffe0c2,2,[19,1,5]);box(24,1.4,0x8fb4ff,1.2,[0,-2,-19]);box(8,2,0xffffff,1.5,[0,3,19]);
 const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(s,0.03).texture;pm.dispose();})();

scene.add(new THREE.HemisphereLight(0xa9bfff,0x0a0b0e,0.6));
const key=new THREE.DirectionalLight(0xffffff,1.6);key.position.set(-4,8,6);scene.add(key);const rim=new THREE.DirectionalLight(0xffd9b0,1.1);rim.position.set(6,3,-6);scene.add(rim);

function slab(w,h,d,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
 const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:Math.min(.035,d/3),bevelSize:.03,bevelSegments:5,curveSegments:12});g.center();return g}
function glowTex(inner,outer){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,inner);g.addColorStop(1,outer);x.fillStyle=g;x.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const hsl=(h,s,l)=>`hsl(${h} ${s}% ${l}%)`;

/* floor */
const floor=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshStandardMaterial({color:0x0a0c10,metalness:.85,roughness:.38}));
floor.rotation.x=-Math.PI/2;scene.add(floor);
/* fine floor lines toward the vanishing point */
(function(){const pts=[];for(let i=-8;i<=8;i++){pts.push(i*1.6,0.002,14,i*1.6,0.002,-170)}for(let z=14;z>-170;z-=4){pts.push(-13,0.002,z,13,0.002,z)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
 scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x22304a,transparent:true,opacity:.6})))})();

/* hero: fanned glass documents with highlighted evidence lines */
function docTex(seed){const c=document.createElement('canvas');c.width=512;c.height=680;const x=c.getContext('2d');
 x.clearRect(0,0,512,680);x.fillStyle='rgba(190,210,245,.10)';x.beginPath();x.roundRect(0,0,512,680,22);x.fill();x.strokeStyle='rgba(220,232,255,.35)';x.lineWidth=3;x.stroke();let r=seed*9301+49297;const rnd=()=>((r=(r*9301+49297)%233280)/233280);
 x.fillStyle='rgba(220,230,245,.55)';x.fillRect(44,52,180,16);
 for(let i=0;i<17;i++){const y=104+i*30,w=180+rnd()*240;const fx={3:0,8:1,13:2}[i],hl=fx!==undefined;
  if(hl){x.fillStyle=['rgba(224,122,127,.6)','rgba(214,163,92,.6)','rgba(127,199,154,.55)'][fx];x.fillRect(36,y-7,w+16,22)}
  x.fillStyle='rgba(210,220,235,'+(hl?.85:.32)+')';x.fillRect(44,y,w,8)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const hero=new THREE.Group();hero.position.x=3.1;scene.add(hero);
const glass=new THREE.MeshPhysicalMaterial({color:0xf2f6ff,metalness:0,roughness:.18,transmission:.92,thickness:.35,ior:1.45,clearcoat:1,clearcoatRoughness:.08,attenuationColor:new THREE.Color(0x9fb8e8),attenuationDistance:2.5,envMapIntensity:1.3});
const sheetG=slab(2.1,2.8,.05,.09), sheets=[];
for(let i=0;i<7;i++){const g=new THREE.Group();const m=new THREE.Mesh(sheetG,glass);g.add(m);
 const p=new THREE.Mesh(new THREE.PlaneGeometry(2.0,2.66),new THREE.MeshBasicMaterial({map:docTex(i+3),transparent:true,depthWrite:false,opacity:.9}));p.position.z=.045;g.add(p);
 const a=i;g.position.set(-1.5+i*.62,1.85+i*.04,.4-i*1.05);g.rotation.y=-.42;g.rotation.x=-.04;g.rotation.z=.02*(i%2?1:-1);
 g.userData={a,base:g.position.y,ph:i*.7};hero.add(g);sheets.push(g)}
/* softbox slit behind the sculpture for rim light */
const slit=new THREE.Mesh(new THREE.PlaneGeometry(9,7),new THREE.MeshBasicMaterial({map:glowTex('rgba(150,180,255,.55)','rgba(150,180,255,0)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
slit.position.set(3.1,2.1,-4.6);slit.scale.set(.55,1.25,1);scene.add(slit);
const contact=new THREE.Mesh(new THREE.PlaneGeometry(6,3),new THREE.MeshBasicMaterial({map:glowTex('rgba(0,0,0,.75)','rgba(0,0,0,0)'),transparent:true,depthWrite:false}));
contact.rotation.x=-Math.PI/2;contact.position.set(3.1,.01,-1.2);scene.add(contact);
const heroLight=new THREE.PointLight(0x9fbaff,10,12,2);heroLight.position.set(3.1,3.0,-3.4);scene.add(heroLight);

/* gallery: one monolith per agent */
function labelTex(a,i){const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d'),h=a[5];
 const g=x.createLinearGradient(0,0,0,1024);g.addColorStop(0,'rgba(14,17,22,.92)');g.addColorStop(1,'rgba(8,10,13,.96)');x.fillStyle=g;x.fillRect(0,0,512,1024);
 x.fillStyle=hsl(h,60,62);x.fillRect(0,0,512,6);
 x.fillStyle=hsl(h,28,18);x.strokeStyle=hsl(h,30,32);x.lineWidth=3;x.beginPath();x.roundRect(48,70,108,108,22);x.fill();x.stroke();
 x.fillStyle=hsl(h,70,82);x.font='700 58px Inter,Segoe UI,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(a[2][0],102,126);
 x.textAlign='left';x.textBaseline='alphabetic';x.fillStyle='rgba(150,160,175,.9)';x.font='500 24px ui-monospace,Menlo,monospace';x.fillText(String(i+1).padStart(2,'0')+' / 36',300,118);
 x.fillStyle='#eef1f5';x.font='650 76px Inter,Segoe UI,Arial';x.fillText(a[2],48,300);
 x.fillStyle=hsl(h,55,74);x.font='500 30px Inter,Segoe UI,Arial';x.fillText(a[3],50,350);
 x.fillStyle='rgba(205,212,222,.78)';x.font='400 27px Inter,Segoe UI,Arial';
 const words=a[4].split(' ');let line='',y=430;for(const w of words){if(x.measureText(line+w).width>410){x.fillText(line,50,y);line='';y+=40}line+=w+' '}x.fillText(line,50,y);
 for(let k=0;k<5;k++){const yy=700+k*40;x.fillStyle='rgba(120,130,145,.22)';x.fillRect(50,yy,300+((k*97+i*31)%110),10);if(k===1||(k===3&&i%2)){x.fillStyle=hsl(h,55,60);x.globalAlpha=.55;x.fillRect(42,yy-8,330,26);x.globalAlpha=1}}
 x.fillStyle='rgba(150,160,175,.85)';x.font='500 24px Inter,Segoe UI,Arial';x.fillText(a[7].toUpperCase(),50,960);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const monoG=slab(1.7,3.4,.18,.08), mono={}, monos=[];
const shell=new THREE.MeshPhysicalMaterial({color:0x10141b,metalness:.55,roughness:.22,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.1});
const poolTex=glowTex('rgba(255,255,255,.9)','rgba(255,255,255,0)');
AG.forEach((a,i)=>{const side=i%2?1:-1,row=Math.floor(i/2),z=-13-row*8;
 const x0=side*3.3+Math.sin(z*.045)*1.6;
 const g=new THREE.Group();g.position.set(x0,1.62,z);g.rotation.y=-side*.5;g.scale.setScalar(.88);
 const shellM=shell.clone();shellM.transparent=true;g.add(new THREE.Mesh(monoG,shellM));
 const faceM=new THREE.MeshBasicMaterial({map:labelTex(a,i),toneMapped:false,transparent:true});const face=new THREE.Mesh(new THREE.PlaneGeometry(1.6,3.2),faceM);face.position.z=.13;g.add(face);
 const col=new THREE.Color().setHSL(a[5]/360,.6,.6);
 const edgeM=new THREE.MeshBasicMaterial({color:col,toneMapped:false,transparent:true,opacity:.55});
 const edge=new THREE.Mesh(new THREE.BoxGeometry(.025,3.25,.025),edgeM);edge.position.set(-side*.86,0,.1);g.add(edge);
 const poolM=new THREE.MeshBasicMaterial({map:poolTex,color:col,transparent:true,opacity:.12,depthWrite:false,blending:THREE.AdditiveBlending});
 const pool=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.4),poolM);pool.rotation.x=-Math.PI/2;pool.position.set(x0-side*.5,.015,z+.6);scene.add(pool);
 g.userData={edgeM,poolM,shellM,faceM,a,z,ph:i*.6,base:1.62};scene.add(g);mono[a[0]]=g;monos.push(g)});
const hallEnd=-13-17*8;
/* overhead light bars along the hall */
for(let z=-16;z>hallEnd-10;z-=10.8){const b=new THREE.Mesh(new THREE.BoxGeometry(5.5,.03,.08),new THREE.MeshBasicMaterial({color:0xcfdcff,toneMapped:false,transparent:true,opacity:.35}));b.position.set(Math.sin(z*.045)*1.6,5.6,z);scene.add(b)}
/* dust */
const dustN=1400,dp=new Float32Array(dustN*3);for(let i=0;i<dustN;i++){dp[i*3]=(Math.random()-.5)*22;dp[i*3+1]=Math.random()*7;dp[i*3+2]=10-Math.random()*(-hallEnd+24)}
const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
const dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xaab8d0,size:.022,transparent:true,opacity:.5,depthWrite:false}));scene.add(dust);

/* camera: a spline through the aisle, with scroll mapped to dwell at three composed stops */
const P=(x,y,z)=>new THREE.Vector3(x,y,z),ax=z=>Math.sin(z*.045)*1.6;
const STOPS=[-3.5,-51.5,-99.5],ENDZ=-126,zs=[-3.5,-14,-28,-40,-51.5,-66,-80,-90,-99.5,-112,ENDZ];
const path=new THREE.CatmullRomCurve3([P(0,1.85,9.2),P(2.6,2.4,5.2)].concat(zs.map(z=>P(ax(z),1.9,z))),false,'catmullrom',.4);
const NS=1600,samp=[];for(let i=0;i<=NS;i++)samp.push(path.getPointAt(i/NS));
const uForZ=z=>{for(let i=0;i<=NS;i++)if(samp[i].z<=z)return i/NS;return 1};
const uS=STOPS.map(uForZ),uEnd=uForZ(ENDZ),heroFocus=P(1.6,1.75,-1.3);
const sm=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)};
let K=[[0,0],[60,0]],catEl=document.getElementById('catalog');
function buildK(){const vh=innerHeight;K=[[0,0],[60,0]];
 document.querySelectorAll('.chapter').forEach((c,i)=>{const r=c.getBoundingClientRect(),top=r.top+scrollY;
  const pinS=top-vh+205,pinE=top+r.height-vh;K.push([pinS+Math.min(140,(pinE-pinS)*.25),uS[i]],[pinE,uS[i]])});
 K.push([catEl.getBoundingClientRect().top+scrollY-vh*.15,uEnd]);
 for(let i=1;i<K.length;i++)if(K[i][0]<=K[i-1][0])K[i][0]=K[i-1][0]+1}
function uOf(y){for(let i=0;i<K.length-1;i++){if(y<=K[i+1][0]){const a=K[i],b=K[i+1],k=Math.min(1,Math.max(0,(y-a[0])/Math.max(1,b[0]-a[0])));return a[1]+(b[1]-a[1])*k*k*(3-2*k)}}return K[K.length-1][1]}
let u=0,px=0,py=0,tx=0,ty=0,hot=null,clock=0;
addEventListener('scroll',()=>{if(reduce)frame(0)},{passive:true});
addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1},{passive:true});
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();buildK();frame(0)}
addEventListener('resize',resize);
window.studioHall={focus(id){hot=id||null}};
const look=new THREE.Vector3(),pos=new THREE.Vector3(),v3=new THREE.Vector3();
const hud=document.getElementById('hud');let lastHud='';
const CS=[[-.85,-1.7],[.85,-1.7],[-.85,1.7],[.85,1.7]];
function vis(g){let mx=0,my=0,y0=9,y1=-9,x0=9,x1=-9,dz=0;g.updateWorldMatrix(true,false);
 for(const c of CS){v3.set(c[0],c[1],0).applyMatrix4(g.matrixWorld);const cz=v3.clone().applyMatrix4(cam.matrixWorldInverse).z;if(cz>-2.5)return[0,0,0,0,0];
  dz=Math.max(dz,-cz);v3.project(cam);x0=Math.min(x0,v3.x);x1=Math.max(x1,v3.x);mx=Math.max(mx,Math.abs(v3.x));my=Math.max(my,Math.abs(v3.y));y0=Math.min(y0,v3.y);y1=Math.max(y1,v3.y)}
 const f=Math.min(1,Math.max(0,(1-mx)/.07))*Math.min(1,Math.max(0,(.97-my)/.07));return[f,(y1-y0)/2*innerHeight,x0,x1,dz]}
function frame(dt){
 clock+=dt;
 const tGoal=reduce?0:uOf(scrollY);
 if(!reduce){u+=(tGoal-u)*Math.min(1,dt*3);px+=(tx-px)*Math.min(1,dt*2.2);py+=(ty-py)*Math.min(1,dt*2.2)}else{u=0;px=py=0}
 path.getPointAt(Math.min(.999,u),pos);
 const zc=pos.z;look.set(ax(zc-16),.7,zc-16).lerp(heroFocus,1-sm(0,uS[0]*.85,u));
 pos.x+=px*.55;pos.y+=-py*.3;look.x+=px*.25;
 cam.position.copy(pos);cam.lookAt(look);cam.updateMatrixWorld();
 hero.rotation.y=reduce?.15:Math.sin(clock*.18)*.22+px*.08;
 sheets.forEach(s=>{s.position.y=s.userData.base+(reduce?0:Math.sin(clock*.8+s.userData.ph)*.03)});
 const vh=innerHeight,gm=sm(0,1,(catEl.getBoundingClientRect().top-vh*.2)/(vh*.6));
 const seen=[],V=monos.map(vis);
 monos.forEach((g,i)=>{const d=g.userData,on=hot===d.a[0],[f0,ph,x0,x1,dz]=V[i];let occ=1;
  if(f0>0&&dz<44)V.forEach((w,j)=>{if(j!==i&&w[0]>0&&w[4]<dz-1){const ov=(Math.min(x1,w[3])-Math.max(x0,w[2]))/(x1-x0);if(ov>.03)occ=Math.min(occ,Math.max(0,1-(ov-.03)/.05))}});
  const f=f0*occ,o=f*gm;
  g.visible=o>.01;d.shellM.opacity=o;d.faceM.opacity=o;
  const k=.3+.7*gm,base=on?1:.75;d.edgeM.opacity+=((base*f*k)-d.edgeM.opacity)*.15;d.poolM.opacity+=(((on?.5:.24)*f*k)-d.poolM.opacity)*.15;
  g.position.y=d.base+(reduce?0:Math.sin(clock*.5+d.ph)*.025)+(on?.08:0);
  if(f>.85&&ph>300&&gm>.5)seen.push([d.z,d.a[2]])});
 dust.rotation.y=reduce?0:clock*.004;
 slit.material.opacity=Math.max(0,1-u*6);heroLight.intensity=10*Math.max(.15,1-u*4);
 R.render(scene,cam);
 if(hud){seen.sort((a,b)=>b[0]-a[0]);const s=u<.05||!seen.length?'':'In view  '+seen.slice(0,4).map(x=>x[1]).join('  ·  ');
  if(s!==lastHud){lastHud=s;hud.textContent=s;hud.classList.toggle('on',!!s)}}
}
let last=performance.now();
function loop(n){const dt=Math.min(.05,(n-last)/1000);last=n;frame(dt);requestAnimationFrame(loop)}
resize();u=reduce?0:uOf(scrollY);
if(reduce)frame(0);else requestAnimationFrame(loop);
document.documentElement.classList.add('gl-ready');
})();
