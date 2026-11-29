
(function () {
    var btn = document.querySelector('[data-theme-toggle]');

    if (!btn) return;

    btn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-bs-theme') || 'light';
        var next = cur === 'dark' ? 'light' : 'dark';

        document.documentElement.setAttribute('data-bs-theme', next);

        try {
            localStorage.setItem('memorizer:theme', next);
        } catch (e) {}
    });
})();
