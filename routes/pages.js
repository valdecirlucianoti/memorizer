const express = require('express');
const db = require('../config/database');
const { requireAuth } = require('../utils/middleware');
const { montarStudio } = require('../utils/studioHelper');
const { listarDecks } = require('../services/deckAccess');
const router = express.Router();

/*
    Todas as telas abaixo exigem sessão autenticada.
    Se não houver usuário logado, `requireAuth` redireciona para /login.
*/
router.use(requireAuth);

router.get('/', async (req, res) => {
    try {
        const studio = await montarStudio(req.session.user.id);
        res.render('index', { studio });
    } catch (erro) {
        console.error('Erro ao montar studio:', erro);
        res.status(500).send('Erro ao carregar dados do usuário.');
    }
});

router.get('/decks', async (req, res) => {
    try {
        const user = { id: req.session.user.id, perfil: req.session.user.perfil };
        const studio = await montarStudio(user.id);
        const decks = await listarDecks(db, user);

        res.render('decks', {
            studio,
            pageData: { decks, profile: user.perfil },
            user: { profile: user.perfil }
        });
    } catch (erro) {
        console.error('Erro ao carregar biblioteca de decks:', erro);
        res.status(500).send('Erro ao carregar a biblioteca de decks.');
    }
});

router.get('/flashcards', async (req, res) => {
    try {
        const user = { id: req.session.user.id, perfil: req.session.user.perfil };
        const studio = await montarStudio(user.id);

        // Só os decks que o perfil pode ver (próprios, comunidade, sistema liberado)
        const lista = await listarDecks(db, user);
        const ids = lista.map((d) => d.id);

        const cardsRes = ids.length
            ? await db.query(
                `SELECT id, parent_id, title AS front, content AS back
                   FROM study_items
                  WHERE type = 'flashcard' AND parent_id = ANY($1::int[])
                  ORDER BY id`,
                [ids]
            )
            : { rows: [] };

        const decks = lista.map((d) => ({
            id: d.id,
            name: d.name,
            description: d.description,
            color: d.color,
            cards: cardsRes.rows
                .filter((c) => c.parent_id === d.id)
                .map((c) => ({ id: c.id, front: c.front, back: c.back }))
        }));

        // ?deck=ID vindo da biblioteca (só vale se o usuário puder ver esse deck)
        const pedido = decks.find((d) => String(d.id) === String(req.query.deck));
        const atual = pedido || decks.find((d) => d.cards.length) || decks[0];

        res.render('flashcards', {
            studio,
            pageData: { decks, currentDeckId: atual ? atual.id : null },
            user: { profile: user.perfil }
        });
    } catch (erro) {
        console.error('Erro ao carregar flashcards:', erro);
        res.status(500).send('Erro ao carregar flashcards.');
    }
});

router.get('/palavras', (req, res) => {
    res.render('palavras');
});

router.get('/ranking', (req, res) => {
    res.render('ranking');
});

router.get('/perfil', (req, res) => {
    res.redirect('/'); // TODO: tela de perfil
});

module.exports = router;