// Страница вкуса: ?f=kiwi
const f = flavorById(new URLSearchParams(location.search).get('f'));
const root = document.documentElement;
const $ = (id) => document.getElementById(id);

root.style.setProperty('--c', f.c);
root.style.setProperty('--ink', f.ink);
document.title = `SMUSSI — ${f.name}`;
$('name').textContent = f.name;
$('tag').textContent = f.tag;
$('about').textContent = f.about;
$('can').src = `img/can-${f.id}.webp`; $('can').alt = `SMUSSI ${f.name}`;
$('fruit').src = `img/fruit-${f.id}.webp`;
$('flower').src = `img/${f.flower}.webp`;
$('lid').src = `img/lid-${f.id}.webp`;

// состав: название и доля полоской
$('parts').innerHTML = f.parts.map(([n, p]) =>
  `<li><span class="part-name">${n}</span><span class="part-val">${p}%</span><i class="part-bar"><b style="--v:${p / 55}"></b></i></li>`).join('');

// другие вкусы
$('more').innerHTML = FLAVORS.filter((x) => x.id !== f.id).map((x) =>
  `<a class="more-item" href="product.html?f=${x.id}" style="--mc:${x.c}">
     <span class="more-disc"></span><img src="img/can-${x.id}.webp" alt=""><span class="more-name">${x.name}</span></a>`).join('');
document.querySelectorAll('.more-item').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  const r = a.querySelector('.more-disc').getBoundingClientRect();
  wipeTo(a.getAttribute('href'), a.style.getPropertyValue('--mc'), r.left + r.width / 2, r.top + r.height / 2);
}));

// вход: если пришли переходом — круг цвета сжимается в диск за банкой
const EASE = 'cubic-bezier(.2,.8,.2,1)', BACK = 'cubic-bezier(.3,1.35,.5,1)';
let came = false;
try { const w = JSON.parse(sessionStorage.getItem('wipe') || 'null'); came = w && Date.now() - w.t < 4000; sessionStorage.removeItem('wipe'); } catch (e) {}
if (came) {
  const d = document.querySelector('.disc').getBoundingClientRect();
  const x = d.left + d.width / 2, y = d.top + d.height / 2;
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const w = document.createElement('div');
  w.className = 'wipe'; w.style.background = f.c; document.body.appendChild(w);
  w.animate([{ clipPath: `circle(${R}px at ${x}px ${y}px)` }, { clipPath: `circle(${d.width / 2}px at ${x}px ${y}px)`, opacity: 1 }, { clipPath: `circle(${d.width / 2}px at ${x}px ${y}px)`, opacity: 0 }],
    { duration: 900, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }).onfinish = () => w.remove();
}
// появление первого экрана: после загрузки, если она была
function intro() {
  const d0 = came ? 450 : 0;
  $('can').animate([{ transform: 'translateY(40%) rotate(8deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: d0 + 100, easing: BACK, fill: 'backwards' });
  [[$('fruit'), 1], [$('flower'), -1]].forEach(([el, s], k) => el.animate([{ transform: `scale(.3) rotate(${-120 * s}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: d0 + 300 + k * 120, easing: BACK, fill: 'backwards' }));
  document.querySelectorAll('.p-info > *').forEach((el, k) => el.animate([{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: d0 + 200 + k * 70, easing: EASE, fill: 'backwards' }));
}
if (window.LOADER) window.LOADER.then(intro); else intro();

// появление блоков при прокрутке
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.2 });
document.querySelectorAll('.p-inside, .why, .more-item').forEach((el) => { el.classList.add('rv'); io.observe(el); });

// параллакс от мыши
window.addEventListener('mousemove', (e) => {
  const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  $('fruit').style.translate = `${x * 28}px ${y * 28}px`;
  $('flower').style.translate = `${x * -20}px ${y * -20}px`;
});
