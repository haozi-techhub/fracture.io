import * as T from 'three'
import {
  group,
  box,
  mesh,
  cyl,
  wire,
  rod,
  bake,
  sign,
  haze,
  glow,
  rand,
  blizzard,
  stone,
  mountains,
} from '../../demo/src/art.js'
import { tower } from '../../demo/src/station.js'

const copper = '#ba5032',
  iron = '#1e3442',
  gun = '#394958',
  dark = '#111d29',
  bone = '#d1c5a1'
const white = '!#fff6cc',
  mint = '!#58f9ef',
  amber = '!#ff833a',
  red = '!#ff4827'
export function ring(p, c, r, tube, z = 0, arc = Math.PI * 2) {
  return mesh(p, new T.TorusGeometry(r, tube, 6, 80, arc), c, 0, 0, z)
}

// Screen-space sky; all terrain, structures and airborne debris are world-space.
function sky(scene, ch) {
  const uniforms = { ch: { value: ch }, t: { value: 0 }, aspect: { value: 1 }, offset: { value: 0 } }
  const bg = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `varying vec2 v;
   uniform float t,aspect,offset;
   uniform int ch;
   float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   float noise(vec2 p){
     vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   void main(){
    float y=v.y,x=v.x*aspect+offset;
    vec2 uv=vec2(x*3.+t*.008,y*10.+x*1.7);
    float cl=noise(uv)*.55+noise(uv*2.)*.25+noise(uv*4.)*.13+noise(uv*11.)*.07;
    float d=length((v-vec2(.65,.72))*vec2(aspect,1.));
    vec3 col;
    if(ch==4){
      col=mix(vec3(.95,.55,.54),vec3(.08,.09,.26),smoothstep(.17,1.,y));
      col+=vec3(.21,.15,.21)*(cl-.45);
      float axis=y-.77-.07*sin(x*4.3+.3*t)-.05*sin(x*8.-t*.14);
      float curtains=noise(vec2(x*29.-y*8.,t*.35))*.55+noise(vec2(x*127.-y*24.,t*.24))*.2+.28;
      col+=vec3(.04,.62,.47)*curtains*exp(-abs(axis)*9.)*smoothstep(-.045,0.,axis);
      col+=vec3(.44,.3,.42)*exp(-abs(axis+.13)*18.)*curtains;
      col+=step(.9984,hash(floor(vec2(x,y)*310.)))*smoothstep(.56,1.,y)*.63;
      col+=vec3(.8,.69,.58)*exp(-d*28.);
      col=mix(col,vec3(1.,.97,.86),1.-smoothstep(.042,.044,d));
    }else if(ch==5){
      col=mix(vec3(1.,.78,.61),vec3(.46,.62,.74),smoothstep(.33,1.1,y));
      col+=vec3(.45,.38,.39)*(cl-.51);
      col+=vec3(.78,.53,.34)*exp(-d*3.);
      col=mix(col,vec3(1.,1.,.93),1.-smoothstep(.123,.125,d));
    }else if(ch==3){
      col=mix(vec3(.04,.09,.21),vec3(.13,.59,.63),exp(-abs(y-.34)*4.));
      col+=vec3(.2,.13,.49)*noise(vec2(x*5.,y*1.4+t*.05))*.6;
    }else{
      col=mix(vec3(.06,.05,.11),vec3(.78,.23,.08),exp(-abs(y-.24)*4.));
    }
    gl_FragColor=vec4(col+.016*(hash(gl_FragCoord.xy)-.5),1.);
   }`,
    }),
  )
  bg.renderOrder = -200
  bg.frustumCulled = false
  scene.add(bg)
  return (r, t, aspect) => {
    uniforms.t.value = t
    uniforms.aspect.value = aspect
    uniforms.offset.value = r.x * 0.006
  }
}
function embers(scene, ch) {
  const geo = new T.BufferGeometry(),
    dots = []
  for (let i = 0; i < 1600; i++) dots.push(rand() * 52 - 26, rand() * 20 - 6, rand() * 30 - 26)
  geo.setAttribute('position', new T.Float32BufferAttribute(dots, 3))
  const p = new T.Points(
    geo,
    new T.PointsMaterial({
      color: ch === 3 ? '#77fff4' : '#ffda91',
      size: ch === 3 ? 0.055 : 0.04,
      transparent: true,
      opacity: 0.78,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  scene.add(p)
  return (r, t) => {
    const a = geo.attributes.position
    for (let i = 0; i < a.count; i++) {
      const x = dots[i * 3],
        y = dots[i * 3 + 1]
      a.setXYZ(
        i,
        ((x - r.x + 5200) % 52) - 26,
        ((y + t * (0.27 + 0.02 * (i % 29)) + 60) % 20) - 6,
        dots[i * 3 + 2],
      )
    }
    p.position.x = r.x
    a.needsUpdate = true
  }
}
function reactor(scene) {
  const fans = []
  for (let i = -1; i < 9; i++) {
    const g = group(scene, 11 + i * 16, 3, -8)
    box(g, dark, 0, 0, -1, 16, 25, 0.4)
    for (let j = -7; j < 8; j++) box(g, iron, j, 0.4, -0.72, 0.96, 19, 0.17)
    for (let h of [-6, 6, 7]) {
      box(g, gun, 0, h, -0.24, 16, 0.28, 0.5)
      box(g, amber, 0, h - 0.18, 0.08, 14, 0.048, 0.07)
    }
    for (const x of [-6.1, 5.7, 6.35]) {
      cyl(g, x === 5.7 ? copper : gun, x, 0, 0.38, 0.34, 24)
      for (let y = -7; y <= 7; y += 2) cyl(g, iron, x, y, 0.38, 0.4, 0.19)
    }
    const wheel = group(g, 0, 0.3, 0),
      spin = group(wheel, 0, 0, 0.44)
    mesh(wheel, new T.CircleGeometry(4.4, 64), '!#78281f')
    for (const [c, r, w] of [
      [iron, 4.87, 0.28],
      [copper, 4.51, 0.19],
      [white, 4.37, 0.056],
      [amber, 4.12, 0.1],
      [red, 3.8, 0.06],
      [amber, 2.67, 0.04],
    ])
      ring(wheel, c, r, w, 0.12)
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8
      const pole = (r, z) => [r * Math.sin(a), r * Math.cos(a), z]
      box(spin, k % 2 ? iron : gun, ...pole(2.42, 0), 0.71, 3.37, 0.18).rotation.z = -a + 0.18
      box(wheel, k % 2 ? dark : gun, ...pole(4.82, 0.34), 0.38, 0.91, 0.49).rotation.z = -a
      rod(wheel, dark, pole(1.08, 0.75), pole(4.42, 0.75), 0.032)
    }
    mesh(wheel, new T.CircleGeometry(1.3, 32), dark, 0, 0, 0.84)
    ring(wheel, copper, 1.26, 0.09, 0.94)
    ring(wheel, amber, 1.01, 0.042, 0.94)
    sign(wheel, 'R–0' + (i + 1), '#f7c694', 0, 0, 0.98, 1.58, 0.47)
    glow(wheel, '#f34709', 0, 0, 1.3, 18, 18, 0.61)
    bake(spin)
    bake(wheel)
    fans.push(spin)
    for (const x of [-7, 7]) {
      box(g, iron, x, 0, 3.5, 0.66, 25, 1.08)
      box(g, copper, x, 2, 4.1, 0.72, 5, 0.1)
      box(g, amber, x, 2, 4.25, 0.14, 4.6, 0.08)
      glow(g, '#ff511e', x, 2, 4.4, 1.7, 9)
    }
    for (let j = 0; j < 4; j++)
      wire(g, dark, [-8, 5.9, 4.8], [8, 6.8, 4.8], 1.8 + rand() * 2.2, j === 0 ? 0.065 : 0.025)
    for (let j = 0; j < 3; j++) box(g, j === 2 ? red : iron, 0, -4 + j * 0.53, 4.7, 16, 0.09, 0.22)
    haze(g, '#ef5526', 0, -4.5, 5, 27, 7, 0.58)
    bake(g)
  }
  return (_, t) => fans.forEach((f, i) => (f.rotation.z = t * (i % 2 ? 0.34 : -0.28)))
}
function core(scene) {
  const rotors = []
  for (let layer = 0; layer < 3; layer++) {
    const g = group(scene, 0, 0, -16 - 11 * layer)
    for (let x = -52; x < 168; x += 1.1 + rand() * 1.9) {
      const h = 7 + rand() * 12 + layer * 2
      box(g, layer === 0 ? '#173751' : '#263967', x, h * 0.5 - 12, 0, 1 + rand() * 1.5, h, 2)
      box(g, '!#3588ad', x, h - 12.5, 1.05, 0.036, h * 0.49, 0.02)
      for (let j = 0; j < 24; j++)
        box(
          g,
          j % 3 ? '!#2698aa' : '!#796df3',
          x + rand() * 1.2 - 0.6,
          h - 12 - j * 0.45,
          1.05,
          0.19 + rand() * 0.23,
          0.055,
          0.02,
        )
    }
    bake(g)
  }
  const grid = new T.GridHelper(200, 100, 0x33ffee, 0x31a8bd)
  grid.position.set(53, -3.6, -8)
  scene.add(grid)
  for (let x = 11; x < 135; x += 22) {
    if (x === 77) continue // Keep the two storeys of the echo bridge legible.
    const g = group(scene, x, 4.5, -9.6)
    const hub = group(g)
    for (let i = 0; i < 12; i++) {
      const c = i % 3 ? '!#52cbf1' : mint
      const r = 2.8 + i * 0.27
      const arc = ring(hub, c, r, i % 3 ? 0.014 : 0.052, 0, 0.31 + rand() * 3.9)
      arc.rotation.z = rand() * 6.28
    }
    for (let i = 0; i < 64; i++) {
      const a = (i * Math.PI) / 32
      box(
        hub,
        mint,
        Math.cos(a) * 5.3,
        Math.sin(a) * 5.3,
        0.09,
        i % 4 ? 0.088 : 0.34,
        0.035,
        0.056,
      ).rotation.z = a
    }
    const crystal = group(g)
    for (let i = 0; i < 4; i++) {
      const edges = new T.EdgesGeometry(new T.BoxGeometry(2 + i * 0.4, 2 + i * 0.4, 2 + i * 0.4))
      const cube = new T.LineSegments(
        edges,
        new T.LineBasicMaterial({ color: i % 2 ? '#daedff' : '#48fff2' }),
      )
      cube.rotation.y = i * 0.36
      crystal.add(cube)
    }
    mesh(crystal, new T.OctahedronGeometry(1.35), '#59dce5')
    glow(g, '#04edff', 0, 0, 2, 11, 11, 0.76)
    box(g, mint, 0, 0, 0, 0.04, 30, 0.04)
    for (let i = 0; i < 72; i++) {
      const u = rand() * 22 - 11,
        v = rand() * 18 - 8
      if (u * u + v * v < 13) continue
      const w = rand() ** 3 * 0.62 + 0.052
      box(g, i % 4 ? '#347798' : '!#6bfff7', u, v, rand() * 4, w, w, w).rotation.set(u, v, u)
    }
    haze(g, '#2bdbff', 0, -5.3, 3, 28, 8, 0.68)
    bake(g)
    bake(hub)
    bake(crystal)
    rotors.push({ hub, crystal })
  }
  return (r, t) =>
    rotors.forEach(({ hub, crystal }) => {
      hub.rotation.z = t * 0.19
      crystal.rotation.set(t * 0.34, t * 0.52, 0.57)
      crystal.position.y = Math.sin(t * 1.65) * 0.36
    })
}
function rooftop(scene) {
  const snow = blizzard(scene),
    dishes = []
  const peaks = mountains(scene)
  peaks.position.set(35, -1, 0)
  peaks.scale.x = 1.38
  peaks.children.forEach((p) => p.material.color.set('#ceb5ff'))
  for (let x = -25; x < 158; x += 8) {
    const g = group(scene, x, 0, -18 - rand() * 13)
    const h = rand() * 5 - 2
    box(g, iron, 0, -7, 0, 7.8, 14 + 2 * h, 6)
    box(g, '#dae0ff', 0, h, 0, 8, 0.37, 6.2)
    for (let i = 0; i < 8; i++) {
      box(g, rand() > 0.5 ? white : '#5f5883', -3.5 + i, h - 1, 3.02, 0.68, 0.46, 0.1)
    }
    if (rand() > 0.5) tower(g, 1, h, 0, 6 + rand() * 6)
    bake(g)
  }
  for (let x = -12; x < 154; x += 24) {
    const g = group(scene, x, 0, -8)
    tower(g, -6, -4, 0, 10)
    wire(g, dark, [-6, 5.4, 0], [18, 5.4, 0], 3.4, 0.04)
    wire(g, iron, [-6, 5.1, 0], [18, 5.1, 0], 4, 0.023)
    cyl(g, iron, 0, -1, 0, 0.76, 10, 0.32)
    cyl(g, gun, 0, 3.8, 0, 0.85, 0.46)
    cyl(g, red, 0, 3.8, 0, 0.87, 0.12)
    const turn = group(g, 0, 4.4),
      dish = group(turn)
    dish.rotation.x = -0.52
    // Concave radar bowl with radial supports and a suspended feed.
    const bowl = new T.LatheGeometry(
      Array.from({ length: 12 }, (_, i) => new T.Vector2(i * 0.28, i * i * 0.0086)),
      42,
    )
    const surface = new T.MeshLambertMaterial({ color: '#acb4d1', side: T.DoubleSide, flatShading: true })
    mesh(dish, bowl, surface).rotation.x = Math.PI / 2
    ring(dish, iron, 3.08, 0.094, 1.04)
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      const end = [Math.sin(a) * 3.06, Math.cos(a) * 3.06, 1.04]
      rod(dish, gun, [0, 0, -0.1], end, 0.059)
      if (j % 3 === 0) rod(dish, dark, end, [0, 0, 3.45], 0.041)
    }
    box(dish, iron, 0, 0, 3.4, 0.48, 0.48, 0.64)
    box(dish, red, 0, 0, 3.83, 0.2, 0.2, 0.34)
    glow(dish, '#ff3322', 0, 0, 4, 2)
    bake(g)
    dishes.push(turn)
  }
  return (r, t, aspect, reduced) => {
    dishes.forEach((d, i) => (d.rotation.y = (i % 2 ? 1 : -1) * (0.8 + 0.27 * Math.sin(t * 0.55 + i))))
    snow(t, r.x, reduced ? 0.19 : r.chasing ? 0.96 : 0.62)
  }
}
function sanctuary(scene) {
  const wheels = []
  for (let x = -15; x < 166; x += 4.3) {
    const g = group(scene, x, -6, -18 - rand() * 24)
    const h = 5 + rand() * 16
    cyl(g, '#bb9978', 0, h * 0.5 - 4, 0, 1.5, h, 1.3, 8)
    cyl(g, bone, 0, h - 4, 0, 1.74, 0.83)
    cyl(g, white, 0, h - 4.65, 0, 1.54, 0.08)
    bake(g)
  }
  for (let x = 10; x < 151; x += 19) {
    const g = group(scene, x, 3.8, -8)
    const disk = group(g)
    for (let [c, r, w] of [
      [bone, 4.7, 0.21],
      ['#bc7934', 4.4, 0.069],
      [white, 4.21, 0.034],
      [white, 3.19, 0.019],
      ['#be8152', 3, 0.056],
    ])
      ring(disk, c, r, w)
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI) / 24
      box(
        disk,
        i % 4 ? '#edbf70' : white,
        3.67 * Math.sin(a),
        3.67 * Math.cos(a),
        0,
        i % 4 ? 0.054 : 0.12,
        i % 4 ? 0.19 : 0.8,
        0.12,
      ).rotation.z = -a
    }
    for (let i = 0; i < 3; i++) box(g, white, (i - 1) * 0.31, 0, 0, i === 1 ? 0.047 : 0.013, 31, 0.04)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const u = s * (6.3 + 1.3 * i),
          h = 7 + rand() * 6
        cyl(g, bone, u, -5, 0, 0.56, h * 2, 0.48, 10)
        for (let v of [-0.65, -0.38, 0]) cyl(g, v === -0.65 ? '#ad6831' : bone, u, h - 5 + v, 0, 0.77, 0.21)
      }
      for (let i = 0; i < 26; i++) {
        const u = s * (rand() * 8 + 1),
          w = 0.08 + rand() ** 3 * 0.48
        stone(g, i % 3 ? bone : '#d6973e', u, rand() * 16 - 8, rand() * 4, w * 0.64, w * 1.6, w).rotation.set(
          u,
          u / 3,
          u,
        )
      }
    }
    glow(g, '#ffd08c', 0, 0, 1, 15, 18, 0.78)
    haze(g, '#fbc574', 0, -5, 3, 40, 9, 0.56)
    bake(g)
    bake(disk)
    wheels.push(disk)
  }
  return (_, t) =>
    wheels.forEach((w, i) => {
      w.rotation.z = t * 0.09
      w.rotation.y = Math.sin(t * 0.34 + i) * 0.38
    })
}
export function scenery(scene, ch) {
  const atmosphere = sky(scene, ch)
  const motion = { 2: reactor, 3: core, 4: rooftop, 5: sanctuary }[ch](scene)
  const particles = ch === 4 ? null : embers(scene, ch)
  return (...args) => {
    atmosphere(...args)
    motion(...args)
    particles?.(...args)
  }
}
