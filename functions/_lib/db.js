// file: functions/_lib/db.js
export async function getBeerById(db, id, includePrivate = false) {
  const query = includePrivate
    ? 'SELECT * FROM beers WHERE id = ?1 LIMIT 1'
    : 'SELECT * FROM beers WHERE id = ?1 AND is_public = 1 LIMIT 1';

  return db.prepare(query).bind(id).first();
}

export async function getBeerByIdAdmin(db, id) {
  return db.prepare('SELECT * FROM beers WHERE id = ?1 LIMIT 1').bind(id).first();
}

export function normalizeBeerPayload(payload = {}) {
  return {
    id: String(payload.id || '').trim(),
    name: String(payload.name || '').trim(),
    brewery: String(payload.brewery || '').trim(),
    style: String(payload.style || '').trim(),
    thumb_key: String(payload.thumb_key || '').trim(),
    main_key: String(payload.main_key || '').trim(),
    bitterness_rating: toNullableInt(payload.bitterness_rating),
    overall_rating: toNullableInt(payload.overall_rating),
    aroma_tags: String(payload.aroma_tags || '').trim(),
    memo: String(payload.memo || '').trim(),
    drank_date: String(payload.drank_date || '').trim(),
    place: String(payload.place || '').trim(),
    is_public: Number(payload.is_public) === 1 ? 1 : 0,
    is_gacha_enabled: Number(payload.is_gacha_enabled) === 1 ? 1 : 0
  };
}

export function validateBeerPayload(payload, { requireImages = true, requireId = true } = {}) {
  if (requireId && !payload.id) {
    throw new Error('id は必須です。');
  }
  if (!payload.name) {
    throw new Error('銘柄名は必須です。');
  }
  if (requireImages && (!payload.thumb_key || !payload.main_key)) {
    throw new Error('画像キーが不足しています。');
  }
  if (payload.bitterness_rating && (payload.bitterness_rating < 1 || payload.bitterness_rating > 5)) {
    throw new Error('主観苦味は 1-5 で指定してください。');
  }
  if (payload.overall_rating && (payload.overall_rating < 1 || payload.overall_rating > 5)) {
    throw new Error('総合評価は 1-5 で指定してください。');
  }
}

function toNullableInt(value) {
  if (value === '' || value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}
