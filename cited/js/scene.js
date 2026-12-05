/* Cited hero: an answer core with orbiting source cards that "link in" as readiness rises. Decorative only. */
(function(){
var canvas=document.getElementById('scene');if(!canvas||!window.THREE)return;var T=THREE;var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var renderer;try{renderer=new T.WebGLRenderer({canvas:canvas,antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){canvas.style.display='none';return}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
var scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,100);cam.position.set(0,0,12);
scene.add(new T.AmbientLight(0xc4b5fd,.6));var pl=new T.PointLight(0xffb547,60,30);pl.position.set(0,0,0);scene.add(pl);var dl=new T.DirectionalLight(0xffffff,1.4);dl.position.set(3,5,6);scene.add(dl);
var root=new T.Group();scene.add(root);
var core=new T.Mesh(new T.IcosahedronGeometry(1.15,1),new T.MeshStandardMaterial({color:0xffb547,emissive:0xff8a1f,emissiveIntensity:.9,metalness:.3,roughness:.35,flatShading:true}));root.add(core);
var wire=new T.Mesh(new T.IcosahedronGeometry(1.6,1),new T.MeshBasicMaterial({color:0xc4b5fd,wireframe:true,transparent:true,opacity:.35}));root.add(wire);
var shell=new T.Mesh(new T.SphereGeometry(2.1,48,48),new T.MeshBasicMaterial({color:0x7c5cff,transparent:true,opacity:.07,side:T.BackSide}));root.add(shell);
function cardTex(i){var c=document.createElement('canvas');c.width=256;c.height=160;var x=c.getContext('2d');var g=x.createLinearGradient(0,0,256,160);g.addColorStop(0,'#2a1f55');g.addColorStop(1,'#1a1236');x.fillStyle=g;x.beginPath();x.roundRect?x.roundRect(4,4,248,152,22):x.rect(4,4,248,152);x.fill();x.strokeStyle='rgba(196,181,253,.55)';x.lineWidth=3;x.stroke();
  x.fillStyle='#ffb547';x.font='bold 54px Georgia';x.fillText('❝',18,62);x.fillStyle='rgba(246,239,228,.85)';[0,1,2].forEach(function(k){x.fillRect(74,30+k*22,(k===2?90:150)-((i*13)%40),9)});x.fillStyle='rgba(196,181,253,.5)';x.fillRect(20,110,120+(i*17)%80,8);x.fillRect(20,128,80,8);var t=new T.CanvasTexture(c);t.anisotropy=4;return t}
var cards=[],N=RM?7:11,lineMat=new T.LineBasicMaterial({color:0xffb547,transparent:true,opacity:.0});
for(var i=0;i<N;i++){var m=new T.Mesh(new T.PlaneGeometry(1.3,.8),new T.MeshBasicMaterial({map:cardTex(i),transparent:true,side:T.DoubleSide}));var ud={r:2.6+Math.random()*1.1,a:i/N*Math.PI*2,y:(Math.random()-.5)*2.8,s:.12+Math.random()*.12,tilt:(Math.random()-.5)*.6};m.userData=ud;root.add(m);
  var lg=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]);var ln=new T.Line(lg,lineMat.clone());root.add(ln);cards.push({m:m,l:ln})}
var P=RM?200:700,pp=new Float32Array(P*3);for(var j=0;j<P;j++){var r=2.5+Math.random()*7,th=Math.random()*Math.PI*2,ph=Math.acos(2*Math.random()-1);pp[j*3]=r*Math.sin(ph)*Math.cos(th);pp[j*3+1]=r*Math.cos(ph)*.6;pp[j*3+2]=r*Math.sin(ph)*Math.sin(th)}
var pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));var pts=new T.Points(pg,new T.PointsMaterial({color:0xc4b5fd,size:.035,transparent:true,opacity:.7,depthWrite:false}));root.add(pts);
var linked=.35,target=.35;window.CitedScene={setScore:function(s){target=Math.max(.1,s/100);if(RM){linked=target;draw(performance.now())}}};
var mx=0,my=0;addEventListener('pointermove',function(e){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
function resize(){var w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();root.position.x=w>960?4.3:0;root.scale.setScalar(w>960?1:.8)}
addEventListener('resize',resize);resize();
function draw(now){var t=now/1000;linked+=(target-linked)*.03;core.rotation.y=t*.3;core.rotation.x=t*.17;wire.rotation.y=-t*.12;wire.rotation.z=t*.05;var s=1+Math.sin(t*2)*.03;core.scale.setScalar(s);
  cards.forEach(function(c,i){var u=c.m.userData;var a=u.a+t*u.s;var on=i/N<linked;var r=on?u.r*.82:u.r*1.08;c.m.position.set(Math.cos(a)*r,u.y+Math.sin(t*.7+i)*.15,Math.sin(a)*r);c.m.lookAt(cam.position.x-root.position.x,cam.position.y,cam.position.z);c.m.rotation.z+=u.tilt*.2;
    var pa=c.l.geometry.attributes.position;pa.setXYZ(1,c.m.position.x,c.m.position.y,c.m.position.z);pa.needsUpdate=true;c.l.material.opacity=on?.55+.25*Math.sin(t*3+i):.0;c.m.material.opacity=on?1:.45});
  pts.rotation.y=t*.02;cam.position.x+=(mx*1.2-cam.position.x)*.04;cam.position.y+=(-my*.8-cam.position.y)*.04;cam.lookAt(root.position.x*.55,0,0);renderer.render(scene,cam)}
var visible=true,running=false;new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible&&!RM)loop()}).observe(canvas);
function loop(){if(running)return;running=true;(function tick(now){if(!visible){running=false;return}draw(now||performance.now());requestAnimationFrame(tick)})()}
if(RM)draw(2000);else loop();
})();
