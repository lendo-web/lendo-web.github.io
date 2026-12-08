/*
  КАЛЬКУЛЯТОР СТОИМОСТИ (подключён только на страницах типов, например /navesy/arochnye/)

  Откуда берутся цены: data/catalog.json, при сборке попадают в <script id="calc-data"> на странице.
  Как считается:
    навесы (measure = "area"):  длина × ширина × цена кровли за м² × коэффициент типа (coef)
    заборы (measure = "length"): длина × цена типа за погонный метр
    + покраска и монтаж (extras), если отмечены: цена × те же метры
  Пока цены не заполнены (null), вместо суммы предлагаем оставить заявку.

  Выбранные параметры дописываются в комментарий формы заявки на этой же странице,
  чтобы клиент сразу видел в Telegram, что человек посчитал.
*/

function initCalculator() {
  const form = document.querySelector('[data-calculator]');
  const dataTag = document.getElementById('calc-data');
  if (!form || !dataTag) return;

  const data = JSON.parse(dataTag.textContent);
  const result = form.querySelector('[data-calc-result]');
  const leadComment = document.querySelector('#type-form textarea[name="comment"]');
  const money = new Intl.NumberFormat('ru-RU');
  // Поля берём через elements: form.length у формы означает число полей, а не поле «length»
  const field = (name) => form.elements.namedItem(name);

  const calculate = () => {
    const length = Number(field('length').value) || 0;
    let amount;        // метры, по которым считается цена (м² или пог. м)
    let unitPrice;     // цена за единицу
    let summary;       // текст для заявки

    if (data.measure === 'area') {
      const width = Number(field('width').value) || 0;
      const option = data.options.find((o) => o.slug === field('option').value);
      amount = length * width;
      unitPrice = option?.price == null ? null : option.price * (data.type.coef ?? 1);
      summary = `${data.type.title}, ${length} × ${width} м, кровля: ${option?.title}`;
    } else {
      const height = Number(field('height').value) || 0;
      amount = length;
      unitPrice = data.type.price;
      summary = `${data.type.title}, длина ${length} м, высота ${height} м`;
    }

    // Покраска и монтаж
    let extrasMissingPrice = false;
    let extrasTotal = 0;
    for (const extra of data.extras) {
      if (!field(extra.slug)?.checked) continue;
      summary += `, ${extra.title.toLowerCase()}`;
      if (extra.price == null) extrasMissingPrice = true;
      else extrasTotal += extra.price * amount;
    }

    if (leadComment) leadComment.value = `Расчёт: ${summary}`;

    if (unitPrice == null || extrasMissingPrice) {
      result.textContent = 'Оставьте заявку ниже, посчитаем точную стоимость под ваши размеры.';
      return;
    }
    const total = Math.round(unitPrice * amount + extrasTotal);
    result.textContent = `Примерно ${money.format(total)} ₽. Точную цену назовём после замера.`;
  };

  form.addEventListener('input', calculate);
  form.addEventListener('submit', (e) => e.preventDefault());
  calculate();
}

initCalculator();
