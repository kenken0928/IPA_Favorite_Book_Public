// file: public/js/admin-edit.js
(() => {
  const beerId = document.body.dataset.beerId;
  const form = document.getElementById('beer-edit-form');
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

    window.app.setFeedback(feedback, 'info', '画像を圧縮しています...');

    const thumb = await window.app.resizeImageFileToTarget(file, {
      maxPx: 480,
      targetBytes: 60 * 1024,
      initialQuality: 0.7,
      minQuality: 0.4,
      mimeType: 'image/webp'
    });

    const main = await window.app.resizeImageFileToTarget(file, {
      maxPx: 1280,
      targetBytes: 260 * 1024,
      initialQuality: 0.76,
      minQuality: 0.42,
      mimeType: 'image/webp'
    });

    generatedImages = { thumb, main };

    if (previewGrid) {
      previewGrid.innerHTML =
        showPreview('thumb', thumb, '一覧向けの軽量画像') +
        showPreview('main', main, '詳細表示向け画像');
    }

    window.app.setFeedback(feedback, 'success', '画像プレビューを生成しました。');
  }

  async function uploadCompressedImages() {
    if (!generatedImages.thumb || !generatedImages.main) {
      throw new Error('圧縮済み画像が見つかりません。');
    }

    const payload = {
      beerId,
      thumbBase64: window.app.dataURLToBase64Payload(generatedImages.thumb.dataUrl),
      mainBase64: window.app.dataURLToBase64Payload(generatedImages.main.dataUrl)
    };

    return window.app.fetchJSON('/api/admin/upload', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async function loadDetail() {
    const data = await window.app.fetchJSON(`/api/admin/beers/${encodeURIComponent(beerId)}`);
    const item = data.item;

    document.getElementById('name').value = item.name || '';
    document.getElementById('brewery').value = item.brewery || '';
    document.getElementById('style').value = item.style || '';
    document.getElementById('place').value = item.place || '';
    document.getElementById('bitterness_rating').value = item.bitterness_rating || '';
    document.getElementById('overall_rating').value = item.overall_rating || '';
    document.getElementById('drank_date').value = item.drank_date || '';
    document.getElementById('aroma_tags').value = window.app.parseTags(item.aroma_tags).join(', ');
    document.getElementById('memo').value = item.memo || '';
    document.getElementById('is_public').checked = Number(item.is_public) === 1;
    document.getElementById('is_gacha_enabled').checked = Number(item.is_gacha_enabled) === 1;
  }

  if (imageInput) {
    imageInput.addEventListener('change', async () => {
      const file = imageInput.files?.[0];
      clearGeneratedImages();

      if (!file) {
        window.app.setFeedback(feedback, 'info', '画像ファイルを選択してください。');
        return;
      }

      try {
        await generatePreviews(file);
      } catch (error) {
        clearGeneratedImages();
        console.error(error);
        window.app.setFeedback(feedback, 'error', error.message || '画像処理に失敗しました。');
      }
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    try {
      window.app.setFeedback(feedback, 'info', '更新中です...');

      const formData = new FormData(form);
      const payload = {
        name: formData.get('name'),
        brewery: formData.get('brewery'),
        style: formData.get('style'),
        place: formData.get('place'),
        bitterness_rating: formData.get('bitterness_rating'),
        overall_rating: formData.get('overall_rating'),
        aroma_tags: formData.get('aroma_tags'),
        memo: formData.get('memo'),
        drank_date: formData.get('drank_date'),
        is_public: document.getElementById('is_public').checked ? 1 : 0,
        is_gacha_enabled: document.getElementById('is_gacha_enabled').checked ? 1 : 0
      };

      const file = imageInput?.files?.[0];
      if (file) {
        if (!generatedImages.thumb || !generatedImages.main) {
          await generatePreviews(file);
        }

        const upload = await uploadCompressedImages();
        payload.thumb_key = upload.thumbKey;
        payload.main_key = upload.mainKey;
      }

      await window.app.fetchJSON(`/api/admin/beers/${encodeURIComponent(beerId)}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });

      window.app.setFeedback(feedback, 'success', '更新が完了しました。');
    } catch (error) {
      console.error(error);
      window.app.setFeedback(feedback, 'error', error.message || '更新に失敗しました。');
    }
  });

  loadDetail().catch((error) => {
    console.error(error);
    window.app.setFeedback(feedback, 'error', error.message || '初期データの取得に失敗しました。');
  });
})();
