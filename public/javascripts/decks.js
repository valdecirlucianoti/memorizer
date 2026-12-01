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
        private:            { label: 'Privado',      icon: 'bi-lock',        cls: 'text-bg-secondary', help: 'Só você vê este deck.' },
        public:             { label: 'Comunidade',   icon: 'bi-people',      cls: 'text-bg-info',      help: 'Qualquer usuário pode encontrar e estudar este deck de graça.' },
        system_free:        { label: 'Sistema grátis', icon: 'bi-patch-check', cls: 'text-bg-success',   help: 'Conteúdo oficial gratuito, disponível para todos os usuários.' },
        system_vip1:        { label: 'VIP 1',        icon: 'bi-star',        cls: 'text-bg-warning',   help: 'Conteúdo oficial para assinantes VIP 1 e VIP 2.' },
        system_vip2:        { label: 'VIP 2',        icon: 'bi-stars',       cls: 'text-bg-danger',    help: 'Conteúdo oficial exclusivo para assinantes VIP 2.' },
        system_promotional: { label: 'Promocional',  icon: 'bi-gift',        cls: 'text-bg-primary',   help: 'Conteúdo oficial liberado por tempo limitado, conforme uma campanha.' }
    };
    const TIERS = ['system_free', 'system_vip1', 'system_vip2', 'system_promotional'];
    const MAX_LINHAS = 200; // cartões desenhados de uma vez na lista do painel

    /* ======================================================
       Dados (injetados pela rota ou exemplos)
    ====================================================== */

    let injetado = null;
    try { injetado = JSON.parse($('pageData').textContent); } catch (e) { injetado = null; }

    const DEMO = !injetado;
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
            headers: corpo ? { 'Content-Type': 'application/json' } : undefined,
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

    function filtrar() {
        const q = norm(estado.busca);
        return decks
            .filter((d) => abas[estado.aba](d)
                && (!estado.nivel || d.level === estado.nivel)
                && (estado.aba !== 'system' || !estado.tier || d.visibility === estado.tier)
                && (!q || norm(`${d.name} ${d.description} ${d.ownerName}`).includes(q)))
            .sort((a, b) => ((b.isMine ? 1 : 0) - (a.isMine ? 1 : 0)) || String(a.name).localeCompare(String(b.name), 'pt-BR'));
    }

    function badgeVis(visibility) {
        const v = VIS[visibility] || VIS.private;
        return `<span class="badge ${v.cls}"><i class="bi ${v.icon}" aria-hidden="true"></i> ${esc(v.label)}</span>`;
    }

    function autorDe(d) {
        if (String(d.visibility).startsWith('system_')) return 'Conteúdo oficial';
        if (d.isMine) return 'Criado por você';
        return d.ownerName ? `Criado por ${esc(d.ownerName)}` : 'Comunidade';
    }

    function htmlDeck(d) {
        const total = Number(d.cardCount) || 0;
        const nivel = d.level && d.level !== 'DF'
            ? `<span class="badge rounded-pill text-bg-light border" title="Nível CEFR">${esc(d.level)}</span>` : '';
        const estudar = total
            ? `<a class="btn btn-primary btn-sm" href="/flashcards?deck=${encodeURIComponent(d.id)}">Estudar</a>`
            : `<span class="btn btn-primary btn-sm disabled" aria-disabled="true">Sem cartões</span>`;
        const gerenciar = d.canEdit
            ? `<button type="button" class="btn btn-soft btn-sm" data-act="manage" data-id="${esc(d.id)}">
                   <i class="bi bi-pencil-square" aria-hidden="true"></i> Gerenciar</button>`
            : '';

        return `
        <div class="col">
            <article class="lib-deck s-card" style="--dot:${esc(d.color || '#5b6cff')}">
                <div class="lib-deck-head">
                    <span class="lib-dot" aria-hidden="true"></span>
                    <div class="min-w-0 flex-grow-1">
                        <h3>${esc(d.name)}</h3>
                        <small>${autorDe(d)}</small>
                    </div>
                    ${nivel}
                </div>
                <p class="lib-deck-desc">${esc(d.description || 'Sem descrição.')}</p>
                <div class="lib-meta">
                    ${badgeVis(d.visibility)}
                    <span class="text-muted small">${total} ${total === 1 ? 'cartão' : 'cartões'}</span>
                </div>
                <div class="lib-actions">${estudar}${gerenciar}</div>
            </article>
        </div>`;
    }

    function renderContagens() {
        Object.keys(abas).forEach((k) => {
            const el = document.querySelector(`[data-count="${k}"]`);
            if (el) el.textContent = decks.filter(abas[k]).length;
        });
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
        } else {
            titulo = 'Nenhum deck disponível';
            texto = 'Não há decks nesta categoria para o seu plano.';
        }
        box.innerHTML = `<strong>${titulo}</strong><p class="text-muted mb-0">${texto}</p>${acao}`;
    }

    function renderGrid() {
        const itens = filtrar();
        $('deckGrid').innerHTML = itens.map(htmlDeck).join('');
        const vazio = !itens.length;
        $('libEmpty').hidden = !vazio;
        if (vazio) renderVazio(!!(estado.busca || estado.nivel || estado.tier));
    }

    function renderTudo() {
        renderContagens();
        renderTiers();
        renderGrid();
    }

    function irParaAba(aba) {
        estado.aba = aba;
        document.querySelectorAll('.lib-tab').forEach((b) => {
            const ativa = b.dataset.tab === aba;
            b.classList.toggle('is-active', ativa);
            b.setAttribute('aria-pressed', String(ativa));
        });
        renderTudo();
    }

    function limparFiltros() {
        estado.busca = ''; estado.nivel = ''; estado.tier = '';
        $('libSearch').value = ''; $('libLevel').value = '';
        renderTudo();
    }

    document.querySelectorAll('.lib-tab').forEach((b) => b.addEventListener('click', () => irParaAba(b.dataset.tab)));

    let tBusca = null;
    $('libSearch').addEventListener('input', (e) => {
        clearTimeout(tBusca);
        tBusca = setTimeout(() => { estado.busca = e.target.value; renderGrid(); }, 150);
    });
    $('libLevel').addEventListener('change', (e) => { estado.nivel = e.target.value; renderGrid(); });

    $('tierChips').addEventListener('click', (e) => {
        const b = e.target.closest('[data-tier]');
        if (!b) return;
        estado.tier = b.dataset.tier;
        renderTiers();
        renderGrid();
    });

    $('deckGrid').addEventListener('click', (e) => {
        const b = e.target.closest('[data-act="manage"]');
        if (b) abrirGerenciar(b.dataset.id);
    });

    $('libEmpty').addEventListener('click', (e) => {
        const b = e.target.closest('[data-act]');
        if (!b) return;
        if (b.dataset.act === 'clear') limparFiltros();
        if (b.dataset.act === 'new') abrirFormDeck(null);
    });

    /* ======================================================
       Criar / editar deck
    ====================================================== */

    const modalEl = $('deckFormModal');
    let editando = null;
    let aoFecharForm = null;

    function ajudaVisibilidade() {
        const v = VIS[$('deckVisibility').value];
        $('deckVisibilityHelp').textContent = v ? v.help : '';
    }
    $('deckVisibility').addEventListener('change', ajudaVisibilidade);

    function abrirFormDeck(deck, opcoes) {
        editando = deck || null;
        aoFecharForm = opcoes && opcoes.voltar ? () => abrirGerenciar(deck.id) : null;

        $('deckFormTitle').textContent = deck ? 'Editar deck' : 'Novo deck';
        $('deckFormSub').textContent = deck
            ? 'Altere as informações do deck. Os cartões continuam como estão.'
            : 'Dê um nome ao deck e escolha quem pode estudá-lo.';
        $('deckFormSubmit').textContent = deck ? 'Salvar alterações' : 'Criar deck';
        $('deckFormError').textContent = '';
        ['deckName', 'deckDescription'].forEach((id) => $(id).classList.remove('is-invalid'));

        $('deckName').value = deck ? deck.name : '';
        $('deckDescription').value = deck ? deck.description || '' : '';
        $('deckColor').value = deck && deck.color ? deck.color : '#5b6cff';
        $('deckLevel').value = deck && deck.level ? deck.level : 'DF';
        $('deckVisibility').value = deck ? deck.visibility : 'private';
        if ($('deckVisibility').selectedIndex === -1) $('deckVisibility').value = 'private';
        ajudaVisibilidade();

        bs().Modal.getOrCreateInstance(modalEl).show();
    }

    $('btnNewDeck').addEventListener('click', () => abrirFormDeck(null));
    modalEl.addEventListener('shown.bs.modal', () => $('deckName').focus());
    modalEl.addEventListener('hidden.bs.modal', () => {
        const seguir = aoFecharForm;
        aoFecharForm = null;
        if (seguir) seguir();
    });

    $('deckForm').addEventListener('submit', async (e) => {
        e.preventDefault();

        const dados = {
            name: $('deckName').value.trim(),
            description: $('deckDescription').value.trim(),
            color: $('deckColor').value,
            level: $('deckLevel').value || 'DF',
            visibility: $('deckVisibility').value,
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
            let alvo;

            if (editando) {
                Object.assign(editando, dados, salvo || {});
                alvo = editando;
                toast('Alterações salvas.');
            } else {
                alvo = Object.assign({ isMine: true, canEdit: true, cardCount: 0, ownerName: 'Você' }, dados, salvo || {});
                decks.push(alvo);
                limparFiltros();
                irParaAba('mine');
                toast('Deck criado. Adicione os primeiros cartões.');
                aoFecharForm = () => abrirGerenciar(alvo.id); // já abre o painel para criar cartões
            }

            renderTudo();
            bs().Modal.getInstance(modalEl).hide();
        } catch (err) {
            $('deckFormError').textContent = err.message;
        } finally {
            btn.disabled = false;
            btn.textContent = rotulo;
        }
    });

    /* ======================================================
       Painel de gerenciamento
    ====================================================== */

    const canvasEl = $('manageCanvas');
    const canvas = () => bs().Offcanvas.getOrCreateInstance(canvasEl);
    let deckAberto = null;
    let cartoes = [];
    let filtroCartoes = '';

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
        const v = VIS[d.visibility] || VIS.private;
        $('manageTitle').textContent = d.name;
        $('manageMeta').textContent = `${v.label}${d.level && d.level !== 'DF' ? ' · nível ' + d.level : ''}`;
        $('manageStudy').href = `/flashcards?deck=${encodeURIComponent(d.id)}`;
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
                <button type="button" class="btn btn-sm btn-soft" data-card-act="edit" aria-label="Editar cartão"><i class="bi bi-pencil" aria-hidden="true"></i></button>
                <button type="button" class="btn btn-sm btn-soft" data-card-act="delete" aria-label="Excluir cartão"><i class="bi bi-trash3" aria-hidden="true"></i></button>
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
        renderContagens();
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
        const d = deckAberto;
        if (!d) return;
        // um modal por cima do painel brigaria pelo foco: fecha o painel, edita, e reabre
        canvasEl.addEventListener('hidden.bs.offcanvas', () => abrirFormDeck(d, { voltar: true }), { once: true });
        canvas().hide();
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

    renderTudo();
})();
