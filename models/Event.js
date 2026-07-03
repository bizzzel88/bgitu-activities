const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 60 },
    date: { type: String, required: true },   // 'YYYY-MM-DD'
    time: { type: String, required: true },   // 'HH:MM'
    place: { type: String, default: '' },
    type: {
      type: String,
      required: true,
      enum: ['lecture', 'hackathon', 'sport', 'contest', 'career', 'culture'],
    },
    audience: { type: String, required: true },
    desc: { type: String, default: '', maxlength: 200 },
    link: { type: String, default: '' },
    allowPart: { type: Boolean, default: false },
    // id-шники клиентов (браузеров), нажавших "Участвую"
    participantIds: { type: [String], default: [] },
  },
  { timestamps: true }
);

// Приводим документ к формату, который ждёт фронтенд
EventSchema.methods.toClient = function (clientId) {
  return {
    id: this._id.toString(),
    title: this.title,
    date: this.date,
    time: this.time,
    place: this.place,
    type: this.type,
    audience: this.audience,
    desc: this.desc,
    link: this.link,
    allowPart: this.allowPart,
    parts: this.participantIds.length,
    joined: clientId ? this.participantIds.includes(clientId) : false,
  };
};

module.exports = mongoose.model('Event', EventSchema);
