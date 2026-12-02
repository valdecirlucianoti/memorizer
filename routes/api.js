const express = require('express');
const db = require('../config/database');
const { requireAuth, requirePerfil } = require('../utils/middleware');
const { sintetizar } = require('../services/tts');
const router = express.Router();

/*
    Todas as rotas abaixo exigem que o usuário esteja autenticado na sessão.
    Se não estiver logado, o middleware devolve HTTP 401 em JSON.
*/
router.use(requireAuth);

router.post('/eventos', async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { tipo, delta, modo, motivo, payload } = req.body;

        if (!tipo) {
            return res.status(400).json({ erro: 'Informe o tipo do evento.' });
        }

        await db.query(`
            INSERT INTO events (user_id, event_type, points_delta, metadata)
            VALUES ($1, $2, $3, $4)
        `, [
            userId, 
            tipo, 
            delta || 0, 
            JSON.stringify({ modo, motivo, ...(payload || {}) })
        ]);

        // Se o evento é de sessão, cria uma study_session
        if (modo === 'flashcards' || modo === 'words') {
            await db.query(`
                INSERT INTO study_sessions (user_id, method_id, score, metadata)
                SELECT $1, lm.id, $2, $3
                FROM learning_methods lm
                WHERE lm.slug = $4
            `, [userId, delta || 0, JSON.stringify({ motivo }), modo]);
        }

        return res.sendStatus(204);
    } catch (erro) {
        console.error('Erro em POST /api/eventos:', erro);
        return res.status(500).json({ erro: 'Erro ao registrar evento.' });
    }
});

router.get('/tts', async (req, res) => {
  const texto = String(req.query.text || '').trim();
  if (!texto || texto.length > 300) {
    return res.status(400).json({ erro: 'Texto inválido (máx. 300 caracteres).' });
  }
  try {
    const audio = await sintetizar(texto, req.query.lento === '1' ? 1.4 : 1);
    res.set({ 'Content-Type': 'audio/wav', 'Cache-Control': 'private, max-age=86400' });
    res.send(audio);
  } catch (e) {
    console.error('TTS:', e);
    res.status(500).json({ erro: 'Não consegui gerar o áudio.' });
  }
});

// Decks e cartões: veja routes/decks.js (regras de acesso por perfil)
router.use('/decks', require('./decks'));

// validarPalavra() em views/palavras.ejs
// Resposta esperada: { ok: true, palavra } ou { ok: false, motivo }
router.get('/palavras/validar', async (req, res) => {
    try {
        const letra = req.query.letra ? String(req.query.letra).trim().toLowerCase() : '';
        const q = req.query.q ? String(req.query.q).trim().toLowerCase() : '';

        if (!letra || !q) {
            return res.status(400).json({ ok: false, motivo: 'Informe a letra e a palavra.' });
        }

        // TODO: consultar o dicionário no banco ou serviço
        return res.json({ ok: true, palavra: q });
    } catch (erro) {
        console.error('Erro em GET /api/palavras/validar:', erro);
        return res.status(500).json({ ok: false, motivo: 'Erro ao validar palavra.' });
    }
});

// salvarPartida() em views/palavras.ejs
router.post('/palavras/partidas', async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { pontuacao, acertos, duracaoMs } = req.body;

        // TODO: gravar a rodada e atualizar o recorde do usuário `userId` no banco
        // await db.query(
        //     'INSERT INTO partidas_palavras (user_id, pontuacao, acertos, duracao_ms) VALUES ($1, $2, $3, $4)',
        //     [userId, pontuacao || 0, acertos || 0, duracaoMs || 0]
        // );

        return res.sendStatus(204);
    } catch (erro) {
        console.error('Erro em POST /api/palavras/partidas:', erro);
        return res.status(500).json({ erro: 'Erro ao salvar partida.' });
    }
});

/*
    Exemplo de rota futura exclusiva para perfis com acesso a módulos extras
    (ex.: VIP 2, promocionais liberados ou Master Admin).
*/
router.get('/treinos-avancados', requirePerfil('vip2'), (req, res) => {
    return res.json({
        ok: true,
        perfil: req.session.user.perfil,
        modulos: ['simulacao-rapida', 'revisao-espacada-intensiva']
    });
});

module.exports = router;