const mongoose = require('mongoose');

// Простой реестр редакторов, которым администратор выдал права.
// Это НЕ система логина — просто список "кто имеет право быть редактором",
// который администратор ведёт вручную (см. README про ограничения ролей).
const EditorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    note: { type: String, default: '', maxlength: 200 }, // например, кафедра/должность/контакт
  },
  { timestamps: true }
);

EditorSchema.methods.toClient = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    note: this.note,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('Editor', EditorSchema);
