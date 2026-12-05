/* Front Desk hero: a little shopfront that turns chat bubbles into lead cards. Decorative only. */
(function(){
var canvas=document.getElementById('scene');if(!canvas||!window.THREE)return;var T=THREE;var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var renderer;try{renderer=new T.WebGLRenderer({canvas:canvas,antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){canvas.style.display='none';return}
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
var scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.1,100);cam.position.set(8,5.8,10.4);cam.lookAt(0,1.2,0);
scene.add(new T.HemisphereLight(0xfff3e6,0xc9b8a3,1.3));var sun=new T.DirectionalLight(0xffffff,2.4);sun.position.set(5,9,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-6;sun.shadow.camera.right=6;sun.shadow.camera.top=6;sun.shadow.camera.bottom=-6;scene.add(sun);
var M=function(c,o){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:.75,metalness:0,flatShading:true},o||{}))};
var root=new T.Group();scene.add(root);
var ground=new T.Mesh(new T.CylinderGeometry(4.2,4.4,.3,48),M(0xefe4d2));ground.position.y=-.15;ground.receiveShadow=true;root.add(ground);
var path=new T.Mesh(new T.BoxGeometry(1,.02,2.4),M(0xdccbb2));path.position.set(0,.01,2.4);root.add(path);
var house=new T.Group();root.add(house);
var wallMat=M(0xfffaf2),roofMat=M(0xc4572a),trimMat=M(0x1e5163);
var body=new T.Mesh(new T.BoxGeometry(3,2,2.4),wallMat);body.position.y=1;body.castShadow=body.receiveShadow=true;house.add(body);
var roof=new T.Mesh(new T.ConeGeometry(2.45,1.5,4),roofMat);roof.rotation.y=Math.PI/4;roof.scale.set(1,1,.82);roof.position.y=2.75;roof.castShadow=true;house.add(roof);
var door=new T.Mesh(new T.BoxGeometry(.7,1.2,.08),trimMat);door.position.set(0,.6,1.22);house.add(door);
var winMat=new T.MeshStandardMaterial({color:0xffd9a8,emissive:0xffb060,emissiveIntensity:.8,flatShading:true});
[-0.95,0.95].forEach(function(x){var w=new T.Mesh(new T.BoxGeometry(.6,.55,.06),winMat);w.position.set(x,1.25,1.22);house.add(w);var f=new T.Mesh(new T.BoxGeometry(.7,.08,.1),trimMat);f.position.set(x,.95,1.24);house.add(f)});
var sign=new T.Mesh(new T.BoxGeometry(1.6,.35,.1),trimMat);sign.position.set(0,1.75,1.25);house.add(sign);
var awn=new T.Mesh(new T.BoxGeometry(1,.06,.5),roofMat);awn.position.set(0,1.32,1.4);awn.rotation.x=.25;house.add(awn);
// desk bell on the lawn
var bell=new T.Group();var bb=new T.Mesh(new T.SphereGeometry(.42,24,12,0,Math.PI*2,0,Math.PI/2),M(0xd6a548,{metalness:.7,roughness:.25,flatShading:false}));bell.add(bb);var bbase=new T.Mesh(new T.CylinderGeometry(.5,.5,.08,32),M(0x1e5163));bbase.position.y=-.02;bell.add(bbase);var knob=new T.Mesh(new T.SphereGeometry(.07,12,8),M(0xd6a548,{metalness:.7,roughness:.25}));knob.position.y=.46;bell.add(knob);bell.position.set(2.4,.06,1.6);bell.children.forEach(function(c){c.castShadow=true});root.add(bell);
// trees
function tree(x,z,s){var g=new T.Group();var tr=new T.Mesh(new T.CylinderGeometry(.08,.1,.6,6),M(0x8a6240));tr.position.y=.3;g.add(tr);var cr=new T.Mesh(new T.IcosahedronGeometry(.5,0),M(0x5f9b7a));cr.position.y=.9;g.add(cr);g.position.set(x,0,z);g.scale.setScalar(s);g.traverse(function(o){o.castShadow=true});root.add(g);return g}
tree(-2.6,-.6,1.1);tree(-2.1,1.7,.8);tree(2.7,-1.2,.95);
// chat bubbles rising and becoming cards
function bubble(color){var g=new T.Group();var b=new T.Mesh(new T.CapsuleGeometry(.28,.5,6,16),new T.MeshStandardMaterial({color:color,roughness:.4}));b.rotation.z=Math.PI/2;g.add(b);var tail=new T.Mesh(new T.ConeGeometry(.1,.22,8),b.material);tail.position.set(-.3,-.25,0);tail.rotation.z=.6;g.add(tail);[-.2,0,.2].forEach(function(x){var d=new T.Mesh(new T.SphereGeometry(.05,8,6),new T.MeshBasicMaterial({color:0xffffff}));d.position.set(x,0,.27);g.add(d)});return g}
var bubbles=[];var NB=RM?3:5;for(var i=0;i<NB;i++){var bub=bubble(i%2?0x1e5163:0xc4572a);bub.userData={t:i/NB};root.add(bub);bubbles.push(bub)}
// lead card stack (inbox) floating above right
var stack=new T.Group();stack.position.set(-2.2,3.3,.4);root.add(stack);
for(var k=0;k<4;k++){var c=new T.Mesh(new T.BoxGeometry(1.3,.06,.85),M(k===3?0xfffaf2:0xf3ead9,{flatShading:false}));c.position.y=k*.09;c.rotation.y=(k-1.5)*.06;c.castShadow=true;stack.add(c)}
var stripe=new T.Mesh(new T.BoxGeometry(.5,.02,.12),roofMat);stripe.position.set(-.3,.31,-.2);stack.add(stripe);var stripe2=new T.Mesh(new T.BoxGeometry(.8,.02,.08),trimMat);stripe2.position.set(-.15,.31,.05);stack.add(stripe2);
window.FDScene={setBiz:function(id){roofMat.color.set(id==='salon'?0x7a4a7d:0xc4572a);trimMat.color.set(id==='salon'?0x2e1f33:0x1e5163);if(RM)draw(1500)}};
var mx=0;addEventListener('pointermove',function(e){mx=e.clientX/innerWidth-.5},{passive:true});
function resize(){var w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',resize);resize();
var start=new T.Vector3(.9,1.6,1.4),end=new T.Vector3(-2.2,3.4,.4);
function draw(now){var t=now/1000;root.rotation.y=Math.sin(t*.25)*.25+mx*.4;
  bubbles.forEach(function(b,i){var u=b.userData;var p=(u.t+t*.12)%1;b.position.lerpVectors(start,end,p);b.position.y+=Math.sin(p*Math.PI)*1.2;b.position.x+=Math.sin(p*Math.PI*2+i)*.3;var s=p<.1?p*10:p>.85?(1-p)/.15:1;b.scale.setScalar(Math.max(.001,s)*.9);b.rotation.y=-root.rotation.y+.4});
  knob.position.y=.46+Math.max(0,Math.sin(t*3))*.04;stack.position.y=3.3+Math.sin(t*1.3)*.08;stack.rotation.y=Math.sin(t*.5)*.1;renderer.render(scene,cam)}
var visible=true,running=false;new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible&&!RM)loop()}).observe(canvas);
function loop(){if(running)return;running=true;(function tick(now){if(!visible){running=false;return}draw(now||performance.now());requestAnimationFrame(tick)})()}
if(RM)draw(1500);else loop();
})();
