// Поля калькулятора и формулы. Расценки лежат в ceny.js
import { CENY } from './ceny.js';

const names = (list) => Object.keys(list);
const choice = (name, label, options, value = options[0], more = {}) => ({ kind: 'choice', name, label, options, value, ...more });
const select = (name, label, options, value = options[0], more = {}) => ({ kind: 'select', name, label, options, value, ...more });
const size = (name, label, value, min, max, step = 1, unit = 'м') => ({ kind: 'size', name, label, value, min, max, step, unit });
const count = (name, label, value, max) => ({ kind: 'count', name, label, value, max });
const check = (name, label, value = false, more = {}) => ({ kind: 'check', name, label, value, ...more });

const region = select('Регион', 'Регион строительства', names(CENY.region));
const isPanel = (material) => material === 'Сэндвич-панель';
const spans = (v) => ({ 'Без колонн внутри': 1, 'Один ряд колонн': 2, 'Два ряда колонн': 3 })[v['Колонны']];

export const RASCHET = {
  zdanie: {
    title: 'Здание',
    groups: [
      { title: 'Что строим', fields: [choice('Назначение', '', names(CENY.zdanie.naznachenie))] },
      { title: 'Размеры', fields: [
        size('Длина', 'Длина', 36, 6, 200), size('Ширина', 'Ширина', 18, 6, 72),
        choice('Высота', 'Высота стен, м', [4, 6, 8, 10, 12], 6, { number: true }),
        select('Колонны', 'Ширина пролёта', ['Без колонн внутри', 'Один ряд колонн', 'Два ряда колонн'], undefined, { note: (v) => `Пролёт ${(v['Ширина'] / spans(v)).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} м` }),
      ] },
      { title: 'Какие работы нужны', fields: [
        check('Проект', 'Проектирование', true), check('Изготовление', 'Изготовление металлоконструкций', true), check('Монтаж', 'Монтаж металлоконструкций', true),
        check('Работы: фундамент', 'Фундамент', true), check('Работы: стены', 'Стены', true), check('Работы: кровля', 'Кровля', true),
      ] },
      { title: 'Крыша', fields: [
        choice('Форма крыши', '', names(CENY.zdanie.krysha)),
        select('Кровля', 'Материал кровли', names(CENY.zdanie.krovlya), undefined, { when: (v) => v['Работы: кровля'] }),
      ] },
      { title: 'Стены и утепление', when: (v) => v['Работы: стены'] || v['Работы: кровля'], fields: [
        choice('Стены', '', names(CENY.zdanie.steny), undefined, { when: (v) => v['Работы: стены'] }),
        choice('Толщина панелей', 'Толщина сэндвич-панелей, мм', [80, 100, 120, 150, 200], 100, { number: true, when: (v) => (v['Работы: стены'] && isPanel(v['Стены'])) || (v['Работы: кровля'] && isPanel(v['Кровля'])) }),
        check('Утепление', 'Утеплить стены и кровлю', false, { when: (v) => (v['Работы: стены'] && !isPanel(v['Стены'])) || (v['Работы: кровля'] && !isPanel(v['Кровля'])) }),
      ] },
      { title: 'Фундамент', when: (v) => v['Работы: фундамент'], fields: [choice('Фундамент', '', names(CENY.zdanie.fundament))] },
      { title: 'Комплектация', fields: [count('Ворота', 'Ворота', 1, 8), count('Двери', 'Двери', 1, 6), size('Окна', 'Окна, общая площадь', 0, 0, 400, 1, 'м²')] },
      { title: 'Дополнительно', fields: [check('Водосток', 'Водосток'), check('Освещение', 'Освещение'), check('Вентиляция', 'Вентиляция')] },
      { title: 'Где строим', fields: [region] },
    ],
    count(v) {
      const c = CENY.zdanie;
      const { 'Длина': L, 'Ширина': W, 'Высота': H } = v;
      const area = L * W;
      const span = W / spans(v);
      const tons = (area * c.metallKgNaM2 * c.naznachenie[v['Назначение']] * c.vysota[H] * c.krysha[v['Форма крыши']] * (1 + Math.max(0, span - 12) * 0.022)) / 1000;
      const roof = area * { 'Двускатная': 1.06, 'Односкатная': 1.03, 'Арочная': 1.12, 'Плоская': 1.02 }[v['Форма крыши']];
      const gable = W * W * { 'Двускатная': 0.12, 'Односкатная': 0.09, 'Арочная': 0.27, 'Плоская': 0 }[v['Форма крыши']];
      const walls = Math.max(0, 2 * (L + W) * H + gable - v['Ворота'] * 16 - v['Двери'] * 2 - v['Окна']);
      const panel = (material, price) => price + (isPanel(material) ? (v['Толщина панелей'] - 80) * c.panelZaMm : 0);
      const wool = (v['Работы: стены'] && !isPanel(v['Стены']) ? walls : 0) + (v['Работы: кровля'] && !isPanel(v['Кровля']) ? roof : 0);
      return {
        area, tons,
        lines: [
          ['Проектирование', v['Проект'] && area * c.proekt],
          ['Изготовление каркаса', v['Изготовление'] && tons * c.izgotovlenie],
          ['Монтаж каркаса', v['Монтаж'] && tons * c.montazh],
          ['Фундамент', v['Работы: фундамент'] && area * c.fundament[v['Фундамент']]],
          ['Стены', v['Работы: стены'] && walls * panel(v['Стены'], c.steny[v['Стены']])],
          ['Кровля', v['Работы: кровля'] && roof * panel(v['Кровля'], c.krovlya[v['Кровля']])],
          ['Утепление', v['Утепление'] && wool * c.uteplenie],
          ['Ворота, двери, окна', v['Ворота'] * c.vorota + v['Двери'] * c.dver + v['Окна'] * c.okna],
          ['Водосток, свет, вентиляция', v['Водосток'] * L * 2 * c.vodostok + v['Освещение'] * area * c.osveshchenie + v['Вентиляция'] * area * c.ventilyaciya],
        ],
      };
    },
    model: (v, frameOnly) => ({
      type: 'zdanie', L: v['Длина'], W: v['Ширина'], H: v['Высота'], spans: spans(v), roof: v['Форма крыши'], frameOnly,
      cover: v['Работы: кровля'] && v['Кровля'], walls: v['Работы: стены'] && v['Стены'],
      gates: v['Ворота'], doors: v['Двери'], windows: v['Окна'], base: v['Работы: фундамент'] && v['Фундамент'], gutter: v['Водосток'], vents: v['Вентиляция'], lights: v['Освещение'], gateSide: v['Назначение'] === 'Склад' ? 'long' : 'end',
      shop: v['Назначение'] === 'Коммерческое здание', silos: v['Назначение'] === 'Сельхозобъект',
    }),
    // Разрез стены и кровли: T и R это толщина в метрах. Для обычного утепления толщину на экране не подписываем
    cut: (v) => {
      const thick = (material) => (isPanel(material) ? v['Толщина панелей'] / 1000 : v['Утепление'] ? 0.15 : 0);
      const wall = v['Работы: стены'] && v['Стены'];
      const roof = v['Работы: кровля'] && v['Кровля'];
      return (wall || roof) && { type: 'razrez', wall, roof, T: wall ? thick(wall) : 0, R: roof ? thick(roof) : 0 };
    },
  },

  metall: {
    title: 'Металлоконструкции',
    groups: [
      { title: 'Что нужно', fields: [choice('Вид', '', names(CENY.metall.vid))] },
      { title: 'Объём', fields: [size('Вес', 'Примерный вес', 10, 0.5, 2000, 0.5, 'т')] },
      { title: 'Покрытие', fields: [choice('Покрытие', '', names(CENY.metall.pokrytie))] },
      { title: 'Какие работы нужны', fields: [check('Чертежи', 'Рабочие чертежи', true), check('Изготовление', 'Изготовление', true), check('Монтаж', 'Монтаж', true), check('Доставка', 'Доставка на объект', true)] },
      { title: 'Монтаж', when: (v) => v['Монтаж'], fields: [choice('Высота работ', 'На какой высоте', names(CENY.metall.vysotaRabot))] },
      { title: 'Где работаем', fields: [region] },
    ],
    count(v) {
      const c = CENY.metall;
      const tons = v['Вес'];
      return {
        tons,
        lines: [
          ['Рабочие чертежи', v['Чертежи'] && tons * c.chertezhi],
          ['Изготовление', v['Изготовление'] && tons * c.vid[v['Вид']]],
          ['Покрытие', v['Изготовление'] && tons * c.pokrytie[v['Покрытие']]],
          ['Монтаж', v['Монтаж'] && tons * c.montazh * c.vysotaRabot[v['Высота работ']]],
          ['Доставка', v['Доставка'] && tons * c.dostavka],
        ],
      };
    },
    model: (v) => ({ type: 'metall', kind: v['Вид'] }),
  },

  naves: {
    title: 'Навес',
    groups: [
      { title: 'Для чего', fields: [choice('Назначение', '', ['Для автомобилей', 'Для склада', 'Для предприятия', 'Для дома'])] },
      { title: 'Размеры', fields: [size('Длина', 'Длина', 12, 2, 100, 0.5), size('Ширина', 'Ширина', 6, 2, 24, 0.5), choice('Высота', 'Высота, м', [2.5, 3, 4, 5, 6], 3, { number: true })] },
      { title: 'Крыша', fields: [choice('Форма крыши', '', names(CENY.naves.krysha)), choice('Кровля', 'Чем накрываем', names(CENY.naves.krovlya))] },
      { title: 'Какие работы нужны', fields: [check('Изготовление', 'Изготовление каркаса', true), check('Монтаж', 'Монтаж', true), check('Стойки', 'Бетонирование стоек', true), check('Водосток', 'Водосток'), check('Освещение', 'Освещение')] },
      { title: 'Где строим', fields: [region] },
    ],
    count(v) {
      const c = CENY.naves;
      const area = v['Длина'] * v['Ширина'];
      const tons = (area * c.metallKgNaM2 * c.vysota[v['Высота']] * c.krysha[v['Форма крыши']] * (1 + Math.max(0, v['Ширина'] - 6) * 0.03)) / 1000;
      const posts = 2 * (Math.max(1, Math.round(v['Длина'] / 3.2)) + 1);
      return {
        area, tons,
        lines: [
          ['Изготовление каркаса', v['Изготовление'] && tons * c.izgotovlenie],
          ['Кровля', area * { 'Односкатная': 1.05, 'Двускатная': 1.08, 'Арочная': 1.14 }[v['Форма крыши']] * c.krovlya[v['Кровля']]],
          ['Монтаж', v['Монтаж'] && tons * c.montazh],
          ['Бетонирование стоек', v['Стойки'] && posts * c.stojka],
          ['Водосток и освещение', v['Водосток'] * v['Длина'] * c.vodostok + v['Освещение'] * area * c.osveshchenie],
        ],
      };
    },
    model: (v, frameOnly) => ({ type: 'naves', L: v['Длина'], W: v['Ширина'], H: v['Высота'], roof: v['Форма крыши'], cover: v['Кровля'], frameOnly, gutter: v['Водосток'], lights: v['Освещение'] }),
  },

  zabor: {
    title: 'Забор',
    groups: [
      { title: 'Из чего забор', fields: [choice('Заполнение', '', names(CENY.zabor.zapolnenie))] },
      { title: 'Размеры', fields: [size('Длина', 'Общая длина', 40, 3, 3000), choice('Высота', 'Высота, м', [1.5, 1.8, 2, 2.5, 3], 2, { number: true })] },
      { title: 'Ворота и калитка', fields: [choice('Ворота', '', ['Без ворот', ...names(CENY.zabor.vorota)], 'Откатные'), count('Калитка', 'Калитки', 1, 4)] },
      { title: 'Основание', fields: [choice('Основание', '', names(CENY.zabor.osnovanie))] },
      { title: 'Какие работы нужны', fields: [check('Монтаж', 'Монтаж забора', true)] },
      { title: 'Где строим', fields: [region] },
    ],
    count(v) {
      const c = CENY.zabor;
      const area = v['Длина'] * v['Высота'];
      return {
        area,
        lines: [
          ['Забор с каркасом', area * c.zapolnenie[v['Заполнение']]],
          ['Основание', v['Длина'] * c.osnovanie[v['Основание']]],
          ['Монтаж', v['Монтаж'] && v['Длина'] * c.montazh],
          ['Ворота и калитки', (c.vorota[v['Ворота']] || 0) + v['Калитка'] * c.kalitka],
        ],
      };
    },
    model: (v) => ({ type: 'zabor', L: v['Длина'], H: v['Высота'], fill: v['Заполнение'], gate: v['Ворота'] !== 'Без ворот' && v['Ворота'], wickets: v['Калитка'], base: v['Основание'] }),
    note: (v) => (v['Длина'] > (v['Ворота'] === 'Без ворот' ? 13 : 17) ? `Показан участок, в расчёте вся длина ${v['Длина'].toLocaleString('ru-RU')} м` : ''),
  },
};

export const defaults = (type) => Object.fromEntries(RASCHET[type].groups.flatMap((g) => g.fields.map((f) => [f.name, f.value])));

const round = (n) => Math.round(n / 1000) * 1000;

// Итог: строки расчёта и сумма с учётом региона. Поля, которых нет на экране, в расчёт не идут
export const calculate = (type, values) => {
  const v = { ...values };
  for (const g of RASCHET[type].groups) for (const f of g.fields) if (f.kind === 'check' && f.when && !f.when(v)) v[f.name] = false;
  const result = RASCHET[type].count(v);
  const lines = result.lines.map(([name, sum]) => [name, round((sum || 0) * CENY.region[v['Регион']])]).filter(([, sum]) => sum > 0);
  return { ...result, lines, total: lines.reduce((all, [, sum]) => all + sum, 0) };
};

// Выбранные параметры словами: для заявки и PDF
export const describe = (type, v) => {
  const out = [];
  const works = [];
  for (const g of RASCHET[type].groups) {
    if (g.when && !g.when(v)) continue;
    for (const f of g.fields) {
      if (f.when && !f.when(v)) continue;
      if (f.kind === 'check') { if (v[f.name]) works.push(f.label.toLowerCase()); continue; }
      if ((f.kind === 'count' || f.name === 'Окна') && !v[f.name]) continue;
      const unit = f.unit || (f.number ? (f.name === 'Толщина панелей' ? 'мм' : 'м') : f.kind === 'count' ? 'шт.' : '');
      out.push([f.name, `${v[f.name].toLocaleString('ru-RU')}${unit ? ` ${unit}` : ''}`]);
    }
  }
  if (works.length) out.push(['Работы', works.join(', ')]);
  return out;
};
