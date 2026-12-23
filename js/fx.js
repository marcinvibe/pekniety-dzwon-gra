import * as THREE from 'three';
import { rnd, TAU, clamp } from './util.js';

const COUNT = 14000;
export class Fx {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.head = 0; this.rings = []; this.flashes = [];
    const g = this.geo = new THREE.BufferGeometry(), a = this.a = {};
    for (const [k, n] of [['position', 3], ['vel', 3], ['tint', 3], ['info', 4]]) { a[k] = new THREE.BufferAttribute(new Float32Array(COUNT * n), n); a[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a[k]); }
    a.info.array.fill(-99);
    // Czasteczki liczone na GPU: CPU zapisuje tylko moment narodzin
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 800 } },
      vertexShader: `attribute vec3 vel,tint;attribute vec4 info;uniform float t,px;varying vec4 c;
      void main(){float age=t-info.x,q=age/max(info.y,.001);if(q<0.||q>1.){gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=0.;return;}
      float dr=(1.-exp(-age*3.))/3.;vec3 p=position+vel*dr;p.y+=info.w*age*age*.5;p.x+=sin(age*5.+position.z*9.)*.06*age;
      vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=max(1.,info.z*.8*(1.-q*.75)*px/-m.z);c=vec4(tint,(1.-q)*min(1.,q*12.));}`,
      fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=step(max(abs(gl_PointCoord.x-.5),abs(gl_PointCoord.y-.5)),.3)*.75+step(d,.95)*.2;gl_FragColor=vec4(min(c.rgb,vec3(1.4))*a*ceil(c.a*4.)/4.,1.);}',
    });
    const p = new THREE.Points(g, this.mat); p.frustumCulled = false; scene.add(p);
    this.plane = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.lights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xff7a30, 0, 13, 1.8); scene.add(l); return l; });
  }
  emit(x, y, z, vx, vy, vz, r, g, b, life, size, grav = 0) {
    const i = this.head = (this.head + 1) % COUNT, a = this.a;
    a.position.setXYZ(i, x, y, z); a.vel.setXYZ(i, vx, vy, vz); a.tint.setXYZ(i, r, g, b); a.info.setXYZW(i, this.t, life, size, grav); this.dirty = true;
  }
  ring(x, z, size, life, color, type = 0) {
    if (this.rings.length > 45 && type < 2) return; // ostrzezenia i ciecia zawsze widac
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: type === 2 ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { q: { value: 0 }, c: { value: new THREE.Color(color) }, k: { value: type }, g: { value: 0 }, g2: { value: 1 } },
      vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform float q,k,g,g2;uniform vec3 c;void main(){float d=length(p),a=atan(p.y,p.x);
      if(k<.5){float r=1.-pow(1.-q,3.);float v=smoothstep(.16,0.,abs(d-r*.85))*(1.-q);gl_FragColor=vec4(c*v*2.4,v);}
      else if(k<1.5){float v=smoothstep(.12,0.,abs(d-.75))*(1.-q)+smoothstep(.2,0.,d)*(1.-q);gl_FragColor=vec4(c*v,v);}
      else if(k>5.5){float h=mod(a-g+9.42478,6.28318)-3.14159,b=(mix(-1.25,1.25,min(1.,q*2.2))*g2-h)*g2;float v=step(.4,d)*step(d,.97)*step(0.,b)*step(b,1.5)*step(abs(h),1.3)*(1.-q);gl_FragColor=vec4(c*v*(.4+d),v);}
      else if(k>4.5){float v=smoothstep(.07,0.,abs(d-.9))*step(cos((a-g)*3.),.72)*(1.-q);gl_FragColor=vec4(c*v*2.6,v);}
      else if(k>2.5){float v=smoothstep(.05,0.,abs(d-.95))*1.5+(d<q?.42:.13)*step(d,.95);gl_FragColor=vec4(c*v,v);}
      else{float e=.62+.1*sin(a*5.)+.07*sin(a*11.+2.);float v=smoothstep(e,e*.35,d);float hot=max(0.,1.-q*2.6);gl_FragColor=vec4(c*hot*v*v*3.,v*.72*(1.-q*q));}}`,
    });
    const o = new THREE.Mesh(this.plane, m); o.position.set(x, .025 + this.rings.length % 9 * .003, z); o.scale.setScalar(size); this.scene.add(o); this.rings.push({ o, t: 0, life });
  }
  slash(x, z, r, a, dir, color, y = 1) { this.ring(x, z, r, .26, color, 6); const o = this.rings[this.rings.length - 1].o; o.position.y = y; o.material.side = THREE.DoubleSide; o.material.uniforms.g.value = a; o.material.uniforms.g2.value = dir; }
  clear() { for (const r of this.rings) { this.scene.remove(r.o); r.o.material.dispose(); } this.rings = []; }
  band(x, z, color) { this.ring(x, z, 1, 1, color, 5); return this.rings.pop().o; } // fala prowadzona recznie
  bolt(a, b, color, w = .13, life = .2, wob = .45) {
    if (this.bolts?.length > 70) return;
    const n = 13, g = new THREE.PlaneGeometry(1, 1, n - 1, 1), p = g.attributes.position, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    for (let i = 0; i < n; i++) { const u = i / (n - 1), j = Math.sin(u * Math.PI) * wob, ox = rnd(-j, j), oy = rnd(-j, j), oz = rnd(-j, j), t = w * (1 - Math.abs(u - .5)); for (const s of [0, 1]) { const k = (s - .5) * t; p.setXYZ(i + s * n, a.x + dx * u + ox - dz / l * k, a.y + (b.y - a.y) * u + oy + k, a.z + dz * u + oz + dx / l * k); } }
    m.frustumCulled = false; this.scene.add(m); (this.bolts = this.bolts || []).push({ m, t: life, life });
  }
  flash(x, y, z, k, life) { const l = this.lights[this.fl = ((this.fl || 0) + 1) % 2]; l.position.set(x, y, z); l.k = k; l.life = l.left = life; }
  explode(x, y, z, k = 1) {
    for (let i = 0; i < 70 * k; i++) { const a = rnd(TAU), u = rnd(-.25, 1), s = rnd(2, 13), c = Math.sqrt(1 - u * u); this.emit(x, y, z, Math.cos(a) * c * s, u * s, Math.sin(a) * c * s, 3.4, rnd(.5, 1.5), .16, rnd(.25, .8), rnd(.12, .5), -7); }
    for (let i = 0; i < 12 * k; i++) { const a = rnd(TAU); this.emit(x, y, z, Math.cos(a) * rnd(3), rnd(3), Math.sin(a) * rnd(3), 1.7, .5, .12, rnd(.2, .45), rnd(1.1, 2), 1); }
    this.ring(x, z, 3 * k, .45, 0xff8a40); if (this.rings.length < 45) this.ring(x, z, 1.7 * k, 4, 0xff5a1a, 2); this.flash(x, 1.3, z, 110 * k, .35);
  }
  update(dt) {
    this.t += dt; this.mat.uniforms.t.value = this.t;
    if (this.dirty) { for (const k in this.a) this.a[k].needsUpdate = true; this.dirty = false; }
    this.rings = this.rings.filter(r => { r.t += dt; r.o.material.uniforms.q.value = clamp(r.t / r.life); if (r.t < r.life) return true; this.scene.remove(r.o); r.o.material.dispose(); return false; });
    this.bolts = (this.bolts || []).filter(b => { b.t -= dt; b.m.material.opacity = Math.max(0, b.t / b.life); if (b.t > 0) return true; this.scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); return false; });
    for (const l of this.lights.slice(0, 2)) if (l.left > 0) { l.left -= dt; l.intensity = l.k * clamp(l.left / l.life) ** 2; } else l.intensity = 0;
  }
}
