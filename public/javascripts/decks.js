(function () {
    'use strict';

    /* ======================================================
       Utilitários
    ====================================================== */

    const $ = (id) => document.getElementById(id);
    const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    const esc = (window.Studio && Studio.esc) || ((s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESCAPES[c]));
    const toast = (msg) => { if (window.Studio && Studio.toast) Studio.toast(msg); };
    const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const mesmoId = (a, b) => String(a) === String(b);
    const bs = () => window.bootstrap;

    const VIS = {
        private:            { label: 'Privado',        ico: 'i-lock',  help: 'Só você vê este deck.' },
        public:             { label: 'Comunidade',     ico: 'i-users', help: 'Qualquer usuário pode encontrar e estudar este deck de graça.' },
        system_free:        { label: 'Oficial grátis', ico: 'i-badge', help: 'Conteúdo oficial gratuito, disponível para todos os usuários.' },
        system_vip1:        { label: 'VIP 1',          ico: 'i-star',  help: 'Conteúdo oficial para assinantes VIP 1 e VIP 2.' },
        system_vip2:        { label: 'VIP 2',          ico: 'i-crown', help: 'Conteúdo oficial exclusivo para assinantes VIP 2.' },
        system_promotional: { label: 'Promocional',    ico: 'i-gift',  help: 'Conteúdo oficial liberado por tempo limitado, conforme uma campanha.' }
    };
    const TIERS = ['system_free', 'system_vip1', 'system_vip2', 'system_promotional'];
    const MAX_LINHAS = 200; // cartões desenhados de uma vez na lista do painel

    /* ======================================================
       Dados (injetados pela rota ou exemplos)
    ====================================================== */

    let injetado = null;
    try { injetado = JSON.parse($('pageData').textContent); } catch (e) { injetado = null; }

    const DEMO = !injetado;
    const ADMIN_TELA = DEMO || (injetado && injetado.profile === 'admin');
    const NIVEIS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'DF'];
    const reduzMov = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const decks = injetado ? (injetado.decks || []).slice() : demoDecks();

    function demoDecks() {
        return [
            { id: 1, name: 'Phrasal verbs para conversação', description: 'Os phrasal verbs mais usados no dia a dia, cada um com uma frase de exemplo.', color: '#5b6cff', level: 'B1', visibility: 'private', ownerName: 'Você', isMine: true, canEdit: true, cardCount: 3 },
            { id: 2, name: 'Wish e If only', description: 'Desejos e arrependimentos: I wish I could, If only I had.', color: '#12b886', level: 'B2', visibility: 'public', ownerName: 'Você', isMine: true, canEdit: true, cardCount: 2 },
            { id: 3, name: 'Inglês do dia a dia', description: 'Expressões curtas para conversar no trabalho e na rua.', color: '#f59f00', level: 'A2', visibility: 'public', ownerName: 'Marina', isMine: false, canEdit: false, cardCount: 120 },
            { id: 4, name: 'Verbos irregulares', description: 'Presente, passado e particípio dos verbos irregulares mais comuns.', color: '#e8590c', level: 'A2', visibility: 'system_free', ownerName: 'Sistema', isMine: false, canEdit: false, cardCount: 80 },
            { id: 5, name: 'Business English', description: 'Reuniões, e-mails e negociação em inglês.', color: '#7048e8', level: 'B2', visibility: 'system_vip1', ownerName: 'Sistema', isMine: false, canEdit: false, cardCount: 200 },
            { id: 6, name: 'Entrevista de emprego', description: 'Perguntas e respostas para entrevistas em inglês.', color: '#c2255c', level: 'C1', visibility: 'system_vip2', ownerName: 'Sistema', isMine: false, canEdit: false, cardCount: 150 },
            { id: 7, name: 'Teste: pronúncia com áudio', description: 'Experimente o áudio de pronúncia por tempo limitado.', color: '#1098ad', level: 'DF', visibility: 'system_promotional', ownerName: 'Sistema', isMine: false, canEdit: false, cardCount: 20 }
        ];
    }

    /* ======================================================
       API (com simulação em memória no modo de exemplo)
    ====================================================== */

    async function chamar(url, metodo, corpo) {
        const resp = await fetch(url, {
            method: metodo,
            headers: Object.assign(
                corpo ? { 'Content-Type': 'application/json' } : {},
                metodo === 'GET' ? {} : { 'x-csrf-token': obterTokenCSRF() }
            ),
            body: corpo ? JSON.stringify(corpo) : undefined
        });
        if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            throw new Error(err.erro || 'Algo deu errado. Tente novamente.');
        }
        return resp.status === 204 ? null : resp.json().catch(() => null);
    }

    const apiReal = {
        cards: (deckId) => chamar(`/api/decks/${deckId}/cartoes`, 'GET'),
        saveDeck: (dados, id) => (id ? chamar(`/api/decks/${id}`, 'PUT', dados) : chamar('/api/decks', 'POST', dados)),
        deleteDeck: (id) => chamar(`/api/decks/${id}`, 'DELETE'),
        addCard: (deckId, c) => chamar(`/api/decks/${deckId}/cartoes`, 'POST', c),
        updateCard: (deckId, cardId, c) => chamar(`/api/decks/${deckId}/cartoes/${cardId}`, 'PUT', c),
        deleteCard: (deckId, cardId) => chamar(`/api/decks/${deckId}/cartoes/${cardId}`, 'DELETE')
    };

    const cartoesDemo = {
        1: [
            { id: 'a1', front: 'get up: I get up at six every day.', back: 'levantar-se: Eu me levanto às seis todos os dias.' },
            { id: 'a2', front: 'give up: Never give up.', back: 'desistir: Nunca desista.' },
            { id: 'a3', front: 'look forward to: I look forward to seeing you.', back: 'aguardar ansiosamente: Estou ansioso para te ver.' }
        ],
        2: [
            { id: 'b1', front: 'I wish I could fly.', back: 'Eu queria poder voar.' },
            { id: 'b2', front: 'If only I had helped.', back: 'Se ao menos eu tivesse ajudado.' }
        ]
    };
    let seqDemo = 100;
    const lista = (id) => (cartoesDemo[id] = cartoesDemo[id] || []);
    const apiDemo = {
        cards: async (deckId) => lista(deckId).slice(),
        saveDeck: async (dados, id) => (id ? dados : { ...dados, id: ++seqDemo }),
        deleteDeck: async () => null,
        addCard: async (deckId, c) => { const n = { id: 'n' + (++seqDemo), ...c }; lista(deckId).push(n); return n; },
        updateCard: async (deckId, cardId, c) => c,
        deleteCard: async (deckId, cardId) => { cartoesDemo[deckId] = lista(deckId).filter((x) => !mesmoId(x.id, cardId)); return null; }
    };
    const api = DEMO ? apiDemo : apiReal;
    const comoLista = (r) => (Array.isArray(r) ? r : (r && r.cartoes) || []);

    /* ======================================================
       Lista de decks
    ====================================================== */

    const estado = { aba: 'all', busca: '', nivel: '', tier: '' };
    const abas = {
        all: () => true,
        mine: (d) => !!d.isMine,
        community: (d) => d.visibility === 'public',
        system: (d) => String(d.visibility).startsWith('system_')
    };

    // Prateleiras da aba "Todos": grátis do sistema para todo mundo, premium só para quem tem acesso
    const PRATELEIRAS = [
        { id: 'free', titulo: 'Grátis do sistema', sub: 'Decks oficiais, liberados para todo mundo',
          ico: 'i-badge', tone: 'var(--c-words)', vale: (v) => v === 'system_free', ver: 'system_free' },
        { id: 'premium', titulo: 'Premium', sub: 'Conteúdo oficial do seu plano',
          ico: 'i-crown', tone: 'var(--c-quiz)', vale: (v) => v === 'system_vip1' || v === 'system_vip2',
          ver: '', soComItens: true }
    ];

    const semFiltro = () => estado.aba === 'all' && !estado.busca && !estado.nivel && !estado.tier;
    const naPrateleira = (d) => PRATELEIRAS.some((p) => p.vale(d.visibility));
    const porNome = (a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR');
    const porNivelNome = (a, b) =>
        (NIVEIS.indexOf(a.level || 'DF') - NIVEIS.indexOf(b.level || 'DF')) || porNome(a, b);

    function filtrar() {
        const q = norm(estado.busca);
        const escondeDaGrade = semFiltro(); // as prateleiras já mostram esses decks
        return decks
            .filter((d) => abas[estado.aba](d)
                && !(escondeDaGrade && naPrateleira(d))
                && (!estado.nivel || d.level === estado.nivel)
                && (estado.aba !== 'system' || !estado.tier || d.visibility === estado.tier)
                && (!q || norm(`${d.name} ${d.description} ${d.ownerName}`).includes(q)))
            .sort((a, b) => ((b.isMine ? 1 : 0) - (a.isMine ? 1 : 0)) || porNome(a, b));
    }

    function pillVis(visibility) {
        const v = VIS[visibility] || VIS.private;
        return `<span class="lib-pill"><svg class="ic" aria-hidden="true"><use href="#${v.ico}"/></svg>${esc(v.label)}</span>`;
    }

    function autorDe(d) {
        if (String(d.visibility).startsWith('system_')) return 'Conteúdo oficial';
        if (d.isMine) return 'Criado por você';
        return d.ownerName ? `Criado por ${esc(d.ownerName)}` : 'Comunidade';
    }

    function htmlDeck(d, i, trilho) {
        const total = Number(d.cardCount) || 0;
        const nivel = d.level && d.level !== 'DF' ? `<span class="lib-pill" title="Nível CEFR">${esc(d.level)}</span>` : '';
        const estudar = total
            ? `<a class="btn btn-primary btn-sm" href="/flashcards?deck=${encodeURIComponent(d.id)}"><svg class="ic" aria-hidden="true"><use href="#i-play"/></svg> Estudar</a>`
            : `<span class="btn btn-primary btn-sm disabled" aria-disabled="true">Sem cartões</span>`;
        const gerenciar = d.canEdit
            ? `<button type="button" class="btn btn-soft btn-sm" data-act="manage" data-id="${esc(d.id)}" aria-label="Gerenciar ${esc(d.name)}">
                   <svg class="ic" aria-hidden="true"><use href="#i-pencil"/></svg></button>`
            : '';

        const cartao = `
            <article class="lib-deck s-card" style="--dot:${esc(d.color || '#5b6cff')};--i:${i}">
                <div class="lib-cover">
                    ${pillVis(d.visibility)}
                    ${nivel}
                    <span class="lib-fan" aria-hidden="true"><i></i><i></i><i></i></span>
                </div>
                <div class="lib-body">
                    <h3>${esc(d.name)}</h3>
                    <small class="lib-by">${autorDe(d)}</small>
                    <p class="lib-deck-desc">${esc(d.description || 'Sem descrição.')}</p>
                    <div class="lib-foot">
                        <span class="lib-total"><svg class="ic" aria-hidden="true"><use href="#i-cards"/></svg>${total} ${total === 1 ? 'cartão' : 'cartões'}</span>
                        <div class="lib-actions">${estudar}${gerenciar}</div>
                    </div>
                </div>
            </article>`;

        return trilho ? `<div class="lib-rail-item">${cartao}</div>` : `<div class="col">${cartao}</div>`;
    }

    function renderContagens() {
        Object.keys(abas).forEach((k) => {
            const el = document.querySelector(`[data-count="${k}"]`);
            if (el) el.textContent = decks.filter(abas[k]).length;
        });
        const oficiais = decks.filter((d) => d.visibility === 'system_free').length;
        const meus = decks.filter((d) => d.isMine).length;
        $('libSummary').textContent =
            `${decks.length} ${decks.length === 1 ? 'deck disponível' : 'decks disponíveis'} · ${meus} seus · ${oficiais} oficiais grátis`;
    }

    function renderTiers() {
        const box = $('tierChips');
        const presentes = TIERS.filter((t) => decks.some((d) => d.visibility === t));
        if (estado.tier && !presentes.includes(estado.tier)) estado.tier = '';

        if (estado.aba !== 'system' || presentes.length < 2) { box.hidden = true; box.innerHTML = ''; return; }

        const chip = (valor, rotulo) =>
            `<button type="button" class="lib-chip" data-tier="${valor}" aria-pressed="${estado.tier === valor}">${esc(rotulo)}</button>`;
        box.innerHTML = chip('', 'Todos do sistema') + presentes.map((t) => chip(t, VIS[t].label)).join('');
        box.hidden = false;
    }

    function renderPrateleiras() {
        const box = $('shelves');
        if (!semFiltro()) { box.hidden = true; box.innerHTML = ''; return; }

        const html = PRATELEIRAS.map((p) => {
            const itens = decks.filter((d) => p.vale(d.visibility)).sort(porNivelNome);
            if (!itens.length && p.soComItens) return '';

            const corpo = itens.length
                ? `<div class="lib-rail" role="list">${itens.map((d, i) => htmlDeck(d, i, true)).join('')}</div>`
                : `<div class="lib-shelf-empty">
                       <div><strong>Os decks oficiais gratuitos aparecem aqui.</strong>
                       <p>Ainda não há nenhum publicado.</p></div>
                       ${ADMIN_TELA ? '<button type="button" class="btn btn-soft btn-sm" data-act="publish-free">Publicar o primeiro</button>' : ''}
                   </div>`;

            return `
            <section class="lib-shelf" aria-labelledby="shelf-${p.id}">
                <div class="lib-shelf-head">
                    <div class="lib-shelf-title" style="--tone:${p.tone}">
                        <span class="lib-shelf-ico" aria-hidden="true"><svg class="ic"><use href="#${p.ico}"/></svg></span>
                        <div><h3 id="shelf-${p.id}">${esc(p.titulo)}</h3><small>${esc(p.sub)}</small></div>
                    </div>
                    ${itens.length ? `<button type="button" class="lib-shelf-link" data-shelf="${p.id}">Ver todos (${itens.length})</button>` : ''}
                </div>
                ${corpo}
            </section>`;
        }).join('');

        box.innerHTML = html;
        box.hidden = !html;
    }

    function renderVazio(temFiltro) {
        const box = $('libEmpty');
        let titulo, texto, acao = '';

        if (temFiltro) {
            titulo = 'Nenhum deck encontrado';
            texto = 'Nenhum deck combina com esses filtros.';
            acao = '<button type="button" class="btn btn-soft" data-act="clear">Limpar filtros</button>';
        } else if (estado.aba === 'mine') {
            titulo = 'Você ainda não criou nenhum deck';
            texto = 'Crie o primeiro e comece a adicionar cartões.';
            acao = '<button type="button" class="btn btn-primary" data-act="new">Criar meu primeiro deck</button>';
        } else if (estado.aba === 'community') {
            titulo = 'A comunidade ainda não compartilhou decks';
            texto = 'Quando alguém publicar um deck público, ele aparece aqui.';
        } else if (estado.aba === 'all') {
            titulo = 'Seus decks e os da comunidade aparecem aqui';
            texto = 'Crie um deck seu ou explore as prateleiras acima.';
            acao = '<button type="button" class="btn btn-primary" data-act="new">Criar um deck</button>';
        } else {
            titulo = 'Nenhum deck disponível';
            texto = 'Não há decks nesta categoria para o seu plano.';
        }
        box.innerHTML = `<strong>${titulo}</strong><p class="text-muted mb-0">${texto}</p>${acao}`;
    }

    function renderGrid() {
        const itens = filtrar();
        $('deckGrid').innerHTML = itens.map((d, i) => htmlDeck(d, i, false)).join('');
        $('gridTitle').textContent = semFiltro()
            ? 'Seus decks e da comunidade'
            : (estado.aba === 'system' ? 'Conteúdo do sistema' : 'Resultados');
        const vazio = !itens.length;
        $('libEmpty').hidden = !vazio;
        // Na aba "Todos", se só existem decks de prateleira, não precisa do aviso de lista vazia
        const soPrateleira = vazio && semFiltro() && decks.length > 0;
        $('gridTitle').parentElement.hidden = soPrateleira;
        if (vazio && !soPrateleira) renderVazio(!!(estado.busca || estado.nivel || estado.tier));
        else if (soPrateleira) $('libEmpty').hidden = true;
    }

    // Entrada em cascata dos cartões (só ao abrir a página e ao trocar de aba)
    let tEntrar = null;
    function entrar() {
        if (reduzMov) return;
        const raiz = $('libRoot');
        raiz.classList.add('is-entering');
        clearTimeout(tEntrar);
        tEntrar = setTimeout(() => raiz.classList.remove('is-entering'), 1300);
    }

    function renderTudo() {
        renderContagens();
        renderTiers();
        renderPrateleiras();
        renderGrid();
    }

    function irParaAba(aba) {
        estado.aba = aba;
        document.querySelectorAll('.lib-tab').forEach((b) => {
            const ativa = b.dataset.tab === aba;
            b.classList.toggle('is-active', ativa);
            b.setAttribute('aria-pressed', String(ativa));
        });
        entrar();
        renderTudo();
    }

    function limparFiltros() {
        estado.busca = ''; estado.nivel = ''; estado.tier = '';
        $('libSearch').value = ''; $('libLevel').value = '';
        renderTudo();
    }

    function rolarAteFiltros() {
        $('libToolbar').scrollIntoView({ behavior: reduzMov ? 'auto' : 'smooth', block: 'start' });
    }

    document.querySelectorAll('.lib-tab').forEach((b) => b.addEventListener('click', () => irParaAba(b.dataset.tab)));

    let tBusca = null;
    $('libSearch').addEventListener('input', (e) => {
        clearTimeout(tBusca);
        tBusca = setTimeout(() => { estado.busca = e.target.value; renderTudo(); }, 150);
    });
    $('libLevel').addEventListener('change', (e) => { estado.nivel = e.target.value; renderTudo(); });

    $('tierChips').addEventListener('click', (e) => {
        const b = e.target.closest('[data-tier]');
        if (!b) return;
        estado.tier = b.dataset.tier;
        renderTiers();
        renderGrid();
    });

    // "Gerenciar" funciona tanto na grade quanto nas prateleiras
    document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-act="manage"]');
        if (b) abrirGerenciar(b.dataset.id);
    });

    // "Ver todos" de uma prateleira -> aba Sistema já filtrada
    $('shelves').addEventListener('click', (e) => {
        const ver = e.target.closest('[data-shelf]');
        if (ver) {
            const p = PRATELEIRAS.find((x) => x.id === ver.dataset.shelf);
            estado.tier = p ? p.ver : '';
            irParaAba('system');
            rolarAteFiltros();
            return;
        }
        if (e.target.closest('[data-act="publish-free"]')) abrirFormDeck(null, { visibilidade: 'system_free' });
    });

    $('libEmpty').addEventListener('click', (e) => {
        const b = e.target.closest('[data-act]');
        if (!b) return;
        if (b.dataset.act === 'clear') limparFiltros();
        if (b.dataset.act === 'new') abrirFormDeck(null);
    });

    /* ---------- Trilha A1 (vitrine fixa) ---------- */

    const trilha = document.querySelector('.trail');
    if (trilha) {
        trilha.classList.add('js-anim');
        if ('IntersectionObserver' in window) {
            const obs = new IntersectionObserver((itens) => {
                if (itens.some((i) => i.isIntersecting)) { trilha.classList.add('is-in'); obs.disconnect(); }
            }, { threshold: 0.25 });
            obs.observe(trilha);
        } else {
            trilha.classList.add('is-in');
        }
    }

    $('trailMore').addEventListener('click', () => {
        estado.busca = ''; $('libSearch').value = '';
        estado.nivel = 'A1'; $('libLevel').value = 'A1';
        estado.tier = '';
        irParaAba('system');
        rolarAteFiltros();
    });

    /* ======================================================
       Painel lateral: criar/editar deck e gerenciar cartões.
       É uma peça só, com duas telas que trocam sem fechar.
    ====================================================== */

    const canvasEl = $('deckPanel');
    const canvas = () => bs().Offcanvas.getOrCreateInstance(canvasEl);
    let deckAberto = null;   // deck da tela "gerenciar"
    let editando = null;     // deck da tela "formulário" (null = criando)
    let visao = 'manage';    // 'manage' | 'form'
    let cartoes = [];
    let filtroCartoes = '';

    const rotuloCartoes = (n) => `${Number(n) || 0} ${Number(n) === 1 ? 'cartão' : 'cartões'}`;

    function textoAutor(d) {
        if (String(d.visibility).startsWith('system_')) return 'Conteúdo oficial';
        if (d.isMine) return 'Criado por você';
        return d.ownerName ? `Criado por ${d.ownerName}` : 'Comunidade';
    }

    // Cabeçalho colorido do painel (no formulário vira uma prévia ao vivo)
    function renderHero(o) {
        $('pnHero').style.setProperty('--dot', o.color || '#5b6cff');
        $('panelTitle').textContent = o.titulo;
        $('panelSub').textContent = o.sub || '';
        const nivel = o.nivel && o.nivel !== 'DF' ? `<span class="lib-pill">${esc(o.nivel)}</span>` : '';
        const extra = o.extra ? `<span class="lib-pill">${esc(o.extra)}</span>` : '';
        $('pnPills').innerHTML = pillVis(o.vis) + nivel + extra;
    }

    function heroDoDeck() {
        const d = deckAberto;
        renderHero({ color: d.color, titulo: d.name, sub: textoAutor(d), vis: d.visibility,
                     nivel: d.level, extra: rotuloCartoes(d.cardCount) });
    }

    function mostrarVisao(v) {
        visao = v;
        $('viewManage').hidden = v !== 'manage';
        $('deckForm').hidden = v !== 'form';
        $('pnBack').hidden = !(v === 'form' && editando);

        const ativa = v === 'form' ? $('deckForm') : $('viewManage');
        ativa.classList.remove('pn-enter');
        void ativa.offsetWidth; // reinicia a animação de entrada
        ativa.classList.add('pn-enter');
        const rolagem = ativa.querySelector('.pn-scroll');
        if (rolagem) rolagem.scrollTop = 0;
    }

    // ---------- campos do formulário ----------

    const valorVis = () => {
        const r = document.querySelector('input[name="deckVis"]:checked');
        return r ? r.value : 'private';
    };
    function definirVis(v) {
        const r = document.querySelector(`input[name="deckVis"][value="${v}"]`)
               || document.querySelector('input[name="deckVis"][value="private"]');
        if (r) r.checked = true;
    }

    function definirNivel(v) {
        const nivel = v || 'DF';
        $('deckLevel').value = nivel;
        document.querySelectorAll('#levelChips [data-level]').forEach((b) =>
            b.setAttribute('aria-pressed', String(b.dataset.level === nivel)));
    }

    function definirCor(hex) {
        const cor = String(hex || '#5b6cff').toLowerCase();
        $('deckColor').value = cor;
        let daPaleta = false;
        document.querySelectorAll('#swatches [data-color]').forEach((b) => {
            const ligada = b.dataset.color.toLowerCase() === cor;
            if (ligada) daPaleta = true;
            b.setAttribute('aria-pressed', String(ligada));
        });
        $('swatchCustom').style.setProperty('--sw', cor);
        $('swatchCustom').classList.toggle('is-active', !daPaleta);
    }

    function previaForm() {
        renderHero({
            color: $('deckColor').value,
            titulo: $('deckName').value.trim() || (editando ? 'Editar deck' : 'Novo deck'),
            sub: editando ? 'Editando as informações do deck' : 'Pré-visualização do seu deck',
            vis: valorVis(),
            nivel: $('deckLevel').value
        });
        $('deckNameCount').textContent = `${$('deckName').value.length}/100`;
        $('deckDescCount').textContent = `${$('deckDescription').value.length}/500`;
    }

    function abrirFormDeck(deck, opcoes) {
        editando = deck || null;

        $('deckFormSubmit').textContent = deck ? 'Salvar alterações' : 'Criar deck';
        $('deckFormError').textContent = '';
        ['deckName', 'deckDescription'].forEach((id) => $(id).classList.remove('is-invalid'));

        $('deckName').value = deck ? deck.name : '';
        $('deckDescription').value = deck ? deck.description || '' : '';
        definirCor(deck && deck.color ? deck.color : '#5b6cff');
        definirNivel(deck && deck.level ? deck.level : 'DF');
        definirVis(deck ? deck.visibility : ((opcoes && opcoes.visibilidade) || 'private'));

        previaForm();
        mostrarVisao('form');
        canvas().show();
        if (canvasEl.classList.contains('show')) $('deckName').focus(); // painel já aberto
    }

    // Cancelar / voltar: editando -> volta para os cartões; criando -> fecha o painel
    function sairDoForm() {
        if (editando && deckAberto) {
            editando = null;
            heroDoDeck();
            mostrarVisao('manage');
        } else {
            canvas().hide();
        }
    }

    $('btnNewDeck').addEventListener('click', () => abrirFormDeck(null));
    $('pnBack').addEventListener('click', sairDoForm);
    $('deckCancel').addEventListener('click', sairDoForm);

    ['deckName', 'deckDescription'].forEach((id) => $(id).addEventListener('input', previaForm));
    $('deckColor').addEventListener('input', () => { definirCor($('deckColor').value); previaForm(); });
    $('swatches').addEventListener('click', (e) => {
        const b = e.target.closest('[data-color]');
        if (!b) return;
        definirCor(b.dataset.color);
        previaForm();
    });
    $('levelChips').addEventListener('click', (e) => {
        const b = e.target.closest('[data-level]');
        if (!b) return;
        definirNivel(b.dataset.level);
        previaForm();
    });
    document.querySelectorAll('input[name="deckVis"]').forEach((r) => r.addEventListener('change', previaForm));

    canvasEl.addEventListener('shown.bs.offcanvas', () => { if (visao === 'form') $('deckName').focus(); });
    canvasEl.addEventListener('hidden.bs.offcanvas', () => { deckAberto = null; editando = null; });

    $('deckForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const dados = {
            name: $('deckName').value.trim(),
            description: $('deckDescription').value.trim(),
            color: $('deckColor').value,
            level: $('deckLevel').value || 'DF',
            visibility: valorVis(),
            accessLevel: $('deckAccessLevel').value
        };

        $('deckName').classList.toggle('is-invalid', !dados.name);
        $('deckDescription').classList.toggle('is-invalid', !dados.description);
        if (!dados.name || !dados.description) return;

        const btn = $('deckFormSubmit');
        const rotulo = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Salvando…';
        $('deckFormError').textContent = '';

        try {
            const salvo = await api.saveDeck(dados, editando && editando.id);

            if (editando) {
                const alvo = editando;
                Object.assign(alvo, dados, salvo || {});
                editando = null;
                deckAberto = alvo;
                renderTudo();
                heroDoDeck();
                mostrarVisao('manage');   // volta para os cartões, no mesmo painel
                toast('Alterações salvas.');
            } else {
                const alvo = Object.assign({ isMine: true, canEdit: true, cardCount: 0, ownerName: 'Você' }, dados, salvo || {});
                decks.push(alvo);
                editando = null;
                limparFiltros();
                irParaAba('mine');
                toast('Deck criado. Adicione os primeiros cartões.');
                abrirGerenciar(alvo.id);  // o mesmo painel passa para a tela de cartões
            }
        } catch (err) {
            $('deckFormError').textContent = err.message;
        } finally {
            btn.disabled = false;
            btn.textContent = rotulo;
        }
    });

    /* ---------- Gerenciar cartões ---------- */

    // Confirmação em dois cliques, sem janela extra: o botão muda e volta sozinho
    function armar(btn, texto) {
        if (btn.dataset.confirm === '1') return;
        btn._orig = btn.innerHTML;
        btn.dataset.confirm = '1';
        btn.classList.add('is-armed');
        btn.textContent = texto;
        btn._t = setTimeout(() => desarmar(btn), 3500);
    }
    function desarmar(btn) {
        clearTimeout(btn._t);
        delete btn.dataset.confirm;
        btn.classList.remove('is-armed');
        if (btn._orig != null) btn.innerHTML = btn._orig;
    }

    function cabecalhoPainel() {
        const d = deckAberto;
        heroDoDeck();
        $('manageStudy').href = `/flashcards?deck=${encodeURIComponent(d.id)}`;
        $('manageEditInfo').hidden = !d.canEdit;
        $('dangerText').textContent = `Isso apaga o deck “${d.name}” e todos os cartões dele. Não dá para desfazer.`;
        desarmar($('btnDeleteDeck'));
    }

    function htmlCartao(c) {
        return `
        <li class="mc-row" data-id="${esc(c.id)}">
            <div class="mc-text">
                <p class="mc-front">${esc(c.front)}</p>
                <p class="mc-back">${esc(c.back)}</p>
            </div>
            <div class="mc-actions">
                <button type="button" class="btn btn-sm btn-soft" data-card-act="edit" aria-label="Editar cartão"><svg class="ic" aria-hidden="true"><use href="#i-pencil"/></svg></button>
                <button type="button" class="btn btn-sm btn-soft" data-card-act="delete" aria-label="Excluir cartão"><svg class="ic" aria-hidden="true"><use href="#i-trash"/></svg></button>
            </div>
        </li>`;
    }

    function htmlCartaoEdicao(c) {
        return `
        <li class="mc-row is-editing" data-id="${esc(c.id)}">
            <div class="mc-edit">
                <textarea class="form-control form-control-sm" rows="2" maxlength="300" data-field="front" aria-label="Frente">${esc(c.front)}</textarea>
                <textarea class="form-control form-control-sm" rows="2" maxlength="300" data-field="back" aria-label="Verso">${esc(c.back)}</textarea>
                <small class="text-danger" data-error role="alert"></small>
            </div>
            <div class="mc-actions">
                <button type="button" class="btn btn-sm btn-primary" data-card-act="save">Salvar</button>
                <button type="button" class="btn btn-sm btn-soft" data-card-act="cancel">Cancelar</button>
            </div>
        </li>`;
    }

    function renderCartoes() {
        const q = norm(filtroCartoes);
        const todos = q ? cartoes.filter((c) => norm(`${c.front} ${c.back}`).includes(q)) : cartoes;
        const visiveis = todos.slice(0, MAX_LINHAS);

        $('mcTotal').textContent = cartoes.length ? `(${q ? todos.length + ' de ' : ''}${cartoes.length})` : '';

        if (!todos.length) {
            $('mcList').innerHTML = `<li class="mc-state">${cartoes.length
                ? 'Nenhum cartão encontrado.'
                : 'Este deck ainda não tem cartões. Adicione o primeiro acima.'}</li>`;
            return;
        }
        $('mcList').innerHTML = visiveis.map(htmlCartao).join('')
            + (todos.length > MAX_LINHAS
                ? `<li class="mc-state">Mostrando ${MAX_LINHAS} de ${todos.length}. Use a busca para achar os outros.</li>` : '');
    }

    function linhaDe(id) {
        return $('mcList').querySelector(`[data-id="${CSS.escape(String(id))}"]`);
    }

    function atualizarContagem() {
        deckAberto.cardCount = cartoes.length;
        if (visao === 'manage') heroDoDeck();
        renderContagens();
        renderPrateleiras();
        renderGrid();
    }

    async function abrirGerenciar(id) {
        const d = decks.find((x) => mesmoId(x.id, id));
        if (!d) return;

        deckAberto = d;
        cartoes = [];
        filtroCartoes = '';
        $('mcSearch').value = '';
        $('mcAddError').textContent = '';
        $('mcImportStatus').textContent = '';
        cabecalhoPainel();
        $('mcTotal').textContent = '';
        $('mcList').innerHTML = '<li class="mc-state">Carregando cartões…</li>';
        editando = null;
        mostrarVisao('manage');
        canvas().show();

        try {
            const r = await api.cards(d.id);
            if (deckAberto !== d) return;
            cartoes = comoLista(r);
            atualizarContagem();
            renderCartoes();
        } catch (err) {
            if (deckAberto === d) $('mcList').innerHTML = `<li class="mc-state text-danger">${esc(err.message)}</li>`;
        }
    }

    $('manageEditInfo').addEventListener('click', () => {
        if (deckAberto) abrirFormDeck(deckAberto);
    });

    $('mcSearch').addEventListener('input', (e) => { filtroCartoes = e.target.value; renderCartoes(); });

    // ---------- adicionar um cartão ----------
    $('mcAdd').addEventListener('click', async () => {
        if (!deckAberto) return;
        const alvo = deckAberto;
        const front = $('mcFront').value.trim();
        const back = $('mcBack').value.trim();
        const erro = $('mcAddError');
        erro.textContent = '';

        if (!front || !back) { erro.textContent = 'Preencha frente e verso.'; return; }

        const btn = $('mcAdd');
        btn.disabled = true;
        try {
            const novo = await api.addCard(alvo.id, { front, back });
            if (deckAberto !== alvo) return;
            cartoes.unshift(Object.assign({ front, back }, novo || {}));
            $('mcFront').value = '';
            $('mcBack').value = '';
            $('mcFront').focus();
            atualizarContagem();
            renderCartoes();
            toast('Cartão adicionado.');
        } catch (err) {
            erro.textContent = err.message;
        } finally {
            btn.disabled = false;
        }
    });

    // ---------- editar / excluir um cartão ----------
    $('mcList').addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-card-act]');
        if (!btn || !deckAberto) return;

        const li = btn.closest('.mc-row');
        const id = li.dataset.id;
        const card = cartoes.find((c) => mesmoId(c.id, id));
        if (!card) return;

        const acao = btn.dataset.cardAct;

        if (acao === 'edit') {
            li.outerHTML = htmlCartaoEdicao(card);
            const campo = linhaDe(id).querySelector('textarea');
            if (campo) campo.focus();
            return;
        }

        if (acao === 'cancel') {
            li.outerHTML = htmlCartao(card);
            return;
        }

        if (acao === 'save') {
            const front = li.querySelector('[data-field="front"]').value.trim();
            const back = li.querySelector('[data-field="back"]').value.trim();
            const erro = li.querySelector('[data-error]');
            if (!front || !back) { erro.textContent = 'Preencha frente e verso.'; return; }

            btn.disabled = true;
            try {
                const resp = await api.updateCard(deckAberto.id, card.id, { front, back });
                Object.assign(card, { front, back }, resp || {});
                renderCartoes();
                toast('Cartão atualizado.');
            } catch (err) {
                erro.textContent = err.message;
                btn.disabled = false;
            }
            return;
        }

        if (acao === 'delete') {
            if (btn.dataset.confirm !== '1') { armar(btn, 'Excluir?'); return; }
            desarmar(btn);
            btn.disabled = true;
            const alvo = deckAberto;
            try {
                await api.deleteCard(alvo.id, card.id);
                if (deckAberto !== alvo) return;
                cartoes = cartoes.filter((c) => !mesmoId(c.id, card.id));
                atualizarContagem();
                renderCartoes();
                toast('Cartão excluído.');
            } catch (err) {
                btn.disabled = false;
                toast(err.message);
            }
        }
    });

    // ---------- importar vários ----------
    const CABECALHO = /^["']?(inglês|ingles|frente|front)["']?\s*[;,]\s*["']?(tradução|traducao|verso|back)/i;

    function lerLinhas(texto) {
        const linhas = String(texto).replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (linhas.length && CABECALHO.test(linhas[0])) linhas.shift();

        const pares = [];
        let ignoradas = 0;
        linhas.forEach((l) => {
            const i = l.includes(';') ? l.indexOf(';') : l.indexOf(',');
            if (i < 1) { ignoradas++; return; }
            const front = l.slice(0, i).trim().replace(/^"|"$/g, '');
            const back = l.slice(i + 1).trim().replace(/^"|"$/g, '');
            if (!front || !back || front.length > 300 || back.length > 300) { ignoradas++; return; }
            pares.push({ front, back });
        });
        return { pares, ignoradas };
    }

    $('mcFile').addEventListener('change', async (e) => {
        const arquivo = e.target.files[0];
        if (!arquivo) return;
        $('mcBulk').value = await arquivo.text();
        $('mcImportStatus').textContent = `${lerLinhas($('mcBulk').value).pares.length} cartões prontos para importar.`;
    });

    $('mcImport').addEventListener('click', async () => {
        if (!deckAberto) return;
        const alvo = deckAberto;
        const status = $('mcImportStatus');
        const { pares, ignoradas } = lerLinhas($('mcBulk').value);

        if (!pares.length) { status.textContent = 'Nenhuma linha válida. Use o formato frente;verso.'; return; }

        const btn = $('mcImport');
        btn.disabled = true;

        let feitos = 0;
        let falhas = 0;
        let proximo = 0;
        const trabalhar = async () => {
            while (proximo < pares.length) {
                const par = pares[proximo++];
                try { await api.addCard(alvo.id, par); feitos++; } catch (err) { falhas++; }
                status.textContent = `Importando… ${feitos + falhas} de ${pares.length}`;
            }
        };
        await Promise.all(Array.from({ length: Math.min(3, pares.length) }, trabalhar));

        // pede a lista de novo para ficar igual ao servidor
        try {
            const r = await api.cards(alvo.id);
            alvo.cardCount = comoLista(r).length;
            if (deckAberto === alvo) { cartoes = comoLista(r); renderCartoes(); }
            renderContagens();
            renderPrateleiras();
            renderGrid();
        } catch (err) { /* a lista atualiza ao reabrir o painel */ }

        status.textContent = `${feitos} importados`
            + (falhas ? `, ${falhas} falharam` : '')
            + (ignoradas ? `, ${ignoradas} linhas ignoradas` : '') + '.';
        if (!falhas) $('mcBulk').value = '';
        $('mcFile').value = '';
        btn.disabled = false;
    });

    // ---------- excluir o deck ----------
    $('btnDeleteDeck').addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        if (!deckAberto) return;
        if (btn.dataset.confirm !== '1') { armar(btn, 'Confirmar exclusão'); return; }

        desarmar(btn);
        btn.disabled = true;
        const alvo = deckAberto;
        try {
            await api.deleteDeck(alvo.id);
            decks.splice(decks.indexOf(alvo), 1);
            deckAberto = null;
            canvas().hide();
            renderTudo();
            toast('Deck excluído.');
        } catch (err) {
            toast(err.message);
        } finally {
            btn.disabled = false;
        }
    });

    /* ======================================================
       Início
    ====================================================== */

    entrar();
    renderTudo();
})();
