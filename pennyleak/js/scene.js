/* Pennyleak hero: coins spiralling into a glowing leak. Pure decoration; never blocks the tool. */
(function(){
var canvas=document.getElementById('scene');if(!canvas||!window.THREE)return;
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var T=THREE,renderer;
try{renderer=new T.WebGLRenderer({canvas:canvas,antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){canvas.style.display='none';return}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
var scene=new T.Scene();scene.fog=new T.Fog(0x0b1220,9,22);
var cam=new T.PerspectiveCamera(42,1,.1,100);cam.position.set(0,1.2,11);
scene.add(new T.HemisphereLight(0x96f7e4,0x0b1220,.9));
var key=new T.DirectionalLight(0xffffff,2.2);key.position.set(4,6,5);scene.add(key);
var rim=new T.PointLight(0x46ecd5,40,20);rim.position.set(-2,-1,3);scene.add(rim);
var root=new T.Group();scene.add(root);
// leak ring (the drain)
var ring=new T.Mesh(new T.TorusGeometry(1.25,.06,24,120),new T.MeshBasicMaterial({color:0x46ecd5}));ring.rotation.x=Math.PI/2;ring.position.y=-2.2;root.add(ring);
var glow=new T.Mesh(new T.CircleGeometry(1.2,64),new T.MeshBasicMaterial({color:0x0f766e,transparent:true,opacity:.55}));glow.rotation.x=-Math.PI/2;glow.position.y=-2.21;root.add(glow);
var halo=new T.Mesh(new T.TorusGeometry(1.7,.015,8,120),new T.MeshBasicMaterial({color:0x96f7e4,transparent:true,opacity:.35}));halo.rotation.x=Math.PI/2;halo.position.y=-2.2;root.add(halo);
// coins
var coinGeo=new T.CylinderGeometry(.42,.42,.07,48);
var edgeGeo=new T.TorusGeometry(.42,.02,8,48);
var mats=[new T.MeshStandardMaterial({color:0x46ecd5,metalness:.85,roughness:.25,emissive:0x0f766e,emissiveIntensity:.35}),new T.MeshStandardMaterial({color:0x96f7e4,metalness:.9,roughness:.2,emissive:0x0f766e,emissiveIntensity:.2}),new T.MeshStandardMaterial({color:0x1aa595,metalness:.8,roughness:.3})];
var coins=[];var N=RM?14:26;
for(var i=0;i<N;i++){var g=new T.Group();var m=new T.Mesh(coinGeo,mats[i%3]);g.add(m);var e=new T.Mesh(edgeGeo,mats[1]);e.rotation.x=Math.PI/2;g.add(e);
  var inner=new T.Mesh(new T.TorusGeometry(.26,.012,6,40),mats[0]);inner.rotation.x=Math.PI/2;inner.position.y=.04;g.add(inner);
  g.userData={t:i/N,spd:.035+Math.random()*.025,spin:new T.Vector3(Math.random()*2,Math.random()*2,Math.random()),r0:2.6+Math.random()*1.2};root.add(g);coins.push(g)}
// particles dripping through the leak
var P=RM?150:600,pos=new Float32Array(P*3),vel=new Float32Array(P);
for(var j=0;j<P;j++){resetP(j,true)}
function resetP(j,init){var a=Math.random()*Math.PI*2,r=Math.random()*1.1;pos[j*3]=Math.cos(a)*r;pos[j*3+1]=init?-2.2-Math.random()*4:-2.2;pos[j*3+2]=Math.sin(a)*r;vel[j]=.01+Math.random()*.03}
var pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3));
var pts=new T.Points(pg,new T.PointsMaterial({color:0x96f7e4,size:.05,transparent:true,opacity:.8,depthWrite:false}));root.add(pts);
// stars
var S=400,sp=new Float32Array(S*3);for(var k=0;k<S;k++){sp[k*3]=(Math.random()-.5)*30;sp[k*3+1]=(Math.random()-.5)*16;sp[k*3+2]=-4-Math.random()*10}
var sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));scene.add(new T.Points(sg,new T.PointsMaterial({color:0x46ecd5,size:.03,transparent:true,opacity:.5})));
var mx=0,my=0;addEventListener('pointermove',function(e){mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
function resize(){var w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();root.position.x=w>860?3.2:0;root.position.y=w>860?0.3:0.8}
addEventListener('resize',resize);resize();
var visible=true;new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible&&!RM)loop()}).observe(canvas);
function place(dt){coins.forEach(function(g){var u=g.userData;u.t=(u.t+u.spd*dt)%1;var t=u.t;var r=u.r0*(1-t*.75),a=t*Math.PI*5+u.r0;g.position.set(Math.cos(a)*r,2.8-t*5,Math.sin(a)*r);g.rotation.x+=u.spin.x*.01*dt*60;g.rotation.z+=u.spin.y*.01*dt*60;var s=1-t*.55;g.scale.setScalar(s)})}
var last=performance.now(),running=false;
function frame(now){var dt=Math.min(.05,(now-last)/1000);last=now;place(dt);for(var j=0;j<P;j++){pos[j*3+1]-=vel[j]*dt*60;if(pos[j*3+1]<-6.5)resetP(j)}pg.attributes.position.needsUpdate=true;ring.scale.setScalar(1+Math.sin(now/600)*.03);halo.rotation.z+=dt*.3;root.rotation.y+=dt*.08;cam.position.x+=(mx*1.5-cam.position.x)*.05;cam.position.y+=(1.2-my*1-cam.position.y)*.05;cam.lookAt(root.position.x*0.6,0,0);renderer.render(scene,cam)}
function loop(){if(running)return;running=true;last=performance.now();(function tick(now){if(!visible){running=false;return}frame(now||performance.now());requestAnimationFrame(tick)})()}
if(RM){place(0);for(var q=0;q<40;q++)place(.4);frame(performance.now())}else loop();
})();
