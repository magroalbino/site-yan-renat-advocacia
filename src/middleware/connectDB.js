const connectDatabase = require('../config/database');

async function connectDB(req, res, next) {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    console.error('Erro ao conectar ao MongoDB:', error.message);
    res.status(503).json({ error: 'Comentários indisponíveis no momento.' });
  }
}

module.exports = connectDB;
