// Хиро SMUSSI: карусель банок, цвет вкуса, крышки для выбора, автопрокрутка.
const FLAVORS = window.FLAVORS;
const AUTO = 6000;      // мс на один вкус
const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const cans = $('cans'), picker = $('picker'), fruit = $('fruit'), flower = $('flower');
const nameEl = $('name'), textEl = $('text'), bar = $('bar');

// предзагрузка
FLAVORS.forEach((f) => ['can-', 'fruit-'].forEach((p) => { new Image().src = `img/${p}${f.id}.webp`; }));

// крышки
FLAVORS.forEach((f, i) => {
  const b = document.createElement('button');
  b.className = 'lid'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', f.name);
  b.innerHTML = `<img src="img/lid-${f.id}.webp" alt=""><span class="lid-tip">${f.name}</span>`;
  b.addEventListener('click', () => go(i));
  picker.appendChild(b);
});

let cur = -1, busy = false, timer = null, barAnim = null;
const EASE_OUT = 'cubic-bezier(.2,.8,.2,1)';
const EASE_IN = 'cubic-bezier(.6,0,.8,.4)';
const BACK = 'cubic-bezier(.3,1.35,.5,1)';

function go(i, dir) {
  i = (i + FLAVORS.length) % FLAVORS.length;
  if (i === cur || busy) return;
  dir = dir || (i > cur ? 1 : -1);
  const f = FLAVORS[i], first = cur < 0;
  busy = !first;
  cur = i;

  root.style.setProperty('--c', f.c);
  root.style.setProperty('--ink', f.ink);
  [...picker.children].forEach((b, k) => { b.classList.toggle('is-active', k === i); b.setAttribute('aria-selected', k === i); });

  // банка: старая уходит вниз с поворотом, новая падает сверху
  const old = cans.querySelector('.can');
  const img = document.createElement('img');
  img.className = 'can'; img.alt = `SMUSSI ${f.name}`; img.src = `img/can-${f.id}.webp`;
  cans.appendChild(img);
  if (old) {
    old.animate([
      { transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
      { transform: `translate(${-50 - 30 * dir}%,-10%) rotate(${-14 * dir}deg)`, opacity: 0 },
    ], { duration: 550, easing: EASE_IN, fill: 'forwards' }).onfinish = () => old.remove();
  }
  img.animate([
    { transform: `translate(${-50 + 40 * dir}%,-95%) rotate(${12 * dir}deg)`, opacity: 0 },
    { transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
  ], { duration: first ? 900 : 850, delay: first ? 100 : 300, easing: BACK, fill: 'backwards' })
    .onfinish = () => { busy = false; };

  // фрукт и цветок: улетают, меняются, прилетают с вращением
  swap(fruit, `img/fruit-${f.id}.webp`, dir, 1, first);
  swap(flower, `img/${f.flower}.webp`, dir, -1, first);

  // название и текст
  const span = nameEl;
  span.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }], { duration: first ? 0 : 300, easing: EASE_IN, fill: 'forwards' })
    .onfinish = () => {
      span.textContent = f.name;
      span.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], { duration: 500, easing: EASE_OUT, fill: 'forwards' });
    };
  textEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: first ? 0 : 250, fill: 'forwards' })
    .onfinish = () => {
      textEl.textContent = f.text;
      textEl.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 100, easing: EASE_OUT, fill: 'forwards' });
    };

  restartAuto();
}

function swap(el, src, dir, side, first) {
  const out = first ? null : el.animate([
    { transform: 'scale(1) rotate(0)', opacity: 1 },
    { transform: `translate(${40 * dir * side}px,-30px) scale(.4) rotate(${90 * dir}deg)`, opacity: 0 },
  ], { duration: 400, easing: EASE_IN, fill: 'forwards' });
  const show = () => {
    el.src = src;
    el.animate([
      { transform: `scale(.3) rotate(${-120 * dir}deg)`, opacity: 0 },
      { transform: 'scale(1) rotate(0)', opacity: 1 },
    ], { duration: 900, easing: BACK, fill: 'forwards' });
  };
  if (out) out.onfinish = show; else show();
}

// автопрокрутка с полосой; на наведении пауза
function restartAuto() {
  clearTimeout(timer);
  if (barAnim) barAnim.cancel();
  barAnim = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: AUTO, easing: 'linear', fill: 'forwards' });
  barAnim.onfinish = () => go(cur + 1, 1);
}
const scene = $('scene');
[scene, picker].forEach((el) => {
  el.addEventListener('mouseenter', () => barAnim && barAnim.pause());
  el.addEventListener('mouseleave', () => barAnim && barAnim.play());
});

$('prev').addEventListener('click', () => go(cur - 1, -1));
$('next').addEventListener('click', () => go(cur + 1, 1));
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') go(cur + 1, 1);
  if (e.key === 'ArrowLeft') go(cur - 1, -1);
});

// свайп на телефоне
let sx = null;
scene.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
scene.addEventListener('touchend', (e) => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx; sx = null;
  if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
});

// лёгкий параллакс от мыши
const layers = [[fruit, 28], [flower, -20], [cans, 10]];
window.addEventListener('mousemove', (e) => {
  const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  layers.forEach(([el, k]) => { el.style.translate = `${x * k}px ${y * k}px`; });
});

// переход на страницу вкуса: по кнопке и по банке
function openFlavor(e) {
  e.preventDefault();
  const f = FLAVORS[cur], d = document.querySelector(".disc").getBoundingClientRect();
  wipeTo("product.html?f=" + f.id, f.c, d.left + d.width / 2, d.top + d.height / 2);
}
document.querySelector(".copy .btn--main").addEventListener("click", openFlavor);
cans.addEventListener("click", openFlavor);

// старт после загрузки (лоадер с фруктами), без лоадера — сразу
if (window.LOADER) window.LOADER.then(() => go(0, 1)); else go(0, 1);
