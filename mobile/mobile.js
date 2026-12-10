(function () {
  const RING = ['pineapple', 'coconut', 'pitaya', 'kiwi', 'orange', 'figs'];
  const NAMES = {
    pineapple: 'Ананас', coconut: 'Кокос', pitaya: 'Питайя',
    kiwi: 'Киви', orange: 'Апельсин', figs: 'Инжир',
  };

  const phone = document.getElementById('phone');
  const bg = document.getElementById('bg');
  const picker = document.getElementById('picker');
  let current = 0;

  function fit() {
    const s = Math.min(1, innerWidth / 402, innerHeight / 874);
    phone.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  addEventListener('resize', fit);
  fit();

  function select(i) {
    current = i;
    bg.style.backgroundImage = `url(img/frames/${RING[i]}.webp)`;
    picker.querySelectorAll('button').forEach((b, idx) => {
      b.classList.toggle('active', idx === i);
      b.setAttribute('aria-current', idx === i ? 'true' : 'false');
    });
  }

  RING.forEach((id, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', NAMES[id]);
    b.addEventListener('click', () => select(i));
    picker.appendChild(b);
  });

  select(0);
})();
