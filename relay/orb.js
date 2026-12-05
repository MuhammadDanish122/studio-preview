/* Relay orb: a small, smooth Three.js sphere with soft noise. Falls back to a CSS orb without WebGL. */
(function () {
  var energy = 0, target = 0, running = true;
  window.RelayOrb = {
    setMode: function (m) { target = m === 'speaking' ? 1 : m === 'listening' ? 0.6 : 0; },
    pause: function (p) { running = !p; }
  };
  function fallback() { var f = document.getElementById('orb-fallback'); if (f) f.classList.add('on'); var c = document.getElementById('orb'); if (c) c.style.display = 'none'; }
  window.addEventListener('DOMContentLoaded', function () {
    var canvas = document.getElementById('orb');
    if (!canvas || !window.THREE) return fallback();
    var THREE = window.THREE, renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); }
    catch (e) { return fallback(); }
    if (!renderer.getContext()) return fallback();
    var size = 240;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size, false);
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100); camera.position.z = 6.2;

    var noise = [
      'vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}',
      'vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}',
      'float snoise(vec3 v){const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);',
      'vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;',
      'i=mod289(i);vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));',
      'float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);',
      'vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);',
      'vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;',
      'vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);',
      'vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;',
      'vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;',
      'return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}'
    ].join('\n');

    var uniforms = { uTime: { value: 0 }, uEnergy: { value: 0 } };
    var mat = new THREE.ShaderMaterial({
      uniforms: uniforms, transparent: true,
      vertexShader: noise + '\nuniform float uTime;uniform float uEnergy;varying vec3 vN;varying vec3 vV;varying float vD;' +
        'void main(){float n=snoise(normal*1.1+vec3(uTime*0.18));float n2=snoise(normal*2.2-vec3(uTime*0.25));' +
        'float d=n*(0.035+uEnergy*0.09)+n2*(0.012+uEnergy*0.03);vD=d;vec3 p=position+normal*d;' +
        'vec4 mv=modelViewMatrix*vec4(p,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform float uTime;uniform float uEnergy;varying vec3 vN;varying vec3 vV;varying float vD;' +
        'void main(){float f=pow(1.0-max(dot(vN,vV),0.0),2.2);vec3 deep=vec3(0.02,0.16,0.13);vec3 acc=vec3(0.43,0.95,0.82);' +
        'float l=max(dot(vN,normalize(vec3(-0.5,0.7,0.6))),0.0);vec3 c=mix(deep,acc,0.12+l*0.55+vD*3.0);c+=acc*f*(0.9+uEnergy*0.6);c+=vec3(1.0)*pow(l,18.0)*0.5;' +
        'gl_FragColor=vec4(c,0.96);}'
    });
    var orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 48), mat);
    scene.add(orb);

    var ringMat = new THREE.MeshBasicMaterial({ color: 0x6ef2d0, transparent: true, opacity: 0.18 });
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.006, 8, 160), ringMat);
    ring.rotation.x = 1.2; scene.add(ring);
    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.004, 8, 160), ringMat.clone());
    ring2.material.opacity = 0.09; ring2.rotation.x = 1.35; ring2.rotation.y = 0.3; scene.add(ring2);

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var t0 = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (!running) return;
      var t = (now - t0) / 1000 * (reduce ? 0.25 : 1);
      energy += (target - energy) * 0.06;
      uniforms.uTime.value = t * (1 + energy * 1.5);
      uniforms.uEnergy.value = energy;
      orb.rotation.y = t * 0.15; orb.rotation.x = Math.sin(t * 0.2) * 0.15;
      var s = 1 + Math.sin(t * 1.4) * 0.015 + energy * 0.05; orb.scale.set(s, s, s);
      ring.rotation.z = t * 0.12; ring2.rotation.z = -t * 0.08;
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  });
})();
