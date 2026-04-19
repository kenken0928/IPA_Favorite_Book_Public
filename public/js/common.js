// file: public/js/common.js
(() => {
  function escapeHTML(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  async function fetchJSON(url, options = {}) {
    const response = await fetch(url, {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    const data = isJson
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('管理APIの認証に失敗しました。Cloudflare Access の設定を確認してください。');
      }

      if (response.status === 403) {
        throw new Error('この操作を実行する権限がありません。管理者権限の設定を確認してください。');
      }

      const message = typeof data === 'object' && data?.error
        ? data.error
        : `Request failed: ${response.status}`;

      throw new Error(message);
    }

    if (!isJson) {
      throw new Error('API から想定外の応答が返りました。設定を確認してください。');
    }

    return data;
  }

  function formatDate(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  }

  function formatDateTime(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }

  function parseTags(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch (_) {
    }
    return String(value)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function imageUrl(key) {
    if (!key) return '';
    const base = document.body?.dataset?.imageBase || '/api/images/';
    return base + encodeURIComponent(key);
  }

  function renderRatingPills(item) {
    const pills = [];
    if (item.style) {
      pills.push(`<span class="pill pill-neutral">${escapeHTML(item.style)}</span>`);
    }
    if (item.overall_rating) {
      pills.push(`<span class="pill pill-open">総合 ${escapeHTML(item.overall_rating)}/5</span>`);
    }
    if (item.bitterness_rating) {
      pills.push(`<span class="pill pill-open">苦味 ${escapeHTML(item.bitterness_rating)}/5</span>`);
    }
    return pills.join('');
  }

  function renderBeerCard(item) {
    return `
      <a class="beer-card" href="/beers/${encodeURIComponent(item.id)}">
        <div class="beer-card-image-wrap">
          <img class="beer-card-image" src="${imageUrl(item.thumb_key)}" alt="${escapeHTML(item.name)}" loading="lazy" />
        </div>
        <div class="beer-card-body">
          <h3 class="beer-card-title">${escapeHTML(item.name)}</h3>
          <div class="beer-card-meta">
            <div>${escapeHTML(item.brewery || 'ブルワリー未設定')}</div>
            <div>${escapeHTML(item.place || '場所未設定')}</div>
          </div>
          <div class="beer-card-pills">
            ${renderRatingPills(item)}
          </div>
        </div>
      </a>
    `;
  }

  function setFeedback(element, type, message) {
    if (!element) return;
    element.className = `form-feedback ${type}`;
    element.textContent = message;
  }

  function getFileExtension(name) {
    const value = String(name || '');
    const idx = value.lastIndexOf('.');
    if (idx < 0) return '';
    return value.slice(idx + 1).toLowerCase();
  }

  function isSupportedUploadImage(file) {
    if (!file) return false;

    const type = String(file.type || '').toLowerCase();
    const ext = getFileExtension(file.name);

    const allowedTypes = new Set([
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/heic',
      'image/heif'
    ]);

    const allowedExts = new Set([
      'jpg',
      'jpeg',
      'png',
      'webp',
      'heic',
      'heif'
    ]);

    return allowedTypes.has(type) || allowedExts.has(ext);
  }

  async function fileToDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('ファイルの読み込みに失敗しました。'));
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  }

  async function imageFileToBitmap(file) {
    if ('createImageBitmap' in window) {
      try {
        return await createImageBitmap(file);
      } catch (_) {
      }
    }

    const dataUrl = await fileToDataURL(file);
    const image = new Image();

    await new Promise((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('この画像はブラウザで読み込めませんでした。JPEGに変換して再度試してください。'));
      image.src = dataUrl;
    });

    return image;
  }

  function estimateDataUrlBytes(dataUrl) {
    const body = String(dataUrl || '').split(',')[1] || '';
    const padding = body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((body.length * 3) / 4) - padding);
  }

  function getDataUrlMimeType(dataUrl) {
    const match = String(dataUrl || '').match(/^data:([^;,]+)[;,]/i);
    return match ? match[1].toLowerCase() : '';
  }

  function drawContainImage(ctx, source, targetWidth, targetHeight) {
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  }

  function drawCoverImage(ctx, source, targetWidth, targetHeight) {
    const srcW = source.width;
    const srcH = source.height;
    const srcRatio = srcW / srcH;
    const targetRatio = targetWidth / targetHeight;

    let drawW;
    let drawH;
    let offsetX;
    let offsetY;

    if (srcRatio > targetRatio) {
      drawH = targetHeight;
      drawW = Math.round(targetHeight * srcRatio);
      offsetX = Math.round((targetWidth - drawW) / 2);
      offsetY = 0;
    } else {
      drawW = targetWidth;
      drawH = Math.round(targetWidth / srcRatio);
      offsetX = 0;
      offsetY = Math.round((targetHeight - drawH) / 2);
    }

    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(source, offsetX, offsetY, drawW, drawH);
  }

  function exportCanvasDataUrl(canvas, mimeType, quality) {
    let dataUrl = '';
    try {
      dataUrl = canvas.toDataURL(mimeType, quality);
    } catch (_) {
      dataUrl = '';
    }

    if (!dataUrl) {
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    let actualMime = getDataUrlMimeType(dataUrl);

    if (mimeType === 'image/webp' && actualMime !== 'image/webp') {
      dataUrl = canvas.toDataURL('image/jpeg', quality);
      actualMime = getDataUrlMimeType(dataUrl);
    }

    return {
      dataUrl,
      mimeType: actualMime || 'image/jpeg',
      approxBytes: estimateDataUrlBytes(dataUrl)
    };
  }

  async function resizeImageFileToTarget(file, options = {}) {
    const {
      maxPx = 1280,
      minPx = 240,
      targetBytes = 260 * 1024,
      initialQuality = 0.76,
      minQuality = 0.34,
      mimeType = 'image/webp',
      mode = 'contain'
    } = options;

    const source = await imageFileToBitmap(file);
    const width = source.width;
    const height = source.height;

    if (!width || !height) {
      throw new Error('画像サイズを取得できませんでした。別の画像で試してください。');
    }

    let longEdge = Math.min(maxPx, Math.max(width, height));
    let best = null;

    for (let sizeAttempt = 0; sizeAttempt < 8; sizeAttempt += 1) {
      const scale = Math.min(1, longEdge / Math.max(width, height));
      const targetWidth = Math.max(1, Math.round(width * scale));
      const targetHeight = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) {
        throw new Error('画像処理に必要な機能を利用できません。');
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (mode === 'cover') {
        drawCoverImage(ctx, source, targetWidth, targetHeight);
      } else {
        drawContainImage(ctx, source, targetWidth, targetHeight);
      }

      for (let quality = initialQuality; quality >= minQuality; quality -= 0.05) {
        const q = Number(quality.toFixed(2));
        const exported = exportCanvasDataUrl(canvas, mimeType, q);

        best = {
          ...exported,
          width: targetWidth,
          height: targetHeight,
          quality: q
        };

        if (exported.approxBytes <= targetBytes) {
          return best;
        }
      }

      const nextLongEdge = Math.round(longEdge * 0.82);
      if (nextLongEdge < minPx) {
        break;
      }
      longEdge = nextLongEdge;
    }

    if (!best) {
      throw new Error('画像圧縮に失敗しました。');
    }

    if (best.approxBytes > targetBytes) {
      throw new Error('圧縮後でも画像サイズが大きすぎます。別の写真か、もっと小さい画像で試してください。');
    }

    return best;
  }

  function dataURLToBase64Payload(dataUrl) {
    const parts = String(dataUrl).split(',');
    return parts[1] || '';
  }

  window.app = {
    escapeHTML,
    fetchJSON,
    formatDate,
    formatDateTime,
    parseTags,
    imageUrl,
    renderBeerCard,
    setFeedback,
    isSupportedUploadImage,
    resizeImageFileToTarget,
    dataURLToBase64Payload,
    getDataUrlMimeType
  };
})();
