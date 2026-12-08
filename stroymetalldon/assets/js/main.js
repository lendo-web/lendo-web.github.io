/*
  ОБЩИЕ СКРИПТЫ САЙТА StroyMetallDon (подключены на всех страницах)

  Что здесь:
    initHeader()      шапка получает тень при прокрутке
    initMobileMenu()  мобильное меню, выезжает сбоку
    initCallback()    окно «Заказать звонок»
    initSlider()      слайдер на главной
    initWorksFilter() фильтр на странице «Наши работы»
    initLeadForms()   отправка всех форм заявок
    initCookie()      плашка cookie, показывается один раз

  Каждая функция ищет свои элементы по атрибутам data-* и ничего не делает, если их нет на странице.
*/

// Адрес, куда формы отправляют заявки. Сервер пересылает их в Telegram клиента.
// Токен Telegram-бота хранится ТОЛЬКО на сервере, в этот файл его не вписывать.
const FORM_ENDPOINT = ''; // пример: '/api/lead.php'


// Шапка
function initHeader() {
  const header = document.getElementById('header');
  if (!header) return;
  const update = () => header.classList.toggle('header--scrolled', window.scrollY > 10);
  window.addEventListener('scroll', update, { passive: true });
  update();
}


// Мобильное меню
function initMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  const burger = document.querySelector('[data-open-mobile-menu]');
  if (!menu || !burger) return;

  const toggle = (open) => {
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
  };

  burger.addEventListener('click', () => toggle(true));
  menu.querySelectorAll('[data-close-mobile-menu], a').forEach((el) => el.addEventListener('click', () => toggle(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
}


// Окно «заказать звонок»
function initCallback() {
  const modal = document.getElementById('callback');
  if (!modal) return;

  const toggle = (open) => {
    modal.classList.toggle('is-open', open);
    modal.setAttribute('aria-hidden', String(!open));
    if (open) modal.querySelector('input[name="name"]')?.focus();
  };

  document.querySelectorAll('[data-open-callback]').forEach((el) => el.addEventListener('click', () => toggle(true)));
  modal.querySelectorAll('[data-close-callback]').forEach((el) => el.addEventListener('click', () => toggle(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
}


// Слайдер на главной
function initSlider() {
  const slider = document.querySelector('[data-slider]');
  if (!slider) return;

  const slides = [...slider.querySelectorAll('.hero-slider__slide')];
  const DELAY = 6500; // через сколько мс листать автоматически
  let current = 0;
  let timer;

  const show = (index) => {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === current));
    clearTimeout(timer);
    timer = setTimeout(() => show(current + 1), DELAY);
  };

  slider.querySelector('[data-slider-prev]')?.addEventListener('click', () => show(current - 1));
  slider.querySelector('[data-slider-next]')?.addEventListener('click', () => show(current + 1));
  show(0);
}


// Фильтр «наши работы»
// Кнопка с data-filter="navesy" оставляет только карточки с data-direction="navesy".
// Ссылка вида /raboty/?filter=navesy сразу открывает страницу с нужным фильтром.
function initWorksFilter() {
  const filter = document.querySelector('[data-works-filter]');
  const list = document.querySelector('[data-works-list]');
  if (!filter || !list) return;

  const apply = (value) => {
    filter.querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('is-active', b.dataset.filter === value));
    list.querySelectorAll('[data-direction]').forEach((card) => {
      card.hidden = value !== 'all' && card.dataset.direction !== value;
    });
  };

  filter.addEventListener('click', (e) => {
    const button = e.target.closest('[data-filter]');
    if (button) apply(button.dataset.filter);
  });

  const fromUrl = new URLSearchParams(location.search).get('filter');
  if (fromUrl && filter.querySelector(`[data-filter="${fromUrl}"]`)) apply(fromUrl);
}


// Формы заявок
function initLeadForms() {
  document.querySelectorAll('[data-lead-form]').forEach((form) => {
    const status = form.querySelector('.lead-form__status');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Защита от ботов: скрытое поле website люди не видят и не заполняют
      if (form.elements.namedItem('website').value) return;

      if (!form.checkValidity()) {
        status.textContent = 'Заполните имя, телефон и отметьте согласие.';
        return;
      }

      if (!FORM_ENDPOINT) {
        status.textContent = 'Форма заработает после подключения сервера. Пока звоните: ' +
          document.querySelector('.header__phone')?.textContent;
        return;
      }

      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        const response = await fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(form) });
        if (!response.ok) throw new Error(response.status);
        form.reset();
        status.textContent = 'Спасибо! Перезвоним в ближайшее время.';
      } catch {
        status.textContent = 'Не получилось отправить. Позвоните нам, пожалуйста.';
      } finally {
        button.disabled = false;
      }
    });
  });
}


// Плашка cookie
// Номер счётчика Яндекс Метрики. Пока пусто, Метрика не подключается.
// После подключения добавить https://mc.yandex.ru в Content-Security-Policy в templates/layout.html.
const METRIKA_ID = '';

// Метрика ставит cookie и по закону считается обработкой персональных данных,
// поэтому грузим её только после «Принять».
function loadMetrika() {
  if (!METRIKA_ID) return;
  const script = document.createElement('script');
  script.src = 'https://mc.yandex.ru/metrika/tag.js';
  script.async = true;
  script.onload = () => window.ym?.(Number(METRIKA_ID), 'init', { clickmap: true, trackLinks: true, webvisor: false });
  document.head.append(script);
}

function initCookie() {
  const banner = document.getElementById('cookie');
  if (!banner) return;

  let choice = null;
  try { choice = localStorage.getItem('cookie-choice'); } catch { /* приватный режим браузера */ }
  if (choice === 'all') loadMetrika();
  if (choice) return;

  banner.hidden = false;
  banner.querySelectorAll('[data-cookie]').forEach((button) => button.addEventListener('click', () => {
    banner.hidden = true;
    try { localStorage.setItem('cookie-choice', button.dataset.cookie); } catch { /* приватный режим браузера */ }
    if (button.dataset.cookie === 'all') loadMetrika();
  }));
}


initHeader();
initMobileMenu();
initCallback();
initSlider();
initWorksFilter();
initLeadForms();
initCookie();
