/* Общие скрипты вариантов главной: слайдер, меню на телефоне, появление блоков при прокрутке */

// Слайдер: меняет активный слайд по стрелкам и сам каждые 6,5 секунды
const slider = document.querySelector('[data-slider]');
if (slider) {
  const slides = [...slider.querySelectorAll('[data-slide]')];
  const counter = slider.querySelector('[data-counter]');
  let current = 0;
  let timer;
  const show = (index) => {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === current));
    if (counter) counter.textContent = `${current + 1} / ${slides.length}`;
    clearTimeout(timer);
    timer = setTimeout(() => show(current + 1), 6500);
  };
  slider.querySelector('[data-prev]')?.addEventListener('click', () => show(current - 1));
  slider.querySelector('[data-next]')?.addEventListener('click', () => show(current + 1));
  show(0);
}

// Меню на телефоне
const burger = document.querySelector('[data-burger]');
const drawer = document.querySelector('[data-drawer]');
if (burger && drawer) {
  const toggle = (open) => {
    drawer.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => toggle(!drawer.classList.contains('is-open')));
  drawer.addEventListener('click', (e) => { if (e.target.closest('a, [data-close]')) toggle(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
}

// Шапка получает фон после начала прокрутки
const header = document.querySelector('[data-header]');
if (header) {
  const update = () => header.classList.toggle('is-scrolled', scrollY > 20);
  addEventListener('scroll', update, { passive: true });
  update();
}

// Блоки с классом reveal плавно появляются, когда доходят до экрана
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
}
