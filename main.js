{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const span = (v, a, b) => clamp((v - a) / (b - a)), ease = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
let W = innerWidth, H = $('.pin').offsetHeight; // H: screen without the browser bar, so it never changes mid-scroll
const small = matchMedia('(max-width:600px),(max-aspect-ratio:9/10)'), touch = matchMedia('(pointer: coarse)').matches;
const mouse = { nx: 0, ny: 0, on: false };

const lenis = !still && window.Lenis ? new Lenis({ lerp: .085, wheelMultiplier: .95 }) : null;
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const to = $(a.getAttribute('href'));
  if (lenis && to) { e.preventDefault(); lenis.scrollTo(to, { duration: 2.2 }); }
}));

/* Tour: scrolls the page by itself until the end or until the visitor takes over */
let tour = null;
const endTour = () => { tour = null; };
$('#tour').addEventListener('click', e => { if (!lenis) return; e.currentTarget.blur(); tour = { t: 0, path: tourPath() }; });
['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, endTour, { passive: true, capture: true }));
$('#up').addEventListener('click', () => {
  if (lenis) lenis.scrollTo(0, { duration: 1.1, easing: t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 });
  else scrollTo(0, 0);
});
/* Slow drifts where there is something to read or watch, sprints in between. Each drift: from px, to px, seconds */
function tourPath() {
  const at = (sel, a, b, secs) => { const y = boxAt($(sel)); return [y + a * H, y + b * H, secs]; };
  const part = (el, a, b, secs) => { const { top, h } = boxes.get(el); return [top + a * (h - H), top + b * (h - H), secs]; };
  const clip = (i, a, b, secs) => part(jig, .22 + .1875 * (i + a), .22 + .1875 * (i + b), secs);
  const drifts = [
    at('#sobre-mi', -.05, .95, 7),
    clip(0, .05, .8, 5.5), clip(1, .16, .8, 4.2), clip(2, .16, .8, 4.2), clip(3, .16, .9, 5),
    part(sbr, .5, .6, 1.6), part(sbr, .82, .98, 6),
    part(bae, .2, .6, 7),
    at('.work', -.12, .01, 2.4),
    ...jobs.map(el => { const y = boxAt(el) - .16 * H; return [y - .07 * H, y + .07 * H, 2.4]; }),
    part(cert, .3, .4, 1.8), part(cert, .82, .97, 3.6),
    [boxAt($('.study')) - .5 * H, boxAt($('.tech')) + .3 * H, 8], // studies and tech read as one glide
  ];
  const path = []; let y = scrollY, v = 0;
  const go = (to, v1, secs) => { path.push({ y, to, v, v1, secs }); y = to; v = v1; };
  const sprint = (to, v1) => go(to, v1, .65 + .5 * (to - y) / H);
  for (const [from, to, secs] of drifts) if (from > y) { const pace = (to - from) / secs; sprint(from, pace); go(to, pace, secs); }
  sprint(root.scrollHeight - innerHeight, 0);
  return path;
}
function stepTour(dt) {
  tour.t += dt;
  while (tour.path.length > 1 && tour.t > tour.path[0].secs) tour.t -= tour.path.shift().secs;
  const { y, to, v, v1, secs } = tour.path[0], t = clamp(tour.t / secs), u = 1 - t; // cubic with matching speeds at both ends
  lenis.scrollTo(y * u * u * (1 + 2 * t) + to * t * t * (3 - 2 * t) + secs * t * u * (v * u - v1 * t), { immediate: true });
  if (t === 1) endTour();
}

/* Split type into masked words or letters */
$$('.split').forEach(el => {
  const byLetter = /^H[12]$/.test(el.tagName); let i = 0;
  const walk = node => [...node.childNodes].forEach(c => {
    if (c.nodeType !== 3) return;
    const f = document.createDocumentFragment();
    c.textContent.split(/(\s+)/).forEach(word => {
      if (!word.trim()) { f.append(word); return; }
      const w = document.createElement('span'); w.style.whiteSpace = 'nowrap'; w.style.display = 'inline-block';
      (byLetter ? [...word] : [word]).forEach(ch => { const l = document.createElement('span'), t = document.createElement('i'); l.className = 'l'; t.textContent = ch; t.style.setProperty('--i', i++); l.append(t); w.append(l); });
      f.append(w);
    });
    c.replaceWith(f);
  });
  if (byLetter) el.setAttribute('aria-label', el.textContent);
  walk(el);
});
const seen = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .25 });
const read = $('.read'); read.innerHTML = read.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
const words = $$('span', read), about = read.closest('section');

/* Camera stops: where each part of the page sits in the world */
const stop = (sel, at, o) => ({ el: $(sel), at, swell: .05, mood: 'haze', ...o });
const jobs = $$('.work li'), jobX = [0, 5, 10, 15];
const stops = [
  stop('#inicio', 0, { pos: [-.55, 1.02, 6.1], look: [-.75, .98, 0], focus: 6.05, mobile: { pos: [.1, 1.5, 9.4], look: [0, .82, 0], focus: 9.3 } }),
  stop('#sobre-mi', .1, { pos: [2.6, .62, 7.4], look: [.2, 2.6, -2], fov: 34, focus: 8, swell: .1, mobile: { pos: [1.6, .7, 9], look: [.1, 2.3, -2], focus: 9 } }),
  stop('#sobre-mi', 1.1, { pos: [-2.4, .7, 5.6], look: [-.3, 2.6, -2], fov: 36, focus: 6.4, swell: .16, mobile: { pos: [-1.6, .8, 8], look: [0, 2.3, -2], focus: 8 } }),
  stop('#jigsaw', 0, { pos: [-3.4, 8.2, 7], look: [0, 0, -1.6], fov: 32, focus: 10.5, swell: .62, mood: 'night' }),
  stop('#jigsaw', 5.3, { pos: [3.5, 6.5, 6], look: [0, 0, -1.6], fov: 32, focus: 9, swell: .62, mood: 'night' }),
  stop('#steel-ball-run', -.1, { pos: [5.6, 1.5, 5.4], look: [0, .7, -3], fov: 32, focus: 8, swell: .2, mood: 'dusk' }),
  stop('#steel-ball-run', 2, { pos: [5, 1.3, 4], look: [0, .7, -3], fov: 32, focus: 8, swell: .2, mood: 'pitch' }),
  stop('#baetica', 3.2, { pos: [-3, 1.6, -33], look: [0, 1.4, -42], fov: 32, focus: 8, swell: .1 }),
  stop('.work', 0, { pos: [1.6, 1.15, -31.8], look: [2.4, 2.45, -42], fov: 32, focus: 8.4, swell: .1, mobile: { pos: [1.6, 1.15, -31.8], look: [2.4, 1.55, -42], focus: 8.4 } }),
  ...jobs.map((el, i) => ({ el, at: -.16, swell: .06, mood: 'haze', fov: 26, pos: [jobX[i] + 1.9, 1.05, -34.9], look: [jobX[i] + 1.15, .8, -40], focus: 5.2, mobile: { pos: [jobX[i] + .2, 1.5, -30.4], look: [jobX[i], 1.75, -40], focus: 9.7 } })),
  stop('.cert', -.5, { pos: [22, 1.2, -34.6], look: [22.6, 1.1, -44], focus: 7 }),
  stop('.cert', .1, { pos: [23.4, 2.5, -37.2], look: [27, .3, -46], fov: 34, focus: 9.2, swell: .1, mood: 'night', mobile: { pos: [25, 3, -35.4], look: [27, .5, -46], focus: 11 } }),
  stop('.cert', 1.5, { pos: [28.6, .75, -39.3], look: [27, 2.3, -46], fov: 36, focus: 6.6, swell: .16, mood: 'night', mobile: { pos: [28, .9, -36.6], look: [27, 2, -46], focus: 9.2 } }),
  stop('.cert', 2.5, { pos: [25.7, 1.7, -39], look: [25.05, 1.9, -46], fov: 33, focus: 6.9, swell: .12, mood: 'night', mobile: { pos: [27, 1.7, -34.2], look: [27, .66, -46], focus: 11.4 } }),
  stop('.facts', -.02, { pos: [25.9, 1.5, -39.6], look: [25.15, 1.95, -46], fov: 33, focus: 6.4, swell: .12, mood: 'night', mobile: { pos: [27, 1.7, -34.2], look: [27, .66, -46], focus: 11.4 } }),
  stop('.facts', .02, { pos: [1.7, 2.6, 8.6], look: [0, 1.3, 0], fov: 34, focus: 8.5, swell: .1, mood: 'night' }),
  stop('#contacto', .72, { pos: [-1.05, .42, 4.1], look: [-.95, 1.22, 0], fov: 32, focus: 4.1, swell: .1, mood: 'night', mobile: { pos: [.5, .6, 6.6], look: [0, .75, 0], focus: 6.6 } }),
];
if (still) { // without motion the certificate only has its final framing
  const c = stops.filter(s => s.el.matches('.cert')), { pos, look, fov, focus, mobile, mood } = c[c.length - 1];
  c.forEach(s => Object.assign(s, { pos, look, fov, focus, mobile, mood }));
}
let marks = [], Y = 0, lastY = NaN; // positions are measured once, not on every frame
const boxes = new Map(), boxAt = el => boxes.has(el) ? boxes.get(el).top : el.getBoundingClientRect().top + scrollY;
function measure() {
  W = innerWidth; H = $('.pin').offsetHeight; const y = scrollY;
  boxes.clear(); for (const el of $$('section, .tech, .tech ul')) boxes.set(el, { top: el.getBoundingClientRect().top + y, h: el.offsetHeight, w: el.scrollWidth });
  marks = stops.map(s => boxAt(s.el) + s.at * H); lastY = NaN;
}

/* Projects */
const top = el => boxes.get(el).top - Y, through = el => clamp(-top(el) / (boxes.get(el).h - H), 0, 1);
const jig = $('.jigsaw'), jf = $('.frame', jig), jv = $$('video', jig), jc = $$('.captions p', jig), jt = $$('.title span', jig), jb = $('.bar i'), jbtn = $('.btn', jig);
const sbr = $('.sbr'), sf = $('.frame', sbr), st = $$('.title span', sbr), sc = $('.captions', sbr), sv = $('video', sbr);
const bae = $('.baetica'), bp = $('.pin', bae), wall = $$('.wall img'), bs = $$('.side > *', bae);
const cert = $('.cert'), ct = $$('.title i', cert), cm = $('.more', cert), rows = $$('.tech ul');
const near = el => { const t = top(el); return t + boxes.get(el).h > -H * .2 && t < H * 1.2; };
const run = (v, on) => { if (still) return; if (on && v.paused) v.play().catch(() => {}); else if (!on && !v.paused) v.pause(); };
if (still) $$('video').forEach(v => { v.controls = true; });
// Each project's media loads a couple of screens before it is reached
const ahead = new IntersectionObserver(l => l.forEach(e => {
  if (!e.isIntersecting) return;
  ahead.unobserve(e.target);
  $$('video', e.target).forEach(v => { v.preload = 'auto'; }); $$('img', e.target).forEach(i => { i.loading = 'eager'; });
}), { rootMargin: '250% 0px' });
[jig, sbr, bae].forEach(el => ahead.observe(el));

function projects() {
  if (near(jig)) {
    const p = through(jig), wide = !small.matches, grow = ease(span(p, .05, .22)), n = jv.length, q = span(p, .22, .97) * n;
    jf.style.transform = `translateY(${((1 - grow) * 96).toFixed(2)}vh) scale(${mix(wide ? .62 : .8, 1, grow).toFixed(4)}) rotate(${((1 - grow) * -9).toFixed(2)}deg)`;
    $('.pin', jig).style.backgroundColor = `rgba(8,9,11,${(grow * (touch ? 1 : .78)).toFixed(3)})`;
    jt[0].style.transform = `translateX(${(-grow * 75).toFixed(2)}vw)`; jt[1].style.transform = `translateX(${(grow * 75).toFixed(2)}vw)`;
    jt[0].parentElement.style.visibility = grow > .99 ? 'hidden' : 'visible';
    jv.forEach((v, i) => {
      const w = i ? ease(span(q, i - .16, i + .16)) : 1;
      v.style.clipPath = `inset(${((1 - w) * 100).toFixed(2)}% 0 0 0)`; v.style.transform = `scale(${(1.14 - .14 * w).toFixed(3)})`;
      const last = i === n - 1; run(v, grow > .02 && q > i - .3 && (last || q < i + 1.2) && top(jig) < H * .5);
    });
    jc.forEach((c, i) => {
      const a = i ? span(q, i - .02, i + .14) : span(p, .19, .24), z = i === n - 1 ? 0 : span(q, i + .84, i + .98);
      c.style.opacity = a * (1 - z); c.style.transform = `translateY(${((1 - a) * 26 - z * 26).toFixed(1)}px)`; c.style.visibility = a * (1 - z) < .01 ? 'hidden' : 'visible';
    });
    jbtn.style.opacity = span(p, .19, .24); jbtn.style.visibility = p < .19 ? 'hidden' : 'visible';
    jb.style.transform = `scaleX(${span(p, .22, .97).toFixed(4)})`;
  } else jv.forEach(v => run(v, false));

  if (near(sbr)) {
    const p = through(sbr), g = ease(span(p, .08, .55)), i = mix(!small.matches ? 27 : 30, 0, g), ih = mix(!small.matches ? 31 : 16, 0, g);
    sf.style.clipPath = `inset(${i.toFixed(2)}% ${ih.toFixed(2)}% round ${((1 - g) * 14).toFixed(1)}px)`;
    sv.style.transform = `scale(${mix(1.35, 1, g).toFixed(3)})`;
    st.forEach((w, k) => { w.style.transform = `translateY(${(-ease(span(p, .46 + k * .05, .78 + k * .05)) * (small.matches ? 20 : H < 500 ? 16 : 31)).toFixed(2)}vh)`; });
    sc.style.opacity = span(p, .62, .78); sc.style.transform = `translateY(${((1 - out(span(p, .62, .82))) * 40).toFixed(1)}px)`; sc.style.visibility = p < .62 ? 'hidden' : 'visible';
  }
  run(sv, near(sbr));

  if (near(bae)) {
    const enter = 1 - clamp(top(bae) / H), p = through(bae), exit = ease(span(p, .86, 1));
    const speed = [.8, 1.05, .6], from = [2, 22, 30];
    wall.forEach((im, k) => { im.style.transform = `translateY(${(from[k] + (1 - enter) * 60 - p * speed[k] * (!small.matches ? 78 : 90)).toFixed(2)}vh)`; });
    bs.forEach((b, k) => { const a = out(span(enter + p * 3, .62 + k * .12, 1.15 + k * .12)); b.style.opacity = a; b.style.transform = `translateY(${((1 - a) * 70).toFixed(1)}px)`; });
    bp.style.clipPath = `inset(0 0 ${(exit * 100).toFixed(2)}% 0)`;
  }

  if (near(cert) && world && !still) {
    const p = through(cert);
    ct.forEach((w, k) => { w.style.transform = `translateY(${((1 - out(span(p, .54 + k * .045, .7 + k * .045))) * 125).toFixed(2)}%)`; });
    cert.style.setProperty('--shade', span(p, .48, .62)); const a = span(p, .7, .8); cm.style.opacity = a; cm.style.transform = `translateY(${((1 - out(a)) * 30).toFixed(1)}px)`; cm.style.visibility = a ? 'visible' : 'hidden';
  }
  if (!still) rows.forEach((r, k) => { // each row travels its full width, so every name gets read
    if (!near(r)) return;
    const t = span(top(r), H * .92, H * .08), room = boxes.get(r).w - W;
    r.style.transform = `translateX(${(room > 0 ? -room * (k % 2 ? 1 - t : t) : -room * (k % 2 ? 1 - t : t) * .5).toFixed(1)}px)`;
  });
}

/* Loop */
const world = createWorld($('#world'), { still });
if (!world) root.classList.add('flat');
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.nx = e.clientX / W - .5; mouse.ny = e.clientY / H - .5; mouse.on = true; } }, { passive: true });
root.addEventListener('pointerleave', () => { mouse.on = false; });
addEventListener('resize', () => { if (innerWidth === W && $('.pin').offsetHeight === H) return; endTour(); measure(); world && world.resize(); }); // the browser bar coming and going is not a resize
new ResizeObserver(measure).observe(document.body);
measure();

function hidden() { // nothing of the world shows behind a full-screen project
  const s = top(sbr), b = top(bae), past = through(sbr) > .56;
  const f = top($('.facts'));
  if (f <= 0 && f + boxes.get($('.facts')).h >= H) return true;
  if (touch && through(jig) > .23 && through(jig) < 1) return true;
  return (past && b > 0 && s <= 0) || (b <= 0 && through(bae) < .85 && through(bae) > 0) || (past && b <= H && b > 0);
}
let last = performance.now(), ready = false;
function loop(now) {
  const gap = (now - last) / 1000, dt = Math.min(.05, gap); last = now;
  if (tour) stepTour(dt);
  if (lenis) lenis.raf(now);
  const y = Y = scrollY, moved = y !== lastY; lastY = y;
  if (moved) {
  const rp = span(-top(about), -H * .35, H * .85);
  if (!still && near(about)) words.forEach((w, i) => { w.style.opacity = mix(.13, 1, span(rp * (words.length + 6), i, i + 6)).toFixed(3); });
  projects();
  const tech = $('.tech'); root.classList.toggle('over', top(tech) < 70 && top(tech) + boxes.get(tech).h > 0);
  root.classList.toggle('lit', (top(jig) < H * .55 && top($('.work')) > 40 && !(through(bae) > .97)) || top(cert) < H * .2);
  }
  if (world && !(ready && hidden())) {
    let i = 0; while (i < marks.length - 2 && y >= marks[i + 1]) i++;
    let t = ease(span(y, marks[i], marks[i + 1])); if (still) t = Math.round(t);
    world.frame(now / 1000, dt, { a: stops[i], b: stops[i + 1], t, badge: near(cert) ? (still ? 1 : through(cert)) : -1 }, mouse, gap);
  }
  if (!ready) { ready = true; requestAnimationFrame(() => { root.classList.add('ready'); $$('.split').forEach(e => seen.observe(e)); }); }
  requestAnimationFrame(loop);
}
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(loop));

const copy = $('#copy');
copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText('josegomz2004@gmail.com'); copy.textContent = 'Copiado'; } catch { copy.textContent = 'Cópialo de arriba'; }
  setTimeout(() => { copy.textContent = 'Copiar correo'; }, 1800);
});
}
