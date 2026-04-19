// file: public/js/admin.js
(() => {
  const createForm = document.getElementById('beer-create-form');
  const imageInput = document.getElementById('imageFile');
  const previewGrid = document.getElementById('image-preview-grid');
  const feedback = document.getElementById('form-feedback');

  let generatedImages = {
    thumb: null,
    main: null
  };

  function showPreview(kind, image, note = '') {
    return `
      <div class="preview-card">
        <div class="preview-card-head">${kind}</div>
        <div class="preview-card-body">
          <img src="${image.dataUrl}" alt="${kind}" />
          <div class="preview-meta mono">
            ${image.width} x ${image.height}
            / 約 ${image.approxBytes.toLocaleString()} bytes
            / ${window.app.escapeHTML(image.mimeType || '-')}
            / q=${image.quality ?? '-'}
            ${note ? `<br>${window.app.escapeHTML(note)}` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function clearGeneratedImages() {
    generatedImages = {
      thumb: null,
      main: null
    };
    if (previewGrid) {
      previewGrid.innerHTML = '';
    }
  }

  async function generatePreviews(file) {
    if (!file) {
      throw new Error('画像ファイルを選択してください。');
    }

    if (!window.app.isSupportedUploadImage(file)) {
      throw new Error('JPEG / PNG / WebP / HEIC / HEIF のみ登録できます。');
    }

    if (feedback) {
      window.app.setFeedback(feedback, 'info', '画像を圧縮しています...');
    }

    const thumb = await window.app.resizeImageFileToTarget(file, {
      maxPx: 320,
      minPx: 180,
      targetBytes: 35 * 1024,
      initialQuality: 0.62,
      minQuality: 0.28,
      mimeType: 'image/webp'
    });

    const main = await window.app.resizeImageFileToTarget(file, {
      maxPx: 960,
      minPx: 480,
      targetBytes: 220 * 1024,
      initialQuality: 0.72,
      minQuality: 0.32,
      mimeType: 'image/webp'
    });

    generatedImages = { thumb, main };

    if (previewGrid) {
      previewGrid.innerHTML =
        showPreview('thumb', thumb, '一覧向けの軽量画像') +
        showPreview('main', main, '詳細表示向け画像');
    }

    if (feedback) {
      window.app.setFeedback(feedback, 'success', '画像プレビューを生成しました。');
    }
  }

  if (imageInput) {
    imageInput.addEventListener('change', async () => {
      const file = imageInput.files?.[0];
      clearGeneratedImages();

      if (!file) {
        if (feedback) {
          window.app.setFeedback(feedback, 'info', '画像ファイルを選択してください。');
        }
        return;
      }

      try {
        await generatePreviews(file);
      } catch (error) {
        clearGeneratedImages();
        console.error(error);
        if (feedback) {
          window.app.setFeedback(feedback, 'error', error.message || '画像処理に失敗しました。');
        }
      }
    });
  }

  if (createForm) {
    createForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      try {
        if (!createForm.reportValidity()) {
          return;
        }

        const file = imageInput?.files?.[0];
        if (!file) {
          throw new Error('画像ファイルを選択してください。');
        }

        if (!generatedImages.thumb || !generatedImages.main) {
          await generatePreviews(file);
        }

        const formData = new FormData(createForm);
        const beerId = crypto.randomUUID();

        const payload = {
          id: beerId,
          name: String(formData.get('name') || '').trim(),
          brewery: String(formData.get('brewery') || '').trim(),
          style: String(formData.get('style') || '').trim(),
          place: String(formData.get('place') || '').trim(),
          bitterness_rating: formData.get('bitterness_rating'),
          overall_rating: formData.get('overall_rating'),
          aroma_tags: String(formData.get('aroma_tags') || '').trim(),
          memo: String(formData.get('memo') || '').trim(),
          drank_date: String(formData.get('drank_date') || '').trim(),
          is_public: document.getElementById('is_public').checked ? 1 : 0,
          is_gacha_enabled: document.getElementById('is_gacha_enabled').checked ? 1 : 0,
          thumbBase64: window.app.dataURLToBase64Payload(generatedImages.thumb.dataUrl),
          mainBase64: window.app.dataURLToBase64Payload(generatedImages.main.dataUrl)
        };

        if (feedback) {
          window.app.setFeedback(feedback, 'info', '登録しています...');
        }

        await window.app.fetchJSON('/api/admin/beers', {
          method: 'POST',
          body: JSON.stringify(payload)
        });

        if (feedback) {
          window.app.setFeedback(feedback, 'success', '登録が完了しました。管理一覧へ移動します。');
        }

        setTimeout(() => {
          location.href = '/admin/beers/';
        }, 700);
      } catch (error) {
        console.error(error);
        if (feedback) {
          window.app.setFeedback(feedback, 'error', error.message || '登録に失敗しました。');
        }
      }
    });
  }

  async function loadAdminDashboard() {
    const totalCount = document.getElementById('admin-total-count');
    const publicCount = document.getElementById('admin-public-count');
    const privateCount = document.getElementById('admin-private-count');
    const recentList = document.getElementById('admin-recent-list');

    if (!totalCount || !recentList) return;

    try {
      const data = await window.app.fetchJSON('/api/admin/beers?limit=5');
      const items = data.items || [];
      const stats = data.meta || {};

      totalCount.textContent = String(stats.totalCount ?? items.length);
      publicCount.textContent = String(stats.publicCount ?? 0);
      privateCount.textContent = String(stats.privateCount ?? 0);

      if (!items.length) {
        recentList.innerHTML = '<div class="empty-state">まだ登録がありません。</div>';
        return;
      }

      recentList.innerHTML = items.map((item) => `
        <div class="soft-card">
          <div class="soft-card-head">
            <strong>${window.app.escapeHTML(item.name)}</strong>
            <span class="pill ${Number(item.is_public) === 1 ? 'pill-open' : 'pill-close'}">
              ${Number(item.is_public) === 1 ? '公開' : '非公開'}
            </span>
          </div>
          <p class="muted">${window.app.escapeHTML(item.brewery || 'ブルワリー未設定')}</p>
        </div>
      `).join('');
    } catch (error) {
      console.error(error);
      recentList.innerHTML = `<div class="empty-state">${window.app.escapeHTML(error.message || '取得失敗')}</div>`;
    }
  }

  loadAdminDashboard();
})();
