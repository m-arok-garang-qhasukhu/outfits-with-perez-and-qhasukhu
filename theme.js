/* P&Q V31 — persistent appearance switch. Original appearance is the default. */
(() => {
  const KEY = 'pq_appearance_preference_v31';
  const root = document.documentElement;
  const saved = localStorage.getItem(KEY);
  const apply = mode => {
    const dark = mode === 'dark';
    root.dataset.pqTheme = dark ? 'dark' : 'default';
    const button = document.querySelector('.pq-theme-toggle');
    if (button) {
      button.innerHTML = dark ? '<span aria-hidden="true">☀</span><span>Default mode</span>' : '<span aria-hidden="true">☾</span><span>Dark mode</span>';
      button.setAttribute('aria-label', dark ? 'Switch to default appearance' : 'Switch to dark appearance');
      button.setAttribute('aria-pressed', String(dark));
      button.title = dark ? 'Switch back to the current P&Q appearance' : 'Use the darker P&Q appearance';
    }
  };
  apply(saved === 'dark' ? 'dark' : 'default');
  const mount = () => {
    let host = document.querySelector('.site-header');
    let adminHost = document.querySelector('.admin-head .top-links');
    if (!host && !adminHost) return;
    let button = document.querySelector('.pq-theme-toggle');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'pq-theme-toggle';
      button.addEventListener('click', () => {
        const next = root.dataset.pqTheme === 'dark' ? 'default' : 'dark';
        localStorage.setItem(KEY, next);
        apply(next);
      });
      if (host) {
        const cart = host.querySelector('.cart-btn');
        if (cart) host.insertBefore(button, cart);
        else host.appendChild(button);
      } else {
        adminHost.insertBefore(button, adminHost.firstChild);
      }
    }
    apply(root.dataset.pqTheme === 'dark' ? 'dark' : 'default');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
