const mongoose = require('mongoose');

const comentarioSchema = new mongoose.Schema({
  slug: {
    type: String,
    required: true,
    index: true
  },
  nome: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  texto: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  data: {
    type: Date,
    default: Date.now
  },
  usuarioId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    default: null,
    index: true
  },
  autorToken: {
    type: String,
    default: '',
    select: false
  }
});

comentarioSchema.index({ slug: 1, data: -1 });

module.exports = mongoose.model('Comentario', comentarioSchema);
