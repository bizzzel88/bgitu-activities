const XLSX = require('xlsx');

const TYPE_IDS = ['lecture', 'hackathon', 'sport', 'contest', 'career', 'culture'];
// Разрешаем вбивать тип и как id, и по-русски — так проще заполнять таблицу в Excel.
const TYPE_ALIASES = {
  'лекция': 'lecture',
  'хакатон': 'hackathon',
  'спорт': 'sport',
  'конкурс': 'contest',
  'карьера': 'career',
  'культура': 'culture',
};

// Пытаемся найти значение поля по нескольким возможным заголовкам столбца
// (поддерживаем русские и английские варианты названий колонок).
function pick(row, keys) {
  for (const k of keys) {
    for (const rowKey of Object.keys(row)) {
      if (rowKey.trim().toLowerCase() === k.toLowerCase()) {
        return row[rowKey];
      }
    }
  }
  return undefined;
}

function normalizeType(raw) {
  if (!raw) return null;
  const s = String(raw).trim().toLowerCase();
  if (TYPE_IDS.includes(s)) return s;
  if (TYPE_ALIASES[s]) return TYPE_ALIASES[s];
  return null;
}

function normalizeDate(raw) {
  if (!raw) return null;
  // Excel иногда отдаёт дату как число (серийный формат) — SheetJS уже
  // конвертирует его в JS Date, если колонка распознана как дата.
  if (raw instanceof Date) {
    const y = raw.getFullYear(), m = String(raw.getMonth() + 1).padStart(2, '0'), d = String(raw.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(raw).trim();
  // Принимаем YYYY-MM-DD или DD.MM.YYYY
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

function normalizeTime(raw) {
  if (!raw) return null;
  if (raw instanceof Date) {
    return `${String(raw.getHours()).padStart(2, '0')}:${String(raw.getMinutes()).padStart(2, '0')}`;
  }
  const s = String(raw).trim();
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  if (m) return `${m[1].padStart(2, '0')}:${m[2]}`;
  return null;
}

function normalizeBool(raw) {
  if (raw === true || raw === false) return raw;
  const s = String(raw || '').trim().toLowerCase();
  return ['да', 'yes', 'true', '1', 'y'].includes(s);
}

/**
 * Разбирает буфер .xlsx и возвращает { ok: [...события], errors: [{row, message}] }.
 * Ожидаемые заголовки колонок (регистр не важен, можно на русском или английском):
 * Заголовок/title, Дата/date (YYYY-MM-DD или ДД.ММ.ГГГГ), Время/time (ЧЧ:ММ),
 * Место/place, Тип/type (лекция/хакатон/спорт/конкурс/карьера/культура или id),
 * Аудитория/audience, Описание/desc, Ссылка/link, Участие/allowPart (да/нет).
 */
function parseEventsWorkbook(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  const ok = [];
  const errors = [];

  rows.forEach((row, i) => {
    const rowNum = i + 2; // +1 заголовок, +1 индексация с 1
    const title = pick(row, ['title', 'заголовок', 'название']);
    const dateRaw = pick(row, ['date', 'дата']);
    const timeRaw = pick(row, ['time', 'время']);
    const place = pick(row, ['place', 'место']) || '';
    const typeRaw = pick(row, ['type', 'тип']);
    const audience = pick(row, ['audience', 'аудитория']) || 'Все желающие';
    const desc = pick(row, ['desc', 'description', 'описание']) || '';
    const link = pick(row, ['link', 'ссылка']) || '';
    const allowPartRaw = pick(row, ['allowpart', 'участие', 'счётчик', 'счетчик']);

    const date = normalizeDate(dateRaw);
    const time = normalizeTime(timeRaw);
    const type = normalizeType(typeRaw);

    if (!title || !date || !time || !type) {
      errors.push({
        row: rowNum,
        message: `Не хватает обязательных полей (заголовок/дата/время/тип). Получено: title="${title || ''}", date="${dateRaw || ''}", time="${timeRaw || ''}", type="${typeRaw || ''}"`,
      });
      return;
    }

    ok.push({
      title: String(title).slice(0, 60),
      date, time, place: String(place),
      type, audience: String(audience),
      desc: String(desc).slice(0, 200),
      link: String(link),
      allowPart: normalizeBool(allowPartRaw),
    });
  });

  return { ok, errors };
}

module.exports = { parseEventsWorkbook };
