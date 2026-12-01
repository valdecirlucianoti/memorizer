/**
 * Regras de acesso aos decks, por perfil.
 *
 * O filtro da tela é só conveniência: quem manda é o servidor. Use estas funções
 * em TODA rota que lê ou altera deck/cartão (inclusive as que você já tem).
 *
 * Perfis esperados em user.profile: 'admin', 'free', 'vip1', 'vip2'
 * (aceita também 'vip 1', 'vip_2', 'VIP2'...). Perfil desconhecido = free.
 *
 * Visibilidades do deck: private, public, system_free, system_vip1,
 * system_vip2, system_promotional.
 */

const NIVEL = { free: 0, vip1: 1, vip2: 2, admin: 99 };

const VISIBILIDADES = ['private', 'public', 'system_free', 'system_vip1', 'system_vip2', 'system_promotional'];
const VISIBILIDADES_SISTEMA = VISIBILIDADES.filter((v) => v.startsWith('system_'));
const NIVEIS_CEFR = ['DF', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

// "O admin vê tudo": por padrão isso vale para tudo que é público ou do sistema.
// Os decks privados de OUTROS usuários continuam escondidos (privacidade).
// Mude para true se quiser que o admin também os veja.
const ADMIN_VE_PRIVADOS = false;

function nivelDe(user) {
  const bruto = String((user && user.profile) || 'free').toLowerCase().replace(/[\s_-]/g, '');
  return Object.prototype.hasOwnProperty.call(NIVEL, bruto) ? NIVEL[bruto] : 0;
}

const ehAdmin = (user) => nivelDe(user) >= NIVEL.admin;
const ehDono = (user, deck) =>
  !!user && deck.ownerId != null && String(deck.ownerId) === String(user.id);

// Promocional = "teste de sabor". Se o deck tiver janela de campanha
// (promoStartsAt / promoEndsAt), ela é respeitada; sem datas, fica sempre ativo.
function promocaoAtiva(deck, agora = new Date()) {
  const inicio = deck.promoStartsAt ? new Date(deck.promoStartsAt) : null;
  const fim = deck.promoEndsAt ? new Date(deck.promoEndsAt) : null;
  if (inicio && agora < inicio) return false;
  if (fim && agora > fim) return false;
  return true;
}

function podeVer(user, deck) {
  if (!user || !deck) return false;
  if (ehDono(user, deck)) return true;

  const nivel = nivelDe(user);

  if (nivel >= NIVEL.admin) return deck.visibility !== 'private' || ADMIN_VE_PRIVADOS;

  switch (deck.visibility) {
    case 'public':
    case 'system_free':
      return true;
    case 'system_promotional':
      return promocaoAtiva(deck);
    case 'system_vip1':
      return nivel >= NIVEL.vip1;
    case 'system_vip2':
      return nivel >= NIVEL.vip2;
    default:
      return false; // private de outra pessoa (ou valor desconhecido)
  }
}

// Editar/excluir: o dono, ou o admin em qualquer deck que ele consiga ver
// (moderação da comunidade e gestão do conteúdo do sistema).
function podeEditar(user, deck) {
  if (!podeVer(user, deck)) return false;
  return ehDono(user, deck) || ehAdmin(user);
}

// Só o admin cria/muda deck para visibilidade "system_*".
function podeDefinirVisibilidade(user, visibility) {
  if (!VISIBILIDADES.includes(visibility)) return false;
  if (VISIBILIDADES_SISTEMA.includes(visibility)) return ehAdmin(user);
  return true;
}

// Devolve uma cópia do deck com os campos que a tela usa.
function comPermissoes(user, deck) {
  return {
    ...deck,
    isMine: ehDono(user, deck),
    canEdit: podeEditar(user, deck)
  };
}

module.exports = {
  NIVEL,
  VISIBILIDADES,
  VISIBILIDADES_SISTEMA,
  NIVEIS_CEFR,
  nivelDe,
  ehAdmin,
  ehDono,
  promocaoAtiva,
  podeVer,
  podeEditar,
  podeDefinirVisibilidade,
  comPermissoes
};
