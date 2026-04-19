// file: functions/beers/[id].js
import { renderDocument } from '../_lib/html.js';

export async function onRequestGet(context) {
  const id = context.params.id;

  const html = renderDocument({
    title: 'Detail',
    beerId: id,
    body: `
      <header class="shell-header">
        <div class="container shell-header-inner">
          <div>
            <p class="hero-kicker">Beer detail</p>
            <h1 class="page-title">Pick Up</h1>
            <p class="page-subtitle">IPAの詳細情報を表示します</p>
          </div>
          <nav class="header-actions">
            <a class="btn ghost" href="/beers/">一覧</a>
            <a class="btn ghost" href="/gacha/">くじ</a>
          </nav>
        </div>
      </header>

      <main class="app-shell container">
        <section class="panel panel-span-12">
          <div id="beer-detail-root" class="empty-state">読み込み中...</div>
        </section>
      </main>

      <script src="/js/common.js"></script>
      <script>
        (async () => {
          const root = document.getElementById('beer-detail-root');
          const beerId = document.body.dataset.beerId;

          try {
            const data = await window.app.fetchJSON('/api/beers/' + encodeURIComponent(beerId));
            const item = data.item;
            const tags = window.app.parseTags(item.aroma_tags);

            root.innerHTML = \`
              <div class="beer-detail-grid">
                <div>
                  <img class="beer-detail-image" src="\${window.app.imageUrl(item.main_key)}" alt="\${window.app.escapeHTML(item.name)}" />
                </div>

                <div class="detail-info-card">
                  <dl class="detail-info-grid">
                    <div class="detail-info-row">
                      <dt>銘柄名</dt>
                      <dd>\${window.app.escapeHTML(item.name)}</dd>
                    </div>

                    <div class="detail-info-row">
                      <dt>ブルワリー</dt>
                      <dd>\${window.app.escapeHTML(item.brewery || '-')}</dd>
                    </div>

                    <div class="detail-info-row">
                      <dt>スタイル</dt>
                      <dd>\${window.app.escapeHTML(item.style || '-')}</dd>
                    </div>

                    <div class="detail-info-row">
                      <dt>主観評価</dt>
                      <dd>総合 \${window.app.escapeHTML(item.overall_rating || '-')} / 苦味 \${window.app.escapeHTML(item.bitterness_rating || '-')}</dd>
                    </div>

                    <div class="detail-info-row">
                      <dt>飲んだ日</dt>
                      <dd>\${window.app.escapeHTML(item.drank_date || '-')}</dd>
                    </div>

                    <div class="detail-info-row">
                      <dt>飲んだ場所</dt>
                      <dd>\${window.app.escapeHTML(item.place || '-')}</dd>
                    </div>

                    <div class="detail-info-row">
                      <dt>香りタグ</dt>
                      <dd>
                        <div class="tag-list">
                          \${tags.length ? tags.map((tag) => '<span class="tag-chip">' + window.app.escapeHTML(tag) + '</span>').join('') : '<span class="muted">未設定</span>'}
                        </div>
                      </dd>
                    </div>

                    <div class="detail-info-row">
                      <dt>メモ</dt>
                      <dd class="detail-note">\${window.app.escapeHTML(item.memo || 'メモなし')}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            \`;
          } catch (error) {
            console.error(error);
            root.innerHTML = '<div class="empty-state">' + window.app.escapeHTML(error.message || '取得に失敗しました。') + '</div>';
          }
        })();
      </script>
    `
  });

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8'
    }
  });
}
