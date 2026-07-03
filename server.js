require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const multer = require('multer');

const Event = require('./models/Event');
const Editor = require('./models/Editor');
const { buildSeedEvents } = require('./seed-data');
const { parseEventsWorkbook } = require('./import-events');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bgitu-activities';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Редирект корня на aggregator.html, чтобы localhost:3000 открывал сразу главную
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'aggregator.html'));
});

// --- Подключение к MongoDB ---
mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log('[mongo] подключено:', MONGODB_URI);
    await seedIfEmpty();
  })
  .catch((err) => {
    console.error('[mongo] ошибка подключения:', err.message);
    process.exit(1);
  });

async function seedIfEmpty() {
  const count = await Event.countDocuments();
  if (count === 0) {
    await Event.insertMany(buildSeedEvents());
    console.log('[mongo] база пуста — добавлены демо-события');
  }
}

// Простейшая проверка роли: фронтенд передаёт роль в заголовке.
// ВАЖНО: это НЕ настоящая аутентификация, а лишь демонстрация,
// куда встраивать проверку прав. Для продакшена нужен нормальный
// логин (JWT/сессии) и проверка роли на сервере из БД пользователей.
function requireEditor(req, res, next) {
  const role = req.header('x-role');
  if (role !== 'editor' && role !== 'admin') {
    return res.status(403).json({ error: 'Недостаточно прав' });
  }
  next();
}

// Действия администратора (управление правами редакторов) — требуют роль admin.
function requireAdmin(req, res, next) {
  const role = req.header('x-role');
  if (role !== 'admin') {
    return res.status(403).json({ error: 'Доступно только администратору' });
  }
  next();
}

// --- GET /api/events — список всех событий ---
app.get('/api/events', async (req, res) => {
  try {
    const clientId = req.query.clientId || '';
    const events = await Event.find().sort({ date: 1, time: 1 });
    res.json(events.map((e) => e.toClient(clientId)));
  } catch (err) {
    res.status(500).json({ error: 'Не удалось загрузить события' });
  }
});

// --- POST /api/events — создать событие (editor/admin) ---
app.post('/api/events', requireEditor, async (req, res) => {
  try {
    const { title, date, time, place, type, audience, desc, link, allowPart } = req.body;
    if (!title || !date || !time) {
      return res.status(400).json({ error: 'Заполни обязательные поля' });
    }
    const event = await Event.create({
      title, date, time, place, type, audience, desc, link, allowPart: !!allowPart,
    });
    res.status(201).json(event.toClient(req.query.clientId || ''));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- PUT /api/events/:id — отредактировать событие (editor/admin) ---
app.put('/api/events/:id', requireEditor, async (req, res) => {
  try {
    const { title, date, time, place, type, audience, desc, link, allowPart } = req.body;
    if (!title || !date || !time) {
      return res.status(400).json({ error: 'Заполни обязательные поля' });
    }
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Событие не найдено' });

    event.title = title; event.date = date; event.time = time;
    event.place = place; event.type = type; event.audience = audience;
    event.desc = desc; event.link = link;

    // Если организатор снял галочку "Разрешить отмечать участие" — по ТЗ
    // счётчик должен обнулиться/исчезнуть.
    const nextAllowPart = !!allowPart;
    if (event.allowPart && !nextAllowPart) event.participantIds = [];
    event.allowPart = nextAllowPart;

    await event.save();
    res.json(event.toClient(req.query.clientId || ''));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- POST /api/events/import — массовый импорт из Excel (editor/admin) ---
app.post('/api/events/import', requireEditor, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Файл не передан' });
    const { ok, errors } = parseEventsWorkbook(req.file.buffer);
    let created = [];
    if (ok.length) created = await Event.insertMany(ok);
    res.json({
      createdCount: created.length,
      errors,
      events: created.map((e) => e.toClient(req.query.clientId || '')),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- POST /api/events/:id/toggle — записаться / отписаться ---
app.post('/api/events/:id/toggle', async (req, res) => {
  try {
    const { clientId } = req.body;
    if (!clientId) return res.status(400).json({ error: 'clientId обязателен' });

    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Событие не найдено' });
    if (!event.allowPart) return res.status(400).json({ error: 'У события нет счётчика участников' });

    const idx = event.participantIds.indexOf(clientId);
    if (idx === -1) event.participantIds.push(clientId);
    else event.participantIds.splice(idx, 1);

    await event.save();
    res.json(event.toClient(clientId));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- DELETE /api/events/:id — удалить событие (admin) ---
app.delete('/api/events/:id', requireEditor, async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- Управление редакторами (только для роли admin) ---
// Это реестр "кому разрешено быть редактором" — Администратор ведёт список
// вручную. Не подменяет полноценную авторизацию (см. README).
app.get('/api/editors', requireAdmin, async (req, res) => {
  try {
    const editors = await Editor.find().sort({ createdAt: -1 });
    res.json(editors.map((e) => e.toClient()));
  } catch (err) {
    res.status(500).json({ error: 'Не удалось загрузить список редакторов' });
  }
});

app.post('/api/editors', requireAdmin, async (req, res) => {
  try {
    const { name, note } = req.body;
    if (!name) return res.status(400).json({ error: 'Укажи имя редактора' });
    const editor = await Editor.create({ name, note: note || '' });
    res.status(201).json(editor.toClient());
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/editors/:id', requireAdmin, async (req, res) => {
  try {
    await Editor.findByIdAndDelete(req.params.id);
    res.status(204).end();
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`[server] запущен на http://localhost:${PORT}`);
});
