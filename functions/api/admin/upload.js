// file: functions/api/admin/upload.js
import { badRequest, json, serverError, readJsonBody, unauthorized, requireAdmin } from '../../_lib/http.js';

const IMAGE_LIMITS = {
  thumb: {
    maxBytes: 120 * 1024,
    contentType: 'image/webp'
  },
  main: {
    maxBytes: 450 * 1024,
    contentType: 'image/webp'
  }
};

function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64Image(base64, { maxBytes, label }) {
  const normalized = String(base64 || '').trim();
  if (!normalized) {
    throw new Error(`${label}画像データが空です。`);
  }

  const bytes = base64ToUint8Array(normalized);
  if (!bytes.byteLength) {
    throw new Error(`${label}画像データを読み取れませんでした。`);
  }

  if (bytes.byteLength > maxBytes) {
    throw new Error(`${label}画像が大きすぎます。圧縮後でも上限を超えています。`);
  }

  return bytes;
}

export async function onRequestPost(context) {
  try {
    try {
      requireAdmin(context.request, context.env);
    } catch (error) {
      return unauthorized(error.message);
    }

    if (!context.env.R2_BUCKET) {
      return badRequest('R2_BUCKET が設定されていません。Cloudflare Pages の R2 バインディングを確認してください。');
    }

    const body = await readJsonBody(context.request);
    const beerId = String(body.beerId || '').trim();
    const thumbBase64 = String(body.thumbBase64 || '').trim();
    const mainBase64 = String(body.mainBase64 || '').trim();

    if (!beerId || !thumbBase64 || !mainBase64) {
      return badRequest('beerId, thumbBase64, mainBase64 は必須です。');
    }

    const thumbKey = `${beerId}-thumb.webp`;
    const mainKey = `${beerId}-main.webp`;

    const thumbBytes = decodeBase64Image(thumbBase64, {
      maxBytes: IMAGE_LIMITS.thumb.maxBytes,
      label: 'サムネイル'
    });

    const mainBytes = decodeBase64Image(mainBase64, {
      maxBytes: IMAGE_LIMITS.main.maxBytes,
      label: 'メイン'
    });

    await context.env.R2_BUCKET.put(thumbKey, thumbBytes, {
      httpMetadata: { contentType: IMAGE_LIMITS.thumb.contentType }
    });

    await context.env.R2_BUCKET.put(mainKey, mainBytes, {
      httpMetadata: { contentType: IMAGE_LIMITS.main.contentType }
    });

    return json({ thumbKey, mainKey });
  } catch (error) {
    if (error instanceof Error) {
      return badRequest(error.message || '画像アップロードに失敗しました。');
    }
    return serverError(error);
  }
}
