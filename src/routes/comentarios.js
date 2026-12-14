const crypto = require('crypto');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { body, param } = require('express-validator');
const articles = require('../../articles');
const Comentario = require('../models/Comentario');
const connectDB = require('../middleware/connectDB');
const validate = require('../middleware/validate');
const { getSession, isAdmin, requireSameOrigin } = require('../middleware/auth');

const router = express.Router();
const articleSlugs = articles.map(article => article.slug);
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições de escrita. Tente novamente em alguns minutos.' }
});
router.get('/:slug',
  param('slug').isIn(articleSlugs).withMessage('Artigo não encontrado.'),
  validate,
  connectDB,
  async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
    const filter = { slug: req.params.slug };
    const session = getSession(req);

    try {
      const [comments, total] = await Promise.all([
        Comentario.find(filter)
          .sort({ data: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .select('slug nome texto data usuarioId')
          .lean(),
        Comentario.countDocuments(filter)
      ]);

      res.json({
        comments: comments.map(comment => ({
          _id: comment._id,
          slug: comment.slug,
          nome: comment.nome,
          texto: comment.texto,
          data: comment.data,
          isOwner: Boolean(
            session?.role === 'user'
            && comment.usuarioId
            && String(comment.usuarioId) === session.userId
          )
        })),
        paginacao: { page, limit, total, pages: Math.ceil(total / limit) }
      });
    } catch (error) {
      console.error('Erro ao listar comentários:', error.message);
      res.status(500).json({ error: 'Não foi possível carregar os comentários.' });
    }
  }
);

router.post('/:slug',
  param('slug').isIn(articleSlugs).withMessage('Artigo não encontrado.'),
  body('nome').optional()
    .trim()
    .notEmpty().withMessage('Informe seu nome.')
    .isLength({ max: 100 }).withMessage('O nome deve ter até 100 caracteres.'),
  body('texto')
    .trim()
    .notEmpty().withMessage('Escreva um comentário.')
    .isLength({ max: 2000 }).withMessage('O comentário deve ter até 2000 caracteres.'),
  requireSameOrigin,
  validate,
  writeLimiter,
  connectDB,
  async (req, res) => {
    try {
      const session = getSession(req);
      const isAccount = session?.role === 'user';
      const isAdminAccount = session?.role === 'admin';
      const nome = isAccount || isAdminAccount
        ? session.name
        : req.body.nome?.trim();
      if (!nome) {
        return res.status(400).json({ error: 'Informe seu nome para comentar como visitante.' });
      }

      const autorToken = isAccount || isAdminAccount ? '' : crypto.randomUUID();
      const comment = await Comentario.create({
        slug: req.params.slug,
        nome,
        texto: req.body.texto,
        usuarioId: isAccount ? session.userId : null,
        autorToken
      });

      res.status(201).json({
        comment: {
          _id: comment._id,
          slug: comment.slug,
          nome: comment.nome,
          texto: comment.texto,
          data: comment.data,
          isOwner: Boolean(isAccount || isAdminAccount)
        },
        autorToken
      });
    } catch (error) {
      console.error('Erro ao criar comentário:', error.message);
      res.status(500).json({ error: 'Não foi possível publicar o comentário.' });
    }
  }
);

router.delete('/:id',
  param('id').isMongoId().withMessage('Identificador de comentário inválido.'),
  requireSameOrigin,
  validate,
  writeLimiter,
  connectDB,
  async (req, res) => {
    try {
      const comment = await Comentario.findById(req.params.id).select('+autorToken');
      if (!comment) {
        return res.status(404).json({ error: 'Comentário não encontrado.' });
      }

      const session = getSession(req);
      const isOwner = session?.role === 'user'
        && comment.usuarioId
        && String(comment.usuarioId) === session.userId;
      if (!isAdmin(req) && !isOwner) {
        const authorToken = req.get('x-autor-token');
        if (!authorToken) {
          return res.status(401).json({ error: 'Token do autor necessário para remover.' });
        }
        if (!comment.autorToken || authorToken !== comment.autorToken) {
          return res.status(403).json({ error: 'Você não pode remover este comentário.' });
        }
      }

      await comment.deleteOne();
      res.json({ message: 'Comentário removido.' });
    } catch (error) {
      console.error('Erro ao remover comentário:', error.message);
      res.status(500).json({ error: 'Não foi possível remover o comentário.' });
    }
  }
);

module.exports = router;
