// The 3D world: an endless chessboard of moving columns, lacquered pieces, haze, depth of field.
window.createWorld = (canvas, { still }) => {
  if (!window.THREE) return null;
  const T = THREE, LITE = matchMedia('(pointer: coarse)').matches; // phones and tablets: same scene, far less geometry
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap; if (LITE) renderer.shadowMap.autoUpdate = false;

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, .1, 90);
  scene.background = new T.Color(); scene.fog = new T.Fog(0, 6, 26);

  /* Studio: what the lacquer reflects */
  {
    const s = new T.Scene();
    s.add(new T.Mesh(new T.SphereGeometry(30, 32, 16), new T.MeshBasicMaterial({ color: 0x4c5054, side: T.BackSide })));
    const panel = (w, h, x, y, z, power) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(power, power, power), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    };
    panel(16, 9, 2, 17, 4, 5);            // overhead softbox
    panel(1.6, 17, -14, 6, 5, 15);        // tall strip, left
    panel(1.1, 15, 13, 6, 8, 9);          // tall strip, right
    panel(12, 3, 5, 7, -17, 6);           // back light
    const floor = new T.Mesh(new T.CircleGeometry(28, 32), new T.MeshBasicMaterial({ color: 0x1c1d1f }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -4; s.add(floor);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(s, .012).texture; pm.dispose();
  }

  const key = new T.DirectionalLight(0xffffff, 3);
  key.castShadow = true; key.shadow.mapSize.set(LITE ? 1024 : 2048, LITE ? 1024 : 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  const rim = new T.DirectionalLight(0xffffff, 0), sky = new T.HemisphereLight(0xffffff, 0x8a8d90, .6);
  scene.add(key, key.target, rim, rim.target, sky);

  /* Pieces, turned on a lathe */
  const path = d => {
    const p = new T.Path(); p.moveTo(0, 0);
    for (const c of d) c.length === 2 ? p.lineTo(...c) : c.length === 4 ? p.quadraticCurveTo(...c) : p.bezierCurveTo(...c);
    return p.getPoints(LITE ? 6 : 14);
  };
  const lathe = d => new T.LatheGeometry(path(d), LITE ? 44 : 96).toNonIndexed();
  const plain = g => (g.index ? g.toNonIndexed() : g);
  const join = (...g) => T.mergeGeometries(g.map(plain));
  const foot = [[.96, 0], [1.05, .01, 1.05, .1], [1.05, .22, .95, .27], [.86, .3], [.83, .34], [.98, .37, .94, .5], [.89, .61, .76, .64]];
  const collar = (r, y, w = .17) => [[r + w * .55, y], [r + w, y + .02, r + w, y + .07], [r + w, y + .12, r + w * .55, y + .14], [r + .03, y + .16], [r + .1, y + .2, r + .08, y + .26], [r + .06, y + .3, r - .02, y + .31]];
  const ball = (r, y, x = 0, z = 0) => new T.SphereGeometry(r, LITE ? 20 : 32, LITE ? 12 : 20).translate(x, y, z);
  const cross = (() => {
    const s = new T.Shape(), a = .06, b = .15, L = .3; // flared arms
    s.moveTo(-a, a); s.lineTo(-b, L); s.lineTo(b, L); s.lineTo(a, a); s.lineTo(L, b); s.lineTo(L, -b); s.lineTo(a, -a); s.lineTo(b, -L); s.lineTo(-b, -L); s.lineTo(-a, -a); s.lineTo(-L, -b); s.lineTo(-L, b); s.closePath();
    return new T.ExtrudeGeometry(s, { depth: .08, bevelEnabled: true, bevelThickness: .045, bevelSize: .035, bevelSegments: 5 }).translate(0, 0, -.04);
  })();
  const strip = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };
  const G = {
    king: join(lathe([...foot, [.5, .84, .4, 1.7, .36, 2.72], ...collar(.36, 2.72), [.32, 3.12, .36, 3.3, .44, 3.62], [.5, 3.84, .55, 3.98], [.57, 4.07, .47, 4.1], [.3, 4.13, .17, 4.27], [.1, 4.33, 0, 4.33]]), strip(cross).clone().translate(0, 4.66, 0)),
    queen: join(lathe([...foot, [.48, .84, .38, 1.6, .34, 2.52], ...collar(.34, 2.52), [.31, 2.95, .36, 3.2, .5, 3.52], [.58, 3.66, .64, 3.74], [.62, 3.8, .54, 3.76], [.4, 3.7, .3, 3.86], [.18, 3.98, 0, 3.98]]), ball(.13, 4.07), ...Array.from({ length: 10 }, (_, i) => ball(.082, 3.79, Math.cos(i * Math.PI / 5) * .59, Math.sin(i * Math.PI / 5) * .59))),
    bishop: join(lathe([...foot, [.44, .84, .34, 1.4, .29, 2.02], ...collar(.29, 2.02), [.3, 2.4, .46, 2.5, .45, 2.74], [.43, 3.02, .16, 3.2, .1, 3.32], [.05, 3.34, 0, 3.34]]), ball(.115, 3.4)),
    rook: join(lathe([...foot, [.6, .84, .52, 1.2, .5, 1.86], ...collar(.5, 1.84, .13), [.56, 2.2, .66, 2.3], [.68, 2.32, .68, 2.38], [.68, 2.56], [.5, 2.56], [.48, 2.42], [0, 2.42]]), ...Array.from({ length: 6 }, (_, i) => {
      const s = new T.Shape(); s.absarc(0, 0, .665, .16, .89, false); s.absarc(0, 0, .5, .89, .16, true);
      return strip(new T.ExtrudeGeometry(s, { depth: .22, curveSegments: 10, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 3 })).rotateX(-Math.PI / 2).rotateY(i * Math.PI / 3).translate(0, 2.54, 0);
    })),
    pawn: join(lathe([...foot, [.42, .82, .3, 1.1, .26, 1.52], ...collar(.26, 1.5, .2), [0, 1.82]]), ball(.44, 2.13)),
  };
  const lacquer = (color, rough) => new T.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1 });
  const M = { black: lacquer(0x08090a, .32), ivory: lacquer(0xe6e2d8, .42), red: lacquer(0xc51a0c, .3) };
  const SCALE = .43;
  const SET = [ // piece, colour, board square
    ['king', 'red', 0, 0],
    ['queen', 'black', -3, -4], ['bishop', 'black', 3, -5], ['rook', 'ivory', -6, -7], ['pawn', 'ivory', -1, -3], ['pawn', 'black', 2, -2], ['pawn', 'ivory', 5, -3],
    ['bishop', 'ivory', 1, -8], ['rook', 'black', 7, -8], ['pawn', 'black', -5, -2], ['queen', 'ivory', 6, -12], ['pawn', 'black', -4, 1], ['pawn', 'ivory', -8, -4], ['king', 'black', -4, -11],
    ['pawn', 'ivory', -7, 1], ['bishop', 'black', -9, -9], ['rook', 'ivory', 10, -5],
    // the row the camera travels along
    ['queen', 'black', 0, -40], ['bishop', 'ivory', 5, -40], ['rook', 'black', 10, -40], ['pawn', 'ivory', 15, -40],
    ['rook', 'ivory', -3, -45], ['pawn', 'black', -2, -43], ['king', 'ivory', 7, -52], ['queen', 'ivory', -6, -50], ['pawn', 'black', 3, -51], ['bishop', 'black', 12, -53], ['rook', 'black', -9, -44],
  ].map(([p, c, x, z], i) => {
    const m = new T.Mesh(G[p], M[c]); m.scale.setScalar(SCALE); m.castShadow = m.receiveShadow = true; m.position.set(x, 0, z); m.rotation.y = i * 1.7 + (i ? 0 : .5); scene.add(m);
    return m;
  });
  const king = SET[0];

  /* Certificate: the board opens, the badge comes up spinning and black pieces orbit it */
  const BX = 27, BZ = -46, badge = new T.Group(), glow = new T.PointLight(0xff8a5c, 0, 11, 1.6), orbit = [];
  let spin = 0, spinV = 0;
  if (window.BADGE) {
    const outline = new T.Shape(BADGE.outline.map(p => new T.Vector2(p[0], p[1])));
    const g = new T.ExtrudeGeometry(outline, { depth: .07, bevelEnabled: true, bevelThickness: .022, bevelSize: .014, bevelOffset: -.014, bevelSegments: 5 }).translate(0, 0, -.035);
    const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, .5 + (pos.getZ(i) < 0 ? -1 : 1) * pos.getX(i), .5 + pos.getY(i)); // reads correctly from both sides
    const face = new T.TextureLoader().load(BADGE.face, t => renderer.initTexture(t)); face.colorSpace = T.SRGBColorSpace;  face.anisotropy = 8;
    const side = lacquer(0xc85f3c, .3), front = lacquer(0xffffff, .42); front.map = face; front.emissiveMap = face; front.emissive.setHex(0xffffff); front.emissiveIntensity = .5; front.envMapIntensity = .7;
    const mesh = new T.Mesh(g, [front, side]); mesh.scale.setScalar(2.7); mesh.castShadow = true; badge.add(mesh);
    const kinds = ['pawn', 'rook', 'bishop', 'pawn', 'queen', 'pawn', 'bishop', 'rook', 'pawn', 'king'];
    kinds.forEach((k, i) => {
      const m = new T.Mesh(G[k], i === 9 ? M.red : M.black), a = i / kinds.length * Math.PI * 2 + .3, r = 3 + (i % 3) * .45;
      m.scale.setScalar(SCALE * .8); m.castShadow = m.receiveShadow = true;
      m.userData = { a, r, i, x: Math.round(BX + Math.cos(a) * r), z: Math.round(BZ + Math.sin(a) * r) }; scene.add(m); orbit.push(m);
    });
  }
  scene.add(badge, glow);
  const show = p => { badge.visible = p >= 0; for (const m of orbit) m.visible = p >= 0; };

  /* Board: columns that breathe, answer the pointer, and never end */
  const SIDE = 46, HALF = SIDE / 2, COUNT = SIDE * SIDE, colGeo = new T.RoundedBoxGeometry(.985, 5, .985, LITE ? 1 : 3, .035).translate(0, -2.5, 0);
  const tileMat = [0, 1].map(() => new T.MeshPhysicalMaterial({ roughness: LITE ? .5 : .34, envMapIntensity: LITE ? .62 : 1, clearcoat: LITE ? 0 : .7, clearcoatRoughness: .12 }));
  const tiles = tileMat.map(m => { const t = new T.InstancedMesh(colGeo, m, COUNT / 2); t.receiveShadow = t.castShadow = true; t.frustumCulled = false; t.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < COUNT / 2; i++) t.instanceMatrix.array.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], i * 16); scene.add(t); return t; });
  const push = new Map(), ripples = [];
  const wave = (x, z, t) => Math.sin(x * .42 + t * .7) * Math.cos(z * .36 - t * .55) + .6 * Math.sin((x + z) * .23 - t * .4) + .35 * Math.sin(x * 1.3 - z * .9 + t);

  /* Lens */
  const size = new T.Vector2(), depth = new T.DepthTexture(1, 1);
  const rt = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: LITE ? 2 : 4, depthTexture: depth });
  const composer = new T.EffectComposer(renderer, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType }));
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const lens = new T.ShaderPass(new T.ShaderMaterial({
    uniforms: { tScene: { value: null }, tDepth: { value: null }, near: { value: .1 }, far: { value: 90 }, focus: { value: 6 }, power: { value: 1 }, aspect: { value: 1 }, taps: { value: LITE ? 24 : 56 } }, vertexShader: vs,
    fragmentShader: `varying vec2 v;uniform sampler2D tScene,tDepth;uniform float near,far,focus,power,aspect,taps;
      float dist(vec2 u){float d=texture2D(tDepth,u).x;return near*far/(far-d*(far-near));}
      float coc(float d){return clamp(abs(d-focus)/d*power,0.,1.)*.0135;}
      float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){if(taps<1.){gl_FragColor=texture2D(tScene,v);return;}float d=dist(v),c=coc(d);vec3 sum=clamp(texture2D(tScene,v).rgb,0.,2.5);float w=1.;float a=hash(gl_FragCoord.xy)*1.6;
        float R=.0135;
        for(int i=1;i<56;i++){if(float(i)>=taps)break;float r=sqrt(float(i)/taps)*R;a+=2.39996;vec2 u=v+vec2(cos(a)/aspect,sin(a))*r;float ds=dist(u),cs=coc(ds);
          if(ds>d)cs=min(cs,c*1.5);float k=smoothstep(r-.0012,r+.0012,cs);vec3 s=min(texture2D(tScene,u).rgb,vec3(1.6));sum+=mix(sum/w,s,k);w+=1.;}
        gl_FragColor=vec4(sum/w,1.);}`,
  }), 'none');
  const bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .22, .75, 1.05);
  const grade = new T.ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, dark: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float time,dark;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
      void main(){vec2 c=v-.5;float r=dot(c,c);vec2 o=c*r*.006;vec3 k=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);
        k*=1.-r*mix(.28,.75,dark);k+=(h(gl_FragCoord.xy)-.5)*.014;gl_FragColor=vec4(k,1.);}`,
  });
  composer.addPass(lens); composer.addPass(bloom); composer.addPass(new T.OutputPass()); composer.addPass(grade);
  lens.uniforms.tScene.value = rt.texture; lens.uniforms.tDepth.value = depth;

  /* Resolution adapts to the device: a pixel budget first, then what it proves able to draw */
  const small = matchMedia('(max-width:600px),(max-aspect-ratio:9/10)'), LEVELS = LITE ? [[1, 24, 1], [.85, 16, 1], [.72, 10, 0], [.62, 0, 0]] : [[1, 56, 1], [.8, 32, 1], [.66, 20, 1], [.55, 0, 0]];
  let narrow = false, level = 0, locked = false, was = 0, sum = 0, count = 0, CW = 1, CH = 1;
  function resize() {
    const w = CW = canvas.clientWidth || innerWidth, h = CH = canvas.clientHeight || innerHeight; narrow = small.matches;
    const [scale, taps, glowOn] = LEVELS[level], ratio = Math.min(devicePixelRatio, LITE ? 1.5 : 1.75, LITE ? Math.sqrt(1.5e6 / (w * h)) : 9) * scale;
    lens.uniforms.taps.value = taps; bloom.enabled = !!glowOn;
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); composer.setPixelRatio(ratio); composer.setSize(w, h);
    if (LITE) bloom.setSize(w * ratio / 2, h * ratio / 2);
    renderer.getDrawingBufferSize(size); rt.setSize(size.x, size.y);
    camera.aspect = w / h; camera.updateProjectionMatrix(); lens.uniforms.aspect.value = w / h;
  }
  resize();

  const MOODS = {
    haze: { fog: 0xcdd2d5, a: 0xe4e4e0, b: LITE ? 0x757e85 : 0x9ba2a7, key: 3.1, keyC: 0xfff6ea, rim: 0, rimC: 0xffffff, env: .8, sky: .9, near: 7, far: 25, dark: 0 },
    night: { fog: 0x08090b, a: 0x34373c, b: 0x0c0d0f, key: 1.5, keyC: 0xcfdcff, rim: 2.6, rimC: 0xffe2cc, env: .46, sky: .05, near: 5, far: 21, dark: 1 },
    dusk: { fog: 0xd8713a, a: 0xe9a06c, b: 0x8c3b1f, key: 3.4, keyC: 0xffc08a, rim: 1.5, rimC: 0xff7a3a, env: .6, sky: .5, near: 5, far: 22, dark: .5 },
    pitch: { fog: 0x0f2b22, a: 0x2f6a4e, b: 0x14392c, key: 2.4, keyC: 0xe9ffd0, rim: 1.6, rimC: 0xd7f06a, env: .45, sky: .2, near: 5, far: 22, dark: .8 },
  };
  const ca = new T.Color(), cb = new T.Color(), color = (out, a, b, t) => out.copy(ca.setHex(a)).lerp(cb.setHex(b), t);
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3(), ndc = new T.Vector2();
  const look = new T.Vector3(), eye = { x: 0, y: 0 }, pt = { x: 1e3, z: 1e3, s: 0 };
  let slow = 0, frames = 0, intro = still ? 1 : 0;

  // s: { a, b, t } neighbouring camera stops and the blend between them
  function frame(time, dt, s, mouse, gap) {
    // Under ~48 fps over a stretch: step down. If that gains nothing (a 30 fps battery saver, say), go back and stay.
    if (frames++ > 30 && !locked && gap < .15) {
      sum += gap; if (++count === 45) {
        const avg = sum / count; sum = count = 0;
        if (was && avg > was * .93) { level--; locked = true; resize(); }
        else if (avg > .021 && level < 3) { was = avg; level++; resize(); }
        else was = 0;
      }
    }
    if (!(renderer.shadowMap.autoUpdate = !LITE && !level)) renderer.shadowMap.needsUpdate = !(frames & 1) || frames < 5; // slower machines: shadows every other frame
    const t = s.t, A = s.a, B = s.b, m = MOODS[A.mood], n = MOODS[B.mood], mt = clamp((t - .25) / .5);
    color(scene.fog.color, m.fog, n.fog, mt); scene.background.copy(scene.fog.color);
    scene.fog.near = mix(m.near, n.near, mt) + (narrow ? 3 : 0); scene.fog.far = mix(m.far, n.far, mt) + (narrow ? 4 : 0);
    color(tileMat[0].color, m.a, n.a, mt); color(tileMat[1].color, m.b, n.b, mt);
    color(key.color, m.keyC, n.keyC, mt); key.intensity = mix(m.key, n.key, mt);
    color(rim.color, m.rimC, n.rimC, mt); rim.intensity = mix(m.rim, n.rim, mt);
    scene.environmentIntensity = mix(m.env, n.env, mt); sky.intensity = mix(m.sky, n.sky, mt);
    grade.uniforms.dark.value = mix(m.dark, n.dark, mt); grade.uniforms.time.value = time % 10;

    intro = Math.min(1, intro + dt / 2.6); const e = 1 - (1 - intro) ** 4;
    eye.x += ((mouse.on ? mouse.nx : 0) - eye.x) * .045; eye.y += ((mouse.on ? mouse.ny : 0) - eye.y) * .045;
    const pick = (S, k) => (narrow && S.mobile ? S.mobile[k] : null) || S[k];
    const pa = pick(A, 'pos'), pb = pick(B, 'pos'), la = pick(A, 'look'), lb = pick(B, 'look');
    camera.position.set(mix(pa[0], pb[0], t) + eye.x * .55, mix(pa[1], pb[1], t) - eye.y * .3 + (1 - e) * 2.4, mix(pa[2], pb[2], t) + (1 - e) * 5);
    look.set(mix(la[0], lb[0], t), mix(la[1], lb[1], t), mix(la[2], lb[2], t));
    camera.fov = mix(A.fov || 26, B.fov || 26, t); if (s.badge > .45 && !narrow) camera.fov *= mix(1, Math.max(1, 1.85 / camera.aspect), clamp((s.badge - .45) / .25)); // keep the badge whole on squarer screens
    camera.updateProjectionMatrix(); camera.lookAt(look);
    const fa = pick(A, 'focus') || camera.position.distanceTo(look), fb = pick(B, 'focus') || camera.position.distanceTo(look);
    lens.uniforms.focus.value = mix(fa, fb, t); lens.uniforms.power.value = narrow ? .8 : 1.5;

    const cx = Math.round((camera.position.x + look.x) / 4) * 2, cz = Math.round((camera.position.z + look.z * 2 - 9) / 6) * 2;
    key.target.position.set(look.x, 0, look.z); key.position.set(look.x - 6, 9, look.z + 5.5);
    rim.target.position.copy(key.target.position); rim.position.set(look.x + 7, 3.2, look.z - 8);

    if (mouse.on && !narrow) {
      ndc.set(mouse.nx * 2, -mouse.ny * 2); ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit) && hit.distanceTo(camera.position) < 24) { pt.s = Math.min(1, pt.s + dt * 3); pt.x = hit.x; pt.z = hit.z; } else pt.s = Math.max(0, pt.s - dt * 3);
    } else pt.s = Math.max(0, pt.s - dt * 3);

    const swell = mix(A.swell, B.swell, t), clock = still ? 0 : time;
    for (let i = ripples.length; i--;) if (time - ripples[i].t > 3.4) ripples.splice(i, 1);
    const height = (x, z) => {
      const own = Math.hypot(x, z), calm = own < 2.2 ? own / 2.2 : 1;              // the king's square stays put
      let h = wave(x, z, clock) * swell * (.25 + .75 * calm) + (1 - e) * -1.8 * clamp(own / 9);
      for (const r of ripples) { const d = Math.hypot(x - r.x, z - r.z) - (time - r.t) * 7; h += Math.exp(-d * d * .5) * .5 * Math.exp(-(time - r.t) * 1.1); }
      const id = x * 4099 + z, dx = x - pt.x, dz = z - pt.z, goal = pt.s * .34 * Math.exp(-(dx * dx + dz * dz) * .42);
      let p = push.get(id) || 0;
      if (goal > .002 || p > .002) { p += (goal - p) * (goal > p ? .2 : .05); push.set(id, p); h += p; } else if (p) push.delete(id);
      return h;
    };
    const bp = s.badge, on = bp >= 0 && orbit.length, up = (a, b) => { const k = clamp((bp - a) / (b - a)); return k * k * (3 - 2 * k); };
    const mouth = on ? up(.0, .13) * (1 - up(.34, .5)) : 0, front = on ? clamp((bp - .1) / .5) * 15 : 0, crest = on ? up(.08, .16) * (1 - up(.4, .6)) : 0;
    const crater = (x, z) => { const d = Math.hypot(x - BX, z - BZ); return -3.4 * mouth * Math.exp(-((d / 1.75) ** 4)) + .95 * crest * Math.exp(-((d - front) ** 2) * .45); };
    // Only the columns the camera can see
    const lifted = new Map(), ix = [0, 0], m4 = (camera.updateMatrixWorld(), camera.matrixWorld.elements), far = scene.fog.far + 1.5;
    const tv = Math.tan(camera.fov * Math.PI / 360), th = tv * camera.aspect, py = camera.position.y;
    for (const p of [...SET, ...orbit]) { const { x, z } = p.userData.i === undefined ? p.position : p.userData; if (Math.abs(x - cx) <= HALF && Math.abs(z - cz) <= HALF) lifted.set(x * 4099 + z, height(x, z) + (on ? crater(x, z) : 0)); }
    for (let i = 0; i < SIDE; i++) for (let j = 0; j < SIDE; j++) {
      const x = cx + i - HALF, z = cz + j - HALF, dx = x - camera.position.x, dz = z - camera.position.z;
      const ahead = -(dx * m4[8] - py * m4[9] + dz * m4[10]); if (ahead < -2 || ahead > far) continue;
      const reach = Math.max(0, ahead); if (Math.abs(dx * m4[0] - py * m4[1] + dz * m4[2]) > reach * th + 2.6 || dx * m4[4] - py * m4[5] + dz * m4[6] < -reach * tv - 3) continue;
      const k = (x + z) & 1, o = ix[k]++ * 16, arr = tiles[k].instanceMatrix.array, key = x * 4099 + z, h = lifted.has(key) ? lifted.get(key) : height(x, z) + (on ? crater(x, z) : 0);
      arr[o + 12] = x; arr[o + 13] = h; arr[o + 14] = z;
    }
    tiles[0].count = ix[0]; tiles[1].count = ix[1];
    tiles[0].instanceMatrix.needsUpdate = tiles[1].instanceMatrix.needsUpdate = true;
    for (const p of SET) { const h = lifted.get(p.position.x * 4099 + p.position.z); p.visible = h !== undefined; if (p.visible) p.position.y = h; }
    king.rotation.y = .3 + (still ? 0 : Math.sin(time * .22) * .5);

    show(on ? bp : -1); glow.intensity = 0;
    if (on) {
      const k = clamp((bp - .06) / .4), rise = 1 - (1 - k) ** 3, q = clamp((bp - .06) / .56), turn = (1 - q) ** 2.4;
      spinV *= Math.exp(-dt * 1.5); spin += spinV * dt; if (Math.abs(spinV) < 1.2) spin += (Math.round(spin / Math.PI) * Math.PI - spin) * Math.min(1, dt * 3);
      badge.position.set(BX, mix(-3.6, 2.05, rise) + (still ? 0 : Math.sin(time * .9) * .05), BZ);
      badge.rotation.set(eye.y * .7, -turn * Math.PI * 7 + spin + eye.x * 1.1 + (still ? -.2 : Math.sin(time * .5) * .16) - .12 * (1 - turn), Math.sin(turn * 9) * .16 * turn);
      glow.position.set(BX, badge.position.y - 1.1, BZ - 1.1); glow.intensity = (narrow ? 34 - 26 * up(.5, .7) : 34) * up(.05, .3);
      for (const m of orbit) {
        const u = m.userData, l = up(.12 + u.i * .018, .5 + u.i * .018), a = u.a + l * (bp * 3.4 + clock * .09), y = 2.05 - Math.sin(a) * 1.55 + Math.sin(u.i * 2.4) * .3;
        const g = lifted.get(u.x * 4099 + u.z) || 0;
        m.position.set(mix(u.x, BX + Math.cos(a) * u.r * mix(1.12, narrow ? .5 : .62, up(.46, .7)), l), mix(g, y - .5, l), mix(u.z, BZ + Math.sin(a) * u.r, l));
        m.rotation.set(l * (Math.sin(u.i * 1.9) * .7 + bp * 1.4), u.i * 1.3 + l * clock * .2, l * Math.cos(u.i * 2.7) * .8);
      }
    }

    renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
    composer.render(dt);
  }
  // Compile every material up front, so nothing stalls the first time it scrolls into view
  renderer.setRenderTarget(rt); renderer.compile(scene, camera); renderer.setRenderTarget(null);
  addEventListener('pointerdown', e => {
    if (still || e.target.closest('a,button')) return;
    ndc.set(e.clientX / CW * 2 - 1, 1 - e.clientY / CH * 2); ray.setFromCamera(ndc, camera);
    if (badge.visible && ray.intersectObject(badge, true).length) { spinV += 14; return; }
    if (ray.ray.intersectPlane(plane, hit) && hit.distanceTo(camera.position) < 26) ripples.push({ x: hit.x, z: hit.z, t: performance.now() / 1000 });
  });
  return { frame, resize };
};
