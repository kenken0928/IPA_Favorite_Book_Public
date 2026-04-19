// file: functions/api/admin/beers/[id].js
import { badRequest, json, notFound, readJsonBody, requireAdmin, serverError, unauthorized } from '../../../_lib/http.js';
import { getBeerByIdAdmin, normalizeBeerPayload, validateBeerPayload } from '../../../_lib/db.js';

export async function onRequestGet(context) {
  try {
    try {
      requireAdmin(context.request, context.env);
    } catch (error) {
      return unauthorized(error.message);
    }

    const item = await getBeerByIdAdmin(context.env.D1_DATABASE, context.params.id);
    if (!item) {
      return notFound('IPA が見つかりません。');
    }
    return json({ item });
  } catch (error) {
    return serverError(error);
  }
}

export async function onRequestPut(context) {
  try {
    try {
      requireAdmin(context.request, context.env);
    } catch (error) {
      return unauthorized(error.message);
    }

    const current = await getBeerByIdAdmin(context.env.D1_DATABASE, context.params.id);
    if (!current) {
      return notFound('更新対象が見つかりません。');
    }

    const body = await readJsonBody(context.request);
    const merged = normalizeBeerPayload({
      ...current,
      ...body,
      id: current.id,
      thumb_key: body.thumb_key ?? current.thumb_key,
      main_key: body.main_key ?? current.main_key
    });

    validateBeerPayload(merged, { requireImages: true, requireId: true });

    const now = new Date().toISOString();

    await context.env.D1_DATABASE.prepare(`
      UPDATE beers
      SET name = ?,
          brewery = ?,
          style = ?,
          thumb_key = ?,
          main_key = ?,
          bitterness_rating = ?,
          overall_rating = ?,
          aroma_tags = ?,
          memo = ?,
          drank_date = ?,
          place = ?,
          is_public = ?,
          is_gacha_enabled = ?,
          updated_at = ?
      WHERE id = ?
    `).bind(
      merged.name,
      merged.brewery,
      merged.style,
      merged.thumb_key,
      merged.main_key,
      merged.bitterness_rating,
      merged.overall_rating,
      merged.aroma_tags,
      merged.memo,
      merged.drank_date,
      merged.place,
      merged.is_public,
      merged.is_gacha_enabled,
      now,
      current.id
    ).run();

    return json({ ok: true, id: current.id });
  } catch (error) {
    return serverError(error);
  }
}

export async function onRequestDelete(context) {
  try {
    try {
      requireAdmin(context.request, context.env);
    } catch (error) {
      return unauthorized(error.message);
    }

    const current = await getBeerByIdAdmin(context.env.D1_DATABASE, context.params.id);
    if (!current) {
      return notFound('削除対象が見つかりません。');
    }

    if (!current.thumb_key || !current.main_key) {
      return badRequest('画像キーが不足しているため削除できません。');
    }

    await Promise.all([
      context.env.R2_BUCKET.delete(current.thumb_key),
      context.env.R2_BUCKET.delete(current.main_key)
    ]);

    await context.env.D1_DATABASE
      .prepare('DELETE FROM beers WHERE id = ?')
      .bind(current.id)
      .run();

    return json({ ok: true, id: current.id });
  } catch (error) {
    return serverError(error);
  }
}
