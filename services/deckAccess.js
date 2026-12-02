/**
 * Regras de acesso aos decks NO SERVIDOR (quem manda é o banco, não a tela).
 *
 * Modelo do banco (migration 004), em study_items com type = 'deck':
 *   deck_origin : 'community' | 'system'
 *   access_tier : 'free' | 'vip1' | 'vip2'   (comunidade é sempre 'free')
 *   is_public   : na comunidade, false = privado (só o dono) / true = compartilhado
 *
 * A tela (public/javascripts/decks.js) fala em "visibility". Este arquivo traduz:
 *   community + !is_public -> private
 *   community +  is_public -> public
 *   system + free/vip1/vip2 -> system_free / system_vip1 / system_vip2
 *
 * Perfis (perfis.slug): free < vip1 < vip2 ; admin à parte.
 */

const NIVEL = { free: 0, vip1: 1, vip2: 2, admin: 99 };
const TIER_NIVEL = { free: 0, vip1: 1, vip2: 2 };
const NIVEIS_CEFR = ['DF', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

// "Admin vê tudo": vê tudo que é público/do sistema. Decks PRIVADOS de outras
// pessoas seguem escondidos (privacidade). Mude para true se quiser ver também.
const ADMIN_VE_PRIVADOS = false;

function nivelDe(perfil) {
    const bruto = String(perfil || 'free').toLowerCase().replace(/[\s_-]/g, '');
    return Object.prototype.hasOwnProperty.call(NIVEL, bruto) ? NIVEL[bruto] : 0;
}

const ehAdmin = (perfil) => nivelDe(perfil) >= NIVEL.admin;

/** Visibilidade da tela -> colunas do banco. Devolve null se for inválida. */
function visibilidadeParaColunas(visibility) {
    switch (visibility) {
        case 'private':     return { deck_origin: 'community', access_tier: 'free', is_public: false };
        case 'public':      return { deck_origin: 'community', access_tier: 'free', is_public: true };
        case 'system_free': return { deck_origin: 'system', access_tier: 'free', is_public: false };
        case 'system_vip1': return { deck_origin: 'system', access_tier: 'vip1', is_public: false };
        case 'system_vip2': return { deck_origin: 'system', access_tier: 'vip2', is_public: false };
        default:            return null; // inclui system_promotional (ainda sem suporte no banco)
    }
}

/** Colunas do banco -> visibilidade da tela. */
function colunasParaVisibilidade(row) {
    if (row.deck_origin === 'system') return `system_${row.access_tier}`;
    return row.is_public ? 'public' : 'private';
}

/**
 * Trecho SQL (WHERE) com tudo que o usuário pode ver. `d` = alias de study_items,
 * $1 = id do usuário, $2 = nível numérico do perfil,
 * $3 = true quando o admin também deve ver decks privados de outros.
 */
const SQL_PODE_VER = `
    d.type = 'deck' AND (
        d.user_id = $1
        OR $3::boolean
        OR (d.deck_origin = 'community' AND d.is_public = true)
        OR (d.deck_origin = 'system' AND (
              CASE d.access_tier WHEN 'free' THEN 0 WHEN 'vip1' THEN 1 WHEN 'vip2' THEN 2 END
           ) <= LEAST($2, 2))
    )`;

const COLUNAS_DECK = `
    d.id, d.user_id, d.title, d.content, d.metadata, d.language_level,
    d.is_public, d.deck_origin, d.access_tier,
    u.name AS owner_name,
    (SELECT COUNT(*) FROM study_items c
      WHERE c.parent_id = d.id AND c.type = 'flashcard') AS card_count`;

/** Linha do banco -> objeto que a tela usa. */
function paraTela(row, user) {
    const dono = Number(row.user_id) === Number(user.id);
    const sistema = row.deck_origin === 'system';
    return {
        id: row.id,
        name: row.title,
        description: row.content || '',
        color: (row.metadata && row.metadata.color) || '#5b6cff',
        level: row.language_level || 'DF',
        visibility: colunasParaVisibilidade(row),
        ownerName: sistema ? 'Sistema' : (dono ? 'Você' : row.owner_name),
        isMine: dono,
        canEdit: dono || ehAdmin(user.perfil),
        cardCount: Number(row.card_count) || 0
    };
}

function paramsVisao(user) {
    const admin = ehAdmin(user.perfil);
    return [user.id, admin ? 2 : nivelDe(user.perfil), admin && ADMIN_VE_PRIVADOS];
}

/** Busca UM deck já respeitando a regra de visibilidade (null se não pode ver). */
async function buscarDeckVisivel(db, user, deckId) {
    const id = Number(deckId);
    if (!Number.isInteger(id)) return null;
    const res = await db.query(
        `SELECT ${COLUNAS_DECK}
           FROM study_items d JOIN users u ON u.id = d.user_id
          WHERE d.id = $4 AND ${SQL_PODE_VER}`,
        [...paramsVisao(user), id]
    );
    return res.rows[0] || null;
}

/** Lista todos os decks visíveis para o usuário. */
async function listarDecks(db, user) {
    const res = await db.query(
        `SELECT ${COLUNAS_DECK}
           FROM study_items d JOIN users u ON u.id = d.user_id
          WHERE ${SQL_PODE_VER}
          ORDER BY d.title`,
        paramsVisao(user)
    );
    return res.rows.map((r) => paraTela(r, user));
}

const podeEditar = (user, row) =>
    Number(row.user_id) === Number(user.id) || ehAdmin(user.perfil);

/** Só o admin cria/muda decks do sistema. */
const podeDefinirVisibilidade = (user, visibility) =>
    visibility.startsWith('system_') ? ehAdmin(user.perfil) : true;

module.exports = {
    NIVEL, NIVEIS_CEFR, ADMIN_VE_PRIVADOS,
    nivelDe, ehAdmin,
    visibilidadeParaColunas, colunasParaVisibilidade,
    listarDecks, buscarDeckVisivel, paraTela,
    podeEditar, podeDefinirVisibilidade
};
