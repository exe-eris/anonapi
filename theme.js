(() => {
  const key = 'anonapi-theme';
  const read = () => { try { return localStorage.getItem(key) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } };
  const apply = theme => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      const dark = theme === 'dark';
      button.innerHTML = dark ? '☀ <span>Light</span>' : '☾ <span>Dark</span>';
      button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      button.setAttribute('aria-pressed', String(dark));
    });
  };
  apply(read());
  document.addEventListener('DOMContentLoaded', () => {
    apply(read());
    document.querySelectorAll('[data-theme-toggle]').forEach(button => button.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, next); } catch {}
      apply(next);
    }));
  });
  window.addEventListener('storage', event => { if (event.key === key) apply(read()); });
})();
