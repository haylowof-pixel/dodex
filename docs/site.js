// Les six thèmes de l'application (src/data/themes.ts).
const THEMES = {
  'noir-dofus': ['Noir Dofus', '#2FD494', '#E2B95F', '#FFE9B0', '#000000'],
  'pandala-jade': ['Éclipse Dorée', '#ECC46A', '#D48244', '#FFF4D4', '#070503'],
  'obsidian-rose': ['Carbone Platine', '#F0EDE7', '#A6A29A', '#FFFFFF', '#050507'],
  'frigost-glacier': ['Glacier Frigost', '#38CAFF', '#818CF8', '#E0F6FF', '#050E19'],
  'amber-vulbis': ['Flamme Vulbis', '#FF6B35', '#FFC145', '#FFE4B5', '#100603'],
  'eclipse-or-violet': ['Éclipse Or Violet', '#ECC46A', '#A855F7', '#F3E8FF', '#070410'],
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
  suivante.onload = () => { if (image.dataset.id !== id) return; image.style.opacity = 0.25; setTimeout(() => { image.src = suivante.src; image.alt = `L'accueil de DODEX avec le thème ${nom}`; image.style.opacity = 1; }, 160); };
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
let onglet = 'guide', x = 0, y = 0, large = hud.offsetWidth;
const montre = () => {
  const mini = large < 270;
  vue.src = mini ? 'img/hud-mini.webp' : `img/hud-${onglet}.webp`;
  vue.width = mini ? 528 : 600; vue.height = mini ? 456 : 880;
  onglets.hidden = mini;
  onglets.style.display = mini ? 'none' : '';
};
onglets.querySelectorAll('button').forEach((b) => { b.onclick = () => { onglet = b.dataset.vue; montre(); }; new Image().src = `img/hud-${b.dataset.vue}.webp`; });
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

// Version et poids de la dernière sortie
fetch('https://api.github.com/repos/haylowof-pixel/dodex/releases/latest').then((r) => r.ok ? r.json() : null).then((r) => {
  const exe = r && r.assets.find((a) => /\.exe$/.test(a.name));
  if (!exe) return;
  document.querySelectorAll('[data-telecharger]').forEach((a) => { a.href = exe.browser_download_url; });
  document.querySelectorAll('[data-version]').forEach((e) => { e.textContent = `Version ${r.tag_name.replace('v', '')}, ${Math.round(exe.size / 1048576)} Mo`; });
}).catch(() => {});
