const crypto = require('crypto');
const { promisify } = require('util');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { body } = require('express-validator');
const Usuario = require('../models/Usuario');
const connectDatabase = require('../config/database');
const connectDB = require('../middleware/connectDB');
const validate = require('../middleware/validate');
const {
  clearSession,
  getSession,
  isAdminConfigured,
  isSessionConfigured,
  issueSession,
  requireSameOrigin,
  secureCompare
} = require('../middleware/auth');

const router = express.Router();
const scrypt = promisify(crypto.scrypt);
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de login. Tente novamente em alguns minutos.' }
});
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de cadastro. Tente novamente mais tarde.' }
});

function accountResponse(session) {
  return { name: session.name, email: session.email, role: session.role };
}

function requireSessionConfiguration(req, res, next) {
  if (!isSessionConfigured()) {
    return res.status(503).json({ error: 'O acesso por conta ainda não foi configurado.' });
  }
  next();
}

function authenticateAdmin(req, res, next) {
  if (isAdminConfigured()) {
    const email = req.body.email.trim().toLowerCase();
    const expectedEmail = process.env.ADMIN_EMAIL.trim().toLowerCase();
    const emailMatches = secureCompare(email, expectedEmail);
    const passwordMatches = secureCompare(req.body.password, process.env.ADMIN_PASSWORD);
    if (emailMatches && !passwordMatches) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }
    if (emailMatches) {
      const session = {
        role: 'admin',
        email: expectedEmail,
        name: 'Administrador'
      };
      issueSession(res, session);
      return res.json({ authenticated: true, account: accountResponse(session) });
    }
  }
  next();
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64);
  return { salt, hash: hash.toString('hex') };
}

async function verifyPassword(password, user) {
  const actualHash = await scrypt(password, user?.passwordSalt || 'account-login-fallback-salt', 64);
  const expectedHash = user ? Buffer.from(user.passwordHash, 'hex') : Buffer.alloc(64);
  const passwordMatches = actualHash.length === expectedHash.length
    && crypto.timingSafeEqual(actualHash, expectedHash);
  return Boolean(user && passwordMatches);
}

router.get('/session', async (req, res) => {
  const session = getSession(req);
  if (!session) {
    return res.json({ authenticated: false, account: null });
  }
  if (!session.userId) {
    return res.json({ authenticated: true, account: accountResponse(session) });
  }

  try {
    await connectDatabase();
    const user = await Usuario.findById(session.userId);
    if (!user) {
      clearSession(res);
      return res.json({ authenticated: false, account: null });
    }

    const refreshedSession = {
      role: user.role === 'admin' ? 'admin' : 'user',
      userId: user._id.toString(),
      email: user.email,
      name: user.nome
    };
    issueSession(res, refreshedSession);
    return res.json({
      authenticated: true,
      account: accountResponse(refreshedSession)
    });
  } catch (error) {
    console.error('Erro ao verificar a conta:', error.message);
    return res.status(503).json({ error: 'Não foi possível verificar a conta.' });
  }
});

router.post('/register',
  requireSameOrigin,
  registrationLimiter,
  body('name').trim().notEmpty().withMessage('Informe seu nome.')
    .isLength({ max: 100 }).withMessage('O nome deve ter até 100 caracteres.'),
  body('email').trim().isEmail().withMessage('Informe um e-mail válido.')
    .isLength({ max: 254 }).withMessage('O e-mail deve ter até 254 caracteres.'),
  body('password').isString().isLength({ min: 8, max: 128 })
    .withMessage('A senha deve ter entre 8 e 128 caracteres.'),
  validate,
  requireSessionConfiguration,
  connectDB,
  async (req, res) => {
    try {
      const email = req.body.email.trim().toLowerCase();
      const reservedAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      if (reservedAdminEmail && email === reservedAdminEmail) {
        return res.status(409).json({ error: 'Este e-mail está reservado para a administração.' });
      }

      const { salt, hash } = await hashPassword(req.body.password);
      const user = await Usuario.create({
        nome: req.body.name,
        email,
        passwordSalt: salt,
        passwordHash: hash
      });
      const session = {
        role: user.role === 'admin' ? 'admin' : 'user',
        userId: user._id.toString(),
        email: user.email,
        name: user.nome
      };
      issueSession(res, session);
      res.status(201).json({ authenticated: true, account: accountResponse(session) });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ error: 'Este e-mail já possui uma conta.' });
      }
      console.error('Erro ao criar conta:', error.message);
      res.status(500).json({ error: 'Não foi possível criar a conta.' });
    }
  }
);

router.post('/login',
  requireSameOrigin,
  loginLimiter,
  body('email').trim().isEmail().withMessage('Informe um e-mail válido.')
    .isLength({ max: 254 }).withMessage('O e-mail deve ter até 254 caracteres.'),
  body('password').isString().isLength({ min: 8, max: 128 })
    .withMessage('A senha deve ter entre 8 e 128 caracteres.'),
  validate,
  requireSessionConfiguration,
  authenticateAdmin,
  connectDB,
  async (req, res) => {
    try {
      const user = await Usuario.findOne({
        email: req.body.email.trim().toLowerCase()
      }).select('+passwordHash +passwordSalt');
      if (!user || !(await verifyPassword(req.body.password, user))) {
        return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
      }
      const session = {
        role: 'user',
        userId: user._id.toString(),
        email: user.email,
        name: user.nome
      };
      issueSession(res, session);
      res.json({ authenticated: true, account: accountResponse(session) });
    } catch (error) {
      console.error('Erro ao entrar na conta:', error.message);
      res.status(500).json({ error: 'Não foi possível entrar na conta.' });
    }
  }
);

router.post('/logout', requireSameOrigin, (req, res) => {
  clearSession(res);
  res.json({ authenticated: false, account: null });
});

module.exports = router;
