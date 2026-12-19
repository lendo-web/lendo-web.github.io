{
  const root = document.documentElement;
  root.classList.add('js');
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-in')));

  const sizes = ['XS', 'S', 'M', 'L'];
  const item = (id, name, img, fit = 'contain', video = '') => ({ id, name, img: `img/${img}.webp`, fit, video });
  const lists = {
    new: [
      item('n1', 'Кружевное платье макси', 'p-lace-gown'),
      item('n2', 'Платье в горох', 'p-polka'),
      item('n3', 'Платье с цветочным принтом', 'p-pink-short'),
      item('n4', 'Халат с перьями', 'p-feather'),
      item('n5', 'Атласная рубашка, бордо', 'p-shirt-bordo'),
      item('n6', 'Атласная рубашка, синяя', 'p-shirt-navy'),
      item('n7', 'Велюровый костюм', 'p-velour')
    ],
    dresses: [
      item('d1', 'Ярусное платье, голубое', 'p-blue-floral'),
      item('d2', 'Ярусное платье макси', 'p-pink-long'),
      item('d3', 'Корсетное платье', 'p-red-corset'),
      item('d4', 'Платье с накидкой из перьев', 'p-feather-gown')
    ],
    suits: [
      item('s1', 'Белый жакет и юбка', 'p-tweed-jacket', 'cover'),
      item('s2', 'Белый комплект с жилетом', 'p-tweed-set', 'cover'),
      item('s3', 'Белый жакет', 'p-white-jacket', 'cover'),
      item('s4', 'Велюровый костюм с кружевом', 'p-velour-look', 'cover')
    ],
    look: [
      item('l1', 'Жакет', 't-jacket', 'cover'),
      item('l2', 'Жилет', 't-vest', 'cover'),
      item('l3', 'Юбка', 't-skirt', 'cover')
    ]
  };
  const byId = new Map(Object.values(lists).flat().map(p => [p.id, p]));

  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)) || []; } catch (e) { return []; } },
    set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { } }
  };
  let wish = store.get('wish');
  let cart = store.get('cart');

  const pic = (p, cls = '') => `<img class="${cls}" src="${p.img}" alt="${p.name}" loading="lazy" data-fit="${p.fit}">`;
  const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>';

  const card = p => `
    <article class="card">
      <button class="icon-btn card__fav" type="button" data-fav="${p.id}" aria-pressed="${wish.includes(p.id)}" aria-label="В избранное">${heart}</button>
      <a class="card__img" href="#${p.id}" data-quick="${p.id}" aria-label="${p.name}: быстрый просмотр">${p.video ? `<video src="${p.video}" poster="${p.img}" muted loop playsinline autoplay preload="metadata" aria-hidden="true"></video>` : pic(p)}</a>
      <div class="card__meta"><span class="card__name">${p.name}</span><span class="card__price">Цена</span></div>
    </article>`;

  for (const el of document.querySelectorAll('[data-list]')) {
    const key = el.dataset.list;
    if (key === 'look') {
      el.innerHTML = lists.look.map(p => `<li><span class="look__thumb">${pic(p)}</span><span>${p.name}</span><span class="muted">Цена</span></li>`).join('');
    } else {
      el.innerHTML = lists[key].map(card).join('');
    }
  }

  const top = document.querySelector('[data-top]');
  const hero = document.querySelector('.hero');
  const solid = () => {
    const past = !hero || hero.getBoundingClientRect().bottom <= top.offsetHeight;
    top.classList.toggle('is-solid', past);
    top.classList.toggle('on-hero', !past && hero.getBoundingClientRect().top > -80);
  };
  addEventListener('scroll', solid, { passive: true });
  solid();


  const vid = document.querySelector('[data-hero-video]');
  const pauseBtn = document.querySelector('[data-pause]');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const setPlay = on => {
    if (!vid) return;
    if (on) vid.play().catch(() => {}); else vid.pause();
    pauseBtn.setAttribute('aria-pressed', String(!on));
    pauseBtn.setAttribute('aria-label', on ? 'Остановить видео' : 'Включить видео');
    pauseBtn.classList.toggle('is-paused', !on);
  };
  if (quiet.matches) setPlay(false);
  if (vid && matchMedia('(max-width: 760px)').matches) vid.poster = 'media/hero-phone.webp';
  pauseBtn?.addEventListener('click', () => setPlay(vid.paused));

  const rail = document.querySelector('[data-rail]');
  for (const b of document.querySelectorAll('[data-scroll]')) {
    b.addEventListener('click', () => {
      const step = rail.firstElementChild ? rail.firstElementChild.getBoundingClientRect().width + 14 : 300;
      rail.scrollBy({ left: step * Number(b.dataset.scroll), behavior: 'smooth' });
    });
  }
  rail.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      rail.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * 300, behavior: 'smooth' });
    }
  });

  const veil = document.querySelector('[data-veil]');
  let openPanel = null;
  let lastFocus = null;
  const open = id => {
    if (openPanel) close(false);
    const panel = document.getElementById(id);
    if (!panel) return;
    lastFocus = document.activeElement;
    panel.hidden = false;
    veil.hidden = false;
    document.querySelector(`[data-open="${id}"]`)?.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => { panel.classList.add('is-on'); veil.classList.add('is-on'); });
    document.body.style.overflow = 'hidden';
    openPanel = panel;
    panel.querySelector('[data-close]').focus({ preventScroll: true });
  };
  const close = (restore = true) => {
    const panel = openPanel;
    if (!panel) return;
    panel.classList.remove('is-on');
    veil.classList.remove('is-on');
    document.querySelector(`[data-open="${panel.id}"]`)?.setAttribute('aria-expanded', 'false');
    const done = () => { if (!panel.classList.contains('is-on')) panel.hidden = true; if (!openPanel) veil.hidden = true; };
    setTimeout(done, 500);
    document.body.style.overflow = '';
    openPanel = null;
    if (restore && lastFocus) lastFocus.focus({ preventScroll: true });
  };
  veil.addEventListener('click', () => close());
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  const toastEl = document.querySelector('[data-toast]');
  let toastTimer;
  const toast = text => {
    toastEl.textContent = text;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
  };

  const counts = () => {
    for (const [key, n] of [['wish', wish.length], ['cart', cart.length]]) {
      const el = document.querySelector(`[data-count="${key}"]`);
      el.textContent = n;
      el.hidden = n === 0;
    }
  };

  const renderWish = () => {
    const box = document.querySelector('[data-wish-list]');
    box.innerHTML = wish.length
      ? wish.map(id => byId.get(id)).filter(Boolean).map(p => `
        <div class="row"><span class="row__img">${pic(p)}</span>
          <div><p class="row__name">${p.name}</p><p class="row__sub">Цена</p></div>
          <button class="row__del" type="button" data-fav="${p.id}">Убрать</button></div>`).join('')
      : '<p class="empty">Нажмите на сердце у вещи, и она сохранится здесь. Без регистрации.</p>';
  };

  const renderCart = () => {
    const box = document.querySelector('[data-cart-list]');
    box.innerHTML = cart.length
      ? cart.map((it, i) => {
        const p = byId.get(it.id);
        return p ? `
        <div class="row"><span class="row__img">${pic(p)}</span>
          <div><p class="row__name">${p.name}</p><p class="row__sub">Размер ${it.size}</p><p class="row__sub">Цена</p></div>
          <button class="row__del" type="button" data-del="${i}">Удалить</button></div>` : '';
      }).join('')
      : '<p class="empty">В корзине пока пусто.</p>';
    document.querySelector('[data-cart-foot]').hidden = cart.length === 0;
  };

  const toggleWish = id => {
    wish = wish.includes(id) ? wish.filter(x => x !== id) : [...wish, id];
    store.set('wish', wish);
    const on = wish.includes(id);
    for (const b of document.querySelectorAll(`[data-fav="${id}"][aria-pressed]`)) b.setAttribute('aria-pressed', String(on));
    counts();
    renderWish();
    toast(on ? 'Добавлено в избранное' : 'Убрано из избранного');
  };

  const addToCart = (id, size) => {
    cart = [...cart, { id, size }];
    store.set('cart', cart);
    counts();
    renderCart();
  };

  const quickBox = document.querySelector('[data-quick-box]');
  const showQuick = id => {
    const p = byId.get(id);
    if (!p) return;
    quickBox.innerHTML = `
      <div class="quick__img">${pic(p)}</div>
      <h3 class="quick__name">${p.name}</h3>
      <p class="muted">Цена</p>
      <p class="quick__label">Размер</p>
      <div class="sizes" role="group" aria-label="Размер">${sizes.map(s => `<button type="button" data-size="${s}" aria-pressed="false">${s}</button>`).join('')}</div>
      <p class="quick__hint" data-hint aria-live="polite"></p>
      <div class="quick__actions">
        <button class="btn" type="button" data-buy="${p.id}">Добавить в корзину</button>
        <button class="quick__fav" type="button" data-fav="${p.id}" aria-pressed="${wish.includes(p.id)}" aria-label="В избранное">${heart}</button>
      </div>
      <p class="muted small">Состав, уход, мерки моделей и доставка будут на странице вещи.</p>`;
    open('quick');
  };

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-open],[data-close],[data-fav],[data-quick],[data-size],[data-buy],[data-del],[data-add-look],[data-checkout],.menu a');
    if (!t) return;
    if (t.matches('.menu a')) { close(false); return; }
    if (t.dataset.open) { if (t.dataset.open === 'wish') renderWish(); if (t.dataset.open === 'cart') renderCart(); open(t.dataset.open); return; }
    if (t.hasAttribute('data-close')) { close(); return; }
    if (t.dataset.fav) { e.preventDefault(); toggleWish(t.dataset.fav); return; }
    if (t.dataset.quick) { e.preventDefault(); showQuick(t.dataset.quick); return; }
    if (t.dataset.size) {
      for (const b of t.parentElement.children) b.setAttribute('aria-pressed', String(b === t));
      quickBox.querySelector('[data-hint]').textContent = '';
      return;
    }
    if (t.dataset.buy) {
      const picked = quickBox.querySelector('[data-size][aria-pressed="true"]');
      if (!picked) { quickBox.querySelector('[data-hint]').textContent = 'Выберите размер'; return; }
      addToCart(t.dataset.buy, picked.dataset.size);
      close(false);
      toast('Добавлено в корзину');
      return;
    }
    if (t.dataset.del) {
      cart = cart.filter((_, i) => i !== Number(t.dataset.del));
      store.set('cart', cart);
      counts();
      renderCart();
      return;
    }
    if (t.hasAttribute('data-add-look')) {
      for (const p of lists.look) addToCart(p.id, 'S');
      toast('Образ добавлен в корзину');
      return;
    }
    if (t.hasAttribute('data-checkout')) {
      document.querySelector('[data-checkout-msg]').textContent = 'В черновике оформление не подключено. В готовом сайте здесь откроется страница заказа с оплатой.';
    }
  });

  const sub = document.querySelector('[data-sub]');
  sub.addEventListener('submit', e => {
    e.preventDefault();
    const email = sub.elements.email;
    const msg = sub.querySelector('[data-sub-msg]');
    const okMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
    email.setAttribute('aria-invalid', String(!okMail));
    if (!okMail) { msg.textContent = 'Проверьте адрес почты'; email.focus(); return; }
    if (!sub.elements.consent.checked) { msg.textContent = 'Нужно согласие на обработку данных'; return; }
    msg.textContent = 'Спасибо! В черновике письма не отправляются.';
    sub.reset();
  });

  counts();
}
