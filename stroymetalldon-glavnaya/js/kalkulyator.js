// Калькулятор на странице: рисует поля, пересчитывает цену и обновляет 3D-модель
import { RASCHET, defaults, calculate, describe } from './raschet.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const root = $('[data-calc-root]');
const form = $('[data-calc-form]');
const state = Object.fromEntries(Object.keys(RASCHET).map((type) => [type, defaults(type)]));
let current = 'zdanie';
let frameOnly = false;
let cutOpen = false;
let model = null;
let turned = false;
const hint = $('[data-hint]', root);

const money = (n) => `${n.toLocaleString('ru-RU')} ₽`;
const fields = (type) => RASCHET[type].groups.flatMap((g) => g.fields);

const FIELD = {
  choice: (f, v) => `<fieldset class="field field--wide"${f.when ? ` data-when="${f.name}"` : ''}>${f.label ? `<legend>${f.label}</legend>` : ''}<div class="pills">${f.options.map((o) => `<label class="pill"><input type="radio" name="${f.name}" value="${o}"${o === v ? ' checked' : ''}><span>${o.toLocaleString('ru-RU')}</span></label>`).join('')}</div></fieldset>`,
  select: (f, v) => `<label class="field"${f.when ? ` data-when="${f.name}"` : ''}><span>${f.label}</span><select name="${f.name}">${f.options.map((o) => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select>${f.note ? `<small data-note="${f.name}"></small>` : ''}</label>`,
  size: (f, v) => `<label class="field"><span>${f.label}</span><span class="unit"><input type="number" name="${f.name}" value="${v}" min="${f.min}" max="${f.max}" step="${f.step}" inputmode="decimal" aria-describedby="lim-${f.name}"><i>${f.unit}</i></span><small id="lim-${f.name}" data-limit="${f.name}"></small></label>`,
  count: (f, v) => `<div class="field"><span id="cnt-${f.name}">${f.label}</span><div class="stepper" role="group" aria-labelledby="cnt-${f.name}"><button type="button" data-step="-1" data-for="${f.name}" aria-label="Меньше"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><output data-count-of="${f.name}">${v}</output><button type="button" data-step="1" data-for="${f.name}" aria-label="Больше"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></button></div></div>`,
  check: (f, v) => `<label class="check"${f.when ? ` data-when="${f.name}"` : ''}><input type="checkbox" name="${f.name}"${v ? ' checked' : ''}><span>${f.label}</span></label>`,
};

const render = () => {
  form.innerHTML = RASCHET[current].groups.map((g, i) => `<fieldset class="group" data-group="${i}"><legend>${g.title}</legend><div class="group__in${g.fields.every((f) => f.kind === 'check') ? ' group__in--checks' : ''}">${g.fields.map((f) => FIELD[f.kind](f, state[current][f.name])).join('')}</div></fieldset>`).join('');
  $$('[data-tab]', root).forEach((tab) => tab.setAttribute('aria-pressed', tab.dataset.tab === current));
  update();
};

const whole = () => ({ ...RASCHET[current].model(state[current], frameOnly), sizes: current !== 'metall' });

const update = () => {
  const type = current;
  const v = state[type];
  RASCHET[type].groups.forEach((g, i) => { if (g.when) $(`[data-group="${i}"]`, form).hidden = !g.when(v); });
  for (const f of fields(type)) {
    if (f.when) $(`[data-when="${f.name}"]`, form).hidden = !f.when(v);
    if (f.note) $(`[data-note="${f.name}"]`, form).textContent = f.note(v);
  }
  const { lines, total, area, tons } = calculate(type, v);
  const facts = [area && `${area.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} м²`, tons && type !== 'metall' && `около ${tons.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} т металла`, area && total && `${money(Math.round(total / area / 10) * 10)} за м²`].filter(Boolean);
  $$('[data-total]', root).forEach((el) => { el.innerHTML = total ? `${total.toLocaleString('ru-RU')} <span class="rub">₽</span>` : 'Выберите работы'; });
  $('[data-facts]', root).textContent = type === 'metall' ? `${tons.toLocaleString('ru-RU')} т металла` : facts.join(', ');
  $('[data-lines]', root).innerHTML = lines.map(([name, sum]) => `<div><dt>${name}</dt><dd>${money(sum)}</dd></div>`).join('');
  $$('[data-offer], [data-pdf]', root).forEach((b) => { b.disabled = !total; });
  $('[data-frame]', root).hidden = type === 'metall' || type === 'zabor';
  const cut = RASCHET[type].cut?.(v);
  const cutButton = $('[data-cut]', root);
  cutButton.hidden = !cut;
  if (!cut) { cutOpen = false; cutButton.setAttribute('aria-pressed', false); }
  $('[data-stage-note]', root).textContent = RASCHET[type].note?.(v) || '';
  hint.classList.toggle('is-off', turned || Boolean($('[data-stage-note]', root).textContent));
  model?.update(cutOpen ? cut : whole());
};

export const openCalc = (type, values) => {
  current = type;
  if (values) state[type] = { ...defaults(type), ...values };
  render();
};

// Всё, что выбрал посетитель: для заявки и PDF
export const currentCalc = () => {
  const { lines, total } = calculate(current, state[current]);
  return { title: RASCHET[current].title, params: describe(current, state[current]), lines, total, facts: $('[data-facts]', root).textContent };
};

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', ({ target }) => {
  const f = fields(current).find((x) => x.name === target.name);
  if (!f) return;
  if (f.kind === 'check') state[current][f.name] = target.checked;
  else if (f.kind === 'size') {
    const n = parseFloat(target.value.replace(',', '.'));
    const bad = !Number.isFinite(n) || n < f.min || n > f.max;
    target.setAttribute('aria-invalid', bad);
    $(`[data-limit="${f.name}"]`, form).textContent = bad ? `От ${f.min.toLocaleString('ru-RU')} до ${f.max.toLocaleString('ru-RU')} ${f.unit}` : '';
    if (bad) return;
    state[current][f.name] = n;
  } else state[current][f.name] = f.number ? Number(target.value) : target.value;
  update();
});
// Если размер вне пределов, после ввода возвращаем последнее верное значение
form.addEventListener('change', ({ target }) => {
  if (target.getAttribute('aria-invalid') !== 'true') return;
  target.value = state[current][target.name];
  target.setAttribute('aria-invalid', false);
  $(`[data-limit="${target.name}"]`, form).textContent = '';
});
form.addEventListener('click', (e) => {
  const button = e.target.closest('[data-step]');
  if (!button) return;
  const f = fields(current).find((x) => x.name === button.dataset.for);
  state[current][f.name] = Math.max(0, Math.min(f.max, state[current][f.name] + Number(button.dataset.step)));
  $(`[data-count-of="${f.name}"]`, form).textContent = state[current][f.name];
  update();
});
$$('[data-tab]', root).forEach((tab) => tab.addEventListener('click', () => openCalc(tab.dataset.tab)));
$('[data-frame]', root).addEventListener('click', (e) => {
  frameOnly = !frameOnly;
  e.currentTarget.setAttribute('aria-pressed', frameOnly);
  cutOpen = false;
  $('[data-cut]', root).setAttribute('aria-pressed', false);
  update();
});
$('[data-cut]', root).addEventListener('click', (e) => {
  cutOpen = !cutOpen;
  e.currentTarget.setAttribute('aria-pressed', cutOpen);
  frameOnly = false;
  $('[data-frame]', root).setAttribute('aria-pressed', false);
  update();
});
// Подсказка «Покрутите модель» исчезает, как только модель повернули
const hideHint = () => { turned = true; hint.classList.add('is-off'); };
$$('[data-turn]', root).forEach((b) => b.addEventListener('click', () => { model?.turn(Number(b.dataset.turn)); hideHint(); }));

// 3D грузится, только когда посетитель подходит к калькулятору
const canvas = $('[data-model]', root);
let startX = null;
canvas.addEventListener('pointerdown', (e) => { startX = e.clientX; });
canvas.addEventListener('pointermove', (e) => { if (startX !== null && Math.abs(e.clientX - startX) > 8) hideHint(); });
for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, () => { startX = null; });
new IntersectionObserver(async ([entry], observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  try {
    const { createModel } = await import('./3d.min.js');
    model = createModel(canvas, { labels: $$('[data-label]', root), pad: 60 });
    root.classList.add('has-model');
    update();
  } catch {
    root.classList.add('no-model');
  }
}, { rootMargin: '600px' }).observe(root);

const pdfButton = $('[data-pdf]', root);
pdfButton.addEventListener('click', async () => {
  pdfButton.disabled = true;
  const { makePdf } = await import('./pdf.js');
  // В расчёт всегда идёт здание целиком, даже если на экране открыт разрез
  let picture = null;
  if (model) {
    if (cutOpen) model.update(whole());
    const shot = model.snapshot();
    picture = Object.assign(document.createElement('canvas'), { width: shot.width, height: shot.height });
    picture.getContext('2d').drawImage(shot, 0, 0);
    if (cutOpen) update();
  }
  const blob = await makePdf({ ...currentCalc(), picture });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'raschet-stroymetalldon.pdf' });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  pdfButton.disabled = false;
});

// На высоком экране строки расчёта помещаются сразу, на ноутбуке открываются по нажатию
$('.result__more', root).open = innerHeight > 1080;

render();
