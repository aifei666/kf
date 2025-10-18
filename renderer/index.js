/* global api */
(function () {
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const tabs = $$('.tab');
  const content = $('#content');
  const view = $('#view');
  const loader = $('#loader');
  const themeToggle = $('#themeToggle');
  const narrowToggle = $('#narrowToggle');

  function setTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
  }

  function selectTab(route) {
    tabs.forEach((t) => t.setAttribute('aria-selected', t.dataset.route === route ? 'true' : 'false'));
  }

  function renderRoute(route) {
    // Show loader briefly
    loader.classList.remove('hidden');
    view.innerHTML = '';

    setTimeout(() => {
      loader.classList.add('hidden');
      switch (route) {
        case '#speech':
          view.innerHTML = `
            <h2>话术</h2>
            <p>这里将展示话术相关的内容。</p>
          `;
          break;
        case '#images':
          view.innerHTML = `
            <h2>图片</h2>
            <p>这里将展示图片相关的内容。</p>
          `;
          break;
        case '#files':
          view.innerHTML = `
            <h2>文件</h2>
            <p>这里将展示文件相关的内容。</p>
          `;
          break;
        default:
          view.innerHTML = `
            <h2>欢迎</h2>
            <p>请选择上方的标签页进入对应模块。</p>`;
          break;
      }
    }, 180);
  }

  async function init() {
    const cfg = await window.api.getConfig();
    setTheme(cfg.theme);
    narrowToggle.setAttribute('data-active', cfg.narrowMode ? 'true' : 'false');

    // Initial route
    if (!location.hash) location.hash = '#speech';
    selectTab(location.hash);
    renderRoute(location.hash);
  }

  // Routing
  window.addEventListener('hashchange', () => {
    selectTab(location.hash);
    renderRoute(location.hash);
  });

  // Tab click
  tabs.forEach((t) => {
    t.addEventListener('click', () => {
      const route = t.getAttribute('data-route');
      if (route) location.hash = route;
    });
  });

  // Theme
  themeToggle.addEventListener('click', async () => {
    const cfg = await window.api.toggleTheme();
    setTheme(cfg.theme);
  });

  // Narrow
  narrowToggle.addEventListener('click', async () => {
    const cfg = await window.api.toggleNarrow();
    narrowToggle.setAttribute('data-active', cfg.narrowMode ? 'true' : 'false');
  });

  // React to config changes from main (e.g., resize)
  window.api.onConfigChanged((cfg) => {
    setTheme(cfg.theme);
    narrowToggle.setAttribute('data-active', cfg.narrowMode ? 'true' : 'false');
  });

  init();
})();
