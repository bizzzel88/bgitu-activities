// Демо-события для первого запуска базы.
// Даты считаются относительно сегодняшнего дня — чтобы демо всегда выглядело "живым".
function pad(n) { return String(n).padStart(2, '0'); }
function ds(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function addDays(base, days) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function buildSeedEvents() {
  const today = new Date();
  return [
    { title: 'Нейросети в медицине', date: ds(addDays(today, 0)), time: '14:00', place: 'Ауд. 212, корп. А', type: 'lecture', audience: 'Все желающие', desc: 'Приглашённый спикер из Сколтеха.', allowPart: true, link: '' },
    { title: 'Хакатон «Умный город»', date: ds(addDays(today, 1)), time: '10:00', place: 'Коворкинг, корп. В', type: 'hackathon', audience: 'Студенты', desc: '48-часовой марафон разработчиков.', allowPart: true, link: '' },
    { title: 'Первенство по теннису', date: ds(addDays(today, 1)), time: '13:00', place: 'Спортзал №2', type: 'sport', audience: 'Студенты', desc: '', allowPart: true, link: '' },
    { title: 'Ярмарка вакансий — осень 2026', date: ds(addDays(today, 3)), time: '11:00', place: 'Актовый зал', type: 'career', audience: 'Все желающие', desc: 'Более 30 компаний-партнёров.', allowPart: false, link: '' },
    { title: 'Конкурс научных проектов', date: ds(addDays(today, 5)), time: '09:00', place: 'Ауд. 101, корп. Б', type: 'contest', audience: 'Магистры', desc: 'Финал студенческой конференции.', allowPart: true, link: '' },
    { title: 'Студенческий театр «Маски»', date: ds(addDays(today, 5)), time: '18:30', place: 'Клуб «Арс»', type: 'culture', audience: 'Все желающие', desc: 'Премьера — «Мастер и Маргарита».', allowPart: true, link: '' },
    { title: 'Мастер-класс по Docker', date: ds(addDays(today, 7)), time: '16:00', place: 'Ауд. 315, корп. А', type: 'lecture', audience: 'Студенты', desc: 'От образа до деплоя за 2 часа.', allowPart: true, link: '' },
    { title: 'Встреча с выпускниками IT', date: ds(addDays(today, 8)), time: '15:00', place: 'Zoom + ауд. 200', type: 'career', audience: '1–2 курс', desc: '', allowPart: true, link: '' },
    { title: 'Основы криптографии', date: ds(addDays(today, -2)), time: '10:30', place: 'Ауд. 110, корп. Б', type: 'lecture', audience: 'Студенты', desc: '', allowPart: false, link: '' },
    { title: 'Кубок ректора по футболу', date: ds(addDays(today, 10)), time: '12:00', place: 'Стадион', type: 'sport', audience: 'Все желающие', desc: 'Межфакультетский турнир.', allowPart: true, link: '' },
  ];
}

module.exports = { buildSeedEvents };
