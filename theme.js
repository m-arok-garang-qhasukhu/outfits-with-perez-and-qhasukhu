/* P&Q appearance: Default Mode only. Dark Mode is temporarily disabled. */
(() => {
  const root = document.documentElement;
  root.dataset.pqTheme = 'default';
  try { localStorage.removeItem('pq_appearance_preference_v31'); } catch (_) {}
  document.querySelectorAll('.pq-theme-toggle').forEach(button => button.remove());
})();
