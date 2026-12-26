const path = require('path');
const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const mongoose = require('mongoose');
const authRouter = require('./src/routes/auth');
const commentsRouter = require('./src/routes/comentarios');

const app = express();

app.set('trust proxy', process.env.VERCEL ? 1 : false);
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições à API. Tente novamente em alguns minutos.' }
}));
app.use(express.json({ limit: '16kb' }));
app.use('/api/auth', authRouter);
app.use('/api/comentarios', commentsRouter);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

app.get('/inicio', (req, res) => {
  res.redirect(301, '/');
});

app.get(['/escritorio', '/atuacao', '/contato'], (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get(['/termos-de-uso', '/politica-de-privacidade'], (req, res) => {
  res.sendFile(path.join(__dirname, `${req.path.slice(1)}.html`));
});

app.get('/artigos', (req, res) => {
  if (typeof req.query.slug === 'string' && req.query.slug) {
    return res.sendFile(path.join(__dirname, 'artigos.html'));
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get(['/artigos/:slug', '/api/artigos/:slug'], (req, res) => {
  res.sendFile(path.join(__dirname, 'artigos.html'));
});

app.get(['/login', '/admin'], (req, res) => {
  res.sendFile(path.join(__dirname, `${req.path.slice(1)}.html`));
});

app.get('/publicacoes', (req, res) => {
  const slug = req.query.slug;
  if (typeof slug === 'string' && slug) {
    return res.redirect(301, `/artigos/${encodeURIComponent(slug)}`);
  }
  res.redirect(301, '/artigos');
});

app.get('/publicacoes/:slug', (req, res) => {
  res.redirect(301, `/artigos/${encodeURIComponent(req.params.slug)}`);
});

app.use(express.static(__dirname, {
  dotfiles: 'ignore',
  index: 'index.html',
  extensions: ['html']
}));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Rota não encontrada.' });
  }
  res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

module.exports = app;
