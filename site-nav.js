(() => {
  const sectionRoutes = new Map([
    ['/inicio', 'inicio'],
    ['/escritorio', 'escritorio'],
    ['/atuacao', 'atuacao'],
    ['/publicacoes', 'artigos'],
    ['/contato', 'contato']
  ]);
  const routeBySection = new Map(
    Array.from(sectionRoutes, ([route, section]) => [section, route])
  );
  const isHomePage = Boolean(document.getElementById('inicio'));

  function navigateToSection(route, { addHistory = true } = {}) {
    const section = document.getElementById(sectionRoutes.get(route));
    if (!section) return;

    if (addHistory && window.location.pathname !== route) {
      window.history.pushState(null, '', route);
    }
    section.scrollIntoView({ behavior: 'smooth' });
  }

  if (isHomePage) {
    const initialRoute = sectionRoutes.has(window.location.pathname)
      ? window.location.pathname
      : routeBySection.get(window.location.hash.slice(1)) || '/inicio';
    window.history.replaceState(null, '', initialRoute);
    if (initialRoute !== '/inicio') {
      requestAnimationFrame(() => navigateToSection(initialRoute, { addHistory: false }));
    }

    document.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          link.target || link.hasAttribute('download')) return;

      const url = new URL(link.href, window.location.href);
      if (url.origin === window.location.origin && url.hash) {
        const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if (target) {
          event.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
        }
      } else if (url.origin === window.location.origin && sectionRoutes.has(url.pathname)) {
        event.preventDefault();
        navigateToSection(url.pathname);
      }
    });

    window.addEventListener('popstate', () => {
      const route = sectionRoutes.has(window.location.pathname)
        ? window.location.pathname
        : '/inicio';
      navigateToSection(route, { addHistory: false });
    });
  } else {
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
    });
  }

  const nav = document.querySelector('#main-nav');
  const toggle = document.querySelector('.menu-toggle');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    toggle.setAttribute('aria-label', open ? 'Abrir menu' : 'Fechar menu');
    nav.classList.toggle('is-open', !open);
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menu');
    nav.classList.remove('is-open');
  }));
})();
