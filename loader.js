// Лоадер: пока грузятся картинки, экран заполняется фруктами и цветами.
// Когда всё загружено — фрукты разлетаются, и стартует хиро.
(function () {
  const box = document.getElementById('loader');
  if (!box) return;
  if (window.NO_LOADER) { box.remove(); return; } // пришли переходом кругом цвета — загрузка не нужна
  const F = window.FLAVORS;
  // только фрукт этого вкуса: на главной — первый (ананас), на странице вкуса — её фрукт
  const FIRST = window.LOADER_FLAVOR ? flavorById(window.LOADER_FLAVOR) : F[0];
  const PICS = [`img/fruit-${FIRST.id}.webp`];
  const NEED = [...F.map((f) => `img/can-${f.id}.webp`), ...F.map((f) => `img/lid-${f.id}.webp`), ...F.map((f) => `img/fruit-${f.id}.webp`), ...F.map((f) => `img/${f.flower}.webp`)];
  const MIN = 2200; // не короче, чтобы успеть увидеть
  const BACK = 'cubic-bezier(.3,1.4,.5,1)';

  // раскладка: сетка с разбросом, чтобы фрукты покрыли весь экран
  const W = innerWidth, H = innerHeight;
  const base = Math.max(W, H) / 5.4;
  const cols = Math.ceil(W / (base * .66)) + 1, rows = Math.ceil(H / (base * .66)) + 1;
  const spots = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    spots.push({
      x: (c + (r % 2) * .5 - .25 + Math.random() * .4) * (W / (cols - 1)),
      y: (r - .2 + Math.random() * .4) * (H / (rows - 1)),
      s: base * (0.8 + Math.random() * 0.55),
      a: Math.random() * 360,
    });
  }
  spots.sort(() => Math.random() - .5);
  const items = spots.map((p, i) => {
    const im = document.createElement('img');
    im.className = 'loader-pic'; im.alt = '';
    im.src = PICS[i % PICS.length];
    im.style.width = p.s + 'px';
    im.style.left = (p.x - p.s / 2) + 'px'; im.style.top = (p.y - p.s / 2) + 'px';
    im.style.rotate = p.a + 'deg';
    box.insertBefore(im, box.firstChild);
    return { im, p, shown: false };
  });

  // реальная загрузка + минимальное время
  let done = 0;
  const t0 = performance.now();
  const loads = NEED.map((src) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = () => { done++; ok(); }; i.src = src; }));
  const all = Promise.all([...loads, document.fonts.ready]);

  let shown = 0;
  function tick() {
    const k = Math.min(done / NEED.length, (performance.now() - t0) / MIN);
    const want = Math.ceil(k * items.length);
    while (shown < want) {
      const it = items[shown++];
      it.im.style.visibility = 'visible';
      it.im.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 550, easing: BACK, fill: 'forwards' });
    }
    if (shown < items.length) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.LOADER = all.then(() => new Promise((ok) => {
    const wait = Math.max(0, MIN + 700 - (performance.now() - t0));
    setTimeout(() => {
      // разлёт от центра к краям
      const cx = W / 2, cy = H / 2;
      items.forEach(({ im, p }) => {
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
        im.animate([
          { transform: 'scale(1) translate(0,0)', opacity: 1 },
          { transform: `scale(.6) translate(${dx / d * 260}px,${dy / d * 260}px) rotate(${dx > 0 ? 90 : -90}deg)`, opacity: 0 },
        ], { duration: 700, delay: d / Math.hypot(cx, cy) * 250, easing: 'cubic-bezier(.6,0,.8,.4)', fill: 'forwards' });
      });
      box.querySelector('.loader-logo').animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(.8)', opacity: 0 }], { duration: 400, fill: 'forwards' });
      box.animate([{ backgroundColor: getComputedStyle(box).backgroundColor }, { backgroundColor: 'transparent' }], { duration: 600, delay: 350, fill: 'forwards' })
        .onfinish = () => box.remove();
      setTimeout(ok, 450); // хиро начинает, пока фрукты ещё разлетаются
    }, wait);
  }));
})();
