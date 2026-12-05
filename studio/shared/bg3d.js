/* Dashboard environment: an endless dark hall seen from inside. Agent-coloured monolith slabs line the aisle,
   light bars pass overhead, glass sheets drift across the room and a floor grid streams toward you.
   Pointer parallax, a speed kick when you pick a record, a scan sweep while the agent works and a soft
   green pulse on approval. Pauses when the tab is hidden; a still frame under prefers-reduced-motion. */
(function(){
const cv=document.getElementById('bg3d');if(!cv||!window.THREE)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'low-power'})}catch(e){document.documentElement.classList.add('no-gl');return}
R.setPixelRatio(Math.min(1.25,devicePixelRatio||1));R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.2;R.outputColorSpace=THREE.SRGBColorSpace;
const hue=(window.P&&P.hue!=null?P.hue:220)/360,col=new THREE.Color().setHSL(hue,.6,.6);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x07090c);scene.fog=new THREE.FogExp2(0x07090c,.034);
const cam=new THREE.PerspectiveCamera(46,1,.1,120);cam.position.set(0,.5,0);
(function(){const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.BoxGeometry(30,20,30),new THREE.MeshBasicMaterial({color:0x080a0e,side:THREE.BackSide})));
 const b=(w,h,c,k,p)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);s.add(m)};
 b(14,3,0xffffff,4,[0,9,0]);b(4,10,col.getHex(),3,[-14,1,-2]);b(4,10,0xffe2c4,1.6,[14,1,4]);
 const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(s,.03).texture;pm.dispose()})();
scene.add(new THREE.HemisphereLight(0xb0c4ff,0x050608,.6));
const key=new THREE.DirectionalLight(0xffffff,1.1);key.position.set(-3,6,5);scene.add(key);
const hueLight=new THREE.PointLight(col,30,30,2);hueLight.position.set(0,3.5,-8);scene.add(hueLight);
function slab(w,h,d,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:3,curveSegments:8});g.center();return g}
/* floor */
const FY=-2.1;
const floor=new THREE.Mesh(new THREE.PlaneGeometry(120,160),new THREE.MeshStandardMaterial({color:0x0a0c10,metalness:.85,roughness:.38}));floor.rotation.x=-Math.PI/2;floor.position.set(0,FY,-50);scene.add(floor);
const gm=new THREE.LineBasicMaterial({color:new THREE.Color().setHSL(hue,.45,.3),transparent:true,opacity:.7});
(function(){const p=[];for(let i=-14;i<=14;i++)p.push(i*1.5,FY+.01,6,i*1.5,FY+.01,-100);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));scene.add(new THREE.LineSegments(g,gm))})();
const cross=new THREE.Group();(function(){const p=[];for(let z=0;z<=12;z++)p.push(-21,FY+.01,-z*8,21,FY+.01,-z*8);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));cross.add(new THREE.LineSegments(g,gm))})();scene.add(cross);
/* moving things wrap through a loop of length L */
const L=84,moving=[];
function mv(o,z0,speed){o.userData.z0=z0;o.userData.sp=speed||1;moving.push(o);scene.add(o)}
function face(seed,w,h){const c=document.createElement('canvas');c.width=220;c.height=Math.round(220*h/w);const x=c.getContext('2d');const H=c.height;
 x.fillStyle='hsl('+hue*360+',30%,13%)';x.fillRect(0,0,220,H);x.fillStyle='hsl('+hue*360+',60%,62%)';x.fillRect(0,0,220,5);
 let r=seed*7919+13;const rnd=()=>((r=(r*9301+49297)%233280)/233280);
 x.fillStyle='hsla('+hue*360+',55%,60%,.22)';x.fillRect(18,22,36,36);x.fillStyle='rgba(235,240,250,.55)';x.fillRect(66,28,96,9);x.fillStyle='rgba(235,240,250,.28)';x.fillRect(66,44,64,6);
 for(let i=0;i<Math.floor((H-110)/20);i++){const y=84+i*20,ww=70+rnd()*110;if(rnd()<.22){x.fillStyle='hsla('+hue*360+',65%,62%,.8)';x.fillRect(18,y-4,ww+10,13)}else{x.fillStyle='rgba(225,232,245,.3)';x.fillRect(22,y,ww,5)}}
 x.strokeStyle='hsla('+hue*360+',40%,60%,.35)';x.lineWidth=2;x.strokeRect(1,1,218,H-2);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const bodyM=new THREE.MeshStandardMaterial({color:0x10151d,metalness:.7,roughness:.32,envMapIntensity:1.2});
const edgeM=new THREE.LineBasicMaterial({color:col,transparent:true,opacity:.8});
const SW=2.3,SH=3.6,sg=slab(SW,SH,.14,.12),eg=new THREE.EdgesGeometry(sg,40);
let n=0;
for(const side of[-1,1])for(let i=0;i<14;i++){
 const outer=i%2,g=new THREE.Group(),k=outer?1.25:1;g.scale.setScalar(k);
 g.add(new THREE.Mesh(sg,bodyM));g.add(new THREE.LineSegments(eg,edgeM));
 const f=new THREE.Mesh(new THREE.PlaneGeometry(SW-.2,SH-.2),new THREE.MeshBasicMaterial({map:face(++n,SW-.2,SH-.2),toneMapped:false}));f.position.z=.115;g.add(f);
 g.userData.x=side*(outer?7.4:3.5);g.userData.y=FY+SH*k/2+.02+(outer?.5:0);g.userData.ry=-side*(outer?.5:.42);
 g.position.set(g.userData.x,g.userData.y,0);g.rotation.y=g.userData.ry;
 mv(g,i*(L/14)+side*1.2,1)}
/* overhead light bars */
for(let i=0;i<(reduce?0:7);i++){const b=new THREE.Mesh(new THREE.BoxGeometry(34,.07,.07),new THREE.MeshBasicMaterial({color:col.clone().multiplyScalar(.75),toneMapped:false}));b.position.y=7.2;mv(b,i*(L/7)+3,1)}
/* glass sheets */
const glass=new THREE.MeshPhysicalMaterial({color:0xf2f6ff,roughness:.28,transmission:.7,thickness:.3,sheen:1,sheenColor:col,ior:1.45,clearcoat:1,attenuationColor:col,attenuationDistance:3,envMapIntensity:1.3});
const g0=slab(1.5,2,.04,.08);
for(let i=0;i<9;i++){const g=new THREE.Group();g.add(new THREE.Mesh(g0,glass));
 const f=new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.9),new THREE.MeshBasicMaterial({map:face(40+i,1.4,1.9),transparent:true,opacity:.7,depthWrite:false}));f.position.z=.05;g.add(f);
 const sx=(i%2?1:-1)*(1.9+((i*37)%5)*.9);g.userData.x=sx;g.userData.y=.1+((i*53)%7)*.55;g.userData.ph=i*1.3;g.userData.ry=-sx*.07;g.position.set(sx,g.userData.y,0);g.rotation.set(-.04,g.userData.ry,(i%2?.04:-.04));
 mv(g,i*(L/9)+5,.8);g.userData.sheet=true}
/* dust */
const DN=360,dp=new Float32Array(DN*3),dv=[];for(let i=0;i<DN;i++){dp[i*3]=(Math.random()-.5)*26;dp[i*3+1]=FY+Math.random()*8;dp[i*3+2]=-Math.random()*50;dv.push(.4+Math.random())}
const dgeo=new THREE.BufferGeometry();dgeo.setAttribute('position',new THREE.BufferAttribute(dp,3));
const dust=new THREE.Points(dgeo,new THREE.PointsMaterial({color:0xaec4ee,size:.05,transparent:true,opacity:.5,depthWrite:false}));scene.add(dust);
/* effects */
const scan=new THREE.Mesh(new THREE.PlaneGeometry(.1,14),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));scan.position.z=-6;scene.add(scan);
const pulseC=document.createElement('canvas');pulseC.width=pulseC.height=128;{const x=pulseC.getContext('2d'),gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(127,199,154,.9)');gr.addColorStop(1,'rgba(127,199,154,0)');x.fillStyle=gr;x.fillRect(0,0,128,128)}
const pulse=new THREE.Mesh(new THREE.PlaneGeometry(26,16),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(pulseC),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));pulse.position.set(0,1,-14);scene.add(pulse);
let tx=0,ty=0,px=0,py=0,clock=reduce?0:0,t=reduce?31:0,kick=0,scanT=-1,pulseT=-1,last=performance.now(),vis=true;
const root=document.documentElement;
addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1},{passive:true});
addEventListener('studio:run',()=>{scanT=0;kick=Math.max(kick,1.6);if(reduce)draw(0)});
addEventListener('studio:approve',()=>{pulseT=0;if(reduce)draw(0)});
addEventListener('studio:select',()=>{kick=Math.max(kick,2.4);if(reduce)draw(0)});
document.addEventListener('visibilitychange',()=>{vis=!document.hidden;last=performance.now();if(vis&&!reduce)requestAnimationFrame(loop)});
function size(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();draw(0)}
addEventListener('resize',size);
function place(){moving.forEach(o=>{const d=o.userData,z=-L+(((d.z0+t*d.sp)%L)+L)%L+4;o.position.z=z;
  const dist=-z;o.visible=dist>-4;
  if(d.sheet){o.position.y=d.y+Math.sin(clock*.7+d.ph)*.16;o.rotation.y=d.ry+Math.sin(clock*.35+d.ph)*.1}})}
function draw(dt){clock+=dt;kick*=Math.pow(.25,dt);
 if(!reduce){px+=(tx-px)*Math.min(1,dt*2);py+=(ty-py)*Math.min(1,dt*2);t+=dt*(1.6+kick*3.2);
  root.style.setProperty('--px',px.toFixed(3));root.style.setProperty('--py',py.toFixed(3));
  for(let i=0;i<DN;i++){dp[i*3+2]+=dt*dv[i]*(1.6+kick*3.2);if(dp[i*3+2]>4)dp[i*3+2]=-50;}dgeo.attributes.position.needsUpdate=true}
 cam.position.set(px*1.1+(reduce?0:Math.sin(clock*.11)*.5),.6-py*.5+(reduce?0:Math.sin(clock*.17)*.12),0);cam.lookAt(px*.5,.3-py*.2,-12);
 cross.position.z=t%8;
 place();
 if(scanT>=0){scanT+=dt;const k=scanT/2.2;scan.position.x=-12+k*24;scan.material.opacity=Math.sin(Math.min(1,k)*Math.PI)*.8;hueLight.intensity=30+Math.sin(Math.min(1,k)*Math.PI)*40;if(k>=1){scanT=-1;scan.material.opacity=0;hueLight.intensity=30}}
 if(pulseT>=0){pulseT+=dt;const k=pulseT/1.6;pulse.material.opacity=Math.sin(Math.min(1,k)*Math.PI)*.5;pulse.scale.setScalar(.6+k*.8);if(k>=1){pulseT=-1;pulse.material.opacity=0}}
 R.render(scene,cam)}
let acc=0;
function loop(n){if(!vis)return;const dt=Math.min(.05,(n-last)/1000);last=n;acc+=dt;if(acc>=1/40){draw(acc);acc=0}requestAnimationFrame(loop)}
size();if(!reduce)requestAnimationFrame(loop);
document.documentElement.classList.add('gl-ready');
})();
