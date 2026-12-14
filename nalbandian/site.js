(() => {
  const top = document.querySelector('.top');
  const sentinel = document.createElement('div');
  document.body.prepend(sentinel);
  new IntersectionObserver(([e]) => top.classList.toggle('is-stuck', !e.isIntersecting)).observe(sentinel);

  const word = (k) => (k % 10 === 1 && k % 100 !== 11) ? 'пара' : (k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 12 || k % 100 > 14)) ? 'пары' : 'пар';
  const pairs = [...document.querySelectorAll('.pair')];
  const chips = [...document.querySelectorAll('.chip')];
  const count = document.querySelector('[data-count]');
  const countWord = document.querySelector('[data-word]');
  chips.forEach((chip) => chip.addEventListener('click', () => {
    const f = chip.dataset.f;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    let shown = 0;
    pairs.forEach((p) => {
      const on = f === 'all' || p.dataset.colors.split(' ').includes(f);
      p.hidden = !on;
      if (on) shown++;
    });
    count.textContent = shown;
    countWord.textContent = word(shown);
  }));

  document.querySelectorAll('.pair__shots').forEach((box) => {
    const dots = [...box.nextElementSibling.children];
    if (dots.length < 2) return;
    let raf = 0;
    box.addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const i = Math.round(box.scrollLeft / box.clientWidth);
        dots.forEach((d, k) => d.classList.toggle('on', k === i));
      });
    }, { passive: true });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      box.classList.add('is-clickable');
      box.addEventListener('click', () => {
        const i = Math.round(box.scrollLeft / box.clientWidth);
        const next = i + 1 >= dots.length ? 0 : i + 1;
        box.scrollTo({ left: next * box.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
    }
    box.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      box.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * box.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  });
})();
