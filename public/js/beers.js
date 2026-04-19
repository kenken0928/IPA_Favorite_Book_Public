// file: public/js/beers.js
(() => {
  const form = document.getElementById('search-form');
  const resetButton = document.getElementById('reset-filters');
  const grid = document.getElementById('beer-grid');
  const resultCount = document.getElementById('result-count');

  async function loadBeers(params = new URLSearchParams()) {
    grid.innerHTML = '<div class="empty-state">読み込み中...</div>';

    try {
      const data = await window.app.fetchJSON('/api/beers?' + params.toString());
      const items = data.items || [];
      resultCount.textContent = `${items.length} 件`;

      if (!items.length) {
        grid.innerHTML = '<div class="empty-state">該当するIPAがありません。</div>';
        return;
      }

      grid.innerHTML = items.map(window.app.renderBeerCard).join('');
    } catch (error) {
      console.error(error);
      grid.innerHTML = `<div class="empty-state">${window.app.escapeHTML(error.message || '取得に失敗しました。')}</div>`;
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const params = new URLSearchParams(new FormData(form));
    await loadBeers(params);
  });

  resetButton.addEventListener('click', async () => {
    form.reset();
    await loadBeers();
  });

  loadBeers();
})();
