// file: functions/api/admin/beers/index.js
import { badRequest, json, readJsonBody, requireAdmin, serverError, unauthorized } from '../../../_lib/http.js';
import { normalizeBeerPayload, validateBeerPayload } from '../../../_lib/db.js';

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

export async function onRequestGet(context) {
  try {
    try {
      requireAdmin(context.request, context.env);
    } catch (error) {
      return unauthorized(error.message);
    }

    const url = new URL(context.request.url);
    const q = (url.searchParams.get('q') || '').trim();
    const visibility = (url.searchParams.get('visibility') || '').trim();
    const limit = Math.min(Number(url.searchParams.get('limit') || 100), 200);

    const conditions = ['1 = 1'];
    const binds = [];

    if (q) {
      conditions.push('(name LIKE ? OR brewery LIKE ?)');
      binds.push(`%${q}%`, `%${q}%`);
    }

    if (visibility === 'public') {
      conditions.push('is_public = 1');
    } else if (visibility === 'private') {
      conditions.push('is_public = 0');
    }

    const items = await context.env.D1_DATABASE.prepare(`
      SELECT *
      FROM beers
      WHERE ${conditions.join(' AND ')}
      ORDER BY updated_at DESC, created_at DESC
      LIMIT ?
    `).bind(...binds, limit).all();

    const [totalCountRow, publicCountRow, privateCountRow] = await Promise.all([
      context.env.D1_DATABASE.prepare('SELECT COUNT(*) AS count FROM beers').first(),
      context.env.D1_DATABASE.prepare('SELECT COUNT(*) AS count FROM beers WHERE is_public = 1').first(),
      context.env.D1_DATABASE.prepare('SELECT COUNT(*) AS count FROM beers WHERE is_public = 0').first()
    ]);

    return json({
      items: items.results || [],
      meta: {
        totalCount: totalCountRow?.count ?? 0,
        publicCount: publicCountRow?.count ?? 0,
        privateCount: privateCountRow?.count ?? 0
      }
    });
  } catch (error) {
    return serverError(error);
  }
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

    const rawBody = await readJsonBody(context.request);
    const input = normalizeBeerPayload(rawBody);

    try {
      validateBeerPayload(input, { requireImages: false, requireId: true });
    } catch (error) {
      return badRequest(error.message || '入力内容が不正です。');
    }

    const thumbBase64 = String(rawBody.thumbBase64 || '').trim();
    const mainBase64 = String(rawBody.mainBase64 || '').trim();

    if (!thumbBase64 || !mainBase64) {
      return badRequest('新規登録では画像が必須です。');
    }

    const thumbKey = `${input.id}-thumb.webp`;
    const mainKey = `${input.id}-main.webp`;

    let uploadedThumb = false;
    let uploadedMain = false;

    try {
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
      uploadedThumb = true;

      await context.env.R2_BUCKET.put(mainKey, mainBytes, {
        httpMetadata: { contentType: IMAGE_LIMITS.main.contentType }
      });
      uploadedMain = true;

      const now = new Date().toISOString();

      await context.env.D1_DATABASE.prepare(`
        INSERT INTO beers (
          id, name, brewery, style, thumb_key, main_key,
          bitterness_rating, overall_rating, aroma_tags, memo,
          drank_date, place, is_public, is_gacha_enabled, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        input.id,
        input.name,
        input.brewery,
        input.style,
        thumbKey,
        mainKey,
        input.bitterness_rating,
        input.overall_rating,
        input.aroma_tags,
        input.memo,
        input.drank_date,
        input.place,
        input.is_public,
        input.is_gacha_enabled,
        now,
        now
      ).run();

      return json({
        ok: true,
        id: input.id,
        thumbKey,
        mainKey
      }, 201);
    } catch (error) {
      await Promise.allSettled([
        uploadedThumb ? context.env.R2_BUCKET.delete(thumbKey) : Promise.resolve(),
        uploadedMain ? context.env.R2_BUCKET.delete(mainKey) : Promise.resolve()
      ]);

      if (String(error.message || '').includes('UNIQUE')) {
        return badRequest('同じ ID のデータが既に存在します。');
      }

      if (String(error.message || '').includes('NOT NULL')) {
        return badRequest('必須項目が不足しています。銘柄名などを確認してください。');
      }

      return badRequest(error.message || '登録に失敗しました。');
    }
  } catch (error) {
    return serverError(error);
  }
}
