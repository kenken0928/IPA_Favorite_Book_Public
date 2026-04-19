// file: functions/admin/beers/[id]/edit.js
import { renderDocument } from '../../../_lib/html.js';

export async function onRequestGet(context) {
  const beerId = context.params.id;

  const html = renderDocument({
    title: 'IPA編集',
    beerId,
    body: `
      <header class="shell-header">
        <div class="container shell-header-inner">
          <div>
            <p class="hero-kicker">Admin edit</p>
            <h1 class="page-title">IPAを編集</h1>
            <p class="page-subtitle">既存データの更新、公開設定変更、画像差し替えを行います。</p>
          </div>
          <nav class="header-actions">
            <a class="btn ghost" href="/admin/beers/">管理一覧</a>
            <a class="btn ghost" href="/admin/">管理トップ</a>
          </nav>
        </div>
      </header>

      <main class="app-shell container">
        <section class="panel panel-span-12">
          <div id="form-feedback" class="form-feedback"></div>

          <form id="beer-edit-form" class="form-grid">
            <div class="form-field form-span-2">
              <label for="imageFile">画像差し替え（任意）</label>
              <input
                id="imageFile"
                name="imageFile"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
              />
              <p class="field-hint">JPEG / PNG / WebP / HEIC / HEIF に対応。選択した場合のみ、thumb / main を再生成して差し替えます。</p>
            </div>

            <div class="form-field form-span-2">
              <div id="image-preview-grid" class="preview-grid"></div>
            </div>

            <div class="form-field">
              <label for="name">銘柄名</label>
              <input id="name" name="name" type="text" required />
            </div>

            <div class="form-field">
              <label for="brewery">ブルワリー</label>
              <input id="brewery" name="brewery" type="text" />
            </div>

            <div class="form-field">
              <label for="style">スタイル</label>
              <input id="style" name="style" type="text" />
            </div>

            <div class="form-field">
              <label for="place">飲んだ場所</label>
              <input id="place" name="place" type="text" />
            </div>

            <div class="form-field">
              <label for="bitterness_rating">主観苦味 (1-5)</label>
              <select id="bitterness_rating" name="bitterness_rating">
                <option value="">未設定</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
              </select>
            </div>

            <div class="form-field">
              <label for="overall_rating">総合評価 (1-5)</label>
              <select id="overall_rating" name="overall_rating">
                <option value="">未設定</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
              </select>
            </div>

            <div class="form-field">
              <label for="drank_date">飲んだ日</label>
              <input id="drank_date" name="drank_date" type="date" />
            </div>

            <div class="form-field">
              <label for="aroma_tags">香りタグ</label>
              <input id="aroma_tags" name="aroma_tags" type="text" />
            </div>

            <div class="form-field form-span-2">
              <label for="memo">メモ</label>
              <textarea id="memo" name="memo" rows="5"></textarea>
            </div>

            <div class="form-field">
              <label><input type="checkbox" id="is_public" name="is_public" /> 公開する</label>
            </div>

            <div class="form-field">
              <label><input type="checkbox" id="is_gacha_enabled" name="is_gacha_enabled" /> ガチャ対象にする</label>
            </div>

            <div class="form-field form-span-2">
              <div class="form-actions">
                <button class="btn primary" type="submit">更新する</button>
                <a class="btn ghost" href="/admin/beers/">戻る</a>
              </div>
            </div>
          </form>
        </section>
      </main>

      <script src="/js/common.js"></script>
      <script src="/js/admin-edit.js"></script>
    `
  });

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8'
    }
  });
}
