// file: public/js/gacha.js
(() => {
  const button = document.getElementById('draw-gacha');
  const result = document.getElementById('gacha-result');
  const count = document.getElementById('gacha-enabled-count');
  const status = document.getElementById('gacha-status');

  async function loadCount() {
    if (!count) return;

    try {
      const data = await window.app.fetchJSON('/api/beers?limit=1');
      count.textContent = String(data.meta?.gachaCount ?? '--');
    } catch (_) {
      count.textContent = '--';
    }
  }

  function setStatus(text) {
    if (status) {
      status.textContent = text;
    }
  }

  function renderResult(item) {
    const tags = window.app.parseTags(item.aroma_tags);

    return `
      <div class="gacha-result-card">
        <div>
          <img class="beer-detail-image" src="${window.app.imageUrl(item.main_key)}" alt="${window.app.escapeHTML(item.name)}" />
        </div>

        <div class="detail-info-card">
          <dl class="detail-info-grid">
            <div class="detail-info-row">
              <dt>銘柄名</dt>
              <dd>${window.app.escapeHTML(item.name)}</dd>
            </div>

            <div class="detail-info-row">
              <dt>ブルワリー</dt>
              <dd>${window.app.escapeHTML(item.brewery || '-')}</dd>
            </div>

            <div class="detail-info-row">
              <dt>スタイル</dt>
              <dd>${window.app.escapeHTML(item.style || '-')}</dd>
            </div>

            <div class="detail-info-row">
              <dt>主観評価</dt>
              <dd>総合 ${window.app.escapeHTML(item.overall_rating || '-')} / 苦味 ${window.app.escapeHTML(item.bitterness_rating || '-')}</dd>
            </div>

            <div class="detail-info-row">
              <dt>飲んだ日</dt>
              <dd>${window.app.escapeHTML(item.drank_date || '-')}</dd>
            </div>

            <div class="detail-info-row">
              <dt>飲んだ場所</dt>
              <dd>${window.app.escapeHTML(item.place || '-')}</dd>
            </div>

            <div class="detail-info-row">
              <dt>香りタグ</dt>
              <dd>
                <div class="tag-list">
                  ${tags.length ? tags.map((tag) => '<span class="tag-chip">' + window.app.escapeHTML(tag) + '</span>').join('') : '<span class="muted">未設定</span>'}
                </div>
              </dd>
            </div>

            <div class="detail-info-row">
              <dt>メモ</dt>
              <dd class="detail-note">${window.app.escapeHTML(item.memo || 'メモなし')}</dd>
            </div>
          </dl>

          <div class="form-actions detail-actions">
          </div>
        </div>
      </div>
    `;
  }

  async function draw() {
    setStatus('抽選中...');
    result.innerHTML = '<div class="empty-state">抽選しています...</div>';

    try {
      const data = await window.app.fetchJSON('/api/gacha');
      if (!data.item) {
        result.innerHTML = '<div class="empty-state">ガチャ対象のIPAがありません。</div>';
        setStatus('対象なし');
        return;
      }

      result.innerHTML = renderResult(data.item);
      setStatus('抽選完了');

      const again = document.getElementById('draw-again');
      if (again) {
        again.addEventListener('click', draw);
      }
    } catch (error) {
      console.error(error);
      result.innerHTML = `<div class="empty-state">${window.app.escapeHTML(error.message || '抽選に失敗しました。')}</div>`;
      setStatus('失敗');
    }
  }

  if (button) {
    button.addEventListener('click', draw);
  }

  loadCount();
})();
