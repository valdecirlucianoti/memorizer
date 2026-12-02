const express = require('express');
const db = require('../config/database');
const {
    NIVEIS_CEFR,
    visibilidadeParaColunas,
    buscarDeckVisivel,
    paraTela,
    podeEditar,
    podeDefinirVisibilidade
} = require('../services/deckAccess');

/*
    API de decks, montada em /api/decks (veja routes/api.js, que já exige login).
    Regra de ouro: toda rota passa por buscarDeckVisivel / podeEditar. A tela só esconde botões;
    quem barra de verdade é o servidor.
*/
const router = express.Router();

const usuario = (req) => ({ id: req.session.user.id, perfil: req.session.user.perfil });

// Lê e valida o corpo de criar/editar deck. Devolve { erro } ou { dados }.
function lerDeck(body, user) {
    const title = body.name ? String(body.name).trim() : '';
    const content = body.description ? String(body.description).trim() : '';
    const color = body.color || '#5b6cff';
    const level = body.level || 'DF';
    const visibility = body.visibility || 'private';

    if (!title) return { erro: 'Informe o título do deck.' };
    if (title.length > 100) return { erro: 'O título deve ter no máximo 100 caracteres.' };
    if (content.length > 500) return { erro: 'A descrição deve ter no máximo 500 caracteres.' };
    if (typeof color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(color)) return { erro: 'Cor inválida.' };
    if (!NIVEIS_CEFR.includes(level)) return { erro: 'Nível inválido.' };

    const colunas = visibilidadeParaColunas(visibility);
    if (!colunas) return { erro: 'Visibilidade inválida ou ainda não disponível.' };
    if (!podeDefinirVisibilidade(user, visibility)) {
        return { erro: 'Só o administrador cria ou altera conteúdo do sistema.' };
    }

    return { dados: { title, content, color, level, colunas } };
}

// Criar deck
router.post('/', async (req, res) => {
    try {
        const user = usuario(req);
        const { erro, dados } = lerDeck(req.body, user);
        if (erro) return res.status(400).json({ erro });

        const { title, content, color, level, colunas } = dados;
        const ins = await db.query(`
            INSERT INTO study_items
                (user_id, type, title, content, metadata, language_level, deck_origin, access_tier, is_public)
            VALUES ($1, 'deck', $2, $3, $4, $5, $6, $7, $8)
            RETURNING id
        `, [user.id, title, content, JSON.stringify({ color }), level,
            colunas.deck_origin, colunas.access_tier, colunas.is_public]);

        const deck = await buscarDeckVisivel(db, user, ins.rows[0].id);
        return res.status(201).json(paraTela(deck, user));
    } catch (e) {
        console.error('Erro em POST /api/decks:', e);
        return res.status(500).json({ erro: 'Erro ao criar deck.' });
    }
});

// Editar informações do deck
router.put('/:deckId', async (req, res) => {
    try {
        const user = usuario(req);
        const atual = await buscarDeckVisivel(db, user, req.params.deckId);
        if (!atual) return res.status(404).json({ erro: 'Deck não encontrado.' });
        if (!podeEditar(user, atual)) return res.status(403).json({ erro: 'Você não pode editar este deck.' });

        const { erro, dados } = lerDeck(req.body, user);
        if (erro) return res.status(400).json({ erro });

        const { title, content, color, level, colunas } = dados;
        await db.query(`
            UPDATE study_items
               SET title = $1, content = $2, metadata = metadata || $3::jsonb,
                   language_level = $4, deck_origin = $5, access_tier = $6, is_public = $7
             WHERE id = $8 AND type = 'deck'
        `, [title, content, JSON.stringify({ color }), level,
            colunas.deck_origin, colunas.access_tier, colunas.is_public, atual.id]);

        const novo = await buscarDeckVisivel(db, user, atual.id);
        return res.json(paraTela(novo, user));
    } catch (e) {
        console.error('Erro em PUT /api/decks/:id:', e);
        return res.status(500).json({ erro: 'Erro ao salvar deck.' });
    }
});

// Excluir deck (os cartões saem junto: ON DELETE CASCADE)
router.delete('/:deckId', async (req, res) => {
    try {
        const user = usuario(req);
        const atual = await buscarDeckVisivel(db, user, req.params.deckId);
        if (!atual) return res.status(404).json({ erro: 'Deck não encontrado.' });
        if (!podeEditar(user, atual)) return res.status(403).json({ erro: 'Você não pode excluir este deck.' });

        await db.query("DELETE FROM study_items WHERE id = $1 AND type = 'deck'", [atual.id]);
        return res.sendStatus(204);
    } catch (e) {
        console.error('Erro em DELETE /api/decks/:id:', e);
        return res.status(500).json({ erro: 'Erro ao excluir deck.' });
    }
});

// Cartões -------------------------------------------------------------------

function lerCartao(body) {
    const front = body.front ? String(body.front).trim() : '';
    const back = body.back ? String(body.back).trim() : '';
    if (!front || !back) return { erro: 'Informe a frente e o verso do cartão.' };
    if (front.length > 300 || back.length > 300) return { erro: 'Frente e verso aceitam até 300 caracteres.' };
    return { front, back };
}

// Quem pode ver o deck pode ver os cartões
router.get('/:deckId/cartoes', async (req, res) => {
    try {
        const user = usuario(req);
        const deck = await buscarDeckVisivel(db, user, req.params.deckId);
        if (!deck) return res.status(404).json({ erro: 'Deck não encontrado.' });

        const r = await db.query(`
            SELECT id, title AS front, content AS back
              FROM study_items
             WHERE parent_id = $1 AND type = 'flashcard'
             ORDER BY id
        `, [deck.id]);
        return res.json(r.rows);
    } catch (e) {
        console.error('Erro em GET cartoes:', e);
        return res.status(500).json({ erro: 'Erro ao carregar cartões.' });
    }
});

router.post('/:deckId/cartoes', async (req, res) => {
    try {
        const user = usuario(req);
        const deck = await buscarDeckVisivel(db, user, req.params.deckId);
        if (!deck) return res.status(404).json({ erro: 'Deck não encontrado.' });
        if (!podeEditar(user, deck)) return res.status(403).json({ erro: 'Você não pode editar este deck.' });

        const { erro, front, back } = lerCartao(req.body);
        if (erro) return res.status(400).json({ erro });

        // O cartão pertence ao dono do deck (importa quando o admin edita deck de outro)
        const r = await db.query(`
            INSERT INTO study_items (user_id, parent_id, type, title, content)
            VALUES ($1, $2, 'flashcard', $3, $4)
            RETURNING id, title AS front, content AS back
        `, [deck.user_id, deck.id, front, back]);
        return res.status(201).json(r.rows[0]);
    } catch (e) {
        console.error('Erro em POST cartoes:', e);
        return res.status(500).json({ erro: 'Erro ao salvar cartão.' });
    }
});

router.put('/:deckId/cartoes/:cardId', async (req, res) => {
    try {
        const user = usuario(req);
        const deck = await buscarDeckVisivel(db, user, req.params.deckId);
        if (!deck) return res.status(404).json({ erro: 'Deck não encontrado.' });
        if (!podeEditar(user, deck)) return res.status(403).json({ erro: 'Você não pode editar este deck.' });

        const { erro, front, back } = lerCartao(req.body);
        if (erro) return res.status(400).json({ erro });

        const r = await db.query(`
            UPDATE study_items SET title = $1, content = $2
             WHERE id = $3 AND parent_id = $4 AND type = 'flashcard'
         RETURNING id, title AS front, content AS back
        `, [front, back, Number(req.params.cardId), deck.id]);
        if (!r.rows[0]) return res.status(404).json({ erro: 'Cartão não encontrado.' });
        return res.json(r.rows[0]);
    } catch (e) {
        console.error('Erro em PUT cartoes:', e);
        return res.status(500).json({ erro: 'Erro ao salvar cartão.' });
    }
});

router.delete('/:deckId/cartoes/:cardId', async (req, res) => {
    try {
        const user = usuario(req);
        const deck = await buscarDeckVisivel(db, user, req.params.deckId);
        if (!deck) return res.status(404).json({ erro: 'Deck não encontrado.' });
        if (!podeEditar(user, deck)) return res.status(403).json({ erro: 'Você não pode editar este deck.' });

        const r = await db.query(
            "DELETE FROM study_items WHERE id = $1 AND parent_id = $2 AND type = 'flashcard'",
            [Number(req.params.cardId), deck.id]
        );
        if (!r.rowCount) return res.status(404).json({ erro: 'Cartão não encontrado.' });
        return res.sendStatus(204);
    } catch (e) {
        console.error('Erro em DELETE cartoes:', e);
        return res.status(500).json({ erro: 'Erro ao excluir cartão.' });
    }
});

module.exports = router;
