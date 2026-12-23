// Предварительный расчёт в PDF. Лист рисуем на canvas: так русские буквы не зависят от шрифтов в PDF
const W = 1240;
const H = 1754;
const FONT = '"Manrope", Arial, sans-serif';

export const makePdf = async ({ title, params, lines, total, facts, picture }) => {
  await document.fonts.ready;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const [base, accent, light, line] = ['--base', '--accent', '--light', '--line-light'].map((n) => css.getPropertyValue(n).trim());
  const text = (value, x, y, size = 24, { weight = 400, color = base, align = 'left', font = FONT } = {}) => {
    g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.textAlign = align; g.fillText(value, x, y);
  };
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = base; g.fillRect(0, 0, W, 130);
  text('СтройМеталлДон', 80, 80, 40, { weight: 600, color: light });
  text('+7 951 836-80-85', W - 80, 80, 28, { weight: 600, color: light, align: 'right' });

  text(`Предварительный расчёт: ${title.toLowerCase()}`, 80, 216, 42, { weight: 600 });
  text(`${new Date().toLocaleDateString('ru-RU')}. ${facts}`, 80, 264, 24);
  let y = 300;
  if (picture) {
    const h = Math.min(430, (1080 * picture.height) / picture.width);
    const w = (picture.width / picture.height) * h;
    g.fillStyle = '#dcdfe1'; g.fillRect(80, y, 1080, h);
    g.drawImage(picture, 80 + (1080 - w) / 2, y, w, h);
    y += h + 56;
  } else y += 30;

  // Слева параметры, справа строки расчёта
  let left = y;
  text('Параметры', 80, left, 30, { weight: 600 });
  for (const [name, value] of params) {
    left += 38;
    text(name, 80, left, 21, { color: '#545b63' });
    g.font = `500 21px ${FONT}`;
    let row = '';
    for (const word of value.split(' ')) {
      if (g.measureText(`${row} ${word}`).width > 300) { text(row, 290, left, 21, { weight: 500 }); left += 28; row = word; g.font = `500 21px ${FONT}`; } else row = row ? `${row} ${word}` : word;
    }
    text(row, 290, left, 21, { weight: 500 });
  }
  let right = y;
  text('Стоимость', 660, right, 30, { weight: 600 });
  for (const [name, sum] of lines) {
    right += 46;
    text(name, 660, right, 22);
    text(`${sum.toLocaleString('ru-RU')} ₽`, W - 80, right, 22, { weight: 600, align: 'right' });
    g.fillStyle = line; g.fillRect(660, right + 14, W - 740, 1);
  }
  right += 90;
  text('Итого', 660, right, 28, { weight: 600 });
  text(`${total.toLocaleString('ru-RU')} ₽`, W - 80, right + 4, 42, { weight: 600, align: 'right' });
  g.fillStyle = accent; g.fillRect(660, right + 28, W - 740, 5);

  text('Это предварительная стоимость, а не смета. Металлоёмкость, фундамент и несущие конструкции', 80, H - 100, 21, { color: '#545b63' });
  text('определяются инженерным расчётом с учётом нагрузок и условий строительства.', 80, H - 70, 21, { color: '#545b63' });

  const blob = await new Promise((done) => c.toBlob(done, 'image/jpeg', 0.92));
  const jpeg = new Uint8Array(await blob.arrayBuffer());
  const parts = [];
  const offsets = [];
  let length = 0;
  const add = (part) => { const bytes = typeof part === 'string' ? new TextEncoder().encode(part) : part; parts.push(bytes); length += bytes.length; };
  const object = (id, head, stream) => { offsets[id] = length; add(`${id} 0 obj\n${head}\n`); if (stream) { add('stream\n'); add(stream); add('\nendstream\n'); } add('endobj\n'); };
  const draw = 'q 595 0 0 842 0 0 cm /Im0 Do Q';
  add('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  object(4, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  object(5, `<< /Length ${draw.length} >>`, draw);
  const xref = length;
  add(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
};
