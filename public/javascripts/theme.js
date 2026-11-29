
(function () {
    var tema = 'light';

    try {
        tema = localStorage.getItem('memorizer:theme') ||
            (window.matchMedia('(prefers-color-scheme: dark)').matches
                ? 'dark'
                : 'light');
    } catch (e) {}

    document.documentElement.setAttribute('data-bs-theme', tema);
})();
