(function () {
    /* ---------- Dados de exemplo ---------- */

    const demo = {
        
modes: [
            {
                id: 'flashcards', name: 'Flash cards', href: '/flashcards', icon: 'cards', color: 'var(--c-cards)', available: true,
                desc: 'Vire as cartas, teste a memória e revise no ritmo certo.',
                stats: [{ value: 12, label: 'cartas para revisar' }, { value: 3, label: 'decks' }]
            },
            {
                id: 'palavras', name: 'Jogo de palavras', href: '/palavras', icon: 'letters', color: 'var(--c-words)', available: true,
                desc: 'Uma letra é sorteada e você diz todas as palavras que conhece com ela.',
                stats: [{ value: 9, label: 'palavras no recorde' }, { value: '60 s', label: 'por rodada' }]
            },
            {
                id: 'quiz', name: 'Quiz', href: '#', icon: 'target', color: 'var(--c-quiz)', available: false,
                desc: 'Perguntas de múltipla escolha sobre qualquer assunto que você cadastrar.',
                stats: []
            },
            {
                id: 'prova', name: 'Prova', href: '#', icon: 'target', color: 'var(--c-test)', available: false,
                desc: 'Resolução de exercícios de múltipla escolha.',
                stats: []
            },
            {
                id: 'chat', name: 'Chat', href: '#', icon: 'target', color: 'var(--c-chat)', available: false,
                desc: 'Realização de conversações.',
                stats: []
            },
            {
                id: 'meet', name: 'Meet', href: '#', icon: 'target', color: 'var(--c-meet)', available: false,
                desc: 'Videochamadas para praticar conversação.',
                stats: []
            },
            {
                id: 'guess', name: 'Adivinhação', href: '#', icon: 'target', color: 'var(--c-guess)', available: false,
                desc: 'Descubra palavras ou conceitos por meio de dicas.',
                stats: []
            },
            {
                id: 'associacao', name: 'Associação', href: '#', icon: 'target', color: 'var(--c-associacao)', available: false,
                desc: 'Relacione palavras, conceitos, imagens e definições.',
                stats: []
            },
            {
                id: 'auditiva', name: 'Compreensão auditiva', href: '#', icon: 'target', color: 'var(--c-auditiva)', available: false,
                desc: 'Ouça palavras e frases e teste sua capacidade de compreensão.',
                stats: []
            },
            {
                id: 'escrita', name: 'Escrita', href: '#', icon: 'target', color: 'var(--c-escrita)', available: false,
                desc: 'Pratique escrevendo respostas, palavras e frases sobre os assuntos estudados.',
                stats: []
            },
            {
                id: 'verdadeiro-falso', name: 'Verdadeiro ou falso', href: '#', icon: 'target', color: 'var(--c-verdadeiro-falso)', available: false,
                desc: 'Analise afirmações e identifique se são verdadeiras ou falsas.',
                stats: []
            }
        ],

        recent: [
            { title: 'Inglês: vocabulário do dia a dia', detail: 'Flash cards · 5 de 8 cartas', icon: 'cards', color: 'var(--c-cards)', progress: 62, href: '/flashcards?deck=ingles' },
            { title: 'Redes e infraestrutura', detail: 'Flash cards · 2 de 8 cartas', icon: 'cards', color: 'var(--c-cards)', progress: 25, href: '/flashcards?deck=redes' },
            { title: 'Letra E', detail: 'Jogo de palavras · 9 palavras', icon: 'letters', color: 'var(--c-words)', progress: 78, href: '/palavras' }
        ],
        week: [
            { label: 'S', points: 42 }, { label: 'T', points: 68 }, { label: 'Q', points: 35 },
            { label: 'Q', points: 0 }, { label: 'S', points: 0 }, { label: 'S', points: 0 }, { label: 'D', points: 0 }
        ]
    };

    let injetado = null;
    try { injetado = JSON.parse(document.getElementById('pageData').textContent); } catch (e) { injetado = null; }
    const dados = injetado || demo;

    const esc = Studio.esc;
    const $ = (id) => document.getElementById(id);
    const hoje = (new Date().getDay() + 6) % 7; // segunda = 0

    /* ---------- Modos ---------- */

    $('modeGrid').innerHTML = dados.modes.map((m) => {
        const stats = (m.stats || []).map((s) => `<li><strong>${esc(s.value)}</strong> ${esc(s.label)}</li>`).join('');
        const acao = m.available
            ? `<a class="btn btn-primary" href="${esc(m.href)}">Começar <svg class="ic"><use href="#i-arrow"/></svg></a>`
            : '<button class="btn btn-soft" type="button" disabled>Disponível em breve</button>';

        return `
            <div class="col">
                <article class="mode-card ${m.available ? 'is-available' : 'is-soon'}" style="--tone:${esc(m.color)}">
                    <div class="mode-top">
                        <span class="mode-ico"><svg class="ic"><use href="#i-${esc(m.icon)}"/></svg></span>
                        ${m.available ? '' : '<span class="mode-soon">Em breve</span>'}
                    </div>
                    <h3>${esc(m.name)}</h3>
                    <p>${esc(m.desc)}</p>
                    ${stats ? `<ul class="mode-stats">${stats}</ul>` : ''}
                    ${acao}
                </article>
            </div>`;
    }).join('');

    /* ---------- Continuar ---------- */

    $('recentList').innerHTML = dados.recent.length
        ? dados.recent.map((r) => `
            <li>
                <a class="recent-item" href="${esc(r.href)}" style="--tone:${esc(r.color)}">
                    <span class="recent-ico"><svg class="ic"><use href="#i-${esc(r.icon)}"/></svg></span>
                    <span class="recent-body">
                        <strong>${esc(r.title)}</strong>
                        <small>${esc(r.detail)}</small>
                        <span class="progress" role="progressbar" aria-valuenow="${r.progress}" aria-valuemin="0" aria-valuemax="100">
                            <span class="progress-bar" style="width:${r.progress}%"></span>
                        </span>
                    </span>
                    <svg class="ic recent-go"><use href="#i-arrow"/></svg>
                </a>
            </li>`).join('')
        : '<li class="muted">Você ainda não começou nenhum treino. Escolha um modo acima.</li>';

    if (dados.recent.length) {
        $('resumeLink').href = dados.recent[0].href;
        $('resumeText').textContent = 'Continuar de onde parei';
    }

    /* ---------- Meta e semana (reagem aos pontos ganhos) ---------- */

    const CIRCUNFERENCIA = 326.7;

    function atualizarMeta() {
        const meta = Studio.state.goal;
        if (!meta) return;

        const feito = Math.min(meta.done, meta.target);
        $('goalDone').textContent = Studio.fmt(meta.done);
        $('goalTarget').textContent = `de ${Studio.fmt(meta.target)} pts`;
        $('goalArc').style.strokeDashoffset = CIRCUNFERENCIA * (1 - feito / meta.target);
        $('goalBox').setAttribute('aria-label', `Meta diária: ${meta.done} de ${meta.target} pontos`);

        $('goalMessage').textContent = meta.done >= meta.target
            ? 'Meta batida! Tudo o que vier agora é bônus.'
            : `Faltam ${Studio.fmt(meta.target - meta.done)} pontos para bater a meta de hoje.`;
    }

    function atualizarSemana() {
        const meta = Studio.state.goal;
        const dias = dados.week.map((d, i) => ({ ...d, points: i === hoje && meta ? meta.done : d.points }));
        const maximo = Math.max(1, ...dias.map((d) => d.points));
        const total = dias.reduce((soma, d) => soma + d.points, 0);

        $('weekBars').innerHTML = dias.map((d, i) => `
            <div class="week-col ${i === hoje ? 'is-today' : ''} ${i > hoje ? 'is-future' : ''}" title="${d.points} pts">
                <div class="bar" style="--h:${Math.round((d.points / maximo) * 100)}%"></div>
                <span>${esc(d.label)}</span>
            </div>`).join('');

        $('weekTotal').innerHTML = `<strong>${Studio.fmt(total)} pontos</strong> nesta semana`;
    }

    // A animação do anel começa depois do primeiro desenho
    requestAnimationFrame(() => { atualizarMeta(); atualizarSemana(); });
    Studio.on(() => { atualizarMeta(); atualizarSemana(); });
})();