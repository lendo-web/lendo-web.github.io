import { USLUGI, PROEKTY } from './uslugi.js';
import { openCalc, currentCalc } from './kalkulyator.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Выпадающее меню: мышью по наведению, с клавиатуры и пальцем по нажатию
$$('[data-menu]').forEach((item) => {
  const button = $('button', item);
  const toggle = (open) => {
    item.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', open);
  };
  let byMouse = false;
  item.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { byMouse = true; toggle(true); } });
  item.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { byMouse = false; toggle(false); } });
  button.addEventListener('click', () => { if (!byMouse) toggle(!item.classList.contains('is-open')); });
  item.addEventListener('focusout', (e) => { if (!byMouse && !item.contains(e.relatedTarget)) toggle(false); });
  item.addEventListener('keydown', (e) => { if (e.key === 'Escape') { toggle(false); button.focus(); } });
  item.addEventListener('click', (e) => { if (e.target.closest('a')) toggle(false); });
});

// Окна: меню на телефоне и форма заявки
$$('[data-open]').forEach((button) => button.addEventListener('click', () => document.getElementById(button.dataset.open).showModal()));
$$('dialog').forEach((dialog) => dialog.addEventListener('click', (e) => {
  if (e.target === dialog || e.target.closest('[data-close]') || (dialog.id === 'mobile' && e.target.closest('a'))) dialog.close();
}));

// Внутренние страницы появятся на следующем этапе, пока показываем подсказку
const toast = $('[data-toast]');
let toastTimer;
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-soon]')) return;
  e.preventDefault();
  // Поверх открытого окна подсказка видна, только если лежит внутри него
  ($('dialog[open]') || document.body).append(toast);
  toast.textContent = 'Эта страница будет на следующем этапе';
  requestAnimationFrame(() => toast.classList.add('is-on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2600);
});

// Слайдер
const slider = $('[data-slider]');
const slides = $$('[data-slide]', slider);
const pause = $('[data-pause]', slider);
const dots = $$('[data-dot]', slider);
dots.forEach((dot, i) => dot.addEventListener('click', () => show(i)));
let current = 0;
let timer;
let stopped = matchMedia('(prefers-reduced-motion: reduce)').matches;
const schedule = () => {
  clearTimeout(timer);
  if (!stopped) timer = setTimeout(() => show(current + 1), 7000);
};
const show = (index) => {
  current = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => { slide.classList.toggle('is-active', i === current); slide.inert = i !== current; });
  dots.forEach((dot, i) => dot.setAttribute('aria-current', i === current));
  schedule();
};
const setStopped = (value) => {
  stopped = value;
  pause.setAttribute('aria-pressed', stopped);
  pause.setAttribute('aria-label', stopped ? 'Запустить смену слайдов' : 'Остановить смену слайдов');
  schedule();
};
$('[data-prev]', slider).addEventListener('click', () => show(current - 1));
$('[data-next]', slider).addEventListener('click', () => show(current + 1));
pause.addEventListener('click', () => setStopped(!stopped));
let startX = 0;
slider.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
slider.addEventListener('touchend', (e) => {
  const shift = e.changedTouches[0].clientX - startX;
  if (Math.abs(shift) > 60) show(current + (shift < 0 ? 1 : -1));
}, { passive: true });
setStopped(stopped);

// Окно услуги: общее для карточек, меню и подвала
const usluga = $('#usluga');
const openUsluga = (id) => {
  const item = USLUGI[id];
  const img = $('img', usluga);
  img.src = `img/${item.img}.webp`;
  img.alt = item.title;
  img.classList.toggle('is-model', item.img.startsWith('m-'));
  $('h2', usluga).textContent = item.title;
  $('[data-text]', usluga).textContent = item.text;
  usluga.dataset.id = id;
  $('dialog[open]')?.close();
  usluga.showModal();
};

// Окно проекта: параметры объекта, фото и расчёт похожего
const proekt = $('#proekt');
const openProekt = (id) => {
  const item = PROEKTY[id];
  const img = $('img', proekt);
  img.src = `img/${item.img}.webp`;
  img.alt = item.title;
  img.classList.toggle('is-model', item.img.startsWith('m-'));
  $('h2', proekt).textContent = item.title;
  $('[data-purpose]', proekt).textContent = item.purpose;
  proekt.dataset.id = id;
  proekt.showModal();
  proekt.scrollTop = 0;
};
const goToCalc = ([type, values]) => {
  $$('dialog[open]').forEach((d) => d.close());
  openCalc(type, values);
  $('#raschet').scrollIntoView();
};
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-usluga], [data-proekt], [data-calc]');
  if (!link) return;
  if (link.dataset.usluga) { e.preventDefault(); openUsluga(link.dataset.usluga); }
  if (link.dataset.proekt) { e.preventDefault(); openProekt(link.dataset.proekt); }
  if (link.dataset.calc) openCalc(link.dataset.calc);
});
$('[data-count-usluga]').addEventListener('click', () => goToCalc(USLUGI[usluga.dataset.id].calc));
$('[data-count-proekt]').addEventListener('click', () => goToCalc(PROEKTY[proekt.dataset.id].calc));
$('[data-ask-usluga]').addEventListener('click', () => openOrder(`Интересует: ${USLUGI[usluga.dataset.id].title.toLowerCase()}`));

// Фото проекта на весь экран
const photo = $('#foto');
$('[data-zoom]').addEventListener('click', () => {
  const from = $('img', proekt);
  const img = $('img', photo);
  img.src = from.src;
  img.alt = from.alt;
  photo.showModal();
});

// Фильтр проектов и кнопка «Смотреть все проекты»
const works = $$('[data-kind]');
const allButton = $('[data-all]');
let kind = '';
let everything = false;
const filter = () => {
  works.forEach((card) => { card.hidden = kind ? card.dataset.kind !== kind : 'extra' in card.dataset && !everything; });
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === kind));
  allButton.hidden = everything && !kind;
};
$$('[data-filter]').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.filter; filter(); }));
allButton.addEventListener('click', () => { kind = ''; everything = true; filter(); });

// Плавное появление преимуществ при прокрутке
const why = $('[data-reveal]');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && why.getBoundingClientRect().top > innerHeight) {
  why.classList.add('is-waiting');
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    why.classList.remove('is-waiting');
  }, { threshold: 0.2 }).observe(why);
}

// Окно заявки. Из калькулятора приходит вместе с расчётом
const order = $('#zayavka-okno');
let attachedCalc = null;
const openOrder = (message = '', calc = null) => {
  $$('dialog[open]').forEach((d) => d.close());
  attachedCalc = calc;
  $('h2', order).textContent = calc ? 'Получить коммерческое предложение' : 'Обсудить ваш проект';
  const box = $('[data-calc-summary]', order);
  box.hidden = !calc;
  if (calc) box.textContent = `${calc.title}, ${calc.facts}. Предварительно ${calc.total.toLocaleString('ru-RU')} ₽. Все параметры уйдут вместе с заявкой.`;
  if (message) order.querySelector('textarea').value = message;
  $('.form__done', order).hidden = true;
  $('[data-fields]', order).hidden = false;
  order.showModal();
  order.scrollTop = 0;
};
$$('[data-order]').forEach((b) => b.addEventListener('click', () => openOrder(b.dataset.order)));
$$('[data-offer]').forEach((b) => b.addEventListener('click', () => openOrder('', currentCalc())));

// Файлы к заявке: проверяем формат и размер до отправки
const FORMATS = ['pdf', 'dwg', 'dxf', 'xlsx', 'docx', 'zip'];
const MAX_MB = 20;
$$('[data-files]').forEach((box) => {
  const input = $('input', box);
  const list = $('ul', box);
  const note = $('[data-files-note]', box);
  let files = [];
  const show = () => {
    list.replaceChildren(...files.map((file, i) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = `${file.name}, ${(file.size / 1048576).toLocaleString('ru-RU', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} МБ`;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Убрать';
      remove.setAttribute('aria-label', `Убрать ${file.name}`);
      remove.addEventListener('click', () => { files.splice(i, 1); show(); });
      li.append(name, remove);
      return li;
    }));
    box.files = files;
  };
  input.addEventListener('change', () => {
    const chosen = [...input.files];
    const good = chosen.filter((f) => FORMATS.includes(f.name.split('.').pop().toLowerCase()) && f.size <= MAX_MB * 1048576);
    note.textContent = good.length < chosen.length ? `Не подошёл файл. Нужны ${FORMATS.join(', ').toUpperCase()} до ${MAX_MB} МБ.` : '';
    files = [...files, ...good].slice(0, 5);
    input.value = '';
    show();
  });
  box.clear = () => { files = []; note.textContent = ''; show(); };
});

// Формы. Отправку подключим вместе с сервером, пока показываем, какой заявка придёт в Telegram
$$('[data-form]').forEach((form) => {
  const { phone, email, agree } = form.elements;
  const error = $('.form__error[id]', form);
  const fail = (input, text) => { input.setAttribute('aria-invalid', true); error.textContent = text; error.hidden = false; input.focus(); };
  form.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); error.hidden = true; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    error.hidden = true;
    const digits = phone.value.replace(/\D/g, '').length;
    if (digits < 10 || digits > 15) return fail(phone, 'Проверьте телефон: нужно не меньше 10 цифр');
    if (email?.value && !/^\S+@\S+\.\S+$/.test(email.value)) return fail(email, 'Проверьте почту: похоже, в адресе ошибка');
    if (!agree.checked) return fail(agree, 'Поставьте галочку согласия, без неё заявку принять нельзя');
    if (form.elements.website.value) return;
    const calc = form.id === 'form-modal' ? attachedCalc : null;
    const files = $('[data-files]', form).files || [];
    const rows = [['Имя', 'name'], ['Организация', 'org'], ['Телефон', 'phone'], ['Почта', 'email'], ['Где строим', 'place'], ['Комментарий', 'message']].map(([label, name]) => [label, form.elements[name]?.value.trim()]).filter(([, value]) => value);
    if (files.length) rows.push(['Файлы', files.map((f) => f.name).join(', ')]);
    const text = ['Новая заявка с сайта', '', ...rows.map((r) => r.join(': '))];
    if (calc) text.push('', `Расчёт: ${calc.title}`, ...calc.params.map((r) => r.join(': ')), '', ...calc.lines.map(([name, sum]) => `${name}: ${sum.toLocaleString('ru-RU')} ₽`), `Итого предварительно: ${calc.total.toLocaleString('ru-RU')} ₽`);
    $('[data-preview]', form).textContent = text.join('\n');
    $('[data-fields]', form).hidden = true;
    const done = $('.form__done', form);
    done.hidden = false;
    done.focus();
    if (form.id === 'form-modal') order.scrollTop = 0;
    form.reset();
    $('[data-files]', form).clear();
  });
  $('[data-again]', form).addEventListener('click', () => {
    $('.form__done', form).hidden = true;
    $('[data-fields]', form).hidden = false;
    phone.focus();
  });
});

// Видео грузится только после нажатия
const video = $('[data-video]');
$('button', video).addEventListener('click', () => {
  const player = $('video', video);
  video.classList.add('is-playing');
  player.controls = true;
  player.play();
});
$('video', video).addEventListener('ended', (e) => {
  e.target.controls = false;
  e.target.load();
  video.classList.remove('is-playing');
});
