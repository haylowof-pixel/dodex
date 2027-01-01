// Les six thèmes de l'application (src/data/themes.ts).
const THEMES = {
  'noir-dofus': ['Noir Dofus', '#2FD494', '#E2B95F', '#FFE9B0', '#000000'],
  'pandala-jade': ['Éclipse Dorée', '#ECC46A', '#D48244', '#FFF4D4', '#030200'],
  'obsidian-rose': ['Carbone Platine', '#F0EDE7', '#A6A29A', '#FFFFFF', '#000000'],
  'frigost-glacier': ['Glacier Frigost', '#38CAFF', '#818CF8', '#E0F6FF', '#000408'],
  'amber-vulbis': ['Flamme Vulbis', '#FF7038', '#FFC53D', '#FFE7BD', '#060100'],
  'eclipse-or-violet': ['Éclipse Or Violet', '#ECC46A', '#A855F7', '#F3E8FF', '#040108'],
};
const racine = document.documentElement;
const $ = (s) => document.querySelector(s);

// Coins et fronton de l'application, dans les couleurs du thème.
const melange = (hex, vers, part) => '%23' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - part) + vers * part).toString(16).padStart(2, '0')).join('');
function cadres(or, gemme) {
  const g = melange(or, 0, 0), bord = melange(or, 255, 0.35), sombre = melange(gemme, 0, 0.58), clair = melange(gemme, 255, 0.45);
  const url = (svg) => `url("data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
  const coin = (m) => url(`<svg xmlns='http://www.w3.org/2000/svg' width='30' height='30' viewBox='0 0 30 30' fill='none'><g transform='${m}'><path d='M1 29V11C1 5 5 1 11 1H29' stroke='${g}' stroke-width='1.4' stroke-linecap='round'/><path d='M5 21V13C5 8.5 8.5 5 13 5H21' stroke='${g}' stroke-opacity='.45'/><path d='M5 21c0 3 3.5 3.5 3.5 1M21 5c3 0 3.5 3.5 1 3.5' stroke='${g}' stroke-opacity='.7' stroke-linecap='round'/><path d='M8.5 4.8 12.2 8.5 8.5 12.2 4.8 8.5Z' fill='${sombre}' stroke='${bord}' stroke-width='.9'/><path d='M8.5 6.3 10.7 8.5H6.3Z' fill='${clair}'/></g></svg>`);
  return {
    '--hg': coin('matrix(1 0 0 1 0 0)'), '--hd': coin('matrix(-1 0 0 1 30 0)'), '--bg': coin('matrix(1 0 0 -1 0 30)'), '--bd': coin('matrix(-1 0 0 -1 30 30)'),
    '--fronton': url(`<svg xmlns='http://www.w3.org/2000/svg' width='120' height='14' viewBox='0 0 120 14' fill='none'><path d='M4 7H44M76 7H116' stroke='${g}' stroke-opacity='.75' stroke-linecap='round'/><path d='M44 7c4 0 5-4 9-4M76 7c-4 0-5-4-9-4M44 7c4 0 5 4 9 4M76 7c-4 0-5 4-9 4' stroke='${g}' stroke-linecap='round'/><path d='M60 1 66 7 60 13 54 7Z' fill='${sombre}' stroke='${bord}'/><path d='M60 3.5 63.5 7H56.5Z' fill='${clair}'/></svg>`),
  };
}
function theme(id) {
  const [nom, accent, or, clair, fond] = THEMES[id];
  const v = { '--accent': accent, '--or': or, '--clair': clair, '--fond': fond, ...cadres(or, accent) };
  for (const k in v) racine.style.setProperty(k, v[k]);
  document.querySelectorAll('.teintes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
  const image = $('#theme-image');
  if (image.dataset.id === id) return;
  image.dataset.id = id;
  const suivante = new Image();
  suivante.onload = () => { if (image.dataset.id !== id) return; image.parentNode.style.opacity = 0.25; setTimeout(() => { image.src = suivante.src; image.alt = `L'accueil de DODEX avec le thème ${nom}`; image.parentNode.style.opacity = 1; }, 160); };
  suivante.src = `img/theme-${id}.webp`;
}
for (const id in THEMES) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.id = id;
  b.innerHTML = `<i style="--a:${THEMES[id][1]};--b:${THEMES[id][2]}"></i>${THEMES[id][0]}`;
  b.onclick = () => theme(id);
  $('.teintes').append(b);
}
theme('noir-dofus');

// En-tête
const pose = () => $('.tete').classList.toggle('posee', scrollY > 40);
addEventListener('scroll', pose, { passive: true }); pose();

// Le HUD de l'ouverture : onglets, déplacement, taille
const hud = $('.hud'), vue = hud.querySelector('img'), onglets = hud.querySelector('.onglets');
let onglet = 'guide', etape = 1, menu = false, x = 0, y = 0, large = hud.offsetWidth;
const montre = () => {
  const mini = large < 270 && !menu;
  const suite = etape > 1 ? `-${etape}` : '';
  hud.classList.toggle('mini', mini); hud.dataset.vue = menu ? 'menu' : onglet;
  vue.src = menu ? 'img/hud-menu.webp' : mini ? `img/hud-mini${suite}.webp` : `img/hud-${onglet}${onglet === 'guide' ? suite : ''}.webp`;
  vue.width = mini ? 528 : 600; vue.height = mini ? 456 : 880;
  onglets.hidden = mini;
  onglets.style.display = mini ? 'none' : '';
};
onglets.querySelectorAll('button').forEach((b) => { b.onclick = () => { onglet = b.dataset.vue; menu = false; montre(); }; });
const aide = hud.querySelector('.aide');
const POSITIONS = ['10,-12', '-22,-24', '-22,-24'];
const faire = {
  menu() { menu = !menu; if (menu && large < 270) taille(350); montre(); },
  taille() { menu = false; taille(large < 270 ? 350 : 238); },
  ferme() { hud.classList.add('ferme'); hud.querySelector('.rouvre').focus({ preventScroll: true }); },
  ouvre() { hud.classList.remove('ferme'); },
  avant() { etape = Math.max(1, etape - 1); montre(); },
  apres() { etape = etape % 3 + 1; montre(); },
  valide() { faire.apres(); aide.textContent = etape === 1 ? 'Et ainsi de suite, jusqu’au Dofus.' : 'Étape validée, voilà la suivante.'; },
  position() { aide.textContent = `Dans le jeu, DODEX écrit /travel ${POSITIONS[etape - 1]} dans le chat.`; },
};
hud.querySelectorAll('[data-fait]').forEach((b) => { b.onclick = () => faire[b.dataset.fait](); });
function suit(poignee, bouge) {
  poignee.addEventListener('mousedown', (e) => e.preventDefault());
  poignee.addEventListener('pointerdown', (e) => {
    e.preventDefault(); poignee.setPointerCapture(e.pointerId); hud.classList.add('prise');
    const suite = bouge(e), fin = () => { poignee.removeEventListener('pointermove', suite); hud.classList.remove('prise'); };
    poignee.addEventListener('pointermove', suite);
    poignee.addEventListener('pointerup', fin, { once: true }); poignee.addEventListener('pointercancel', fin, { once: true });
  });
}
const place = () => { hud.style.setProperty('--x', `${x}px`); hud.style.setProperty('--y', `${y}px`); };
suit(hud.querySelector('.barre'), (d) => {
  const x0 = x, y0 = y, h = hud.getBoundingClientRect(), z = hud.parentElement.getBoundingClientRect();
  return (e) => {
    x = x0 + Math.max(z.left - h.left + 8, Math.min(z.right - h.right - 8, e.clientX - d.clientX));
    y = y0 + Math.max(z.top - h.top + 70, Math.min(z.bottom - h.bottom - 8, e.clientY - d.clientY));
    place();
  };
});
// Le coin haut gauche reste en place : c'est le coin tiré qui bouge.
const taille = (l) => {
  const a = hud.getBoundingClientRect();
  large = Math.max(210, Math.min(430, l)); hud.style.setProperty('--l', `${large}px`); montre();
  const b = hud.getBoundingClientRect();
  x += a.left - b.left; y += a.top - b.top; place();
};
suit(hud.querySelector('.coin'), (d) => { const l0 = hud.offsetWidth; return (e) => taille(l0 + Math.max(e.clientX - d.clientX, (e.clientY - d.clientY) * 0.7)); });
hud.querySelector('.coin').addEventListener('keydown', (e) => { const s = { ArrowRight: 20, ArrowDown: 20, ArrowLeft: -20, ArrowUp: -20 }[e.key]; if (s) { e.preventDefault(); taille(hud.offsetWidth + s); } });

// Le vortex de l'accueil de l'application (src/components/UiMicroFx.tsx), dans l'aperçu des thèmes
const FRAG = `
precision mediump float;
uniform vec2 size;
uniform float time, boost;
uniform vec3 c1, c2, c3;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(hash(i), hash(i + vec2(1., 0.)), f.x),
    mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x),
    f.y
  );
}
float fbm(vec2 p){
  float v = 0., a = .5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    a *= .5;
  }
  return v;
}

void main(){
  vec2 uv = (gl_FragCoord.xy / size) * 2.0 - 1.0;
  float r = length(uv);
  if (r > 1.0) { gl_FragColor = vec4(0.0); return; }

  float ang = atan(uv.y, uv.x);
  float swirl = ang + (1.0 - r) * (2.6 + boost * 0.85) - time * 0.65;
  vec2 p = vec2(cos(swirl), sin(swirl)) * (r * 2.4);

  float n1 = fbm(p * 1.45 + vec2(time * 0.25, -time * 0.35));
  float n2 = fbm(p * 2.4 - vec2(time * 0.3, time * 0.2) + n1 * 1.6);

  float corona = exp(-pow((r - 0.84) * 7.5, 2.0)) * (0.72 + boost * 0.45 + 0.55 * sin(ang * 3.0 - time * 1.4 + n1 * 4.0));
  float innerRing = exp(-pow((r - 0.56) * 11.0, 2.0)) * (0.4 + 0.6 * n2);
  float nebula = smoothstep(0.18, 0.92, r) * smoothstep(0.28, 0.88, n2) * (0.58 + boost * 0.22);
  float sparks = pow(max(0.0, noise(vec2(ang * 6.0, r * 9.0 - time * 1.8))), 12.0) * smoothstep(0.2, 0.95, r) * (1.4 + boost * 0.9);

  vec3 col = mix(c2, c1, smoothstep(0.2, 0.82, n1));
  vec3 rgb = col * (nebula + innerRing * 0.55)
    + mix(c1, c3, 0.58) * corona * (0.95 + boost * 0.32)
    + c3 * sparks;

  float edgeFade = 1.0 - smoothstep(0.88, 1.0, r);
  rgb *= edgeFade;
  float alpha = clamp(max(rgb.r, max(rgb.g, rgb.b)) * 1.15, 0.0, 0.95);
  gl_FragColor = vec4(rgb, alpha);
}
`;
(() => {
  const toile = $('.vortex'), gl = toile.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const prog = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n), temps = u('time'), elan = u('boost'), taille = u('size'), teintes = [u('c1'), u('c2'), u('c3')];
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true, dernier = 0, t = 6, force = 0, cible = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(toile);
  const apercu = $('.apercu'); apercu.onmouseenter = () => { cible = 1; }; apercu.onmouseleave = () => { cible = 0; };
  const dessine = (n) => {
    requestAnimationFrame(dessine);
    if (n - dernier < 32 || !visible || document.hidden) return;
    const pas = Math.min(0.1, (n - dernier) / 1000); dernier = n;
    const cote = Math.max(96, Math.min(320, Math.round(toile.clientWidth * devicePixelRatio)));
    if (toile.width !== cote) { toile.width = toile.height = cote; gl.viewport(0, 0, cote, cote); gl.uniform2f(taille, cote, cote); }
    ['--accent', '--or', '--clair'].forEach((nom, i) => { const h = racine.style.getPropertyValue(nom); gl.uniform3f(teintes[i], ...[1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255)); });
    force += (cible - force) * 0.1;
    if (!calme.matches) t = (t + pas * (1 + force * 1.45)) % 3600;
    gl.uniform1f(temps, t); gl.uniform1f(elan, force);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  requestAnimationFrame(dessine);
})();

// Une fois la page affichée, le reste des images arrive d'avance : rien n'apparaît en retard.
addEventListener('load', () => {
  document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; });
  const noms = ['guide-2', 'guide-3', 'series', 'chasse', 'boss', 'hdv', 'menu', 'mini', 'mini-2', 'mini-3'].map((n) => `hud-${n}`);
  for (const n of [...noms, ...Object.keys(THEMES).map((t) => `theme-${t}`)]) new Image().src = `img/${n}.webp`;
});

// Version et poids de la dernière sortie
fetch('https://api.github.com/repos/haylowof-pixel/dodex/releases/latest').then((r) => r.ok ? r.json() : null).then((r) => {
  const exe = r && r.assets.find((a) => /\.exe$/.test(a.name));
  if (!exe) return;
  document.querySelectorAll('[data-telecharger]').forEach((a) => { a.href = exe.browser_download_url; });
  document.querySelectorAll('[data-version]').forEach((e) => { e.textContent = `Version ${r.tag_name.replace('v', '')}, ${Math.round(exe.size / 1048576)} Mo`; });
}).catch(() => {});
