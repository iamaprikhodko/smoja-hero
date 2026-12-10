// SMOJA — хиро: карусель из 6 банок по диагонали (по образцу AGRUMEA)
(function () {
  // кольцо вкусов из макетов Figma: слева предыдущий, справа следующий
  const RING = ['pineapple', 'coconut', 'pitaya', 'kiwi', 'orange', 'figs'];
  // порядок иконок в переключателе — как в макете (совпадает с кольцом)
  const PICKER = RING;
  const NAMES = {
    pineapple: 'Ананас', orange: 'Апельсин', kiwi: 'Киви',
    figs: 'Инжир', coconut: 'Кокос', pitaya: 'Питайя',
  };
  const FRAMES = 30;
  const frame = (id, i) => `img/seq/${id}/${String(i).padStart(2, '0')}.webp`;

  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), bgA = $('bgA'), bgB = $('bgB');
  const scene = $('scene'), picker = $('picker'), tip = $('tip');
  const fruit = $('fruit'), fruitA = $('fruitA'), fruitB = $('fruitB');

  // --- слоты карусели: центры и углы из макета «Хиро блок ананас» (313:806) ---
  // cx/cy — центр банки, w — ширина, rot — угол CSS (по часовой +)
  // крайние (-3, +2, +3) — за границей окна
  const SLOTS = {
    '-3': { cx: -966, cy: -96, w: 220, rot: -58, z: 1 },
    '-2': { cx: -324, cy: 116, w: 240, rot: -55, z: 1 },
    '-1': { cx: 318, cy: 328, w: 277, rot: -50, z: 2 },
    '0': { cx: 960, cy: 540, w: 511, rot: 0, z: 4 },
    '1': { cx: 1614, cy: 692, w: 371, rot: 43, z: 3 },
    '2': { cx: 2267, cy: 844, w: 300, rot: 50, z: 2 },
    '3': { cx: 2900, cy: 1000, w: 260, rot: 55, z: 1 },
  };

  let current = 'pineapple';
  let pos = RING.indexOf(current); // дробная позиция карусели при переезде
  let animating = false;
  let bgFlip = false;

  // --- масштаб сцены 1920×1080 под окно ---
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  addEventListener('resize', fit);
  fit();

  // --- банки ---
  const cans = RING.map((id) => {
    const im = new Image();
    im.className = 'can';
    im.src = frame(id, 0);
    im.alt = NAMES[id];
    im.dataset.flavor = id;
    scene.appendChild(im);
    return im;
  });
  const canBy = (id) => cans.find((c) => c.dataset.flavor === id);

  // дробное расстояние банки от позиции карусели, в диапазоне (-3..3]
  function distOf(id) {
    let d = (RING.indexOf(id) - pos) % 6;
    if (d < 0) d += 6;
    if (d > 3) d -= 6;
    return d;
  }

  // точка на диагонали по дробному расстоянию (линейно между слотами)
  function slotAt(d) {
    if (d <= -3) return SLOTS['-3'];
    if (d >= 3) return SLOTS['3'];
    const i = Math.floor(d), f = d - i;
    const a = SLOTS[String(i)], b = SLOTS[String(i + 1)];
    return {
      cx: a.cx + (b.cx - a.cx) * f,
      cy: a.cy + (b.cy - a.cy) * f,
      w: a.w + (b.w - a.w) * f,
      rot: a.rot + (b.rot - a.rot) * f,
      z: f < 0.5 ? a.z : b.z,
    };
  }

  // --- парение: у каждой банки своя фаза, амплитуда и дыхание наклона ---
  const sway = {};
  RING.forEach((id, i) => {
    sway[id] = { phase: i * 1.7, speed: 0.65 + i * 0.07, amp: 8 + (i % 3) * 3, rot: 1.2 + (i % 2) * 0.8 };
  });

  // оборот шарика-на-фрукте: 360° в плоскости; с 70% поворота старая
  // картинка плавно перетекает в новую
  let fruitSpin = null; // { start, dur, next }
  const spinEase = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

  // --- предзагрузка кадров для оборота центральной банки ---
  const seqCache = {};
  function preload(id) {
    if (!seqCache[id]) {
      seqCache[id] = Array.from({ length: FRAMES }, (_, i) => {
        const im = new Image();
        im.src = frame(id, i);
        return im;
      });
    }
    return seqCache[id];
  }

  // --- оборот центральной банки по наведению ---
  // крутится, пока мышь над банкой; убрали мышь — замерла на текущем кадре;
  // снова навели — продолжает с того же места; клик свободен для перехода
  let canSpin = null; // { frame, prev, phase: 'turn1'|'hold'|'turn2' }
  function startSpin() {
    if (!canSpin) canSpin = { frame: 0, prev: 0, phase: 'turn1' };
  }

  // --- наведение: плавный масштаб ---
  const hovered = {};
  const hoverK = {};
  RING.forEach((id) => { hovered[id] = false; hoverK[id] = 1; });

  let lastMs = 0;
  function tick(ms) {
    const t = ms / 1000;
    const dt = lastMs ? ms - lastMs : 16; // реальное время, без капа — не проседает
    lastMs = ms;

    // оборот центральной банки (по часовой, одним направлением)
    // продвигается только пока мышь над банкой; иначе — стоит на кадре;
    // цикл: пол-оборота 0,9с → пауза 0,8с (этикетка) → пол-оборота до лица → повтор
    if (canSpin && hovered[current]) {
      const c = canBy(current);
      const rate = dt * 15 / 900; // пол-оборота за 900 мс
      if (canSpin.phase === 'turn1') {
        canSpin.frame -= rate; // 0 → −15 (спина)
        if (canSpin.frame <= -15) {
          canSpin.frame = -15;
          canSpin.phase = 'hold';
          canSpin.holdUntil = ms + 800;
        }
      } else if (canSpin.phase === 'hold') {
        if (ms >= canSpin.holdUntil) canSpin.phase = 'turn2';
      } else if (canSpin.phase === 'turn2') {
        canSpin.frame -= rate; // −15 → −30 (лицо)
        if (canSpin.frame <= -30) {
          canSpin.frame = 0;
          canSpin.phase = 'turn1'; // полный оборот — сразу следующий круг
        }
      }
      const f = ((Math.round(canSpin.frame) % FRAMES) + FRAMES) % FRAMES;
      if (f !== canSpin.prev) {
        canSpin.prev = f;
        c.src = frame(current, f);
      }
    }

    for (const id of RING) {
      const c = canBy(id);
      const s = slotAt(distOf(id));
      const w = sway[id];
      const isSpinning = (id === current && canSpin && hovered[current]);
      const k = (animating || isSpinning) ? 0 : 1; // в переезде и при вращении центральной — без качания
      const y = Math.sin(t * w.speed + w.phase) * w.amp * k;
      const r = s.rot + Math.sin(t * w.speed * 0.8 + w.phase * 1.7) * w.rot * k;
      const target = hovered[id] ? 1.05 : 1; // ховер: банка чуть растёт
      hoverK[id] += (target - hoverK[id]) * 0.15;
      c.style.left = `${s.cx}px`;
      c.style.top = `${s.cy + y}px`;
      c.style.width = `${s.w}px`;
      c.style.zIndex = s.z;
      c.style.transform = `translate(-50%, -50%) rotate(${r}deg) scale(${hoverK[id]})`;
    }
    let spin = 0;
    if (fruitSpin) {
      const p = Math.min(1, (ms - fruitSpin.start) / fruitSpin.dur);
      spin = spinEase(p) * 360;
      fruitB.style.opacity = Math.max(0, (p - 0.7) / 0.3); // плавная подмена
      if (p >= 1) {
        fruitA.src = `img/fruit/${fruitSpin.next}.webp`;
        fruitB.style.opacity = 0;
        fruitSpin = null;
        spin = 0;
      }
    }
    fruit.style.transform =
      `translateY(${Math.sin(t * 0.6 + 1.2) * 10}px) rotate(${-8 + Math.sin(t * 0.5) * 1.6 + spin}deg)`;
    requestAnimationFrame(tick);
  }

  // --- фон ---
  function setBg(id) {
    const showEl = bgFlip ? bgA : bgB;
    const hideEl = bgFlip ? bgB : bgA;
    showEl.style.backgroundImage = `url(img/bg/${id}.webp)`;
    showEl.style.opacity = 1;
    hideEl.style.opacity = 0;
    bgFlip = !bgFlip;
  }

  // --- пикер: иконки из компонента «Управление» (SVG) ---
  const iconSrc = (id, active) => `img/icon/${id}${active ? '-active' : ''}.svg`;
  PICKER.forEach((id) => {
    const b = document.createElement('button');
    b.dataset.flavor = id;
    b.setAttribute('aria-label', NAMES[id]);
    b.innerHTML = `<img src="${iconSrc(id, false)}" alt="">`;
    b.addEventListener('click', () => select(id));
    picker.appendChild(b);
  });
  function markPicker(id) {
    picker.querySelectorAll('button').forEach((b) => {
      const on = b.dataset.flavor === id;
      b.classList.toggle('active', on);
      b.querySelector('img').src = iconSrc(b.dataset.flavor, on);
    });
  }

  // активная иконка — всегда первой. При переключении: старая гаснет на месте,
  // остальные сдвигаются вперёд, старая появляется в конце ряда по приезде банки
  function pickerSwitch(id, D) {
    const btns = [...picker.children];
    const scale = stage.getBoundingClientRect().width / 1920;
    const before = new Map(btns.map((b) => [b, b.getBoundingClientRect()]));
    const oldActive = btns.find((b) => b.classList.contains('active'));
    // старая активная сразу становится маленькой — большая всегда только первая
    if (oldActive) {
      oldActive.classList.remove('active');
      oldActive.querySelector('img').src = iconSrc(oldActive.dataset.flavor, false);
    }
    const i0 = RING.indexOf(id);
    [...RING.slice(i0), ...RING.slice(0, i0)].forEach((fid) =>
      picker.appendChild(btns.find((b) => b.dataset.flavor === fid)));
    [...picker.children].forEach((b) => {
      const dx = (before.get(b).left - b.getBoundingClientRect().left) / scale;
      if (b === oldActive) {
        // исчезает на своём месте, пролёт через ряд не показываем
        b.animate(
          [
            { transform: `translateX(${dx}px) scale(1)`, opacity: 1 },
            { transform: `translateX(${dx}px) scale(.85)`, opacity: 0 },
          ],
          { duration: 350, easing: 'ease-out', fill: 'forwards' }
        );
        // проявляется маленькой в хвосте, пока первая уже растёт
        setTimeout(() => {
          b.getAnimations().forEach((a) => a.cancel());
          b.animate(
            [{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'scale(1)' }],
            { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' }
          );
        }, 500);
      } else if (Math.abs(dx) > 1) {
        b.animate(
          [{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }],
          { duration: 950, easing: 'cubic-bezier(.16,1,.3,1)' }
        );
      }
    });
  }

  // --- переезд карусели: цепочка едет по диагонали, крайние уходят за окно ---
  // на 70% подлёта: фон начинает переливаться и шарик-на-фрукте делает оборот,
  // по приезде банки: меняется активная иконка
  function select(id) {
    if (id === current || animating) return;
    current = id;
    canSpin = null;
    cans.forEach((c) => { c.src = frame(c.dataset.flavor, 0); });

    const target = RING.indexOf(id);
    let delta = (target - pos) % 6;
    if (delta < 0) delta += 6;
    if (delta > 3) delta -= 6; // кратчайшая сторона кольца
    const from = pos, to = pos + delta;
    const D = 1400;
    const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

    const start = performance.now();
    let bgStarted = false;
    animating = true;
    fruitB.src = `img/fruit/${id}.webp`; // новый вкус подкладываем под оборот
    fruitSpin = { start, dur: D, next: id }; // шарик крутится весь полёт банки
    pickerSwitch(id, D); // старая иконка гаснет, ряд сдвигается, новая — первой
    setTimeout(() => markPicker(id), 300); // растёт весь полёт, к приезду банки уже выросла
    (function move(now) {
      const p = Math.min(1, (now - start) / D);
      pos = from + (to - from) * ease(p);
      if (!bgStarted && p >= 0.7) {
        bgStarted = true;
        setBg(id);
      }
      if (p < 1) requestAnimationFrame(move);
      else {
        pos = ((to % 6) + 6) % 6;
        animating = false;
        if (!bgStarted) setBg(id);
      }
    })(start);
  }

  // --- старт: банки сразу на своих местах, без залёта ---
  setBg(current);
  markPicker(current);
  fruitA.src = `img/fruit/${current}.webp`;
  requestAnimationFrame(tick);

  // --- hover: плашка у курсора + масштаб; у центральной — оборот с паузой ---
  cans.forEach((el) => {
    el.addEventListener('mouseenter', () => {
      hovered[el.dataset.flavor] = true;
      tip.classList.add('on');
      if (el.dataset.flavor === current) {
        preload(current);
        startSpin();
      }
    });
    el.addEventListener('mouseleave', () => {
      hovered[el.dataset.flavor] = false;
      tip.classList.remove('on');
    });
    el.addEventListener('mousemove', (e) => {
      const r = stage.getBoundingClientRect();
      const scale = r.width / 1920;
      tip.style.left = `${(e.clientX - r.left) / scale}px`;
      tip.style.top = `${(e.clientY - r.top) / scale - 60}px`;
    });
    el.addEventListener('click', () => {
      if (el.dataset.flavor !== current) select(el.dataset.flavor);
      // центральная: переход на страницу вкуса — подключим, когда сверстаем
    });
  });
})();
