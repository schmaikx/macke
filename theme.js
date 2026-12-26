// Hell/Dunkel. Läuft vor dem ersten Anzeigen, damit nichts in der falschen Farbe aufblitzt.
(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  let choice = 'auto';
  try { choice = JSON.parse(localStorage.getItem('macke'))?.theme ?? 'auto'; } catch { /* Standard bleibt */ }

  function apply() {
    const dark = choice === 'auto' ? system.matches : choice === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#12171d' : '#eef1f4';
  }
  window.setTheme = (value) => { choice = value; apply(); };
  system.addEventListener('change', apply);
  apply();
})();
